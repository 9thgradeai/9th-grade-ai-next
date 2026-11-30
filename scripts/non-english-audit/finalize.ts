import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

type FinalRow = {
  questionId: number;
  subjectId: number;
  finalStatus: "VERIFIED_VALID" | "REPAIRED" | "INVALID" | "NEEDS_HUMAN_REVIEW" | "DUPLICATE_CANDIDATE";
  proposedActive: boolean;
  unresolvedIssue: string;
  severity: string;
};

type BaselineRow = {
  id: number;
  auditStatus: string;
  active: boolean;
  updatedAt: string;
};

type ApplyLogRow = {
  // Repair logs use `id`; finalize logs use `questionId`. Accept both so a
  // repaired row is never mistaken for an unexpected concurrent change.
  id?: number;
  questionId?: number;
  status: string;
  before?: { active: boolean; auditStatus: string; updatedAt: string };
  after?: { active: boolean; auditStatus: string };
  finalStatus?: string;
  reason?: string;
  at: string;
};

function logId(row: ApplyLogRow): number | undefined {
  return row.id ?? row.questionId;
}

type CurrentRow = {
  id: number;
  active: boolean;
  auditStatus: string;
  updatedAt: Date | string;
};

type PlanRow = {
  id: number;
  subjectId: number;
  expected: { active: boolean; auditStatus: string; updatedAt: string };
  desired: { active: boolean; auditStatus: string; finalStatus: string; reason: string; severity: string };
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const FINALIZE = path.join(ROOT, "finalize");
const BATCH = 100;

async function readJsonl<T>(file: string): Promise<T[]> {
  const content = await readFile(file, "utf8").catch(() => "");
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

function sqlText(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function directDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL ?? "";
  try {
    const url = new URL(raw);
    url.hostname = url.hostname.replace("-pooler", "");
    return url.toString();
  } catch {
    return raw;
  }
}

function rollbackStatement(row: ApplyLogRow): string {
  const before = row.before!;
  return [
    `UPDATE "Question" SET`,
    `  "active" = ${before.active ? "TRUE" : "FALSE"},`,
    `  "auditStatus" = ${sqlText(before.auditStatus)},`,
    `  "updatedAt" = ${sqlText(before.updatedAt)}::timestamp`,
    `WHERE "id" = ${row.questionId};`,
  ].join("\n");
}

async function main(): Promise<void> {
  await mkdir(FINALIZE, { recursive: true });
  const mode = process.argv[2] ?? "--dry-run";
  const finals = await readJsonl<FinalRow>(path.join(ROOT, "ledger/audit-ledger-final.jsonl"));
  const baseline = await readJsonl<BaselineRow>(path.join(ROOT, "baseline/questions.jsonl"));
  const applyLog = await readJsonl<ApplyLogRow>(path.join(ROOT, "repairs/apply-log.jsonl"));
  const baselineById = new Map(baseline.map((row) => [row.id, row]));
  const repairedIds = new Set(applyLog.filter((row) => row.status === "APPLIED" || row.status === "ALREADY_APPLIED").map((row) => logId(row)!));

  const plan: PlanRow[] = [];
  for (const final of finals) {
    const original = baselineById.get(final.questionId);
    if (!original) throw new Error(`Final row ${final.questionId} missing from baseline`);
    const expectedAuditStatus = repairedIds.has(final.questionId) ? "REPAIRED" : original.auditStatus;
    plan.push({
      id: final.questionId,
      subjectId: final.subjectId,
      expected: {
        active: original.active,
        auditStatus: expectedAuditStatus,
        updatedAt: original.updatedAt,
      },
      desired: {
        active: final.proposedActive,
        auditStatus: final.finalStatus,
        finalStatus: final.finalStatus,
        reason: final.unresolvedIssue || "final forensic disposition",
        severity: final.severity,
      },
    });
  }
  plan.sort((a, b) => a.id - b.id);

  if (mode === "--dry-run") {
    const changes = plan.filter((row) => row.expected.auditStatus !== row.desired.auditStatus || row.expected.active !== row.desired.active);
    await writeFile(path.join(FINALIZE, "dry-run-plan.jsonl"), `${changes.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");
    console.log(`finalize dry-run: ${changes.length}/${plan.length} rows would change`);
    return;
  }
  if (mode !== "--apply" && mode !== "--verify") throw new Error(`Unknown mode ${mode}`);

  const prisma = new PrismaClient({ datasources: { db: { url: directDatabaseUrl() } } });
  try {
    if (mode === "--apply") {
      const priorFinalLog = await readJsonl<ApplyLogRow>(path.join(FINALIZE, "apply-log.jsonl"));
      const priorByQuestionId = new Map<number, ApplyLogRow>();
      for (const entry of priorFinalLog) priorByQuestionId.set(entry.questionId!, entry);
      const logs: ApplyLogRow[] = [];
      const rollbackRows: ApplyLogRow[] = [];
      // Re-runs must reprocess rows whose disposition was corrected after the
      // ledger was regenerated, while leaving already-correct rows untouched.
      const pending = plan.filter((row) => {
        const prior = priorByQuestionId.get(row.id);
        return !prior || prior.status === "SKIPPED_CONFLICT" || prior.finalStatus !== row.desired.finalStatus;
      });

      for (let offset = 0; offset < pending.length; offset += BATCH) {
        const batch = pending.slice(offset, offset + BATCH);
        const ids = batch.map((row) => row.id);
        const currentRows = await prisma.$queryRaw<CurrentRow[]>(Prisma.sql`
          SELECT "id", "active", "auditStatus", "updatedAt" FROM "Question" WHERE "id" = ANY(${ids}::int[]) ORDER BY "id"
        `);
        const currentById = new Map(currentRows.map((row) => [row.id, row]));
        const toUpdate: Array<{ plan: PlanRow; current: CurrentRow }> = [];

        for (const item of batch) {
          const current = currentById.get(item.id);
          const at = new Date().toISOString();
          if (!current) {
            logs.push({ questionId: item.id, status: "SKIPPED_MISSING", at });
            continue;
          }
          const currentStatus = current.auditStatus;
          const isDesired = currentStatus === item.desired.auditStatus && current.active === item.desired.active;
          if (isDesired) {
            logs.push({ questionId: item.id, status: "ALREADY_APPLIED", at, finalStatus: item.desired.finalStatus });
            continue;
          }
          // On a re-run, a row may already carry a final disposition from the
          // previous pass. Treat any known final status as ours so a corrected
          // disposition can be applied instead of becoming a false conflict.
          const FINAL_STATUSES = new Set(["VERIFIED_VALID", "REPAIRED", "INVALID", "NEEDS_HUMAN_REVIEW", "DUPLICATE_CANDIDATE"]);
          const matchesExpected =
            (currentStatus === item.expected.auditStatus && current.active === item.expected.active) ||
            FINAL_STATUSES.has(currentStatus);
          if (!matchesExpected) {
            logs.push({
              questionId: item.id,
              status: "SKIPPED_CONFLICT",
              at,
              before: { active: current.active, auditStatus: currentStatus, updatedAt: iso(current.updatedAt) },
              finalStatus: item.desired.finalStatus,
              reason: `expected ${JSON.stringify(item.expected)}; found ${JSON.stringify({ active: current.active, auditStatus: currentStatus })}`,
            });
            continue;
          }
          toUpdate.push({ plan: item, current });
        }

        if (toUpdate.length > 0) {
          const payload = toUpdate.map(({ plan: item }) => ({
            id: item.id,
            active: item.desired.active,
            auditStatus: item.desired.auditStatus,
          }));
          await prisma.$executeRaw(Prisma.sql`
            UPDATE "Question" AS q
            SET
              "active" = u.active,
              "auditStatus" = u."auditStatus",
              "updatedAt" = NOW()
            FROM jsonb_to_recordset(${JSON.stringify(payload)}::jsonb) AS u(
              id int,
              active boolean,
              "auditStatus" text
            )
            WHERE q."id" = u.id
          `);
        }

        for (const { plan: item, current } of toUpdate) {
          const at = new Date().toISOString();
          const entry: ApplyLogRow = {
            questionId: item.id,
            status: "APPLIED",
            at,
            before: { active: current.active, auditStatus: current.auditStatus, updatedAt: iso(current.updatedAt) },
            after: { active: item.desired.active, auditStatus: item.desired.auditStatus },
            finalStatus: item.desired.finalStatus,
            reason: `${item.desired.severity}: ${item.desired.reason}`,
          };
          logs.push(entry);
          rollbackRows.push(entry);
        }
        // ALREADY_APPLIED rows are unchanged and already present in the log;
        // appending them on every re-run would duplicate the evidence trail.
        await appendJsonl(path.join(FINALIZE, "apply-log.jsonl"), logs.splice(0).filter((row) => row.status !== "ALREADY_APPLIED"));
        console.log(`finalize batch ${offset / BATCH + 1}: ${toUpdate.length}/${batch.length}`);
      }

      const previousRollback = await readFile(path.join(FINALIZE, "rollback.sql"), "utf8").catch(() => "-- Non-English audit final disposition rollback\n");
      await writeFile(
        path.join(FINALIZE, "rollback.sql"),
        `${previousRollback.trimEnd()}\n-- Generated ${new Date().toISOString()}\n${rollbackRows.map(rollbackStatement).join("\n")}\n`,
        "utf8",
      );
    } else {
      const finalLog = await readJsonl<ApplyLogRow>(path.join(FINALIZE, "apply-log.jsonl"));
      const finalById = new Map(plan.map((row) => [row.id, row]));
      const appliedIds = [
        ...new Set(
          finalLog
            .filter((row) => row.status === "APPLIED" || row.status === "ALREADY_APPLIED")
            .map((row) => row.questionId!),
        ),
      ];
      const verification: Array<Record<string, unknown>> = [];
      for (let offset = 0; offset < appliedIds.length; offset += 200) {
        const ids = appliedIds.slice(offset, offset + 200);
        const currentRows = await prisma.$queryRaw<CurrentRow[]>(Prisma.sql`
          SELECT "id", "active", "auditStatus", "updatedAt" FROM "Question" WHERE "id" = ANY(${ids}::int[]) ORDER BY "id"
        `);
        for (const current of currentRows) {
          const desired = finalById.get(current.id)!.desired;
          const mismatches: string[] = [];
          if (current.active !== desired.active) mismatches.push("active");
          if (current.auditStatus !== desired.auditStatus) mismatches.push("auditStatus");
          verification.push({
            questionId: current.id,
            status: mismatches.length === 0 ? "VERIFIED" : "FAILED",
            mismatches,
            at: new Date().toISOString(),
          });
        }
      }
      await writeFile(path.join(FINALIZE, "verification.jsonl"), `${verification.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");
      console.log(
        JSON.stringify(
          {
            planRows: plan.length,
            appliedIds: new Set(appliedIds).size,
            verified: verification.filter((row) => row.status === "VERIFIED").length,
            failed: verification.filter((row) => row.status === "FAILED").length,
          },
          null,
          2,
        ),
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
