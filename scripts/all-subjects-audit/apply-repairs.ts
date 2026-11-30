/**
 * Evidence-backed, reversible repairs for the all-subjects audit.
 *
 * ONLY three classes are implemented, each with per-item evidence:
 *   1. NFC canonical composition on fields that are not NFC. Canonical
 *      equivalence is asserted per field before any write.
 *   2. Question 32630 answer key, backed by dated authoritative sources.
 *   3. Question 32636 option repair, backed by dated authoritative sources.
 *
 * Dry run is the default. Pass --apply to write. Every write logs the exact
 * old and new value to an append-only JSONL apply log. The pre-repair baseline
 * is `reports/.../inventory-full.json` (all 51,272 Question rows, all fields).
 *
 * This script NEVER touches QuestionAttempt, ExamAttempt, MockTestResult or
 * any score. It uses the direct (non-pooler) Neon endpoint to avoid P2028.
 */
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

const ROOT = path.resolve(
  process.cwd(),
  process.env.AUDIT_ROOT ?? "reports/question-bank-forensic-audit/all-subjects-quality-audit",
);
const APPLY = process.argv.includes("--apply");

type InventoryRow = {
  id: number;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string;
  optionsArray: string[];
  [key: string]: unknown;
};

type PlannedChange = {
  questionId: number;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  evidence: string;
  class: "NFC" | "VERIFIED_ANSWER_KEY" | "VERIFIED_STRUCTURAL";
};

function directDatabaseUrl(): string {
  const url = new URL(process.env.DATABASE_URL ?? "");
  url.hostname = url.hostname.replace("-pooler", "");
  return url.toString();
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

function canonicalEquivalent(before: string, after: string): boolean {
  // NFC may only compose/decompose canonically equivalent sequences.
  return before.normalize("NFD") === after.normalize("NFD");
}

async function main(): Promise<void> {
  const inventory = JSON.parse(await readFile(path.join(ROOT, "inventory-full.json"), "utf8")) as { rows: InventoryRow[] };
  const byId = new Map(inventory.rows.map((row) => [row.id, row]));

  const unicodeFindings = csvRows(await readFile(path.join(ROOT, "UNICODE-AND-RENDERING-AUDIT.csv"), "utf8"));
  const nfcIds = [...new Set(unicodeFindings.filter((row) => row.originalIssue === "NON_NFC").map((row) => Number(row.questionId)))];

  const changes: PlannedChange[] = [];

  // Class 1 — NFC canonical composition, per changed field.
  for (const id of nfcIds) {
    const row = byId.get(id);
    if (!row) continue;
    const textFields: Array<"question" | "correctAnswer" | "explanation"> = ["question", "correctAnswer", "explanation"];
    for (const field of textFields) {
      const before = row[field];
      const after = before.normalize("NFC");
      if (before === after) continue;
      if (!canonicalEquivalent(before, after)) throw new Error(`NFC changed meaning for question ${id} field ${field}`);
      changes.push({ questionId: id, field, oldValue: before, newValue: after, evidence: "deterministic:NON_NFC + canonical-equivalence assertion", class: "NFC" });
    }
    const options = row.optionsArray;
    const normalizedOptions = options.map((option) => option.normalize("NFC"));
    if (options.some((option, index) => option !== normalizedOptions[index])) {
      for (let i = 0; i < options.length; i += 1) {
        if (!canonicalEquivalent(options[i]!, normalizedOptions[i]!)) throw new Error(`NFC changed meaning for question ${id} option ${i}`);
      }
      changes.push({ questionId: id, field: "options", oldValue: options, newValue: normalizedOptions, evidence: "deterministic:NON_NFC + canonical-equivalence assertion", class: "NFC" });
    }
  }

  // Class 2 — authoritative answer-key repair (source evidence in CSV).
  const q32630 = byId.get(32630);
  if (q32630 && q32630.correctAnswer !== "c. Manoranjan Dhar") {
    changes.push({
      questionId: 32630, field: "correctAnswer",
      oldValue: q32630.correctAnswer, newValue: "c. Manoranjan Dhar",
      evidence: "FACTUAL-SOURCE-VERIFICATION.csv: The Hindu 1971-09-10, Prothom Alo 1971 diary, Wikipedia Provisional Government council table — Manoranjan Dhar verified member; M. Mansur Ali was cabinet Finance Minister, NOT council member.",
      class: "VERIFIED_ANSWER_KEY",
    });
  }

  // Class 3 — authoritative structural repair: the verified answer must exist among options.
  const q32636 = byId.get(32636);
  if (q32636 && q32636.optionsArray[0] === "Kuki") {
    const newOptions = [...q32636.optionsArray];
    newOptions[0] = "দেশোয়ালি";
    changes.push({
      questionId: 32636, field: "options",
      oldValue: q32636.optionsArray, newValue: newOptions,
      evidence: "FACTUAL-SOURCE-VERIFICATION.csv: DU Journal of Linguistics 2011, Daily Star 2019-02-21, Dhaka Tribune 2021-02-21 — Deshwali is the common tea-workers' language; Kuki is not a documented tea-garden language. Stored key 'দেশোয়ালি' now resolves to an option.",
      class: "VERIFIED_STRUCTURAL",
    });
  }

  const byClass = changes.reduce<Record<string, number>>((acc, change) => {
    acc[change.class] = (acc[change.class] ?? 0) + 1;
    return acc;
  }, {});
  const touchedIds = new Set(changes.map((change) => change.questionId));

  await mkdir(ROOT, { recursive: true });
  const dryRunPath = path.join(ROOT, "REPAIR-DRY-RUN.json");
  await writeFile(dryRunPath, `${JSON.stringify({ generatedAt: new Date().toISOString(), apply: APPLY, totalChanges: changes.length, touchedQuestions: touchedIds.size, byClass, changes }, null, 2)}\n`, "utf8");

  console.log(JSON.stringify({ apply: APPLY, totalChanges: changes.length, touchedQuestions: touchedIds.size, byClass, dryRunPath }, null, 2));
  if (!APPLY) return;

  const logPath = path.join(ROOT, "REPAIR-APPLY-LOG.jsonl");
  const prisma = new PrismaClient({ datasources: { db: { url: directDatabaseUrl() } } });
  let applied = 0;
  try {
    // Group field changes per question so each question is written once.
    const grouped = new Map<number, PlannedChange[]>();
    for (const change of changes) {
      const list = grouped.get(change.questionId) ?? [];
      list.push(change);
      grouped.set(change.questionId, list);
    }
    for (const [id, list] of grouped) {
      const data: Prisma.QuestionUpdateInput = {};
      for (const change of list) {
        if (change.field === "options") data.options = change.newValue as Prisma.InputJsonValue;
        else if (change.field === "question") data.question = change.newValue as string;
        else if (change.field === "correctAnswer") data.correctAnswer = change.newValue as string;
        else if (change.field === "explanation") data.explanation = change.newValue as string;
      }
      await prisma.question.update({ where: { id }, data });
      applied += 1;
      await appendFile(logPath, `${JSON.stringify({ questionId: id, changes: list, appliedAt: new Date().toISOString() })}\n`, "utf8");
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log(JSON.stringify({ appliedQuestions: applied, logPath }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
