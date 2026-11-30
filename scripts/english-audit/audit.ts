/**
 * Deterministic, full-population audit of the two English question banks.
 * Reads the immutable baseline JSONL; never writes to the database.
 *
 * Run: npx tsx scripts/english-audit/audit.ts
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const BASE = path.resolve("reports/english-question-bank-audit");
const IN = path.join(BASE, "baseline/questions.jsonl");
const OUT = path.join(BASE, "machine-audit");

export type Row = {
  id: number; subjectId: number; topicId: number | null; path: string; topic: string; subtopic: string;
  question: string; options: string[]; correctAnswer: string; explanation: string;
  questionType: string; correctAnswers: string[]; sourceExam: string; sourceKey: string;
  difficulty: string; [k: string]: unknown;
};

type Finding = {
  id: number; subjectId: number; codes: string[]; severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "VERIFIED_VALID";
  status: "REPAIRABLE" | "NEEDS_HUMAN_REVIEW" | "VERIFIED_VALID"; notes: string[];
};

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s\u00a0]+/g, " ").trim();
const letterRe = /^[A-D]$/;

export function detect(r: Row): Finding {
  const codes: string[] = [];
  const notes: string[] = [];
  const opts = r.options.map((o) => String(o ?? ""));
  const ans = String(r.correctAnswer ?? "").trim();
  const q = String(r.question ?? "");
  const expl = String(r.explanation ?? "");
  const nOpts = opts.length;
  const nonEmpty = opts.map(norm).filter(Boolean);

  if (!q.trim()) { codes.push("EMPTY_QUESTION"); notes.push("question text is empty"); }
  if (nOpts < 4 || nOpts > 5) { codes.push("OPTION_COUNT_ANOMALY"); notes.push(`option count=${nOpts}`); }
  if (opts.some((o) => !o.trim())) { codes.push("EMPTY_OPTION"); notes.push("blank option present"); }
  // Bad-import scaffold leak: several source questions/answers packed into a
  // single row. These are structurally unusable, never auto-repaired.
  const scaffold = /(?:^|\n)\s*(?:ans|answer|explanation|উত্তর)\s*[:।]/im;
  const numberedBlock = /(?:^|\n)\s*\d{1,3}\s*[.)]\s+\S/;
  const letteredBlock = /(?:^|\n)\s*[A-D]\.\s+[A-Za-z][A-Za-z\s'-]{0,60}$/m;
  if (scaffold.test(q) || numberedBlock.test(q) ||
      opts.some((o) => scaffold.test(o) || numberedBlock.test(o) || letteredBlock.test(o)) ||
      (expl.length > 300 && scaffold.test(expl))) {
    codes.push("SCAFFOLD_LEAK");
    notes.push("question/options/explanation contain embedded Q&A blocks from a failed import");
  }
  if (new Set(nonEmpty).size !== nonEmpty.length) {
    codes.push("DUPLICATE_OPTIONS");
    notes.push(`duplicate option text: ${nonEmpty.filter((o, i) => nonEmpty.indexOf(o) !== i).join(" | ")}`);
  }
  if (!ans) { codes.push("ANSWER_MISSING"); notes.push("no stored answer"); }

  if (letterRe.test(ans)) {
    codes.push("ANSWER_LETTER_NOT_TEXT");
    notes.push("stored answer is a bare letter; runtime grading compares option text");
    if (nOpts !== 4) { codes.push("LETTER_OPTION_COUNT_MISMATCH"); notes.push("cannot safely map letter with non-4 options"); }
  } else if (ans && !opts.some((o) => o.trim() === ans)) {
    codes.push("ANSWER_NOT_IN_OPTIONS");
    notes.push("stored answer does not exactly match any option");
  }

  if (ans && opts.some((o) => o.trim() === ans) && nonEmpty.filter((o) => o === norm(ans)).length > 1) {
    codes.push("AMBIGUOUS_ANSWER_DUPLICATE_OPTION");
    notes.push("correct answer text appears in more than one option");
  }

  if (!expl.trim()) { codes.push("EXPLANATION_MISSING"); notes.push("explanation is empty"); }
  // Machine-detectable answer/explanation contradictions only (explicit labels).
  const label = /\b(?:correct\s+answer|answer|উত্তর|সঠিক\s*উত্তর)\s*(?:is|হল|হয়|হবে)?\s*[:.-]?\s*\(?([A-Da-d])(?:\s*[).।,:])/i.exec(expl);
  if (label) {
    const letter = label[1].toUpperCase();
    const idx = letter.charCodeAt(0) - 65;
    if (letterRe.test(ans)) {
      if (ans !== letter) { codes.push("EXPL_ANSWER_CONTRADICTION"); notes.push(`explanation labels ${letter}, stored answer ${ans}`); }
    } else if (opts[idx] && opts[idx].trim() !== ans) {
      codes.push("EXPL_ANSWER_CONTRADICTION"); notes.push(`explanation labels ${letter} (${opts[idx]}), stored answer ${ans}`);
    }
  }

  if (!r.topic.trim() || r.topicId === null) { codes.push("TOPIC_MISSING"); notes.push("topic text or topicId missing"); }

  // Conservative topic/classification heuristics — heuristic flags only, never auto-fixed.
  const ql = norm(q);
  const topic = norm(r.topic);
  const expected: string[] = [];
  if (/\b(if\b.*\bwould\b|\bunless\b|\bhad\s+\w+\s+(?:come|gone|known|been)|\bi\s+wish\b)/.test(ql)) expected.push("Conditional_Sentences");
  if (/\b(change\s+(?:the\s+)?(?:voice|sentence)|active\s+voice|passive\s+voice|into\s+passive|into\s+active|be\s+written\s+in\s+the\s+passive)/.test(ql)) expected.push("Voice");
  if (/\b(direct\s+(?:and\s+)?indirect|reported\s+speech|change\s+(?:the\s+)?narration|into\s+indirect)/.test(ql)) expected.push("Narration");
  if (/\b(comparative\s+(?:to|into)\s+positive|positive\s+degree|as\s*\.\.\.\s*as|too\s+\w+\s+to\b)/.test(ql)) expected.push("Transformation / Degree");
  if (/\b(although\b|\bthough\b|\byet\b|\bbecause\b)/.test(ql) && /rewrite|combine|join|transform|sentence/i.test(ql)) expected.push("Transformation / Conjunction");
  if (expected.length > 0 && !expected.some((e) => topic.includes(norm(e).split("_")[0]))) {
    codes.push("TOPIC_HEURISTIC_MISMATCH");
    notes.push(`question looks like ${expected.join("/")}; stored topic='${r.topic}'`);
  }

  // Unicode / structural integrity.
  const fields = [q, ans, expl, ...opts];
  if (fields.some((s) => /&(#\d+|amp|lt|gt|quot|nbsp);/i.test(s))) { codes.push("HTML_ENTITY_LEAK"); notes.push("HTML entity-like sequence in text"); }
  if (fields.some((s) => /[\uFFFD]|[\u0964-\u0965]{3,}/.test(s))) { codes.push("UNICODE_SUSPECT"); notes.push("replacement char or repeated danda"); }
  if (fields.some((s) => /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s))) { codes.push("CONTROL_CHAR"); notes.push("unexpected control character"); }
  if (fields.some((s) => /\\[nrtu]/i.test(s))) { codes.push("ESCAPE_SEQUENCE_LEAK"); notes.push("literal backslash escape in text"); }
  if (/\b[A-D]\s*[).:]\s*$/.test(q) && q.length < 25) { codes.push("QUESTION_STUB"); notes.push("question looks like a truncated fragment"); }

  const critical = ["SCAFFOLD_LEAK", "ANSWER_LETTER_NOT_TEXT", "ANSWER_NOT_IN_OPTIONS", "ANSWER_MISSING", "LETTER_OPTION_COUNT_MISMATCH", "EMPTY_QUESTION", "EXPL_ANSWER_CONTRADICTION", "AMBIGUOUS_ANSWER_DUPLICATE_OPTION"];
  const high = ["DUPLICATE_OPTIONS", "OPTION_COUNT_ANOMALY", "EMPTY_OPTION", "TOPIC_HEURISTIC_MISMATCH", "QUESTION_STUB"];
  const medium = ["EXPLANATION_MISSING", "TOPIC_MISSING", "HTML_ENTITY_LEAK", "UNICODE_SUSPECT", "ESCAPE_SEQUENCE_LEAK"];
  const severity = codes.some((c) => critical.includes(c)) ? "CRITICAL" : codes.some((c) => high.includes(c)) ? "HIGH" : codes.some((c) => medium.includes(c)) ? "MEDIUM" : codes.length ? "LOW" : "VERIFIED_VALID";
  const autoRepairable = codes.every((c) => ["ANSWER_LETTER_NOT_TEXT", "TOPIC_MISSING", "HTML_ENTITY_LEAK", "ESCAPE_SEQUENCE_LEAK"].includes(c));
  const status = codes.length === 0 ? "VERIFIED_VALID" : autoRepairable ? "REPAIRABLE" : "NEEDS_HUMAN_REVIEW";
  return { id: r.id, subjectId: r.subjectId, codes, severity, status, notes };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const text = await readFile(IN, "utf8");
  const rows = text.trim().split("\n").map((l) => JSON.parse(l) as Row);
  const findings = rows.map(detect);
  const codeCounts: Record<string, number> = {};
  for (const f of findings) for (const c of f.codes) codeCounts[c] = (codeCounts[c] ?? 0) + 1;
  const summary = {
    sourceSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    total: rows.length,
    bySubject: {
      "602": findings.filter((f) => f.subjectId === 602).length,
      "4959": findings.filter((f) => f.subjectId === 4959).length,
    },
    byStatus: findings.reduce<Record<string, number>>((a, f) => ((a[f.status] = (a[f.status] ?? 0) + 1), a), {}),
    bySeverity: findings.reduce<Record<string, number>>((a, f) => ((a[f.severity] = (a[f.severity] ?? 0) + 1), a), {}),
    codeCounts,
  };
  await writeFile(path.join(OUT, "findings.jsonl"), findings.map((f) => JSON.stringify(f)).join("\n") + "\n", "utf8");
  await writeFile(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
  const columns = ["id", "subjectId", "codes", "severity", "status", "notes"] as const;
  const csv = [
    columns.join(","),
    ...findings.map((f) => columns.map((c) => `"${String(f[c]).replace(/"/g, '""')}"`).join(",")),
  ].join("\n");
  await writeFile(path.join(OUT, "findings.csv"), csv + "\n", "utf8");
  console.log(JSON.stringify(summary, null, 2));
}

// Keep the module importable by tests and repair tooling without rewriting artifacts.
const isDirectRun = process.argv[1]
  ? import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
  : false;
if (isDirectRun && process.env.VITEST !== "1" && process.env.ENGLISH_AUDIT_NO_RUN !== "1") {
  main().catch((e) => { console.error(e); process.exit(1); });
}
