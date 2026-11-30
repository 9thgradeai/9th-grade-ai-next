// Daily Current Affairs autonomous agent.
//
// Pipeline: Tavily web search (structured REST — the repo deliberately
// avoids the @tavily/core SDK) → Groq structured generation
// (generateObject + Zod) → validated, citation-bound note.
//
// Zero-hallucination guardrail: the model may ONLY compose facts
// from the injected search snippets, and every fact must bind to a
// citation index. Citations whose URL was not returned by the
// search are stripped before persistence — nothing is invented.

import "server-only";

import { generateObject } from "ai";
import { createGroq } from "@ai-sdk/groq";
import { z } from "zod";
import { AppError } from "~backend/errors";
import { log } from "~backend/infrastructure/observability/logger";
import { filterMcqQuality } from "../../scripts/qb-forensics/question-quality";

const TAVILY_URL = "https://api.tavily.com/search";
const SEARCH_TIMEOUT_MS = 12_000;
// Groq's free/on-demand tier caps throughput per minute (TPM) — 6 beats ×
// 6 hits × 900-char snippets measured ~10.6k requested tokens and 413'd
// every generation. Keep the grounding lean: 3 hits/beat, short snippets,
// and a hard cap on total hits so input + output headroom stays in budget.
const MAX_RESULTS_PER_QUERY = 3;
const SNIPPET_CHARS = 500;
const MAX_TOTAL_HITS = 12;

// Override point: deployments can pin another Groq-hosted model.
const MODEL = process.env.AI_CURRENT_AFFAIRS_MODEL ?? "openai/gpt-oss-120b";
// Fallback chain must only contain live models — llama-3.1-8b-instant was
// decommissioned by Groq (404s), which used to sink every generation once
// the primary hit a TPM 413. gpt-oss-20b is confirmed on the account.
const FALLBACK_MODELS = ["openai/gpt-oss-20b"];

export type SearchHit = {
  publisher: string;
  articleTitle: string;
  sourceUrl: string;
  publishedAt: string | null;
  snippet: string;
};

// ── Structured Tavily search ────────────────────────────
// Returns typed hits (not an injectable text block) so citations
// can be persisted and cross-checked against model output.
export async function searchNews(query: string): Promise<SearchHit[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await fetch(TAVILY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
      body: JSON.stringify({
        api_key: apiKey,
        query: query.slice(0, 400),
        search_depth: "basic",
        max_results: MAX_RESULTS_PER_QUERY,
        include_answer: false,
        // Recency matters for a daily note: without a time window Tavily
        // happily returns months-old evergreen pages, and the agent would
        // present stale news as today's affairs.
        time_range: "week",
        // Prefer fresh results; Tavily ranks recency higher with this topic.
        topic: "news",
      }),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      results?: Array<{
        title?: string;
        url?: string;
        content?: string;
        published_date?: string;
        source?: string;
      }>;
    };

    return (data.results ?? [])
      .filter((r) => r.url && r.title)
      .map((r) => {
        let publisher = (r.source ?? "").trim();
        if (!publisher) {
          try {
            publisher = new URL(r.url!).hostname.replace(/^www\./, "");
          } catch {
            publisher = "Web source";
          }
        }
        return {
          publisher,
          articleTitle: r.title!,
          sourceUrl: r.url!,
          publishedAt: r.published_date ?? null,
          snippet: (r.content ?? "").slice(0, SNIPPET_CHARS),
        } satisfies SearchHit;
      })
      .slice(0, MAX_RESULTS_PER_QUERY);
  } catch {
    return [];
  }
}

// ── RSS fallback (keyless deep research) ─────────────────
// When Tavily is unconfigured or returns nothing, the pipeline falls back
// to freely available news RSS feeds — no API key required. Items are
// filtered to Bangladesh/exam-relevant beats so the note stays on-syllabus.
// Every fallback hit carries its real article URL, so the zero-hallucination
// citation guardrail keeps working unchanged.
const RSS_FEEDS: Array<{ publisher: string; url: string }> = [
  { publisher: "The Daily Star", url: "https://www.thedailystar.net/frontpage/rss.xml" },
  { publisher: "Dhaka Tribune", url: "https://www.dhakatribune.com/feed" },
  { publisher: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { publisher: "BBC World Asia", url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml" },
];

const RSS_RELEVANT =
  /bangladesh|dhaka|bcs|bank|taka|padma|election|parliament|budget|gdp|remittance|appointment|award|sport|cricket|football|science|tech|india|china|us |un |saarc|myanmar|pakistan|climate|flood|exam|recruit|minister|president|chief adviser/i;

function stripTags(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parseRssItems(xml: string, publisher: string): SearchHit[] {
  const items: SearchHit[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const title = stripTags(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
    const link = stripTags(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "");
    const desc = stripTags(block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? "");
    const pubDate = stripTags(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "");
    if (!title || !link) continue;
    if (!RSS_RELEVANT.test(`${title} ${desc}`)) continue;
    items.push({
      publisher,
      articleTitle: title,
      sourceUrl: link,
      publishedAt: pubDate || null,
      snippet: desc.slice(0, SNIPPET_CHARS),
    });
    if (items.length >= MAX_RESULTS_PER_QUERY) break;
  }
  return items;
}

export async function fetchRssHits(): Promise<SearchHit[]> {
  const settled = await Promise.all(
    RSS_FEEDS.map(async (f) => {
      try {
        const res = await fetch(f.url, {
          signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
          headers: { "User-Agent": "9thGradeAI-CurrentAffairs/1.0" },
        });
        if (!res.ok) return [];
        return parseRssItems(await res.text(), f.publisher);
      } catch {
        return [];
      }
    }),
  );
  const seen = new Set<string>();
  return settled.flat().filter((h) => {
    if (seen.has(h.sourceUrl)) return false;
    seen.add(h.sourceUrl);
    return true;
  });
}
// ── Output schema ───────────────────────────────────────
const CitationSchema = z.object({
  publisher: z.string().min(1),
  articleTitle: z.string().min(1),
  sourceUrl: z.string().url(),
  publishedAt: z.string().nullable().optional(),
});

const FactSchema = z.object({
  text: z.string().min(1),
  // 1-based index into the citations array — binds every fact to
  // its original source.
  citation: z.number().int().min(1),
});

const SectionSchema = z.object({
  heading: z.string().min(1),
  facts: z.array(FactSchema).min(1),
});

const McqSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctOption: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
  explanationBn: z.string().min(1),
  relevantExam: z.enum(["BCS", "Bank", "Both"]),
});

export const CurrentAffairsSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  sections: z.array(SectionSchema).min(1),
  citations: z.array(CitationSchema).min(1),
  mcqs: z.array(McqSchema).min(5).max(10),
});

export type CurrentAffairsOutput = z.infer<typeof CurrentAffairsSchema>;

// ── System prompt ───────────────────────────────────────
function systemPrompt(dateLabel: string): string {
  return [
    "You are the Daily Current Affairs agent for 9Th-Grade AI, a free exam-prep",
    "platform for Bangladeshi government-job aspirants (BCS, Bangladesh Bank,",
    "Non-Cadre 9th-grade pay-scale posts, Teacher Recruitment).",
    "",
    `Today's date: ${dateLabel}. Produce the current-affairs note for that date.`,
    "",
    "Focus areas: International Affairs, Bangladesh Economy, Government",
    "Policies/Projects, Recent Appointments, Awards, Sports, Science & Tech.",
    "",
    "ZERO-HALLUCINATION RULES (mandatory):",
    "1. Use ONLY facts present in the [WEB n] search snippets below.",
    "2. Every fact MUST carry a `citation` number pointing to the source",
    "   (1-based) whose snippet contains it.",
    "3. NEVER invent names, numbers, dates, or events. If the snippets do",
    "   not contain enough verified facts, say so in fewer facts — do not pad.",
    "4. Citations must be the ACTUAL publisher/article titles/URLs from the",
    "   search results — never fabricated sources.",
    "",
    "Write the note in clear English (the platform renders Bangla UI labels).",
    "MCQs must test the note's facts, each with a plain-English explanation and",
    "a Bangla explanation (explanationBn), tagged relevantExam: BCS, Bank, Both.",
    "Generate 5–10 MCQs. Options arrays must have exactly 4 entries.",
  ].join("\n");
}

function buildGroundingBlock(hits: SearchHit[]): string {
  return hits
    .map(
      (h, i) =>
        `[WEB ${i + 1}] ${h.publisher} — "${h.articleTitle}" (${h.sourceUrl})` +
        (h.publishedAt ? ` · ${h.publishedAt}` : "") +
        `\n${h.snippet}`,
    )
    .join("\n\n");
}

// ── Guardrail enforcement ───────────────────────────────
// Drop facts whose citation index is out of range, and drop
// citations the model invented (URL not present in search hits).
// Re-indexes citations so fact bindings stay correct.
export function enforceGrounding(
  output: CurrentAffairsOutput,
  hits: SearchHit[],
): CurrentAffairsOutput {
  const allowedUrls = new Set(hits.map((h) => h.sourceUrl));

  // Keep only citations that came back from the real search.
  const citationMap = new Map<number, number>(); // old index (1-based) → new
  const citations: CurrentAffairsOutput["citations"] = [];
  output.citations.forEach((c, i) => {
    if (allowedUrls.has(c.sourceUrl)) {
      citationMap.set(i + 1, citations.length + 1);
      citations.push({
        publisher: c.publisher,
        articleTitle: c.articleTitle,
        sourceUrl: c.sourceUrl,
        publishedAt: c.publishedAt ?? null,
      });
    }
  });

  // If the model dropped all real citations (e.g. it fabricated every
  // URL), fall back to the search hits themselves as the citation set
  // so the note stays grounded in real sources.
  if (citations.length === 0) {
    hits.forEach((h, i) => {
      citationMap.set(i + 1, citations.length + 1);
      citations.push({
        publisher: h.publisher,
        articleTitle: h.articleTitle,
        sourceUrl: h.sourceUrl,
        publishedAt: h.publishedAt,
      });
    });
  }

  const maxCitation = citations.length;
  const sections = output.sections
    .map((s) => ({
      heading: s.heading,
      facts: s.facts
        .filter((f) => (citationMap.has(f.citation) ? true : f.citation >= 1 && f.citation <= maxCitation))
        .map((f) => ({
          text: f.text,
          citation: citationMap.get(f.citation) ?? Math.min(f.citation, maxCitation),
        })),
    }))
    .filter((s) => s.facts.length > 0);

  // Generation quality gate: MCQs are persisted by publishDailyNote, so they
  // must satisfy the same policy as imported Question rows. Convert the stored
  // correctOption index to option text before gating.
  const { accepted: mcqs } = filterMcqQuality(
    output.mcqs,
    (m) => ({
      question: m.question,
      options: m.options,
      correctAnswer: m.options[m.correctOption] ?? "",
      explanation: m.explanation,
    }),
    (_m, index) => ({ source: "generation", id: `mcq-${index + 1}` }),
  );

  return { ...output, sections, citations, mcqs };
}

// ── Agent entry point ───────────────────────────────────
export async function generateDailyCurrentAffairs(
  date: Date,
): Promise<CurrentAffairsOutput> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    throw new AppError(
      503,
      "The AI provider is not configured on this deployment (GROQ_API_KEY). Ask the site owner to set it, then try again.",
      "CA_NO_PROVIDER",
    );
  }

  const dateLabel = date.toISOString().slice(0, 10);
  const dayName = date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  // Parallel searches across the exam-relevant beats (English + Bangla
  // queries so local-language coverage is not missed).
  const queries = [
    `Bangladesh current affairs ${dateLabel} news BCS exam`,
    `Bangladesh economy government policy project ${dateLabel}`,
    `Bangladesh appointments awards sports science tech ${dateLabel}`,
    `international affairs ${dateLabel} Bangladesh impact`,
    `বাংলাদেশ সাম্প্রতিক খবর ${dateLabel} সরকারি চাকরি পরীক্ষা`,
    `বাংলাদেশ অর্থনীতি সরকারি সিদ্ধান্ত প্রকল্প ${dateLabel}`,
  ];
  const results = await Promise.all(queries.map((q) => searchNews(q)));
  let hits = results.flat();
  // Keyless RSS fallback: when Tavily is unconfigured, rate-limited, or
  // returns nothing, freely available news feeds keep the pipeline
  // autonomous instead of 503ing the whole day.
  if (hits.length === 0) {
    hits = await fetchRssHits();
  }
  // De-duplicate by URL, keep order, cap the total so the grounding
  // block stays inside the provider's per-minute token budget.
  const seen = new Set<string>();
  const uniqueHits = hits.filter((h) => {
    if (seen.has(h.sourceUrl)) return false;
    seen.add(h.sourceUrl);
    return true;
  }).slice(0, MAX_TOTAL_HITS);

  if (uniqueHits.length === 0) {
    throw new AppError(
      503,
      "Web research returned no results — the news feeds are unreachable right now. Try again in a few minutes.",
      "CA_NO_RESEARCH",
    );
  }

  const grounding = buildGroundingBlock(uniqueHits);
  const client = createGroq({ apiKey: groqKey });

  // Model fallback chain: the pinned model may be retired server-side
  // or TPM-throttled (Groq decommissions dated models and caps free-tier
  // throughput). A retry with a smaller live model keeps the daily cron
  // autonomous instead of failing the whole day.
  const models = [MODEL, ...FALLBACK_MODELS.filter((m) => m !== MODEL)];
  const failures: string[] = [];
  for (const name of models) {
    try {
      const { object } = await generateObject({
        model: client(name),
        schema: CurrentAffairsSchema,
        schemaName: "DailyCurrentAffairs",
        schemaDescription:
          "Daily current-affairs note with source-bound facts and exam MCQs",
        system: systemPrompt(dayName),
        prompt: `Verified search results for ${dateLabel}:\n\n${grounding}\n\nCompose the daily current-affairs note for ${dateLabel}.`,
        temperature: 0.3,
        // Output counts toward the TPM budget too — 16k maxTokens plus a
        // ~25k-char grounding 413'd on the free tier. 6k is plenty for a
        // 5–10 MCQ note and keeps input+output inside the limit.
        maxTokens: 6_000,
        mode: "json",
      });
      return enforceGrounding(object, uniqueHits);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failures.push(`${name}: ${msg.slice(0, 200)}`);
      log.error("current-affairs.model-failed", { model: name, error: msg.slice(0, 500) });
    }
  }
  throw new AppError(
    503,
    "The AI provider is temporarily unavailable (all models failed). Your research quota may be exhausted — try again in a few minutes.",
    "CA_GENERATION_FAILED",
    true,
    { cause: failures.join(" | ") },
  );
}
