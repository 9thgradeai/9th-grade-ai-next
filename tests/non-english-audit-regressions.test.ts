/**
 * Regression coverage for the defect classes found in the non-English banks.
 * These tests are evidence-level: they assert that each discovered class is
 * represented in the immutable machine findings and that the final ledger
 * routes it conservatively rather than silently clearing it.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const BASE = path.resolve("reports/question-bank-forensic-audit");
const read = (rel: string): string => readFileSync(path.join(BASE, rel), "utf8");
const json = <T>(rel: string): T => JSON.parse(read(rel)) as T;
const jsonl = <T>(rel: string): T[] => read(rel).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);

type Finding = {
  id: number;
  labels: Array<{ code: string; severity: string; detail: string }>;
  severity: string;
  provisionalStatus: string;
  safeRepair: Record<string, unknown>;
};
type FinalRow = {
  questionId: number;
  finalStatus: string;
  severity: string;
  defectLabels: string[];
  duplicateGroup: string;
  originalAnswer: string;
};
type DuplicateGroup = { groupId: string; kind: string; conflictingAnswers: boolean };

const findings = jsonl<Finding>("machine-audit/findings.jsonl");
const finals = jsonl<FinalRow>("ledger/audit-ledger-final.jsonl");
const finalById = new Map(finals.map((row) => [row.questionId, row]));

function withCode(code: string): Finding[] {
  return findings.filter((finding) => finding.labels.some((label) => label.code === code));
}

describe("non-English audit: discovered defect classes remain represented", () => {
  it.each([
    "EMPTY_QUESTION",
    "CORRECT_ANSWER_NOT_IN_OPTIONS",
    "DUPLICATE_OPTIONS",
    "MULTIPLE_ANSWER_KEY",
    "EMBEDDED_ANSWER_TEXT",
    "SINGLE_CHOICE_HAS_MULTI_ANSWERS",
    "UNICODE_NOT_NFC",
  ])("retains the %s finding class", (code) => {
    expect(withCode(code).length).toBeGreaterThan(0);
  });

  it("keeps empty questions and unresolved answer mismatches out of VERIFIED_VALID", () => {
    const ids = [
      ...withCode("EMPTY_QUESTION").map((row) => row.id),
      ...withCode("CORRECT_ANSWER_NOT_IN_OPTIONS").map((row) => row.id),
      ...withCode("MULTIPLE_ANSWER_KEY").map((row) => row.id),
      ...withCode("EMBEDDED_ANSWER_TEXT").map((row) => row.id),
    ];
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(finalById.get(id)?.finalStatus, `id ${id}`).not.toBe("VERIFIED_VALID");
    }
  });

  it("routes bare-letter answers to review, never to an automated key change", () => {
    const bare = withCode("BARE_LETTER_ANSWER");
    expect(bare.length).toBeGreaterThan(0);
    for (const finding of bare) {
      expect(finalById.get(finding.id)?.finalStatus, `id ${finding.id}`).not.toBe("VERIFIED_VALID");
      expect(Object.hasOwn(finding.safeRepair, "correctAnswer")).toBe(false);
    }
  });

  it("records duplicate groups and escalates conflicting-answer groups", () => {
    const duplicates = json<DuplicateGroup[]>("machine-audit/duplicates.json");
    expect(duplicates.length).toBe(7730);
    expect(duplicates.filter((group) => group.kind === "EXACT").length).toBeGreaterThan(0);
    expect(duplicates.filter((group) => group.kind === "NEAR").length).toBeGreaterThan(0);
    const conflicting = duplicates.filter((group) => group.conflictingAnswers);
    expect(conflicting.length).toBe(346);
    for (const finding of withCode("DUPLICATE_WITH_CONFLICTING_ANSWER")) {
      // Structural gate failures are escalated to CRITICAL/INVALID, which
      // takes precedence over the duplicate-conflict HIGH severity.
      expect(["CRITICAL", "HIGH"], `id ${finding.id}`).toContain(finalById.get(finding.id)?.severity);
      expect(finalById.get(finding.id)?.finalStatus, `id ${finding.id}`).not.toBe("VERIFIED_VALID");
    }
  });

  it("never marks a row VERIFIED_VALID when it has any defect label", () => {
    expect(finals.filter((row) => row.finalStatus === "VERIFIED_VALID" && row.defectLabels.length > 0)).toEqual([]);
  });
});

describe("non-English audit: soft-deactivation boundary", () => {
  const readSource = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), "utf8");

  it.each([
    "backend/services/content.ts",
    "backend/services/exam.ts",
    "backend/services/exam-paper.ts",
    "backend/services/exam-inventory.ts",
    "backend/services/mistake-exam.ts",
  ])("keeps inactive rows out of learner-facing selection in %s", (file) => {
    expect(readSource(file)).toContain("active: true");
  });

  it("does not filter historical grading lookups by active", () => {
    expect(readSource("backend/services/exam-submission.ts")).not.toContain("active: true");
    expect(readSource("backend/services/exam-history.ts")).not.toContain("active: true");
  });
});
