// backend/services/adaptive-exam/question-generation.ts
// Module 8c of Adaptive Exam V2.0: QuestionGenerationService.
//
// Fills declared shortfalls through AiGenerationPort in 5–10 question batches.
// Every generated answer must pass independent verification and the global
// duplicate gate before an answer-key entry is produced. No "A" or zero-score
// fallback exists in this module.
//
// Generation is resumable: when a caller provides a checkpoint writer, each
// verified question is persisted as soon as it exists and at most one batch is
// attempted per request. Sophisticated work is then spread across polls, so a
// self-hosted model that needs minutes per batch still produces large papers
// without exceeding a serverless request budget.

import "server-only";

import type {
  AdaptiveExecutionContext,
  AnswerVerificationPort,
  CandidatePaperQuestion,
  ExamProfile,
  GenerationCheckpoint,
  GenerationCheckpointQuestion,
  GenerationPlanItem,
  GenerationTelemetry,
  GenerateQuestionRunOptions,
  GlobalDuplicateService,
  OptionKey,
  QuestionGenerationService,
  QuestionIdentityService,
  SelectedQuestion,
  SubjectSpecialistService,
  SecureAnswerKeyEntry,
} from "./contracts";
import { adaptiveError } from "./errors";
import { conceptKey } from "./question-identity";

export type CreateQuestionGenerationServiceOptions = Readonly<{
  identity: QuestionIdentityService;
  duplicateGate: GlobalDuplicateService;
  verification: AnswerVerificationPort;
  batchSize?: number;
  maxRepairAttempts?: number;
}>;

/** Optional resumable-generation controls. */
export type GenerationRunOptions = GenerateQuestionRunOptions;

/**
 * Thrown when the work for this request is exhausted but the paper is not
 * complete yet. Callers treat it as progress, not failure, and resume later.
 */
export class GenerationPendingError extends Error {
  constructor(
    readonly completed: number,
    readonly total: number,
  ) {
    super(`Generation needs another request (${completed}/${total} positions resolved).`);
    this.name = "GenerationPendingError";
  }
}

type GeneratedQuestion = {
  questionText: string;
  options: CandidatePaperQuestion["options"];
  correctOption: OptionKey;
  explanation: string;
  topicPath: string;
  subtopicPath?: string;
  difficulty: CandidatePaperQuestion["difficulty"];
  provenance: CandidatePaperQuestion["provenance"];
};

type Assembly = {
  candidateQuestions: CandidatePaperQuestion[];
  answerKeyEntries: SecureAnswerKeyEntry[];
  telemetry: GenerationTelemetry[];
};

function planItemFor(item: SelectedQuestion): GenerationPlanItem {
  return {
    position: item.position,
    sourceType: item.sourceType,
    subjectId: item.subjectId,
    topicPath: item.topicPath,
    ...(item.subtopicPath ? { subtopicPath: item.subtopicPath } : {}),
    language: item.language,
    difficulty: item.difficulty,
    ...(item.record ? { questionId: item.record.id } : {}),
  };
}

export function createQuestionGenerationService(
  options: CreateQuestionGenerationServiceOptions,
): QuestionGenerationService {
  const batchSize = Math.min(10, Math.max(5, options.batchSize ?? 5));
  // Each round generates a fresh, reliable 5-question batch (the provider is
  // materially less likely to return an empty response at that token budget).
  // Every pending position reads the candidate at its own index, so a rejected
  // candidate never steals the next position's slot; the next round supplies
  // genuinely new alternatives for every still-unresolved position.
  const maxAttempts = options.maxRepairAttempts ?? 4;
  const rounds = maxAttempts;

  function fail(message: string, metadata: Record<string, unknown> = {}): never {
    throw adaptiveError("ADAPTIVE_VALIDATION_FAILED", message, {
      stage: "generation",
      requestId: "question-generation",
      metadata,
    });
  }

  async function assemble(
    selected: SelectedQuestion[],
    profile: ExamProfile,
    specialists: SubjectSpecialistService,
    ctx: AdaptiveExecutionContext,
    revisionMode: boolean,
    run: GenerationRunOptions = {},
  ): Promise<Assembly> {
    const resumable = Boolean(run.saveCheckpoint);
    const checkpoint: GenerationCheckpoint = run.checkpoint ?? {
      version: 1,
      plan: selected.map(planItemFor),
      questionCount: selected.length,
      completedPositions: [],
      resolved: [],
      telemetry: [],
    };
    checkpoint.questionCount = checkpoint.plan.length || selected.length;

    const resolvedByPosition = new Map<number, GenerationCheckpointQuestion>(
      checkpoint.resolved.map((question) => [question.position, question]),
    );
    const completed = new Set<number>(checkpoint.completedPositions);
    const candidateQuestions: CandidatePaperQuestion[] = [];
    const answerKeyEntries: SecureAnswerKeyEntry[] = [];
    const currentPaperFingerprints = new Set<string>();
    const currentPaperConcepts: string[] = [];

    function rememberFingerprint(
      fingerprint: ReturnType<QuestionIdentityService["fingerprint"]>,
      text: string,
      subjectId: string,
      topicPath: string,
    ): string {
      currentPaperFingerprints.add(fingerprint.exactHash);
      currentPaperFingerprints.add(fingerprint.nearHash);
      currentPaperFingerprints.add(fingerprint.templateHash);
      currentPaperConcepts.push(conceptKey(text, subjectId, topicPath));
      return fingerprint.fingerprint;
    }

    function remember(
      text: string,
      opts: CandidatePaperQuestion["options"],
      subjectId: string,
      topicPath: string,
    ): string {
      return rememberFingerprint(
        options.identity.fingerprint(text, opts),
        text,
        subjectId,
        topicPath,
      );
    }

    function subjectNameFor(subjectId: string): string {
      return profile.subjects.find((subject) => subject.subjectId === subjectId)?.nameEn ?? subjectId;
    }

    function markCompleted(position: number): void {
      completed.add(position);
      checkpoint.completedPositions = [...completed];
    }

    async function persist(): Promise<void> {
      if (run.saveCheckpoint) await run.saveCheckpoint(checkpoint);
    }

    function outOfTime(): boolean {
      return run.deadlineAt !== undefined && Date.now() >= run.deadlineAt;
    }

    function needsAnotherRequest(): never {
      throw new GenerationPendingError(completed.size, checkpoint.questionCount);
    }

    // ── PYQ positions ─────────────────────────────────────────
    for (const item of selected.filter((entry) => entry.sourceType === "PYQ")) {
      const record = item.record;
      if (!record || !record.verifiedAnswer) {
        fail("Verified PYQ answer is missing; refusing to guess an answer.", {
          subjectId: item.subjectId,
          topicPath: item.topicPath,
        });
      }
      // On resume the exposure was recorded by an earlier request. Re-checking
      // it would find our own row and reject the paper, so only new positions
      // run the gate.
      const alreadyRecorded = completed.has(item.position);
      if (!alreadyRecorded) {
        const fp = options.identity.fingerprint(record.normalizedText, record.options);
        const decision = await options.duplicateGate.check({
          questionText: record.normalizedText,
          options: record.options,
          profileId: profile.id,
          subjectId: item.subjectId,
          topicPath: item.topicPath,
          revisionMode,
          currentPaperFingerprints,
          conceptKey: conceptKey(record.normalizedText, item.subjectId, item.topicPath),
          currentPaperConcepts,
        });
        if (!decision.accepted) {
          fail(`PYQ rejected by duplicate gate: ${decision.reason}`, { subjectId: item.subjectId });
        }
        await persist();
      }
      remember(record.normalizedText, record.options, item.subjectId, item.topicPath);
      candidateQuestions.push({
        position: item.position,
        questionId: record.id,
        sourceType: "PYQ",
        subjectId: item.subjectId,
        subjectName: subjectNameFor(item.subjectId),
        topicPath: record.topicPath,
        ...(record.subtopicPath ? { subtopicPath: record.subtopicPath } : {}),
        language: item.language,
        difficulty: item.difficulty,
        questionText: record.normalizedText,
        options: record.options,
        provenance: record.provenance,
        marks: profile.scoring.marksPerQuestion,
      });
      answerKeyEntries.push({
        position: item.position,
        correctOption: record.verifiedAnswer,
        explanation: record.explanation ?? "",
      });
      if (!alreadyRecorded) {
        await options.duplicateGate.record({
          fingerprint: options.identity.fingerprint(record.normalizedText, record.options),
          profileId: profile.id,
          subjectId: item.subjectId,
          topicPath: item.topicPath,
          source: "PYQ",
          visibility: "PRIVATE",
          ownerId: ctx.userId,
        });
        markCompleted(item.position);
        await persist();
      }
    }

    // ── ORIGINAL positions ────────────────────────────────────
    const originalItems = selected.filter((entry) => entry.sourceType === "ORIGINAL");
    const groups = new Map<string, SelectedQuestion[]>();
    for (const item of originalItems) {
      const key = [item.subjectId, item.language, item.difficulty, item.topicPath, item.subtopicPath ?? ""].join("|");
      const group = groups.get(key) ?? [];
      group.push(item);
      groups.set(key, group);
    }

    let workedThisCall = false;
    let incomplete = false;

    outer: for (const group of groups.values()) {
      for (let offset = 0; offset < group.length; offset += batchSize) {
        const chunk = group.slice(offset, offset + batchSize);
        const first = chunk[0];

        // Rebuild anything this job already resolved in an earlier request.
        for (const item of chunk) {
          const stored = resolvedByPosition.get(item.position);
          if (!stored) continue;
          remember(stored.questionText, stored.options, item.subjectId, item.topicPath);
          candidateQuestions.push({
            position: item.position,
            sourceType: "ORIGINAL",
            subjectId: item.subjectId,
            subjectName: subjectNameFor(item.subjectId),
            topicPath: stored.topicPath,
            ...(stored.subtopicPath ? { subtopicPath: stored.subtopicPath } : {}),
            language: item.language,
            difficulty: item.difficulty,
            questionText: stored.questionText,
            options: stored.options,
            provenance: stored.provenance,
            marks: profile.scoring.marksPerQuestion,
          });
          answerKeyEntries.push({
            position: item.position,
            correctOption: stored.correctOption,
            explanation: stored.explanation,
          });
        }

        const pending = new Map<number, SelectedQuestion>(
          chunk
            .filter((item) => !resolvedByPosition.has(item.position))
            .map((item) => [item.position, item]),
        );
        if (pending.size === 0) continue;

        // Resumable mode: one real batch per request. Polls pick up the rest,
        // which keeps every request well inside the function's maxDuration.
        if (resumable && workedThisCall) {
          incomplete = true;
          break outer;
        }

        const instructions = specialists.instructions(first.subjectId, first.language, first.difficulty, profile.id);

        for (let round = 0; round < rounds && pending.size > 0; round += 1) {
          if (outOfTime()) {
            incomplete = true;
            break;
          }
          const result = await ctx.ports.ai.generate({
            profileId: profile.id,
            profileVersion: profile.version,
            subjectId: first.subjectId,
            topicPath: first.topicPath,
            ...(first.subtopicPath ? { subtopicPath: first.subtopicPath } : {}),
            language: first.language,
            difficulty: first.difficulty,
            // A fresh, reliable batch each round; index maps to its own position.
            count: batchSize,
            sourceType: "ORIGINAL",
            instructions,
            requestId: ctx.requestId,
            userId: ctx.userId,
          });
          checkpoint.telemetry.push({
            provider: result.provider,
            model: result.model,
            promptVersion: result.promptVersion,
            mock: result.questions.some((question) => question.provenance.generation?.mock === true),
            batches: 1,
            questions: pending.size,
            inputTokens: result.usage.inputTokens,
            outputTokens: result.usage.outputTokens,
            costUsd: result.usage.costUsd,
            durationMs: result.durationMs,
          });

          for (const item of [...pending.values()]) {
            if (outOfTime()) {
              incomplete = true;
              break;
            }
            const index = chunk.indexOf(item);
            const candidate = result.questions[index];
            if (!candidate) continue;
            const duplicate = await options.duplicateGate.check({
              questionText: candidate.questionText,
              options: candidate.options,
              profileId: profile.id,
              subjectId: item.subjectId,
              topicPath: item.topicPath,
              revisionMode: false,
              currentPaperFingerprints,
              conceptKey: conceptKey(candidate.questionText, item.subjectId, item.topicPath),
              currentPaperConcepts,
            });
            if (!duplicate.accepted) continue;
            const verification = await options.verification.verify({
              questionText: candidate.questionText,
              options: candidate.options,
              claimedOption: candidate.correctOption,
              language: item.language,
              subjectId: item.subjectId,
              topicPath: item.topicPath,
              profileId: profile.id,
              evidence: candidate.provenance.sourceUrl
                ? [{ url: candidate.provenance.sourceUrl, publishedAt: candidate.provenance.publishedAt }]
                : undefined,
            });
            if (!verification.accepted || !verification.correctOption) continue;

            const stored: GenerationCheckpointQuestion = {
              position: item.position,
              questionText: candidate.questionText,
              options: candidate.options,
              correctOption: verification.correctOption,
              explanation: candidate.explanation,
              topicPath: candidate.topicPath,
              ...(candidate.subtopicPath ? { subtopicPath: candidate.subtopicPath } : {}),
              difficulty: candidate.difficulty,
              provenance: candidate.provenance,
            };
            resolvedByPosition.set(item.position, stored);
            checkpoint.resolved.push(stored);
            const questionFp = remember(
              candidate.questionText,
              candidate.options,
              item.subjectId,
              item.topicPath,
            );

            candidateQuestions.push({
              position: item.position,
              sourceType: "ORIGINAL",
              subjectId: item.subjectId,
              subjectName: subjectNameFor(item.subjectId),
              topicPath: candidate.topicPath,
              ...(candidate.subtopicPath ? { subtopicPath: candidate.subtopicPath } : {}),
              language: item.language,
              difficulty: item.difficulty,
              questionText: candidate.questionText,
              options: candidate.options,
              provenance: candidate.provenance,
              marks: profile.scoring.marksPerQuestion,
            });
            answerKeyEntries.push({
              position: item.position,
              correctOption: verification.correctOption,
              explanation: candidate.explanation,
            });

            await options.duplicateGate.record({
              fingerprint: options.identity.fingerprint(candidate.questionText, candidate.options),
              profileId: profile.id,
              subjectId: item.subjectId,
              topicPath: item.topicPath,
              source: "GENERATED",
              visibility: "PRIVATE",
              ownerId: ctx.userId,
            });
            markCompleted(item.position);
            pending.delete(item.position);
            // Persist immediately: a verification or timeout never loses a
            // question the model already produced and the solver already agreed on.
            await persist();
            void questionFp;
          }
          await persist();
          if (incomplete) break;
        }

        if (pending.size > 0 && !incomplete) {
          fail("Generated question failed independent verification or duplicate checks.", {
            subjectId: first.subjectId,
            topicPath: first.topicPath,
            positions: [...pending.keys()].sort((a, b) => a - b),
          });
        }
        if (pending.size > 0) incomplete = true;
        workedThisCall = true;
        if (incomplete) break outer;
      }
    }

    if (incomplete) needsAnotherRequest();

    candidateQuestions.sort((a, b) => a.position - b.position);
    answerKeyEntries.sort((a, b) => a.position - b.position);
    return { candidateQuestions, answerKeyEntries, telemetry: checkpoint.telemetry };
  }

  return {
    maxRepairAttempts() {
      return maxAttempts;
    },

    async generate(selected, profile, specialists, ctx) {
      return (await assemble(selected, profile, specialists, ctx, false)).candidateQuestions;
    },

    async generateWithKeys(selected, profile, specialists, ctx, run) {
      const revisionMode = selected.some((item) => item.sourceType === "PYQ_DERIVED");
      return assemble(selected, profile, specialists, ctx, revisionMode, run);
    },
  };
}
