// Post-submit scoring for a short adaptive practice set. The answer key never
// leaves the server; reviews (with correct option + explanation) are returned
// only here, mirroring the V2 answer-key entitlement boundary.

import { AppError } from "~backend/errors";
import {
  adaptivePracticeService,
  assertNoUnknownFields,
  asRecord,
  requireEnum,
  requireInteger,
  runAdaptiveRoute,
} from "../../../_shared";

const OPTIONS = ["A", "B", "C", "D"] as const;
const MAX_PRACTICE_QUESTIONS = 5;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ practiceSetId: string }> },
) {
  return runAdaptiveRoute(request, {
    bucket: "adaptive-practice-submit",
    needBody: true,
    handler: async ({ userId, requestId, body }) => {
      const { practiceSetId } = await params;
      if (!practiceSetId || practiceSetId.length < 3 || practiceSetId.length > 120) {
        throw new AppError(400, "Invalid practiceSetId.", "VALIDATION_ERROR");
      }
      assertNoUnknownFields(body, ["answers"]);
      const rawAnswers = body.answers;
      if (!Array.isArray(rawAnswers) || rawAnswers.length === 0 || rawAnswers.length > MAX_PRACTICE_QUESTIONS) {
        throw new AppError(400, "answers must contain 1-5 entries.", "VALIDATION_ERROR");
      }
      const answers = rawAnswers.map((item, index) => {
        const entry = asRecord(item, `answers[${index}]`);
        assertNoUnknownFields(entry, ["position", "option"]);
        return {
          position: requireInteger(entry, "position", { min: 1, max: MAX_PRACTICE_QUESTIONS }),
          option: requireEnum(entry, "option", OPTIONS),
        };
      });
      const service = await adaptivePracticeService();
      const result = await service.submit({ userId, requestId, practiceSetId, answers });
      return { result };
    },
  });
}
