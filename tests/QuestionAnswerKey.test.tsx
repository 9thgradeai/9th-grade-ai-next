import { describe, it, expect } from "vitest";
import { configure, render, screen, within } from "@testing-library/react";
import QuestionAnswerKey from "@/components/dashboard/QuestionAnswerKey";

// The answer key tags options with data-cy (repo-wide convention).
configure({ testIdAttribute: "data-cy" });
import type { QuestionDTO } from "@/lib/types";

function question(overrides: Partial<QuestionDTO> = {}): QuestionDTO {
  return {
    id: 1,
    subjectId: 1,
    subject: "বাংলা ভাষা ও সাহিত্য",
    topic: "",
    subtopic: "",
    question: "নিচের কোনটি সঠিক?",
    options: ["প্রথম উত্তর", "দ্বিতীয় উত্তর", "তৃতীয় উত্তর", "চতুর্থ উত্তর"],
    correctAnswer: "তৃতীয় উত্তর",
    explanation: "ব্যাখ্যা এখানে।",
    difficulty: "MEDIUM",
    year: 2024,
    sourceExam: "৫০তম বিসিএস",
    bcsTerm: "50th",
    questionType: "SINGLE_CHOICE",
    correctAnswers: [],
    statements: [],
    media: [],
    paperId: 50,
    examId: 1,
    questionNumber: 1,
    ...overrides,
  };
}

describe("QuestionAnswerKey", () => {
  it("shows every option and marks the correct one (single-choice PYQ)", () => {
    render(<QuestionAnswerKey questions={[question()]} />);

    const options = screen.getAllByTestId("answer-key-option");
    expect(options).toHaveLength(4);
    for (const text of ["প্রথম উত্তর", "দ্বিতীয় উত্তর", "তৃতীয় উত্তর", "চতুর্থ উত্তর"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(options[2]).toHaveAttribute("data-correct", "true");
    expect(options.filter((o) => o.getAttribute("data-correct") === "true")).toHaveLength(1);
  });

  it("marks every correct option for multi-answer PYQs", () => {
    render(
      <QuestionAnswerKey
        questions={[
          question({
            id: 2,
            questionType: "MULTIPLE_CHOICE",
            correctAnswer: "প্রথম উত্তর",
            correctAnswers: ["প্রথম উত্তর", "তৃতীয় উত্তর"],
          }),
        ]}
      />,
    );

    const options = screen.getAllByTestId("answer-key-option");
    const correct = options.filter((o) => o.getAttribute("data-correct") === "true");
    expect(correct).toHaveLength(2);
    expect(correct[0]).toHaveTextContent("প্রথম উত্তর");
    expect(correct[1]).toHaveTextContent("তৃতীয় উত্তর");
  });

  it("falls back to the stored answer text when it is not among the options", () => {
    render(
      <QuestionAnswerKey
        questions={[
          question({
            id: 3,
            question: "চিত্রনির্ভর প্রশ্ন",
            options: ["ক", "খ"],
            correctAnswer: " option-outside-list ",
          }),
        ]}
      />,
    );

    const options = screen.getAllByTestId("answer-key-option");
    expect(options).toHaveLength(2);
    expect(options.every((o) => o.getAttribute("data-correct") === "false")).toBe(true);
    const answerBlock = screen.getByText("সঠিক উত্তর").closest("div")?.parentElement;
    expect(answerBlock).not.toBeNull();
    expect(within(answerBlock as HTMLElement).getByText(/option-outside-list/)).toBeInTheDocument();
  });

  it("shows options for both BCS and Bank PYQs in one answer key", () => {
    render(
      <QuestionAnswerKey
        questions={[
          question({ id: 10, sourceExam: "৫০তম বিসিএস", correctAnswer: "দ্বিতীয় উত্তর" }),
          question({ id: 11, sourceExam: "ব্যাংক সংসদ", correctAnswer: "চতুর্থ উত্তর" }),
        ]}
        title="BCS + Bank PYQ"
      />,
    );

    const lists = screen.getAllByTestId("answer-key-options");
    expect(lists).toHaveLength(2);
    for (const list of lists) {
      expect(within(list).getAllByTestId("answer-key-option")).toHaveLength(4);
    }
    const marked = screen
      .getAllByTestId("answer-key-option")
      .filter((o) => o.getAttribute("data-correct") === "true");
    expect(marked).toHaveLength(2);
    expect(marked[0]).toHaveTextContent("দ্বিতীয় উত্তর");
    expect(marked[1]).toHaveTextContent("চতুর্থ উত্তর");
  });
});
