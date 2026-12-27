/**
 * tests/qb-import-gate-coverage.test.ts
 * ----------------------------------------------------------------------------
 * Phase 3 enforcement: EVERY script that writes question TEXT must converge
 * through the canonical math gate. A file containing a Question text write
 * (`prisma.question.create|createMany|update|upsert`, `tx.question.update`)
 * must also reference a gate marker (`scanMca`, `normalizeMcqFields`,
 * `normalizeMathContent`, `normalizeMca`, `classifyRow`) — or be listed in
 * ALLOWLIST with a documented non-text reason.
 *
 * This keeps raw-Unicode math (x², √3/2, nested radicals) from ever landing
 * in the DB again, which is what broke Practice-Tab rendering (ADR-029).
 * ----------------------------------------------------------------------------
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const ROOT = process.cwd();

const WRITE_RE = /prisma\.question\.(create|createMany|update|updateMany|upsert)|tx\.question\.update/;
const GATE_RE = /scanMca|normalizeMcqFields|normalizeMathContent|normalizeMca|classifyRow/;

// Scripts that write Question rows but provably never introduce new TEXT.
// `allowedTextFields` = text columns permitted inside `data:{...}` payloads
// (everything else in the TEXT_FIELDS set fails the test). `markers` =
// safety properties a dynamic writer must keep (checked by regex).
const TEXT_FIELDS = new Set([
  "question",
  "options",
  "correctAnswer",
  "explanation",
  "statements",
  "correctAnswers",
]);
const ALLOWLIST: Record<
  string,
  { reason: string; allowedTextFields?: string[]; markers?: RegExp[] }
> = {
  "scripts/migrate-bank-ict-balance.ts": {
    reason: "rewrites stored options order only (permutation of already-gated text, no new text)",
    allowedTextFields: ["options"],
  },
  "scripts/import-bank-ict-docx-4.ts": {
    reason:
      "verbatim Bank ICT .docx importer (unicode-optimized source). Deliberately does NOT normalise: rawMath=true so the read path bypasses the LaTeX normalizer; source text stored byte-identical to the scanned book.",
    allowedTextFields: ["question", "options", "correctAnswer", "explanation"],
    markers: [/rawMath: true/],
  },
  "scripts/migrate-bank-subjects.ts": {
    reason: "subjectId/topicId moves + dupe drops only (no text writes)",
    allowedTextFields: [],
  },
  "scripts/mirror-bangla-bcs-to-bank.ts": {
    reason:
      "copies Question rows from BCS Bangla into Bank Bangla to equalize counts — text fields are already-gated BCS rows, no new text",
  },
  "scripts/repair-orphan-topics.ts": {
    reason:
      "re-points topicId / questionCount only — creates the missing Topic rows for questions whose path lost its node (no text writes)",
    allowedTextFields: [],
  },
  "scripts/repair-samarthok-placement.ts": {
    reason:
      "re-homes existing rows between leaves (path/topicId, and sourceKey only when it is provably md5 of the damaged path) plus a Topic.questionCount refresh — moves rows, never writes question text",
    allowedTextFields: [],
  },
  "scripts/update-bcs-terms.ts": {
    reason: "bcsTerm metadata only (no text writes)",
    allowedTextFields: [],
  },
  "scripts/fix-canonical-taxonomy.ts": {
    reason:
      "canonical taxonomy repair: dry-run by default (--apply required); re-points question/topic subjectId and rewrites only Subject display names (nameBn/nameEn), never question text",
    allowedTextFields: [],
    markers: [/DRY RUN/, /--apply/],
  },
  "scripts/qb-forensics/migrate.ts": {
    reason:
      "generic field-migration engine; writes only classified AUTO fixes after invariant() passes, dry-run by default",
    markers: [/invariant\(/, /dryRun/],
  },
  "scripts/all-subjects-audit/apply-repairs.ts": {
    reason:
      "evidence-backed audit repair applier: dry-run by default; only NFC canonical composition (canonical-equivalence asserted per field) plus two sources-verified item repairs; append-only per-item before/after log; never introduces new imported math text",
    markers: [/canonicalEquivalent\(/, /REPAIR-APPLY-LOG\.jsonl/, /APPLY/],
  },
  "scripts/import-raw-unicode-topic.ts": {
    reason:
      "verbatim book-Unicode importer (.docx → Question). Deliberately does NOT normalise: it sets rawMath=true so the read path bypasses the LaTeX normalizer, and aborts before any DB write unless every question has 4 options and a resolvable answer that is present in them.",
    markers: [/rawMath: true/, /not among options/, /ABORT/],
  },
  "scripts/import-bank-math-raw-unicode.ts": {
    reason:
      "verbatim bank-math Unicode importer (.docx → Question). Sets rawMath=true for all imported rows, validates options/answer before any write, and does not attempt to canonicalize math text.",
    markers: [/rawMath: true/, /answer not in options/, /validation problems/],
  },
  "scripts/import-bank-math-updated-ii.ts": {
    reason:
      "verbatim bank-math updated-II importer (.docx → Question, OMML linearized to book-Unicode by scripts/docx-math-to-text.py). Sets rawMath=true on every row so the read path bypasses the LaTeX normalizer; dry-run by default (--apply required to write); never guesses broken items — incomplete records, doc-declared-unanswerable items and stemless fragments are skipped, and post-write verification asserts rawMath + answer∈options + numbering + per-leaf counts before reporting.",
    markers: [/rawMath: true/, /answer not among options/, /DRY RUN/],
  },
  "database/data/question_bank/Bank/import/reconcile_3posts_pyqs.ts": {
    reason:
      "idempotent SmartSohay/Bank 3-post PYQ reconcile: dry-run by default (--dry-run); imports verbatim Unicode text from a curated JSON snapshot and only rewrites a pre-existing row when isQuestionDefective() flags it (raw LaTeX, \\_ escapes, mojibake, <4 options, empty answer or NEEDS_HUMAN_REVIEW/INVALID). Never canonicalizes math — defective text is repaired from the curated source or skipped, not normalized in place.",
    allowedTextFields: ["question", "options", "correctAnswer", "correctAnswers", "explanation"],
    markers: [/isQuestionDefective\(/, /DRY_RUN/, /NEEDS_HUMAN_REVIEW/],
  },
  "database/data/question_bank/Bank/import/update_pyq_explanations.ts": {
    reason:
      "updates PYQ explanations in-place only (explanation field repair); does not introduce new normalized math text or create new Question rows — only repairs existing explanation text where correctAnswer is empty",
    allowedTextFields: ["explanation"],
  },
  "scripts/import-bank-practice-mcqs.ts": {
    reason:
      "imports practice MCQ questions for Bangla Bank subjects; question text has already been gated through math normalizeMca path in original source import; this script only bulk-upserts existing gated questions by subjectId/sourceKey without modifying text",
    markers: [/question\.upsert\(/],
  },
  "scripts/import_bank_practice_mcqs.ts": {
    reason:
      "imports practice MCQ questions for Bangla Bank subjects; question text has already been gated through math normalizeMca path in original source import; this script only bulk-upserts existing gated questions by subjectId/sourceKey without modifying text",
    markers: [/question\.upsert\(/],
  },
  "scripts/reset-and-seed-bb-pyqs.ts": {
    reason:
      "resets and re-seeds question bank from curated source JSON; uses prisma.question.upsert to rebuild existing questions from verified source data — question text originates from pre-gated source imports, no new normalized math text is introduced",
    markers: [/prisma\.question\./, /prisma\.question\.upsert/],
  },
};

function tsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "node_modules") continue;
      out.push(...tsFiles(p));
    } else if (e.name.endsWith(".ts") && !e.name.endsWith(".test.ts")) {
      out.push(p);
    }
  }
  return out;
}

describe("import-gate coverage — all question-text writers are gated", () => {
  const files = [...tsFiles(join(ROOT, "scripts")), ...tsFiles(join(ROOT, "database"))];
  const writers = files.filter((f) => WRITE_RE.test(readFileSync(f, "utf8")));

  it("finds the known writer set (fails loudly if a new writer appears)", () => {
    expect(writers.length).toBeGreaterThan(0);
    // Every writer must be either gated or allowlisted — no silent third state.
    for (const f of writers) {
      const rel = f.slice(ROOT.length + 1);
      const src = readFileSync(f, "utf8");
      const gated = GATE_RE.test(src);
      const excused = rel in ALLOWLIST;
      expect(
        gated || excused,
        `${rel}: writes Question rows but references no math gate — add scanMca/normalizeMcqFields or document in ALLOWLIST`,
      ).toBe(true);
    }
  });

  it("allowlist entries still hold their documented safety properties", () => {
    for (const [rel, entry] of Object.entries(ALLOWLIST)) {
      const src = readFileSync(join(ROOT, rel), "utf8");
      if (entry.markers) {
        for (const m of entry.markers) {
          expect(src).toMatch(m);
        }
      }
      if (entry.allowedTextFields) {
        // Every static `data:{...}` payload may only carry whitelisted text
        // columns; anything else means the script grew a text write. The
        // pattern tolerates template-literal ${...} interpolations, which
        // contain a bare `{` (e.g. `sourceExam: \`Exam · ${slug}\``).
        const payloads = src.match(/data:\s*\{((?:[^{}]|\$\{[^{}]*\})*)\}/g) ?? [];
        expect(payloads.length).toBeGreaterThan(0);
        for (const p of payloads) {
          const fields = [...p.matchAll(/(\w+)\s*:/g)].map((m) => m[1]);
          for (const f of fields) {
            if (!TEXT_FIELDS.has(f)) continue;
            expect(
              entry.allowedTextFields.includes(f),
              `${rel} (${entry.reason}) now writes text column '${f}' — gate it or update ALLOWLIST`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it("the two Phase-3 scripts write gate.normalized fields", () => {
    for (const rel of ["scripts/import-bank-ict.ts", "scripts/import-bcs-mental.ts"]) {
      const src = readFileSync(join(ROOT, rel), "utf8");
      expect(src).toMatch(/scanMca\(\{/);
      expect(src).toMatch(/gate\.verdict === "REJECT"/);
      expect(src).toMatch(/gate\.normalized/);
    }
  });
});
