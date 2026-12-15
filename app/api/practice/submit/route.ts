import { NextResponse } from "next/server";
import { submitPracticeAnswers, type SubmittedAnswer } from "~backend/services/activity";
import { getUserIdFromRequest } from "~backend/services/user";
import { assertSubmitAllowed } from "~backend/rate-limit";
import { AppError, toHttpResponse } from "~backend/errors";
import { validateSubmittedAnswers } from "~backend/validation";
import { QueryCache } from "~backend/infrastructure/cache/query-cache";
import {
  getRequestId,
  startTiming,
  applySecurityHeaders,
  assertSameOrigin,
} from "../../_middleware";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const getTime = startTiming();

  try {
    assertSameOrigin(request);

    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      throw new AppError(401, "Unauthorized", "AUTH_UNAUTHORIZED");
    }
    await assertSubmitAllowed(userId);

    const body = (await request.json().catch(() => ({}))) as { answers?: SubmittedAnswer[]; ecosystem?: string };
    // Question Bank practice lets learners submit any subset — including none —
    // so they can review the answer key without answering first. Daily quiz and
    // exam submissions keep the strict non-empty contract.
    validateSubmittedAnswers(body.answers, { allowEmpty: true });

    const summary = await submitPracticeAnswers(userId, body.answers, body.ecosystem ?? null);
    // Fresh attempts change every aggregate the intelligence endpoint serves.
    await QueryCache.invalidateIntelligence(userId);
    const res = NextResponse.json({ summary });
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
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
