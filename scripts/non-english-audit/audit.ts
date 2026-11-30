import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
type Label = {
  code: string;
  severity: Severity;
  field: string;
  detail: string;
  evidence: string;
  safeRepair?: boolean;
};

type BaselineRow = {
  id: number;
  subjectId: number;
  topicId: number | null;
  topic: string;
  subtopic: string;
  question: string;
  options: unknown;
  correctAnswer: string;
  correctAnswers: unknown;
  explanation: string;
  difficulty: string;
  year: number | null;
  sourceExam: string;
  questionType: string;
  ecosystemId: number;
  examId: number | null;
  paperId: number | null;
  sourceKey: string;
  languageFlags: Record<string, boolean>;
  eligibilityReason: string[];
  [key: string]: unknown;
};

type Finding = {
  id: number;
  subjectId: number;
  questionType: string;
  labels: Label[];
  severity: Severity | "NONE";
  provisionalStatus: "NEEDS_HUMAN_REVIEW" | "REPAIRABLE" | "INVALID";
  safeRepair: Record<string, unknown>;
  duplicateGroup?: string;
  semanticQueue: "critical" | "standard";
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const MACHINE = path.join(ROOT, "machine-audit");
const LEDGER = path.join(ROOT, "ledger");

const SEVERITY_RANK: Record<Severity, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

function maxSeverity(labels: Label[]): Severity | "NONE" {
  if (labels.length === 0) return "NONE";
  return labels.reduce<Severity>((max, label) => (SEVERITY_RANK[label.severity] > SEVERITY_RANK[max] ? label.severity : max), "LOW");
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.normalize("NFC").replace(/\s+/g, " ").trim() : "";
}

function compact(value: string): string {
  return value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

function stripOptionLabel(value: string): string {
  return value.replace(/^\s*[\[\(]?[a-dA-D][\]\)]?[\.\:\)]?\s*/, "").normalize("NFC").trim();
}

function decodeHtml(value: string): string {
  const named: Record<string, string> = {
    "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&hellip;": "…", "&mdash;": "—", "&ndash;": "–",
  };
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&(?:nbsp|amp|lt|gt|quot|apos|hellip|mdash|ndash|#39);/g, (entity) => named[entity] ?? entity);
}

function containsMojibake(value: string): boolean {
  return /[ÃÂå][\u0080-\u00BF]|à¦|à¹|â€|ï¿½|â€™|â€œ|â€/u.test(value);
}

// Use BigInt(...) rather than `0n` literals: the repository tsconfig targets
// ES2017, which disallows bigint literals even though Node supports bigints.
function hash64(text: string): bigint {
  const digest = createHash("sha256").update(text).digest();
  let value = BigInt(0);
  for (let i = 0; i < 8; i += 1) value = (value << BigInt(8)) | BigInt(digest[i] ?? 0);
  return value;
}

function simhash(tokens: string[]): bigint {
  const weights = new Map<bigint, number>();
  for (const token of tokens) {
    const h = hash64(token);
    weights.set(h, (weights.get(h) ?? 0) + 1);
  }
  let result = BigInt(0);
  for (let bit = BigInt(0); bit < BigInt(64); bit += BigInt(1)) {
    let sum = 0;
    for (const [h, weight] of weights) sum += ((h >> bit) & BigInt(1)) === BigInt(1) ? weight : -weight;
    if (sum > 0) result |= BigInt(1) << bit;
  }
  return result;
}

function hamming(a: bigint, b: bigint): number {
  let x = a ^ b;
  let count = 0;
  while (x > BigInt(0)) {
    count += Number(x & BigInt(1));
    x >>= BigInt(1);
  }
  return count;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

async function main(): Promise<void> {
  await mkdir(MACHINE, { recursive: true });
  await mkdir(LEDGER, { recursive: true });
  const baseline = (await readFile(path.join(ROOT, "baseline/questions.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as BaselineRow);

  const prisma = new PrismaClient();
  let topicIds = new Set<number>();
  let examIds = new Set<number>();
  let paperIds = new Set<number>();
  let subjectEcosystem = new Map<number, number>();
  try {
    const [topics, exams, papers, subjects] = await Promise.all([
      prisma.$queryRawUnsafe<Array<{ id: number }>>(`SELECT "id" FROM "Topic"`),
      prisma.$queryRawUnsafe<Array<{ id: number }>>(`SELECT "id" FROM "Exam"`),
      prisma.$queryRawUnsafe<Array<{ id: number }>>(`SELECT "id" FROM "ExamPaper"`),
      prisma.$queryRawUnsafe<Array<{ id: number; ecosystemId: number }>>(`SELECT "id", "ecosystemId" FROM "Subject"`),
    ]);
    topicIds = new Set(topics.map((row) => row.id));
    examIds = new Set(exams.map((row) => row.id));
    paperIds = new Set(papers.map((row) => row.id));
    subjectEcosystem = new Map(subjects.map((row) => [row.id, row.ecosystemId]));
  } finally {
    await prisma.$disconnect();
  }

  const findings: Finding[] = [];
  const findingById = new Map<number, Finding>();
  const baselineById = new Map<number, BaselineRow>();
  const sourceKeyGroups = new Map<string, number[]>();
  const exactGroups = new Map<string, number[]>();
  const simhashValues = new Map<number, bigint>();
  const tokenSets = new Map<number, Set<string>>();
  const lshBands = new Map<string, number[]>();

  for (const row of baseline) {
    const labels: Label[] = [];
    const safeRepair: Record<string, unknown> = {};
    const question = typeof row.question === "string" ? row.question : "";
    const explanation = typeof row.explanation === "string" ? row.explanation : "";
    const options = Array.isArray(row.options) ? row.options : [];
    const correctAnswers = Array.isArray(row.correctAnswers) ? row.correctAnswers : [];

    const add = (code: string, severity: Severity, field: string, detail: string, evidence: string, safe = false) =>
      labels.push({ code, severity, field, detail, evidence, safeRepair: safe });

    if (!normalizeText(question)) add("EMPTY_QUESTION", "CRITICAL", "question", "Question text is empty or whitespace-only", JSON.stringify(question));
    if (!Array.isArray(row.options)) add("OPTIONS_NOT_ARRAY", "CRITICAL", "options", "Options field is not an array", JSON.stringify(row.options));
    if (options.length < 2) add("TOO_FEW_OPTIONS", "HIGH", "options", `Only ${options.length} option(s) present`, JSON.stringify(options));
    if (options.length > 8) add("TOO_MANY_OPTIONS", "MEDIUM", "options", `${options.length} options present`, JSON.stringify(options));

    const normalizedOptions = options.map((option) => normalizeText(option));
    const seenOptions = new Map<string, number>();
    for (let i = 0; i < normalizedOptions.length; i += 1) {
      const key = stripOptionLabel(normalizedOptions[i] ?? "").toLowerCase();
      if (!key) continue;
      if (seenOptions.has(key)) {
        add("DUPLICATE_OPTIONS", "HIGH", "options", `Options ${seenOptions.get(key)! + 1} and ${i + 1} are equivalent`, normalizedOptions[i] ?? "");
      } else {
        seenOptions.set(key, i);
      }
    }

    const answer = normalizeText(row.correctAnswer);
    let answerIndices: number[] = [];
    if (answer) {
      answerIndices = normalizedOptions
        .map((option, index) => (stripOptionLabel(option).toLowerCase() === stripOptionLabel(answer).toLowerCase() ? index : -1))
        .filter((index) => index >= 0);
      if (answerIndices.length === 0) {
        const labelMatch = /^\s*(?:\(|\[)?([a-dA-D])(?:\)|\]|\.|\:)?\s*$/.exec(answer);
        if (labelMatch) {
          const index = labelMatch[1]!.toLowerCase().charCodeAt(0) - 97;
          if (index >= 0 && index < options.length) answerIndices = [index];
        }
      }
      if (answerIndices.length === 0) add("CORRECT_ANSWER_NOT_IN_OPTIONS", "CRITICAL", "correctAnswer", "Stored answer does not match any option", JSON.stringify({ answer, options: normalizedOptions }));
      if (answerIndices.length > 1) add("CORRECT_ANSWER_AMBIGUOUS", "HIGH", "correctAnswer", `Stored answer matches options ${answerIndices.map((i) => i + 1).join(", ")}`, answer);
    } else {
      add("EMPTY_CORRECT_ANSWER", "CRITICAL", "correctAnswer", "Correct answer is empty", JSON.stringify(row.correctAnswer));
    }

    const answerSubstrings = normalizedOptions
      .map((option, index) => ({ index, text: stripOptionLabel(option) }))
      .filter((option) => option.text.length >= 3 && stripOptionLabel(answer).toLowerCase().includes(option.text.toLowerCase()));
    if (answerSubstrings.length > 1 && !/^\s*\(?[a-dA-D]\)?[\.\)]?\s*$/.test(answer)) {
      add("MULTIPLE_ANSWER_KEY", "HIGH", "correctAnswer", `Answer text embeds ${answerSubstrings.length} distinct options`, answer);
    }

    if (row.questionType === "SINGLE_CHOICE" && correctAnswers.length > 0) {
      add("SINGLE_CHOICE_HAS_MULTI_ANSWERS", "MEDIUM", "correctAnswers", "SINGLE_CHOICE row has non-empty correctAnswers", JSON.stringify(correctAnswers));
    }
    if (row.questionType === "MULTIPLE_CHOICE" && correctAnswers.length < 2) {
      add("MULTI_CHOICE_ANSWER_COUNT", "HIGH", "correctAnswers", "MULTIPLE_CHOICE row has fewer than two correctAnswers", JSON.stringify(correctAnswers));
    }
    if (row.questionType === "STATEMENT_COMBINATION" && (!Array.isArray(row.statements) || row.statements.length === 0)) {
      add("STATEMENT_COMBINATION_WITHOUT_STATEMENTS", "HIGH", "statements", "Statement-combination question has no statements", JSON.stringify(row.statements));
    }

    if (!normalizeText(explanation)) {
      add("MISSING_EXPLANATION", "MEDIUM", "explanation", "Explanation is empty", JSON.stringify(row.explanation));
    } else if (normalizeText(explanation).length < 15) {
      add("THIN_EXPLANATION", "LOW", "explanation", "Explanation is shorter than 15 characters", normalizeText(explanation));
    }

    const decodedQuestion = decodeHtml(question);
    const decodedExplanation = decodeHtml(explanation);
    const decodedOptions = normalizedOptions.map((option) => decodeHtml(option));
    if (decodedQuestion !== question) {
      add("HTML_ENTITY", "LOW", "question", "HTML entity in question", decodedQuestion.slice(0, 200), true);
      safeRepair.question = decodeHtml(String(safeRepair.question ?? question));
    }
    if (decodedExplanation !== explanation) {
      add("HTML_ENTITY", "LOW", "explanation", "HTML entity in explanation", decodedExplanation.slice(0, 200), true);
      safeRepair.explanation = decodeHtml(String(safeRepair.explanation ?? explanation));
    }
    if (decodedOptions.some((option, index) => option !== normalizedOptions[index])) {
      add("HTML_ENTITY", "LOW", "options", "HTML entity in options", JSON.stringify(decodedOptions), true);
      safeRepair.options = (Array.isArray(safeRepair.options) ? safeRepair.options as string[] : normalizedOptions).map((option) => decodeHtml(option));
    }

    const nfcQuestion = question.normalize("NFC");
    const nfcExplanation = explanation.normalize("NFC");
    const nfcAnswer = String(row.correctAnswer ?? "").normalize("NFC");
    if (nfcQuestion !== question) {
      add("UNICODE_NOT_NFC", "LOW", "question", "Question is not NFC-normalized", question.slice(0, 200), true);
      safeRepair.question = String(safeRepair.question ?? question).normalize("NFC");
    }
    if (nfcExplanation !== explanation) {
      add("UNICODE_NOT_NFC", "LOW", "explanation", "Explanation is not NFC-normalized", explanation.slice(0, 200), true);
      safeRepair.explanation = String(safeRepair.explanation ?? explanation).normalize("NFC");
    }
    if (nfcAnswer !== String(row.correctAnswer ?? "")) {
      add("UNICODE_NOT_NFC", "LOW", "correctAnswer", "Correct answer is not NFC-normalized", String(row.correctAnswer).slice(0, 200), true);
      safeRepair.correctAnswer = String(safeRepair.correctAnswer ?? row.correctAnswer ?? "").normalize("NFC");
    }
    if (containsMojibake(question) || containsMojibake(explanation)) {
      add("MOJIBAKE", "LOW", "question/explanation", "Probable mojibake sequence detected", question.slice(0, 200));
    }
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(question + explanation)) {
      add("CONTROL_CHARACTER", "LOW", "question/explanation", "Control character detected", JSON.stringify(question.slice(0, 200)));
    }

    const leakMatch = /(?:\s*[\(\[]?(?:উত্তর|Answer|Ans|Correct\s+answer)[\)\]]?\s*[:.\-–]\s*.+)$/iu.exec(question);
    if (leakMatch) {
      const leaked = leakMatch[1] ?? "";
      const leakNormalized = compact(leaked);
      const matchesAnswer = compact(answer).length > 0 && leakNormalized.includes(compact(answer));
      if (matchesAnswer) {
        add("EMBEDDED_ANSWER_LEAK", "HIGH", "question", "Question embeds its own answer key", leaked.slice(0, 200), true);
        safeRepair.question = String(safeRepair.question ?? question).slice(0, leakMatch.index).trimEnd();
      } else {
        add("EMBEDDED_ANSWER_TEXT", "MEDIUM", "question", "Question contains an embedded answer-style suffix", leaked.slice(0, 200));
      }
    }
    if (/^\s*\(?[a-dA-D]\)?[\.\)]?\s*$/.test(answer)) {
      add("BARE_LETTER_ANSWER", "MEDIUM", "correctAnswer", "Stored answer is only an option label", answer);
    }

    if (row.topicId !== null && !topicIds.has(row.topicId)) {
      add("INVALID_TOPIC_ID", "MEDIUM", "topicId", "topicId does not resolve to a Topic record", String(row.topicId));
    }
    if (subjectEcosystem.get(row.subjectId) !== row.ecosystemId) {
      add("ECOSYSTEM_MISMATCH", "MEDIUM", "ecosystemId", "Question ecosystem differs from subject ecosystem", JSON.stringify({ subjectId: row.subjectId, questionEcosystemId: row.ecosystemId, subjectEcosystemId: subjectEcosystem.get(row.subjectId) ?? null }));
    }
    if (row.examId !== null && !examIds.has(row.examId)) {
      add("INVALID_EXAM_ID", "MEDIUM", "examId", "examId does not resolve to an Exam record", String(row.examId));
    }
    if (row.paperId !== null && !paperIds.has(row.paperId)) {
      add("INVALID_PAPER_ID", "MEDIUM", "paperId", "paperId does not resolve to an ExamPaper record", String(row.paperId));
    }

    const sourceKey = String(row.sourceKey ?? "");
    if (sourceKey) {
      const group = sourceKeyGroups.get(sourceKey) ?? [];
      group.push(row.id);
      sourceKeyGroups.set(sourceKey, group);
    }
    const exactKey = createHash("sha256").update(compact(question)).digest("hex");
    const exactGroup = exactGroups.get(exactKey) ?? [];
    exactGroup.push(row.id);
    exactGroups.set(exactKey, exactGroup);

    const tokens = [...new Set(compact(question).match(/\p{L}+|\p{N}+/gu) ?? [])];
    if (tokens.length >= 4) {
      const hash = simhash(tokens);
      simhashValues.set(row.id, hash);
      tokenSets.set(row.id, new Set(tokens));
      for (let band = 0; band < 4; band += 1) {
        const key = `${band}:${((hash >> BigInt(band * 16)) & BigInt(0xffff)).toString(16)}`;
        const group = lshBands.get(key) ?? [];
        group.push(row.id);
        lshBands.set(key, group);
      }
    }

    const severity = maxSeverity(labels);
    const allSafe = labels.length > 0 && labels.every((label) => label.safeRepair);
    const finding: Finding = {
      id: row.id,
      subjectId: row.subjectId,
      questionType: row.questionType,
      labels,
      severity,
      provisionalStatus: severity === "CRITICAL" ? "INVALID" : allSafe ? "REPAIRABLE" : "NEEDS_HUMAN_REVIEW",
      safeRepair,
      semanticQueue: severity === "CRITICAL" || severity === "HIGH" ? "critical" : "standard",
    };
    findings.push(finding);
    findingById.set(row.id, finding);
    baselineById.set(row.id, row);
  }

  const duplicateGroups: Array<{
    groupId: string;
    kind: "EXACT" | "NEAR";
    questionIds: number[];
    canonicalId: number;
    conflictingAnswers: boolean;
    evidence: string;
  }> = [];
  const duplicateByQuestion = new Map<number, string>();
  let groupCounter = 0;

  for (const [sourceKey, ids] of sourceKeyGroups) {
    if (ids.length < 2) continue;
    groupCounter += 1;
    const groupId = `SK-${String(groupCounter).padStart(5, "0")}`;
    for (const id of ids) duplicateByQuestion.set(id, groupId);
    duplicateGroups.push({
      groupId,
      kind: "EXACT",
      questionIds: ids,
      canonicalId: Math.min(...ids),
      conflictingAnswers: new Set(ids.map((id) => normalizeText(baselineById.get(id)?.correctAnswer))).size > 1,
      evidence: `shared sourceKey ${sourceKey.slice(0, 16)}…`,
    });
  }

  for (const [, ids] of exactGroups) {
    if (ids.length < 2) continue;
    if (ids.every((id) => duplicateByQuestion.has(id))) continue;
    groupCounter += 1;
    const groupId = `EX-${String(groupCounter).padStart(5, "0")}`;
    for (const id of ids) duplicateByQuestion.set(id, groupId);
    const answerSet = new Set(ids.map((id) => normalizeText(baselineById.get(id)?.correctAnswer)));
    duplicateGroups.push({
      groupId,
      kind: "EXACT",
      questionIds: ids,
      canonicalId: Math.min(...ids),
      conflictingAnswers: answerSet.size > 1,
      evidence: "identical normalized question text",
    });
  }

  const nearPairs = new Set<string>();
  for (const ids of lshBands.values()) {
    for (let a = 0; a < ids.length; a += 1) {
      for (let b = a + 1; b < ids.length; b += 1) {
        const idA = Math.min(ids[a]!, ids[b]!);
        const idB = Math.max(ids[a]!, ids[b]!);
        const pairKey = `${idA}:${idB}`;
        if (nearPairs.has(pairKey)) continue;
        nearPairs.add(pairKey);
        const hashA = simhashValues.get(idA);
        const hashB = simhashValues.get(idB);
        const tokensA = tokenSets.get(idA);
        const tokensB = tokenSets.get(idB);
        if (!hashA || !hashB || !tokensA || !tokensB) continue;
        if (hamming(hashA, hashB) <= 4 && jaccard(tokensA, tokensB) >= 0.85) {
          groupCounter += 1;
          const groupId = `NR-${String(groupCounter).padStart(5, "0")}`;
          duplicateByQuestion.set(idA, groupId);
          duplicateByQuestion.set(idB, groupId);
          const answerSet = new Set([idA, idB].map((id) => normalizeText(baselineById.get(id)?.correctAnswer)));
          duplicateGroups.push({
            groupId,
            kind: "NEAR",
            questionIds: [idA, idB],
            canonicalId: idA,
            conflictingAnswers: answerSet.size > 1,
            evidence: `simhash distance ${hamming(hashA, hashB)}, token Jaccard ${jaccard(tokensA, tokensB).toFixed(3)}`,
          });
        }
      }
    }
  }

  for (const finding of findings) {
    const groupId = duplicateByQuestion.get(finding.id);
    if (groupId) {
      finding.duplicateGroup = groupId;
      const group = duplicateGroups.find((candidate) => candidate.groupId === groupId);
      finding.labels.push({
        code: group?.conflictingAnswers ? "DUPLICATE_WITH_CONFLICTING_ANSWER" : "DUPLICATE_CANDIDATE",
        severity: group?.conflictingAnswers ? "HIGH" : "MEDIUM",
        field: "question",
        detail: group?.conflictingAnswers ? "Duplicate group has differing stored answers" : "Question belongs to a duplicate group",
        evidence: group?.evidence ?? groupId,
      });
      finding.severity = maxSeverity(finding.labels);
      if (finding.severity === "CRITICAL") finding.provisionalStatus = "INVALID";
      else if (finding.provisionalStatus !== "REPAIRABLE") finding.provisionalStatus = "NEEDS_HUMAN_REVIEW";
    }
  }

  const findingsJsonl = `${findings.map((finding) => JSON.stringify(finding)).join("\n")}\n`;
  const findingsCsv = [
    "id,subjectId,severity,provisionalStatus,labels,semanticQueue",
    ...findings.map((finding) =>
      [finding.id, finding.subjectId, finding.severity, finding.provisionalStatus, finding.labels.map((label) => label.code).join("|"), finding.semanticQueue].map(csvCell).join(","),
    ),
    "",
  ].join("\n");

  const ledgerJsonl = `${baseline
    .map((row) => {
      const finding = findingById.get(row.id)!;
      return JSON.stringify({
        questionId: row.id,
        subjectId: row.subjectId,
        ecosystemId: row.ecosystemId,
        topicId: row.topicId,
        topic: row.topic,
        subtopic: row.subtopic,
        originalQuestion: row.question,
        originalAnswer: row.correctAnswer,
        storedExplanation: row.explanation,
        languageFlags: row.languageFlags,
        eligibilityReason: row.eligibilityReason,
        defectLabels: finding.labels.map((label) => label.code),
        severity: finding.severity,
        provisionalStatus: finding.provisionalStatus,
        examinationRelevance: "PENDING_TAXONOMY_CLASSIFICATION",
        evidence: finding.labels.map((label) => ({ code: label.code, detail: label.detail, evidence: label.evidence })),
        proposedRepair: finding.safeRepair,
        duplicateGroup: finding.duplicateGroup ?? null,
        finalStatus: "PENDING_SEMANTIC_VERIFICATION",
      });
    })
    .join("\n")}\n`;

  const ledgerCsv = [
    "questionId,subjectId,ecosystemId,topicId,topic,subtopic,originalQuestion,originalAnswer,defectLabels,severity,provisionalStatus,duplicateGroup,finalStatus",
    ...baseline.map((row) => {
      const finding = findingById.get(row.id)!;
      return [
        row.id,
        row.subjectId,
        row.ecosystemId,
        row.topicId,
        row.topic,
        row.subtopic,
        row.question,
        row.correctAnswer,
        finding.labels.map((label) => label.code).join("|"),
        finding.severity,
        finding.provisionalStatus,
        finding.duplicateGroup ?? "",
        "PENDING_SEMANTIC_VERIFICATION",
      ].map(csvCell).join(",");
    }),
    "",
  ].join("\n");

  const criticalRows = findings.filter((finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH");
  const criticalCsv = [
    "questionId,subjectId,severity,labels,evidence",
    ...criticalRows.map((finding) =>
      [finding.id, finding.subjectId, finding.severity, finding.labels.filter((label) => SEVERITY_RANK[label.severity] >= 3).map((label) => label.code).join("|"), finding.labels.filter((label) => SEVERITY_RANK[label.severity] >= 3).map((label) => `${label.code}: ${label.detail}`).join(" | ")].map(csvCell).join(","),
    ),
    "",
  ].join("\n");

  const duplicateCsv = [
    "groupId,kind,canonicalId,questionIds,conflictingAnswers,evidence,disposition",
    ...duplicateGroups.map((group) =>
      [group.groupId, group.kind, group.canonicalId, group.questionIds.join("|"), group.conflictingAnswers, group.evidence, "PENDING_HUMAN_REVIEW"].map(csvCell).join(","),
    ),
    "",
  ].join("\n");

  const labelCounts: Record<string, number> = {};
  for (const finding of findings) {
    for (const label of finding.labels) labelCounts[label.code] = (labelCounts[label.code] ?? 0) + 1;
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    eligibleRows: baseline.length,
    rowsWithFindings: findings.filter((finding) => finding.labels.length > 0).length,
    severityCounts: {
      CRITICAL: findings.filter((finding) => finding.severity === "CRITICAL").length,
      HIGH: findings.filter((finding) => finding.severity === "HIGH").length,
      MEDIUM: findings.filter((finding) => finding.severity === "MEDIUM").length,
      LOW: findings.filter((finding) => finding.severity === "LOW").length,
      NONE: findings.filter((finding) => finding.severity === "NONE").length,
    },
    labelCounts,
    provisionalStatusCounts: {
      INVALID: findings.filter((finding) => finding.provisionalStatus === "INVALID").length,
      REPAIRABLE: findings.filter((finding) => finding.provisionalStatus === "REPAIRABLE").length,
      NEEDS_HUMAN_REVIEW: findings.filter((finding) => finding.provisionalStatus === "NEEDS_HUMAN_REVIEW").length,
    },
    duplicateGroupCount: duplicateGroups.length,
    semanticQueueCounts: {
      critical: findings.filter((finding) => finding.semanticQueue === "critical").length,
      standard: findings.filter((finding) => finding.semanticQueue === "standard").length,
    },
    verificationLimit: "Deterministic checks only; no factual/answer-key truth is claimed without semantic verification.",
  };

  await Promise.all([
    writeFile(path.join(MACHINE, "findings.jsonl"), findingsJsonl),
    writeFile(path.join(MACHINE, "findings.csv"), findingsCsv),
    writeFile(path.join(MACHINE, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`),
    writeFile(path.join(LEDGER, "audit-ledger.jsonl"), ledgerJsonl),
    writeFile(path.join(LEDGER, "audit-ledger.csv"), ledgerCsv),
    writeFile(path.join(LEDGER, "critical-error-register.csv"), criticalCsv),
    writeFile(path.join(LEDGER, "duplicate-register.csv"), duplicateCsv),
    writeFile(path.join(MACHINE, "duplicates.json"), `${JSON.stringify(duplicateGroups, null, 2)}\n`),
  ]);

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
