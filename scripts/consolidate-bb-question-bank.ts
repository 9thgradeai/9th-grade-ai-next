/**
 * Consolidate Bangladesh Bank Question Bank
 * Fixes: ExamCategory folders, Exam/ExamPaper per (category, year), question dedup
 * Usage: npx tsx scripts/consolidate-bb-question-bank.ts --dry-run | --live
 */

import { PrismaClient, ExamEcosystemCode } from "@prisma/client";

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");
const LIVE = process.argv.includes("--live");

if (!DRY_RUN && !LIVE) {
  console.error("Usage: npx tsx scripts/consolidate-bb-question-bank.ts --dry-run | --live");
  process.exit(1);
}

function normFp(s: string): string {
  return (s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").trim();
}

// Extract year from exam year field, or regex fallback on nameEn/nameBn/slug
function extractYear(exam: any): number | null {
  if (exam.year != null && exam.year > 1900) return exam.year;
  // Fallback: regex for 19xx or 20xx in nameEn/nameBn/slug
  const texts = [exam.nameEn, exam.nameBn || "", exam.slug].filter(t => t);
  for (const text of texts) {
    const m = text.match(/\b(19|20)\d{2}\b/);
    if (m) return parseInt(m[0]);
  }
  return null;
}

// Get the "canonical" exam paper for a (category, year) group
function pickCanonicalPaper(papers: any[]): any {
  if (papers.length === 1) return papers[0];
  // Sort by: 1) has availableQuestions > 0, 2) most availableQuestions, 3) clean slug pattern
  const clean = (s: string) => s.replace(/-(\d+|ii|i|set-b|drive|8banks|alt)$/, "");
  const sorted = papers.sort((a, b) => {
    const aHas = a.availableQuestions && a.availableQuestions > 0;
    const bHas = b.availableQuestions && b.availableQuestions > 0;
    if (aHas !== bHas) return aHas ? -1 : 1;
    if (a.availableQuestions !== b.availableQuestions) return b.availableQuestions - a.availableQuestions;
    const aClean = clean(a.slug);
    const bClean = clean(b.slug);
    return aClean === a.slug ? -1 : (bClean === b.slug ? 1 : a.slug.localeCompare(b.slug));
  });
  return sorted[0];
}

async function main() {
  const ecosystem = await prisma.examEcosystem.findUniqueOrThrow({
    where: { code: ExamEcosystemCode.BANGLADESH_BANK },
  });

  console.log("BANGLADESH_BANK Question Bank Consolidation");
  console.log("=".repeat(50));

  // ============================================================
  // STEP 1: Ensure 5 canonical ExamCategories
  // ============================================================
  console.log("\n--- STEP 1: Ensure 5 canonical ExamCategories ---\n");

  const canonicalCategories: [string, string][] = [
    ["assistant-director-general", "Assistant Director (General)"],
    ["senior-officer-general", "Senior Officer (General)"],
    ["officer-general", "Officer (General)"],
    ["officer-cash", "Officer (Cash)"],
    ["bank", "Bank"],
  ];

  const currentCategories: any[] = await prisma.examCategory.findMany({
    where: { ecosystemId: ecosystem.id },
    orderBy: { slug: "asc" },
  });

  const currentCatMap: Map<string, number> = new Map();
  for (const cat of currentCategories) {
    currentCatMap.set(cat.slug, cat.id);
  }

  const categoryIdMap: Map<string, number> = new Map();

  for (const [slug, nameEn] of canonicalCategories) {
    if (currentCatMap.has(slug)) {
      const id = currentCatMap.get(slug)!;
      categoryIdMap.set(slug, id);
      console.log(`  ✓ "${slug}" already exists (id=${id})`);
    } else {
      if (LIVE) {
        const created = await prisma.examCategory.create({
          data: { ecosystemId: ecosystem.id, slug, nameEn,
            nameBn: ["assistant-director-general","senior-officer-general","officer-general","officer-cash","bank"]
              .includes(slug) ? ["সহকারী পরিচালক (জেনারেল)","সিনিয়র অফিসার (জেনারেল)","অফিসার (জেনারেল)","অফিসার (ক্যাশ)","ব্যাংক"][canonicalCategories.findIndex(([s]) => s === slug)] : ""},
          });
        categoryIdMap.set(slug, created.id);
        console.log(`  ✓ Created "${slug}" (id=${created.id})`);
      } else {
        console.log(`  (would create "${slug}")`);
        categoryIdMap.set(slug, -1);
      }
    }
  }

  // ============================================================
  // STEP 2: Identify exams in 4 post categories + BB AD category
  // ============================================================
  console.log("\n--- STEP 2: Identify exams for consolidation ---\n");

  const postCategorySlugs = ["assistant-director-general", "senior-officer-general", "officer-general", "officer-cash"];
  const bbdAssistantDirectorCatSlug = "bb-ad-general";
  const bbdAssistantDirectorCatId = currentCatMap.get(bbdAssistantDirectorCatSlug);

  // Collect all exams in post categories + BB AD category
  const allRelevantExams: Array<{examId: number, categoryId: number, slug: string, year: number | null, nameEn: string, paperCount: number}> = [];

  for (const slug of postCategorySlugs) {
    const catId = categoryIdMap.get(slug);
    if (catId === -1) continue;
    const exams = await prisma.exam.findMany({ where: { categoryId: catId }, include: { category: true } });
    for (const ex of exams) {
      const pc = await prisma.examPaper.count({ where: { examId: ex.id } });
      allRelevantExams.push({ examId: ex.id, categoryId: ex.categoryId, slug: ex.slug, year: extractYear(ex), nameEn: ex.nameEn, paperCount: pc });
    }
  }

  if (bbdAssistantDirectorCatId) {
    const exams = await prisma.exam.findMany({ where: { categoryId: bbdAssistantDirectorCatId }, include: { category: true } });
    for (const ex of exams) {
      const pc = await prisma.examPaper.count({ where: { examId: ex.id } });
      allRelevantExams.push({ examId: ex.id, categoryId: ex.categoryId, slug: ex.slug, year: extractYear(ex), nameEn: ex.nameEn, paperCount: pc });
    }
  }

  console.log(`Total relevant exams: ${allRelevantExams.length}`);

  // Group by (categoryId, year)
  const categoryYearGroups: Map<string, Array<{exam: any, isBbdAd: boolean}>> = new Map();
  for (const ex of allRelevantExams) {
    if (ex.year === null) continue; // skip exams without a year (will be handled separately)
    const catSlug = [...currentCatMap.entries()].find(([_, id]) => id === ex.categoryId)?.[0];
    if (!catSlug || !postCategorySlugs.includes(catSlug)) continue;
    const key = `${ex.categoryId}::${ex.year}`;
    if (!categoryYearGroups.has(key)) categoryYearGroups.set(key, []);
    categoryYearGroups.get(key)!.push({ exam: ex, isBbdAd: ex.categoryId === bbdAssistantDirectorCatId });
  }

  console.log(`(category, year) groups (with year): ${categoryYearGroups.size}`);

  // ============================================================
  // STEP 3: For each group, pick canonical Exam + ExamPaper
  // ============================================================
  console.log("\n--- STEP 3: Pick canonical Exam + ExamPaper per (category, year) ---\n");

  const canonicalPaperMap: Map<string, number> = new Map();
  const examsToDelete: number[] = [];
  const papersToDelete: number[] = [];

  for (const [key, examsInGroup] of categoryYearGroups) {
    const [catIdStr, yearStr] = key.split("::");
    const catId = parseInt(catIdStr);
    const year = parseInt(yearStr);

    if (year === null) continue;

    console.log(`Category id=${catId}, Year=${year}: ${examsInGroup.length} exams`);

    if (examsInGroup.length === 1) {
      const ex = examsInGroup[0].exam;
      console.log(`  Single: ${ex.slug} (${ex.paperCount} papers)`);
      const papers = await prisma.examPaper.findMany({ where: { examId: ex.examId } });
      if (papers.length > 0) canonicalPaperMap.set(key, papers[0].id);
      continue;
    }

    // Multiple exams - pick canonical by slug preference + paper count
    console.log(`  ${examsInGroup.length} exams, selecting canonical:`);

    const sorted = examsInGroup.sort((a, b) => {
      const aClean = a.exam.slug.replace(/-(\d+|ii|i|set-b|drive|8banks|alt)$/, "");
      const bClean = b.exam.slug.replace(/-(\d+|ii|i|set-b|drive|8banks|alt)$/, "");
      const aPref = aClean === a.exam.slug ? 10 : aClean.includes("bb-ad-gen") || aClean.includes("bb-ad-general") ? 9 : 5;
      const bPref = bClean === b.exam.slug ? 10 : bClean.includes("bb-ad-gen") || bClean.includes("bb-ad-general") ? 9 : 5;
      if (aPref !== bPref) return bPref - aPref;
      return b.exam.paperCount - a.exam.paperCount;
    });

    const canonicalExam = sorted[0].exam;
    console.log(`    → Canonical: ${canonicalExam.slug}`);

    const canonicalPapers = await prisma.examPaper.findMany({ where: { examId: canonicalExam.examId } });
    const mainPaper = pickCanonicalPaper(canonicalPapers);
    console.log(`    → Main canonical paper: ${mainPaper.slug} (id=${mainPaper.id})`);

    canonicalPaperMap.set(key, mainPaper.id);

    // Mark other exams/papers for deletion
    for (let i = 1; i < sorted.length; i++) {
      const dupExam = sorted[i].exam;
      const dupPapers = await prisma.examPaper.findMany({ where: { examId: dupExam.examId } });
      for (const dp of dupPapers) if (!papersToDelete.includes(dp.id)) papersToDelete.push(dp.id);
      if (!examsToDelete.includes(dupExam.examId)) examsToDelete.push(dupExam.examId);
    }
    examsToDelete.splice(examsToDelete.indexOf(canonicalExam.examId), 1);
  }

  // ============================================================
  // STEP 4: Handle exams with year === null (extract from name)
  // ============================================================
  console.log("\n--- STEP 4: Handle exams with year===null ---\n");

  // Find exams with year===null in the 4 post categories
  const nullYearExams: Array<{examId: number, categoryId: number, slug: string, nameEn: string, paperCount: number}> = [];
  for (const slug of postCategorySlugs) {
    const catId = categoryIdMap.get(slug);
    if (catId === -1) continue;
    const exams = await prisma.exam.findMany({ where: { categoryId: catId, year: null }, include: { category: true } });
    for (const ex of exams) {
      const pc = await prisma.examPaper.count({ where: { examId: ex.id } });
      nullYearExams.push({ examId: ex.id, categoryId: ex.categoryId, slug: ex.slug, nameEn: ex.nameEn, paperCount: pc });
    }
  }

  console.log(`Exams with year===null: ${nullYearExams.length}`);

  // Group null-year exams by category and extract year from name
  const nullYearGroups: Map<string, Array<{exam: any, isBbdAd: boolean}>> = new Map();
  for (const ex of nullYearExams) {
    const year = extractYear(ex);
    if (year === null) continue;
    const key = `${ex.categoryId}::${year}`;
    if (!nullYearGroups.has(key)) nullYearGroups.set(key, []);
    nullYearGroups.get(key)!.push({ exam: ex, isBbdAd: ex.categoryId === bbdAssistantDirectorCatId });
  }

  console.log(`Null-year groups (after extraction): ${nullYearGroups.size}`);

  // For each null-year group, pick canonical Exam + ExamPaper
  for (const [key, examsInGroup] of nullYearGroups) {
    const [catIdStr, yearStr] = key.split("::");
    const catId = parseInt(catIdStr);
    const year = parseInt(yearStr);

    console.log(`Category id=${catId}, Year=${year} (extracted from name): ${examsInGroup.length} exams`);

    if (examsInGroup.length === 1) {
      const ex = examsInGroup[0].exam;
      console.log(`  Single: ${ex.slug} (${ex.paperCount} papers)`);
      const papers = await prisma.examPaper.findMany({ where: { examId: ex.examId } });
      if (papers.length > 0) canonicalPaperMap.set(key, papers[0].id);
      continue;
    }

    console.log(`  ${examsInGroup.length} exams, selecting canonical:`);
    const sorted = examsInGroup.sort((a, b) => {
      const aPref = a.exam.slug.includes("bb-ad-gen") || a.exam.slug.includes("bb-ad-general") ? 9 : 5;
      const bPref = b.exam.slug.includes("bb-ad-gen") || b.exam.slug.includes("bb-ad-general") ? 9 : 5;
      if (aPref !== bPref) return bPref - aPref;
      return b.exam.paperCount - a.exam.paperCount;
    });

    const canonicalExam = sorted[0].exam;
    console.log(`    → Canonical: ${canonicalExam.slug}`);

    const canonicalPapers = await prisma.examPaper.findMany({ where: { examId: canonicalExam.examId } });
    const mainPaper = pickCanonicalPaper(canonicalPapers);
    console.log(`    → Main canonical paper: ${mainPaper.slug} (id=${mainPaper.id})`);

    canonicalPaperMap.set(key, mainPaper.id);

    // Mark other exams/papers for deletion
    for (let i = 1; i < sorted.length; i++) {
      const dupExam = sorted[i].exam;
      const dupPapers = await prisma.examPaper.findMany({ where: { examId: dupExam.examId } });
      for (const dp of dupPapers) if (!papersToDelete.includes(dp.id)) papersToDelete.push(dp.id);
      if (!examsToDelete.includes(dupExam.examId)) examsToDelete.push(dupExam.examId);
    }
    examsToDelete.splice(examsToDelete.indexOf(canonicalExam.examId), 1);
  }

  // ============================================================
  // STEP 5: Question deduplication by normalized text
  // ============================================================
  console.log("\n--- STEP 5: Question deduplication by normalized text ---\n");

  const canonicalPaperIds: number[] = [...canonicalPaperMap.values()];
  const allCanonicalQuestions: any[] = [];
  for (const pid of canonicalPaperIds) {
    const questions = await prisma.question.findMany({ where: { paperId: pid } });
    allCanonicalQuestions.push(...questions);
  }

  const normTextMap: Map<string, Array<{questionId: number, paperId: number, explanation: string, correctAnswer: string, question: string, categoryId: number}>> = new Map();
  for (const q of allCanonicalQuestions) {
    const norm = normFp(q.question);
    if (!normTextMap.has(norm)) normTextMap.set(norm, []);
    normTextMap.get(norm)!.push({ questionId: q.id, paperId: q.paperId, explanation: q.explanation || "", correctAnswer: q.correctAnswer || "", question: q.question || "", categoryId: q.subjectId });
  }

  const normEntries = Array.from(Object.entries(normTextMap), ([norm, entries]) => ({ norm: Number(norm), entries }));

  const bestQuestionPerNorm: Map<number, number> = new Map();
  const questionsToRemap: Array<{sourceQuestionId: number, targetQuestionId: number, newPaperId: number}> = [];

  for (const {norm, entries} of normEntries) {
    // Type entries properly
    const typedEntries = entries as Array<{questionId: number; paperId: number; explanation: string; correctAnswer: string; question: string; categoryId: number}>;
    if (typedEntries.length <= 1) { bestQuestionPerNorm.set(Number(norm), typedEntries[0].questionId); continue; }
    const sorted = typedEntries.sort((a, b) => {
      const aExplanation = a.explanation as string;
      const bExplanation = b.explanation as string;
      const aHasEx = aExplanation.trim().length > 0;
      const bHasEx = bExplanation.trim().length > 0;
      if (aHasEx !== bHasEx) return aHasEx ? -1 : 1;
      const aCorrectAnswer = a.correctAnswer as string;
      const bCorrectAnswer = b.correctAnswer as string;
      const aHasAnswer = aCorrectAnswer.trim().length > 0;
      const bHasAnswer = bCorrectAnswer.trim().length > 0;
      if (aHasAnswer !== bHasAnswer) return aHasAnswer ? -1 : 1;
      const aExLen = aExplanation.trim().length;
      const bExLen = bExplanation.trim().length;
      if (aExLen !== bExLen) return aExLen < bExLen ? -1 : 1;
      return 0;
    });
    const best = sorted[0] as {questionId: number; paperId: number};
    bestQuestionPerNorm.set(Number(norm), best.questionId);
    const sorted = typedEntries.sort((a, b) => {
      const aExplanation = a.explanation as string;
      const bExplanation = b.explanation as string;
      const aHasEx = aExplanation.trim().length > 0;
      const bHasEx = bExplanation.trim().length > 0;
      if (aHasEx !== bHasEx) return aHasEx ? -1 : 1;
      const aCorrectAnswer = a.correctAnswer as string;
      const bCorrectAnswer = b.correctAnswer as string;
      const aHasAnswer = aCorrectAnswer.trim().length > 0;
      const bHasAnswer = bCorrectAnswer.trim().length > 0;
      if (aHasAnswer !== bHasAnswer) return aHasAnswer ? -1 : 1;
      const aExLen = aExplanation.trim().length;
      const bExLen = bExplanation.trim().length;
      if (aExLen !== bExLen) return aExLen < bExLen ? -1 : 1;
      return 0;
    });
    const best = sorted[0] as {questionId: number; paperId: number};
    bestQuestionPerNorm.set(Number(norm), best.questionId);
    for (let i = 1; i < sorted.length; i++) {
      const q = sorted[i] as {questionId: number};
      questionsToRemap.push({ sourceQuestionId: q.questionId, targetQuestionId: best.questionId, newPaperId: best.paperId });
    }
  }

  console.log(`Normalized text groups: ${normTextMap.size}`);
  console.log(`Groups with duplicates: ${Object.values(normTextMap).filter(g => g.length > 1).length}`);
  console.log(`Questions to remap: ${questionsToRemap.length}`);

  // ============================================================
  // STEP 5: Dry-run output or Live execution
  // ============================================================
  if (DRY_RUN) {
    console.log("\n=== DRY-RUN SUMMARY ===\n");
    console.log("Paper count per canonical category:");
    for (const [slug, nameEn] of [["assistant-director-general","Assistant Director (General)"],["senior-officer-general","Senior Officer (General)"],["officer-general","Officer (General)"],["officer-cash","Officer (Cash)"],["bank","Bank"]]) {
      const catId = categoryIdMap.get(slug) || 0;
      let pc = 0;
      if (catId > 0) { const exams = await prisma.exam.findMany({ where: { categoryId: catId } }); for (const ex of exams) pc += await prisma.examPaper.count({ where: { examId: ex.id } }); }
      console.log(`  ${slug} (${nameEn}): ${pc} papers`);
    }
    console.log(`\nExams marked for deletion: ${examsToDelete.length}`);
    console.log(`Papers marked for deletion: ${papersToDelete.length}`);
    console.log(`Questions to remap: ${questionsToRemap.length}`);
    const bankCatId = categoryIdMap.get("bank");
    if (bankCatId) { const bankExams = await prisma.exam.findMany({ where: { categoryId: bankCatId } }); let bc = 0; for (const ex of bankExams) bc += await prisma.examPaper.count({ where: { examId: ex.id } }); console.log(`Bank folder: ${bc} papers (will NOT be modified)`); }
    console.log("\n--- DRY-RUN COMPLETE: No changes made ---\n");
    return;
  }

  // ============================================================
  // LIVE EXECUTION
  // ============================================================
  if (LIVE) {
    console.log("\n=== LIVE EXECUTION ===\n");

    // Step A: Remap question paper references
    console.log("\n--- Remapping question paper references ---");
    for (const upd of questionsToRemap) {
      await prisma.question.update({ where: { id: upd.sourceQuestionId }, data: { paperId: upd.newPaperId } });
    }
    console.log(`  Updated ${questionsToRemap.length} question paper references`);

    // Step B: Delete duplicate ExamPaper records
    console.log("\n--- Deleting duplicate ExamPaper records ---");
    for (const pid of papersToDelete) {
      const refs = await prisma.question.count({ where: { paperId: pid } });
      if (refs === 0) { await prisma.examPaper.delete({ where: { id: pid } }); console.log(`  ✓ Deleted paper ${pid}`); }
      else console.log(`  ⚠ Skipped paper ${pid}: ${refs} questions still reference it`);
    }

    // Step C: Delete duplicate Exam records
    console.log("\n--- Deleting duplicate Exam records ---");
    for (const eid of examsToDelete) {
      const paperRefs = await prisma.examPaper.count({ where: { examId: eid } });
      if (paperRefs === 0) { await prisma.exam.delete({ where: { id: eid } }); console.log(`  ✓ Deleted exam ${eid}`); }
      else console.log(`  ⚠ Skipped exam ${eid}: ${paperRefs} papers still reference it`);
    }

    // Step D: Update availableQuestions on canonical ExamPaper
    console.log("\n--- Updating availableQuestions ---");
    for (const [key, paperId] of canonicalPaperMap) {
      const questionCount = await prisma.question.count({ where: { paperId: paperId } });
      await prisma.examPaper.update({ where: { id: paperId }, data: { availableQuestions: questionCount } });
      console.log(`  Updated paper ${paperId}: availableQuestions = ${questionCount}`);
    }

    // Step E: Delete empty non-canonical categories
    console.log("\n--- Deleting empty non-canonical categories ---");
    const canonicalSlugs = new Set(canonicalCategories.map(([s]) => s));
    const categoriesToDelete: number[] = [];
    const finalCategoriesBefore = await prisma.examCategory.findMany({ where: { ecosystemId: ecosystem.id } });
    for (const cat of finalCategoriesBefore) {
      if (canonicalSlugs.has(cat.slug)) continue;
      const exams = await prisma.exam.findMany({ where: { categoryId: cat.id } });
      const paperCount = await prisma.examPaper.count({ where: { examId: { in: exams.map(e => e.id) } } });
      if (exams.length === 0 && paperCount === 0) { categoriesToDelete.push(cat.id); console.log(`  → Will delete empty non-canonical category: ${cat.slug}`); }
    }
    if (categoriesToDelete.length > 0 && LIVE) { for (const cid of categoriesToDelete) { await prisma.examCategory.delete({ where: { id: cid } }); console.log(`  ✓ Deleted non-canonical category id=${cid}`); } }
    else if (categoriesToDelete.length > 0 && !LIVE) console.log(`  (would delete ${categoriesToDelete.length} empty non-canonical categories)`);

    // Re-fetch categories after deletion
    const finalCategories = await prisma.examCategory.findMany({ where: { ecosystemId: ecosystem.id }, orderBy: { slug: "asc" } });
    console.log(`\nCategories after consolidation: ${finalCategories.length}`);

    // ============================================================
    // Final Verification
    // ============================================================
    console.log("\n=== FINAL VERIFICATION ===\n");

    // 1. 5 ExamCategories
    console.log("1. ExamCategory count under BANGLADESH_BANK:");
    console.log(`   ${finalCategories.length} categories ${finalCategories.length === 5 ? '✓' : '✗'} (expected 5)\n`);

    // 2. Per-category details
    const postSlugs = ['assistant-director-general', 'senior-officer-general', 'officer-general', 'officer-cash'];
    console.log("2. Per-category details for 4 post folders:");
    for (const slug of postSlugs) {
      const cat = finalCategories.find(c => c.slug === slug);
      if(!cat) { console.log('   ' + slug + ': not found'); continue; }
      const catId = cat.id;
      const exams = await prisma.exam.findMany({ where: { categoryId: catId }, include: { category: true } });
      const examCount = exams.length;
      let paperCount = 0;
      const paperIds = new Set<number>();
      for (const ex of exams) { const papers = await prisma.examPaper.findMany({ where: { examId: ex.id } }); for (const pap of papers) { paperCount++; paperIds.add(pap.id); } }
      let questionCount = 0;
      for (const pid of paperIds) questionCount += await prisma.question.count({ where: { paperId: pid, ecosystemId: ecosystem.id } });
      const postExams = await prisma.exam.findMany({ where: { categoryId: catId } });
      const yearMap: Record<string, number> = {};
      for (const ex of postExams) { if(ex.year === null) continue; const key = String(ex.categoryId) + '-' + String(ex.year); yearMap[key] = (yearMap[key] || 0) + 1; }
      const dupYears = Object.values<number>(yearMap).filter(v => v > 1).length;
      console.log('   ' + slug + ': examCount=' + examCount + ', paperCount=' + paperCount + ', questionCount=' + questionCount + ', duplicateYearGroups=' + dupYears + ' ' + (dupYears === 0 ? '✓' : '✗'));
    }

    // 3. Question quality
    const totalQ = await prisma.question.count({ where: { ecosystemId: ecosystem.id } });
    const allQs = await prisma.question.findMany({ where: { ecosystemId: ecosystem.id } });
    let withEx = 0, withAns = 0;
    for (const q of allQs) { if(q.explanation && q.explanation.trim()) withEx++; if(q.correctAnswer && q.correctAnswer.trim()) withAns++; }
    console.log('\n3. Question quality:');
    console.log('   Total questions: ' + totalQ);
    console.log('   With non-empty explanation: ' + withEx + ' (' + (withEx/totalQ*100).toFixed(1) + '%)');
    console.log('   With valid correctAnswer: ' + withAns + ' (' + (withAns/totalQ*100).toFixed(1) + '%)');
    console.log('   ' + (withEx === totalQ ? '✓ All questions have explanation' : '✗ Some missing') + ' ' + (withAns === totalQ ? '✓ All questions have correctAnswer' : '✗ Some missing') + '\n');

    const allPass = finalCategories.length === 5;
    console.log(`${allPass ? "✓" : "⚠"} CONSOLIDATION ${allPass ? "SUCCESSFUL" : "PARTIAL"}\n`);
    await prisma.$disconnect();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });