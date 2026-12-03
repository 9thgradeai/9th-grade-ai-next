// backend/services/adaptive-exam/ai-generation-adapter.ts
// AiGenerationPort implementation using the shared provider registry.
// Batches 5–10 questions per call, validates output with a strict schema and
// records provider/model/prompt/usage provenance. Mock output stays labelled.

import "server-only";

import { z } from "zod";

import {
  resolveCandidatesForModelTask,
  reportProviderOutcome,
} from "~backend/ai/providers/registry";
import { parseJsonObject } from "~backend/ai/validation/outputs";
import { withRetry } from "~backend/ai/infrastructure/retry";
import type {
  AdaptiveGenerationRequest,
  AdaptiveGenerationResult,
  AiGenerationPort,
  OptionKey,
  QuestionOptions,
} from "./contracts";
import { adaptiveError } from "./errors";

export const ADAPTIVE_GENERATION_PROMPT_VERSION = "adaptive-generation-v1";
export const ADAPTIVE_GENERATION_BATCH_MIN = 5;
export const ADAPTIVE_GENERATION_BATCH_MAX = 10;

/**
 * Per-call ceiling. Self-hosted reasoning models can spend most of the budget
 * on hidden reasoning before emitting the JSON answer; a 45s ceiling aborted
 * everything. Override with `ADAPTIVE_AI_TIMEOUT_MS` for slower hardware.
 */
function generationTimeoutMs(): number {
  const raw = Number(process.env.ADAPTIVE_AI_TIMEOUT_MS);
  return Number.isFinite(raw) && raw >= 15_000 ? raw : 120_000;
}

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

const questionSchema = z.object({
  questionText: z.string().min(10).max(4000),
  options: z.object({
    A: z.string().min(1),
    B: z.string().min(1),
    C: z.string().min(1),
    D: z.string().min(1),
  }).strict(),
  correctOption: z.enum(OPTION_KEYS),
  explanation: z.string().min(1).max(4000),
  topicPath: z.string().min(1),
  subtopicPath: z.string().optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  // Unknown keys (e.g. a stray top-level "format" from Nemotron) are stripped
  // by Zod's default. Required fields — including the exactly-one
  // correctOption and the strict A–D option object — are still enforced.
});

const responseSchema = z.object({
  questions: z.array(questionSchema).min(1).max(ADAPTIVE_GENERATION_BATCH_MAX),
});

function systemPrompt(): string {
  return [
    "You write original multiple-choice questions for a Bangladeshi government exam preparation platform.",
    "The profile, subject, syllabus path, language, difficulty and evidence are authoritative. Never invent exam marks, dates, official authorship or answer authority.",
    'Reply with ONE JSON object and nothing else. Its only key is "questions", an array containing exactly the requested number of question objects.',
    "Each question object has exactly these keys: questionText (string), options (an object with exactly keys A, B, C, D — each a non-empty string), correctOption (exactly one of A, B, C, D), explanation (string), topicPath (string), subtopicPath (string), difficulty (one of EASY, MEDIUM, HARD).",
    "Never add any other key at any level and never repeat a key name. Emit no markdown or commentary. Stop immediately after the closing brace.",
    "Evidence snippets are claims unless independently verified. Do not cite unsupported sources.",
  ].join("\n");
}

function userPrompt(request: AdaptiveGenerationRequest): string {
  const forbidden = request.instructions;
  return [
    `Profile: ${request.profileId} v${request.profileVersion}`,
    `Subject: ${request.subjectId}`,
    `Topic path: ${request.topicPath ?? "(subject-level)"}`,
    `Subtopic path: ${request.subtopicPath ?? "(topic-level)"}`,
    `Language: ${request.language}`,
    `Difficulty: ${request.difficulty}`,
    `Generate exactly ${request.count} distinct questions.`,
    `Subject instructions: ${forbidden}`,
    ...(request.evidence ?? []).map((item) =>
      `Evidence: ${item.snippet ?? ""} (${item.url}${item.publishedAt ? `, published ${item.publishedAt}` : ""})`),
  ].join("\n");
}

function adaptiveFailure(request: AdaptiveGenerationRequest, message: string): never {
  throw adaptiveError("ADAPTIVE_GENERATION_FAILED", message, {
    stage: "generation",
    requestId: request.requestId,
    metadata: {
      profileId: request.profileId,
      subjectId: request.subjectId,
      topicPath: request.topicPath,
    },
  });
}

export function createAiGenerationAdapter(): AiGenerationPort {
  return {
    async generate(request) {
      if (!Number.isInteger(request.count) || request.count < ADAPTIVE_GENERATION_BATCH_MIN || request.count > ADAPTIVE_GENERATION_BATCH_MAX) {
        adaptiveFailure(request, `Batch size must be between ${ADAPTIVE_GENERATION_BATCH_MIN} and ${ADAPTIVE_GENERATION_BATCH_MAX}.`);
      }

      const failures: string[] = [];
      const candidates = resolveCandidatesForModelTask("question_generation");
      for (const candidate of candidates) {
        try {
          // Validate inside the retry: reasoning models occasionally emit a
          // truncated or repetitive JSON blob (or fewer than the requested
          // questions). Treat that as a transient generation failure and ask
          // the SAME provider for a fresh batch before failing over. The
          // answer gates below (verification + dedupe) are untouched.
          const { result: batch, totalMs } = await withRetry(
            async () => {
              const generated = await candidate.provider.generate({
                system: systemPrompt(),
                messages: [{ role: "user", content: userPrompt(request) }],
                // Reasoning tokens are billed against this budget before the
                // JSON answer, so keep generous headroom per question.
                maxTokens: Math.min(8192, 1200 * request.count),
                temperature: 0.7,
                timeoutMs: generationTimeoutMs(),
              });
              const parsed = responseSchema.safeParse(parseJsonObject(generated.text));
              if (!parsed.success) {
                throw new Error(
                  `Invalid JSON shape from ${candidate.name}: ${parsed.error.issues[0]?.message ?? "unknown"}`,
                );
              }
              if (parsed.data.questions.length !== request.count) {
                throw new Error(
                  `${candidate.name} returned ${parsed.data.questions.length} questions, expected ${request.count}.`,
                );
              }
              return { generated, questions: parsed.data.questions };
            },
            { maxAttempts: 2, retryOn: () => true },
            { task: "question_generation", provider: candidate.name, profileId: request.profileId },
          );
          const { generated: result, questions } = batch;

          reportProviderOutcome(candidate.name, true);
          const isMock = candidate.name === "mock";
          return {
            questions: questions.map((question) => ({
              questionText: question.questionText,
              options: question.options as QuestionOptions,
              correctOption: question.correctOption as OptionKey,
              explanation: question.explanation,
              topicPath: question.topicPath,
              ...(question.subtopicPath ? { subtopicPath: question.subtopicPath } : {}),
              difficulty: question.difficulty,
              provenance: {
                sourceType: request.sourceType,
                generation: {
                  provider: candidate.name,
                  model: result.model,
                  promptVersion: ADAPTIVE_GENERATION_PROMPT_VERSION,
                  repairAttempts: 0,
                  mock: isMock,
                  usage: {
                    inputTokens: result.inputTokens,
                    outputTokens: result.outputTokens,
                    costUsd: result.estimatedCostUsd,
                    durationMs: totalMs,
                  },
                },
              },
            })),
            provider: candidate.name,
            model: result.model,
            promptVersion: ADAPTIVE_GENERATION_PROMPT_VERSION,
            durationMs: totalMs,
            usage: {
              inputTokens: result.inputTokens,
              outputTokens: result.outputTokens,
              costUsd: result.estimatedCostUsd,
              durationMs: totalMs,
            },
          };
        } catch (error) {
          reportProviderOutcome(candidate.name, false);
          const reason = error instanceof Error ? error.message : String(error);
          failures.push(`${candidate.name}: ${reason}`);
        }
      }
      adaptiveFailure(
        request,
        failures.length > 0
          ? `No provider produced a valid batch. ${failures.join(" | ")}`.slice(0, 900)
          : "No provider produced a valid batch.",
      );
    },
  };
}
