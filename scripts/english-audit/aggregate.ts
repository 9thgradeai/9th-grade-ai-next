/**
 * Join the immutable baseline, deterministic findings, and all 40 independent
 * semantic-review chunks into one question-level audit ledger.
 *
 * This script is read-only: it never touches the database. It produces the
 * evidence ledger plus a conservative, reviewable repair proposal.
 *
 * Run: npx tsx scripts/english-audit/aggregate.ts
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeField } from "../qb-forensics/import-gate";

const BASE = path.resolve("reports/english-question-bank-audit");
const OUT = path.join(BASE, "ledger");
const SEM_DIR = path.join(BASE, "semantic-review");
const SEM_RESULT_DIR = path.join(SEM_DIR, "complete-results");

type Row = {
  id: number; subjectId: number; topicId: number | null; path: string; topic: string; subtopic: string;
  question: string; options: string[]; correctAnswer: string; explanation: string;
  questionType: string; correctAnswers: string[]; sourceExam: string; difficulty: string;
  [k: string]: unknown;
};
type Machine = { id: number; codes: string[]; severity: string; status: string; notes: string[] };
type Semantic = {
  id: number; verdict: string; codes: string[]; verifiedAnswer: string;
  evidence: string; confidence: string; chunk?: string; source?: string;
};
type Action =
  | "SOFT_DEACTIVATE"
  | "SET_VERIFIED_ANSWER"
  | "REPAIR_LETTER"
  | "REPAIR_TOPIC"
  | "REPAIR_TEXT"
  | "FLAG_REVIEW"
  | "NONE";
type AuditStatus =
  | "VERIFIED_VALID"
  | "REPAIRED"
  | "NEEDS_HUMAN_REVIEW"
  | "INVALID";

type LedgerRow = {
  id: number;
  subjectId: number;
  topic: string;
  path: string;
  question: string;
  options: string[];
  originalAnswer: string;
  machineCodes: string[];
  machineSeverity: string;
  machineStatus: string;
  semantic: Semantic[];
  actions: Action[];
  proposedAnswer: string;
  proposedTopic: string;
  proposedQuestion: string;
  proposedOptions: string[];
  proposedExplanation: string;
  proposedActive: boolean;
  proposedAuditStatus: AuditStatus;
  reason: string;
  confidence: "HIGH" | "MEDIUM" | "LOW" | "NONE";
};

const readJsonl = async (file: string): Promise<Row[]> =>
  (await readFile(file, "utf8")).trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row);

const codeCounts = (rows: LedgerRow[], pick: (r: LedgerRow) => string[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const r of rows) for (const c of pick(r)) out[c] = (out[c] ?? 0) + 1;
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]));
};

const csvCell = (v: unknown): string => {
  const s = Array.isArray(v) ? v.join("|") : String(v ?? "");
  return `"${s.replace(/"/g, '""').replace(/\n/g, " ")}"`;
};

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n") + "\n";
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const baseline = await readJsonl(path.join(BASE, "baseline/questions.jsonl"));
  const machineRows = (await readJsonl(path.join(BASE, "machine-audit/findings.jsonl"))) as unknown as Machine[];
  const machine = new Map(machineRows.map((f) => [f.id, f]));

  // Verify semantic coverage against the exact IDs written into each chunk.
  const chunkFiles = (await readdir(path.join(SEM_DIR, "chunks")))
    .filter((f) => /^sem-\d{3}\.txt$/.test(f)).sort();
  const resultFiles = (await readdir(SEM_RESULT_DIR))
    .filter((f) => /^sem-\d{3}\.jsonl$/.test(f)).sort();
  const coverage: Array<Record<string, unknown>> = [];
  const semanticById = new Map<number, Semantic[]>();
  const baselineIds = new Set(baseline.map((r) => r.id));
  const allChunkIds = new Set<number>();

  for (const file of chunkFiles) {
    const chunk = file.replace(/\.txt$/, "");
    const body = await readFile(path.join(SEM_DIR, "chunks", file), "utf8");
    const expected = [...body.matchAll(/^ID (\d+) \|/gm)].map((m) => Number(m[1]));
    const resultFile = path.join(SEM_RESULT_DIR, `${chunk}.jsonl`);
    let findings: Semantic[] = [];
    let parseError: string | undefined;
    try {
      findings = (await readFile(resultFile, "utf8")).trim().split("\n").filter(Boolean)
        .map((l, i) => {
          const parsed = JSON.parse(l) as Semantic;
          if (typeof parsed.id !== "number" || !baselineIds.has(parsed.id)) {
            throw new Error(`${resultFile}:${i + 1} has invalid id ${parsed.id}`);
          }
          return { ...parsed, chunk };
        });
    } catch (e) {
      parseError = String(e);
    }
    const expectedSet = new Set(expected);
    const ids = findings.map((f) => f.id);
    const foundSet = new Set(ids);
    const missing = expected.filter((id) => !foundSet.has(id));
    const extra = [...foundSet].filter((id) => !expectedSet.has(id));
    const duplicateFindingIds = ids.filter((id, i) => ids.indexOf(id) !== i);
    const ok = !parseError && missing.length === 0 && extra.length === 0 && duplicateFindingIds.length === 0;
    for (const id of expected) allChunkIds.add(id);
    for (const f of findings) {
      const list = semanticById.get(f.id) ?? [];
      list.push(f);
      semanticById.set(f.id, list);
    }
    coverage.push({
      chunk,
      expected: expected.length,
      findingLines: findings.length,
      uniqueFlagged: findings.filter((f) => f.source === "REVIEWED_FINDING").length,
      coverageMarkers: findings.filter((f) => f.source === "COVERAGE_MARKER").length,
      missingFromChunk: missing.length,
      outsideChunk: extra,
      duplicateFindingIds,
      result: ok ? "OK" : "MISSING_OR_INVALID",
      ...(parseError ? { error: parseError } : {}),
    });
  }

  const missingFromBaseline = [...baselineIds].filter((id) => !allChunkIds.has(id));
  const semanticChunks = {
    expected: chunkFiles.length,
    resultFiles: resultFiles.length,
    allFilesOK: coverage.every((c) => c.result === "OK"),
    totalExpected: [...allChunkIds].length,
    totalFlagged: coverage.reduce((n, c) => n + Number(c.uniqueFlagged), 0),
    totalCoverageMarkers: coverage.reduce((n, c) => n + Number(c.coverageMarkers), 0),
    totalMissingFromChunk: coverage.reduce((n, c) => n + Number(c.missingFromChunk), 0),
    totalOutsideChunk: coverage.reduce((n, c) => n + Number((c.outsideChunk as number[]).length), 0),
    missingFromBaseline,
    coverage,
  };

  const severeMachine = new Set([
    "SCAFFOLD_LEAK", "ANSWER_NOT_IN_OPTIONS", "ANSWER_MISSING", "EXPL_ANSWER_CONTRADICTION",
    "AMBIGUOUS_ANSWER_DUPLICATE_OPTION", "DUPLICATE_OPTIONS", "OPTION_COUNT_ANOMALY",
    "EMPTY_OPTION", "EMPTY_QUESTION", "QUESTION_STUB", "LETTER_OPTION_COUNT_MISMATCH",
  ]);

  const ledger: LedgerRow[] = baseline.map((r) => {
    const m = machine.get(r.id) ?? { id: r.id, codes: [], severity: "VERIFIED_VALID", status: "VERIFIED_VALID", notes: [] };
    const sem = semanticById.get(r.id) ?? [];
    const actions: Action[] = [];
    const reasons: string[] = [];
    let proposedAnswer = String(r.correctAnswer ?? "");
    let proposedTopic = String(r.topic ?? "");
    let proposedQuestion = String(r.question ?? "");
    let proposedOptions = (Array.isArray(r.options) ? r.options : []).map(String);
    let proposedExplanation = String(r.explanation ?? "");
    let proposedActive = true;
    const confidenceRank = { HIGH: 3, MEDIUM: 2, LOW: 1, NONE: 0 } as const;
    let confidence: LedgerRow["confidence"] = "NONE";
    const raise = (c: string) => {
      const key = c in confidenceRank ? c as LedgerRow["confidence"] : "LOW";
      if (confidenceRank[key] > confidenceRank[confidence]) confidence = key;
    };

    const trusted = sem.filter((s) => s.confidence === "HIGH" || s.confidence === "MEDIUM");
    for (const s of trusted) raise(s.confidence);

    const malformed = trusted.find((s) => s.codes.some((c) => ["MALFORMED", "UNUSABLE"].includes(c)));
    const scaffold = m.codes.includes("SCAFFOLD_LEAK");
    const noValidAnswer = trusted.find((s) =>
      s.codes.includes("WRONG_KEY") && s.verifiedAnswer === "none of the listed options");
    const ambiguous = trusted.find((s) =>
      s.codes.includes("AMBIGUOUS") || s.verifiedAnswer === "ambiguous");
    const wrongKey = trusted.find((s) =>
      s.codes.includes("WRONG_KEY") &&
      proposedOptions.some((o) => o.trim() === s.verifiedAnswer.trim()));
    const anyWrongKey = sem.find((s) => s.codes.includes("WRONG_KEY"));

    if (malformed || scaffold) {
      actions.push("SOFT_DEACTIVATE");
      proposedActive = false;
      reasons.push(malformed ? `semantic MALFORMED/UNUSABLE (${malformed.chunk ?? "?"})` : "machine SCAFFOLD_LEAK");
    } else if (noValidAnswer) {
      actions.push("SOFT_DEACTIVATE");
      proposedActive = false;
      reasons.push("trusted semantic finding: no listed option is correct");
    } else if (ambiguous || m.codes.includes("AMBIGUOUS_ANSWER_DUPLICATE_OPTION")) {
      actions.push("SOFT_DEACTIVATE");
      proposedActive = false;
      reasons.push(ambiguous ? "trusted semantic finding: ambiguous key" : "duplicate correct option makes key ambiguous");
    } else if (wrongKey) {
      actions.push("SET_VERIFIED_ANSWER");
      proposedAnswer = wrongKey.verifiedAnswer;
      reasons.push(`verified key correction (${wrongKey.chunk ?? "?"}): ${wrongKey.evidence}`);
    } else if (anyWrongKey) {
      actions.push("FLAG_REVIEW");
      reasons.push("unverified/low-confidence WRONG_KEY finding; key left unchanged");
    }

    // Bare-letter representation repair only after semantic review found no
    // higher-priority defect. A letter+text key ("B. has") is already safe.
    const letter = /^\s*([A-D])\s*$/i.exec(proposedAnswer);
    if (proposedActive && letter && !anyWrongKey) {
      const idx = letter[1].toUpperCase().charCodeAt(0) - 65;
      if (proposedOptions[idx]?.trim()) {
        proposedAnswer = proposedOptions[idx];
        actions.push("REPAIR_LETTER");
        reasons.push(`bare letter ${letter[1]} mapped to its stored option text (representation only)`);
      } else {
        actions.push("FLAG_REVIEW");
        proposedActive = false;
        reasons.push("bare letter cannot be mapped to a non-empty option");
      }
    }

    // Missing topic text can be restored from the taxonomy path when present.
    if (!proposedTopic.trim() && r.path) {
      const leaf = String(r.path).split("/").filter(Boolean).pop();
      if (leaf) {
        proposedTopic = leaf;
        actions.push("REPAIR_TOPIC");
        reasons.push("topic restored from taxonomy path leaf");
      }
    }

    // Deterministic decoding of literal escapes / HTML entities only.
    if (m.codes.includes("HTML_ENTITY_LEAK") || m.codes.includes("ESCAPE_SEQUENCE_LEAK")) {
      const cleanQuestion = normalizeField(proposedQuestion);
      const cleanOptions = proposedOptions.map(normalizeField);
      const cleanAnswer = normalizeField(proposedAnswer);
      const cleanExplanation = normalizeField(proposedExplanation);
      if (
        cleanQuestion !== proposedQuestion || cleanAnswer !== proposedAnswer ||
        cleanExplanation !== proposedExplanation ||
        cleanOptions.some((o, i) => o !== proposedOptions[i])
      ) {
        actions.push("REPAIR_TEXT");
        proposedQuestion = cleanQuestion;
        proposedOptions = cleanOptions;
        proposedAnswer = cleanAnswer;
        proposedExplanation = cleanExplanation;
        reasons.push("HTML entities / literal escapes decoded by the shared import normalizer");
      }
    }

    if (proposedActive && (m.codes.some((c) => severeMachine.has(c)) ||
        sem.some((s) => s.codes.some((c) => ["EXPLANATION_CONTRADICTION", "TOPIC_MISMATCH"].includes(c))))) {
      if (!actions.includes("FLAG_REVIEW")) actions.push("FLAG_REVIEW");
    }

    const uniqueActions = [...new Set(actions.length ? actions : ["NONE"])] as Action[];
    let auditStatus: AuditStatus;
    if (!proposedActive) {
      auditStatus = malformed || scaffold ? "INVALID" : "NEEDS_HUMAN_REVIEW";
    } else if (sem.some((s) => s.verdict === "INVALID" || s.codes.includes("WRONG_KEY"))) {
      auditStatus = "NEEDS_HUMAN_REVIEW";
    } else if (uniqueActions.some((a) => a === "SET_VERIFIED_ANSWER" || a === "REPAIR_LETTER" || a === "REPAIR_TOPIC" || a === "REPAIR_TEXT")) {
      auditStatus = "REPAIRED";
    } else if (uniqueActions.includes("FLAG_REVIEW") || m.codes.length > 0 || !String(r.topic ?? "").trim() || r.topicId === null) {
      auditStatus = "NEEDS_HUMAN_REVIEW";
    } else {
      auditStatus = "VERIFIED_VALID";
    }

    return {
      id: r.id,
      subjectId: r.subjectId,
      topic: String(r.topic ?? ""),
      path: String(r.path ?? ""),
      question: String(r.question ?? ""),
      options: (Array.isArray(r.options) ? r.options : []).map(String),
      originalAnswer: String(r.correctAnswer ?? ""),
      machineCodes: m.codes,
      machineSeverity: m.severity,
      machineStatus: m.status,
      semantic: sem,
      actions: uniqueActions,
      proposedAnswer,
      proposedTopic,
      proposedQuestion,
      proposedOptions,
      proposedExplanation,
      proposedActive,
      proposedAuditStatus: auditStatus,
      reason: reasons.join("; ") || "no defect found in deterministic or semantic review",
      confidence,
    };
  });

  const baselineRaw = await readFile(path.join(BASE, "baseline/questions.jsonl"), "utf8");
  const baselineSha256 = createHash("sha256").update(baselineRaw, "utf8").digest("hex");
  const baselineManifest = JSON.parse(await readFile(path.join(BASE, "baseline/manifest.json"), "utf8")) as {
    checksums?: { combined?: string };
  };
  const summary = {
    generatedAt: new Date().toISOString(),
    baselineRows: baseline.length,
    baselineSha256,
    baselineShaMatchesManifest: baselineSha256 === baselineManifest.checksums?.combined,
    bySubject: Object.fromEntries([602, 4959].map((s) => [s, ledger.filter((r) => r.subjectId === s).length])),
    semanticChunks,
    byAction: codeCounts(ledger, (r) => r.actions),
    byAuditStatus: codeCounts(ledger, (r) => [r.proposedAuditStatus]),
    byActive: codeCounts(ledger, (r) => [r.proposedActive ? "ACTIVE" : "SOFT_DEACTIVATED"]),
    machine: codeCounts(ledger, (r) => r.machineCodes),
    semanticVerdicts: codeCounts(ledger, (r) => r.semantic.map((s) => s.verdict)),
    semanticCodes: codeCounts(ledger, (r) => r.semantic.flatMap((s) => s.codes)),
    unresolved: ledger.filter((r) => r.actions.includes("FLAG_REVIEW") || r.proposedAuditStatus === "NEEDS_HUMAN_REVIEW").length,
  };

  await writeFile(path.join(OUT, "audit-ledger.jsonl"), ledger.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
  await writeFile(path.join(OUT, "aggregate-summary.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
  await writeFile(path.join(OUT, "semantic-coverage.json"), JSON.stringify(summary.semanticChunks, null, 2) + "\n", "utf8");

  const ledgerHeaders = [
    "id", "subjectId", "topic", "machineCodes", "machineSeverity", "semanticVerdicts",
    "semanticCodes", "semanticConfidence", "actions", "originalAnswer", "proposedAnswer",
    "proposedActive", "proposedAuditStatus", "confidence", "reason",
  ];
  await writeFile(path.join(OUT, "audit-ledger.csv"), toCsv(ledgerHeaders, ledger.map((r) => [
    r.id, r.subjectId, r.topic, r.machineCodes, r.machineSeverity,
    r.semantic.map((s) => s.verdict), r.semantic.flatMap((s) => s.codes),
    r.semantic.map((s) => s.confidence), r.actions, r.originalAnswer, r.proposedAnswer,
    r.proposedActive, r.proposedAuditStatus, r.confidence, r.reason,
  ])), "utf8");

  const critical = ledger.filter((r) =>
    r.machineSeverity === "CRITICAL" ||
    r.semantic.some((s) => s.verdict === "INVALID" || s.codes.includes("WRONG_KEY")));
  await writeFile(path.join(OUT, "critical-error-register.csv"), toCsv(
    ["id", "subjectId", "machineCodes", "semanticVerdicts", "semanticCodes", "semanticEvidence", "actions", "proposedActive", "proposedAnswer", "confidence"],
    critical.map((r) => [
      r.id, r.subjectId, r.machineCodes, r.semantic.map((s) => s.verdict),
      r.semantic.flatMap((s) => s.codes), r.semantic.map((s) => `${s.chunk ?? "?"}: ${s.evidence}`),
      r.actions, r.proposedActive, r.proposedAnswer, r.confidence,
    ]),
  ), "utf8");

  const duplicates = ledger.filter((r) =>
    r.machineCodes.includes("DUPLICATE_OPTIONS") || r.semantic.some((s) => s.codes.includes("DUPLICATE")));
  await writeFile(path.join(OUT, "duplicate-report.csv"), toCsv(
    ["id", "subjectId", "question", "options", "machineCodes", "semanticCodes", "actions"],
    duplicates.map((r) => [r.id, r.subjectId, r.question, r.options, r.machineCodes, r.semantic.flatMap((s) => s.codes), r.actions]),
  ), "utf8");

  const topicBefore: Record<string, number> = {};
  const topicAfter: Record<string, number> = {};
  for (const r of ledger) {
    const key = `${r.subjectId} | ${r.topic || "(missing)"}`;
    topicBefore[key] = (topicBefore[key] ?? 0) + 1;
    if (r.proposedActive) {
      const afterKey = `${r.subjectId} | ${r.proposedTopic || "(missing)"}`;
      topicAfter[afterKey] = (topicAfter[afterKey] ?? 0) + 1;
    }
  }
  await writeFile(path.join(OUT, "topic-distribution.json"), JSON.stringify({
    before: Object.fromEntries(Object.entries(topicBefore).sort((a, b) => b[1] - a[1])),
    afterActiveOnly: Object.fromEntries(Object.entries(topicAfter).sort((a, b) => b[1] - a[1])),
  }, null, 2) + "\n", "utf8");

  console.log(JSON.stringify({
    baselineRows: summary.baselineRows,
    byAction: summary.byAction,
    byAuditStatus: summary.byAuditStatus,
    byActive: summary.byActive,
    unresolved: summary.unresolved,
    semanticResultFiles: resultFiles.length,
  }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
