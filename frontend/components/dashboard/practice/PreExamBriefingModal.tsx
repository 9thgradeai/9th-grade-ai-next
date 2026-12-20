"use client";

import { CheckCircle, Clock, Scales, ShieldCheck, Warning, X } from "@phosphor-icons/react";
import ModalPortal from "@/components/ui/ModalPortal";
import { useDialogA11y } from "@/lib/use-dialog-a11y";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { useLanguageSafe } from "@/lib/lang-ctx";
import {
  PRACTICE_COPY,
  formatMinutesLabel,
  formatNumberLocale,
  formatScoreLocale,
  pickText,
} from "@/lib/practice-i18n";
import type { ExamViewMode, NegativeMarkOption, PracticeExamMode } from "~backend/services/exam-attempt";

export type ExamBriefingSummary = {
  mode: PracticeExamMode;
  titleEn: string;
  titleBn: string;
  questionCount: number;
  durationSec: number;
  negativeMarks: NegativeMarkOption;
  instantFeedback: boolean;
  viewMode: ExamViewMode;
  scopeSummaryEn: string;
  scopeSummaryBn: string;
};

type Props = {
  open: boolean;
  briefing: ExamBriefingSummary | null;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onBegin: () => void;
};

export default function PreExamBriefingModal({
  open,
  briefing,
  submitting,
  error,
  onClose,
  onBegin,
}: Props) {
  const { lang } = useLanguageSafe();
  const dialogRef = useDialogA11y<HTMLDivElement>(open, () => {
    if (!submitting) onClose();
  });
  useScrollLock(open);

  if (!open || !briefing) return null;

  const durationMin = Math.round(briefing.durationSec / 60);
  const negText =
    briefing.negativeMarks === 0
      ? pickText(lang, PRACTICE_COPY.blueprint.noNegative)
      : `−${formatScoreLocale(briefing.negativeMarks, lang)} ${pickText(lang, PRACTICE_COPY.briefing.wrongPenalty)}`;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pre-exam-briefing-title"
      >
        <div
          className="absolute inset-0 backdrop-blur-sm"
          style={{ background: "var(--dashboard-overlay)" }}
          onClick={() => {
            if (!submitting) onClose();
          }}
        />
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="relative w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border shadow-2xl p-5 sm:p-6 max-h-[88dvh] overflow-y-auto pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
          style={{
            background: "var(--dashboard-surface-solid)",
            borderColor: "var(--dashboard-border-muted)",
          }}
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[var(--dashboard-primary)]">
                {pickText(lang, PRACTICE_COPY.modes[briefing.mode].title)}
              </p>
              <h2
                id="pre-exam-briefing-title"
                className="font-display text-lg font-bold mt-0.5 break-words"
                style={{ color: "var(--dashboard-text-primary)" }}
              >
                {pickText(lang, PRACTICE_COPY.briefing.title)}
              </h2>
              <p className="text-xs mt-1" style={{ color: "var(--dashboard-text-secondary)" }}>
                {lang === "bn" ? briefing.titleBn : briefing.titleEn}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
              style={{
                borderColor: "var(--dashboard-border-muted)",
                color: "var(--dashboard-text-secondary)",
              }}
              aria-label={pickText(lang, PRACTICE_COPY.briefing.cancel)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
            <div
              className="rounded-xl border p-3"
              style={{
                background: "var(--dashboard-surface-muted)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <p className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
                {pickText(lang, PRACTICE_COPY.briefing.totalQuestions)}
              </p>
              <p
                className="text-lg font-bold font-mono tabular-nums mt-0.5"
                style={{ color: "var(--dashboard-text-primary)" }}
              >
                {formatNumberLocale(briefing.questionCount, lang)}
              </p>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{
                background: "var(--dashboard-surface-muted)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <p className="text-[11px] font-mono flex items-center gap-1" style={{ color: "var(--dashboard-text-muted)" }}>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {pickText(lang, PRACTICE_COPY.briefing.duration)}
              </p>
              <p
                className="text-lg font-bold font-mono tabular-nums mt-0.5"
                style={{ color: "var(--dashboard-text-primary)" }}
              >
                {formatMinutesLabel(durationMin, lang)}
              </p>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{
                background: "var(--dashboard-surface-muted)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <p className="text-[11px] font-mono flex items-center gap-1" style={{ color: "var(--dashboard-text-muted)" }}>
                <Scales className="w-3.5 h-3.5" aria-hidden="true" />
                {pickText(lang, PRACTICE_COPY.briefing.marking)}
              </p>
              <p
                className="text-xs font-bold font-mono mt-1"
                style={{ color: "var(--dashboard-text-primary)" }}
              >
                {pickText(lang, PRACTICE_COPY.briefing.correctMark)} · {negText}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
            <div className="rounded-xl border p-3.5" style={{ background: "var(--dashboard-surface)", borderColor: "var(--dashboard-border-muted)" }}>
              <p className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>{pickText(lang, PRACTICE_COPY.briefing.scope)}</p>
              <p className="text-xs font-semibold mt-1 break-words" style={{ color: "var(--dashboard-text-primary)" }}>
                {lang === "bn" ? briefing.scopeSummaryBn : briefing.scopeSummaryEn}
              </p>
            </div>
            <div className="rounded-xl border p-3.5 flex items-center justify-between gap-3" style={{ background: "var(--dashboard-surface)", borderColor: "var(--dashboard-border-muted)" }}>
              <div>
                <p className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>{pickText(lang, PRACTICE_COPY.blueprint.viewMode)}</p>
                <p className="text-xs font-bold mt-1" style={{ color: "var(--dashboard-primary)" }}>
                  {pickText(lang, briefing.viewMode === "scroll" ? PRACTICE_COPY.blueprint.viewScroll : PRACTICE_COPY.blueprint.viewStepped)}
                </p>
              </div>
              <p className="text-[11px] font-mono text-right" style={{ color: "var(--dashboard-text-muted)" }}>{pickText(lang, PRACTICE_COPY.briefing.sessionSafety)}</p>
            </div>
          </div>

          <div
            className="rounded-xl border p-3.5 mb-4"
            style={{
              background: "var(--dashboard-surface)",
              borderColor: "var(--dashboard-border-muted)",
            }}
          >
            <p
              className="text-xs font-semibold flex items-center gap-1.5 mb-2"
              style={{ color: "var(--dashboard-text-primary)" }}
            >
              <ShieldCheck className="w-4 h-4 text-[var(--dashboard-primary)]" aria-hidden="true" />
              {pickText(lang, PRACTICE_COPY.briefing.rulesTitle)}
            </p>
            <ul className="space-y-1.5">
              {PRACTICE_COPY.briefing.rules.map((rule, i) => (
                <li
                  key={i}
                  className="text-xs leading-relaxed flex items-start gap-2"
                  style={{ color: "var(--dashboard-text-secondary)" }}
                >
                  <CheckCircle
                    className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--dashboard-success)]"
                    aria-hidden="true"
                  />
                  <span>{pickText(lang, rule)}</span>
                </li>
              ))}
            </ul>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border p-3 text-xs flex items-center gap-2"
              style={{
                background: "var(--dashboard-danger-subtle)",
                borderColor: "var(--dashboard-danger)",
                color: "var(--dashboard-danger)",
              }}
            >
              <Warning className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] disabled:opacity-50"
              style={{
                borderColor: "var(--dashboard-border-strong)",
                color: "var(--dashboard-text-primary)",
              }}
            >
              {pickText(lang, PRACTICE_COPY.briefing.cancel)}
            </button>
            <button
              type="button"
              onClick={onBegin}
              disabled={submitting}
              data-testid="briefing-begin"
              className="min-h-[44px] flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] disabled:opacity-60"
              style={{
                background: "var(--dashboard-primary)",
                color: "var(--dashboard-text-inverse)",
              }}
            >
              {submitting
                ? pickText(lang, PRACTICE_COPY.briefing.creating)
                : pickText(lang, PRACTICE_COPY.briefing.begin)}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
