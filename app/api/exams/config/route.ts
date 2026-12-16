import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "~backend/services/user";
import { getPracticeConfigTree, type PracticeDifficultyFilter } from "~backend/services/practice-engine";
import { AppError, toHttpResponse } from "~backend/errors";
import { applySecurityHeaders, getRequestId, startTiming } from "../../_middleware";

const ALLOWED_DIFFICULTIES = new Set<PracticeDifficultyFilter>(["ALL", "EASY", "MEDIUM", "HARD"]);

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const getTime = startTiming();

  try {
    const userId = await getUserIdFromRequest(request).catch(() => null);
    const { searchParams } = new URL(request.url);
    const ecosystem = searchParams.get("ecosystem");
    const rawDiff = (searchParams.get("difficulty") ?? "ALL").trim().toUpperCase();
    if (!ALLOWED_DIFFICULTIES.has(rawDiff as PracticeDifficultyFilter)) {
      throw new AppError(400, "difficulty must be ALL, EASY, MEDIUM, or HARD.", "VALIDATION_ERROR");
    }

    const pyqOnly = searchParams.get("pyqOnly") === "true";
    const unseenOnly = searchParams.get("unseenOnly") === "true";
    const weakOnly = searchParams.get("weakOnly") === "true";

    const config = await getPracticeConfigTree(userId, {
      ecosystem,
      difficulty: rawDiff as PracticeDifficultyFilter,
      pyqOnly,
      unseenOnly,
      weakOnly,
    });

    const res = NextResponse.json(config);
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    res.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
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
