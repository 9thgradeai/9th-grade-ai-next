import { createDefaultAdaptiveServices } from "~backend/services/adaptive-exam/orchestrator-factory";
import { adaptiveContext, runAdaptiveRoute } from "../../_shared";

// This poll can drive a QUEUED job, which performs the full generation work.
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
      // Recover jobs left QUEUED by a previous request that timed out before its
      // retry ran. Without this, the status poll can wait forever on a job no
      // running request is driving.
      if (job.status === "QUEUED") {
        job = await services.generationJobs.run(job.id, await adaptiveContext(userId, requestId));
      }
      return { job };
    },
  });
}
