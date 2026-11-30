# AI triage completion report

## 1. Pipeline implementation

`scripts/all-subjects-audit/triage.ts` implements the resumable second-opinion
pipeline required by the master prompt. Features:

| Requirement | Implementation |
|---|---|
| Subject-specific prompts | `SUBJECT_GUIDANCE` map for all 17 subject IDs |
| Configurable small batches | `TRIAGE_BATCH_SIZE` (default 8) |
| Configurable concurrency | `TRIAGE_CONCURRENCY` (default 2) |
| Persistent checkpoints | One `.jsonl` file per batch; completed IDs are re-scanned on every start |
| Exponential backoff + jitter | `jitter(1000 * 2 ** attempt)`, max `TRIAGE_MAX_RETRIES` (default 6) |
| HTTP 429 handling | Honours full `Retry-After` (capped at 300 s) without consuming a retry attempt; hard cap of 12 pauses |
| Request timeout | `TRIAGE_TIMEOUT_MS` (default 45 s) via `AbortController` |
| 5xx handling | Backoff and retry |
| Persistent failure queue | `ai-triage/AI-TRIAGE-FAILURE-QUEUE.csv` (queue, batch, IDs, error, attempts, timestamp) |
| Idempotence | Completed question IDs are excluded from subsequent runs; new batch numbers are derived from the highest existing file, never from a stale counter |
| Structured JSON validation | Exact one result per input ID; duplicate/unexpected IDs rejected; field types checked |
| Model/version tracking | Every result records `model`, `promptVersion = all-subjects-v1.0.0`, `checkedAt` |
| Evidence capture | Each result keeps `reason` and optional `evidence` fields |
| High-risk disagreement flag | `highRiskDisagreement = true` when confidence ≥ 0.8 or a CRITICAL finding is present |
| Queue control | `TRIAGE_QUEUE = P0 | P1 | P2 | all` |

Typecheck: passed. The script never writes to the database.

## 2. Prior coverage reconciled

| Scope | Rows | Evidence |
|---|---:|---|
| Prior English audit | 11,750 | `english-question-bank-audit/semantic-review/complete-results-manifest.json`: 40/40 chunks, 11,750 IDs, 0 missing, 0 duplicates |
| Prior non-English audit | 492 | `question-bank-forensic-audit/semantic-review/results/` — 320 agree, 94 disagree, 78 uncertain; 30,643 unchecked |
| All-subjects P0 queue | 1,345 selected | Deterministic CRITICAL/HIGH findings |

The 30,643 unchecked rows from the prior non-English scope remain unchecked by
AI in that scope; this new pipeline supersedes it but has not yet reached full
coverage.

## 3. Current P0 run state (checkpointed, resumed)

Configuration used for the resume:
`TRIAGE_QUEUE=P0 TRIAGE_BATCH_SIZE=4 TRIAGE_CONCURRENCY=4
TRIAGE_MAX_RETRIES=6 TRIAGE_TIMEOUT_MS=60000`, model `openai/gpt-oss-20b`,
prompt version `all-subjects-v1.0.0`. Earlier batches used size 8.

| Metric | Value at last verified checkpoint |
|---|---:|
| P0 queue rows selected | 1,345 |
| Completed batch files | 22 |
| Rows with structured results | 164 |
| AGREES | 100 |
| DISAGREES | 50 |
| UNCERTAIN | 14 |
| High-risk disagreements | 50 |
| Failed batches (persisted in failure queue) | 8 |
| Defect signals | FACTUAL_CONCERN 8, MISSING_INFO 6, AMBIGUOUS 1, INVALID_QUESTION 1 |

**Status: PAUSED AT A VALID CHECKPOINT — not complete.** The initial run
stopped after API stalls. The resume added 12 more verified results, then the
external provider quota was exhausted: Groq returned HTTP 429 with
`Limit 200000, Used 199970` tokens per day for `openai/gpt-oss-20b`
(see `ai-triage/RATE-LIMIT-NOTE.md`). The pipeline now honours the full
`Retry-After` without consuming retries, but no further API calls were made
after the quota probe. The run was deliberately stopped at the last clean
checkpoint; all 22 result files parse successfully.

Resume manually at any time with:

```bash
set -a && source .env.local && set +a
TRIAGE_QUEUE=P0 TRIAGE_BATCH_SIZE=4 TRIAGE_CONCURRENCY=4 \
  TRIAGE_MAX_RETRIES=6 TRIAGE_TIMEOUT_MS=60000 \
  npx tsx scripts/all-subjects-audit/triage.ts
```

Then process P1/P2 with `TRIAGE_QUEUE=P1` and `TRIAGE_QUEUE=all`. Because the
pipeline is idempotent, re-running never duplicates or rewrites completed IDs.

## 4. Why AI results are not verification

- 50/164 (30%) P0 rows are AI `DISAGREES`. Many are display-string artefacts
  (e.g. a stored answer with an option-label prefix versus a rendered option).
- Both disagreements independently checked against authoritative sources
  (`FACTUAL-SOURCE-VERIFICATION.csv`, questions 32630 and 32636) turned out to
  be **AI errors** or to reveal a different defect class than the AI proposed.
- The two subsequent repairs used those authoritative sources, not AI output.
- Therefore every remaining `DISAGREES` result is routed to
  `HUMAN_REVIEW_REQUIRED`; no answer key may be changed from AI output alone.
- Triage reads the frozen pre-repair inventory snapshot, so its evidence is
  not retroactively altered by the 440 later repairs.

## 5. Honest coverage statement

| Layer | Rows | Status |
|---|---:|---|
| Full inventory + deterministic disposition | 51,272 | Complete |
| Prior English AI triage | 11,750 | Complete (`AI_TRIAGED`) |
| Prior non-English AI triage | 492 | Complete (`AI_TRIAGED`); 30,643 unchecked in that scope |
| All-subjects P0 AI triage | 164 of 1,345 | **Paused at clean checkpoint (quota)** |
| All-subjects P1/P2 AI triage | 0 | Not started |
| Authoritative-source verification | 2 | `VERIFIED_BY_AUTHORITATIVE_SOURCE`, repairs applied |
| Independent human academic verification | 0 | Not performed |
| Distinct rows with any AI second opinion | 12,358 | Overlap with prior scopes: 47 English + 1 non-English |
| Rows with no AI second opinion | 38,914 | `UNVERIFIED` beyond deterministic disposition |

The audit does **not** claim complete AI triage coverage while 1,181 P0 rows
and all P1/P2 rows remain unchecked. Checkpoint files and the failure queue
preserve exact progress for resumption once provider quota is available.
