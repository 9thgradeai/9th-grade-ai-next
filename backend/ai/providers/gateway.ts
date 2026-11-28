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

const GATEWAY_BASE_URL = process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh/v1";
export const DEFAULT_GATEWAY_MODEL = "nvidia/nemotron-3.5-lightning-free";

/**
 * The gateway's Nemotron model is a heavy reasoner: its reasoning tokens are
 * counted against `maxTokens` BEFORE the JSON answer, so the adapter's 3.5k
 * budget was consumed entirely by reasoning and `result.text` came back empty.
 * The gateway accepts `reasoning: { enabled: false }`, which keeps the answer
 * within budget and drops a 5-question batch from ~60–145s to ~14s. The Groq
 * SDK only forwards `reasoningFormat` from provider options, so inject the
 * field at the request seam via the SDK's supported custom `fetch`.
 */
const gatewayFetch: typeof fetch = async (input, init) => {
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
  const patched = new Request(request.url, {
    method: request.method,
    headers,
    body: JSON.stringify({ ...payload, reasoning: { enabled: false } }),
  });
  return fetch(patched);
};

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

  constructor(apiKey: string, model: string = gatewayModel()) {
    this.model = model;
    this.client = createGroq({ apiKey, baseURL: GATEWAY_BASE_URL, fetch: gatewayFetch });
  }

  async generate(req: LLMRequest): Promise<LLMResult> {
    if (req.images && req.images.length > 0) {
      throw new AppError(400, "The configured AI Gateway model does not support images.", "MODEL_NO_VISION");
    }

    const { result: text } = await withRetry(
      async () => {
        const result = await generateText({
          model: this.client(this.model),
          system: req.system,
          messages: toCoreMessages(req.messages),
          maxTokens: req.maxTokens ?? 2048,
          temperature: req.temperature ?? resolveTemperature(),
        });
        if (!result.text.trim()) {
          throw new AppError(502, "The AI provider returned an empty response.", "AI_EMPTY_RESPONSE");
        }
        return result.text;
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

    const result = streamText({
      model: this.client(this.model),
      system: req.system,
      messages: toCoreMessages(req.messages),
      maxTokens: req.maxTokens ?? 2048,
      temperature: req.temperature ?? resolveTemperature(),
    });

    const { stream, done, getFullText } = await textStreamToAccumulatingStream(result.textStream);
    return { stream, provider: this.name, model: this.model, done, getFullText };
  }
}

export function isGatewayConfigured(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY);
}

/** Independent solver model — must differ from the generator model. */
export function gatewaySolverModel(): string {
  return process.env.AI_GATEWAY_SOLVER_MODEL || "openai/gpt-oss-20b";
}
