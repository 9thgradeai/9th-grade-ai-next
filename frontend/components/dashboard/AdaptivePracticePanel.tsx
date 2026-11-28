// frontend/components/dashboard/AdaptivePracticePanel.tsx
// Compact 5-question adaptive practice inside the Adaptive Exam tab. Questions
// stream in as they are verified; the answer key stays on the server and is
// released only after submit.

"use client";

import { useMemo, useState } from "react";
import { Play, Spinner, Warning } from "@phosphor-icons/react";
import { useAdaptivePractice } from "@/lib/hooks/useAdaptivePractice";
import type { AdaptiveExam } from "@/lib/types";

const CARD = "glass-card rounded-2xl border border-[var(--dashboard-border)] p-5";
const MUTED = "text-[var(--dashboard-text-muted)]";
const SELECT =
  "min-h-11 w-full rounded-lg border border-[var(--dashboard-border)] bg-transparent p-2";
const BTN =
  "min-h-11 px-4 py-2 rounded-lg border border-[var(--dashboard-border-muted)] font-mono text-sm hover:bg-[var(--accent)]/10 disabled:opacity-40 disabled:cursor-not-allowed";
const PRIMARY =
  "min-h-11 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--dashboard-text-inverse)] font-mono text-sm hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed";
const BANDS: AdaptiveExam.DifficultyBand[] = ["EASY", "MEDIUM", "HARD"];
const OPTION_KEYS: AdaptiveExam.OptionKey[] = ["A", "B", "C", "D"];

type Props = {
  profiles: AdaptiveExam.ProfileSummary[];
  selectedProfileId?: string;
};

export default function AdaptivePracticePanel({ profiles, selectedProfileId }: Props) {
  const [profileId, setProfileId] = useState(selectedProfileId ?? "");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<AdaptiveExam.DifficultyBand>("MEDIUM");
  const [performance, setPerformance] = useState<string>("");
  const practice = useAdaptivePractice();

  const eligibleProfiles = useMemo(
    () => profiles.filter((profile) => profile.family === "BCS" || profile.family === "BANK"),
    [profiles],
  );
  const chosen = eligibleProfiles.find((profile) => profile.id === profileId) ?? eligibleProfiles[0];
  const activeProfileId = chosen?.id ?? "";
  const subject = chosen?.subjects[0];
  const previousQuestions = useMemo(
    () => practice.questions.map((question) => question.question),
    [practice.questions],
  );
  const answeredCount = Object.keys(practice.answers).length;

  const start = () => {
    if (!activeProfileId) {
      practice.reset();
      return;
    }
    const parsed = performance.trim() === "" ? undefined : Number(performance);
    void practice.generate({
      profileId: activeProfileId,
      ...(subject ? { subjectId: subject.subjectId } : {}),
      ...(topic.trim() ? { topicArea: topic.trim() } : {}),
      difficulty,
      ...(parsed !== undefined && Number.isFinite(parsed) ? { userPerformance: parsed } : {}),
      ...(previousQuestions.length > 0 ? { previousQuestions } : {}),
    });
  };

  return (
    <section className={CARD} aria-labelledby="adaptive-practice-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={`font-mono text-[11px] uppercase tracking-widest ${MUTED}`}>Adaptive practice</p>
          <h2 id="adaptive-practice-heading" className="text-lg font-bold">
            দ্রুত অ্যাডাপ্টিভ প্র্যাকটিস (৫ প্শ্ন)
          </h2>
          <p className={`mt-1 text-sm ${MUTED}`}>
            প্রশ্ন পড়া হলেই দেখা যায়; সঠিক উত্তর ও ব্যাখ্যা জমার পরে দেখানো হয়।
          </p>
        </div>
        {practice.meta && (
          <div className={`font-mono text-xs ${MUTED}`}>
            <span>{practice.meta.provider} / {practice.meta.model}</span>
            {practice.meta.mock && <span className="ml-2 text-amber-500">mock</span>}
            <span className="ml-2">
              {practice.meta.usage.inputTokens}+{practice.meta.usage.outputTokens} tok · {practice.meta.usage.durationMs}ms
            </span>
          </div>
        )}
      </div>

      {!practice.meta && (
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <label className="space-y-1">
            <span className={`text-xs font-mono ${MUTED}`}>প্রোফাইল</span>
            <select className={SELECT} value={activeProfileId} onChange={(event) => setProfileId(event.target.value)}>
              <option value="">নির্বাচন করুন</option>
              {eligibleProfiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.family} — {profile.labelEn} v{profile.version}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className={`text-xs font-mono ${MUTED}`}>টপিক</span>
            <input
              className={SELECT}
              value={topic}
              maxLength={200}
              placeholder={subject?.subjectId ?? "টপিক"}
              onChange={(event) => setTopic(event.target.value)}
            />
          </label>
          <label className="space-y-1">
            <span className={`text-xs font-mono ${MUTED}`}>ডিফিকাল্টি</span>
            <select
              className={SELECT}
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value as AdaptiveExam.DifficultyBand)}
            >
              {BANDS.map((band) => <option key={band} value={band}>{band}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className={`text-xs font-mono ${MUTED}`}>কর্মক্ষমতা % (ঐচ্ছিক)</span>
            <input
              className={SELECT}
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              value={performance}
              placeholder="0–100"
              onChange={(event) => setPerformance(event.target.value)}
            />
          </label>
        </div>
      )}

      {!practice.meta && (
        <button type="button" className={`${PRIMARY} mt-4`} onClick={start} disabled={practice.loading || !activeProfileId}>
          {practice.loading ? <Spinner className="inline h-4 w-4 animate-spin mr-2" /> : <Play className="inline h-4 w-4 mr-2" />}
          {practice.loading ? "তৈরি হচ্ছে…" : "প্রশ্ন তৈরি করুন"}
        </button>
      )}

      {practice.error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm" role="alert">
          <Warning className="inline h-4 w-4 mr-2" /> {practice.error}
        </div>
      )}

      {practice.questions.length > 0 && (
        <ol className="mt-5 space-y-4">
          {practice.questions.map((question) => (
            <li key={question.questionId} className="rounded-xl border border-[var(--dashboard-border)] p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{question.position}. {question.question}</p>
                <span className={`shrink-0 font-mono text-[11px] ${MUTED}`}>{question.difficulty}</span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {OPTION_KEYS.map((key) => {
                  const selected = practice.answers[question.position] === key;
                  const review = practice.result?.reviews.find((item) => item.position === question.position);
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={selected}
                      className={`min-h-11 rounded-lg border px-3 py-2 text-left transition ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent)]/10"
                          : "border-[var(--dashboard-border)] hover:bg-[var(--accent)]/5"
                      } ${review?.correctOption === key ? "text-emerald-500" : ""}`}
                      onClick={() => practice.choose(question.position, key)}
                    >
                      <span className="font-mono font-semibold">{key}.</span> {question.options[key]}
                    </button>
                  );
                })}
              </div>
              {reviewBlock(practice.result?.reviews.find((item) => item.position === question.position))}
            </li>
          ))}
        </ol>
      )}

      {practice.meta && !practice.result && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={PRIMARY}
            disabled={practice.submitting || answeredCount === 0}
            onClick={() => void practice.submit()}
          >
            {practice.submitting ? "জমা দিচ্ছে…" : "উত্তর জমা দিন"}
          </button>
          <span className={`font-mono text-xs ${MUTED}`}>
            {answeredCount}/{practice.questions.length} উত্তর · next: {practice.meta.difficulty}
          </span>
        </div>
      )}

      {practice.result && (
        <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm" role="status">
          <p className="font-semibold">
            স্কোর {practice.result.correct}/{practice.result.total} ({practice.result.percentage}%) · পরবর্তী ডিফিকাল্টি {practice.result.nextDifficulty}
          </p>
          <button type="button" className={`${BTN} mt-3`} onClick={() => practice.reset()}>
            নতুন প্র্যাকটিস
          </button>
        </div>
      )}
    </section>
  );
}

function reviewBlock(review: AdaptiveExam.PracticeReview | undefined) {
  if (!review) return null;
  return (
    <div className="mt-3 rounded-lg border border-[var(--dashboard-border)] p-3 text-sm">
      <p className="font-mono text-xs text-emerald-500">
        সঠিক: {review.correctOption} · {review.method}
      </p>
      <p className={`mt-1 ${MUTED}`}>{review.explanation}</p>
    </div>
  );
}
