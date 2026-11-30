/**
 * Resolve finalize SKIPPED_CONFLICT rows caused by the repaired-row key bug.
 *
 * The first finalize pass read the repair log with `questionId` while the
 * repair log uses `id`, so 101 rows already at auditStatus=REPAIRED were
 * compared against an expected state of UNREVIEWED and skipped. This script
 * applies their recorded final dispositions conservatively: it re-checks the
 * live row against the conflict's captured `before` state, applies the desired
 * state in one atomic SQL batch, appends rollback statements, rewrites the
 * finalize log in place, and verifies every resolved row.
 *
 * Never deletes rows. Idempotent: re-running finds no SKIPPED_CONFLICT entries.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

type ApplyLogRow = {
  id?: number;
  questionId?: number;
  status: string;
  before?: { active: boolean; auditStatus: string; updatedAt: string };
  after?: { active: boolean; auditStatus: string };
  finalStatus?: string;
  reason?: string;
  resolvedFromConflict?: boolean;
  at: string;
};

type PlanRow = {
  id: number;
  desired: { active: boolean; auditStatus: string; finalStatus: string; reason: string; severity: string };
};

type CurrentRow = { id: number; active: boolean; auditStatus: string; updatedAt: Date | string };

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const FINALIZE = path.join(ROOT, "finalize");
const APPLY_LOG = path.join(FINALIZE, "apply-log.jsonl");
const ROLLBACK = path.join(FINALIZE, "rollback.sql");

async function readJsonl<T>(file: string): Promise<T[]> {
  const content = await readFile(file, "utf8").catch(() => "");
  return content.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);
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
  const applyLog = await readJsonl<ApplyLogRow>(APPLY_LOG);
  const plan = await readJsonl<PlanRow>(path.join(FINALIZE, "dry-run-plan.jsonl"));
  const desiredById = new Map(plan.map((row) => [row.id, row.desired]));
  const conflicts = applyLog.filter((row) => row.status === "SKIPPED_CONFLICT");

  if (conflicts.length === 0) {
    console.log(JSON.stringify({ resolved: 0, message: "no SKIPPED_CONFLICT rows remain" }, null, 2));
    return;
  }

  const prisma = new PrismaClient({ datasources: { db: { url: directDatabaseUrl() } } });
  const resolutions: ApplyLogRow[] = [];
  try {
    for (let offset = 0; offset < conflicts.length; offset += 100) {
      const batch = conflicts.slice(offset, offset + 100);
      const ids = batch.map((row) => row.questionId!);
      const currentRows = await prisma.$queryRaw<CurrentRow[]>(Prisma.sql`
        SELECT "id", "active", "auditStatus", "updatedAt" FROM "Question" WHERE "id" = ANY(${ids}::int[]) ORDER BY "id"
      `);
      const currentById = new Map(currentRows.map((row) => [row.id, row]));
      const toUpdate: Array<{ conflict: ApplyLogRow; desired: PlanRow["desired"] }> = [];

      for (const conflict of batch) {
        const id = conflict.questionId!;
        const current = currentById.get(id);
        const desired = desiredById.get(id);
        const at = new Date().toISOString();
        if (!current || !desired) {
          resolutions.push({ ...conflict, status: "UNRESOLVED", reason: "missing current row or plan entry", at });
          continue;
        }
        const matchesCaptured = current.active === conflict.before?.active && current.auditStatus === conflict.before?.auditStatus;
        if (!matchesCaptured) {
          resolutions.push({
            ...conflict,
            status: "UNRESOLVED",
            before: { active: current.active, auditStatus: current.auditStatus, updatedAt: iso(current.updatedAt) },
            reason: `live state changed since conflict capture (${conflict.reason ?? ""})`,
            at,
          });
          continue;
        }
        if (current.active === desired.active && current.auditStatus === desired.auditStatus) {
          resolutions.push({ ...conflict, status: "ALREADY_APPLIED", after: { active: current.active, auditStatus: current.auditStatus }, at });
          continue;
        }
        toUpdate.push({ conflict, desired });
      }

      if (toUpdate.length > 0) {
        const payload = toUpdate.map(({ conflict, desired }) => ({
          id: conflict.questionId,
          active: desired.active,
          auditStatus: desired.auditStatus,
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

      for (const { conflict, desired } of toUpdate) {
        resolutions.push({
          ...conflict,
          status: "APPLIED",
          resolvedFromConflict: true,
          after: { active: desired.active, auditStatus: desired.auditStatus },
          reason: `${desired.severity}: ${desired.reason}`,
          at: new Date().toISOString(),
        });
      }
      console.log(`resolve-conflicts batch ${offset / 100 + 1}: ${toUpdate.length}/${batch.length}`);
    }

    // Verification before any log mutation.
    const verifiedIds = resolutions.filter((row) => row.status === "APPLIED" || row.status === "ALREADY_APPLIED").map((row) => row.questionId!);
    const verification: Array<Record<string, unknown>> = [];
    for (let offset = 0; offset < verifiedIds.length; offset += 200) {
      const ids = verifiedIds.slice(offset, offset + 200);
      const rows = await prisma.$queryRaw<CurrentRow[]>(Prisma.sql`
        SELECT "id", "active", "auditStatus", "updatedAt" FROM "Question" WHERE "id" = ANY(${ids}::int[]) ORDER BY "id"
      `);
      for (const row of rows) {
        const desired = desiredById.get(row.id)!;
        const mismatches: string[] = [];
        if (row.active !== desired.active) mismatches.push("active");
        if (row.auditStatus !== desired.auditStatus) mismatches.push("auditStatus");
        verification.push({
          questionId: row.id,
          status: mismatches.length === 0 ? "VERIFIED" : "FAILED",
          mismatches,
          at: new Date().toISOString(),
        });
      }
    }
    await writeFile(path.join(FINALIZE, "conflict-resolution-verification.jsonl"), `${verification.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");

    // Persist resolution evidence + append rollback SQL.
    await writeFile(path.join(FINALIZE, "conflict-resolution.jsonl"), `${resolutions.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");
    const rollbackRows = resolutions.filter((row) => row.status === "APPLIED" && row.before);
    if (rollbackRows.length > 0) {
      const previous = await readFile(ROLLBACK, "utf8").catch(() => "-- Rollback\n");
      await writeFile(
        ROLLBACK,
        `${previous.trimEnd()}\n-- Conflict resolution ${new Date().toISOString()}\n${rollbackRows.map(rollbackStatement).join("\n")}\n`,
        "utf8",
      );
    }

    // Rewrite the finalize log: resolved conflicts become APPLIED with their
    // resolution evidence; unresolved ones remain visible for human action.
    const resolvedById = new Map(resolutions.map((row) => [row.questionId!, row]));
    const rewritten = applyLog.map((row) => {
      if (row.status !== "SKIPPED_CONFLICT") return row;
      return resolvedById.get(row.questionId!) ?? row;
    });
    await writeFile(APPLY_LOG, `${rewritten.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8");

    console.log(
      JSON.stringify(
        {
          conflicts: conflicts.length,
          applied: resolutions.filter((row) => row.status === "APPLIED").length,
          alreadyApplied: resolutions.filter((row) => row.status === "ALREADY_APPLIED").length,
          unresolved: resolutions.filter((row) => row.status === "UNRESOLVED").length,
          verified: verification.filter((row) => row.status === "VERIFIED").length,
          failed: verification.filter((row) => row.status === "FAILED").length,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
