// @vitest-environment node
//
// The generation adapter is the seam where the Vercel AI Gateway's Nemotron
// output enters Adaptive Exam. These tests pin the hardening that lets a real
// gateway batch through without weakening the shape gate.

import { beforeEach, describe, expect, it, vi } from "vitest";

const { resolveCandidates, reportOutcome, generate } = vi.hoisted(() => ({
  resolveCandidates: vi.fn(),
  reportOutcome: vi.fn(),
  generate: vi.fn(),
}));

vi.mock("~backend/ai/providers/registry", () => ({
  resolveCandidatesForModelTask: resolveCandidates,
  reportProviderOutcome: reportOutcome,
}));

import { createAiGenerationAdapter } from "~backend/services/adaptive-exam/ai-generation-adapter";

const REQUEST = {
  profileId: "BCS_PRELIMINARY",
  profileVersion: 1,
  subjectId: "bcs.bangla",
  language: "bn",
  difficulty: "MEDIUM",
  count: 5,
  sourceType: "ORIGINAL" as const,
  instructions: "test",
  requestId: "request-1",
  userId: "user-1",
};

function question(index: number) {
  return {
    questionText: `Question ${index + 1} about Bangla grammar?`,
    options: { A: "a", B: "b", C: "c", D: "d" },
    correctOption: "A",
    explanation: "explanation",
    topicPath: "bcs.bangla",
    difficulty: "MEDIUM",
  };
}

function gatewayResult(text: string) {
  return {
    text,
    provider: "gateway",
    model: "nvidia/nemotron-3.5-lightning-free",
    inputTokens: 100,
    outputTokens: 200,
    estimatedCostUsd: 0,
  };
}

describe("adaptive generation adapter — gateway batch hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveCandidates.mockReturnValue([{ name: "gateway", provider: { generate } }]);
  });

  it("accepts a 5-question Nemotron batch that adds a stray top-level field", async () => {
    generate.mockResolvedValueOnce(
      gatewayResult(
        JSON.stringify({
          questions: Array.from({ length: 5 }, (_, index) => question(index)),
          format: "mcq_bn",
        }),
      ),
    );

    const result = await createAiGenerationAdapter().generate(REQUEST);

    expect(result.questions).toHaveLength(5);
    expect(result.provider).toBe("gateway");
    expect(result.model).toBe("nvidia/nemotron-3.5-lightning-free");
    expect(result.questions[0]?.provenance.generation?.mock).toBe(false);
    expect(reportOutcome).toHaveBeenCalledWith("gateway", true);
  });

  it("retries the same gateway provider when the first batch is truncated JSON", async () => {
    // A reasoning model can emit a repetitive, unterminated blob that eats the
    // whole token budget. That must not fail over to another provider before
    // one fresh attempt from the same gateway is tried.
    generate
      .mockResolvedValueOnce(gatewayResult('{"questions":[{"questionText":"unterminated'))
      .mockResolvedValueOnce(
        gatewayResult(
          JSON.stringify({ questions: Array.from({ length: 5 }, (_, index) => question(index)) }),
        ),
      );

    const result = await createAiGenerationAdapter().generate(REQUEST);

    expect(generate).toHaveBeenCalledTimes(2);
    expect(result.provider).toBe("gateway");
    expect(result.questions).toHaveLength(5);
    expect(reportOutcome).toHaveBeenCalledWith("gateway", true);
    expect(reportOutcome).not.toHaveBeenCalledWith("gateway", false);
  });

  it("does not publish a short batch — it retries, then fails loud", async () => {
    generate.mockResolvedValue(gatewayResult(JSON.stringify({ questions: [question(0)] })));

    await expect(createAiGenerationAdapter().generate(REQUEST)).rejects.toThrow(
      /expected 5/i,
    );
    expect(generate).toHaveBeenCalledTimes(2);
    expect(reportOutcome).toHaveBeenCalledWith("gateway", false);
  });
});
