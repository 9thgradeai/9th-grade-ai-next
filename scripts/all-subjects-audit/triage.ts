/**
 * Resumable, evidence-preserving AI second-opinion triage for the complete
 * 51,272-row question bank.
 *
 * Design goals (master prompt §8):
 *  - subject-specific evaluation prompts
 *  - configurable small batches and concurrency
 *  - persistent per-batch checkpoints (idempotent via completed-ID scan)
 *  - exponential backoff with jitter, HTTP 429 handling, max retry limit
 *  - persistent failure queue CSV
 *  - structured JSON validation (exact one result per input item)
 *  - model + prompt-version + evidence tracking
 *  - high-risk disagreement flagging for independent verification
 *
 * This script NEVER writes to the database. It reads the immutable inventory
 * snapshot and writes only to the all-subjects evidence directory.
 *
 * Environment:
 *   TRIAGE_QUEUE        p0 | p1 | p2 | all   (default: p0)
 *   TRIAGE_BATCH_SIZE   default 8
 *   TRIAGE_CONCURRENCY  default 2
 *   TRIAGE_MAX_BATCHES  default 0 (unlimited)
 *   TRIAGE_MAX_RETRIES  default 6
 *   TRIAGE_TIMEOUT_MS   default 45000
 *   TRIAGE_MODEL        override AI_GROQ_MODEL
 *   TRIAGE_BASE_URL     override https://api.groq.com/openai/v1
 */
import { mkdir, readFile, readdir, writeFile, appendFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(
  process.cwd(),
  process.env.AUDIT_ROOT ?? "reports/question-bank-forensic-audit/all-subjects-quality-audit",
);
const TRIAGE = path.join(ROOT, "ai-triage");
const RESULTS = path.join(TRIAGE, "results");
const MODEL = process.env.TRIAGE_MODEL ?? process.env.AI_GROQ_MODEL ?? "openai/gpt-oss-20b";
const BASE_URL = process.env.TRIAGE_BASE_URL ?? "https://api.groq.com/openai/v1";
const PROMPT_VERSION = "all-subjects-v1.0.0";
const BATCH_SIZE = Math.max(1, Number(process.env.TRIAGE_BATCH_SIZE ?? 8));
const CONCURRENCY = Math.max(1, Number(process.env.TRIAGE_CONCURRENCY ?? 2));
const MAX_BATCHES = Math.max(0, Number(process.env.TRIAGE_MAX_BATCHES ?? 0));
const MAX_RETRIES = Math.max(1, Number(process.env.TRIAGE_MAX_RETRIES ?? 6));
const REQUEST_TIMEOUT_MS = Math.max(1000, Number(process.env.TRIAGE_TIMEOUT_MS ?? 45_000));
const QUEUE = (process.env.TRIAGE_QUEUE ?? "p0").toUpperCase();

type InventoryRow = {
  id: number;
  subjectId: number;
  subjectNameEn: string | null;
  topic: string | null;
  subtopic: string | null;
  question: string;
  optionsArray: string[];
  correctAnswer: string;
  explanation: string;
  language: string;
  examCategory: string | null;
  ecosystemCode: string | null;
  auditStatus: string;
  active: boolean;
};

type ModelResult = {
  id: number;
  answerIndex: number | null;
  answerText: string;
  confidence: number;
  defects: string[];
  reason: string;
  evidence?: string;
};

type TriageRecord = ModelResult & {
  queue: string;
  storedAnswer: string;
  storedAnswerIndex: number | null;
  agreement: "AGREES" | "DISAGREES" | "UNCERTAIN" | "PARSE_FAILED";
  highRiskDisagreement: boolean;
  subjectId: number;
  subject: string;
  language: string;
  model: string;
  promptVersion: string;
  checkedAt: string;
};

type ScanIssue = { questionId: number; originalIssue: string; severity: string };

const SUBJECT_GUIDANCE: Record<number, string> = {
  601: "Bangla grammar, literature, spelling and shuddha-bangla conventions.",
  602: "English grammar, usage, vocabulary and literary knowledge.",
  603: "Bangladesh constitutional, historical and administrative facts.",
  604: "International organisations, countries, treaties and world affairs.",
  605: "Geography, environment and disaster-management facts.",
  606: "Physics, chemistry and biology principles and definitions.",
  607: "Computer hardware, software, networking and IT fundamentals.",
  608: "Mathematical reasoning: solve independently, show the calculation.",
  609: "Mental ability and analytical reasoning; apply every stated constraint.",
  610: "Ethics, values and good-governance concepts.",
  3877: "General knowledge and current-affairs facts.",
  4958: "Bangladesh Bank Bangla-language and literature items.",
  4959: "Bangladesh Bank English-language and literature items.",
  4960: "Mathematics: solve independently, verify arithmetic and units.",
  4961: "Analytical skills: verify logic and calculations against all conditions.",
  4962: "ICT and computer science; verify standards, ports and protocols.",
  4963: "Banking and financial knowledge; verify Bangladesh Bank rules and instruments.",
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jitter(base: number): number {
  return Math.round(base * (0.7 + Math.random() * 0.6));
}

function stripOptionLabel(value: string): string {
  return value.replace(/^\s*[\[\(]?[a-dA-D][\]\)]?[\.\:\)]?\s*/, "").normalize("NFC").trim();
}

function storedAnswerIndex(row: InventoryRow): number | null {
  const options = row.optionsArray.map((option) => stripOptionLabel(String(option)).toLowerCase());
  const answer = stripOptionLabel(String(row.correctAnswer ?? "")).toLowerCase();
  const direct = options.indexOf(answer);
  if (direct >= 0) return direct;
  const label = /^\s*(?:\(|\[)?([a-dA-D])(?:\)|\]|\.|\:)?\s*$/.exec(answer);
  if (label) return label[1]!.toLowerCase().charCodeAt(0) - 97;
  return null;
}

function parseJsonObject(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object in model output");
  return JSON.parse(content.slice(start, end + 1));
}

function validateResults(parsed: unknown, expectedIds: number[]): ModelResult[] {
  if (!parsed || typeof parsed !== "object") throw new Error("Model output is not an object");
  const results = (parsed as { results?: unknown }).results;
  if (!Array.isArray(results)) throw new Error("Missing results array");
  if (results.length !== expectedIds.length) {
    throw new Error(`Expected ${expectedIds.length} results, received ${results.length}`);
  }
  const byId = new Map<number, ModelResult>();
  for (const raw of results) {
    const result = raw as Partial<ModelResult>;
    const id = Number(result.id);
    if (!expectedIds.includes(id)) throw new Error(`Unexpected id ${id}`);
    if (byId.has(id)) throw new Error(`Duplicate id ${id}`);
    if (result.answerIndex !== null && !Number.isInteger(Number(result.answerIndex))) {
      throw new Error(`Invalid answerIndex for id ${id}`);
    }
    byId.set(id, {
      id,
      answerIndex: result.answerIndex === null ? null : Number(result.answerIndex),
      answerText: String(result.answerText ?? ""),
      confidence: Math.max(0, Math.min(1, Number(result.confidence) || 0)),
      defects: Array.isArray(result.defects) ? result.defects.map(String) : [],
      reason: String(result.reason ?? "").slice(0, 400),
      evidence: result.evidence ? String(result.evidence).slice(0, 300) : undefined,
    });
  }
  return expectedIds.map((id) => byId.get(id)!);
}

function systemPrompt(rows: InventoryRow[]): string {
  const subjects = [...new Set(rows.map((row) => row.subjectId))];
  const guidance = subjects.map((id) => `Subject ${id}: ${SUBJECT_GUIDANCE[id] ?? "General subject-matter verification."}`).join(" ");
  return [
    "You are an independent examination content auditor. Solve each single-select MCQ using only the question and options shown.",
    "The stored answer is deliberately NOT provided because it must not bias your independent judgement.",
    "Do not rely on any prior audit label. Identify ambiguity, missing information, multiple defensible answers or factual errors.",
    guidance,
    "Return a JSON object with a `results` array, exactly one result per input item, in the same order.",
    "Each result: id (number), answerIndex (0-based integer or null), answerText (string), confidence (number 0-1), defects (string array), reason (string <=200 chars), evidence (short string or omitted).",
    "Allowed defect codes: NONE, AMBIGUOUS, MISSING_INFO, MULTIPLE_ANSWERS, INVALID_QUESTION, FACTUAL_CONCERN, MATH_CONCERN, OUTDATED_FACT, STRUCTURAL_DEFECT.",
    "If several options are defensible, set answerIndex null and include MULTIPLE_ANSWERS or AMBIGUOUS.",
    "If the question or options are malformed, include STRUCTURAL_DEFECT and set answerIndex null when unanswerable.",
    "Compact JSON only, no markdown, no commentary outside the object.",
  ].join(" ");
}

async function callModel(rows: InventoryRow[]): Promise<ModelResult[]> {
  const payload = rows.map((row, index) => ({
    item: index,
    id: row.id,
    subjectId: row.subjectId,
    subject: row.subjectNameEn,
    topic: row.topic,
    subtopic: row.subtopic,
    language: row.language,
    question: row.question,
    options: row.optionsArray.map((option, optionIndex) => ({ index: optionIndex, text: String(option) })),
  }));

  let lastError: unknown;
  let rateLimitPauses = 0;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(`${BASE_URL}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env.GROQ_API_KEY ?? ""}`,
        },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0,
          max_tokens: Math.min(8000, 400 + BATCH_SIZE * 320),
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt(rows) },
            { role: "user", content: `Questions JSON: ${JSON.stringify(payload)}` },
          ],
        }),
      });
      if (response.status === 429) {
        // Groq enforces both per-minute and daily-token (TPD) limits. A TPD
        // limit can ask for a pause longer than a normal retry budget; wait
        // the full Retry-After and do not consume a retry attempt.
        const retryAfter = Number(response.headers.get("retry-after") ?? 0);
        const wait = retryAfter > 0 ? retryAfter * 1000 : jitter(2000 * 2 ** attempt);
        rateLimitPauses += 1;
        if (rateLimitPauses > 12) throw new Error("Rate limit paused 12 times without progress");
        console.warn(`[triage] HTTP 429 — pausing ${Math.round(wait / 1000)}s before retry (pause ${rateLimitPauses})`);
        await sleep(Math.min(wait, 300_000));
        attempt -= 1;
        continue;
      }
      if (response.status >= 500) {
        await sleep(jitter(1500 * 2 ** attempt));
        continue;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
      const body = JSON.parse(await response.text()) as { choices?: Array<{ message?: { content?: string } }> };
      const content = body.choices?.[0]?.message?.content ?? "";
      return validateResults(parseJsonObject(content), rows.map((row) => row.id));
    } catch (error) {
      lastError = error;
      if (attempt < MAX_RETRIES - 1) await sleep(jitter(1000 * 2 ** attempt));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function main(): Promise<void> {
  await mkdir(RESULTS, { recursive: true });
  const inventory = JSON.parse(await readFile(path.join(ROOT, "inventory-full.json"), "utf8")) as { rows: InventoryRow[] };

  const issueFiles = [
    "ANSWER-KEY-AND-MAPPING-AUDIT.csv",
    "EMPTY-OPTION-AND-STRUCTURAL-AUDIT.csv",
    "MATHEMATICAL-AND-LATEX-AUDIT.csv",
    "SUBJECT-SPECIFIC-ACADEMIC-FINDINGS.csv",
  ];
  const issues = new Map<number, ScanIssue[]>();
  for (const file of issueFiles) {
    const csv = await readFile(path.join(ROOT, file), "utf8");
    const lines = csv.trim().split("\n");
    const header = lines.shift()!.replace(/^\uFEFF/, "").split(",");
    const idIdx = header.indexOf("questionId");
    const issueIdx = header.indexOf("originalIssue");
    const sevIdx = header.indexOf("severity");
    for (const line of lines) {
      // Minimal CSV parse sufficient for these generated files (quoted fields may contain commas).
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
      const id = Number(cells[idIdx]);
      if (!Number.isFinite(id)) continue;
      const list = issues.get(id) ?? [];
      list.push({ questionId: id, originalIssue: cells[issueIdx] ?? "", severity: cells[sevIdx] ?? "" });
      issues.set(id, list);
    }
  }

  const completed = new Set<number>();
  let maxBatchFile = 0;
  for (const file of await readdir(RESULTS)) {
    if (!file.endsWith(".jsonl")) continue;
    const match = new RegExp(`^triage-${QUEUE.toLowerCase()}-(\\d+)\\.jsonl$`).exec(file);
    if (match) maxBatchFile = Math.max(maxBatchFile, Number(match[1]));
    const content = await readFile(path.join(RESULTS, file), "utf8");
    for (const line of content.trim().split("\n")) {
      if (!line) continue;
      try { completed.add((JSON.parse(line) as { id: number }).id); } catch { /* truncated tail */ }
    }
  }

  const isP0 = (id: number) => (issues.get(id) ?? []).some((issue) =>
    ["ANSWER_MISMATCH", "EMPTY_OPTION", "EMPTY_QUESTION", "WRONG_OPTION_COUNT", "EMPTY_ANSWER",
      "BAD_QUESTION_TYPE", "MATH_LITERAL_LATEX", "MATH_KATEX_ERROR"].includes(issue.originalIssue));
  const isP1 = (id: number) => (issues.get(id) ?? []).some((issue) => !["TOPIC_MISSING", "EXAM_CATEGORY_UNCATEGORIZED"].includes(issue.originalIssue));

  let selected = inventory.rows.filter((row) => {
    if (QUEUE === "P0") return isP0(row.id);
    if (QUEUE === "P1") return isP1(row.id) && !isP0(row.id);
    return true;
  }).filter((row) => !completed.has(row.id));

  // Prioritise rows with findings; retain deterministic order by question ID.
  selected.sort((a, b) => a.id - b.id);

  const progressPath = path.join(TRIAGE, `progress-${QUEUE}.json`);
  let progress: Record<string, unknown> = {
    queue: QUEUE, model: MODEL, promptVersion: PROMPT_VERSION,
    startedAt: new Date().toISOString(), completedBatches: 0, failedBatches: 0,
    completedRows: completed.size, totalSelectedRows: selected.length,
  };
  try { progress = { ...progress, ...JSON.parse(await readFile(progressPath, "utf8")) }; } catch { /* fresh */ }
  // Derived counters must reflect the evidence on disk, not a stale checkpoint.
  progress.completedRows = completed.size;
  progress.totalSelectedRows = selected.length + completed.size;

  const failureQueuePath = path.join(TRIAGE, "AI-TRIAGE-FAILURE-QUEUE.csv");
  try { await readFile(failureQueuePath, "utf8"); }
  catch { await writeFile(failureQueuePath, "queue,batch,questionIds,error,attempts,lastFailedAt\n", "utf8"); }

  const batches: InventoryRow[][] = [];
  for (let i = 0; i < selected.length; i += BATCH_SIZE) batches.push(selected.slice(i, i + BATCH_SIZE));
  const toRun = MAX_BATCHES > 0 ? batches.slice(0, MAX_BATCHES) : batches;

  // Number new batch files after the highest existing file, never after the
  // success counter (which can drift from the files actually on disk).
  const batchOffset = Math.max(maxBatchFile, Number(progress.completedBatches ?? 0));
  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < toRun.length) {
      const batchIndex = cursor;
      cursor += 1;
      const batch = toRun[batchIndex]!;
      const batchFile = path.join(RESULTS, `triage-${QUEUE.toLowerCase()}-${String(batchOffset + batchIndex + 1).padStart(5, "0")}.jsonl`);
      try {
        const results = await callModel(batch);
        const byId = new Map(batch.map((row) => [row.id, row]));
        const records: TriageRecord[] = results.map((result) => {
          const row = byId.get(result.id)!;
          const storedIndex = storedAnswerIndex(row);
          const agreement: TriageRecord["agreement"] =
            result.answerIndex === null || result.confidence < 0.6
              ? "UNCERTAIN"
              : result.answerIndex === storedIndex ? "AGREES" : "DISAGREES";
          const highRiskDisagreement = agreement === "DISAGREES" && (
            result.confidence >= 0.8 || (issues.get(row.id) ?? []).some((issue) => issue.severity === "CRITICAL")
          );
          return {
            ...result, queue: QUEUE, storedAnswer: row.correctAnswer, storedAnswerIndex: storedIndex,
            agreement, highRiskDisagreement, subjectId: row.subjectId, subject: row.subjectNameEn ?? "",
            language: row.language, model: MODEL, promptVersion: PROMPT_VERSION,
            checkedAt: new Date().toISOString(),
          };
        });
        await writeFile(batchFile, `${records.map((record) => JSON.stringify(record)).join("\n")}\n`, "utf8");
        progress.completedBatches = Number(progress.completedBatches ?? 0) + 1;
      } catch (error) {
        progress.failedBatches = Number(progress.failedBatches ?? 0) + 1;
        const errorText = String(error).replace(/[\n\r,]/g, " ");
        await appendFile(failureQueuePath,
          `${QUEUE},${batchOffset + batchIndex + 1},"${batch.map((row) => row.id).join(";")}","${errorText}",${MAX_RETRIES},"${new Date().toISOString()}"\n`, "utf8");
      }
      await writeFile(progressPath, `${JSON.stringify(progress, null, 2)}\n`, "utf8");
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, toRun.length) }, () => worker()));

  const summary = {
    queue: QUEUE, model: MODEL, promptVersion: PROMPT_VERSION,
    selectedRows: selected.length, plannedBatches: toRun.length,
    completedBatches: progress.completedBatches, failedBatches: progress.failedBatches,
    completedIdsScanned: completed.size,
  };
  await writeFile(path.join(TRIAGE, `summary-${QUEUE}.json`), `${JSON.stringify(summary, null, 2)}\n`, "utf8");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
