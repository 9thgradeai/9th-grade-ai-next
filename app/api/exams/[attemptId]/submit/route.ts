import { NextResponse } from "next/server";
import { submitExamAttempt, type SubmitExamRequest } from "~backend/services/exam-submission";
import { submitPracticeExamAttempt } from "~backend/services/exam-attempt";
import { getUserIdFromRequest } from "~backend/services/user";
import { assertSubmitAllowed } from "~backend/rate-limit";
import { AppError, toHttpResponse } from "~backend/errors";
import {
  validateExamAnswers,
  validateExamDurationSec,
  validateExamQuestionIds,
} from "~backend/validation";
import { QueryCache } from "~backend/infrastructure/cache/query-cache";
import { metric } from "@vercel/functions";
import {
  getRequestId,
  startTiming,
  applySecurityHeaders,
  assertSameOrigin,
  readJsonBody,
} from "../../../_middleware";

/**
 * POST /api/exams/:attemptId/submit — canonical idempotent submission.
 * Supports both:
 *  • Practice & Exam Engine attempts (carrying `idempotencyKey`, `timeSpentMs`, `flaggedIds`)
 *  • Legacy /api/exam/start + /api/exams/:attemptId/submit callers
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const requestId = getRequestId(request);
  const getTime = startTiming();
  try {
    assertSameOrigin(request);
    const userId = await getUserIdFromRequest(request);
    if (!userId) throw new AppError(401, "Unauthorized", "AUTH_UNAUTHORIZED");
    await assertSubmitAllowed(userId);

    const { attemptId: pathAttemptId } = await params;
    const headerKey =
      request.headers.get("Idempotency-Key") || request.headers.get("idempotency-key") || "";
    const body = (await readJsonBody(request)) as Partial<SubmitExamRequest> & {
      attemptId?: string;
      idempotencyKey?: string;
      timeSpentMs?: Record<string, number>;
      flaggedIds?: number[];
    };

    const isPracticeEnginePayload =
      typeof body.idempotencyKey === "string" ||
      body.timeSpentMs !== undefined ||
      body.flaggedIds !== undefined ||
      body.questionIds === undefined;

    if (isPracticeEnginePayload) {
      const idempotencyKey =
        (typeof body.idempotencyKey === "string" && body.idempotencyKey) ||
        headerKey ||
        pathAttemptId;
      const durationSec = validateExamDurationSec(body.durationSec ?? 0);
      const answers = Array.isArray(body.answers) ? validateExamAnswers(body.answers) : [];
      const questionIds = Array.isArray(body.questionIds)
        ? validateExamQuestionIds(body.questionIds)
        : undefined;
      const timeSpentMs: Record<number, number> = {};
      if (body.timeSpentMs && typeof body.timeSpentMs === "object") {
        for (const [k, v] of Object.entries(body.timeSpentMs)) {
          const qid = Number(k);
          if (Number.isInteger(qid) && typeof v === "number" && Number.isFinite(v) && v >= 0) {
            timeSpentMs[qid] = v;
          }
        }
      }
      const flaggedIds = Array.isArray(body.flaggedIds)
        ? body.flaggedIds.filter((n) => Number.isInteger(n) && n > 0)
        : undefined;

      const submitted = await submitPracticeExamAttempt(userId, pathAttemptId, {
        idempotencyKey,
        questionIds,
        durationSec,
        answers: answers.map((a) => ({
          questionId: a.questionId,
          selected: typeof a.selected === "string" ? a.selected : "",
        })),
        timeSpentMs,
        flaggedIds,
      });

      await QueryCache.invalidateIntelligence(userId);
      metric('exam.submitted', 1, { outcome: 'success', type: 'practice', engine: 'practice-engine' });
      const res = NextResponse.json({
        ...submitted,
        success: true,
        score: submitted.summary.percentage,
      });
      res.headers.set("X-Request-Id", requestId);
      res.headers.set("X-Response-Time", getTime() + "ms");
      applySecurityHeaders(res);
      return res;
    }

    // Legacy /api/exam/start path
    let attemptId = pathAttemptId;
    if (headerKey && headerKey !== pathAttemptId) {
      throw new AppError(
        400,
        "Idempotency-Key header must match URL attemptId.",
        "VALIDATION_ERROR",
      );
    }
    if (body.attemptId && body.attemptId !== pathAttemptId) {
      throw new AppError(400, "Body attemptId must match URL attemptId.", "VALIDATION_ERROR");
    }
    if (!attemptId) attemptId = headerKey || body.attemptId || "";

    const result = await submitExamAttempt(userId, {
      attemptId,
      questionIds: validateExamQuestionIds(body.questionIds),
      durationSec: validateExamDurationSec(body.durationSec),
      answers: validateExamAnswers(body.answers),
    });

    await QueryCache.invalidateIntelligence(userId);
    metric('exam.submitted', 1, { outcome: 'success', type: 'legacy', engine: 'exam-engine' });
    const resultId =
      (result as unknown as { resultId?: string }).resultId ?? result.attemptId;
    const res = NextResponse.json({
      result,
      success: true,
      attemptId: result.attemptId,
      status: "SUBMITTED" as const,
      resultId,
      score: result.summary.percentage,
      submittedAt: result.submittedAt,
    });
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    applySecurityHeaders(res);
    return res;
  } catch (err) {
    metric('exam.submitted', 1, { outcome: 'error', type: 'legacy', engine: 'exam-engine' });
    const res = toHttpResponse(err);
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    applySecurityHeaders(res);
    return res;
  }
}
