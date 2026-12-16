"use client";

import { CheckCircle } from "@phosphor-icons/react";
import RichText from "@/components/ui/RichText";
import { getCorrectSet } from "@/lib/question-type";
import type { QuestionDTO } from "@/lib/types";

const OPTION_LETTERS = ["ক", "খ", "গ", "ঘ"] as const;

/**
 * Bulk answer key for a Question Bank context (a subject/filter set in the
 * subject section, or one paper in the exam section). Answers and explanations
 * are already present in QuestionDTO — this is a study aid, not an attempt:
 * nothing is submitted and no progress is recorded.
 *
 * Every question is shown with its full option list and the correct option(s)
 * marked, so a PYQ can be reviewed in place without opening each card. When a
 * question stores its answer outside the options (image/scenario based), the
 * correct-answer text is shown as a fallback instead.
 */
export default function QuestionAnswerKey({
  questions,
  title = "সব উত্তর ও ব্যাখ্যা",
}: {
  questions: QuestionDTO[];
  title?: string;
}) {
  return (
    <section
      aria-label={title}
      data-cy="answer-key"
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-raised)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] font-mono">{title}</h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          {questions.length}টি প্রশ্ন
        </span>
      </div>

      {questions.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">দেখার জন্য এখনো কোনো প্রশ্ন লোড হয়নি।</p>
      ) : (
        <ol className="space-y-3">
          {questions.map((q, i) => {
            // correctAnswers is authoritative when present; fall back to the
            // legacy single-answer field. Handles single- and multi-answer PYQs.
            const correctSet = getCorrectSet(q);
            const correctInOptions = q.options.some(
              (opt) => opt.trim().length > 0 && correctSet.includes(opt.trim()),
            );

            return (
              <li
                key={q.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5"
              >
                <div className="flex items-start gap-2">
                  <span className="shrink-0 text-[11px] font-mono text-[var(--text-muted)] pt-0.5">
                    #{i + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                    {q.question ? (
                      <RichText text={q.question} />
                    ) : (
                      <span className="text-[var(--text-muted)]">(চিত্রনির্ভর প্রশ্ন)</span>
                    )}
                  </p>
                </div>

                {q.options.length > 0 && (
                  <ul className="mt-3 space-y-2" data-cy="answer-key-options">
                    {q.options.map((opt, oi) => {
                      const isCorrect = correctSet.includes(opt.trim());
                      return (
                        <li
                          key={oi}
                          data-cy="answer-key-option"
                          data-correct={isCorrect}
                          className={`flex items-start gap-3 p-2.5 rounded-lg border ${
                            isCorrect
                              ? "border-[var(--success)] bg-[var(--success)]/10"
                              : "border-[var(--border-subtle)] bg-[var(--surface-muted)]"
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                              isCorrect
                                ? "bg-[var(--success)] text-[var(--text-inverse)]"
                                : "bg-[var(--border-default)] text-[var(--text-secondary)]"
                            }`}
                          >
                            {OPTION_LETTERS[oi] ?? oi + 1}
                          </span>
                          <span className="text-sm leading-relaxed text-[var(--text-primary)] flex-1 min-w-0">
                            <RichText text={opt} />
                          </span>
                          {isCorrect && (
                            <CheckCircle
                              className="w-4 h-4 text-[var(--success)] shrink-0 mt-1"
                              aria-label="সঠিক উত্তর"
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {!correctInOptions && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--success)]/25 bg-[var(--success)]/10 p-2.5">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--success)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                        সঠিক উত্তর
                      </span>
                      <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)] mt-0.5">
                        <RichText text={q.correctAnswer} />
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-2 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-2.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    ব্যাখ্যা
                  </span>
                  {q.explanation ? (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] mt-0.5">
                      <RichText text={q.explanation} />
                    </p>
                  ) : (
                    <p className="text-sm text-[var(--text-muted)] mt-0.5">
                      এই প্রশ্নের জন্য কোনো ব্যাখ্যা নেই।
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
