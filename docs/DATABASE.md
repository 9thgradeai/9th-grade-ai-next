# Database

## Seed identity & idempotency (Phase 2B1)

All seed-managed content rows carry either a natural unique key or a deterministic
`sourceKey` (md5 of pipe-joined parts — see `scripts/seed-keys.ts`). The seeder
**upserts** and never deletes, so row ids stay stable across deploys and user data
referencing content (Bookmarks → Question, NotificationRead → AppNotification,
DailyQuizParticipation → DailyQuiz, FlashcardReview → Flashcard) survives every deploy.

`sourceKey` part orders (must match migration `000000000002_seed_source_keys` backfills):

| Table | sourceKey parts | Unique on |
|---|---|---|
| Question | subjectId, path, question | `[subjectId, sourceKey]` |
| Flashcard | subjectName, question | `sourceKey` |
| StudyPlanDay | day, date | `sourceKey` |
| ExamSchedule | circularNo, titleBn, year | `sourceKey` |
| FlashNews | titleBn, date | `sourceKey` |
| Recommendation | subjectBn, titleBn | `sourceKey` |
| AppNotification | title, message | `sourceKey` |
| Document | title, category, year | `sourceKey` |
| Subject / MockTest / DailyQuiz / ExamArchive / QuestionBankCategory / Badge / OfflinePack | natural field | `nameBn` / `title` / `date` / `name` / `label` / `name` / `name` |

## Integrity Constraints (Phase 3)

Prisma cannot express CHECK constraints; they live in migration
`000000000004_integrity_constraints` and must be re-applied manually if a table is
ever rebuilt outside migrations:

| Table | Constraint | Rule |
|---|---|---|
| UserProgress | nonnegative / accuracy range | all counters ≥ 0, `accuracy` 0–100 |
| DailyQuizParticipation | score range / counts | `score` 0–100, counts ≥ 0 |
| FlashcardUserState | bounds / lastRating | interval, repetitions, lapses ≥ 0, easeFactor ≥ 1, lastRating 0–3 or NULL |
| FlashcardReview | rating range | `rating` 0–3 |
| MockTestResult | score range / counts | `score` 0–100, counts & durationSec ≥ 0 |
| AIMemory | confidence range | `confidence` 0–100 |
| AIUsage | nonnegative | tokens, latencyMs, estimatedCostUsd ≥ 0 |
| QuestionAttempt | source enum | `source` ∈ practice/daily/exam/mock |
| ExamAttempt | uniqueness / idempotency | `(userId, idempotencyKey)` unique; `status` ∈ IN_PROGRESS/SUBMITTING/SUBMITTED; `durationSec ≥ 0` |
| ExamAttempt (Practice Engine) | additive fields | `mode` (`quick\|custom\|official`), `viewMode` (`stepped` one-by-one \| `scroll` all-stacked; null on legacy rows = stepped), `title`, `instantFeedback`, `markingScheme` Json `{positiveMarks, negativeMarks}`, `questionIds` Json (ordered `Question.id[]`), `responsesJson` Json (draft `{answers, flaggedIds, timeSpentMs, currentIndex, updatedAt}`), `expiresAt` (server deadline; null = untimed), `examDurationSec` (authoritative length). `idempotencyKey` doubles as the client-facing `attemptId` UUID. |

**Documented decisions (Phase 3):**
- *Date-label columns stay String* (`DailyQuiz.date`, `FlashNews.date`, `StudyPlanDay.date`,
  `ExamSchedule.year`): they are timezone-free date-only labels surfaced verbatim in API
  DTOs. Instant columns (`ExamSchedule.date`, timestamps) use DateTime.
- *No premature partitioning*: high-growth tables (QuestionAttempt, AIUsage, AIMessage)
  keep serial bigint PKs plus `(userId, createdAt)` composites — sufficient for future
  time-based partition attachment without changes today.

## Audit hardening (Phase 3 pitfall sweep)

- `Topic.questionCount` is `Int` (was String): aggregate arithmetic in `exam.ts`
  previously risked string concatenation (`0 + "5" === "05"`). All prod values
  verified numeric before the cast; seed/import scripts write numbers.
- Auth token columns are `@unique` (`emailVerifyToken`, `passwordResetToken`;
  NULLs never collide in Postgres) — lookups are index-backed, duplicates impossible.
- `AuditLog` model: persisted security events (prompt-injection blocks, auth
  anomalies), indexed `(userId, createdAt)` + `(action, createdAt)`. Writes are
  best-effort (fire-and-forget) — audit never breaks the request it observes.
- New FK-side/composite indexes: `MockTestQuestion(mockTestId)`,
  `FlashNews(verified, date)` + `(date)`, `Document(category, year)`,
  `NotificationRead(notificationId)`, `NotificationHidden(notificationId)`,
  `UserBadge(badgeId)`, `VocabDeck(creatorId)`.
- `createdAt`/`updatedAt` added to Subject, Topic, Exam, ExamPaper, Flashcard,
  MockTest, MockTestQuestion (defaults backfill existing rows) for cache
  invalidation and audit.
- Seed is strictly non-destructive: no `deleteMany` on `examSchedule` /
  `flashNews`; stale flashcards are dropped only when zero user rows reference
  them (reviews/userStates cascade otherwise).
- Deliberately NOT changed (live-data risk, app layer already constrains):
  `sourceKey ""` defaults (needs backfill before unique/required), free-String
  `authProvider` / `prepLevel` / schedule `type` (validated in `backend/validation.ts`),
  `ExamSchedule.year String` vs `ExamPaper.year Int` (documented date-label decision),
  `SyncJob.connectionId SetNull` (no connection deleter exists today).

## Schema

> **No schema change for the syllabus-driven exam pipeline (ADR-064).** The
> canonical exam configuration (BCS/Bank subjects, marks, official
> suballocations, scoring) is a **versioned code registry**
> (`backend/services/exam-config/*`), not a Prisma model — deliberately, because
> adding tables would require a production migration the change was scoped to
> avoid. Nothing in `database/prisma/schema.prisma` changed. Paper-assembly
> immutability reuses the existing per-attempt question-set hash on the exam
> attempt, so no content-snapshot table was added either.
>
> **ADR-075 (2026-11-22) supersedes the "no new tables" scope for the adaptive
> exam pipeline only.** Twelve additive tables were introduced for Adaptive Exam
> V2.0 (profiles, verified historical corpus, blueprints, candidate-safe papers,
> a separate answer key, sessions, reports and audit). The syllabus-driven config
> and paper-assembly path above is unchanged: still code-based, still no config
> table, still no `Question`/`ExamAttempt` migration. All adaptive tables start
> empty; no historical data is claimed or seeded by the schema change. See
> `docs/adaptive-exam/03-PERSISTENCE.md` and ADR-075 in `DECISIONS.md`.

### Enums

#### UserRole
- `STUDENT`
- `ADMIN`
- `BANNED` — revoked at login AND session-verify time (immediate lockout)

#### Difficulty
- `EASY`
- `MEDIUM`
- `HARD`

#### Priority
- `LOW`
- `MEDIUM`
- `HIGH`

#### QuizStatus
- `ACTIVE`
- `AVAILABLE`
- `NEW`

#### NotificationType
- `INFO`
- `SUCCESS`
- `WARNING`
- `REMINDER`

#### BadgeRarity
- `COMMON`
- `RARE`
- `EPIC`
- `LEGENDARY`

#### AIConversationKind
- `TUTOR` — teaching conversations
- `ASSISTANT` — study-guidance conversations
- `SOLVER` — one-shot solve-and-explain conversations
- `COACH` — tool-using study-coach (agent) conversations; distinct kind so coach
  threads stay distinguishable from assistant threads in the workspace rail

#### AIMessageRole
- `USER`
- `ASSISTANT`
- `SYSTEM`

#### AIMessageStatus
- `COMPLETE`
- `STREAMING`
- `FAILED`

#### AIMemoryType
- `WEAK_TOPIC` — learner shows weakness in a topic
- `STRONG_TOPIC` — learner shows strength in a topic
- `RECURRING_MISTAKE` — repeated misconception/error
- `PREFERRED_LANGUAGE` — language the learner prefers
- `LEARNING_PREFERENCE` — how the learner likes to learn
- `EXAM_GOAL` — the exam the learner is targeting
- `DIFFICULTY_PREFERENCE` — preferred difficulty
- `CORRECTION` — a corrected misconception

#### AIMemorySource
- `INFERRED`
- `USER`
- `SYSTEM`

#### AgentRunStatus
- `IN_PROGRESS` — run started but not finalized
- `COMPLETED` — loop produced a validated typed response
- `FAILED` — provider/validation failure (errorCode set)

#### NoteStatus
- `DRAFT` — reserved (cron currently publishes directly as `PUBLISHED`)
- `PUBLISHED` — visible to all users (dashboard Current Affairs tab)
- `ARCHIVED` — superseded notes, no longer served

#### LearningEventType
- Session markers: `SESSION_STARTED`, `SESSION_COMPLETED`, `MOCK_EXAM_COMPLETED`
- Per-question outcomes: `QUESTION_ATTEMPTED`, `QUESTION_CORRECT`, `QUESTION_WRONG`, `QUESTION_SKIPPED`
- Review loop: `TOPIC_REVIEWED`, `REVISION_COMPLETED`
- AI turns: `AI_EXPLANATION_REQUESTED`, `AI_TUTOR_SESSION`
- Planner: `STUDY_PLAN_CREATED`, `STUDY_PLAN_COMPLETED`
- Recommendation funnel (client-emitted, allowlisted): `REC_ACCEPTED` — a Home/mission
  recommendation was tapped (metadata: `{ recId, target, subject?, topic? }`); `REC_COMPLETED` —
  a rec-started practice session was submitted (metadata: `{ recId, target, total, correct }`).
  Feeds the acceptance-learning re-ranker (roadmap Phase 2).

#### MistakeErrorType
- `CONCEPTUAL_GAP` — misunderstanding of a concept
- `CARELESS_MISTAKE` — slip/reading error
- `MEMORY_FAILURE` — forgetfulness / inability to recall
- `MISREADING` — misread the question or options
- `CALCULATION_ERROR` — arithmetic/derivation slip
- `CONFUSION` — mixed up related concepts
- `GUESSING` — answered without working
- `TIME_PRESSURE` — time management on timed practice
- `UNKNOWN` — the classifier could not determine a category

#### AIUsageTask
- `TUTOR`
- `SOLVER`
- `ASSISTANT`

#### AIFeedbackRating
- `HELPFUL`
- `NOT_HELPFUL`

#### ExamStage
- `PRELIMINARY`
- `WRITTEN`
- `VIVA`
- `OTHER`

#### Provenance
Confidence in a paper's provenance. Never assert `OFFICIAL` without a real
source; default to `UNKNOWN` and only promote on verified evidence.
- `OFFICIAL`
- `CURATED`
- `UNKNOWN`

#### MasteryStatus
Per-question mastery stage in the mistake-practice model (see `UserQuestionProgress`).
- `NEW` — never attempted
- `STRUGGLING` — recently answered incorrectly
- `REVIEWING` — 1 correct after a mistake
- `IMPROVING` — 2 consecutive correct
- `MASTERED` — 3 consecutive correct

### Models

#### User
- `id` String (cuid) — PK
- `name` String
- `email` String — unique, indexed
- `emailVerified` Boolean — default `false`
- `handle` String — unique, indexed
- `passwordHash` String — default `""`. Empty for Google-only accounts (they cannot log in with a password; the login route rejects them with `AUTH_GOOGLE_ONLY`).
- `tokenVersion` Int — default `0`. Bumped on password change / "sign out everywhere"; session JWTs carry the version they were minted with (`ver` claim) and are rejected when it is stale
- `googleId` String? — unique. The stable Google subject (`sub`). `null` for password-only accounts.
- `authProvider` String — default `"password"`. `"password"` (email/password), `"google"` (Google-created), or `"both"` (password account linked to a social provider). (Apple Sign In was removed in `97b0b3f`; no `"apple"` provider or `appleId` column exists.)
- `imageUrl` String? — Google avatar URL (carried through to the client on `GET /api/auth/me`).
- `role` UserRole — default `STUDENT`
 - `createdAt` DateTime — default `now()`
 - `updatedAt` DateTime — updatedAt
 - `examTarget` String? — onboarding: the user's target exam (e.g. "46th BCS")
 - `examDate` DateTime? — onboarding: scheduled exam date
 - `prepLevel` String? — onboarding: `BEGINNER` | `INTERMEDIATE` | `ADVANCED`
 - `studyHoursPerDay` Int? — onboarding: self-reported daily study hours (0–24)
 - `goal` String? — onboarding: free-text goal (≤ 280 chars)
 - `onboarded` Boolean — default `false`; set `true` after `/api/onboarding` is completed
 - `vocabDailyGoal` Int? — optional per-user Vocab daily-word target (5–200). `null` means the server derives an adaptive goal from the SRS due count and `examDate`; `PATCH /api/vocab/daily` writes this field.
 - `emailVerifyToken` String? — SHA-256 hash of the email-verification token (raw token is emailed)
 - `emailVerifyExpires` DateTime? — expiry for `emailVerifyToken`
 - `passwordResetToken` String? — SHA-256 hash of the password-reset token (raw token is emailed)
 - `passwordResetExpires` DateTime? — expiry for `passwordResetToken` (1 hour)
 - Relations: `progress`, `bookmarks`, `studyTasks`, `notifications`, `notificationReads`, `notificationHiddens`, `notificationPreference`, `userSessions`, `aiConversations`, `aiMemories`, `aiUsage`, `aiFeedback`, `agentRuns`, `learningEvents`, `currentAffairsNotes`
 - Active sessions live in `Session` (below)

#### Subject
- `id` Int — PK, auto-increment
- `nameBn` String
- `nameEn` String
- `icon` String — default `"📘"`
- `color` String? — default `"text-emerald-400"`
- `bg` String? — default `"bg-emerald-500/10"`
- `sortOrder` Int — default `0`, indexed
- Relations: `topics`, `questions`, `flashcards`, `categories`

#### Topic
- `id` Int — PK, auto-increment
- `subjectId` Int — FK to Subject, indexed
- `subject` Subject — relation
- `parentId` Int? — FK to Topic (`TopicTree` self-relation), `null` for depth-1 groups
- `parent` Topic? — relation
- `children` Topic[] — relation
- `name` String
- `slug` String
- `path` String — full content path from the subject root, e.g. `"04_আন্তর্জাতিক_বিষয়াবলি/০২_নিরাপ্তা_ও_ক্ষমতা/আন্তর্জাতিক_নিরাপ্তা"`
- `depth` Int — default `0` (1 = group under subject, 2 = leaf, …)
- `sortOrder` Int — default `0`
- `questionCount` String — default `"0"` (aggregated subtree count, denormalised by the seed)
- `questions` Question[] — relation
- Unique: `[subjectId, path]`; Index: `[subjectId, parentId]`

#### Question
- `id` Int — PK, auto-increment
- `subjectId` Int — FK to Subject
- `subject` Subject — relation
- `topicId` Int? — FK to Topic leaf (SetNull on delete)
- `leaf` Topic? — relation
- `path` String — default `""` (full leaf content path, e.g. `"04_আন্তর্জাতিক_বিষয়াবলি/০২_নিরাপ্তা_ও_ক্ষমতা/আন্তর্জাতিক_নিরাপ্তা"`)
- `topic` String — default `""` (topic group display name, depth-1 node)
- `subtopic` String — default `""` (leaf display name, `Topic.name`; empty when the leaf is a group)
- `question` String
- `options` Json — string array
- `correctAnswer` String
- `explanation` String — default `""`
- `rawMath` Boolean — default `false`. When `true`, the stored text is authoritative **book Unicode** (superscripts `ˣ⁺³`, subscripts `log₂`, `√`, `−` U+2212) and the read path must NOT normalize it into LaTeX — `toQuestionDTO` emits `question`, `options`, `correctAnswer`, `explanation`, `correctAnswers` and `statements` byte-identical. Set by `scripts/import-raw-unicode-topic.ts`, `scripts/import-bank-math-raw-unicode.ts` and `scripts/import-bcs-math-raw-unicode.ts` (the whole BCS Mathematics pool, `subjectId=608` — 1943 rows, all `true`). Legacy rows are `false` and keep the KaTeX normalizer. See ADR-036, ADR-037 and ADR-038.
- `questionType` QuestionType — default `SINGLE_CHOICE` (`SINGLE_CHOICE` | `MULTIPLE_CHOICE` | `STATEMENT_COMBINATION` | `SCENARIO_BASED`). Additive — every pre-existing row is `SINGLE_CHOICE`.
- `correctAnswers` Json — string array, default `[]`. Authoritative **iff non-empty** (`MULTIPLE_CHOICE` needs ≥ 2, each ∈ options). `correctAnswer` stays the source of truth for `SINGLE_CHOICE`.
- `statements` Json — string array, default `[]`. I/II/III stems for `STATEMENT_COMBINATION` (≥ 2 required).
- `media` Json — default `[]`. `[{ kind: "image", url, alt }]` — URLs only, files live in `public/`.
- `difficulty` Difficulty — default `MEDIUM`
- `year` Int?
- `sourceExam` String — default `""`
- `bcsTerm` String? — BCS exam term, e.g. `"50th"`, `"49th"` (denormalised BCS ordinal + "th")
- `examId` Int? — FK to Exam (SetNull on delete). Null for generic subject-wise questions
- `exam` Exam? — relation
- `paperId` Int? — FK to ExamPaper (SetNull on delete). Null for generic subject-wise questions
- `paper` ExamPaper? — relation
- `questionNumber` Int? — position of the question in the original paper, if known
- `active` Boolean — default `true`. Content-quality state: `false` rows are **retained** but excluded from practice/custom/mock/adaptive assembly (soft deactivation). Grading/history lookups deliberately ignore this flag so in-flight and historical attempts can still resolve their question text.
- `auditStatus` String — default `"UNREVIEWED"`; one of `UNREVIEWED`, `VERIFIED_VALID`, `REPAIRED`, `NEEDS_HUMAN_REVIEW`, `INVALID`, `DUPLICATE_CANDIDATE`. Set by the English-bank audit (`scripts/english-audit/`); never used for authorization.
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt
- `sourceKey` String — default `""`; deterministic seed identity (md5 of `subjectId|…|question`). Lets the seeder upsert instead of wipe-and-recreate so Question ids — and every user row referencing them — stay stable across deploys. Unique with `subjectId`.
- Relations: `bookmarks`, `attempts`
- Indexes: `[subjectId, difficulty]`, `[subjectId, topic]`, `[subjectId, topic, subtopic]`, `[subjectId, path]`, `[topicId]`, `[examId]`, `[paperId, questionNumber]`, `[active, subjectId]`; Unique: `[subjectId, sourceKey]`

> **Content-quality gate**: every Question row is importable per
> `scripts/qb-forensics/import-gate.ts` — Unicode-healthy (NFC, no replacement
> chars / mojibake / control chars / visual-order Bengali), structurally valid
> (4 non-empty options, answer matches an option), with a **mandatory
> explanation**, and globally unique by normalized
> (question | correctAnswer | explanation). The seeder and BCS importer enforce
> this on reseed; the one-time sweep `npm run qb:clean-broken` (ADR-0015) removed
> 293 rows (2,700 → 2,407). Deleting a Question cascades to `Bookmark` and
> `UserQuestionProgress`; `QuestionAttempt.questionId` is set NULL (analytics
> survive).

#### ExamCategory
- `id` Int — PK, auto-increment
- `slug` String — unique
- `nameBn` String
- `nameEn` String
- `icon` String — default `"📘"`
- `color` String — default `"text-emerald-400"`
- `bg` String — default `"bg-emerald-500/10"`
- `sortOrder` Int — default `0`
- Relations: `exams`
- Indexes: `[sortOrder]`

#### Exam
- `id` Int — PK, auto-increment
- `categoryId` Int — FK to ExamCategory (Cascade on delete)
- `category` ExamCategory — relation
- `slug` String — unique
- `nameBn` String
- `nameEn` String
- `type` ExamStage — default `PRELIMINARY`
- `durationMin` Int? — official duration, if known
- `totalQuestions` Int? — official total, if known
- `year` Int?
- `heldOn` DateTime?
- `sourceUrl` String?
- `verified` Boolean — default `false`
- `sortOrder` Int — default `0`
- Relations: `papers`, `questions`
- Indexes: `[categoryId, sortOrder]`

#### ExamPaper
- `id` Int — PK, auto-increment
- `examId` Int — FK to Exam (Cascade on delete)
- `exam` Exam — relation
- `slug` String — unique
- `titleBn` String (e.g. `"৫০তম বিসিএস প্রিলিমিনারি"`)
- `titleEn` String (e.g. `"50th BCS Preliminary"`)
- `bcsTerm` Int? — ordinal number for BCS (50, 49, …)
- `termLabel` String? — e.g. `"50th"`
- `year` Int?
- `heldOn` DateTime?
- `durationMin` Int?
- `totalQuestions` Int? — official paper total, if known
- `availableQuestions` Int — default `0`; count of validated questions actually held
- `source` String — default `""`
- `provenance` Provenance — default `UNKNOWN` (examiners set `CURATED` when a paper has validated content)
- `verified` Boolean — default `false`
- `sortOrder` Int — default `0`
- Relations: `questions`
- Indexes: `[examId, bcsTerm]`, `[year]`

> Mirrors the real-world hierarchy: **BCS** (ExamCategory) → **BCS Preliminary** (Exam) → **50th BCS** (ExamPaper) → Questions. Metadata that is genuinely unknown is left NULL — never fabricated.

#### QuestionBankCategory
- `id` Int — PK, auto-increment
- `subjectId` Int? — FK to Subject, nullable (SetNull on delete)
- `subject` Subject? — relation
- `label` String
- `count` Int — default `0`

#### ExamArchive
- `id` Int — PK, auto-increment
- `name` String
- `icon` String — default `"🎯"`
- `count` Int — default `0`
- `yearRange` String — default `""`
- `status` QuizStatus — default `ACTIVE`
- `accent` String?

#### Session (P2b)
One row per active login (replaces the `User.sessions` JSON blob — no more
read-modify-write on the User row, no row-lock serialization on concurrent
logins). Max 5 per user; oldest evicted on new login past the cap.
- `id` String — PK, the `sid` minted at login (`crypto.randomUUID`)
- `userId` String — FK to User, `onDelete: Cascade`
- `createdAt` DateTime, `expiresAt` DateTime (createdAt + 30d prune window)
- `userAgent` String?, `ip` String? — informational device list
- Index: `[userId, expiresAt]`
- Migration: pre-P2b JSON sessions were backfilled into the table
  (`scripts/backfill-sessions.ts`, since removed) before the column drop —
  no user was logged out.
- `POST /api/auth/sessions/revoke-all` bumps `tokenVersion` and deletes rows.

#### Flashcard
- `id` Int — PK, auto-increment
- `subjectId` Int? — FK to Subject, `onDelete: SetNull`
- `subjectName` String — default `""` (denormalised for deck filtering)
- `question`, `answer`, `hint`
- `difficulty` Difficulty — default `MEDIUM`
- `examRelevance` Json? — which exam tracks the card serves, e.g. `["BCS","Bank"]` (seeded from `database/data/flashcard-library.ts`; 96 cards / 8 subjects)
- Content only — scheduling state is per-user in `FlashcardUserState` (legacy shared SRS columns dropped in P2b).
- `sourceKey` String @unique — seed identity `md5(subjectName|question)`
- Relations: `reviews` (FlashcardReview), `userStates` (FlashcardUserState)

#### FlashcardUserState (Phase 2B2)
Per-user SM-2 scheduling. A row exists only after the first review; unseen cards are implicitly new.

- `userId` + `flashcardId` FKs (Cascade), unique `[userId, flashcardId]`
- `nextReview` DateTime, `interval` Int (days), `easeFactor` Float (default 2.5, floor 1.3)
- `repetitions` / `lapses` Int, `lastRating` Int? (`0=again 1=hard 2=good 3=easy`)
- Indexes: `[userId, nextReview]`

#### UserBadge (Phase 2B2)
Per-user unlock record. Catalog state stays in `Badge`; earned state lives here.
- `userId` + `badgeId` FKs (Cascade), unique `[userId, badgeId]`, `unlockedAt` DateTime
- Written by the domain-event subscribers registered in `instrumentation.ts`
  (`backend/events/subscribers.ts` → `evaluateBadgesForEvent`): daily-quiz
  completion, mock-test ≥80% (min 5 questions), 100 flashcard reviews, and
  3/7-day streaks derived from the attempt log. Awarding is idempotent.
- Read by `GET /api/badges` to overlay real unlock state per caller.

#### StudyTaskCompletion (Phase 2B2)
Per-user completion marker for a (usually template) study task; replaces the shared `StudyTask.completed` boolean so one user's progress never affects another.
- `userId` + `taskId` FKs (Cascade), unique `[userId, taskId]`, `completedAt` DateTime
- Indexes: `[userId]`

#### StudyPlanDay
- `id` Int — PK, auto-increment
- `day` String
- `date` String, indexed
- `totalMinutes` Int — default `0`
- `focusAreas` Json — string array
- Relations: `tasks`

#### StudyTask
- `id` Int — PK, auto-increment
- `dayId` Int — FK to StudyPlanDay
- `planDay` StudyPlanDay — relation
- `userId` String? — FK to User, nullable (`null` = shared template row)
- `user` User? — relation
- `title` String
- `subject` String — default `""`
- `duration` Int — default `0`
- `priority` Priority — default `MEDIUM`
- `description` String — default `""`
- `createdAt` DateTime — default `now()`
- Relations: `completions` (StudyTaskCompletion)
- Indexes: `[dayId, userId]`
- Note: legacy shared `completed` boolean dropped in P2b; per-user state is `StudyTaskCompletion` only.

#### DailyQuiz
- `id` Int — PK, auto-increment
- `date` String, indexed
- Shared catalog entry only — per-user state is `DailyQuizParticipation` (legacy global `completed`/`score`/`claimed` dropped in P2b).
- `createdAt` DateTime — default `now()`
- Relations: `questions`, `participations`

#### QuizQuestion
- `id` Int — PK, auto-increment
- `dailyQuizId` Int — FK to DailyQuiz
- `dailyQuiz` DailyQuiz — relation
- `subject` String — default `""`
- `topic` String — default `""`
- `question` String
- `options` Json
- `correctAnswer` String
- `explanation` String — default `""`

#### DailyQuizParticipation (Phase 2)
Per-user daily-quiz state. One row per `(userId, quizId)`; replaces the deprecated global flags on DailyQuiz so one user's completion can never affect another user.

- `id` Int — PK, auto-increment
- `userId` String — FK to User, `onDelete: Cascade`
- `user` User — relation
- `quizId` Int — FK to DailyQuiz, `onDelete: Cascade`
- `dailyQuiz` DailyQuiz — relation
- `status` DailyQuizParticipationStatus (`IN_PROGRESS` | `COMPLETED`) — default `IN_PROGRESS`
- `score` Int — percentage 0–100, default `0`
- `correct` Int — default `0`
- `total` Int — default `0`
- `pointsEarned` Int — default `0`
- `completedAt` DateTime? — set when status becomes `COMPLETED`
- `createdAt` / `updatedAt` DateTime
- Unique: `[userId, quizId]`
- Indexes: `[quizId]`, `[userId, completedAt]`

Behavior notes:
- `GET /api/daily-quiz` maps the requesting user's participation onto the existing DTO fields (`completed`, `score`); anonymous callers receive neutral flags. Response shape unchanged.
- `POST /api/daily-quiz/submit` writes attempts + progress recompute + participation inside a single Prisma transaction.

#### MockTest
- `id` Int — PK, auto-increment
- `title` String
- `subject` String — default `""`
- `totalQuestions` Int — default `0`
- `duration` Int — default `0`
- Relations: `questions`

#### MockTestQuestion
- `id` Int — PK, auto-increment
- `mockTestId` Int — FK to MockTest
- `mockTest` MockTest — relation
- `subject` String — default `""`
- `topic` String — default `""`
- `question` String
- `options` Json
- `correctAnswer` String
- `explanation` String — default `""`

#### ExamSchedule
Real, published exam dates (BCS, bank, teacher registration) backing the
dashboard countdown. Seeded from announced circulars — no fabricated entries.
- `id` Int — PK, auto-increment
- `titleBn` String
- `titleEn` String — default `""`
- `type` String — default `"BCS"` (`BCS` | `BANK` | `TEACHER` | `OTHER`)
- `date` DateTime — when the exam is scheduled
- `year` String — default `""`
- `circularNo` String — default `""`
- `note` String — default `""`
- `sortOrder` Int — default `0`
- `sourceUrl` String? — default `""`, link to the verified official circular
- `verified` Boolean — default `false`; only `verified` rows are surfaced by the API
- Indexed on `date` and `type`.

#### FlashNews
- `id` Int — PK, auto-increment
- `tag` String — default `"EXAM"`
- `titleBn` String
- `titleEn` String? — default `""`
- `text` String — default `""`
- `full` String — default `""`
- `date` String — default `""`
- `readTime` Int — default `1`
- `categoryBn` String? — default `""`
- `categoryEn` String? — default `""`
- `sourceUrl` String? — default `""`, link to the verified official source
- `verified` Boolean — default `false`; only `verified` rows are surfaced by the API

#### Recommendation
- `id` Int — PK, auto-increment
- `subjectBn` String
- `subjectEn` String? — default `""`
- `metric` String — default `"accuracy"`
- `accuracy` Int — default `0`
- `titleBn` String
- `titleEn` String? — default `""`
- `descriptionBn` String
- `descriptionEn` String? — default `""`
- `ctaBn` String
- `ctaEn` String? — default `""`

#### Badge
- `id` Int — PK, auto-increment
- `name` String
- `description` String
- `icon` String — default `"🏅"`
- `rarity` BadgeRarity — default `COMMON`
- Unlock state is per-user in `UserBadge` only (legacy seed-time `unlockedSeed` dropped in P2b; anonymous catalog shows all locked).

#### AppNotification
- `id` Int — PK, auto-increment
- `userId` String? — FK to User, nullable
- `user` User? — relation
- `title` String
- `message` String
- `type` NotificationType — default `INFO`
- `timestamp` DateTime — default `now()`
- `read` Boolean — default `false`
- Indexes: `[userId]`, `[timestamp, id]` (keyset pagination order)

#### OfflinePack
- `id` Int — PK, auto-increment
- `name` String
- `size` String — default `""`
- `downloaded` Boolean — default `false`
- `subject` String — default `""`

#### Document
- `id` Int — PK, auto-increment
- `title` String
- `category` String — default `"Syllabus"`
- `type` String — default `"md"`
- `url` String — default `""`
- `description` String — default `""`
- `year` String — default `""`
- `createdAt` DateTime — default `now()`

#### UserSession (REMOVED)
Sessions are stateless JWTs in an HttpOnly cookie (`backend/auth.ts`); there is
no `UserSession` table. The model was dropped by migration
`000000000005_drop_user_session`. Session invalidation uses `User.tokenVersion`.

#### UserProgress
- `id` Int — PK, auto-increment
- `userId` String — unique, FK to User
- `user` User — relation
- `points` Int — default `0`
- `streak` Int — default `0` (legacy column; the API now derives streaks server-side from consecutive `QuestionAttempt` days via `computeStreak` — clients cannot write it)
- `accuracy` Int — default `0`
- `questionsAnswered` Int — default `0`
- `flashcardsReviewed` Int — default `0`
- `aiQuestionsAsked` Int — default `0`
- `examsAttempted` Int — default `0`
- `rank` Int — default `0`
- `updatedAt` DateTime — updatedAt

#### Bookmark
- `id` Int — PK, auto-increment
- `userId` String — FK to User
- `user` User — relation
- `questionId` Int — FK to Question
- `question` Question — relation
- `createdAt` DateTime — default `now()`
- Unique constraint: `[userId, questionId]`

#### QuestionAttempt
Per-user record of every answered question (practice, mock test, daily quiz). Powers accuracy, streaks, and per-subject reports.
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `user` User — relation
- `questionId` Int? — FK to Question (set-null)
- `question` Question? — relation
- `subjectId` Int? — FK to Subject (set-null)
- `subject` Subject? — relation
- `subjectName` String — denormalized subject name (set for mock/daily attempts that have no Subject row)
- `topic` String
- `correct` Boolean
- `source` String — `practice` | `mock` | `daily`
- `selectedAnswer` String — default `""` (the learner's chosen option, for wrong-answer analysis)
- `durationSec` Int — default `0` (time spent on the question)
- `confidence` Int? — optional learner-reported confidence 0–100
- `errorType` MistakeErrorType? — server-classified mistake category (Phase 2 wrong-answer analytics; written by the AI classifier, never trust client-submitted values)
- `createdAt` DateTime — default `now()`
- Indexes: `[ecosystemId, userId, createdAt]`, `[ecosystemId, userId, subjectId]`, `[ecosystemId, userId, subjectName]`, `[ecosystemId, userId, topic]`, `[questionId]`, plus `[userId, createdAt]` (Sprint 3: raw-SQL analytics filter on `userId` alone, which ecosystem-prefixed composites cannot serve)

#### UserQuestionProgress
One persistent row per `(userId, questionId)` recording mastery and mistake
history. Written atomically inside the existing attempt-submission transaction
via `backend/services/question-progress.ts::recordQuestionAttempt`. Never delete
mastery history when a question becomes mastered — repeated mistakes increase
`mistakeCount` and boost priority.
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `user` User — relation
- `questionId` Int — FK to Question (cascade)
- `question` Question — relation
- `totalAttempts` Int — default `0`
- `correctAttempts` Int — default `0`
- `incorrectAttempts` Int — default `0`
- `consecutiveCorrect` Int — default `0` (resets to 0 on a wrong answer)
- `consecutiveIncorrect` Int — default `0` (resets to 0 on a correct answer)
- `mistakeCount` Int — default `0` (total times answered incorrectly; never reset)
- `masteryScore` Float — default `0` (0-100, driven by score deltas on correct/incorrect)
- `masteryStatus` MasteryStatus — default `NEW`
- `masteredAt` DateTime? — when status first reached `MASTERED`
- `isMistake` Boolean — default `false` (true while the question needs practice; cleared at `MASTERED`)
- `firstIncorrectAt` DateTime?
- `lastIncorrectAt` DateTime?
- `lastCorrectAt` DateTime?
- `reviewCount` Int — default `0` (times reviewed after the initial mistake)
- `lastReviewedAt` DateTime?
- `nextReviewAt` DateTime? — spaced-repetition next review target
- `lastSubject` String — default `""` (context of the last attempt)
- `lastTopic` String — default `""`
- `lastExam` String — default `""`
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt
- Unique constraint: `[userId, questionId]`
- Indexes: `[userId, isMistake]`, `[userId, lastSubject]`, `[userId, masteryStatus]`, `[userId, lastIncorrectAt]`, `[userId, nextReviewAt]`, `[questionId]`

#### MockTestResult
A graded mock-test attempt (history + exam KPIs).
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `user` User — relation
- `mockTestId` Int? — FK to MockTest (set-null)
- `mockTest` MockTest? — relation
- `score` Int — percentage 0-100
- `correct` Int
- `total` Int
- `durationSec` Int
- `createdAt` DateTime — default `now()`
- `examAttempt` ExamAttempt? — back-relation (one-to-one) created when this row represents a custom exam submission
- Index: `[userId, createdAt]`

#### ExamAttempt
The canonical per-user exam attempt record — single source of truth for whether a custom exam was submitted. Backed by a unique `(userId, idempotencyKey)` constraint so duplicate submit requests resolve to the existing result instead of double-writing.
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `user` User — relation
- `idempotencyKey` String — client-minted UUID minted at exam start; reused on every retry
- `questionSetHash` String — SHA-256 hex of the sorted question IDs (server-asserted against the submission payload)
- `status` `ExamAttemptStatus` (`IN_PROGRESS` / `SUBMITTING` / `SUBMITTED`) — lifecycle enforced in a transaction
- `durationSec` Int — actual seconds the user spent on the attempt (client-reported elapsed, clamped to a sane ceiling)
- `examDurationSec` Int — configured exam length registered at `/api/exam/start` (0 = unlimited). The server enforces the timer deadline as `startedAt + examDurationSec + 15s grace` — a client can never extend a timed exam by delaying the submit call.
- `startedAt` DateTime — default `now()`
- `submittedAt` DateTime? — set when status flips to `SUBMITTED`
- `summaryJson` Json? — snapshot of the graded `ExamResultDTO.summary`
- `resultId` Int? — unique FK to the `MockTestResult` row that represents this attempt
- `result` MockTestResult? — relation (`@relation("ExamAttemptResult")`)
- Unique: `[userId, idempotencyKey]`
- Indexes: `[userId, status]`, `[userId, submittedAt]`

#### ExamAttemptStatus (enum)
- `IN_PROGRESS` — attempt created via `/api/exam/start`
- `SUBMITTING` — submit request received, transaction in flight
- `SUBMITTED` — terminal; further submits for the same `idempotencyKey` resolve to the existing result

#### FlashcardReview
Per-user SRS review log for flashcards (nextReview scheduling is derived from these).
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `user` User — relation
- `flashcardId` Int — FK to Flashcard (cascade)
- `flashcard` Flashcard — relation
- `rating` Int — `0`=again `1`=hard `2`=good `3`=easy
- `createdAt` DateTime — default `now()`
- Index: `[userId, flashcardId]`

#### NotificationRead
Per-user "read" marker for the global announcement feed.
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `user` User — relation
- `notificationId` Int — FK to AppNotification (cascade)
- `notification` AppNotification — relation
- `readAt` DateTime — default `now()`
- Unique constraint: `[userId, notificationId]`

#### NotificationHidden
Per-user "hidden" marker: dismissing a shared broadcast (`userId: null` row)
hides it for that user only — the row itself is never deleted. List, unread
count, and mark-all queries all exclude hidden ids.
- `id` Int — PK, auto-increment
- `userId` String — FK to User (cascade)
- `notificationId` Int — FK to AppNotification (cascade)
- `hiddenAt` DateTime — default `now()`
- Unique constraint: `[userId, notificationId]`
- Index: `[notificationId]`

#### NotificationPreference
Per-user notification type preferences. Absent row = all types enabled.
`GET /api/notifications` applies the stored prefs server-side (explicit
`?type=` narrows further); disabling every type yields an empty inbox.
- `userId` String — PK + FK to User (cascade)
- `info` / `success` / `warning` / `reminder` Boolean — default `true`
- `updatedAt` DateTime — auto-updated

#### AIConversation
A persisted AI chat thread (Tutor, Assistant, or Solver), always owned by one user.
- `id` String (cuid) — PK
- `userId` String — FK to User (cascade)
- `user` User — relation
- `kind` AIConversationKind — default `TUTOR`
- `title` String — default `"New conversation"`
- `pinned` Boolean — default `false` (pinned conversations sort to the top of the list)
- `subjectId` Int? — FK to Subject (set-null)
- `subject` Subject? — relation
- `topicId` Int? — FK to Topic (set-null)
- `topic` Topic? — relation
- `topicPath` String — default `""` (Topic path when the conversation is topic-scoped)
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt
- Relations: `messages`, `agentRuns`
- Indexes: `[userId, updatedAt]`, `[userId, kind, updatedAt]` (list queries order by `pinned` desc first)

#### AIMessage
A single turn inside an AI conversation. Content only — never system prompts.
- `id` String (cuid) — PK
- `conversationId` String — FK to AIConversation (cascade)
- `conversation` AIConversation — relation
- `role` AIMessageRole
- `status` AIMessageStatus — default `COMPLETE`
- `content` String
- `intent` String? — default `""` (task intent, e.g. `tutor`, `explain`, `hint`, `solve`)
- `provider` String? — default `""`
- `model` String? — default `""`
- `metadata` Json? — non-sensitive context (subject/topic/question id); never prompts
- `errorCode` String? — default `""`
- `createdAt` DateTime — default `now()`
- Relations: `feedback`
- Index: `[conversationId, createdAt]`

#### AIMemory
Persistent learning memory about the learner. Written deliberately by the AI application layer — the model never writes arbitrary memory directly.
- `id` String (cuid) — PK
- `userId` String — FK to User (cascade)
- `user` User — relation
- `type` AIMemoryType
- `key` String
- `value` String
- `source` AIMemorySource — default `INFERRED`
- `confidence` Int — default `50` (0-100)
- `expiresAt` DateTime?
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt
- Unique constraint: `[userId, type, key]`
- Index: `[userId, type]`

#### AgentRun
One bounded study-coach run. Written by `backend/ai/agent/persistence.ts`; keys the typed-block audit trail. Never stores chain-of-thought.
- `id` String (cuid) — PK
- `userId` String — FK to User (cascade)
- `user` User — relation
- `conversationId` String? — FK to AIConversation (set-null; the run's chat thread)
- `conversation` AIConversation? — relation
- `intent` String — default `""` (e.g. `agent:recommend`)
- `status` AgentRunStatus — default `IN_PROGRESS` (`IN_PROGRESS | COMPLETED | FAILED`)
- `steps` Int — default `0` (tool/model turns used, ≤ MAX_AGENT_STEPS)
- `model` String? — default `""`; `provider` String? — default `""`
- `inputTokens` Int / `outputTokens` Int — default `0`
- `latencyMs` Int — default `0`
- `errorCode` String? — default `""`
- `responseJson` Json? — validated final AgentResponse blocks (typed, chain-of-thought excluded)
- `createdAt` / `updatedAt`
- Relations: `toolCalls`
- Indexes: `[userId, createdAt]`, `[conversationId]`

#### AgentToolCall
A single tool invocation inside an AgentRun loop.
- `id` String (cuid) — PK
- `runId` String — FK to AgentRun (cascade)
- `run` AgentRun — relation
- `name` String — allowlisted tool name
- `argumentsJson` Json — validated tool arguments
- `resultJson` Json? — tool result summary
- `durationMs` Int — default `0`; `success` Boolean — default `true`; `errorCode` String? — default `""`
- `createdAt`
- Index: `[runId]`

#### LearningEvent
Append-only learning+review activity feed (Phase 2 learning-events pipeline: attempt, practice, mock, review, milestone).
- `id` String (cuid) — PK
- `userId` String — FK to User (cascade)
- `user` User — relation
- `type` LearningEventType — `attempt | practice | mock_exam | review | milestone`
- `subjectId` Int? / `topicId` Int? / `questionId` Int? — optional FK context
- `metadata` Json? — replay payload: attempt state, score, session id, …
- `occurredAt` DateTime — default `now()` (event time)
- `createdAt`
- Indexes: `[userId, occurredAt]`, `[userId, type]`, `[userId, subjectId, occurredAt]`, `[userId, topicId, occurredAt]`

#### AIUsage
Usage/cost/observability ledger for every AI call. No prompt content stored.
- `id` String (cuid) — PK
- `userId` String? — FK to User (set-null)
- `user` User? — relation
- `task` AIUsageTask
- `intent` String? — default `""`
- `provider` String
- `model` String
- `inputTokens` Int — default `0`
- `outputTokens` Int — default `0`
- `totalTokens` Int — default `0`
- `latencyMs` Int — default `0`
- `success` Boolean — default `true`
- `errorCode` String? — default `""`
- `estimatedCostUsd` Float — default `0`
- `createdAt` DateTime — default `now()`
- Indexes: `[userId, createdAt]`, `[userId, task, createdAt]` (daily quota backstop), `[task, createdAt]`, `[model, createdAt]`

#### AIFeedback
Lightweight user feedback on AI responses — the seed of an evaluation set.
- `id` String (cuid) — PK
- `userId` String — FK to User (cascade)
- `user` User — relation
- `messageId` String? — FK to AIMessage (set-null)
- `message` AIMessage? — relation
- `rating` AIFeedbackRating
- `category` String? — default `""` (e.g. `hallucination`, `wrong_language`, `unhelpful`)
- `comment` String? — default `""`
- `createdAt` DateTime — default `now()`
- Indexes: `[userId, createdAt]`, `[messageId]`

#### DailyCurrentAffairsNote
AI-generated daily current-affairs note (autonomous pipeline — `backend/ai/current-affairs.ts`, published by `GET /api/cron/daily-current-affairs`).
- `id` String (cuid) — PK
- `date` DateTime — **unique** (normalized to 00:00 UTC of the target day); idempotency key for the cron job
- `title` String — Bengali headline of the note
- `note` String — long-form Bangla body (markdown)
- `source` String — default `"agent"` — generation provenance (`"agent"` = Groq + Tavily pipeline)
- `status` NoteStatus — default `PUBLISHED`
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt
- Relations: `citations`, `mcqs`, `userNotes`
- Indexes: `[date, status]`

#### SourceCitation
A web source backing a fact in a `DailyCurrentAffairsNote`. Every `fact` in the note text carries a `[n]` marker that maps to one of these rows.
- `id` String (cuid) — PK
- `noteId` String — FK to DailyCurrentAffairsNote (cascade)
- `note` DailyCurrentAffairsNote — relation
- `index` Int — 1-based citation number used by `[n]` markers in the note
- `publisher` String — e.g. `The Daily Star`
- `articleTitle` String
- `sourceUrl` String
- `createdAt` DateTime — default `now()`
- Indexes: `[noteId, index]`

#### ExamMcq
A multiple-choice question accompanying a `DailyCurrentAffairsNote` (5–10 per note, exactly 4 options, one correct).
- `id` String (cuid) — PK
- `noteId` String — FK to DailyCurrentAffairsNote (cascade)
- `note` DailyCurrentAffairsNote — relation
- `question` String
- `options` Json — array of exactly 4 strings
- `correctOption` Int — 0–3 (index into `options`)
- `explanationEn` String — why the correct option is right
- `explanationBn` String — default `""` (Bangla explanation shown when the UI language is Bangla)
- `citationIndexes` Json — default `[]` — indexes of the SourceCitation rows that ground this MCQ
- `createdAt` DateTime — default `now()`
- Indexes: `[noteId]`

#### UserCustomizedNote
Per-user customization of a daily note (TipTap JSON editor content).
- `id` String (cuid) — PK
- `userId` String — FK to User (cascade)
- `user` User — relation (`User.currentAffairsNotes`)
- `noteId` String — FK to DailyCurrentAffairsNote (cascade)
- `note` DailyCurrentAffairsNote — relation
- `content` Json — TipTap JSON document (`{ type: "doc", content: [...] }`)
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt
- `@@unique([userId, noteId])` — one customization per user per note

#### VocabNote (Integrated Vocab note)
Per-user, per-word study note created from the integrated Vocab tab. Stored
server-side (not localStorage) so it follows the signed-in user across devices;
`POST`/`DELETE /api/vocab/notes` upsert/remove rows.
- `id` Int — PK (autoincrement)
- `userId` String — FK to User (cascade); relation `User.vocabNotes`
- `wordId` Int — FK to VocabWord (cascade); relation `VocabWord.notes`
- `note` String (`@db.Text`) — default `""`, trimmed and capped at 2000 chars by the route
- `createdAt` DateTime — default `now()`
- `updatedAt` DateTime — updatedAt (drives newest-first ordering in `GET /api/vocab/notes`)
- `@@unique([userId, wordId])` — at most one note per user per word (backing the upsert)
- `@@index([userId])` — fast lookup of a user's note set

### Adaptive Exam V2.0 models (ADR-075)

Additive, initially empty. Status/shape columns are `String` validated against the
unions in `backend/services/adaptive-exam/contracts.ts` — the app layer, not the DB,
is the single validation authority (same pattern as `VocabImportBatch.status`).
All snapshot tables are immutable in application code: a change creates a new row.

#### AdaptiveExamProfile
Versioned post-level profile snapshot seeded from the code registry.
- `id` String (cuid) — PK; `profileId` + `version` — `@@unique`, one snapshot per version
- `family`, `ecosystemCode`, `organization`, `recruitmentPost`, `stage`, `labelBn`, `labelEn`
- `subjects` Json — `SubjectAllocationSpec[]`; `scoring` Json — `ScoringPolicy` (authoritative at submit)
- `totalQuestions`, `totalMarks`, `durationMin` Int; `difficultyDistribution` Json (sums to 100)
- `languagePolicy` String; `historicalDataEligible` Boolean; `pyqPolicy`, `allowedOverrides`, `source` Json
- `verificationStatus` String — `draft|reviewed|approved|rejected`; only `approved` enables official simulation
- `effectiveFrom`/`effectiveTo` DateTime?; `revisionHistory`, `notes` Json
- `contentHash` String — SHA-256 of the canonical snapshot; `createdAt` DateTime
- Indexes: `[family, verificationStatus]`, `[ecosystemCode]`, `[contentHash]`

#### HistoricalImportBatch / HistoricalImportIssue
One ingestion run plus its preserved exceptions. `sourceRef`, `fileHash?`, `family`,
`status` (`PREVIEW|APPROVED|IMPORTED|ROLLED_BACK|REJECTED`), `actorId?`, `totals` Json,
`report` Json (`ImportReport`), `startedAt`/`finishedAt`/`createdAt`. Issues carry
`recordRef`, `stage`, `severity`, `reason`, `preservedRef` (pointer to untouched source text).
Indexes: batch `[status]`, `[family, createdAt]`, `[fileHash]`, `[actorId]`; issue `[batchId]`.

#### HistoricalQuestion
Verified historical corpus, deliberately separate from `Question` (no live rows are
written or overwritten). `claimedAnswer` (source assertion) and `verifiedAnswer`
(independent check) are distinct nullable columns; neither can silently replace the other.
- Identity: `family`, `organization`, `recruitmentPost`, `examinationName`, `examYear?`,
  `examDate?`, `stage`, `paperSet?`, `subjectId`, `subjectName`, `topicPath`, `subtopicPath?`
- Content: `questionText`, `originalSourceText` (@db.Text, verbatim), `normalizedText`
  (@db.Text, derived), `options` Json (exactly A–D), `originalLanguage`
- Answers: `claimedAnswer?`, `verifiedAnswer?`, `explanation?` (@db.Text), `verification`
  (`UNVERIFIED|SOURCE_CLAIMED|CROSS_CHECKED|HUMAN_VERIFIED|DISPUTED`), `explanationOrigin`
- `provenance` Json (file/page/url/date/batch), `classification` Json, `duplicateGroupId?`,
  `eligibleForPyq` Boolean, `importBatchId?` (SetNull), `contentHash`, timestamps
- Indexes: `[family, organization, recruitmentPost, examYear]`, `[subjectId, topicPath]`,
  `[verification, eligibleForPyq]`, `[duplicateGroupId]`, `[importBatchId]`, `[contentHash]`

Phase 05 read rule (ADR-076): preview batches write staging rows with
`importBatch.status = PREVIEW`. Every `HistoricalQuestionRepository` read path
filters on `importBatch.status = IMPORTED`, so preview rows are auditable but
invisible to selection and analytics. `contentHash` currently binds the
normalised question text + language (the duplicate fingerprint); the schema has
no separate fingerprint column, and this overload is documented in
`docs/adaptive-exam/05-HISTORICAL-INGESTION.md`.

#### HistoricalAnalyticsSnapshot
Content-hashed cached `HistoricalAnalyticsReport` + `coverage`. Frequencies are
observations with explicit `insufficientEvidence` / `gaps`, never predictions.
Indexes: `[profileId, createdAt]`, `[contentHash]`.

#### AdaptiveBlueprint
Immutable, hashed pre-paper plan pinning one `AdaptiveExamProfile` snapshot
(`profileSnapshotId`, `Restrict`). Carries `mode`, counts, `durationSec`, `scoring`,
`languageBySubject`, `allocations`, difficulty/source allocations, `candidateAdaptation`
(with `snapshotHash`), `duplicateExclusions`, `dataSufficiency`, `warnings`, `status`
(`draft|committed|superseded`), `contentHash`. Indexes: `[profileId, profileVersion]`,
`[status, createdAt]`, `[contentHash]`, `[profileSnapshotId]`.

#### AdaptivePaperSnapshot
Candidate-safe paper generated from a committed blueprint (`Restrict`).
`questions` Json holds `CandidatePaperQuestion[]` — **no correct option or
explanation column exists on this table by design**. `contentHash` binds the exact
ordered paper; `validation` is `PASS|PASS_WITH_WARNING|REPAIR_REQUIRED|REJECTED`.
Indexes: `[blueprintId]`, `[contentHash]`.

#### AdaptiveAnswerKey
Server-only key, one-to-one with a paper (`paperId @unique`, `Restrict`). `contentHash`
must equal the paper's; `entries` Json holds `SecureAnswerKeyEntry[]`. Reachable only
via `AnswerKeyStore.getForScoring()` / authorized `releaseForReview()`. Index: `[contentHash]`.

#### CandidatePerformanceSnapshot
Windowed, hashed `CandidateSnapshot` per `(userId, profileId, contentHash)`.
`sufficientEvidence: false` on a topic means thin data, never established weakness.
Indexes: unique `[userId, profileId, contentHash]`, `[userId, createdAt]`.

#### AdaptiveExamSession
Server-owned lifecycle: `expiresAt` (from the blueprint, never the client), `status`
(`ExamLifecycleStatus` union), `answers` Json keyed by position, `flags` Json,
`version` (optimistic concurrency), `idempotencyKey`, `legacyAttemptId Int?` (soft link
to `ExamAttempt.id`, no FK), timestamps. Unique `[userId, idempotencyKey]`;
indexes `[userId, status]`, `[userId, createdAt]`, `[paperId]`, `[blueprintId]`,
`[expiresAt]`, `[legacyAttemptId]`. FKs to paper/blueprint use `Restrict`.

#### AdaptiveScoreReport
One immutable `ScoreReport` + `PerformanceReport` per session (`attemptId @unique`,
`Restrict`), plus `paperId`, profile version, `scoring`, `score` Json, `report` Json,
`contentHash`, `candidateSnapshotHash?`. Indexes: `[profileId, createdAt]`, `[contentHash]`.

#### AdaptiveAuditEvent
Append-only decision trail: `name`, `occurredAt`, `requestId`, `correlationId?`,
`actorId?`, `entityType`, `entityId`, `metadata` Json (redacted at write time by
`sanitizeAdaptiveMetadata()` — never answers/explanations/secrets). Indexes:
`[entityType, entityId, occurredAt]`, `[name, occurredAt]`, `[requestId]`,
`[actorId, occurredAt]`.

## Migrations

Migrations are not used. The schema is pushed directly:

```bash
npm run db:push
```

## Retention (P2b)

Append-only tables are pruned by `scripts/prune-activity.ts` (dry-run by
default; `--apply` deletes). Run weekly via cron:

| Table | Window | Rationale |
|-------|--------|-----------|
| `Session` | expired rows | Login also prunes on write; catches abandoned rows |
| `LearningEvent` | > 180 days | Pure telemetry; derived state lives in mastery/progress rows |
| `AIUsage` | > 365 days | Quotas use the daily window; usage UI shows 14 days |

Never pruned: `QuestionAttempt` (lifetime accuracy/streaks and
`recomputeAndAward` derive from it), `FlashcardReview`, `ExamAttempt`.

## Seed

Seed data is loaded via:

```bash
npm run db:seed
```

Seed sources:
- `frontend/lib/data/index.ts` — archive categories, flash news, question bank categories.
- `frontend/lib/data/study.ts` — flashcards, mock tests, daily quizzes, badges, notifications, offline packs.
- `frontend/lib/data/ai.ts` — flash news (preferred), recommendations.
- `database/data/users.json` — user accounts (gitignored, optional).
- `database/data/bcs_syllabus/*.md` — syllabus documents.
- `database/data/ques/questions_database.txt` — raw flat question text for `scripts/seed-questions.ts`.
- `database/data/ques/<Subject>/<Node>/…/<file>.txt` — folder-structured questions; the folder path IS the taxonomy (each segment matched by NFC-normalised name).
- `database/data/bcs_syllabus/BCS_Question_Bank_Detailed_*.txt` — **canonical architecture tree** (the source of truth for the topic hierarchy). Regenerate the taxonomy with `npx tsx scripts/generate-taxonomy.ts` after editing it, then rename any `data/ques/` folders that moved. Its Bangla `ভাষা/` branch carries the grouped ADR-068 grammar tree (শব্দতত্ত্ব · ধ্বনিতত্ত্ব · বাক্যতত্ত্ব · অর্থতত্ত্ব_ও_শব্দভাণ্ডার · অন্যান্য_আলোচ্য_বিষয়) — restored 2026-10-25 (ADR-071); editing the `.txt` and regenerating is the supported way to change the shape, since regeneration round-trips byte-for-byte.
- `database/data/taxonomy.json` — parsed taxonomy tree driving subject/topic creation, round-robin flat-question distribution, and folder imports via `scripts/taxonomy.ts`.
- `database/data/Bank/Taxonomy/Bank_Grade9_Question_Bank_Detailed.txt` — **canonical Bank architecture tree** (6 subjects, root `Bank_Grade9_Question_Bank_Detailed`). Regenerate with `npx tsx scripts/generate-taxonomy.ts --ecosystem=bank` into `database/data/bb-taxonomy.json`. Subject display names are the architecture node names verbatim (`BB_SUBJECT_META` in `scripts/taxonomy.ts`); topic trees are built by `scripts/seed-bb-subjects.ts` straight from the JSON. Since 2026-10-12 the main `prisma db seed` flow calls `seedBbSubjects()` itself (before the Bangla-Lit/Shondhi/Samarthok importers that address Bank topic paths) — the standalone `npx tsx scripts/seed-bb-subjects.ts` remains for targeted rebuilds. The Bangla root in the canonical file is `01_বাংলা_ভাষা_ও_সাহিত্য` (BCS-canonical, ADR-070); `database/data/Bank/Taxonomy/Updated/Taxonomy.txt` is the frozen 2026-10-22 revision snapshot and still reads `01_Bangla_Language_and_Literature` there — superseded on that one line, never read by any script. Its Bangla `ভাষা/` branch carries the grouped ADR-068 grammar tree (শব্দতত্ত্ব · ধ্বনিতত্ত্ব · বাক্যতত্ত্ব · অর্থতত্ত্ব_ও_শব্দভাণ্ডার · অন্যান্য_আলোচ্য_বিষয়, 31 nodes), matching production and the paths `mapBankQuestionPath` emits — restored 2026-10-25 because `f4222c6` had regenerated both JSONs from the flat 13-leaf branch (ADR-071). The grouped branch is mirrored in all five architecture listings under `database/data/Bank/Taxonomy/` so no copy can re-flatten it; edit a `.txt`, then regenerate.

### Bank taxonomy (6 + 1 subjects)

The BANGLADESH_BANK ecosystem has 6 syllabus subjects from the Bank architecture tree plus 1 archive-only subject. Display names are exactly the taxonomy node names:

| # | nameBn (= architecture node) | nameEn |
|---|---|---|
| 1 | 01_বাংলা_ভাষা_ও_সাহিত্য | Bangla Language & Literature |
| 2 | 02_English_Language_and_Literature | English Language and Literature |
| 3 | 03_Mathematics | Mathematics |
| 4 | 04_Analytical_Skills | Analytical Skills |
| 5 | 05_ICT | ICT |
| 6 | 06_Financial_Knowledge *(display: `06_Financial & Banking Knowledge`)* | Financial & Banking Knowledge |
| — | সাধারণ জ্ঞান | General Knowledge *(archive-only: Subject row, no topic tree — import target for out-of-syllabus PYQs)* |

**Bank taxonomy revision 2026-10-22.** The Bank architecture tree was replaced by the revised tree in `database/data/Bank/Taxonomy/Updated/Taxonomy.txt` (mirrored into the canonical file above and regenerated into `database/data/bb-taxonomy.json`):

- the Bangla subject root became `01_Bangla_Language_and_Literature` (was `০১_বাংলা_ভাষা_ও_সাহিত্য`) — **superseded by ADR-070**: the exact-canonical taxonomy of 2026-10-23 converged both ecosystems on `01_বাংলা_ভাষা_ও_সাহিত্য`, and the latin spelling survives only as an input alias in `scripts/bank-taxonomy-mapping.ts`;
- the flat `ভাষা/` grammar leaves were regrouped into `শব্দতত্ত্ব` · `ধ্বনিতত্ত্ব` · `বাক্যতত্ত্ব` · `অর্থতত্ত্ব_ও_শব্দভাণ্ডার` · `অন্যান্য_আলোচ্য_বিষয়`;
- the Math `Part_06_Time_Work_and_Speed` group and the ICT `06_Database_and_Information_Systems` / `Digital_Bangladesh_…` topics are gone — their questions were folded onto the closest surviving node.

`scripts/migrate-bank-taxonomy.ts` applies the revision to live data (dry run by default, `--yes` to apply): it renames the Subject row (keeping its id), rebuilds the Topic tree from `bb-taxonomy.json`, re-points every Bank MCQ at a node of the new tree, prunes the removed topics and refreshes `questionCount`. **No MCQ is deleted** — the per-subject question count is asserted before and after, and every question keeps its row id (so bookmarks, attempts and progress survive). The path mapping lives in `scripts/bank-taxonomy-mapping.ts`.

**BCS ↔ Bank Bangla parity (the shared-pool rule).** The two ecosystems share ONE Bangla practice pool: the union in `backend/services/bangla-union.ts` pairs a leaf on one side with the leaf of the **same relative path** on the other side. Both Bangla trees must therefore use the same leaf names for the same content, or a topic silently loses (or duplicates) the other ecosystem's questions in the Practice tab. The revision therefore realigned the BCS tree as well:

- the BCS `ভাষা/` branch adopted the same grouped grammar leaves as the Bank (the BCS architecture file was updated to match, `database/data/taxonomy.json` regenerated);
- the Bank's literary-history sets (বাংলা_কথা-সাহিত্য · বাংলা_গদ্যের_উৎপত্তি_ও_বিকাশ · বাংলা_নাটক) got their own leaves again, mirroring the BCS tree;
- both architecture files are NFC-normalised, so a leaf name always matches byte-for-byte (a non-NFC Bengali `য়` in one tree used to orphan rows in the other).

`scripts/migrate-bangla-taxonomy-alignment.ts` applies that realignment to live data (dry run by default): it re-paths the BCS grammar rows (splitting the mixed `বাক্য` leaf by subtopic), re-paths the Bank's literary-history rows, rebuilds both topic trees, prunes the emptied legacy leaves, normalises non-NFC paths and refreshes `questionCount`. **No MCQ is deleted** — the per-subject question count is asserted before and after.

`tests/unit/backend/bangla-taxonomy-parity.test.ts` guards the rule: the two trees must expose the same grammar leaves and the same literary-history leaves.

**Superseded Bank subjects (consolidated 2026-09).** The pre-2026-09 Bank subject rows (`বাংলা ব্যাকরণ ও সাহিত্য`, `English Grammar & Literature`, `সাধারণ গণিত`, `আর্থিক ও ব্যাংকিং জ্ঞান`, `তথ্য ও যোগাযোগ প্রযুক্তি`, plus the earlier display-named `বাংলা ভাষা ও সাহিত্য` / `English Language and Literature` / `গণিত` / `আর্থিক জ্ঞান` duplicates) were consolidated by `scripts/migrate-bank-subjects.ts`: questions moved to the exact-name subjects (ICT rows also remapped to the new topic tree by path), byte-identical cross-subject duplicates dropped only when carrying zero user data (rows with bookmarks/attempts are moved, never deleted), and the emptied legacy subjects deleted. `সাধারণ জ্ঞান` stays as the archive subject.

**Financial-subject cleanup (2026-10-31).** Two legacy Financial rows (`আর্থিক ও ব্যাংকিং জ্ঞান`, `আর্থিক জ্ঞান`) were re-created by the older `import-financial-banking-*.ts` scripts after that consolidation. They each held the same 840 questions with no Topic tree — so the Practice picker counted them as 0 — and carried no bookmarks/attempts/progress. `scripts/cleanup-bank-financial-subjects.ts` removes them (guarded: any row with user data is skipped, never deleted) and renames the canonical subject's display label to `06_Financial & Banking Knowledge` while its topic paths stay rooted at `06_Financial_Knowledge`. The seed honours the label through `BB_SUBJECT_META.displayNameBn`, so re-seeding updates the same row instead of creating a duplicate.

The recursive Topic tree, leaf `topicId`/`path` tagging on questions, and per-topic aggregated `questionCount` are (re)built by `scripts/seed-questions.ts`, invoked by `npm run db:seed-questions` and as part of `npm run db:seed`.

**Architecture changes are migrations, not resets.** When a section is renamed or restructured, the seeder adopts question rows by content identity (same subject + question text): their `path`, `topicId`, and `sourceKey` are updated in place so bookmarks and attempts survive. Topic sections removed from the taxonomy are pruned after the sync; legacy duplicate rows can be collapsed with a text-dedupe pass keyed on `(subjectId, question)`.

## Indexes

Prisma automatically creates indexes ONLY for:
- Primary keys (`@id`).
- Unique constraints (`email`, `handle`, `[userId, questionId]`).

**Foreign-key scalar columns are NOT auto-indexed.** Every FK that participates
in a `onDelete: Cascade`/`SetNull` path or is queried directly carries an
explicit `@@index`. Current explicit indexes:

- `Subject.sortOrder`, `Topic.subjectId`, `Topic.[subjectId, parentId]`
- `Question.[subjectId, difficulty]`, `Question.[subjectId, topic, subtopic]`, `Question.[subjectId, path]`, `Question.topicId`
- `Flashcard.subjectId`, `Flashcard.nextReview`, `StudyTask.[dayId, userId]`, `StudyTask.userId`, `StudyPlanDay.date`
- `UserProgress.points` (rank range-scan)
- `Bookmark.questionId` (unique `[userId, questionId]` leads with userId)
- `QuestionAttempt.[userId, createdAt]`, `[userId, subjectId]`, `[userId, subjectName]`, `[userId, topic]`, `questionId`
- `MockTestResult.[userId, createdAt]`, `mockTestId`
- `FlashcardReview.[userId, flashcardId]`, `flashcardId`
- `DailyQuizParticipation.quizId`, `[userId, completedAt]`; `QuizQuestion.dailyQuizId`
- `FlashcardUserState.[userId, nextReview]`, `StudyTaskCompletion.userId`
- `AIConversation.[userId, updatedAt]`, `[userId, kind, updatedAt]`; `AIMessage.[conversationId, createdAt]`; `AIMemory.[userId, type]`; `AIUsage.[userId, createdAt]`, `[userId, task, createdAt]`, `[task, createdAt]`, `[model, createdAt]`; `AIFeedback.[userId, createdAt]`, `messageId`
- `AppNotification.[timestamp, id]`
- Adaptive V2 (ADR-075): `AdaptiveExamProfile.[family, verificationStatus]`, `[ecosystemCode]`, `[contentHash]`; `HistoricalImportBatch.[status]`, `[family, createdAt]`, `[fileHash]`, `[actorId]`; `HistoricalImportIssue.[batchId]`; `HistoricalQuestion.[family, organization, recruitmentPost, examYear]`, `[subjectId, topicPath]`, `[verification, eligibleForPyq]`, `[duplicateGroupId]`, `[importBatchId]`, `[contentHash]`; `HistoricalAnalyticsSnapshot.[profileId, createdAt]`, `[contentHash]`; `AdaptiveBlueprint.[profileId, profileVersion]`, `[status, createdAt]`, `[contentHash]`, `[profileSnapshotId]`; `AdaptivePaperSnapshot.[blueprintId]`, `[contentHash]`; `AdaptiveAnswerKey.[contentHash]`; `CandidatePerformanceSnapshot.[userId, createdAt]` (+ unique `[userId, profileId, contentHash]`); `AdaptiveExamSession.[userId, status]`, `[userId, createdAt]`, `[paperId]`, `[blueprintId]`, `[expiresAt]`, `[legacyAttemptId]` (+ unique `[userId, idempotencyKey]`); `AdaptiveScoreReport.[profileId, createdAt]`, `[contentHash]`; `AdaptiveAuditEvent.[entityType, entityId, occurredAt]`, `[name, occurredAt]`, `[requestId]`, `[actorId, occurredAt]`

Redundant indexes were removed in the launch audit: `User.email` / `User.handle`
(duplicated their unique constraints) and `DailyQuiz.date` / `Question.[subjectId, topic]`
(duplicated a unique constraint / a composite prefix).

## Generator

```prisma
generator client {
  provider = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}
```

### Adaptive Exam V2 additions

- `AdaptiveExamOrganization`, `AdaptiveExamPost`, `AdaptiveExamType`: normalized,
  extensible catalog (BCS, Bangladesh Bank and "Others" organizations).
- `AdaptiveQuestionExposure`: global exact/near/template fingerprints across all
  users, papers and verified history. Private papers are usable for internal
  duplicate checks but never exposed through the library.
- `AdaptiveMockPublication`: paper lifecycle `UPCOMING → PUBLISHED → ARCHIVED`,
  availability window and immutable content hash.
- `AdaptiveGenerationJob`: durable staged generation state with progress,
  retry count, failure detail and a `telemetry` rollup (providers, models,
  prompt versions, token counts, estimated cost and wall-clock duration) derived
  only from immutable paper provenance. A nullable server-only `checkpoint`
  JSON column holds resumable-generation progress (the selection plan, resolved
  question texts/options, verified answers and batch telemetry) while a paper is
  being generated. It is never mapped into the client-facing job response and is
  cleared on completion or terminal failure; the published paper remains the
  only durable source of question content.

New indexes: catalog `[family, active]`, `[organizationId]`, `[postId]`;
exposure `[fingerprint]`, `[exactHash]`, `[nearHash]`, `[templateHash]`, `[profileId]`;
publication `[status, availableFrom]`, `[paperId]`; job `[status, createdAt]`, `[idempotencyKey]`.

`AdaptiveQuestionExposure` rows contain only irreversible hashes and taxonomy
metadata — never question text. `AdaptiveMockPublication.contentHash` is copied
from the immutable paper and cannot change on a status update; upcoming rows
expose metadata only. `AdaptiveExamSession` uses the server-owned row id as the
candidate's `attemptId`, with a unique `(userId, idempotencyKey)` so re-sends and
crash recovery resolve to one submission. Verified answers live only in
`AdaptiveAnswerKey`; `HistoricalQuestion.claimedAnswer` is a source assertion and
`verifiedAnswer`/`eligibleForPyq` are written only by the independent
verification flow. Prisma adapters for all of these tables live in
`backend/services/adaptive-exam/prisma-*.ts`; domain modules depend on ports only.

Schema changes require `npm run db:push` (this project does not use migration
files). `npm run db:push` succeeded against the configured Neon database on
2026-11-28, including the `AdaptiveGenerationJob.telemetry` column; rerun it for
any other environment before using the adaptive APIs.
