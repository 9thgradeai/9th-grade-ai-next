import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

type BaselineRow = {
  id: number;
  subjectId: number;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string;
  updatedAt: string;
  auditStatus: string;
};

type Finding = {
  id: number;
  labels: Array<{ code: string; severity: string; detail: string; evidence: string }>;
  provisionalStatus: string;
  safeRepair: Record<string, unknown>;
};

type PlanRow = {
  id: number;
  subjectId: number;
  changes: Record<string, { before: unknown; after: unknown }>;
  labels: string[];
  reason: string;
};

type CurrentRow = {
  id: number;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string;
  auditStatus: string;
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const REPAIRS = path.join(ROOT, "repairs");
const REPAIRABLE_FIELDS = ["question", "options", "correctAnswer", "explanation"] as const;

function directDatabaseUrl(): string | undefined {
  const value = process.env.DATABASE_URL;
  if (!value) return undefined;
  try {
    const url = new URL(value);
    url.hostname = url.hostname.replace("-pooler", "");
    return url.toString();
  } catch {
    return value;
  }
}

function sqlText(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlJson(value: unknown): string {
  if (value === null || value === undefined) return "NULL::jsonb";
  return `${sqlText(JSON.stringify(value))}::jsonb`;
}

function equalValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function readJsonl<T>(file: string): Promise<T[]> {
  const content = await readFile(file, "utf8");
  return content
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T);
}

async function appendJsonl(file: string, rows: unknown[]): Promise<void> {
  if (rows.length === 0) return;
  const previous = await readFile(file, "utf8").catch(() => "");
  await writeFile(file, `${previous}${rows.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");
}

function rollbackStatement(row: BaselineRow): string {
  return [
    `UPDATE "Question" SET`,
    [
      `  "question" = ${sqlText(row.question)}`,
      `  "options" = ${sqlJson(row.options)}`,
      `  "correctAnswer" = ${sqlText(row.correctAnswer)}`,
      `  "explanation" = ${sqlText(row.explanation)}`,
      `  "auditStatus" = ${sqlText(row.auditStatus)}`,
      `  "updatedAt" = ${sqlText(row.updatedAt)}::timestamp`,
    ].join(",\n"),
    `WHERE "id" = ${row.id};`,
  ].join("\n");
}

async function main(): Promise<void> {
  await mkdir(REPAIRS, { recursive: true });
  const mode = process.argv[2] ?? "--dry-run";
  const baseline = await readJsonl<BaselineRow>(path.join(ROOT, "baseline/questions.jsonl"));
  const findings = await readJsonl<Finding>(path.join(ROOT, "machine-audit/findings.jsonl"));
  const baselineById = new Map(baseline.map((row) => [row.id, row]));
  const findingById = new Map(findings.map((finding) => [finding.id, finding]));

  const plan: PlanRow[] = [];
  for (const finding of findings) {
    if (finding.provisionalStatus !== "REPAIRABLE") continue;
    const row = baselineById.get(finding.id);
    if (!row) continue;
    const changes: Record<string, { before: unknown; after: unknown }> = {};
    for (const field of REPAIRABLE_FIELDS) {
      if (!Object.hasOwn(finding.safeRepair, field)) continue;
      const after = finding.safeRepair[field];
      const before = row[field];
      if (!equalValue(before, after)) changes[field] = { before, after };
    }
    if (Object.keys(changes).length === 0) continue;
    plan.push({
      id: finding.id,
      subjectId: row.subjectId,
      changes,
      labels: finding.labels.map((label) => label.code),
      reason: finding.labels.map((label) => `${label.code}: ${label.detail}`).join(" | "),
    });
  }
  plan.sort((a, b) => a.id - b.id);

  if (mode === "--dry-run") {
    await writeFile(path.join(REPAIRS, "dry-run-plan.jsonl"), `${plan.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");
    console.log(`dry-run plan: ${plan.length} repairable rows`);
    return;
  }

  if (mode !== "--apply" && mode !== "--verify") {
    throw new Error(`Unknown mode ${mode}`);
  }

  const prisma = new PrismaClient({ datasources: { db: { url: directDatabaseUrl() ?? process.env.DATABASE_URL ?? "" } } });
  try {
    if (mode === "--apply") {
      const planById = new Map(plan.map((row) => [row.id, row]));
      const alreadyApplied = new Set((await readJsonl<{ id: number; status: string }>(path.join(REPAIRS, "apply-log.jsonl")).catch(() => [])).filter((row) => row.status === "APPLIED").map((row) => row.id));
      const pending = plan.filter((row) => !alreadyApplied.has(row.id));
      const logs: Array<Record<string, unknown>> = [];
      const rollbackRows: BaselineRow[] = [];
      const BATCH = 100;

      for (let offset = 0; offset < pending.length; offset += BATCH) {
        const batch = pending.slice(offset, offset + BATCH);
        const ids = batch.map((row) => row.id);
        const currentRows = await prisma.$queryRaw<CurrentRow[]>(Prisma.sql`
          SELECT "id", "question", "options", "correctAnswer", "explanation", "auditStatus"
          FROM "Question" WHERE "id" = ANY(${ids}::int[])
        `);
        const currentById = new Map(currentRows.map((row) => [row.id, row]));
        const toUpdate: PlanRow[] = [];

        for (const item of batch) {
          const current = currentById.get(item.id);
          const original = baselineById.get(item.id)!;
          if (!current) {
            logs.push({ id: item.id, status: "SKIPPED_MISSING", at: new Date().toISOString() });
            continue;
          }
          const currentMatchesBaseline =
            current.question === original.question &&
            current.correctAnswer === original.correctAnswer &&
            current.explanation === original.explanation &&
            equalValue(current.options, original.options);
          const alreadyRepaired = REPAIRABLE_FIELDS.every((field) => {
            if (!Object.hasOwn(item.changes, field)) return true;
            return equalValue(current[field], item.changes[field]!.after);
          });
          if (alreadyRepaired && current.auditStatus === "REPAIRED") {
            logs.push({ id: item.id, status: "ALREADY_APPLIED", at: new Date().toISOString() });
            continue;
          }
          if (!currentMatchesBaseline) {
            logs.push({ id: item.id, status: "SKIPPED_CONFLICT", at: new Date().toISOString(), current });
            continue;
          }
          toUpdate.push(item);
        }

        if (toUpdate.length > 0) {
          const payload = toUpdate.map((item) => {
            const original = baselineById.get(item.id)!;
            const values: Record<string, unknown> = {
              id: item.id,
              question: original.question,
              options: original.options,
              correctAnswer: original.correctAnswer,
              explanation: original.explanation,
              auditStatus: "REPAIRED",
            };
            for (const field of REPAIRABLE_FIELDS) {
              if (Object.hasOwn(item.changes, field)) values[field] = item.changes[field]!.after;
            }
            return values;
          });
          await prisma.$executeRaw(Prisma.sql`
            UPDATE "Question" AS q
            SET
              "question" = u.question,
              "options" = u.options,
              "correctAnswer" = u."correctAnswer",
              "explanation" = u.explanation,
              "auditStatus" = u."auditStatus",
              "updatedAt" = NOW()
            FROM jsonb_to_recordset(${JSON.stringify(payload)}::jsonb) AS u(
              id int,
              question text,
              options jsonb,
              "correctAnswer" text,
              explanation text,
              "auditStatus" text
            )
            WHERE q."id" = u.id
          `);
        }

        for (const item of toUpdate) {
          logs.push({ id: item.id, status: "APPLIED", at: new Date().toISOString(), changes: item.changes, reason: item.reason });
          rollbackRows.push(baselineById.get(item.id)!);
        }
        await appendJsonl(path.join(REPAIRS, "apply-log.jsonl"), logs.splice(0));
        await appendJsonl(path.join(REPAIRS, "resume-log.jsonl"), toUpdate.map((item) => ({ id: item.id, batchEnd: item.id, at: new Date().toISOString() })));
        console.log(`applied batch ${offset / BATCH + 1}: ${toUpdate.length}/${batch.length}`);
      }

      const previousRollback = await readFile(path.join(REPAIRS, "rollback.sql"), "utf8").catch(() => "-- Non-English audit deterministic repairs rollback\n");
      const rollbackSql = `${previousRollback.trimEnd()}\n-- Generated ${new Date().toISOString()}\n${rollbackRows.map(rollbackStatement).join("\n")}\n`;
      await writeFile(path.join(REPAIRS, "rollback.sql"), rollbackSql, "utf8");
    } else {
      const [applyLog, dryPlan] = await Promise.all([
        readJsonl<{ id: number; status: string }>(path.join(REPAIRS, "apply-log.jsonl")).catch(() => []),
        readJsonl<PlanRow>(path.join(REPAIRS, "dry-run-plan.jsonl")),
      ]);
      const appliedIds = applyLog.filter((row) => row.status === "APPLIED" || row.status === "ALREADY_APPLIED").map((row) => row.id);
      const appliedSet = new Set(appliedIds);
      const chunks: number[][] = [];
      for (let i = 0; i < appliedIds.length; i += 200) chunks.push(appliedIds.slice(i, i + 200));
      const verification: Array<Record<string, unknown>> = [];
      const planById = new Map(dryPlan.map((row) => [row.id, row]));

      for (const ids of chunks) {
        const currentRows = await prisma.$queryRaw<CurrentRow[]>(Prisma.sql`
          SELECT "id", "question", "options", "correctAnswer", "explanation", "auditStatus"
          FROM "Question" WHERE "id" = ANY(${ids}::int[])
        `);
        for (const current of currentRows) {
          const item = planById.get(current.id)!;
          const mismatches: string[] = REPAIRABLE_FIELDS.filter((field) => Object.hasOwn(item.changes, field) && !equalValue(current[field], item.changes[field]!.after));
          if (current.auditStatus !== "REPAIRED") mismatches.push("auditStatus");
          verification.push({ id: current.id, status: mismatches.length === 0 ? "VERIFIED" : "FAILED", mismatches, at: new Date().toISOString() });
        }
      }
      await writeFile(path.join(REPAIRS, "verification.jsonl"), `${verification.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");
      console.log(JSON.stringify({ planned: plan.length, appliedIds: appliedSet.size, verified: verification.filter((row) => row.status === "VERIFIED").length, failed: verification.filter((row) => row.status === "FAILED").length }, null, 2));
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
