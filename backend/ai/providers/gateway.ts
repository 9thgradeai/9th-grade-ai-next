// Vercel AI Gateway provider — OpenAI-compatible gateway for the Adaptive
// Exam model (nvidia/nemotron-3.5-lightning-free). Reuses the existing
// @ai-sdk/groq OpenAI-compatible client with a gateway base URL, so no new
// dependency is required. Usage/cost stays truthful per model.

import "server-only";

import { generateText, streamText, type CoreMessage } from "ai";
import { createGroq } from "@ai-sdk/groq";
import { AppError } from "~backend/errors";
import { withRetry } from "../infrastructure/retry";
import type { AIMessageInput } from "../types";
import { resolveTemperature } from "../router";
import {
  type LLMProvider,
  type LLMRequest,
  type LLMResult,
  type LLMStreamResult,
  textStreamToAccumulatingStream,
} from "./types";

const DEFAULT_GATEWAY_BASE_URL = "https://ai-gateway.vercel.sh/v1";
const GATEWAY_BASE_URL = process.env.AI_GATEWAY_BASE_URL?.trim() || DEFAULT_GATEWAY_BASE_URL;
export const DEFAULT_GATEWAY_MODEL = "nvidia/nemotron-3.5-lightning-free";

/** True only for Vercel's hosted gateway, which understands the reasoning toggle. */
function isVercelHostedGateway(): boolean {
  try {
    return /(^|\.)ai-gateway\.vercel\.sh$/i.test(new URL(GATEWAY_BASE_URL).hostname);
  } catch {
    return false;
  }
}

/**
 * The gateway's Nemotron model is a heavy reasoner: its reasoning tokens are
 * counted against `maxTokens` BEFORE the JSON answer, so the adapter's 3.5k
 * budget was consumed entirely by reasoning and `result.text` came back empty.
 * The hosted gateway accepts `reasoning: { enabled: false }`, which keeps the
 * answer within budget and drops a 5-question batch from ~60–145s to ~14s.
 *
 * Self-hosted OpenAI-compatible servers (Ollama, vLLM, LM Studio) must NOT get
 * the Vercel-only field. Ollama thinking models (Qwen3.x and friends) ignore
 * both `/no_think` and `think:false` over `/v1`, but honor
 * `reasoning_effort: "none"`; without it a 27B reasoner spent >250s and
 * thousands of hidden tokens before emitting any JSON. They also need the abort
 * signal preserved, otherwise a hung generation ignores `LLMRequest.timeoutMs`.
 */
function createGatewayFetch(): typeof fetch {
  const hosted = isVercelHostedGateway();
  return async (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const raw = await request.clone().text();
    if (!raw) return fetch(request);
    let payload: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fetch(request);
      payload = parsed as Record<string, unknown>;
    } catch {
      return fetch(request);
    }
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    const reasoning = hosted
      ? { reasoning: { enabled: false } }
      : { reasoning_effort: "none" };
    const body = JSON.stringify({ ...payload, ...reasoning });
    // Some test/polyfill realms hand back a cross-realm AbortSignal, which
    // `new Request` rejects. Keep cancellation where the runtime supports it
    // and fall back to an unsignalled request otherwise.
    let patched: Request;
    try {
      patched = new Request(request.url, {
        method: request.method,
        headers,
        body,
        signal: request.signal,
      });
    } catch {
      patched = new Request(request.url, { method: request.method, headers, body });
    }
    return fetch(patched);
  };
}

// USD per 1K tokens from the AI Gateway model catalog. Unknown models report
// zero rather than inventing a price; docs note this accounting limitation.
const PRICING: Record<string, { input: number; output: number }> = {
  "nvidia/nemotron-3.5-lightning-free": { input: 0, output: 0 },
  "nvidia/nemotron-3.5-lightning": { input: 0.00006, output: 0.00016 },
  "nvidia/nemotron-3-super-120b-a12b": { input: 0.00015, output: 0.00065 },
  "openai/gpt-oss-20b": { input: 0.00003, output: 0.00014 },
  "openai/gpt-oss-120b": { input: 0.0001, output: 0.0005 },
};

export function gatewayModel(): string {
  return process.env.AI_GATEWAY_MODEL || DEFAULT_GATEWAY_MODEL;
}

function estimateTokens(input: string): number {
  return Math.max(1, Math.ceil(input.length / 4));
}

function toCoreMessages(messages: AIMessageInput[]): CoreMessage[] {
  return messages.map((m) => ({ role: m.role, content: m.content }));
}

export class GatewayProvider implements LLMProvider {
  readonly name = "gateway" as const;
  readonly model: string;
  readonly supportsVision = false;

  private client;

  constructor(apiKey?: string, model: string = gatewayModel()) {
    this.model = model;
    // Self-hosted OpenAI-compatible endpoints (Ollama, vLLM) usually need no
    // key. The SDK requires a non-empty string, so send a neutral placeholder.
    this.client = createGroq({
      apiKey: apiKey?.trim() || "not-required",
      baseURL: GATEWAY_BASE_URL,
      fetch: createGatewayFetch(),
    });
  }

  async generate(req: LLMRequest): Promise<LLMResult> {
    if (req.images && req.images.length > 0) {
      throw new AppError(400, "The configured AI Gateway model does not support images.", "MODEL_NO_VISION");
    }

    const { result: text } = await withRetry(
      async () => {
        // Streaming for self-hosted endpoints: Cloudflare-proxied tunnels drop
        // non-streaming requests that stay idle for ~100s (HTTP 524), and a
        // 5-question batch on a self-hosted 27B model routinely exceeds that.
        // Streaming keeps bytes flowing so the connection survives; the text is
        // accumulated and returned exactly like a blocking completion. Vercel's
        // gateway answers in seconds, so it keeps the simpler blocking call.
        const abortSignal = req.timeoutMs ? AbortSignal.timeout(req.timeoutMs) : undefined;
        let text: string;
        if (isVercelHostedGateway()) {
          const result = await generateText({
            model: this.client(this.model),
            system: req.system,
            messages: toCoreMessages(req.messages),
            maxTokens: req.maxTokens ?? 2048,
            temperature: req.temperature ?? resolveTemperature(),
            ...(abortSignal ? { abortSignal } : {}),
          });
          text = result.text;
        } else {
          const result = streamText({
            model: this.client(this.model),
            system: req.system,
            messages: toCoreMessages(req.messages),
            maxTokens: req.maxTokens ?? 2048,
            temperature: req.temperature ?? resolveTemperature(),
            ...(abortSignal ? { abortSignal } : {}),
          });
          let accumulated = "";
          for await (const delta of result.textStream) accumulated += delta;
          text = accumulated;
        }
        if (!text.trim()) {
          throw new AppError(502, "The AI provider returned an empty response.", "AI_EMPTY_RESPONSE");
        }
        return text;
      },
      {
        maxAttempts: 3,
        baseDelayMs: 500,
        maxDelayMs: 4_000,
        retryOn: (err) => err instanceof AppError && err.code === "AI_EMPTY_RESPONSE",
      },
      { provider: "gateway", model: this.model },
    );

    const inputTokens = estimateTokens(
      req.system + " " + req.messages.map((m) => m.content).join(" "),
    );
    const outputTokens = estimateTokens(text);
    const price = PRICING[this.model] ?? { input: 0, output: 0 };
    return {
      text,
      provider: this.name,
      model: this.model,
      inputTokens,
      outputTokens,
      estimatedCostUsd:
        (inputTokens / 1000) * price.input + (outputTokens / 1000) * price.output,
    };
  }

  async stream(req: LLMRequest): Promise<LLMStreamResult> {
    if (req.images && req.images.length > 0) {
      throw new AppError(400, "The configured AI Gateway model does not support images.", "MODEL_NO_VISION");
    }

    const abortSignal = req.timeoutMs ? AbortSignal.timeout(req.timeoutMs) : undefined;
    const result = streamText({
      model: this.client(this.model),
      system: req.system,
      messages: toCoreMessages(req.messages),
      maxTokens: req.maxTokens ?? 2048,
      temperature: req.temperature ?? resolveTemperature(),
      ...(abortSignal ? { abortSignal } : {}),
    });

    const { stream, done, getFullText } = await textStreamToAccumulatingStream(result.textStream);
    return { stream, provider: this.name, model: this.model, done, getFullText };
  }
}

/**
 * A gateway is configured when either a key or an explicit base URL is set.
 * Self-hosted OpenAI-compatible servers (Ollama, vLLM, LM Studio) are usually
 * keyless, so requiring `AI_GATEWAY_API_KEY` silently disabled them and made
 * the Adaptive Exam fall through to the mock provider.
 *
 * The env var must be explicitly set: the built-in Vercel default URL is not
 * treated as configured on its own, so a keyless deployment still degrades to
 * Groq/mock instead of calling a gateway that would reject it.
 */
export function isGatewayConfigured(): boolean {
  return Boolean(
    (process.env.AI_GATEWAY_API_KEY ?? "").trim() ||
    (process.env.AI_GATEWAY_BASE_URL ?? "").trim(),
  );
}

/**
 * Independent solver model — must differ from the generator model.
 *
 * A self-hosted endpoint usually serves a single model, so the Vercel catalog
 * default (`openai/gpt-oss-20b`) does not exist there and every verification
 * call failed with "model not found". On a self-hosted gateway fall back to
 * the configured generation model unless an explicit solver id is set.
 */
export function gatewaySolverModel(): string {
  if (process.env.AI_GATEWAY_SOLVER_MODEL) return process.env.AI_GATEWAY_SOLVER_MODEL;
  if (!isVercelHostedGateway()) return gatewayModel();
  return "openai/gpt-oss-20b";
}
