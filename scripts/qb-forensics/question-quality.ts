/**
 * Reusable MCQ quality gate.
 *
 * `scanMca` is the canonical policy. This module wraps it with small,
 * dependency-free helpers so the same policy can be applied at every seam:
 * import, generation, insert/update/edit, assembly, and evaluation audits.
 *
 * Intentionally lives in scripts/ alongside import-gate.ts so both seed
 * scripts and server-side validation can reuse it. It contains no secrets and
 * never imports Prisma.
 */
import {
  scanMca,
  normalizeMca,
  type McaInput,
  type McaGateResult,
} from "./import-gate";

export type QualityGateContext = {
  source: "import" | "generation" | "edit" | "insert" | "update" | "assembly" | "evaluation" | "audit";
  id?: string | number;
};

export type QualityGateDecision = {
  accepted: boolean;
  verdict: McaGateResult["verdict"];
  fatalCodes: string[];
  warningCodes: string[];
  normalized: McaInput;
  context: QualityGateContext;
};

export class QuestionQualityError extends Error {
  readonly code = "QUESTION_QUALITY_REJECTED";
  readonly fatalCodes: string[];

  constructor(fatalCodes: string[], context: QualityGateContext) {
    super(`Question quality gate rejected ${context.source}${context.id === undefined ? "" : ` item ${context.id}`}: ${fatalCodes.join(", ")}`);
    this.fatalCodes = fatalCodes;
  }
}

/** Run the canonical gate and return a structured decision. Never throws. */
export function checkMcqQuality(input: McaInput, context: QualityGateContext): QualityGateDecision {
  const result = scanMca(input);
  return {
    accepted: result.verdict === "ACCEPT",
    verdict: result.verdict,
    fatalCodes: result.fatal.map((issue) => issue.code),
    warningCodes: result.issues.filter((issue) => !issue.fatal).map((issue) => issue.code),
    normalized: result.normalized,
    context,
  };
}

/** Boolean convenience gate for generation and assembly filters. */
export function isMcqAcceptable(input: McaInput): boolean {
  return scanMca(input).verdict === "ACCEPT";
}

/** Fail closed. Use before persisting or serving a question that must be valid. */
export function assertMcqQuality(input: McaInput, context: QualityGateContext): McaGateResult {
  const result = scanMca(input);
  if (result.verdict === "REJECT") throw new QuestionQualityError(result.fatal.map((issue) => issue.code), context);
  return result;
}

/** Normalize first, then gate. Use at insert/update/edit boundaries. */
export function normalizeAndCheckMcq(input: McaInput, context: QualityGateContext): QualityGateDecision {
  return checkMcqQuality(normalizeMca(input), context);
}

export type QualityFilterResult<T> = {
  accepted: T[];
  rejected: Array<{ item: T; decision: QualityGateDecision }>;
};

/** Filter a batch without mutating items and preserve rejection evidence. */
export function filterMcqQuality<T>(
  items: readonly T[],
  toInput: (item: T) => McaInput,
  context: (item: T, index: number) => QualityGateContext,
): QualityFilterResult<T> {
  const accepted: T[] = [];
  const rejected: Array<{ item: T; decision: QualityGateDecision }> = [];
  items.forEach((item, index) => {
    const decision = checkMcqQuality(toInput(item), context(item, index));
    if (decision.accepted) accepted.push(item);
    else rejected.push({ item, decision });
  });
  return { accepted, rejected };
}

/** Audit DB-shaped rows at assembly/evaluation seams without blocking history. */
export function toMcaInput(row: {
  question: string;
  options: unknown;
  correctAnswer: string;
  correctAnswers?: unknown;
  explanation: string;
  questionType?: string;
  statements?: unknown;
}): McaInput {
  const strings = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
  return {
    question: row.question ?? "",
    options: strings(row.options),
    correctAnswer: row.correctAnswer ?? "",
    correctAnswers: strings(row.correctAnswers),
    explanation: row.explanation ?? "",
    questionType: row.questionType ?? "SINGLE_CHOICE",
    statements: strings(row.statements),
  };
}
