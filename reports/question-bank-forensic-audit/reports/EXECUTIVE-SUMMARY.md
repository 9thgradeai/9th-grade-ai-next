# Executive summary — non-English BCS & Bangladesh Bank question banks

Generated: 2026-11-30T08:47:03.922Z

## Authoritative inventory

- Database subjects: 17 (15 in scope, 2 English subjects audited separately).
- Total Question rows: 51,272.
- Eligible non-English rows: 31,135.
- Excluded English-subject rows: 11,750 (subjects 602, 4959).
- Excluded non-Bengali rows in in-scope subjects: 8,387.

## Dispositions

- DUPLICATE_CANDIDATE: 14,194
- NEEDS_HUMAN_REVIEW: 4,760
- VERIFIED_VALID: 11,296
- INVALID: 375
- REPAIRED: 510

Critical/high severity rows: 2005. Deactivations applied (INVALID only): 375. Deterministic repairs applied: 611 (verified: 611); rows with a final REPAIRED disposition: 510 (the remainder were repaired but routed to INVALID or human review because other defects persisted).

## Verification evidence

- Full pre-audit logical backup verified: see BACKUP-ROLLBACK.md.
- Immutable row-level baseline verified before writes: 31,135 rows.
- Repository import gate (scanMca) run on every eligible row after repairs: 30760 ACCEPT / 375 REJECT.
- AI independent triage: 320 agree, 94 disagree, 78 uncertain, 30643 unchecked.

## Residual uncertainty

The AI triage is a second opinion, not an authoritative factual source. Rows with conflicting evidence, low confidence, missing source provenance, or time-sensitive facts remain NEEDS_HUMAN_REVIEW. No answer was changed solely on model output. No authoritative-source verification was fabricated.
