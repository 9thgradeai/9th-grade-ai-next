# Deterministic repair report

## Policy

Only safe, deterministic, reversible transformations were applied:

- NFC Unicode normalization (preserving legitimate ZWJ/ZWNJ conjuncts)
- HTML entity decoding
- Embedded-answer leak removal

No answer key was changed from AI output. No row was deleted. No source metadata, relationship, or historical attempt was modified.

## What was applied

| Metric | Value |
|---|---:|
| Dry-run planned repairs | 611 |
| Applied repairs | 611 |
| Verified repairs | 611 / 611 (0 failed) |
| Reason codes | `UNICODE_NOT_NFC`: 611 |
| Fields changed | `question`: 417, `explanation`: 499, `correctAnswer`: 131 |

`correctAnswer` changes were NFC normalization of the stored option text, not answer-key substitution. The audit's `BARE_LETTER_ANSWER` class was explicitly routed to review: the repair plan never wrote `correctAnswer` for those rows.

## Final dispositions after repair

| Disposition | Rows |
|---|---:|
| VERIFIED_VALID | 11,296 |
| REPAIRED | 510 |
| DUPLICATE_CANDIDATE | 14,194 |
| NEEDS_HUMAN_REVIEW | 4,760 |
| INVALID | 375 |

611 rows were repaired, but 101 of them also had a fatal import-gate finding or a conflicting high-severity defect; those were routed to `INVALID` (21) or `NEEDS_HUMAN_REVIEW` (80) instead of `REPAIRED`. Every such route is recorded in `finalize/apply-log.jsonl` and `finalize/conflict-resolution.jsonl`.

## Evidence files

- `repairs/dry-run-plan.jsonl`, `repairs/apply-log.jsonl`, `repairs/verification.jsonl`, `repairs/rollback.sql`
- `finalize/dry-run-plan.jsonl`, `finalize/apply-log.jsonl`, `finalize/verification.jsonl`, `finalize/conflict-resolution.jsonl`, `finalize/conflict-resolution-verification.jsonl`, `finalize/rollback.sql`
- `post-repair/counts.json`, `post-repair/questions.jsonl`
- `repairs/repair-history.csv` (field-level before/after with verification status)

## Reconciliation

- Baseline rows: 31,135. Current rows: 31,135. Missing IDs: 0. Added IDs: 0.
- Active: 30,760. Inactive: 375 (exactly the `INVALID` set).
- Field-change counts: `auditStatus` 31,135, `updatedAt` 31,135, `active` 375, `question` 417, `explanation` 499, `correctAnswer` 131.
- Final disposition verification: 31,135 / 31,135 rows match their planned state (0 failed).
