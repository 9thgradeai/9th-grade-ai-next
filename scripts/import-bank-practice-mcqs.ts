import { PrismaClient, ExamEcosystemCode, QuestionType, Difficulty } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");

const SUBJECT_IDS: Record<string, number> = {
  Bangla: 4958,
  English: 4959,
  Mathematics: 4960,
  "Analytical Skills": 4961,
  ICT: 4962,
  "Financial Knowledge": 4963,
  "General Knowledge": 3877,
};

async function main() {
  const fileArg = process.argv.find((a) => a.endsWith(".json"));
  const inputPath = fileArg || path.resolve(process.cwd(), "03_Mathematics_5000_MCQs.json");
  const payload = JSON.parse(fs.readFileSync(inputPath, "utf-8"));

  console.log(`Mode: ${DRY_RUN ? "DRY RUN" : "LIVE IMPORT"} | Subject: ${payload.subjectKey} | Questions: ${payload.questions.length}`);

  const ecosystem = await prisma.examEcosystem.findUniqueOrThrow({
    where: { code: ExamEcosystemCode.BANGLADESH_BANK },
  });

  const targetId = SUBJECT_IDS[payload.subjectKey];
  if (!targetId) {
    throw new Error(`No locked subjectId configured for key: ${payload.subjectKey}`);
  }

  const subject = await prisma.subject.findUniqueOrThrow({
    where: { id: targetId },
  });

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
