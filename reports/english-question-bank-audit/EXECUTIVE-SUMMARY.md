# Executive summary

## 1. What was audited

The audit covered every `Question` row in the two configured English subjects:

- Subject **602** (BCS, `English Language and Literature`): **4,967** rows
- Subject **4959** (Bangladesh Bank, `02_English_Language_and_Literature`): **6,783** rows
- **Total: 11,750 MCQs**

The task description expected `9,738`. The live database count is used because it is the only reproducible, evidence-backed inventory. No records were deleted to reconcile the difference.

## 2. Evidence chain

| Stage | Evidence | Result |
|---|---|---|
| Full backup | `backup/pre-audit-full-db.dump` | SHA-256 `e6a769…a0f8d`, verified before writes |
| Immutable baseline | `baseline/questions.jsonl` | SHA-256 `7b2b80…93bc5c0`; 11,750 rows |
| Deterministic audit | `machine-audit/summary.json` | `VERIFIED_VALID 5,666`, `REPAIRABLE 4,887`, `NEEDS_HUMAN_REVIEW 1,197` |
| Semantic coverage | `semantic-review/complete-results-manifest.json` | 40/40 chunks OK; 11,750 IDs; 1,818 flagged findings; 9,932 coverage markers; `missingFromBaseline: 0` |
| Ledger | `ledger/aggregate-summary.json` | Baseline SHA matches manifest; 7 action classes; **1,550 unresolved** |
| Repair | `repairs/apply-log.jsonl`, `resume-log.jsonl`, `repairs/rollback.sql` | 1,600 rows in interrupted first pass + 10,150 resumed = 11,750 |
| Reconciliation | `post-repair/verification.json` | `canonicalMatchesLedger: true`, `fieldDiffs: {}`, `relationDiffs: []`, `ok: true` |

## 3. Repairs applied

Ledger action counts are per-action and therefore overlap:

| Action | Rows |
|---|---:|
| `NONE` | 6,549 |
| `REPAIR_LETTER` | 3,609 |
| `SOFT_DEACTIVATE` | 1,065 |
| `REPAIR_TOPIC` | 315 |
| `FLAG_REVIEW` | 252 |
| `SET_VERIFIED_ANSWER` | 44 |
| `REPAIR_TEXT` | 14 |

Repair policy was deliberately conservative:

- Bare Latin-letter keys were mapped to option text only when the letter matched a baseline option and no conflicting trusted wrong-key finding existed.
- Trusted semantic `WRONG_KEY` findings were used only when backed by a high/medium-confidence reviewed finding with explicit evidence.
- Embedded Q&A blocks and unusable scaffolds were **soft-deactivated**, not deleted.
- Confirmed wrong keys were not blindly letter-mapped.

## 4. Final database state

| Measure | Count |
|---|---:|
| Total rows | 11,750 |
| Active | 10,685 |
| Soft-deactivated | 1,065 |
| `VERIFIED_VALID` | 5,410 |
| `REPAIRED` | 3,918 |
| `NEEDS_HUMAN_REVIEW` | 1,486 |
| `INVALID` | 936 |

Active-row integrity checks:

- Uppercase bare `A–D` answer keys: **0**
- Empty answers: **0**
- Active answers not present in their option list: **0**
- Active rows with missing topic: **1,042** (tracked as unresolved metadata debt)
- One remaining lowercase `"a"` answer, ID **103635**, is legitimate: it is the article option in `["a", "an", "the", "no article needed"]`.

Post-repair machine findings across **all** rows (active and soft-deactivated) still include `TOPIC_MISSING 1,085`, `ANSWER_LETTER_NOT_TEXT 938`, `SCAFFOLD_LEAK 861`, `TOPIC_HEURISTIC_MISMATCH 241`, `EXPL_ANSWER_CONTRADICTION 134`, `DUPLICATE_OPTIONS 99`, `AMBIGUOUS_ANSWER_DUPLICATE_OPTION 49`, and `ESCAPE_SEQUENCE_LEAK 14`. These are listed in `DATASET-REPORT.md` and are not claimed to be fully resolved.

## 5. Quality gates

| Gate | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass — 0 errors, 886 warnings; `ui lint: clean` |
| `npm run test` | Pass — 251 files, 2,196 tests |
| Targeted audit tests | Pass — 3 files, 83 tests |
| `npm run build` | First attempt stopped by Next.js security advisory; retry passed |
| `CI=1 npx playwright test` | Pass with 1 flaky retry — 36 passed, 1 flaky, 0 failed |
| `npm run typecheck:tests` | Not clean — 30 pre-existing test-type errors; see `TEST-REPORT.md` |

No-retry E2E runs exposed two distinct flakes: a `/dashboard/current-affairs` axe rule that passed in isolation, and an exam-submit 500 traced to a Prisma interactive-transaction lifecycle error in unmodified `backend/services/exam-submission.ts`.

## 6. What is not claimed

- We do **not** claim every question was independently proven semantically correct. `NO_ISSUE` lines are coverage markers; only 1,818 rows produced explicit semantic findings.
- We do **not** claim the 1,550 unresolved ledger rows are fixed.
- We do **not** claim the post-repair related-table counts are today's counts. The verification snapshot was captured at repair completion; subsequent E2E activity created new attempts/users.
- We do **not** trust older root-level reports claiming `51,272` audited records; they conflict with the verified 11,750-row inventory.

## 7. Next.js security advisory

The first `npm run build` was stopped by a Next.js advisory and instructed a retry. The retry succeeded. Next.js recommends running:

```sh
next upgrade --agent=security --internal-nudge-id=939d25d8-5a7e-4705-a0fa-2b611d9ffa87
```

This upgrade was **not** applied as part of the audit.
