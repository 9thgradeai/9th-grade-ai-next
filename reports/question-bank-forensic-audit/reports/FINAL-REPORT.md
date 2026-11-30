# Final forensic audit report — non-English BCS & Bangladesh Bank question banks

Audit date: 2026-11-30 · Repository: `9th-grade-ai-next` · Branch: `main` (`main...origin/main`)

## 1. Scope and method

Every eligible row in the non-English BCS and Bangladesh Bank question banks was audited individually. Eligibility was decided per row: Bengali Unicode `U+0980–U+09FF` present in `question`, `options`, `correctAnswer`, `correctAnswers`, or `explanation`. English subjects `602` and `4959` were excluded (they were audited separately). No record was deleted.

The audit chain was:

1. Full logical database backup, then an immutable row-level baseline captured **before any write**.
2. Deterministic per-row audit: structure, Unicode, mojibake, answer placement, duplicate/near-duplicate detection, conflicting answer keys, and relevance labelling.
3. Repository import gate (`scanMca`) run on all 31,135 rows.
4. Bounded AI second-opinion triage (run without the stored answer key).
5. Reversible, batched, resumable repairs with dry-run, apply log, verification, and rollback SQL.
6. Final disposition plan, applied with pre-write conflict checks and post-write verification.
7. Post-repair reconciliation against the immutable baseline, application regression tests, and this report bundle.

## 2. Authoritative inventory

| Measure | Count |
|---|---:|
| Subjects in database | 17 |
| Subjects in scope | 15 |
| All `Question` rows | 51,272 |
| Eligible non-English rows | 31,135 |
| Excluded English-subject rows (602, 4959) | 11,750 |
| Excluded non-Bengali rows in in-scope subjects | 8,387 |
| Eligible rows active at baseline | 31,135 |

Every eligible baseline ID appears exactly once in `ledger/audit-ledger-final.jsonl`. The ledger's SHA-accountable source files and all evidence are checksummed in `MANIFEST.json`.

## 3. Findings and quality gate

| Measure | Count |
|---|---:|
| Rows with deterministic findings | 19,815 |
| Duplicate groups | 7,730 |
| Rows with a duplicate group (final ledger) | 16,337 |
| `scanMca` ACCEPT after repairs | 30,760 |
| `scanMca` REJECT after repairs | 375 |

Principal fatal issue counts after repair: `ANSWER_MISMATCH` 237, `EMPTY_OPTION` 195, `MATH_LITERAL_LATEX` 56, `DUPLICATE_OPTION` 53, `EMPTY_QUESTION` 30. All 375 `REJECT` rows were assigned `INVALID`, soft-deactivated, and preserved with evidence. The gate is deterministic and does **not** establish factual truth.

## 4. Repairs

| Measure | Count |
|---|---:|
| Dry-run planned repairs | 611 |
| Applied repairs | 611 |
| Verified repairs | 611 / 611 (0 failed) |
| Reason code | `UNICODE_NOT_NFC`: 611 |
| Fields changed | `question` 417, `explanation` 499, `correctAnswer` 131 |

`correctAnswer` edits were NFC normalization of stored option text, not answer-key substitution. No answer key was changed solely from AI output. 101 repaired rows were also routed to `INVALID` (21) or `NEEDS_HUMAN_REVIEW` (80) because other defects persisted; that routing is logged in `finalize/conflict-resolution.jsonl` and verified 101/101. See `reports/REPAIR-REPORT.md`.

## 5. Independent triage — honest limits

`openai/gpt-oss-20b` via Groq produced 492 genuine second-opinion records (320 AGREES, 94 DISAGREES, 78 UNCERTAIN). The full run was **not** viable: only 60/3,889 batches succeeded, 153 batches failed with HTTP 429 (8,000 TPM limit, ~3,796 reserved tokens/request, concurrency 3), and the run was stopped (exit 143). All failures are preserved verbatim in `semantic-review/`.

Consequently:

- 30,643 rows are `UNCHECKED` by AI and have `verificationBasis: "DETERMINISTIC_ONLY"` — no AI verification is claimed for them.
- 173 rows have `DETERMINISTIC_PLUS_SEMANTIC_REVIEW` (disagreement, uncertainty, low confidence, or AI-reported defect).
- Rows with an AI defect label are never `VERIFIED_VALID`, even when deterministic checks pass.
- 19,329 rows remain unresolved with an explicit reason in `ledger/unresolved-register.csv`.

No source, answer, or verification result was fabricated. See `reports/SEMANTIC-TRIAGE.md`.

## 6. Final dispositions and database state

| Disposition | Rows | Active |
|---|---:|---:|
| VERIFIED_VALID | 11,296 | 11,296 |
| REPAIRED | 510 | 510 |
| DUPLICATE_CANDIDATE | 14,194 | 14,194 |
| NEEDS_HUMAN_REVIEW | 4,760 | 4,760 |
| INVALID | 375 | 0 |
| **Total** | **31,135** | **30,760** |

Severity: CRITICAL 375 · HIGH 1,630 · MEDIUM 17,823 · LOW 11,307.

- Final disposition verification: 31,135 planned, 31,135 verified, 0 failed.
- `finalize/apply-log.jsonl` contains 31,135 unique question IDs (one row has two entries because its disposition was deliberately corrected from `VERIFIED_VALID` to `NEEDS_HUMAN_REVIEW` after the triage rule was tightened).
- Post-repair reconciliation: baseline rows 31,135, current rows 31,135, missing IDs 0, added IDs 0.
- Only field changes: `auditStatus` 31,135, `updatedAt` 31,135, `active` 375, `question` 417, `explanation` 499, `correctAnswer` 131.
- `active: false` appears only on the 375 `INVALID` rows. Grading and attempt history intentionally do not filter by `active`; learner-facing selection does.

## 7. Verification evidence

| Artifact | Value / result |
|---|---|
| `backup/pre-audit-full-db.dump` | SHA-256 `9583e5bf2bc0b3e39f31b0fb0383a3369e5ac6752af18f05bcbec488dd15bd80`; `pg_restore --list` OK (814 catalog entries) |
| `baseline/questions.jsonl` | SHA-256 `16d47887f671000754c07c81d2d2d542190e7ba612bb6ff554f56df1f73ba097` |
| `baseline/rollback.sql` | SHA-256 `651a879c175747adcb987d8e07822584d43dc798e231dcffd678e2cbfea2b7d3` |
| `repairs/verification.jsonl` | 611 VERIFIED, 0 FAILED |
| `finalize/verification.jsonl` | 31,135 VERIFIED, 0 FAILED |
| `finalize/conflict-resolution-verification.jsonl` | 101 VERIFIED, 0 FAILED |
| `post-repair/counts.json` | 31,135 in / 31,135 out; 0 missing / 0 added |
| `MANIFEST.json` | SHA-256 of every evidence file in the bundle |

Rollback procedures are in `BACKUP-ROLLBACK.md`. Prisma interactive transactions over the Neon pooled endpoint fail here with `P2028`, so writes used single atomic SQL statements per batch over the direct endpoint (derived by removing `-pooler` from `DATABASE_URL`).

## 8. Regression and application validation

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 errors, 886 pre-existing warnings; `lint:ui` clean) |
| `npm run test` | PASS (254 files, 2,238 tests) |
| `npm run build` | PASS on retry (see advisory note) |
| `npm run test:e2e` | 35 passed, 2 failed; both passed on isolated retry |
| `npm run typecheck:tests` | FAIL — 26 pre-existing errors in 11 untouched files |

New reusable gates live in `scripts/qb-forensics/question-quality.ts` and are wired into AI generation (`backend/ai/validation/outputs.ts`, `backend/ai/current-affairs.ts`). A real defect found during testing — empty AI answers silently defaulting to option A — was fixed. Coverage: `tests/non-english-audit-ledger.test.ts` (9), `tests/non-english-audit-regressions.test.ts` (17), `tests/qb-forensics-question-quality.test.ts` (16). Exact commands, raw logs, and the pre-existing-failure analysis are in `reports/TEST-REPORT.md`; seam coverage is in `reports/QUALITY-GATES.md`.

## 9. Known pre-existing failures (not audit regressions)

- `npm run typecheck:tests`: 26 errors across 11 files this audit did not modify. Required gates pass; these were left unchanged to keep the diff scoped.
- E2E `aria-input-field-name` on `/dashboard/current-affairs` and an HTTP 500 from `/api/exam/submit`: both appear in the earlier English-audit logs as pre-existing/flaky; both passed on isolated retry here. No related application source was changed.
- Next.js build security advisory: the first `npm run build` was stopped by `SecurityFatalError`; the identical retry succeeded. The advisory is unrelated to this audit and no dependency upgrade was performed.

CLI recommendation to carry forward:

> Would you like me to run the 'security' upgrade in the background in a separate Git worktree? I can use the current checkout if you prefer.

Would you like me to run it? Suggested command from the app directory (not executed):

```bash
next upgrade --agent=security --internal-nudge-id=4cafc587-f0ca-43b9-ad7e-521e8ed435f5
```

Reference: https://registry.npmjs.org/-/npm/v1/security/advisories/

## 10. Git state

The earlier English-subject audit was committed and pushed as `f7351c4 audit: commit English question-bank evidence and repairs`; `main` is up to date with `origin/main`. **All non-English audit code, scripts, reports, and evidence remain uncommitted**, as requested. Because generated evidence contains high-entropy `sourceKey` values, any future commit may need scoped gitleaks allowlisting (see `.gitleaks.toml` comments).

## 11. Report index

- `reports/EXECUTIVE-SUMMARY.md` — headline counts and residual uncertainty
- `reports/SUBJECT-WISE-REPORT.md`, `reports/EXAMINATION-WISE-REPORT.md`, `reports/TOPIC-DIFFICULTY-DISTRIBUTION.md` — distributions
- `reports/REPAIR-REPORT.md` — repair policy, fields, reconciliation
- `reports/SEMANTIC-TRIAGE.md` — AI second opinion and stopped-run evidence
- `reports/QUALITY-GATES.md` — reusable gate seam coverage
- `reports/TEST-REPORT.md` — validation commands, results, pre-existing failures
- `BACKUP-ROLLBACK.md` — backup verification and rollback procedures
- `MANIFEST.json` — checksum of every file in this bundle
