/**
 * Evidence-led repair runner for the two English question banks.
 *
 * Modes:
 *   dry-run (default) — read database, validate ledger, write a complete plan
 *   apply             — apply the same plan in bounded transactions
 *   resume            — finish a partially applied run; keeps the original rollback
 *   verify            — export post-repair rows and reconcile against the ledger
 *
 * The script never deletes rows, never changes IDs/source metadata/relationships,
 * never touches updatedAt, and never writes outside reports/english-question-bank-audit.
 *
 * Run with DATABASE_URL set, e.g.:
 *   set -a; . ./.env.local; set +a; npx tsx scripts/english-audit/repair.ts dry-run
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";
import { detect, type Row as AuditRow } from "./audit";

const BASE = path.resolve("reports/english-question-bank-audit");
const BASELINE_FILE = path.join(BASE, "baseline/questions.jsonl");
const LEDGER_FILE = path.join(BASE, "ledger/audit-ledger.jsonl");
const REPAIR_DIR = path.join(BASE, "repairs");
const POST_DIR = path.join(BASE, "post-repair");
const TARGET_SUBJECTS = [602, 4959] as const;
const BATCH_SIZE = 500;

const BASE_FIELDS = [
  "id", "ecosystemId", "subjectId", "topicId", "path", "topic", "subtopic", "question",
  "options", "correctAnswer", "explanation", "rawMath", "questionType", "correctAnswers",
  "statements", "media", "difficulty", "year", "sourceExam", "bcsTerm", "examId",
  "paperId", "questionNumber", "sourceKey", "createdAt", "updatedAt",
] as const;
const MUTABLE_FIELDS = ["topic", "question", "options", "correctAnswer", "explanation", "active", "auditStatus"] as const;
type MutableField = (typeof MUTABLE_FIELDS)[number];

type BaselineRow = Record<(typeof BASE_FIELDS)[number], unknown>;
type DbRow = BaselineRow & { active: boolean; auditStatus: string };
type LedgerRow = {
  id: number; subjectId: number; actions: string[]; proposedAnswer: string;
  proposedTopic: string; proposedQuestion: string; proposedOptions: string[];
  proposedExplanation: string; proposedActive: boolean; proposedAuditStatus: string;
  confidence: string; reason: string;
  semantic: Array<{ source?: string; confidence: string; codes: string[];
    verifiedAnswer: string; evidence: string }>;
};

type Change = {
  id: number; subjectId: number; actions: string[]; reason: string; confidence: string;
  before: Record<MutableField, unknown>; after: Record<MutableField, unknown>; fields: MutableField[];
};

type Plan = {
  generatedAt: string;
  baselineSha256: string;
  ledgerSha256: string;
  currentRowCount: number;
  driftCount: number;
  drift: Array<{ id: number; fields: string[] }>;
  changedRows: number;
  fieldChangeCounts: Record<string, number>;
  actionCounts: Record<string, number>;
  changes: Change[];
};

const sha256 = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");
const readJsonl = async <T>(file: string): Promise<T[]> =>
  (await readFile(file, "utf8")).trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as T);
const canon = (v: unknown): string => JSON.stringify(v ?? null);
const same = (a: unknown, b: unknown): boolean => canon(a) === canon(b);

function sqlLit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
}

function rowToCanonical(row: Record<string, unknown>): string {
  const ordered: Record<string, unknown> = {};
  for (const f of [...BASE_FIELDS, "active", "auditStatus"]) ordered[f] = row[f] ?? null;
  return JSON.stringify(ordered);
}

async function fetchRows(prisma: PrismaClient): Promise<DbRow[]> {
  const raw = await prisma.$queryRaw<Array<Record<string, unknown>>>`
    SELECT q.id, q."ecosystemId", q."subjectId", q."topicId", q.path, q.topic, q.subtopic,
           q.question, q.options, q."correctAnswer", q.explanation, q."rawMath",
           q."questionType"::text AS "questionType", q."correctAnswers", q.statements, q.media,
           q.difficulty::text AS difficulty, q.year, q."sourceExam", q."bcsTerm",
           q."examId", q."paperId", q."questionNumber", q."sourceKey",
           to_char(q."createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
           to_char(q."updatedAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt",
           q."active", q."auditStatus"
    FROM "Question" q
    WHERE q."subjectId" IN (602, 4959)
    ORDER BY q.id
  `;
  return raw.map((r) => {
    const row = { ...r } as Record<string, unknown>;
    row.options = Array.isArray(r.options) ? (r.options as unknown[]).map(String) : [];
    row.correctAnswers = Array.isArray(r.correctAnswers) ? (r.correctAnswers as unknown[]).map(String) : [];
    row.statements = Array.isArray(r.statements) ? (r.statements as unknown[]).map(String) : [];
    row.media = Array.isArray(r.media) ? (r.media as unknown[]) : [];
    row.id = Number(r.id);
    row.ecosystemId = Number(r.ecosystemId);
    row.subjectId = Number(r.subjectId);
    row.topicId = r.topicId === null ? null : Number(r.topicId);
    row.rawMath = Boolean(r.rawMath);
    row.year = r.year === null ? null : Number(r.year);
    row.examId = r.examId === null ? null : Number(r.examId);
    row.paperId = r.paperId === null ? null : Number(r.paperId);
    row.questionNumber = r.questionNumber === null ? null : Number(r.questionNumber);
    row.active = Boolean(r.active);
    row.auditStatus = String(r.auditStatus ?? "UNREVIEWED");
    return row as DbRow;
  });
}

async function relatedCounts(prisma: PrismaClient): Promise<Record<string, number>> {
  const rows = await prisma.$queryRaw<Array<{ table_name: string; n: bigint }>>`
    SELECT 'QuestionAttempt' AS table_name, count(*)::bigint AS n FROM "QuestionAttempt"
    UNION ALL SELECT 'UserQuestionProgress', count(*)::bigint FROM "UserQuestionProgress"
    UNION ALL SELECT 'Bookmark', count(*)::bigint FROM "Bookmark"
    UNION ALL SELECT 'ExamAttempt', count(*)::bigint FROM "ExamAttempt"
    UNION ALL SELECT 'MockTestResult', count(*)::bigint FROM "MockTestResult"
    UNION ALL SELECT 'LearningEvent', count(*)::bigint FROM "LearningEvent"
  `;
  return Object.fromEntries(rows.map((r) => [r.table_name, Number(r.n)]));
}

function expectedRows(baseline: BaselineRow[], ledger: Map<number, LedgerRow>): DbRow[] {
  return baseline.map((base) => {
    const l = ledger.get(Number(base.id));
    if (!l) throw new Error(`baseline id ${String(base.id)} has no ledger row`);
    return {
      ...base,
      topic: l.proposedTopic,
      question: l.proposedQuestion,
      options: l.proposedOptions,
      correctAnswer: l.proposedAnswer,
      explanation: l.proposedExplanation,
      active: l.proposedActive,
      auditStatus: l.proposedAuditStatus,
    } as DbRow;
  });
}

function validateLedger(baseline: BaselineRow[], ledgerRows: LedgerRow[]): Map<number, LedgerRow> {
  const baselineIds = baseline.map((r) => Number(r.id));
  if (new Set(baselineIds).size !== baselineIds.length) throw new Error("baseline has duplicate IDs");
  if (ledgerRows.length !== baselineIds.length) throw new Error(`ledger row count ${ledgerRows.length} != baseline ${baselineIds.length}`);
  const map = new Map(ledgerRows.map((r) => [r.id, r]));
  const baselineById = new Map(baseline.map((r) => [Number(r.id), r]));
  if (map.size !== ledgerRows.length) throw new Error("ledger has duplicate IDs");
  for (const id of baselineIds) {
    const l = map.get(id);
    if (!l) throw new Error(`ledger missing baseline id ${id}`);
    if (!TARGET_SUBJECTS.includes(l.subjectId as (typeof TARGET_SUBJECTS)[number])) {
      throw new Error(`id ${id} has unexpected subject ${l.subjectId}`);
    }
    if (!Array.isArray(l.proposedOptions)) throw new Error(`id ${id} has invalid proposedOptions`);
    if (l.proposedActive && l.proposedAnswer.trim() && !l.proposedOptions.some((o) => o.trim() === l.proposedAnswer.trim())) {
      throw new Error(`id ${id}: proposed answer is not an option for an active row`);
    }
    if (l.actions.includes("REPAIR_LETTER")) {
      const original = String(baselineById.get(id)?.correctAnswer ?? "");
      const letter = /^\s*([A-D])\s*$/i.exec(original);
      const idx = letter ? letter[1].toUpperCase().charCodeAt(0) - 65 : -1;
      if (!letter || l.proposedAnswer !== l.proposedOptions[idx]) {
        throw new Error(`id ${id}: REPAIR_LETTER does not match baseline option at index`);
      }
    }
    if (l.actions.includes("SET_VERIFIED_ANSWER")) {
      const ok = l.semantic.some((s) => s.source === "REVIEWED_FINDING" &&
        ["HIGH", "MEDIUM"].includes(s.confidence) && s.codes.includes("WRONG_KEY") &&
        s.verifiedAnswer === l.proposedAnswer && Boolean(s.evidence));
      if (!ok) throw new Error(`id ${id}: SET_VERIFIED_ANSWER lacks a trusted finding with matching verifiedAnswer`);
    }
  }
  return map;
}

function buildPlan(baseline: BaselineRow[], ledgerRows: LedgerRow[], current: DbRow[],
  baselineRaw: string, ledgerRaw: string): Plan {
  const ledger = validateLedger(baseline, ledgerRows);
  const expected = expectedRows(baseline, ledger);
  const currentById = new Map(current.map((r) => [Number(r.id), r]));
  if (current.length !== baseline.length) throw new Error(`current row count ${current.length} != baseline ${baseline.length}`);
  const drift: Array<{ id: number; fields: string[] }> = [];
  const changes: Change[] = [];
  const fieldChangeCounts: Record<string, number> = {};
  const actionCounts: Record<string, number> = {};

  for (let i = 0; i < baseline.length; i++) {
    const base = baseline[i];
    const id = Number(base.id);
    const now = currentById.get(id);
    if (!now) throw new Error(`current DB missing id ${id}`);
    const driftFields = BASE_FIELDS.filter((f) => !same(base[f], now[f]));
    if (driftFields.length) drift.push({ id, fields: [...driftFields] });

    const want = expected[i];
    const before = {} as Record<MutableField, unknown>;
    const after = {} as Record<MutableField, unknown>;
    const fields: MutableField[] = [];
    for (const f of MUTABLE_FIELDS) {
      before[f] = now[f];
      after[f] = want[f];
      if (!same(now[f], want[f])) fields.push(f);
    }
    if (!fields.length) continue;
    const l = ledger.get(id)!;
    for (const f of fields) fieldChangeCounts[f] = (fieldChangeCounts[f] ?? 0) + 1;
    for (const a of l.actions) actionCounts[a] = (actionCounts[a] ?? 0) + 1;
    changes.push({
      id, subjectId: Number(base.subjectId), actions: l.actions, reason: l.reason,
      confidence: l.confidence, before, after, fields,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    baselineSha256: sha256(baselineRaw),
    ledgerSha256: sha256(ledgerRaw),
    currentRowCount: current.length,
    driftCount: drift.length,
    drift,
    changedRows: changes.length,
    fieldChangeCounts,
    actionCounts,
    changes,
  };
}

function validateResumeState(baseline: BaselineRow[], ledgerRows: LedgerRow[], current: DbRow[]): number {
  const ledger = validateLedger(baseline, ledgerRows);
  const expected = expectedRows(baseline, ledger);
  const currentById = new Map(current.map((r) => [Number(r.id), r]));
  const mutableContent = new Set<string>(["topic", "question", "options", "correctAnswer", "explanation"]);
  const immutableFields = BASE_FIELDS.filter((f) => !mutableContent.has(f));
  let alreadyApplied = 0;

  for (let i = 0; i < baseline.length; i++) {
    const base = baseline[i];
    const id = Number(base.id);
    const now = currentById.get(id);
    if (!now) throw new Error(`resume: current DB missing id ${id}`);
    for (const f of immutableFields) {
      if (!same(base[f], now[f])) throw new Error(`resume: immutable field ${String(f)} drifted for id ${id}`);
    }
    const baselineState = {
      topic: base.topic, question: base.question, options: base.options,
      correctAnswer: base.correctAnswer, explanation: base.explanation,
      active: true, auditStatus: "UNREVIEWED",
    };
    const expectedState = Object.fromEntries(MUTABLE_FIELDS.map((f) => [f, expected[i][f]]));
    const matchesBaseline = MUTABLE_FIELDS.every((f) => same(now[f], baselineState[f as keyof typeof baselineState]));
    const matchesExpected = MUTABLE_FIELDS.every((f) => same(now[f], expectedState[f]));
    if (!matchesBaseline && !matchesExpected) {
      throw new Error(`resume: id ${id} is in a partial state; refusing to guess its intended values`);
    }
    if (matchesExpected) alreadyApplied++;
  }
  return alreadyApplied;
}

function rollbackSql(changes: Change[]): string {
  const header = [
    "-- English question-bank audit: rollback to exact pre-repair mutable values",
    "-- Generated from live database state immediately before apply. Restores only",
    "-- topic, question, options, correctAnswer, explanation, active, auditStatus.",
    "-- Does not alter IDs, source metadata, relationships, history, or updatedAt.",
    `BEGIN; -- ${changes.length} rows`,
  ];
  const updates = changes.map((c) => {
    const b = c.before;
    return `UPDATE "Question" SET topic=${sqlLit(b.topic)}, question=${sqlLit(b.question)}, ` +
      `options=${sqlLit(JSON.stringify(b.options))}::jsonb, "correctAnswer"=${sqlLit(b.correctAnswer)}, ` +
      `explanation=${sqlLit(b.explanation)}, "active"=${sqlLit(b.active)}, ` +
      `"auditStatus"=${sqlLit(b.auditStatus)} WHERE id=${c.id};`;
  });
  return [...header, ...updates, "COMMIT;", ""].join("\n");
}

async function writePlanArtifacts(plan: Plan, outFile: string, summaryFile: string): Promise<void> {
  await mkdir(REPAIR_DIR, { recursive: true });
  await writeFile(outFile, plan.changes.map((c) => JSON.stringify(c)).join("\n") + "\n", "utf8");
  const { changes: _changes, ...summary } = plan;
  await writeFile(summaryFile, JSON.stringify(summary, null, 2) + "\n", "utf8");
}

async function applyPlan(prisma: PrismaClient, plan: Plan, mode: "apply" | "resume"): Promise<void> {
  if (mode === "apply" && plan.driftCount > 0) {
    throw new Error(`refusing to apply: ${plan.driftCount} rows drifted from baseline`);
  }
  await mkdir(REPAIR_DIR, { recursive: true });
  if (mode === "apply") {
    await writeFile(path.join(REPAIR_DIR, "rollback.sql"), rollbackSql(plan.changes), "utf8");
    await writeFile(path.join(REPAIR_DIR, "apply-log.jsonl"), plan.changes.map((c) => JSON.stringify(c)).join("\n") + "\n", "utf8");
  } else {
    // Preserve the original full rollback generated before the first write.
    await writeFile(path.join(REPAIR_DIR, "resume-rollback.sql"), rollbackSql(plan.changes), "utf8");
    await writeFile(path.join(REPAIR_DIR, "resume-log.jsonl"), plan.changes.map((c) => JSON.stringify(c)).join("\n") + "\n", "utf8");
  }

  let applied = 0;
  for (let i = 0; i < plan.changes.length; i += BATCH_SIZE) {
    const batch = plan.changes.slice(i, i + BATCH_SIZE);
    const payload = batch.map((c) => ({
      id: c.id, topic: c.after.topic, question: c.after.question, options: c.after.options,
      correctAnswer: c.after.correctAnswer, explanation: c.after.explanation,
      active: c.after.active, auditStatus: c.after.auditStatus,
    }));
    await prisma.$transaction(async (tx) => {
      const affected = await tx.$executeRaw(Prisma.sql`
        UPDATE "Question" q SET
          topic=v.topic, question=v.question, options=v.options,
          "correctAnswer"=v."correctAnswer", explanation=v.explanation,
          "active"=v.active, "auditStatus"=v."auditStatus"
        FROM jsonb_to_recordset(${JSON.stringify(payload)}::jsonb) AS v(
          id int, topic text, question text, options jsonb,
          "correctAnswer" text, explanation text, active boolean, "auditStatus" text
        )
        WHERE q.id=v.id
      `);
      if (affected !== batch.length) throw new Error(`batch expected ${batch.length} updates, got ${affected}`);
    }, { timeout: 120_000, maxWait: 30_000 });
    applied += batch.length;
    console.log(`applied ${applied}/${plan.changes.length}`);
  }
  await writeFile(path.join(REPAIR_DIR, `${mode}-summary.json`), JSON.stringify({
    appliedRows: applied,
    batches: Math.ceil(plan.changes.length / BATCH_SIZE),
    batchSize: BATCH_SIZE,
    rollbackSql: mode === "apply"
      ? "reports/english-question-bank-audit/repairs/rollback.sql"
      : "reports/english-question-bank-audit/repairs/rollback.sql (original full rollback; resume-rollback.sql restores only this chunk)",
    note: "updatedAt intentionally unchanged; rollback restores exact pre-repair mutable values",
  }, null, 2) + "\n", "utf8");
}

async function verify(prisma: PrismaClient, baseline: BaselineRow[], ledgerRows: LedgerRow[]): Promise<void> {
  await mkdir(POST_DIR, { recursive: true });
  const ledger = validateLedger(baseline, ledgerRows);
  const actual = await fetchRows(prisma);
  const expected = expectedRows(baseline, ledger);
  const lines = actual.map(rowToCanonical);
  const canonical = lines.join("\n") + "\n";
  const sha = sha256(canonical);
  await writeFile(path.join(POST_DIR, "questions.jsonl"), canonical, "utf8");

  const actualById = new Map(actual.map((r) => [Number(r.id), r]));
  const fieldDiffs: Record<string, number> = {};
  const examples: Array<Record<string, unknown>> = [];
  for (const want of expected) {
    const got = actualById.get(Number(want.id));
    if (!got) { examples.push({ id: want.id, error: "missing" }); continue; }
    for (const f of MUTABLE_FIELDS) {
      if (!same(got[f], want[f])) {
        fieldDiffs[f] = (fieldDiffs[f] ?? 0) + 1;
        if (examples.length < 20) examples.push({ id: want.id, field: f, expected: want[f], actual: got[f] });
      }
    }
  }

  const counts = await relatedCounts(prisma);
  const manifest = JSON.parse(await readFile(path.join(BASE, "baseline/manifest.json"), "utf8")) as {
    checksums: { combined: string }; relatedTableCounts: Record<string, number>;
  };
  const relationDiffs = Object.entries(manifest.relatedTableCounts)
    .filter(([table, n]) => counts[table] !== n)
    .map(([table, n]) => ({ table, baseline: n, current: counts[table] }));

  const machineFindings = actual.map((r) => detect(r as unknown as AuditRow));
  const codeCounts: Record<string, number> = {};
  for (const f of machineFindings) for (const c of f.codes) codeCounts[c] = (codeCounts[c] ?? 0) + 1;

  const verification = {
    generatedAt: new Date().toISOString(),
    expectedRows: expected.length,
    actualRows: actual.length,
    postRepairSha256: sha,
    expectedSha256: sha256(expected.map(rowToCanonical).join("\n") + "\n"),
    canonicalMatchesLedger: canonical === expected.map(rowToCanonical).join("\n") + "\n",
    fieldDiffs,
    examples,
    activeCounts: {
      active: actual.filter((r) => r.active).length,
      softDeactivated: actual.filter((r) => !r.active).length,
    },
    auditStatusCounts: Object.fromEntries([...new Set(actual.map((r) => r.auditStatus))]
      .map((s) => [s, actual.filter((r) => r.auditStatus === s).length])),
    relatedTableCountsBefore: manifest.relatedTableCounts,
    relatedTableCountsAfter: counts,
    relationDiffs,
    machineFindingsAfter: {
      byStatus: Object.fromEntries([...new Set(machineFindings.map((f) => f.status))]
        .map((s) => [s, machineFindings.filter((f) => f.status === s).length])),
      codeCounts: Object.fromEntries(Object.entries(codeCounts).sort((a, b) => b[1] - a[1])),
    },
    ok: canonical === expected.map(rowToCanonical).join("\n") + "\n" && relationDiffs.length === 0,
  };
  await writeFile(path.join(POST_DIR, "verification.json"), JSON.stringify(verification, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({
    actualRows: verification.actualRows,
    canonicalMatchesLedger: verification.canonicalMatchesLedger,
    fieldDiffs: verification.fieldDiffs,
    activeCounts: verification.activeCounts,
    auditStatusCounts: verification.auditStatusCounts,
    relationDiffs: verification.relationDiffs,
    ok: verification.ok,
  }, null, 2));
}

async function main() {
  const mode = process.argv[2] ?? "dry-run";
  if (!["dry-run", "apply", "resume", "verify"].includes(mode)) throw new Error(`unknown mode: ${mode}`);
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const baselineRaw = await readFile(BASELINE_FILE, "utf8");
  const ledgerRaw = await readFile(LEDGER_FILE, "utf8");
  const baseline = await readJsonl<BaselineRow>(BASELINE_FILE);
  const ledgerRows = await readJsonl<LedgerRow>(LEDGER_FILE);
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
  try {
    if (mode === "verify") {
      await verify(prisma, baseline, ledgerRows);
      return;
    }
    const current = await fetchRows(prisma);
    if (mode === "resume") {
      const alreadyApplied = validateResumeState(baseline, ledgerRows, current);
      console.log(`resume: ${alreadyApplied}/${current.length} rows already at expected state`);
    }
    const plan = buildPlan(baseline, ledgerRows, current, baselineRaw, ledgerRaw);
    if (mode === "dry-run") {
      await writePlanArtifacts(plan, path.join(REPAIR_DIR, "dry-run-plan.jsonl"),
        path.join(REPAIR_DIR, "dry-run-summary.json"));
      console.log(JSON.stringify({
        currentRowCount: plan.currentRowCount,
        driftCount: plan.driftCount,
        changedRows: plan.changedRows,
        fieldChangeCounts: plan.fieldChangeCounts,
        actionCounts: plan.actionCounts,
      }, null, 2));
      return;
    }
    await applyPlan(prisma, plan, mode as "apply" | "resume");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
