// Streaming adaptive practice generation. NDJSON frames contain ONLY
// candidate-safe question fields: progress → question* → meta (or error).
// Correct options and explanations are stored server-side by the service and
// are released solely by the practice submit endpoint.

import { AppError } from "~backend/errors";
import {
  adaptivePracticeService,
  assertNoUnknownFields,
  requireEnum,
  requireString,
  requireStringArray,
  runAdaptiveStreamRoute,
} from "../../_shared";

export const maxDuration = 60;

const BANDS = ["EASY", "MEDIUM", "HARD"] as const;

export async function POST(request: Request) {
  return runAdaptiveStreamRoute(request, {
    bucket: "adaptive-practice-generate",
    handler: async ({ userId, requestId, body }) => {
      assertNoUnknownFields(body, [
        "profileId",
        "subjectId",
        "topicArea",
        "difficulty",
        "userPerformance",
        "previousQuestions",
      ]);
      const profileId = requireString(body, "profileId", { min: 3, max: 120 });
      const subjectId = body.subjectId === undefined ? undefined : requireString(body, "subjectId", { min: 1, max: 120 });
      const topicArea = body.topicArea === undefined ? undefined : requireString(body, "topicArea", { min: 1, max: 200 });
      const difficulty = requireEnum(body, "difficulty", BANDS);
      const previousQuestions = body.previousQuestions === undefined
        ? undefined
        : requireStringArray(body, "previousQuestions", { max: 20, itemMax: 500 });

      let userPerformance: number | undefined;
      if (body.userPerformance !== undefined) {
        if (
          typeof body.userPerformance !== "number" ||
          !Number.isFinite(body.userPerformance) ||
          body.userPerformance < 0 ||
          body.userPerformance > 100
        ) {
          throw new AppError(400, "userPerformance must be a number between 0 and 100.", "VALIDATION_ERROR");
        }
        userPerformance = body.userPerformance;
      }

      const service = await adaptivePracticeService();
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const send = (frame: unknown) => {
            controller.enqueue(encoder.encode(`${JSON.stringify(frame)}\n`));
          };
          try {
            send({ type: "progress", stage: "generate" });
            const meta = await service.generate(
              {
                userId,
                requestId,
                profileId,
                ...(subjectId ? { subjectId } : {}),
                ...(topicArea ? { topicArea } : {}),
                difficulty,
                ...(userPerformance !== undefined ? { userPerformance } : {}),
                ...(previousQuestions ? { previousQuestions } : {}),
              },
              (question) => send({ type: "question", ...question }),
            );
            send({ type: "meta", ...meta });
          } catch (error) {
            send({
              type: "error",
              message: error instanceof Error ? error.message : "Adaptive practice generation failed.",
            });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    },
  });
}
