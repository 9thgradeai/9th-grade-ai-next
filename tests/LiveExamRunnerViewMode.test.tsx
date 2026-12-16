import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import LiveExamRunner from "@/components/dashboard/practice/LiveExamRunner";
import type {
  ActiveAttemptPayloadDTO,
  ActiveExamQuestionDTO,
  ExamViewMode,
} from "~backend/services/exam-attempt";

const mockApi = vi.hoisted(() => ({
  syncExamResponses: vi.fn(async () => ({ ok: true as const, savedAt: new Date().toISOString() })),
  submitPracticeAttempt: vi.fn(),
  checkInstantAnswer: vi.fn(),
}));

vi.mock("@/lib/services/api", () => ({ api: mockApi }));

function question(id: number): ActiveExamQuestionDTO {
  return {
    id,
    subjectId: 1,
    subject: "Bangla",
    subjectEn: "Bangla",
    subjectBn: "বাংলা",
    topic: "Language",
    topicEn: "Language",
    topicBn: "ভাষা",
    subtopic: "",
    subtopicEn: "",
    subtopicBn: "",
    question: `Stem question ${id}?`,
    options: [`Q${id}-optA`, `Q${id}-optB`, `Q${id}-optC`, `Q${id}-optD`],
    difficulty: "EASY",
    questionType: "SINGLE_CHOICE",
    statements: [],
    media: [],
    sourceExam: "BCS",
    year: 2024,
  };
}

function attemptFixture(viewMode: ExamViewMode): ActiveAttemptPayloadDTO {
  return {
    attemptId: "22222222-2222-4222-8222-222222222222",
    status: "IN_PROGRESS",
    mode: "custom",
    title: "Custom Exam",
    startedAt: new Date().toISOString(),
    expiresAt: null,
    serverTime: new Date().toISOString(),
    examDurationSec: 0,
    instantFeedback: false,
    viewMode,
    markingScheme: { positiveMarks: 1, negativeMarks: 0.25 },
    questions: [question(101), question(102), question(103)],
    responses: {
      answers: {},
      flaggedIds: [],
      timeSpentMs: {},
      currentIndex: 0,
      updatedAt: new Date().toISOString(),
    },
  };
}

function renderRunner(viewMode: ExamViewMode) {
  return render(
    <LiveExamRunner
      attempt={attemptFixture(viewMode)}
      onSubmitted={() => {}}
      onExit={() => {}}
    />,
  );
}

describe("LiveExamRunner view modes (stepped vs scroll)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stepped mode renders exactly one question at a time", () => {
    renderRunner("stepped");
    expect(screen.getByText("Stem question 101?")).toBeInTheDocument();
    expect(screen.queryByText("Stem question 102?")).not.toBeInTheDocument();
    expect(screen.queryByText("Stem question 103?")).not.toBeInTheDocument();
  });

  it("scroll mode renders every question stacked in one scroll list", () => {
    renderRunner("scroll");
    expect(screen.getByText("Stem question 101?")).toBeInTheDocument();
    expect(screen.getByText("Stem question 102?")).toBeInTheDocument();
    expect(screen.getByText("Stem question 103?")).toBeInTheDocument();
    // Q-number chips identify each card in the list.
    expect(screen.getByText("Q1")).toBeInTheDocument();
    expect(screen.getByText("Q3")).toBeInTheDocument();
  });

  it("scroll mode: answering and clearing a later question works without navigation", () => {
    renderRunner("scroll");
    // Option buttons carry role=radio; scope by the question's radiogroup
    // (accessible names are empty because the letter chip is aria-hidden).
    const group3 = screen.getByRole("radiogroup", { name: "Stem question 103?" });
    const radio = within(group3).getAllByRole("radio")[1];
    fireEvent.click(radio);
    expect(radio).toHaveAttribute("aria-checked", "true");

    // The Q3 card is the radiogroup's ancestor card; its Clear button enables.
    const card = radio.closest("[data-question-index]") as HTMLElement;
    expect(card).not.toBeNull();
    const clearBtn = within(card).getByRole("button", { name: /Clear Selection/ });
    expect(clearBtn).not.toBeDisabled();
    fireEvent.click(clearBtn);
    expect(radio).toHaveAttribute("aria-checked", "false");
  });

  it("view toggle switches scroll -> stepped -> scroll without losing answers", () => {
    renderRunner("scroll");
    const group2 = screen.getByRole("radiogroup", { name: "Stem question 102?" });
    fireEvent.click(within(group2).getAllByRole("radio")[0]);

    const toggle = screen.getByTestId("view-mode-toggle");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(toggle);

    // Stepped again: only the current question (Q1, index 0 — IO is stubbed).
    expect(screen.getByText("Stem question 101?")).toBeInTheDocument();
    expect(screen.queryByText("Stem question 102?")).not.toBeInTheDocument();
    expect(screen.getByTestId("view-mode-toggle")).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByTestId("view-mode-toggle"));
    expect(screen.getByText("Stem question 103?")).toBeInTheDocument();
    // Answer given in scroll mode survives the round-trip.
    const group2Again = screen.getByRole("radiogroup", { name: "Stem question 102?" });
    expect(within(group2Again).getAllByRole("radio")[0]).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
