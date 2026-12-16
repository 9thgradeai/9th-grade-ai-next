/**
 * Pure-CSS print-ready HTML generator for Question Bank exports.
 *
 * Zero dependencies on Puppeteer / Playwright / Chromium. Builds a self-contained
 * HTML string (fonts loaded via Google Fonts @import) that the client prints
 * through a hidden iframe. Safe to import from both server routes and client
 * components — no `server-only`, no `window`/`document`, no `fs`.
 *
 * Question content (question / options / correctAnswer / explanation) is expected
 * to be pre-rendered HTML (math already converted via server-side KaTeX). Metadata
 * fields (title / subtitle / ecosystem / subject / sourceExam) are raw text and
 * are HTML-escaped internally.
 */

export type PrintLayout = "single" | "double" | "concise";
export type PrintContentMode = "questions_only" | "questions_answers" | "questions_answers_explanations";

export type PrintQuestion = {
  number: number;
  question: string;        // pre-rendered safe HTML
  options: string[];       // pre-rendered safe HTML
  correctAnswer: string;   // pre-rendered safe HTML
  explanation: string;     // pre-rendered safe HTML
  subject?: string;        // raw text (escaped)
  sourceExam?: string;     // raw text (escaped)
  year?: number | null;
};

export type PrintDocument = {
  title: string;           // raw text (escaped)
  subtitle?: string;       // raw text (escaped)
  ecosystem?: string;      // raw text (escaped)
  questions: PrintQuestion[];
  layout: PrintLayout;
  contentMode: PrintContentMode;
  meta?: { year?: number | null; totalQuestions?: number; durationMin?: number | null };
};

export type PrintResult = {
  html: string;
  filename: string;
};

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function optionLabel(i: number): string {
  return OPTION_LABELS[i] ?? String(i + 1);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeFilename(name: string): string {
  const base = name
    .normalize("NFC")
    .replace(/[^\w\u0980-\u09FF\s.-]+/g, "")
    .trim()
    .replace(/[\s]+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
  return base || "Question_Paper";
}

function buildFilename(doc: PrintDocument): string {
  const parts = [
    doc.ecosystem || "",
    doc.title,
    // The exam year is what distinguishes e.g. two papers of the same exam.
    doc.meta?.year ? String(doc.meta.year) : "",
    doc.layout === "concise" ? "Concise" : doc.layout === "double" ? "DoubleCol" : "SingleCol",
  ].filter(Boolean);
  return sanitizeFilename(parts.join("_")) + ".pdf";
}

function buildQuestion(q: PrintQuestion, idx: number, contentMode: PrintContentMode, layout: PrintLayout): string {
  const num = q.number || idx + 1;
  const text = q.question;
  const opts = q.options.filter((o) => o.length > 0);

  const isConcise = layout === "concise";
  const optFont = isConcise ? "7.6pt" : "9pt";
  const qFont = isConcise ? "8pt" : "10pt";

  const totalOptLen = opts.reduce((a, o) => a + o.length, 0);
  const inline = isConcise && opts.length <= 4 && totalOptLen <= 120;

  let optionsHtml = "";
  if (opts.length > 0) {
    if (inline) {
      const items = opts
        .map((o, i) => `<span class="opt-inline"><b>${optionLabel(i)})</b> ${o}</span>`)
        .join("");
      optionsHtml = `<div class="options options-inline" style="font-size:${optFont}">${items}</div>`;
    } else {
      const items = opts
        .map((o, i) => `<div class="opt"><span class="opt-key">${optionLabel(i)})</span><span class="opt-text">${o}</span></div>`)
        .join("");
      optionsHtml = `<div class="options options-grid" style="font-size:${optFont}">${items}</div>`;
    }
  }

  const showAnswer = contentMode === "questions_answers" || contentMode === "questions_answers_explanations";
  const showExpl = contentMode === "questions_answers_explanations";

  let answerHtml = "";
  if (showAnswer && q.correctAnswer) {
    answerHtml = `<div class="answer"><span class="answer-label">Ans:</span> <span class="answer-text">${q.correctAnswer}</span></div>`;
  }
  let explHtml = "";
  if (showExpl && q.explanation) {
    explHtml = `<div class="expl"><span class="expl-label">ব্যাখ্যা:</span> ${q.explanation}</div>`;
  }

  return `<section class="question-item">
  <div class="q-head" style="font-size:${qFont}">
    <span class="q-num">${num}.</span>
    <span class="q-text">${text}</span>
  </div>
  ${optionsHtml}
  ${answerHtml}
  ${explHtml}
</section>`;
}

function buildAnswerKey(doc: PrintDocument): string {
  const qs = doc.questions;
  if (qs.length === 0) return "";
  const cells = qs.map((q, i) => {
    const num = q.number || i + 1;
    let display = escapeHtml(q.correctAnswer);
    const opts = q.options;
    const idx = opts.findIndex((o) => o.trim() === q.correctAnswer.trim());
    if (idx >= 0) display = optionLabel(idx);
    else if (display.length > 18) display = display.slice(0, 16) + "…";
    return `<div class="ak-cell"><span class="ak-num">${num}</span><span class="ak-ans">${display}</span></div>`;
  }).join("");
  return `<section class="answer-key"><h2 class="ak-title">Answer Key</h2><div class="ak-grid">${cells}</div></section>`;
}

export function renderQuestionBankPrintHtml(doc: PrintDocument): PrintResult {
  const layout = doc.layout;
  const isConcise = layout === "concise";
  const isDouble = layout === "double" || layout === "concise";

  const title = escapeHtml(doc.title);
  const subtitle = doc.subtitle ? escapeHtml(doc.subtitle) : "";
  const ecosystem = doc.ecosystem ? escapeHtml(doc.ecosystem) : "";
  // Browsers use the document <title> as the default "Save as PDF" filename.
  // Keep it in sync with the server-computed, exam-specific filename.
  const filename = buildFilename(doc);
  const printTitle = escapeHtml(filename.replace(/\.pdf$/i, ""));
  const total = doc.questions.length;
  const year = doc.meta?.year ?? null;
  const duration = doc.meta?.durationMin ?? null;

  const metaParts = [
    ecosystem || null,
    year ? String(year) : null,
    `${total} Questions`,
    duration ? `${duration} min` : null,
  ].filter(Boolean);
  const metaLine = escapeHtml(metaParts.join(" · "));

  const questionsHtml = doc.questions
    .map((q, i) => buildQuestion(q, i, doc.contentMode, layout))
    .join("\n");

  const showAnswerKey = doc.contentMode === "questions_answers";
  const answerKeyHtml = showAnswerKey ? buildAnswerKey(doc) : "";

  const pageMargin = isConcise ? "6mm" : "8mm";
  const colCount = isDouble ? 2 : 1;
  const colGap = isConcise ? "4mm" : "6mm";
  const bodyFont = isConcise ? "8.5pt" : "10pt";
  const lineHeight = isConcise ? "1.22" : "1.4";
  const qPad = isConcise ? "1.5px 0" : "6px 0";
  const qMarginTop = isConcise ? "2px" : "6px";
  const headerPad = isConcise ? "2px 0 4px 0" : "8px 0 10px 0";
  const headerMargin = isConcise ? "0 0 4px 0" : "0 0 10px 0";
  const titleFont = isConcise ? "10pt" : "15pt";
  const subFont = isConcise ? "7.5pt" : "9.5pt";
  const metaFont = isConcise ? "7pt" : "9pt";

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${printTitle}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Noto+Sans+Bengali:wght@400;700&display=swap');
@page { size: A4; margin: ${pageMargin}; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: 'Inter', 'Noto Sans Bengali', 'Noto Sans', sans-serif;
  font-size: ${bodyFont};
  line-height: ${lineHeight};
  color: #0f172a;
  print-color-adjust: exact;
}
.header {
  border-bottom: 0.6pt solid #334155;
  padding: ${headerPad};
  margin: ${headerMargin};
  break-inside: avoid;
}
.title {
  font-size: ${titleFont};
  font-weight: 700;
  margin: 0;
  line-height: 1.2;
}
.subtitle { font-size: ${subFont}; color: #334155; margin-top: 1px; }
.meta { font-size: ${metaFont}; color: #475569; margin-top: 2px; }
.content { column-count: ${colCount}; column-gap: ${colGap}; }
.question-item {
  break-inside: avoid;
  page-break-inside: avoid;
  padding: ${qPad};
  margin-top: ${qMarginTop};
  border-top: ${isConcise ? "0.3pt solid #e2e8f0" : "0.5pt solid #e2e8f0"};
}
.question-item:first-child { border-top: none; margin-top: 0; }
.q-head { display: flex; gap: 6px; align-items: flex-start; }
.q-num { font-weight: 700; min-width: 22px; flex: 0 0 auto; }
.q-text { flex: 1 1 auto; }
.options { margin-top: 4px; color: #1e293b; }
.options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 10px; padding-left: 28px; }
.opt { display: flex; gap: 3px; align-items: flex-start; min-width: 0; }
.opt-key { font-weight: 600; flex: 0 0 auto; }
.opt-text { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.options-inline { white-space: normal; overflow-wrap: anywhere; }
.answer { margin-top: 5px; padding-left: 28px; font-size: 9pt; color: #065f46; }
.answer-label { font-weight: 700; }
.expl { margin-top: 4px; padding-left: 28px; font-size: 8.8pt; color: #334155; }
.expl-label { font-weight: 700; color: #1e293b; }

.answer-key { break-before: page; margin-top: 6px; }
.ak-title { font-size: 11pt; margin: 0 0 6px 0; font-weight: 700; }
.ak-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px 4px; font-size: 8pt; }
.ak-cell { display: flex; gap: 3px; padding: 2px 3px; border: 0.4pt solid #e2e8f0; border-radius: 2px; align-items: baseline; }
.ak-num { color: #64748b; min-width: 14px; text-align: right; font-variant-numeric: tabular-nums; }
.ak-ans { font-weight: 700; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@media print {
  body { print-color-adjust: exact; }
}
</style>
</head>
<body>
  <header class="header">
    <h1 class="title">${title}</h1>
    ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ""}
    <div class="meta">${metaLine}</div>
  </header>
  <main class="content">
    ${questionsHtml}
  </main>
  ${answerKeyHtml}
</body>
</html>`;

  return { html, filename };
}
