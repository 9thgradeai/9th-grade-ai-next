import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "~backend/services/user";
import { checkInstantQuestionAnswer } from "~backend/services/exam-attempt";
import { AppError, toHttpResponse } from "~backend/errors";
import {
  applySecurityHeaders,
  assertSameOrigin,
  getRequestId,
  readJsonBody,
  startTiming,
} from "../../../_middleware";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const requestId = getRequestId(request);
  const getTime = startTiming();

  try {
    assertSameOrigin(request);
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      throw new AppError(401, "Unauthorized", "AUTH_UNAUTHORIZED");
    }
    const { attemptId } = await params;
    const body = (await readJsonBody(request)) as {
      questionId?: unknown;
      selected?: unknown;
    };

    if (!Number.isInteger(body.questionId) || (body.questionId as number) <= 0) {
      throw new AppError(400, "questionId must be a positive integer.", "VALIDATION_ERROR");
    }
    if (typeof body.selected !== "string" || body.selected.trim().length === 0) {
      throw new AppError(400, "selected option must be a non-empty string.", "VALIDATION_ERROR");
    }

    const feedback = await checkInstantQuestionAnswer(
      userId,
      attemptId,
      body.questionId as number,
      body.selected,
    );

    const res = NextResponse.json(feedback);
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    applySecurityHeaders(res);
    return res;
  } catch (err) {
    if (err instanceof SyntaxError) {
      err = new AppError(400, "Invalid JSON body.", "VALIDATION_ERROR");
    }
    const res = toHttpResponse(err);
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    applySecurityHeaders(res);
    return res;
  }
}
