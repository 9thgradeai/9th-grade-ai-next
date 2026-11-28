import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

import {
  adaptDifficulty,
  createAdaptivePracticeService,
} from "~backend/services/adaptive-exam/adaptive-practice";
import { createAdaptivePracticeStore } from "~backend/services/adaptive-exam/adaptive-practice-store";
import type {
  AdaptiveGenerationResult,
  AnswerVerificationDecision,
  ExamProfile,
  QuestionFingerprint,
  QuestionOptions,
} from "~backend/services/adaptive-exam/contracts";

const OPTIONS: QuestionOptions = Object.freeze({
  A: "option a",
  B: "option b",
  C: "option c",
  D: "option d",
});

function profile(): ExamProfile {
  return {
    id: "BCS_PRELIMINARY",
    version: 1,
    family: "BCS",
    ecosystemCode: "BCS",
    organization: "BPSC",
    recruitmentPost: "BCS",
    stage: "Preliminary",
    labelBn: "বিসিসি",
    labelEn: "BCS",
    subjects: [{ subjectId: "GENERAL_KNOWLEDGE", nameBn: "সাধারণ জ্ঞান", nameEn: "General Knowledge", aliases: [], count: 5, language: "en", topics: [] }],
    totalQuestions: 200,
    totalMarks: 200,
    durationMin: 200,
    scoring: { correct: 1, wrong: 0, unanswered: 0 } as ExamProfile["scoring"],
    difficultyDistribution: { EASY: 30, MEDIUM: 50, HARD: 20 },
    languagePolicy: "ENGLISH_DEFAULT",
    historicalDataEligible: false,
    pyqPolicy: { allowSourceClaimedAnswers: false, allowUnverifiedAnswers: false, minVerifiedShare: 100 },
    allowedOverrides: [],
    source: { kind: "curated" },
    verificationStatus: "approved",
    provisional: false,
    revisionHistory: [],
    notes: [],
  };
}

function generationResult(texts: string[]): AdaptiveGenerationResult {
  return {
    questions: texts.map((questionText) => ({
      questionText,
      options: OPTIONS,
      correctOption: "B",
      explanation: `explanation for ${questionText}`,
      topicPath: "GENERAL_KNOWLEDGE",
      difficulty: "MEDIUM",
      provenance: { sourceType: "ORIGINAL", generation: { provider: "gateway", model: "nvidia/nemotron-3.5-lightning-free", promptVersion: "v1", repairAttempts: 0 } },
    })),
    provider: "gateway",
    model: "nvidia/nemotron-3.5-lightning-free",
    promptVersion: "v1",
    durationMs: 123,
    usage: { inputTokens: 100, outputTokens: 50, costUsd: 0, durationMs: 123 },
  };
}

function harness(options: {
  questions?: string[];
  rejectVerification?: (text: string) => boolean;
  rejectDuplicate?: (text: string) => boolean;
} = {}) {
  const texts = options.questions ?? ["q1", "q2", "q3", "q4", "q5"];
  const store = createAdaptivePracticeStore();
  const verification = vi.fn(async (input: { questionText: string }): Promise<AnswerVerificationDecision> => {
    if (options.rejectVerification?.(input.questionText)) {
      return { accepted: false, reason: "Independent solver disagrees.", method: "independent-solver", confidence: 0 };
    }
    return { accepted: true, correctOption: "B", reason: "agreed", method: "independent-solver", confidence: 0.9 };
  });
  const duplicate = vi.fn(async (input: { questionText: string }) => ({
    level: "NONE" as const,
    accepted: !options.rejectDuplicate?.(input.questionText),
    reason: "unique",
  }));
  const service = createAdaptivePracticeService({
    ai: { generate: vi.fn(async () => generationResult(texts)) },
    verification: { verify: verification },
    duplicateGate: { check: duplicate as never, record: vi.fn(async () => undefined) },
    identity: {
      fingerprint: (text: string): QuestionFingerprint => {
        const hash = createHash("sha256").update(text).digest("hex");
        return { fingerprint: hash, exactHash: hash, nearHash: hash, templateHash: hash };
      },
    },
    registry: { resolve: vi.fn(async () => profile()) } as never,
    store,
    clock: { now: () => "2026-11-29T00:00:00.000Z" },
    newId: () => "practice-1",
  });
  return { service, store, verification, duplicate };
}

const input = {
  userId: "candidate-1",
  requestId: "req-1",
  profileId: "BCS_PRELIMINARY",
  difficulty: "MEDIUM" as const,
};

describe("adaptive practice difficulty", () => {
  it("changes one band per performance signal and clamps at the edges", () => {
    expect(adaptDifficulty("MEDIUM").difficulty).toBe("MEDIUM");
    expect(adaptDifficulty("MEDIUM", 30).difficulty).toBe("EASY");
    expect(adaptDifficulty("MEDIUM", 90).difficulty).toBe("HARD");
    expect(adaptDifficulty("EASY", 20).difficulty).toBe("EASY");
    expect(adaptDifficulty("HARD", 95).difficulty).toBe("HARD");
    expect(adaptDifficulty("MEDIUM", 65).reason).toContain("target range");
  });
});

describe("adaptive practice service", () => {
  it("streams candidate-safe questions only and records truthful provenance", async () => {
    const { service } = harness();
    const emitted: Array<Record<string, unknown>> = [];
    const meta = await service.generate(input, (question) => emitted.push({ ...question }));

    expect(emitted).toHaveLength(5);
    for (const question of emitted) {
      expect(question).not.toHaveProperty("correctOption");
      expect(question).not.toHaveProperty("explanation");
      expect(question.questionId).toMatch(/^q_[0-9a-f]{12}$/);
      expect(question.provider).toBe("gateway");
      expect(question.model).toBe("nvidia/nemotron-3.5-lightning-free");
    }
    expect(meta).toMatchObject({
      practiceSetId: "practice-1",
      count: 5,
      difficulty: "MEDIUM",
      provider: "gateway",
      model: "nvidia/nemotron-3.5-lightning-free",
      mock: false,
      usage: { inputTokens: 100, outputTokens: 50, costUsd: 0, durationMs: 123 },
    });
  });

  it("passes previously seen fingerprints into the duplicate gate and excludes repeated items", async () => {
    const { service, store } = harness({ rejectDuplicate: (text) => text === "q2" });
    await store.appendFingerprints(input.userId, input.profileId, ["known-fingerprint"]);
    const emitted: unknown[] = [];
    await service.generate({ ...input, previousQuestions: ["earlier prompt"] }, (q) => emitted.push(q));
    expect(emitted).toHaveLength(4);
  });

  it("never emits an unverified answer", async () => {
    const { service } = harness({ rejectVerification: (text) => text === "q1" });
    const emitted: unknown[] = [];
    const meta = await service.generate(input, (q) => emitted.push(q));
    expect(emitted).toHaveLength(4);
    expect(meta.count).toBe(4);
  });

  it("fails closed when no question passes verification", async () => {
    const { service } = harness({ rejectVerification: () => true });
    await expect(service.generate(input, () => undefined)).rejects.toThrow(/No question passed verification/);
  });

  it("releases the answer key only in the submit result and adaptively sets the next band", async () => {
    const { service } = harness();
    await service.generate(input, () => undefined);

    // Validation happens before the first submit; later submits are idempotent.
    await expect(
      service.submit({ ...input, practiceSetId: "practice-1", answers: [{ position: 9, option: "A" }] }),
    ).rejects.toThrow(/Invalid practice answer/);

    const result = await service.submit({
      ...input,
      practiceSetId: "practice-1",
      answers: [{ position: 1, option: "B" }],
    });
    expect(result).toMatchObject({ correct: 1, total: 5, percentage: 20, nextDifficulty: "EASY" });
    expect(result.reviews[0]).toMatchObject({ correctOption: "B", method: "independent-solver" });
    expect(result.reviews[0].explanation).toContain("explanation for");

    const repeated = await service.submit({
      ...input,
      practiceSetId: "practice-1",
      answers: [{ position: 1, option: "A" }],
    });
    expect(repeated).toEqual(result);
  });

  it("cannot read another candidate's practice set", async () => {
    const { service } = harness();
    await service.generate(input, () => undefined);
    await expect(
      service.submit({ ...input, userId: "someone-else", practiceSetId: "practice-1", answers: [] }),
    ).rejects.toThrow(/Practice set not found/);
  });
});
