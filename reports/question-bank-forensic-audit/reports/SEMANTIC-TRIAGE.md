# Independent semantic triage — scope, evidence, and limits

## What it is

An AI second opinion that solves a question from its stem and options **without seeing the stored answer key**. It is *not* authoritative source verification: no answer key was ever changed solely from model output. Its only authoritative effect is conservative escalation — a high-confidence disagreement or an uncertain/defective result pushes a row to `NEEDS_HUMAN_REVIEW`.

Model: `openai/gpt-oss-20b` via Groq. Prompt, agreement classification, and confidence rules are in `scripts/non-english-audit/semantic.ts`.

## What actually ran

| Item | Value |
|---|---:|
| Eligible rows queued | 31,135 (all eligible rows) |
| Planned batches | 3,889 (batch size 8) |
| Batches completed | 60 |
| Semantic records written | 492 |
| Batches rejected by the provider | 153 (HTTP 429, TPM rate limit) |
| Run status | Stopped (SIGTERM, exit 143) after determining the full run was not viable |
| `progress.json` / failed batches | Preserved under `semantic-review/` |

Provider constraint: `on_demand` service tier, 8,000 tokens/minute. A request reserved ~3,796 tokens because `max_tokens` was 4,000, and concurrency 3 exceeded the budget on nearly every burst. Retry backoff (1s/4s/12s) was shorter than the provider's ~19s retry window, so most retries failed too. Completing 3,889 batches at the observed success rate would have taken roughly 20 hours while producing thousands of failed-batch artifacts. The run was stopped rather than reporting fabricated or silently incomplete coverage.

## Results from the completed subset

| Agreement | Rows |
|---|---:|
| AGREES | 320 |
| DISAGREES | 94 |
| UNCERTAIN | 78 |
| UNCHECKED | 30,643 |

- Every `DISAGREES` record with confidence ≥ 0.70 was routed to `NEEDS_HUMAN_REVIEW` (`HIGH`).
- Rows with `UNCERTAIN`, confidence < 0.70, or AI-reported defect codes were routed to `NEEDS_HUMAN_REVIEW` rather than cleared.
- Remaining clean rows were cleared on **deterministic evidence only** (full per-row audit + `scanMca` import gate). Their ledger field `verificationBasis` is `DETERMINISTIC_ONLY` and `independentTriageAgreement` is `UNCHECKED`, so no AI verification is claimed for them.

## Consequences for the dispositions

- `VERIFIED_VALID` requires zero deterministic defect labels, an `ACCEPT` import-gate verdict, no duplicate group, no structural failure, no AI disagreement, and no unresolved issue. Rows with an AI defect label are never cleared, even when deterministic checks are clean.
- 19,329 rows remain unresolved with an explicit reason in `ledger/unresolved-register.csv`.
- The limitation is recorded in `reports/aggregate-summary.json` under `verificationLimit` and in every ledger row's `evidence` field (`semantic:unavailable` when unchecked).

## Integrity statement

No answer, source, or verification result was invented. The 492 triage records are genuine model outputs preserved verbatim under `semantic-review/results/`. The 153 provider failures and the stopped run are preserved verbatim rather than hidden. Unchecked rows are labelled, not silently passed off as AI-verified.
