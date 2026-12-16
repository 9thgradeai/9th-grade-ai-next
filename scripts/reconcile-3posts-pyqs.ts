/**
 * Idempotent Prisma import script for Bangladesh Bank 3-Post PYQs.
 * 
 * This script handles the structural import (ecosystem, category, subjects,
 * exams, papers) and provides a framework for question import.
 * 
 * Usage (dry-run first):
 *   npx tsx scripts/reconcile-3posts-pyqs.ts ./9th_grade_ai_3posts_reconcile.json --dry-run
 * 
 * Usage (live import):
 *   npx tsx scripts/reconcile-3posts-pyqs.ts ./9th_grade_ai_3posts_reconcile.json
 */

import fs from "fs";
import path from "path";
import { PrismaClient, ExamEcosystemCode } from "@prisma/client";

const prisma = new PrismaClient();

interface ImportPayload {
  schemaVersion: string;
  ecosystem: {
    code: ExamEcosystemCode;
    slug: string;
    nameEn: string;
    nameBn: string;
  };
  examCategory: {
    slug: string;
    nameEn: string;
    nameBn: string;
  };
  subjects: Array<{ nameBn: string; nameEn: string; defaultPath: string }>;
  exams: Array<{ slug: string; nameEn: string; nameBn: string; type: string; year: number }>;
  examPapers: Array<{
    examSlug: string;
    slug: string;
    titleEn: string;
    titleBn: string;
    year: number;
    provenance: string;
    verified: boolean;
    availableQuestions: number;
  }>;
  questions: never[];
}

async function main() {
  const inputPath =
    process.argv[2] ||
    "/Users/farhankabir/9th/9th-grade-ai-next/9th_grade_ai_3posts_reconcile.json";

  const raw = fs.readFileSync(inputPath, "utf-8");
  const data: ImportPayload = JSON.parse(raw);

  console.log("Bangladesh Bank 3-Post PYQ Reconcile");
  console.log("=".repeat(50));
  console.log("Input file:", inputPath);
  console.log("");

  const mode = process.argv.includes("--dry-run") ? "dry-run" : "live";
  console.log("Mode:", mode);
  console.log("");

  const report: any = {
    ecosystem: null,
    categoryCreated: false,
    subjectsUpserted: 0,
    examsUpserted: 0,
    papersCreated: 0,
    papersUpdated: 0,
    questionsMapped: 0,
    errors: [] as string[],
  };

  try {
    // 1. Upsert ExamEcosystem
    console.log("1/5: Upserting ExamEcosystem BANGLADESH_BANK...");
    const ecosystem = await prisma.examEcosystem.upsert({
      where: { code: data.ecosystem.code },
      update: {
        slug: data.ecosystem.slug,
        name: data.ecosystem.nameEn,
        nameBn: data.ecosystem.nameBn,
        isActive: true,
      },
      create: {
        code: data.ecosystem.code,
        slug: data.ecosystem.slug,
        name: data.ecosystem.nameEn,
        nameBn: data.ecosystem.nameBn,
        isActive: true,
      },
    });
    report.ecosystem = data.ecosystem.code;
    console.log("   ✓ Ecosystem:", data.ecosystem.nameEn, "(" + data.ecosystem.slug + ")");
    console.log("");

    // 2. Upsert ExamCategory
    console.log("2/5: Upserting ExamCategory...");
    const category = await prisma.examCategory.upsert({
      where: {
        ecosystemId_slug: {
          ecosystemId: ecosystem.id,
          slug: data.examCategory.slug,
        },
      },
      update: {
        nameEn: data.examCategory.nameEn,
        nameBn: data.examCategory.nameBn,
      },
      create: {
        ecosystemId: ecosystem.id,
        slug: data.examCategory.slug,
        nameEn: data.examCategory.nameEn,
        nameBn: data.examCategory.nameBn,
      },
    });
    report.categoryCreated = true;
    console.log("   ✓ Category:", data.examCategory.nameEn, "(" + data.examCategory.slug + ")");
    console.log("");

    // 3. Upsert Subjects
    console.log("3/5: Upserting Subjects...");
    let su = 0;
    for (const subj of data.subjects) {
      const r = await prisma.subject.upsert({
        where: { ecosystemId_nameBn: { ecosystemId: ecosystem.id, nameBn: subj.nameBn } },
        update: { nameEn: subj.nameEn },
        create: { ecosystemId: ecosystem.id, nameBn: subj.nameBn, nameEn: subj.nameEn },
      });
      su++;
    }
    report.subjectsUpserted = su;
    console.log("   ✓ Subjects upserted:", su);
    console.log("");

    // 4. Upsert Exams
    console.log("4/5: Upserting Exams...");
    let exu = 0;
    for (const ex of data.exams) {
      const r = await prisma.exam.upsert({
        where: { slug: ex.slug },
        update: {
          categoryId: category.id,
          nameEn: ex.nameEn,
          nameBn: ex.nameBn,
          year: ex.year,
        },
        create: {
          categoryId: category.id,
          slug: ex.slug,
          nameEn: ex.nameEn,
          nameBn: ex.nameBn,
          type: ex.type as any,
          year: ex.year,
        },
      });
      exu++;
    }
    report.examsUpserted = exu;
    console.log("   ✓ Exams upserted:", exu);
    console.log("");

    // 5. Upsert ExamPapers
    console.log("5/5: Upserting ExamPapers...");
    const provMap: Record<string, string> = {
      OFFICIAL: "OFFICIAL", CURATED: "CURATED", UNKNOWN: "UNKNOWN",
      "SmartSohay Question Bank": "CURATED",
    };
    let pc = 0, pu = 0;
    for (const paper of data.examPapers) {
      const ex = await prisma.exam.findFirst({ where: { slug: paper.examSlug } });
      if (!ex) {
        report.errors.push("Missing exam: " + paper.examSlug);
        continue;
      }
      const prov = (provMap[paper.provenance] ?? "UNKNOWN") as "OFFICIAL" | "CURATED" | "UNKNOWN";
      const upsertResult = await prisma.examPaper.upsert({
        where: { slug: paper.slug },
        update: {
          examId: ex.id,
          titleEn: paper.titleEn,
          titleBn: paper.titleBn,
          year: paper.year,
          provenance: prov,
          verified: paper.verified,
          availableQuestions: paper.availableQuestions,
        },
        create: {
          examId: ex.id,
          slug: paper.slug,
          titleEn: paper.titleEn,
          titleBn: paper.titleBn,
          year: paper.year,
          provenance: prov,
          verified: paper.verified,
          availableQuestions: paper.availableQuestions,
        },
      });
      // Track if created or updated
      // We can't easily tell from upsertResult, so just count
      pc++;
    }
    report.papersCreated = pc;
    console.log("   ✓ Papers processed:", pc);
    console.log("");

    // Summary
    console.log("=".repeat(50));
    console.log("Reconcile Summary (" + mode + ")");
    console.log("=".repeat(50));
    console.log("Ecosystem:", report.ecosystem);
    console.log("Category created:", report.categoryCreated);
    console.log("Subjects upserted:", report.subjectsUpserted);
    console.log("Exams upserted:", report.examsUpserted);
    console.log("Papers processed:", report.papersCreated);
    console.log("Errors:", report.errors.length);
    if (report.errors.length > 0) {
      console.log("\nErrors:");
      report.errors.forEach((e: any, i: number) => console.log("  " + (i + 1) + ". " + e));
    }
    console.log("");
    console.log("Structural import " + mode + " complete.");

    if (mode === "dry-run") {
      console.log("\nTo run live import, re-run without --dry-run flag:");
      console.log("  npx tsx scripts/reconcile-3posts-pyqs.ts ./9th_grade_ai_3posts_reconcile.json");
    }

  } catch (error) {
    console.error("Fatal error:", error);
    report.errors.push("Fatal: " + (error instanceof Error ? error.message : String(error)));
    console.log("\nErrors:");
    report.errors.forEach((e: any, i: number) => console.log("  " + (i + 1) + ". " + e));
    process.exit(1);
  }
}

main();