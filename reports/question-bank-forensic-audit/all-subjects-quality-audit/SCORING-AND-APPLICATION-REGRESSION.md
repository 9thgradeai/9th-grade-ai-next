# Scoring and application regression review

Read-only trace of the complete question lifecycle. Every claim below cites a
file and line from the current checkout. No code was changed by this audit.

## 1. Import and storage

- Canonical gate: `scripts/qb-forensics/import-gate.ts` (`scanMca`) emits the
  fatal codes seen in `machine-scan-summary.json`. It is the shared validator
  used by import writers.
- `Question` fields relevant to grading:
  - `rawMath` bypasses display LaTeX normalization — `database/prisma/schema.prisma:420-427`.
  - `questionType`, `correctAnswers`, `statements`, `media` — `schema.prisma:428-436`; `correctAnswers` is authoritative when non-empty.
  - `active` soft eligibility flag — `schema.prisma:447-450`.
  - `auditStatus` is only a label (default `UNREVIEWED`) — `schema.prisma:451`.
- All 51,272 rows are `SINGLE_CHOICE`; no multi-select, statement-combination or
  scenario row exists in the live data.

**Finding:** stored `correctAnswers` arrays are empty for the audited rows, so
the single `correctAnswer` string is authoritative everywhere in practice.

## 2. Retrieval and selection

- `backend/services/content.ts:60` starts every question query with
  `{ active: true }`. Inactive rows are excluded from serving.
- `content.ts:318`, `content.ts:343`, `content.ts:377-378` likewise filter on
  `active: true` for custom exams, PYQ browsing and paper-linked questions.
- `auditStatus` is **never** used as a query filter. A `NEEDS_HUMAN_REVIEW`,
  `INVALID` or `UNREVIEWED` question is served identically to a
  `VERIFIED_VALID` one as long as `active = true`. This is a material candidate
  risk: 6,246 `NEEDS_HUMAN_REVIEW`, 1,311 `INVALID` and 8,387 `UNREVIEWED`
  rows are currently serveable.
- Bangla union behaviour — `content.ts:61-99`: when the requested subject name
  matches a Bangla subject, the subject condition spans both Bangla subject IDs
  (`601` BCS and `4958` Bangladesh Bank) and sibling leaf paths are merged.
  The ecosystem constraint is intentionally relaxed for that union. This can
  serve BCS Bangla questions in a Bangladesh Bank session and vice versa. It is
  a design choice, but it must be reflected in exam configuration; otherwise
  topic analytics appear to "leak" across ecosystems.
- Topic filtering: 6,710 rows have an empty `topic` field (`inventory-summary`
  derived stat), so topic-scoped selection and analytics under-count them.

## 3. Answer selection and grading

### Practice path (`backend/services/activity.ts`)

- `activity.ts:126-132` correctly defines the authoritative correct set as
  `correctAnswers` when non-empty, else `[correctAnswer]`.
- `activity.ts:138-143` performs all-or-nothing set equality after normalization.
- `activity.ts:190-201` grades with the normalized set and applies negative
  marking: Bangladesh Bank −0.25, otherwise −0.5.
- **Inconsistency:** `activity.ts:330` and `activity.ts:384`, `activity.ts:401`
  compare `a.selected.trim() === q?.correctAnswer.trim()` directly. These paths
  bypass `getCorrectSet`/`isSelectionCorrect`, so:
  - `correctAnswer` values such as `"d. 3"` or `"b. 2$\\sqrt{14}$ $cm^{2}$"`
    (seen in the triaged P0 sample) are compared against the *displayed* option
    text. If the UI sends the normalized option text, a semantically correct
    selection is scored wrong.
  - `correctAnswers` multi-answer sets are ignored on these paths.
- Display normalization vs raw grading: the UI may normalize LaTeX/Unicode for
  rendering while grading compares the raw DB string. This is the exact class
  of defect behind many `ANSWER_MISMATCH` findings.

### Exam submission (`backend/services/exam-submission.ts`)

- `exam-submission.ts:62-75` derives negative penalty from ecosystem codes.
- `exam-submission.ts:147-190` `gradeAnswers()` compares
  `userAnswer === right` using trimmed raw strings. `correctAnswers` is loaded
  at line 346 but **not used** in grading — a latent risk if any row ever gets
  a non-empty `correctAnswers` array.
- Unanswered handling is correct: `exam-submission.ts:164-165` marks empty
  selections `unanswered` with zero marks and excludes them from `attempted`.
- `exam-submission.ts:411-445` persists `QuestionAttempt` rows using the same
  raw string comparison, so a wrong display-vs-key mismatch also corrupts
  mistake analytics.
- Result totals: `exam-submission.ts:381-382` computes `negativeMarks` and
  `finalScore` from `wrong` and the derived penalty; these reconcile with the
  per-question `marks` values in `review`.

## 4. Negative marking configuration

| Path | Penalty |
|---|---|
| Practice (`activity.ts:198`) | Bank −0.25, BCS −0.5; client ecosystem can override derived value |
| Exam (`exam-submission.ts:362`) | Derived from loaded questions' ecosystem codes |
| PDF instructions (`backend/services/pdf/examExport.ts:105`) | Always "Wrong −0.5 (BCS standard)" |

**Finding:** a Bangladesh Bank PDF export tells the candidate −0.5 while the
server awards −0.25. This is a candidate-facing inconsistency independent of
the question bank content.

## 5. Option shuffling

Question fetch paths do not shuffle options at the data layer; the client may
reorder options for display. Because grading compares option **text** rather
than a stable option identifier, any client-side shuffle can change correctness
if the stored `correctAnswer` is a bare letter (936 `BARE_LETTER_ANSWER`
findings) or if display normalization alters the string.

**Requirement before release:** compare stable option IDs or indices, never
fragile display strings. This is the single highest-value application fix.

## 6. Analytics, mistakes, progress and history

- `QuestionAttempt` stores nullable `questionId`/`subjectId` and a free-text
  `selectedAnswer` (`schema.prisma:857-875`).
- Practice mistake paths (`activity.ts:330`, `384`, `401`) and exam attempt
  paths (`exam-submission.ts:418`, `445`, `546`) all use raw string equality.
- `content.ts:929` counts `active: true` questions for dashboards; attempt
  analytics do not join back to `Question.active`. Consequently attempts on
  questions later deactivated still appear in progress/history. That is
  intentional for historical integrity and must be preserved through repairs.

## 7. Transaction reliability

`exam-submission.ts` wraps mastery updates and the final
`tx.examAttempt.update()` (line 581) in an interactive Prisma transaction. On
the pooled Neon endpoint this intermittently fails with
`P2028: Transaction not found` under concurrent load. See
`E2E-ROOT-CAUSE-REPORT.md`. The service only recovers `P2002`/`P2034`, so the
candidate receives HTTP 500 even though idempotency keys prevent double
scoring.

## 8. Regression summary

| Area | Status | Severity |
|---|---|---|
| Active filtering | Correct | — |
| `auditStatus` runtime filtering | Absent | High |
| Bangla cross-ecosystem union | Intentional but unlabelled | Medium |
| Practice grading normalization | Correct on main path, inconsistent on secondary paths | High |
| Exam grading `correctAnswers` support | Loaded but ignored | Medium (latent) |
| Negative marking | Server correct; PDF wrong for Bank | High |
| Option shuffling / stable IDs | Text comparison is fragile | Critical |
| Unanswered handling | Correct | — |
| Attempt preservation | Correct; must remain unchanged by repairs | — |
| Exam submission transaction | Fails under load (P2028) | Critical |

Test artifacts covering these behaviours are listed in
`RECOMMENDED-RELEASE-PLAN.md`; no new source-code fix was applied in this phase.
