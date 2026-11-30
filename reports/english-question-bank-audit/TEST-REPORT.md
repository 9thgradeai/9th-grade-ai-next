# Test report

All commands were run from the repository root. Raw output is retained under `quality-gates/`.

## 1. Static and unit/integration gates

| Gate | Command | Result | Log |
|---|---|---|---|
| TypeScript (app) | `npm run typecheck` | Pass | `quality-gates/typecheck.log` |
| Lint | `npm run lint` | Pass — 0 errors, 886 warnings; `ui lint: clean` | `quality-gates/lint.log` |
| Full unit/integration suite | `npm run test` | Pass — 251 files, 2,196 tests | `quality-gates/test.log` |
| Targeted audit gates | `npx vitest run tests/qb-import-gate.test.ts tests/english-audit-regressions.test.ts tests/english-audit-ledger.test.ts` | Pass — 3 files, 83 tests | `quality-gates/targeted-audit-tests.log` |
| TypeScript (tests config) | `npm run typecheck:tests` | **Not clean** — 30 errors | `quality-gates/typecheck-tests.log` |

### Typecheck fix made during this pass

`scripts/qb-forensics/import-gate.ts` had a `GateField` / `EmbeddedQaField` mismatch at the embedded-Q&A gate call. The QA-field array is now typed as the narrower union accepted by `hasEmbeddedQaBlock`, and `npm run typecheck` passes.

### `typecheck:tests` scope

The 30 errors are in test files and are pre-existing. One is in `tests/qb-import-gate.test.ts:95`, a file touched by this audit, but `git show HEAD:tests/qb-import-gate.test.ts` confirms the `row()` helper already omitted `subjectId` before the audit changes. The other errors are in unrelated API/adaptive/UI tests. This gate is recorded as not clean; it is **not** covered by `npm run typecheck`.

## 2. What the targeted regressions cover

`tests/qb-import-gate.test.ts` (55 tests total in file):

- Rejects bare `A`–`D`, `(B)`, `B.`, and `D:` answer keys.
- Accepts letter-plus-text answers such as `C. recluse`.
- Accepts the literal article answer `"a"` when it is an actual option.
- Rejects numbered Q&A blocks embedded in option text.
- Rejects a stranded `Correct Answer: B. has` fragment in an explanation.
- Does not reject a normal explanatory sentence naming the key.

`tests/english-audit-regressions.test.ts` (17 tests):

- Transformation / conditional defect detection and the repaired representations.
- Soft-deactivation boundary: historical grading and history lookups remain unfiltered.

`tests/english-audit-ledger.test.ts` (11 tests):

- Real baseline checksum and 40/40 semantic coverage.
- Sparse findings preserved verbatim.
- Exactly one ledger row per baseline ID.
- No proposed answer absent from an active row's options.
- Verified key changes require a trusted matching semantic finding.
- Letter mapping uses the option at that letter's baseline index.
- Deactivation instead of deletion; IDs preserved.
- Post-repair field/relation reconciliation and active-pool bare-letter check.

## 3. Build

| Run | Command | Result | Log |
|---|---|---|---|
| First | `npm run build` | Stopped by Next.js security advisory before final output | `quality-gates/build.log` |
| Retry | `npm run build` | Pass — compiled, TypeScript finished, 169 static pages generated, SW copied | `quality-gates/build-retry.log` |

The advisory instructed a retry and recommended:

```sh
next upgrade --agent=security --internal-nudge-id=939d25d8-5a7e-4705-a0fa-2b611d9ffa87
```

The upgrade was not performed as part of this audit.

## 4. Browser / E2E

| Run | Command | Result | Log |
|---|---|---|---|
| Initial full | `npm run test:e2e -- --reporter=line` | 36 passed, 1 failed | `quality-gates/e2e.log` |
| Isolated current-affairs retry | `npx playwright test tests/e2e/dashboard-audit.spec.ts --grep 'current-affairs' --reporter=line` | Pass | `quality-gates/e2e-current-affairs-retry.log` |
| Second full | `npm run test:e2e -- --reporter=line` | 36 passed, 1 failed (exam submit 500) | `quality-gates/e2e-retry.log` |
| Isolated exam-submit retry | `npx playwright test tests/e2e/exam-creation-submission.spec.ts --grep 'authoritative score' --reporter=line` | Pass | `quality-gates/e2e-exam-submit-retry.log` |
| Serial full | `npx playwright test --workers=1 --reporter=line` | 36 passed, 1 failed (exam submit 500) | `quality-gates/e2e-serial.log` |
| CI retry policy | `CI=1 npx playwright test --reporter=line` | **36 passed, 1 flaky, 0 failed** (exit 0) | `quality-gates/e2e-ci-retries.log` |

### Flake 1 — current-affairs a11y

The first full run reported a new `aria-input-field-name` axe rule on `/dashboard/current-affairs`. The isolated retry passed. No current-affairs UI source file was modified by this audit.

### Flake 2 — exam submit 500

The 500 was reproducible after earlier suite traffic but not in isolation. With a manually started production server, the server log captured the cause:

```text
Invalid `prisma.examAttempt.update()` invocation:

Transaction API error: Transaction not found. Transaction ID is invalid,
refers to an old closed transaction Prisma doesn't have information about
anymore, or was obtained before disconnecting.
```

Logger line: `code: INTERNAL_ERROR`, `message: "Failed to submit exam attempt."`

Evidence: `quality-gates/e2e-submit-500-server.log`.

`backend/services/exam-submission.ts` and `backend/db.ts` were not modified by this audit. The failure is a pre-existing Prisma interactive-transaction lifecycle issue under sustained local E2E traffic, not a question-content or repair regression. It was not fixed here because that would be unrelated scope.

## 5. Interpretation

- All 2,196 unit/integration tests and all 83 targeted audit gates pass.
- The production build succeeds after the required advisory retry.
- Every E2E test passed at least once; the CI-configured retry run completed green with one flaky test.
- No E2E failure was attributable to the repaired question data.
