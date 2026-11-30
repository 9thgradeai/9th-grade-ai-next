import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type BaselineRow = {
  id: number;
  subjectId: number;
  topic: string;
  subtopic: string;
  question: string;
  options: unknown;
  correctAnswer: string;
};

type Finding = {
  id: number;
  semanticQueue: "critical" | "standard";
};

type ModelResult = {
  id: number;
  answerIndex: number | null;
  answerText: string;
  confidence: number;
  defects: string[];
  reason: string;
};

type SemanticRecord = ModelResult & {
  storedAnswer: string;
  storedAnswerIndex: number | null;
  agreement: "AGREES" | "DISAGREES" | "UNCERTAIN" | "PARSE_FAILED";
  subjectId: number;
  model: string;
  checkedAt: string;
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const REVIEW = path.join(ROOT, "semantic-review");
const RESULTS = path.join(REVIEW, "results");
const MODEL = process.env.AI_GROQ_MODEL ?? "openai/gpt-oss-20b";
const BASE_URL = process.env.AI_GROQ_BASE_URL ?? "https://api.groq.com/openai/v1";
const BATCH_SIZE = Number(process.env.SEMANTIC_BATCH_SIZE ?? 12);
const CONCURRENCY = Number(process.env.SEMANTIC_CONCURRENCY ?? 3);
const LIMIT_BATCHES = Number(process.env.SEMANTIC_LIMIT_BATCHES ?? 0);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripOptionLabel(value: string): string {
  return value.replace(/^\s*[\[\(]?[a-dA-D][\]\)]?[\.\:\)]?\s*/, "").normalize("NFC").trim();
}

function storedAnswerIndex(row: BaselineRow): number | null {
  const options = Array.isArray(row.options) ? row.options.map((option) => stripOptionLabel(String(option)).toLowerCase()) : [];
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

async function callModel(rows: BaselineRow[]): Promise<ModelResult[]> {
  const payload = rows.map((row, index) => ({
    item: index,
    id: row.id,
    subjectId: row.subjectId,
    topic: row.topic,
    subtopic: row.subtopic,
    question: row.question,
    options: Array.isArray(row.options) ? row.options.map((option, optionIndex) => ({ index: optionIndex, text: String(option) })) : [],
  }));

  const system = [
    "You are a strict independent examiner auditing Bangla/English BCS and Bangladesh Bank MCQs.",
    "Solve each question using only the question and options shown. Do not assume the stored answer is correct; it is not shown.",
    "Return a JSON object with a `results` array. Each result must contain: id (number), answerIndex (0-based integer or null), answerText (string), confidence (number 0-1), defects (array of strings), reason (string <= 200 characters).",
    "Allowed defect codes: NONE, AMBIGUOUS, MISSING_INFO, MULTIPLE_ANSWERS, INVALID_QUESTION, FACTUAL_CONCERN, MATH_CONCERN, OUTDATED_FACT.",
    "If several answers are defensible, choose answerIndex null and include MULTIPLE_ANSWERS or AMBIGUOUS.",
    "You must return exactly one result for every input item, in the same order, with no omissions. Compact JSON only.",
  ].join(" ");

  let lastError: unknown;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env.GROQ_API_KEY ?? ""}`,
        },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0,
          max_tokens: 4000,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: `Questions JSON: ${JSON.stringify(payload)}` },
          ],
        }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
      const body = JSON.parse(await response.text()) as { choices?: Array<{ message?: { content?: string } }> };
      const content = body.choices?.[0]?.message?.content ?? "";
      const parsed = parseJsonObject(content) as { results?: ModelResult[] };
      if (!Array.isArray(parsed.results) || parsed.results.length !== rows.length) {
        throw new Error(`Expected ${rows.length} results, received ${parsed.results?.length ?? 0}`);
      }
      const byId = new Map(parsed.results.map((result) => [Number(result.id), result]));
      return rows.map((row) => {
        const result = byId.get(row.id);
        if (!result) throw new Error(`Missing result for id ${row.id}`);
        return { ...result, id: row.id };
      });
    } catch (error) {
      lastError = error;
      if (attempt < 3) await sleep([1000, 4000, 12000][attempt] ?? 1000);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function main(): Promise<void> {
  await mkdir(RESULTS, { recursive: true });
  const baseline = (await readFile(path.join(ROOT, "baseline/questions.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as BaselineRow);
  const findings = (await readFile(path.join(ROOT, "machine-audit/findings.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as Finding);
  const findingById = new Map(findings.map((finding) => [finding.id, finding]));
  const baselineById = new Map(baseline.map((row) => [row.id, row]));

  const completed = new Set<number>();
  for (const file of await readdirSafe(RESULTS)) {
    if (!file.endsWith(".jsonl")) continue;
    const content = await readFile(path.join(RESULTS, file), "utf8");
    for (const line of content.trim().split("\n")) {
      if (!line) continue;
      try {
        completed.add((JSON.parse(line) as { id: number }).id);
      } catch {
        // Ignore truncated tail lines; the batch will be retried.
      }
    }
  }

  const ordered = [
    ...baseline.filter((row) => findingById.get(row.id)?.semanticQueue === "critical"),
    ...baseline.filter((row) => findingById.get(row.id)?.semanticQueue !== "critical"),
  ].filter((row) => !completed.has(row.id));

  const batches: BaselineRow[][] = [];
  for (let index = 0; index < ordered.length; index += BATCH_SIZE) {
    batches.push(ordered.slice(index, index + BATCH_SIZE));
  }
  const batchesToRun = LIMIT_BATCHES > 0 ? batches.slice(0, LIMIT_BATCHES) : batches;

  const progressPath = path.join(REVIEW, "progress.json");
  let progress = { completedBatches: 0, totalBatches: batches.length, failedBatches: [] as number[], startedAt: new Date().toISOString() };
  try {
    progress = { ...progress, ...JSON.parse(await readFile(progressPath, "utf8")) };
  } catch {
    // Fresh run.
  }
  progress.totalBatches = batches.length;

  const batchNumberOffset = progress.completedBatches;
  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < batchesToRun.length) {
      const batchIndex = cursor;
      cursor += 1;
      const batch = batchesToRun[batchIndex]!;
      const batchFile = path.join(RESULTS, `batch-${String(batchNumberOffset + batchIndex + 1).padStart(5, "0")}.jsonl`);
      try {
        const results = await callModel(batch);
        const records: SemanticRecord[] = results.map((result) => {
          const row = baselineById.get(result.id)!;
          const storedIndex = storedAnswerIndex(row);
          const confidence = Math.max(0, Math.min(1, Number(result.confidence) || 0));
          const agreement: SemanticRecord["agreement"] =
            result.answerIndex === null || confidence < 0.6
              ? "UNCERTAIN"
              : result.answerIndex === storedIndex
                ? "AGREES"
                : "DISAGREES";
          return {
            ...result,
            storedAnswer: row.correctAnswer,
            storedAnswerIndex: storedIndex,
            agreement,
            subjectId: row.subjectId,
            model: MODEL,
            checkedAt: new Date().toISOString(),
          };
        });
        await writeFile(batchFile, `${records.map((record) => JSON.stringify(record)).join("\n")}\n`, "utf8");
        progress.completedBatches += 1;
      } catch (error) {
        progress.failedBatches.push(batchIndex);
        await writeFile(path.join(REVIEW, `failed-batch-${batchIndex}.json`), `${JSON.stringify({ batchIndex, ids: batch.map((row) => row.id), error: String(error) }, null, 2)}\n`, "utf8");
      }
      await writeFile(progressPath, `${JSON.stringify(progress, null, 2)}\n`, "utf8");
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batchesToRun.length) }, () => worker()));
  console.log(JSON.stringify({ pendingRows: ordered.length, batches: batchesToRun.length, completedBatches: progress.completedBatches, failedBatches: progress.failedBatches.length }, null, 2));
}

async function readdirSafe(dir: string): Promise<string[]> {
  try {
    const { readdir } = await import("node:fs/promises");
    return await readdir(dir);
  } catch {
    return [];
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
