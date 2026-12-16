import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "~backend/services/user";
import { getExamAttemptState } from "~backend/services/exam-attempt";
import { AppError, toHttpResponse } from "~backend/errors";
import { applySecurityHeaders, getRequestId, startTiming } from "../../_middleware";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const requestId = getRequestId(request);
  const getTime = startTiming();

  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      throw new AppError(401, "Unauthorized", "AUTH_UNAUTHORIZED");
    }
    const { attemptId } = await params;
    const state = await getExamAttemptState(userId, attemptId);

    const res = NextResponse.json(state);
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    res.headers.set("Cache-Control", "no-store");
    applySecurityHeaders(res);
    return res;
  } catch (err) {
    const res = toHttpResponse(err);
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    applySecurityHeaders(res);
    return res;
  }
}
