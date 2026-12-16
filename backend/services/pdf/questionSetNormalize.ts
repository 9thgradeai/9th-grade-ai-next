/* Pre-render Unicode & math normalizer for question-set PDFs.
 * Runs on every question/option/explanation string before HTML rendering.
 * - NFC normalization (Bengali vowel signs never detach)
 * - Markdown blanks (\_) -> _____
 * - Common LaTeX commands -> clean Unicode (or left for KaTeX when in $...$)
 * - Strips stray control/replacement chars
 */
import "server-only";

const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const REPLACEMENT_RE = /\uFFFD/g;
// Lone surrogates (invalid in UTF-8)
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

// Markdown blank patterns: \_ \_\_ \_\_\_ or escaped underscores used as blanks
const MD_BLANK_RE = /(?:\\_|_){2,}/g;
// Single escaped underscore used as blank placeholder (common in imports)
const SINGLE_ESC_BLANK_RE = /\\_/g;

function normalizeLatexToUnicode(s: string): string {
  // Don't mangle content inside $...$ math spans — KaTeX will render those.
  // We only convert raw LaTeX commands that appear outside $ delimiters.
  const parts: string[] = [];
  let buf = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "$") {
      // flush plain buffer with unicode conversions
      parts.push(convertRawLatex(buf));
      buf = "";
      // capture math span as-is
      const isDouble = s[i + 1] === "$";
      const delim = isDouble ? "$$" : "$";
      const end = s.indexOf(delim, i + delim.length);
      if (end !== -1) {
        const span = s.slice(i, end + delim.length);
        parts.push(span);
        i = end + delim.length - 1;
      } else {
        // unmatched delimiter, treat literally
        parts.push(s[i]);
      }
    } else {
      buf += s[i];
    }
  }
  parts.push(convertRawLatex(buf));
  return parts.join("");
}

function convertRawLatex(s: string): string {
  let out = s;
  // Common LaTeX commands -> Unicode
  out = out.replace(/\\sqrt\s*\{([^{}]+)\}/g, "√($1)");
  out = out.replace(/\\sqrt\s*/g, "√");
  out = out.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "($1/$2)");
  out = out.replace(/\\times\b/g, "×");
  out = out.replace(/\\cdot\b/g, "·");
  out = out.replace(/\\div\b/g, "÷");
  out = out.replace(/\\pm\b/g, "±");
  out = out.replace(/\\leq\b/g, "≤");
  out = out.replace(/\\geq\b/g, "≥");
  out = out.replace(/\\neq\b/g, "≠");
  out = out.replace(/\\approx\b/g, "≈");
  out = out.replace(/\\implies\b/g, "⇒");
  out = out.replace(/\\Rightarrow\b/g, "⇒");
  out = out.replace(/\\rightarrow\b/g, "→");
  out = out.replace(/\\leftarrow\b/g, "←");
  out = out.replace(/\\Leftarrow\b/g, "⇐");
  out = out.replace(/\\leftrightarrow\b/g, "↔");
  out = out.replace(/\\infty\b/g, "∞");
  out = out.replace(/\\pi\b/g, "π");
  out = out.replace(/\\alpha\b/g, "α");
  out = out.replace(/\\beta\b/g, "β");
  out = out.replace(/\\theta\b/g, "θ");
  out = out.replace(/\\degree\b/g, "°");
  // Degree syntax: 90^\circ / 90^{\circ} -> 90° (consume the caret, not just the command)
  out = out.replace(/\^\s*\\circ\b/g, "°");
  out = out.replace(/\^\s*\{\s*\\circ\s*\}/g, "°");
  out = out.replace(/\\circ\b/g, "°");
  out = out.replace(/\\triangle\b/g, "△");
  out = out.replace(/\\angle\b/g, "∠");
  out = out.replace(/\\parallel\b/g, "∥");
  out = out.replace(/\\perp\b/g, "⊥");
  out = out.replace(/\\therefore\b/g, "∴");
  out = out.replace(/\\because\b/g, "∵");
  // Superscripts: ^{2} ^2 ^{3} (must follow a base char — avoid mangling filenames)
  out = out.replace(/([A-Za-z0-9)\]}])\^\{2\}/g, "$1²");
  out = out.replace(/([A-Za-z0-9)\]}])\^2\b/g, "$1²");
  out = out.replace(/([A-Za-z0-9)\]}])\^\{3\}/g, "$1³");
  out = out.replace(/([A-Za-z0-9)\]}])\^3\b/g, "$1³");
  // Strip leftover simple LaTeX braces around single tokens that were converted
  out = out.replace(/\\([%#&])/g, "$1");
  // Remaining \text{...} -> ...
  out = out.replace(/\\text\{([^{}]*)\}/g, "$1");
  out = out.replace(/\\mathrm\{([^{}]*)\}/g, "$1");
  out = out.replace(/\\mathbf\{([^{}]*)\}/g, "$1");
  // Remove stray backslash commands we didn't map (keep content) — conservative
  // (leave alone to avoid mangling Bengali backslashes which shouldn't exist anyway)
  return out;
}

export function normalizePdfText(input: unknown): string {
  if (input === null || input === undefined) return "";
  let s = typeof input === "string" ? input : String(input);
  // 1. Unicode NFC — composes Bengali vowel signs/conjuncts canonically
  s = s.normalize("NFC");
  // 2. Strip control / replacement chars
  s = s.replace(CONTROL_RE, "");
  s = s.replace(REPLACEMENT_RE, "");
  s = s.replace(LONE_SURROGATE_RE, "");
  // 3. Markdown blanks -> visible blank line
  s = s.replace(MD_BLANK_RE, "_____");
  s = s.replace(SINGLE_ESC_BLANK_RE, "_____");
  // 4. LaTeX -> Unicode (outside $...$ math spans)
  s = normalizeLatexToUnicode(s);
  // 5. Collapse exotic spaces but preserve normal space/newline
  s = s.replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ");
  // 6. Trim trailing spaces per line
  s = s.replace(/[ \t]+$/gm, "").trim();
  return s;
}

/** Normalize a question record's text-bearing fields. */
export function normalizeQuestionForPdf<T extends {
  question?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
  explanation?: unknown;
  subject?: unknown;
  topic?: unknown;
  subtopic?: unknown;
  sourceExam?: unknown;
}>(q: T) {
  const options = Array.isArray(q.options)
    ? (q.options as unknown[]).map((o) => normalizePdfText(o)).filter((o) => o.length > 0)
    : [];
  return {
    question: normalizePdfText(q.question),
    options,
    correctAnswer: normalizePdfText(q.correctAnswer),
    explanation: normalizePdfText(q.explanation),
    subject: normalizePdfText(q.subject),
    topic: normalizePdfText(q.topic),
    subtopic: normalizePdfText(q.subtopic),
    sourceExam: normalizePdfText(q.sourceExam),
  };
}
