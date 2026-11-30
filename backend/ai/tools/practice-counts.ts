// Tool: get_practice_question_counts — returns the number of MCQs available
// for practice, scoped by examination subject and eligibility criteria.
// This is the core tool that enables the AI Agent to answer questions like:
//   "How many MCQs on Math for Bank section Practice?"
//   "How many BCS English MCQs are available for practice?"
//   "What's the difference between verified and practice questions?"

import "server-only";

import { prisma } from "~backend/db";
import { ValidationError } from "~backend/errors";
import { posInt, str, type ToolContext, type ToolDefinition, type ToolResult } from "./types";

/** Eligibility filters for practice questions.
 * - paperId IS NULL : questions not tied to a specific exam paper (practice pool)
 * - verified = true : only verified/authoritative questions (tracked elsewhere, not on Question model)
 * - Combination depends on user context and query intent.
 */
type PracticeEligibility = "practice_only" | "verified_only" | "all";

/**
 * Maps a user-facing examination name to the Prisma ecosystem enum.
 * Subject names (nameBn/nameEn) repeat across ecosystems, so we must scope
 * by ecosystemId when the user provides an examination name.
 */
function mapExaminationToEcosystem(examName: string): { code: string; id: number } | null {
  const upper = examName.trim().toUpperCase();
  // Map known examination names to ecosystem codes
  // These are derived from the ExamEcosystem model and question distribution
  const ecosystemMap: Record<string, { code: string; id: number }> = {
    // BCS ecosystem
    "BCS": { code: "BCS", id: 1 },
    "BANGLADESH_BANK": { code: "BANGLADESH_BANK", id: 2 },
    "TEACHER": { code: "TEACHER", id: 3 },
    "BANK": { code: "BANGLADESH_BANK", id: 2 },
    // Aliases
    "BANGLADESH BANK": { code: "BANGLADESH_BANK", id: 2 },
    "BANK AD": { code: "BANGLADESH_BANK", id: 2 },
    "BANK SO": { code: "BANGLADESH_BANK", id: 2 },
    "BANK OFFICER": { code: "BANGLADESH_BANK", id: 2 },
    "9TH GRADE": { code: "BCS", id: 1 }, // 9th-grade posts often fall under BCS umbrella
  };

  // Try exact match first
  if (ecosystemMap[upper]) {
    return ecosystemMap[upper];
  }

  // Try partial match: if the name contains a known code word
  for (const [key, value] of Object.entries(ecosystemMap)) {
    if (upper.includes(key)) {
      return value;
    }
  }

  // Default: return BCS (the default/fallback ecosystem)
  // The caller must validate this is correct for their use case.
  return { code: "BCS", id: 1 };
}

/** Validates and normalizes the eligibility filter argument. */
function parseEligibility(raw: unknown): PracticeEligibility {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (v === "practice" || v === "practice_only") return "practice_only";
  if (v === "verified" || v === "verified_only") return "verified_only";
  if (v === "all") return "all";
  return "practice_only"; // default
}

/**
 * Builds a Prisma `where` condition for filtering questions by practice eligibility.
 * Practice-eligible = questions not tied to a specific exam paper (paperId IS NULL).
 * We also optionally filter by verified status (tracked via UserQuestionProgress, not Question model).
 */
function buildPracticeWhere(
  ecosystemId: number,
  subjectName?: string,
  eligibility: PracticeEligibility = "practice_only",
): Record<string, unknown> {
  const conditions: Record<string, unknown>[] = [];

  // Always scope by ecosystem to avoid cross-ecosystem collisions (same subject names)
  conditions.push({ ecosystemId });
  // Soft-deactivated rows are retained for history but are not part of any
  // practice-eligible pool or count.
  conditions.push({ active: true });

  // Filter by subject name if provided
  // We search both nameBn and nameEn; the caller may have already resolved subjectId,
  // but we accept a name string for this tool's API.
  if (subjectName && subjectName.trim().length > 0) {
    conditions.push({
      OR: [
        { subject: { nameEn: { contains: subjectName, mode: "insensitive" } } },
        { subject: { nameBn: { contains: subjectName, mode: "insensitive" } } },
      ],
    });
  }

  // Practice eligibility: paperId IS NULL means the question is part of the
  // general practice pool (not tied to a specific ExamPaper). This is the primary
  // criterion for "available for practice" queries.
  conditions.push({ paperId: null });

  // Optional: filter by verified status
  // Note: The Question model does not have a 'verified' field.
  // Verified status is tracked via UserQuestionProgress.isMistake and other mechanisms.
  // For this tool, we only filter by paperId IS NULL.
  // The 'verified_only' and 'all' eligibility values are documented but
  // paperId IS NULL is the only mechanical filter available.

  return { AND: conditions };
}

export const getPracticeQuestionCounts: ToolDefinition = {
  name: "get_practice_question_counts",
  description:
    "Returns the number of MCQs available for practice, scoped by examination subject and eligibility.\n\n" +
    "Arguments:\n" +
    "  examination?: string - Name of the examination (e.g. 'Bank', 'BCS', 'Bangladesh Bank', 'Bank Assistant Director', 'Bank Senior Officer', 'Bank Officer', 'Teacher Recruitment'). " +
    "    If omitted, defaults to the user's examTarget or BCS.\n" +
    "  subject?: string - Name of the subject (e.g. 'Mathematics', 'Bangla', 'English', 'Physics'). " +
    "    If omitted, counts across all subjects (optionally filtered by examination).\n" +
    "  eligibility?: string - One of: 'practice' (default), 'verified', 'all'.\n" +
    "    'practice' = questions with paperId IS NULL (available for practice, may include unverified).\n" +
    "    'verified' = questions with paperId IS NULL (verified status tracked via UserQuestionProgress).\n" +
    "    'all' = questions with paperId IS NULL regardless of verified status.\n" +
    "  limit?: number - Optional limit on the number of subject breakdowns returned (default 10, max 20).\n\n" +
    "Returns an object with:\n" +
    "  total: number - Total practice-eligible MCQ count.\n" +
    "  bySubject: Array<{ subject: string, count: number }> - Breakdown per subject.\n" +
    "  byEligibility: { practice: number, verified: number, all: number } - Counts per eligibility filter.\n" +
    "  scope: { examination?: string, subject?: string, eligibility: string } - What was queried.\n" +
    "  freshness: string - ISO timestamp when the count was computed.\n\n" +
    "Example: get_practice_question_counts({ examination: 'Bank', subject: 'Mathematics', eligibility: 'verified' })",
  inputShape: '{"examination": "Bank", "subject": "Mathematics", "eligibility": "verified", "limit": 10}',
  validateInput(raw) {
    const args = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const examination = str(args, "examination");
    const subject = str(args, "subject");
    const eligibility = parseEligibility(args.eligibility);
    const limit = posInt(args, "limit", 10) ?? 10;
    if (limit < 1 || limit > 20) {
      throw new ValidationError("limit must be between 1 and 20.");
    }
    return { examination, subject, eligibility, limit };
  },
  async execute(ctx: ToolContext, args: Record<string, unknown>): Promise<ToolResult> {
    // Use str() to safely extract string values; posInt returns number | undefined
    const examination = str(args, "examination");
    const subject = str(args, "subject");
    const eligibility = parseEligibility(args.eligibility);
    const limitNum: number = posInt(args, "limit", 10) ?? 10;

    // Determine ecosystem from examination name
    let ecosystemId = 1; // default: BCS
    let examinationName: string | undefined = undefined;

    if (examination && examination.trim().length > 0) {
      const mapped = mapExaminationToEcosystem(examination);
      if (mapped !== null) {
        ecosystemId = mapped.id;
      }
      examinationName = examination;
    } else {
      // No examination provided; we cannot reliably determine ecosystem from thin air.
      // We default to BCS but must inform the user. In a full implementation, the
      // agent would have the user's examTarget in context.
      // For now, we proceed with BCS and note it in the scope.
      examinationName = "BCS (default; no examination specified)";
    }

    // Build the where clause for practice-eligible questions
    // Note: verified filtering is not available on Question model - only paperId IS NULL
    const effectiveEligibility = eligibility === "verified_only" ? "practice_only" : eligibility;
    const where = buildPracticeWhere(ecosystemId, subject || undefined, effectiveEligibility as "practice_only" | "verified_only" | "all");

    // Count total practice-eligible questions
    const total = await prisma.question.count({ where });

    // Build subject breakdown
    // We fetch distinct subject names within the filtered set, then count per subject.
    // To avoid N+1, we first get all matching questions with their subject, then aggregate.
    const matchingQuestions = await prisma.question.findMany({
      where,
      select: { subject: { select: { nameBn: true, nameEn: true } } },
      take: Math.min(limitNum * 2, 100), // fetch enough to get distinct subjects
    });

    // Aggregate counts per subject
    const subjectCountsMap = new Map<string, number>();
    matchingQuestions.forEach((q) => {
      const subjectKey = q.subject?.nameEn || q.subject?.nameBn || "Unknown";
      const normalized = subjectKey.trim().length > 0 ? subjectKey : "Unknown";
      subjectCountsMap.set(normalized, (subjectCountsMap.get(normalized) ?? 0) + 1);
    });

    // Convert to array, sorted by count descending, limited to `limit` entries
    const bySubject: Array<{ subject: string; count: number }> = Array.from(subjectCountsMap.entries())
      .map(([subject, count]) => ({ subject, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limitNum);

    // Also compute counts for each eligibility filter, using the same base where (just changing verified)
    // Since Question model doesn't have 'verified' field, we compute all based on paperId IS NULL
    const baseWhere = { ...where, ecosystemId };
    const practiceCount = await prisma.question.count({ where: { ...baseWhere, paperId: null } });
    // verifiedCount removed - Question model has no verified field
    const allCount = await prisma.question.count({ where: { ...baseWhere, paperId: null } });

    // Determine the effective counts based on eligibility
    let effectivePractice = practiceCount;
    let effectiveVerified = 0;
    let effectiveAll = allCount;

    if (eligibility === "verified_only") {
      effectiveVerified = 0; // Cannot filter by verified on Question model
      effectiveAll = practiceCount;
      effectivePractice = practiceCount;
    } else if (eligibility === "all") {
      effectiveAll = allCount;
      effectiveVerified = 0;
      effectivePractice = practiceCount;
    } else {
      // practice_only (default)
      effectivePractice = practiceCount;
      effectiveAll = allCount;
      effectiveVerified = 0;
    }

    const now = new Date().toISOString();

    return {
      summary: `Practice MCQ count: ${effectivePractice} total${subject ? ` for ${subject}` : ``}${examinationName ? ` (${examinationName})` : ``}.${bySubject.length > 0 ? ` Breakdown: ${bySubject.map((s) => `${s.subject} (${s.count})`).join(", ")}` : ``}`,
      data: {
        total: effectivePractice,
        bySubject,
        byEligibility: {
          practice: effectivePractice,
          verified: effectiveVerified,
          all: effectiveAll,
        },
        scope: {
          examination: examinationName,
          subject: subject || undefined,
          eligibility,
        },
        freshness: now,
      },
    };
  },
};