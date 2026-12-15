"use client";

import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSearchParams } from "next/navigation";
import { t } from "@/lib/lang-ctx";
import { useLanguage } from "@/lib/lang-ctx";
import { useToast } from "@/components/ui/use-toast";
import { Language } from "@/lib/lang-ctx";

interface ExamQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  subject: string;
  topic: string;
  subtopic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

interface LiveExamRunnerProps {
  attemptId: string;
  questions: ExamQuestion[];
  durationSec: number;
  onSubmit: (answers: Record<number, string>) => Promise<void>;
  onNavigateBack: () => void;
}

export function LiveExamRunner({
  attemptId,
  questions,
  durationSec,
  onSubmit,
  onNavigateBack,
}: LiveExamRunnerProps) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [remainingSec, setRemainingSec] = useState(durationSec);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<number | null>(null);
  const pageHideRef = useRef<boolean>(false);

  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, string>>({});
  const [questionStatuses, setQuestionStatuses] = useState<Record<number, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<number>>(new Set());

  // Initialize question statuses
  useEffect(() => {
    questions.forEach((q) => {
      questionStatuses[q.id] = "not-visited";
    });
  }, [questions]);

  // Timer logic
  useEffect(() => {
    if (isPaused || remainingSec <= 0) {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    timerRef.current = window.setInterval(() => {
      setRemainingSec((prev: number) => {
        const newRemaining = prev - 1;
        if (newRemaining <= 0) {
          window.clearInterval(timerRef.current!);
          timerRef.current = null;
          onSubmit(selectedOptions).then(() => {
            toast({
              title: lang === "bn" ? "সমাপ্তি" : "Exam Complete",
              description:
                lang === "bn"
                  ? "টাইমার শেষ। স্কোর রিপোর্ট দেখতে চাইহে?"
                  : "Timer expired. View score report?",
            });
          });
        }
        return newRemaining;
      });
    }, 1000);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [isPaused, onSubmit, selectedOptions, toast]);

  // Page hide / save persistence
  useEffect(() => {
    const handlePageHide = () => {
      pageHideRef.current = true;
      const state = {
        currentIdx: currentQuestionIdx,
        selections: selectedOptions,
        statuses: questionStatuses,
        marked: Array.from(markedForReview),
      };
      try {
        localStorage.setItem("exam-state-" + attemptId, JSON.stringify(state));
      } catch (e) {
        console.error("Failed to save exam state", e);
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      pageHideRef.current = true;
      const state = {
        currentIdx: currentQuestionIdx,
        selections: selectedOptions,
        statuses: questionStatuses,
        marked: Array.from(markedForReview),
      };
      try {
        localStorage.setItem("exam-state-" + attemptId, JSON.stringify(state));
        e.preventDefault();
        e.returnValue = "";
      } catch (e) {
        console.error("Failed to save exam state", e);
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [attemptId, currentQuestionIdx, selectedOptions, questionStatuses, markedForReview]);

  // Sync from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("exam-state-" + attemptId);
      if (saved) {
        const state = JSON.parse(saved);
        if (state.selections) setSelectedOptions(state.selections);
        if (state.statuses) {
          Object.assign(questionStatuses, state.statuses);
        }
        if (state.marked) setMarkedForReview(new Set(state.marked));
        if (state.currentIdx !== undefined) setCurrentQuestionIdx(state.currentIdx);
      }
    } catch (e) {
      console.error("Failed to restore exam state", e);
    }
  }, [attemptId]);

  // Update question status when answering or changing question
  useEffect(() => {
    questions.forEach((q) => {
      if (currentQuestionIdx === 0 || q.id === questions[currentQuestionIdx - 1]?.id) {
        // Logic to update status based on current question
      }
    });
    // Set current question as "current"
    questionStatuses[currentQuestionIdx] = "current";
    // Set answered questions
    Object.keys(selectedOptions).forEach((key) => {
      const id = Number(key);
      if (questionStatuses[id] !== "current") {
        questionStatuses[id] = "answered";
      }
    });
    // Set marked questions
    markedForReview.forEach((id) => {
      if (questionStatuses[id] !== "current" && questionStatuses[id] !== "answered") {
        questionStatuses[id] = "marked";
      }
    });
  }, [currentQuestionIdx, selectedOptions, markedForReview, questionStatuses]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const q = questions[currentQuestionIdx];
      if (!q) return;

      if (e.key >= "1" && e.key <= "4") {
        e.preventDefault();
        const optionIdx = parseInt(e.key) - 1;
        if (optionIdx >= 0 && optionIdx < q.options.length) {
          const optionId = q.options[optionIdx];
          setSelectedOptions((prev) => ({
            ...prev,
            [q.id]: optionId,
          }));
        }
      } else if (e.key >= "A" && e.key <= "D") {
        e.preventDefault();
        const optionIdx = e.key.charCodeAt(0) - 65;
        if (optionIdx >= 0 && optionIdx < q.options.length) {
          const optionId = q.options[optionIdx];
          setSelectedOptions((prev) => ({
            ...prev,
            [q.id]: optionId,
          }));
        }
      } else if (e.key === "n" || e.key === "ArrowRight") {
        e.preventDefault();
        if (currentQuestionIdx < questions.length - 1) {
          setCurrentQuestionIdx((curr) => curr + 1);
        }
      } else if (e.key === "p" || e.key === "ArrowLeft") {
        e.preventDefault();
        if (currentQuestionIdx > 0) {
          setCurrentQuestionIdx((curr) => curr - 1);
        }
      } else if (e.key === "f" || e.key === "m") {
        e.preventDefault();
        setMarkedForReview((prev) => {
          const newSet = new Set(prev);
          newSet.toggle(currentQuestionIdx);
          return newSet;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentQuestionIdx, questions, selectedOptions, markedForReview]);

  // Format remaining time
  const getRemainingLabel = (sec: number): string => {
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    if (lang === "bn") {
      return m + " মিনিট " + r + " সেকেন্ড";
    }
    const mStr = m.toString().padStart(2, "0");
    const rStr = r.toString().padStart(2, "0");
    return mStr + ":" + rStr + "s remaining";
  };

  const remainingLabel = getRemainingLabel(remainingSec);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    const answers: Record<number, string> = {};
    questions.forEach((q) => {
      answers[q.id] = selectedOptions[q.id] || "";
    });
    await onSubmit(answers);
  }, [onSubmit, selectedOptions, questions]);

  // Toggle pause
  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const q = questions[currentQuestionIdx];

  return (
    <div className="min-h-screen bg-[var(--dashboard-background)]">
      <div
        className="sticky top-0 z-10 backdrop-blur-md bg-[var(--dashboard-surface)]/80 border-b border-[var(--dashboard-border-muted)]"
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[14px] font-medium text-[var(--dashboard-text-primary)]">
              {lang === "bn" ? "মock test" : "Exam"}
            </span>
            <span className="text-[12px] text-[var(--dashboard-text-secondary)]">
              {remainingLabel}
            </span>
          </div>
          <div className="text-sm">
            {lang === "bn" ? `${currentQuestionIdx + 1} / ${questions.length}` : `${currentQuestionIdx + 1} / ${questions.length}`}
            {" "}
            {lang === "bn" ? "উত্তর জমা দিন" : "Answered"}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto p-4 pb-24">
        <div className="rounded-2xl border p-6 mb-4 min-w-0 bg-[var(--dashboard-surface)]">
          {q && (
            <div className="mb-5 min-w-0">
              <RichText
                text={q?.question}
                className="text-[16px] leading-relaxed break-words [overflow-wrap:anywhere] [color:var(--dashboard-text-primary)]"
              />
            </div>
          )}
          {q && (
            <div className="space-y-3">
              {q?.options.map((option, i) => (
                <div key={i} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOptions((prev) => ({
                        ...prev,
                        [q!.id]: option,
                      }));
                      setQuestionStatuses((prev) => {
                        const updated: Record<number, string> = { ...prev };
                        Object.keys(updated).forEach((k) => {
                          if (parseInt(k) === q!.id) {
                            updated[k] = "answered";
                          }
                        });
                        return updated;
                      });
                    }}
                    className={`
                      w-full rounded-xl border p-4 transition-all hover:bg-[var(--dashboard-surface-hover)]
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]
                      ${selectedOptions[q!.id] === option && "bg-[var(--dashboard-primary-subtle)] border-[var(--dashboard-primary)]"}
                      cursor-pointer
                    `
                    }
                    aria-label={option}
                    style={{ minHeight: "unset" }}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`w-6 h-6 flex-shrink-0 flex items-center justify-center text-xs font-mono rounded ${selectedOptions[q!.id] === option ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-text-inverse)]" : "border-2 border-[var(--dashboard-border-strong)] text-[var(--dashboard-text-primary)]"}`}
                        aria-hidden="true"
                      >
                        {String.fromCharCode(65 + i)}.${lang === "bn" ? "" : " "}
                      </span>
                      <span className="flex-1 min-w-0 text-sm font-medium">
                        <RichText text={option} className="break-words" />
                      </span>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}

          {q?.options.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setSelectedOptions((prev) => ({
                  ...prev,
                  [q!.id]: "",
                }))
              }
              className="mt-1 w-full rounded-xl border p-2.5 text-sm text-[var(--dashboard-danger)] hover:underline"
            >
              {lang === "bn" ? "সব চয়ন বাদ করুন" : "Clear Selection"}
            </button>
          )}
        </div>

        <div className="mt-4">
          <div className="hidden sm:block sm:w-80">
            {questions.map((q, i) => {
              const status = questionStatuses[q.id] || "not-visited";
              const isCurrent = q.id === questions[currentQuestionIdx].id;
              const isAnswered = selectedOptions[q.id] && selectedOptions[q.id].length > 0;
              const isMarked = markedForReview.has(q.id);
              const colorClass = isMarked
                ? "bg-[var(--dashboard-warning-subtle)] text-[var(--dashboard-warning)]"
                : isAnswered
                  ? "bg-[var(--dashboard-success-subtle)] text-[var(--dashboard-success)]"
                  : "bg-[var(--dashboard-surface-muted)] text-[var(--dashboard-text-muted)]";
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQuestionIdx(i)}
                  className={`rounded-lg border p-1.5 text-xs font-mono ${colorClass} transition-colors hover:opacity-90`}
                  aria-label={`Question ${i + 1}${status === "current" ? ", current" : status === "answered" ? ", answered" : ", unseen"} ${isMarked ? ", marked for review" : ""}`}
                  aria-current={isCurrent ? "true" : undefined}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              navigate("/dashboard/practice/" + attemptId, {
                state: { fromDrawer: true },
              })
            }
            className="sm:hidden w-full rounded-lg border p-3 mb-2 flex items-center justify-between text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
            style={{ background: "var(--dashboard-surface)" }}
          >
            {lang === "bn" ? "সর্বশ্রেণী" : "Questions"}
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M7 10l5 5 5-5M7 14l5-5 5-5" />
            </svg>
          </button>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 sm:pt-6 pointer-events-auto">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              if (currentQuestionIdx > 0) {
                setCurrentQuestionIdx((curr) => curr - 1);
              }
            }}
            className={`
              flex-1 rounded-lg border p-2.5 text-sm transition-colors focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] ${
                currentQuestionIdx === 0
                  ? "opacity-50 cursor-not-allowed"
                  : "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
              }`}
            disabled={currentQuestionIdx === 0}
            aria-label={lang === "bn" ? "Previous" : "Previous"}
          >
            {lang === "bn" ? "Previous" : "Prev"}
          </button>

          <button
            type="button"
            onClick={() =>
              setMarkedForReview((prev) => {
                const newSet = new Set(prev);
                newSet.toggle(questions[currentQuestionIdx].id);
                return newSet;
              })
            }
            className={`
              flex-1 rounded-lg border p-2.5 text-sm transition-colors focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] ${
                markedForReview.has(questions[currentQuestionIdx].id)
                  ? "bg-[var(--dashboard-warning)] text-[var(--dashboard-text-inverse)]"
                  : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"
              }`}
            aria-label={
              markedForReview.has(questions[currentQuestionIdx].id)
                ? "Remove from Review"
                : "Mark for Review"
            }
          >
            {markedForReview.has(questions[currentQuestionIdx].id) ? "Remove" : "Mark"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (currentQuestionIdx < questions.length - 1) {
                setCurrentQuestionIdx((curr) => curr + 1);
              }
            }}
            className={`
              flex-1 rounded-lg border p-2.5 text-sm transition-colors focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] ${
                currentQuestionIdx === questions.length - 1
                  ? "opacity-50 cursor-not-allowed"
                  : "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
              }`}
            disabled={currentQuestionIdx === questions.length - 1}
            aria-label={lang === "bn" ? "Next" : "Next"}
          >
            {lang === "bn" ? "Next" : "Next"}
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className={`
              flex-1 rounded-xl bg-[var(--dashboard-primary)] text-[var(--dashboard-text-inverse)] p-2.5 text-sm font-medium transition-colors focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] hover:bg-[var(--dashboard-primary-dark)]`}
            disabled={Object.keys(selectedOptions).length === 0}
            aria-label={lang === "bn" ? "Submit" : "Submit"}
          >
            {lang === "bn" ? "Submit" : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
