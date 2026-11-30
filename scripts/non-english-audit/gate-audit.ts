import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";
import { scanMca, type McaInput } from "../qb-forensics/import-gate";

type BaselineRow = { id: number; subjectId: number };

type DbRow = {
  id: number;
  subjectId: number;
  question: string;
  options: unknown;
  correctAnswer: string;
  correctAnswers: unknown;
  explanation: string;
  questionType: string;
  statements: unknown;
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const MACHINE = path.join(ROOT, "machine-audit");
const BATCH = 500;

async function main(): Promise<void> {
  await mkdir(MACHINE, { recursive: true });
  const baseline = (await readFile(path.join(ROOT, "baseline/questions.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as BaselineRow);
  const ids = baseline.map((row) => row.id);
  const prisma = new PrismaClient();
  const allResults: Array<Record<string, unknown>> = [];

  try {
    for (let offset = 0; offset < ids.length; offset += BATCH) {
      const batchIds = ids.slice(offset, offset + BATCH);
      const rows = await prisma.$queryRaw<DbRow[]>(Prisma.sql`
        SELECT "id", "subjectId", "question", "options", "correctAnswer", "correctAnswers",
               "explanation", "questionType", "statements"
        FROM "Question" WHERE "id" = ANY(${batchIds}::int[]) ORDER BY "id"
      `);
      for (const row of rows) {
        const input: McaInput = {
          question: row.question,
          options: Array.isArray(row.options) ? row.options.map(String) : [],
          correctAnswer: row.correctAnswer,
          correctAnswers: Array.isArray(row.correctAnswers) ? row.correctAnswers.map(String) : [],
          explanation: row.explanation,
          questionType: row.questionType,
          statements: Array.isArray(row.statements) ? row.statements.map(String) : [],
        };
        const gate = scanMca(input);
        allResults.push({
          id: row.id,
          subjectId: row.subjectId,
          verdict: gate.verdict,
          fatal: gate.fatal.map((issue) => issue.code),
          warnings: gate.issues.filter((issue) => !issue.fatal).map((issue) => issue.code),
          issues: gate.issues,
        });
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  const issueCounts: Record<string, number> = {};
  for (const result of allResults) {
    for (const code of result.fatal as string[]) issueCounts[`FATAL:${code}`] = (issueCounts[`FATAL:${code}`] ?? 0) + 1;
    for (const code of result.warnings as string[]) issueCounts[`WARN:${code}`] = (issueCounts[`WARN:${code}`] ?? 0) + 1;
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    rows: allResults.length,
    accept: allResults.filter((row) => row.verdict === "ACCEPT").length,
    reject: allResults.filter((row) => row.verdict === "REJECT").length,
    issueCounts,
    note: "scanMca is the repository's deterministic import gate; it does not establish factual truth.",
  };

  await Promise.all([
    writeFile(path.join(MACHINE, "import-gate-findings.jsonl"), `${allResults.map((row) => JSON.stringify(row)).join("\n")}\n`, "utf8"),
    writeFile(path.join(MACHINE, "import-gate-summary.json"), `${JSON.stringify(summary, null, 2)}\n`, "utf8"),
  ]);
  console.log(JSON.stringify({ rows: summary.rows, accept: summary.accept, reject: summary.reject }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
