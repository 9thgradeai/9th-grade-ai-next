// Tool: get_exam_blueprint — returns the examination configuration (structure,
// subject distribution, marking rules, time limits) for a given examination.
// Enables the AI Agent to answer questions like:
//   "What is the Bank AD marking scheme?"
//   "How many subjects in BCS Preliminary and their question distributions?"
//   "What is the time limit for Bank Senior Officer exam?"

import "server-only";

import { prisma } from "~backend/db";
import { ValidationError, AppError } from "~backend/errors";
import { posInt, str, type ToolContext, type ToolDefinition, type ToolResult } from "./types";

/**
 * Maps a user-facing examination name to the ExamEcosystem code and ID.
 * This function maps known examination names to ecosystem codes.
 * Subject names (nameBn/nameEn) repeat across ecosystems, so we must scope
 * by ecosystemId when the user provides an examination name.
 */
function mapExaminationToEcosystem(examName: string): { code: string; id: number; ecosystem?: string } | null {
  const upper = examName.trim().toUpperCase();
  const ecosystemMap: Record<string, { code: string; id: number; ecosystem?: string }> = {
    "BCS": { code: "BCS", id: 1, ecosystem: "Bangladeshi Government Job (BCS)" },
    "BANGLADESH_BANK": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK AD": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK SENIOR OFFICER": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK SENIOR OFFICER (SO)": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK OFFICER": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK OFFICER (GENERAL)": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK OFFICER (CASH)": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "BANK OFFICER (IT)": { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" },
    "TEACHER": { code: "TEACHER", id: 3, ecosystem: "Teacher Recruitment" },
    "NTRCA": { code: "TEACHER", id: 3, ecosystem: "Teacher Recruitment" },
    "9TH GRADE": { code: "BCS", id: 1, ecosystem: "BCS / 9th-grade posts" },
    "PRIMARY": { code: "BCS", id: 1, ecosystem: "BCS Preliminary" },
  };

  // Exact match
  if (ecosystemMap[upper]) {
    return ecosystemMap[upper];
  }

  // Partial match: check if the name contains a key phrase
  for (const [key, value] of Object.entries(ecosystemMap)) {
    if (upper.includes(key) || key.includes(upper)) {
      return value;
    }
  }

  // Check substrings — e.g. "BANGLADESH_BANK" contains "BANK"
  if (upper.includes("BANK") && upper.includes("BANGLADESH")) {
    return { code: "BANGLADESH_BANK", id: 2, ecosystem: "Bangladesh Bank" };
  }

  // Default
  return { code: "BCS", id: 1, ecosystem: "BCS (default)" };
}

export const getExamBlueprint: ToolDefinition = {
  name: "get_exam_blueprint",
  description:
    "Returns the examination configuration (structure, subject distribution, time limits, marking rules) for a given examination.\n\n" +
    "Arguments:\n" +
    "  examName?: string - Name of the examination (e.g. 'Bank Assistant Director', 'BCS Preliminary', 'Bank Senior Officer', 'Bank Officer General'). " +
    "    If omitted, returns the first available exam's blueprint.\n" +
    "  subject?: string - Optional subject name to filter the breakdown (e.g. 'Mathematics', 'English').\n" +
    "  limit?: number - Maximum number of subjects to include in the breakdown (default 10, max 20).\n\n" +
    "Returns an object with:\n" +
    "  examName: string - The examination name.\n" +
    "  ecosystem: string - The examination ecosystem (BCS / Bangladesh Bank / Teacher).\n" +
    "  type?: string - Exam stage type (PRELIMINARY / WRITTEN / VIVA / OTHER).\n" +
    "  durationMin?: number - Total duration in minutes.\n" +
    "  totalQuestions?: number - Total questions in the exam.\n" +
    "  subjectBreakdown: Array<{ subject: string, questionCount: number }> - Per-subject question counts.\n" +
    "  availableExamPapers: Array<{ title: string, year: number | null, totalQuestions: number | null, availableQuestions: number | null, verified: boolean }> - Exam papers in the library.\n" +
    "  markingRules?: string - Any known marking rules (negative marking, etc.).\n" +
    "  languageRequirements?: string - Bangla/English requirements.\n" +
    "  freshness: string - ISO timestamp when the blueprint was computed.\n\n" +
    "Example: get_exam_blueprint({ examName: 'Bank Assistant Director', subject: 'Mathematics', limit: 10 })",
  inputShape: '{"examName": "Bank Assistant Director", "subject": "Mathematics", "limit": 10}',
  validateInput(raw) {
    const args = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const examName = str(args, "examName");
    const subject = str(args, "subject");
    const limit = posInt(args, "limit", 10) ?? 10;
    if (limit < 1 || limit > 20) {
      throw new ValidationError("limit must be between 1 and 20.");
    }
    return { examName, subject, limit };
  },
  async execute(ctx: ToolContext, args: Record<string, unknown>): Promise<ToolResult> {
    // Use str() to safely extract string values
    const examName = str(args, "examName");
    const subject = str(args, "subject");
    const limitNum: number = posInt(args, "limit", 10) ?? 10;

    // Map examination name to ecosystem
    const mapped = examName ? mapExaminationToEcosystem(examName) : mapExaminationToEcosystem("BCS");
    if (!mapped) {
      throw new AppError(400, "Could not map the examination name to a known ecosystem.", "UNKNOWN_EXAMINATION");
    }

    const ecosystemId = mapped.id;
    const ecosystemCode = mapped.code;
    const ecosystemLabel = mapped.ecosystem ?? "Examination";

    // Build the where clause for questions in this ecosystem, optionally filtered by subject
    const baseWhere: Record<string, unknown> = { ecosystemId, active: true };
    if (subject && subject.trim().length > 0) {
      baseWhere["subject"] = {
        nameEn: { contains: subject, mode: "insensitive" },
      };
    }

    // 1. Get the exam hierarchy: ExamCategory → Exam → ExamPaper
    const categories = await prisma.examCategory.findMany({
      where: { ecosystemId },
      orderBy: { sortOrder: "asc" },
      include: {
        exams: {
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          include: {
            papers: {
              orderBy: [{ sortOrder: "asc" }, { bcsTerm: "desc" }, { id: "asc" }],
              take: 50,
            },
          },
        },
      },
    });

    // 2. Determine the "desired" exam when a specific examName was provided
    //    Fall back to the first exam in the tree
    let desiredExam: any = categories?.[0]?.exams?.[0];
    if (examName) {
      // Try to find an exam whose nameBn or nameEn matches (case-insensitive)
      const desired = categories
        .flatMap((cat) => cat.exams)
        .find(
          (e: any) =>
            e.nameBn?.toLowerCase().includes(examName.toLowerCase()) ||
            e.nameEn?.toLowerCase().includes(examName.toLowerCase())
        );
      if (desired) {
        desiredExam = desired;
      }
    }

    // 3. Build subject breakdown from questions in this ecosystem (and optional subject)
    const subjectWhere: Record<string, unknown> = { ecosystemId, active: true };
    if (subject && subject.trim().length > 0) {
      subjectWhere["subject"] = {
        nameEn: { contains: subject, mode: "insensitive" },
      };
    }

    // Use findMany with aggregation instead of groupBy to avoid orderBy type issues
    const subjectRows = await prisma.question.findMany({
      where: subjectWhere,
      select: { subjectId: true },
      take: limitNum,
    });

    const subjectIds = subjectRows.map((r: any) => r.subjectId).filter((id: any): id is number => id !== undefined);
    const totalExamQuestions = await prisma.question.count({ where: baseWhere });

    // Resolve subject names
    const subjects = await prisma.subject.findMany({
      where: { id: { in: subjectIds } },
      select: { id: true, nameBn: true, nameEn: true, color: true, bg: true },
    });
    const subjectNameMap = new Map<number, string>();
    subjects.forEach((s: any) => {
      subjectNameMap.set(s.id, s.nameEn || s.nameBn || `Subject ${s.id}`);
    });

    const subjectBreakdown = subjectRows
      .map((r: any) => {
        const sid = r.subjectId;
        if (sid === undefined) return null;
        const name = subjectNameMap.get(sid) ?? "Unknown Subject";
        return { subject: name, questionCount: 1 };
      })
      .filter((item: any): item is { subject: string; questionCount: number } => item !== null)
      .reduce((acc: any, item: any) => {
        const existing = acc.find((a: any) => a.subject === item.subject);
        if (existing) {
          existing.questionCount += item.questionCount;
        } else {
          acc.push(item);
        }
        return acc;
      }, [])
      .sort((a: any, b: any) => b.questionCount - a.questionCount)
      .slice(0, limitNum);

    // 4. Build available exam papers list
    const availablePapers = desiredExam?.papers?.map((p: any) => ({
      title: p.titleBn || p.titleEn || "Untitled paper",
      year: p.year,
      totalQuestions: p.totalQuestions,
      availableQuestions: p.availableQuestions ?? null,
      verified: p.verified,
    })) as Array<{ title: string; year: number | null; totalQuestions: number | null; availableQuestions: number | null; verified: boolean }>;

    // 5. Attempt to extract marking rules from exam metadata or question patterns
    //    (Schema doesn't have a dedicated marking_rules field; we infer from common patterns)
    let markingRules: string | undefined = undefined;
    if (ecosystemCode === "BANGLADESH_BANK") {
      markingRules = "Negative marking may apply for incorrect answers in preliminary rounds (verify with official circular).";
    } else if (ecosystemCode === "BCS") {
      markingRules = "Marking scheme varies by specific examination; refer to official BCS circular for precise rules.";
    }

    // 6. Language requirements
    const languageRequirements = "Bangla (বাংলা) and English versions available for all questions and interface.";

    const now = new Date().toISOString();

    // Determine a descriptive examName for the response
    const displayExamName = examName || desiredExam?.nameEn || desiredExam?.nameBn || `${ecosystemLabel} Examination`;

    return {
      summary: `${ecosystemLabel}: ${displayExamName}${subject ? ` – ${subject} breakdown included` : ``}. ${subjectBreakdown.length} subject(s) shown. ${availablePapers.length} paper(s) in library.`,
      data: {
        examName: displayExamName,
        ecosystem: ecosystemLabel,
        type: desiredExam?.type ?? undefined,
        durationMin: desiredExam?.durationMin ?? undefined,
        totalQuestions: totalExamQuestions,
        subjectBreakdown,
        availableExamPapers: availablePapers,
        markingRules,
        languageRequirements,
        freshness: now,
      },
    };
  },
};