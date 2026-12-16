import { describe, it, expect, vi, beforeEach } from "vitest";
import { configure, fireEvent, render, screen, within } from "@testing-library/react";
import ExamLibraryView from "@/components/dashboard/ExamLibraryView";
import { EcosystemProvider } from "@/lib/ecosystem-ctx";
import { api } from "@/lib/services/api";
import type { ExamCategoryDTO, QuestionDTO } from "@/lib/types";

configure({ testIdAttribute: "data-cy" });

vi.mock("@/lib/services/api", () => ({
  api: {
    examLibrary: vi.fn(),
    questions: vi.fn(),
    submitPractice: vi.fn(),
  },
}));

const PAPER = {
  id: 7,
  slug: "50th-bcs-preliminary",
  titleBn: "৫০তম বিসিএস প্রিলিমিনারি",
  titleEn: "50th BCS Preliminary",
  bcsTerm: 50,
  termLabel: "50th",
  year: 2026,
  heldOn: null,
  durationMin: 60,
  totalQuestions: 100,
  availableQuestions: 2,
  provenance: "OFFICIAL",
  verified: true,
} as const;

const CATEGORY: ExamCategoryDTO = {
  id: 1,
  ecosystemId: 1,
  slug: "bcs",
  nameBn: "বিসিএস",
  nameEn: "BCS",
  icon: "📘",
  color: "#000",
  bg: "#fff",
  sortOrder: 1,
  exams: [
    {
      id: 2,
      slug: "bcs-preliminary",
      nameBn: "বিসিএস প্রিলিমিনারি",
      nameEn: "BCS Preliminary",
      type: "PRELIMINARY",
      durationMin: 60,
      totalQuestions: 100,
      year: 2026,
      heldOn: null,
      verified: true,
      sortOrder: 1,
      papers: [PAPER],
    },
  ],
};

function question(id: number): QuestionDTO {
  return {
    id,
    subjectId: 1,
    subject: "সাধারণ জ্ঞান",
    topic: "ইতিহাস",
    subtopic: "",
    question: `পেপার প্রশ্ন ${id}?`,
    options: ["ক", "খ", "গ", "ঘ"],
    correctAnswer: "খ",
    explanation: `পেপার ব্যাখ্যা ${id}`,
    difficulty: "MEDIUM",
    year: 2026,
    sourceExam: "৫০তম বিসিএস",
    bcsTerm: "50th",
    questionType: "SINGLE_CHOICE",
    correctAnswers: ["খ"],
    statements: [],
    media: [],
  };
}

function renderView() {
  return render(
    <EcosystemProvider>
      <ExamLibraryView />
    </EcosystemProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.examLibrary).mockResolvedValue([CATEGORY] as never);
  vi.mocked(api.questions).mockResolvedValue([question(1), question(2)] as never);
});

describe("ExamLibraryView (exam-wise Question Bank section)", () => {
  it("reveals correct answers and explanations for the whole selected paper", async () => {
    renderView();

    fireEvent.click(await screen.findByRole("button", { name: /বিসিএস প্রিলিমিনারি/ }));
    fireEvent.click(await screen.findByRole("button", { name: /৫০তম বিসিএস প্রিলিমিনারি/ }));
    expect(await screen.findByText("পেপার প্রশ্ন 1?")).toBeInTheDocument();
    expect(screen.queryByTestId("answer-key")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "সব উত্তর ও ব্যাখ্যা" }));
    const key = await screen.findByTestId("answer-key");
    // Every option is shown with the correct one marked — not just the
    // correct-answer text — for each PYQ in the selected paper.
    const options = within(key).getAllByTestId("answer-key-option");
    expect(options).toHaveLength(8);
    expect(options.filter((o) => o.getAttribute("data-correct") === "true")).toHaveLength(2);
    expect(within(key).getByText("পেপার ব্যাখ্যা 1")).toBeInTheDocument();
    expect(within(key).getByText("পেপার ব্যাখ্যা 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "উত্তর লুকান" }));
    expect(screen.queryByTestId("answer-key")).not.toBeInTheDocument();
  });
});
