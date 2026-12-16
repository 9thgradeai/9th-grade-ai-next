import type { AdaptiveExam, Server } from "@/lib/types";
import type {
  PracticeConfigResponseDTO,
  PracticeDifficultyFilter,
} from "~backend/services/practice-engine";
import type {
  ActiveAttemptPayloadDTO,
  CreateExamAttemptInput,
  SubmittedAttemptPayloadDTO,
} from "~backend/services/exam-attempt";

// ── Constants ──────────────────────────────────────────────

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 3;
const RETRY_DELAY_BASE_MS = 500;

const IDEMPOTENT_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// ── Error class ────────────────────────────────────────────

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = "UNKNOWN_ERROR", status = 500) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = "ApiError";
  }
}

// ── Internal helpers ───────────────────────────────────────

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

/**
 * Timeout-aware fetch that covers the ENTIRE request lifecycle — header
 * arrival AND the response body read. Previously the timer was cleared as soon
 * as `fetch()` resolved, leaving `response.json()` (the actual body) with no
 * timeout and no abort signal: a stalled body would hang the caller forever
 * (submitting state stuck, submission lock wedged — "submit button does
 * nothing"). The timer now lives until the body has been consumed, and an
 * abort at any stage surfaces as a retryable TIMEOUT ApiError.
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<{ response: Response; raw: unknown }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    let raw: unknown;
    if (response.status !== 204) {
      try {
        raw = await response.json();
      } catch (error) {
        // The only signal in play is our internal one (it overrides any caller
        // signal), so an AbortError mid-read = the timeout fired. A non-JSON
        // body (e.g. an edge error page) degrades to `null`; the caller falls
        // back to statusText for the message.
        if (isAbortError(error)) {
          throw new ApiError("Request timed out.", "TIMEOUT", 408);
        }
        raw = null;
      }
    }
    return { response, raw };
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiError("Request timed out.", "TIMEOUT", 408);
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError("Network request failed.", "NETWORK_ERROR", 0);
  } finally {
    clearTimeout(timeoutId);
  }
}

function getBackoffDelay(attempt: number): number {
  return RETRY_DELAY_BASE_MS * Math.pow(2, attempt);
}

type RequestOptions = RequestInit & { retries?: number; timeoutMs?: number };

/**
 * Single gateway for every browser → API call. Adds request correlation,
 * timeouts, error normalization, and exponential-backoff retries.
 *
 * Retries apply ONLY to idempotent verbs by default — mutations (POST/PATCH/
 * DELETE) are never retried automatically so a timeout can never double-apply
 * an action (e.g. an SRS review). Pass `retries` explicitly to opt a safe
 * mutation back in. Exam submission opts in because it is idempotent by
 * attemptId: the server resolves re-sends to the same token.
 */
async function request<T>(
  url: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  if (!headers.has("x-request-id")) {
    headers.set("x-request-id", crypto.randomUUID());
  }

  let retries = options.retries ?? MAX_RETRIES;
  if (!IDEMPOTENT_METHODS.has(method)) {
    retries = Math.min(retries, options.retries ?? 0);
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchOptions: RequestInit = { ...options, headers };
  delete (fetchOptions as RequestOptions).retries;
  delete (fetchOptions as RequestOptions).timeoutMs;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { response, raw } = await fetchWithTimeout(url, fetchOptions, timeoutMs);

      if (!response.ok) {
        const body =
          raw && typeof raw === "object"
            ? (raw as { error?: string; code?: string })
            : {};
        const errorMessage = body.error ?? response.statusText;
        const errorCode = body.code ?? `HTTP_${response.status}`;

        const shouldRetry =
          attempt < retries &&
          (response.status >= 500 || response.status === 408);

        if (shouldRetry) {
          const delay = getBackoffDelay(attempt);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        throw new ApiError(errorMessage, errorCode, response.status);
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return raw as T;
    } catch (error) {
      lastError = error as Error;

      if (error instanceof ApiError) {
        const shouldRetry =
          attempt < retries &&
          (error.status >= 500 ||
            error.status === 408 ||
            error.code === "NETWORK_ERROR" ||
            error.code === "TIMEOUT");

        if (shouldRetry) {
          const delay = getBackoffDelay(attempt);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
      }

      throw error;
    }
  }

  throw lastError ?? new ApiError("Request failed after retries.", "REQUEST_FAILED", 500);
}

/**
 * Auth/session calls share the gateway: timeout, x-request-id, ApiError
 * normalization, and opt-in retries for idempotent verbs. Mutations (login,
 * register, logout) are never retried automatically.
 */
export function authGateway<T>(url: string, options: RequestOptions = {}): Promise<T> {
  return request<T>(url, { credentials: "include", cache: "no-store", ...options });
}

// ── Read cache (stale-while-revalidate) ─────────────────────
// GETs are cached in-memory for a short TTL. Within the TTL the cached value is
// returned instantly (no refetch on every dashboard remount / tab switch); past
// it we refetch and update the cache. On a network failure we fall back to the
// last cached value instead of throwing, so the dashboard still renders offline
// or during blips.
//
// Bounds: the cache is a capped LRU (MAX_CACHE_ENTRIES) so long sessions on
// low-end devices cannot grow it without limit. In-flight GETs are deduped so
// rapid remounts/tab switches join one request instead of stampeding.

const CACHE_TTL_MS = 15_000;
const MAX_CACHE_ENTRIES = 100;
const cache = new Map<string, { ts: number; ttlMs: number; data: unknown }>();
// In-flight GET dedupe (notifications + rapid remounts join one request).
const inflightGets = new Map<string, Promise<unknown>>();

function cachePathKey(url: string): string {
  // Cache key is origin + path + sorted query, so param order never forks
  // entries and per-user data stays keyed by the full URL (cookies still
  // gate the server response — this cache is per-tab memory only).
  try {
    const u = new URL(url, "http://local");
    u.searchParams.sort();
    return u.pathname + (u.search ? `?${u.searchParams.toString()}` : "");
  } catch {
    return url;
  }
}

function cacheSet(key: string, entry: { ts: number; ttlMs: number; data: unknown }): void {
  cache.delete(key); // re-insert to mark most-recently-used
  cache.set(key, entry);
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

/** Clear cached GETs. With a prefix, only entries under that path are dropped
 * (e.g. a bookmark toggle invalidates `/api/bookmarks*`, not the whole
 * dashboard). Without a prefix the entire cache is cleared. */
export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    return;
  }
  const norm = cachePathKey(prefix);
  for (const key of [...cache.keys()]) {
    if (key === norm || key.startsWith(norm.endsWith("/") ? norm : `${norm}/`) || key.startsWith(`${norm}?`)) {
      cache.delete(key);
    }
  }
}

/** Derive the invalidation scope for a mutation URL: `/api/<resource>` —
 * `/api/notifications/5/read` → `/api/notifications`,
 * `/api/study-plan/tasks/3/toggle` → `/api/study-plan`. */
function mutationScope(url: string): string {
  try {
    const u = new URL(url, "http://local");
    const segs = u.pathname.split("/").filter(Boolean);
    return segs.length >= 2 ? `/${segs[0]}/${segs[1]}` : u.pathname;
  } catch {
    return url;
  }
}

export type CachedMeta = { stale: boolean; fetchedAt: number | null };

/**
 * Envelope assertion for gateway reads. The gateway throws on HTTP errors,
 * but a 200 with a drifted shape (`{ stat }` vs `{ stats }`) would otherwise
 * unwrap to `undefined` and crash a tab far from the cause. Fail fast with a
 * diagnosable INVALID_RESPONSE instead.
 */
function envelope<T>(data: unknown, key: string): T {
  if (!data || typeof data !== "object" || !(key in data)) {
    throw new ApiError(
      `Malformed response: missing "${key}".`,
      "INVALID_RESPONSE",
      500,
    );
  }
  return (data as Record<string, T>)[key];
}

/** SRS review state returned by POST /api/flashcards/review (mirrors
 * submitFlashcardReview in backend/services/flashcards.ts; dates arrive as
 * ISO strings over JSON). */
export type FlashcardReviewState = {
  flashcardId: number;
  nextReview: string;
  interval: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
};

/** GET /api/vocab/daily — today's counts plus the server-owned goal. */
export type VocabDailyProgressDTO = {
  wordsReviewed: number;
  totalReviewsToday: number;
  correctToday: number;
  streak: number;
  due: number;
  goal: number;
  goalSource: "adaptive" | "custom";
};

/** Result of POST /api/vocab/review (mirrors reviewVocabWord: SM-2 progress
 * plus the reviewed word). */
export type VocabReviewResult = {
  progress: {
    status: string;
    ease: number;
    interval: number;
    repetitions: number;
    nextReview: string;
    totalReviews: number;
    correctCount: number;
  };
  word: { id: number; word: string };
};

async function cachedGet<T>(
  url: string,
  options: RequestOptions = {},
  ttlMs: number = CACHE_TTL_MS,
): Promise<T> {
  const key = cachePathKey(url);
  const cached = cache.get(key);
  const fresh = cached && Date.now() - cached.ts < cached.ttlMs;

  if (fresh) {
    // Touch for LRU recency.
    cache.delete(key);
    cache.set(key, cached);
    return cached.data as T;
  }

  // Join an in-flight request for the same key instead of stampeding.
  const inflight = inflightGets.get(key);
  if (inflight) return inflight as Promise<T>;

  const p = (async (): Promise<T> => {
    try {
      const data = await request<T>(url, options);
      cacheSet(key, { ts: Date.now(), ttlMs, data });
      return data;
    } catch (error) {
      if (cached) {
        return cached.data as T;
      }
      throw error;
    } finally {
      inflightGets.delete(key);
    }
  })();
  inflightGets.set(key, p);
  return p;
}

/** JSON mutation helper — sets Content-Type, serializes the body, never retried.
 * On success only the mutation's own scope (e.g. `/api/bookmarks`) is
 * invalidated — unrelated cached tabs keep serving instead of thundering. */
function mutate<T>(
  url: string,
  method: string,
  body?: unknown,
  options?: { timeoutMs?: number; retries?: number },
): Promise<T> {
  const p = request<T>(url, {
    method,
    retries: options?.retries ?? 0,
    ...(options?.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
    ...(body !== undefined
      ? { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }
      : {}),
  });
  // Mutations invalidate their own read scope so subsequent cachedGet()
  // refetches instead of serving pre-mutation data as fresh.
  void p.then(() => invalidateCache(mutationScope(url))).catch(() => {});
  return p;
}

/** File download helper — returns a Blob for binary responses (PDF, etc.). */
async function downloadFile(
  url: string,
  options: RequestInit = {},
): Promise<Blob> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60_000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    if (!response.ok) {
      // Try to parse structured JSON error from the server (e.g. PDF_EXPORT_* codes)
      let errorBody: { error?: string; code?: string; requestId?: string } | null = null;
      try {
        errorBody = await response.json();
      } catch {
        // Not JSON — fall back to status text
      }
      const message = errorBody?.error || response.statusText;
      const code = errorBody?.code || `HTTP_${response.status}`;
      throw new ApiError(message, code, response.status);
    }

    return await response.blob();
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiError("Download timed out.", "TIMEOUT", 408);
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError("Network request failed.", "NETWORK_ERROR", 0);
  } finally {
    clearTimeout(timeoutId);
  }
}

const AUTH_FETCH_INIT = { credentials: "include", cache: "no-store" } as const;

// ── Typed API methods ──────────────────────────────────────

export const api = {
  questions: (params?: {
    subject?: string;
    topic?: string;
    difficulty?: string;
    q?: string;
    paths?: string[];
    ids?: number[];
    year?: number;
    sourceExam?: string;
    bcsTerm?: string;
    paperId?: number;
    pyqOnly?: boolean;
    limit?: number;
    page?: number;
    ecosystem?: string;
  }): Promise<Server.QuestionDTO[]> => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v === undefined) continue;
        if (Array.isArray(v)) {
          if (v.length > 0) qs.set(k, v.join(","));
        } else if (String(v).length > 0) {
          qs.set(k, String(v));
        }
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return cachedGet<{ questions: Server.QuestionDTO[] }>(`/api/questions${suffix}`).then((d) => d.questions);
  },

  /** Spotlight (Home-tab rotating MCQ): random questions drawn strictly from
   * the stored question bank, round-robin across subjects. ttl 0 = never
   * served from the read cache, every call must be freshly random. */
  spotlight: (params?: {
    ecosystem?: string;
    count?: number;
    excludeIds?: number[];
  }): Promise<Server.QuestionDTO[]> => {
    const qs = new URLSearchParams();
    if (params?.ecosystem) qs.set("ecosystem", params.ecosystem);
    if (params?.count !== undefined) qs.set("count", String(params.count));
    if (params?.excludeIds && params.excludeIds.length > 0) qs.set("exclude", params.excludeIds.join(","));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return cachedGet<{ questions: Server.QuestionDTO[] }>(`/api/spotlight${suffix}`, {}, 0).then((d) => d.questions);
  },

  /** Wrong-Answer Notebook (ভুলের নোটবুক): questions whose latest attempt was wrong. */
  wrongAnswers: (params?: { page?: number; limit?: number }): Promise<{
    questions: Server.QuestionDTO[];
    total: number;
    page: number;
    limit: number;
  }> => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return cachedGet<{
      questions: Server.QuestionDTO[];
      total: number;
      page: number;
      limit: number;
    }>(`/api/wrong-answers${suffix}`);
  },

  /** Weak topics (lowest accuracy) for the signed-in user. */
  weakTopics: (): Promise<Server.WeakTopicDTO[]> =>
    cachedGet<{ topics: Server.WeakTopicDTO[] }>("/api/weak-topics").then((d) => d.topics),

  /** Points leaderboard; `me` is null for users with no progress row. */
  leaderboard: (limit?: number): Promise<{
    entries: Server.LeaderboardEntryDTO[];
    me: { rank: number; points: number } | null;
  }> => {
    const suffix = limit ? `?limit=${limit}` : "";
    return cachedGet<{
      entries: Server.LeaderboardEntryDTO[];
      me: { rank: number; points: number } | null;
    }>(`/api/leaderboard${suffix}`);
  },

  /** Recent completed daily quizzes for the signed-in user. */
  dailyQuizHistory: (limit?: number): Promise<Server.DailyQuizHistoryItemDTO[]> => {
    const suffix = limit ? `?limit=${limit}` : "";
    return cachedGet<{ history: Server.DailyQuizHistoryItemDTO[] }>(
      `/api/daily-quiz/history${suffix}`,
    ).then((d) => d.history);
  },

  questionBankCategories: (ecosystem?: string): Promise<Server.QuestionBankCategoryDTO[]> => {
    const qs = ecosystem ? `?ecosystem=${encodeURIComponent(ecosystem)}` : "";
    return cachedGet<{ categories: Server.QuestionBankCategoryDTO[] }>(`/api/question-bank/categories${qs}`).then((d) => d.categories);
  },

  /** Distinct PYQ facet values (years / BCS terms / source exams) for a subject. */
  questionBankFacets: (subject: string, ecosystem?: string): Promise<Server.QuestionBankFacetsDTO> => {
    const qs = new URLSearchParams();
    qs.set("subject", subject);
    if (ecosystem) qs.set("ecosystem", ecosystem);
    return cachedGet<{ facets: Server.QuestionBankFacetsDTO }>(`/api/question-bank/facets?${qs.toString()}`).then((d) => d.facets);
  },

  /** Exam-library hierarchy: ExamCategory → Exam → ExamPaper (BCS → Preliminary → specific paper). */
  examLibrary: (ecosystem?: string): Promise<Server.ExamCategoryDTO[]> => {
    const qs = ecosystem ? `?ecosystem=${encodeURIComponent(ecosystem)}` : "";
    return cachedGet<{ exams: Server.ExamCategoryDTO[] }>(`/api/question-bank/exams${qs}`).then((d) => d.exams);
  },

  flashcards: (subject?: string, exam?: string): Promise<Server.FlashcardDTO[]> => {
    const params = new URLSearchParams();
    if (subject) params.set("subject", subject);
    if (exam) params.set("exam", exam);
    const qs = params.size ? `?${params}` : "";
    return cachedGet<{ flashcards: Server.FlashcardDTO[] }>(`/api/flashcards${qs}`).then((d) => d.flashcards);
  },

  reviewFlashcard: (flashcardId: number, rating: 0 | 1 | 2 | 3): Promise<FlashcardReviewState> =>
    request<{ state: FlashcardReviewState }>("/api/flashcards/review", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify({ flashcardId, rating }),
      headers: { "Content-Type": "application/json" },
    }).then((d) => envelope<FlashcardReviewState>(d, "state")),

  studyPlan: (): Promise<Server.StudyTaskDTO[]> =>
    cachedGet<{ tasks: Server.StudyTaskDTO[] }>("/api/study-plan").then((d) => envelope<Server.StudyTaskDTO[]>(d, "tasks")),

  dailyQuiz: (ecosystem?: string): Promise<Server.DailyQuizDTO | null> => {
    const qs = ecosystem ? `?ecosystem=${encodeURIComponent(ecosystem)}` : "";
    return cachedGet<{ quiz: Server.DailyQuizDTO | null }>(`/api/daily-quiz${qs}`).then((d) => d.quiz);
  },

  news: (): Promise<Server.FlashNewsDTO[]> =>
    cachedGet<{ news: Server.FlashNewsDTO[] }>("/api/flash-news").then((d) => d.news),

  notifications: (opts?: { limit?: number; cursor?: number; type?: string }): Promise<{ notifications: Server.NotificationDTO[]; total: number; nextCursor: number | null; unreadCount: number }> => {
    const params = new URLSearchParams();
    if (opts?.limit) params.set("limit", String(opts.limit));
    if (opts?.cursor) params.set("cursor", String(opts.cursor));
    if (opts?.type) params.set("type", opts.type);
    const qs = params.toString();
    const url = `/api/notifications${qs ? `?${qs}` : ""}`;
    // Unified on cachedGet with ttl 0: no caching (same freshness as before),
    // but rapid remounts join one in-flight request and failures fall back to
    // the last value instead of blanking the bell.
    return cachedGet<{ notifications: Server.NotificationDTO[]; total: number; nextCursor: number | null; unreadCount: number }>(url, {}, 0);
  },

  markNotificationRead: (id: number): Promise<{ read: boolean }> =>
    mutate(`/api/notifications/${id}/read`, "POST"),

  markAllNotificationsRead: (): Promise<{ count: number }> =>
    mutate("/api/notifications/read-all", "POST"),

  deleteNotification: (id: number): Promise<{ deleted: boolean }> =>
    mutate(`/api/notifications/${id}`, "DELETE"),

  notificationPreferences: (): Promise<{ preferences: { info: boolean; success: boolean; warning: boolean; reminder: boolean } }> =>
    request("/api/notifications/preferences"),

  updateNotificationPreferences: (prefs: { info?: boolean; success?: boolean; warning?: boolean; reminder?: boolean }): Promise<{ preferences: { info: boolean; success: boolean; warning: boolean; reminder: boolean } }> =>
    mutate("/api/notifications/preferences", "PATCH", prefs),

  badges: (): Promise<Server.BadgeDTO[]> =>
    cachedGet<{ badges: Server.BadgeDTO[] }>("/api/badges").then((d) => d.badges),

  /**
   * Recommendation funnel (fire-and-forget — never blocks navigation or
   * surfaces errors; the decision engine learns from acceptance counts).
   */
  recordRecAccepted: (rec: { recId: string; target: string; subject?: string; topic?: string }): void => {
    try {
      void request<{ ok: boolean }>("/api/learning-events", {
        method: "POST",
        ...AUTH_FETCH_INIT,
        body: JSON.stringify({ type: "REC_ACCEPTED", metadata: rec }),
        headers: { "Content-Type": "application/json" },
      }).catch(() => {
        /* analytics must never break the product */
      });
    } catch {
      /* ignore */
    }
  },

  /**
   * Session completion for a rec-started session (same fire-and-forget
   * contract). Emitted once per session with its outcome attached.
   */
  recordRecCompleted: (rec: {
    recId: string;
    target: string;
    total: number;
    correct: number;
  }): void => {
    try {
      void request<{ ok: boolean }>("/api/learning-events", {
        method: "POST",
        ...AUTH_FETCH_INIT,
        body: JSON.stringify({ type: "REC_COMPLETED", metadata: rec }),
        headers: { "Content-Type": "application/json" },
      }).catch(() => {
        /* analytics must never break the product */
      });
    } catch {
      /* ignore */
    }
  },

  subjectReports: (): Promise<Array<{ name: string; score: number; attempted: number; correct: number }>> =>
    cachedGet<{ reports: Array<{ name: string; score: number; attempted: number; correct: number }> }>("/api/subject-reports").then((d) => d.reports),

  dashboardStats: (days?: number): Promise<Server.DashboardStatsDTO> => {
    const suffix = days && days > 7 ? `?days=${days}` : "";
    return cachedGet<{ stats: Server.DashboardStatsDTO }>(`/api/dashboard-stats${suffix}`).then((d) => envelope<Server.DashboardStatsDTO>(d, "stats"));
  },

  preparationIntelligence: (opts?: { window?: number }): Promise<Server.PreparationIntelligenceDTO> => {
    const suffix = opts?.window ? `?window=${opts.window}` : "";
    return request<{ intelligence: Server.PreparationIntelligenceDTO }>(
      `/api/preparation-intelligence${suffix}`,
    ).then((d) => envelope<Server.PreparationIntelligenceDTO>(d, "intelligence"));
  },

  /**
   * Staged Home load (Phase 1) with Phase-3 caching: served from the shared
   * 15s read cache (in-flight dedupe + offline fallback included). Every
   * mutation (`mutate()`) invalidates this cache, so task toggles and exam
   * submissions never render stale — while rapid Home remounts/tab switches
   * within the TTL cost zero network. Returns a partial DTO — merge over
   * EMPTY_INTELLIGENCE (see `@/lib/intelligence`).
   */
  preparationIntelligenceScope: (
    scope: "pulse" | "tasks" | "analytics",
  ): Promise<Partial<Server.PreparationIntelligenceDTO>> =>
    cachedGet<{ intelligence: Partial<Server.PreparationIntelligenceDTO> }>(
      `/api/preparation-intelligence?scope=${scope}`,
    ).then((d) => envelope<Partial<Server.PreparationIntelligenceDTO>>(d, "intelligence")),

  examSchedule: (): Promise<Server.ExamScheduleDTO[]> =>
    cachedGet<{ exams: Server.ExamScheduleDTO[] }>("/api/exam-schedule").then((d) => d.exams),

  mockTestResults: (): Promise<Server.MockTestResultDTO[]> =>
    cachedGet<{ results: Server.MockTestResultDTO[] }>("/api/mock-test/results").then((d) => d.results),

  examConfig: (ecosystem?: string): Promise<Server.ExamSubjectDTO[]> => {
    const qs = ecosystem ? `?v=2&ecosystem=${encodeURIComponent(ecosystem)}` : "?v=2";
    return cachedGet<{ subjects: Server.ExamSubjectDTO[] }>(`/api/exam/config${qs}`).then((d) => d.subjects);
  },

  /**
   * Compact summary of the canonical syllabus-driven config for an ecosystem
   * (marks, question counts, scoring, provenance, validity). Returns `null`
   * when the ecosystem has no registered config.
   *
   * `?full=1` is intentionally NOT used here — call `examConfigFull` when the
   * full topic tree (with allocation paths) is needed.
   */
  examConfigSummary: (ecosystem: string): Promise<Server.ExamConfigSummaryDTO | null> =>
    cachedGet<{ examConfigSummary: Server.ExamConfigSummaryDTO | null }>(
      `/api/exam/config?v=2&ecosystem=${encodeURIComponent(ecosystem)}`,
    ).then((d) => d.examConfigSummary),

  /** Full canonical config (subjects + nested topic tree + allocation paths). */
  examConfigFull: (ecosystem: string): Promise<Server.ExamConfigDTO | null> =>
    cachedGet<{ examConfig: Server.ExamConfigDTO | null }>(
      `/api/exam/config?v=2&full=1&ecosystem=${encodeURIComponent(ecosystem)}`,
    ).then((d) => d.examConfig),

  // ── Syllabus-driven paper build ─────────────────────────────

  /**
   * Report whether the official full paper for an ecosystem can be assembled
   * from live inventory today (per-subject capacity + deficits). Read-only.
   */
  paperReadiness: (ecosystem: string): Promise<Server.PaperReadinessDTO> =>
    request<{ readiness: Server.PaperReadinessDTO }>(
      `/api/exam/paper?ecosystem=${encodeURIComponent(ecosystem)}`,
      { method: "GET", ...AUTH_FETCH_INIT },
    ).then((d) => d.readiness),

  /**
   * Assemble a syllabus-driven paper for an ecosystem + mode.
   *
   * Selection uses CONFIG subject/topic ids (e.g. `bcs.bangla`), unlike
   * `buildExam` which uses numeric DB subject ids. Omit `selection` for the
   * official full paper; full papers (mock/real) reject with
   * `EXAM_PAPER_INFEASIBLE` (HTTP 422) when inventory cannot meet the quotas.
   */
  buildConfiguredPaper: async (params: {
    ecosystem: Server.ExamEcosystemCode;
    mode: Server.ExamMode;
    selection?: {
      subjects?: Array<{ subjectId: string; topics?: string[] }>;
      requested?: number;
      perSubject?: Record<string, number>;
    };
    shuffleQuestions?: boolean;
    seed?: number;
  }): Promise<Server.ConfiguredPaperDTO> => {
    const data = await request<{ paper: Server.ConfiguredPaperDTO }>("/api/exam/paper", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(params),
      headers: { "Content-Type": "application/json" },
      retries: 1,
      timeoutMs: 30_000,
    });
    return data.paper;
  },


  // ── Exam History & Real Exam ────────────────────────────────

  /** Fetch user's exam history (past attempts + upcoming exams). */
  examHistory: (): Promise<Server.ExamHistoryDTO> =>
    cachedGet<{ history: Server.ExamHistoryDTO }>("/api/exam-history").then((d) => envelope<Server.ExamHistoryDTO>(d, "history")),

  /** Fetch available exam papers for real exam (offline PDF). */
  examPapers: (): Promise<Array<{
    id: number;
    titleBn: string;
    titleEn: string;
    examId: number;
    examNameBn: string;
    examNameEn: string;
    examType: string;
    year: number | null;
    heldOn: string | null;
    durationMin: number | null;
    totalQuestions: number | null;
    availableQuestions: number;
    provenance: string;
    subjectId: number | null;
    subjectNameBn: string | null;
  }>> =>
    cachedGet<{ papers: Array<{
      id: number;
      titleBn: string;
      titleEn: string;
      examId: number;
      examNameBn: string;
      examNameEn: string;
      examType: string;
      year: number | null;
      heldOn: string | null;
      durationMin: number | null;
      totalQuestions: number | null;
      availableQuestions: number;
      provenance: string;
      subjectId: number | null;
      subjectNameBn: string | null;
    }> }>("/api/exam-papers").then((d) => d.papers),

  /** Fetch questions for a specific exam paper. */
  examPaperQuestions: (paperId: number): Promise<Server.RealExamQuestionDTO[]> =>
    cachedGet<{ questions: Server.RealExamQuestionDTO[] }>(`/api/exam-papers/${paperId}`).then((d) => d.questions),

  /** Export real exam to PDF.
   *
   * Two protocols (server decides by payload):
   * - `{ paperId }` for official papers — the server loads the questions
   *   itself, so the client uploads ~200 bytes instead of the full JSON.
   * - `{ questions }` for custom-built papers that only exist client-side.
   */
  exportRealExam: async (params: {
    questions?: Server.RealExamQuestionDTO[];
    paperId?: number;
    title: string;
    examName: string;
    exportOptions: Server.RealExamExportOptions;
    durationMin: number;
  }): Promise<Blob> => {
    return downloadFile("/api/real-exam/export", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(params),
      headers: { "Content-Type": "application/json" },
    });
  },

  /**
   * Question-set print HTML export. Shared by Question Bank (BCS/Bank),
   * practice sets, and mock exams. Server returns print-ready HTML (no
   * Chromium). Accepts either `paperId`, `questionIds`, or inline `questions`.
   */
  exportQuestionSetPdf: async (params: {
    title: string;
    subtitle?: string;
    ecosystem?: string;
    layoutMode: "single" | "double" | "concise";
    contentMode: "questions_only" | "questions_answers" | "questions_answers_explanations";
    paperId?: number;
    questionIds?: number[];
    questions?: Array<{
      question?: string;
      options?: string[];
      correctAnswer?: string;
      explanation?: string;
      subject?: string;
      sourceExam?: string;
      year?: number | null;
      questionNumber?: number | null;
    }>;
    meta?: { year?: number | null; totalQuestions?: number; durationMin?: number | null };
  }): Promise<{ html: string; filename: string; title: string; subtitle?: string; layout: string; contentMode: string; questions: unknown[] }> =>
    request("/api/question-bank/export", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(params),
      headers: { "Content-Type": "application/json" },
    }),

  buildExam: async (config: Server.ExamSelectionRequest): Promise<Server.ExamBuildResultDTO> => {
    const data = await request<{ exam: Server.ExamBuildResultDTO }>("/api/exam/build", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(config),
      headers: { "Content-Type": "application/json" },
    });
    return data.exam;
  },

  submitExam: async (params: {
    attemptId: string;
    questionIds: number[];
    durationSec: number;
    answers: { questionId: number; selected: string }[];
  }): Promise<Server.ExamResultDTO> => {
    const data = await request<{ result: Server.ExamResultDTO }>(`/api/exams/${params.attemptId}/submit`, {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify({ questionIds: params.questionIds, durationSec: params.durationSec, answers: params.answers }),
      headers: { "Content-Type": "application/json", "Idempotency-Key": params.attemptId },
      // Safe to retry: the server is idempotent by Idempotency-Key and resolves
      // re-sends to the original result. Mobile blips become invisible
      // recoveries instead of hard failures.
      retries: 2,
      // Grading is a heavy transaction — give slow networks / cold starts a
      // fair window before giving up.
      timeoutMs: 45_000,
    });
    return data.result;
  },

  /** Reconciliation check after a timeout/drop — must be called before retrying. */
  getExamSubmissionStatus: (attemptId: string): Promise<{ attemptId: string; status: string; result?: Server.ExamResultDTO }> =>
    request<{ attemptId: string; status: string; result?: Server.ExamResultDTO }>(`/api/exams/${attemptId}/submission-status`, {
      method: "GET",
      ...AUTH_FETCH_INIT,
    }),

  startExam: async (params: {
    attemptId: string;
    questionIds: number[];
    durationSec?: number;
  }): Promise<{ attemptId: string; status: "IN_PROGRESS" }> =>
    request<{ attemptId: string; status: "IN_PROGRESS" }>("/api/exam/start", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(params),
      headers: { "Content-Type": "application/json" },
    }),

  // ── Enterprise Practice & Exam Engine (/api/exams/*) ─────────
  practiceEngineConfig: (filters: {
    ecosystem?: string | null;
    difficulty?: PracticeDifficultyFilter;
    pyqOnly?: boolean;
    unseenOnly?: boolean;
    weakOnly?: boolean;
  }): Promise<PracticeConfigResponseDTO> => {
    const qs = new URLSearchParams();
    if (filters.ecosystem) qs.set("ecosystem", filters.ecosystem);
    if (filters.difficulty && filters.difficulty !== "ALL") qs.set("difficulty", filters.difficulty);
    if (filters.pyqOnly) qs.set("pyqOnly", "true");
    if (filters.unseenOnly) qs.set("unseenOnly", "true");
    if (filters.weakOnly) qs.set("weakOnly", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<PracticeConfigResponseDTO>(`/api/exams/config${suffix}`, {
      method: "GET",
      ...AUTH_FETCH_INIT,
    });
  },

  createExamAttempt: (input: CreateExamAttemptInput): Promise<ActiveAttemptPayloadDTO> =>
    request<ActiveAttemptPayloadDTO>("/api/exams/attempts", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
      timeoutMs: 30_000,
    }),

  getExamAttempt: (
    attemptId: string,
  ): Promise<ActiveAttemptPayloadDTO | SubmittedAttemptPayloadDTO> =>
    request<ActiveAttemptPayloadDTO | SubmittedAttemptPayloadDTO>(`/api/exams/${attemptId}`, {
      method: "GET",
      ...AUTH_FETCH_INIT,
    }),

  syncExamResponses: (
    attemptId: string,
    patch: {
      answers?: Record<string, string>;
      flaggedIds?: number[];
      timeSpentMs?: Record<string, number>;
      currentIndex?: number;
    },
  ): Promise<{ ok: true; savedAt: string }> =>
    request<{ ok: true; savedAt: string }>(`/api/exams/${attemptId}/responses`, {
      method: "PATCH",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(patch),
      headers: { "Content-Type": "application/json" },
      retries: 1,
    }),

  checkInstantAnswer: (
    attemptId: string,
    questionId: number,
    selected: string,
  ): Promise<{
    questionId: number;
    isCorrect: boolean;
    correctOption: string;
    explanation: string;
  }> =>
    request(`/api/exams/${attemptId}/check`, {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify({ questionId, selected }),
      headers: { "Content-Type": "application/json" },
    }),

  submitPracticeAttempt: (
    attemptId: string,
    payload: {
      idempotencyKey: string;
      questionIds: number[];
      durationSec: number;
      answers: { questionId: number; selected: string }[];
      timeSpentMs?: Record<number, number>;
      flaggedIds?: number[];
    },
  ): Promise<SubmittedAttemptPayloadDTO> =>
    request<SubmittedAttemptPayloadDTO>(`/api/exams/${attemptId}/submit`, {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": payload.idempotencyKey,
      },
      retries: 2,
      timeoutMs: 45_000,
    }),

  submitDailyQuiz: async (
    quizId: number,
    answers: { questionId: number; selected: string }[],
  ): Promise<{ correct: number; total: number; score: number; pointsEarned: number }> => {
    const data = await request<{ summary: { correct: number; total: number; score: number; pointsEarned: number } }>(
      "/api/daily-quiz/submit",
      {
        method: "POST",
        ...AUTH_FETCH_INIT,
        body: JSON.stringify({ quizId, answers }),
        headers: { "Content-Type": "application/json" },
      },
    );
    return data.summary;
  },

  submitPractice: async (
    answers: { questionId: number; selected: string | string[]; durationSec?: number; confidence?: number }[],
    ecosystem?: string | null,
  ): Promise<{
    correct: number;
    total: number;
    score: number;
    pointsEarned: number;
    wrong?: number;
    negativeMarks?: number;
    finalScore?: number;
    penaltyPerWrong?: number;
    feedback?: Record<number, { masteryStatus: string; isMistake: boolean; justMastered: boolean }>;
  }> => {
    const data = await request<{
      summary: {
        correct: number;
        total: number;
        score: number;
        pointsEarned: number;
        wrong?: number;
        negativeMarks?: number;
        finalScore?: number;
        penaltyPerWrong?: number;
        feedback?: Record<number, { masteryStatus: string; isMistake: boolean; justMastered: boolean }>;
      };
    }>(
      "/api/practice/submit",
      {
        method: "POST",
        ...AUTH_FETCH_INIT,
        body: JSON.stringify({ answers, ecosystem: ecosystem ?? undefined }),
        headers: { "Content-Type": "application/json" },
        // No auto-retry: practice writes attempts without an idempotency key;
        // a retry could double-count points. The caller surfaces the error and
        // the user can tap again (joined via in-flight guard, never wedged).
        timeoutMs: 30_000,
      },
    );
    return data.summary;
  },

  documents: (): Promise<Server.DocumentDTO[]> =>
    cachedGet<{ documents: Server.DocumentDTO[] }>("/api/documents").then((d) => d.documents),

  bookmarks: (): Promise<number[]> =>
    cachedGet<{ bookmarked: number[] }>("/api/bookmarks").then((d) => envelope<number[]>(d, "bookmarked")),

  toggleBookmark: (questionId: number): Promise<{ bookmarked: boolean }> =>
    mutate("/api/bookmarks", "POST", { questionId }),

  toggleStudyTask: (taskId: number): Promise<{ completed: boolean }> =>
    mutate(`/api/study-plan/tasks/${taskId}/toggle`, "POST"),

  createStudyTask: (task: { title: string; subject: string; day: string; duration?: number; priority?: string }): Promise<{ task: Server.StudyTaskDTO }> =>
    mutate<{ task: Server.StudyTaskDTO }>("/api/study-plan", "POST", task),

  // ── Mistake / Mastery system ─────────────────────────────

  /** Paginated mistake list with filters. */
  mistakes: (params?: {
    page?: number;
    limit?: number;
    subject?: string;
    status?: string;
    difficulty?: string;
    topic?: string;
    errorType?: string;
    sort?: string;
  }): Promise<{
    data: Server.MistakeItemDTO[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && String(v).length > 0) qs.set(k, String(v));
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return cachedGet(`/api/mistakes${suffix}`);
  },

  /** Mistake statistics for the signed-in user. */
  mistakeStats: (): Promise<Server.MistakeStatsDTO> =>
    cachedGet<Server.MistakeStatsDTO>("/api/mistakes/stats"),

  /** Overall answer-history accuracy stats for the signed-in user. */
  mistakeOverallStats: (): Promise<Server.OverallStatsDTO> =>
    cachedGet<Server.OverallStatsDTO>("/api/mistakes/stats/overall"),

  /** Subject → topic → subtopic selection tree over the user's own mistakes. */
  mistakeExamSelection: (): Promise<Server.MistakeSelectionSubjectDTO[]> =>
    cachedGet<{ subjects: Server.MistakeSelectionSubjectDTO[] }>("/api/mistakes/exam/config").then(
      (d) => d.subjects,
    ),

  /** Mistake counts per subject. */
  mistakeSubjects: (): Promise<Server.SubjectMistakeCountDTO[]> =>
    cachedGet<{ subjects: Server.SubjectMistakeCountDTO[] }>("/api/mistakes/subjects").then(
      (d) => d.subjects,
    ),

  /** Build a mistake practice exam. */
  buildMistakeExam: async (
    config: Server.MistakeExamConfigDTO,
  ): Promise<Server.ExamBuildResultDTO> => {
    const data = await request<{ result: Server.ExamBuildResultDTO }>("/api/mistakes/exam", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      body: JSON.stringify(config),
      headers: { "Content-Type": "application/json" },
    });
    return data.result;
  },

  // ── Vocab — AI-Powered Vocabulary Mastery ──────────
  vocabWords: (params?: { limit?: number; exam?: string; difficulty?: string; search?: string; due?: string; status?: string; kind?: "words" | "idioms"; all?: boolean }): Promise<Server.VocabWordDTO[]> => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.exam) qs.set("exam", params.exam);
    if (params?.difficulty) qs.set("difficulty", params.difficulty);
    if (params?.search) qs.set("search", params.search);
    if (params?.due) qs.set("due", params.due);
    if (params?.status) qs.set("status", params.status);
    if (params?.kind) qs.set("kind", params.kind);
    if (params?.all) qs.set("all", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return cachedGet<{ words: Server.VocabWordDTO[] }>(`/api/vocab/words${suffix}`).then((d) => d.words);
  },

  vocabAdd: (payload: Record<string, unknown>): Promise<{ created: boolean; word: Server.VocabWordDTO }> =>
    request("/api/vocab/add", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  vocabNotes: (): Promise<Server.VocabNoteDTO[]> =>
    request<{ notes: Server.VocabNoteDTO[] }>("/api/vocab/notes", { ...AUTH_FETCH_INIT }).then((d) => d.notes),
  vocabNoteSave: (wordId: number, note: string): Promise<Server.VocabNoteDTO> =>
    request<{ note: Server.VocabNoteDTO }>("/api/vocab/notes", {
      method: "POST",
      ...AUTH_FETCH_INIT,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wordId, note }),
    }).then((d) => d.note),
  vocabNoteDelete: (wordId: number): Promise<void> =>
    request<{ ok: true }>("/api/vocab/notes", {
      method: "DELETE",
      ...AUTH_FETCH_INIT,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wordId }),
    }).then(() => undefined),
  vocabStats: (): Promise<{ total: number; mastered: number; learning: number; due: number; reviewed: number }> =>
    cachedGet<{ total: number; mastered: number; learning: number; due: number; reviewed: number }>("/api/vocab/stats").then((d) => d),
  reviewVocab: (wordId: number, rating: number): Promise<VocabReviewResult> =>
    request<VocabReviewResult>("/api/vocab/review", { method: "POST", ...AUTH_FETCH_INIT, body: JSON.stringify({ wordId, rating }), headers: { "Content-Type": "application/json" } }),
  vocabDaily: (): Promise<VocabDailyProgressDTO> =>
    cachedGet<VocabDailyProgressDTO>("/api/vocab/daily").then((d) => d),
  vocabDailySetGoal: (goal: number | null): Promise<{ goal: number | null; goalSource: "adaptive" | "custom" }> =>
    request("/api/vocab/daily", {
      method: "PATCH",
      ...AUTH_FETCH_INIT,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal }),
    }),
  vocabQuiz: (params?: { count?: number; difficulty?: string; mode?: "recognize" | "recall" | "context" | "collocation" }): Promise<Server.VocabQuizWordDTO[]> => {
    const qs = new URLSearchParams();
    if (params?.count) qs.set("count", String(params.count));
    if (params?.difficulty) qs.set("difficulty", params.difficulty);
    if (params?.mode) qs.set("mode", params.mode);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    // "Try Again" must get a fresh question set, not the 15s cached page.
    return request<{ words: Server.VocabQuizWordDTO[] }>(`/api/vocab/quiz${suffix}`, { ...AUTH_FETCH_INIT }).then((d) => d.words);
  },
  vocabWordOfDay: (): Promise<Server.WordOfDayDTO> =>
    cachedGet<{ word: Server.WordOfDayDTO }>("/api/vocab/word-of-the-day").then((d) => d.word),
  vocabWeeklyWords: (): Promise<Server.WordOfDayDTO[]> =>
    cachedGet<{ words: Server.WordOfDayDTO[] }>("/api/vocab/word-of-the-day?weekly=true").then((d) => d.words),
  vocabAiMnemonic: (word: string, bengaliMeaning: string, context?: string): Promise<{ mnemonic: string; source: string }> =>
    request("/api/ai/vocab", { method: "POST", ...AUTH_FETCH_INIT, body: JSON.stringify({ action: "mnemonic", word, bengaliMeaning, context }), headers: { "Content-Type": "application/json" } }),
  vocabAiExamples: (word: string, partOfSpeech: string, difficulty?: string): Promise<{ examples: string[]; source: string }> =>
    request("/api/ai/vocab", { method: "POST", ...AUTH_FETCH_INIT, body: JSON.stringify({ action: "examples", word, partOfSpeech, difficulty }), headers: { "Content-Type": "application/json" } }),
  // The analytics route returns the DTO directly (not wrapped in `{ analytics }`).
  vocabAnalytics: (): Promise<Server.VocabAnalyticsDTO> =>
    cachedGet<Server.VocabAnalyticsDTO>("/api/vocab/analytics"),
  vocabDecks: (): Promise<Server.VocabDeckDTO[]> =>
    cachedGet<{ decks: Server.VocabDeckDTO[] }>("/api/vocab/decks").then((d) => d.decks),
  vocabStream: (params?: { mode?: "due" | "daily" | "mixed" | "all"; cursor?: number; limit?: number }): Promise<Server.VocabStreamResponse> => {
    const qs = new URLSearchParams();
    if (params?.mode) qs.set("mode", params.mode);
    if (params?.cursor) qs.set("cursor", String(params.cursor));
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    // Do not use cachedGet here: a stale 15s page would replay the same small
    // batch and make the hands-free circulation repeat a fixed set of words.
    return request<Server.VocabStreamResponse>(`/api/vocab/stream${suffix}`, { ...AUTH_FETCH_INIT });
  },

  // ── Daily Current Affairs ───────────────────────────────
  currentAffairsLatest: (date?: string): Promise<Server.CurrentAffairsLatestDTO> =>
    request<Server.CurrentAffairsLatestDTO>(
      `/api/current-affairs/latest${date ? `?date=${encodeURIComponent(date)}` : ""}`,
      { ...AUTH_FETCH_INIT },
    ),

  saveCurrentAffairsNote: (
    dailyNoteId: string,
    customContentJson: unknown,
  ): Promise<{ updatedAt: string }> =>
    mutate<{ updatedAt: string }>("/api/current-affairs/user-note", "POST", {
      dailyNoteId,
      customContentJson,
    }),

  exportCurrentAffairsPdf: (date?: string): Promise<Blob> =>
    downloadFile(
      `/api/current-affairs/export${date ? `?date=${encodeURIComponent(date)}` : ""}`,
      { ...AUTH_FETCH_INIT },
    ),

  generateCurrentAffairsNote: (date?: string): Promise<Server.CurrentAffairsLatestDTO & { generated: boolean }> =>
    // Research + LLM generation takes ~15–60s — the 15s default would abort
    // healthy generations (and the abort looked like a server 500 in logs).
    mutate<Server.CurrentAffairsLatestDTO & { generated: boolean }>("/api/current-affairs/generate", "POST", {
      ...(date ? { date } : {}),
    }, { timeoutMs: 120_000 }),

  submitCurrentAffairsMcq: (
    dailyNoteId: string,
    answers: Array<{ mcqId: string; selectedOption: number; durationSec?: number }>,
    ecosystemId?: number | null,
  ): Promise<{ summary: { correct: number; total: number; score: number; pointsEarned: number } }> =>
    mutate("/api/current-affairs/mcq-attempt", "POST", {
      dailyNoteId,
      answers,
      ...(ecosystemId !== undefined ? { ecosystemId } : {}),
    }),
};

// ── Account / settings methods (auth endpoints) ─────────────

export const account = {
  updateProfile: (name: string): Promise<{ user: Server.UserDTO }> =>
    mutate<{ user: Server.UserDTO }>("/api/auth/profile", "PATCH", { name }),

  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) =>
    mutate<{ success: boolean }>("/api/auth/change-password", "POST", {
      currentPassword,
      newPassword,
      confirmPassword,
    }),

  deleteAccount: (): Promise<{ success: boolean }> =>
    request<{ success: boolean }>("/api/auth/account", {
      method: "DELETE",
      ...AUTH_FETCH_INIT,
    }),

  // Invalidates every session (all devices) and clears this device's cookie.
  revokeAllSessions: (): Promise<{ success: boolean }> =>
    mutate<{ success: boolean }>("/api/auth/sessions/revoke-all", "POST"),

  // GDPR Article 15/20 portability export. Returns the server-side archive
  // (profile, questions, attempts, progress, mistakes, history) — the client
  // must not try to reconstruct this from local state.
  exportData: (): Promise<Blob> =>
    downloadFile("/api/auth/export", { ...AUTH_FETCH_INIT }),

  forgotPassword: (email: string): Promise<{ ok: boolean; devLink?: string }> =>
    mutate<{ ok: boolean; devLink?: string }>("/api/auth/forgot-password", "POST", { email }),

  resetPassword: (token: string, password: string): Promise<{ ok: boolean }> =>
    mutate<{ ok: boolean }>("/api/auth/reset-password", "POST", { token, password }),

  verifyEmail: (token: string): Promise<{ ok: boolean }> =>
    mutate<{ ok: boolean }>("/api/auth/verify-email", "POST", { token }),

  resendVerification: (email: string): Promise<{ ok: boolean; devLink?: string; autoVerified?: boolean }> =>
    mutate<{ ok: boolean; devLink?: string; autoVerified?: boolean }>("/api/auth/resend-verification", "POST", { email }),

  completeOnboarding: (data: {
    examTarget?: string;
    examDate?: string;
    prepLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    studyHoursPerDay?: number;
    goal?: string;
  }): Promise<{ ok: boolean; user: Server.UserDTO }> =>
    mutate<{ ok: boolean; user: Server.UserDTO }>("/api/onboarding", "POST", data),
};

/**
 * Adaptive Exam V2 browser seam. POST bodies deliberately omit `userId`;
 * the server derives identity from the session cookie. Answers submitted here
 * are candidate echoes only — scoring always uses the server-owned snapshot.
 */
export const adaptiveExam = {
  catalog: (): Promise<{ catalog: AdaptiveExam.ExamCatalog }> =>
    authGateway("/api/adaptive-exam/catalog"),

  profiles: (filter?: { family?: AdaptiveExam.Family; profileId?: string }): Promise<{
    profiles: AdaptiveExam.ProfileSummary[];
  }> => {
    const qs = new URLSearchParams();
    if (filter?.family) qs.set("family", filter.family);
    if (filter?.profileId) qs.set("profileId", filter.profileId);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return authGateway(`/api/adaptive-exam/profiles${suffix}`);
  },

  prepare: (command: {
    family: AdaptiveExam.Family;
    profileId: string;
    subjects: string[];
    topics?: string[];
    requestedQuestionCount: number;
    durationMin?: number;
    mode: AdaptiveExam.BlueprintMode;
    difficulty?: AdaptiveExam.DifficultyBand | "MIXED";
    historicalYearRange?: { from: number; to: number };
    adaptationEnabled: boolean;
    idempotencyKey: string;
  }): Promise<{ prepared: AdaptiveExam.PreparedExam }> =>
    mutate("/api/adaptive-exam/prepare", "POST", command, { timeoutMs: 120_000 }),

  generate: (input: { blueprintId: string; idempotencyKey: string }): Promise<{
    job: AdaptiveExam.GenerationJob;
    paper: AdaptiveExam.Paper | null;
  }> =>
    mutate("/api/adaptive-exam/generate-paper", "POST", input, { timeoutMs: 180_000 }),

  job: (jobId: string): Promise<{ job: AdaptiveExam.GenerationJob | null }> =>
    authGateway(`/api/adaptive-exam/generation-job/${encodeURIComponent(jobId)}`),

  startSession: (input: { paperId: string; blueprintId: string; idempotencyKey: string }): Promise<{
    session: AdaptiveExam.Session;
    paper: AdaptiveExam.Paper | null;
  }> => mutate("/api/adaptive-exam/session/start", "POST", input),

  session: (attemptId: string): Promise<{
    session: AdaptiveExam.Session | null;
    paper: AdaptiveExam.Paper | null;
  }> => authGateway(`/api/adaptive-exam/session/${encodeURIComponent(attemptId)}`),

  answer: (
    attemptId: string,
    input: { position: number; option: AdaptiveExam.OptionKey; expectedVersion?: number },
  ): Promise<{ session: AdaptiveExam.Session }> =>
    mutate(`/api/adaptive-exam/session/${encodeURIComponent(attemptId)}/answers`, "POST", input),

  flag: (
    attemptId: string,
    input: { position: number; flagged: boolean; expectedVersion?: number },
  ): Promise<{ session: AdaptiveExam.Session }> =>
    mutate(`/api/adaptive-exam/session/${encodeURIComponent(attemptId)}/flags`, "POST", input),

  submit: (
    attemptId: string,
    input: {
      paperId: string;
      answers: Array<{ position: number; option: AdaptiveExam.OptionKey }>;
      durationSec: number;
      idempotencyKey: string;
    },
  ): Promise<{ score: AdaptiveExam.Score }> =>
    mutate(`/api/adaptive-exam/session/${encodeURIComponent(attemptId)}/submit`, "POST", input, {
      timeoutMs: 60_000,
    }),

  submissionStatus: (attemptId: string): Promise<{
    status: string;
    submittedAt?: string | null;
    version?: number;
    score: AdaptiveExam.Score | null;
  }> => authGateway(`/api/adaptive-exam/session/${encodeURIComponent(attemptId)}/submission-status`),

  report: (attemptId: string): Promise<{ report: AdaptiveExam.Report }> =>
    authGateway(`/api/adaptive-exam/session/${encodeURIComponent(attemptId)}/report`),

  answerKey: (attemptId: string): Promise<{ answerKey: AdaptiveExam.AnswerKey | null }> =>
    authGateway(`/api/adaptive-exam/answer-key/${encodeURIComponent(attemptId)}`),

  library: (filter?: {
    family?: AdaptiveExam.Family;
    profileId?: string;
    subjectId?: string;
    status?: AdaptiveExam.PublicationStatus;
  }): Promise<{ entries: AdaptiveExam.LibraryEntry[] }> => {
    const qs = new URLSearchParams();
    if (filter?.family) qs.set("family", filter.family);
    if (filter?.profileId) qs.set("profileId", filter.profileId);
    if (filter?.subjectId) qs.set("subjectId", filter.subjectId);
    if (filter?.status) qs.set("status", filter.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return authGateway(`/api/adaptive-exam/library${suffix}`);
  },

  libraryPaper: (paperId: string): Promise<{ entry: AdaptiveExam.LibraryEntry | null }> =>
    authGateway(`/api/adaptive-exam/library/${encodeURIComponent(paperId)}`),
};
