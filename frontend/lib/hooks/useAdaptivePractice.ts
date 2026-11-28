// frontend/lib/hooks/useAdaptivePractice.ts
// Browser-side NDJSON consumer for the short adaptive practice flow. The
// stream never contains a correct option or an explanation; those arrive only
// from the submit response after the server has scored the attempt.

"use client";

import { useCallback, useRef, useState } from "react";
import type { AdaptiveExam } from "@/lib/types";

export type AdaptivePracticeInput = {
  profileId: string;
  subjectId?: string;
  topicArea?: string;
  difficulty: AdaptiveExam.DifficultyBand;
  userPerformance?: number;
  previousQuestions?: string[];
};

type StreamFrame =
  | ({ type: "progress" } & Record<string, unknown>)
  | ({ type: "question" } & AdaptiveExam.PracticeQuestion)
  | ({ type: "meta" } & AdaptiveExam.PracticeMeta)
  | ({ type: "error"; message: string })
  | Record<string, unknown>;

export function useAdaptivePractice() {
  const [questions, setQuestions] = useState<AdaptiveExam.PracticeQuestion[]>([]);
  const [meta, setMeta] = useState<AdaptiveExam.PracticeMeta | null>(null);
  const [answers, setAnswers] = useState<Record<number, AdaptiveExam.OptionKey>>({});
  const [result, setResult] = useState<AdaptiveExam.PracticeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const metaRef = useRef<AdaptiveExam.PracticeMeta | null>(null);

  const reset = useCallback(() => {
    setQuestions([]);
    setMeta(null);
    setAnswers({});
    setResult(null);
    setError(null);
    metaRef.current = null;
  }, []);

  const generate = useCallback(async (input: AdaptivePracticeInput) => {
    reset();
    setLoading(true);
    try {
      const response = await fetch("/api/adaptive-exam/practice/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-id": crypto.randomUUID(),
        },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { error?: string; message?: string };
        throw new Error(payload.error ?? payload.message ?? `Generation failed (${response.status}).`);
      }
      if (!response.body) throw new Error("No response body from the generator.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const handleLine = (line: string) => {
        if (!line.trim()) return;
        let frame: StreamFrame;
        try {
          frame = JSON.parse(line) as StreamFrame;
        } catch {
          // A partial or non-protocol line is not a question; keep streaming.
          return;
        }
        if (frame.type === "question") {
          setQuestions((current) => [...current, frame as AdaptiveExam.PracticeQuestion]);
        } else if (frame.type === "meta") {
          const next = frame as AdaptiveExam.PracticeMeta;
          metaRef.current = next;
          setMeta(next);
        } else if (frame.type === "error") {
          const message = typeof frame.message === "string" ? frame.message : "Generation failed.";
          setError(message);
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) handleLine(line);
        if (done) break;
      }
      handleLine(buffer);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Generation failed.");
    } finally {
      setLoading(false);
    }
  }, [reset]);

  const choose = useCallback((position: number, option: AdaptiveExam.OptionKey) => {
    setAnswers((current) => ({ ...current, [position]: option }));
  }, []);

  const submit = useCallback(async () => {
    const practiceSetId = metaRef.current?.practiceSetId;
    if (!practiceSetId || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/adaptive-exam/practice/${encodeURIComponent(practiceSetId)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-request-id": crypto.randomUUID() },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([position, option]) => ({
            position: Number(position),
            option,
          })),
        }),
      });
      const payload = await response.json().catch(() => ({})) as {
        result?: AdaptiveExam.PracticeResult;
        error?: string;
        message?: string;
      };
      if (!response.ok || !payload.result) {
        throw new Error(payload.error ?? payload.message ?? `Submit failed (${response.status}).`);
      }
      setResult(payload.result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Submit failed.");
    } finally {
      setSubmitting(false);
    }
  }, [answers, submitting]);

  return {
    questions,
    meta,
    answers,
    result,
    loading,
    submitting,
    error,
    generate,
    choose,
    submit,
    reset,
  };
}
