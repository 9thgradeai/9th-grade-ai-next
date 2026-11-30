# Recommended release plan

This plan is a recommendation only. Three narrowly authorized repair classes
(NFC, two source-verified items) were applied; no commit or deploy was performed.
See `REPAIRS-APPLIED-REPORT.md` for the per-item account.

## Gate 0 — prerequisites before any write

1. Confirm the exact target environment and database from
   `inventory-summary.json` (the redacted URL identifies the Neon branch).
2. Verify the prior backups and checksums:
   - `reports/english-question-bank-audit/backup/pre-audit-full-db.dump`
   - `reports/question-bank-forensic-audit/BACKUP-ROLLBACK.md`
3. Re-run `scripts/all-subjects-audit/inventory.ts` to confirm the baseline
   SHA-256 still equals
   `395a3537bab72644aa0c3fddf40678796397cbf4e9e61087c3dd98603e8f79d7`.
4. Obtain explicit written authorization for each repair class. The current
   strict boundary prohibits answer-key, explanation, status, attempt and
   production-data changes.

## Gate 1 — application fixes (no question data changes)

These are independent of answer-key correctness and should ship first:

| Priority | Fix | Evidence |
|---|---|---|
| P0 | Compare stable option IDs/indices, never display strings, in both practice and exam grading | `SCORING-AND-APPLICATION-REGRESSION.md` §3-5 |
| P0 | Use a non-pooler direct URL or bounded P2028 retry for exam submission | `E2E-ROOT-CAUSE-REPORT.md` failure 2 |
| P1 | Add `aria-label` to the TipTap editor surface | `E2E-ROOT-CAUSE-REPORT.md` failure 1 |
| P1 | Make PDF negative-marking text ecosystem-aware | `backend/services/pdf/examExport.ts:105` |
| P1 | Apply `getCorrectSet`/`isSelectionCorrect` on the secondary practice paths | `backend/services/activity.ts:330,384,401` |
| P1 | Honour `correctAnswers` in exam grading | `backend/services/exam-submission.ts:346,163` |
| P2 | Add a runtime `auditStatus` exclusion for `INVALID`/`NEEDS_HUMAN_REVIEW` (only after content review) | `schema.prisma:451`, `content.ts:60` |
| P2 | Label the Bangla cross-ecosystem union in exam configuration | `content.ts:61-99` |

## Gate 2 — content repairs (authorization required)

Apply only evidence-backed, reversible changes from `REPAIR-MANIFEST.csv`:

1. **Formatting-only** (`SAFE_TO_REPAIR_PENDING_SEMANTIC_CHECK`): NFC
   normalization after semantic-preservation check. Record original values.
2. **Structural** (`NEEDS_HUMAN_REVIEW`): empty options, empty stems, wrong
   option counts. Restore from authoritative source or soft-deactivate; never
   delete.
3. **Answer mapping** (`NEEDS_HUMAN_REVIEW`): only after authoritative-source
   or independent-calculation evidence. Question IDs, provenance, year,
   language, subject/topic history and all 1,875 historical attempts must be
   preserved untouched.
4. **Math/Latex** (`NEEDS_HUMAN_REVIEW`): fix delimiters respecting `rawMath`,
   re-render, then independently re-solve.
5. **Taxonomy** (`NEEDS_TAXONOMY_REVIEW`): assign verified topic paths; do not
   invent exam categories for the 44,220 uncategorized rows.

### Repair safety rules

- One transaction per question or small audited batch; checksum before/after.
- Write an apply log with original and new values for every field changed.
- Never modify `QuestionAttempt`, `ExamAttempt`, `MockTestResult` or any score.
- Re-run the canonical gate on every repaired row; all repaired rows must
  reach `ACCEPT`.
- Independently verify every repair before flipping `auditStatus`.

## Gate 3 — quality gates

Run and archive logs under the audit directory:

- `npm run typecheck`
- `npm run lint`
- `npm run test`
- `npm run test:e2e` (expect the two documented failures until Gate 1 fixes land)
- `npm run build`

Known pre-existing condition: `npm run typecheck:tests` has 26 errors in 11
unrelated files; these were not introduced by this audit and must be tracked
separately.

Unresolved prior advisory: `next upgrade --agent=security --internal-nudge-id=4cafc587-f0ca-43b9-ad7e-521e8ed435f5` remains outstanding and must be
scheduled in a separate worktree, not mixed with content repairs.

## Gate 4 — release criteria

Do not release while any of the following is true:

- Any P0 answer-mapping finding lacks an independently documented disposition.
- Any repaired row lacks a before/after checksum and independent verification.
- `/api/exam/submit` still returns HTTP 500 under concurrent load.
- The current-affairs axe `aria-input-field-name` regression remains.
- AI-only triage results are presented as academic verification.

## Recommended sequencing

1. Land Gate 1 application fixes with regression tests.
2. Complete P0 AI triage, then human/authoritative verification of every
   high-risk disagreement.
3. Apply only the subset of `REPAIR-MANIFEST.csv` that has independent evidence.
4. Re-run inventory, gate scan, tests and E2E; regenerate final reconciliation.
5. Ship as a single release with a rollback dump and the preserved prior audits.

Status: Gate 2 was executed only for the three authorized classes listed in
`REPAIRS-APPLIED-REPORT.md`. Gates 1, 3 and 4 remain open; no commit or deploy
has been performed. Gate 2 items 4 and 5 remain recommendations only.
