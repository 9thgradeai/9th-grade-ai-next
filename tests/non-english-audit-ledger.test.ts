/**
 * Artifact-level quality gates for the non-English forensic audit evidence
 * chain. These tests do not query the database; they prove the written audit
 * artifacts remain internally consistent and account for every eligible row.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const BASE = path.resolve("reports/question-bank-forensic-audit");
const read = (rel: string): string => readFileSync(path.join(BASE, rel), "utf8");
const json = <T>(rel: string): T => JSON.parse(read(rel)) as T;
const jsonl = <T>(rel: string): T[] => read(rel).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);
const sha256 = (rel: string): string => createHash("sha256").update(readFileSync(path.join(BASE, rel))).digest("hex");

type BaselineRow = { id: number; subjectId: number; correctAnswer: string };
type FinalRow = {
  questionId: number;
  subjectId: number;
  finalStatus: string;
  severity: string;
  proposedActive: boolean;
  unresolvedIssue: string;
  defectLabels: string[];
  duplicateGroup: string;
  originalAnswer: string;
  independentTriageAgreement: string;
  verificationBasis: string;
};
type ApplyLogRow = { id: number; status: string; changes: Record<string, { before: unknown; after: unknown }> };
type VerificationRow = { id: number; status: string };
type GateRow = { id: number; verdict: "ACCEPT" | "REJECT"; fatal: string[] };

const VALID_STATUSES = new Set(["VERIFIED_VALID", "REPAIRED", "INVALID", "NEEDS_HUMAN_REVIEW", "DUPLICATE_CANDIDATE"]);

describe("non-English audit: immutable baseline and reconciliation", () => {
  const manifest = json<{ files: Record<string, { sha256: string }> }>("baseline/manifest.json");
  const counts = json<{ totals: { allQuestionRows: number; eligibleRows: number; excludedEnglishSubjectRows: number; excludedNonBengaliRowsInScopeSubjects: number } }>("baseline/counts.json");

  it("records a verified pre-audit backup and an immutable baseline", () => {
    expect(manifest.files["questions.jsonl"].sha256).toBe("16d47887f671000754c07c81d2d2d542190e7ba612bb6ff554f56df1f73ba097");
    expect(sha256("baseline/questions.jsonl")).toBe(manifest.files["questions.jsonl"].sha256);
    expect(sha256("baseline/rollback.sql")).toBe(manifest.files["rollback.sql"].sha256);
    expect(counts.totals).toMatchObject({
      allQuestionRows: 51272,
      eligibleRows: 31135,
      excludedEnglishSubjectRows: 11750,
      excludedNonBengaliRowsInScopeSubjects: 8387,
    });
  });

  it("accounts for every eligible baseline ID exactly once in the final ledger", () => {
    const baseline = jsonl<BaselineRow>("baseline/questions.jsonl");
    const finals = jsonl<FinalRow>("ledger/audit-ledger-final.jsonl");
    expect(baseline).toHaveLength(31135);
    expect(finals).toHaveLength(31135);
    expect(new Set(baseline.map((row) => row.id)).size).toBe(31135);
    expect(new Set(finals.map((row) => row.questionId)).size).toBe(31135);
    expect(finals.map((row) => row.questionId).sort((a, b) => a - b)).toEqual(baseline.map((row) => row.id).sort((a, b) => a - b));
  });

  it("never deletes any eligible row and records only soft deactivation", () => {
    const post = json<{ baselineRows: number; currentRows: number; missingIds: number[]; addedIds: number[]; active: number; inactive: number }>("post-repair/counts.json");
    expect(post.baselineRows).toBe(31135);
    expect(post.currentRows).toBe(31135);
    expect(post.missingIds).toEqual([]);
    expect(post.addedIds).toEqual([]);
    expect(post.active + post.inactive).toBe(31135);
  });
});

describe("non-English audit: repair and disposition safety", () => {
  const applyLog = jsonl<ApplyLogRow>("repairs/apply-log.jsonl");
  const verification = jsonl<VerificationRow>("repairs/verification.jsonl");
  const finals = jsonl<FinalRow>("ledger/audit-ledger-final.jsonl");

  it("only applied deterministic Unicode/HTML/answer-leak repairs and verified every one", () => {
    const applied = applyLog.filter((row) => row.status === "APPLIED");
    expect(applied).toHaveLength(611);
    expect(new Set(verification.filter((row) => row.status === "VERIFIED").map((row) => row.id))).toEqual(new Set(applied.map((row) => row.id)));
    const allowedFields = new Set(["question", "options", "correctAnswer", "explanation"]);
    for (const row of applied) {
      expect(Object.keys(row.changes).every((field) => allowedFields.has(field))).toBe(true);
      expect(Object.keys(row.changes).length).toBeGreaterThan(0);
    }
  });

  it("uses only the five documented final dispositions", () => {
    expect(finals.every((row) => VALID_STATUSES.has(row.finalStatus))).toBe(true);
    expect(finals.every((row) => ["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(row.severity))).toBe(true);
  });

  it("deactivates only INVALID rows and leaves unresolved rows visible with a reason", () => {
    expect(finals.filter((row) => !row.proposedActive).every((row) => row.finalStatus === "INVALID")).toBe(true);
    expect(finals.filter((row) => row.finalStatus === "INVALID").every((row) => !row.proposedActive)).toBe(true);
    expect(finals.filter((row) => row.finalStatus === "NEEDS_HUMAN_REVIEW").every((row) => row.unresolvedIssue.length > 0)).toBe(true);
  });

  it("bases VERIFIED_VALID on deterministic evidence and records the verification basis", () => {
    const verified = finals.filter((row) => row.finalStatus === "VERIFIED_VALID");
    expect(verified.length).toBeGreaterThan(0);
    expect(verified.every((row) => row.unresolvedIssue === "" && row.defectLabels.length === 0)).toBe(true);
    // Independent triage is a second opinion. Rows cleared without it must say
    // so explicitly rather than claiming an AI verification that never ran.
    expect(finals.every((row) => ["DETERMINISTIC_ONLY", "DETERMINISTIC_AND_SEMANTIC", "DETERMINISTIC_PLUS_SEMANTIC_REVIEW"].includes(row.verificationBasis))).toBe(true);
    expect(finals.filter((row) => row.independentTriageAgreement === "UNCHECKED").every((row) => row.verificationBasis === "DETERMINISTIC_ONLY" || row.verificationBasis === "DETERMINISTIC_PLUS_SEMANTIC_REVIEW")).toBe(true);
    expect(finals.filter((row) => row.independentTriageAgreement === "UNCHECKED" && row.finalStatus === "VERIFIED_VALID").every((row) => row.verificationBasis === "DETERMINISTIC_ONLY")).toBe(true);
  });
});

describe("non-English audit: import gate coverage", () => {
  const gate = jsonl<GateRow>("machine-audit/import-gate-findings.jsonl");
  const finals = jsonl<FinalRow>("ledger/audit-ledger-final.jsonl");
  const statusById = new Map(finals.map((row) => [row.questionId, row.finalStatus]));

  it("ran the repository gate over every eligible row after repair", () => {
    expect(gate).toHaveLength(31135);
    expect(new Set(gate.map((row) => row.id)).size).toBe(31135);
  });

  it("routes deterministic fatal gate failures to INVALID or human review", () => {
    const fatal = gate.filter((row) => row.verdict === "REJECT");
    expect(fatal.length).toBeGreaterThan(0);
    expect(fatal.every((row) => ["INVALID", "NEEDS_HUMAN_REVIEW"].includes(statusById.get(row.id) ?? ""))).toBe(true);
  });
});
