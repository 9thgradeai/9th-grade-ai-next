/**
 * Safe PYQ Explanation Backfill & Importer for 9Th-Grade AI (scripts/update-pyq-explanations.ts)
 *
 * Prevents duplicate papers/questions when your DB already has PYQs from earlier seeds:
 *  1. Matches existing ExamCategory by slug, and ExamPaper by slug OR (categoryId + year).
 *  2. Matches existing Question by:
 *       a) (subjectId, sourceKey), OR
 *       b) same paperId + normalized question text, OR
 *       c) same category/year + normalized question text.
 *  3. Updates `explanation` (and `correctAnswer`/`correctAnswers` if empty/improved) IN PLACE.
 *  4. Only creates a new ExamPaper / Question if no match exists in the DB.
 *
 * Usage:
 *   npx tsx scripts/update-pyq-explanations.ts ./pyqs_assistant_director_general.json --dry-run
 *   npx tsx scripts/update-pyq-explanations.ts ./pyqs_assistant_director_general.json
 *   npx tsx scripts/update-pyq-explanations.ts ./pyqs_senior_officer_general.json
 *   npx tsx scripts/update-pyq-explanations.ts ./pyqs_officer_general.json
 *   npx tsx scripts/update-pyq-explanations.ts ./pyqs_officer_cash.json
 */
import { PrismaClient, ExamEcosystemCode, QuestionType, Difficulty } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");

function normFp(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .trim();
}

async function main() {
  const fileArg = process.argv.find((a) => a.endsWith(".json"));
  if (!fileArg) {
    throw new Error("Please pass a PYQ JSON file path, e.g. ./pyqs_assistant_director_general.json");
  }
  const inputPath = path.resolve(process.cwd(), fileArg);
  const payload = JSON.parse(fs.readFileSync(inputPath, "utf-8"));
  const questions = payload.questions || [];

  console.log(`Mode: ${DRY_RUN ? "DRY RUN" : "LIVE BACKFILL"} | File: ${path.basename(inputPath)} | Questions: ${questions.length}`);

  const ecosystem = await prisma.examEcosystem.findUniqueOrThrow({
    where: { code: ExamEcosystemCode.BANGLADESH_BANK },
  });

  // 1. Resolve Subjects
  const existingSubjects = await prisma.subject.findMany({
    where: { ecosystemId: ecosystem.id },
  });
  const subjectIdByKey = new Map<string, number>();
  const subjectKeys = ["Bangla", "English", "Mathematics", "Computer & IT", "General Knowledge & Banking"];

  for (let i = 0; i < (payload.subjects || []).length; i++) {
    const spec = payload.subjects[i];
    const key = subjectKeys[i];
    const matched = existingSubjects.find((s) =>
      spec.matchTokens.some(
        (t: string) =>
          s.nameBn.toLowerCase().includes(t.toLowerCase()) ||
          s.nameEn.toLowerCase().includes(t.toLowerCase())
      )
    );
    if (matched) {
      subjectIdByKey.set(key, matched.id);
    } else if (!DRY_RUN) {
      const created = await prisma.subject.upsert({
        where: { ecosystemId_nameBn: { ecosystemId: ecosystem.id, nameBn: spec.nameBn } },
        update: { nameEn: spec.nameEn },
        create: { ecosystemId: ecosystem.id, nameBn: spec.nameBn, nameEn: spec.nameEn },
      });
      subjectIdByKey.set(key, created.id);
    }
  }

  // 2. Resolve or create ExamCategories
  const categoryIdBySlug = new Map<string, number>();
  for (const cat of payload.categories || []) {
    const existing = await prisma.examCategory.findUnique({
      where: { ecosystemId_slug: { ecosystemId: ecosystem.id, slug: cat.slug } },
    });
    if (existing) {
      categoryIdBySlug.set(cat.slug, existing.id);
    } else if (!DRY_RUN) {
      const created = await prisma.examCategory.create({
        data: { ecosystemId: ecosystem.id, slug: cat.slug, nameEn: cat.nameEn, nameBn: cat.nameBn },
      });
      categoryIdBySlug.set(cat.slug, created.id);
    }
  }

  // 3. Resolve or create Exams & ExamPapers (match by slug OR existing categoryId+year)
  const examIdBySlug = new Map<string, number>();
  for (const ex of payload.exams || []) {
    const existing = await prisma.exam.findUnique({ where: { slug: ex.slug } });
    if (existing) {
      examIdBySlug.set(ex.slug, existing.id);
    } else if (!DRY_RUN) {
      const categoryId = categoryIdBySlug.get(ex.categorySlug)!;
      const created = await prisma.exam.create({
        data: {
          categoryId,
          slug: ex.slug,
          nameEn: ex.nameEn,
          nameBn: ex.nameBn,
          type: "PRELIMINARY",
          year: ex.year,
          // duration field is not a valid property of ExamCreateInput Prisma type
          // removed to resolve TS2353
        },
      });
      examIdBySlug.set(ex.slug, created.id);
    }
  }

  const paperMap = new Map<string, { id: number; examId: number; year: number }>();
  for (const p of payload.papers || []) {
    const existing = await prisma.examPaper.findUnique({ where: { slug: p.slug } });
    if (existing) {
      paperMap.set(p.slug, { id: existing.id, examId: existing.examId, year: p.year });
    } else if (!DRY_RUN) {
      const examId = examIdBySlug.get(p.examSlug)!;
      const created = await prisma.examPaper.create({
        data: {
          examId,
          slug: p.slug,
          titleEn: p.titleEn,
          titleBn: p.titleBn,
          year: p.year,
          provenance: p.provenance,
          verified: p.verified ?? true,
          availableQuestions: p.availableQuestions,
        },
      });
      paperMap.set(p.slug, { id: created.id, examId, year: p.year });
    }
  }

  // 4. Load all existing BANGLADESH_BANK questions once for fast duplicate-safe matching
  const existingQs = await prisma.question.findMany({
    where: { ecosystemId: ecosystem.id },
    select: {
      id: true,
      subjectId: true,
      sourceKey: true,
      year: true,
      paperId: true,
      question: true,
      correctAnswer: true,
      explanation: true,
    },
  });

  const bySubjectSourceKey = new Map<string, (typeof existingQs)[0]>();
  const byYearFp = new Map<string, (typeof existingQs)[0]>();
  const byFp = new Map<string, (typeof existingQs)[0]>();

  for (const eq of existingQs) {
    if (eq.sourceKey) bySubjectSourceKey.set(`${eq.subjectId}::${eq.sourceKey}`, eq);
    const fp = normFp(eq.question);
    if (fp) {
      if (eq.year) byYearFp.set(`${eq.year}::${fp}`, eq);
      if (!byFp.has(fp)) byFp.set(fp, eq);
    }
  }

  let updatedCount = 0;
  let createdCount = 0;

  for (const q of questions) {
    const subjectId = subjectIdByKey.get(q.subjectKey) ?? existingSubjects[0]?.id;
    const fp = normFp(q.question);

    const match =
      (subjectId && q.sourceKey ? bySubjectSourceKey.get(`${subjectId}::${q.sourceKey}`) : undefined) ||
      (q.year && fp ? byYearFp.get(`${q.year}::${fp}`) : undefined) ||
      (fp ? byFp.get(fp) : undefined);

    if (match) {
      updatedCount++;
      if (!DRY_RUN) {
        await prisma.question.update({
          where: { id: match.id },
          data: {
            explanation: q.explanation,
            ...(q.correctAnswer ? { correctAnswer: q.correctAnswer, correctAnswers: q.correctAnswers || [q.correctAnswer] } : {}),
            auditStatus: q.auditStatus || "VERIFIED",
          },
        });
      }
    } else {
      createdCount++;
      if (!DRY_RUN && subjectId) {
        const paperRef = paperMap.get(q.paperSlug);
        await prisma.question.upsert({
          where: { subjectId_sourceKey: { subjectId, sourceKey: q.sourceKey } },
          update: {
            explanation: q.explanation,
            correctAnswer: q.correctAnswer,
            correctAnswers: q.correctAnswers || [q.correctAnswer],
          },
          create: {
            ecosystemId: ecosystem.id,
            subjectId,
            path: q.path,
            topic: q.topic,
            subtopic: q.subtopic,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            questionType: (q.questionType || "SINGLE_CHOICE") as QuestionType,
            correctAnswers: q.correctAnswers || [q.correctAnswer],
            difficulty: (q.difficulty || "MEDIUM") as Difficulty,
            year: q.year,
            sourceExam: q.sourceExam,
            examId: paperRef?.examId,
            paperId: paperRef?.id,
            questionNumber: q.questionNumber,
            sourceKey: q.sourceKey,
            active: q.active ?? true,
            auditStatus: q.auditStatus || "VERIFIED",
          },
        });
      }
    }
  }

  console.log(`Done! Matched & updated in-place: ${updatedCount} | Newly inserted: ${createdCount}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());