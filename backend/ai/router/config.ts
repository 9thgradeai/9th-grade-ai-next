// AI model configuration — single source of truth for provider/model selection.
// Reads from env so provider/model swaps are configuration changes, not code edits:
//   AI_PROVIDER          - preferred provider: "groq" | "anthropic" (optional)
//   AI_MODEL_PRIMARY     - model name for primary-tier tasks (overrides provider default)
//   AI_MODEL_FAST        - model name for fast-tier tasks (overrides provider default)
//   AI_TEMPERATURE       - default sampling temperature
//   AI_MAX_OUTPUT_TOKENS - default max output tokens
//   AI_REASONING_EFFORT  - "low" | "medium" | "high"

import "server-only";

export type AIProviderName = "groq" | "anthropic" | "gateway";
export type AITier = "fast" | "primary";

export const AI_CONFIG = {
  provider: process.env.AI_PROVIDER as AIProviderName | "",
  modelPrimary: process.env.AI_MODEL_PRIMARY ?? "",
  modelFast: process.env.AI_MODEL_FAST ?? "",
  temperature: process.env.AI_TEMPERATURE ? Number(process.env.AI_TEMPERATURE) : undefined,
  maxOutputTokens: process.env.AI_MAX_OUTPUT_TOKENS
    ? Number(process.env.AI_MAX_OUTPUT_TOKENS)
    : undefined,
  reasoningEffort: (process.env.AI_REASONING_EFFORT ?? "medium") as "low" | "medium" | "high",
};

/**
 * Resolve the concrete model name for a provider + tier.
 *
 * Priority:
 *  1. Unified `AI_MODEL_PRIMARY` / `AI_MODEL_FAST` (applies to whichever provider is active).
 *  2. Legacy provider-specific env (`AI_GROQ_MODEL` / `AI_ANTHROPIC_MODEL`).
 *  3. Provider default (open-source Groq / hosted Claude).
 */
export function resolveModelName(provider: AIProviderName, tier: AITier): string {
  // The gateway can point at a self-hosted OpenAI-compatible server, whose
  // model ids are local to that server (e.g. an Ollama HF tag). A generic
  // `AI_MODEL_PRIMARY` such as "qwen3.8-27b-uncensored" is a *display* name,
  // not a valid id there, so the gateway-specific env must win. Vercel's
  // hosted gateway keeps the documented global-override behavior.
  if (provider === "gateway" && process.env.AI_GATEWAY_MODEL) {
    return process.env.AI_GATEWAY_MODEL;
  }
  const global = tier === "primary" ? AI_CONFIG.modelPrimary : AI_CONFIG.modelFast;
  if (global) return global;
  if (provider === "groq") return process.env.AI_GROQ_MODEL ?? "openai/gpt-oss-120b";
  if (provider === "gateway") return process.env.AI_GATEWAY_MODEL || "nvidia/nemotron-3.5-lightning-free";
  return process.env.AI_ANTHROPIC_MODEL ?? "claude-sonnet-4-6";
}

/**
 * Resolve the sampling temperature for an LLM call. Honors `AI_TEMPERATURE`
 * when set; otherwise returns a deterministic profile so responses stay
 * consistent across prompt types instead of drifting with provider SDK defaults.
 */
export function resolveTemperature(): number {
  const t = AI_CONFIG.temperature;
  if (t !== undefined && Number.isFinite(t) && t >= 0 && t <= 2) return t;
  // Default profile: low temperature keeps factual exam answers grounded and
  // consistent while still allowing natural, varied phrasing.
  return 0.4;
}