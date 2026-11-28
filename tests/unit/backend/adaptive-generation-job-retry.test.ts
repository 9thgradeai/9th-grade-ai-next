// @vitest-environment node
//
// Retryable generation failures must leave a clean QUEUED job. Stale stage
// progress, paper ids, or telemetry from a failed attempt made the dashboard
// show "prepare — 2/7" forever while no request was driving the retry.

import { describe, expect, it } from "vitest";
import type {
  AdaptiveExamOrchestrator,
  GenerationJob,
  PaperSnapshot,
} from "~backend/services/adaptive-exam/contracts";
import { createGenerationJobService } from "~backend/services/adaptive-exam/generation-job";

const ctx = { userId: "user-1", requestId: "req-1" } as never;
function makeStore() {
  let stored: GenerationJob | null = null;
  const snapshots: GenerationJob[] = [];
  return {
    snapshots,
    store: {
      put: async (job: GenerationJob) => {
        stored = { ...job };
        snapshots.push({ ...job });
        return job;
      },
      get: async () => stored,
      findByIdempotencyKey: async () => stored,
    },
  };
}

describe("generation job retry state", () => {
  it("resets progress and clears stale paper/telemetry on a retryable failure", async () => {
    const { store, snapshots } = makeStore();
    const service = createGenerationJobService({
      store,
      orchestrator: { generatePaper: async () => { throw new Error("provider failed"); } } as unknown as AdaptiveExamOrchestrator,
      clock: { now: () => "2026-11-28T00:00:00.000Z" },
    });
    const queued = await service.enqueue({
      userId: "user-1",
      blueprintId: "blueprint-1",
      idempotencyKey: "retry-key-1",
    });

    const afterFirst = await service.run(queued.id, ctx);
    expect(afterFirst.status).toBe("QUEUED");
    expect(afterFirst.stage).toBe("prepare");
    expect(afterFirst.progress).toBe(0);
    expect(afterFirst.paperId).toBeUndefined();
    expect(afterFirst.telemetry).toBeUndefined();
    expect(afterFirst.error).toMatchObject({ retryable: true });

    const afterSecond = await service.run(queued.id, ctx);
    expect(afterSecond.status).toBe("FAILED");
    expect(afterSecond.stage).toBe("failed");
    expect(afterSecond.error).toMatchObject({ retryable: false });

    // The failed attempt must never leave a halfway progress marker behind.
    expect(snapshots.some((job) => job.status === "QUEUED" && job.progress > 0)).toBe(false);
  });

  it("recovers and completes on the retry with fresh provenance", async () => {
    const { store } = makeStore();
    let calls = 0;
    const paper = { id: "paper-2", questions: [] } as unknown as PaperSnapshot;
    const orchestrator = {
      generatePaper: async () => {
        calls += 1;
        if (calls === 1) throw new Error("first batch rejected");
        return paper;
      },
    } as unknown as AdaptiveExamOrchestrator;
    const service = createGenerationJobService({
      store,
      orchestrator,
      clock: { now: () => "2026-11-28T00:00:00.000Z" },
    });
    const queued = await service.enqueue({
      userId: "user-1",
      blueprintId: "blueprint-1",
      idempotencyKey: "retry-key-2",
    });

    const retry = await service.run(queued.id, ctx);
    expect(retry.status).toBe("QUEUED");
    const completed = await service.run(queued.id, ctx);
    expect(completed.status).toBe("COMPLETED");
    expect(completed.paperId).toBe("paper-2");
    expect(calls).toBe(2);
  });
});
