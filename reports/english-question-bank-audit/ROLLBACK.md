# Rollback Plan

## Scope

This rollback restores the BCS `602` and Bangladesh Bank `4959` English question banks to their exact pre-audit values. The audit applied only scoped `Question` row updates and soft deactivations. It did not delete rows, alter IDs/source metadata/relationships, or modify historical attempts.

Two rollback paths are available:

1. **Full logical backup** — strongest option; restores the entire database to the state before the audit schema additions and repairs.
2. **Scoped SQL rollback** — restores only the audited `Question` rows while preserving later users, attempts, and other database activity.

## Preconditions

- Backup file: `reports/english-question-bank-audit/backup/pre-audit-full-db.dump`
- Verified SHA-256: `e6a7693d83d5f33a2aa121eacf2c2e3e17ad0e079bccfb7190f9ae15e36a0f8d`
- Verify integrity before restoring:

```bash
shasum -a 256 reports/english-question-bank-audit/backup/pre-audit-full-db.dump
```

The output must match the hash above.

- Use a PostgreSQL 18-compatible `pg_dump`/`pg_restore` pair. The verified backup was created with `/opt/homebrew/Cellar/libpq/18.6/bin/pg_dump`; the default `pg_dump` 16 fails against the server version 18.7.
- Do not restore into a shared or production target without explicit approval and a maintenance window.
- Prefer restoring to a separate Neon branch or temporary database first, then switch traffic only after verification.

## Important schema note

The full backup was captured **before** the audit added `Question.active` and `Question.auditStatus`. The backup schema therefore does not contain those two columns. The current application code and Prisma schema expect them. After a full restore, reapply the documented schema with:

```bash
npm run db:push
```

`Question.active` and `Question.auditStatus` are documented in `docs/DATABASE.md`. Do not use `--accept-data-loss` unless the target is a disposable branch.

## Option A: Restore the verified full backup

Restore into a clean database or Neon branch:

```bash
/opt/homebrew/Cellar/libpq/18.6/bin/pg_restore \
  --dbname "$DATABASE_URL" \
  --clean \
  --if-exists \
  --exit-on-error \
  reports/english-question-bank-audit/backup/pre-audit-full-db.dump
```

Then reapply the current schema:

```bash
npm run db:push
```

After restore, verify the scoped rows in a temporary checkout/worktree so the immutable baseline in the evidence package is not overwritten:

```bash
npx tsx scripts/english-audit/extract-baseline.ts
shasum -a 256 reports/english-question-bank-audit/baseline/questions.jsonl
```

Expected:

```text
7b2b8048a5792a520a4218550d8173e6db4104f4eacb926af688c895f93bc5c0
```

The baseline extractor intentionally excludes `active` and `auditStatus`, so this hash remains valid after the schema is reapplied.

## Option B: Restore only the scoped question rows

Use the rollback SQL generated from the live database immediately before the first write:

```text
reports/english-question-bank-audit/repairs/rollback.sql
```

It restores `topic`, `question`, `options`, `correctAnswer`, `explanation`, `active`, and `auditStatus` for all `11,750` audited rows. Every row's pre-repair state was `active = TRUE` and `auditStatus = 'UNREVIEWED'`. It does not alter IDs, source metadata, relationships, history, or `updatedAt`.

Review the file before execution. Apply it with a transaction:

```bash
psql "$DATABASE_URL" \
  --single-transaction \
  --set ON_ERROR_STOP=on \
  --file reports/english-question-bank-audit/repairs/rollback.sql
```

`reports/english-question-bank-audit/baseline/rollback.sql` is also available. It restores every original content/metadata field from the immutable baseline but predates the `active`/`auditStatus` columns, so it does not reset those two fields. Do not rely on it alone when reverting the soft deactivations.

`reports/english-question-bank-audit/repairs/resume-rollback.sql` covers only the `10,150` rows replayed during the resumed apply. Use it only for a partial rollback of the resume phase.

After a scoped rollback, verify with the same baseline extraction and hash check described in Option A. Additionally confirm:

```text
active = TRUE for all 11,750 scoped rows
auditStatus = 'UNREVIEWED' for all 11,750 scoped rows
```

## Post-rollback checks

- Total scoped rows: `11,750`.
- Baseline content hash matches `7b2b8048a5792a520a4218550d8173e6db4104f4eacb926af688c895f93bc5c0`.
- No new rows were created by the rollback.
- Application typecheck, lint, tests, and targeted audit gates still pass.
- Document the rollback time, operator, target database, and verification result.

## Residual risk

- E2E activity after the repair created new users and attempts in the target database. A full backup restore will remove those later records. The scoped row rollback avoids that loss.
- Related-table counts in `post-repair/verification.json` are repair-time values and will not match a database after later user activity.
- Code and report artifacts remain in the working tree unless separately reverted; rollback of the database does not revert code changes.
