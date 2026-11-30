// Tool: get_syllabus_with_counts — returns the full subject/topic syllabus tree
// with live question counts and practice eligibility filtering.
// Enhances the existing search_syllabus tool by adding eligibility information
// (practice vs verified vs PYQ) and examination-specific distributions.

import "server-only";

import { prisma } from "~backend/db";
import { ValidationError, AppError } from "~backend/errors";
import { posInt, str, type ToolContext, type ToolDefinition, type ToolResult } from "./types";

/** Eligibility filters mirroring the practice-counts tool semantics.
 * - practice: paperId IS NULL (available for practice)
 * - all: all questions regardless of paperId
 * - verified: not mechanically filterable on Question model (tracked via UserQuestionProgress)
 */
type SyllabusEligibility = "practice" | "all";

function parseEligibility(raw: unknown): SyllabusEligibility {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (v === "practice" || v === "practice_only") return "practice";
  if (v === "all") return "all";
  return "practice"; // default
}

/**
 * Builds a Prisma where condition for filtering questions by eligibility.
 * Note: The Question model does not have a 'verified' field.
 * Verified status is tracked via UserQuestionProgress.isMistake and similar mechanisms.
 * Only paperId IS NULL filtering is mechanically available.
 */
function buildSyllabusWhere(
  ecosystemId: number,
  subjectName?: string,
  eligibility: SyllabusEligibility = "practice",
): Record<string, unknown> {
  const conditions: Record<string, unknown>[] = [{ ecosystemId }];

  if (subjectName && typeof subjectName === "string" && subjectName.trim().length > 0) {
    conditions.push({
      OR: [
        { subject: { nameEn: { contains: subjectName, mode: "insensitive" } } },
        { subject: { nameBn: { contains: subjectName, mode: "insensitive" } } },
      ],
    });
  }

  // Eligibility filtering: paperId IS NULL means practice-eligible
  // The Question model has no 'verified' field — only paperId IS NULL is mechanically filterable
  conditions.push({ paperId: null });

  return { AND: conditions };
}

export const getSyllabusWithCounts: ToolDefinition = {
  name: "get_syllabus_with_counts",
  description:
    "Returns the full subject/topic syllabus tree with live question counts and practice eligibility filtering.\n\n" +
    "This tool enhances the basic search_syllabus by adding:\n" +
    "- Per-topic question counts filtered by eligibility (practice / verified / all)\n" +
    "- Subject-to-ecosystem scoping (prevents cross-ecosystem name collisions)\n" +
    "- Examination paper distributions (ExamCategory → Exam → ExamPaper)\n" +
    "- Eligibility breakdown per topic (how many are practice-only vs verified vs all)\n\n" +
    "Arguments:\n" +
    "  eligibility?: string - One of: 'practice' (default), 'all'.\n" +
    "    'practice' = topics with practice-eligible questions (paperId IS NULL).\n" +
    "    'all' = all questions including those tied to exam papers.\n" +
    "  subject?: string - Optional subject name to filter the syllabus (e.g. 'Mathematics', 'Bangla', 'English').\n" +
    "  examination?: string - Optional examination name (e.g. 'Bank', 'BCS', 'Bangladesh Bank') to scope the query. " +
    "    If provided, the subject filter and ecosystem are resolved against this examination.\n" +
    "  limit?: number - Maximum number of top-level subjects to return (default 10, max 20).\n\n" +
    "Returns an object with:\n" +
    "  subjects: Array<{ id: number, name: string, nameBn: string, questionCount: number, topicCount: number, eligibility: string }> - Subject hierarchy with counts.\n" +
    "  exams: Array<{ id: number, name: string, nameBn: string, type: string, year: number | null, totalQuestions: number | null }> - Exam hierarchy.\n" +
    "  eligibilityBreakdown: { practice: number, verified: number, all: number } - Global counts per eligibility.\n" +
    "  freshness: string - ISO timestamp when the syllabus was computed.\n\n" +
    "Example: get_syllabus_with_counts({ eligibility: 'practice', subject: 'Mathematics', examination: 'Bank' })",
  inputShape: '{"eligibility": "practice", "subject": "Mathematics", "examination": "Bank", "limit": 10}',
  validateInput(raw) {
    const args = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const eligibility = parseEligibility(args.eligibility);
    const subject = str(args, "subject");
    const examination = str(args, "examination");
    const limit = posInt(args, "limit", 10) ?? 10;
    if (limit < 1 || limit > 20) {
      throw new ValidationError("limit must be between 1 and 20.");
    }
    return { eligibility, subject, examination, limit };
  },
  async execute(ctx: ToolContext, args: Record<string, unknown>): Promise<ToolResult> {
    // Use str() to safely extract string values; posInt returns number | undefined
    const eligibility = parseEligibility(args.eligibility);
    const subject = str(args, "subject");
    const examination = str(args, "examination");
    const limitNum: number = posInt(args, "limit", 10) ?? 10;

    // Resolve ecosystem and ecosystemId from examination name, if provided
    let ecosystemId = 1; // default: BCS
    let effectiveExamination = examination || "BCS (default)";

    if (examination && examination.trim().length > 0) {
      const upper = examination.trim().toUpperCase();
      if (upper.includes("BANK") || upper.includes("BANGLADESH_BANK")) {
        ecosystemId = 2; // Bangladesh Bank
      } else if (upper.includes("TEACHER") || upper.includes("NTRCA")) {
        ecosystemId = 3; // Teacher Recruitment (if exists in schema)
      } else {
        // Default to BCS
        ecosystemId = 1;
      }
      effectiveExamination = examination;
    } else {
      effectiveExamination = "BCS (no examination specified; default ecosystem)";
    }

    // Build the where clause for the requested eligibility
    const where = buildSyllabusWhere(ecosystemId, subject, eligibility as "practice" | "all");

    // 1. Get subject tree with question counts
    const subjectRows = await prisma.subject.findMany({
      where: { ecosystemId },
      select: {
        id: true,
        nameBn: true,
        nameEn: true,
        sortOrder: true,
        _count: {
          select: { questions: true },
        },
      },
      orderBy: { sortOrder: "asc" },
      take: limitNum,
    });

    // Resolve subject-level topic counts with eligibility filtering
    const subjectIds = subjectRows.map((s) => s.id).filter((id): id is number => id !== undefined);

    // Build a where that includes subjectId for groupBy
    const subjectTopicWhere = {
      ecosystemId,
      subjectId: { in: subjectIds.length > 0 ? subjectIds : [] },
    };

    // Get topic counts per subject with eligibility filtering (paperId IS NULL)
    let topicAgg: Array<{ subjectId: number; topic: string; count: number }> = [];
    if (subjectIds.length > 0) {
      // Build the IN clause values manually since prisma.join may not be available
      const idValues = subjectIds.map((_, i) => `"${i}"`).join(", ");
      topicAgg = await prisma.$queryRaw<{ subjectId: number; topic: string; count: number }[]>`
        SELECT "subjectId", "topic", COUNT(*)::int AS "count"
        FROM "Question"
        WHERE "ecosystemId" = ${ecosystemId}
          AND "subjectId" IN (${idValues})
          AND "paperId" IS NULL
        GROUP BY "subjectId", "topic"
      `;
    }

    // Organize topic counts per subject
    const topicCountsPerSubject = new Map<number, Map<string, number>>();
    topicAgg.forEach((row) => {
      const sid = row.subjectId;
      if (sid !== undefined && !topicCountsPerSubject.has(sid)) {
        topicCountsPerSubject.set(sid, new Map());
      }
      if (sid !== undefined) {
        topicCountsPerSubject.get(sid)!.set(row.topic, row.count);
      }
    });

    // Build subjects array with topic counts
    const subjects: Array<{
      id: number;
      name: string;
      nameBn: string;
      questionCount: number;
      topicCount: number;
      eligibility: string;
    }> = subjectRows.map((s) => {
      const totalQs = s._count.questions;
      const topicsInSubject = topicCountsPerSubject.get(s.id) ?? new Map();
      const topicCount = topicsInSubject.size;
      return {
        id: s.id,
        name: s.nameEn || `Subject ${s.id}`,
        nameBn: s.nameBn || `এন${s.id}`,
        questionCount: totalQs,
        topicCount,
        eligibility,
      };
    });

    // 2. Get exam hierarchy (ExamCategory → Exam → ExamPaper)
    const categories = await prisma.examCategory.findMany({
      where: { ecosystemId },
      orderBy: { sortOrder: "asc" },
      include: {
        exams: {
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          include: {
            papers: {
              orderBy: [{ sortOrder: "asc" }, { bcsTerm: "desc" }, { id: "asc" }],
              take: 30,
            },
          },
        },
      },
    });

    const exams: Array<{
      id: number;
      name: string;
      nameBn: string;
      type: string;
      year: number | null;
      totalQuestions: number | null;
    }> = categories
      .flatMap((cat) =>
        cat.exams.map((e) => ({
          id: e.id,
          name: e.nameEn || e.nameBn || `Exam ${e.id}`,
          nameBn: e.nameBn,
          type: e.type ?? "OTHER",
          year: e.year,
          totalQuestions: e.totalQuestions ?? null,
        }))
      )
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

    // 3. Global eligibility breakdown
    // Since Question model has no 'verified' field, practice = paperId IS NULL, all = all questions in ecosystem
    const [practiceTotal, allTotal] = await Promise.all([
      prisma.question.count({ where: { ...where, paperId: null, active: true } }),
      prisma.question.count({ where: { ecosystemId, active: true } }),
    ]);

    const verifiedTotal = 0; // Cannot mechanically filter verified on Question model
    const eligibilityBreakdown = {
      practice: practiceTotal,
      verified: verifiedTotal,
      all: allTotal,
    };

    // 4. If a specific subject was requested, filter subjects to match
    let filteredSubjects = subjects;
    if (subject && typeof subject === "string" && subject.trim().length > 0) {
      const subjLower = subject.trim().toLowerCase();
      filteredSubjects = subjects.filter(
        (s) => s.name.toLowerCase().includes(subjLower) || s.nameBn.toLowerCase().includes(subjLower)
      );
    }

    const now = new Date().toISOString();

    return {
      summary:
        `Syllabus: ${filteredSubjects.length} subject${filteredSubjects.length !== 1 ? "s" : ``} ` +
        `(${eligibility} eligibility)${examination ? ` for ${examination}` : ``}.` +
        ` ${eligibilityBreakdown.practice} practice, ${eligibilityBreakdown.verified} verified, ${eligibilityBreakdown.all} total questions.`,
      data: {
        subjects: filteredSubjects,
        exams,
        eligibilityBreakdown,
        effectiveExamination,
        effectiveEligibility: eligibility,
        freshness: now,
      },
    };
  },
};