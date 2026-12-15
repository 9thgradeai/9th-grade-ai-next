// @vitest-environment node
//
// /api/practice/submit route test: the Question Bank practice flow must accept
// any subset of answers, including none (answer-key reveal).

import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "~app/api/practice/submit/route";
import { signSession } from "~backend/auth";
import { resetRateLimitStore } from "~backend/rate-limit";
import { prisma } from "~backend/db";

const BASE = "https://app.example.com";
const EMAIL = "practice-submit@example.com";

function jsonRequest(body: unknown, cookie?: string): Request {
  return new Request(`${BASE}/api/practice/submit`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function sessionCookie(): Promise<string> {
  const token = await signSession({ email: EMAIL, ver: 0 });
  return `auth_token=${token}`;
}

beforeEach(async () => {
  vi.unstubAllEnvs();
  await resetRateLimitStore();
  vi.mocked(prisma.user.findUnique).mockReset();
  vi.mocked(prisma.questionAttempt.createMany).mockReset();
});

describe("POST /api/practice/submit", () => {
  it("rejects unauthenticated submissions", async () => {
    const res = await POST(jsonRequest({ answers: [] }));
    expect(res.status).toBe(401);
  });

  it("accepts an empty answers array without recording attempts", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "usr_practice",
      name: "Practice User",
      email: EMAIL,
      handle: "practiceuser",
      passwordHash: "x",
      tokenVersion: 0,
      role: "STUDENT",
      createdAt: new Date("2026-01-01T00:00:00Z"),
    } as never);

    const res = await POST(jsonRequest({ answers: [] }, await sessionCookie()));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      summary: { correct: 0, total: 0, score: 0, pointsEarned: 0 },
    });
    expect(prisma.questionAttempt.createMany).not.toHaveBeenCalled();
  });
});
