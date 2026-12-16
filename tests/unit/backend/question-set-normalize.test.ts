import { describe, expect, it } from "vitest";

import { normalizePdfText, normalizeQuestionForPdf } from "~backend/services/pdf/questionSetNormalize";

describe("normalizePdfText (question-set PDF pre-render normalizer)", () => {
  it("NFC-normalizes decomposed Bengali vowel signs", () => {
    // "কি" written as ক + ি (decomposed) must compose identically to the precomposed form.
    const decomposed = "ক\u09BF";
    const precomposed = "কি";
    expect(normalizePdfText(decomposed)).toBe(precomposed);
  });

  it("converts markdown blanks and escaped underscores to a visible blank line", () => {
    expect(normalizePdfText("_____")).toBe("_____");
    expect(normalizePdfText("\\_ \\_")).toBe("_____ _____");
    expect(normalizePdfText("রাজধানী \\_\\_\\_") ).toBe("রাজধানী _____");
  });

  it("converts raw LaTeX commands to clean Unicode outside math spans", () => {
    expect(normalizePdfText("\\frac{3}{4} \\times 2")).toBe("(3/4) × 2");
    expect(normalizePdfText("\\sqrt{16} + \\pi \\implies x^2")).toBe("√(16) + π ⇒ x²");
    expect(normalizePdfText("90^\\circ")).toBe("90°");
  });

  it("leaves math inside $...$ spans untouched for KaTeX", () => {
    expect(normalizePdfText("Value is $\\frac{3}{4}$ today")).toBe("Value is $\\frac{3}{4}$ today");
  });

  it("does not mangle filenames with underscores and digits", () => {
    expect(normalizePdfText("BB_Officer_General_2024")).toBe("BB_Officer_General_2024");
  });

  it("strips control and replacement characters", () => {
    expect(normalizePdfText("hello\u0000\u200Bworld\uFFFD")).toBe("helloworld");
  });

  it("normalizes every text field of a question record", () => {
    const result = normalizeQuestionForPdf({
      question: "\\frac{1}{2}",
      options: ["\\times 2", "", null],
      correctAnswer: "x^2",
      explanation: "\uFFFDok",
      subject: "math",
    });
    expect(result.question).toBe("(1/2)");
    expect(result.options).toEqual(["× 2"]);
    expect(result.correctAnswer).toBe("x²");
    expect(result.explanation).toBe("ok");
  });
});
