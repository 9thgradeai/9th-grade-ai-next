/**
 * Produce compact review chunks from the immutable baseline for independent
 * semantic audit. Read-only; no database access.
 *
 * Run: npx tsx scripts/english-audit/make-review-chunks.ts
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = path.resolve("reports/english-question-bank-audit");
const OUT = path.join(BASE, "semantic-review/chunks");
const SIZE = 300;

type Row = {
  id: number; subjectId: number; topic: string; question: string; options: string[];
  correctAnswer: string; explanation: string; sourceExam: string;
};

async function main() {
  await mkdir(OUT, { recursive: true });
  const rows = (await readFile(path.join(BASE, "baseline/questions.jsonl"), "utf8"))
    .trim().split("\n").map((l) => JSON.parse(l) as Row);
  for (let i = 0; i < rows.length; i += SIZE) {
    const n = Math.floor(i / SIZE) + 1;
    const body = rows.slice(i, i + SIZE).map((r) => [
      `ID ${r.id} | subject ${r.subjectId} | topic ${r.topic || "(missing)"} | source ${r.sourceExam || "(none)"}`,
      `Q: ${r.question}`,
      ...r.options.map((o, j) => `  ${"ABCD"[j] ?? "?"}. ${o}`),
      `STORED ANSWER: ${r.correctAnswer}`,
      `EXPLANATION: ${r.explanation.slice(0, 700)}`,
      "---",
    ].join("\n")).join("\n");
    await writeFile(path.join(OUT, `sem-${String(n).padStart(3, "0")}.txt`), body, "utf8");
  }
  console.log(`wrote ${Math.ceil(rows.length / SIZE)} chunks of ${SIZE}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
