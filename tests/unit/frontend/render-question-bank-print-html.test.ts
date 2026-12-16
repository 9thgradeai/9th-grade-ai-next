import { describe, expect, it } from "vitest";

import { renderQuestionBankPrintHtml, type PrintDocument } from "@/lib/pdf/renderQuestionBankPrintHtml";

const paper: PrintDocument = {
  title: "46th BCS Preliminary",
  subtitle: "BCS · PYQ",
  ecosystem: "BCS",
  questions: [
    {
      number: 1,
      question: "2 + 2 = ?",
      options: ["4"],
      correctAnswer: "4",
      explanation: "",
      year: 2026,
    },
  ],
  layout: "double",
  contentMode: "questions_only",
  meta: { year: 2026, totalQuestions: 1, durationMin: 60 },
};

describe("renderQuestionBankPrintHtml filename", () => {
  it("names the file after the specific exam: ecosystem + title + year + layout", () => {
    const { filename } = renderQuestionBankPrintHtml(paper);
    expect(filename).toBe("BCS_46th_BCS_Preliminary_2026_DoubleCol.pdf");
  });

  it("uses that same exam-specific name as the print document title so Save-as-PDF defaults to it", () => {
    const { html, filename } = renderQuestionBankPrintHtml(paper);
    expect(html).toContain(`<title>${filename.replace(/\.pdf$/i, "")}</title>`);
  });

  it("preserves Bengali titles and omits the year when the paper has none", () => {
    const { filename } = renderQuestionBankPrintHtml({
      ...paper,
      title: "৪৬তম বিসিএস প্রিলিমিনারি",
      meta: undefined,
    });
    expect(filename).toBe("BCS_৪৬তম_বিসিএস_প্রিলিমিনারি_DoubleCol.pdf");
  });
});
