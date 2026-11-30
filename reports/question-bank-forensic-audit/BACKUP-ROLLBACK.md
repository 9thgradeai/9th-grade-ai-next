# Backup and rollback — non-English question-bank forensic audit

## Verified backup

| Item | Value |
|---|---|
| Database | Neon `neondb` at `ep-empty-mouse-avz32yjd-pooler.c-11.us-east-1.aws.neon.tech` (direct endpoint used for dumps) |
| Server | PostgreSQL 18.7 |
| Backup file | `reports/question-bank-forensic-audit/backup/pre-audit-full-db.dump` |
| Format | PostgreSQL custom (`pg_dump -Fc --no-owner --no-privileges`) |
| Client | `/opt/homebrew/Cellar/libpq/18.6/bin/pg_dump` (PostgreSQL 18; default pg_dump 16 cannot read this server) |
| SHA-256 | `9583e5bf2bc0b3e39f31b0fb0383a3369e5ac6752af18f05bcbec488dd15bd80` |
| Verification | `pg_restore --list` succeeded with 814 catalog entries |

The backup was taken **before any non-English audit write**. It is a full logical dump of the production database, so it also covers the already-audited English subjects and all relations (attempts, bookmarks, progress, exams).

## Immutable baseline

| File | SHA-256 |
|---|---|
| `baseline/questions.jsonl` | `16d47887f671000754c07c81d2d2d542190e7ba612bb6ff554f56df1f73ba097` |
| `baseline/counts.json` | `67da711800cbfb0882e53d713e85ab8876e42fdf37f2da05b22f6de91f0002f3` |
| `baseline/ineligible-questions.csv` | `ba9aad834a5cf17789bb238f1c708b5b21dbad6a660d7ba1ada14708e98ae475` |
| `baseline/rollback.sql` | `651a879c175747adcb987d8e07822584d43dc798e231dcffd678e2cbfea2b7d3` |
| `baseline/eligibility.json` | `57d043dc328dcecba8440c87732f04d3f096c83d2d3bfa155acc95c1a17b5ee3` |
| `baseline/manifest.json` | See file for per-file byte counts and backup hash |

Baseline eligibility: 31,135 rows across 15 in-scope subjects. Excluded: 11,750 rows in the separately audited English subjects `602` and `4959`, and 8,387 rows in in-scope subjects with no Bengali Unicode in the audited content fields. No rows were deleted.

`baseline/rollback.sql` restores every eligible row's pre-repair content, `auditStatus`, and `updatedAt`. It was generated before repairs and is independent of the later repair log.

## Repair rollback

`repairs/rollback.sql` contains one `UPDATE` per actually repaired row, generated from the same immutable baseline. `repairs/apply-log.jsonl` records every applied change with before/after values and reason; `repairs/verification.jsonl` records post-repair checks.

## Final-disposition rollback

`finalize/rollback.sql` reverses the 31,135 `auditStatus`/`active`/`updatedAt` changes made by the final-disposition pass. `finalize/conflict-resolution.jsonl` and its appended statements in the same rollback file cover the 101 repaired rows whose dispositions were corrected after the conflict-key bug was found. `finalize/verification.jsonl` records the 31,135 post-write checks (0 failed).

To undo **only** the audit's writes while preserving later application writes, run the rollback scripts in reverse order:

```bash
set -a; source .env.local; set +a
DIRECT_URL=$(node -e 'const u=new URL(process.env.DATABASE_URL);u.hostname=u.hostname.replace("-pooler","");process.stdout.write(u.toString())')
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f reports/question-bank-forensic-audit/finalize/rollback.sql
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f reports/question-bank-forensic-audit/repairs/rollback.sql
```

`baseline/rollback.sql` is the single-step equivalent: it restores every eligible row's pre-repair content, `auditStatus`, `active`, and `updatedAt` directly from the immutable baseline.

## Recovery options

### Option A — reverse only the deterministic repairs and final dispositions (preferred)

```bash
set -a; source .env.local; set +a
DIRECT_URL=$(node -e 'const u=new URL(process.env.DATABASE_URL);u.hostname=u.hostname.replace("-pooler","");process.stdout.write(u.toString())')
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f reports/question-bank-forensic-audit/finalize/rollback.sql
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f reports/question-bank-forensic-audit/repairs/rollback.sql
```

The scripts are idempotent with respect to content: they set the recorded pre-change values explicitly. Run them against the direct endpoint (pooled sessions are prone to `P2028` under long scripts).

### Option B — full database restore

```bash
set -a; source .env.local; set +a
DIRECT_URL=$(node -e 'const u=new URL(process.env.DATABASE_URL);u.hostname=u.hostname.replace("-pooler","");process.stdout.write(u.toString())')
/opt/homebrew/Cellar/libpq/18.6/bin/pg_restore --dbname="$DIRECT_URL" --clean --if-exists --no-owner --no-privileges reports/question-bank-forensic-audit/backup/pre-audit-full-db.dump
```

This is destructive to all later writes. Use only as a last resort, after preserving any newer application data.

### Option C — Neon point-in-time restore / branch

Create a Neon branch from the pre-audit timestamp recorded in `baseline/counts.json` (`capturedAt`), then verify counts against the baseline manifest before switching traffic.

## Transaction note

Prisma interactive transactions over the pooled Neon endpoint fail here with `P2028: Transaction not found` (the same root cause previously seen in E2E submission testing). The repair script therefore uses **single atomic SQL statements per 100-row batch** over the direct endpoint, with an explicit pre-update conflict check and resumable apply log. This preserves batch atomicity without relying on interactive transactions.
