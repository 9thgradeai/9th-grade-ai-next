import { describe, it, expect, vi } from "vitest";

vi.mock("~backend/db", () => ({ prisma: {} }));

import {
  computeTriState,
  countAvailableForSelection,
  getNodeTriState,
  getSubjectLeafPaths,
  getSubjectTriState,
  serializeTreeSelection,
  toggleNodeInMap,
  toggleSubjectInMap,
  type TreeSelectionMap,
} from "@/lib/practice-tree";
import {
  computeExamScore,
  sanitizeActiveQuestion,
} from "~backend/services/exam-attempt";
import type {
  PracticeSubjectTreeDTO,
  PracticeTreeNodeDTO,
} from "~backend/services/practice-engine";

function node(path: string, questionCount: number, children: PracticeTreeNodeDTO[] = []): PracticeTreeNodeDTO {
  return {
    id: Math.abs([...path].reduce((a, c) => a + c.charCodeAt(0), 0)),
    path,
    nameEn: path,
    nameBn: path,
    depth: 1,
    questionCount,
    totalCount: questionCount,
    attempted: 0,
    correct: 0,
    accuracyPct: null,
    isWeak: false,
    children,
  };
}

const langLeaf = node("Bangla/Language", 3);
const sandhiLeaf = node("Bangla/Language/Sandhi", 2);
const grammarLeaf = node("Bangla/Grammar", 4);
const languageTopic = node("Bangla/Language", 5, [langLeaf, sandhiLeaf]);
const subject: PracticeSubjectTreeDTO = {
  id: 1,
  canonicalId: "bangla",
  nameEn: "Bangla",
  nameBn: "বাংলা",
  icon: "",
  color: "",
  bg: "",
  questionCount: 9,
  totalCount: 9,
  attempted: 0,
  correct: 0,
  accuracyPct: null,
  isWeak: false,
  children: [languageTopic, grammarLeaf],
};

describe("practice-tree tri-state selection", () => {
  it("computes unchecked / indeterminate / checked from leaf coverage", () => {
    const leaves = getSubjectLeafPaths(subject);
    expect(leaves).toHaveLength(3);
    expect(computeTriState(leaves, undefined)).toBe("unchecked");
    expect(computeTriState(leaves, new Set())).toBe("unchecked");
    expect(computeTriState(leaves, new Set([leaves[0]]))).toBe("indeterminate");
    expect(computeTriState(leaves, new Set(leaves))).toBe("checked");
    expect(computeTriState([], new Set(["x"]))).toBe("unchecked");
  });

  it("node tri-state reflects only its subtree", () => {
    expect(getNodeTriState(languageTopic, new Set(["Bangla/Language"]))).toBe("indeterminate");
    expect(
      getNodeTriState(languageTopic, new Set(["Bangla/Language", "Bangla/Language/Sandhi"])),
    ).toBe("checked");
    expect(getSubjectTriState(subject, new Set(["Bangla/Grammar"]))).toBe("indeterminate");
  });

  it("toggling a topic checks then unchecks exactly its leaves", () => {
    const once = toggleNodeInMap({}, 1, languageTopic);
    expect([...(once[1] ?? [])].sort()).toEqual(["Bangla/Language", "Bangla/Language/Sandhi"]);
    const twice = toggleNodeInMap(once, 1, languageTopic);
    expect(twice[1]).toBeUndefined();
  });

  it("toggling a fully-checked subject clears it; indeterminate toggles to fully checked", () => {
    const partial: TreeSelectionMap = { 1: new Set(["Bangla/Grammar"]) };
    const full = toggleSubjectInMap(partial, subject);
    expect(getSubjectTriState(subject, full[1])).toBe("checked");
    const cleared = toggleSubjectInMap(full, subject);
    expect(cleared[1]).toBeUndefined();
  });

  it("counts available questions from selected leaves only, and serializes whole-subject as paths: []", () => {
    const sel: TreeSelectionMap = { 1: new Set(["Bangla/Language/Sandhi", "Bangla/Grammar"]) };
    expect(countAvailableForSelection([subject], sel)).toBe(6);
    expect(countAvailableForSelection([subject], {})).toBe(0);
    expect(serializeTreeSelection([subject], sel)).toEqual([
      { subjectId: 1, paths: ["Bangla/Language/Sandhi", "Bangla/Grammar"] },
    ]);
    const full: TreeSelectionMap = { 1: new Set(getSubjectLeafPaths(subject)) };
    expect(serializeTreeSelection([subject], full)).toEqual([{ subjectId: 1, paths: [] }]);
    expect(countSelectedLeafCountFor(full)).toBe(3);
  });
});

function countSelectedLeafCountFor(sel: TreeSelectionMap): number {
  return Object.values(sel).reduce((n, s) => n + s.size, 0);
}

describe("active exam payload sanitization (answer-key security boundary)", () => {
  it("never exposes correctOption / explanation / correctAnswer before submission", () => {
    const dto = sanitizeActiveQuestion({
      id: 42,
      subjectId: 1,
      subject: { nameBn: "বাংলা", nameEn: "Bangla" },
      topic: "ভাষা",
      subtopic: "সন্ধি",
      question: "প্রশ্ন?",
      options: ["ক", "খ", "গ", "ঘ"],
      difficulty: "EASY",
      // @ts-expect-error secret fields present on the raw row must be stripped
      correctAnswer: "ক",
      correctOption: "A",
      explanation: "গোপন ব্যাখ্যা",
    } as Parameters<typeof sanitizeActiveQuestion>[0]);
    const serialized = JSON.stringify(dto);
    expect(serialized).not.toContain("correctOption");
    expect(serialized).not.toContain("correctAnswer");
    expect(serialized).not.toContain("explanation");
    expect(serialized).not.toContain("গোপন ব্যাখ্যা");
    expect(dto.id).toBe(42);
    expect(dto.options).toEqual(["ক", "খ", "গ", "ঘ"]);
  });
});

describe("computeExamScore (server scoring core)", () => {
  it("applies -0.5 negative marking and 0 for unattempted", () => {
    const s = computeExamScore({
      correct: 6,
      wrong: 4,
      total: 20,
      markingScheme: { positiveMarks: 1, negativeMarks: 0.5 },
    });
    expect(s).toMatchObject({
      attempted: 10,
      unanswered: 10,
      positiveMarks: 6,
      negativeMarks: 2,
      finalScore: 4,
      accuracy: 60,
      pointsEarned: 6 * 10,
    });
  });

  it("applies -0.25 negative marking (Bank Officer scheme)", () => {
    const s = computeExamScore({
      correct: 3,
      wrong: 2,
      total: 5,
      markingScheme: { positiveMarks: 1, negativeMarks: 0.25 },
    });
    expect(s.finalScore).toBe(2.5);
    expect(s.negativeMarks).toBe(0.5);
    expect(s.percentage).toBe(50);
  });

  it("handles zero attempts without NaN and floors percentage at 0", () => {
    const none = computeExamScore({
      correct: 0,
      wrong: 0,
      total: 10,
      markingScheme: { positiveMarks: 1, negativeMarks: 0.5 },
    });
    expect(none).toMatchObject({ attempted: 0, finalScore: 0, accuracy: 0, percentage: 0 });
    const allWrong = computeExamScore({
      correct: 0,
      wrong: 10,
      total: 10,
      markingScheme: { positiveMarks: 1, negativeMarks: 0.5 },
    });
    expect(allWrong.finalScore).toBe(-5);
    expect(allWrong.percentage).toBe(0);
    expect(allWrong.accuracy).toBe(0);
  });
});
