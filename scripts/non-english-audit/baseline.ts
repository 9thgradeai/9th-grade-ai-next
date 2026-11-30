import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

type SubjectRow = {
  id: number;
  nameEn: string;
  nameBn: string;
  ecosystemId: number;
  ecosystemName: string;
};

type QuestionRow = {
  id: number;
  subjectId: number;
  topic: string;
  subtopic: string;
  path: string;
  question: string;
  options: unknown;
  correctAnswer: string;
  correctAnswers: unknown;
  explanation: string;
  difficulty: string;
  year: number | null;
  sourceExam: string;
  sourceKey: string;
  bcsTerm: string | null;
  examId: number | null;
  paperId: number | null;
  questionNumber: number | null;
  ecosystemId: number;
  media: unknown;
  questionType: string;
  statements: unknown;
  rawMath: boolean;
  active: boolean;
  auditStatus: string;
  createdAt: Date;
  updatedAt: Date;
  topicId: number | null;
};

type EligibleRow = QuestionRow & {
  languageFlags: {
    question: boolean;
    options: boolean;
    correctAnswer: boolean;
    correctAnswers: boolean;
    explanation: boolean;
  };
  eligibilityReason: string[];
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const BASELINE = path.join(ROOT, "baseline");
const EXCLUDED_SUBJECT_IDS = new Set([602, 4959]); // Audited separately as English banks.
const BENGALI = /[\u0980-\u09FF]/u;

function sha256(text: string | Buffer): string {
  return createHash("sha256").update(text).digest("hex");
}

function sqlText(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlJson(value: unknown): string {
  if (value === null || value === undefined) return "NULL::jsonb";
  return `${sqlText(JSON.stringify(value))}::jsonb`;
}

function sqlBool(value: boolean): string {
  return value ? "TRUE" : "FALSE";
}

function iso(value: Date): string {
  return value.toISOString();
}

function flagsFor(row: QuestionRow): EligibleRow["languageFlags"] {
  return {
    question: BENGALI.test(row.question ?? ""),
    options: BENGALI.test(JSON.stringify(row.options ?? {})),
    correctAnswer: BENGALI.test(row.correctAnswer ?? ""),
    correctAnswers: BENGALI.test(JSON.stringify(row.correctAnswers ?? [])),
    explanation: BENGALI.test(row.explanation ?? ""),
  };
}

function reasonsFor(flags: EligibleRow["languageFlags"]): string[] {
  const keys: Array<keyof EligibleRow["languageFlags"]> = [
    "question",
    "options",
    "correctAnswer",
    "correctAnswers",
    "explanation",
  ];
  return keys.filter((key) => flags[key]);
}

function rollbackStatement(row: QuestionRow): string {
  return [
    `UPDATE "Question" SET`,
    [
      `  "topic" = ${sqlText(row.topic)}`,
      `  "subtopic" = ${sqlText(row.subtopic)}`,
      `  "path" = ${sqlText(row.path)}`,
      `  "question" = ${sqlText(row.question)}`,
      `  "options" = ${sqlJson(row.options)}`,
      `  "correctAnswer" = ${sqlText(row.correctAnswer)}`,
      `  "correctAnswers" = ${sqlJson(row.correctAnswers)}`,
      `  "explanation" = ${sqlText(row.explanation)}`,
      `  "difficulty" = ${sqlText(row.difficulty)}::"QuestionDifficulty"`,
      `  "year" = ${row.year === null ? "NULL" : String(row.year)}`,
      `  "sourceExam" = ${sqlText(row.sourceExam)}`,
      `  "sourceKey" = ${sqlText(row.sourceKey)}`,
      `  "bcsTerm" = ${sqlText(row.bcsTerm)}`,
      `  "examId" = ${row.examId === null ? "NULL" : String(row.examId)}`,
      `  "paperId" = ${row.paperId === null ? "NULL" : String(row.paperId)}`,
      `  "questionNumber" = ${row.questionNumber === null ? "NULL" : String(row.questionNumber)}`,
      `  "ecosystemId" = ${String(row.ecosystemId)}`,
      `  "media" = ${sqlJson(row.media)}`,
      `  "questionType" = ${sqlText(row.questionType)}::"QuestionType"`,
      `  "statements" = ${sqlJson(row.statements)}`,
      `  "rawMath" = ${sqlBool(row.rawMath)}`,
      `  "active" = ${sqlBool(row.active)}`,
      `  "auditStatus" = ${sqlText(row.auditStatus)}`,
      `  "topicId" = ${row.topicId === null ? "NULL" : String(row.topicId)}`,
      `  "updatedAt" = ${sqlText(iso(row.updatedAt))}::timestamp`,
    ].join(",\n"),
    `WHERE "id" = ${row.id};`,
  ].join("\n");
}

function serialize(row: EligibleRow): string {
  return JSON.stringify({
    id: row.id,
    subjectId: row.subjectId,
    topicId: row.topicId,
    topic: row.topic,
    subtopic: row.subtopic,
    path: row.path,
    question: row.question,
    options: row.options,
    correctAnswer: row.correctAnswer,
    correctAnswers: row.correctAnswers,
    explanation: row.explanation,
    difficulty: row.difficulty,
    year: row.year,
    sourceExam: row.sourceExam,
    bcsTerm: row.bcsTerm,
    examId: row.examId,
    paperId: row.paperId,
    questionNumber: row.questionNumber,
    sourceKey: row.sourceKey,
    ecosystemId: row.ecosystemId,
    media: row.media,
    questionType: row.questionType,
    statements: row.statements,
    rawMath: row.rawMath,
    active: row.active,
    auditStatus: row.auditStatus,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    languageFlags: row.languageFlags,
    eligibilityReason: row.eligibilityReason,
  });
}

async function fileSha256(file: string): Promise<string> {
  return sha256(await readFile(file));
}

async function main(): Promise<void> {
  await mkdir(BASELINE, { recursive: true });
  const prisma = new PrismaClient();
  const verifyOnly = process.argv.includes("--verify");
  const manifestPath = path.join(BASELINE, "manifest.json");
  const storedManifest = verifyOnly
    ? (JSON.parse(await readFile(manifestPath, "utf8")) as {
        capturedAt: string;
        files: Record<string, { sha256: string; bytes: number }>;
      })
    : null;
  const baselineCapturedAt = storedManifest?.capturedAt ?? new Date().toISOString();

  try {
    const subjects = await prisma.$queryRawUnsafe<SubjectRow[]>(`
      SELECT s."id", s."nameEn", s."nameBn", s."ecosystemId", e."name" AS "ecosystemName"
      FROM "Subject" s
      JOIN "ExamEcosystem" e ON e."id" = s."ecosystemId"
      ORDER BY s."id"
    `);
    const rows = await prisma.$queryRawUnsafe<QuestionRow[]>(`
      SELECT * FROM "Question" ORDER BY "id"
    `);
    const serverVersion = await prisma.$queryRawUnsafe<Array<{ version: string }>>(
      `SELECT version() AS version`,
    );

    const eligible: EligibleRow[] = [];
    const ineligible: Array<{ id: number; subjectId: number; question: string; reason: string }> = [];
    const englishSubjectCounts: Record<string, { total: number; active: number; inactive: number }> = {};

    for (const row of rows) {
      if (EXCLUDED_SUBJECT_IDS.has(row.subjectId)) {
        const key = String(row.subjectId);
        const bucket = (englishSubjectCounts[key] ??= { total: 0, active: 0, inactive: 0 });
        bucket.total += 1;
        bucket.active += row.active ? 1 : 0;
        bucket.inactive += row.active ? 0 : 1;
        continue;
      }
      const flags = flagsFor(row);
      const reasons = reasonsFor(flags);
      if (reasons.length === 0) {
        ineligible.push({
          id: row.id,
          subjectId: row.subjectId,
          question: row.question.slice(0, 300),
          reason: "no Bengali characters in question/options/correctAnswer/correctAnswers/explanation",
        });
        continue;
      }
      eligible.push({ ...row, languageFlags: flags, eligibilityReason: reasons });
    }

    eligible.sort((a, b) => a.id - b.id);

    const perSubject = subjects
      .filter((subject) => !EXCLUDED_SUBJECT_IDS.has(subject.id))
      .map((subject) => {
        const subjectRows = eligible.filter((row) => row.subjectId === subject.id);
        const allRows = rows.filter((row) => row.subjectId === subject.id);
        return {
          subjectId: subject.id,
          nameEn: subject.nameEn,
          nameBn: subject.nameBn,
          ecosystemId: subject.ecosystemId,
          ecosystemName: subject.ecosystemName,
          totalRows: allRows.length,
          eligibleRows: subjectRows.length,
          excludedEnglishRows: allRows.length - subjectRows.length,
          activeEligible: subjectRows.filter((row) => row.active).length,
          inactiveEligible: subjectRows.filter((row) => !row.active).length,
          auditStatusCounts: Object.fromEntries(
            Array.from(new Set(subjectRows.map((row) => row.auditStatus))).map((status) => [
              status,
              subjectRows.filter((row) => row.auditStatus === status).length,
            ]),
          ),
          languageFlagCounts: {
            question: subjectRows.filter((row) => row.languageFlags.question).length,
            options: subjectRows.filter((row) => row.languageFlags.options).length,
            correctAnswer: subjectRows.filter((row) => row.languageFlags.correctAnswer).length,
            correctAnswers: subjectRows.filter((row) => row.languageFlags.correctAnswers).length,
            explanation: subjectRows.filter((row) => row.languageFlags.explanation).length,
          },
        };
      });

    const counts = {
      capturedAt: baselineCapturedAt,
      serverVersion: serverVersion[0]?.version ?? "unknown",
      databaseHost: (() => {
        try {
          const url = new URL(process.env.DATABASE_URL ?? "");
          return { host: url.hostname, database: url.pathname.slice(1), pooled: url.hostname.includes("-pooler") };
        } catch {
          return { host: "unknown", database: "unknown", pooled: null };
        }
      })(),
      eligibility: {
        excludedSubjectIds: [...EXCLUDED_SUBJECT_IDS],
        rule: "Include a row only when Bengali Unicode U+0980-U+09FF appears in question, options, correctAnswer, correctAnswers, or explanation; exclude the separately audited English subject banks 602 and 4959.",
        regex: "[\\u0980-\\u09FF]",
      },
      totals: {
        subjectsInDatabase: subjects.length,
        subjectsInScope: perSubject.length,
        allQuestionRows: rows.length,
        eligibleRows: eligible.length,
        excludedEnglishSubjectRows: Object.values(englishSubjectCounts).reduce((sum, value) => sum + value.total, 0),
        excludedNonBengaliRowsInScopeSubjects: ineligible.length,
        activeEligible: eligible.filter((row) => row.active).length,
        inactiveEligible: eligible.filter((row) => !row.active).length,
      },
      englishSubjectCounts,
      perSubject,
    };

    const questionsJsonl = `${eligible.map(serialize).join("\n")}\n`;
    const ineligibleCsv = [
      "id,subjectId,question_prefix,reason",
      ...ineligible.map(
        (row) =>
          `${row.id},${row.subjectId},"${row.question.replaceAll('"', '""')}","${row.reason}"`,
      ),
      "",
    ].join("\n");
    const rollbackSql = [
      "-- Reversible baseline restore for reports/question-bank-forensic-audit.",
      `-- Eligible rows: ${eligible.length}`,
      `-- Generated: ${counts.capturedAt}`,
      ...eligible.map(rollbackStatement),
      "",
    ].join("\n");

    const files: Array<[string, string]> = [
      ["questions.jsonl", questionsJsonl],
      ["counts.json", `${JSON.stringify(counts, null, 2)}\n`],
      ["ineligible-questions.csv", ineligibleCsv],
      ["rollback.sql", rollbackSql],
      ["eligibility.json", `${JSON.stringify(counts.eligibility, null, 2)}\n`],
    ];

    if (verifyOnly && storedManifest) {
      for (const [name, content] of files) {
        const actual = sha256(content);
        const expected = storedManifest.files[name]?.sha256;
        if (actual !== expected) {
          throw new Error(`Baseline verification failed for ${name}: ${actual} !== ${expected}`);
        }
      }
      console.log(`baseline verified: ${eligible.length} eligible rows`);
      return;
    }

    for (const [name, content] of files) {
      await writeFile(path.join(BASELINE, name), content, "utf8");
    }

    const manifest = {
      capturedAt: counts.capturedAt,
      algorithm: "sha256",
      source: "Neon production database via DATABASE_URL",
      files: Object.fromEntries(
        await Promise.all(
          files.map(async ([name, content]) => [
            name,
            { sha256: sha256(content), bytes: Buffer.byteLength(content, "utf8") },
          ]),
        ),
      ),
      backup: {
        path: "reports/question-bank-forensic-audit/backup/pre-audit-full-db.dump",
        sha256: await fileSha256(
          path.join(ROOT, "backup/pre-audit-full-db.dump"),
        ),
      },
    };
    await writeFile(path.join(BASELINE, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(
      `baseline written: ${eligible.length} eligible rows; excluded ${ineligible.length} non-Bengali rows in scope subjects`,
    );
    console.log(`totals: ${JSON.stringify(counts.totals)}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
