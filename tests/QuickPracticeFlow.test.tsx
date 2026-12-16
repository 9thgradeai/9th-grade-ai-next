import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import SessionTimer from "@/components/dashboard/practice/SessionTimer";
import {
  queuePracticeSubmit,
  loadQueuedPracticeSubmit,
  clearQueuedPracticeSubmit,
  isNetworkFailure,
} from "@/lib/practice-submit-queue";

const mockApi = vi.hoisted(() => ({
  practiceEngineConfig: vi.fn(),
  createExamAttempt: vi.fn(),
}));
const mockPush = vi.hoisted(() => vi.fn());

vi.mock("@/lib/services/api", () => ({ api: mockApi }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));

const subjectFixture = {
  id: 1,
  canonicalId: "bangla",
  nameEn: "Bangla",
  nameBn: "বাংলা ভাষা ও সাহিত্য",
  icon: "📖",
  color: "text-emerald-400",
  bg: "bg-emerald-500/10",
  questionCount: 5,
  totalCount: 5,
  attempted: 10,
  correct: 4,
  accuracyPct: 40,
  isWeak: true,
  children: [
    {
      id: 11,
      path: "Bangla/Language",
      nameEn: "Language",
      nameBn: "ভাষা",
      depth: 1,
      questionCount: 5,
      totalCount: 5,
      attempted: 10,
      correct: 4,
      accuracyPct: 40,
      isWeak: true,
      children: [],
    },
  ],
};

async function renderPracticeTab() {
  const { default: PracticeTab } = await import("@/components/dashboard/PracticeTab");
  const { EcosystemProvider } = await import("@/lib/ecosystem-ctx");
  render(
    <EcosystemProvider>
      <PracticeTab />
    </EcosystemProvider>,
  );
  return screen.findByRole("checkbox", { name: /Bangla/ });
}

describe("practice engine configurator -> briefing -> attempt creation", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mockApi.practiceEngineConfig.mockResolvedValue({
      subjects: [subjectFixture],
      totalAvailable: 5,
      totalUnfiltered: 5,
      officialBlueprints: [],
      filters: {
        ecosystem: null,
        difficulty: "ALL",
        pyqOnly: false,
        unseenOnly: false,
        weakOnly: false,
      },
    });
    mockApi.createExamAttempt.mockResolvedValue({
      attemptId: "11111111-1111-4111-8111-111111111111",
      status: "IN_PROGRESS",
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("subject starts unchecked with zero pool; selecting it enables Start and updates the blueprint count", async () => {
    const subjectCheckbox = await renderPracticeTab();
    expect(subjectCheckbox).toHaveAttribute("aria-checked", "false");
    // Historical accuracy badge from progress (40%).
    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(screen.getByTestId("dock-start")).toBeDisabled();
    expect(screen.getByTestId("blueprint-available-count")).toHaveTextContent("0");

    fireEvent.click(subjectCheckbox);
    expect(subjectCheckbox).toHaveAttribute("aria-checked", "true");
    await waitFor(() =>
      expect(screen.getByTestId("blueprint-available-count")).toHaveTextContent("5"),
    );
    expect(screen.getByTestId("dock-start")).not.toBeDisabled();
  });

  it("Start opens the briefing gate without creating an attempt; Begin creates it and navigates to the runner", async () => {
    const subjectCheckbox = await renderPracticeTab();
    fireEvent.click(subjectCheckbox);

    // Default presentation is one-by-one; user can opt into scroll view.
    expect(screen.getByTestId("view-mode-stepped")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("view-mode-scroll"));
    expect(screen.getByTestId("view-mode-scroll")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByTestId("dock-start"));
    expect(await screen.findByTestId("briefing-begin")).toBeInTheDocument();
    expect(mockApi.createExamAttempt).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("briefing-begin"));
    await waitFor(() => expect(mockApi.createExamAttempt).toHaveBeenCalledTimes(1));
    const input = mockApi.createExamAttempt.mock.calls[0][0] as {
      mode: string;
      questionCount: number;
      viewMode: string;
      markingScheme: { positiveMarks: number; negativeMarks: number };
      subjects: Array<{ subjectId: number; paths: string[] }>;
    };
    expect(input.mode).toBe("quick");
    expect(input.viewMode).toBe("scroll");
    expect(input.questionCount).toBe(5);
    expect(input.markingScheme).toEqual({ positiveMarks: 1, negativeMarks: 0.25 });
    expect(input.subjects).toEqual([{ subjectId: 1, paths: [] }]);

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(
        "/dashboard/practice/11111111-1111-4111-8111-111111111111",
      ),
    );
  });

  it("difficulty filter chip refetches the tree with the difficulty applied", async () => {
    await renderPracticeTab();
    const callsBefore = mockApi.practiceEngineConfig.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /^Easy$/ }));
    await waitFor(() =>
      expect(mockApi.practiceEngineConfig.mock.calls.length).toBeGreaterThan(callsBefore),
    );
    const lastCall = mockApi.practiceEngineConfig.mock.calls.at(-1)?.[0] as {
      difficulty: string;
    };
    expect(lastCall.difficulty).toBe("EASY");
  });
});

describe("practice offline outbox", () => {
  beforeEach(() => localStorage.clear());

  it("queues, loads, and clears a payload (latest wins)", () => {
    expect(loadQueuedPracticeSubmit()).toBeNull();
    queuePracticeSubmit({
      answers: [{ questionId: 1, selected: "ক" }],
      ecosystem: "BCS",
      queuedAt: Date.now(),
    });
    const loaded = loadQueuedPracticeSubmit();
    expect(loaded?.answers).toHaveLength(1);
    expect(loaded?.ecosystem).toBe("BCS");
    // Latest write wins — a retry never duplicates, it replaces.
    queuePracticeSubmit({
      answers: [
        { questionId: 1, selected: "ক" },
        { questionId: 2, selected: "" },
      ],
      ecosystem: "BCS",
      queuedAt: Date.now(),
    });
    expect(loadQueuedPracticeSubmit()?.answers).toHaveLength(2);
    clearQueuedPracticeSubmit();
    expect(loadQueuedPracticeSubmit()).toBeNull();
  });

  it("drops corrupt payloads instead of wedging retries", () => {
    localStorage.setItem("ninth-grade-ai:practice:submit-queue", "{corrupt");
    expect(loadQueuedPracticeSubmit()).toBeNull();
    localStorage.setItem(
      "ninth-grade-ai:practice:submit-queue",
      JSON.stringify({ answers: [], ecosystem: "BCS" }),
    );
    expect(loadQueuedPracticeSubmit()).toBeNull();
  });

  it("classifies network failures vs server rejections", () => {
    expect(isNetworkFailure(new Error("NETWORK_ERROR: fetch failed"))).toBe(true);
    expect(isNetworkFailure(new Error("request timed out"))).toBe(true);
    expect(isNetworkFailure(new Error("Failed to fetch"))).toBe(true);
    expect(isNetworkFailure(new Error("ATTEMPT_HASH_MISMATCH"))).toBe(false);
    expect(isNetworkFailure(new Error("grading failed"))).toBe(false);
  });
});

describe("SessionTimer wall-clock expiry", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("fires onExpire exactly once when the deadline passes", () => {
    const onExpire = vi.fn();
    const startsAt = Date.now() - 58_000;
    render(<SessionTimer startsAt={startsAt} durationSec={60} onExpire={onExpire} />);
    expect(onExpire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(onExpire).toHaveBeenCalledTimes(1);
    // Extra ticks must not re-fire (no duplicate auto-submits).
    vi.advanceTimersByTime(10_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("announces remaining time via role=timer without per-second live spam", () => {
    const { container } = render(
      <SessionTimer startsAt={Date.now()} durationSec={600} onExpire={() => {}} />,
    );
    const timer = container.querySelector('[role="timer"]');
    expect(timer).not.toBeNull();
    expect(timer?.getAttribute("aria-label")).toMatch(/বাকি সময়/);
    // Outer is aria-live=off; only the sr-only node is polite.
    expect(timer?.getAttribute("aria-live")).toBe("off");
  });
});
