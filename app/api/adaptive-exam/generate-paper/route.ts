import { createDefaultAdaptiveServices } from "~backend/services/adaptive-exam/orchestrator-factory";
import {
  adaptiveContext,
  assertNoUnknownFields,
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
      // A retryable generation failure leaves the job QUEUED. Drive those retries
      // inside this request instead of returning a QUEUED job the client polls
      // forever (the status endpoint is read-only). Bounded to the service's
      // own attempt budget plus one safety iteration.
      let current = job;
      for (let attempt = 0; attempt < 3 && current.status === "QUEUED"; attempt += 1) {
        current = await services.generationJobs.run(current.id, ctx);
      }
      const paper = current.paperId ? await services.orchestrator.getPaper(current.paperId) : null;
      return { job: current, paper };
    },
  });
}
