# Final reconciliation — all-subjects MCQ forensic audit

Snapshot: 51,272-row read-only inventory (`inventory-summary.json`,
`inventoryCsvSha256 = 395a3537bab72644aa0c3fddf40678796397cbf4e9e61087c3dd98603e8f79d7`).
This report records actual state, not a target.

## 1. Inventory reconciliation

| Item | Count |
|---|---:|
| Total `Question` rows discovered | 51,272 |
| Eligible MCQs (`SINGLE_CHOICE`) | 51,272 |
| Excluded records | 0 |
| Active | 49,832 |
| Inactive | 1,440 |
| Subjects | 17 |
| Topics | 650 |
| Exam ecosystems | 2 |
| Questions with historical attempts | 1,443 |
| Attempts linked to a question ID | 1,875 |
| All `QuestionAttempt` rows (incl. unlinked) | 2,266 |
| Inventory CSV rows | 51,272 |

Post-audit read-only DB check confirmed `Question = 51,272`,
`active = 49,832`, `inactive = 1,440`, `ExamPaper = 53` — unchanged from the
baseline snapshot.

Scope identity: `11,750 + 31,135 + 8,387 = 51,272` (English subjects / prior
non-English scope / newly scoped English-language rows in non-English subjects).

## 2. Disposition of every eligible record

Every one of the 51,272 rows received a documented disposition through the
read-only deterministic scan:

| Disposition | Rows | Meaning |
|---|---:|---|
| Gate `ACCEPT`, no finding | 49,119 | Passed canonical gate and structural/math/Unicode/taxonomy checks |
| Gate `ACCEPT` with finding(s) | 1,623 | Non-fatal findings only (e.g. NON_NFC, VISUAL_ORDER_BANGLA, BARE_LETTER_ANSWER where resolvable) |
| Gate `REJECT` | 1,530 | At least one fatal deterministic finding |
| **Total** | **51,272** | — |

`49,119 + 1,623 + 1,530 = 51,272`. All deterministic findings are marked
`UNVERIFIED`; a deterministic finding is evidence of a defect, not academic
proof.

## 3. Repair-manifest classification

`REPAIR-MANIFEST.csv` contains 51,180 rows (every question with at least one
finding, including taxonomy findings):

| Classification | Rows |
|---|---:|
| NEEDS_TAXONOMY_REVIEW | 29,078 |
| CONFIRMED_DEFECT_PENDING_ACADEMIC_VERIFICATION | 20,735 |
| NEEDS_HUMAN_REVIEW | 1,367 |

| Severity | Rows |
|---|---:|
| CRITICAL | 1,209 |
| HIGH | 288 |
| MEDIUM | 33 |
| LOW | 49,650 |

1,437 manifest rows have historical attempts; all are flagged
`preserveAttempts = YES`. Every manifest row is `repairApplied = NO` **in this
frozen pre-repair snapshot**; the 440 applied repairs are recorded separately
in `REPAIR-APPLY-LOG.jsonl` and in `post-repair/REPAIR-MANIFEST.csv`.

## 4. Historical audit labels (not academic verification)

| `auditStatus` | Rows |
|---|---:|
| VERIFIED_VALID | 16,706 |
| REPAIRED | 4,428 |
| DUPLICATE_CANDIDATE | 14,194 |
| NEEDS_HUMAN_REVIEW | 6,246 |
| INVALID | 1,311 |
| UNREVIEWED | 8,387 |

These labels are retained as provenance. They are not runtime filters and are
not, by themselves, independent academic verification.

## 5. AI triage accounting

| Layer | Rows | Status |
|---|---:|---|
| Prior English AI triage | 11,750 | `AI_TRIAGED`, complete (40/40 chunks) |
| Prior non-English AI triage | 492 | `AI_TRIAGED`; 30,643 unchecked in that scope |
| All-subjects P0 AI triage (resumed checkpoint) | 164 | `AI_TRIAGED`, 22 valid batch files (47 overlap English, 1 overlap non-English) |
| **Distinct rows with any AI second opinion** | **12,358** | `AI_TRIAGED` only |
| Rows with no AI second opinion | 38,914 | `UNVERIFIED` beyond deterministic disposition |

The P0 queue has 1,345 rows; 1,181 remain unchecked. P1 and all-subject triage
has not started. The resume is paused by an external Groq daily-token quota
(`RATE-LIMIT-NOTE.md`), not by missing checkpoint evidence. The pipeline now
honours full `Retry-After` on HTTP 429 and remains resumable from its files.

## 6. Independent verification accounting

| Status | Rows |
|---|---:|
| `VERIFIED_BY_AUTHORITATIVE_SOURCE` | 2 (questions 32630, 32636) |
| `INDEPENDENTLY_VERIFIED` | 0 |
| `HUMAN_REVIEW_REQUIRED` | 1,367 manifest rows + all AI high-risk disagreements |
| `AI_TRIAGED` only | 12,345 |
| `UNVERIFIED` (deterministic disposition only) | 38,925 |

The two authoritative verifications both rejected the AI's proposed answer,
demonstrating why AI output cannot be accepted as proof.

## 7. Repairs

After the read-only phase completed, the user explicitly authorized repairs.
The full per-item account is in `REPAIRS-APPLIED-REPORT.md`,
`REPAIR-DRY-RUN.json` and the append-only `REPAIR-APPLY-LOG.jsonl`.

| Repair class | Applied | Notes |
|---|---:|---|
| NFC canonical composition | 491 field changes / 438 questions | Canonical-equivalence asserted per field |
| Verified answer-key change | 1 (Q32630) | Authoritative sources; AI rejection overruled |
| Verified structural option repair | 1 (Q32636) | Authoritative sources; AI rejection overruled |
| Explanation rewrites | 0 | Not authorized |
| Soft deactivations | 0 | Not authorized |
| Deletes | 0 | Prohibited |
| Historical attempt changes | 0 | Prohibited; totals verified unchanged |
| Commit / deploy | 0 | All work uncommitted |

Exactly 440 questions changed, matching the apply log one-for-one. The frozen
root-level evidence describes the pre-repair snapshot; fresh post-repair
artifacts are in `post-repair/`. Prior audits' repairs are preserved verbatim:
English audit repairs are committed at `f7351c4`; the non-English audit's 611
NFC repairs and 375 soft-deactivations remain in the uncommitted working tree.

## 8. Quality gates

| Gate | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed (1 error in new test fixed; pre-existing warnings remain) |
| `npm run test` | 255 files, 2,259 tests passed |
| Evidence-integrity test | 27 tests passed (21 pre-repair + 6 applied-repair checks) |
| `npm run build` | Passed on retry after Next.js security advisory interruption |
| `npm run typecheck:tests` | 26 pre-existing errors in 11 unrelated files (not introduced here) |
| E2E | Two documented failures; both root-caused and unrelated to question data |

## 9. Honest completion statement

**Complete:** inventory, scope reconciliation, deterministic disposition of all
51,272 rows, per-finding CSVs, repair manifest (dry run), lifecycle and scoring
regression review, E2E root-cause analysis, two authoritative-source
verifications, evidence-integrity test artifact, and all quality gates listed.

**Not complete:** full AI triage coverage (P0 resume in progress; P1/P2 not
started), independent academic verification of every MCQ, and release readiness
while the two E2E failures remain.

This audit therefore does **not** certify the question bank as academically
clean. It provides the complete evidence base and a controlled, logged repair
path to that goal, with no fabricated completion claims. All writes were
authorized, per-item evidenced, and verified against a frozen rollback baseline.
