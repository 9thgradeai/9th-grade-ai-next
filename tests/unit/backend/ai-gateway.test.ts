import { describe, it, expect, afterEach, vi } from "vitest";
import { resolveModelName } from "~backend/ai/router";
import { resolveCandidatesForModelTask } from "~backend/ai/providers/registry";
import { GatewayProvider, gatewayModel, gatewaySolverModel } from "~backend/ai/providers/gateway";

/** OpenAI-compatible completion body, as consumed by `generateText`. */
function completionResponse(content: string): Response {
  return new Response(JSON.stringify({
    id: "gen_test",
    object: "chat.completion",
    created: 1,
    model: "nvidia/nemotron-3.5-lightning-free",
    choices: [{
      index: 0,
      finish_reason: "stop",
      message: { role: "assistant", content },
    }],
    usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
  }), { status: 200, headers: { "content-type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Vercel AI Gateway routing", () => {
  it("resolves the free Nemotron model by default and honors env overrides", () => {
    vi.stubEnv("AI_GATEWAY_MODEL", "");
    expect(resolveModelName("gateway", "primary")).toBe("nvidia/nemotron-3.5-lightning-free");
    expect(gatewayModel()).toBe("nvidia/nemotron-3.5-lightning-free");

    vi.stubEnv("AI_GATEWAY_MODEL", "nvidia/nemotron-3.5-lightning");
    expect(resolveModelName("gateway", "primary")).toBe("nvidia/nemotron-3.5-lightning");
  });

  it("leads Adaptive Exam generation with the gateway provider", () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "vck_test");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("AI_GATEWAY_MODEL", "nvidia/nemotron-3.5-lightning-free");

    const candidates = resolveCandidatesForModelTask("question_generation");
    expect(candidates[0]?.name).toBe("gateway");
    expect(candidates[0]?.provider.model).toBe("nvidia/nemotron-3.5-lightning-free");
    expect(candidates[candidates.length - 1]?.name).toBe("mock");
  });

  it("uses a different model for the independent solver", () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "vck_test");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("AI_GATEWAY_MODEL", "nvidia/nemotron-3.5-lightning-free");
    vi.stubEnv("AI_GATEWAY_SOLVER_MODEL", "openai/gpt-oss-20b");

    const generation = resolveCandidatesForModelTask("question_generation")[0];
    const verification = resolveCandidatesForModelTask("exam_generation")[0];
    expect(verification?.name).toBe("gateway");
    expect(verification?.provider.model).toBe("openai/gpt-oss-20b");
    expect(verification?.provider.model).not.toBe(generation?.provider.model);
    expect(gatewaySolverModel()).toBe("openai/gpt-oss-20b");
  });

  it("does not add a gateway candidate without a key or base URL, or for image tasks", () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    vi.stubEnv("AI_GATEWAY_BASE_URL", "");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(resolveCandidatesForModelTask("question_generation").map((c) => c.name)).toEqual(["mock"]);

    vi.stubEnv("AI_GATEWAY_API_KEY", "vck_test");
    expect(resolveCandidatesForModelTask("question_generation", { image: true }).map((c) => c.name)).not.toContain("gateway");
  });

  it("treats a keyless self-hosted base URL as configured", () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    vi.stubEnv("AI_GATEWAY_BASE_URL", "https://audience-hay-pierce-reduce.trycloudflare.com/v1");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const candidates = resolveCandidatesForModelTask("question_generation");
    expect(candidates[0]?.name).toBe("gateway");
  });

  it("labels results with the gateway provider name", () => {
    const provider = new GatewayProvider("vck_test", "nvidia/nemotron-3.5-lightning-free");
    expect(provider.name).toBe("gateway");
    expect(provider.model).toBe("nvidia/nemotron-3.5-lightning-free");
    expect(provider.supportsVision).toBe(false);
  });

  it("disables reasoning so Nemotron's answer fits the generation token budget", async () => {
    let sent: Record<string, unknown> = {};
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = input instanceof Request ? input : new Request(input, init);
      sent = JSON.parse(await request.text()) as Record<string, unknown>;
      return completionResponse('{"ok":true}');
    }));

    const provider = new GatewayProvider("vck_test", "nvidia/nemotron-3.5-lightning-free");
    const result = await provider.generate({
      system: "Return JSON",
      messages: [{ role: "user", content: "hi" }],
      maxTokens: 100,
    });

    expect(result.text).toBe('{"ok":true}');
    expect(sent.reasoning).toEqual({ enabled: false });
    expect(sent.model).toBe("nvidia/nemotron-3.5-lightning-free");
  });
});
