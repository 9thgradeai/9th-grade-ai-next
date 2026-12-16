/* HTML building utilities for question-set print output.
 * Pure string builders — no Chromium, no Puppeteer, no Playwright.
 * Kept for reuse by other server-side PDF/print surfaces.
 */
import "server-only";
import fs from "fs";
import path from "path";
import type { QuestionSetPdfDocument, PdfLayoutMode, PdfContentMode } from "./questionSetPdfTypes";
import { PdfExportError } from "./examPdfErrors";
import { renderMathHtml, katexInlineCss } from "./mathHtml";
import { normalizePdfText } from "./questionSetNormalize";

// ---------- font loading (local, base64, cached) ----------
let _fontCache: Record<string, string> | null = null;
function loadFontB64(file: string): string {
  if (_fontCache && _fontCache[file]) return _fontCache[file];
  const candidates = [
    path.join(process.cwd(), "public", "fonts", file),
    path.join(process.cwd(), "fonts", file),
  ];
  const p = candidates.find((c) => fs.existsSync(c));
  if (!p) throw new PdfExportError(500, `Font missing: ${file}`, "PDF_EXPORT_FONT_ERROR", "render", "unknown");
  const b64 = fs.readFileSync(p).toString("base64");
  if (!_fontCache) _fontCache = {};
  _fontCache[file] = b64;
  return b64;
}

function fontFacesCss(): string {
  const reg = loadFontB64("NotoSansBengali-Regular.ttf");
  const bold = loadFontB64("NotoSansBengali-Bold.ttf");
  const latinReg = loadFontB64Fallback("NotoSans-Regular.ttf");
  const latinBold = loadFontB64Fallback("NotoSans-Bold.ttf");
  const math = loadFontB64Fallback("NotoSansMath.ttf");
  const sym = loadFontB64Fallback("NotoSansSymbols2.ttf");
  return `
@font-face{font-family:'Noto Sans Bengali';src:url(data:font/ttf;base64,${reg}) format('truetype');font-weight:400;font-style:normal;font-display:block;}
@font-face{font-family:'Noto Sans Bengali';src:url(data:font/ttf;base64,${bold}) format('truetype');font-weight:700;font-style:normal;font-display:block;}
@font-face{font-family:'Noto Sans';src:url(data:font/ttf;base64,${latinReg}) format('truetype');font-weight:400;font-style:normal;font-display:block;}
@font-face{font-family:'Noto Sans';src:url(data:font/ttf;base64,${latinBold}) format('truetype');font-weight:700;font-style:normal;font-display:block;}
@font-face{font-family:'Noto Sans Math';src:url(data:font/ttf;base64,${math}) format('truetype');font-weight:400;font-style:normal;font-display:block;}
@font-face{font-family:'Noto Sans Symbols 2';src:url(data:font/ttf;base64,${sym}) format('truetype');font-weight:400;font-style:normal;font-display:block;}
`;
}
function loadFontB64Fallback(file: string): string {
  if (_fontCache && _fontCache[file]) return _fontCache[file];
  const p = path.join(process.cwd(), "fonts", file);
  if (!fs.existsSync(p)) return "";
  const b64 = fs.readFileSync(p).toString("base64");
  if (!_fontCache) _fontCache = {};
  _fontCache[file] = b64;
  return b64;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function optionLabel(i: number): string {
  return OPTION_LABELS[i] ?? String(i + 1);
}

function clean(s: unknown): string {
  return normalizePdfText(s);
}

function buildQuestionHtml(q: QuestionSetPdfDocument["questions"][number], idx: number, contentMode: PdfContentMode, layout: PdfLayoutMode): string {
  const num = q.number || idx + 1;
  const text = clean(q.question);
  const opts = (q.options || []).map((o) => clean(o)).filter((o) => o.length > 0);
  const answer = clean(q.correctAnswer);
  const expl = clean(q.explanation);

  const isConcise = layout === "concise";
  const optFont = isConcise ? "7.6pt" : "9pt";
  const qFont = isConcise ? "8pt" : "10.5pt";

  const totalOptLen = opts.reduce((a, o) => a + o.length, 0);
  const inline = isConcise && opts.length <= 4 && totalOptLen <= 120;
  let optionsHtml = "";
  if (opts.length > 0) {
    if (inline) {
      const items = opts
        .map((o, i) => `<span class="opt-inline"><b>${optionLabel(i)})</b> ${renderMathHtml(o)}</span>`)
        .join("");
      optionsHtml = `<div class="options options-inline" style="font-size:${optFont}">${items}</div>`;
    } else {
      const items = opts
        .map((o, i) => `<div class="opt"><span class="opt-key">${optionLabel(i)})</span><span class="opt-text">${renderMathHtml(o)}</span></div>`)
        .join("");
      optionsHtml = `<div class="options options-grid" style="font-size:${optFont}">${items}</div>`;
    }
  }

  const showAnswer = contentMode === "questions_answers" || contentMode === "questions_answers_explanations";
  const showExpl = contentMode === "questions_answers_explanations";

  let answerHtml = "";
  if (showAnswer && answer) {
    answerHtml = `<div class="answer"><span class="answer-label">Ans:</span> <span class="answer-text">${renderMathHtml(answer)}</span></div>`;
  }
  let explHtml = "";
  if (showExpl && expl) {
    explHtml = `<div class="expl"><span class="expl-label">ব্যাখ্যা:</span> ${renderMathHtml(expl)}</div>`;
  }

  return `<section class="q">
  <div class="q-head" style="font-size:${qFont}">
    <span class="q-num">${num}.</span>
    <span class="q-text">${renderMathHtml(text)}</span>
  </div>
  ${optionsHtml}
  ${answerHtml}
  ${explHtml}
</section>`;
}

function buildAnswerKeyHtml(doc: QuestionSetPdfDocument): string {
  const qs = doc.questions;
  if (qs.length === 0) return "";
  const cells = qs.map((q, i) => {
    const num = q.number || i + 1;
    const ans = clean(q.correctAnswer);
    let display = ans;
    const opts = (q.options || []).map((o) => clean(o));
    const idx = opts.findIndex((o) => o.trim() === ans.trim());
    if (idx >= 0) display = optionLabel(idx);
    else if (ans.length > 18) display = ans.slice(0, 16) + "…";
    return `<div class="ak-cell"><span class="ak-num">${num}</span><span class="ak-ans">${escapeHtml(display)}</span></div>`;
  }).join("");
  return `<section class="answer-key"><h2 class="ak-title">Answer Key</h2><div class="ak-grid">${cells}</div></section>`;
}

function buildHtml(doc: QuestionSetPdfDocument): string {
  const layout = doc.layoutMode;
  const isConcise = layout === "concise";
  const isDouble = layout === "double" || layout === "concise";
  const title = escapeHtml(clean(doc.title) || "Question Paper");
  const subtitle = escapeHtml(clean(doc.subtitle));
  const ecosystem = escapeHtml(clean(doc.ecosystem));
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
    .map((q, i) => buildQuestionHtml(q, i, doc.contentMode, layout))
    .join("\n");

  const showAnswerKey = doc.contentMode === "questions_answers";
  const answerKeyHtml = showAnswerKey ? buildAnswerKeyHtml(doc) : "";

  const pageMargin = isConcise ? "8mm 9mm 8mm 9mm" : "14mm 14mm 14mm 14mm";
  const colCount = isDouble ? 2 : 1;
  const colGap = isConcise ? "5mm" : "10mm";
  const colRule = isDouble ? "0.5pt solid #cbd5e1" : "none";
  const bodyFont = isConcise ? "7.8pt" : "10.5pt";
  const lineHeight = isConcise ? "1.16" : "1.45";
  const qPad = isConcise ? "1.5px 0 2px 0" : "6px 0 8px 0";
  const qMarginTop = isConcise ? "2px" : "6px";
  const headerPad = isConcise ? "2px 0 3px 0" : "8px 0 10px 0";
  const headerMargin = isConcise ? "0 0 4px 0" : "0 0 10px 0";

  return `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${title}</title>
<style>
${fontFacesCss()}
${katexInlineCss()}
@page { size: A4; margin: ${pageMargin}; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: 'Inter', 'Calibri', 'Noto Sans Bengali', 'Noto Sans', 'Noto Sans Math', 'Noto Sans Symbols 2', sans-serif;
  font-size: ${bodyFont};
  line-height: ${lineHeight};
  color: #0f172a;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  font-kerning: normal;
  text-rendering: optimizeLegibility;
}
.header {
  border-bottom: 0.6pt solid #334155;
  padding: ${headerPad};
  margin: ${headerMargin};
  break-inside: avoid;
}
.title {
  font-size: ${isConcise ? "9.5pt" : "15pt"};
  font-weight: 700;
  margin: 0;
  line-height: 1.2;
  letter-spacing: 0;
}
.subtitle { font-size: ${isConcise ? "7.2pt" : "9.5pt"}; color: #334155; margin-top: 1px; }
.meta { font-size: ${isConcise ? "6.8pt" : "9pt"}; color: #475569; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.content { column-count: ${colCount}; column-gap: ${colGap}; column-rule: ${colRule}; }
.q {
  break-inside: avoid;
  page-break-inside: avoid;
  -webkit-column-break-inside: avoid;
  padding: ${qPad};
  margin-top: ${qMarginTop};
  border-top: ${isConcise ? "0.3pt solid #e2e8f0" : "0.5pt solid #e2e8f0"};
}
.q:first-child { border-top: none; margin-top: 0; padding-top: 0; }
.q-head { display: flex; gap: ${isConcise ? "3px" : "6px"}; align-items: flex-start; font-weight: 400; }
.q-num { font-weight: 700; min-width: ${isConcise ? "14px" : "22px"}; flex: 0 0 auto; }
.q-text { flex: 1 1 auto; }
.options { margin-top: ${isConcise ? "1px" : "4px"}; color: #1e293b; }
.options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: ${isConcise ? "0 6px" : "2px 10px"}; padding-left: ${isConcise ? "17px" : "28px"}; }
.options-inline { padding-left: ${isConcise ? "17px" : "28px"}; display: flex; flex-wrap: wrap; gap: ${isConcise ? "1px 8px" : "2px 14px"}; }
.opt { display: flex; gap: 3px; align-items: flex-start; min-width: 0; }
.opt-key { font-weight: 600; flex: 0 0 auto; }
.opt-text { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.opt-inline { white-space: normal; overflow-wrap: anywhere; }
.answer { margin-top: ${isConcise ? "1px" : "5px"}; padding-left: ${isConcise ? "17px" : "28px"}; font-size: ${isConcise ? "7.2pt" : "9pt"}; color: #065f46; }
.answer-label { font-weight: 700; }
.expl { margin-top: ${isConcise ? "1px" : "4px"}; padding-left: ${isConcise ? "17px" : "28px"}; font-size: ${isConcise ? "6.8pt" : "8.8pt"}; color: #334155; }
.expl-label { font-weight: 700; color: #1e293b; }

.answer-key { break-before: page; margin-top: 6px; }
.ak-title { font-size: 11pt; margin: 0 0 6px 0; font-weight: 700; }
.ak-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px 4px; font-size: 8pt; }
.ak-cell { display: flex; gap: 3px; padding: 2px 3px; border: 0.4pt solid #e2e8f0; border-radius: 2px; align-items: baseline; }
.ak-num { color: #64748b; min-width: 14px; text-align: right; font-variant-numeric: tabular-nums; }
.ak-ans { font-weight: 700; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.katex { font-size: 1em; }
.katex-display { margin: 0.2em 0; }

@media print {
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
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

function buildFilename(doc: QuestionSetPdfDocument): string {
  const parts = [
    doc.ecosystem || "",
    clean(doc.title),
    doc.layoutMode === "concise" ? "Concise" : doc.layoutMode === "double" ? "DoubleCol" : "SingleCol",
  ].filter(Boolean);
  return sanitizeFilename(parts.join("_")) + ".pdf";
}

export function getQuestionSetFontStatus() {
  const pub = (f: string) => fs.existsSync(path.join(process.cwd(), "public", "fonts", f));
  const f = (n: string) => fs.existsSync(path.join(process.cwd(), "fonts", n));
  return {
    bengaliRegular: pub("NotoSansBengali-Regular.ttf"),
    bengaliBold: pub("NotoSansBengali-Bold.ttf"),
    latinRegular: f("NotoSans-Regular.ttf"),
    latinBold: f("NotoSans-Bold.ttf"),
  };
}
