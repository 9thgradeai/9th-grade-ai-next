/* Server-only web-search helper for AI endpoints.
   Delegates to the structured retrieval seam (`~backend/ai/retrieval/web-search`)
   and formats a grounding block. Returns "" when no key is set, the search
   fails, or there are no results; callers fall back to model-only answers. */

import "server-only";

import { webSearch } from "~backend/ai/retrieval/web-search";

const MAX_RESULTS = 5;
const SNIPPET_CHARS = 600;

export type WebSearchBlock = {
  query: string;
  block: string;
  results: number;
};

export async function searchWeb(query: string): Promise<WebSearchBlock> {
  const response = await webSearch(query, { maxResults: MAX_RESULTS });
  const results = response.results.slice(0, MAX_RESULTS);

  if (results.length === 0) {
    return { query, block: "", results: 0 };
  }

  const block = results
    .map(
      (r, i) =>
        `[WEB ${i + 1}] ${r.title || "(no title)"} (${r.url})\n` +
        `${(r.content ?? "").slice(0, SNIPPET_CHARS)}`,
    )
    .join("\n\n");

  return { query, block, results: results.length };
}

/** Ground AI explanations/mock questions in verified Postgres PYQs. */
export async function searchQuestionBankPyqs(query: string, limit = 3): Promise<WebSearchBlock> {
  const q = query.trim().slice(0, 120);
  if (!q) return { query, block: "", results: 0 };
  const { prisma } = await import("~backend/db");
  const rows = await prisma.question.findMany({
    where: { question: { contains: q, mode: "insensitive" } },
    take: limit,
    select: { id: true, question: true, correctAnswer: true, topic: true, year: true },
  });
  if (rows.length === 0) return { query, block: "", results: 0 };
  const block = rows
    .map(
      (r, i) =>
        `[PYQ ${i + 1}] (${r.topic ?? "Exam"} ${r.year ?? ""}) ${r.question.slice(0, 200)} — Ans: ${r.correctAnswer}`,
    )
    .join("\n");
  return { query, block, results: rows.length };
}
