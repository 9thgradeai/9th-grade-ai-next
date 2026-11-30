/**
 * Quality gates for the English-bank forensic ledger and repair artifacts.
 * These tests are artifact-level (no database needed) so they can guard the
 * evidence chain: baseline hash, semantic coverage, conservative proposals,
 * post-repair reconciliation, and non-deletion of question rows.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const BASE = path.resolve("reports/english-question-bank-audit");
const read = (rel: string): string => readFileSync(path.join(BASE, rel), "utf8");
const json = <T>(rel: string): T => JSON.parse(read(rel)) as T;
const jsonl = <T>(rel: string): T[] => read(rel).trim().split("\n").filter(Boolean)
  .map((l) => JSON.parse(l) as T);

type LedgerRow = {
  id: number;
  subjectId: number;
  originalAnswer: string;
  actions: string[];
  proposedAnswer: string;
  proposedOptions: string[];
  proposedActive: boolean;
  proposedAuditStatus: string;
  semantic: Array<{
    source?: string; confidence: string; codes: string[]; verifiedAnswer: string; evidence: string;
  }>;
};

type Summary = {
  baselineRows: number;
  baselineSha256: string;
  baselineShaMatchesManifest: boolean;
  byAction: Record<string, number>;
  byAuditStatus: Record<string, number>;
  byActive: Record<string, number>;
  semanticChunks: {
    expected: number;
    resultFiles: number;
    allFilesOK: boolean;
    totalExpected: number;
    totalFlagged: number;
    totalCoverageMarkers: number;
    totalMissingFromChunk: number;
    totalOutsideChunk: number;
    missingFromBaseline: number[];
    coverage: Array<{ chunk: string; result: string; missingFromChunk: number; outsideChunk: unknown[] }>;
  };
};

describe("English audit: immutable baseline and semantic coverage", () => {
  it("records the real baseline checksum and matches the baseline manifest", () => {
    const summary = json<Summary>("ledger/aggregate-summary.json");
    const manifest = json<{ checksums: { combined: string } }>("baseline/manifest.json");
    expect(summary.baselineRows).toBe(11750);
    expect(summary.baselineSha256).toBe(manifest.checksums.combined);
    expect(summary.baselineSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(summary.baselineShaMatchesManifest).toBe(true);
  });

  it("accounts for every baseline ID in all 40 semantic chunks with no missing or extra IDs", () => {
    const summary = json<Summary>("ledger/aggregate-summary.json");
    const s = summary.semanticChunks;
    expect(s.expected).toBe(40);
    expect(s.resultFiles).toBe(40);
    expect(s.allFilesOK).toBe(true);
    expect(s.totalExpected).toBe(11750);
    expect(s.totalFlagged + s.totalCoverageMarkers).toBe(11750);
    expect(s.totalMissingFromChunk).toBe(0);
    expect(s.totalOutsideChunk).toBe(0);
    expect(s.missingFromBaseline).toEqual([]);
    expect(s.coverage.every((c) => c.result === "OK" && c.missingFromChunk === 0 && c.outsideChunk.length === 0)).toBe(true);
  });

  it("preserves every sparse semantic finding verbatim while adding coverage markers", () => {
    const manifest = json<{ chunks: Array<{ chunk: string; reviewedFindings: number; coverageMarkers: number }> }>(
      "semantic-review/complete-results-manifest.json",
    );
    expect(manifest.chunks).toHaveLength(40);
    for (const meta of manifest.chunks) {
      const sparse = jsonl<{ id: number }>(`semantic-review/results/${meta.chunk}.jsonl`);
      const complete = jsonl<{ id: number; source?: string; confidence: string; verdict: string; codes: string[] }>(
        `semantic-review/complete-results/${meta.chunk}.jsonl`,
      );
      const findings = complete.filter((r) => r.source === "REVIEWED_FINDING");
      const markers = complete.filter((r) => r.source === "COVERAGE_MARKER");
      expect(findings).toHaveLength(sparse.length);
      expect([...findings.map((r) => r.id)].sort((a, b) => a - b))
        .toEqual([...sparse.map((r) => r.id)].sort((a, b) => a - b));
      expect(markers).toHaveLength(meta.coverageMarkers);
      expect(markers.every((r) => r.verdict === "NO_ISSUE" && r.codes.length === 0 && r.confidence === "NONE")).toBe(true);
    }
  });
});

describe("English audit: repair proposal safety gates", () => {
  const ledger = jsonl<LedgerRow>("ledger/audit-ledger.jsonl");
  const summary = json<Summary>("ledger/aggregate-summary.json");

  it("has exactly one ledger row per baseline question", () => {
    expect(ledger).toHaveLength(11750);
    expect(new Set(ledger.map((r) => r.id)).size).toBe(11750);
    expect(ledger.every((r) => [602, 4959].includes(r.subjectId))).toBe(true);
  });

  it("never proposes an answer that is absent from the active row's options", () => {
    const bad = ledger.filter((r) => r.proposedActive && !r.proposedOptions.some((o) => o.trim() === r.proposedAnswer.trim()));
    expect(bad.map((r) => r.id)).toEqual([]);
  });

  it("only applies verified key changes with a trusted matching semantic finding", () => {
    const changes = ledger.filter((r) => r.actions.includes("SET_VERIFIED_ANSWER"));
    expect(changes).toHaveLength(summary.byAction.SET_VERIFIED_ANSWER);
    expect(changes.length).toBeGreaterThan(0);
    for (const r of changes) {
      const trusted = r.semantic.some((s) =>
        s.source === "REVIEWED_FINDING" &&
        ["HIGH", "MEDIUM"].includes(s.confidence) &&
        s.codes.includes("WRONG_KEY") &&
        s.verifiedAnswer === r.proposedAnswer &&
        Boolean(s.evidence));
      expect(trusted, `id ${r.id}`).toBe(true);
    }
  });

  it("only maps a bare letter to the option stored at that letter's index", () => {
    const repairs = ledger.filter((r) => r.actions.includes("REPAIR_LETTER"));
    expect(repairs).toHaveLength(summary.byAction.REPAIR_LETTER);
    for (const r of repairs) {
      const letter = /^\s*([A-D])\s*$/i.exec(r.originalAnswer);
      const idx = letter ? letter[1].toUpperCase().charCodeAt(0) - 65 : -1;
      expect(letter, `id ${r.id}`).not.toBeNull();
      expect(r.proposedAnswer, `id ${r.id}`).toBe(r.proposedOptions[idx]);
    }
  });

  it("records deactivation instead of deletion and preserves all question IDs", () => {
    expect(summary.byActive).toEqual({ ACTIVE: 10685, SOFT_DEACTIVATED: 1065 });
    expect(ledger.filter((r) => !r.proposedActive)).toHaveLength(1065);
    expect(ledger.filter((r) => r.actions.some((a) => a.startsWith("DELETE")))).toEqual([]);
  });
});

describe("English audit: post-repair reconciliation", () => {
  type Verification = {
    ok: boolean;
    canonicalMatchesLedger: boolean;
    expectedRows: number;
    actualRows: number;
    fieldDiffs: Record<string, number>;
    examples: unknown[];
    activeCounts: { active: number; softDeactivated: number };
    auditStatusCounts: Record<string, number>;
    relationDiffs: unknown[];
  };

  const verification = json<Verification>("post-repair/verification.json");
  const summary = json<Summary>("ledger/aggregate-summary.json");

  it("matches the ledger projection exactly with no field or relationship drift", () => {
    expect(verification.ok).toBe(true);
    expect(verification.canonicalMatchesLedger).toBe(true);
    expect(verification.expectedRows).toBe(11750);
    expect(verification.actualRows).toBe(11750);
    expect(verification.fieldDiffs).toEqual({});
    expect(verification.examples).toEqual([]);
    expect(verification.relationDiffs).toEqual([]);
  });

  it("matches proposed active and audit-status totals", () => {
    expect(verification.activeCounts).toEqual({ active: 10685, softDeactivated: 1065 });
    expect(verification.auditStatusCounts).toEqual(summary.byAuditStatus);
  });

  it("leaves no uppercase bare-letter key in the learner-facing active pool", () => {
    const rows = jsonl<{ active: boolean; correctAnswer: string }>("post-repair/questions.jsonl");
    const bad = rows.filter((r) => r.active && ["A", "B", "C", "D"].includes(r.correctAnswer.trim()));
    expect(bad).toEqual([]);
  });
});
