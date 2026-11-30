# Reusable question-quality gates — seam coverage

Canonical policy: `scripts/qb-forensics/import-gate.ts` `scanMca` (REJECT = fatal issue). Reusable wrapper: `scripts/qb-forensics/question-quality.ts`, which exposes `checkMcqQuality`, `isMcqAcceptable`, `assertMcqQuality`, `normalizeAndCheckMcq`, `filterMcqQuality`, `toMcaInput`, and `QuestionQualityError`.

| Seam | Enforcement | Evidence |
|---|---|---|
| Import / seed | `scanMca` at every gated `Question` writer; enforced by `tests/qb-import-gate-coverage.test.ts` across `scripts/` and `database/`. Allowlisted writers have documented non-text/verbatim reasons. | `tests/qb-import-gate-coverage.test.ts` (passing) |
| Generation — AI mock test | `validateMockTestOutput` normalizes then filters candidates through `filterMcqQuality`. Missing/blank answers are dropped rather than defaulted to option A. | `backend/ai/validation/outputs.ts`; `tests/qb-forensics-question-quality.test.ts` |
| Generation — daily current affairs | `enforceGrounding` filters generated MCQs through `filterMcqQuality` before `publishDailyNote` persists `ExamMcq` rows; the stored `correctOption` index is converted to option text first. | `backend/ai/current-affairs.ts`; `tests/qb-forensics-question-quality.test.ts` |
| Edit / insert / update | No runtime `Question` write seam exists in `app/api/**` or `backend/**` (verified by runtime seam mapping). The wrapper provides `assertMcqQuality` / `normalizeAndCheckMcq` for any future writer. | `tests/qb-forensics-question-quality.test.ts` |
| Assembly | Learner-facing selection remains `active: true`-filtered. `toMcaInput` lets assembly audits gate DB-shaped rows without mutating selection; offline gate audit covered all 31,135 rows post-repair. | `machine-audit/import-gate-findings.jsonl` (31,135 rows); regression test asserting `active: true` in assembly services |
| Evaluation | Grading and history lookups intentionally do **not** filter by `active`, so historical attempts stay gradeable. `toMcaInput` + `checkMcqQuality` are available for audit-only evaluation checks; no historical row is dropped. | regression test asserting no `active: true` in grading/history services |

## Post-repair gate results

`machine-audit/import-gate-summary.json`: 30,760 `ACCEPT`, 375 `REJECT` over 31,135 rows. Every `REJECT` row was assigned `INVALID`, soft-deactivated, and preserved with its evidence.

## Runtime boundary facts

- No `prisma.question.create|createMany|update|updateMany|upsert|delete|deleteMany` and no raw `INSERT/UPDATE/DELETE` against `"Question"` in `app/api/**` or `backend/**`.
- No `scanMca` reference in runtime `app/**` or `backend/**` before this work; generation seams now use the shared wrapper.
- `auditStatus` has no runtime filter; it is an audit label only.
