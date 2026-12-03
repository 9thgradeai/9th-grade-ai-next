import { createDefaultAdaptiveServices } from "~backend/services/adaptive-exam/orchestrator-factory";
import {
  adaptiveContext,
  assertNoUnknownFields,
  generationDeadline,
  requireString,
  runAdaptiveRoute,
} from "../_shared";

// A paper is generated and independently verified inside this request. With a
// self-hosted model that is minutes of work, so use Fluid compute's Hobby
// ceiling instead of the 10s/60s default.
export const maxDuration = 300;

export async function POST(request: Request) {
  return runAdaptiveRoute(request, {
    bucket: "adaptive-generate",
    needBody: true,
    handler: async ({ userId, requestId, body }) => {
      assertNoUnknownFields(body, ["blueprintId", "idempotencyKey"]);
      const blueprintId = requireString(body, "blueprintId", { min: 3, max: 120 });
      const idempotencyKey = requireString(body, "idempotencyKey", { min: 8, max: 120 });

      const services = await createDefaultAdaptiveServices();
      const ctx = await adaptiveContext(userId, requestId);
      const job = await services.generationJobs.enqueue({ userId, blueprintId, idempotencyKey });
      // Generation is chunked: each run persists verified questions and returns
      // QUEUED when the request budget is spent. Do exactly one chunk here; the
      // status poll resumes from the checkpoint so a second multi-minute batch
      // is never started with too little time left to persist its work.
      let current = job;
      if (current.status === "QUEUED") {
        current = await services.generationJobs.run(current.id, ctx, {
          deadlineAt: generationDeadline(),
        });
      }
      const paper = current.paperId ? await services.orchestrator.getPaper(current.paperId) : null;
      return { job: current, paper };
    },
  });
}
