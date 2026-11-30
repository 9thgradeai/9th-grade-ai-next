# Validation and regression report — non-English question-bank forensic audit

All commands were run from the repository root on 2026-11-30. Raw logs are preserved in `quality-gates/`.

## 1. Results

| Gate | Command | Result | Evidence |
|---|---|---|---|
| Application typecheck | `npm run typecheck` | **PASS** (exit 0, no diagnostics) | `quality-gates/typecheck.log` |
| Test typecheck | `npm run typecheck:tests` | **FAIL** — 26 pre-existing errors in 11 files this audit did not touch | `quality-gates/typecheck-tests.log` |
| Lint | `npm run lint` | **PASS** — 0 errors, 886 pre-existing warnings; `lint:ui` clean | `quality-gates/lint.log` |
| Unit/integration tests | `npm run test` | **PASS** — 254 files, 2238 tests | `quality-gates/unit-tests.log` |
| Production build | `npm run build` | **PASS** on retry (see note below) | `quality-gates/build-first-attempt-security-gate.log`, `quality-gates/build-retry.log` |
| End-to-end | `npm run test:e2e` | 35 passed, 2 failed (both confirmed flaky on isolated retry) | `quality-gates/e2e.log` |
| E2E retry — current-affairs | `npx playwright test tests/e2e/dashboard-audit.spec.ts --grep 'current-affairs' --reporter=line` | **PASS** | `quality-gates/e2e-retry-current-affairs.log` |
| E2E retry — exam submit | `npx playwright test tests/e2e/exam-creation-submission.spec.ts --grep 'authoritative score' --reporter=line` | **PASS** | `quality-gates/e2e-retry-exam-submit.log` |
| Audit ledger gates | `npx vitest run tests/non-english-audit-ledger.test.ts tests/non-english-audit-regressions.test.ts` | **PASS** — 26 tests | included in `npm run test` |
| Quality-gate wrapper + generation seam | `npx vitest run tests/qb-forensics-question-quality.test.ts` | **PASS** — 16 tests | included in `npm run test` |
| Import-gate coverage | `npx vitest run tests/qb-import-gate-coverage.test.ts` | **PASS** | included in `npm run test` |

## 2. Pre-existing failures (not caused by this audit)

### `npm run typecheck:tests`
26 type errors across 11 files: `tests/api/notifications-list.test.ts`, `tests/api/with-handler.test.ts`, `tests/api/worker-cron-auth.test.ts`, `tests/qb-import-gate.test.ts`, `tests/unit/backend/adaptive-blueprint.test.ts`, `tests/unit/backend/adaptive-generation-adapter.test.ts`, `tests/unit/backend/adaptive-generation-telemetry.test.ts`, `tests/unit/backend/adaptive-practice.test.ts`, `tests/unit/backend/adaptive-session-scoring.test.ts`, `tests/unit/backend/startup-checks.test.ts`, `tests/unit/frontend/current-affairs-ui.test.tsx`. None of these files were modified by this audit. The required gates (`typecheck`, `lint`, `test`) all pass. These were left unchanged to keep the audit diff scoped.

### E2E — `aria-input-field-name` on `/dashboard/current-affairs`
The full run reported a new axe rule. The isolated retry passed. No current-affairs UI source file was modified by this audit. The same failure and the same successful isolated retry are documented in the earlier English-bank audit at `reports/english-question-bank-audit/quality-gates/e2e.log` and `TEST-REPORT.md`.

### E2E — exam submit returned HTTP 500
`tests/e2e/exam-creation-submission.spec.ts` received 500 from `/api/exam/submit`. The isolated retry passed. `backend/services/exam-submission.ts` and `backend/db.ts` were not modified by this audit. The earlier English-bank audit documents the same flaky 500 and attributes it to a pre-existing Prisma interactive-transaction lifecycle issue under sustained local E2E traffic.

**Conclusion:** every E2E test passed at least once; no E2E failure was attributable to repaired question data or the audit's code changes.

## 3. Build note

The first `npm run build` attempt was stopped by a Next.js security-advisory gate with the instruction to retry the same command to continue. The retry completed successfully. The advisory itself is unrelated to this audit; see `FINAL-REPORT.md` for the upgrade recommendation surfaced by the CLI.

## 4. What the new tests cover

- `tests/non-english-audit-ledger.test.ts`: immutable baseline hashes, exact accounting of all 31,135 eligible IDs, no deletions, 611 verified deterministic repairs, five permitted dispositions, deactivation limited to `INVALID`, transparent verification basis, full import-gate coverage.
- `tests/non-english-audit-regressions.test.ts`: each discovered defect class remains represented and is routed conservatively; no `VERIFIED_VALID` row carries a defect label; soft-deactivation remains confined to selection paths and absent from grading/history.
- `tests/qb-forensics-question-quality.test.ts`: the reusable gate's eight seam contexts, fail-closed `assertMcqQuality`, normalize-then-gate, batch filtering with rejection evidence, DB-row conversion for assembly/evaluation, and generation-seam filtering of AI output — including a regression for a real bug found during this work where an empty AI answer was silently defaulted to the first option.
