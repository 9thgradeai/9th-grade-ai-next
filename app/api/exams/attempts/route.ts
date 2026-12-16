import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "~backend/services/user";
import { assertExamAttemptCreateAllowed } from "~backend/rate-limit";
import { AppError, toHttpResponse } from "~backend/errors";
import {
  createExamAttempt,
  type CreateExamAttemptInput,
  type NegativeMarkOption,
  type PracticeExamMode,
} from "~backend/services/exam-attempt";
import {
  applySecurityHeaders,
  assertSameOrigin,
  getRequestId,
  readJsonBody,
  startTiming,
} from "../../_middleware";

const ALLOWED_MODES = new Set<PracticeExamMode>(["quick", "custom", "official"]);
const ALLOWED_DIFFS = new Set(["ALL", "EASY", "MEDIUM", "HARD"]);
const ALLOWED_BLUEPRINTS = new Set(["bcs-preliminary", "bank-officer", "ntrca-9th"]);
const ALLOWED_NEG = new Set<NegativeMarkOption>([0, 0.25, 0.5]);

function validateCreateAttemptBody(body: unknown): CreateExamAttemptInput {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "Request body must be an object.", "VALIDATION_ERROR");
  }
  const b = body as Record<string, unknown>;
  const allowedKeys = new Set([
    "mode",
    "ecosystem",
    "blueprintId",
    "subjects",
    "questionCount",
    "durationSec",
    "markingScheme",
    "difficulty",
    "pyqOnly",
    "unseenOnly",
    "weakOnly",
    "instantFeedback",
    "viewMode",
    "idempotencyKey",
  ]);
  for (const k of Object.keys(b)) {
    if (!allowedKeys.has(k)) {
      throw new AppError(400, `Unknown field: ${k}.`, "VALIDATION_ERROR");
    }
  }

  if (typeof b.mode !== "string" || !ALLOWED_MODES.has(b.mode as PracticeExamMode)) {
    throw new AppError(400, "mode must be quick, custom, or official.", "VALIDATION_ERROR");
  }
  const mode = b.mode as PracticeExamMode;

  let blueprintId: CreateExamAttemptInput["blueprintId"] = null;
  if (b.blueprintId !== undefined && b.blueprintId !== null) {
    if (typeof b.blueprintId !== "string" || !ALLOWED_BLUEPRINTS.has(b.blueprintId)) {
      throw new AppError(400, "Invalid blueprintId.", "VALIDATION_ERROR");
    }
    blueprintId = b.blueprintId as CreateExamAttemptInput["blueprintId"];
  }

  let ecosystem: CreateExamAttemptInput["ecosystem"] = null;
  if (b.ecosystem !== undefined && b.ecosystem !== null) {
    if (b.ecosystem !== "BCS" && b.ecosystem !== "BANGLADESH_BANK") {
      throw new AppError(400, "Invalid ecosystem.", "VALIDATION_ERROR");
    }
    ecosystem = b.ecosystem;
  }

  let subjects: Array<{ subjectId: number; paths: string[] }> | undefined;
  if (mode !== "official") {
    if (!Array.isArray(b.subjects) || b.subjects.length === 0 || b.subjects.length > 30) {
      throw new AppError(400, "subjects must be a non-empty array.", "VALIDATION_ERROR");
    }
    subjects = b.subjects.map((item) => {
      if (!item || typeof item !== "object") {
        throw new AppError(400, "Each subject must be an object.", "VALIDATION_ERROR");
      }
      const s = item as Record<string, unknown>;
      if (!Number.isInteger(s.subjectId) || (s.subjectId as number) <= 0) {
        throw new AppError(400, "subjects[].subjectId must be a positive integer.", "VALIDATION_ERROR");
      }
      if (!Array.isArray(s.paths) || s.paths.some((p) => typeof p !== "string" || p.length > 500)) {
        throw new AppError(400, "subjects[].paths must be an array of strings.", "VALIDATION_ERROR");
      }
      return { subjectId: s.subjectId as number, paths: s.paths as string[] };
    });
  }

  if (!Number.isInteger(b.questionCount) || (b.questionCount as number) < 1 || (b.questionCount as number) > 200) {
    throw new AppError(400, "questionCount must be an integer between 1 and 200.", "VALIDATION_ERROR");
  }
  if (
    typeof b.durationSec !== "number" ||
    !Number.isFinite(b.durationSec) ||
    b.durationSec < 0 ||
    b.durationSec > 21600
  ) {
    throw new AppError(400, "durationSec must be between 0 and 21600.", "VALIDATION_ERROR");
  }

  let markingScheme: CreateExamAttemptInput["markingScheme"];
  if (b.markingScheme !== undefined) {
    if (!b.markingScheme || typeof b.markingScheme !== "object") {
      throw new AppError(400, "markingScheme must be an object.", "VALIDATION_ERROR");
    }
    const ms = b.markingScheme as Record<string, unknown>;
    if (typeof ms.negativeMarks !== "number" || !ALLOWED_NEG.has(ms.negativeMarks as NegativeMarkOption)) {
      throw new AppError(400, "markingScheme.negativeMarks must be 0, 0.25, or 0.5.", "VALIDATION_ERROR");
    }
    markingScheme = { positiveMarks: 1, negativeMarks: ms.negativeMarks as NegativeMarkOption };
  }

  let difficulty: CreateExamAttemptInput["difficulty"] = "ALL";
  if (b.difficulty !== undefined) {
    if (typeof b.difficulty !== "string" || !ALLOWED_DIFFS.has(b.difficulty.toUpperCase())) {
      throw new AppError(400, "Invalid difficulty filter.", "VALIDATION_ERROR");
    }
    difficulty = b.difficulty.toUpperCase() as CreateExamAttemptInput["difficulty"];
  }

  let viewMode: CreateExamAttemptInput["viewMode"] = "stepped";
  if (b.viewMode !== undefined && b.viewMode !== null) {
    if (b.viewMode !== "stepped" && b.viewMode !== "scroll") {
      throw new AppError(400, "Invalid viewMode.", "VALIDATION_ERROR");
    }
    viewMode = b.viewMode;
  }

  return {
    mode,
    ecosystem,
    blueprintId,
    subjects,
    questionCount: b.questionCount as number,
    durationSec: Math.floor(b.durationSec),
    markingScheme,
    difficulty,
    pyqOnly: Boolean(b.pyqOnly),
    unseenOnly: Boolean(b.unseenOnly),
    weakOnly: Boolean(b.weakOnly),
    instantFeedback: Boolean(b.instantFeedback),
    viewMode,
    idempotencyKey: typeof b.idempotencyKey === "string" ? b.idempotencyKey : undefined,
  };
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const getTime = startTiming();

  try {
    assertSameOrigin(request);
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      throw new AppError(401, "Unauthorized", "AUTH_UNAUTHORIZED");
    }
    await assertExamAttemptCreateAllowed(userId);

    const input = validateCreateAttemptBody(await readJsonBody(request));
    const attempt = await createExamAttempt(userId, input);

    const res = NextResponse.json(attempt, { status: 201 });
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", getTime() + "ms");
    res.headers.set("Cache-Control", "no-store");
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
