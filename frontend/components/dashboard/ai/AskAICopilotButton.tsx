"use client";

import { useState, useRef, useCallback } from "react";
import { Sparkle, Spinner, X } from "@phosphor-icons/react";
import { runAgentTurn } from "@/lib/services/ai/agent";
import { AIError } from "@/lib/services/ai/client";
import AISourceFooter from "./AISourceFooter";
import RichText from "@/components/ui/RichText";

interface AskAICopilotButtonProps {
  question: string;
  context?: {
    subjectId?: number;
    topicId?: number;
    topicPath?: string;
    questionId?: number;
  };
  intent?: string;
  label?: string;
  className?: string;
}

export default function AskAICopilotButton({
  question,
  context,
  intent = "study_copilot",
  label = "Ask AI Copilot",
  className = "",
}: AskAICopilotButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [source, setSource] = useState<string>("mock");
  const [model, setModel] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleAsk = useCallback(async () => {
    if (loading) return;
    setOpen(true);
    setLoading(true);
    setError(null);
    setAnswer("");

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await runAgentTurn({
        question,
        context,
        intent,
        signal: controller.signal,
        onDelta: (delta) => setAnswer((prev) => prev + delta),
      });
      setSource(result.source);
      setModel(result.model);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof AIError ? err.message : "Could not reach AI Copilot.");
    } finally {
      setLoading(false);
    }
  }, [loading, question, context, intent]);

  const handleClose = () => {
    abortRef.current?.abort();
    setOpen(false);
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => { void handleAsk(); }}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors hover:opacity-90 disabled:opacity-60"
        style={{
          borderColor: "var(--dashboard-border-muted)",
          background: "var(--dashboard-primary-subtle)",
          color: "var(--dashboard-primary)",
        }}
      >
        {loading ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : <Sparkle className="h-3.5 w-3.5" />}
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="mt-2 rounded-xl border p-3 text-xs leading-relaxed"
          style={{
            borderColor: "var(--dashboard-border-muted)",
            background: "var(--dashboard-surface-solid)",
            color: "var(--dashboard-text-primary)",
          }}
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-semibold" style={{ color: "var(--dashboard-primary)" }}>
              AI Study Copilot
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close AI Copilot"
              className="rounded p-1 hover:opacity-75"
              style={{ color: "var(--dashboard-text-muted)" }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {error ? (
            <p className="text-rose-400">{error}</p>
          ) : answer ? (
            <RichText text={answer} />
          ) : (
            <p style={{ color: "var(--dashboard-text-muted)" }}>Thinking...</p>
          )}
          {!loading && answer && <AISourceFooter provider={source} model={model} />}
        </div>
      )}
    </div>
  );
}
