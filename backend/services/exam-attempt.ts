import "server-only";

import { createHash, randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import type { MistakeErrorType } from "@prisma/client";
import { prisma } from "~backend/db";
import { AppError, InternalServerError } from "~backend/errors";
import { log } from "~backend/infrastructure/observability/logger";
import { recomputeAndAward } from "~backend/repositories/progress.repository";
import { emit } from "~backend/events/bus";
import type { AttemptFact } from "~backend/events/types";
import { classifyErrorType } from "./error-classifier";
import { recordQuestionAttempts } from "./question-progress";
import { POINTS_PER_CORRECT } from "./exam-submission";
import { shuffleWithSeed } from "./exam";
import { getBanglaSubjects } from "./bangla-union";
import { resolveEcosystemId } from "./ecosystem";
import { normalizeFieldForDisplay } from "./math";
import {
  subjectDisplayName,
  topicDisplayName,
  subtopicDisplayName,
} from "~backend/taxonomy/canonical";

const SUBMIT_DEADLINE_GRACE_MS = 15_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PracticeExamMode = "quick" | "custom" | "official";
/** Presentation mode chosen at creation: one-by-one ("stepped") or scroll-through ("scroll"). */
export type ExamViewMode = "stepped" | "scroll";
export type NegativeMarkOption = 0 | 0.25 | 0.5;

export type MarkingScheme = {
  positiveMarks: number;
  negativeMarks: NegativeMarkOption;
};

export type ActiveExamQuestionDTO = {
  id: number;
  subjectId: number;
  subject: string;
  subjectEn: string;
  subjectBn: string;
  topic: string;
  topicEn: string;
  topicBn: string;
  subtopic: string;
  subtopicEn: string;
  subtopicBn: string;
  question: string;
  options: string[];
  difficulty: "EASY" | "MEDIUM" | "HARD";
  questionType: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "STATEMENT_COMBINATION" | "SCENARIO_BASED";
  statements: string[];
  media: { kind: string; url: string; alt?: string }[];
  sourceExam: string;
  year: number | null;
};

export type AttemptDraftResponses = {
  answers: Record<string, string>;
  flaggedIds: number[];
  timeSpentMs: Record<string, number>;
  currentIndex: number;
  updatedAt: string;
};

export type ActiveAttemptPayloadDTO = {
  attemptId: string;
  status: "IN_PROGRESS";
  mode: PracticeExamMode;
  title: string;
  startedAt: string;
  expiresAt: string | null;
  serverTime: string;
  examDurationSec: number;
  instantFeedback: boolean;
  viewMode: ExamViewMode;
  markingScheme: MarkingScheme;
  questions: ActiveExamQuestionDTO[];
  responses: AttemptDraftResponses;
};

export type SubjectTopicBreakdownDTO = {
  key: string;
  subjectEn: string;
  subjectBn: string;
  topicEn: string;
  topicBn: string;
  subtopicEn: string;
  subtopicBn: string;
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracyPct: number;
  timeSpentMs: number;
  isWeak: boolean;
  subjectId: number;
  path: string;
};

export type PracticeExamReviewItemDTO = {
  questionId: number;
  subjectId: number;
  path: string;
  subject: string;
  subjectEn: string;
  subjectBn: string;
  topic: string;
  topicEn: string;
  topicBn: string;
  subtopic: string;
  subtopicEn: string;
  subtopicBn: string;
  question: string;
  options: string[];
  correctOption: string;
  correctAnswer: string;
  explanation: string;
  userAnswer: string;
  status: "correct" | "wrong" | "unanswered";
  marks: number;
  flagged: boolean;
  timeSpentMs: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  masteryStatus?: string | null;
  justMastered?: boolean;
};

export type PracticeExamSummaryDTO = {
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  unanswered: number;
  positiveMarks: number;
  negativeMarks: number;
  finalScore: number;
  accuracy: number;
  percentage: number;
  pointsEarned: number;
  durationSec: number;
  avgPaceSec: number;
  targetPaceSec: number;
  markingScheme: MarkingScheme;
};

export type SubmittedAttemptPayloadDTO = {
  attemptId: string;
  status: "SUBMITTED";
  mode: PracticeExamMode;
  title: string;
  startedAt: string;
  submittedAt: string;
  examDurationSec: number;
  outcome: "submitted" | "resumed";
  submissionKey?: string;
  summary: PracticeExamSummaryDTO;
  breakdown: SubjectTopicBreakdownDTO[];
  review: PracticeExamReviewItemDTO[];
  bookmarkedIds: number[];
};

export type CreateExamAttemptInput = {
  mode: PracticeExamMode;
  ecosystem?: "BCS" | "BANGLADESH_BANK" | null;
  blueprintId?: "bcs-preliminary" | "bank-officer" | "ntrca-9th" | null;
  subjects?: Array<{ subjectId: number; paths: string[] }>;
  questionCount: number;
  durationSec: number;
  markingScheme?: MarkingScheme;
  difficulty?: "ALL" | "EASY" | "MEDIUM" | "HARD";
  pyqOnly?: boolean;
  unseenOnly?: boolean;
  weakOnly?: boolean;
  instantFeedback?: boolean;
  viewMode?: ExamViewMode | null;
  idempotencyKey?: string;
};

const OFFICIAL_BLUEPRINTS: Record<
  "bcs-preliminary" | "bank-officer" | "ntrca-9th",
  {
    ecosystem: "BCS" | "BANGLADESH_BANK";
    titleEn: string;
    titleBn: string;
    questionCount: number;
    durationSec: number;
    markingScheme: MarkingScheme;
  }
> = {
  "bcs-preliminary": {
    ecosystem: "BCS",
    titleEn: "BCS Preliminary Full Mock",
    titleBn: "বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ মক",
    questionCount: 200,
    durationSec: 120 * 60,
    markingScheme: { positiveMarks: 1, negativeMarks: 0.5 },
  },
  "bank-officer": {
    ecosystem: "BANGLADESH_BANK",
    titleEn: "Bangladesh Bank Officer / AD",
    titleBn: "বাংলাদেশ ব্যাংক অফিসার / এডি মক",
    questionCount: 100,
    durationSec: 60 * 60,
    markingScheme: { positiveMarks: 1, negativeMarks: 0.25 },
  },
  "ntrca-9th": {
    ecosystem: "BCS",
    titleEn: "NTRCA & 9th-Grade Recruitment",
    titleBn: "এনটিআরসিএ ও ৯ম গ্রেড নিয়োগ মক",
    questionCount: 100,
    durationSec: 60 * 60,
    markingScheme: { positiveMarks: 1, negativeMarks: 0.25 },
  },
};

function hashQuestionSet(ids: number[]): string {
  const sorted = [...new Set(ids)].sort((a, b) => a - b);
  return createHash("sha256").update(sorted.join(",")).digest("hex");
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function showText(rawMath: boolean | undefined, value: unknown, field: string): string {
  if (rawMath) return typeof value === "string" ? value : "";
  return normalizeFieldForDisplay(value, field);
}

/**
 * CRITICAL SECURITY BOUNDARY:
 * Strips `correctAnswer`, `correctAnswers`, `correctOption`, and `explanation`
 * from active question rows so answer keys can NEVER reach the client before
 * submission.
 */
export function sanitizeActiveQuestion(q: {
  id: number;
  subjectId: number;
  subject?: { nameBn: string; nameEn?: string } | null;
  path?: string;
  topic: string;
  subtopic: string;
  question: string;
  options: unknown;
  difficulty: string;
  questionType?: string;
  statements?: unknown;
  media?: unknown;
  sourceExam?: string;
  year?: number | null;
  rawMath?: boolean;
}): ActiveExamQuestionDTO {
  const rawSubject = q.subject?.nameBn ?? q.subject?.nameEn ?? "";
  const rawTopic = q.topic || (q.path ? q.path.split("/")[1] ?? "" : "");
  const rawSubtopic = q.subtopic || (q.path ? q.path.split("/").slice(2).join(" / ") : "");
  const options = asStringArray(q.options).map((o, i) => showText(q.rawMath, o, `options[${i}]`));
  const statements = asStringArray(q.statements).map((s, i) =>
    showText(q.rawMath, s, `statements[${i}]`),
  );

  return {
    id: q.id,
    subjectId: q.subjectId,
    subject: subjectDisplayName(rawSubject, "bn"),
    subjectEn: subjectDisplayName(q.subject?.nameEn || rawSubject, "en"),
    subjectBn: subjectDisplayName(rawSubject, "bn"),
    topic: topicDisplayName(rawTopic, "bn"),
    topicEn: topicDisplayName(rawTopic, "en"),
    topicBn: topicDisplayName(rawTopic, "bn"),
    subtopic: subtopicDisplayName(rawSubtopic, "bn"),
    subtopicEn: subtopicDisplayName(rawSubtopic, "en"),
    subtopicBn: subtopicDisplayName(rawSubtopic, "bn"),
    question: showText(q.rawMath, q.question, "question"),
    options,
    difficulty: (q.difficulty as ActiveExamQuestionDTO["difficulty"]) || "MEDIUM",
    questionType:
      (q.questionType as ActiveExamQuestionDTO["questionType"]) || "SINGLE_CHOICE",
    statements,
    media: Array.isArray(q.media)
      ? (q.media as { kind: string; url: string; alt?: string }[]).filter(
          (m) => typeof m?.url === "string",
        )
      : [],
    sourceExam: q.sourceExam ?? "",
    year: q.year ?? null,
  };
}

export function sanitizeActiveQuestions(
  rows: Parameters<typeof sanitizeActiveQuestion>[0][],
): ActiveExamQuestionDTO[] {
  return rows.map((r) => sanitizeActiveQuestion(r));
}

/**
 * Pure scoring core (exported for Stage 6 verification): +positive per
 * correct, −negative per wrong, 0 per unattempted. Accuracy is over
 * attempted questions only.
 */
export function computeExamScore(input: {
  correct: number;
  wrong: number;
  total: number;
  markingScheme: MarkingScheme;
}): {
  attempted: number;
  unanswered: number;
  positiveMarks: number;
  negativeMarks: number;
  finalScore: number;
  accuracy: number;
  percentage: number;
  pointsEarned: number;
} {
  const { correct, wrong, total, markingScheme } = input;
  const attempted = correct + wrong;
  const unanswered = Math.max(0, total - attempted);
  const positiveMarks = Math.round(correct * markingScheme.positiveMarks * 100) / 100;
  const negativeMarks = Math.round(wrong * markingScheme.negativeMarks * 100) / 100;
  const finalScore = Math.round((positiveMarks - negativeMarks) * 100) / 100;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const maxMarks = total * markingScheme.positiveMarks;
  const percentage =
    maxMarks > 0 ? Math.max(0, Math.min(100, Math.round((finalScore / maxMarks) * 100))) : 0;
  return {
    attempted,
    unanswered,
    positiveMarks,
    negativeMarks,
    finalScore,
    accuracy,
    percentage,
    pointsEarned: correct * POINTS_PER_CORRECT,
  };
}

/** Only an explicit "scroll" opts in; anything else (incl. legacy rows) is one-by-one. */
export function normalizeViewMode(raw: unknown): ExamViewMode {
  return raw === "scroll" ? "scroll" : "stepped";
}

function normalizeMarkingScheme(
  mode: PracticeExamMode,
  raw?: MarkingScheme,
  blueprint?: keyof typeof OFFICIAL_BLUEPRINTS,
): MarkingScheme {
  if (mode === "official" && blueprint && OFFICIAL_BLUEPRINTS[blueprint]) {
    return OFFICIAL_BLUEPRINTS[blueprint].markingScheme;
  }
  const neg = raw?.negativeMarks;
  const negativeMarks: NegativeMarkOption =
    neg === 0 || neg === 0.25 || neg === 0.5 ? neg : 0.5;
  return { positiveMarks: 1, negativeMarks };
}

function normalizeResponses(raw: unknown): AttemptDraftResponses {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      answers: {},
      flaggedIds: [],
      timeSpentMs: {},
      currentIndex: 0,
      updatedAt: new Date().toISOString(),
    };
  }
  const r = raw as Record<string, unknown>;
  const answers: Record<string, string> = {};
  if (r.answers && typeof r.answers === "object" && !Array.isArray(r.answers)) {
    for (const [k, v] of Object.entries(r.answers as Record<string, unknown>)) {
      if (typeof v === "string") answers[k] = v;
    }
  }
  const flaggedIds = Array.isArray(r.flaggedIds)
    ? r.flaggedIds.filter((n): n is number => Number.isInteger(n) && n > 0)
    : [];
  const timeSpentMs: Record<string, number> = {};
  if (r.timeSpentMs && typeof r.timeSpentMs === "object" && !Array.isArray(r.timeSpentMs)) {
    for (const [k, v] of Object.entries(r.timeSpentMs as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        timeSpentMs[k] = Math.round(v);
      }
    }
  }
  const currentIndex =
    typeof r.currentIndex === "number" && Number.isInteger(r.currentIndex) && r.currentIndex >= 0
      ? r.currentIndex
      : 0;
  const updatedAt = typeof r.updatedAt === "string" ? r.updatedAt : new Date().toISOString();
  return { answers, flaggedIds, timeSpentMs, currentIndex, updatedAt };
}

function parseQuestionIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is number => Number.isInteger(id) && id > 0);
}

async function selectQuestionIdsForAttempt(
  userId: string,
  input: CreateExamAttemptInput,
): Promise<{ ids: number[]; title: string; durationSec: number; markingScheme: MarkingScheme }> {
  const mode = input.mode;
  const difficulty =
    input.difficulty && input.difficulty !== "ALL" ? input.difficulty : undefined;
  const pyqOnly = Boolean(input.pyqOnly);
  const unseenOnly = Boolean(input.unseenOnly);
  const weakOnly = Boolean(input.weakOnly);

  let effectiveSubjects = input.subjects ?? [];
  let targetCount = input.questionCount;
  let durationSec = Math.max(0, Math.floor(input.durationSec));
  let title =
    mode === "quick"
      ? "Quick Drill"
      : mode === "custom"
        ? "Custom Exam"
        : "Official Mock";
  const markingScheme = normalizeMarkingScheme(mode, input.markingScheme, input.blueprintId ?? undefined);

  if (mode === "official") {
    const bpId = input.blueprintId ?? "bcs-preliminary";
    const bp = OFFICIAL_BLUEPRINTS[bpId] ?? OFFICIAL_BLUEPRINTS["bcs-preliminary"];
    targetCount = bp.questionCount;
    durationSec = bp.durationSec;
    title = bp.titleEn;
    const ecoId = await resolveEcosystemId(bp.ecosystem);
    const ecoSubjects = await prisma.subject.findMany({
      where: { ecosystemId: ecoId },
      select: { id: true },
      orderBy: { sortOrder: "asc" },
    });
    effectiveSubjects = ecoSubjects.map((s) => ({ subjectId: s.id, paths: [] }));
  }

  if (effectiveSubjects.length === 0) {
    throw new AppError(400, "Select at least one subject or topic.", "VALIDATION_ERROR");
  }

  // Bangla union expansion
  const bangla = await getBanglaSubjects().catch(() => null);
  const subjectIds = new Set<number>();
  for (const s of effectiveSubjects) {
    subjectIds.add(s.subjectId);
    if (bangla && bangla.names.has(s.subjectId)) {
      for (const sib of bangla.ids) subjectIds.add(sib);
    }
  }

  // Optional unseen / weak filtering from user progress
  const progressRows =
    unseenOnly || weakOnly
      ? await prisma.userQuestionProgress.findMany({
          where: { userId },
          select: { questionId: true, totalAttempts: true, correctAttempts: true },
        })
      : [];

  const seenSet = new Set(progressRows.map((p) => p.questionId));
  let weakLeafKeys: Set<string> | null = null;
  if (weakOnly) {
    weakLeafKeys = new Set<string>();
    if (progressRows.length > 0) {
      const seenQs = await prisma.question.findMany({
        where: { id: { in: [...seenSet] }, subjectId: { in: [...subjectIds] }, active: true },
        select: { id: true, subjectId: true, path: true },
      });
      const progMap = new Map(progressRows.map((p) => [p.questionId, p]));
      const agg = new Map<string, { att: number; cor: number }>();
      for (const q of seenQs) {
        const p = progMap.get(q.id);
        if (!p) continue;
        const k = `${q.subjectId}::${q.path}`;
        const cur = agg.get(k) ?? { att: 0, cor: 0 };
        cur.att += p.totalAttempts;
        cur.cor += p.correctAttempts;
        agg.set(k, cur);
      }
      for (const [k, v] of agg) {
        if (v.att > 0 && (v.cor / v.att) * 100 < 60) weakLeafKeys.add(k);
      }
    }
  }

  // Fetch eligible candidate rows (id, subjectId, path)
  const candidates = await prisma.question.findMany({
    where: {
      active: true,
      subjectId: { in: [...subjectIds] },
      ...(difficulty ? { difficulty } : {}),
      ...(pyqOnly ? { paperId: { not: null } } : {}),
    },
    select: { id: true, subjectId: true, path: true },
    orderBy: { id: "asc" },
  });

  // Build path matcher per selected subject
  const filteredCandidates = candidates.filter((c) => {
    if (unseenOnly && seenSet.has(c.id)) return false;
    if (weakLeafKeys && !weakLeafKeys.has(`${c.subjectId}::${c.path}`)) return false;

    for (const sel of effectiveSubjects) {
      const isDirect = sel.subjectId === c.subjectId;
      const isBanglaSibling =
        bangla !== null && bangla.names.has(sel.subjectId) && bangla.names.has(c.subjectId);
      if (!isDirect && !isBanglaSibling) continue;
      if (sel.paths.length === 0) return true;
      if (isDirect) {
        if (sel.paths.some((p) => c.path === p || c.path.startsWith(`${p}/`))) return true;
      } else {
        const cSuffix = c.path.includes("/") ? c.path.slice(c.path.indexOf("/") + 1) : c.path;
        if (
          sel.paths.some((p) => {
            const pSuffix = p.includes("/") ? p.slice(p.indexOf("/") + 1) : p;
            return cSuffix === pSuffix || cSuffix.startsWith(`${pSuffix}/`);
          })
        ) {
          return true;
        }
      }
    }
    return false;
  });

  if (filteredCandidates.length === 0) {
    throw new AppError(
      422,
      "No questions match the selected topics and filters.",
      "EMPTY_QUESTION_POOL",
    );
  }

  // Balanced subject-aware deterministic shuffle
  const seed = Date.now() ^ Math.floor(Math.random() * 1_000_000);
  const bySubject = new Map<number, number[]>();
  for (const c of filteredCandidates) {
    const arr = bySubject.get(c.subjectId) ?? [];
    arr.push(c.id);
    bySubject.set(c.subjectId, arr);
  }
  const buckets = [...bySubject.values()].map((ids, idx) =>
    shuffleWithSeed(ids, seed + idx * 7919),
  );
  const picked: number[] = [];
  const cap = Math.min(targetCount, filteredCandidates.length);
  for (let round = 0; picked.length < cap; round++) {
    let progressed = false;
    for (const bucket of buckets) {
      if (picked.length >= cap) break;
      if (round < bucket.length) {
        picked.push(bucket[round]);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  const orderedIds = mode === "official" ? picked : shuffleWithSeed(picked, seed + 31);
  return { ids: orderedIds, title, durationSec, markingScheme };
}

/**
 * STAGE 2: Create a new IN_PROGRESS ExamAttempt and return active questions
 * with answer keys and explanations stripped.
 */
export async function createExamAttempt(
  userId: string,
  input: CreateExamAttemptInput,
): Promise<ActiveAttemptPayloadDTO> {
  const attemptId =
    input.idempotencyKey && UUID_RE.test(input.idempotencyKey)
      ? input.idempotencyKey.toLowerCase()
      : randomUUID().toLowerCase();

  // Idempotent return if this attemptId already exists and is IN_PROGRESS
  const existing = await prisma.examAttempt.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
  });
  if (existing && existing.status === "IN_PROGRESS") {
    const state = await getExamAttemptState(userId, attemptId);
    if (state.status === "IN_PROGRESS") return state;
  }

  const { ids, title, durationSec, markingScheme } = await selectQuestionIdsForAttempt(
    userId,
    input,
  );
  const startedAt = new Date();
  const expiresAt = durationSec > 0 ? new Date(startedAt.getTime() + durationSec * 1000) : null;
  const questionSetHash = hashQuestionSet(ids);
  const initialResponses: AttemptDraftResponses = {
    answers: {},
    flaggedIds: [],
    timeSpentMs: {},
    currentIndex: 0,
    updatedAt: startedAt.toISOString(),
  };

  await prisma.examAttempt.create({
    data: {
      userId,
      idempotencyKey: attemptId,
      questionSetHash,
      status: "IN_PROGRESS",
      startedAt,
      expiresAt,
      examDurationSec: durationSec,
      mode: input.mode,
      viewMode: normalizeViewMode(input.viewMode),
      title,
      instantFeedback: input.mode === "quick" && Boolean(input.instantFeedback),
      markingScheme: markingScheme as unknown as Prisma.InputJsonValue,
      questionIds: ids as unknown as Prisma.InputJsonValue,
      responsesJson: initialResponses as unknown as Prisma.InputJsonValue,
    },
  });

  const rows = await prisma.question.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      subjectId: true,
      path: true,
      topic: true,
      subtopic: true,
      question: true,
      options: true,
      difficulty: true,
      questionType: true,
      statements: true,
      media: true,
      sourceExam: true,
      year: true,
      rawMath: true,
      subject: { select: { nameBn: true, nameEn: true } },
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const orderedRows = ids
    .map((id) => byId.get(id))
    .filter((r): r is (typeof rows)[number] => r !== undefined);

  return {
    attemptId,
    status: "IN_PROGRESS",
    mode: input.mode,
    title,
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    serverTime: new Date().toISOString(),
    examDurationSec: durationSec,
    instantFeedback: input.mode === "quick" && Boolean(input.instantFeedback),
    viewMode: normalizeViewMode(input.viewMode),
    markingScheme,
    questions: sanitizeActiveQuestions(orderedRows),
    responses: initialResponses,
  };
}

/**
 * STAGE 3 & 4 & 5: Load active attempt (sanitized, with server clock + saved
 * responses) OR post-submit review if SUBMITTED. Auto-finalizes if expired.
 */
export async function getExamAttemptState(
  userId: string,
  rawAttemptId: string,
): Promise<ActiveAttemptPayloadDTO | SubmittedAttemptPayloadDTO> {
  if (!UUID_RE.test(rawAttemptId)) {
    throw new AppError(400, "Invalid attemptId.", "VALIDATION_ERROR");
  }
  const attemptId = rawAttemptId.toLowerCase();

  const attempt = await prisma.examAttempt.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
  });
  if (!attempt) {
    throw new AppError(404, "Exam attempt not found.", "NOT_FOUND");
  }

  const mode: PracticeExamMode =
    attempt.mode === "quick" || attempt.mode === "official" ? attempt.mode : "custom";
  const markingScheme = normalizeMarkingScheme(
    mode,
    attempt.markingScheme as MarkingScheme | undefined,
  );
  const title = attempt.title || (mode === "quick" ? "Quick Drill" : mode === "official" ? "Official Mock" : "Custom Exam");

  if (attempt.status === "SUBMITTED") {
    const snap = (attempt.summaryJson ?? {}) as {
      summary?: PracticeExamSummaryDTO;
      breakdown?: SubjectTopicBreakdownDTO[];
      review?: PracticeExamReviewItemDTO[];
      submissionKey?: string;
    };
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      select: { questionId: true },
    });
    const bookmarkedIds = bookmarks.map((b) => b.questionId);
    const total = snap.summary?.total ?? snap.review?.length ?? 0;
    const durationSec = snap.summary?.durationSec ?? attempt.durationSec ?? 0;
    const fallbackSummary: PracticeExamSummaryDTO = snap.summary ?? {
      total,
      attempted: 0,
      correct: 0,
      wrong: 0,
      unanswered: total,
      positiveMarks: 0,
      negativeMarks: 0,
      finalScore: 0,
      accuracy: 0,
      percentage: 0,
      pointsEarned: 0,
      durationSec,
      avgPaceSec: total > 0 ? Math.round(durationSec / total) : 0,
      targetPaceSec: attempt.examDurationSec > 0 && total > 0 ? Math.round(attempt.examDurationSec / total) : 30,
      markingScheme,
    };
    return {
      attemptId,
      status: "SUBMITTED",
      mode,
      title,
      startedAt: attempt.startedAt.toISOString(),
      submittedAt: (attempt.submittedAt ?? new Date()).toISOString(),
      examDurationSec: attempt.examDurationSec,
      outcome: "resumed",
      submissionKey: snap.submissionKey,
      summary: {
        ...fallbackSummary,
        durationSec: fallbackSummary.durationSec ?? attempt.durationSec ?? 0,
        avgPaceSec:
          fallbackSummary.avgPaceSec ??
          (total > 0 ? Math.round((attempt.durationSec ?? 0) / total) : 0),
        targetPaceSec:
          fallbackSummary.targetPaceSec ??
          (attempt.examDurationSec > 0 && total > 0
            ? Math.round(attempt.examDurationSec / total)
            : 30),
        markingScheme: fallbackSummary.markingScheme ?? markingScheme,
      },
      breakdown: snap.breakdown ?? buildBreakdownFromReview(snap.review ?? []),
      review: snap.review ?? [],
      bookmarkedIds,
    };
  }

  // Auto-finalize if server clock passed expiresAt + grace
  const expiresAt =
    attempt.expiresAt ??
    (attempt.examDurationSec > 0
      ? new Date(attempt.startedAt.getTime() + attempt.examDurationSec * 1000)
      : null);
  if (expiresAt && Date.now() > expiresAt.getTime() + SUBMIT_DEADLINE_GRACE_MS) {
    const saved = normalizeResponses(attempt.responsesJson);
    const qIds = parseQuestionIds(attempt.questionIds);
    if (qIds.length > 0) {
      return await submitPracticeExamAttempt(userId, attemptId, {
        idempotencyKey: attemptId,
        questionIds: qIds,
        durationSec: attempt.examDurationSec,
        answers: qIds.map((qid) => ({
          questionId: qid,
          selected: saved.answers[String(qid)] ?? "",
        })),
        timeSpentMs: Object.fromEntries(
          Object.entries(saved.timeSpentMs).map(([k, v]) => [Number(k), v]),
        ),
        flaggedIds: saved.flaggedIds,
        allowExpiredAutoFinalize: true,
      });
    }
  }

  const questionIds = parseQuestionIds(attempt.questionIds);
  const rows =
    questionIds.length > 0
      ? await prisma.question.findMany({
          where: { id: { in: questionIds } },
          select: {
            id: true,
            subjectId: true,
            path: true,
            topic: true,
            subtopic: true,
            question: true,
            options: true,
            difficulty: true,
            questionType: true,
            statements: true,
            media: true,
            sourceExam: true,
            year: true,
            rawMath: true,
            subject: { select: { nameBn: true, nameEn: true } },
          },
        })
      : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const ordered = questionIds
    .map((id) => byId.get(id))
    .filter((r): r is (typeof rows)[number] => r !== undefined);

  return {
    attemptId,
    status: "IN_PROGRESS",
    mode,
    title,
    startedAt: attempt.startedAt.toISOString(),
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    serverTime: new Date().toISOString(),
    examDurationSec: attempt.examDurationSec,
    instantFeedback: attempt.instantFeedback,
    viewMode: normalizeViewMode(attempt.viewMode),
    markingScheme,
    questions: sanitizeActiveQuestions(ordered),
    responses: normalizeResponses(attempt.responsesJson),
  };
}

/**
 * STAGE 4: Debounced & sendBeacon response sync.
 */
export async function saveExamAttemptResponses(
  userId: string,
  rawAttemptId: string,
  patch: {
    answers?: Record<string, string>;
    flaggedIds?: number[];
    timeSpentMs?: Record<string, number>;
    currentIndex?: number;
  },
): Promise<{ ok: true; savedAt: string }> {
  if (!UUID_RE.test(rawAttemptId)) {
    throw new AppError(400, "Invalid attemptId.", "VALIDATION_ERROR");
  }
  const attemptId = rawAttemptId.toLowerCase();
  const attempt = await prisma.examAttempt.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
    select: { id: true, status: true, responsesJson: true, questionIds: true },
  });
  if (!attempt) {
    throw new AppError(404, "Exam attempt not found.", "NOT_FOUND");
  }
  if (attempt.status === "SUBMITTED") {
    throw new AppError(409, "Attempt has already been submitted.", "ATTEMPT_ALREADY_SUBMITTED");
  }

  const allowedQids = new Set(parseQuestionIds(attempt.questionIds).map(String));
  const current = normalizeResponses(attempt.responsesJson);

  if (patch.answers) {
    for (const [qid, val] of Object.entries(patch.answers)) {
      if (allowedQids.size > 0 && !allowedQids.has(qid)) continue;
      if (typeof val === "string") {
        if (val === "") {
          delete current.answers[qid];
        } else {
          current.answers[qid] = val;
        }
      }
    }
  }
  if (Array.isArray(patch.flaggedIds)) {
    current.flaggedIds = patch.flaggedIds.filter(
      (id) => Number.isInteger(id) && (allowedQids.size === 0 || allowedQids.has(String(id))),
    );
  }
  if (patch.timeSpentMs) {
    for (const [qid, ms] of Object.entries(patch.timeSpentMs)) {
      if (allowedQids.size > 0 && !allowedQids.has(qid)) continue;
      if (typeof ms === "number" && Number.isFinite(ms) && ms >= 0) {
        current.timeSpentMs[qid] = Math.max(current.timeSpentMs[qid] ?? 0, Math.round(ms));
      }
    }
  }
  if (typeof patch.currentIndex === "number" && Number.isInteger(patch.currentIndex) && patch.currentIndex >= 0) {
    current.currentIndex = patch.currentIndex;
  }

  const savedAt = new Date().toISOString();
  current.updatedAt = savedAt;

  await prisma.examAttempt.update({
    where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
    data: {
      responsesJson: current as unknown as Prisma.InputJsonValue,
    },
  });

  return { ok: true, savedAt };
}

/**
 * STAGE 1 & 2 Quick Drill Instant Feedback check:
 * Never exposes answer keys before the user picks an option for that question.
 */
export async function checkInstantQuestionAnswer(
  userId: string,
  rawAttemptId: string,
  questionId: number,
  selected: string,
): Promise<{
  questionId: number;
  isCorrect: boolean;
  correctOption: string;
  explanation: string;
}> {
  if (!UUID_RE.test(rawAttemptId)) {
    throw new AppError(400, "Invalid attemptId.", "VALIDATION_ERROR");
  }
  const attemptId = rawAttemptId.toLowerCase();
  const attempt = await prisma.examAttempt.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
    select: { status: true, mode: true, instantFeedback: true, questionIds: true },
  });
  if (!attempt) {
    throw new AppError(404, "Exam attempt not found.", "NOT_FOUND");
  }
  if (attempt.mode !== "quick" || !attempt.instantFeedback) {
    throw new AppError(403, "Instant feedback is only enabled for Quick Drill.", "FORBIDDEN");
  }
  const qIds = parseQuestionIds(attempt.questionIds);
  if (!qIds.includes(questionId)) {
    throw new AppError(400, "Question does not belong to this attempt.", "VALIDATION_ERROR");
  }
  if (!selected || selected.trim().length === 0) {
    throw new AppError(400, "Selected option is required.", "VALIDATION_ERROR");
  }

  const q = await prisma.question.findUnique({
    where: { id: questionId },
    select: { correctAnswer: true, explanation: true, rawMath: true },
  });
  if (!q) {
    throw new AppError(404, "Question not found.", "NOT_FOUND");
  }
  const correctOption = showText(q.rawMath, q.correctAnswer, "correctAnswer");
  const explanation = showText(q.rawMath, q.explanation, "explanation");
  return {
    questionId,
    isCorrect: selected.trim() === correctOption.trim(),
    correctOption,
    explanation,
  };
}

function buildBreakdownFromReview(
  review: Array<{
    subjectId?: number;
    path?: string;
    subjectEn?: string;
    subjectBn?: string;
    subject?: string;
    topicEn?: string;
    topicBn?: string;
    topic?: string;
    subtopicEn?: string;
    subtopicBn?: string;
    subtopic?: string;
    status: "correct" | "wrong" | "unanswered";
    timeSpentMs?: number;
  }>,
): SubjectTopicBreakdownDTO[] {
  const map = new Map<string, SubjectTopicBreakdownDTO>();
  for (const item of review) {
    const subjectEn = item.subjectEn ?? subjectDisplayName(item.subject ?? "", "en");
    const subjectBn = item.subjectBn ?? subjectDisplayName(item.subject ?? "", "bn");
    const topicEn = item.topicEn ?? topicDisplayName(item.topic ?? "", "en");
    const topicBn = item.topicBn ?? topicDisplayName(item.topic ?? "", "bn");
    const subtopicEn = item.subtopicEn ?? subtopicDisplayName(item.subtopic ?? "", "en");
    const subtopicBn = item.subtopicBn ?? subtopicDisplayName(item.subtopic ?? "", "bn");
    const key = `${subjectEn}::${topicEn}::${subtopicEn}`;
    const cur = map.get(key) ?? {
      key,
      subjectEn,
      subjectBn,
      topicEn,
      topicBn,
      subtopicEn,
      subtopicBn,
      total: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      accuracyPct: 0,
      timeSpentMs: 0,
      isWeak: false,
      subjectId: item.subjectId ?? 0,
      path: item.path ?? "",
    };
    cur.total += 1;
    if (item.status !== "unanswered") cur.attempted += 1;
    if (item.status === "correct") cur.correct += 1;
    else if (item.status === "wrong") cur.wrong += 1;
    else cur.unanswered += 1;
    cur.timeSpentMs += item.timeSpentMs ?? 0;
    cur.accuracyPct = cur.attempted > 0 ? Math.round((cur.correct / cur.attempted) * 100) : 0;
    cur.isWeak = cur.attempted > 0 && cur.accuracyPct < 60;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => a.accuracyPct - b.accuracyPct || b.total - a.total);
}

/**
 * STAGE 4: Idempotent, atomic, server-scored submission for ExamAttempts.
 */
export async function submitPracticeExamAttempt(
  userId: string,
  rawAttemptId: string,
  payload: {
    idempotencyKey: string;
    questionIds?: number[];
    durationSec: number;
    answers: Array<{ questionId: number; selected: string }>;
    timeSpentMs?: Record<number, number>;
    flaggedIds?: number[];
    allowExpiredAutoFinalize?: boolean;
  },
): Promise<SubmittedAttemptPayloadDTO> {
  if (!UUID_RE.test(rawAttemptId)) {
    throw new AppError(400, "attemptId must be a valid UUID.", "VALIDATION_ERROR");
  }
  if (!UUID_RE.test(payload.idempotencyKey)) {
    throw new AppError(400, "idempotencyKey must be a valid UUID.", "VALIDATION_ERROR");
  }
  const attemptId = rawAttemptId.toLowerCase();

  const existing = await prisma.examAttempt.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
  });
  if (!existing) {
    throw new AppError(404, "Exam attempt not found.", "NOT_FOUND");
  }

  // Idempotent return if already submitted (same attempt or duplicate idempotencyKey)
  if (existing.status === "SUBMITTED") {
    const state = await getExamAttemptState(userId, attemptId);
    if (state.status === "SUBMITTED") {
      return { ...state, outcome: "resumed" };
    }
  }

  const storedQids = parseQuestionIds(existing.questionIds);
  const questionIds =
    payload.questionIds && payload.questionIds.length > 0
      ? payload.questionIds
      : storedQids;
  if (questionIds.length === 0) {
    throw new AppError(400, "questionIds must contain at least 1 question.", "VALIDATION_ERROR");
  }

  const expectedHash = hashQuestionSet(questionIds);
  if (existing.questionSetHash !== expectedHash) {
    throw new AppError(
      409,
      "Attempt does not match the original question set.",
      "ATTEMPT_HASH_MISMATCH",
    );
  }

  const mode: PracticeExamMode =
    existing.mode === "quick" || existing.mode === "official" ? existing.mode : "custom";
  const markingScheme = normalizeMarkingScheme(
    mode,
    existing.markingScheme as MarkingScheme | undefined,
  );
  const title =
    existing.title ||
    (mode === "quick" ? "Quick Drill" : mode === "official" ? "Official Mock" : "Custom Exam");

  // Server deadline check: if past expiresAt + grace, merge server-saved responses
  // so client cannot inject post-deadline answers, or auto-finalize cleanly.
  const expiresAt =
    existing.expiresAt ??
    (existing.examDurationSec > 0
      ? new Date(existing.startedAt.getTime() + existing.examDurationSec * 1000)
      : null);
  const isPastDeadline =
    expiresAt !== null && Date.now() > expiresAt.getTime() + SUBMIT_DEADLINE_GRACE_MS;

  const savedResponses = normalizeResponses(existing.responsesJson);
  const effectiveAnswerMap = new Map<number, string>();
  if (isPastDeadline && !payload.allowExpiredAutoFinalize) {
    // Freeze to server-persisted answers saved before deadline
    for (const qid of questionIds) {
      effectiveAnswerMap.set(qid, savedResponses.answers[String(qid)] ?? "");
    }
  } else {
    for (const qid of questionIds) {
      effectiveAnswerMap.set(qid, savedResponses.answers[String(qid)] ?? "");
    }
    for (const a of payload.answers) {
      if (typeof a.selected === "string") {
        effectiveAnswerMap.set(a.questionId, a.selected);
      }
    }
  }

  const flaggedSet = new Set<number>(
    payload.flaggedIds ?? savedResponses.flaggedIds ?? [],
  );
  const timeByQid = new Map<number, number>();
  for (const qid of questionIds) {
    const serverMs = savedResponses.timeSpentMs[String(qid)] ?? 0;
    const clientMs = payload.timeSpentMs?.[qid] ?? 0;
    timeByQid.set(qid, Math.max(serverMs, Number.isFinite(clientMs) ? Math.round(clientMs) : 0));
  }

  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      subjectId: true,
      ecosystemId: true,
      topicId: true,
      path: true,
      topic: true,
      subtopic: true,
      question: true,
      options: true,
      correctAnswer: true,
      explanation: true,
      difficulty: true,
      rawMath: true,
      subject: { select: { nameBn: true, nameEn: true } },
    },
  });
  if (questions.length !== new Set(questionIds).size) {
    throw new AppError(400, "One or more questions were not found.", "VALIDATION_ERROR");
  }
  const byId = new Map(questions.map((q) => [q.id, q]));

  const priorProgress =
    (await prisma.userQuestionProgress.findMany({
      where: { userId, questionId: { in: questionIds } },
      select: {
        questionId: true,
        masteryStatus: true,
        consecutiveIncorrect: true,
        mistakeCount: true,
        totalAttempts: true,
      },
    })) ?? [];
  const priorById = new Map(priorProgress.map((p) => [p.questionId, p]));

  let correct = 0;
  let wrong = 0;
  let attempted = 0;
  const review: PracticeExamReviewItemDTO[] = [];
  const attempts: Array<{
    ecosystemId: number;
    userId: string;
    questionId: number | null;
    subjectId: number | null;
    subjectName: string;
    topic: string;
    correct: boolean;
    source: string;
    selectedAnswer: string;
    durationSec: number;
    errorType?: MistakeErrorType;
  }> = [];
  const attemptFacts: AttemptFact[] = [];

  for (const qid of questionIds) {
    const q = byId.get(qid);
    if (!q) continue;
    const selectedRaw = effectiveAnswerMap.get(qid) ?? "";
    const userAnswer = selectedRaw.trim();
    const right = showText(q.rawMath, q.correctAnswer, "correctAnswer").trim();
    const explanation = showText(q.rawMath, q.explanation, "explanation");
    const options = asStringArray(q.options).map((o, i) => showText(q.rawMath, o, `options[${i}]`));
    const qStem = showText(q.rawMath, q.question, "question");

    let status: PracticeExamReviewItemDTO["status"] = "unanswered";
    let marks = 0;
    if (userAnswer.length > 0) {
      attempted += 1;
      if (userAnswer === right) {
        status = "correct";
        correct += 1;
        marks = markingScheme.positiveMarks;
      } else {
        status = "wrong";
        wrong += 1;
        marks = -markingScheme.negativeMarks;
      }
    }

    const timeSpentMs = timeByQid.get(qid) ?? 0;
    const rawSubject = q.subject?.nameBn ?? q.subject?.nameEn ?? "";
    const rawTopic = q.topic || (q.path ? q.path.split("/")[1] ?? "" : "");
    const rawSubtopic = q.subtopic || (q.path ? q.path.split("/").slice(2).join(" / ") : "");

    review.push({
      questionId: q.id,
      subjectId: q.subjectId,
      path: q.path,
      subject: subjectDisplayName(rawSubject, "bn"),
      subjectEn: subjectDisplayName(q.subject?.nameEn || rawSubject, "en"),
      subjectBn: subjectDisplayName(rawSubject, "bn"),
      topic: topicDisplayName(rawTopic, "bn"),
      topicEn: topicDisplayName(rawTopic, "en"),
      topicBn: topicDisplayName(rawTopic, "bn"),
      subtopic: subtopicDisplayName(rawSubtopic, "bn"),
      subtopicEn: subtopicDisplayName(rawSubtopic, "en"),
      subtopicBn: subtopicDisplayName(rawSubtopic, "bn"),
      question: qStem,
      options,
      correctOption: right,
      correctAnswer: right,
      explanation,
      userAnswer: selectedRaw,
      status,
      marks,
      flagged: flaggedSet.has(q.id),
      timeSpentMs,
      difficulty: (q.difficulty as PracticeExamReviewItemDTO["difficulty"]) || "MEDIUM",
    });

    if (userAnswer.length > 0) {
      const isCorrect = status === "correct";
      const errorType = classifyErrorType({
        isCorrect,
        difficulty: q.difficulty,
        durationSec: Math.round(timeSpentMs / 1000),
        previous: priorById.get(q.id),
      });
      attempts.push({
        ecosystemId: q.ecosystemId,
        userId,
        questionId: q.id,
        subjectId: q.subjectId,
        subjectName: q.subject?.nameBn ?? "",
        topic: q.topic,
        correct: isCorrect,
        source: "exam",
        selectedAnswer: selectedRaw,
        durationSec: Math.round(timeSpentMs / 1000),
        errorType: errorType ?? undefined,
      });
    }

    attemptFacts.push({
      questionId: q.id,
      correct: status === "correct",
      answered: status !== "unanswered",
      subjectId: q.subjectId,
      topicId: q.topicId ?? null,
    });
  }

  const total = review.length;
  const { unanswered, positiveMarks, negativeMarks, finalScore, accuracy, percentage, pointsEarned } =
    computeExamScore({ correct, wrong, total, markingScheme });

  const elapsedSec = Math.max(
    1,
    Math.min(
      existing.examDurationSec > 0 ? existing.examDurationSec : 21600,
      Math.round(
        payload.durationSec > 0
          ? payload.durationSec
          : (Date.now() - existing.startedAt.getTime()) / 1000,
      ),
    ),
  );
  const avgPaceSec = total > 0 ? Math.round(elapsedSec / total) : 0;
  const targetPaceSec =
    existing.examDurationSec > 0 && total > 0
      ? Math.round(existing.examDurationSec / total)
      : 30;

  const summary: PracticeExamSummaryDTO = {
    total,
    attempted,
    correct,
    wrong,
    unanswered,
    positiveMarks,
    negativeMarks,
    finalScore,
    accuracy,
    percentage,
    pointsEarned,
    durationSec: elapsedSec,
    avgPaceSec,
    targetPaceSec,
    markingScheme,
  };
  const breakdown = buildBreakdownFromReview(review);
  let submittedAt = new Date();
  let racedResult: SubmittedAttemptPayloadDTO | null = null;

  try {
    await prisma.$transaction(
      async (tx) => {
        const current = await tx.examAttempt.findUnique({
          where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
        });
        if (!current) {
          throw new AppError(404, "Exam attempt not found.", "NOT_FOUND");
        }
        if (current.status === "SUBMITTED") {
          const snap = (current.summaryJson ?? {}) as {
            summary?: PracticeExamSummaryDTO;
            breakdown?: SubjectTopicBreakdownDTO[];
            review?: PracticeExamReviewItemDTO[];
            submissionKey?: string;
          };
          racedResult = {
            attemptId,
            status: "SUBMITTED",
            mode,
            title,
            startedAt: current.startedAt.toISOString(),
            submittedAt: (current.submittedAt ?? new Date()).toISOString(),
            examDurationSec: current.examDurationSec,
            outcome: "resumed",
            submissionKey: snap.submissionKey,
            summary: snap.summary ?? summary,
            breakdown: snap.breakdown ?? breakdown,
            review: snap.review ?? review,
            bookmarkedIds: [],
          };
          return;
        }

        if (attempts.length > 0) {
          await tx.questionAttempt.createMany({ data: attempts });
        }
        const mockResult = await tx.mockTestResult.create({
          data: {
            userId,
            score: percentage,
            correct,
            total,
            durationSec: elapsedSec,
          },
        });

        const masteryInputs = review
          .filter((r) => r.status !== "unanswered")
          .map((r) => ({
            userId,
            questionId: r.questionId,
            isCorrect: r.status === "correct",
            subject: byId.get(r.questionId)?.subject?.nameBn ?? r.subjectBn,
            topic: byId.get(r.questionId)?.topic ?? r.topicBn,
          }));

        if (masteryInputs.length > 0) {
          const masteryResults = await recordQuestionAttempts(tx, masteryInputs);
          for (const item of masteryInputs) {
            if (masteryResults.get(item.questionId) == null) {
              throw new InternalServerError(
                "Mastery update failed for a question; please retry submission.",
              );
            }
          }
          for (const item of review) {
            const fb = masteryResults.get(item.questionId);
            if (fb && fb.masteryStatus) {
              item.masteryStatus = fb.masteryStatus;
              item.justMastered = fb.justMastered;
            }
          }
        }

        submittedAt = new Date();
        await tx.examAttempt.update({
          where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
          data: {
            status: "SUBMITTED",
            durationSec: elapsedSec,
            submittedAt,
            resultId: mockResult.id,
            summaryJson: {
              summary,
              breakdown,
              review,
              submissionKey: payload.idempotencyKey,
            } as unknown as Prisma.InputJsonValue,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (err) {
    if (err instanceof AppError) throw err;
    const postRace = await prisma.examAttempt.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey: attemptId } },
    });
    if (postRace?.status === "SUBMITTED") {
      const state = await getExamAttemptState(userId, attemptId);
      if (state.status === "SUBMITTED") return { ...state, outcome: "resumed" };
    }
    throw new InternalServerError("Failed to submit exam attempt.", { cause: err });
  }

  if (racedResult !== null) {
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      select: { questionId: true },
    });
    return { ...(racedResult as SubmittedAttemptPayloadDTO), bookmarkedIds: bookmarks.map((b) => b.questionId) };
  }

  try {
    await recomputeAndAward(prisma, userId, pointsEarned, 1);
  } catch (awardError) {
    log.error("exam-submit.award-failed", {
      userId,
      attemptId,
      pointsEarned,
      error: String(awardError),
    });
  }

  emit({
    name: "EXAM_COMPLETED",
    userId,
    correct,
    wrong,
    finalScore,
    attemptId,
    attempts: attemptFacts,
  });

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId },
    select: { questionId: true },
  });

  return {
    attemptId,
    status: "SUBMITTED",
    mode,
    title,
    startedAt: existing.startedAt.toISOString(),
    submittedAt: submittedAt.toISOString(),
    examDurationSec: existing.examDurationSec,
    outcome: "submitted",
    submissionKey: payload.idempotencyKey,
    summary,
    breakdown,
    review,
    bookmarkedIds: bookmarks.map((b) => b.questionId),
  };
}
