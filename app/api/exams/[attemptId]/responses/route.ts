import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "~backend/services/user";
import { saveExamAttemptResponses } from "~backend/services/exam-attempt";
import { AppError, toHttpResponse } from "~backend/errors";
import {
  applySecurityHeaders,
  assertSameOrigin,
  getRequestId,
  readJsonBody,
  startTiming,
} from "../../../_middleware";

async function handleResponseSync(
  request: Request,
  params: Promise<{ attemptId: string }>,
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
      answers?: Record<string, string>;
      flaggedIds?: number[];
      timeSpentMs?: Record<string, number>;
      currentIndex?: number;
    };

    const result = await saveExamAttemptResponses(userId, attemptId, {
      answers: body.answers && typeof body.answers === "object" ? body.answers : undefined,
      flaggedIds: Array.isArray(body.flaggedIds) ? body.flaggedIds : undefined,
      timeSpentMs:
        body.timeSpentMs && typeof body.timeSpentMs === "object" ? body.timeSpentMs : undefined,
      currentIndex: typeof body.currentIndex === "number" ? body.currentIndex : undefined,
    });

    const res = NextResponse.json(result);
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  return handleResponseSync(request, context.params);
}

// `navigator.sendBeacon` always sends HTTP POST on pagehide/beforeunload.
export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  return handleResponseSync(request, context.params);
}
