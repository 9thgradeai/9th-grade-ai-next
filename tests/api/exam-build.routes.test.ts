// @vitest-environment node
//
// /api/exam/build route tests — the HTTP seam for custom exam construction.
// Regression guard: the strict body allowlist once rejected `difficulty`,
// which the Custom Exam tab always sends, so every build 400'd with
// "Unknown field: difficulty." while the service itself supports the band.

import { describe, it, expect, beforeEach, vi } from "vitest";

const { getUserIdMock, buildCustomExamMock } = vi.hoisted(() => ({
  getUserIdMock: vi.fn(),
  buildCustomExamMock: vi.fn(),
}));

vi.mock("~backend/services/user", () => ({
  getUserIdFromRequest: (...args: unknown[]) => getUserIdMock(...args),
  requireRole: vi.fn(),
}));

vi.mock("~backend/services/exam", () => ({
  buildCustomExam: (...args: unknown[]) => buildCustomExamMock(...args),
}));

import { POST as buildPOST } from "~app/api/exam/build/route";
import { resetRateLimitStore } from "~backend/rate-limit";

const BASE = "http://localhost";

function buildRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${BASE}/api/exam/build`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const validBody = {
  subjects: [{ subjectId: 1, paths: ["ভাষা/বানান ও শুদ্ধি"], count: 10 }],
  questionCount: 10,
  durationSec: 600,
};

const builtExam = {
  examId: "exam-1",
  questions: [],
  totalQuestions: 0,
  requested: 10,
  available: 10,
  shortfall: 0,
  durationSec: 600,
  config: validBody,
};

beforeEach(() => {
  vi.clearAllMocks();
  getUserIdMock.mockResolvedValue("usr_build");
  buildCustomExamMock.mockResolvedValue(builtExam);
  return resetRateLimitStore();
});

describe("POST /api/exam/build", () => {
  it("rejects unauthenticated requests with 401", async () => {
    getUserIdMock.mockResolvedValue(null);
    const res = await buildPOST(buildRequest(validBody));
    expect(res.status).toBe(401);
    expect(buildCustomExamMock).not.toHaveBeenCalled();
  });

  it("rejects unknown fields with 400", async () => {
    const res = await buildPOST(buildRequest({ ...validBody, nope: 1 }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { code?: string };
    expect(body.code).toBe("VALIDATION_ERROR");
    expect(buildCustomExamMock).not.toHaveBeenCalled();
  });

  it("accepts a difficulty band and forwards it uppercased", async () => {
    const res = await buildPOST(buildRequest({ ...validBody, difficulty: "easy" }));
    expect(res.status).toBe(200);
    expect(buildCustomExamMock).toHaveBeenCalledTimes(1);
    const cfg = buildCustomExamMock.mock.calls[0][0] as { difficulty?: string };
    expect(cfg.difficulty).toBe("EASY");
  });

  it("normalizes the dashboard's ALL band to an absent (mixed pool) filter", async () => {
    const res = await buildPOST(buildRequest({ ...validBody, difficulty: "ALL" }));
    expect(res.status).toBe(200);
    const cfg = buildCustomExamMock.mock.calls[0][0] as { difficulty?: string };
    expect(cfg.difficulty).toBeUndefined();
  });

  it("builds a mixed-pool exam when difficulty is omitted entirely", async () => {
    const res = await buildPOST(buildRequest(validBody));
    expect(res.status).toBe(200);
    expect(buildCustomExamMock).toHaveBeenCalledTimes(1);
    const cfg = buildCustomExamMock.mock.calls[0][0] as { difficulty?: string };
    expect(cfg.difficulty).toBeUndefined();
  });

  it("rejects a difficulty value outside the supported bands with 400", async () => {
    const res = await buildPOST(buildRequest({ ...validBody, difficulty: "NIGHTMARE" }));
    expect(res.status).toBe(400);
    expect(buildCustomExamMock).not.toHaveBeenCalled();
  });

  it("rejects a non-string difficulty with 400", async () => {
    const res = await buildPOST(buildRequest({ ...validBody, difficulty: 3 }));
    expect(res.status).toBe(400);
    expect(buildCustomExamMock).not.toHaveBeenCalled();
  });

  it("rejects an empty subjects array with 400", async () => {
    const res = await buildPOST(buildRequest({ ...validBody, subjects: [] }));
    expect(res.status).toBe(400);
    expect(buildCustomExamMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid JSON body with 400", async () => {
    const res = await buildPOST(
      new Request(`${BASE}/api/exam/build`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not json",
      }),
    );
    expect(res.status).toBe(400);
    expect(buildCustomExamMock).not.toHaveBeenCalled();
  });
});
