// @vitest-environment node
//
// The streaming practice endpoint must never leak a correct option or an
// explanation, and must keep the same auth/validation boundary as V2.

import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUserIdMock, practiceServiceMock } = vi.hoisted(() => ({
  getUserIdMock: vi.fn(),
  practiceServiceMock: vi.fn(),
}));

vi.mock("~backend/services/user", () => ({
  getUserIdFromRequest: (...args: unknown[]) => getUserIdMock(...args),
  requireRole: vi.fn(),
}));

vi.mock("~app/api/adaptive-exam/_shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~app/api/adaptive-exam/_shared")>();
  return { ...actual, adaptivePracticeService: (...args: unknown[]) => practiceServiceMock(...args) };
});

import { POST as generate } from "~app/api/adaptive-exam/practice/generate/route";
import { POST as submit } from "~app/api/adaptive-exam/practice/[practiceSetId]/submit/route";

const validBody = {
  profileId: "BCS_PRELIMINARY",
  difficulty: "MEDIUM",
};

function request(body: unknown): Request {
  return new Request("http://localhost/api/adaptive-exam/practice/generate", {
    method: "POST",
    headers: { "content-type": "application/json", "x-request-id": "req-test" },
    body: JSON.stringify(body),
  });
}

const meta = {
  practiceSetId: "set-1",
  profileId: "BCS_PRELIMINARY",
  family: "BCS",
  subjectId: "GK",
  topicArea: "GK",
  difficulty: "MEDIUM",
  adaptationReason: "no performance signal; requested difficulty kept",
  provider: "gateway",
  model: "nvidia/nemotron-3.5-lightning-free",
  mock: false,
  count: 1,
  promptVersion: "adaptive-practice-v1",
  usage: { inputTokens: 10, outputTokens: 5, costUsd: 0, durationMs: 20 },
};

function service(overrides: Record<string, unknown> = {}) {
  return {
    generate: vi.fn(async (_input: unknown, emit: (q: unknown) => void) => {
      emit({
        position: 1,
        questionId: "q_abc123",
        question: "What is 2+2?",
        options: { A: "3", B: "4", C: "5", D: "6" },
        difficulty: "MEDIUM",
        topicArea: "GK",
        provider: "gateway",
        model: "nvidia/nemotron-3.5-lightning-free",
        mock: false,
      });
      return meta;
    }),
    submit: vi.fn(async () => ({
      practiceSetId: "set-1",
      correct: 1,
      total: 1,
      percentage: 100,
      nextDifficulty: "HARD",
      reviews: [{ position: 1, correctOption: "B", explanation: "4", method: "independent-solver" }],
    })),
    ...overrides,
  };
}

describe("adaptive practice routes", () => {
  beforeEach(() => {
    getUserIdMock.mockReset();
    practiceServiceMock.mockReset();
    getUserIdMock.mockResolvedValue("candidate-1");
  });

  it("rejects unauthenticated and invalid requests before opening a stream", async () => {
    getUserIdMock.mockResolvedValueOnce(null);
    expect((await generate(request(validBody))).status).toBe(401);

    const missing = await generate(request({ profileId: "BCS_PRELIMINARY" }));
    expect(missing.status).toBe(400);
    const badPerformance = await generate(request({ ...validBody, userPerformance: 140 }));
    expect(badPerformance.status).toBe(400);
  });

  it("streams NDJSON frames with no answer key", async () => {
    practiceServiceMock.mockResolvedValue(service());
    const response = await generate(request(validBody));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    const text = await response.text();
    expect(text).not.toContain("correctOption");
    expect(text).not.toContain("explanation");

    const frames = text.trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(frames.map((frame) => frame.type)).toEqual(["progress", "question", "meta"]);
    expect(frames[2]).toMatchObject({ practiceSetId: "set-1", provider: "gateway" });
  });

  it("reports generation failure as an in-stream error frame", async () => {
    practiceServiceMock.mockResolvedValue(service({
      generate: vi.fn(async () => {
        throw new Error("No question passed verification and dedupe.");
      }),
    }));
    const response = await generate(request(validBody));
    const frames = (await response.text()).trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(frames.at(-1)).toMatchObject({ type: "error" });
  });

  it("validates submit payloads and releases reviews only on submit", async () => {
    practiceServiceMock.mockResolvedValue(service());
    const bad = await submit(
      request({ answers: [{ position: 9, option: "A" }] }),
      { params: Promise.resolve({ practiceSetId: "set-1" }) },
    );
    expect(bad.status).toBe(400);

    const ok = await submit(
      request({ answers: [{ position: 1, option: "B" }] }),
      { params: Promise.resolve({ practiceSetId: "set-1" }) },
    );
    expect(ok.status).toBe(200);
    expect((await ok.json()).result.reviews[0]).toMatchObject({ correctOption: "B" });
  });
});
