// POST /api/question-bank/export — Unicode-safe question-set PDF export.
// Server/API route uses Playwright (Chromium) page.pdf() with bundled local Bengali fonts.
// Shared payload supports QuestionBank PYQs, practice sets, and mock exams.

import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "~backend/services/user";
import { prisma } from "~backend/db";
import { PdfExportError, type PdfExportStage } from "~backend/services/pdf/examPdfErrors";
import { renderQuestionSetPdf } from "~backend/services/pdf/questionSetPdf";
import type { PdfLayoutMode, PdfContentMode, QuestionSetPdfDocument } from "~backend/services/pdf/questionSetPdfTypes";
import { assertSameOrigin, getRequestId, startTiming, applySecurityHeaders } from "../../_middleware";
import { log } from "~backend/infrastructure/observability/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SERVER_DEADLINE_MS = 55_000;

type ExportBody = {
  title?: string;
  subtitle?: string;
  ecosystem?: string;
  layoutMode?: PdfLayoutMode;
  contentMode?: PdfContentMode;
  // either provide questions directly OR a paperId to load server-side
  paperId?: number | null;
  questionIds?: number[] | null;
  questions?: Array<{
    id?: number;
    question?: string;
    options?: string[];
    correctAnswer?: string;
    explanation?: string;
    subject?: string;
    sourceExam?: string;
    year?: number | null;
    questionNumber?: number | null;
  }> | null;
  meta?: { year?: number | null; totalQuestions?: number; durationMin?: number | null };
};

function bad(stage: PdfExportStage, requestId: string, msg: string, code = "PDF_EXPORT_DATA_ERROR" as const) {
  return new PdfExportError(400, msg, code, stage, requestId);
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const getTime = startTiming();
  let stage: PdfExportStage = "start";
  const mark = (s: PdfExportStage) => { stage = s; };

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new PdfExportError(503, "PDF export is taking too long. Please try again.", "PDF_EXPORT_RENDER_TIMEOUT", stage, requestId));
    }, SERVER_DEADLINE_MS);
  });

  try {
    const res = await Promise.race([run(request, requestId, getTime, mark), deadline]);
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    return handleError(err, requestId, getTime, stage);
  }
}

async function run(request: Request, requestId: string, getTime: () => number, mark: (s: PdfExportStage) => void): Promise<NextResponse> {
  assertSameOrigin(request);

  mark("auth");
  const userId = await getUserIdFromRequest(request);
  if (!userId) {
    throw new PdfExportError(401, "Unauthorized", "PDF_EXPORT_UNAUTHORIZED", "auth", requestId);
  }

  mark("parse");
  let body: ExportBody;
  try {
    body = (await request.json()) as ExportBody;
  } catch {
    throw bad("parse", requestId, "Invalid request body");
  }

  const layoutMode: PdfLayoutMode = body.layoutMode === "single" || body.layoutMode === "double" || body.layoutMode === "concise" ? body.layoutMode : "concise";
  const contentMode: PdfContentMode =
    body.contentMode === "questions_only" || body.contentMode === "questions_answers" || body.contentMode === "questions_answers_explanations"
      ? body.contentMode
      : "questions_only";

  mark("load-paper");
  let questions: QuestionSetPdfDocument["questions"] = [];
  let title = (body.title || "").trim();
  let subtitle = (body.subtitle || "").trim();
  let year: number | null = body.meta?.year ?? null;

  if (body.paperId && Number.isInteger(body.paperId) && body.paperId > 0) {
    const paper = await prisma.examPaper.findUnique({
      where: { id: body.paperId },
      select: {
        id: true,
        titleBn: true,
        titleEn: true,
        year: true,
        durationMin: true,
        exam: { select: { nameEn: true, nameBn: true, category: { select: { nameEn: true } } } },
      },
    });
    if (!paper) throw new PdfExportError(404, "Paper not found", "PDF_EXPORT_EXAM_NOT_FOUND", "load-paper", requestId);
    const rows = await prisma.question.findMany({
      where: { paperId: paper.id, active: true },
      orderBy: [{ questionNumber: "asc" }, { id: "asc" }],
      select: {
        id: true,
        question: true,
        options: true,
        correctAnswer: true,
        explanation: true,
        subject: { select: { nameEn: true } },
        sourceExam: true,
        year: true,
        questionNumber: true,
      },
    });
    questions = rows.map((q, i) => ({
      number: q.questionNumber ?? i + 1,
      question: q.question ?? "",
      options: Array.isArray(q.options) ? (q.options as string[]) : [],
      correctAnswer: q.correctAnswer ?? "",
      explanation: q.explanation ?? "",
      subject: q.subject?.nameEn ?? "",
      sourceExam: q.sourceExam ?? "",
      year: q.year ?? null,
    }));
    if (!title) title = paper.titleEn || paper.titleBn || "Question Paper";
    if (!subtitle) subtitle = paper.exam?.nameEn || paper.exam?.category?.nameEn || "";
    if (year == null) year = paper.year ?? null;
    if (body.meta?.durationMin == null && paper.durationMin) {
      body.meta = { ...(body.meta || {}), durationMin: paper.durationMin };
    }
  } else if (Array.isArray(body.questions) && body.questions.length > 0) {
    mark("validate");
    if (body.questions.length > 300) throw bad("validate", requestId, "Too many questions (max 300)");
    questions = body.questions.map((q, i) => ({
      number: q.questionNumber ?? i + 1,
      question: q.question ?? "",
      options: Array.isArray(q.options) ? q.options : [],
      correctAnswer: q.correctAnswer ?? "",
      explanation: q.explanation ?? "",
      subject: q.subject ?? "",
      sourceExam: q.sourceExam ?? "",
      year: q.year ?? null,
    }));
  } else if (Array.isArray(body.questionIds) && body.questionIds.length > 0) {
    mark("load-paper");
    const ids = body.questionIds.filter((n): n is number => Number.isInteger(n) && n > 0).slice(0, 300);
    const rows = await prisma.question.findMany({
      where: { id: { in: ids }, active: true },
      select: {
        id: true, question: true, options: true, correctAnswer: true, explanation: true,
        subject: { select: { nameEn: true } }, sourceExam: true, year: true, questionNumber: true,
      },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    questions = ids.map((id, i) => {
      const q = byId.get(id);
      if (!q) return null;
      return {
        number: q.questionNumber ?? i + 1,
        question: q.question ?? "",
        options: Array.isArray(q.options) ? (q.options as string[]) : [],
        correctAnswer: q.correctAnswer ?? "",
        explanation: q.explanation ?? "",
        subject: q.subject?.nameEn ?? "",
        sourceExam: q.sourceExam ?? "",
        year: q.year ?? null,
      };
    }).filter(Boolean) as QuestionSetPdfDocument["questions"];
  } else {
    throw bad("validate", requestId, "Provide paperId, questionIds, or questions");
  }

  if (questions.length === 0) {
    throw new PdfExportError(404, "No questions found for export", "PDF_EXPORT_EXAM_NOT_FOUND", "load-paper", requestId);
  }

  mark("build-document");
  const doc: QuestionSetPdfDocument = {
    title: title || "Question Paper",
    subtitle: subtitle || undefined,
    ecosystem: body.ecosystem || undefined,
    layoutMode,
    contentMode,
    meta: { year, totalQuestions: questions.length, durationMin: body.meta?.durationMin ?? null },
    questions,
  };

  mark("render");
  let result;
  try {
    result = await renderQuestionSetPdf(doc);
  } catch (renderErr) {
    // PdfExportError (e.g. PDF_EXPORT_FONT_ERROR raised inside the renderer)
    // is already classified with its own code/stage — re-throw as-is so the
    // client sees the specific failure instead of a generic render error.
    if (renderErr instanceof PdfExportError) throw renderErr;
    throw new PdfExportError(500, "PDF rendering failed", "PDF_EXPORT_RENDER_ERROR", "render", requestId);
  }

  mark("respond");
  const durationMs = getTime();
  log.info("question-bank-export.success", { requestId, userId, count: result.questionCount, bytes: result.byteSize, layoutMode, contentMode, durationMs });

  const res = new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Content-Length": String(result.byteSize),
      "Cache-Control": "private, no-store",
      "X-Request-Id": requestId,
      "X-Response-Time": `${durationMs}ms`,
    },
  });
  applySecurityHeaders(res);
  return res;
}

function handleError(err: unknown, requestId: string, getTime: () => number, stage: PdfExportStage): NextResponse {
  const durationMs = getTime();
  if (err instanceof PdfExportError) {
    console.error(`[question-bank-export] [${requestId}] ${err.pdfCode} at ${err.stage}: ${err.message}`);
    const res = NextResponse.json({ error: err.message, code: err.pdfCode, requestId, stage: err.stage }, { status: err.statusCode });
    res.headers.set("X-Request-Id", requestId);
    res.headers.set("X-Response-Time", `${durationMs}ms`);
    applySecurityHeaders(res);
    return res;
  }
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`[question-bank-export] [${requestId}] FAILED at ${stage}:`, msg);
  const res = NextResponse.json({ error: "PDF export failed. Please try again.", code: "PDF_EXPORT_INTERNAL_ERROR", requestId, stage }, { status: 500 });
  res.headers.set("X-Request-Id", requestId);
  res.headers.set("X-Response-Time", `${durationMs}ms`);
  applySecurityHeaders(res);
  return res;
}
