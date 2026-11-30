# Executive summary — all-subjects MCQ forensic audit

Generated from the read-only inventory in `inventory-summary.json`, the
deterministic scan in `machine-scan-summary.json`, and the retained prior audit
evidence under `reports/english-question-bank-audit/` and
`reports/question-bank-forensic-audit/`.

**Execution boundary:** investigation and evidence collection only. No question,
attempt, score, status, answer key or explanation was modified by this audit
phase. No commit or deploy was made.

## 1. Authoritative inventory

| Dimension | Count |
|---|---:|
| Total `Question` rows discovered | 51,272 |
| Eligible MCQs (`questionType = SINGLE_CHOICE`) | 51,272 |
| Excluded records | 0 |
| Subjects | 17 |
| Topics | 650 |
| Exam ecosystems | 2 |
| Exam categories referenced by questions | 2 (+ uncategorized) |
| Exams with question links | 5 |
| Exam papers | 53 |
| Questions with ≥1 historical attempt | 1,443 |
| Total historical attempts | 1,875 |

Every discovered row is `SINGLE_CHOICE`, so no record was excluded on format
grounds. The earlier notion of "exclusions" refers only to which *prior audit*
a row belonged to, not to audit eligibility in this all-subjects pass.

Inventory CSV: `COMPLETE-DATABASE-INVENTORY.csv`
SHA-256: `395a3537bab72644aa0c3fddf40678796397cbf4e9e61087c3dd98603e8f79d7`

## 2. Scope reconciliation (no invented totals)

| Scope partition | Rows | Basis |
|---|---:|---|
| Prior English audit subjects `602` + `4959` | 11,750 | All rows in those two subjects |
| Prior non-English scope: non-English subjects, `BANGLA` or `BILINGUAL` text | 31,135 | Retained non-English audit inventory |
| Previously unscoped: non-English subjects, `ENGLISH` text | 8,387 | Newly brought into all-subjects scope |
| **All-subjects total** | **51,272** | Exact database row count |

`11,750 + 31,135 + 8,387 = 51,272`. The complete database inventory reconciles
exactly with the sum of the two prior scopes and the newly scoped rows.

### Ecosystems

| Ecosystem | Rows |
|---|---:|
| BCS | 27,881 |
| BANGLADESH_BANK | 23,391 |

### Languages

| Language | Rows |
|---|---:|
| BANGLA | 19,194 |
| BILINGUAL | 13,171 |
| ENGLISH | 18,907 |

No row was excluded because of language. Cross-language BCS/Bangladesh Bank
coverage is preserved and is **not** treated as a duplicate defect.

### Active / inactive and audit status

| Active | Rows |
|---|---:|
| true | 49,832 |
| false | 1,440 |

| `auditStatus` | Rows |
|---|---:|
| VERIFIED_VALID | 16,706 |
| REPAIRED | 4,428 |
| DUPLICATE_CANDIDATE | 14,194 |
| NEEDS_HUMAN_REVIEW | 6,246 |
| INVALID | 1,311 |
| UNREVIEWED | 8,387 |

The `auditStatus` column is a historical label. It is not a runtime filter and
is not, by itself, proof of academic correctness (see
`SCORING-AND-APPLICATION-REGRESSION.md`).

### Exam category and provenance

| Exam category | Rows |
|---|---:|
| BCS | 5,609 |
| Bank | 1,443 |
| UNCATEGORIZED | 44,220 |

| Paper provenance | Rows |
|---|---:|
| CURATED | 6,957 |
| UNKNOWN | 95 |
| NO_PAPER | 44,220 |

No `ExamPaper` row is marked verified. Claims that any question is a verified
past-year paper question are therefore **not** supported by the database alone.

## 3. Deterministic gate result

The canonical repository gate (`scripts/qb-forensics/import-gate.ts`, `scanMca`)
was executed against every row, together with explicit structural, math,
Unicode and taxonomy checks.

| Gate verdict | Rows |
|---|---:|
| ACCEPT | 49,742 |
| REJECT | 1,530 |

2,153 distinct rows carry at least one gate finding. Key finding volumes:

| Finding code | Count |
|---|---:|
| EMBEDDED_QA_BLOCK | 3,209 |
| ANSWER_MISMATCH | 1,173 |
| BARE_LETTER_ANSWER | 936 |
| NON_NFC | 748 |
| VISUAL_ORDER_BANGLA | 271 |
| EMPTY_OPTION | 195 |
| DUPLICATE_OPTION | 179 |
| EMPTY_QUESTION | 36 |
| MATH_LITERAL_LATEX | 299 |
| MATH_UNBALANCED_DOLLAR | 57 |
| MATH_KATEX_ERROR | 11 |

These are deterministic detections, not academic verdicts. Every finding row in
the per-issue CSVs is marked `verificationStatus = UNVERIFIED` and
`repairApplied = NO` until independent evidence is recorded.

## 4. Prior verification evidence retained

| Scope | Evidence | Status |
|---|---|---|
| English subjects (11,750) | `reports/english-question-bank-audit/semantic-review/complete-results-manifest.json` | 40/40 chunks complete, 11,750 IDs, 0 missing, 0 duplicate; 1,818 flagged findings, 9,932 coverage markers |
| Non-English subjects (31,135) | `reports/question-bank-forensic-audit/semantic-review/results/` | 492 rows AI-checked (320 agree, 94 disagree, 78 uncertain), 30,643 unchecked |
| All subjects (51,272) | This report directory | Full inventory + deterministic scan complete; AI triage pipeline under construction |

AI second opinions are recorded separately from independent verification. An
AI-only `AGREES` or `DISAGREES` result is **never** counted as authoritative
academic verification.

## 5. Highest-risk problems requiring attention

1. **P0 answer mapping** — 1,173 `ANSWER_MISMATCH` and 936 `BARE_LETTER_ANSWER`
   findings. Each requires an independent subject-specific determination before
   any key is changed.
2. **P0 structural integrity** — 195 `EMPTY_OPTION`, 36 `EMPTY_QUESTION`,
   10 `WRONG_OPTION_COUNT` findings. These records may not function in every
   exam workflow.
3. **P1 math rendering** — 299 `MATH_LITERAL_LATEX`, 57 `MATH_UNBALANCED_DOLLAR`,
   11 `MATH_KATEX_ERROR` findings. Rendering may change mathematical meaning;
   `rawMath` must be respected.
4. **P1 Unicode** — 748 non-NFC rows and 271 Bangla visual-order findings. NFC
   normalization is safe only when it preserves semantic content and is never a
   substitute for academic verification.
5. **Application risk** — grading compares display strings, `auditStatus` is not
   filtered at runtime, and the exam submission transaction fails under load on
   the pooled Neon endpoint (`P2028`). See the two dedicated regression reports.

## 6. Honest completion statement

- **Complete:** full-database inventory, per-question disposition via the
  deterministic gate, scope reconciliation, structural/math/Unicode/taxonomy
  finding extraction, lifecycle tracing, and root-cause analysis of both E2E
  failures.
- **In progress:** AI second-opinion triage across all 51,272 rows, and
  authoritative-source verification of high-risk factual claims.
- **Not complete:** independent academic verification of every eligible MCQ and
  any substantive database repair. No repair is authorized or applied in this
  phase.

The final reconciliation in `FINAL-RECONCILIATION.md` reports these states
explicitly rather than claiming full academic clearance.
