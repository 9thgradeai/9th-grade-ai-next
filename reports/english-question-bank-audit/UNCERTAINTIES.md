# Residual Uncertainties

This audit processed all `11,750` in-scope English MCQs and verified the applied repairs against the ledger. The following uncertainties remain. They are not hidden, estimated away, or represented as verified correctness.

## 1. Unresolved defects

`1,550` ledger entries remain unresolved. They comprise:

- trusted semantic findings that need human disposition;
- structural defects where a letter could not be safely inferred;
- embedded Q&A blocks and unusable rows that were soft deactivated but preserved.

The unresolved register is `ledger/unresolved-register.jsonl` (`1,550` rows: `1,140` structural, `281` semantic, `129` deactivated). No unresolved row was guessed into a verified state.

## 2. Post-repair machine findings

The post-repair scan still reports machine-detectable patterns:

| Finding | Count |
|---|---:|
| `TOPIC_MISSING` | 1,085 |
| `ANSWER_LETTER_NOT_TEXT` | 938 |
| `SCAFFOLD_LEAK` | 861 |
| `TOPIC_HEURISTIC_MISMATCH` | 241 |
| `EXPL_ANSWER_CONTRADICTION` | 134 |
| `DUPLICATE_OPTIONS` | 99 |
| `AMBIGUOUS_ANSWER_DUPLICATE_OPTION` | 49 |
| `ESCAPE_SEQUENCE_LEAK` | 14 |

These are findings, not proof that every row is wrong. Some are known benign cases, for example ID `103635` has lowercase `a` as legitimate article text in all four options. Others require human review.

## 3. Active rows with missing topic

After deactivation, `1,042` active rows still lack a topic. No synthetic topic was invented. These rows remain available to assembly paths but are documented as incomplete.

## 4. Semantic coverage limits

The semantic review covered all `11,750` IDs across `40/40` chunks, with `1,818` findings and `9,932` coverage markers. `NO_ISSUE` lines are coverage markers only; they are not independent human proof of correctness. Source documents were not re-fetched for this audit.

## 5. Dry-run summary drift

The on-disk `dry-run-summary.json` has `driftCount: 209` and `changedRows: 10150`. The original zero-drift summary was overwritten when `resume` re-planned after the interrupted first apply. All `209` drift IDs fall in the first `1,600` rows applied and are limited to `topic` and `correctAnswer`. The final `verify` result passed with `canonicalMatchesLedger: true`, `fieldDiffs: {}`, and `relationDiffs: []`.

## 6. Test and quality-gate caveats

- `npm run typecheck:tests` is not clean: `30` errors. One in `tests/qb-import-gate.test.ts:95` was confirmed pre-existing from `HEAD`. The full list was not repaired because it is outside the audit's scoped repair.
- E2E passed under the CI retry policy with `36 passed`, `1 flaky`, and `0 failed`. Two flakes were observed: dashboard subject navigation timing and an exam submit 500 caused by a Prisma transaction lifecycle error. The server log is preserved in `quality-gates/e2e-submit-500-server.log`. The relevant exam submission and DB files were not modified.
- The build passed on retry after a Next.js security advisory interrupted the first attempt. The recommended security upgrade was not applied as part of this repair.

## 7. Later database activity

The repair-time verification snapshot records related-table counts as of the repair. Later E2E activity created new users and attempts. Those counts are not expected to remain static.

## 8. Untrusted historical reports

Older root-level reports claiming `51,272` audited records are untrusted and conflict with the verified inventory of `11,750`. They were not used as authoritative evidence.

## 9. Git state

All code and report changes remain uncommitted. No commit or pull request was created. Database repairs were applied directly to the configured Neon target.
