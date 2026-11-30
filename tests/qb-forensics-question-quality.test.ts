/**
 * Coverage for the reusable MCQ quality gate (scripts/qb-forensics/
 * question-quality.ts) and its generation-seam wiring.
 *
 * The canonical policy is `scanMca`. This wrapper is what lets import,
 * generation, edit/insert/update, assembly, evaluation and audit callers share
 * one decision shape without each re-implementing the rules.
 */
import { describe, expect, it } from "vitest";
import type { McaInput } from "../scripts/qb-forensics/import-gate";
import {
  QuestionQualityError,
  assertMcqQuality,
  checkMcqQuality,
  filterMcqQuality,
  isMcqAcceptable,
  normalizeAndCheckMcq,
  toMcaInput,
} from "../scripts/qb-forensics/question-quality";
import { validateMockTestOutput } from "../backend/ai/validation/outputs";

function clean(over: Partial<McaInput> = {}): McaInput {
  return {
    question: "প্রশ্নটির সঠিক উত্তর কোনটি?",
    options: ["ক", "খ", "গ", "ঘ"],
    correctAnswer: "খ",
    explanation: "কারণ ABC.",
    ...over,
  };
}

describe("checkMcqQuality — one decision shape for every seam", () => {
  it.each(["import", "generation", "edit", "insert", "update", "assembly", "evaluation", "audit"] as const)(
    "records the %s context on accepted and rejected decisions",
    (source) => {
      const accepted = checkMcqQuality(clean(), { source, id: 42 });
      expect(accepted.accepted).toBe(true);
      expect(accepted.verdict).toBe("ACCEPT");
      expect(accepted.context).toEqual({ source, id: 42 });
      expect(accepted.fatalCodes).toEqual([]);

      const rejected = checkMcqQuality(clean({ correctAnswer: "_not_an_option" }), { source, id: 42 });
      expect(rejected.accepted).toBe(false);
      expect(rejected.fatalCodes.length).toBeGreaterThan(0);
    },
  );

  it("exposes the boolean form used by assembly filters", () => {
    expect(isMcqAcceptable(clean())).toBe(true);
    expect(isMcqAcceptable(clean({ question: "" }))).toBe(false);
  });

  it("fails closed with a typed error before persisting an invalid row", () => {
    expect(() => assertMcqQuality(clean(), { source: "insert" })).not.toThrow();
    try {
      assertMcqQuality(clean({ correctAnswer: "_not_an_option" }), { source: "insert", id: 7 });
      throw new Error("expected the gate to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(QuestionQualityError);
      expect((error as QuestionQualityError).code).toBe("QUESTION_QUALITY_REJECTED");
      expect((error as QuestionQualityError).fatalCodes.length).toBeGreaterThan(0);
      expect((error as QuestionQualityError).message).toContain("insert item 7");
    }
  });

  it("normalizes before gating at edit/insert/update boundaries", () => {
    const decision = normalizeAndCheckMcq(
      clean({ question: "প্রশ্নটির সঠিক উত্তর কোনটি?" }),
      { source: "update", id: 9 },
    );
    expect(decision.accepted).toBe(true);
    expect(decision.normalized.question).not.toContain("\u00a0");
  });

  it("filters batches while retaining rejection evidence", () => {
    const items = [
      { id: 1, input: clean() },
      { id: 2, input: clean({ correctAnswer: "not-there" }) },
      { id: 3, input: clean() },
    ];
    const result = filterMcqQuality(
      items,
      (item) => item.input,
      (item) => ({ source: "generation", id: item.id }),
    );
    expect(result.accepted.map((item) => item.id)).toEqual([1, 3]);
    expect(result.rejected).toHaveLength(1);
    expect(result.rejected[0]!.item.id).toBe(2);
    expect(result.rejected[0]!.decision.fatalCodes.length).toBeGreaterThan(0);
    expect(result.rejected[0]!.decision.context).toEqual({ source: "generation", id: 2 });
  });

  it("converts DB-shaped rows for assembly/evaluation audits without mutating history", () => {
    const input = toMcaInput({
      question: "প্রশ্ন?",
      options: ["ক", "খ", "গ", "ঘ"],
      correctAnswer: "খ",
      explanation: "কারণ",
      questionType: "MULTI_CHOICE",
      correctAnswers: ["খ", "গ"],
      statements: ["১", "২"],
    });
    expect(input.questionType).toBe("MULTI_CHOICE");
    expect(input.correctAnswers).toEqual(["খ", "গ"]);
    expect(input.statements).toEqual(["১", "২"]);
    expect(checkMcqQuality(input, { source: "evaluation", id: 1 }).accepted).toBe(true);
  });
});

describe("generation seam — model output is gated before reaching the learner", () => {
  const payload = (questions: unknown[]): string =>
    JSON.stringify({ title: "T", questions });

  const question = (id: string, answer: string, explanation = "কারণ ABC."): unknown => ({
    id,
    question: "প্রশ্নটির সঠিক উত্তর কোনটি?",
    options: [
      { id: "A", text: "ক" },
      { id: "B", text: "খ" },
      { id: "C", text: "গ" },
      { id: "D", text: "ঘ" },
    ],
    answer,
    explanation,
    topic: "",
    difficulty: "MEDIUM",
  });

  it("keeps valid generated questions", () => {
    const result = validateMockTestOutput(payload([question("q1", "B")]), "", 10);
    expect(result.questions).toHaveLength(1);
    expect(result.source).toBe("ai");
  });

  it("drops generated questions whose answer is not a real option id", () => {
    const result = validateMockTestOutput(
      payload([question("q1", "B"), question("q2", "Z")]),
      "",
      10,
    );
    expect(result.questions).toHaveLength(1);
    expect(result.questions[0]!.id).toBe("q1");
  });

  it("never returns unverified questions as valid", () => {
    const result = validateMockTestOutput(payload([question("q1", "")]), "", 10);
    expect(result.questions).toHaveLength(0);
  });
});
