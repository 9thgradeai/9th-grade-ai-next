# API

## Base URL

All API routes live under `/api/*`.

## Authentication

Auth-protected routes require the `auth_token` HttpOnly cookie (JWT, 7-day expiry, SameSite=Lax).

Session JWTs carry a `ver` claim matching the user's `tokenVersion`. Changing the password or revoking all sessions bumps that version, instantly invalidating every previously issued token on every device.

- `GET /api/auth/me` — Returns the current user or `401`.
 - `POST /api/auth/login` — Authenticates `{ email, password, remember? }`, sets cookie, returns user. `remember: true` extends the `auth_token` cookie from 7 to 30 days; otherwise the session-length default applies. Timing-equalized (unknown emails run a dummy bcrypt compare) and rate-limited per-IP (5/min) and per-account (10/hour). Social-only accounts (Google/Apple) are rejected with `AUTH_SOCIAL_ONLY`.
- `POST /api/auth/register` — Creates account `{ name, email, password }` (8–128 chars), sets cookie, returns user.
- `POST /api/auth/logout` — Clears the session cookie.
- `POST /api/auth/refresh` — Re-issues the session JWT, extends the `auth_token` cookie, returns `{ expiresIn }` (ms until expiry). Enforces a 30-day absolute session cap. Requires a valid session cookie; `401` otherwise.
- `PATCH /api/auth/profile` — **Auth required** — Updates `{ name }`.
- `POST /api/auth/change-password` — **Auth required** — Verifies `{ currentPassword }`, updates to `{ newPassword }`, **invalidates all other sessions**, and re-mints this device's cookie so it stays signed in.
- `DELETE /api/auth/account` — **Auth required** — Deletes the account and clears the cookie.
 - `POST /api/auth/sessions/revoke-all` — **Auth required** — "Sign out everywhere": invalidates every session (including the caller's) and clears the local cookie.
 - `POST /api/auth/forgot-password` — Starts a password-reset flow. Accepts `{ email }`; always returns `{ ok: true }` (anti-enumeration — does not reveal whether the email is registered). In non-production with no email transport, the response includes a `devLink` to the reset page.
 - `POST /api/auth/reset-password` — Consumes a reset token. Accepts `{ token, password }` (password ≥ 8). Rotates the password, **invalidates all sessions**, and clears the token. Returns `400` for expired/invalid tokens.
  - `POST /api/auth/verify-email` — Verifies an email-confirmation token. Accepts `{ token }`; returns `{ ok: true }` on success or `{ ok: false }` for expired/invalid tokens.
  - `POST /api/auth/resend-verification` — Re-issues an email-verification token. Accepts `{ email }`; always returns `{ ok: true }` (anti-enumeration — does not reveal whether the email is registered or already verified). In non-production with no email transport, the response includes a `devLink` to the verify page. Rate-limited per IP (`RL_PASSWORD_PER_MIN`, default 5/min).
  - `GET /api/auth/google` — Begins Google OAuth 2.0 (Authorization Code + PKCE). 307-redirects to Google's consent screen and sets a short-lived (`oauth_google`) HttpOnly cookie carrying the `state` + PKCE `code_verifier` + requested `?redirect=`. When Google OAuth is unconfigured it redirects to `/login?error=google_unavailable`. Rate-limited per IP (`RL_GOOGLE_PER_MIN`, default 10/min).
  - `GET /api/auth/google/callback` — Google's redirect target. Verifies `state` (CSRF), exchanges the `code` using the PKCE verifier, locally verifies the Google `id_token` (issuer + audience + signature via Google's JWKS), then finds-or-creates the user and sets the `auth_token` cookie. New (un-onboarded) users land on `/onboarding`; others on the requested redirect (default `/dashboard`). Failures redirect to `/login?error=google_*` (no secrets leaked).
 - `POST /api/onboarding` — **Auth required** — Persists post-signup onboarding `{ examTarget?, examDate?, prepLevel?, studyHoursPerDay?, goal? }` and marks the user `onboarded`. All fields optional and validated server-side.


All mutating endpoints (auth and non-auth) reject cross-origin requests via an Origin/Host check (`403 CSRF_ORIGIN_MISMATCH`).

## Public Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/questions` | List questions, filterable by `?subject=`, `?topic=`, `?difficulty=`, `?q=`, `?limit=`, `?page=` (1-based, default 1), `?paths=`, `?ids=` (comma-separated question IDs, max 200), `?year=` (previous-year-question filter), `?sourceExam=` (e.g. `45th BCS`), `?bcsTerm=` (e.g. `50th`), `?paperId=` (exam-library paper browse), `?pyqOnly=true` (Previous-Year Questions only — `paperId NOT NULL`; excludes the subject-wise practice pool; the Question Bank tab always sends this). Response: `{ questions, page, pageSize, total }` — `total` enables pagination controls. Cached 60s (`stale-while-revalidate` 300s). **Bangla union**: querying a Bangla subject (`01_বাংলা_ভাষা_ও_সাহিত্য` — the subject nameBn in both BCS and Bank; the superseded `বাংলা ভাষা ও সাহিত্য` / `01_Bangla_Language_and_Literature` spellings are still recognised) transparently spans both Bangla pools (BCS + Bank, matched by taxonomy-relative path suffix — equivalent leaves of the 2026-10-22 Bank taxonomy regrouping are matched as well) — Bangla only, all other subjects keep strict ecosystem isolation. **`rawMath`**: each question carries `rawMath: boolean`; when `true` its text fields are the document's own Unicode and were deliberately not normalised into LaTeX, so clients must render them as received (ADR-036, ADR-037, ADR-038) |
| GET | `/api/question-bank/categories` | List question bank categories (Previous-Year Questions only — counts exclude the practice pool) |
| GET | `/api/question-bank/exams` | List the exam-library taxonomy as a hierarchy: `category → [exam → [paper]]`. Papers carry `availableQuestions` (curated); used by the dashboard's BCS exam browser. Cached 5min (`stale-while-revalidate` 10min) |
| GET | `/api/flashcards` | List flashcards, optionally filtered by `?subject=` and `?exam=` (BCS/Bank). Authenticated callers additionally receive a per-card `srs` overlay (their own SM-2 state) |
| GET | `/api/vocab/words` | List vocabulary words, filterable by `?search=`, `?difficulty=`, `?exam=`, `?status=` (new/learning/due/mastered), `?due=true`, `?kind=` (`words` = regular words only, `idioms` = Idiom/Phrase entries only for the Idioms & Phrases tab; unset = all). Response: `{ words }` |
| GET | `/api/vocab/word-of-the-day` | Rotating word (no auth required): a new word every 10 minutes on wall-clock-aligned slots (`WORD_SLOT_MS`), personalized by the caller's progress (unseen/struggling boosted, mastered skipped). Response: `{ word: { …, slotIndex, rotatesAt } }` — clients refetch at `rotatesAt`. `?weekly=true` returns the 7-day set (`{ words }`). |
| GET | `/api/vocab/stream` | **Auth required** — Phase 1 server-driven circulation: a unified, cursor-paginated stream blending SRS-due words, the daily word and fresh words. Query: `?mode=` (`due`/`daily`/`mixed`/`all`, default `mixed`), `?cursor=`, `?limit=`. Response: `{ words, cursor, nextCursor, total, mode, slotIndex, rotatesAt, wordOfDay }` |
| GET | `/api/vocab/quiz` | Quiz words (auth required); now accepts `?mode=` (`recognize`/`recall`/`context`/`collocation`) to drive the retrieval-ladder levels (default `recognize`). Existing `?count=`, `?difficulty=` params unchanged |
| GET | `/api/vocab/notes` | **Auth required** — The caller's integrated Vocab note, one entry per saved word, newest-updated first. Response: `{ notes: [{ wordId, note, word: VocabWord }] }` |
| POST | `/api/vocab/notes` | **Auth required** — Save or update the note attached to a word. Body: `{ wordId: number, note: string }` (note trimmed, max 2000 chars; word must exist). Upserts on `(userId, wordId)` so each user has at most one note per word. Response: `{ note: { wordId, note, word } }`. Errors: `401`, `400` (invalid `wordId`), `404` (unknown word) |
| DELETE | `/api/vocab/notes` | **Auth required** — Remove a word from the caller's Vocab note. Body: `{ wordId: number }` (or `?wordId=`). Response: `{ ok: true }`. Errors: `401`, `400` (invalid `wordId`) |
| GET | `/api/vocab/daily` | **Auth required** — Today's Vocab progress and the server-owned daily goal. Response: `{ wordsReviewed, totalReviewsToday, correctToday, streak, due, goal, goalSource }`. `goalSource` is `"adaptive"` (derived from the due count + days-to-exam, 10–100) unless the learner set an override, in which case it is `"custom"` (5–200). |
| PATCH | `/api/vocab/daily` | **Auth required**, same-origin — Save the caller's daily-word target. Body: `{ goal: number \| null }`; `null` clears the override and returns the adaptive goal. Response: `{ goal, goalSource }`. Errors: `401`, `400` (out-of-range or non-numeric goal) |
| GET | `/api/exam-schedule` | List published exam dates (public, no auth) |
| GET | `/api/study-plan` | **Auth required** — List the caller's study plan tasks |
| GET | `/api/daily-quiz` | Get today's quiz |
| GET | `/api/spotlight` | Home-tab rotating MCQ: random questions drawn **strictly from the stored question bank** (round-robin across subjects, no generation/AI). Query: `?ecosystem=` (BCS/BANGLADESH_BANK), `?count=` (1–30, default 12), `?exclude=` (comma-separated already-shown ids, max 200 honored). Response: `{ questions: [Question] }`. `Cache-Control: no-store` — every call is freshly random |
| GET | `/api/flash-news` | List flash news items |
| GET | `/api/recommendations` | List AI recommendations |
> Progress (`points`, `streak`, counters) is **server-derived only** from the attempt log — there is no client-writable progress endpoint by design.
| GET | `/api/notifications` | **Auth required** — List notifications with per-user read state. Keyset-paginated (Phase 6): `?limit=` (default 20, max 50) and `?cursor=` (previous page's `nextCursor` = last item id). `?type=INFO|SUCCESS|WARNING|REMINDER` filters server-side (page/cursor/total all consistent). Without `?type=`, the caller's stored type preferences apply (see preferences routes); hidden broadcasts are always excluded. Response: `{ notifications, total, nextCursor, unreadCount }` — `nextCursor` is null on the final page |
| GET | `/api/badges` | List achievement badges. Authenticated callers get their real unlock state from `UserBadge` (`unlocked: true`); anonymous callers get the catalog with seed flags only |
| GET | `/api/subject-reports` | **Auth required** — Per-subject reports from the caller's attempts (`name`, `score`, `attempted`, `correct` — no fabricated trend) |
| GET | `/api/mock-test/results` | **Auth required** — Caller's recent mock test results |
| GET | `/api/documents` | List documents (syllabus, circulars) |
| GET | `/api/bookmarks` | **Auth required** — Get bookmarked question IDs |
| POST | `/api/bookmarks` | **Auth required** — Toggle bookmark `{ questionId }` |
| POST | `/api/study-plan/tasks/:id/toggle` | **Auth required** — Toggle task completion (per-user completion marker; template tasks toggleable) |
| POST | `/api/flashcards/review` | **Auth required** — Grade a flashcard `{ flashcardId, rating: 0\|1\|2\|3 }` (0=again, 1=hard, 2=good, 3=easy) → per-user SM-2 state `{ state: { nextReview, interval, easeFactor, repetitions, lapses } }` |
| GET | `/api/dashboard-stats` | **Auth required** — Caller's dashboard stats (per-user) |
| GET | `/api/preparation-intelligence` | **Auth required** — Unified preparation analytics powering the dashboard Home + Progress tabs (see `PreparationIntelligence` shape). Returns (per-user, server-cached 45s per user+scope, `X-Intelligence-Cache: HIT/MISS`): overall accuracy/streak/study-time, 365-day activity window, 30-day period comparison with deltas, subject+topic performance, confidence-aware weak topics, mastery distribution, mistake-recovery stats, unfinished mock tests, flashcard due count, next exam, study tasks, and the deterministic recommendation list. Practice/exam/quiz submits, flashcard reviews, and task toggles invalidate the cache, so data stays fresh. |
| GET | `/api/cron/daily-current-affairs` | **Cron secret required** (not a user route) — Idempotently generates and publishes the daily Current Affairs note (`backend/ai/current-affairs.ts`): Tavily web search (news topic, past-week window, 3 results/beat across 4 English + 2 Bangla queries, capped at 12 hits) + keyless RSS fallback (Daily Star, Dhaka Tribune, Al Jazeera, BBC Asia) → Groq structured generation (`AI_CURRENT_AFFAIRS_MODEL`, default `openai/gpt-oss-120b`, fallback `openai/gpt-oss-20b`, `maxTokens: 6000` to stay inside the TPM budget) → zero-hallucination grounding (fabricated citations/facts stripped) → `DailyCurrentAffairsNote` row. Secret via `Authorization: Bearer <CRON_SECRET>` (`?secret=` works in development only — never in production, where it would leak into logs/CDNs). Optional `?date=YYYY-MM-DD` (UTC). `200 { date, generated }` (`generated: false` when the day's note already exists), `401` bad/missing secret, `400` malformed date, `503` when `CRON_SECRET` is unset, research is empty (`CA_NO_RESEARCH`), the provider is unconfigured (`CA_NO_PROVIDER`), or generation fails (`CA_GENERATION_FAILED` / `CA_CRON_UNAVAILABLE`). |
| GET | `/api/current-affairs/latest` | **Auth required** — The note for the dashboard tab: `{ date, title, note, citations, mcqs, userNote }`. Optional `?date=YYYY-MM-DD` fetches a past day (404 when absent); without it returns the most recent published note. `userNote` is the signed-in user's saved customization (`null` when never saved). |
| POST | `/api/current-affairs/generate` | **Auth required** — Self-heal when the midnight cron missed a day: researches the web and generates the note on demand (same pipeline as the cron). Body: `{ date?: "YYYY-MM-DD" }` (defaults to today; future dates rejected). Already-published days return `{ note, date, generated: false }` before rate-limiting, so re-clicks never burn quota. Rate-limited to 3/hour per user (429). Failures return operational 503s with actionable messages (`CA_NO_PROVIDER` / `CA_NO_RESEARCH` / `CA_GENERATION_FAILED` / `CA_GENERATE_UNAVAILABLE`); the browser client uses a 120s timeout since research + LLM takes ~15–60s. Returns `{ note, date, generated }` (idempotent per day). |
| POST | `/api/current-affairs/mcq-attempt` | **Auth required** — Submit timed-exam answers for a day's MCQs: `{ dailyNoteId, answers: [{ mcqId, selectedOption, durationSec? }] (max 20), ecosystemId? }` → `{ summary: { correct, total, score, pointsEarned } }`. Attempts persist as `QuestionAttempt` rows (`source: "current-affairs"`) so they feed progress/accuracy/streak/activity; unknown `mcqId`s are ignored, empty submissions rejected. |
| POST | `/api/current-affairs/user-note` | **Auth required** — Upserts the user's customized note for a day. Body: `{ dailyNoteId: string, customContentJson: <TipTap JSON doc> }` (content must be a `{ type: "doc", content: [...] }` object, ≤ 256 KB serialized). Returns `{ updatedAt }`. Cross-origin requests rejected (`assertSameOrigin`); unknown fields rejected. |
| GET | `/api/current-affairs/export` | **Auth required** — Server-rendered PDF (pdfkit) of the note: `{ date, title, note, citations, mcqs }` for `?date=YYYY-MM-DD` (defaults to the latest note; 404 when absent). Served as `application/pdf` attachment `current-affairs-YYYY-MM-DD.pdf`. Client additionally exports DOCX (`docx` + `file-saver`) and copies Markdown locally from the same DTO. |
| POST | `/api/practice/submit` | **Auth required** — Grade practice answers `{ answers: [{ questionId, selected }], ecosystem?: "BCS" \| "BANGLADESH_BANK" }` → `{ summary: { correct, total, score, pointsEarned, wrong?, negativeMarks?, finalScore?, penaltyPerWrong?, feedback? } }`. Negative marking is ecosystem-aware: Bank −0.25 / wrong MCQ, BCS −0.50 / wrong MCQ (falls back to the questions' own ecosystem codes when `ecosystem` is omitted). `feedback` is a per-question map `{ [questionId]: { masteryStatus, isMistake, justMastered } }` powering the mistake-drill's mastery labels (see `MistakeFeedback`). `answers` may be an **empty array** (Question Bank answer-key reveal): no attempts are recorded, no points are awarded, and a zeroed summary is returned. Non-empty submissions still skip unanswered/empty selections so they are not scored as wrong. Daily quiz and exam submit keep the strict non-empty contract. |
| POST | `/api/daily-quiz/submit` | **Auth required** — Grade + persist daily quiz answers `{ quizId, answers }` |
| POST | `/api/notifications/:id/read` | **Auth required** — Mark a notification read |
| POST | `/api/notifications/read-all` | **Auth required** — Mark all visible (non-hidden) notifications read → `{ count }` |
| DELETE | `/api/notifications/:id` | **Auth required** — Delete the caller's own notification; shared broadcasts are hidden for the caller only (never deleted, never resurrected) → `{ deleted: true }` |
| GET | `/api/notifications/preferences` | **Auth required** — Caller's persisted type preferences `{ preferences: { info, success, warning, reminder } }` (absent row = all `true`) |
| PATCH | `/api/notifications/preferences` | **Auth required** — Partial update `{ info?, success?, warning?, reminder? }` (booleans only) → stored row |
| POST | `/api/learning-events` | **Auth required** — Client-emitted funnel events (strict allowlist: `{ type: "REC_ACCEPTED", metadata: { recId, target, subject?, topic? } }` on tap, `{ type: "REC_COMPLETED", metadata: { recId, target, total, correct } }` on rec-started session submit) → `{ ok: true }`. Feeds the recommendation acceptance re-ranker. Rate-limited like submits. |
| GET | `/api/exam/config` | Exam selection tree (subjects → topics → subtopics with question counts). Additive fields for a known `?ecosystem=BCS\|BANGLADESH_BANK`: `examConfigSummary` (compact canonical config: `examCode`, `version`, `label(Bn)`, `totalMarks`, `totalQuestions`, `durationMin`, `scoring`, `provenance`, `reviewStatus`, `subjectCount`, `valid`) and, only when `?full=1`, `examConfig` (full subject + nested topic tree with allocation `paths`). `subjects` is unchanged — backward compatible. A broken config surfaces `valid:false` rather than being advertised as buildable. |
| POST | `/api/exam/build` | **Auth required** — Build a custom BCS-style exam `{ subjects: [{ subjectId, groups, count? }], questionCount, durationSec, shuffleQuestions?, seed?, difficulty? }` (strict body allowlist — unknown keys → `400 VALIDATION_ERROR`; 401 without a session — construction is DB-heavy). Bangla subjects draw from the combined BCS + Bank Bangla pool (same union as `GET /api/questions`). Optional `difficulty: "EASY" \| "MEDIUM" \| "HARD"` (case-insensitive) filters the built exam to one difficulty band; `difficulty: "ALL"` (the dashboard's default "সব") is normalized to an absent filter, i.e. the mixed pool. Any other value or a non-string → `400 VALIDATION_ERROR`. Question availability (`available`) and selection now reflect the requested band. |
| GET | `/api/exam/paper` | Report whether the official full paper for an ecosystem can be assembled from live inventory today — no questions selected. `?ecosystem=BCS\|BANGLADESH_BANK` (invalid → `400 VALIDATION_ERROR`). Response `{ readiness: { examCode, configVersion, mode: "mock", feasible, outcome, required, achievable, subjects: [{ id, nameBn, required, capacity, deficit }], diagnostics } }` |
| POST | `/api/exam/paper` | **Auth required** — Assemble a syllabus-driven paper from the canonical exam config (official subject quotas + marks). Body: `{ ecosystem, mode: "practice"\|"mock"\|"real", selection?, shuffleQuestions?, seed? }`. `selection` (config ids, e.g. `bcs.bangla`) may carry `{ subjects: [{ subjectId, topics? }], requested?, perSubject? }`; omit it for the official full paper. **Full papers (`mock`/`real`) treat the official subject quotas as hard constraints** and fail with `422 EXAM_PAPER_INFEASIBLE` (never a silently truncated paper); unmet official *topic* sub-quotas are instead disclosed as `OFFICIAL_TOPIC_QUOTA_SHORTFALL` (`warning`) and redistributed within the subject — the subject total is preserved exactly and the outcome is `redistributed`. `practice` may disclose `deviations`. Response `{ paper: ConfiguredPaperDTO }` (`questions`, `durationSec`, `scoring`, `allocation: { outcome, subjects, diagnostics }`, `seed`, `examId`). Rate-limited on the same submit bucket as exam start/submit. Server owns the paper composition; the client never supplies marks or answers. |
| POST | `/api/exam/start` | **Auth required** — Register a freshly built exam as `IN_PROGRESS`. Body: `{ attemptId: UUID, questionIds: number[], durationSec?: number }`. `durationSec` (optional, `[0, 21600]`, 0 = unlimited) is the configured exam length — the server stores it as the authoritative deadline and rejects a submit arriving after deadline + 15s grace (`409 ATTEMPT_DEADLINE_EXCEEDED`). `attemptId` must be UUID format; unknown body fields rejected (`400`). Idempotent — subsequent calls for the same `attemptId` are no-ops when the row is still `IN_PROGRESS`. |
| POST | `/api/exam/submit` | **Deprecated** — thin shim over the same canonical service; use `POST /api/exams/:attemptId/submit` (the live client path). Unified envelope `{ result, success, attemptId, status, resultId, score, submittedAt }` + `Deprecation: true` header. **Auth required, idempotent** — Grade + persist a custom exam. Body: `{ attemptId: UUID, questionIds: number[], durationSec: number, answers: [{ questionId, selected }] }`. `questionIds` is the **authoritative** question set (never derived from the answers array). Answers referencing a question outside it are rejected (`400`); the SHA-256 `questionSetHash` is computed over the canonical sorted `questionIds` so client answer-subset drift can never cause a false `ATTEMPT_HASH_MISMATCH`. Unknown body fields, non-integer `questionIds`, malformed answer entries, and non-integer `durationSec` are rejected (`400 VALIDATION_ERROR`) — never silently stripped. Re-submits for the same `(userId, attemptId)` return the original `SUBMITTED` result with `outcome: "resumed"` and never double-count points or duplicate attempts. A mastery-write failure aborts the whole transaction (`500`, retry with the same key) — never silently half-graded. |
| POST | `/api/exams/:attemptId/submit` | **Auth required, idempotent (canonical)** — Same service + unified envelope as above; `attemptId` from the URL path (must match `Idempotency-Key` header / body when provided). |
| GET | `/api/exams/config` | **Auth required** — Practice & Exam Engine configurator tree. Query: `?ecosystem=&difficulty=ALL\|EASY\|MEDIUM\|HARD&pyqOnly=true&unseenOnly=true&weakOnly=true`. Response `PracticeConfigResponseDTO`: `subjects` (Subject → Topic → Subtopic nodes with `questionCount`, `attempted`, `accuracyPct`, `isWeak` per node), `totalAvailable`, `totalUnfiltered`, `officialBlueprints` (BCS Preliminary `200 MCQ · 120m · −0.5`; Bank Officer `100 MCQ · 60m · −0.25`; NTRCA/9th-Grade), `filters`. |
| POST | `/api/exams/attempts` | **Auth required, rate-limited** — Create a server-side `ExamAttempt` (`status: IN_PROGRESS`, `startedAt`, `expiresAt`, `markingScheme`, ordered `questionIds`). Body: `{ mode: "quick"\|"custom"\|"official", subjects?: [{ subjectId, paths }], blueprintId?, questionCount, durationSec, markingScheme: { positiveMarks: 1, negativeMarks: 0\|0.25\|0.5 }, difficulty?, pyqOnly?, unseenOnly?, weakOnly?, instantFeedback?, viewMode?: "stepped"\|"scroll" }` → `ActiveAttemptPayloadDTO`. `viewMode` is the user-chosen presentation persisted on the attempt and returned on resume: `"stepped"` = one question at a time (classic OMR), `"scroll"` = all questions stacked in one scrollable list. The runner may toggle presentation locally without affecting the stored choice. **Security boundary:** active questions are sanitized server-side — `correctOption`/`correctAnswer`/`explanation` never leave the server before submit. Idempotent on a client-minted `idempotencyKey` (also the `attemptId`). |
| GET | `/api/exams/:attemptId` | **Auth required (owner)** — Resume an attempt: sanitized active payload + saved draft responses + `serverTime` for clock-skew-corrected countdown, or the full submitted review (incl. `correctOption` + explanations) once `SUBMITTED`. Expired in-progress attempts auto-finalize. |
| PATCH | `/api/exams/:attemptId/responses` | **Auth required (owner)** — Debounced draft sync `{ answers, flaggedIds, timeSpentMs, currentIndex }` persisted to `responsesJson`. The client also flushes via `navigator.sendBeacon` on `pagehide`. |
| POST | `/api/exams/:attemptId/check` | **Auth required (owner)** — Quick-Drill instant feedback for a single question (only when the attempt was created with `instantFeedback: true`); returns correctness for that question only. |
| GET | `/api/exams/:attemptId/submission-status` | **Auth required (owner)** — Poll submit outcome after a timed-out/queued submit; safe to retry, never double-scores. |
| POST | `/api/exams/:attemptId/submit` | **Auth required, idempotent** — Grade + finalize a Practice Engine attempt. Body: `{ idempotencyKey: UUID, durationSec, answers: [{ questionId, selected }], timeSpentMs?, flaggedIds? }`. Server computes raw correct, negative-marking deductions, net score and accuracy (`computeExamScore`), rejects/auto-finalizes past `expiresAt` + grace using server-saved responses, and updates Mistakes/Progress atomically in one Prisma `$transaction`. Re-submits return the original result with `outcome: "resumed"`. |
| POST | `/api/ai/solver` | **Auth required** — Solve a question `{ text?, imageBase64?, subject?, subjectId?, questionId? }` → `{ solution, steps, explanation, relatedConcept, source }` |
| POST | `/api/ai/tutor` | **Auth required** — **Streaming** AI tutor turn `{ messages: [{ role, content }], conversationId?, subjectId?, topicId?, questionId?, topicPath?, intent? }` |
| POST | `/api/ai/assistant` | **Auth required** — Study guidance `{ messages, conversationId?, questionId?, intent? }` → `{ reply, suggestedActions, source }` |
| POST | `/api/ai/agent` | **Auth required** — **SSE** study-coach agent loop `{ question, conversationId?, context?: { subjectId?, topicId?, topicPath?, questionId? }, intent? }` → streamed events `agent.started`, `agent.status`, `tool.started`, `tool.completed`, `message.delta`, `block.created`, `agent.completed` (typed `AgentBlock[]`; never chain-of-thought). Headers `X-Run-Id`, `X-Conversation-Id`, `X-AI-Source`, `X-AI-Model`. Full protocol in `docs/AI_AGENT_API_CONTRACT.md`. |
| POST | `/api/ai/evaluate` | **Auth required** — Grade a learner's written answer `{ question, learnerAnswer, questionId?, subjectId? }` → `{ score, verdict, strengths[], gaps[], modelAnswer, improvementTips[], source }` (grounded on the curated question bank when `questionId` is given) |
| POST | `/api/ai/mock-test` | **Auth required** — Generate an AI mock test `{ subject?, subjectId?, exam?, count?, difficulty? }` → `{ title, questions: [{ id, question, options[], answer, explanation, topic, difficulty }], source }` |
| POST | `/api/ai/advisor` | **Auth required** — Personalized exam-target + study plan `{ education?, interests?, targetExam?, weeklyHours?, examDate? }` → `{ summary, recommendedExam, focusAreas[], timelineWeeks, weeklyPlan[], tips[], source }` |
| GET | `/api/ai/student-model` | **Auth required** — The learner's long-term profile (goals, language, weak/strong topics, usage) |
| GET | `/api/ai/usage/summary` | **Auth required** — The caller's own AI usage/observability (`{ totalCalls, totalCostUsd, successRate, avgLatencyMs, byProvider[], byDay[] }`) |
| GET | `/api/ai/conversations` | **Auth required** — List the caller's AI conversations (`?kind=TUTOR\|ASSISTANT\|SOLVER`) |
| POST | `/api/ai/conversations` | **Auth required** — Create an AI conversation `{ kind, title?, subjectId?, topicId?, topicPath? }` |
| GET | `/api/ai/conversations/:id` | **Auth required** — Get one conversation + messages (ownership-checked) |
| PATCH | `/api/ai/conversations/:id` | **Auth required** — Update a conversation: rename `{ title }` or pin/unpin `{ pinned: boolean }` (ownership-checked) |
| DELETE | `/api/ai/conversations/:id` | **Auth required** — Delete a conversation (ownership-checked) |
| POST | `/api/ai/feedback` | **Auth required** — Record feedback `{ rating: "HELPFUL"\|"NOT_HELPFUL", messageId?, category?, comment? }` |

## Study & Progress Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/wrong-answers` | **Auth required** — The caller's wrong-answer notebook: questions whose **most recent** attempt was incorrect. Query: `?page=` (default 1), `?limit=` (default 20, max 100). Response: `{ questions: [Question], page, pageSize, total }` |
| GET | `/api/weak-topics` | **Auth required** — Topics ranked weakest-first by accuracy from the caller's attempts. Query: `?minAttempts=` (default 3), `?limit=` (default 10). Response: `{ topics: [{ subject, topic, attempted, correct, score }] }` (ascending `score`) |
| GET | `/api/leaderboard` | **Auth required** — Points-ranked leaderboard. Query: `?limit=` (default 20, max 50). Response: `{ entries: [{ rank, name, points, streak }], me: { rank, points } \| null }` |
| GET | `/api/daily-quiz/history` | **Auth required** — The caller's completed daily quizzes (newest-first, default 14). Response: `{ history: [{ quizId, date, score, correct, total, completedAt }] }` (dates stringified) |
| GET | `/api/mistakes` | **Auth required** — The caller's persistent mistake list (questions answered incorrectly, tracked until mastered). Query: `?page=` (default 1), `?limit=` (default 20, max 100), `?subject=`, `?status=`, `?sort=`. Response: `{ data: [MistakeItem], total, page, limit, totalPages }` |
| GET | `/api/mistakes/stats` | **Auth required** — Mistake summary metrics. Response: `{ totalMistakes, unmastered, struggling, reviewing, improving, mastered, totalAttempts, totalCorrect, accuracy }` |
| GET | `/api/mistakes/stats/overall` | **Auth required** — Overall answer-history accuracy across ALL attempts (not just mistakes). Response: `{ totalAttempts, totalCorrect, totalWrong, accuracy, questionsAttempted }` |
| GET | `/api/mistakes/exam/config` | **Auth required** — Subject → topic → subtopic selection tree scoped ONLY to the caller's wrong questions, each with the number of wrong questions available under it. Response: `{ subjects: [{ subject, count, topics: [{ topic, count, subtopics: [{ subtopic, count }] }] }] }` |
| GET | `/api/mistakes/subjects` | **Auth required** — Mistake count broken down by subject. Response: `{ subjects: [{ subject, count, unmastered }] }` |
| POST | `/api/mistakes/exam` | **Auth required** — Build a mistake-focused practice drill from the caller's tracked mistakes. Body: `{ subject?, topic?, subtopic?, count, focus }`. `topic`/`subtopic` narrow selection strictly to the caller's wrong questions in that preference. Returns `ExamBuild`-shaped `{ questions: [MistakeExamQuestion] }` including `correctAnswer` + `explanation` so the practice drill can grade and reveal the answer (this is a study drill, not a graded exam). 404 if there are no mistakes to practice |
| GET | `/api/exam-history` | **Auth required** — The caller's exam history: past attempts (custom exams, mock tests, daily quizzes, newest-first) plus upcoming verified exam dates with `daysUntil`. Response: `{ history: { past: [ExamHistoryItem], upcoming: [UpcomingExam] } }` |
| GET | `/api/exam-papers` | **Auth required** — Verified exam papers with available questions for offline real-exam use. Response: `{ papers: [{ id, titleBn, titleEn, examId, examNameBn, examNameEn, examType, year, heldOn, durationMin, totalQuestions, availableQuestions, provenance, subjectId, subjectNameBn }] }`. Cached 5min (`stale-while-revalidate` 10min) |
| GET | `/api/exam-papers/:paperId` | **Auth required** — Full questions for one paper (ordered by `questionNumber`), including `correctAnswer` + `explanation` so the client can build answer keys and self-grade. Response: `{ questions: [RealExamQuestion] }` |
| POST | `/api/real-exam/export` | **Auth required** — Generate an offline exam PDF (A4, via `pdfkit`, Node.js runtime). Two protocols: (1) custom papers send `{ questions: [RealExamQuestion] (1–200), title, examName, exportOptions: { includeAnswers, includeExplanations, shuffleQuestions }, durationMin }`; (2) official papers send the slim `{ paperId, title, examName, exportOptions, durationMin }` and the server loads the questions itself (tiny upload, no client/server DTO drift). Returns `application/pdf` as an attachment. `includeAnswers: false` produces a clean question paper for real-exam simulation; `true` appends an inline answer key (+ explanations when `includeExplanations`). Nullable/malformed rows are normalized or skipped per-question (never abort the export); a 50s server deadline converts stalls into `503 { error, code: "EXPORT_TIMEOUT", stage }` instead of hanging. Errors: `400` (no questions / >200 / unrenderable), `404` (paperId has no questions), `401` (unauthenticated); render failures are classified as `PDF_EXPORT_RENDER_ERROR` (500) or `PDF_EXPORT_FONT_ERROR` (500 — Bengali font missing from the deployment bundle, e.g. `outputFileTracingIncludes` not applied). |
| POST | `/api/question-bank/export` | **Auth required** — Unicode-optimized question-set export, shared by Question Bank (BCS/Bank PYQs), practice sets, and mock exams. Node runtime; builds self-contained print-ready HTML (`renderQuestionBankPrintHtml`), **no** Chromium/Puppeteer/Playwright or client-side PDF library. Body: `{ title, subtitle?, ecosystem?, layoutMode: "single" \| "double" \| "concise", contentMode: "questions_only" \| "questions_answers" \| "questions_answers_explanations", meta?: { year?, totalQuestions?, durationMin? } }` plus one question source: `paperId` (server loads all active paper questions, deriving title/subtitle/year/duration when absent), `questionIds` (filtered list, order preserved), or inline `questions[]` (browser-only practice/mock sets; max 300). Math is pre-rendered server-side via KaTeX; Bengali/Inter web fonts load in the print HTML and the client awaits `document.fonts.ready` before printing. `concise` is A4 with 2 columns and a strict page budget (100 questions ≤ 2 pages, 200 ≤ 4). Returns JSON `{ title, subtitle, layout, contentMode, questions, html, filename }` (`Cache-Control: private, no-store`) — **not** a PDF attachment. `PdfExportButton` writes `html` into a hidden iframe and calls `print()`; the exam-specific `filename` (ecosystem + title + year + layout, e.g. `BCS_46th_Preliminary_2026_DoubleCol.pdf`) is applied to the printed document `<title>` so the browser's "Save as PDF" dialog defaults to that name. Errors: `400` (invalid body / no source / >300 questions), `401` (unauthenticated), `404` (paper/ids not found). |

## Response Shapes

### Subject
```json
{ "id": 1, "nameBn": "বাংলা", "nameEn": "Bangla", "icon": "📖", "color": "...", "bg": "...", "sortOrder": 0 }
```

### Question
```json
{ "id": 1, "subjectId": 1, "subject": "বাংলা", "topic": "বাক্য শুদ্ধি", "question": "...", "options": ["A","B","C","D"], "correctAnswer": "A", "explanation": "...", "difficulty": "EASY", "year": 2023, "sourceExam": "BCS" }
```
> `correctAnswer` is part of the public question bank by design (open study
> material). Grading for practice/exam/daily-quiz is server-authoritative;
> exam-mode DTOs omit it so in-flight attempts can't be trivially auto-answered.

### Flashcard
```json
{ "id": 1, "subjectName": "বাংলা", "question": "...", "answer": "...", "hint": "...", "difficulty": "easy" }
```

### DailyQuiz
```json
{ "id": 1, "date": "2026-08-16", "completed": false, "score": 0, "claimed": false, "questions": [...] }
```

### MockTest
```json
{ "id": 1, "title": "...", "subject": "...", "totalQuestions": 10, "duration": 20, "questions": [...] }
```

### ExamSchedule
```json
{ "exams": [{ "id": 1, "titleBn": "...", "titleEn": "...", "type": "BCS", "date": "2026-11-15T00:00:00.000Z", "year": "2026", "circularNo": "...", "note": "..." }] }
```

### MockTestResult
```json
{ "results": [{ "id": 1, "mockTestId": 1, "title": "...", "score": 80, "correct": 8, "total": 10, "durationSec": 900, "createdAt": "2026-08-18T..." }] }
```

### SubjectReport
```json
{ "reports": [{ "name": "বাংলা ভাষা ও সাহিত্য", "score": 80, "attempted": 12, "correct": 10 }] }
```

### DashboardStats
```json
{ "stats": { "points": 120, "exams": 2, "rank": 1, "streak": 3, "questionsAnswered": 40, "accuracy": 75, "completion": 8, "flashcardsReviewed": 5, "aiQuestionsAsked": 2, "activity": [{ "date": "2026-08-18", "answered": 6, "correct": 5 }] } }
```

### PreparationIntelligence
`GET /api/preparation-intelligence` returns the object directly (no wrapper). Every number is server-derived from real attempt/mistake/exam/flashcard records — none are fabricated. When the user has no data, `overall.*` are zeros and `recommendations` is empty (clients render honest empty states).
```json
{
  "overall": { "totalAttempts": 40, "totalCorrect": 32, "totalWrong": 8, "accuracy": 80, "questionsAttempted": 40, "points": 120, "rank": 1, "streak": 3, "flashcardsReviewed": 5, "aiQuestionsAsked": 2, "examsAttempted": 2, "studyTimeSec": 5400 },
  "activity": [{ "date": "2026-08-18", "answered": 6, "correct": 5, "durationSec": 780 }],
  "period": { "currentAccuracy": 80, "previousAccuracy": 70, "accuracyDelta": 10, "currentAttempts": 20, "previousAttempts": 12, "attemptsDelta": 8, "currentCorrect": 17, "previousCorrect": 8, "correctDelta": 9, "currentStudyTimeSec": 3000, "previousStudyTimeSec": 1800, "studyTimeDeltaSec": 1200 },
  "subjectPerformance": [{ "subject": "বাংলা", "attempted": 12, "correct": 10, "accuracy": 83, "topics": [{ "subject": "বাংলা", "topic": "ব্যাকরণ", "attempted": 6, "correct": 5, "accuracy": 83 }] }],
  "weakTopics": [{ "subject": "বাংলা", "topic": "নাতিহ", "attempted": 10, "correct": 3, "score": 30 }],
  "flashcardsDue": 4,
  "streak": 3,
  "masteryDistribution": [{ "status": "NEW"|"STRUGGLING"|"REVIEWING"|"IMPROVING"|"MASTERED", "count": 12 }],
  "mistakes": { "totalMistakes": 7, "unmastered": 4, "struggling": 2, "reviewing": 1, "improving": 0, "mastered": 0, "bySubject": [{ "subject": "বাংলা", "count": 3, "unmastered": 2 }] },
  "recentResults": [{ "id": 1, "title": "মডেল টেস্ট ১", "score": 72, "correct": 36, "total": 50, "createdAt": "2026-08-18T00:00:00Z" }],
  "nextExam": { "id": 1, "titleBn": "সরকারি নিয়োগ পরীক্ষা", "titleEn": "Govt. job exam", "type": "BCS", "date": "2026-11-01T00:00:00Z", "year": 2026 } | null,
  "studyTasks": [{ "id": 1, "day": "Sunday", "subject": "বাংলা ভাষা ও সাহিত্য", "title": "চাকরির প্রস্তুতি - বাংলা ১ম পত্র", "completed": false, "priority": "high", "duration": 20 }],
  "unfinishedActivities": [{ "type": "mock_test"|"daily_quiz", "id": "cuid", "startedAt": "2026-08-18T00:00:00Z" }],
  "recommendations": [{ "id": "resume-exam"|"practice-weak-subject"|"practice-weak-topic"|"review-mistakes"|"review-flashcards"|"daily-quiz"|"daily-warmup"|"exam-near"|"keep-going", "priority": "high"|"medium"|"low", "target": "practice"|"mistakes"|"flashcards"|"study-planner"|"question-bank", "subject"?: string, "topic"?: string, "accuracy"?: number, "count"?: number }],
  "dailyQuizAvailable": true
}
```
`recommendations` are deterministic and ordered by expected preparation value (max 4). Accuracy deltas are in percentage points; `activity` is a 365-day zero-filled UTC window; `period` compares the trailing 30 days vs the preceding 30.

### AI Solver
Now **streams** a `application/json` token stream (same shape as below). Headers:
`X-Conversation-Id`, `X-AI-Source` (`groq` | `anthropic` | `mock` | `cache`), `X-AI-Model`.
```json
{ "solution": "...", "steps": ["step 1", "step 2"], "explanation": "...", "relatedConcept": "...", "source": "anthropic" | "groq" | "mock" | "cache" }
```

### AI Tutor (streaming)
Returns a `text/plain` **token stream** (real model output). Headers:
`X-Conversation-Id`, `X-AI-Intent`, `X-AI-Source` (`groq` | `anthropic` | `mock`), `X-AI-Model`.
Falls back to a clearly labelled `mock` source when no API key is set. See `docs/AI-SYSTEM.md`.

### AI Assistant
Now **streams** a `application/json` token stream (same shape as below). Headers:
`X-Conversation-Id`, `X-AI-Source` (`groq` | `anthropic` | `mock` | `cache`), `X-AI-Model`.
```json
{ "reply": "...", "suggestedActions": [{ "id": "...", "labelBn": "...", "labelEn": "...", "action": "continue|weak-topics|mistakes|what-today|practice|current-affairs|general" }], "source": "groq" | "anthropic" | "mock" | "cache" }
```

### AIConversation
```json
{ "id": "cuid", "kind": "TUTOR" | "ASSISTANT" | "SOLVER", "title": "...", "pinned": false, "createdAt": "...", "updatedAt": "..." }
```
`GET /api/ai/conversations` → `{ "conversations": [AIConversation] }`; `GET .../:id` → `{ "conversation": AIConversation, "messages": [{ "id": "...", "role": "USER"|"ASSISTANT", "status": "COMPLETE"|"FAILED", "content": "...", "intent": "...", "createdAt": "..." }] }`.

### WrongAnswerNotebook
```json
{ "questions": [Question], "page": 1, "pageSize": 20, "total": 7 }
```

### WeakTopics
```json
{ "topics": [{ "subject": "বাংলা", "topic": "নাতিহ", "attempted": 10, "correct": 3, "score": 30 }] }
```

### Leaderboard
```json
{ "entries": [{ "rank": 1, "name": "A", "points": 200, "streak": 5 }], "me": { "rank": 2, "points": 50 } }
```
`me` is `null` when the caller has no `UserProgress` row. Ranks are 1-based by descending `points`.

### DailyQuizHistory
```json
{ "history": [{ "quizId": 1, "date": "2026-01-01", "score": 80, "correct": 4, "total": 5, "completedAt": "2026-01-01T10:00:00.000Z" }] }
```

### MistakeItem
One tracked mistake (`GET /api/mistakes` list item).
```json
{
  "id": 1, "questionId": 101,
  "totalAttempts": 3, "correctAttempts": 1, "incorrectAttempts": 2,
  "consecutiveCorrect": 0, "consecutiveIncorrect": 2,
  "mistakeCount": 2, "masteryScore": 30, "masteryStatus": "STRUGGLING",
  "masteredAt": null, "isMistake": true,
  "firstIncorrectAt": "2024-01-01T00:00:00Z", "lastIncorrectAt": "2024-01-02T00:00:00Z",
  "lastCorrectAt": null, "reviewCount": 0, "lastReviewedAt": null, "nextReviewAt": null,
  "lastSubject": "Math", "lastTopic": "Algebra", "lastExam": "",
  "createdAt": "2024-01-01T00:00:00Z", "updatedAt": "2024-01-02T00:00:00Z",
  "question": { "id": 101, "subjectId": 1, "subject": "Math", "topic": "Algebra", "subtopic": "Linear Equation", "question": "...", "options": ["a","b","c","d"], "correctAnswer": "a", "explanation": "...", "difficulty": "MEDIUM", "year": null, "sourceExam": "BCS", "bcsTerm": null }
}
```
`masteryStatus` is one of `NEW | STRUGGLING | REVIEWING | IMPROVING | MASTERED`.

### MistakeStats
```json
{ "totalMistakes": 5, "unmastered": 4, "struggling": 3, "reviewing": 1, "improving": 0, "mastered": 1, "totalAttempts": 12, "totalCorrect": 5, "accuracy": 42 }
```

### MistakeSubjects
```json
{ "subjects": [{ "subject": "Math", "count": 3, "unmastered": 2 }] }
```

### OverallStats
`GET /api/mistakes/stats/overall` — overall answer-history accuracy across every
question flow (practice, exams, daily quizzes). `accuracy = round(totalCorrect / totalAttempts * 100)`.
```json
{ "totalAttempts": 120, "totalCorrect": 84, "totalWrong": 36, "accuracy": 70, "questionsAttempted": 25 }
```

### MistakeSelection
`GET /api/mistakes/exam/config` — a subject → topic → subtopic tree scoped
strictly to the user's own wrong questions. Each node carries the count of wrong
questions available under it, so the dashboard can offer subject/topic/subtopic
preferences when building a mistake exam.
```json
{ "subjects": [{ "subject": "Math", "count": 8, "topics": [{ "topic": "Algebra", "count": 5, "subtopics": [{ "subtopic": "Quadratics", "count": 3 }] }] }] }
```

### MistakeExamBuild
`POST /api/mistakes/exam` returns an `ExamBuild`-shaped payload. Because the
mistake exam is a *practice drill* (studied, not graded), each question includes
`correctAnswer` (the correct option string) and `explanation` so `QuestionDrill`
can grade and reveal the answer. `focus` is one of `most_wrong | recently_wrong | weakest_topics | due_for_review | random`.
Optional `topic`/`subtopic` narrow selection to the caller's wrong questions matching that preference.
```json
{ "questions": [{ "id": 101, "subjectId": 1, "subject": "Math", "topic": "Algebra", "subtopic": "", "question": "...", "options": ["a","b","c","d"], "correctAnswer": "c", "explanation": "...", "difficulty": "MEDIUM", "year": null, "sourceExam": "BCS" }] }
```

### MistakeFeedback
Per-question mastery feedback returned on `POST /api/practice/submit` (and per
review item on `POST /api/exam/submit`). The mistake drill uses it to show
question-level labels: **Improved!** (correct, still a mistake), **Keep Working
On It** (wrong), and **Mastered!** (`justMastered: true`).
```json
{ "feedback": { "101": { "masteryStatus": "MASTERED", "isMistake": false, "justMastered": true } } }
```
`masteryStatus` is one of `NEW | STRUGGLING | REVIEWING | IMPROVING | MASTERED`.

### ExamConfig (selection tree)
The tree mirrors the recursive Topic taxonomy. Every node carries its aggregated
subtree `questionCount`; nodes with zero questions are pruned. A node with
non-empty `children` is a group; a node with empty `children` is a leaf. The
`path` values are what the client sends back in `ExamBuild`.
```json
{ "subjects": [{ "id": 1, "nameBn": "বাংলা", "nameEn": "Bangla", "icon": "📘", "color": "text-emerald-400", "bg": "bg-emerald-500/10", "questionCount": 20, "nodes": [{ "id": 10, "name": "ভাষা", "path": "01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা", "depth": 1, "questionCount": 12, "children": [{ "id": 24, "name": "সমার্থক শব্দ", "path": "01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা/সমার্থক_শব্দ", "depth": 2, "questionCount": 4, "children": [] }] }] }] }
```
The exam engine supports arbitrarily deep trees (English goes to depth 4).

### ExamBuild
```json
{ "exam": { "examId": "...", "durationSec": 900, "subjects": ["বাংলা"], "shortfall": 0, "questions": [{ "id": 1, "subject": "বাংলা", "topic": "বাক্য শুদ্ধি", "subtopic": "উপযুক্ত শব্দ চয়ন", "question": "...", "options": ["A","B","C","D"], "difficulty": "EASY" }] } }
```
Request body:
```json
{ "durationSec": 900, "questionCount": 10, "subjects": [{ "subjectId": 1, "paths": ["01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা/সমার্থক_শব্দ"], "count": 4 }] }
```
- `paths: []` selects the whole subject; otherwise questions are drawn from the
  **union** of the selected nodes' subtrees (selecting a group includes all its
  descendants).
- Each selected subject may carry an optional `count`. When **every** selected
  subject provides an integer `count`, the effective `questionCount` is their sum
  and each subject is allocated exactly `min(count, available)`; a subject's
  count may be `0` (excluded). Otherwise the legacy behaviour applies: the global
  `questionCount` is distributed proportionally (largest remainder) across subjects.
`questions` never include `correctAnswer` or `explanation` — those are only
returned after submission. `shortfall` reports the number of requested
questions that could not be sourced from the selection.

### ExamResult
```json
{ "result": { "examId": "...", "correct": 8, "wrong": 2, "unanswered": 0, "total": 10, "score": 8, "pointsEarned": 80, "accuracy": 100, "percentage": 80, "durationSec": 900, "subjects": ["বাংলা"], "review": [{ "questionId": 1, "question": "...", "options": ["A","B","C","D"], "selected": "A", "correctAnswer": "A", "explanation": "...", "isCorrect": true }] } }
```
Scoring follows the BCS convention: **+1** per correct answer, **−0.5** per
wrong answer, **0** for unanswered. `score` = correct − wrong×0.5; `accuracy`
= correct/attempted; `percentage` = score/total (clamped 0–100).

### ExamHistory
```json
{ "history": { "past": [{ "id": 7, "attemptId": "uuid", "title": "...", "type": "custom|mock|daily|exam", "score": 80, "correct": 8, "total": 10, "durationSec": 600, "percentage": 80, "createdAt": "2026-09-01T..." }], "upcoming": [{ "id": 3, "titleBn": "...", "titleEn": "...", "type": "BCS", "date": "2026-12-01T...", "year": "2026", "circularNo": "...", "note": "...", "verified": true, "daysUntil": 42 }] } }
```

### RealExamQuestion
```json
{ "questions": [{ "id": 1, "subjectId": 3, "subject": "বাংলা", "topic": "...", "subtopic": "...", "question": "...", "options": ["A","B","C","D"], "correctAnswer": "A", "explanation": "...", "difficulty": "EASY", "year": 2024, "sourceExam": "46th BCS", "questionNumber": 1 }] }
```

## Error Shapes

```json
{ "error": "Unauthorized" }
```

```json
{ "error": "Provide 'text' or 'imageBase64'." }
```

## Client SDK

All API calls are wrapped in `frontend/lib/services/api.ts`:

```ts
import { api } from "@/lib/services/api";

const questions = await api.questions({ subject: "বাংলা", limit: 10 });
```

### `?paths=` on `GET /api/questions`
`paths` is a comma-separated list of taxonomy paths (slash-joined, URL-encoded)
matching the `path` values from `ExamConfig`. It narrows the result to questions
whose leaf path is one of the given paths **or** lives anywhere under one of
their subtrees — the same eligibility semantics as `ExamBuild`. Selecting a group
path includes all its descendants. Examples:
```
GET /api/questions?subject=বাংলা&paths=01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা/সমার্থক_শব্দ
GET /api/questions?paths=01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা&paths=02_English/Literature&limit=100
```
Passing no `paths` returns the whole subject (or the entire question set when no
other filter is given). The client SDK accepts an array: `api.questions({ paths: ["a/b"], limit: 10 })`.

### Display normalization on `GET /api/questions`
Free-text fields (`question`, `options`, `correctAnswer`, `explanation`,
`statements`, `correctAnswers`) pass through `normalizeFieldForDisplay`
(`backend/services/math.ts`) at read time, so rows missed by ingestion-time
normalization still arrive book-exact (`$...$` KaTeX). The normalizer only
applies fully-clean outputs (validation + preservation + KaTeX parse);
REVIEW-grade fields arrive byte-identical to storage, deterministically
(answer-in-options invariant preserved). The database is never written on
the read path.

## Adaptive Exam (V2)

All routes require an authenticated session. They are thin delegations to
`backend/services/adaptive-exam/*`; business rules live in services.

| Route | Purpose |
|---|---|
| `GET /api/adaptive-exam/catalog` | Exam family → organization → post → type catalog |
| `GET /api/adaptive-exam/profiles` | Versioned profile summaries (filters: family, profileId) |
| `POST /api/adaptive-exam/prepare` | Build and commit an immutable blueprint |
| `POST /api/adaptive-exam/generate-paper` | Start a durable paper-generation job |
| `GET /api/adaptive-exam/generation-job/[jobId]` | Job progress, failure detail and provider telemetry rollup (no answers) |
| `POST /api/adaptive-exam/session/start` | Start a session against a persisted paper |
| `GET /api/adaptive-exam/session/[attemptId]` | Resume a session (owner only) |
| `POST /api/adaptive-exam/session/[attemptId]/answers` | Autosave an answer (version-checked) |
| `POST /api/adaptive-exam/session/[attemptId]/flags` | Mark/unmark for review |
| `POST /api/adaptive-exam/session/[attemptId]/submit` | Idempotent submit; returns persisted score |
| `GET /api/adaptive-exam/session/[attemptId]/submission-status` | Reconcile an interrupted submit after timeout/refresh |
| `GET /api/adaptive-exam/session/[attemptId]/report` | Performance report (owner only) |
| `GET /api/adaptive-exam/answer-key/[attemptId]` | Answer key after authorized release only |
| `GET /api/adaptive-exam/library` | Published/upcoming/archived shared paper library |
| `GET /api/adaptive-exam/library/[paperId]` | Published paper content (no private data) |
| `POST /api/adaptive-exam/practice/generate` | NDJSON stream of up to 5 BCS/Bank practice questions (progress → question* → meta, or error); **no correct option or explanation** |
| `POST /api/adaptive-exam/practice/[practiceSetId]/submit` | Post-submit scoring; releases reviews (correct option + explanation) only here |

Admin-only endpoints (session role check, independent of the UI flag):

| Route | Purpose |
|---|---|
| `POST /api/adaptive-exam/admin/live-import/preview` | Stage live-bank rows as `SOURCE_CLAIMED`/`UNVERIFIED`, `eligibleForPyq=false` |
| `POST /api/adaptive-exam/admin/live-import/[batchId]/verify` | Independent answer verification; sets `CROSS_CHECKED`/`DISPUTED` and eligibility |
| `POST /api/adaptive-exam/admin/live-import/[batchId]/approve` | Approve a preview batch for import |
| `POST /api/adaptive-exam/admin/live-import/[batchId]/import` | Import an approved batch without altering verified answers |
| `POST /api/adaptive-exam/admin/live-import/[batchId]/rollback` | Roll back a recent import batch |
| `POST /api/adaptive-exam/admin/publication/[paperId]/status` | Publish, schedule (upcoming) or archive a finalized paper |

Every route goes through `app/api/adaptive-exam/_shared.ts`: session auth (or
`requireRole(["admin"])` for admin routes), same-origin check, 60 req/min per-user
bucket, strict DTO validation, rejection of a body `userId`, and uniform
`X-Request-Id` / `X-Response-Time` headers. Client commands never carry marks,
scoring policy, correct answers, question ids or another user's identity. Paper
content and answer keys are stored separately; no candidate-facing response
includes a correct option. The browser's submit seam
(`frontend/lib/services/adaptive-exam-submission.ts`) persists a pending payload
before the request and reconciles through `submission-status` after a timeout.

The streaming practice generator uses `runAdaptiveStreamRoute`, a sibling of
`runAdaptiveRoute` with the identical auth / same-origin / rate-limit / body
validation boundary that returns a streaming `Response` instead of JSON. It
emits newline-delimited JSON frames: `progress`, one `question` per verified
item (candidate-safe fields only), then `meta` (practiceSetId, provider, model,
mock flag, token usage and duration); failures surface as an in-stream `error`
frame. Short-lived practice records (public questions **and** the server-owned
answer key) live in Redis via `getSharedRedisClient()` with an in-process fallback
for local/test runs, keyed by userId + setId so a guessed id cannot cross
accounts. Correct options and explanations are released only by the submit
endpoint. `useAdaptivePractice` (`frontend/lib/hooks/`) parses the NDJSON in the
browser and holds submission state until the key arrives.
