/**
 * Read-only full-database inventory for the all-subjects MCQ forensic audit.
 *
 * Produces the authoritative per-question inventory plus taxonomy/provenance
 * rollups. This script NEVER writes to the database. All output goes to the
 * new `reports/question-bank-forensic-audit/all-subjects-quality-audit/`
 * directory so existing audit evidence is left untouched.
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

type DbRow = {
  id: number;
  ecosystemId: number;
  ecosystemCode: string | null;
  subjectId: number;
  subjectNameEn: string | null;
  subjectNameBn: string | null;
  topicId: number | null;
  topic: string | null;
  subtopic: string | null;
  path: string | null;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string;
  questionType: string;
  correctAnswers: unknown;
  statements: unknown;
  media: unknown;
  difficulty: string;
  year: number | null;
  sourceExam: string;
  bcsTerm: string | null;
  examId: number | null;
  examName: string | null;
  examYear: number | null;
  examCategoryId: number | null;
  examCategory: string | null;
  paperId: number | null;
  paperTitle: string | null;
  paperYear: number | null;
  paperProvenance: string | null;
  paperVerified: boolean | null;
  sourceKey: string;
  active: boolean;
  auditStatus: string;
  createdAt: Date | string;
  updatedAt: Date | string;
};

const ROOT = path.resolve(
  process.cwd(),
  process.env.AUDIT_ROOT ?? "reports/question-bank-forensic-audit/all-subjects-quality-audit",
);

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

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === "string" ? item : JSON.stringify(item)));
}

function asObjectArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function fieldText(row: DbRow): string {
  return [
    row.question,
    asStringArray(row.options).join(" "),
    row.correctAnswer,
    asStringArray(row.correctAnswers).join(" "),
    row.explanation,
    asStringArray(row.statements).join(" "),
  ].join(" ");
}

function languageOf(text: string): "BANGLA" | "ENGLISH" | "BILINGUAL" | "NONE" {
  const bn = /[\u0980-\u09FF]/u.test(text);
  const en = /[A-Za-z]/u.test(text);
  if (bn && en) return "BILINGUAL";
  if (bn) return "BANGLA";
  if (en) return "ENGLISH";
  return "NONE";
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function countBy<T, K extends string>(rows: T[], key: (row: T) => K): Record<string, number> {
  const result: Record<string, number> = {};
  for (const row of rows) {
    const k = key(row);
    result[k] = (result[k] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
}

async function main(): Promise<void> {
  await mkdir(ROOT, { recursive: true });
  const prisma = new PrismaClient({ datasources: { db: { url: directDatabaseUrl() } } });

  try {
    const rows = await prisma.$queryRaw<DbRow[]>(Prisma.sql`
      SELECT
        q."id", q."ecosystemId", e."code" AS "ecosystemCode",
        q."subjectId", s."nameEn" AS "subjectNameEn", s."nameBn" AS "subjectNameBn",
        q."topicId", q."topic", q."subtopic", q."path",
        q."question", q."options", q."correctAnswer", q."explanation",
        q."questionType"::text AS "questionType", q."correctAnswers", q."statements", q."media",
        q."difficulty"::text AS "difficulty", q."year", q."sourceExam", q."bcsTerm",
        q."examId", ex."nameEn" AS "examName", ex."year" AS "examYear",
        ex."categoryId" AS "examCategoryId", c."nameEn" AS "examCategory",
        q."paperId", p."titleEn" AS "paperTitle", p."year" AS "paperYear",
        p."provenance"::text AS "paperProvenance", p."verified" AS "paperVerified",
        q."sourceKey", q."active", q."auditStatus", q."createdAt", q."updatedAt"
      FROM "Question" q
      LEFT JOIN "ExamEcosystem" e ON e."id" = q."ecosystemId"
      LEFT JOIN "Subject" s ON s."id" = q."subjectId"
      LEFT JOIN "Exam" ex ON ex."id" = q."examId"
      LEFT JOIN "ExamCategory" c ON c."id" = ex."categoryId"
      LEFT JOIN "ExamPaper" p ON p."id" = q."paperId"
      ORDER BY q."id"
    `);

    const attemptRows = await prisma.$queryRaw<Array<{ questionId: number | null; attempts: bigint }>>(Prisma.sql`
      SELECT "questionId", COUNT(*)::bigint AS "attempts" FROM "QuestionAttempt" GROUP BY "questionId"
    `);
    const attemptsByQuestion = new Map<number, number>();
    for (const row of attemptRows) {
      if (row.questionId !== null) attemptsByQuestion.set(row.questionId, Number(row.attempts));
    }

    const subjects = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
      SELECT s."id", s."ecosystemId", e."code" AS "ecosystemCode", s."nameEn", s."nameBn",
             (SELECT COUNT(*)::int FROM "Question" q WHERE q."subjectId" = s."id") AS "questionCount",
             (SELECT COUNT(*)::int FROM "Topic" t WHERE t."subjectId" = s."id") AS "topicCount"
      FROM "Subject" s LEFT JOIN "ExamEcosystem" e ON e."id" = s."ecosystemId" ORDER BY s."ecosystemId", s."id"
    `);
    const ecosystems = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
      SELECT "id", "code", "name", "isActive",
             (SELECT COUNT(*)::int FROM "Subject" s WHERE s."ecosystemId" = "ExamEcosystem"."id") AS "subjectCount",
             (SELECT COUNT(*)::int FROM "Question" q WHERE q."ecosystemId" = "ExamEcosystem"."id") AS "questionCount"
      FROM "ExamEcosystem" ORDER BY "id"
    `);
    const examCategories = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
      SELECT c."id", c."ecosystemId", e."code" AS "ecosystemCode", c."slug", c."nameEn", c."nameBn",
             (SELECT COUNT(*)::int FROM "Exam" x WHERE x."categoryId" = c."id") AS "examCount",
             (SELECT COUNT(*)::int FROM "Question" q JOIN "Exam" x ON x."id" = q."examId" WHERE x."categoryId" = c."id") AS "questionCount"
      FROM "ExamCategory" c LEFT JOIN "ExamEcosystem" e ON e."id" = c."ecosystemId" ORDER BY c."ecosystemId", c."id"
    `);
    const exams = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
      SELECT x."id", x."categoryId", x."slug", x."nameEn", x."type"::text AS "type", x."year",
             x."verified", x."sourceUrl",
             (SELECT COUNT(*)::int FROM "Question" q WHERE q."examId" = x."id") AS "questionCount"
      FROM "Exam" x ORDER BY x."categoryId", x."id"
    `);
    const papers = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
      SELECT p."id", p."examId", p."slug", p."titleEn", p."year", p."provenance"::text AS "provenance",
             p."verified", p."source", p."availableQuestions",
             (SELECT COUNT(*)::int FROM "Question" q WHERE q."paperId" = p."id") AS "questionCount"
      FROM "ExamPaper" p ORDER BY p."examId", p."id"
    `);
    const topics = await prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`
      SELECT t."id", t."subjectId", t."parentId", t."name", t."slug", t."path", t."depth", t."questionCount"
      FROM "Topic" t ORDER BY t."subjectId", t."id"
    `);

    const inventory = rows.map((row) => {
      const text = fieldText(row);
      const language = languageOf(text);
      return {
        ...row,
        createdAt: iso(row.createdAt),
        updatedAt: iso(row.updatedAt),
        optionsArray: asStringArray(row.options),
        correctAnswersArray: asStringArray(row.correctAnswers),
        statementsArray: asStringArray(row.statements),
        mediaArray: asObjectArray(row.media),
        language,
        hasBengaliUnicode: /[\u0980-\u09FF]/u.test(text),
        hasLatin: /[A-Za-z]/u.test(text),
        attempts: attemptsByQuestion.get(row.id) ?? 0,
      };
    });

    const header = [
      "questionId", "ecosystemId", "ecosystem", "subjectId", "subjectEn", "subjectBn",
      "topicId", "topic", "subtopic", "path", "language", "questionType", "difficulty",
      "examCategoryId", "examCategory", "examId", "examName", "examYear", "paperId", "paperTitle",
      "paperYear", "paperProvenance", "paperVerified", "sourceExam", "bcsTerm", "year",
      "sourceKeyPresent", "active", "auditStatus", "optionsCount", "correctAnswerPresent",
      "correctAnswersCount", "statementsCount", "mediaCount", "hasBengaliUnicode", "hasLatin",
      "attempts", "createdAt", "updatedAt",
    ];
    const csv = [
      header.join(","),
      ...inventory.map((row) =>
        [
          row.id, row.ecosystemId, row.ecosystemCode, row.subjectId, row.subjectNameEn, row.subjectNameBn,
          row.topicId, row.topic, row.subtopic, row.path, row.language, row.questionType, row.difficulty,
          row.examCategoryId, row.examCategory, row.examId, row.examName, row.examYear, row.paperId,
          row.paperTitle, row.paperYear, row.paperProvenance, row.paperVerified, row.sourceExam, row.bcsTerm,
          row.year, Boolean(row.sourceKey), row.active, row.auditStatus, row.optionsArray.length,
          Boolean(row.correctAnswer && row.correctAnswer.trim()), row.correctAnswersArray.length,
          row.statementsArray.length, row.mediaArray.length, row.hasBengaliUnicode, row.hasLatin,
          row.attempts, row.createdAt, row.updatedAt,
        ].map(csvCell).join(","),
      ),
    ].join("\n");

    await writeFile(path.join(ROOT, "COMPLETE-DATABASE-INVENTORY.csv"), `${csv}\n`, "utf8");
    await writeFile(
      path.join(ROOT, "inventory-full.json"),
      `${JSON.stringify({ generatedAt: new Date().toISOString(), rows: inventory, subjects, ecosystems, examCategories, exams, papers, topics }, null, 2)}\n`,
      "utf8",
    );

    const snapshotHash = createHash("sha256").update(csv).digest("hex");
    await writeFile(
      path.join(ROOT, "inventory-summary.json"),
      `${JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          database: process.env.DATABASE_URL?.replace(/\/\/[^@]*@/, "//***@") ?? "",
          totalQuestionRows: rows.length,
          ecosystems: countBy(inventory, (row) => row.ecosystemCode ?? `ecosystem-${row.ecosystemId}`),
          subjects: countBy(inventory, (row) => `${row.subjectId}:${row.subjectNameEn}`),
          languages: countBy(inventory, (row) => row.language),
          active: countBy(inventory, (row) => String(row.active)),
          auditStatus: countBy(inventory, (row) => row.auditStatus),
          questionType: countBy(inventory, (row) => row.questionType),
          difficulty: countBy(inventory, (row) => row.difficulty),
          examCategory: countBy(inventory, (row) => row.examCategory ?? "UNCATEGORIZED"),
          provenance: countBy(inventory, (row) => row.paperProvenance ?? "NO_PAPER"),
          sourceExamPresent: countBy(inventory, (row) => Boolean(row.sourceExam.trim()) ? "PRESENT" : "ABSENT"),
          rowsWithAttempts: inventory.filter((row) => row.attempts > 0).length,
          totalAttempts: inventory.reduce((sum, row) => sum + row.attempts, 0),
          inventoryCsvSha256: snapshotHash,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );

    console.log(
      JSON.stringify(
        {
          totalQuestionRows: rows.length,
          subjects: subjects.length,
          topics: topics.length,
          examCategories: examCategories.length,
          exams: exams.length,
          papers: papers.length,
          inventoryCsvSha256: snapshotHash,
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
