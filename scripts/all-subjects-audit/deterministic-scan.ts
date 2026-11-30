/**
 * Read-only deterministic forensic scan over the complete question inventory.
 *
 * Uses the canonical repository gate (scanMca) plus explicit structural,
 * mathematical, Unicode and taxonomy checks. Emits the per-finding CSVs
 * required by the all-subjects audit. No database writes, no repairs applied.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { scanMca, type GateIssue, type McaInput } from "../qb-forensics/import-gate";

const ROOT = path.resolve(
  process.cwd(),
  process.env.AUDIT_ROOT ?? "reports/question-bank-forensic-audit/all-subjects-quality-audit",
);

type InventoryRow = {
  id: number;
  ecosystemCode: string | null;
  subjectId: number;
  subjectNameEn: string | null;
  topicId: number | null;
  topic: string | null;
  subtopic: string | null;
  path: string | null;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string;
  questionType: string;
  correctAnswers: unknown;
  statements: unknown;
  media: unknown;
  difficulty: string;
  examCategory: string | null;
  examName: string | null;
  paperId: number | null;
  paperProvenance: string | null;
  sourceExam: string;
  active: boolean;
  auditStatus: string;
  language: string;
  optionsArray: string[];
  correctAnswersArray: string[];
  statementsArray: string[];
  mediaArray: unknown[];
};

type Finding = {
  questionId: number;
  ecosystem: string;
  subjectId: number;
  subject: string;
  topicId: string;
  topic: string;
  subtopic: string;
  examCategory: string;
  language: string;
  active: boolean;
  auditStatus: string;
  originalIssue: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  investigationResult: string;
  evidence: string;
  proposedCorrection: string;
  verificationStatus: string;
  repairApplied: "NO";
};

const COLUMNS = [
  "questionId", "ecosystem", "subjectId", "subject", "topicId", "topic", "subtopic",
  "examCategory", "language", "active", "auditStatus", "originalIssue", "severity",
  "investigationResult", "evidence", "proposedCorrection", "verificationStatus", "repairApplied",
] as const;

const ANSWER_CODES = new Set([
  "ANSWER_MISMATCH", "ANSWER_NOT_IN_OPTIONS", "BARE_LETTER_ANSWER", "EMPTY_ANSWER",
  "MULTI_TOO_FEW_ANSWERS", "BAD_QUESTION_TYPE", "AMBIGUOUS_ANSWER_DUPLICATE_OPTION",
]);
const STRUCTURAL_CODES = new Set([
  "EMPTY_QUESTION", "EMPTY_OPTION", "WRONG_OPTION_COUNT", "DUPLICATE_OPTION",
  "EMBEDDED_QA_BLOCK", "QUESTION_SCAFFOLD", "QUESTION_HEADER_LEAK", "EXPLANATION_SCAFFOLD",
  "OPTION_MARKER_LEAK",
]);
const MATH_CODES = new Set(["MATH_LITERAL_LATEX", "MATH_UNBALANCED_DOLLAR", "MATH_KATEX_ERROR"]);
const UNICODE_CODES = new Set([
  "REPLACEMENT_CHAR", "MOJIBAKE", "DOUBLE_ENCODING", "CONTROL_CHAR", "NON_NFC",
  "NON_STANDARD_SPACE", "VISUAL_ORDER_BANGLA", "FOREIGN_SCRIPT", "MANGLED_HEADER",
]);
const QUALITY_CODES = new Set(["EMPTY_EXPLANATION", "EXPLANATION_SCAFFOLD", "QUESTION_SCAFFOLD", "QUESTION_HEADER_LEAK"]);
const CRITICAL_CODES = new Set(["ANSWER_MISMATCH", "ANSWER_NOT_IN_OPTIONS", "EMPTY_QUESTION", "EMPTY_OPTION", "EMPTY_ANSWER", "BAD_QUESTION_TYPE"]);
const HIGH_CODES = new Set([
  "WRONG_OPTION_COUNT", "EMBEDDED_QA_BLOCK", "MATH_LITERAL_LATEX", "MATH_KATEX_ERROR",
  "MOJIBAKE", "DOUBLE_ENCODING", "REPLACEMENT_CHAR", "BARE_LETTER_ANSWER", "DUPLICATE_OPTION",
]);

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows: Finding[]): string {
  return [COLUMNS.join(","), ...rows.map((row) => COLUMNS.map((column) => csvCell(row[column])).join(","))].join("\n");
}

function severityFor(code: string, fatal: boolean): Finding["severity"] {
  if (CRITICAL_CODES.has(code)) return "CRITICAL";
  if (HIGH_CODES.has(code)) return "HIGH";
  return fatal ? "MEDIUM" : "LOW";
}

function makeFinding(row: InventoryRow, code: string, issue: GateIssue | undefined, kind: string): Finding {
  const detail = issue?.detail ?? kind;
  const field = issue?.field ?? "row";
  return {
    questionId: row.id,
    ecosystem: row.ecosystemCode ?? "UNKNOWN",
    subjectId: row.subjectId,
    subject: row.subjectNameEn ?? `subject-${row.subjectId}`,
    topicId: row.topicId === null ? "" : String(row.topicId),
    topic: row.topic ?? "",
    subtopic: row.subtopic ?? "",
    examCategory: row.examCategory ?? "UNCATEGORIZED",
    language: row.language,
    active: row.active,
    auditStatus: row.auditStatus,
    originalIssue: code,
    severity: severityFor(code, issue?.fatal ?? false),
    investigationResult: `DETERMINISTIC_FINDING_PENDING_ACADEMIC_VERIFICATION (${kind})`,
    evidence: `scanMca:${code}; field=${field}; ${detail}`,
    proposedCorrection: "NOT_PROPOSED_WITHOUT_EVIDENCE",
    verificationStatus: "UNVERIFIED",
    repairApplied: "NO",
  };
}

function hasMathSignal(text: string): boolean {
  return /(=|÷|×|\d+\s*[\+\-\*\/]\s*\d+|[√π°⁰¹²³⁴⁵⁶⁷⁸⁹]|লogs?|sin|cos|tan|log|lim|∫|∑)/iu.test(text);
}

function hasBrokenMediaRef(row: InventoryRow): boolean {
  const refs = JSON.stringify(row.mediaArray ?? []);
  return /\b(?:src|href|url)\s*=\s*["'][^"']*\.(?:png|jpe?g|gif|svg)/i.test(refs) && !/^\[/.test(refs);
}

async function main(): Promise<void> {
  await mkdir(ROOT, { recursive: true });
  const inventory = JSON.parse(await readFile(path.join(ROOT, "inventory-full.json"), "utf8")) as {
    rows: InventoryRow[];
  };

  const buckets: Record<string, Finding[]> = {
    answer: [],
    structural: [],
    math: [],
    english: [],
    bangla: [],
    academic: [],
    factual: [],
    unicode: [],
    quality: [],
  };
  const gateVerdicts: Record<string, number> = { ACCEPT: 0, REJECT: 0 };
  const codeCounts: Record<string, number> = {};
  let rowsWithFindings = 0;

  for (const row of inventory.rows) {
    const input: McaInput = {
      question: row.question,
      options: row.optionsArray,
      correctAnswer: row.correctAnswer,
      explanation: row.explanation,
      questionType: row.questionType,
      correctAnswers: row.correctAnswersArray,
      statements: row.statementsArray,
    };
    const gate = scanMca(input);
    gateVerdicts[gate.verdict] = (gateVerdicts[gate.verdict] ?? 0) + 1;
    if (gate.issues.length > 0) rowsWithFindings += 1;
    for (const issue of gate.issues) codeCounts[issue.code] = (codeCounts[issue.code] ?? 0) + 1;

    for (const issue of gate.issues) {
      const code = String(issue.code);
      const finding = makeFinding(row, code, issue, "canonical gate");
      if (ANSWER_CODES.has(code)) buckets.answer.push(finding);
      if (STRUCTURAL_CODES.has(code)) buckets.structural.push(finding);
      if (MATH_CODES.has(code)) buckets.math.push(finding);
      if (UNICODE_CODES.has(code)) buckets.unicode.push(finding);
      if (QUALITY_CODES.has(code)) buckets.quality.push(finding);

      if (row.language === "ENGLISH" || row.subjectId === 602 || row.subjectId === 4959) {
        buckets.english.push(finding);
      }
      if (row.language === "BANGLA" || row.language === "BILINGUAL") {
        buckets.bangla.push(finding);
      }
    }

    const allText = [row.question, row.explanation, ...row.optionsArray].join(" ");
    if (hasMathSignal(allText) && !gate.issues.some((issue) => MATH_CODES.has(String(issue.code)))) {
      buckets.math.push(
        makeFinding(
          row,
          "MATH_SIGNAL_REQUIRES_MANUAL_CHECK",
          undefined,
          `math indicators present; gate did not report a rendering defect (${row.subjectId}:${row.topic ?? ""})`,
        ),
      );
    }
    if (hasBrokenMediaRef(row)) {
      buckets.structural.push(
        makeFinding(row, "BROKEN_MEDIA_REFERENCE", undefined, "media JSON contains an inline HTML asset reference"),
      );
    }
    if (!row.topic || !row.topic.trim()) {
      buckets.quality.push(makeFinding(row, "TOPIC_MISSING", undefined, "question.topic is empty"));
      buckets.academic.push(makeFinding(row, "TOPIC_MISSING", undefined, "taxonomy path incomplete"));
    }
    if (!row.examCategory) {
      buckets.academic.push(makeFinding(row, "EXAM_CATEGORY_UNCATEGORIZED", undefined, "no examId/paperId category linkage"));
    }
    if (row.sourceExam && !/bvcs|bb|bank|bcs|ই|বি|ব্যাংক/i.test(row.sourceExam)) {
      buckets.academic.push(makeFinding(row, "SOURCE_EXAM_LABEL_UNRECOGNIZED", undefined, `sourceExam=${row.sourceExam}`));
    }
  }

  const outputs: Record<string, string> = {
    "ANSWER-KEY-AND-MAPPING-AUDIT.csv": toCsv(buckets.answer),
    "EMPTY-OPTION-AND-STRUCTURAL-AUDIT.csv": toCsv(buckets.structural),
    "MATHEMATICAL-AND-LATEX-AUDIT.csv": toCsv(buckets.math),
    "ENGLISH-LANGUAGE-AND-LITERATURE-AUDIT.csv": toCsv(buckets.english),
    "BANGLA-LANGUAGE-AND-LITERATURE-AUDIT.csv": toCsv(buckets.bangla),
    "SUBJECT-SPECIFIC-ACADEMIC-FINDINGS.csv": toCsv(buckets.academic),
    "UNICODE-AND-RENDERING-AUDIT.csv": toCsv(buckets.unicode),
    "QUESTION-QUALITY-AND-TAXONOMY-AUDIT.csv": toCsv(buckets.quality),
    "FACTUAL-SOURCE-VERIFICATION.csv": toCsv(buckets.factual),
  };
  for (const [name, content] of Object.entries(outputs)) {
    await writeFile(path.join(ROOT, name), `${content}\n`, "utf8");
  }

  await writeFile(
    path.join(ROOT, "machine-scan-summary.json"),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        rowsScanned: inventory.rows.length,
        gateVerdicts,
        rowsWithGateFindings: rowsWithFindings,
        gateIssueCounts: Object.fromEntries(Object.entries(codeCounts).sort(([a], [b]) => a.localeCompare(b))),
        findingRowsByReport: Object.fromEntries(Object.entries(buckets).map(([key, rows]) => [key, rows.length])),
        note: "Deterministic findings are evidence of defects, not academic verification. No repair was applied.",
      },
      null,
      2,
    )}\n`,
    "utf8",
  );

  console.log(
    JSON.stringify(
      {
        rowsScanned: inventory.rows.length,
        gateVerdicts,
        rowsWithGateFindings: rowsWithFindings,
        findingRowsByReport: Object.fromEntries(Object.entries(buckets).map(([key, rows]) => [key, rows.length])),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
