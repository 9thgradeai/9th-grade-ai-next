import { createDefaultAdaptiveServices } from "~backend/services/adaptive-exam/orchestrator-factory";
import { adaptiveContext, generationDeadline, runAdaptiveRoute } from "../../_shared";

// This poll can drive a QUEUED job, which performs real chunked generation work.
export const maxDuration = 300;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params;
  return runAdaptiveRoute(request, {
    bucket: "adaptive-job-status",
    handler: async ({ userId, requestId }) => {
      const services = await createDefaultAdaptiveServices();
      let job = await services.generationJobs.get(jobId, userId);
      if (!job) return { job: null };
      // A QUEUED job is either waiting for its first chunk or resuming after a
      // previous request spent its budget. Drive exactly one chunk per poll so
      // the client keeps making progress without any single request overrunning.
      if (job.status === "QUEUED") {
        job = await services.generationJobs.run(
          job.id,
          await adaptiveContext(userId, requestId),
          { deadlineAt: generationDeadline() },
        );
      }
      return { job };
    },
  });
}
