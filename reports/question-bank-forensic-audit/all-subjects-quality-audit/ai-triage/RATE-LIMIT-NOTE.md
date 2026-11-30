# Groq rate-limit blocker (P0 resume)

Observed 2026-11-30 while resuming the frozen P0 triage checkpoint.

The configured provider/model is Groq `openai/gpt-oss-20b`. A direct probe of
`https://api.groq.com/openai/v1/chat/completions` returned:

> Rate limit reached for model `openai/gpt-oss-20b` ... service tier
> `on_demand` on tokens per day (TPD): Limit 200000, Used 199933, Requested
> 280. Please try again in 1m32.

This explains the stalls and `Error: undefined` (aborted request) entries in
`AI-TRIAGE-FAILURE-QUEUE.csv` after the initial 18-batch run. It is an external
quota limit, not a defect in the checkpoint data.

Pipeline changes made in response:

- `TRIAGE_TIMEOUT_MS` is configurable (default 45 s).
- HTTP 429 now honours the full `Retry-After` (capped at 300 s) and does **not**
  consume a retry attempt, with a hard cap of 12 pauses.
- Failed batch numbering is derived from the highest existing result file, so
  a resume can never overwrite an existing successful batch file.
- `completedRows` / `totalSelectedRows` in the checkpoint are recomputed from
  the evidence on disk, not copied from a stale counter.

Effective configuration for the resume:
`TRIAGE_QUEUE=P0 TRIAGE_BATCH_SIZE=4 TRIAGE_CONCURRENCY=4
TRIAGE_MAX_RETRIES=6 TRIAGE_TIMEOUT_MS=60000`.

Final observed state: `progress-P0.json` records
`status = PAUSED_QUOTA_EXHAUSTED`, 24 completed batches (22 unique result files
/ 164 rows), 8 failed batches, 1,181 P0 rows still unchecked. A final API probe
returned `Used 199970 / Limit 200000`, so the run was deliberately stopped at
the last clean checkpoint rather than continuing to burn retries. No claim of
full P0/P1/P2 coverage is made. Covering all ~51k rows at this daily quota
would require either a higher service tier or multiple daily windows; no quota
upgrade was authorized.
