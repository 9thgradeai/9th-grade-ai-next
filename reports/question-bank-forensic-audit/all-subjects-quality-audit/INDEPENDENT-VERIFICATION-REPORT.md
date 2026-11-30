# Independent verification report

## 1. Verification status definitions

| Status | Meaning | Counted as academic proof? |
|---|---|---|
| `AI_TRIAGED` | A model returned a structured second opinion | No |
| `INDEPENDENTLY_VERIFIED` | A person or deterministic method independent of the stored key confirmed the result (e.g. manual calculation with shown work) | Yes, for the specific claim |
| `VERIFIED_BY_AUTHORITATIVE_SOURCE` | A named, dated credible source supports the precise claim | Yes |
| `HUMAN_REVIEW_REQUIRED` | Evidence conflicts or is insufficient; a subject specialist must decide | No |
| `UNVERIFIED` | No independent evidence recorded yet | No |

Every finding CSV uses `verificationStatus = UNVERIFIED` and
`repairApplied = NO` unless a row appears in `FACTUAL-SOURCE-VERIFICATION.csv`
with a stronger status.

## 2. Verification hierarchy applied

1. **Deterministic gate** (`scanMca`) — proves structural or formatting defects,
   not academic correctness.
2. **Independent calculation** — used for mathematical items; result is derived
   from first principles and recorded in the AI triage `reason` field, but a
   model's calculation is still only `AI_TRIAGED` until a human or authoritative
   reference checks it.
3. **Authoritative sources** — used for historical, literary, banking and
   factual claims; recorded with source title, publication date, verification
   date and precise supported claim.
4. **AI second opinion** — never sufficient on its own to change an answer key.

## 3. Confirmed authoritative verifications

Two high-risk AI disagreements were independently researched with Exa via
`agent-reach`. Both demonstrate why AI output cannot be accepted as proof:

### Question 32630 — Mujibnagar Advisory Council

- AI answer: `M. Mansur Ali` (confidence 0.8), flagged as high-risk disagreement.
- Sources: The Hindu archive (1971-09-10), Prothom Alo 1971 diary (2021-09-09),
  Prothom Alo English (2021-04-06), Wikipedia Provisional Government reference
  table (retrieved 2026-11-30).
- Result: `Manoranjan Dhar` is supported as an Advisory Council member.
  `M. Mansur Ali` was a cabinet minister (Finance), not an Advisory Council
  member. The stored answer's "and also d" clause is therefore defective.
- Status: `VERIFIED_BY_AUTHORITATIVE_SOURCE` for the ambiguity; the AI's chosen
  answer is rejected.
- Proposed correction: restrict the key to option **c** and correct the
  explanation. **Not applied.**

### Question 32636 — tea plantation workers' language

- AI answer: `Kuki` (confidence 0.8), flagged as high-risk disagreement.
- Sources: Dhaka University Journal of Linguistics (2011-01-18), Daily Star
  (2019-02-21), Dhaka Tribune (2021-02-21).
- Result: `Deshwali` is supported as the common tea-workers' language, matching
  the stored key. However `Deshwali` is absent from the four supplied options,
  so the item has `NO_VALID_ANSWER_AMONG_OPTIONS`.
- Status: `VERIFIED_BY_AUTHORITATIVE_SOURCE` for the factual claim; the AI's
  chosen answer is rejected.
- Proposed correction: add a verified `Deshwali` option or retire the item.
  **Not applied.**

Both rows are recorded in `FACTUAL-SOURCE-VERIFICATION.csv` with full evidence.

## 4. What is *not* independently verified

- The remaining high-risk P0 disagreements produced by the triage pipeline are
  `AI_TRIAGED` only. They are queued for subject-specific independent review.
- All 1,173 deterministic `ANSWER_MISMATCH` findings are documented findings,
  not confirmed wrong answers. Some already show signs of being display-string
  false positives (e.g. `"b. 2$\\sqrt{14}$ $cm^{2}$"` vs the rendered option),
  which is precisely why an authoritative decision is required.
- No claim is certified as a verified past-year question: all 53 `ExamPaper`
  rows have `verified = false`, and 44,220 questions have no paper linkage.
- The 611 NFC repairs from the prior non-English audit are formatting-only
  fixes; they are not academic corrections.

## 5. Coverage accounting

| Verification layer | Rows | Status |
|---|---:|---|
| Full deterministic scan | 51,272 | Complete (`UNVERIFIED` disposition assigned) |
| Prior English AI triage | 11,750 | `AI_TRIAGED` (40/40 chunks, 0 missing) |
| Prior non-English AI triage | 492 | `AI_TRIAGED` |
| All-subjects P0 AI triage | See `AI-TRIAGE-COMPLETION-REPORT.md` | In progress |
| Authoritative-source verification | 2 | `VERIFIED_BY_AUTHORITATIVE_SOURCE` |
| Independent human academic verification | 0 | Not performed in this phase |
| Repairs applied in this phase | 0 | Strict read-only boundary |

This report deliberately does not claim that the question bank is academically
cleared. It records exactly which claims have evidence and which remain open.
