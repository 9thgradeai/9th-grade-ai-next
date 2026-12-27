import { PrismaClient, ExamEcosystemCode, QuestionType, Difficulty } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

const TARGET_CATEGORY_SLUGS = [
  "assistant-director-general",
  "senior-officer-general",
  "officer-general",
  "officer-cash",
];

function normalizeSubjectKey(raw?: string): string {
  const s = (raw || "").toLowerCase().trim();
  if (s.includes("bangla") || s.includes("বাংলা")) return "Bangla";
  if (s.includes("english") || s.includes("ইংরেজি")) return "English";
  if (s.includes("math") || s.includes("গণিত")) return "Mathematics";
  if (s.includes("ict") || s.includes("computer") || s.includes("তথ্য")) return "Computer & IT";
  return "General Knowledge & Banking";
}

async function main() {
  const args = process.argv.slice(2);
  const LIVE = args.includes("--live");
  const fileArg = args.find((a) => !a.startsWith("--"));
  const inputPath = fileArg
    ? path.resolve(process.cwd(), fileArg)
    : path.resolve(process.cwd(), "9th_grade_ai_bb_pyqs_prisma.json");

  if (!fs.existsSync(inputPath)) {
    throw new Error(`JSON file not found: ${inputPath}`);
  }

  const payload = JSON.parse(fs.readFileSync(inputPath, "utf-8"));
  const questions: any[] = payload.questions || [];
  const exams: any[] = payload.exams || [];
  const papers: any[] = payload.papers || [];
  const categories: any[] = payload.categories || [];

  console.log(`MODE: ${LIVE ? "LIVE WIPE + RESEED" : "DRY RUN (no changes)"}`);
  console.log(`JSON: ${inputPath} (${questions.length} Qs, ${papers.length} papers, ${exams.length} exams)`);

  const ecosystem = await prisma.examEcosystem.findUniqueOrThrow({
    where: { code: ExamEcosystemCode.BANGLADESH_BANK },
  });

  const existingExams = await prisma.exam.findMany({
    where: { category: { ecosystemId: ecosystem.id, slug: { in: TARGET_CATEGORY_SLUGS } } },
    select: { id: true, slug: true },
  });
  const examIds = existingExams.map((e) => e.id);

  const existingPapers = await prisma.examPaper.findMany({
    where: { examId: { in: examIds } },
    select: { id: true },
  });
  const paperIds = existingPapers.map((p) => p.id);

  const existingQuestionsCount = await prisma.question.count({
    where: { OR: [{ examId: { in: examIds } }, { paperId: { in: paperIds } }] },
  });

  console.log(
    `Will DELETE: ${existingQuestionsCount} questions | ${paperIds.length} papers | ${examIds.length} exams (across ${TARGET_CATEGORY_SLUGS.join(", ")})`
  );
  console.log(`Will INSERT: ${questions.length} questions | ${papers.length} papers | ${exams.length} exams`);

  if (!LIVE) {
    console.log("\nDry run complete. Re-run with --live to execute the wipe and full reseed.");
    return;
  }

  if (examIds.length > 0 || paperIds.length > 0) {
    const delQ = await prisma.question.deleteMany({
      where: { OR: [{ examId: { in: examIds } }, { paperId: { in: paperIds } }] },
    });
    const delP = await prisma.examPaper.deleteMany({ where: { examId: { in: examIds } } });
    const delE = await prisma.exam.deleteMany({ where: { id: { in: examIds } } });
    console.log(`DELETED: ${delQ.count} questions | ${delP.count} papers | ${delE.count} exams.`);
  } else {
    console.log("Nothing to delete (target categories already empty).");
  }

  const existingSubjects = await prisma.subject.findMany({ where: { ecosystemId: ecosystem.id } });
  const canonicalKeys = ["Bangla", "English", "Mathematics", "Computer & IT", "General Knowledge & Banking"];
  const fallbackSpecs = [
    { nameBn: "01_বাংলা_ভাষা_ও_সাহিত্য", nameEn: "Bangla Language & Literature", matchTokens: ["বাংলা", "bangla"] },
    { nameBn: "02_English_Language_and_Literature", nameEn: "English Language & Literature", matchTokens: ["english", "ইংরেজি"] },
    { nameBn: "03_গণিত_ও_মানসিক_দক্ষতা", nameEn: "Mathematics & Analytical Ability", matchTokens: ["গণিত", "math"] },
    { nameBn: "05_কম্পিউটার_ও_তথ্যপ্রযুক্তি", nameEn: "Computer & Information Technology", matchTokens: ["কম্পিউটার", "computer", "ict"] },
    { nameBn: "07_সাধারণ_জ্ঞান", nameEn: "General Knowledge & Banking", matchTokens: ["সাধারণ", "general", "banking", "gk"] },
  ];

  const subjectIdByKey = new Map<string, number>();
  for (let i = 0; i < canonicalKeys.length; i++) {
    const key = canonicalKeys[i];
    const spec = payload.subjects?.[i] || fallbackSpecs[i];
    const tokens: string[] = spec.matchTokens || fallbackSpecs[i].matchTokens;
    const matched = existingSubjects.find((s) =>
      tokens.some((t) => s.nameBn.toLowerCase().includes(t.toLowerCase()) || s.nameEn.toLowerCase().includes(t.toLowerCase()))
    );
    if (matched) {
      subjectIdByKey.set(key, matched.id);
    } else {
      const created = await prisma.subject.upsert({
        where: { ecosystemId_nameBn: { ecosystemId: ecosystem.id, nameBn: spec.nameBn } },
        update: { nameEn: spec.nameEn },
        create: { ecosystemId: ecosystem.id, nameBn: spec.nameBn, nameEn: spec.nameEn },
      });
      subjectIdByKey.set(key, created.id);
    }
  }

  const categoryIdBySlug = new Map<string, number>();
  for (const cat of categories) {
    const row = await prisma.examCategory.upsert({
      where: { ecosystemId_slug: { ecosystemId: ecosystem.id, slug: cat.slug } },
      update: { nameEn: cat.nameEn, nameBn: cat.nameBn },
      create: { ecosystemId: ecosystem.id, slug: cat.slug, nameEn: cat.nameEn, nameBn: cat.nameBn },
    });
    categoryIdBySlug.set(cat.slug, row.id);
  }

  const qCountByPaper = new Map<string, number>();
  for (const q of questions) {
    qCountByPaper.set(q.paperSlug, (qCountByPaper.get(q.paperSlug) || 0) + 1);
  }

  const examIdBySlug = new Map<string, number>();
  for (const ex of exams) {
    const categoryId = categoryIdBySlug.get(ex.categorySlug);
    if (!categoryId) throw new Error(`Unknown categorySlug: ${ex.categorySlug}`);
    const row = await prisma.exam.upsert({
      where: { slug: ex.slug },
      update: { categoryId, nameEn: ex.nameEn, nameBn: ex.nameBn, year: ex.year, durationMin: ex.durationMin ?? ex.duration ?? 60 },
      create: { categoryId, slug: ex.slug, nameEn: ex.nameEn, nameBn: ex.nameBn, type: "PRELIMINARY", year: ex.year, durationMin: ex.durationMin ?? ex.duration ?? 60 },
    });
    examIdBySlug.set(ex.slug, row.id);
  }

  const paperMap = new Map<string, { id: number; examId: number }>();
  for (const p of papers) {
    const examId = examIdBySlug.get(p.examSlug);
    if (!examId) throw new Error(`Unknown examSlug: ${p.examSlug}`);
    const avail = qCountByPaper.get(p.slug) ?? p.availableQuestions ?? p.questionCount ?? 0;
    const row = await prisma.examPaper.upsert({
      where: { slug: p.slug },
      update: { examId, titleEn: p.titleEn, titleBn: p.titleBn, year: p.year, provenance: "OFFICIAL", verified: p.verified ?? true, availableQuestions: avail },
      create: { examId, slug: p.slug, titleEn: p.titleEn, titleBn: p.titleBn, year: p.year, provenance: "OFFICIAL", verified: p.verified ?? true, availableQuestions: avail },
    });
    paperMap.set(p.slug, { id: row.id, examId });
  }

  let inserted = 0;
  for (const q of questions) {
    const normKey = normalizeSubjectKey(q.subjectKey);
    const subjectId = subjectIdByKey.get(normKey)!;
    const paperRef = paperMap.get(q.paperSlug);
    if (!paperRef) throw new Error(`Unknown paperSlug: ${q.paperSlug}`);

    const opts = Array.isArray(q.options) ? q.options : [];
    const correctAns = String(q.correctAnswer || "").trim();
    const correctArr = Array.isArray(q.correctAnswers) && q.correctAnswers.length > 0
      ? q.correctAnswers
      : correctAns ? [correctAns] : [];

    await prisma.question.upsert({
      where: { subjectId_sourceKey: { subjectId, sourceKey: q.sourceKey } },
      update: {
        question: q.question, options: opts, correctAnswer: correctAns, explanation: q.explanation,
        questionType: (q.questionType || "SINGLE_CHOICE") as QuestionType, correctAnswers: correctArr,
        year: q.year, sourceExam: q.sourceExam, examId: paperRef.examId, paperId: paperRef.id,
        questionNumber: q.questionNumber ?? null, active: q.active ?? true, auditStatus: q.auditStatus ?? "VERIFIED_VALID",
      },
      create: {
        ecosystemId: ecosystem.id, subjectId, path: q.path, topic: q.topic || normKey, subtopic: q.subtopic || q.sourceExam,
        question: q.question, options: opts, correctAnswer: correctAns, explanation: q.explanation,
        questionType: (q.questionType || "SINGLE_CHOICE") as QuestionType, correctAnswers: correctArr,
        difficulty: (q.difficulty || "MEDIUM") as Difficulty, year: q.year, sourceExam: q.sourceExam,
        examId: paperRef.examId, paperId: paperRef.id, questionNumber: q.questionNumber ?? null,
        sourceKey: q.sourceKey, active: q.active ?? true, auditStatus: q.auditStatus ?? "VERIFIED_VALID",
      },
    });
    inserted++;
    if (inserted % 500 === 0) console.log(`  ...inserted ${inserted} / ${questions.length}`);
  }

  console.log(`\nDONE! Successfully seeded ${inserted} PYQ questions across ${papers.length} papers in ${exams.length} exams.`);
}

main()
  .catch((err) => { console.error("RESEED FAILED:", err); process.exit(1); })
  .finally(() => prisma.$disconnect());
