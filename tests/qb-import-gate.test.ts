/**
 * tests/qb-import-gate.test.ts
 * ----------------------------------------------------------------------------
 * Unit tests for the question-bank IMPORT GATE and the cleanup plan builder.
 *
 * The gate (scripts/qb-forensics/import-gate.ts) is the single source of truth
 * for "may this MCQ enter the database?" — it is used by the subject-wise
 * seeder, the BCS importer, and the one-time cleanup sweep. Everything here is
 * pure and side-effect free; no DB required.
 * ----------------------------------------------------------------------------
 */

import { describe, it, expect } from "vitest";
import { scanMca, normalizeField, normalizeMca, mcaSignature, dupSignature, type McaInput } from "../scripts/qb-forensics/import-gate";
import { buildRemovalPlan, type ScanRow } from "../scripts/clean-broken-questions";

function clean(over: Partial<McaInput> = {}): McaInput {
  return {
    question: "প্রশ্নটির সঠিক উত্তর কোনটি?",
    options: ["ক", "খ", "গ", "ঘ"],
    correctAnswer: "খ",
    explanation: "কারণ ABC.",
    ...over,
  };
}

describe("scanMca — multi-type gate", () => {
  it("accepts SINGLE_CHOICE by default", () => {
    const g = scanMca(clean());
    expect(g.verdict).toBe("ACCEPT");
  });

  it("rejects bad questionType", () => {
    const g = scanMca(clean({ questionType: "BAD_TYPE" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "BAD_QUESTION_TYPE")).toBe(true);
  });

  it("accepts MULTI_CHOICE with ≥2 correct answers", () => {
    const g = scanMca(clean({
      questionType: "MULTI_CHOICE",
      correctAnswers: ["খ", "গ"],
      correctAnswer: "",
    }));
    expect(g.verdict).toBe("ACCEPT");
    expect(g.normalized.correctAnswers).toEqual(["খ", "গ"]);
  });

  it("rejects MULTI_CHOICE with only 1 correct answer", () => {
    const g = scanMca(clean({
      questionType: "MULTI_CHOICE",
      correctAnswers: ["খ"],
      correctAnswer: "",
    }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "MULTI_TOO_FEW_ANSWERS")).toBe(true);
  });

  it("rejects MULTI_CHOICE when a correct answer is not an option", () => {
    const g = scanMca(clean({
      questionType: "MULTI_CHOICE",
      correctAnswers: ["খ", "অ"],
    }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "ANSWER_NOT_IN_OPTIONS")).toBe(true);
  });

  it("rejects STATEMENT_COMBINATION with <2 statements", () => {
    const g = scanMca(clean({
      questionType: "STATEMENT_COMBINATION",
      statements: ["Only one"],
      correctAnswers: [],
    }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "STATEMENT_TOO_FEW")).toBe(true);
  });

  it("accepts STATEMENT_COMBINATION with ≥2 statements", () => {
    const g = scanMca(clean({
      questionType: "STATEMENT_COMBINATION",
      statements: ["Statement A", "Statement B"],
      correctAnswers: [],
    }));
    expect(g.verdict).toBe("ACCEPT");
    expect(g.normalized.statements).toEqual(["Statement A", "Statement B"]);
  });

  it("derives correctAnswers from correctAnswer for legacy SINGLE_CHOICE", () => {
    const g = scanMca(clean());
    expect(g.normalized.correctAnswers).toEqual(["খ"]);
  });
});

function row(id: number, over: Partial<ScanRow> = {}): ScanRow {
  return {
    id,
    question: "প্রশ্নটির সঠিক উত্তর কোনটি?",
    options: ["ক", "খ", "গ", "ঘ"],
    correctAnswer: "খ",
    explanation: "কারণ ABC.",
    subjectName: "বাংলা ভাষা ও সাহিত্য",
    topic: "ভাষা",
    subtopic: "ব্যাকরণ",
    path: "01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা/ব্যাকরণ",
    ...over,
  };
}

// ---------------------------------------------------------------------------
// scanMca — fatal Unicode gate
// ---------------------------------------------------------------------------
describe("import gate: Unicode corruption is fatal", () => {
  it("rejects visual-order / cluster-split Bangla (the known corpus corruption)", () => {
    const g = scanMca(clean({ question: "বাংলােদেশর েকান িবভােগ জনসংখয্ার ঘনত্ব?" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "VISUAL_ORDER_BANGLA")).toBe(true);
  });

  it("rejects a sibling-Indic-script glyph mixed into Bangla (OCR glyph substitution)", () => {
    // Devanagari क + ि inside an otherwise-Bangla word (কোकिलকণ্ঠী).
    const g = scanMca(
      clean({
        question: "কোনটি দ্বন্দ্ব সমাস?",
        options: ["কোकिलকণ্ঠী", "রাতজাগা", "হাটেবাজারে", "মেনিমুখো"],
        correctAnswer: "হাটেবাজারে",
      }),
    );
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "FOREIGN_SCRIPT")).toBe(true);
  });

  it("does NOT flag the shared Bangla daṇḍa (।) as a foreign glyph", () => {
    const g = scanMca(clean({ explanation: "উভয় পদের অর্থ থাকে। এটি দ্বন্দ্ব।" }));
    expect(g.fatal.some((i) => i.code === "FOREIGN_SCRIPT")).toBe(false);
    expect(g.verdict).toBe("ACCEPT");
  });

  it("rejects a Sinhala න substituted for Bangla ন", () => {
    const g = scanMca(clean({ question: "কোনটি দ\u0D28্ত্য ধ্বনি?" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "FOREIGN_SCRIPT")).toBe(true);
  });

  it("rejects a Unicode replacement character anywhere", () => {
    const g = scanMca(clean({ correctAnswer: "ক\uFFFD" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "REPLACEMENT_CHAR")).toBe(true);
  });

  it("rejects mojibake (double-encoded UTF-8)", () => {
    const g = scanMca(clean({ question: "What is cafÃ© culture?" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "MOJIBAKE" || i.code === "DOUBLE_ENCODING")).toBe(true);
  });

  it("rejects control / invisible characters (but tolerates legit ZWJ)", () => {
    expect(scanMca(clean({ explanation: "a\u0000b" })).verdict).toBe("REJECT");
    expect(scanMca(clean({ question: "a\u200Bb" })).verdict).toBe("REJECT");
    // ZWJ in a Bangla conjunct is legitimate — never flagged by CONTROL_CHAR.
    const g = scanMca(clean({ explanation: "র\u200D্যাকিট ফলাফল" }));
    expect(g.fatal.some((i) => i.code === "CONTROL_CHAR")).toBe(false);
    expect(g.verdict).toBe("ACCEPT");
  });

  it("rejects option-markers leaking into an option (scaffold bleed)", () => {
    const g = scanMca(clean({ options: ["(ক) অবৈধ", "খ", "গ", "ঘ"] }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "OPTION_MARKER_LEAK")).toBe(true);
  });

  it("rejects a concatenated MCQ scaffold welded into the question (option lines + watermark)", () => {
    const g = scanMca(
      clean({
        question:
          "বাংলাদেশে মোট দেশজ উৎপাদনে কৃষিখাতের আবদান-_- \nA দ্বি-জাতি তন্ত্র \nB সামাজিক চেতনা \nC তসাম্প্রদায়িকতা \nD বাঙ্গালী জাতীয়তাবাদ বিসিএস প্রশ্ন ব্যাক ও সমাধান \nA ১৭ \nB ২০ \nC ১৮ \nD ২১",
      }),
    );
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "QUESTION_SCAFFOLD")).toBe(true);
  });

  it("rejects question text that itself carries the (ক)(খ) option markers", () => {
    const g = scanMca(clean({ question: "(ক) তামা (খ) ইস্পাত (গ) পিতল (ঘ) বর্ণ" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "QUESTION_SCAFFOLD")).toBe(true);
  });

  it("rejects two options holding the same value (unanswerable MCQ)", () => {
    const g = scanMca(
      clean({
        question: "বিশ্ব স্বাস্থ্য সংস্থা পোলিও টিকাদান কর্মসূচি কত সালে গ্রহণ করে?",
        options: ["১৯৭৮", "১৯৭৫", "১৯৭৮", "১৯৮৮"],
        correctAnswer: "১৯৭৮",
      }),
    );
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "DUPLICATE_OPTION")).toBe(true);
  });

  it("does NOT flag near-duplicate but distinct options", () => {
    const g = scanMca(clean({ options: ["বাংলা", "বাংলাদেশ", "বাঙালি", "বংগ"], correctAnswer: "বাংলাদেশ" }));
    expect(g.verdict).toBe("ACCEPT");
    expect(g.fatal.some((i) => i.code === "DUPLICATE_OPTION")).toBe(false);
  });

  it("rejects an explanation that carries another question's scaffold (option markers)", () => {
    const g = scanMca(
      clean({
        question: "কোন কবি 'মজলুম আদিব' ছদ্মনামে কবিতা লিখতেন?",
        explanation: "২৪.'বেতার, বিপত্বীক'-শব্দ দুটি কোন সমাসের উদাহরণ? (ক) নঞ তৎপুরুষ (খ) কর্মধারয় (গ) দ্বন্দ্ব (ঘ) তৎপুরুষ",
      }),
    );
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "EXPLANATION_SCAFFOLD")).toBe(true);
  });

  it("rejects a question that begins with a stray ব্যাখ্যা: header (scaffold shift)", () => {
    const g = scanMca(clean({ question: "ব্যাখ্যা: তারাশন্কর বন্দ্যোপাধ্যায়ের 'কবি' উপন্যাসে বেদে ও ডোম..." }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "QUESTION_HEADER_LEAK")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// scanMca — structural gate
// ---------------------------------------------------------------------------
describe("import gate: structure and explanation policy", () => {
  it("rejects empty question / answer / option", () => {
    expect(scanMca(clean({ question: "" })).verdict).toBe("REJECT");
    expect(scanMca(clean({ correctAnswer: "" })).verdict).toBe("REJECT");
    expect(scanMca(clean({ options: ["ক", "", "গ", "ঘ"] })).verdict).toBe("REJECT");
  });

  it("rejects fewer than 4 options", () => {
    expect(scanMca(clean({ options: ["ক", "খ"] })).verdict).toBe("REJECT");
  });

  it("rejects an answer that matches no option (never guesses)", () => {
    const g = scanMca(clean({ options: ["প্রতাচ্য", "প্রাচ্যহান", "আপ্রাচ্য", "নবান"], correctAnswer: "প্রতীচ্য" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "ANSWER_MISMATCH")).toBe(true);
  });

  it("accepts a letter-answer whose remainder equals its option", () => {
    const g = scanMca(clean({ options: ["চর্যাপদ", "শ্রীকৃষ্ণকীর্তন", "অগ্নিবীণা", "শেষ"], correctAnswer: "খ. শ্রীকৃষ্ণকীর্তন" }));
    expect(g.verdict).toBe("ACCEPT");
  });

  it("rejects an empty explanation (mandatory-explanation policy)", () => {
    const g = scanMca(clean({ explanation: "" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "EMPTY_EXPLANATION")).toBe(true);
  });

  it("accepts a fully clean MCQ", () => {
    const g = scanMca(clean());
    expect(g.verdict).toBe("ACCEPT");
    expect(g.fatal).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// English-bank audit regressions: ungradeable keys and embedded Q&A blocks
// ---------------------------------------------------------------------------
describe("import gate: English-bank answer representation and Q&A block regressions", () => {
  it("rejects a bare Latin letter answer (runtime compares option text)", () => {
    const g = scanMca(
      clean({
        question: "The furniture in these rooms _____ quite expensive.",
        options: ["are", "have been", "is", "were"],
        correctAnswer: "C",
      }),
    );
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "BARE_LETTER_ANSWER")).toBe(true);
  });

  it("also rejects parenthesized and punctuation-suffixed bare letters", () => {
    for (const answer of ["(B)", "B.", "D:"]) {
      const g = scanMca(clean({ correctAnswer: answer }));
      expect(g.fatal.some((i) => i.code === "BARE_LETTER_ANSWER")).toBe(true);
    }
  });

  it("still accepts a letter followed by its option text", () => {
    const g = scanMca(
      clean({
        question: "The synonym of 'hermit' is:",
        options: ["heroic", "scholar", "recluse", "heritage"],
        correctAnswer: "C. recluse",
      }),
    );
    expect(g.fatal.some((i) => i.code === "BARE_LETTER_ANSWER")).toBe(false);
    expect(g.verdict).toBe("ACCEPT");
  });

  it("accepts a bare letter when that letter is itself the gradeable option text", () => {
    const g = scanMca(
      clean({
        question: "I saw __ one-eyed man on the road.",
        options: ["a", "an", "the", "no article needed"],
        correctAnswer: "a",
      }),
    );
    expect(g.fatal.some((i) => i.code === "BARE_LETTER_ANSWER")).toBe(false);
    expect(g.verdict).toBe("ACCEPT");
  });

  it("rejects a numbered Q&A block embedded in option text", () => {
    const g = scanMca(
      clean({
        options: ["26. Somebody _____ left a wallet.", "A. have", "B. has", "C. are"],
        correctAnswer: "has",
      }),
    );
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "EMBEDDED_QA_BLOCK")).toBe(true);
  });

  it("rejects a stranded answer-key fragment in the explanation", () => {
    const g = scanMca(clean({ explanation: "Correct Answer: B. has" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "EMBEDDED_QA_BLOCK")).toBe(true);
  });

  it("does not reject a normal explanatory sentence that names the key", () => {
    const g = scanMca(clean({ explanation: "Correct answer: খ, because the sentence is plural." }));
    expect(g.fatal.some((i) => i.code === "EMBEDDED_QA_BLOCK")).toBe(false);
    expect(g.verdict).toBe("ACCEPT");
  });
});

// ---------------------------------------------------------------------------
// scanMca — non-fatal normalization
// ---------------------------------------------------------------------------
describe("import gate: non-fatal issues are auto-normalized", () => {
  it("composes decomposed Bangla (NFC) and strips BOM / non-standard spaces", () => {
    const g = scanMca(clean({ question: "\uFEFFসাধারন\u00A0ন্যায়\u09C7\u09BE" }));
    expect(g.verdict).toBe("ACCEPT");
    // ে + া compose to ো via NFC; NBSP -> space; BOM removed.
    expect(g.normalized.question).toBe("সাধারন ন্যায়ো");
    expect(g.issues.some((i) => i.code === "NON_NFC")).toBe(true);
    expect(g.issues.some((i) => i.code === "NON_STANDARD_SPACE")).toBe(true);
  });

  it("keeps zero-width joiners intact through normalization", () => {
    expect(normalizeField("র\u200D্যাকিট")).toBe("র\u200D্যাকিট");
  });

  it("leaves $...$ LaTeX spans intact (no escape/space mangling)", () => {
    // Regression: decodeLiteralEscapes turned \times into " imes" and
    // collapseSpaces touched math. LaTeX commands must survive the gate.
    const q = "Simplify $\\frac{x^{a}}{x^{b}}$ and $2^{5} \\cdot 2^{1/2}$?";
    const g = scanMca(clean({ question: q }));
    expect(g.verdict).toBe("ACCEPT");
    expect(g.normalized.question).toBe(q);
  });
});

// ---------------------------------------------------------------------------
// dupSignature / mcaSignature — global duplicate identity
// ---------------------------------------------------------------------------
describe("duplicate identity signature", () => {
  it("collapses Unicode composition, whitespace, case and punctuation", () => {
    // Decomposed "নো" (ন + ে + া) vs composed "নো".
    expect(dupSignature("নো", "উত্তর", "ব্যাখ্যা")).toBe(dupSignature("নো", "উত্তর", "ব্যাখ্যা"));
    // Extra/odd whitespace, case, punctuation are irrelevant to identity.
    expect(dupSignature("English  ,question", "A", "B")).toBe(dupSignature("english question", "A", "B"));
  });

  it("produces the same signature for a full record", () => {
    expect(mcaSignature(clean())).toBe(dupSignature("প্রশ্নটির সঠিক উত্তর কোনটি?", "খ", "কারণ ABC."));
  });
});

// ---------------------------------------------------------------------------
// buildRemovalPlan — the cleanup decision engine (pure)
// ---------------------------------------------------------------------------
describe("cleanup plan builder", () => {
  it("classifies every row and keeps the oldest duplicate", () => {
    const plan = buildRemovalPlan([
      row(1), // clean -> kept
      row(2, { question: "েকান িবভােগ জনসংখয্া সবেচেয় কম?" }), // corruption
      row(3, { options: ["ক", "খ"] }), // <4 options
      row(4, { explanation: "" }), // empty explanation
      row(5, { question: "একই প্রশ্ন?" }), // duplicate group A (kept)
      row(6, { question: "একই প্রশ্ন?" }), // duplicate group A (removed)
      row(7, { question: "একই   প্রশ্ন?" }), // same identity, whitespace-variant (removed)
      row(8, { question: "একই প্রশ্ন?", correctAnswer: "ঘ" }), // different answer -> NOT a dup
    ]);

    expect(plan.scanned).toBe(8);
    expect(new Set(plan.removedIds)).toEqual(new Set([2, 3, 4, 6, 7]));
    expect(new Set(plan.keptIds)).toEqual(new Set([1, 5, 8]));
    expect(plan.byReason.UNICODE_CORRUPTION).toBe(1);
    expect(plan.byReason.STRUCTURAL_BROKEN).toBe(1);
    expect(plan.byReason.EMPTY_EXPLANATION).toBe(1);
    expect(plan.byReason.DUPLICATE).toBe(2);
  });

  it("groups removed rows by subject", () => {
    const plan = buildRemovalPlan([
      row(1, { subjectName: "বাংলা ভাষা ও সাহিত্য", question: "েকান?" }),
      row(2, { subjectName: "বাংলাদেশ বিষয়াবলি", question: "ােটান?" }),
    ]);
    expect(plan.bySubject["বাংলা ভাষা ও সাহিত্য"]).toBe(1);
    expect(plan.bySubject["বাংলাদেশ বিষয়াবলি"]).toBe(1);
  });

  it("removes duplicate-option and question-scaffold rows without touching clean rows", () => {
    const plan = buildRemovalPlan([
      row(1), // clean -> kept
      row(2, { options: ["১৯৭৮", "১৯৭৫", "১৯৭৮", "১৯৮৮"] }), // duplicate option
      row(3, { question: "(ক) তামা (খ) ইস্পাত (গ) পিতল (ঘ) বর্ণ" }), // scaffold in question
    ]);
    expect(new Set(plan.removedIds)).toEqual(new Set([2, 3]));
    expect(new Set(plan.keptIds)).toEqual(new Set([1]));
    expect(plan.byReason.STRUCTURAL_BROKEN).toBe(1); // duplicate option
    expect(plan.byReason.UNICODE_CORRUPTION).toBe(1); // scaffold in question
  });

  it("removes a known semantically-scrambled row by exact identity signature", () => {
    const plan = buildRemovalPlan([
      row(1),
      row(2, {
        question: "বাংলাদেশে মোট দেশজ উৎপাদনে কৃষিখাতের আবদান-_-",
        options: ["দ্বি-জাতি তন্ত্র", "সামাজিক চেতনা", "তসাম্প্রদায়িকতা", "বাঙ্গালী জাতীয়তাবাদ"],
        correctAnswer: "বাঙ্গালী জাতীয়তাবাদ",
        explanation:
          "ভাষা আন্দোলন ছিল মুলত বাঙালি জাতির আত্মপরিচয় ওসাংস্কৃতিক স্বাতন্ত্য রক্ষার সংগ্রাম, যা বাঙালি জাতীয়তাবাদের উন্মেষে সবচেয়ে গুরুত্বপূর্ণ ভুমিকা পালন করে।",
        subjectName: "বাংলাদেশ বিষয়াবলি",
      }),
    ]);
    expect(new Set(plan.removedIds)).toEqual(new Set([2]));
    expect(new Set(plan.keptIds)).toEqual(new Set([1]));
    expect(plan.byReason.STRUCTURAL_BROKEN).toBe(1);
    expect(plan.removed[0].code).toBe("SCRAMBLED_CONTENT");
  });
});
// ---------------------------------------------------------------------------
// stripQuestionScaffold — leading "Question N." counters never enter the DB
// ---------------------------------------------------------------------------
describe("import gate: leading question-number scaffold is stripped", () => {
  it("strips the exact production shape (Question 164.)", () => {
    const g = scanMca(
      clean({ question: "Question 164. 10110 বাইনারি সংখ্যাটির 2's complement কত?" }),
    );
    expect(g.verdict).toBe("ACCEPT");
    expect(g.normalized.question).toBe("10110 বাইনারি সংখ্যাটির 2's complement কত?");
  });

  it("strips Q / Ques / No. / Bengali variants", () => {
    const cases: Array<[string, string]> = [
      ["Q.12: মডেমের কাজ কী?", "মডেমের কাজ কী?"],
      ["Q164) USB-এর পূর্ণরূপ কী?", "USB-এর পূর্ণরূপ কী?"],
      ["Question No. 7: CPU কী?", "CPU কী?"],
      ["প্রশ্ন ১৬৪। SSD কী?", "SSD কী?"],
      ["প্রশ্ন নং 164. RAM কী?", "RAM কী?"],
    ];
    for (const [raw, expected] of cases) {
      expect(scanMca(clean({ question: raw })).normalized.question).toBe(expected);
    }
  });

  it("leaves legitimate leading digits and in-body numbers alone", () => {
    expect(
      scanMca(clean({ question: "10110 বাইনারি সংখ্যাটির মান কত?" })).normalized.question,
    ).toBe("10110 বাইনারি সংখ্যাটির মান কত?");
    expect(
      scanMca(clean({ question: "১৯৭১ সালে কত তারিখে স্বাধীনতা ঘোষণা হয়?" })).normalized.question,
    ).toBe("১৯৭১ সালে কত তারিখে স্বাধীনতা ঘোষণা হয়?");
    expect(
      scanMca(clean({ question: "Question Bank থেকে ৫টি প্রশ্ন পড়ো" })).normalized.question,
    ).toBe("Question Bank থেকে ৫টি প্রশ্ন পড়ো");
  });

  it("rejects a scaffold-only question as empty", () => {
    const g = scanMca(clean({ question: "Question 5." }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "EMPTY_QUESTION")).toBe(true);
  });

  it("never touches options or explanations", () => {
    const g = scanMca(
      clean({
        question: "CPU কী?",
        options: ["Question 1", "খ", "গ", "ঘ"],
        correctAnswer: "Question 1",
        explanation: "Question 2 ব্যাখ্যা করে।",
      }),
    );
    expect(g.normalized.options[0]).toBe("Question 1");
    expect(g.normalized.explanation).toBe("Question 2 ব্যাখ্যা করে।");
  });
});

describe("import gate: math rendering (MATH_* codes)", () => {
  it("repairs unicode math at normalize time and accepts", () => {
    const g = scanMca(clean({ question: "√25 হলো কত?" }));
    expect(g.verdict).toBe("ACCEPT");
    expect(g.normalized.question).toContain("\\sqrt{25}");
    expect(g.fatal.some((i) => i.code.startsWith("MATH_"))).toBe(false);
  });

  it("rejects literal LaTeX the pipeline cannot repair", () => {
    const g = scanMca(clean({ question: "If V\\_new = R\\_$\\frac{new}{P}$\\_new = 1.5 then?" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "MATH_LITERAL_LATEX")).toBe(true);
  });

  it("rejects garbled unbalanced $ around attempted LaTeX", () => {
    const g = scanMca(clean({ explanation: "যেমন $\\frac{1}{2}$ এবং $2/3 এর সমষ্টি নয়।" }));
    expect(g.verdict).toBe("REJECT");
    const issue = g.fatal.find((i) => i.code === "MATH_UNBALANCED_DOLLAR");
    expect(issue).toBeTruthy();
  });

  it("keeps currency odd-$ as a non-fatal warning", () => {
    const g = scanMca(
      clean({
        question: "He earns $10M per year. How much in 2 years?",
        options: ["$5M", "$10M", "$20M", "$40M"],
        correctAnswer: "$10M",
      }),
    );
    expect(g.verdict).toBe("ACCEPT");
    const issue = g.issues.find((i) => i.code === "MATH_UNBALANCED_DOLLAR");
    expect(issue).toBeTruthy();
    expect(issue?.fatal).toBe(false);
  });

  it("rejects a span KaTeX cannot parse", () => {
    const g = scanMca(clean({ explanation: "যেমন $a^{\\log}_{a}^{b}$ হবে।" }));
    expect(g.verdict).toBe("REJECT");
    expect(g.fatal.some((i) => i.code === "MATH_KATEX_ERROR")).toBe(true);
  });

  it("normalizeMca output is math-canonical (idempotent through the gate)", () => {
    const once = normalizeMca(clean({ question: "√16 = 4 কি না?" }));
    expect(once.question).toContain("\\sqrt{16}");
    const twice = normalizeMca(once);
    expect(twice.question).toBe(once.question);
  });
});
