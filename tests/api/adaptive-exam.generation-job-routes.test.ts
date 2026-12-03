// @vitest-environment node
//
// Generation routes must never hand a QUEUED job back to a polling client that
// has no way to drive the retry itself.

import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUserIdMock, servicesMock } = vi.hoisted(() => ({
  getUserIdMock: vi.fn(),
  servicesMock: vi.fn(),
}));

vi.mock("~backend/services/user", () => ({
  getUserIdFromRequest: (...args: unknown[]) => getUserIdMock(...args),
  requireRole: vi.fn(),
}));
vi.mock("~backend/services/adaptive-exam/orchestrator-factory", () => ({
  createDefaultAdaptiveServices: (...args: unknown[]) => servicesMock(...args),
}));

import { POST as generatePaper } from "~app/api/adaptive-exam/generate-paper/route";
import { GET as jobStatus } from "~app/api/adaptive-exam/generation-job/[jobId]/route";

const base = {
  id: "job-1",
  userId: "candidate-1",
  blueprintId: "blueprint-1",
  status: "QUEUED",
  stage: "prepare",
  progress: 0,
  total: 7,
  attempts: 0,
  createdAt: "2026-11-28T00:00:00.000Z",
  updatedAt: "2026-11-28T00:00:00.000Z",
};

function request(body?: unknown): Request {
  return new Request("http://localhost/api/adaptive-exam/generate-paper", {
    method: "POST",
    headers: { "content-type": "application/json", "x-request-id": "req-test" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe("generation job routes drive retries", () => {
  beforeEach(() => {
    getUserIdMock.mockReset();
    servicesMock.mockReset();
    getUserIdMock.mockResolvedValue("candidate-1");
  });

  it("drives exactly one generation chunk per generate request", async () => {
    // Generation is chunked: the POST starts a chunk and returns QUEUED with
    // real progress; polling resumes from the checkpoint.
    const afterChunk = { ...base, status: "QUEUED", stage: "generate", progress: 1, total: 5 };
    const run = vi.fn().mockResolvedValueOnce(afterChunk);
    const enqueue = vi.fn(async () => base);
    servicesMock.mockResolvedValue({
      ports: {},
      generationJobs: { enqueue, run, get: vi.fn() },
      orchestrator: { getPaper: vi.fn() },
    });

    const response = await generatePaper(request({ blueprintId: "blueprint-1", idempotencyKey: "fixture-idem-key" }));
    expect(response.status).toBe(200);
    expect(run).toHaveBeenCalledTimes(1);
    const body = await response.json();
    expect(body.job.status).toBe("QUEUED");
    expect(body.job.progress).toBe(1);
    expect(body.paper).toBeNull();
  });

  it("returns the paper when the first chunk completes it", async () => {
    const completed = { ...base, status: "COMPLETED", stage: "done", progress: 7, paperId: "paper-1" };
    const run = vi.fn().mockResolvedValueOnce(completed);
    servicesMock.mockResolvedValue({
      ports: {},
      generationJobs: { enqueue: vi.fn(async () => base), run, get: vi.fn() },
      orchestrator: { getPaper: vi.fn(async () => ({ id: "paper-1" })) },
    });

    const response = await generatePaper(request({ blueprintId: "blueprint-1", idempotencyKey: "fixture-idem-key-2" }));
    expect(response.status).toBe(200);
    expect(run).toHaveBeenCalledTimes(1);
    const body = await response.json();
    expect(body.job.status).toBe("COMPLETED");
    expect(body.paper.id).toBe("paper-1");
  });

  it("recovers a stale QUEUED job from the status poll", async () => {
    const completed = { ...base, status: "COMPLETED", stage: "done", progress: 7, paperId: "paper-1" };
    const run = vi.fn(async () => completed);
    servicesMock.mockResolvedValue({
      ports: {},
      generationJobs: { get: vi.fn(async () => base), run, enqueue: vi.fn() },
      orchestrator: { getPaper: vi.fn() },
    });

    const response = await jobStatus(
      new Request("http://localhost/api/adaptive-exam/generation-job/job-1", {
        headers: { "x-request-id": "req-test" },
      }),
      { params: Promise.resolve({ jobId: "job-1" }) },
    );
    expect(response.status).toBe(200);
    expect(run).toHaveBeenCalledTimes(1);
    expect((await response.json()).job.status).toBe("COMPLETED");
  });
});
