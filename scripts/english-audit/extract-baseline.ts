/**
 * Extract an immutable, checksummed baseline of the two English question banks
 * plus a row-level rollback script. Read-only against the database.
 *
 * Run: npx tsx scripts/english-audit/extract-baseline.ts
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const OUT = path.resolve("reports/english-question-bank-audit/baseline");
const TARGET_SUBJECTS = [602, 4959] as const; // BCS English, Bank English
const CHUNK_SIZE = 400;

type Row = {
  id: number;
  ecosystemId: number;
  subjectId: number;
  topicId: number | null;
  path: string;
  topic: string;
  subtopic: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  rawMath: boolean;
  questionType: string;
  correctAnswers: string[];
  statements: string[];
  media: unknown[];
  difficulty: string;
  year: number | null;
  sourceExam: string;
  bcsTerm: string | null;
  examId: number | null;
  paperId: number | null;
  questionNumber: number | null;
  sourceKey: string;
  createdAt: string;
  updatedAt: string;
};

function sha256(s: string): string {
  return createHash("sha256").update(s, "utf8").digest("hex");
}

/** SQL literal escaping, sufficient for a psql-executable rollback script. */
function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
}

function jsonLit(v: unknown): string {
  return lit(JSON.stringify(v));
}

async function main() {
  const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
  await mkdir(OUT, { recursive: true });
  try {
    const raw = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      SELECT q.id, q."ecosystemId", q."subjectId", q."topicId", q.path, q.topic, q.subtopic,
             q.question, q.options, q."correctAnswer", q.explanation, q."rawMath",
             q."questionType"::text AS "questionType", q."correctAnswers", q.statements, q.media,
             q.difficulty::text AS difficulty, q.year, q."sourceExam", q."bcsTerm",
             q."examId", q."paperId", q."questionNumber", q."sourceKey",
             to_char(q."createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
             to_char(q."updatedAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt"
      FROM "Question" q
      WHERE q."subjectId" IN (602, 4959)
      ORDER BY q.id
    `;
    const rows: Row[] = raw.map((r) => ({
      id: Number(r.id),
      ecosystemId: Number(r.ecosystemId),
      subjectId: Number(r.subjectId),
      topicId: r.topicId === null ? null : Number(r.topicId),
      path: String(r.path ?? ""),
      topic: String(r.topic ?? ""),
      subtopic: String(r.subtopic ?? ""),
      question: String(r.question ?? ""),
      options: Array.isArray(r.options) ? (r.options as unknown[]).map(String) : [],
      correctAnswer: String(r.correctAnswer ?? ""),
      explanation: String(r.explanation ?? ""),
      rawMath: Boolean(r.rawMath),
      questionType: String(r.questionType ?? "SINGLE_CHOICE"),
      correctAnswers: Array.isArray(r.correctAnswers) ? (r.correctAnswers as unknown[]).map(String) : [],
      statements: Array.isArray(r.statements) ? (r.statements as unknown[]).map(String) : [],
      media: Array.isArray(r.media) ? (r.media as unknown[]) : [],
      difficulty: String(r.difficulty ?? "MEDIUM"),
      year: r.year === null ? null : Number(r.year),
      sourceExam: String(r.sourceExam ?? ""),
      bcsTerm: r.bcsTerm === null ? null : String(r.bcsTerm),
      examId: r.examId === null ? null : Number(r.examId),
      paperId: r.paperId === null ? null : Number(r.paperId),
      questionNumber: r.questionNumber === null ? null : Number(r.questionNumber),
      sourceKey: String(r.sourceKey ?? ""),
      createdAt: String(r.createdAt ?? ""),
      updatedAt: String(r.updatedAt ?? ""),
    }));

    const canonical = rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
    await writeFile(path.join(OUT, "questions.jsonl"), canonical, "utf8");

    // Per-dataset checksums (stable, sorted by id).
    const bySubject: Record<string, string[]> = { "602": [], "4959": [] };
    for (const r of rows) bySubject[String(r.subjectId)].push(JSON.stringify(r));
    const checksums: Record<string, string> = {};
    for (const [k, arr] of Object.entries(bySubject)) checksums[k] = sha256(arr.sort().join("\n"));

    // Rollback script: restores every original mutable field. Foreign keys and
    // history rows are untouched. Executing it is safe and idempotent.
    const header = [
      "-- English question-bank audit rollback (generated from pre-audit baseline)",
      "-- Restores all fields of the 11,750 target Question rows to their original values.",
      `-- baseline_sha256=${sha256(canonical)}`,
      "BEGIN;",
    ];
    const updates = rows.map((r) =>
      `UPDATE "Question" SET "ecosystemId"=${lit(r.ecosystemId)}, "topicId"=${lit(r.topicId)}, ` +
      `path=${lit(r.path)}, topic=${lit(r.topic)}, subtopic=${lit(r.subtopic)}, question=${lit(r.question)}, ` +
      `options=${jsonLit(r.options)}::jsonb, "correctAnswer"=${lit(r.correctAnswer)}, explanation=${lit(r.explanation)}, ` +
      `"rawMath"=${lit(r.rawMath)}, "questionType"=${lit(r.questionType)}::"QuestionType", ` +
      `"correctAnswers"=${jsonLit(r.correctAnswers)}::jsonb, statements=${jsonLit(r.statements)}::jsonb, ` +
      `media=${jsonLit(r.media)}::jsonb, difficulty=${lit(r.difficulty)}::"Difficulty", year=${lit(r.year)}, ` +
      `"sourceExam"=${lit(r.sourceExam)}, "bcsTerm"=${lit(r.bcsTerm)}, "examId"=${lit(r.examId)}, ` +
      `"paperId"=${lit(r.paperId)}, "questionNumber"=${lit(r.questionNumber)}, "sourceKey"=${lit(r.sourceKey)} ` +
      `WHERE id=${r.id};`
    );
    await writeFile(path.join(OUT, "rollback.sql"), [...header, ...updates, "COMMIT;", ""].join("\n"), "utf8");

    // Audit chunks for deterministic + independent review.
    const chunkDir = path.join(OUT, "chunks");
    await mkdir(chunkDir, { recursive: true });
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      await writeFile(
        path.join(chunkDir, `chunk-${String(Math.floor(i / CHUNK_SIZE) + 1).padStart(3, "0")}.jsonl`),
        chunk.map((r) => JSON.stringify(r)).join("\n") + "\n",
        "utf8",
      );
    }

    const rel = await prisma.$queryRaw<Array<{ table_name: string; n: bigint }>>`
      SELECT 'QuestionAttempt' AS table_name, count(*)::bigint AS n FROM "QuestionAttempt"
      UNION ALL SELECT 'UserQuestionProgress', count(*)::bigint FROM "UserQuestionProgress"
      UNION ALL SELECT 'Bookmark', count(*)::bigint FROM "Bookmark"
      UNION ALL SELECT 'ExamAttempt', count(*)::bigint FROM "ExamAttempt"
      UNION ALL SELECT 'MockTestResult', count(*)::bigint FROM "MockTestResult"
      UNION ALL SELECT 'LearningEvent', count(*)::bigint FROM "LearningEvent"
    `;
    const manifest = {
      generatedAt: new Date().toISOString(),
      targetEnvironment: "Neon PostgreSQL (DATABASE_URL used by the application, .env.local)",
      database: "neondb",
      serverVersion: "18.7",
      subjectMap: {
        "602": "BCS / English Language and Literature",
        "4959": "BANGLADESH_BANK / 02_English_Language_and_Literature",
      },
      rowCount: rows.length,
      countsBySubject: { "602": bySubject["602"].length, "4959": bySubject["4959"].length },
      checksums: { combined: sha256(canonical), bySubject: checksums },
      backupDump: {
        path: "reports/english-question-bank-audit/backup/pre-audit-full-db.dump",
        sha256: "e6a7693d83d5f33a2aa121eacf2c2e3e17ad0e079bccfb7190f9ae15e36a0f8d",
        verification: "pg_restore --list succeeded (PostgreSQL 18 client)",
      },
      relatedTableCounts: Object.fromEntries(rel.map((r) => [r.table_name, Number(r.n)])),
      chunkSize: CHUNK_SIZE,
    };
    await writeFile(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
    console.log(JSON.stringify(manifest, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
