import { describe, expect, it } from "vitest";

import { getSeedProfile } from "~backend/services/adaptive-exam/profile-seeds";
import { createSubjectSpecialistService } from "~backend/services/adaptive-exam/subject-specialist";
import { createQuestionGenerationService } from "~backend/services/adaptive-exam/question-generation";
import { createQuestionIdentityService } from "~backend/services/adaptive-exam/question-identity";
import type {
  AnswerVerificationPort,
  GlobalDuplicateService,
  SelectedQuestion,
} from "~backend/services/adaptive-exam/contracts";

const USAGE = { inputTokens: 10, outputTokens: 10, costUsd: 0, durationMs: 1 };

function generated(text: string) {
  return {
    questionText: text,
    options: { A: "1", B: "2", C: "3", D: "4" },
    correctOption: "A" as const,
    explanation: `Explanation for ${text}`,
    topicPath: "topic",
    difficulty: "MEDIUM" as const,
    provenance: {
      sourceType: "ORIGINAL" as const,
      generation: {
        provider: "test",
        model: "test-model",
        promptVersion: "v1",
        mock: true,
        usage: USAGE,
      },
    },
  };
}

function harness(disputedFirstRoundIndices: number[], alwaysDisputed = false) {
  const requestedCounts: number[] = [];
  let round = 0;
  const ai = {
    async generate(request: { count: number }) {
      requestedCounts.push(request.count);
      const currentRound = round;
      round += 1;
      return {
        questions: Array.from({ length: request.count }, (_, index) => {
          const disputed = alwaysDisputed || (currentRound === 0 && disputedFirstRoundIndices.includes(index));
          return generated(`Round-${currentRound}-Question-${index}${disputed ? "-DISPUTED" : ""}?`);
        }),
        provider: "test",
        model: "test-model",
        promptVersion: "v1",
        durationMs: 1,
        usage: USAGE,
      };
    },
  };
  const verification: AnswerVerificationPort = {
    async verify(input) {
      if (input.questionText?.includes("DISPUTED")) {
        return {
          accepted: false,
          reason: "Independent solver disagrees with the claimed answer.",
          method: "independent-solver",
          confidence: 0,
        };
      }
      return {
        accepted: true,
        correctOption: input.claimedOption,
        reason: "Claimed answer agreed by independent solver.",
        method: "independent-solver",
        confidence: 0.9,
      };
    },
  };
  const duplicateGate: GlobalDuplicateService = {
    async check() {
      return { level: "NONE", accepted: true, reason: "accepted" };
    },
    async record() {},
  };
  const service = createQuestionGenerationService({
    identity: createQuestionIdentityService(),
    duplicateGate,
    verification,
  });
  const profile = getSeedProfile("BCS_PRELIMINARY");
  if (!profile) throw new Error("missing profile");
  const ctx = { userId: "u1", requestId: "r", ports: { ai } } as never;
  return { service, profile, requestedCounts, specialists: createSubjectSpecialistService(), ctx };
}

function selected(positions: number[]): SelectedQuestion[] {
  return positions.map((position) => ({
    position,
    sourceType: "ORIGINAL" as const,
    subjectId: "bcs.bangladesh",
    topicPath: "topic",
    language: "en" as const,
    difficulty: "MEDIUM" as const,
  }));
}

describe("adaptive generation repair candidates", () => {
  it("uses a fresh 5-question batch for a disputed position without consuming another position's candidate", async () => {
    const h = harness([0]);
    const result = await h.service.generateWithKeys(
      selected([1]),
      h.profile,
      h.specialists,
      h.ctx,
    );
    expect(h.service.maxRepairAttempts()).toBe(4);
    expect(h.requestedCounts).toEqual([5, 5]);
    expect(result.candidateQuestions).toHaveLength(1);
    // Round 1 index 0 was disputed; the fresh round-2 batch supplies a
    // genuinely new candidate at the same index.
    expect(result.candidateQuestions[0].questionText).toBe("Round-1-Question-0?");
    expect(result.answerKeyEntries[0].correctOption).toBe("A");
  });

  it("resolves every position independently when one candidate is disputed", async () => {
    const h = harness([2]);
    const result = await h.service.generateWithKeys(
      selected([1, 2, 3, 4, 5]),
      h.profile,
      h.specialists,
      h.ctx,
    );
    expect(result.candidateQuestions.map((q) => q.position)).toEqual([1, 2, 3, 4, 5]);
    const texts = result.candidateQuestions.map((q) => q.questionText);
    expect(new Set(texts).size).toBe(5);
    // Positions 1, 3, 4, 5 resolve from round 1; position 3 (index 2) resolves
    // from the fresh round-2 batch at its own index.
    expect(texts).toContain("Round-1-Question-2?");
    expect(texts).toContain("Round-0-Question-1?");
    expect(texts).not.toContain("Round-0-Question-2-DISPUTED?");
    expect(result.answerKeyEntries).toHaveLength(5);
  });

  it("fails loud when no candidate passes independent verification", async () => {
    const h = harness([], true);
    await expect(
      h.service.generateWithKeys(selected([1]), h.profile, h.specialists, h.ctx),
    ).rejects.toThrow(/failed independent verification or duplicate checks/);
    expect(h.requestedCounts.length).toBe(4);
  });
});
