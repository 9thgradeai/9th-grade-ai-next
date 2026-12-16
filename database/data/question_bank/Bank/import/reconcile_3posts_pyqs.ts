/**
 * Smart Reconcile & Repair Importer for 9Th-Grade AI (scripts/reconcile-3posts-pyqs.ts)
 *
 * Behavior:
 *  1. Checks existing ExamPaper / Question records in BANGLADESH_BANK for Senior Officer (General),
 *     Officer (General), and Officer (Cash) by paper slug AND by (category, year).
 *  2. If a paper/year already exists in the DB, scans its questions for defects
 *     (options < 4, empty correctAnswer, raw LaTeX / \_ escapes, mojibake, or NEEDS_HUMAN_REVIEW/INVALID)
 *     and repairs ONLY those defective questions (auditStatus = "REPAIRED"), plus imports any missing Qs.
 *  3. If a paper/year does NOT exist in the DB (e.g. bb-bsc-oc-2022-03-paper), creates the Exam &
 *     ExamPaper and imports the whole paper idempotently via @@unique([subjectId, sourceKey]).
 *
 * Usage:
 *   npx tsx scripts/reconcile-3posts-pyqs.ts ./9th_grade_ai_3posts_reconcile.json --dry-run
 *   npx tsx scripts/reconcile-3posts-pyqs.ts ./9th_grade_ai_3posts_reconcile.json
 */
import { PrismaClient, ExamEcosystemCode, QuestionType, Difficulty } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");

function normalizeText(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/[\s\p{P}]+/gu, " ")
    .trim();
}

function isQuestionDefective(q: {
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string | null;
  auditStatus: string | null;
}): boolean {
  const opts = Array.isArray(q.options) ? q.options : [];
  if (opts.length < 4) return true;
  if (!q.correctAnswer || !q.correctAnswer.trim()) return true;
  if (q.auditStatus && ["NEEDS_HUMAN_REVIEW", "INVALID"].includes(q.auditStatus)) return true;
  const blob = `${q.question} ${q.explanation || ""} ${opts.join(" ")}`;
  if (/\\[a-zA-Z]+|\\_/.test(blob)) return true;
  if (/[\ufffd]|Ã|Â|â€/.test(blob)) return true;
  return false;
}

async function main() {
  const fileArg = process.argv.find((a) => a.endsWith(".json"));
  const inputPath = fileArg || path.resolve(process.cwd(), "9th_grade_ai_3posts_reconcile.json");
  const payload = JSON.parse(fs.readFileSync(inputPath, "utf-8"));

  console.log(`Mode: ${DRY_RUN ? "DRY RUN (no DB writes)" : "LIVE RECONCILE & IMPORT"}`);

  // 1. Resolve BANGLADESH_BANK ecosystem
  const ecosystem = await prisma.examEcosystem.findUniqueOrThrow({
    where: { code: ExamEcosystemCode.BANGLADESH_BANK },
  });

  // 2. Map Subjects under BANGLADESH_BANK
  const existingSubjects = await prisma.subject.findMany({
    where: { ecosystemId: ecosystem.id },
  });
  const subjectIdByKey = new Map<string, number>();
  const subjectKeys = ["Bangla", "English", "Mathematics", "Computer & IT", "General Knowledge & Banking"];

  for (let i = 0; i < payload.subjects.length; i++) {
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

  // 3. Resolve or create ExamCategories (3 posts)
  const categoryIdBySlug = new Map<string, number>();
  for (const cat of payload.categories) {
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

  // 4. Reconcile Exams & Papers
  const examBySlug = new Map(payload.exams.map((e: any) => [e.slug, e]));
  let papersChecked = 0;
  let papersCreated = 0;
  let questionsRepaired = 0;
  let questionsImported = 0;
  let questionsHealthySkipped = 0;

  for (const p of payload.papers) {
    papersChecked++;
    const exSpec: any = examBySlug.get(p.examSlug);
    const categoryId = categoryIdBySlug.get(exSpec.categorySlug);

    // Check if paper exists by exact slug OR same (categoryId, year)
    let dbPaper = await prisma.examPaper.findUnique({
      where: { slug: p.slug },
      include: { questions: true },
    });

    if (!dbPaper && categoryId && p.year) {
      const sameYearPapers = await prisma.examPaper.findMany({
        where: { year: p.year, exam: { categoryId } },
        include: { questions: true },
      });
      if (sameYearPapers.length > 0) {
        // Prefer verified or highest-count paper for that year
        dbPaper = sameYearPapers.sort((a, b) => b.questions.length - a.questions.length)[0];
      }
    }

    const paperQuestions = payload.questions.filter((q: any) => q.paperSlug === p.slug);

    if (!dbPaper) {
      // Case B: Paper missing from DB -> create Exam + ExamPaper + import all questions
      console.log(`[NEW PAPER] ${p.slug} (${p.year}) — importing ${paperQuestions.length} questions`);
      papersCreated++;
      if (!DRY_RUN && categoryId) {
        const dbExam = await prisma.exam.upsert({
          where: { slug: exSpec.slug },
          update: {},
          create: {
            categoryId,
            slug: exSpec.slug,
            nameEn: exSpec.nameEn,
            nameBn: exSpec.nameBn,
            type: "PRELIMINARY",
            year: exSpec.year,
          },
        });
        const createdPaper = await prisma.examPaper.create({
          data: {
            examId: dbExam.id,
            slug: p.slug,
            titleEn: p.titleEn,
            titleBn: p.titleBn,
            year: p.year,
            provenance: p.provenance,
            verified: p.verified,
            availableQuestions: p.availableQuestions,
          },
        });
        for (const q of paperQuestions) {
          const subjectId = subjectIdByKey.get(q.subjectKey)!;
          await prisma.question.upsert({
            where: { subjectId_sourceKey: { subjectId, sourceKey: q.sourceKey } },
            update: {
              paperId: createdPaper.id,
              examId: dbExam.id,
              question: q.question,
              options: q.options,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              active: q.active,
              auditStatus: q.auditStatus,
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
              questionType: q.questionType as QuestionType,
              correctAnswers: q.correctAnswers,
              difficulty: q.difficulty as Difficulty,
              year: q.year,
              sourceExam: q.sourceExam,
              examId: dbExam.id,
              paperId: createdPaper.id,
              questionNumber: q.questionNumber,
              sourceKey: q.sourceKey,
              active: q.active,
              auditStatus: q.auditStatus,
            },
          });
          questionsImported++;
        }
      } else {
        questionsImported += paperQuestions.length;
      }
      continue;
    }

    // Case A: Paper exists in DB -> inspect existing questions, repair ONLY defective ones, import missing ones
    const existingByNum = new Map(dbPaper.questions.map((eq) => [eq.questionNumber, eq]));
    const existingByNorm = new Map(dbPaper.questions.map((eq) => [normalizeText(eq.question), eq]));

    for (const q of paperQuestions) {
      const match = existingByNum.get(q.questionNumber) || existingByNorm.get(normalizeText(q.question));
      if (match) {
        if (isQuestionDefective(match)) {
          questionsRepaired++;
          console.log(`  [REPAIR] ${dbPaper.slug} Q${q.questionNumber} (id=${match.id})`);
          if (!DRY_RUN) {
            await prisma.question.update({
              where: { id: match.id },
              data: {
                question: q.question,
                options: q.options,
                correctAnswer: q.correctAnswer,
                correctAnswers: q.correctAnswers,
                explanation: q.explanation,
                active: q.active,
                auditStatus: "REPAIRED",
              },
            });
          }
        } else {
          questionsHealthySkipped++;
        }
      } else {
        // Question missing from existing DB paper -> import it
        questionsImported++;
        console.log(`  [ADD MISSING Q] ${dbPaper.slug} Q${q.questionNumber}`);
        if (!DRY_RUN) {
          const subjectId = subjectIdByKey.get(q.subjectKey)!;
          await prisma.question.upsert({
            where: { subjectId_sourceKey: { subjectId, sourceKey: q.sourceKey } },
            update: {
              question: q.question,
              options: q.options,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              paperId: dbPaper.id,
              examId: dbPaper.examId,
              active: q.active,
              auditStatus: q.auditStatus,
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
              questionType: q.questionType as QuestionType,
              correctAnswers: q.correctAnswers,
              difficulty: q.difficulty as Difficulty,
              year: q.year,
              sourceExam: q.sourceExam,
              examId: dbPaper.examId,
              paperId: dbPaper.id,
              questionNumber: q.questionNumber,
              sourceKey: q.sourceKey,
              active: q.active,
              auditStatus: q.auditStatus,
            },
          });
        }
      }
    }
  }

  console.log("\n=== RECONCILIATION SUMMARY ===");
  console.log(`Papers checked:           ${papersChecked}`);
  console.log(`New papers imported:      ${papersCreated}`);
  console.log(`Questions repaired:       ${questionsRepaired}`);
  console.log(`Questions newly imported: ${questionsImported}`);
  console.log(`Healthy Qs untouched:     ${questionsHealthySkipped}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());