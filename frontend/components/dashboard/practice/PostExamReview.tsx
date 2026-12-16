"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookmarkSimple,
  CheckCircle,
  Clock,
  Flag,
  Lightning,
  Robot,
  Sparkle,
  XCircle,
} from "@phosphor-icons/react";
import RichText from "@/components/ui/RichText";
import ScoreRing from "./ScoreRing";
import { api } from "@/lib/services/api";
import { launchAI } from "@/lib/ai-launcher";
import { useLanguageSafe } from "@/lib/lang-ctx";
import { useToastSafe } from "@/lib/toast-ctx";
import {
  PRACTICE_COPY,
  formatNumberLocale,
  formatScoreLocale,
  formatSecondsUnit,
  pickText,
} from "@/lib/practice-i18n";
import type {
  PracticeExamReviewItemDTO,
  SubmittedAttemptPayloadDTO,
} from "~backend/services/exam-attempt";

type ReviewFilterTab = "all" | "wrong" | "unattempted" | "flagged" | "slowest";

type Props = {
  result: SubmittedAttemptPayloadDTO;
  onDrillWeakTopics: (weakSubjectName: string) => void;
  onNewExam: () => void;
};

export default function PostExamReview({ result, onDrillWeakTopics, onNewExam }: Props) {
  const { lang } = useLanguageSafe();
  const toast = useToastSafe();

  const [activeTab, setActiveTab] = useState<ReviewFilterTab>("all");
  const [bookmarked, setBookmarked] = useState<Set<number>>(
    () => new Set(result.bookmarkedIds ?? []),
  );
  const [bookmarkBusy, setBookmarkBusy] = useState<Record<number, boolean>>({});

  const { summary, breakdown, review } = result;

  const weakTopics = useMemo(
    () => breakdown.filter((b) => b.isWeak || b.accuracyPct < 60),
    [breakdown],
  );

  const filteredReview = useMemo(() => {
    let items: PracticeExamReviewItemDTO[] = [];
    if (activeTab === "all") {
      items = review;
    } else if (activeTab === "wrong") {
      items = review.filter((r) => r.status === "wrong");
    } else if (activeTab === "unattempted") {
      items = review.filter((r) => r.status === "unanswered");
    } else if (activeTab === "flagged") {
      items = review.filter((r) => r.flagged);
    } else {
      items = [...review].sort((a, b) => b.timeSpentMs - a.timeSpentMs);
    }
    return items;
  }, [review, activeTab]);

  const tabCounts = useMemo(
    () => ({
      all: review.length,
      wrong: review.filter((r) => r.status === "wrong").length,
      unattempted: review.filter((r) => r.status === "unanswered").length,
      flagged: review.filter((r) => r.flagged).length,
      slowest: review.length,
    }),
    [review],
  );

  const handleToggleBookmark = async (questionId: number) => {
    if (bookmarkBusy[questionId]) return;
    setBookmarkBusy((prev) => ({ ...prev, [questionId]: true }));
    try {
      const res = await api.toggleBookmark(questionId);
      setBookmarked((prev) => {
        const next = new Set(prev);
        if (res.bookmarked) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
    } catch {
      toast.error(
        lang === "bn" ? "বুকমার্ক পরিবর্তন করা যায়নি।" : "Could not update bookmark.",
      );
    } finally {
      setBookmarkBusy((prev) => ({ ...prev, [questionId]: false }));
    }
  };

  const handleAskTutor = (item: PracticeExamReviewItemDTO) => {
    const stem = item.question;
    const userChoice = item.userAnswer?.trim()
      ? item.userAnswer
      : pickText(lang, PRACTICE_COPY.review.notAttemptedLabel);
    const prompt =
      lang === "bn"
        ? `এই প্রশ্নটি বুঝতে সাহায্য করুন:\n\nপ্রশ্ন: ${stem}\nআমার উত্তর: ${userChoice}\nসঠিক উত্তর: ${item.correctOption}\nঅফিশিয়াল ব্যাখ্যা: ${item.explanation || "নেই"}`
        : `Please explain this exam question clearly:\n\nQuestion: ${stem}\nMy Choice: ${userChoice}\nCorrect Answer: ${item.correctOption}\nOfficial Explanation: ${item.explanation || "None provided"}`;
    launchAI({
      mode: "tutor",
      questionId: item.questionId,
      subjectId: item.subjectId,
      topicPath: item.path,
      prompt,
    });
  };

  return (
    <div className="space-y-6 pb-12 overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="command-eyebrow">{pickText(lang, PRACTICE_COPY.modes[result.mode].title)}</p>
          <h1
            className="font-display text-xl sm:text-2xl font-bold mt-1"
            style={{ color: "var(--dashboard-text-primary)" }}
          >
            {pickText(lang, PRACTICE_COPY.review.title)}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onNewExam}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors hover:bg-[var(--dashboard-surface-hover)]"
            style={{
              borderColor: "var(--dashboard-border-strong)",
              color: "var(--dashboard-text-primary)",
            }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{pickText(lang, PRACTICE_COPY.review.newExam)}</span>
          </button>
          {weakTopics.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onDrillWeakTopics(
                  lang === "bn" ? weakTopics[0].subjectBn : weakTopics[0].subjectEn,
                )
              }
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold"
              style={{
                background: "var(--dashboard-primary)",
                color: "var(--dashboard-text-inverse)",
              }}
            >
              <Lightning className="w-4 h-4" weight="fill" aria-hidden="true" />
              <span>{pickText(lang, PRACTICE_COPY.review.drillWeak)}</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Executive Scorecard */}
      <section
        aria-label={pickText(lang, PRACTICE_COPY.review.title)}
        className="rounded-2xl border p-5 sm:p-6"
        style={{
          background: "var(--dashboard-surface-solid)",
          borderColor: "var(--dashboard-border-muted)",
        }}
      >
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="shrink-0">
            <ScoreRing
              percentage={summary.percentage}
              size={132}
              label={pickText(lang, PRACTICE_COPY.review.accuracy)}
            />
          </div>

          <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface-muted)" }}>
              <p className="text-xs" style={{ color: "var(--dashboard-text-muted)" }}>
                {pickText(lang, PRACTICE_COPY.review.netScore)}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums mt-1" style={{ color: "var(--dashboard-primary)" }}>
                {formatScoreLocale(summary.finalScore, lang)} / {formatNumberLocale(summary.total, lang)}
              </p>
            </div>

            <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-success-subtle)" }}>
              <p className="text-xs" style={{ color: "var(--dashboard-text-secondary)" }}>
                {pickText(lang, PRACTICE_COPY.review.rawCorrect)}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums mt-1" style={{ color: "var(--dashboard-success)" }}>
                {formatNumberLocale(summary.correct, lang)}
              </p>
            </div>

            <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-danger-subtle)" }}>
              <p className="text-xs" style={{ color: "var(--dashboard-text-secondary)" }}>
                {pickText(lang, PRACTICE_COPY.review.negativeDeducted)}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums mt-1" style={{ color: "var(--dashboard-danger)" }}>
                −{formatScoreLocale(summary.negativeMarks, lang)}
              </p>
            </div>

            <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface)" }}>
              <p className="text-xs" style={{ color: "var(--dashboard-text-muted)" }}>
                {pickText(lang, PRACTICE_COPY.review.unattempted)}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums mt-1" style={{ color: "var(--dashboard-text-primary)" }}>
                {formatNumberLocale(summary.unanswered, lang)}
              </p>
            </div>

            <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface)" }}>
              <p className="text-xs" style={{ color: "var(--dashboard-text-muted)" }}>
                {pickText(lang, PRACTICE_COPY.review.accuracy)}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums mt-1" style={{ color: "var(--dashboard-text-primary)" }}>
                {formatNumberLocale(summary.accuracy, lang)}%
              </p>
            </div>

            <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface)" }}>
              <p className="text-xs flex items-center gap-1" style={{ color: "var(--dashboard-text-muted)" }}>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {pickText(lang, PRACTICE_COPY.review.avgPace)}
              </p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums mt-1" style={{ color: "var(--dashboard-text-primary)" }}>
                {formatSecondsUnit(summary.avgPaceSec, lang)}
                <span className="block text-[11px] font-normal" style={{ color: "var(--dashboard-text-muted)" }}>
                  {pickText(lang, PRACTICE_COPY.review.targetPace)}: {formatSecondsUnit(summary.targetPaceSec, lang)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Subject / Topic / Subtopic Breakdown */}
      {breakdown.length > 0 && (
        <section
          aria-label={pickText(lang, PRACTICE_COPY.review.breakdownTitle)}
          className="rounded-2xl border p-5 space-y-4"
          style={{
            background: "var(--dashboard-surface-solid)",
            borderColor: "var(--dashboard-border-muted)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold" style={{ color: "var(--dashboard-text-primary)" }}>
              {pickText(lang, PRACTICE_COPY.review.breakdownTitle)}
            </h2>
            {weakTopics.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onDrillWeakTopics(
                    lang === "bn" ? weakTopics[0].subjectBn : weakTopics[0].subjectEn,
                  )
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold"
                style={{
                  borderColor: "var(--dashboard-primary)",
                  background: "var(--dashboard-primary-subtle)",
                  color: "var(--dashboard-primary)",
                }}
              >
                <Sparkle className="w-4 h-4" aria-hidden="true" />
                <span>{pickText(lang, PRACTICE_COPY.review.drillWeak)}</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b text-xs font-mono" style={{ borderColor: "var(--dashboard-border-muted)", color: "var(--dashboard-text-muted)" }}>
                  <th className="py-2 pr-3">{pickText(lang, PRACTICE_COPY.tree.heading)}</th>
                  <th className="py-2 px-3">{pickText(lang, PRACTICE_COPY.review.rawCorrect)}</th>
                  <th className="py-2 px-3">{pickText(lang, PRACTICE_COPY.review.accuracy)}</th>
                  <th className="py-2 pl-3 text-right">{pickText(lang, PRACTICE_COPY.review.timeSpent)}</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs" style={{ borderColor: "var(--dashboard-border-muted)" }}>
                {breakdown.map((row) => {
                  const subName = lang === "bn" ? row.subjectBn : row.subjectEn;
                  const topName = lang === "bn" ? row.topicBn : row.topicEn;
                  const subtopName = lang === "bn" ? row.subtopicBn : row.subtopicEn;
                  return (
                    <tr key={row.key}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold break-words" style={{ color: "var(--dashboard-text-primary)" }}>
                          {subName}
                          {topName ? ` › ${topName}` : ""}
                          {subtopName ? ` › ${subtopName}` : ""}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums" style={{ color: "var(--dashboard-text-secondary)" }}>
                        {formatNumberLocale(row.correct, lang)}/{formatNumberLocale(row.total, lang)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className="inline-flex rounded-full px-2 py-0.5 font-mono font-bold tabular-nums"
                          style={
                            row.isWeak
                              ? {
                                  background: "var(--dashboard-danger-subtle)",
                                  color: "var(--dashboard-danger)",
                                }
                              : {
                                  background: "var(--dashboard-success-subtle)",
                                  color: "var(--dashboard-success)",
                                }
                          }
                        >
                          {formatNumberLocale(row.accuracyPct, lang)}%
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right font-mono tabular-nums" style={{ color: "var(--dashboard-text-muted)" }}>
                        {formatSecondsUnit(Math.round(row.timeSpentMs / 1000), lang)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 3. Filterable Solution Review */}
      <section
        aria-label={pickText(lang, PRACTICE_COPY.review.solutionTitle)}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold" style={{ color: "var(--dashboard-text-primary)" }}>
            {pickText(lang, PRACTICE_COPY.review.solutionTitle)}
          </h2>
          <div className="flex flex-wrap gap-2" role="tablist">
            {(["all", "wrong", "unattempted", "flagged", "slowest"] as const).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab)}
                  className="min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
                  style={
                    active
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
                  {pickText(lang, PRACTICE_COPY.review.tabs[tab])} (
                  {formatNumberLocale(tabCounts[tab], lang)})
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          {filteredReview.map((item, idx) => {
            const isSaved = bookmarked.has(item.questionId);
            const itemTimeSec = Math.round((item.timeSpentMs || 0) / 1000);
            const subName = lang === "bn" ? item.subjectBn : item.subjectEn;
            const topName = lang === "bn" ? item.topicBn : item.topicEn;

            return (
              <article
                key={item.questionId}
                className="rounded-2xl border p-4 sm:p-5 space-y-4 min-w-0"
                style={{
                  background: "var(--dashboard-surface-solid)",
                  borderColor:
                    item.status === "correct"
                      ? "var(--dashboard-success)"
                      : item.status === "wrong"
                        ? "var(--dashboard-danger)"
                        : "var(--dashboard-border-muted)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold" style={{ color: "var(--dashboard-text-muted)" }}>
                      #{formatNumberLocale(idx + 1, lang)}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={
                        item.status === "correct"
                          ? { background: "var(--dashboard-success-subtle)", color: "var(--dashboard-success)" }
                          : item.status === "wrong"
                            ? { background: "var(--dashboard-danger-subtle)", color: "var(--dashboard-danger)" }
                            : { background: "var(--dashboard-surface-muted)", color: "var(--dashboard-text-secondary)" }
                      }
                    >
                      {item.status === "correct" ? (
                        <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : item.status === "wrong" ? (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : null}
                      <span>
                        {subName}
                        {topName ? ` · ${topName}` : ""}
                      </span>
                    </span>
                    {item.flagged && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                        style={{
                          background: "var(--dashboard-warning-subtle)",
                          color: "var(--dashboard-warning)",
                        }}
                      >
                        <Flag className="w-3 h-3" weight="fill" aria-hidden="true" />
                        {pickText(lang, PRACTICE_COPY.runner.states.marked)}
                      </span>
                    )}
                  </div>

                  <span className="text-xs font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
                    {pickText(lang, PRACTICE_COPY.review.timeSpent)}: {formatSecondsUnit(itemTimeSec, lang)}
                  </span>
                </div>

                <div className="text-base font-semibold leading-relaxed break-words [overflow-wrap:anywhere]" style={{ color: "var(--dashboard-text-primary)" }}>
                  <RichText text={item.question} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      background: "var(--dashboard-surface-muted)",
                      borderColor: "var(--dashboard-border-muted)",
                    }}
                  >
                    <p className="font-mono mb-1" style={{ color: "var(--dashboard-text-muted)" }}>
                      {pickText(lang, PRACTICE_COPY.review.yourAnswer)}
                    </p>
                    <div className="font-semibold break-words" style={{ color: "var(--dashboard-text-primary)" }}>
                      {item.userAnswer?.trim() ? (
                        <RichText text={item.userAnswer} />
                      ) : (
                        pickText(lang, PRACTICE_COPY.review.notAttemptedLabel)
                      )}
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      background: "var(--dashboard-success-subtle)",
                      borderColor: "var(--dashboard-success)",
                    }}
                  >
                    <p className="font-mono mb-1" style={{ color: "var(--dashboard-success)" }}>
                      {pickText(lang, PRACTICE_COPY.review.correctAnswer)}
                    </p>
                    <div className="font-semibold break-words" style={{ color: "var(--dashboard-text-primary)" }}>
                      <RichText text={item.correctOption} />
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3.5 text-xs space-y-1"
                  style={{
                    background: "var(--dashboard-surface)",
                    borderColor: "var(--dashboard-border-muted)",
                  }}
                >
                  <p className="font-bold" style={{ color: "var(--dashboard-text-primary)" }}>
                    {pickText(lang, PRACTICE_COPY.review.explanationLabel)}
                  </p>
                  <div className="leading-relaxed break-words [overflow-wrap:anywhere]" style={{ color: "var(--dashboard-text-secondary)" }}>
                    {item.explanation ? (
                      <RichText text={item.explanation} />
                    ) : (
                      pickText(lang, PRACTICE_COPY.review.noExplanation)
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={Boolean(bookmarkBusy[item.questionId])}
                    onClick={() => void handleToggleBookmark(item.questionId)}
                    aria-pressed={isSaved}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors"
                    style={
                      isSaved
                        ? {
                            background: "var(--dashboard-primary-subtle)",
                            borderColor: "var(--dashboard-primary)",
                            color: "var(--dashboard-primary)",
                          }
                        : {
                            borderColor: "var(--dashboard-border-muted)",
                            color: "var(--dashboard-text-primary)",
                          }
                    }
                  >
                    <BookmarkSimple
                      className="w-4 h-4"
                      weight={isSaved ? "fill" : "regular"}
                      aria-hidden="true"
                    />
                    <span>
                      {isSaved
                        ? pickText(lang, PRACTICE_COPY.review.bookmarkSaved)
                        : pickText(lang, PRACTICE_COPY.review.bookmarkSave)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAskTutor(item)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors hover:bg-[var(--dashboard-surface-hover)]"
                    style={{
                      borderColor: "var(--dashboard-primary)",
                      color: "var(--dashboard-primary)",
                    }}
                  >
                    <Robot className="w-4 h-4" aria-hidden="true" />
                    <span>{pickText(lang, PRACTICE_COPY.review.askTutor)}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
