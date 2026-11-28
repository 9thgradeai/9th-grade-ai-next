// backend/services/adaptive-exam/adaptive-practice.ts
// Streaming 5-question adaptive practice, built on the existing Adaptive Exam
// seams: same provider registry (gateway leads), same independent answer
// verification, same duplicate gate, same server-owned answer-key boundary.
// The browser receives ONLY candidate-safe question fields; correct options and
// explanations are released exclusively by submit().

import "server-only";

import { createHash, randomUUID } from "node:crypto";

import type {
  AiGenerationPort,
  AnswerVerificationPort,
  DifficultyBand,
  ExamProfileRegistry,
  GenerationUsage,
  GlobalDuplicateService,
  OptionKey,
  QuestionIdentityService,
  QuestionOptions,
} from "./contracts";
import { adaptiveError } from "./errors";
import type {
  AdaptivePracticeRecord,
  AdaptivePracticeStore,
} from "./adaptive-practice-store";
import { ADAPTIVE_PRACTICE_TTL_MS } from "./adaptive-practice-store";

export const ADAPTIVE_PRACTICE_QUESTION_COUNT = 5;
export const ADAPTIVE_PRACTICE_PROMPT_VERSION = "adaptive-practice-v1";
const OPTION_KEYS: readonly OptionKey[] = ["A", "B", "C", "D"];
const BANDS: readonly DifficultyBand[] = ["EASY", "MEDIUM", "HARD"];

export type AdaptivePracticeQuestion = {
  position: number;
  questionId: string;
  question: string;
  options: QuestionOptions;
  difficulty: DifficultyBand;
  topicArea: string;
  provider: string;
  model: string;
  mock: boolean;
};

export type AdaptivePracticeMeta = {
  practiceSetId: string;
  profileId: string;
  family: "BCS" | "BANK" | "OTHERS";
  subjectId: string;
  topicArea: string;
  difficulty: DifficultyBand;
  adaptationReason: string;
  provider: string;
  model: string;
  mock: boolean;
  count: number;
  promptVersion: string;
  usage: GenerationUsage;
};

export type AdaptivePracticeReview = {
  position: number;
  selected?: OptionKey;
  correctOption: OptionKey;
  explanation: string;
  method: string;
};

export type AdaptivePracticeResult = {
  practiceSetId: string;
  correct: number;
  total: number;
  percentage: number;
  nextDifficulty: DifficultyBand;
  reviews: AdaptivePracticeReview[];
};

/** Server-owned adaptation: the client cannot choose an easier band by lying. */
export function adaptDifficulty(
  requested: DifficultyBand,
  performance?: number,
): { difficulty: DifficultyBand; reason: string } {
  if (performance === undefined || !Number.isFinite(performance)) {
    return { difficulty: requested, reason: "no performance signal; requested difficulty kept" };
  }
  const index = Math.max(0, Math.min(BANDS.length - 1, BANDS.indexOf(requested)));
  if (performance < 50) {
    return {
      difficulty: BANDS[Math.max(0, index - 1)],
      reason: "performance below 50%; difficulty eased one band",
    };
  }
  if (performance > 80) {
    return {
      difficulty: BANDS[Math.min(BANDS.length - 1, index + 1)],
      reason: "performance above 80%; difficulty raised one band",
    };
  }
  return { difficulty: BANDS[index], reason: "performance in target range; difficulty kept" };
}

export type CreateAdaptivePracticeServiceOptions = Readonly<{
  ai: AiGenerationPort;
  verification: AnswerVerificationPort;
  duplicateGate: GlobalDuplicateService;
  identity: QuestionIdentityService;
  registry: ExamProfileRegistry;
  store: AdaptivePracticeStore;
  clock: { now(): string };
  newId?(): string;
}>;

export type AdaptivePracticeGenerateInput = {
  userId: string;
  requestId: string;
  profileId: string;
  subjectId?: string;
  topicArea?: string;
  difficulty: DifficultyBand;
  userPerformance?: number;
  previousQuestions?: string[];
};

export type AdaptivePracticeSubmitInput = {
  userId: string;
  requestId: string;
  practiceSetId: string;
  answers: Array<{ position: number; option: OptionKey }>;
};

function practiceError(
  code:
  | "ADAPTIVE_GENERATION_FAILED"
  | "ADAPTIVE_PROFILE_INVALID"
  | "ADAPTIVE_PAPER_NOT_FOUND"
  | "ADAPTIVE_SUBMISSION_INVALID",
  message: string,
  metadata: Record<string, unknown>,
): never {
  throw adaptiveError(code, message, { stage: "generation", requestId: "adaptive-practice", metadata });
}

export function createAdaptivePracticeService(
  options: CreateAdaptivePracticeServiceOptions,
): {
  generate(
    input: AdaptivePracticeGenerateInput,
    emit: (question: AdaptivePracticeQuestion) => void | Promise<void>,
  ): Promise<AdaptivePracticeMeta>;
  submit(input: AdaptivePracticeSubmitInput): Promise<AdaptivePracticeResult>;
} {
  const { ai, verification, duplicateGate, identity, registry, store, clock } = options;
  const newId = options.newId ?? (() => randomUUID());

  return {
    async generate(input, emit) {
      const profile = await registry.resolve(input.profileId);
      if (!profile) {
        practiceError("ADAPTIVE_PAPER_NOT_FOUND", "Profile not found.", { profileId: input.profileId });
      }
      const subject = input.subjectId
        ? profile.subjects.find((item) => item.subjectId === input.subjectId)
        : profile.subjects[0];
      if (!subject) {
        practiceError("ADAPTIVE_PROFILE_INVALID", "Subject not available for this profile.", {
          profileId: input.profileId,
          subjectId: input.subjectId,
        });
      }
      const topicArea = input.topicArea?.trim() || subject.subjectId;
      const { difficulty, reason } = adaptDifficulty(input.difficulty, input.userPerformance);
      const previous = (input.previousQuestions ?? []).slice(0, 20);

      const generation = await ai.generate({
        profileId: profile.id,
        profileVersion: profile.version,
        subjectId: subject.subjectId,
        topicPath: topicArea,
        language: subject.language,
        difficulty,
        count: ADAPTIVE_PRACTICE_QUESTION_COUNT,
        sourceType: "ORIGINAL",
        instructions: [
          `Original practice questions for ${profile.family} ${profile.recruitmentPost}.`,
          `Topic: ${topicArea}.`,
          previous.length > 0
            ? `Never restate or paraphrase these previously asked questions: ${previous.join(" | ")}`
            : "Do not reuse questions from other batches.",
        ].join("\n"),
        evidence: [],
        requestId: input.requestId,
        userId: input.userId,
      });

      const knownFingerprints = await store.recentFingerprints(input.userId, profile.id);
      const acceptedFingerprints = new Set<string>(knownFingerprints);
      const newFingerprints: string[] = [];
      const acceptedConcepts: string[] = [];
      const publicQuestions: AdaptivePracticeQuestion[] = [];
      const keyEntries: AdaptivePracticeRecord["answerKey"]["entries"] = [];
      const methods: string[] = [];
      const rejections: string[] = [];

      for (const candidate of generation.questions) {
        const fingerprint = identity.fingerprint(candidate.questionText, candidate.options);
        const conceptKey = `${subject.subjectId}:${topicArea.toLowerCase()}`;
        const duplicate = await duplicateGate.check({
          questionText: candidate.questionText,
          options: candidate.options,
          profileId: profile.id,
          subjectId: subject.subjectId,
          topicPath: topicArea,
          revisionMode: false,
          currentPaperFingerprints: acceptedFingerprints,
          conceptKey,
          currentPaperConcepts: acceptedConcepts,
          maxConceptOverlapPerTopic: 2,
        });
        if (!duplicate.accepted) {
          rejections.push(`duplicate:${duplicate.level}`);
          continue;
        }

        const decision = await verification.verify({
          questionText: candidate.questionText,
          options: candidate.options,
          claimedOption: candidate.correctOption,
          language: subject.language,
          subjectId: subject.subjectId,
          topicPath: topicArea,
          profileId: profile.id,
        });
        // Hard gate: an unanswered/unverified/disputed item is never published.
        if (!decision.accepted || !decision.correctOption) {
          rejections.push(`verification:${decision.reason}`);
          continue;
        }

        const position = publicQuestions.length + 1;
        const publicQuestion: AdaptivePracticeQuestion = {
          position,
          // Stable, dedupe-derived id — never a client-generated timestamp/random pair.
          questionId: `q_${fingerprint.exactHash.slice(0, 12)}`,
          question: candidate.questionText,
          options: candidate.options,
          difficulty: candidate.difficulty,
          topicArea,
          provider: generation.provider,
          model: generation.model,
          mock: candidate.provenance.generation?.mock === true,
        };
        acceptedFingerprints.add(fingerprint.fingerprint);
        newFingerprints.push(fingerprint.fingerprint);
        acceptedConcepts.push(conceptKey);
        keyEntries.push({
          position,
          correctOption: decision.correctOption,
          explanation: candidate.explanation,
        });
        methods.push(decision.method);
        publicQuestions.push(publicQuestion);
        await emit(publicQuestion);
      }

      if (publicQuestions.length === 0) {
        practiceError("ADAPTIVE_GENERATION_FAILED", "No question passed verification and dedupe.", {
          profileId: profile.id,
          subjectId: subject.subjectId,
          rejections,
        });
      }

      const practiceSetId = newId();
      const now = clock.now();
      const hash = createHash("sha256")
        .update(publicQuestions.map((q) => `${q.position}:${q.question}`).join("\n"))
        .digest("hex");
      const record: AdaptivePracticeRecord = {
        id: practiceSetId,
        userId: input.userId,
        profileId: profile.id,
        family: profile.family,
        subjectId: subject.subjectId,
        topicArea,
        difficulty,
        createdAt: now,
        expiresAt: new Date(Date.now() + ADAPTIVE_PRACTICE_TTL_MS).toISOString(),
        questions: publicQuestions.map((q) => ({
          position: q.position,
          questionId: q.questionId,
          questionText: q.question,
          options: q.options,
          difficulty: q.difficulty,
          topicArea: q.topicArea,
          provider: q.provider,
          model: q.model,
          mock: q.mock,
        })),
        answerKey: {
          paperId: practiceSetId,
          contentHash: hash,
          entries: keyEntries,
          createdAt: now,
        },
        fingerprints: publicQuestions.map((q) => q.questionId),
        provider: generation.provider,
        model: generation.model,
        mock: generation.questions.some((q) => q.provenance.generation?.mock === true),
        usage: generation.usage,
        verificationMethods: methods,
      };
      await store.put(record);
      await store.appendFingerprints(input.userId, profile.id, newFingerprints);

      return {
        practiceSetId,
        profileId: profile.id,
        family: profile.family,
        subjectId: subject.subjectId,
        topicArea,
        difficulty,
        adaptationReason: reason,
        provider: generation.provider,
        model: generation.model,
        mock: record.mock,
        count: publicQuestions.length,
        promptVersion: ADAPTIVE_PRACTICE_PROMPT_VERSION,
        usage: generation.usage,
      };
    },

    async submit(input) {
      const record = await store.get(input.practiceSetId, input.userId);
      if (!record) {
        practiceError("ADAPTIVE_PAPER_NOT_FOUND", "Practice set not found.", {
          practiceSetId: input.practiceSetId,
        });
      }
      if (record.result) return record.result;

      const seen = new Set<number>();
      for (const answer of input.answers) {
        if (
          !Number.isInteger(answer.position) ||
          answer.position < 1 ||
          answer.position > record.questions.length ||
          seen.has(answer.position) ||
          !OPTION_KEYS.includes(answer.option)
        ) {
          practiceError("ADAPTIVE_SUBMISSION_INVALID", "Invalid practice answer.", {
            practiceSetId: input.practiceSetId,
            position: answer.position,
          });
        }
        seen.add(answer.position);
      }

      const selected = new Map(input.answers.map((answer) => [answer.position, answer.option]));
      const reviews: AdaptivePracticeReview[] = record.answerKey.entries.map((entry, index) => {
        const correctOption = entry.correctOption as OptionKey;
        return {
          position: entry.position,
          ...(selected.has(entry.position) ? { selected: selected.get(entry.position) } : {}),
          correctOption,
          explanation: entry.explanation,
          method: record.verificationMethods[index] ?? "unverified",
        };
      });
      const correct = reviews.filter((review) => review.selected === review.correctOption).length;
      const total = record.questions.length;
      const percentage = Math.round((correct / total) * 100);
      const result: AdaptivePracticeResult = {
        practiceSetId: record.id,
        correct,
        total,
        percentage,
        nextDifficulty: adaptDifficulty(record.difficulty, percentage).difficulty,
        reviews,
      };
      await store.put({ ...record, result });
      return result;
    },
  };
}
