/**
 * Read-only evidence-integrity tests for the all-subjects MCQ forensic audit.
 *
 * These tests guard the audit artifacts themselves: they verify that the
 * inventory reconciles, that every finding carries the required columns and
 * honest verification state, and that no repair was silently applied. They do
 * not modify the database or any report.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit/all-subjects-quality-audit");

function read(rel: string): string {
  return readFileSync(path.join(ROOT, rel), "utf8");
}

function json<T>(rel: string): T {
  // The full inventory snapshots are committed gzip-compressed because GitHub
  // rejects files over 100 MB. Locally, the raw file takes precedence.
  let text: string;
  try {
    text = read(rel);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    text = gunzipSync(readFileSync(path.join(ROOT, `${rel}.gz`))).toString("utf8");
  }
  return JSON.parse(text) as T;
}

function csvRows(text: string): Array<Record<string, string>> {
  const lines = text.trim().split("\n");
  const header = lines.shift()!.replace(/^\uFEFF/, "").split(",");
  return lines.map((line) => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]!;
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i += 1; }
        else inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) { cells.push(current); current = ""; }
      else current += ch;
    }
    cells.push(current);
    return Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ""]));
  });
}

const REQUIRED_COLUMNS = [
  "questionId", "subject", "examCategory", "language", "originalIssue", "severity",
  "investigationResult", "evidence", "proposedCorrection", "verificationStatus", "repairApplied",
];

const FINDING_FILES = [
  "ANSWER-KEY-AND-MAPPING-AUDIT.csv",
  "EMPTY-OPTION-AND-STRUCTURAL-AUDIT.csv",
  "MATHEMATICAL-AND-LATEX-AUDIT.csv",
  "ENGLISH-LANGUAGE-AND-LITERATURE-AUDIT.csv",
  "BANGLA-LANGUAGE-AND-LITERATURE-AUDIT.csv",
  "SUBJECT-SPECIFIC-ACADEMIC-FINDINGS.csv",
  "UNICODE-AND-RENDERING-AUDIT.csv",
  "QUESTION-QUALITY-AND-TAXONOMY-AUDIT.csv",
];

describe("all-subjects audit: authoritative inventory", () => {
  it("records exactly 51,272 questions and a matching CSV checksum", () => {
    const summary = json<{ totalQuestionRows: number; inventoryCsvSha256: string }>("inventory-summary.json");
    const csv = read("COMPLETE-DATABASE-INVENTORY.csv");
    const rows = csvRows(csv);
    expect(summary.totalQuestionRows).toBe(51272);
    expect(rows).toHaveLength(51272);
    expect(createHash("sha256").update(csv.replace(/\n$/, "")).digest("hex")).toBe(summary.inventoryCsvSha256);
  });

  it("reconciles the three audit scopes to the full inventory", () => {
    const summary = json<{
      totalQuestionRows: number;
      subjects: Record<string, number>;
      languages: Record<string, number>;
      active: Record<string, number>;
      auditStatus: Record<string, number>;
    }>("inventory-summary.json");
    const englishSubjects = (summary.subjects["602:English Language and Literature"] ?? 0) +
      (summary.subjects["4959:English Language and Literature"] ?? 0);
    // Bilingual rows inside the two English subjects (from the per-subject
    // language cross-tab in SUBJECT-AND-EXAM-SCOPE-RECONCILIATION.md).
    const englishSubjectBilingual = 877 + 353;
    const bangla = summary.languages.BANGLA ?? 0;
    const bilingualOutsideEnglish = (summary.languages.BILINGUAL ?? 0) - englishSubjectBilingual;
    const englishOutsideEnglishSubjects = (summary.languages.ENGLISH ?? 0) - 4090 - 6430;
    const unreviewed = summary.auditStatus.UNREVIEWED ?? 0;
    expect(englishSubjects).toBe(11750);
    expect(bangla).toBe(19194);
    expect(bangla + bilingualOutsideEnglish).toBe(31135);
    expect(englishOutsideEnglishSubjects).toBe(8387);
    expect(unreviewed).toBe(8387);
    expect(englishSubjects + bangla + bilingualOutsideEnglish + englishOutsideEnglishSubjects).toBe(51272);
    expect((summary.active.true ?? 0) + (summary.active.false ?? 0)).toBe(51272);
  });
});

describe("all-subjects audit: finding evidence shape", () => {
  it.each(FINDING_FILES)("%s includes every required column", (file) => {
    const header = read(file).split("\n")[0]!.replace(/^\uFEFF/, "").split(",");
    for (const column of REQUIRED_COLUMNS) expect(header).toContain(column);
  });

  it.each(FINDING_FILES)("%s marks every finding UNVERIFIED and not repaired", (file) => {
    const rows = csvRows(read(file));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.verificationStatus).toBe("UNVERIFIED");
      expect(row.repairApplied).toBe("NO");
      expect(row.questionId).toMatch(/^\d+$/);
    }
  });
});

// The root-level finding CSVs and REPAIR-MANIFEST.csv are the FROZEN
// pre-repair snapshots produced by the read-only scan. Their `repairApplied =
// NO` values describe that snapshot truthfully. Applied repairs are verified
// separately against REPAIR-APPLY-LOG.jsonl and the post-repair evidence set.
describe("all-subjects audit: frozen pre-repair repair boundary", () => {
  it("records proposed repairs in the frozen pre-repair snapshot and preserves attempt history", () => {
    const rows = csvRows(read("REPAIR-MANIFEST.csv"));
    expect(rows.length).toBeGreaterThan(50000);
    for (const row of rows) {
      expect(row.repairApplied).toBe("NO");
      expect(row.preserveAttempts).toBe("YES");
      expect(row.preserveIdAndProvenance).toBe("YES");
      expect(row.verificationStatus).toBe("UNVERIFIED");
    }
  });

  it("keeps authoritative factual verification separate from AI opinions", () => {
    const rows = csvRows(read("FACTUAL-SOURCE-VERIFICATION.csv"));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.verificationStatus).toBe("VERIFIED_BY_AUTHORITATIVE_SOURCE");
      expect(row.evidenceOrSource.length).toBeGreaterThan(50);
      expect(row.sourceDate.length).toBeGreaterThan(0);
      expect(row.repairApplied).toBe("NO");
    }
  });
});

describe("all-subjects audit: applied repairs and post-repair verification", () => {
  type ApplyEntry = {
    questionId: number;
    changes: Array<{
      questionId: number;
      field: string;
      oldValue: unknown;
      newValue: unknown;
      evidence: string;
      class: string;
    }>;
    appliedAt: string;
  };

  function applyLog(): ApplyEntry[] {
    return read("REPAIR-APPLY-LOG.jsonl")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as ApplyEntry);
  }

  it("logs exactly the authorized three repair classes with per-item evidence", () => {
    const log = applyLog();
    expect(log).toHaveLength(440);
    const byClass: Record<string, number> = {};
    for (const entry of log) {
      expect(entry.questionId).toBeGreaterThan(0);
      expect(entry.appliedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      for (const change of entry.changes) {
        expect(change.questionId).toBe(entry.questionId);
        expect(change.evidence.length).toBeGreaterThan(20);
        byClass[change.class] = (byClass[change.class] ?? 0) + 1;
      }
    }
    expect(byClass).toEqual({ NFC: 491, VERIFIED_ANSWER_KEY: 1, VERIFIED_STRUCTURAL: 1 });
  });

  it("asserts NFC changes are canonically equivalent", () => {
    for (const entry of applyLog()) {
      for (const change of entry.changes) {
        if (change.class !== "NFC") continue;
        const before = change.oldValue as string | string[];
        const after = change.newValue as string | string[];
        if (Array.isArray(before) && Array.isArray(after)) {
          expect(before).toHaveLength(after.length);
          for (let i = 0; i < before.length; i += 1) {
            expect(before[i]!.normalize("NFD")).toBe(after[i]!.normalize("NFD"));
          }
        } else {
          expect((before as string).normalize("NFD")).toBe((after as string).normalize("NFD"));
        }
      }
    }
  });

  it("changes only the logged questions and preserves every attempt count", () => {
    const pre = json<{ rows: Array<Record<string, unknown> & { id: number }> }>("inventory-full.json");
    const post = json<{ rows: Array<Record<string, unknown> & { id: number }> }>("post-repair/inventory-full.json");
    expect(pre.rows).toHaveLength(51272);
    expect(post.rows).toHaveLength(51272);
    const preById = new Map(pre.rows.map((row) => [row.id, row]));
    const postById = new Map(post.rows.map((row) => [row.id, row]));
    const changed = new Set<number>();
    for (const [id, row] of preById) {
      const after = postById.get(id)!;
      for (const [field, value] of Object.entries(row)) {
        if (field === "updatedAt") continue;
        if (JSON.stringify(value) !== JSON.stringify(after[field])) changed.add(id);
      }
    }
    const logged = new Set(applyLog().map((entry) => entry.questionId));
    expect([...changed].sort((a, b) => a - b)).toEqual([...logged].sort((a, b) => a - b));
    expect(pre.rows.reduce((sum, row) => sum + Number(row.attempts ?? 0), 0))
      .toBe(post.rows.reduce((sum, row) => sum + Number(row.attempts ?? 0), 0));
  });

  it("applies the two authoritative repairs exactly as evidenced", () => {
    const post = json<{ rows: Array<{ id: number; correctAnswer: string; options: string[]; optionsArray: string[] }> }>(
      "post-repair/inventory-full.json",
    );
    const byId = new Map(post.rows.map((row) => [row.id, row]));
    expect(byId.get(32630)?.correctAnswer).toBe("c. Manoranjan Dhar");
    expect(byId.get(32636)?.optionsArray[0]).toBe("দেশোয়ালি");
    expect(byId.get(32636)?.options[0]).toBe("দেশোয়ালি");
  });

  it("shows the two fatal findings cleared in the post-repair deterministic scan", () => {
    const pre = json<{ gateVerdicts: { REJECT: number } }>("machine-scan-summary.json");
    const post = json<{ gateVerdicts: { REJECT: number } }>("post-repair/machine-scan-summary.json");
    expect(pre.gateVerdicts.REJECT).toBe(1530);
    expect(post.gateVerdicts.REJECT).toBe(1528);
  });

  it("marks the authoritative verifications as applied in the post-repair evidence", () => {
    const rows = csvRows(read("post-repair/FACTUAL-SOURCE-VERIFICATION.csv"));
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.verificationStatus).toBe("VERIFIED_BY_AUTHORITATIVE_SOURCE");
      expect(row.repairApplied).toBe("YES");
      expect(row.appliedRepair.length).toBeGreaterThan(10);
    }
  });
});

describe("all-subjects audit: triage provenance", () => {
  it("tracks model and prompt version on every triage record", () => {
    const dir = path.join(ROOT, "ai-triage", "results");
    let checked = 0;
    for (const file of readdirSync(dir).filter((name: string) => name.endsWith(".jsonl"))) {
      for (const line of readFileSync(path.join(dir, file), "utf8").trim().split("\n")) {
        if (!line) continue;
        const record = JSON.parse(line) as { model?: string; promptVersion?: string; checkedAt?: string };
        expect(record.model).toBeTruthy();
        expect(record.promptVersion).toMatch(/^all-subjects-v/);
        expect(record.checkedAt).toBeTruthy();
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
