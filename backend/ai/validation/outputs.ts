// Output validation — model output is never trusted blindly. JSON responses
// are parsed and normalized to the expected shape before being returned.
//
// AI → JSON/schema → canonical math normalization → validation → consumer.
// Math fields NEVER pass through raw: every question/option/explanation is
// run through the single canonical layer (@/lib/math/canonical-math).

import type { SolverResult } from "../types";
import { normalizeMathContent } from "@/lib/math/canonical-math";
import { filterMcqQuality } from "../../../scripts/qb-forensics/question-quality";

/** Normalize one AI text field through the canonical math pipeline. */
function canonMath(s: string, field: string): string {
  if (!s || typeof s !== "string") return s;
  try {
    return normalizeMathContent(s, { field }).output;
  } catch {
    return s;
  }
}

export type AIExplanationResult = {
  correctAnswerExplanation: string;
  whyOthersWrong: { option: string; reason: string }[];
  keyDefinitions: string[];
  relatedConcepts: string;
  examTip: string;
  source: string;
};

export const MAX_RESPONSE_CHARS = 8_000;

export function parseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    // Extract the first balanced {...} block as a fallback.
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(trimmed.slice(start, end + 1));
        if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
    return null;
  }
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean);
}

/** Normalize a raw model response into a valid SolverResult. */
export function validateSolverOutput(raw: string, fallback: string): SolverResult {
  const parsed = parseJsonObject(raw);
  const solution = parsed ? asString(parsed.solution, fallback) : fallback;
  const steps = parsed ? asStringArray(parsed.steps) : [];

  return {
    solution: canonMath(solution, "solution").slice(0, MAX_RESPONSE_CHARS),
    steps: steps.map((s) => canonMath(s, "step")).slice(0, 20),
    explanation: parsed ? canonMath(asString(parsed.explanation, ""), "explanation") : undefined,
    relatedConcept: parsed ? asString(parsed.relatedConcept, "") : undefined,
    misconception: parsed ? asString(parsed.misconception, "") : undefined,
    source: "ai",
  };
}

/** Sanitize free-form chat text before returning/persisting. */
export function sanitizeReply(text: string): string {
  return text.trim().slice(0, MAX_RESPONSE_CHARS);
}

export type EvaluationResult = {
  score: number;
  verdict: "correct" | "partial" | "incorrect";
  strengths: string[];
  gaps: string[];
  modelAnswer: string;
  improvementTips: string[];
  source: string;
};

/** Normalize a raw model response into a valid EvaluationResult. */
export function validateEvaluationOutput(raw: string, fallback: string): EvaluationResult {
  const parsed = parseJsonObject(raw);
  const score =
    parsed && typeof parsed.score === "number"
      ? Math.max(0, Math.min(100, Math.round(parsed.score)))
      : 0;
  const verdict: EvaluationResult["verdict"] =
    parsed && ["correct", "partial", "incorrect"].includes(parsed.verdict as string)
      ? (parsed.verdict as EvaluationResult["verdict"])
      : score >= 80
        ? "correct"
        : score >= 40
          ? "partial"
          : "incorrect";
  return {
    score,
    verdict,
    strengths: (parsed ? asStringArray(parsed.strengths) : []).slice(0, 5),
    gaps: (parsed ? asStringArray(parsed.gaps) : []).slice(0, 5),
    modelAnswer: parsed ? asString(parsed.modelAnswer, fallback).slice(0, MAX_RESPONSE_CHARS) : fallback,
    improvementTips: (parsed ? asStringArray(parsed.improvementTips) : []).slice(0, 5),
    source: "ai",
  };
}

export type GeneratedMockOption = { id: string; text: string };
export type GeneratedMockQuestion = {
  id: string;
  question: string;
  options: GeneratedMockOption[];
  answer: string;
  explanation: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
};
export type GeneratedMockTest = {
  title: string;
  questions: GeneratedMockQuestion[];
  source: string;
};

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;

function asDifficulty(value: unknown): GeneratedMockQuestion["difficulty"] {
  return DIFFICULTIES.includes(value as (typeof DIFFICULTIES)[number])
    ? (value as GeneratedMockQuestion["difficulty"])
    : "MEDIUM";
}

/** Normalize a raw model response into a valid GeneratedMockTest. */
export function validateMockTestOutput(raw: string, fallback: string, count = 10): GeneratedMockTest {
  const parsed = parseJsonObject(raw);
  const candidates: GeneratedMockQuestion[] = [];
  const rawQuestions = parsed && Array.isArray(parsed.questions) ? parsed.questions : [];
  for (const q of rawQuestions) {
    if (typeof q !== "object" || q === null) continue;
    const obj = q as Record<string, unknown>;
    const question = asString(obj.question, "");
    if (!question) continue;
    const options = asStringArrayOfObjects(obj.options).slice(0, 4);
    if (options.length < 2) continue;
    // Never invent an answer key. A model that omits or blanks `answer` must
    // have that question dropped, not silently defaulted to the first option.
    const answer = typeof obj.answer === "string" ? obj.answer.trim() : "";
    if (!answer || !options.some((o) => o.id === answer)) continue;
    candidates.push({
      id: asString(obj.id, `q${candidates.length + 1}`),
      question: canonMath(question, "question"),
      options: options.map((o) => ({ id: o.id, text: canonMath(o.text, "option") })),
      answer,
      explanation: canonMath(asString(obj.explanation, ""), "explanation"),
      topic: asString(obj.topic, ""),
      difficulty: asDifficulty(obj.difficulty),
    });
  }

  // Generation quality gate: model output must satisfy the same MCQ policy as
  // imported bank rows. Answer IDs are resolved to option text before gating so
  // a bare "A" cannot pass; rejected items are dropped, never persisted.
  const { accepted: questions } = filterMcqQuality(
    candidates,
    (q) => ({
      question: q.question,
      options: q.options.map((o) => o.text),
      correctAnswer: q.options.find((o) => o.id === q.answer)?.text ?? "",
      explanation: q.explanation,
    }),
    (q) => ({ source: "generation", id: q.id }),
  );

  if (questions.length === 0) {
    return { title: "Mock Test", questions: [], source: "ai" };
  }
  return {
    title: parsed ? asString(parsed.title, "AI Mock Test").slice(0, 200) : "AI Mock Test",
    questions: questions.slice(0, Math.max(count, questions.length)),
    source: "ai",
  };
}

function asStringArrayOfObjects(value: unknown): GeneratedMockOption[] {
  if (!Array.isArray(value)) return [];
  const out: GeneratedMockOption[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const obj = item as Record<string, unknown>;
    const id = asString(obj.id, String(out.length + 1));
    const text = asString(obj.text, "");
    if (!text) continue;
    out.push({ id, text });
  }
  return out;
}

export type AdvisorPlan = {
  summary: string;
  recommendedExam: string;
  focusAreas: string[];
  timelineWeeks: number;
  weeklyPlan: { week: number; focus: string; tasks: string[] }[];
  tips: string[];
  source: string;
};

/** Normalize a raw model response into a valid AdvisorPlan. */
export function validateAdvisorOutput(raw: string, fallback: string): AdvisorPlan {
  const parsed = parseJsonObject(raw);
  const plan = parsed && Array.isArray(parsed.weeklyPlan)
    ? (parsed.weeklyPlan as unknown[])
        .map((w) => {
          if (typeof w !== "object" || w === null) return null;
          const obj = w as Record<string, unknown>;
          return {
            week: typeof obj.week === "number" ? obj.week : 0,
            focus: asString(obj.focus, ""),
            tasks: asStringArray(obj.tasks),
          };
        })
        .filter((w): w is { week: number; focus: string; tasks: string[] } => w !== null)
    : [];
  return {
    summary: parsed ? asString(parsed.summary, fallback) : fallback,
    recommendedExam: parsed ? asString(parsed.recommendedExam, "") : "",
    focusAreas: parsed ? asStringArray(parsed.focusAreas) : [],
    timelineWeeks: parsed && typeof parsed.timelineWeeks === "number" ? parsed.timelineWeeks : 12,
    weeklyPlan: plan.slice(0, 12),
    tips: parsed ? asStringArray(parsed.tips) : [],
    source: "ai",
  };
}

/** Normalize a raw model response into a valid AIExplanationResult.
 * `sentOptions` (the exact option texts shown to the student) snaps each
 * whyOthersWrong entry to canonical text and drops non-matching entries —
 * so letter labels derived client-side always match the displayed order,
 * even when options were shuffled per session. */
export function validateExplainOutput(raw: string, fallback: string, sentOptions?: string[]): AIExplanationResult {
  const parsed = parseJsonObject(raw);
  const correctAnswerExplanation = parsed
    ? asString(parsed.correctAnswerExplanation, fallback)
    : fallback;

  let whyOthersWrong: { option: string; reason: string }[] = [];
  if (parsed && Array.isArray(parsed.whyOthersWrong)) {
    whyOthersWrong = parsed.whyOthersWrong
      .filter(
        (item: unknown): item is { option: string; reason: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as Record<string, unknown>).option === "string" &&
          typeof (item as Record<string, unknown>).reason === "string",
      )
      .map((item) => ({
        option: asString(item.option, ""),
        reason: asString(item.reason, ""),
      }))
      .filter((item) => item.option && item.reason)
      .map((item) => {
        if (!sentOptions) return item;
        const exact = sentOptions.find((o) => o === item.option);
        if (exact !== undefined) return item;
        // Tolerate whitespace/case drift by snapping to canonical text;
        // drop anything that matches no shown option (never render "?").
        const close = sentOptions.find(
          (o) => o.trim().toLowerCase() === item.option.trim().toLowerCase(),
        );
        return close !== undefined ? { option: close, reason: item.reason } : null;
      })
      .filter((item): item is { option: string; reason: string } => item !== null);
  }

  return {
    correctAnswerExplanation: correctAnswerExplanation.slice(0, MAX_RESPONSE_CHARS),
    whyOthersWrong: whyOthersWrong.slice(0, 10),
    keyDefinitions: parsed ? asStringArray(parsed.keyDefinitions).slice(0, 6) : [],
    relatedConcepts: parsed ? asString(parsed.relatedConcepts, "") : "",
    examTip: parsed ? asString(parsed.examTip, "") : "",
    source: "ai",
  };
}