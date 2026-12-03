// @vitest-environment node
//
// A self-hosted model can spend minutes per batch, so a large paper must be
// produced across several requests. These tests pin the two invariants that
// make that safe: resolved work is checkpointed, and running out of request
// budget is progress (a resumable QUEUED job), not a failed attempt.

import { describe, expect, it } from "vitest";

import { getSeedProfile } from "~backend/services/adaptive-exam/profile-seeds";
import { createSubjectSpecialistService } from "~backend/services/adaptive-exam/subject-specialist";
import {
  createQuestionGenerationService,
  GenerationPendingError,
} from "~backend/services/adaptive-exam/question-generation";
import { createQuestionIdentityService } from "~backend/services/adaptive-exam/question-identity";
import { createGenerationJobService } from "~backend/services/adaptive-exam/generation-job";
import type {
  AdaptiveExamOrchestrator,
  AnswerVerificationPort,
  GenerationCheckpoint,
  GenerationCheckpointStore,
  GenerationJob,
  GlobalDuplicateService,
  SelectedQuestion,
} from "~backend/services/adaptive-exam/contracts";

const USAGE = { inputTokens: 10, outputTokens: 10, costUsd: 0, durationMs: 1 };

function generated(text: string) {
  return {
    questionText: text,
    options: { A: "1", B: "2", C: "3", D: "4" },
    correctOption: "A" as const,
    explanation: `Explanation for ${text}`,
    topicPath: "topic",
    difficulty: "MEDIUM" as const,
    provenance: {
      sourceType: "ORIGINAL" as const,
      generation: {
        provider: "test",
        model: "test-model",
        promptVersion: "v1",
        mock: true,
        usage: USAGE,
      },
    },
  };
}

function generationHarness() {
  let call = 0;
  const ai = {
    async generate(request: { count: number }) {
      const current = call;
      call += 1;
      return {
        questions: Array.from({ length: request.count }, (_, index) =>
          generated(`Batch-${current}-Question-${index}?`),
        ),
        provider: "test",
        model: "test-model",
        promptVersion: "v1",
        durationMs: 1,
        usage: USAGE,
      };
    },
  };
  const verification: AnswerVerificationPort = {
    async verify(input) {
      return {
        accepted: true,
        correctOption: input.claimedOption,
        reason: "Claimed answer agreed by independent solver.",
        method: "independent-solver",
        confidence: 0.9,
      };
    },
  };
  const duplicateGate: GlobalDuplicateService = {
    async check() {
      return { level: "NONE", accepted: true, reason: "accepted" };
    },
    async record() {},
  };
  const service = createQuestionGenerationService({
    identity: createQuestionIdentityService(),
    duplicateGate,
    verification,
  });
  const profile = getSeedProfile("BCS_PRELIMINARY");
  if (!profile) throw new Error("missing profile");
  const ctx = { userId: "u1", requestId: "r", ports: { ai } } as never;
  return {
    service,
    profile,
    specialists: createSubjectSpecialistService(),
    ctx,
    calls: () => call,
  };
}

function selected(positions: number[]): SelectedQuestion[] {
  return positions.map((position) => ({
    position,
    sourceType: "ORIGINAL" as const,
    subjectId: "bcs.bangladesh",
    topicPath: "topic",
    language: "en" as const,
    difficulty: "MEDIUM" as const,
  }));
}

describe("resumable adaptive generation", () => {
  it("checkpoints one batch per call and resumes the rest from the persisted plan", async () => {
    const h = generationHarness();
    let stored: GenerationCheckpoint | null = null;
    const saveCheckpoint = async (checkpoint: GenerationCheckpoint) => {
      stored = JSON.parse(JSON.stringify(checkpoint)) as GenerationCheckpoint;
    };

    await expect(
      h.service.generateWithKeys(selected([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), h.profile, h.specialists, h.ctx, {
        saveCheckpoint,
      }),
    ).rejects.toBeInstanceOf(GenerationPendingError);

    expect(h.calls()).toBe(1);
    expect(stored).not.toBeNull();
    expect(stored!.plan).toHaveLength(10);
    expect(stored!.completedPositions.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect(stored!.resolved).toHaveLength(5);

    const resumed = await h.service.generateWithKeys(
      selected([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
      h.profile,
      h.specialists,
      h.ctx,
      { checkpoint: stored, saveCheckpoint },
    );

    expect(h.calls()).toBe(2);
    expect(resumed.candidateQuestions.map((q) => q.position)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(resumed.answerKeyEntries).toHaveLength(10);
    // The resumed request regenerates only the second batch, never the first.
    expect(stored!.completedPositions.sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
  });

  it("stops before starting work when the request deadline has passed", async () => {
    const h = generationHarness();
    await expect(
      h.service.generateWithKeys(selected([1, 2, 3, 4, 5]), h.profile, h.specialists, h.ctx, {
        saveCheckpoint: async () => {},
        deadlineAt: Date.now() - 1,
      }),
    ).rejects.toBeInstanceOf(GenerationPendingError);
    expect(h.calls()).toBe(0);
  });
});

function jobStore() {
  let stored: GenerationJob | null = null;
  return {
    store: {
      put: async (job: GenerationJob) => {
        stored = { ...job };
        return job;
      },
      get: async () => stored,
      findByIdempotencyKey: async () => stored,
    },
  };
}

function checkpointStore() {
  let stored: GenerationCheckpoint | null = null;
  const store: GenerationCheckpointStore = {
    load: async () => stored,
    save: async (_id, checkpoint) => {
      stored = checkpoint;
    },
    clear: async () => {
      stored = null;
    },
  };
  return { store, peek: () => stored };
}

describe("generation job pending semantics", () => {
  it("treats a pending chunk as QUEUED progress without spending a retry", async () => {
    const jobs = jobStore();
    const checkpoints = checkpointStore();
    let calls = 0;
    const paper = { id: "paper-1", questions: [] } as never;
    const orchestrator = {
      generatePaper: async (_ctx: never, _blueprintId: string, options: { saveCheckpoint?: (cp: GenerationCheckpoint) => Promise<void> }) => {
        calls += 1;
        if (calls === 1) {
          await options.saveCheckpoint?.({
            version: 1,
            plan: [],
            questionCount: 5,
            completedPositions: [1],
            resolved: [],
            telemetry: [],
          });
          throw new GenerationPendingError(1, 5);
        }
        return paper;
      },
    } as unknown as AdaptiveExamOrchestrator;
    const service = createGenerationJobService({
      store: jobs.store,
      checkpointStore: checkpoints.store,
      orchestrator,
      clock: { now: () => "2026-11-28T00:00:00.000Z" },
    });
    const queued = await service.enqueue({
      userId: "user-1",
      blueprintId: "blueprint-1",
      idempotencyKey: "chunk-key-1",
    });

    const pending = await service.run(queued.id, { userId: "user-1", requestId: "r1" } as never);
    expect(pending.status).toBe("QUEUED");
    expect(pending.stage).toBe("generate");
    expect(pending.progress).toBe(1);
    expect(pending.total).toBe(5);
    expect(pending.attempts).toBe(0);
    expect(pending.error).toBeUndefined();
    expect(checkpoints.peek()).not.toBeNull();

    const completed = await service.run(queued.id, { userId: "user-1", requestId: "r2" } as never);
    expect(completed.status).toBe("COMPLETED");
    expect(completed.paperId).toBe("paper-1");
    // A completed paper releases its checkpoint.
    expect(checkpoints.peek()).toBeNull();
  });
});
