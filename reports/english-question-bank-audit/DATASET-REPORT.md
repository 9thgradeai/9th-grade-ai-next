# Dataset report

## 1. Authoritative inventory

| Subject | Bank | Rows | Share |
|---:|---|---:|---:|
| 602 | BCS — English Language and Literature | 4,967 | 42.27% |
| 4959 | Bangladesh Bank — 02_English_Language_and_Literature | 6,783 | 57.73% |
| **Total** | | **11,750** | 100% |

The prompt's `9,738` is not reproducible against the configured database and is not used.

## 2. Baseline deterministic audit

Source: `machine-audit/summary.json`, checksum-bound to the immutable baseline.

| Status | Rows |
|---|---:|
| `VERIFIED_VALID` | 5,666 |
| `REPAIRABLE` | 4,887 |
| `NEEDS_HUMAN_REVIEW` | 1,197 |

| Severity | Rows |
|---|---:|
| `VERIFIED_VALID` | 5,666 |
| `CRITICAL` | 4,552 |
| `MEDIUM` | 1,375 |
| `HIGH` | 157 |

Baseline finding codes:

| Code | Rows |
|---|---:|
| `ANSWER_LETTER_NOT_TEXT` | 4,550 |
| `TOPIC_MISSING` | 1,400 |
| `SCAFFOLD_LEAK` | 861 |
| `TOPIC_HEURISTIC_MISMATCH` | 241 |
| `EXPL_ANSWER_CONTRADICTION` | 134 |
| `DUPLICATE_OPTIONS` | 99 |
| `ESCAPE_SEQUENCE_LEAK` | 14 |
| `HTML_ENTITY_LEAK` | 4 |
| `AMBIGUOUS_ANSWER_DUPLICATE_OPTION` | 3 |

## 3. Semantic coverage

Source: `semantic-review/complete-results-manifest.json` and `ledger/aggregate-summary.json`.

- 40 chunks, 300 IDs each except the final 50-ID chunk: **11,750 IDs total**
- Explicit flagged findings: **1,818**
- `NO_ISSUE` coverage markers: **9,932**
- Missing from baseline: **0**
- IDs outside their assigned chunk: **0**
- All 40 chunk aggregations: `OK`

Verdict distribution:

| Verdict | Rows |
|---|---:|
| `NO_ISSUE` | 9,932 |
| `INVALID` | 881 |
| `SUSPECT` | 525 |
| `REVIEW` | 403 |
| `WRONG_KEY` | 7 |
| `AMBIGUOUS` | 2 |

Important interpretation: `NO_ISSUE` lines materialize **coverage**, not an independent correctness certificate. Sparse findings were preserved verbatim and were the semantic evidence used by the ledger.

## 4. Ledger and unresolved work

Source: `ledger/aggregate-summary.json`.

| Action | Rows (overlap possible) |
|---|---:|
| `NONE` | 6,549 |
| `REPAIR_LETTER` | 3,609 |
| `SOFT_DEACTIVATE` | 1,065 |
| `REPAIR_TOPIC` | 315 |
| `FLAG_REVIEW` | 252 |
| `SET_VERIFIED_ANSWER` | 44 |
| `REPAIR_TEXT` | 14 |

**Unresolved: 1,550.** Supporting registers:

- `ledger/critical-error-register.csv`
- `ledger/duplicate-report.csv`
- `ledger/semantic-coverage.json`
- `ledger/topic-distribution.json`

## 5. Final state by subject

Source: `post-repair/questions.jsonl` and `post-repair/verification.json`.

| Subject | Total | Active | Soft-deactivated | `VERIFIED_VALID` | `REPAIRED` | `NEEDS_HUMAN_REVIEW` | `INVALID` |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 602 | 4,967 | 4,422 | 545 | 1,368 | 2,048 | 1,080 | 471 |
| 4959 | 6,783 | 6,263 | 520 | 4,042 | 1,870 | 406 | 465 |
| **Total** | **11,750** | **10,685** | **1,065** | **5,410** | **3,918** | **1,486** | **936** |

## 6. Post-repair integrity checks

Active-row checks from the exported post-repair snapshot:

| Check | Subject 602 | Subject 4959 | Total |
|---|---:|---:|---:|
| Active uppercase bare-letter keys | 0 | 0 | 0 |
| Active empty answers | 0 | 0 | 0 |
| Active answers absent from options | 0 | 0 | 0 |
| Active rows with missing topic | 806 | 236 | 1,042 |

One active lowercase `"a"` remains by design:

- ID **103635** — `Use the appropriate article – I saw __ one-eyed man when I was walking on the road.`
- Options: `["a", "an", "the", "no article needed"]`
- Here `"a"` is literal gradeable option text, not a letter reference.

## 7. Residual deterministic findings

Post-repair machine findings across **all 11,750 rows**, including soft-deactivated rows:

| Code | Rows |
|---|---:|
| `TOPIC_MISSING` | 1,085 |
| `ANSWER_LETTER_NOT_TEXT` | 938 |
| `SCAFFOLD_LEAK` | 861 |
| `TOPIC_HEURISTIC_MISMATCH` | 241 |
| `EXPL_ANSWER_CONTRADICTION` | 134 |
| `DUPLICATE_OPTIONS` | 99 |
| `AMBIGUOUS_ANSWER_DUPLICATE_OPTION` | 49 |
| `ESCAPE_SEQUENCE_LEAK` | 14 |

Post-repair status distribution: `VERIFIED_VALID 9,444`, `NEEDS_HUMAN_REVIEW 1,197`, `REPAIRABLE 1,109`. The `REPAIRABLE` residual is mostly metadata/scaffold debt in rows that were deliberately not guessed into an answer.

## 8. Exports

- `post-repair/questions.jsonl` — canonical JSON export used for verification
- `post-repair/questions.csv` — flat review export of the same rows
- `post-repair/final-summary.json` — machine-readable final counts
- `post-repair/verification.json` — repair-time reconciliation evidence
