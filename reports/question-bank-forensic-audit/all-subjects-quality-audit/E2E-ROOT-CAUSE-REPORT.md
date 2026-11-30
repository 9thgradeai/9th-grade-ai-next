# E2E root-cause report — two previously reported failures

Both failures were re-investigated from retained production logs and current
source. Neither was caused by this audit, and neither is caused by question-bank
data changes.

## Failure 1 — `/dashboard/current-affairs` axe `aria-input-field-name`

### Evidence

`reports/english-question-bank-audit/quality-gates/e2e.log:35-43`:

```
[24/37] ... › Dashboard audit — all 20 tabs ... › current-affairs
1) ... › current-affairs
    Error: /dashboard/current-affairs — audit regressions over baseline ...
    new axe rules: aria-input-field-name
    ...
    +   "new axe rules: aria-input-field-name",
       at dashboard-audit-helpers.ts:377
```

### Root cause

`frontend/components/current-affairs/NoteEditor.tsx` renders a TipTap editor via
`<EditorContent editor={editor} />` at line 154. TipTap emits a contenteditable
element with `role="textbox"`. The surrounding toolbar at lines 90-92 has an
`aria-label` (`toolbarLabel`, default `"Formatting"`), but the editor surface
itself has no author-supplied accessible name. Axe 4.13's `aria-input-field-name`
rule therefore flags the editor deterministically whenever the daily note has
finished loading and `NoteEditor` is mounted.

### Reproducibility

- Deterministic **when the editor is present**; the E2E outcome is timing/data
  dependent because the tab can be scanned while the skeleton is still shown.
- Isolated retries that catch the skeleton pass, which is why the failure was
  initially dismissed. It is a real accessibility defect, not flakiness in the
  rule itself.

### Impact

- No scoring or question-bank impact.
- Real screen-reader usability defect on the notes feature.
- Causes a persistent E2E baseline ratchet failure.

### Appropriate fix (not applied)

Provide an accessible name for the TipTap surface, e.g. an `aria-label` on the
editor container or TipTap's editor props, and assert the rule in the E2E test
so the baseline no longer regresses.

## Failure 2 — `/api/exam/submit` HTTP 500

### Evidence

`reports/english-question-bank-audit/quality-gates/e2e-submit-500-server.log`:

```
prisma:error
Invalid `prisma.examAttempt.update()` invocation:

Transaction API error: Transaction not found. Transaction ID is invalid,
refers to an old closed transaction Prisma doesn't have information about
anymore, or was obtained before disconnecting.
```

Followed by:

```
{"level":50,...,"code":"INTERNAL_ERROR","message":"Failed to submit exam attempt.", ...}
```

The log also shows a slow query immediately before the burst of registrations:

```
{"level":40,...,"durationMs":1093,...,"msg":"db.slow-query"}
```

Source location: `backend/services/exam-submission.ts:581` — the final
`tx.examAttempt.update()` inside the `prisma.$transaction(..., { isolationLevel:
Serializable })` block.

### Root cause

The interactive transaction is executed against the Neon **pooled** endpoint.
Under concurrent load (the E2E suite registers several users in quick
succession), the pool can reclaim the underlying connection while the
transaction callback is still running. Prisma then loses the transaction handle
and the final `tx.examAttempt.update()` throws `P2028: Transaction not found`.

The catch block at `exam-submission.ts:590+` only recovers
`isPrismaUniqueViolation` (P2002/P2034). It does not retry P2028, so the route
returns 500.

### Reproducibility

- Timing/load dependent. Reliably reproduces in the full E2E suite; passes in
  isolated retries where there is no connection contention.
- Not deterministic per question or per user; correlated with pool pressure.

### Impact

- No double scoring and no corrupt result rows: idempotency keys and the
  serializable transaction protect integrity. The transaction either commits
  fully or rolls back.
- The candidate receives no result/progress until an idempotent retry succeeds.
  This is a availability/trust defect, not a data-integrity defect.

### Audit-caused?

No. The failure predates the audit changes; the retained log is from the English
audit's quality-gate run, before any all-subjects work. The all-subjects phase
made no database writes and did not touch exam submission code.

### Appropriate fix (not applied)

Use a dedicated direct (non-pooler) PostgreSQL URL for interactive
transactions, or remove the interactive transaction in favour of idempotent
sequential writes with explicit compensation. Add a bounded P2028 retry on the
outer submission path. Note: `DIRECT_DATABASE_URL` is **not** set in the current
environment; the audit scripts derive the direct URL in-memory by stripping
`-pooler` from the hostname, but production configuration was not changed.

## 9. Relationship to question-bank findings

Neither failure is caused by `ANSWER_MISMATCH`, `EMPTY_OPTION`, Unicode or math
defects. Fixing question content will not remove either failure. Conversely,
fixing these application defects will not make an incorrect answer key correct.
Both workstreams are independent and must be tracked separately.
