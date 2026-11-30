/**
 * Regression tests for the English-bank forensic audit.
 *
 * Covers the two defect families called out during the investigation:
 *   1. Transformation / conditional questions whose stored answer is a bare
 *      letter or contradicts their explanation, plus the mismatched topic
 *      classification that let them through.
 *   2. Soft deactivation must affect only question *selection/assembly*, never
 *      grading or historical attempt lookups.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { detect, type Row } from "../scripts/english-audit/audit";

function row(over: Partial<Row> = {}): Row {
  return {
    id: 1,
    subjectId: 602,
    topicId: 101,
    path: "English/Grammar/Conditional_Sentences",
    topic: "Conditional_Sentences",
    subtopic: "",
    question: "If I ___ you, I would accept the offer.",
    options: ["am", "were", "was", "be"],
    correctAnswer: "were",
    explanation: "The second conditional uses the past subjunctive 'were' for all persons.",
    questionType: "SINGLE_CHOICE",
    correctAnswers: [],
    sourceExam: "",
    sourceKey: "test",
    difficulty: "MEDIUM",
    ...over,
  };
}

describe("English audit: transformation and conditional defects", () => {
  it("flags a conditional question whose key is a bare letter", () => {
    const f = detect(row({
      question: "If I ___ you, I would accept the offer.",
      correctAnswer: "B",
      explanation: "B is the subjunctive form.",
    }));
    expect(f.codes).toContain("ANSWER_LETTER_NOT_TEXT");
    expect(f.status).toBe("REPAIRABLE");
  });

  it("flags a transformation row stored under an unrelated topic", () => {
    const f = detect(row({
      question: "If I had known about the vacancy, I would have applied.",
      topic: "Vocabulary",
      topicId: 999,
      path: "English/Vocabulary",
      correctAnswer: "If I had known about the vacancy, I would have applied.",
      options: [
        "If I had known about the vacancy, I would have applied.",
        "If I knew about the vacancy, I would apply.",
        "Had I known about the vacancy, I would apply.",
        "If I know about the vacancy, I will apply.",
      ],
    }));
    expect(f.codes).toContain("TOPIC_HEURISTIC_MISMATCH");
  });

  it("flags an explicit answer/explanation contradiction on a transformation item", () => {
    const f = detect(row({
      question: "Change the sentence into passive voice: 'They built the bridge in 1998.'",
      topic: "Voice",
      correctAnswer: "The bridge was built in 1998 by them.",
      options: [
        "The bridge was built in 1998 by them.",
        "The bridge is built in 1998 by them.",
        "The bridge had built in 1998 by them.",
        "The bridge was building in 1998 by them.",
      ],
      explanation: "Answer: B. The bridge is built in 1998 by them.",
    }));
    expect(f.codes).toContain("EXPL_ANSWER_CONTRADICTION");
  });

  it("does not flag the repaired representation of the same conditional item", () => {
    const f = detect(row({
      topic: "Conditional_Sentences",
      correctAnswer: "were",
      explanation: "The past subjunctive 'were' is required after 'if I'.",
    }));
    expect(f.codes).toEqual([]);
    expect(f.severity).toBe("VERIFIED_VALID");
  });
});

describe("English audit: soft-deactivation boundary", () => {
  const read = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), "utf8");

  const selectionSources: Array<[string, string]> = [
    ["backend/services/content.ts", "conditions: Record<string, unknown>[] = [{ active: true }]"],
    ["backend/services/exam.ts", "where: { ...where, active: true }"],
    ["backend/services/exam-paper.ts", "where: { subjectId, path, active: true }"],
    ["backend/services/exam-inventory.ts", "where: { active: true }"],
    ["backend/services/mistake-exam.ts", "where: { id: { in: questionIds }, active: true }"],
    ["backend/ai/retrieval/bm25.ts", "where: { active: true }"],
    ["backend/ai/retrieval/knowledge.ts", 'const where: Record<string, unknown> = { active: true }'],
    ["backend/ai/retrieval/hybrid.ts", "active: true,"],
    ["backend/ai/tools/exam-blueprint.ts", 'const baseWhere: Record<string, unknown> = { ecosystemId, active: true }'],
    ["backend/ai/tools/practice-counts.ts", "conditions.push({ active: true })"],
    ["backend/services/adaptive-exam/live-question-bridge.ts", "active: true },"],
  ];

  it.each(selectionSources)("keeps %s out of the learner-facing pool", (file, needle) => {
    expect(read(file)).toContain(needle);
  });

  it("never hides a historical question from grading", () => {
    expect(read("backend/services/exam-submission.ts")).not.toContain("active: true");
    expect(read("backend/services/activity.ts")).not.toContain("active: true");
  });

  it("never hides a question from history views", () => {
    expect(read("backend/services/exam-history.ts")).not.toContain("active: true");
  });
});
