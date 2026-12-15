# User Dashboard — Component & UX Inventory

Canonical reference for the authenticated dashboard (`/dashboard`): shell,
navigation, all 20 tabs (19 always-on + feature-flagged Adaptive Exam), reusable cards, state, and design tokens. Labels are
quoted literally from source (Bengali/English bilingual via `t(lang, …)`).

Related docs: `DESIGN-SYSTEM.md` (tokens/primitives), `API.md` (endpoints),
`ARCHITECTURE.md` (data flow), `AI-SYSTEM.md` (AI surfaces).

## Architecture

- **Route**: `app/dashboard/page.tsx` — code-split tab router. Only the active
  tab's chunk loads (`TabChunkLoading` skeleton + `LoadingShell`), animated
  transitions, `?tab=` URL sync.
- **Shell**: `app/dashboard/layout.tsx` — `EmailVerificationGate`, theme
  provider, skip-link, desktop `SideNav` (≥1024px), mobile drawer dialog,
  fixed header, scrollable `main#dashboard-content` (`max-w-1360px`),
  `BottomNav`, plus globally mounted `VoiceAITutor`, `PracticeDrillOverlay`,
  `CommandBar`.
- **Tabs** (`frontend/lib/data/index.ts`): `home`, `practice`, `question-bank`,
  `mistakes`, `progress`, `flashcards`, `study-planner`, `exam-history`,
  `real-exam`, `adaptive-exam`, `vocab`, `current-affairs`, `settings`, plus the
  **AI Workspace** group: `ai-solver`, `ai-mock`, `advisor`, `evaluator`,
  `voice-interview`, `student-model`, `usage`. All 20 are code-split
  (`ssr: false`) and reachable via SideNav groups, the mobile More sheet,
  `?tab=` deep-links and ⌘K. `adaptive-exam` is hidden from nav/quick actions
  when `NEXT_PUBLIC_ADAPTIVE_EXAM_V2=false`; the API seam does not depend on the flag.
  `?tab=real-exam&paper=<id>` opens a specific paper (command palette).
  `?tab=practice&mode=quick|mock|custom` selects the practice mode;
  `?tab=question-bank&view=bookmarks` lands on saved questions.
- **Icons**: single Phosphor system (`frontend/lib/exam-ui.ts` → `TAB_ICONS`).
  Difficulty: সহজ / মাঝারি / কঠিন.
- **Store** (`frontend/lib/store-ctx/dashboard.tsx`, persisted
  `9th_grade_ai_store_v2`): `activeTab`, `questionBankFilters`,
  `examContext` (practice-scope only — feeds practice/mock/custom exam builds;
  switching clears cross-tab intents and invalidates the read cache),
  `practiceIntent {subject, mode}`, `mistakeIntent {subject, status}`.
  Tab switches consume intents by default (`setActiveTab(tab, { keepIntent })`
  for URL handoffs); cross-tab `storage` events re-hydrate instead of
  diverging. Metrics are never stored — always server-fetched per tab.
- **Exam persistence** (`frontend/lib/exam-persist.ts`, single seam): one
  validated snapshot per mode (`quick`/`mock`/`custom`/`adaptive`), versioned
  writes, corrupt payloads dropped, starting one mode cross-clears the others.
  Adaptive additionally stores a pending submit payload and joins concurrent
  clicks before clearing it on an authoritative result.
- **Keyboard**: `1–9/0` jump tabs (suppressed in inputs/dialogs); `⌘K/Ctrl+K`
  toggles the command palette; Home adds `P/M/W/A/F/Q/L/R`.

## Navigation

### SideNav — `frontend/components/dashboard/SideNav.tsx`

Collapsible 272px ↔ 76px icon rail (persisted). Brand (`9Th-Grade AI` /
`বিসিএস • ব্যাংক • চাকরি`) → `ExamSwitcher` → grouped nav —
**Primary**: Home, Practice, Question Bank, Mistakes, Progress;
**Study**: Planner, Flashcards, Exam History, Real Exam;
**Assess**: Adaptive Exam (flag-gated);
**Account**: Settings (each English + Bengali, `aria-current="page"`, active
indicator) → collapse toggle → user card (avatar, name, @handle, presence
dot) + Log out.

### BottomNav — `frontend/components/dashboard/BottomNav.tsx`

Mobile bar: হোম, প্র্যাকটিস, ব্যাংক, ভুল, প্রোগ্রেস + আরও sheet
(`সকল সুবিধা` grid, `বন্ধ করুন`, logout).

### CommandBar — `frontend/components/dashboard/CommandBar.tsx`

Global command center: 7 **quick actions** (Start Practice, Mock Test,
Review Mistakes, Flashcards, Question Bank, Planner, Ask AI Tutor) →
**Go to** (all available tabs, bilingual + number hints) → **Your mistakes** +
**Exam papers** (live debounced search over real `/api/mistakes` and
`/api/exam-papers`, 2+ chars; paper results deep-link to the exact paper) →
**Ask AI** inline (⇧↵, stable ref guard) → footer hints. Valid `combobox`/
`listbox` ARIA (options are the buttons themselves), loading
(`Searching your content…`), error and empty (`No matches found`) states.

### ExamSwitcher — `frontend/components/dashboard/ExamSwitcher.tsx`

Practice-scope picker fed by real `/api/question-bank/exams`
(falls back to the user's saved target offline; `সব পরীক্ষা` default).
Labelled "Practice scope" — it does not filter Home/Progress/Bank tabs.
Full + compact rail modes; `Escape`/outside-click/arrow-key nav with
`aria-activedescendant`; switching invalidates the read cache.

### NotificationCenter / LogoutButton / StreakHeatmap

Bell with unread badge → Alerts/Badges tabs, click-to-mark-read, relative
Bengali timestamps. One-line sign-out (ghost/solid, pending guard). 7-day
activity dots (`role="img"`, Bengali day labels).

## Tabs

### Home — `HomeTab.tsx`

Greeting header (exam target, unified `StreakEngine` strip: streak + 7-day
heat + freeze shield + Lv/XP progress, exam countdown with Final Sprint /
Focused / Steady phase) → **Today's Mission** hero with the AI brief
(`HomeHero` bare) as its narrative header — one mission voice → revision
strip (flashcards due) → ambient-ranked regions (Performance + Today's
Plan grid, Recommended Actions, Preparation Pulse reorder by live signals;
mission stays pinned) → **Continue Learning** → **SpotlightQuiz** →
collapsed recent-mocks accordion (`aria-expanded`, no nested buttons) →
**AI Study Coach** (inline on first view each ISO week, state disclosure;
calm card, `AISourceFooter` provenance). Staged scopes
pulse → tasks+analytics merge into the zero baseline; `visibilitychange`
revalidates long-open tabs; number-key shortcuts ignore
inputs/selects/content-editables. Pulse scope omits `overall.rank`
(nothing on Home reads it; rank lives in the full scope + leaderboard).

### Practice — `PracticeTab.tsx`

Mode switch `[CUSTOM EXAM] [MOCK_TEST] [QUICK_PRACTICE]`. Custom exam
builder (subject/topic picker, count + duration steppers, live summary,
confirm modal with `+১/−০.৫/০` scoring) → timed exam (palette, sticky timer,
unanswered-confirm) → results with negative-marking breakdown and
per-question review. Mock = same engine one-question-at-a-time. Quick =
instant drill (30s timer, resumable session). Embeds: `CustomExamTab`,
`MockTestTab`, `ScrollPractice`, `QuestionDrill`, `DailyQuizWidget`,
`SubjectTopicSelect`/`TopicTreePicker`.

### Question Bank — `QuestionBankTab.tsx`

Simplified zone layout, mobile-first and fluid from 320px up:

1. **Header card** — `h1` + বিষয়/পরীক্ষা browse segmented control + 44px
   search with `<mark>` highlights, a 44px clear button, and an `aria-live`
   result count (`N ফলাফল`).
2. **Category strip** — horizontally scrollable chip row (`overflow-x-auto`,
   scrollbar hidden, keyboard-reachable `role="group"`).
3. **Control row** — `সব প্রশ্ন` / `সংরক্ষিত (n)` view segmented control, a
   `ফিল্টার` toggle with an active-count badge, a `প্র্যাকটিস (n)` launcher, and
   a `সব উত্তর ও ব্যাখ্যা` toggle (bulk answer key for the *current* list).
4. **Filters** — collapsible panel (PYQ year, sources, BCS terms) with groups
   and clear-all; collapses to applied-filter chips when closed.
5. **Answer key** — when toggled, `QuestionAnswerKey` lists every currently
   displayed question with its correct answer and explanation. Study-only:
   it never submits an attempt or changes progress.
6. **List** — accordion question cards (one open at a time; `aria-expanded` /
   `aria-controls`; option letters ক/খ/গ/ঘ, correct option highlighted,
   "সঠিক উত্তর" + explanation blocks, 44px bookmark button outside the expand
   hit target) → `আরও দেখুন` pagination (50 per page).

Saved view (deep-linked from `?view=bookmarks` via the `__saved__` sentinel)
loads only bookmarked questions; load failures render an error + retry state.
Practice runs an inline `ScrollPractice` drill over the current filtered set.
`ScrollPractice` accepts **any** subset of answers — including zero — so the
submit button is never gated on answering every question; after submission it
reveals correct answers and explanations for all questions, marking unanswered
ones as "উত্তর দেওয়া হয়নি" rather than wrong.

Exam mode → `ExamLibraryView` (Category → Exam → Paper hierarchy, progressive
rendering, paper stats, provenance badge, Practice button, and the same bulk
answer-key toggle scoped to the selected paper).

### Mistakes — `WrongAnswerNotebookTab.tsx`

4 stat tiles → Practice CTA (`N questions need attention` / `All caught
up!`) → Mistakes-by-Subject bars → collapsible Filters (Status, 9 Bengali
error types, 6 sorts) → mistake cards (mastery + error pills, Wrong N×,
mastery bar, expandable options/explanation) → pagination → mistake-exam
builder (subject × count × focus) → drill → result screen.

### Progress — `ProgressTab.tsx`

Profile header → 9-KPI overview + mastery-distribution bar → Performance
Trend + **Exam Readiness /100** (formula shown, "not a prediction"
disclaimer) → Weak topics (≥3 attempts, Practice buttons) → Subject Mastery
matrix with topic drilldown → Mistake Recovery funnel → Leaderboard with
your rank → inline topic drills.

### Flashcards — `FlashcardsTab.tsx`

Deck grid (due/total) + review-all-due → flip-card session (hint, prev/next,
reset) → Again/Hard/Good/Easy SM-2 ratings persisted server-side.

### Planner — `StudyPlannerTab.tsx`

Day pills → focus chips → checkable tasks (optimistic toggle) → progress +
studied-minutes → `DAY COMPLETE!` state → study tip.

### Exam History — `ExamHistoryTab.tsx`

Stat tiles → type/sort filters → Upcoming exams (countdowns, official-notice
links) → expandable result rows.

### Real Exam — `RealExamTab.tsx`

Official paper browser → custom paper builder → preview with export options
→ PDF download (`real-exam-{id}-….pdf`, max 200 Qs) → offline timed attempt
with self-check scoring. The former adaptive panel was removed; a CTA links to
`/dashboard/adaptive-exam` when the V2 flag is enabled.

### Adaptive Exam — `AdaptiveExamTab.tsx` (flag-gated)

Selection: family → organization → post → type → versioned profile (BCS General/
Special, Bank AD/SO/Officer General/ICT/Cash/Assistant Manager, extensible
"Others") → configure subjects/chapters/topics/subtopics, count, duration,
language, source mix and adaptation → blueprint preview (marks, coverage,
warnings, provisional-status disclosure) → durable generation job with real
stage/progress state → server-authoritative runner using `expiresAt`, autosave,
flag-for-review and crash-safe submit → immutable report → post-submit answer
key → library (published papers, upcoming metadata-only, archived). The client
persists a pending submit before the network call and reconciles through
`submission-status` after refresh/timeout; no candidate response contains a
correct option. Unverified PYQ claims and provisional marks are labelled as
such; weak-topic adaptation distinguishes insufficient evidence from weakness.

### Settings — `SettingsTab.tsx`

Profile (inline name edit) → Security (password change, revoke all) →
Preferences (theme, notifications) → Session & data (JSON export, clear
local) → Danger zone (logout, delete + confirm) → About (v0.4.0, MIT).

## Reusable command-center cards

`frontend/components/dashboard/command-center/`: `TodayMission`,
`PreparationPulse` (4 KPI deltas), `PerformanceCard` (SVG trend),
`TodayPlanCard`, `ContinueLearning`, `RecommendedActions`,
`ProgressOverview` (9 KPIs + mastery bar), `SubjectMastery` /
`SubjectMasteryMatrix`, `MistakeRecoveryCard` (Unmastered→Mastered funnel),
`ReadinessIndicatorCard`, `FocusAreasCard`, `StreakEngine` (streak + heat +
freeze + Lv/XP), `EmptyState` shell, `QuickActions` dock
(`P/M/W/A/L/Q/F/K` hotkeys + due badges). Dead cards removed in Sprint 5
(`PreparationScoreCard`, `ExamCountdownCard`, `AITutorCard`,
`AIRecommendationCard` — unmounted, superseded by `StreakEngine` +
`TodayMission`). AI overlays in `ai/`:
`HomeCoach`, `PracticeDrillOverlay` (global `ai:start-practice` modal),
`AgentBlocks`.

## States & data integrity

Every tab ships skeleton/loading, empty (e.g. `No mock tests yet` + Start
CTA), and error (`Try again`) states. All metrics derive from existing
backend endpoints — zero fabricated statistics; empty backends render honest
empty states.
