# Repairs applied — evidence-backed, per-item, reversible

Date: 2026-11-30. Authorization: the user explicitly authorized NFC canonical
composition, verified structural cleanup, and verified answer-key changes,
each with per-item evidence. No commit, push or deploy was authorized.

## 1. What was changed

| Repair class | Field-level changes | Questions touched | Evidence |
|---|---:|---:|---|
| NFC canonical composition | 491 | 438 | `UNICODE-AND-RENDERING-AUDIT.csv` (`originalIssue = NON_NFC`) + per-field canonical-equivalence assertion (`NFD(before) == NFD(after)`) |
| Verified answer-key change | 1 | 1 (Q32630) | `FACTUAL-SOURCE-VERIFICATION.csv` — 1971/2011/2019/2021 sources |
| Verified structural option repair | 1 | 1 (Q32636) | `FACTUAL-SOURCE-VERIFICATION.csv` — DU Journal of Linguistics, Daily Star, Dhaka Tribune |
| **Total** | **493** | **440** | `REPAIR-DRY-RUN.json`, `REPAIR-APPLY-LOG.jsonl` |

The 491 NFC changes are grouped per question: 83 `question`, 367 `options`
arrays (covering 1,437 individual option fields), 34 `explanation`, 7
`correctAnswer`. Every NFC change was checked for canonical equivalence before
writing; a non-equivalent change would have aborted the run.

### The two verified items

- **Q32630** — `correctAnswer` changed from
  `c. Manoranjan Dhar (ও d. M. Mansur Ali)` to `c. Manoranjan Dhar`.
  Independent sources list Manoranjan Dhar on the All-Party Advisory Council;
  M. Mansur Ali was a cabinet minister, not a council member. The old key
  falsely admitted a second option. The AI's proposed answer (M. Mansur Ali)
  was rejected.
- **Q32636** — option 0 changed from `Kuki` to `দেশোয়ালি`.
  Sources identify Deshwali as the common tea-workers' language; Kuki is not
  documented among the tea-garden languages. The stored key `দেশোয়ালি` had no
  matching option, making the item unanswerable. The AI's proposed answer
  (Kuki) was rejected. The explanation was left untouched: it is already
  evidence-backed and rewriting it was not authorized.

## 2. What was deliberately NOT changed

No soft deactivations, no deletions, no explanation rewrites, no bulk answer
changes from AI output, no `auditStatus` rewriting, no question IDs, no
provenance fields, no exam year, no language/subject/topic, and no attempt or
score records.

## 3. Reversibility

- `inventory-full.json` (root evidence directory) remains the frozen
  **pre-repair baseline**: all 51,272 `Question` rows with every field. It is
  110 MB, above GitHub's 100 MB per-file limit, so the repository carries the
  deterministic gzip copy `inventory-full.json.gz` (~8.6 MB); the raw file is
  gitignored but remains on disk and decompresses byte-identically.
- `REPAIR-APPLY-LOG.jsonl` is append-only and records the exact old and new
  value of every field, the evidence string, the repair class and a timestamp
  for each of the 440 questions.
- A fresh post-repair inventory and deterministic scan live under
  `post-repair/`; they were generated from the database **after** the writes.
- `pg_dump` backup was attempted but failed because the server is PostgreSQL
  18.7 while the installed `pg_dump` is 16.14. The 0-byte dump was not used as
  evidence. Neon WAL/PITR and the two artifacts above are the recovery path.

## 4. Post-repair verification

| Check | Result |
|---|---|
| `Question` row count | 51,272 (unchanged) |
| Active / inactive | 49,832 / 1,440 (unchanged) |
| `QuestionAttempt` rows | 2,266 (unchanged); 1,875 linked to a question (unchanged) |
| Questions differing pre → post | exactly 440, identical to the apply-log ID set |
| Attempt totals per question | identical pre → post |
| Gate `REJECT` | 1,530 → 1,528 (the two repaired fatal findings cleared) |
| Rows with gate findings | 2,153 → 1,808 (NFC findings cleared) |
| Evidence-integrity tests | 27 passed (`tests/all-subjects-audit-evidence.test.ts`) |

The root-level finding CSVs and `REPAIR-MANIFEST.csv` are frozen **pre-repair**
snapshots; their `repairApplied = NO` values describe that snapshot truthfully.
The post-repair copies under `post-repair/` describe the current database. This
separation prevents retroactively rewriting historical evidence.

## 5. Verification status of repaired items

| Question | Status after repair |
|---|---|
| Q32630 | `VERIFIED_BY_AUTHORITATIVE_SOURCE`, repair applied |
| Q32636 | `VERIFIED_BY_AUTHORITATIVE_SOURCE`, repair applied |
| 438 NFC-only questions | deterministic canonicalisation applied; **not** academic verification — disposition remains `UNVERIFIED` |

Canonical NFC composition changes rendering bytes, not meaning. They do not
turn a question into an independently verified fact.
