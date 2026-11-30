import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

type BaselineRow = Record<string, unknown> & { id: number; subjectId: number };

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const POST = path.join(ROOT, "post-repair");

function sha256(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

function iso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : typeof value === "string" ? value : "";
}

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(row).sort()) {
    const value = row[key];
    result[key] = value instanceof Date ? iso(value) : value;
  }
  return result;
}

async function main(): Promise<void> {
  await mkdir(POST, { recursive: true });
  const baseline = (await readFile(path.join(ROOT, "baseline/questions.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as BaselineRow);
  const baselineById = new Map(baseline.map((row) => [row.id, row]));
  const ids = baseline.map((row) => row.id);
  const prisma = new PrismaClient();
  const currentRows: Record<string, unknown>[] = [];

  try {
    const BATCH = 500;
    for (let offset = 0; offset < ids.length; offset += BATCH) {
      const batchIds = ids.slice(offset, offset + BATCH);
      const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
        SELECT * FROM "Question" WHERE "id" = ANY(${batchIds}::int[]) ORDER BY "id"
      `);
      currentRows.push(...rows.map((row) => normalizeRow(row)));
    }
  } finally {
    await prisma.$disconnect();
  }

  const currentById = new Map(currentRows.map((row) => [Number(row.id), row]));
  const missingIds = ids.filter((id) => !currentById.has(id));
  const changed: Array<{ id: number; subjectId: number; changes: Record<string, { before: unknown; after: unknown }> }> = [];
  const compareFields = ["question", "options", "correctAnswer", "correctAnswers", "explanation", "topic", "subtopic", "path", "difficulty", "active", "auditStatus", "updatedAt"];

  for (const original of baseline) {
    const current = currentById.get(original.id);
    if (!current) continue;
    const fieldChanges: Record<string, { before: unknown; after: unknown }> = {};
    for (const field of compareFields) {
      if (JSON.stringify(original[field]) !== JSON.stringify(current[field])) {
        fieldChanges[field] = { before: original[field], after: current[field] };
      }
    }
    if (Object.keys(fieldChanges).length > 0) {
      changed.push({ id: original.id, subjectId: original.subjectId, changes: fieldChanges });
    }
  }

  const auditStatusCounts: Record<string, number> = {};
  const activeByStatus: Record<string, number> = {};
  for (const row of currentRows) {
    const status = String(row.auditStatus ?? "UNKNOWN");
    auditStatusCounts[status] = (auditStatusCounts[status] ?? 0) + 1;
    if (row.active === true) activeByStatus[status] = (activeByStatus[status] ?? 0) + 1;
  }

  const counts = {
    generatedAt: new Date().toISOString(),
    baselineRows: baseline.length,
    currentRows: currentRows.length,
    missingIds,
    addedIds: [...currentById.keys()].filter((id) => !baselineById.has(id)),
    changedRows: changed.length,
    changedFieldCounts: Object.fromEntries(
      [...new Set(changed.flatMap((row) => Object.keys(row.changes)))].map((field) => [field, changed.filter((row) => Object.hasOwn(row.changes, field)).length]),
    ),
    active: currentRows.filter((row) => row.active === true).length,
    inactive: currentRows.filter((row) => row.active !== true).length,
    auditStatusCounts,
    activeByStatus,
  };

  const questionsJsonl = `${currentRows.map((row) => JSON.stringify(row)).join("\n")}\n`;
  const changedJsonl = `${changed.map((row) => JSON.stringify(row)).join("\n")}\n`;
  await Promise.all([
    writeFile(path.join(POST, "questions.jsonl"), questionsJsonl),
    writeFile(path.join(POST, "counts.json"), `${JSON.stringify(counts, null, 2)}\n`),
    writeFile(path.join(POST, "changed-questions.jsonl"), changedJsonl),
    writeFile(path.join(POST, "manifest.json"), `${JSON.stringify({ algorithm: "sha256", questions: sha256(questionsJsonl), changed: sha256(changedJsonl) }, null, 2)}\n`),
  ]);
  console.log(JSON.stringify(counts, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
