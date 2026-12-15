"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, ArrowUp, CaretDown, ArrowCounterClockwise } from "@phosphor-icons/react";
import { api } from "@/lib/services/api";
import RichText from "@/components/ui/RichText";
import type { QuestionDTO } from "@/lib/types";

export type DrillAnswered = {
  questionId: number;
  selected: string;
  correct: boolean;
  masteryStatus?: string | null;
  justMastered?: boolean;
};

/**
 * Scrollable practice view: every question in the set is rendered at once in a
 * single scrollable column and can be answered independently. Submit is always
 * available — any subset (including none) is accepted — and after submission
 * correctness feedback and explanations are revealed inline for every question.
 *
 * Unlike the one-at-a-time QuestionDrill, this is optimized for reviewing a
 * large question set by scrolling rather than stepping. It is shared by the
 * MISTAKES tab and both Question Bank browse sections.
 */

export default function ScrollPractice({
  questions,
  onExit,
  title = "প্র্যাকটিস",
  onComplete,
}: {
  questions: QuestionDTO[];
  onExit?: () => void;
  title?: string;
  /** Called with the answered records (incl. mastery feedback) once submitted. */
  onComplete?: (answered: DrillAnswered[]) => void;
}) {
  const [answers, setAnswers] = useState<Record<number, string | undefined>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [feedback, setFeedback] = useState<
    Record<number, { masteryStatus?: string | null; justMastered?: boolean } | undefined>
  >({});
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const listRef = useRef<HTMLDivElement>(null);
  // Synchronous in-flight guard: /api/practice/submit is non-idempotent, so a
  // rapid mobile double-tap must never fire the request twice before React
  // re-renders with `submitting=true`.
  const submitInFlightRef = useRef(false);

  const answeredCount = Object.keys(answers).length;
  const total = questions.length;

  const drillResults = useMemo<DrillAnswered[]>(
    () =>
      questions.map((q) => {
        const selected = answers[q.id];
        return {
          questionId: q.id,
          selected: selected ?? "",
          correct: selected != null && selected.trim() === q.correctAnswer.trim(),
          ...(feedback[q.id] ?? {}),
        };
      }),
    [questions, answers, feedback],
  );

  const toggleExpand = (id: number) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = async () => {
    if (submitting || submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    setSubmitting(true);
    const payload = questions
      .filter((q) => answers[q.id] != null)
      .map((q) => ({ questionId: q.id, selected: answers[q.id] as string }));
    try {
      const res = await api.submitPractice(payload);
      const fb = res.feedback ?? {};
      setFeedback(fb);
    } catch {
      // Recording failure shouldn't block the user from reviewing the
      // answers — but it must not be silent either (B15): surface it.
      setSubmitError(true);
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
      setSubmitted(true);
      const prefersReduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior: ScrollBehavior = prefersReduced ? "instant" as ScrollBehavior : "smooth";
      const dash = typeof document !== "undefined" ? document.getElementById("dashboard-content") : null;
      if (dash) {
        if (typeof dash.scrollTo === "function") { try { dash.scrollTo({ top: 0, behavior }); } catch { dash.scrollTop = 0; } } else dash.scrollTop = 0;
      }
      const lr = listRef.current;
      if (lr) {
        if (typeof lr.scrollTo === "function") { try { lr.scrollTo({ top: 0, behavior }); } catch { lr.scrollTop = 0; } } else lr.scrollTop = 0;
      }
    }
  };

  const reset = () => {
    setAnswers({});
    setSubmitted(false);
    setFeedback({});
    setExpanded({});
    const lr = listRef.current;
    if (lr) {
      if (typeof lr.scrollTo === "function") { try { lr.scrollTo({ top: 0 }); } catch { lr.scrollTop = 0; } } else lr.scrollTop = 0;
    }
  };

  const finish = () => {
    if (submitted) onComplete?.(drillResults);
  };

  if (questions.length === 0) {
    return (
      <div className="glass-card rounded-2xl border border-terminal-border p-8 text-center">
        <p className="text-sm text-[var(--dashboard-text-muted)] font-mono">কোনো প্রশ্ন নেই</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-sm font-medium text-[var(--text-primary)] font-mono">{title}</h3>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-[var(--dashboard-text-muted)] font-mono">
            {submitted
              ? `${drillResults.filter((a) => a.correct).length}/${total} ঠিক`
              : `${answeredCount}/${total} উত্তর দেওয়া হয়েছে`}
          </span>
          {!submitted && onExit && (
            <button
              type="button"
              onClick={onExit}
              className="min-h-11 px-3 text-xs text-[var(--dashboard-text-muted)] font-mono hover:text-[var(--dashboard-text-secondary)] transition-colors"
            >
              বাতিল
            </button>
          )}
        </div>
      </div>

      {!submitted && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--dashboard-text-muted)] font-mono">
          <span className="px-2 py-1 rounded bg-[var(--dashboard-primary-subtle)] border border-[var(--primary)]/20 text-[var(--dashboard-primary)]">
            {answeredCount === 0
              ? "এখনো কোনো উত্তর দেওয়া হয়নি"
              : answeredCount === total
                ? "সব প্রশ্নের উত্তর দেওয়া হয়েছে"
                : `${answeredCount}/${total} উত্তর দেওয়া হয়েছে`}
          </span>
          <span>যেকোনো সংখ্যক উত্তর দিয়ে জমা দিন; বাকি প্রশ্নের উত্তর ও ব্যাখ্যা জমার পর দেখা যাবে।</span>
        </div>
      )}

      <div
        ref={listRef}
        className="space-y-4 max-h-[60vh] overflow-y-auto overscroll-contain pr-1 scroll-pb-4"
      >
        {questions.map((q, qi) => {
          const selected = answers[q.id];
          const isCorrect = submitted && selected != null && selected.trim() === q.correctAnswer.trim();
          const qFb = feedback[q.id];
          const isOpen = expanded[q.id] !== false;
          return (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(qi * 0.03, 0.4) }}
              className={`glass-card rounded-2xl border p-4 ${
                !submitted || selected == null
                  ? "border-terminal-border"
                  : qFb?.justMastered
                    ? "border-[var(--primary)]/40"
                    : isCorrect
                      ? "border-[var(--primary)]/20"
                      : "border-[var(--danger)]/30"
              }`}
            >
              <div className="text-[11px] text-[var(--dashboard-text-muted)] font-mono uppercase tracking-wider mb-2">
                {q.subject} • {q.topic}
                {q.year ? ` • ${q.year}` : ""}
                {q.sourceExam ? ` • ${q.sourceExam}` : ""}
              </div>

              <div className="rounded-xl border p-3 mb-3" style={{ background: "var(--dashboard-surface-raised)", borderColor: "var(--dashboard-border-muted)" }}>
                <h4 className="text-[15px] font-semibold leading-relaxed" style={{ color: "var(--dashboard-text-primary)", lineHeight: "1.6" }}><RichText text={q.question} /></h4>
              </div>

              <div className="space-y-2">
                {q.options.map((opt, i) => {
                  const optLetter = String.fromCharCode(65 + i);
                  const isSelected = selected === opt;
                  const isAnswer = opt.trim() === q.correctAnswer.trim();
                  let style: React.CSSProperties = {};
                  if (submitted) {
                    if (isAnswer) style = { borderColor: "var(--dashboard-success)", background: "var(--dashboard-success-subtle)", color: "var(--dashboard-success)" };
                    else if (isSelected) style = { borderColor: "var(--dashboard-danger)", background: "var(--dashboard-danger-subtle)", color: "var(--dashboard-danger)" };
                    else style = { borderColor: "var(--dashboard-border-strong)", background: "var(--dashboard-surface)", color: "var(--dashboard-text-muted)" };
                  } else if (isSelected) {
                    style = { borderColor: "var(--dashboard-primary)", background: "var(--dashboard-primary-subtle)", color: "var(--dashboard-primary)" };
                  } else {
                    style = { borderColor: "var(--dashboard-border-strong)", background: "var(--dashboard-surface)", color: "var(--dashboard-text-primary)" };
                  }
                  return (
                    <button
                      key={optLetter}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className="w-full min-h-11 text-left px-3.5 py-2.5 rounded-lg border text-sm transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                      style={style}
                    >
                      <span className="font-bold">{optLetter}.</span>
                      <span className="font-medium" style={{ fontFamily: 'inherit' }}><RichText text={opt} /></span>
                      {submitted && isAnswer && <CheckCircle className="w-4 h-4 ml-auto" style={{ color: "var(--dashboard-success)" }} />}
                      {submitted && isSelected && !isAnswer && <XCircle className="w-4 h-4 ml-auto" style={{ color: "var(--dashboard-danger)" }} />}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div className="mt-3 flex items-center gap-2 text-xs font-mono flex-wrap">
                  {selected == null ? (
                    <span className="px-2 py-0.5 rounded bg-[var(--surface-overlay)] text-[var(--dashboard-text-muted)] border border-terminal-border">
                      উত্তর দেওয়া হয়নি — সঠিক উত্তর সবুজে চিহ্নিত।
                    </span>
                  ) : qFb?.justMastered ? (
                    <span className="px-2 py-0.5 rounded bg-[var(--dashboard-primary-subtle)] text-[var(--dashboard-primary)] border border-[var(--primary)]/40">
                      এই প্রশ্নটি এখন আয়ত্ত, চমৎকার!
                    </span>
                  ) : isCorrect ? (
                    <span className="px-2 py-0.5 rounded bg-[var(--dashboard-primary-subtle)] text-[var(--dashboard-primary)] border border-[var(--primary)]/25">
                      সঠিক হয়েছে, অগ্রগতি হয়েছে।
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-[var(--dashboard-warning-subtle)] text-[var(--dashboard-warning)] border border-amber-500/25">
                      ভুল হয়েছে, সঠিক উত্তর সবুজে চিহ্নিত।
                    </span>
                  )}

                  {q.explanation && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(q.id)}
                      className="ml-auto min-h-11 flex items-center gap-1 text-[var(--dashboard-text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <CaretDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      ব্যাখ্যা
                    </button>
                  )}
                </div>
              )}

              {submitted && isOpen && q.explanation && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-2 text-sm text-[var(--dashboard-text-muted)] border-t border-terminal-border pt-3 overflow-hidden"
                  style={{ lineHeight: "1.7" }}
                >
                  💡 <RichText text={q.explanation} />
                </motion.p>
              )}
            </motion.div>
          );
        })}
      </div>

      {submitError && (
        <p role="alert" className="text-xs text-red-500 mb-2">
          সার্ভারে উত্তর সংরক্ষণ করা যায়নি — তবুও নিচে আপনার উত্তরগুলো দেখতে পারেন।
        </p>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap sticky bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom,0px)+8px)] lg:bottom-2 z-30 -mx-1 px-1 pb-1 bg-[var(--dashboard-surface)]">
        {!submitted ? (
          <>
            <span className="text-xs text-[var(--dashboard-text-muted)] font-mono">
              {answeredCount === 0 ? "কোনো উত্তর বাছাই হয়নি" : `${answeredCount}/${total} উত্তর বাছাই হয়েছে`}
            </span>
            <button
              onClick={() => void handleSubmit()}
              disabled={submitting}
              className="px-6 py-2.5 min-h-11 bg-[var(--accent)] text-[var(--dashboard-text-inverse)] font-mono text-sm rounded-lg hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 flex items-center gap-2"
            >
              <ArrowUp className="w-4 h-4" /> {submitting ? "সংরক্ষণ হচ্ছে…" : "উত্তর জমা দিন"}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={reset}
              className="min-h-11 px-4 py-2 bg-[var(--surface-raised)] border border-[var(--dashboard-border-muted)] rounded-lg text-[var(--dashboard-text-secondary)] font-mono text-sm hover:text-[var(--text-primary)] transition-colors flex items-center gap-2"
            >
              <ArrowCounterClockwise className="w-4 h-4" /> আবার
            </button>
            {(onComplete || onExit) && (
              <button
                onClick={finish}
                className="px-5 py-2.5 min-h-11 bg-[var(--accent)] text-[var(--dashboard-text-inverse)] font-mono text-sm rounded-lg hover:bg-[var(--accent-hover)] transition-colors flex items-center gap-2"
              >
                রেজাল্ট দেখুন
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
