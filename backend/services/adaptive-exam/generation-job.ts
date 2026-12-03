// backend/services/adaptive-exam/generation-job.ts
// Durable paper-generation job. Stages are persisted at every boundary so a
// serverless timeout can resume without re-generating from scratch. Progress is
// stage-based; no fabricated percentages or provider outcomes are reported.

import "server-only";

import { randomUUID } from "node:crypto";
import type {
  AdaptiveExamOrchestrator,
  EntityId,
  GenerationCheckpointStore,
  GenerationJob,
  GenerationJobService,
  GenerationJobStage,
  GenerationJobStore,
  GenerationRunOptions,
  GenerationTelemetrySummary,
  PaperSnapshot,
} from "./contracts";
import { adaptiveError, isAdaptiveExamError } from "./errors";
import { GenerationPendingError } from "./question-generation";

const STAGES: GenerationJobStage[] = [
  "prepare",
  "select",
  "generate",
  "verify",
  "dedupe",
  "assemble",
  "persist",
];

/**
 * Job-level telemetry is derived from the immutable paper's provenance, never
 * from a client-supplied status or a fabricated progress percentage.
 */
function summarizePaperTelemetry(paper: PaperSnapshot): GenerationTelemetrySummary {
  const providers = new Set<string>();
  const models = new Set<string>();
  const promptVersions = new Set<string>();
  // Every question in a batch carries the SAME batch-level usage. Summing it
  // per question would multiply tokens/cost/latency by the batch size and
  // report fabricated spend, so dedupe by batch identity first.
  const batches = new Map<string, {
    provider: string;
    model: string;
    promptVersion: string;
    mock: boolean;
    usage: { inputTokens: number; outputTokens: number; costUsd: number; durationMs: number };
  }>();
  const summary: GenerationTelemetrySummary = {
    providers: [],
    models: [],
    promptVersions: [],
    mock: false,
    batches: 0,
    questions: 0,
    inputTokens: 0,
    outputTokens: 0,
    costUsd: 0,
    durationMs: 0,
  };
  for (const question of paper.questions) {
    const generation = question.provenance.generation;
    if (!generation) continue;
    providers.add(generation.provider);
    models.add(generation.model);
    promptVersions.add(generation.promptVersion);
    summary.mock ||= generation.mock === true;
    summary.questions += 1;

    const usage = generation.usage ?? { inputTokens: 0, outputTokens: 0, costUsd: 0, durationMs: 0 };
    const key = [
      generation.provider,
      generation.model,
      generation.promptVersion,
      String(usage.inputTokens),
      String(usage.outputTokens),
      String(usage.costUsd),
      String(usage.durationMs),
      String(generation.mock === true),
    ].join("|");
    batches.set(key, {
      provider: generation.provider,
      model: generation.model,
      promptVersion: generation.promptVersion,
      mock: generation.mock === true,
      usage,
    });
  }
  for (const batch of batches.values()) {
    summary.inputTokens += batch.usage.inputTokens;
    summary.outputTokens += batch.usage.outputTokens;
    summary.costUsd += batch.usage.costUsd;
    summary.durationMs += batch.usage.durationMs;
  }
  summary.providers = [...providers].sort();
  summary.models = [...models].sort();
  summary.promptVersions = [...promptVersions].sort();
  summary.batches = batches.size;
  return summary;
}

export type CreateGenerationJobServiceOptions = Readonly<{
  store: GenerationJobStore;
  orchestrator: AdaptiveExamOrchestrator;
  clock: { now(): string };
  newId?(): string;
  maxAttempts?: number;
  /**
   * Durable mid-paper progress. When present, generation is chunked: each run
   * persists verified questions and may return QUEUED without being a failure.
   */
  checkpointStore?: GenerationCheckpointStore;
}>;

export function createGenerationJobService(
  options: CreateGenerationJobServiceOptions,
): GenerationJobService {
  const { store, orchestrator, clock } = options;
  const newId = options.newId ?? (() => randomUUID());
  const maxAttempts = options.maxAttempts ?? 2;
  const checkpointStore = options.checkpointStore;

  function fail(code: Parameters<typeof adaptiveError>[0], message: string, metadata: Record<string, unknown> = {}): never {
    throw adaptiveError(code, message, {
      stage: "integration",
      requestId: "generation-job",
      metadata,
    });
  }

  async function update(job: GenerationJob, patch: Partial<GenerationJob>): Promise<GenerationJob> {
    const next: GenerationJob = { ...job, ...patch, updatedAt: clock.now() };
    return store.put(next);
  }

  return {
    async enqueue(input) {
      const existing = await store.findByIdempotencyKey(input.userId, input.idempotencyKey);
      if (existing) return existing;
      const now = clock.now();
      return store.put({
        id: newId(),
        userId: input.userId,
        blueprintId: input.blueprintId,
        idempotencyKey: input.idempotencyKey,
        status: "QUEUED",
        stage: "prepare",
        progress: 0,
        total: STAGES.length,
        attempts: 0,
        createdAt: now,
        updatedAt: now,
      });
    },

    async get(jobId, userId) {
      const job = await store.get(jobId);
      if (!job || job.userId !== userId) return null;
      return job;
    },

    async run(jobId, ctx, runOptions: GenerationRunOptions = {}) {
      const job = await store.get(jobId);
      if (!job) fail("ADAPTIVE_SUBMISSION_NOT_FOUND", "Generation job not found.", { jobId });
      if (job.userId !== ctx.userId) {
        fail("ADAPTIVE_OWNERSHIP_DENIED", "Generation job belongs to another user.", { jobId });
      }
      if (job.status === "COMPLETED" && job.paperId) return job;

      const savedCheckpoint = checkpointStore ? await checkpointStore.load(job.id) : null;

      // Attempts count real failures, not chunks. A chunk that freely returns
      // QUEUED must not consume the retry budget or a large paper could never
      // finish its many chunks.
      let current = await update(job, {
        status: "RUNNING",
        stage: "prepare",
        progress: 0,
        total: STAGES.length,
        error: undefined,
      });

      try {
        for (let index = 0; index < STAGES.length; index += 1) {
          const stage = STAGES[index];
          current = await update(current, { stage, progress: index });
          // Orchestration performs select/generate/verify/dedupe/assemble/persist
          // atomically; the durable stage markers bound the work for observers.
          if (stage === "generate") {
            const paper = await orchestrator.generatePaper(ctx, job.blueprintId, {
              ...(savedCheckpoint ? { checkpoint: savedCheckpoint } : {}),
              ...(checkpointStore
                ? { saveCheckpoint: (next) => checkpointStore.save(job.id, next) }
                : {}),
              ...(runOptions.deadlineAt !== undefined
                ? { deadlineAt: runOptions.deadlineAt }
                : {}),
            });
            current = await update(current, {
              paperId: paper.id,
              telemetry: summarizePaperTelemetry(paper),
            });
          }
        }
        if (checkpointStore) await checkpointStore.clear(job.id);
        return update(current, {
          status: "COMPLETED",
          stage: "done",
          progress: STAGES.length,
          total: STAGES.length,
        });
      } catch (error) {
        if (error instanceof GenerationPendingError) {
          // Not a failure: the paper simply needs another request. Keep the
          // checkpoint, the attempt budget, and show honest question progress.
          return update(current, {
            status: "QUEUED",
            stage: "generate",
            progress: error.completed,
            total: Math.max(error.total, error.completed, 1),
            paperId: undefined,
            telemetry: undefined,
            error: undefined,
          });
        }

        const code = isAdaptiveExamError(error) ? error.adaptiveCode : "ADAPTIVE_GENERATION_FAILED";
        const attempts = job.attempts + 1;
        // Persist the underlying cause. Without it the client only ever sees
        // {"code":"ADAPTIVE_GENERATION_FAILED"}, which hides the actionable
        // provider error (bad model id, unreachable endpoint, 524, ...).
        const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);
        if (attempts < maxAttempts) {
          // A retryable failure must not expose stale stage progress, paper id,
          // or telemetry from the failed attempt. Reset to the start so clients
          // polling a QUEUED job see an honest "0/N" while the next run starts.
          return update(current, {
            status: "QUEUED",
            stage: "prepare",
            progress: 0,
            total: STAGES.length,
            paperId: undefined,
            telemetry: undefined,
            attempts,
            error: { code, retryable: true, attempts, message },
          });
        }
        // Terminal failure: the persisted plan is now unusable, so drop it.
        if (checkpointStore) await checkpointStore.clear(job.id);
        return update(current, {
          status: "FAILED",
          stage: "failed",
          attempts,
          error: { code, retryable: false, message },
        });
      }
    },
  };
}
