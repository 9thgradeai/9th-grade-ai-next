# English question-bank forensic audit — evidence package

## Scope

Two English question banks in the configured Neon PostgreSQL target:

| Subject | Exam | Original name | Rows |
|---:|---|---|---:|
| 602 | BCS | `English Language and Literature` | 4,967 |
| 4959 | Bangladesh Bank | `02_English_Language_and_Literature` | 6,783 |
| **Total** | | | **11,750** |

The prompt's expected `9,738` did not match the live database. **The live inventory is treated as authoritative**; no rows were deleted to force a fit.

## Bottom line

- All **11,750** rows were exported to an immutable baseline, audited deterministically, and covered by 40 semantic-review chunks.
- Evidence-based repairs were applied in batched transactions, then independently reconciled against the ledger: `canonicalMatchesLedger: true`, `fieldDiffs: {}`, `relationDiffs: []`.
- No IDs, source metadata, relationships, or historical attempts were changed. **1,065 unusable rows were soft-deactivated, not deleted.**
- Active rows now have **0 uppercase bare-letter answer keys**, **0 empty answers**, and **0 answers absent from their option list**.
- **1,550 ledger rows remain unresolved** and require human/content-owner review. Coverage markers must not be read as a claim that every question was independently certified correct.
- Unit/integration gates are green. E2E is green only under the project's CI retry policy; two distinct pre-existing flakes were observed in no-retry runs.

## Critical artifacts

| Artifact | Purpose |
|---|---|
| `backup/pre-audit-full-db.dump` | Verified full logical backup before any write |
| `baseline/questions.jsonl` | Immutable pre-repair row snapshot |
| `baseline/manifest.json` | Baseline checksums and related-table counts |
| `machine-audit/` | Deterministic findings for every baseline row |
| `semantic-review/` | 40 review chunks, sparse findings, and complete per-ID coverage markers |
| `ledger/audit-ledger.jsonl` | One proposed action per baseline ID |
| `ledger/unresolved-register.jsonl` | The 1,550 rows that still require human disposition |
| `repairs/rollback.sql` | Scoped row rollback generated before the first write |
| `repairs/apply-log.jsonl`, `repairs/resume-log.jsonl` | Applied/replayed change records |
| `post-repair/questions.jsonl` | Independently exported post-repair snapshot |
| `post-repair/questions.csv` | Flat review export of the same rows |
| `post-repair/verification.json` | Ledger reconciliation and relation checks |
| `quality-gates/` | Raw logs for typecheck, lint, tests, build, and browser flows |
| `CHECKSUMS.sha256` | SHA-256 manifest for every evidence artifact |

## Key checksums

```text
backup/pre-audit-full-db.dump
  sha256 e6a7693d83d5f33a2aa121eacf2c2e3e17ad0e079bccfb7190f9ae15e36a0f8d

baseline/questions.jsonl
  sha256 7b2b8048a5792a520a4218550d8173e6db4104f4eacb926af688c895f93bc5c0

post-repair/questions.jsonl
  sha256 7e3bfeaaa97016603f78b95b12ff083f05bb1708a10cce3082faef3c65e61ed5
```

## Reports

1. [Executive summary](EXECUTIVE-SUMMARY.md)
2. [Dataset report](DATASET-REPORT.md)
3. [Repair history](REPAIR-HISTORY.md)
4. [Test report](TEST-REPORT.md)
5. [Rollback runbook](ROLLBACK.md)
6. [Uncertainties and limitations](UNCERTAINTIES.md)
7. [Machine-readable gate results](quality-gates/gate-results.json)
8. [Final post-repair summary](post-repair/final-summary.json)
9. [Artifact checksum manifest](CHECKSUMS.sha256)

## Repository state

All code, schema, documentation, test, and report changes remain **uncommitted**. No commit or pull request was created. Database repairs were applied directly to the configured Neon target.
