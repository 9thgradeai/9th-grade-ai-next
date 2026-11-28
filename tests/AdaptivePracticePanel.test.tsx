import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import AdaptivePracticePanel from "@/components/dashboard/AdaptivePracticePanel";
import type { AdaptiveExam } from "@/lib/types";

const profiles: AdaptiveExam.ProfileSummary[] = [
  {
    id: "BCS_PRELIMINARY",
    version: 1,
    family: "BCS",
    organization: "BPSC",
    recruitmentPost: "BCS",
    stage: "Preliminary",
    labelBn: "বিসিসি",
    labelEn: "BCS",
    totalQuestions: 200,
    totalMarks: 200,
    durationMin: 200,
    verificationStatus: "approved",
    provisional: false,
    historicalDataEligible: false,
    subjects: [{ subjectId: "GK", nameBn: "সাধারণ জ্ঞান", nameEn: "General Knowledge", count: 5, language: "en" }],
  },
];

const question = {
  position: 1,
  questionId: "q_abc123def456",
  question: "What is 2+2?",
  options: { A: "3", B: "4", C: "5", D: "6" },
  difficulty: "MEDIUM",
  topicArea: "GK",
  provider: "gateway",
  model: "nvidia/nemotron-3.5-lightning-free",
  mock: false,
};

const meta = {
  practiceSetId: "set-1",
  profileId: "BCS_PRELIMINARY",
  family: "BCS",
  subjectId: "GK",
  topicArea: "GK",
  difficulty: "MEDIUM",
  adaptationReason: "no performance signal; requested difficulty kept",
  provider: "gateway",
  model: "nvidia/nemotron-3.5-lightning-free",
  mock: false,
  count: 1,
  promptVersion: "adaptive-practice-v1",
  usage: { inputTokens: 10, outputTokens: 5, costUsd: 0, durationMs: 20 },
};

function streamResponse(body: string) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(body));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { "content-type": "application/x-ndjson" } });
}

function stubFetch() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/practice/generate")) {
      return streamResponse(
        [
          JSON.stringify({ type: "progress", stage: "generate" }),
          JSON.stringify({ type: "question", ...question }),
          JSON.stringify({ type: "meta", ...meta }),
        ].join("\n") + "\n",
      );
    }
    if (url.includes("/submit")) {
      return new Response(JSON.stringify({
        result: {
          practiceSetId: "set-1",
          correct: 1,
          total: 1,
          percentage: 100,
          nextDifficulty: "HARD",
          reviews: [{ position: 1, correctOption: "B", explanation: "Two plus two is four.", method: "independent-solver" }],
        },
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("AdaptivePracticePanel", () => {
  beforeEach(() => stubFetch());
  afterEach(() => vi.unstubAllGlobals());

  it("streams a question, withholds the answer key, then releases it after submit", async () => {
    render(<AdaptivePracticePanel profiles={profiles} selectedProfileId="BCS_PRELIMINARY" />);

    fireEvent.click(screen.getByRole("button", { name: /প্রশ্ন তৈরি করুন/ }));

    expect(await screen.findByText(/What is 2\+2\?/)).toBeInTheDocument();
    expect(screen.getByText(/nvidia\/nemotron-3.5-lightning-free/)).toBeInTheDocument();
    expect(screen.queryByText(/Two plus two is four/)).not.toBeInTheDocument();
    expect(screen.queryByText(/সঠিক:/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /B\./ }));
    fireEvent.click(screen.getByRole("button", { name: /উত্তর জমা দিন/ }));

    await waitFor(() => expect(screen.getByText(/Two plus two is four/)).toBeInTheDocument());
    expect(screen.getByText(/সঠিক:/)).toBeInTheDocument();
    expect(screen.getByText(/পরবর্তী ডিফিকাল্টি HARD/)).toBeInTheDocument();
  });

  it("does not call the generator when no BCS/Bank profile is available", () => {
    const fetchMock = vi.mocked(fetch);
    render(<AdaptivePracticePanel profiles={[]} />);
    const button = screen.getByRole("button", { name: /প্রশ্ন তৈরি করুন/ });
    expect(button).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
