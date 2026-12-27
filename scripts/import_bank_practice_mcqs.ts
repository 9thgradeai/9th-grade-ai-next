/**
 * Unified Importer for Bank Practice Taxonomy MCQs (scripts/import-bank-practice-mcqs.ts)
 * Supports all 7 Bank subjects (starting with 03_Mathematics_5000_MCQs.json).
 *
 * Usage:
 *   npx tsx scripts/import-bank-practice-mcqs.ts ./03_Mathematics_5000_MCQs.json --dry-run
 *   npx tsx scripts/import-bank-practice-mcqs.ts ./03_Mathematics_5000_MCQs.json
 */
import { PrismaClient, ExamEcosystemCode, QuestionType, Difficulty } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");

const SUBJECT_MATCHERS: Record<string, string[]> = {
  Bangla: ["বাংলা", "bangla"],
  English: ["english", "ইংরেজি"],
  Mathematics: ["mathematics", "গণিত", "math"],
  "Analytical Skills": ["analytical", "মানসিক"],
  ICT: ["ict", "কম্পিউটার", "computer"],
  "Financial Knowledge": ["financial", "banking", "ব্যাংকিং"],
  "General Knowledge": ["general knowledge", "সাধারণ জ্ঞান"],
};

async function main() {
  const fileArg = process.argv.find((a) => a.endsWith(".json"));
  const inputPath = fileArg || path.resolve(process.cwd(), "03_Mathematics_5000_MCQs.json");
  const payload = JSON.parse(fs.readFileSync(inputPath, "utf-8"));

  console.log(`Mode: ${DRY_RUN ? "DRY RUN" : "LIVE IMPORT"} | Subject: ${payload.subjectKey} | Questions: ${payload.questions.length}`);

  const ecosystem = await prisma.examEcosystem.findUniqueOrThrow({
    where: { code: ExamEcosystemCode.BANGLADESH_BANK },
  });

  const existingSubjects = await prisma.subject.findMany({
    where: { ecosystemId: ecosystem.id },
  });

  const tokens = SUBJECT_MATCHERS[payload.subjectKey] || [payload.subjectKey.toLowerCase()];
  const subject = existingSubjects.find((s) =>
    tokens.some(
      (t) =>
        s.nameEn.toLowerCase().includes(t) ||
        s.nameBn.toLowerCase().includes(t)
    )
  );

  if (!subject) {
    throw new Error(`Subject not found in BANGLADESH_BANK ecosystem for key: ${payload.subjectKey}`);
  }

  console.log(`Resolved Subject: id=${subject.id} (${subject.nameEn})`);

  if (DRY_RUN) {
    console.log(`[DRY RUN] Would upsert ${payload.questions.length} questions into subjectId=${subject.id}.`);
    return;
  }

  const BATCH_SIZE = 200;
  let processed = 0;

  for (let i = 0; i < payload.questions.length; i += BATCH_SIZE) {
    const batch = payload.questions.slice(i, i + BATCH_SIZE);
    await prisma.$transaction(
      batch.map((q: any) =>
        prisma.question.upsert({
          where: { subjectId_sourceKey: { subjectId: subject.id, sourceKey: q.sourceKey } },
          update: {
            path: q.path,
            topic: q.topic,
            subtopic: q.subtopic,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            correctAnswers: q.correctAnswers,
            explanation: q.explanation,
            active: q.active,
            auditStatus: q.auditStatus,
          },
          create: {
            ecosystemId: ecosystem.id,
            subjectId: subject.id,
            path: q.path,
            topic: q.topic,
            subtopic: q.subtopic,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            correctAnswers: q.correctAnswers,
            explanation: q.explanation,
            questionType: (q.questionType || "SINGLE_CHOICE") as QuestionType,
            difficulty: (q.difficulty || "MEDIUM") as Difficulty,
            sourceKey: q.sourceKey,
            active: q.active ?? true,
            auditStatus: q.auditStatus || "VERIFIED_VALID",
          },
        })
      )
    );
    processed += batch.length;
    console.log(`  Upserted ${processed}/${payload.questions.length}...`);
  }

  console.log(`Successfully imported ${processed} questions into ${subject.nameEn}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());