# Repair history

## 1. Safety setup (before any write)

| Time (UTC) | Action | Evidence |
|---|---|---|
| — | Full logical backup | `backup/pre-audit-full-db.dump`; SHA-256 `e6a7693d83d5f33a2aa121eacf2c2e3e17ad0e079bccfb7190f9ae15e36a0f8d`; `pg_restore --list` succeeded with PostgreSQL 18 client |
| 2026-11-29T18:36:45Z | Immutable baseline exported | `baseline/questions.jsonl`; SHA-256 `7b2b8048a5792a520a4218550d8173e6db4104f4eacb926af688c895f93bc5c0`; 11,750 rows; `baseline/manifest.json` |
| — | Baseline rollback generated | `baseline/rollback.sql` |
| — | Schema fields added | `Question.active` and `Question.auditStatus`, documented in `docs/DATABASE.md` |

The backup used the PostgreSQL 18 client because the default `pg_dump` 16 could not read the server 18.7 format.

## 2. Audit and proposal (read-only)

| Time (UTC) | Action | Evidence |
|---|---|---|
| — | Deterministic audit of all 11,750 rows | `machine-audit/summary.json` |
| — | 40 semantic-review chunks created | `semantic-review/chunks/sem-001..040.txt` |
| — | Sparse semantic findings consumed | `semantic-review/results/sem-001..040.jsonl` |
| — | Per-ID complete coverage materialized | `semantic-review/complete-results/`; `complete-results-manifest.json` |
| 2026-11-29T18:54:44Z | Aggregate verification | `ledger/aggregate-summary.json`: baseline SHA matches, 40/40 chunks `OK`, 0 missing/outside IDs |
| — | Ledger generated | `ledger/audit-ledger.jsonl` and `audit-ledger.csv`; 1,550 unresolved |

No questions, answers, topics, or statuses were written during this phase.

## 3. Dry-run and drift disclosure

Commands use the application's Neon `DATABASE_URL`:

```sh
set -a; . ./.env.local; set +a
npx tsx scripts/english-audit/repair.ts dry-run
```

The original pre-write dry-run was recorded in the session as `driftCount: 0`. Its summary file was subsequently overwritten when `dry-run` was re-run to plan the resume after the interrupted apply.

The surviving on-disk file, `repairs/dry-run-summary.json` (generated 2026-11-29T19:09:22Z), reports:

```json
{
  "currentRowCount": 11750,
  "driftCount": 209,
  "changedRows": 10150
}
```

This is **not unexplained external drift**:

- All 209 drift IDs fall inside the first 1,600 entries of `repairs/apply-log.jsonl` order.
- Drift fields are only `topic` and/or `correctAnswer`.
- The 1,600-row subset is exactly `11,750 - 10,150`, matching the interrupted first apply and the resume size.
- The full rollback had already been generated from the pre-write database state.

The overwritten pre-write dry-run summary has no immutable copy in the report tree. This limitation is disclosed here rather than presenting the surviving post-interruption file as the original pre-flight check.

## 4. Apply, interruption, resume

```sh
set -a; . ./.env.local; set +a
npx tsx scripts/english-audit/repair.ts apply     # interrupted after ~1,600 rows
npx tsx scripts/english-audit/repair.ts resume    # completed 10,150 remaining rows
npx tsx scripts/english-audit/repair.ts verify    # independent reconciliation
```

| Artifact | Meaning |
|---|---|
| `repairs/rollback.sql` | Full rollback, `BEGIN; -- 11750 rows`, generated before the first write |
| `repairs/apply-log.jsonl` | Full planned change set (11,750 entries); **not** a record of the actually committed subset |
| `repairs/resume-log.jsonl` | 10,150 changes replayed after the interruption |
| `repairs/resume-summary.json` | `appliedRows: 10150`, 21 batches of 500 |
| `repairs/resume-rollback.sql` | `BEGIN; -- 10150 rows`, restores only the resumed chunk |

Writes were bounded to 500-row transactions with a 120-second timeout. `updatedAt` was intentionally not changed, so rollback restores exact pre-repair mutable values without fabricating a new modification time.

## 5. Independent verification

`post-repair/verification.json` (2026-11-29T19:13:30Z):

```json
{
  "expectedRows": 11750,
  "actualRows": 11750,
  "canonicalMatchesLedger": true,
  "fieldDiffs": {},
  "relationDiffs": [],
  "ok": true
}
```

Related-table counts were identical before and after the repair at that moment:

| Table | Rows at repair completion |
|---|---:|
| `QuestionAttempt` | 2,237 |
| `UserQuestionProgress` | 1,397 |
| `Bookmark` | 0 |
| `ExamAttempt` | 141 |
| `MockTestResult` | 147 |
| `LearningEvent` | 3 |

These are repair-time counts, not current counts: later E2E runs legitimately created new users and attempts.

## 6. What changed and what did not

Changed, only for the 11,750 target rows:

- `topic`
- `question`
- `options`
- `correctAnswer`
- `explanation`
- `active`
- `auditStatus`

Not changed:

- `id`, `ecosystemId`, `subjectId`, `topicId`, `path`, `subtopic`, `rawMath`, `questionType`, `correctAnswers`, `statements`, `media`, `difficulty`, `year`, `sourceExam`, `bcsTerm`, `examId`, `paperId`, `questionNumber`, `sourceKey`
- `createdAt`, `updatedAt`
- Any row in a related table
- Any row outside subjects 602 and 4959

No `DELETE` was issued. The 1,065 unusable rows were set to `active = false`.
