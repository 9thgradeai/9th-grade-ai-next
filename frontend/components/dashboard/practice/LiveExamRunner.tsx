"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  Clock,
  CloudCheck,
  CloudSlash,
  Eraser,
  Flag,
  ListBullets,
  Pause,
  Play,
  SquaresFour,
  Warning,
  X,
  XCircle,
} from "@phosphor-icons/react";
import ModalPortal from "@/components/ui/ModalPortal";
import RichText from "@/components/ui/RichText";
import { api } from "@/lib/services/api";
import { useLanguageSafe } from "@/lib/lang-ctx";
import { useDialogA11y } from "@/lib/use-dialog-a11y";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { setExamFocusMode } from "@/lib/exam-focus";
import {
  clearLocalAttemptState,
  flushResponsesBeacon,
  loadLocalAttemptState,
  mintIdempotencyKey,
  saveLocalAttemptState,
} from "@/lib/exam-attempt-storage";
import {
  PRACTICE_COPY,
  formatNumberLocale,
  formatTimerClock,
  pickText,
} from "@/lib/practice-i18n";
import type {
  ActiveAttemptPayloadDTO,
  ActiveExamQuestionDTO,
  ExamViewMode,
  SubmittedAttemptPayloadDTO,
} from "~backend/services/exam-attempt";

type InstantCheckResult = {
  isCorrect: boolean;
  correctOption: string;
  explanation: string;
};

type OmrState = "notVisited" | "answered" | "unanswered" | "marked" | "answeredMarked";

type Props = {
  attempt: ActiveAttemptPayloadDTO;
  onSubmitted: (result: SubmittedAttemptPayloadDTO) => void;
  onExit: () => void;
};

export default function LiveExamRunner({ attempt, onSubmitted, onExit }: Props) {
  const { lang } = useLanguageSafe();
  const questions = attempt.questions;
  const total = questions.length;
  const isOfficial = attempt.mode === "official";
  const isTimed = attempt.expiresAt !== null && attempt.examDurationSec > 0;

  // Enable distraction-free dashboard mode while mounted in IN_PROGRESS
  useEffect(() => {
    setExamFocusMode(true);
    return () => setExamFocusMode(false);
  }, []);

  // Merge local storage state with server responses on initial load
  const initialMerged = useMemo(() => {
    const local = loadLocalAttemptState(attempt.attemptId);
    const serverUpdatedMs = Date.parse(attempt.responses.updatedAt || "") || 0;
    const localUpdatedMs = local ? Date.parse(local.updatedAt || "") || 0 : 0;
    const useLocalPrimary = local !== null && localUpdatedMs >= serverUpdatedMs;

    const answers: Record<string, string> = {
      ...attempt.responses.answers,
      ...(local?.answers ?? {}),
    };
    const flaggedSet = new Set<number>([
      ...attempt.responses.flaggedIds,
      ...(local?.flaggedIds ?? []),
    ]);
    const timeSpentMs: Record<string, number> = { ...attempt.responses.timeSpentMs };
    if (local?.timeSpentMs) {
      for (const [k, v] of Object.entries(local.timeSpentMs)) {
        timeSpentMs[k] = Math.max(timeSpentMs[k] ?? 0, v);
      }
    }
    const rawIdx = useLocalPrimary ? local.currentIndex : attempt.responses.currentIndex;
    const currentIndex = Math.max(0, Math.min(Math.max(0, total - 1), rawIdx || 0));
    const visited = new Set<number>(local?.visitedIds ?? []);
    if (questions[currentIndex]) visited.add(questions[currentIndex].id);
    for (const qidStr of Object.keys(answers)) {
      const n = Number(qidStr);
      if (Number.isInteger(n)) visited.add(n);
    }

    return {
      answers,
      flaggedIds: [...flaggedSet],
      visitedIds: [...visited],
      timeSpentMs,
      currentIndex,
      submissionKey: local?.submissionKey ?? mintIdempotencyKey(),
      // A live in-runner toggle persisted locally wins; otherwise the
      // view chosen at exam creation (server-side) applies.
      viewMode: ((local?.viewMode ?? attempt.viewMode) === "scroll"
        ? "scroll"
        : "stepped") as ExamViewMode,
    };
  }, [attempt, questions, total]);

  const [currentIndex, setCurrentIndex] = useState<number>(initialMerged.currentIndex);
  const [answers, setAnswers] = useState<Record<string, string>>(initialMerged.answers);
  const [flaggedIds, setFlaggedIds] = useState<number[]>(initialMerged.flaggedIds);
  const [visitedIds, setVisitedIds] = useState<number[]>(() => {
    const first = questions[initialMerged.currentIndex]?.id;
    return first !== undefined && !initialMerged.visitedIds.includes(first)
      ? [...initialMerged.visitedIds, first]
      : initialMerged.visitedIds;
  });
  const [timeSpentMs, setTimeSpentMs] = useState<Record<string, number>>(
    initialMerged.timeSpentMs,
  );
  const [submissionKey] = useState<string>(initialMerged.submissionKey);
  const [viewMode, setViewMode] = useState<ExamViewMode>(initialMerged.viewMode);

  const [isPaused, setIsPaused] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [activeSubjectTab, setActiveSubjectTab] = useState<string>("__ALL__");
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<"saved" | "syncing" | "offline">("saved");
  const [instantFeedbackMap, setInstantFeedbackMap] = useState<
    Record<number, InstantCheckResult>
  >({});

  // Server clock offset for accurate countdown despite client clock drift.
  // Captured once in a state initializer (refs/Date.now during render are impure).
  const [clockInit] = useState(() => {
    const now = Date.now();
    const offset = Date.parse(attempt.serverTime) - now || 0;
    const startedMs = Date.parse(attempt.startedAt) || now;
    const expiresMs = attempt.expiresAt ? Date.parse(attempt.expiresAt) : null;
    return { offset, startedMs, expiresMs, now };
  });
  const clockOffsetMsRef = useRef<number>(clockInit.offset);
  const startedAtMsRef = useRef<number>(clockInit.startedMs);
  const expiresAtMsRef = useRef<number | null>(clockInit.expiresMs);

  const [remainingSec, setRemainingSec] = useState<number>(() =>
    clockInit.expiresMs === null
      ? 0
      : Math.max(0, Math.floor((clockInit.expiresMs - (clockInit.now + clockInit.offset)) / 1000)),
  );
  const [elapsedSec, setElapsedSec] = useState<number>(() =>
    Math.max(0, Math.floor((clockInit.now + clockInit.offset - clockInit.startedMs) / 1000)),
  );

  const currentQuestion = questions[currentIndex] as ActiveExamQuestionDTO | undefined;
  const currentQid = currentQuestion?.id ?? 0;

  // Live refs for zero-stale closures (timers, sendBeacon, keyboard, submit)
  const stateRef = useRef({
    currentIndex,
    answers,
    flaggedIds,
    visitedIds,
    timeSpentMs,
    isPaused,
    submitting,
    viewMode,
  });
  useEffect(() => {
    stateRef.current = {
      currentIndex,
      answers,
      flaggedIds,
      visitedIds,
      timeSpentMs,
      isPaused,
      submitting,
      viewMode,
    };
  }, [currentIndex, answers, flaggedIds, visitedIds, timeSpentMs, isPaused, submitting, viewMode]);

  const dirtyRef = useRef(false);
  const submitInFlightRef = useRef<Promise<void> | null>(null);
  const autoSubmittedRef = useRef(false);

  // Visited tracking happens in jumpToIndex (navigation handler), not an effect.

  // Persist immediately to localStorage / IndexedDB whenever state changes
  useEffect(() => {
    saveLocalAttemptState({
      attemptId: attempt.attemptId,
      currentIndex,
      answers,
      visitedIds,
      flaggedIds,
      timeSpentMs,
      submissionKey,
      viewMode,
      updatedAt: new Date().toISOString(),
    });
  }, [
    attempt.attemptId,
    currentIndex,
    answers,
    visitedIds,
    flaggedIds,
    timeSpentMs,
    submissionKey,
    viewMode,
  ]);

  // Debounced server sync (1.2s)
  const syncTimerRef = useRef<number | null>(null);
  const scheduleSync = useCallback(() => {
    dirtyRef.current = true;
    if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void (async () => {
      const s = stateRef.current;
      setSyncStatus("syncing");
      try {
        await api.syncExamResponses(attempt.attemptId, {
          answers: s.answers,
          flaggedIds: s.flaggedIds,
          timeSpentMs: s.timeSpentMs,
          currentIndex: s.currentIndex,
        });
        dirtyRef.current = false;
        setSyncStatus("saved");
      } catch {
        setSyncStatus("offline");
      }
      })();
    }, 1200);
  }, [attempt.attemptId]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  // Idempotent submission core (dedupes concurrent clicks + auto-submit)
  const executeSubmit = useCallback(async () => {
    if (submitInFlightRef.current) return submitInFlightRef.current;
    setSubmitting(true);
    setSubmitError(null);

    const p = (async () => {
      const s = stateRef.current;
      const elapsed = Math.max(
        1,
        Math.floor((Date.now() + clockOffsetMsRef.current - startedAtMsRef.current) / 1000),
      );
      const payloadAnswers = questions.map((q) => ({
        questionId: q.id,
        selected: s.answers[String(q.id)] ?? "",
      }));
      const numericTimeSpent: Record<number, number> = {};
      for (const [k, v] of Object.entries(s.timeSpentMs)) {
        const n = Number(k);
        if (Number.isInteger(n)) numericTimeSpent[n] = v;
      }

      try {
        const res = await api.submitPracticeAttempt(attempt.attemptId, {
          idempotencyKey: submissionKey,
          questionIds: questions.map((q) => q.id),
          durationSec: elapsed,
          answers: payloadAnswers,
          timeSpentMs: numericTimeSpent,
          flaggedIds: s.flaggedIds,
        });
        dirtyRef.current = false;
        clearLocalAttemptState(attempt.attemptId);
        setSubmitModalOpen(false);
        setExamFocusMode(false);
        onSubmitted(res);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : lang === "bn"
              ? "জমা দেওয়া যায়নি। নেটওয়ার্ক যাচাই করে আবার চেষ্টা করুন।"
              : "Submission failed. Check your connection and retry.",
        );
      } finally {
        setSubmitting(false);
        submitInFlightRef.current = null;
      }
    })();

    submitInFlightRef.current = p;
    return p;
  }, [attempt.attemptId, lang, onSubmitted, questions, submissionKey]);

  // Timer + per-question timeSpentMs tick
  useEffect(() => {
    const id = window.setInterval(() => {
      const nowAdjusted = Date.now() + clockOffsetMsRef.current;
      setElapsedSec(Math.max(0, Math.floor((nowAdjusted - startedAtMsRef.current) / 1000)));

      if (!stateRef.current.isPaused) {
        const q = questions[stateRef.current.currentIndex];
        if (q) {
          const key = String(q.id);
          setTimeSpentMs((prev) => ({
            ...prev,
            [key]: (prev[key] ?? 0) + 1000,
          }));
        }
      }

      if (expiresAtMsRef.current !== null) {
        const rem = Math.max(0, Math.floor((expiresAtMsRef.current - nowAdjusted) / 1000));
        setRemainingSec(rem);
        if (rem <= 0 && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          void executeSubmit();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [executeSubmit, questions]);

  // pagehide sendBeacon + beforeunload guard
  useEffect(() => {
    const handlePageHide = () => {
      const s = stateRef.current;
      saveLocalAttemptState({
        attemptId: attempt.attemptId,
        currentIndex: s.currentIndex,
        answers: s.answers,
        visitedIds: s.visitedIds,
        flaggedIds: s.flaggedIds,
        timeSpentMs: s.timeSpentMs,
        submissionKey,
        updatedAt: new Date().toISOString(),
      });
      if (dirtyRef.current) {
        flushResponsesBeacon(attempt.attemptId, {
          answers: s.answers,
          flaggedIds: s.flaggedIds,
          timeSpentMs: s.timeSpentMs,
          currentIndex: s.currentIndex,
        });
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      handlePageHide();
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [attempt.attemptId, submissionKey]);

  const selectOption = useCallback(
    (questionId: number, option: string) => {
      if (stateRef.current.isPaused || stateRef.current.submitting) return;
      setAnswers((prev) => ({ ...prev, [String(questionId)]: option }));
      scheduleSync();

      if (attempt.instantFeedback && attempt.mode === "quick") {
        void api
          .checkInstantAnswer(attempt.attemptId, questionId, option)
          .then((res) => {
            setInstantFeedbackMap((prev) => ({
              ...prev,
              [questionId]: {
                isCorrect: res.isCorrect,
                correctOption: res.correctOption,
                explanation: res.explanation,
              },
            }));
          })
          .catch(() => {
            /* non-fatal if offline */
          });
      }
    },
    [attempt.attemptId, attempt.instantFeedback, attempt.mode, scheduleSync],
  );

  const clearSelection = useCallback(
    (questionId: number) => {
      if (stateRef.current.isPaused || stateRef.current.submitting) return;
      setAnswers((prev) => {
        if (!(String(questionId) in prev)) return prev;
        const next = { ...prev };
        delete next[String(questionId)];
        return next;
      });
      scheduleSync();
    },
    [scheduleSync],
  );

  const toggleFlag = useCallback(
    (questionId: number) => {
      setFlaggedIds((prev) =>
        prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId],
      );
      scheduleSync();
    },
    [scheduleSync],
  );

  // --- Scroll view plumbing -------------------------------------------------
  // Cards are located via `data-question-index` inside the scroll container
  // (no per-card ref callbacks during render).
  const scrollMainRef = useRef<HTMLElement | null>(null);
  const scrollQuestionIntoView = useCallback((idx: number, smooth: boolean) => {
    const el = scrollMainRef.current?.querySelector<HTMLElement>(
      `[data-question-index="${idx}"]`,
    );
    if (!el || typeof el.scrollIntoView !== "function") return;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, []);

  const switchViewMode = useCallback(
    (next: ExamViewMode) => {
      setViewMode(next);
      if (next === "scroll") {
        requestAnimationFrame(() =>
          scrollQuestionIntoView(stateRef.current.currentIndex, false),
        );
      }
    },
    [scrollQuestionIntoView],
  );

  // On first entering scroll mode (creation choice or resume), restore the
  // exact question the user left off on.
  const didInitialScrollRef = useRef(false);
  useEffect(() => {
    if (viewMode !== "scroll" || didInitialScrollRef.current) return;
    didInitialScrollRef.current = true;
    const raf = requestAnimationFrame(() =>
      scrollQuestionIntoView(stateRef.current.currentIndex, false),
    );
    return () => cancelAnimationFrame(raf);
  }, [viewMode, scrollQuestionIntoView]);

  // Track the question at the reading position while scrolling: drives
  // progress, visited/OMR state, per-question time and letter shortcuts.
  useEffect(() => {
    if (viewMode !== "scroll") return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = Number((entry.target as HTMLElement).dataset.questionIndex);
          if (!Number.isInteger(idx)) continue;
          if (stateRef.current.currentIndex !== idx) setCurrentIndex(idx);
          const qid = questions[idx]?.id;
          if (qid !== undefined) {
            setVisitedIds((prev) => (prev.includes(qid) ? prev : [...prev, qid]));
          }
        }
      },
      { root: scrollMainRef.current, threshold: 0, rootMargin: "-35% 0px -55% 0px" },
    );
    scrollMainRef.current
      ?.querySelectorAll<HTMLElement>("[data-question-index]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [viewMode, questions]);

  const jumpToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(total - 1, idx));
      setCurrentIndex(clamped);
      const targetQid = questions[clamped]?.id;
      if (targetQid !== undefined) {
        setVisitedIds((prev) => (prev.includes(targetQid) ? prev : [...prev, targetQid]));
      }
      if (stateRef.current.viewMode === "scroll") {
        scrollQuestionIntoView(clamped, true);
      }
      setPaletteOpen(false);
      scheduleSync();
    },
    [scheduleSync, total, questions, scrollQuestionIntoView],
  );

  // Desktop keyboard shortcuts: 1-4 / A-D, N/ArrowRight, P/ArrowLeft, F
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }
      if (stateRef.current.isPaused || stateRef.current.submitting) return;

      const idx = stateRef.current.currentIndex;
      const q = questions[idx];
      if (!q) return;

      const key = e.key;
      const lower = key.toLowerCase();

      if (key === "ArrowRight" || lower === "n") {
        e.preventDefault();
        if (idx < questions.length - 1) jumpToIndex(idx + 1);
        return;
      }
      if (key === "ArrowLeft" || lower === "p") {
        e.preventDefault();
        if (idx > 0) jumpToIndex(idx - 1);
        return;
      }
      if (lower === "f") {
        e.preventDefault();
        toggleFlag(q.id);
        return;
      }

      const numIdx = ["1", "2", "3", "4"].indexOf(key);
      const alphaIdx = ["a", "b", "c", "d"].indexOf(lower);
      const optIdx = numIdx >= 0 ? numIdx : alphaIdx;
      if (optIdx >= 0 && q.options[optIdx] !== undefined) {
        e.preventDefault();
        selectOption(q.id, q.options[optIdx]);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jumpToIndex, questions, selectOption, toggleFlag]);

  // OMR state helpers & counts
  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);
  const flaggedSet = useMemo(() => new Set(flaggedIds), [flaggedIds]);

  const getOmrState = useCallback(
    (qId: number): OmrState => {
      const hasAns = Boolean(answers[String(qId)]?.trim());
      const isFlagged = flaggedSet.has(qId);
      if (hasAns && isFlagged) return "answeredMarked";
      if (isFlagged) return "marked";
      if (hasAns) return "answered";
      if (visitedSet.has(qId)) return "unanswered";
      return "notVisited";
    },
    [answers, flaggedSet, visitedSet],
  );

  const summaryCounts = useMemo(() => {
    let answered = 0;
    for (const q of questions) {
      if (answers[String(q.id)]?.trim()) answered += 1;
    }
    return {
      answered,
      unanswered: Math.max(0, total - answered),
      marked: flaggedIds.length,
    };
  }, [questions, answers, total, flaggedIds.length]);

  const subjectGroups = useMemo(() => {
    const groups: Array<{ key: string; label: string; indices: number[] }> = [];
    const byKey = new Map<string, { label: string; indices: number[] }>();
    questions.forEach((q, i) => {
      const label = lang === "bn" ? q.subjectBn : q.subjectEn;
      const key = String(q.subjectId);
      let grp = byKey.get(key);
      if (!grp) {
        grp = { label, indices: [] };
        byKey.set(key, grp);
        groups.push({ key, ...grp });
      }
      grp.indices.push(i);
    });
    return groups;
  }, [questions, lang]);

  const visiblePaletteIndices = useMemo(() => {
    if (activeSubjectTab === "__ALL__" || subjectGroups.length <= 1) {
      return questions.map((_, i) => i);
    }
    return subjectGroups.find((g) => g.key === activeSubjectTab)?.indices ?? questions.map((_, i) => i);
  }, [activeSubjectTab, subjectGroups, questions]);

  const timerSeverity = useMemo(() => {
    if (!isTimed) return "normal";
    if (remainingSec < 120) return "critical"; // < 2m red
    if (remainingSec < 600) return "warning"; // < 10m amber
    return "normal";
  }, [isTimed, remainingSec]);

  const closeSubmitModal = useCallback(() => {
    if (!submitting) setSubmitModalOpen(false);
  }, [submitting]);
  const submitDialogRef = useDialogA11y<HTMLDivElement>(submitModalOpen, closeSubmitModal);

  const closeExitModal = useCallback(() => setExitModalOpen(false), []);
  const exitDialogRef = useDialogA11y<HTMLDivElement>(exitModalOpen, closeExitModal);

  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const paletteDialogRef = useDialogA11y<HTMLDivElement>(paletteOpen, closePalette);
  useScrollLock(submitModalOpen || exitModalOpen || paletteOpen);

  const omrStyle = (state: OmrState, isCurrent: boolean): React.CSSProperties => {
    const baseRing = isCurrent ? "2px solid var(--dashboard-primary)" : undefined;
    if (state === "answeredMarked") {
      return {
        background: "var(--dashboard-primary-subtle)",
        borderColor: "var(--dashboard-primary)",
        color: "var(--dashboard-primary)",
        outline: baseRing,
      };
    }
    if (state === "answered") {
      return {
        background: "var(--dashboard-success-subtle)",
        borderColor: "var(--dashboard-success)",
        color: "var(--dashboard-success)",
        outline: baseRing,
      };
    }
    if (state === "marked") {
      return {
        background: "var(--dashboard-warning-subtle)",
        borderColor: "var(--dashboard-warning)",
        color: "var(--dashboard-warning)",
        outline: baseRing,
      };
    }
    if (state === "unanswered") {
      return {
        background: "var(--dashboard-surface)",
        borderColor: "var(--dashboard-border-strong)",
        color: "var(--dashboard-text-primary)",
        outline: baseRing,
      };
    }
    return {
      background: "var(--dashboard-surface-muted)",
      borderColor: "var(--dashboard-border-muted)",
      color: "var(--dashboard-text-muted)",
      outline: baseRing,
    };
  };

  const OmrPalettePanel = (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: "var(--dashboard-border-muted)" }}>
        <h2 className="text-sm font-bold" style={{ color: "var(--dashboard-text-primary)" }}>
          {pickText(lang, PRACTICE_COPY.runner.paletteTitle)}
        </h2>
        <span className="text-xs font-mono" style={{ color: "var(--dashboard-text-secondary)" }}>
          {formatNumberLocale(summaryCounts.answered, lang)}/{formatNumberLocale(total, lang)}
        </span>
      </div>

      {/* Multi-subject tabs for 1-tap section jumping */}
      {subjectGroups.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto py-2.5 border-b" style={{ borderColor: "var(--dashboard-border-muted)" }}>
          <button
            type="button"
            onClick={() => setActiveSubjectTab("__ALL__")}
            className="min-h-[36px] shrink-0 rounded-lg border px-2.5 text-xs font-semibold"
            style={
              activeSubjectTab === "__ALL__"
                ? {
                    background: "var(--dashboard-primary)",
                    borderColor: "var(--dashboard-primary)",
                    color: "var(--dashboard-text-inverse)",
                  }
                : {
                    background: "var(--dashboard-surface)",
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-secondary)",
                  }
            }
          >
            {pickText(lang, PRACTICE_COPY.runner.allSubjects)}
          </button>
          {subjectGroups.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => {
                setActiveSubjectTab(g.key);
                if (g.indices.length > 0) jumpToIndex(g.indices[0]);
              }}
              className="min-h-[36px] shrink-0 rounded-lg border px-2.5 text-xs font-semibold max-w-[160px] truncate"
              style={
                activeSubjectTab === g.key
                  ? {
                      background: "var(--dashboard-primary)",
                      borderColor: "var(--dashboard-primary)",
                      color: "var(--dashboard-text-inverse)",
                    }
                  : {
                      background: "var(--dashboard-surface)",
                      borderColor: "var(--dashboard-border-muted)",
                      color: "var(--dashboard-text-secondary)",
                    }
              }
            >
              {g.label}
            </button>
          ))}
        </div>
      )}

      {/* OMR Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto py-3">
        <nav
          aria-label={pickText(lang, PRACTICE_COPY.runner.paletteTitle)}
          className="flex flex-wrap gap-2"
        >
          {visiblePaletteIndices.map((idx) => {
            const q = questions[idx];
            if (!q) return null;
            const st = getOmrState(q.id);
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => jumpToIndex(idx)}
                aria-current={isCurrent ? "true" : undefined}
                aria-label={`${lang === "bn" ? "প্রশ্ন" : "Question"} ${idx + 1} (${pickText(lang, PRACTICE_COPY.runner.states[st])})`}
                className="relative h-11 w-11 min-h-[44px] min-w-[44px] rounded-xl border font-mono text-xs font-bold flex items-center justify-center transition-colors [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                style={omrStyle(st, isCurrent)}
              >
                {formatNumberLocale(idx + 1, lang)}
                {st === "answeredMarked" && (
                  <span
                    className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
                    style={{ background: "var(--dashboard-warning)" }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Legend */}
      <div
        className="pt-3 border-t grid grid-cols-2 gap-1.5 text-[11px]"
        style={{ borderColor: "var(--dashboard-border-muted)", color: "var(--dashboard-text-secondary)" }}
      >
        {(
          [
            { key: "notVisited" as const, bg: "var(--dashboard-surface-muted)", border: "var(--dashboard-border-muted)" },
            { key: "answered" as const, bg: "var(--dashboard-success-subtle)", border: "var(--dashboard-success)" },
            { key: "unanswered" as const, bg: "var(--dashboard-surface)", border: "var(--dashboard-border-strong)" },
            { key: "marked" as const, bg: "var(--dashboard-warning-subtle)", border: "var(--dashboard-warning)" },
            { key: "answeredMarked" as const, bg: "var(--dashboard-primary-subtle)", border: "var(--dashboard-primary)" },
          ] as const
        ).map((item) => (
          <div key={item.key} className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-3 h-3 rounded border shrink-0"
              style={{ background: item.bg, borderColor: item.border }}
              aria-hidden="true"
            />
            <span className="truncate">{pickText(lang, PRACTICE_COPY.runner.states[item.key])}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const isCurrentFlagged = currentQid ? flaggedSet.has(currentQid) : false;

  /**
   * One question card, shared by both presentations:
   * - stepped: only the current question is rendered (classic OMR flow);
   * - scroll: every question is rendered stacked, and answers/flags/clear
   *   act per-question on the card the user is interacting with.
   */
  const renderQuestionCard = (q: ActiveExamQuestionDTO, idx: number) => {
    const qSelected = answers[String(q.id)] ?? "";
    const qFlagged = flaggedSet.has(q.id);
    const qInstantFb = instantFeedbackMap[q.id];
    const inScrollList = viewMode === "scroll";
    const isCurrent = idx === currentIndex;
    return (
      <div
        key={q.id}
        data-question-index={inScrollList ? idx : undefined}
        id={inScrollList ? `exam-q-${q.id}` : undefined}
        className="rounded-2xl border p-4 sm:p-6 space-y-5 min-w-0 scroll-mt-2"
        style={{
          background: "var(--dashboard-surface-solid)",
          borderColor:
            inScrollList && isCurrent
              ? "var(--dashboard-primary)"
              : "var(--dashboard-border-muted)",
        }}
      >
        {/* Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {inScrollList && (
              <span
                className="rounded-full px-2.5 py-1 text-xs font-mono font-bold shrink-0"
                style={{
                  background: "var(--dashboard-primary)",
                  color: "var(--dashboard-text-inverse)",
                }}
              >
                Q{formatNumberLocale(idx + 1, lang)}
              </span>
            )}
            <span
              className="rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                background: "var(--dashboard-primary-subtle)",
                color: "var(--dashboard-primary)",
              }}
            >
              {lang === "bn" ? q.subjectBn : q.subjectEn}
            </span>
            {q.topicEn && (
              <span
                className="rounded-full px-2.5 py-1 text-xs border break-words"
                style={{
                  borderColor: "var(--dashboard-border-muted)",
                  color: "var(--dashboard-text-secondary)",
                }}
              >
                {lang === "bn" ? q.topicBn : q.topicEn}
                {q.subtopicEn ? ` · ${lang === "bn" ? q.subtopicBn : q.subtopicEn}` : ""}
              </span>
            )}
          </div>

          {q.sourceExam && (
            <span className="text-xs font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
              {q.sourceExam}
              {q.year ? ` (${q.year})` : ""}
            </span>
          )}
        </div>

        {/* Question Stem */}
        <div className="min-w-0">
          <div
            className="text-base sm:text-[17px] font-semibold leading-relaxed break-words [overflow-wrap:anywhere]"
            style={{ color: "var(--dashboard-text-primary)", lineHeight: "1.75" }}
          >
            <RichText text={q.question} />
          </div>
          {q.statements && q.statements.length > 0 && (
            <ul
              className="mt-3 space-y-1.5 pl-4 list-disc text-sm"
              style={{ color: "var(--dashboard-text-secondary)" }}
            >
              {q.statements.map((st, sIdx) => (
                <li key={sIdx} className="break-words [overflow-wrap:anywhere]">
                  <RichText text={st} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Options A/B/C/D */}
        <div role="radiogroup" aria-label={q.question} className="space-y-2.5">
          {q.options.map((opt, optIdx) => {
            const selected = qSelected === opt;
            const letter = String.fromCharCode(65 + optIdx);
            const isInstantRevealed = Boolean(qInstantFb);
            const isInstantRight = qInstantFb && qInstantFb.correctOption === opt;
            const isInstantWrongPick = qInstantFb && selected && !qInstantFb.isCorrect;

            let borderColor = "var(--dashboard-border-strong)";
            let background = "var(--dashboard-surface)";
            let textColor = "var(--dashboard-text-primary)";

            if (isInstantRight) {
              borderColor = "var(--dashboard-success)";
              background = "var(--dashboard-success-subtle)";
            } else if (isInstantWrongPick) {
              borderColor = "var(--dashboard-danger)";
              background = "var(--dashboard-danger-subtle)";
            } else if (selected) {
              borderColor = "var(--dashboard-primary)";
              background = "var(--dashboard-primary-subtle)";
              textColor = "var(--dashboard-primary)";
            }

            return (
              <button
                key={`${q.id}-opt-${optIdx}`}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={isPaused || isInstantRevealed}
                onClick={() => selectOption(q.id, opt)}
                className="w-full min-h-[52px] rounded-xl border p-3.5 text-left transition-colors flex items-start gap-3 [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] disabled:cursor-default"
                style={{ borderColor, background, color: textColor }}
              >
                <span
                  className="w-7 h-7 rounded-lg border flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5"
                  style={
                    selected
                      ? {
                          background: "var(--dashboard-primary)",
                          borderColor: "var(--dashboard-primary)",
                          color: "var(--dashboard-text-inverse)",
                        }
                      : {
                          background: "var(--dashboard-surface-muted)",
                          borderColor: "var(--dashboard-border-strong)",
                          color: "var(--dashboard-text-secondary)",
                        }
                  }
                  aria-hidden="true"
                >
                  {letter}
                </span>
                <span className="flex-1 min-w-0 text-sm sm:text-[15px] font-medium break-words [overflow-wrap:anywhere]">
                  <RichText text={opt} />
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Drill Instant Feedback Reveal */}
        {qInstantFb && (
          <div
            role="status"
            className="rounded-xl border p-4 space-y-2"
            style={{
              background: qInstantFb.isCorrect
                ? "var(--dashboard-success-subtle)"
                : "var(--dashboard-danger-subtle)",
              borderColor: qInstantFb.isCorrect
                ? "var(--dashboard-success)"
                : "var(--dashboard-danger)",
            }}
          >
            <p
              className="text-sm font-bold flex items-center gap-2"
              style={{
                color: qInstantFb.isCorrect
                  ? "var(--dashboard-success)"
                  : "var(--dashboard-danger)",
              }}
            >
              {qInstantFb.isCorrect ? (
                <CheckCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              {qInstantFb.isCorrect
                ? pickText(lang, PRACTICE_COPY.runner.instantCheck.correct)
                : pickText(lang, PRACTICE_COPY.runner.instantCheck.wrong)}
            </p>
            <p className="text-xs font-semibold" style={{ color: "var(--dashboard-text-primary)" }}>
              {pickText(lang, PRACTICE_COPY.runner.instantCheck.correctOptionIs)}{" "}
              <RichText text={qInstantFb.correctOption} />
            </p>
            {qInstantFb.explanation && (
              <div
                className="text-xs leading-relaxed break-words"
                style={{ color: "var(--dashboard-text-secondary)" }}
              >
                <RichText text={qInstantFb.explanation} />
              </div>
            )}
          </div>
        )}

        {/* Action Row: Clear Selection, Mark for Review, (stepped only) Desktop Prev/Next */}
        <div
          className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: "var(--dashboard-border-muted)" }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!qSelected || Boolean(qInstantFb)}
              onClick={() => clearSelection(q.id)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors hover:bg-[var(--dashboard-surface-hover)] disabled:opacity-40 disabled:cursor-not-allowed [touch-action:manipulation]"
              style={{
                borderColor: "var(--dashboard-border-muted)",
                color: "var(--dashboard-danger)",
              }}
            >
              <Eraser className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{pickText(lang, PRACTICE_COPY.runner.clearSelection)}</span>
            </button>

            <button
              type="button"
              aria-pressed={qFlagged}
              onClick={() => toggleFlag(q.id)}
              className={`${inScrollList ? "inline-flex" : "hidden lg:inline-flex"} min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors [touch-action:manipulation]`}
              style={
                qFlagged
                  ? {
                      background: "var(--dashboard-warning-subtle)",
                      borderColor: "var(--dashboard-warning)",
                      color: "var(--dashboard-warning)",
                    }
                  : {
                      background: "var(--dashboard-surface)",
                      borderColor: "var(--dashboard-border-muted)",
                      color: "var(--dashboard-text-primary)",
                    }
              }
            >
              <Flag className="w-4 h-4 shrink-0" weight={qFlagged ? "fill" : "regular"} aria-hidden="true" />
              <span>
                {qFlagged
                  ? pickText(lang, PRACTICE_COPY.runner.markedReview)
                  : pickText(lang, PRACTICE_COPY.runner.markReview)}
              </span>
            </button>
          </div>

          {!inScrollList && (
            <div className="hidden lg:flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => jumpToIndex(currentIndex - 1)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  borderColor: "var(--dashboard-border-muted)",
                  color: "var(--dashboard-text-primary)",
                }}
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{pickText(lang, PRACTICE_COPY.runner.previous)}</span>
              </button>
              <button
                type="button"
                disabled={currentIndex >= total - 1}
                onClick={() => jumpToIndex(currentIndex + 1)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "var(--dashboard-primary)",
                  color: "var(--dashboard-text-inverse)",
                }}
              >
                <span>{pickText(lang, PRACTICE_COPY.runner.next)}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      data-exam-session="true"
      className="h-dvh flex flex-col overflow-x-hidden"
      style={{ background: "var(--dashboard-background)" }}
    >
      {/* Sticky Top Bar */}
      <header
        className="shrink-0 z-[var(--z-sticky)] border-b px-3 sm:px-5 py-2.5 backdrop-blur-md"
        style={{
          background: "var(--dashboard-surface-solid)",
          borderColor: "var(--dashboard-border-muted)",
        }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setExitModalOpen(true)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border px-2.5 text-xs font-semibold gap-1.5 transition-colors hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
              style={{
                borderColor: "var(--dashboard-border-muted)",
                color: "var(--dashboard-text-primary)",
              }}
              aria-label={pickText(lang, PRACTICE_COPY.runner.exit)}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{pickText(lang, PRACTICE_COPY.runner.exit)}</span>
            </button>

            <div
              role="timer"
              aria-live="off"
              data-testid="exam-timer"
              data-severity={timerSeverity}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                timerSeverity === "critical" ? "animate-pulse motion-reduce:animate-none" : ""
              }`}
              style={
                timerSeverity === "critical"
                  ? {
                      background: "var(--dashboard-danger-subtle)",
                      borderColor: "var(--dashboard-danger)",
                      color: "var(--dashboard-danger)",
                    }
                  : timerSeverity === "warning"
                    ? {
                        background: "var(--dashboard-warning-subtle)",
                        borderColor: "var(--dashboard-warning)",
                        color: "var(--dashboard-warning)",
                      }
                    : {
                        background: "var(--dashboard-surface-muted)",
                        borderColor: "var(--dashboard-border-muted)",
                        color: "var(--dashboard-text-primary)",
                      }
              }
            >
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isTimed
                  ? formatTimerClock(remainingSec, lang)
                  : formatTimerClock(elapsedSec, lang)}
              </span>
            </div>

            <span
              className="text-xs sm:text-sm font-mono font-bold tabular-nums px-2"
              style={{ color: "var(--dashboard-text-primary)" }}
            >
              {formatNumberLocale(currentIndex + 1, lang)} / {formatNumberLocale(total, lang)}
            </span>

            <span
              className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded-lg"
              style={{
                color:
                  syncStatus === "offline"
                    ? "var(--dashboard-warning)"
                    : "var(--dashboard-text-muted)",
              }}
            >
              {syncStatus === "offline" ? (
                <CloudSlash className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <CloudCheck className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {pickText(lang, PRACTICE_COPY.runner.sync[syncStatus])}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isOfficial && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                style={{
                  borderColor: "var(--dashboard-border-muted)",
                  color: "var(--dashboard-text-primary)",
                }}
              >
                {isPaused ? (
                  <Play className="w-4 h-4" weight="fill" aria-hidden="true" />
                ) : (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isPaused
                    ? pickText(lang, PRACTICE_COPY.runner.resume)
                    : pickText(lang, PRACTICE_COPY.runner.pause)}
                </span>
              </button>
            )}

            <button
              type="button"
              data-testid="view-mode-toggle"
              aria-pressed={viewMode === "scroll"}
              onClick={() => switchViewMode(viewMode === "scroll" ? "stepped" : "scroll")}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
              style={{
                borderColor:
                  viewMode === "scroll"
                    ? "var(--dashboard-primary)"
                    : "var(--dashboard-border-muted)",
                color:
                  viewMode === "scroll"
                    ? "var(--dashboard-primary)"
                    : "var(--dashboard-text-primary)",
                background:
                  viewMode === "scroll"
                    ? "var(--dashboard-primary-subtle)"
                    : "var(--dashboard-surface)",
              }}
              aria-label={pickText(
                lang,
                viewMode === "scroll"
                  ? PRACTICE_COPY.runner.switchToStepped
                  : PRACTICE_COPY.runner.switchToScroll,
              )}
            >
              <ListBullets className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {pickText(
                  lang,
                  viewMode === "scroll"
                    ? PRACTICE_COPY.runner.switchToStepped
                    : PRACTICE_COPY.runner.switchToScroll,
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                borderColor: "var(--dashboard-border-muted)",
                color: "var(--dashboard-text-primary)",
                background: "var(--dashboard-surface-muted)",
              }}
              aria-label={pickText(lang, PRACTICE_COPY.runner.paletteTitle)}
            >
              <SquaresFour className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">OMR</span>
            </button>

            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              disabled={submitting}
              data-testid="runner-submit-btn"
              className="min-h-[44px] rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] disabled:opacity-50"
              style={{
                background: "var(--dashboard-primary)",
                color: "var(--dashboard-text-inverse)",
              }}
            >
              {pickText(lang, PRACTICE_COPY.runner.submit)}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area: Question Canvas Left + OMR Rail Right */}
      <div className="flex-1 min-h-0 overflow-hidden max-w-7xl w-full mx-auto lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 lg:px-5 lg:py-5">
        <main
          ref={scrollMainRef}
          className="h-full overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-0 space-y-4"
        >
          {viewMode === "scroll"
            ? questions.map((q, idx) => renderQuestionCard(q, idx))
            : currentQuestion
              ? renderQuestionCard(currentQuestion, currentIndex)
              : null}
        </main>

        {/* Desktop Right Rail OMR Palette */}
        <aside
          aria-label={pickText(lang, PRACTICE_COPY.runner.paletteTitle)}
          className="hidden lg:flex flex-col h-full min-h-0 rounded-2xl border p-4"
          style={{
            background: "var(--dashboard-surface-solid)",
            borderColor: "var(--dashboard-border-muted)",
          }}
        >
          {OmrPalettePanel}
        </aside>
      </div>

      {/* Mobile & Tablet Thumb-Reachable Bottom Action Bar */}
      <footer
        className="lg:hidden shrink-0 border-t px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))]"
        style={{
          background: "var(--dashboard-surface-solid)",
          borderColor: "var(--dashboard-border-muted)",
        }}
      >
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => jumpToIndex(currentIndex - 1)}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-40 [touch-action:manipulation]"
            style={{
              borderColor: "var(--dashboard-border-muted)",
              color: "var(--dashboard-text-primary)",
            }}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{pickText(lang, PRACTICE_COPY.runner.previous)}</span>
          </button>

          <button
            type="button"
            aria-pressed={isCurrentFlagged}
            onClick={() => currentQid && toggleFlag(currentQid)}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold [touch-action:manipulation]"
            style={
              isCurrentFlagged
                ? {
                    background: "var(--dashboard-warning-subtle)",
                    borderColor: "var(--dashboard-warning)",
                    color: "var(--dashboard-warning)",
                  }
                : {
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-primary)",
                  }
            }
          >
            <Flag className="w-4 h-4 shrink-0" weight={isCurrentFlagged ? "fill" : "regular"} aria-hidden="true" />
            <span className="truncate">
              {isCurrentFlagged
                ? pickText(lang, PRACTICE_COPY.runner.markedReview)
                : pickText(lang, PRACTICE_COPY.runner.markReview)}
            </span>
          </button>

          <button
            type="button"
            disabled={currentIndex >= total - 1}
            onClick={() => jumpToIndex(currentIndex + 1)}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold disabled:opacity-40 [touch-action:manipulation]"
            style={{
              background: "var(--dashboard-primary)",
              color: "var(--dashboard-text-inverse)",
            }}
          >
            <span>{pickText(lang, PRACTICE_COPY.runner.next)}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </footer>

      {/* Pause Overlay */}
      {isPaused && !isOfficial && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={pickText(lang, PRACTICE_COPY.runner.pausedTitle)}
            className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 backdrop-blur-md"
            style={{ background: "var(--dashboard-overlay)" }}
          >
            <div
              className="w-full max-w-sm rounded-2xl border p-6 text-center space-y-4 shadow-2xl"
              style={{
                background: "var(--dashboard-surface-solid)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <Pause className="w-10 h-10 mx-auto text-[var(--dashboard-primary)]" aria-hidden="true" />
              <h2 className="text-lg font-bold" style={{ color: "var(--dashboard-text-primary)" }}>
                {pickText(lang, PRACTICE_COPY.runner.pausedTitle)}
              </h2>
              <p className="text-xs" style={{ color: "var(--dashboard-text-secondary)" }}>
                {pickText(lang, PRACTICE_COPY.runner.pausedDesc)}
              </p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="w-full min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-2"
                style={{
                  background: "var(--dashboard-primary)",
                  color: "var(--dashboard-text-inverse)",
                }}
              >
                <Play className="w-4 h-4" weight="fill" aria-hidden="true" />
                <span>{pickText(lang, PRACTICE_COPY.runner.resume)}</span>
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Mobile/Tablet OMR Drawer */}
      {paletteOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={pickText(lang, PRACTICE_COPY.runner.paletteTitle)}
            className="fixed inset-0 z-[var(--z-modal)] lg:hidden flex items-end md:items-stretch md:justify-end"
          >
            <div
              className="absolute inset-0 backdrop-blur-sm"
              style={{ background: "var(--dashboard-overlay)" }}
              onClick={closePalette}
            />
            <div
              ref={paletteDialogRef}
              tabIndex={-1}
              className="relative w-full md:w-[360px] h-[80dvh] md:h-full rounded-t-3xl md:rounded-none md:rounded-l-2xl border p-4 flex flex-col pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
              style={{
                background: "var(--dashboard-surface-solid)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <div className="flex justify-end mb-1">
                <button
                  type="button"
                  onClick={closePalette}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border"
                  style={{ borderColor: "var(--dashboard-border-muted)" }}
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">{OmrPalettePanel}</div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Submission Summary Modal */}
      {submitModalOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-summary-title"
            className="fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              className="absolute inset-0 backdrop-blur-sm"
              style={{ background: "var(--dashboard-overlay)" }}
              onClick={closeSubmitModal}
            />
            <div
              ref={submitDialogRef}
              tabIndex={-1}
              className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 space-y-4 shadow-2xl pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
              style={{
                background: "var(--dashboard-surface-solid)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <div>
                <h2
                  id="submit-summary-title"
                  className="text-lg font-bold"
                  style={{ color: "var(--dashboard-text-primary)" }}
                >
                  {pickText(lang, PRACTICE_COPY.runner.submitModal.title)}
                </h2>
                <p className="text-xs mt-1" style={{ color: "var(--dashboard-text-secondary)" }}>
                  {pickText(lang, PRACTICE_COPY.runner.submitModal.subtitle)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl border p-3 text-center" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-success-subtle)" }}>
                  <p className="text-lg font-bold font-mono tabular-nums" style={{ color: "var(--dashboard-success)" }}>
                    {formatNumberLocale(summaryCounts.answered, lang)}
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--dashboard-text-primary)" }}>
                    {pickText(lang, PRACTICE_COPY.runner.submitModal.answered)}
                  </p>
                </div>
                <div className="rounded-xl border p-3 text-center" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface-muted)" }}>
                  <p className="text-lg font-bold font-mono tabular-nums" style={{ color: "var(--dashboard-text-primary)" }}>
                    {formatNumberLocale(summaryCounts.unanswered, lang)}
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--dashboard-text-secondary)" }}>
                    {pickText(lang, PRACTICE_COPY.runner.submitModal.unanswered)}
                  </p>
                </div>
                <div className="rounded-xl border p-3 text-center" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-warning-subtle)" }}>
                  <p className="text-lg font-bold font-mono tabular-nums" style={{ color: "var(--dashboard-warning)" }}>
                    {formatNumberLocale(summaryCounts.marked, lang)}
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--dashboard-text-primary)" }}>
                    {pickText(lang, PRACTICE_COPY.runner.submitModal.marked)}
                  </p>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border p-3 text-xs flex items-center gap-2"
                  style={{
                    background: "var(--dashboard-danger-subtle)",
                    borderColor: "var(--dashboard-danger)",
                    color: "var(--dashboard-danger)",
                  }}
                >
                  <Warning className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={closeSubmitModal}
                  className="min-h-[44px] flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                  style={{
                    borderColor: "var(--dashboard-border-strong)",
                    color: "var(--dashboard-text-primary)",
                  }}
                >
                  {pickText(lang, PRACTICE_COPY.runner.submitModal.cancel)}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void executeSubmit()}
                  data-testid="confirm-submit-btn"
                  className="min-h-[44px] flex-1 rounded-xl px-4 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{
                    background: "var(--dashboard-primary)",
                    color: "var(--dashboard-text-inverse)",
                  }}
                >
                  <Check className="w-4 h-4" weight="bold" aria-hidden="true" />
                  <span>
                    {submitting
                      ? pickText(lang, PRACTICE_COPY.runner.submitModal.submitting)
                      : pickText(lang, PRACTICE_COPY.runner.submitModal.confirm)}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Exit Guard Confirmation Modal */}
      {exitModalOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-guard-title"
            className="fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              className="absolute inset-0 backdrop-blur-sm"
              style={{ background: "var(--dashboard-overlay)" }}
              onClick={closeExitModal}
            />
            <div
              ref={exitDialogRef}
              tabIndex={-1}
              className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 space-y-4 shadow-2xl pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
              style={{
                background: "var(--dashboard-surface-solid)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <h2
                id="exit-guard-title"
                className="text-lg font-bold"
                style={{ color: "var(--dashboard-text-primary)" }}
              >
                {pickText(lang, PRACTICE_COPY.runner.exitModal.title)}
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dashboard-text-secondary)" }}>
                {pickText(lang, PRACTICE_COPY.runner.exitModal.subtitle)}
              </p>
              <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={closeExitModal}
                  className="min-h-[44px] flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                  style={{
                    borderColor: "var(--dashboard-border-strong)",
                    color: "var(--dashboard-text-primary)",
                  }}
                >
                  {pickText(lang, PRACTICE_COPY.runner.exitModal.stay)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    flushResponsesBeacon(attempt.attemptId, {
                      answers,
                      flaggedIds,
                      timeSpentMs,
                      currentIndex,
                    });
                    setExamFocusMode(false);
                    onExit();
                  }}
                  className="min-h-[44px] flex-1 rounded-xl px-4 py-2.5 text-sm font-bold"
                  style={{
                    background: "var(--dashboard-danger)",
                    color: "var(--dashboard-text-inverse)",
                  }}
                >
                  {pickText(lang, PRACTICE_COPY.runner.exitModal.leave)}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
