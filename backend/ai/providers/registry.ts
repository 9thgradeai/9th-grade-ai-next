// ModelRouter — maps an AI task to a concrete provider/model.
// The application depends on this, never on Groq/Anthropic directly.
// Strategy: open-source primary (Groq gpt-oss-120b) with optional hosted
// fallback (Anthropic), and a clearly-labelled mock when no key is set.
// Provider/model selection honors the unified router config (AI_PROVIDER,
// AI_MODEL_PRIMARY / AI_MODEL_FAST) — see ~backend/ai/router.
//
// Circuit breaker integration: each provider is checked against the circuit
// breaker before being offered as a candidate. Providers in OPEN state are
// skipped; HALF_OPEN providers are tried as a last resort before mock.

import "server-only";

import { candidateOrder, resolveModelName, tierForTask, type ModelTask } from "../router";
import type { AITask } from "../types";
import { isCircuitClosed, recordSuccess, recordFailure, type CircuitBreakerConfig } from "../infrastructure/circuit-breaker";
import { recordProviderFailover } from "../infrastructure/metrics";
import { GroqProvider, isGroqConfigured, getExplainApiKey, isExplainGroqConfigured } from "./groq";
import { GatewayProvider, isGatewayConfigured, gatewaySolverModel } from "./gateway";
import { AnthropicProvider, isAnthropicConfigured } from "./anthropic";
import { MockProvider } from "./mock";
import type { LLMProvider, LLMProviderName } from "./types";

const cache = new Map<string, LLMProvider>();

function getProvider(name: LLMProviderName, seed: string, apiKeyOverride?: string): LLMProvider {
  const cacheKey = apiKeyOverride ? `${name}:${seed}:explain` : `${name}:${seed}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  let provider: LLMProvider;
  switch (name) {
    case "groq":
      provider = new GroqProvider((apiKeyOverride ?? process.env.GROQ_API_KEY) as string, seed);
      break;
    case "gateway":
      provider = new GatewayProvider(process.env.AI_GATEWAY_API_KEY as string, seed);
      break;
    case "anthropic":
      provider = new AnthropicProvider(process.env.ANTHROPIC_API_KEY as string, seed);
      break;
    case "mock":
      provider = new MockProvider(seed);
      break;
  }
  cache.set(cacheKey, provider);
  return provider;
}

export type ModelSelection = {
  provider: LLMProvider;
  name: LLMProviderName;
};

/**
 * Build the ordered candidate list for a provider order. Each real provider is
 * constructed with its own resolved model name (tier-aware). The last candidate
 * is always the clearly-labelled mock. Providers whose circuit breaker is OPEN
 * are skipped to avoid wasting time on a known-unhealthy provider.
 */
function buildSelections(
  order: LLMProviderName[],
  modelFor: (provider: Exclude<LLMProviderName, "mock">) => string,
  task: string,
  mockTask: string = task,
): ModelSelection[] {
  const out: ModelSelection[] = [];
  for (const name of order) {
    if (name === "mock") {
      out.push({ provider: getProvider("mock", mockTask), name: "mock" });
      break;
    }
    const configured =
      name === "groq" ? isGroqConfigured() : name === "gateway" ? isGatewayConfigured() : isAnthropicConfigured();
    if (!configured) continue;
    // Circuit breaker: skip providers whose circuit is OPEN
    if (!isCircuitClosed(name)) continue;
    out.push({ provider: getProvider(name, modelFor(name)), name });
  }
  // Guarantee a mock fallback even if no real provider was configured.
  if (out.length === 0 || out[out.length - 1].name !== "mock") {
    out.push({ provider: getProvider("mock", mockTask), name: "mock" });
  }
  warnIfMockOnly(out);
  return out;
}

// One-time, actionable server log when every turn would fall back to mock:
// names the missing env vars, or points at the circuit breaker when keys ARE
// set (the per-provider failure lines above carry the real error).
let mockOnlyWarned = false;
function warnIfMockOnly(out: ModelSelection[]): void {
  if (mockOnlyWarned || out.some((s) => s.name !== "mock")) return;
  mockOnlyWarned = true;
  const missing = [
    !isGroqConfigured() ? "GROQ_API_KEY" : null,
    !isAnthropicConfigured() ? "ANTHROPIC_API_KEY" : null,
  ].filter((v): v is string => v !== null);
  if (missing.length > 0) {
    console.warn(
      `[ai] No AI provider configured (missing: ${missing.join(", ")}). ` +
        "Responses will be labelled mocks until a key is set and the server restarted.",
    );
  } else {
    console.warn(
      "[ai] All configured AI providers were skipped (circuit open after repeated failures) — " +
        "falling back to labelled mocks. See the earlier [ai:*] provider failure lines for the cause.",
    );
  }
}

/**
 * Report provider success/failure to the circuit breaker.
 * Called by application services after each LLM call.
 */
export function reportProviderOutcome(
  providerName: LLMProviderName,
  success: boolean,
): void {
  if (providerName === "mock") return;
  if (success) {
    recordSuccess(providerName);
  } else {
    recordFailure(providerName);
  }
}

/**
 * Resolve an ordered list of provider candidates for a task. The application
 * layer tries each in turn (runtime failover) and only falls back to the next
 * on a real provider error — so a provider outage degrades gracefully instead
 * of erroring.
 *
 * Ordering honors AI_PROVIDER (when set); otherwise preserves the historical
 * defaults (solver: Anthropic first; tutor/assistant: Groq first). Models use
 * the primary tier (existing endpoints are reasoning-heavy).
 */
export function resolveModelCandidates(
  task: AITask,
  opts?: { image?: boolean; mockTask?: string },
): ModelSelection[] {
  const { image = false } = opts ?? {};
  const order = candidateOrder({ solverLike: task === "solver", image });
  return buildSelections(
    order,
    (provider) => resolveModelName(provider, "primary"),
    task,
    opts?.mockTask,
  );
}

/**
 * Candidate chain for MCQ explanations (AI Exp. buttons). Groq leads with the
 * dedicated GROQ_API_KEY_EXPLAIN key (falling back to GROQ_API_KEY when the
 * dedicated key is unset), so explanation traffic never touches the
 * Assistant's quota — then Anthropic, then the labelled mock.
 */
export function resolveExplainCandidates(): ModelSelection[] {
  const out: ModelSelection[] = [];
  const model = resolveModelName("groq", "primary");
  if (isExplainGroqConfigured() && isCircuitClosed("groq")) {
    out.push({ provider: getProvider("groq", model, getExplainApiKey()), name: "groq" });
  }
  if (isAnthropicConfigured() && isCircuitClosed("anthropic")) {
    out.push({
      provider: getProvider("anthropic", resolveModelName("anthropic", "primary")),
      name: "anthropic",
    });
  }
  out.push({ provider: getProvider("mock", "explain"), name: "mock" });
  return out;
}

/**
 * Tier-aware candidate resolution for a ModelTask (the agent loop). Fast-tier
 * tasks resolve to AI_MODEL_FAST (or the provider fast default), everything
 * else to AI_MODEL_PRIMARY — while the provider failover chain stays intact.
 */
export function resolveCandidatesForModelTask(
  task: ModelTask,
  opts?: { image?: boolean },
): ModelSelection[] {
  const { image = false } = opts ?? {};
  let order = candidateOrder({ image });
  // Adaptive Exam only: when a gateway key is present, lead with the Vercel AI
  // Gateway for generation and verification. Other AI surfaces keep their
  // existing provider order.
  if (!image && (task === "question_generation" || task === "exam_generation") && isGatewayConfigured()) {
    order = ["gateway", ...order.filter((name) => name !== "gateway")];
  }
  const tier = tierForTask(task);
  const modelFor = (provider: Exclude<LLMProviderName, "mock">): string => {
    // Independent solver must not reuse the generator's model.
    if (provider === "gateway" && task === "exam_generation") return gatewaySolverModel();
    return resolveModelName(provider, tier);
  };
  return buildSelections(order, modelFor, "agent");
}

/**
 * Resolve a provider for a task (primary candidate only).
 */
export function resolveModel(task: AITask, opts?: { image?: boolean; mockTask?: string }): ModelSelection {
  return resolveModelCandidates(task, opts)[0];
}

/** Provider name for a task with the same resolution order (cheap check). */
export function resolvedProviderName(
  task: AITask,
  opts?: { image?: boolean; mockTask?: string },
): LLMProviderName {
  return resolveModel(task, opts).name;
}