/**
 * Read-only dry-run repair manifest generator.
 *
 * Collects every deterministic finding into a single per-question manifest with
 * classification, proposed correction, dependency (historical attempt) counts
 * and explicit "repairApplied = NO". This script never modifies the database
 * or any question. It writes only the all-subjects evidence directory.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(
  process.cwd(),
  process.env.AUDIT_ROOT ?? "reports/question-bank-forensic-audit/all-subjects-quality-audit",
);

type InventoryRow = {
  id: number;
  ecosystemCode: string | null;
  subjectId: number;
  subjectNameEn: string | null;
  topic: string | null;
  question: string;
  optionsArray: string[];
  correctAnswer: string;
  explanation: string;
  language: string;
  examCategory: string | null;
  active: boolean;
  auditStatus: string;
  attempts: number;
};

type Finding = Record<string, string>;

const FINDING_FILES = [
  "ANSWER-KEY-AND-MAPPING-AUDIT.csv",
  "EMPTY-OPTION-AND-STRUCTURAL-AUDIT.csv",
  "MATHEMATICAL-AND-LATEX-AUDIT.csv",
  "ENGLISH-LANGUAGE-AND-LITERATURE-AUDIT.csv",
  "BANGLA-LANGUAGE-AND-LITERATURE-AUDIT.csv",
  "SUBJECT-SPECIFIC-ACADEMIC-FINDINGS.csv",
  "UNICODE-AND-RENDERING-AUDIT.csv",
  "QUESTION-QUALITY-AND-TAXONOMY-AUDIT.csv",
];

function parseCsv(text: string): Finding[] {
  const lines = text.trim().split("\n");
  const header = lines.shift()!.replace(/^\uFEFF/, "").split(",");
  return lines.map((line) => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]!;
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i += 1; }
        else inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) { cells.push(current); current = ""; }
      else current += ch;
    }
    cells.push(current);
    return Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ""]));
  });
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[\",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function classification(issues: string[]): string {
  if (issues.some((code) => ["ANSWER_MISMATCH", "EMPTY_OPTION", "EMPTY_QUESTION", "WRONG_OPTION_COUNT", "EMPTY_ANSWER", "BAD_QUESTION_TYPE"].includes(code))) {
    return "NEEDS_HUMAN_REVIEW";
  }
  if (issues.some((code) => ["MATH_LITERAL_LATEX", "MATH_UNBALANCED_DOLLAR", "MATH_KATEX_ERROR"].includes(code))) {
    return "NEEDS_HUMAN_REVIEW";
  }
  if (issues.every((code) => ["NON_NFC", "NON_STANDARD_SPACE"].includes(code))) {
    return "SAFE_TO_REPAIR_PENDING_SEMANTIC_CHECK";
  }
  if (issues.every((code) => ["TOPIC_MISSING", "EXAM_CATEGORY_UNCATEGORIZED"].includes(code))) {
    return "NEEDS_TAXONOMY_REVIEW";
  }
  return "CONFIRMED_DEFECT_PENDING_ACADEMIC_VERIFICATION";
}

function proposedCorrection(issues: string[]): string {
  const actions: string[] = [];
  if (issues.includes("ANSWER_MISMATCH")) actions.push("Independently solve; if confirmed wrong, map answer to the verified option by stable index");
  if (issues.includes("BARE_LETTER_ANSWER")) actions.push("Resolve letter to option text/index and persist a stable reference");
  if (issues.includes("EMPTY_OPTION") || issues.includes("WRONG_OPTION_COUNT")) actions.push("Restore missing option or deactivate after human confirmation");
  if (issues.includes("EMPTY_QUESTION")) actions.push("Restore stem from authoritative source or deactivate");
  if (issues.some((code) => code.startsWith("MATH_"))) actions.push("Fix LaTeX delimiters respecting rawMath; re-render and re-verify calculation");
  if (issues.includes("NON_NFC")) actions.push("Apply NFC normalization only after semantic-preservation check");
  if (issues.includes("TOPIC_MISSING")) actions.push("Assign verified topic path from taxonomy");
  return actions.length > 0 ? actions.join("; ") : "Review finding and propose correction only with independent evidence";
}

async function main(): Promise<void> {
  await mkdir(ROOT, { recursive: true });
  const inventory = JSON.parse(await readFile(path.join(ROOT, "inventory-full.json"), "utf8")) as { rows: InventoryRow[] };
  const byId = new Map(inventory.rows.map((row) => [row.id, row]));

  const grouped = new Map<number, Finding[]>();
  for (const file of FINDING_FILES) {
    const findings = parseCsv(await readFile(path.join(ROOT, file), "utf8"));
    for (const finding of findings) {
      const id = Number(finding.questionId);
      if (!Number.isFinite(id)) continue;
      const list = grouped.get(id) ?? [];
      list.push(finding);
      grouped.set(id, list);
    }
  }

  const header = [
    "questionId", "ecosystem", "subjectId", "subject", "topic", "examCategory", "language",
    "originalIssues", "severity", "originalCorrectAnswer", "optionsCount", "explanationPreview",
    "historicalAttempts", "classification", "proposedCorrection", "verificationStatus",
    "repairApplied", "preserveAttempts", "preserveIdAndProvenance",
  ];
  const lines = [header.join(",")];

  const ordered = [...grouped.entries()].sort(([a], [b]) => a - b);
  for (const [id, findings] of ordered) {
    const row = byId.get(id);
    if (!row) continue;
    const issues = [...new Set(findings.map((finding) => finding.originalIssue))];
    const severity = findings.some((finding) => finding.severity === "CRITICAL") ? "CRITICAL"
      : findings.some((finding) => finding.severity === "HIGH") ? "HIGH"
      : findings.some((finding) => finding.severity === "MEDIUM") ? "MEDIUM" : "LOW";
    lines.push([
      id, row.ecosystemCode, row.subjectId, row.subjectNameEn, row.topic, row.examCategory,
      row.language, issues.join("|"), severity, row.correctAnswer, row.optionsArray.length,
      row.explanation.slice(0, 160).replaceAll("\n", " "), row.attempts, classification(issues),
      proposedCorrection(issues), "UNVERIFIED", "NO", "YES", "YES",
    ].map(csvCell).join(","));
  }

  await writeFile(path.join(ROOT, "REPAIR-MANIFEST.csv"), `${lines.join("\n")}\n`, "utf8");
  console.log(JSON.stringify({ rows: ordered.length, header }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
