"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CaretDown,
  CaretRight,
  Check,
  Clock,
  Lock,
  MagnifyingGlass,
  Minus,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkle,
  Sun,
  Timer,
  X,
} from "@phosphor-icons/react";
import ModalPortal from "@/components/ui/ModalPortal";
import { useDialogA11y } from "@/lib/use-dialog-a11y";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { useLanguageSafe,
  onConfigChange, } from "@/lib/lang-ctx";
import {
  PRACTICE_COPY,
  formatMinutesLabel,
  formatNumberLocale,
  formatScoreLocale,
  pickText,
} from "@/lib/practice-i18n";
import {
  type TreeSelectionMap,
  type TriState,
  countAvailableForSelection,
  countSelectedLeafCount,
  getNodeTriState,
  getSubjectTriState,
  toggleNodeInMap,
  toggleSubjectInMap,
} from "@/lib/practice-tree";
import type {
  OfficialMockBlueprintDTO,
  PracticeDifficultyFilter,
  PracticeSubjectTreeDTO,
  PracticeTreeNodeDTO,
} from "~backend/services/practice-engine";
import type { ExamViewMode, NegativeMarkOption, PracticeExamMode } from "~backend/services/exam-attempt";

export type ConfiguratorFilters = {
  weakOnly: boolean;
  unseenOnly: boolean;
  pyqOnly: boolean;
  difficulty: PracticeDifficultyFilter;
};

export type ExamConfigSnapshot = {
  mode: PracticeExamMode;
  blueprintId: OfficialMockBlueprintDTO["id"] | null;
  subjectCounts: Record<number, number>;
  questionCount: number;
  durationSec: number;
  untimed: boolean;
  negativeMarks: NegativeMarkOption;
  instantFeedback: boolean;
  viewMode: ExamViewMode;
};

type Props = {
  subjects: PracticeSubjectTreeDTO[];
  officialBlueprints: OfficialMockBlueprintDTO[];
  loading: boolean;
  error: string | null;
  filters: ConfiguratorFilters;
  selection: TreeSelectionMap;
  config: ExamConfigSnapshot;
  onFiltersChange: (next: ConfiguratorFilters) => void;
  onSelectionChange: (next: TreeSelectionMap) => void;
  onConfigChange: (next: ExamConfigSnapshot) => void;
  onRetryLoad: () => void;
  onStart: () => void;
};

function TriStateCheckbox({
  state,
  label,
  onToggle,
}: {
  state: TriState;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === "checked" ? true : state === "indeterminate" ? "mixed" : false}
      aria-label={label}
      onClick={onToggle}
      className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
    >
      <span
        className="flex h-5 w-5 items-center justify-center rounded-md border transition-colors"
        style={
          state === "unchecked"
            ? { borderColor: "var(--dashboard-border-strong)", background: "var(--dashboard-surface)" }
            : { borderColor: "var(--dashboard-primary)", background: "var(--dashboard-primary)", color: "var(--dashboard-text-inverse)" }
        }
      >
        {state === "checked" && <Check className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />}
        {state === "indeterminate" && <Minus className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />}
      </span>
    </button>
  );
}

function SkeletonTree() {
  return (
    <div className="space-y-2.5 animate-pulse" aria-hidden="true">
      {[1,2,3,4].map((i) => (
        <div key={i} className="rounded-xl border p-3" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface-raised)" }}>
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 rounded-md" style={{ background: "var(--dashboard-surface-muted)" }} />
            <div className="h-4 rounded-md flex-1 max-w-[220px]" style={{ background: "var(--dashboard-surface-muted)" }} />
            <div className="h-4 w-12 rounded-md ml-auto" style={{ background: "var(--dashboard-surface-muted)" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function AccuracyBadge({ accuracyPct, lang }: { accuracyPct: number | null; lang: "en" | "bn" }) {
  if (accuracyPct === null) return null;
  const tone =
    accuracyPct < 60
      ? {
          bg: "var(--dashboard-danger-subtle)",
          color: "var(--dashboard-danger)",
        }
      : accuracyPct < 80
        ? {
            bg: "var(--dashboard-warning-subtle)",
            color: "var(--dashboard-warning)",
          }
        : {
            bg: "var(--dashboard-success-subtle)",
            color: "var(--dashboard-success)",
          };
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums shrink-0"
      style={{ background: tone.bg, color: tone.color }}
      title={`${pickText(lang, PRACTICE_COPY.tree.accuracyLabel)}: ${accuracyPct}%`}
    >
      {formatNumberLocale(accuracyPct, lang)}%
    </span>
  );
}

export default function HierarchicalConfigurator({
  subjects,
  officialBlueprints,
  loading,
  error,
  filters,
  selection,
  config,
  onFiltersChange,
  onSelectionChange,
  onConfigChange,
  onRetryLoad,
  onStart,
}: Props) {
  const { lang } = useLanguageSafe,
  onConfigChange,();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSubjects, setExpandedSubjects] = useState<Record<number, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const closeMobileSheet = () => setMobileSheetOpen(false);
  const mobileSheetRef = useDialogA11y<HTMLDivElement>(mobileSheetOpen, closeMobileSheet);
  useScrollLock(mobileSheetOpen);

  const selectedBlueprint = useMemo(
    () =>
      officialBlueprints.find((b) => b.id === config.blueprintId) ?? officialBlueprints[0] ?? null,
    [officialBlueprints, config.blueprintId],
  );

  const availablePool = useMemo(() => {
    if (config.mode === "official") {
      return selectedBlueprint?.availableCount ?? 0;
    }
    return countAvailableForSelection(subjects, selection);
  }, [config.mode, selectedBlueprint, subjects, selection]);

  const selectedLeafCount = useMemo(() => countSelectedLeafCount(selection), [selection]);

  const totalCustomSubjectQuestions = useMemo(() => {
    if (!config.subjectCounts) return 0;
    return Object.values(config.subjectCounts).reduce((acc, curr) => acc + (curr || 0), 0);
  }, [config.subjectCounts]);

  const effectiveQuestionCount = useMemo(() => {
    if (config.mode === "official") {
      return selectedBlueprint?.totalQuestions ?? 200;
    }
    if (totalCustomSubjectQuestions > 0) {
      return totalCustomSubjectQuestions;
    }
    return config.questionCount;
  }, [config.mode, config.questionCount, selectedBlueprint, totalCustomSubjectQuestions]);

  const effectiveDurationSec = useMemo(() => {
    if (config.mode === "official") {
      return selectedBlueprint?.durationSec ?? 7200;
    }
    return config.untimed ? 0 : config.durationSec;
  }, [config.mode, config.untimed, config.durationSec, selectedBlueprint]);

  const targetPaceSec = useMemo(() => {
    if (effectiveDurationSec <= 0 || effectiveQuestionCount <= 0) return 0;
    return Math.round(effectiveDurationSec / effectiveQuestionCount);
  }, [effectiveDurationSec, effectiveQuestionCount]);

  const canStart =
    !loading &&
    (config.mode === "official"
      ? (selectedBlueprint?.availableCount ?? 0) > 0
      : selectedLeafCount > 0 && availablePool > 0 && effectiveQuestionCount > 0);

  const filteredTree = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchNode = (node: PracticeTreeNodeDTO): PracticeTreeNodeDTO | null => {
      if (filters.weakOnly && node.questionCount === 0 && node.children.length === 0) {
        return null;
      }
      const matchedChildren = node.children
        .map(matchNode)
        .filter((n): n is PracticeTreeNodeDTO => n !== null);
      const nameMatch =
        !q ||
        node.nameEn.toLowerCase().includes(q) ||
        node.nameBn.toLowerCase().includes(q);
      if (!nameMatch && matchedChildren.length === 0) return null;
      if (filters.weakOnly && node.questionCount === 0 && matchedChildren.length === 0) {
        return null;
      }
      return {
        ...node,
        children: nameMatch && q ? node.children : matchedChildren,
      };
    };

    return subjects
      .map((sub) => {
        const matchedTopics = sub.children
          .map(matchNode)
          .filter((n): n is PracticeTreeNodeDTO => n !== null);
        const subMatch =
          !q || sub.nameEn.toLowerCase().includes(q) || sub.nameBn.toLowerCase().includes(q);
        if (!subMatch && matchedTopics.length === 0) return null;
        if (filters.weakOnly && sub.questionCount === 0 && matchedTopics.length === 0) {
          return null;
        }
        return {
          ...sub,
          children: subMatch && q ? sub.children : matchedTopics,
        };
      })
      .filter((s): s is PracticeSubjectTreeDTO => s !== null);
  }, [subjects, searchQuery, filters.weakOnly]);

  const handleModeSelect = (nextMode: PracticeExamMode) => {
    if (nextMode === "quick") {
      onConfigChange({
        ...config,
        mode: "quick",
        questionCount: Math.min(25, Math.max(10, config.questionCount)),
        negativeMarks: 0.25,
      });
    } else if (nextMode === "custom") {
      onConfigChange({
        ...config,
        mode: "custom",
        questionCount: Math.min(200, Math.max(1, config.questionCount)),
      });
    } else {
      const bp = selectedBlueprint ?? officialBlueprints[0];
      onConfigChange({
        ...config,
        mode: "official",
        blueprintId: bp?.id ?? "bcs-preliminary",
        questionCount: bp?.totalQuestions ?? 200,
        durationSec: bp?.durationSec ?? 7200,
        untimed: false,
        negativeMarks: (bp?.negativeMarks as NegativeMarkOption) ?? 0.5,
        instantFeedback: false,
      });
    }
  };

  const BlueprintSummaryBody = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-tight" style={{ color: "var(--dashboard-text-primary)" }}>
          {pickText(lang, PRACTICE_COPY.blueprint.title)}
        </h2>
        <span className="rounded-full px-2.5 py-0.5 text-[11px] font-mono font-semibold" style={{ background: "var(--dashboard-primary-subtle)", color: "var(--dashboard-primary)" }}>
          {pickText(lang, PRACTICE_COPY.modes[config.mode].title)}
        </span>
      </div>

      {/* Enterprise trust strip — always visible in blueprint rail */}
      <div className="flex flex-wrap gap-1.5">
        {[PRACTICE_COPY.blueprint.trustVerified, PRACTICE_COPY.blueprint.trustAutosave, PRACTICE_COPY.blueprint.trustResume].map((t, i) => (
          <span key={i} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: "var(--dashboard-success-subtle)", color: "var(--dashboard-success)" }}>
            <Check className="w-3 h-3" weight="bold" aria-hidden="true" />{pickText(lang, t)}
          </span>
        ))}
      </div>

      {/* Live pool stats */}
      <div
        className="grid grid-cols-2 gap-2.5 rounded-xl border p-3"
        style={{
          background: "var(--dashboard-surface-muted)",
          borderColor: "var(--dashboard-border-muted)",
        }}
      >
        <div>
          <p className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
            {pickText(lang, PRACTICE_COPY.blueprint.availablePool)}
          </p>
          <p
            data-testid="blueprint-available-count"
            className="text-xl font-bold font-mono tabular-nums mt-0.5"
            style={{ color: "var(--dashboard-primary)" }}
          >
            {formatNumberLocale(availablePool, lang)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
            {pickText(lang, PRACTICE_COPY.blueprint.estimatedPace)}
          </p>
          <p
            className="text-sm font-bold font-mono tabular-nums mt-1.5"
            style={{ color: "var(--dashboard-text-primary)" }}
          >
            {targetPaceSec > 0
              ? `${formatNumberLocale(targetPaceSec, lang)} ${pickText(lang, PRACTICE_COPY.blueprint.secPerQ)}`
              : pickText(lang, PRACTICE_COPY.blueprint.untimed)}
          </p>
        </div>
      </div>

      {config.mode !== "official" && availablePool > 0 && config.questionCount > availablePool && (
        <p
          role="status"
          className="rounded-xl border px-3 py-2 text-xs"
          style={{
            background: "var(--dashboard-warning-subtle)",
            borderColor: "var(--dashboard-warning)",
            color: "var(--dashboard-warning)",
          }}
        >
          {pickText(lang, PRACTICE_COPY.blueprint.insufficientPool)}
        </p>
      )}

      {/* Mode-specific controls */}
      {config.mode === "quick" && (
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: "var(--dashboard-text-secondary)" }}>
              {pickText(lang, PRACTICE_COPY.blueprint.questionCount)}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[10, 15, 20, 25].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onConfigChange({ ...config, questionCount: cnt })}
                  aria-pressed={config.questionCount === cnt}
                  className="min-h-[44px] rounded-xl border text-xs font-mono font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                  style={
                    config.questionCount === cnt
                      ? {
                          background: "var(--dashboard-primary)",
                          borderColor: "var(--dashboard-primary)",
                          color: "var(--dashboard-text-inverse)",
                        }
                      : {
                          background: "var(--dashboard-surface)",
                          borderColor: "var(--dashboard-border-muted)",
                          color: "var(--dashboard-text-primary)",
                        }
                  }
                >
                  {formatNumberLocale(cnt, lang)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: "var(--dashboard-text-secondary)" }}>
              {pickText(lang, PRACTICE_COPY.blueprint.duration)}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onConfigChange({ ...config, untimed: true })}
                aria-pressed={config.untimed}
                className="min-h-[44px] flex-1 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                style={
                  config.untimed
                    ? {
                        background: "var(--dashboard-primary)",
                        borderColor: "var(--dashboard-primary)",
                        color: "var(--dashboard-text-inverse)",
                      }
                    : {
                        background: "var(--dashboard-surface)",
                        borderColor: "var(--dashboard-border-muted)",
                        color: "var(--dashboard-text-primary)",
                      }
                }
              >
                {pickText(lang, PRACTICE_COPY.blueprint.untimed)}
              </button>
              <button
                type="button"
                onClick={() =>
                  onConfigChange({
                    ...config,
                    untimed: false,
                    durationSec: config.durationSec > 0 ? config.durationSec : 600,
                  })
                }
                aria-pressed={!config.untimed}
                className="min-h-[44px] flex-1 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                style={
                  !config.untimed
                    ? {
                        background: "var(--dashboard-primary)",
                        borderColor: "var(--dashboard-primary)",
                        color: "var(--dashboard-text-inverse)",
                      }
                    : {
                        background: "var(--dashboard-surface)",
                        borderColor: "var(--dashboard-border-muted)",
                        color: "var(--dashboard-text-primary)",
                      }
                }
              >
                {pickText(lang, PRACTICE_COPY.blueprint.timed)}
              </button>
            </div>
            {!config.untimed && (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange({
                      ...config,
                      durationSec: Math.max(300, config.durationSec - 300),
                    })
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center"
                  style={{
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-primary)",
                  }}
                  aria-label={lang === "bn" ? "সময় কমান" : "Decrease minutes"}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span
                  className="flex-1 text-center font-mono text-sm font-bold"
                  style={{ color: "var(--dashboard-text-primary)" }}
                >
                  {formatMinutesLabel(Math.round(config.durationSec / 60), lang)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange({
                      ...config,
                      durationSec: Math.min(3600, config.durationSec + 300),
                    })
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center"
                  style={{
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-primary)",
                  }}
                  aria-label={lang === "bn" ? "সময় বাড়ান" : "Increase minutes"}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: "var(--dashboard-text-secondary)" }}>
              {pickText(lang, PRACTICE_COPY.blueprint.feedbackMode)}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onConfigChange({ ...config, instantFeedback: true })}
                aria-pressed={config.instantFeedback}
                className="min-h-[44px] rounded-xl border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                style={
                  config.instantFeedback
                    ? {
                        background: "var(--dashboard-primary)",
                        borderColor: "var(--dashboard-primary)",
                        color: "var(--dashboard-text-inverse)",
                      }
                    : {
                        background: "var(--dashboard-surface)",
                        borderColor: "var(--dashboard-border-muted)",
                        color: "var(--dashboard-text-primary)",
                      }
                }
              >
                {pickText(lang, PRACTICE_COPY.blueprint.instantFeedback)}
              </button>
              <button
                type="button"
                onClick={() => onConfigChange({ ...config, instantFeedback: false })}
                aria-pressed={!config.instantFeedback}
                className="min-h-[44px] rounded-xl border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                style={
                  !config.instantFeedback
                    ? {
                        background: "var(--dashboard-primary)",
                        borderColor: "var(--dashboard-primary)",
                        color: "var(--dashboard-text-inverse)",
                      }
                    : {
                        background: "var(--dashboard-surface)",
                        borderColor: "var(--dashboard-border-muted)",
                        color: "var(--dashboard-text-primary)",
                      }
                }
              >
                {pickText(lang, PRACTICE_COPY.blueprint.endFeedback)}
              </button>
            </div>
          </div>
        </div>
      )}

      {config.mode === "custom" && (
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="custom-q-count"
                className="text-xs font-semibold"
                style={{ color: "var(--dashboard-text-secondary)" }}
              >
                {pickText(lang, PRACTICE_COPY.blueprint.questionCount)}
              </label>
              <span className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
                1–200
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onConfigChange({
                    ...config,
                    questionCount: Math.max(1, config.questionCount - 5),
                  })
                }
                className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center"
                style={{
                  borderColor: "var(--dashboard-border-muted)",
                  color: "var(--dashboard-text-primary)",
                }}
                aria-label={lang === "bn" ? "প্রশ্ন সংখ্যা কমান" : "Decrease questions"}
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="custom-q-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={200}
                value={config.questionCount}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(200, Math.floor(Number(e.target.value) || 1)));
                  onConfigChange({ ...config, questionCount: val });
                }}
                className="min-h-[44px] w-full rounded-xl border px-3 text-center font-mono text-sm font-bold"
                style={{
                  background: "var(--dashboard-input-bg)",
                  borderColor: "var(--dashboard-input-border)",
                  color: "var(--dashboard-text-primary)",
                }}
              />
              <button
                type="button"
                onClick={() =>
                  onConfigChange({
                    ...config,
                    questionCount: Math.min(200, config.questionCount + 5),
                  })
                }
                className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center"
                style={{
                  borderColor: "var(--dashboard-border-muted)",
                  color: "var(--dashboard-text-primary)",
                }}
                aria-label={lang === "bn" ? "প্রশ্ন সংখ্যা বাড়ান" : "Increase questions"}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="custom-duration-min"
                className="text-xs font-semibold"
                style={{ color: "var(--dashboard-text-secondary)" }}
              >
                {pickText(lang, PRACTICE_COPY.blueprint.duration)}
              </label>
              <button
                type="button"
                onClick={() => onConfigChange({ ...config, untimed: !config.untimed })}
                className="text-xs font-semibold underline"
                style={{ color: "var(--dashboard-primary)" }}
              >
                {config.untimed
                  ? pickText(lang, PRACTICE_COPY.blueprint.timed)
                  : pickText(lang, PRACTICE_COPY.blueprint.untimed)}
              </button>
            </div>
            {!config.untimed ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange({
                      ...config,
                      durationSec: Math.max(300, config.durationSec - 300),
                    })
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center"
                  style={{
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-primary)",
                  }}
                  aria-label={lang === "bn" ? "সময় কমান" : "Decrease duration"}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="custom-duration-min"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={180}
                  value={Math.max(1, Math.round(config.durationSec / 60))}
                  onChange={(e) => {
                    const mins = Math.max(1, Math.min(180, Math.floor(Number(e.target.value) || 1)));
                    onConfigChange({ ...config, durationSec: mins * 60 });
                  }}
                  className="min-h-[44px] w-full rounded-xl border px-3 text-center font-mono text-sm font-bold"
                  style={{
                    background: "var(--dashboard-input-bg)",
                    borderColor: "var(--dashboard-input-border)",
                    color: "var(--dashboard-text-primary)",
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange({
                      ...config,
                      durationSec: Math.min(10800, config.durationSec + 300),
                    })
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center"
                  style={{
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-primary)",
                  }}
                  aria-label={lang === "bn" ? "সময় বাড়ান" : "Increase duration"}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs font-mono" style={{ color: "var(--dashboard-text-muted)" }}>
                {pickText(lang, PRACTICE_COPY.blueprint.untimed)}
              </p>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: "var(--dashboard-text-secondary)" }}>
              {pickText(lang, PRACTICE_COPY.blueprint.negativeMarking)}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {([0, 0.25, 0.5] as NegativeMarkOption[]).map((neg) => (
                <button
                  key={neg}
                  type="button"
                  onClick={() => onConfigChange({ ...config, negativeMarks: neg })}
                  aria-pressed={config.negativeMarks === neg}
                  className="min-h-[44px] rounded-xl border px-2 text-xs font-mono font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                  style={
                    config.negativeMarks === neg
                      ? {
                          background: "var(--dashboard-primary)",
                          borderColor: "var(--dashboard-primary)",
                          color: "var(--dashboard-text-inverse)",
                        }
                      : {
                          background: "var(--dashboard-surface)",
                          borderColor: "var(--dashboard-border-muted)",
                          color: "var(--dashboard-text-primary)",
                        }
                  }
                >
                  {neg === 0
                    ? pickText(lang, PRACTICE_COPY.blueprint.noNegative)
                    : `−${formatScoreLocale(neg, lang)}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {config.mode === "official" && selectedBlueprint && (
        <div
          className="rounded-xl border p-3.5 space-y-2"
          style={{
            background: "var(--dashboard-surface)",
            borderColor: "var(--dashboard-border-muted)",
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--dashboard-text-primary)" }}>
            <Lock className="w-4 h-4 text-[var(--dashboard-primary)] shrink-0" aria-hidden="true" />
            <span>{lang === "bn" ? selectedBlueprint.titleBn : selectedBlueprint.titleEn}</span>
          </div>
          <p className="text-xs" style={{ color: "var(--dashboard-text-secondary)" }}>
            {pickText(lang, PRACTICE_COPY.blueprint.officialLocked)}
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-mono">
            <span className="rounded-lg px-2 py-1 border" style={{ borderColor: "var(--dashboard-border-muted)" }}>
              {formatNumberLocale(selectedBlueprint.totalQuestions, lang)}{" "}
              {pickText(lang, PRACTICE_COPY.tree.questionsUnit)}
            </span>
            <span className="rounded-lg px-2 py-1 border" style={{ borderColor: "var(--dashboard-border-muted)" }}>
              {formatMinutesLabel(Math.round(selectedBlueprint.durationSec / 60), lang)}
            </span>
            <span className="rounded-lg px-2 py-1 border" style={{ borderColor: "var(--dashboard-border-muted)" }}>
              −{formatScoreLocale(selectedBlueprint.negativeMarks, lang)}
            </span>
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold mb-1.5" style={{ color: "var(--dashboard-text-secondary)" }}>
          {pickText(lang, PRACTICE_COPY.blueprint.viewMode)}
        </p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={pickText(lang, PRACTICE_COPY.blueprint.viewMode)}>
          {(
            [
              { value: "stepped" as const, label: PRACTICE_COPY.blueprint.viewStepped, hint: PRACTICE_COPY.blueprint.viewSteppedHint, testId: "view-mode-stepped" },
              { value: "scroll" as const, label: PRACTICE_COPY.blueprint.viewScroll, hint: PRACTICE_COPY.blueprint.viewScrollHint, testId: "view-mode-scroll" },
            ]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              data-testid={opt.testId}
              onClick={() => onConfigChange({ ...config, viewMode: opt.value })}
              aria-pressed={config.viewMode === opt.value}
              className="min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
              style={
                config.viewMode === opt.value
                  ? {
                      background: "var(--dashboard-primary)",
                      borderColor: "var(--dashboard-primary)",
                      color: "var(--dashboard-text-inverse)",
                    }
                  : {
                      background: "var(--dashboard-surface)",
                      borderColor: "var(--dashboard-border-muted)",
                      color: "var(--dashboard-text-primary)",
                    }
              }
            >
              <span className="block">{pickText(lang, opt.label)}</span>
              <span
                className="block text-[11px] font-normal mt-0.5"
                style={{ opacity: 0.8 }}
              >
                {pickText(lang, opt.hint)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          setMobileSheetOpen(false);
          onStart();
        }}
        disabled={!canStart}
        data-testid="dock-start"
        className="w-full min-h-[48px] rounded-xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] disabled:opacity-45 disabled:cursor-not-allowed [touch-action:manipulation]"
        style={{
          background: "var(--dashboard-primary)",
          color: "var(--dashboard-text-inverse)",
        }}
      >
        <Play className="w-4 h-4" weight="fill" aria-hidden="true" />
        <span>
          {canStart
            ? `${pickText(lang, PRACTICE_COPY.blueprint.startButton)} (${formatNumberLocale(
                config.mode === "official"
                  ? selectedBlueprint?.availableCount ?? effectiveQuestionCount
                  : Math.min(effectiveQuestionCount, availablePool),
                lang,
              )})`
            : pickText(lang, PRACTICE_COPY.blueprint.selectPrompt)}
        </span>
      </button>
    </div>
  );

  return (
    <div className="overflow-x-hidden pb-4 lg:pb-4 pb-[calc(4rem+env(safe-area-inset-bottom,0px))]">
      {/* Mode Switcher */}
      <div
        role="group"
        aria-label={pickText(lang, PRACTICE_COPY.pageTitle)}
        className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4"
      >
        {(
          [
            { id: "quick" as const, icon: Sun },
            { id: "custom" as const, icon: BookOpen },
            { id: "official" as const, icon: Timer },
          ] as const
        ).map(({ id, icon: Icon }) => {
          const active = config.mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleModeSelect(id)}
              aria-pressed={active}
              className="min-h-[52px] rounded-2xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
              style={
                active
                  ? {
                      borderColor: "var(--dashboard-primary)",
                      background: "var(--dashboard-primary-subtle)",
                    }
                  : {
                      borderColor: "var(--dashboard-border-muted)",
                      background: "var(--dashboard-surface)",
                    }
              }
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={
                    active
                      ? { background: "var(--dashboard-primary)", color: "var(--dashboard-text-inverse)" }
                      : { background: "var(--dashboard-surface-muted)", color: "var(--dashboard-primary)" }
                  }
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold truncate" style={{ color: "var(--dashboard-text-primary)" }}>
                      {pickText(lang, PRACTICE_COPY.modes[id].title)}
                    </p>
                    {id === "quick" && <span className="rounded-full px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide" style={{ background: "var(--dashboard-success-subtle)", color: "var(--dashboard-success)" }}>{pickText(lang, PRACTICE_COPY.workspace.recommended)}</span>}
                  </div>
                  <p className="text-xs truncate" style={{ color: "var(--dashboard-text-secondary)" }}>
                    {pickText(lang, PRACTICE_COPY.modes[id].subtitle)}
                  </p>
                  <p className="text-[11px] truncate mt-0.5" style={{ color: "var(--dashboard-text-muted)" }}>
                    {pickText(lang, PRACTICE_COPY.modes[id].bestFor)}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Desktop Layout (Selection Pane Left + Sticky Blueprint Right) */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-6 items-start">
        <div className="min-w-0 space-y-4">
          {config.mode === "official" ? (
            <div className="space-y-3">
              {officialBlueprints.map((bp) => {
                const active = selectedBlueprint?.id === bp.id;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() =>
                      onConfigChange({
                        ...config,
                        mode: "official",
                        blueprintId: bp.id,
                        questionCount: bp.totalQuestions,
                        durationSec: bp.durationSec,
                        untimed: false,
                        negativeMarks: bp.negativeMarks as NegativeMarkOption,
                      })
                    }
                    aria-pressed={active}
                    className="w-full min-h-[84px] rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
                    style={
                      active
                        ? {
                            borderColor: "var(--dashboard-primary)",
                            background: "var(--dashboard-primary-subtle)",
                          }
                        : {
                            borderColor: "var(--dashboard-border-muted)",
                            background: "var(--dashboard-surface)",
                          }
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className="text-base font-bold break-words"
                          style={{ color: "var(--dashboard-text-primary)" }}
                        >
                          {lang === "bn" ? bp.titleBn : bp.titleEn}
                        </p>
                        <p
                          className="text-xs mt-1 font-mono"
                          style={{ color: "var(--dashboard-text-secondary)" }}
                        >
                          {lang === "bn" ? bp.subtitleBn : bp.subtitleEn}
                        </p>
                      </div>
                      <span
                        className="rounded-full px-3 py-1 text-xs font-mono font-bold"
                        style={{
                          background: "var(--dashboard-surface-muted)",
                          color: "var(--dashboard-primary)",
                        }}
                      >
                        {formatNumberLocale(bp.availableCount, lang)}{" "}
                        {pickText(lang, PRACTICE_COPY.tree.questionsUnit)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {/* Smart Filter Chips */}
              <section
                aria-label={pickText(lang, PRACTICE_COPY.filters.title)}
                className="rounded-2xl border p-4 space-y-3"
                style={{
                  background: "var(--dashboard-surface)",
                  borderColor: "var(--dashboard-border-muted)",
                }}
              >
                <div className="flex items-center gap-2">
                  <Sparkle className="w-4 h-4 text-[var(--dashboard-primary)]" aria-hidden="true" />
                  <h2
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--dashboard-text-secondary)" }}
                  >
                    {pickText(lang, PRACTICE_COPY.filters.title)}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        key: "weakOnly" as const,
                        label: PRACTICE_COPY.filters.weakOnly,
                        active: filters.weakOnly,
                      },
                      {
                        key: "unseenOnly" as const,
                        label: PRACTICE_COPY.filters.unseenOnly,
                        active: filters.unseenOnly,
                      },
                      {
                        key: "pyqOnly" as const,
                        label: PRACTICE_COPY.filters.pyqOnly,
                        active: filters.pyqOnly,
                      },
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      aria-pressed={chip.active}
                      onClick={() =>
                        onFiltersChange({ ...filters, [chip.key]: !chip.active })
                      }
                      className="min-h-[44px] rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
                      style={
                        chip.active
                          ? {
                              background: "var(--dashboard-primary)",
                              borderColor: "var(--dashboard-primary)",
                              color: "var(--dashboard-text-inverse)",
                            }
                          : {
                              background: "var(--dashboard-surface-muted)",
                              borderColor: "var(--dashboard-border-muted)",
                              color: "var(--dashboard-text-primary)",
                            }
                      }
                    >
                      {pickText(lang, chip.label)}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    className="text-xs font-semibold mr-1"
                    style={{ color: "var(--dashboard-text-secondary)" }}
                  >
                    {pickText(lang, PRACTICE_COPY.filters.difficultyLabel)}:
                  </span>
                  {(["ALL", "EASY", "MEDIUM", "HARD"] as const).map((diff) => {
                    const active = filters.difficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onFiltersChange({ ...filters, difficulty: diff })}
                        className="min-h-[44px] min-w-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
                        style={
                          active
                            ? {
                                background: "var(--dashboard-primary-subtle)",
                                borderColor: "var(--dashboard-primary)",
                                color: "var(--dashboard-primary)",
                              }
                            : {
                                background: "var(--dashboard-surface)",
                                borderColor: "var(--dashboard-border-muted)",
                                color: "var(--dashboard-text-secondary)",
                              }
                        }
                      >
                        {pickText(lang, PRACTICE_COPY.filters.difficulty[diff])}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3-Level Tri-State Accordion Tree */}
              <section
                aria-label={pickText(lang, PRACTICE_COPY.tree.heading)}
                className="rounded-2xl border p-4 space-y-3"
                style={{
                  background: "var(--dashboard-surface)",
                  borderColor: "var(--dashboard-border-muted)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    className="text-sm font-bold"
                    style={{ color: "var(--dashboard-text-primary)" }}
                  >
                    {pickText(lang, PRACTICE_COPY.tree.heading)}
                  </h2>
                  {selectedLeafCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onSelectionChange({})}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-colors hover:bg-[var(--dashboard-surface-hover)]"
                      style={{
                        borderColor: "var(--dashboard-border-muted)",
                        color: "var(--dashboard-danger)",
                      }}
                    >
                      {pickText(lang, PRACTICE_COPY.tree.clearAll)}
                    </button>
                  )}
                </div>

                {/* Search Input */}
                <div className="relative">
                  <MagnifyingGlass
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: "var(--dashboard-text-muted)" }}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={pickText(lang, PRACTICE_COPY.tree.searchPlaceholder)}
                    aria-label={pickText(lang, PRACTICE_COPY.tree.searchPlaceholder)}
                    className="min-h-[44px] w-full rounded-xl border pl-10 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--dashboard-focus-ring)]"
                    style={{
                      background: "var(--dashboard-input-bg)",
                      borderColor: "var(--dashboard-input-border)",
                      color: "var(--dashboard-text-primary)",
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label={pickText(lang, PRACTICE_COPY.tree.clearSearch)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg"
                      style={{ color: "var(--dashboard-text-muted)" }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="space-y-3">
                    <p className="text-center text-xs font-mono" style={{ color: "var(--dashboard-text-secondary)" }}>{pickText(lang, PRACTICE_COPY.tree.loadingTree)}</p>
                    <SkeletonTree />
                  </div>
                ) : error ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm" style={{ color: "var(--dashboard-danger)" }}>
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={onRetryLoad}
                      className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold"
                      style={{
                        background: "var(--dashboard-primary)",
                        color: "var(--dashboard-text-inverse)",
                      }}
                    >
                      {pickText(lang, PRACTICE_COPY.tree.retryLoad)}
                    </button>
                  </div>
                ) : filteredTree.length === 0 ? (
                  <div className="py-8 text-center text-sm" style={{ color: "var(--dashboard-text-secondary)" }}>
                    {pickText(lang, PRACTICE_COPY.tree.emptyTree)}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredTree.map((subject) => {
                      const subState = getSubjectTriState(subject, selection[subject.id]);
                      const subExpanded = Boolean(expandedSubjects[subject.id] || searchQuery.trim());
                      const subName = subject.nameEn;

                      return (
                        <div
                          key={subject.id}
                          className="rounded-xl border overflow-hidden"
                          style={{
                            borderColor:
                              subState !== "unchecked"
                                ? "var(--dashboard-primary)"
                                : "var(--dashboard-border-muted)",
                            background: "var(--dashboard-surface-raised)",
                          }}
                        >
                          {/* Level 1: Subject Row */}
                          <div className="flex items-center justify-between gap-1 p-1 sm:p-1">
                            <div className="flex items-center gap-1 flex-1 min-w-0">
                              <TriStateCheckbox
                                state={subState}
                                label={subName}
                                onToggle={() =>
                                  onSelectionChange(toggleSubjectInMap(selection, subject))
                                }
                              />
                              <button
                                type="button"
                                aria-expanded={subExpanded}
                                onClick={() =>
                                  setExpandedSubjects((prev) => ({
                                    ...prev,
                                    [subject.id]: !subExpanded,
                                  }))
                                }
                                className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-2 px-2 py-1.5 text-left rounded-lg hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
                              >
                                <div className="min-w-0 flex items-center gap-2">
                                  <span className="text-base shrink-0" aria-hidden="true">
                                    {subject.icon}
                                  </span>
                                  <span
                                    className="text-sm font-bold break-words"
                                    style={{ color: "var(--dashboard-text-primary)" }}
                                  >
                                    {subName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <AccuracyBadge accuracyPct={subject.accuracyPct} lang={lang} />
                                  <span
                                    className="text-xs font-mono font-semibold tabular-nums"
                                    style={{ color: "var(--dashboard-text-secondary)" }}
                                  >
                                    {formatNumberLocale(subject.questionCount, lang)}{" "}
                                    {pickText(lang, PRACTICE_COPY.tree.questionsUnit)}
                                  </span>
                                  {subject.children.length > 0 &&
                                    (subExpanded ? (
                                      <CaretDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    ) : (
                                      <CaretRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    ))}
                                </div>
                              </button>
                            </div>

                            {/* Independent Question Count Control per Subject */}
                            {subState !== "unchecked" && (
                              <div className="flex items-center gap-1 shrink-0 ml-2 border-l pl-2" style={{ borderColor: "var(--dashboard-border-muted)" }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const currentCount = config.subjectCounts?.[subject.id] ?? 10;
                                    const newCount = Math.max(1, currentCount - 5);
                                    onConfigChange({
                                      ...config,
                                      subjectCounts: {
                                        ...(config.subjectCounts || {}),
                                        [subject.id]: newCount,
                                      },
                                    });
                                  }}
                                  className="h-8 w-8 min-h-[32px] min-w-[32px] rounded-lg border flex items-center justify-center transition-colors hover:bg-[var(--dashboard-surface-hover)]"
                                  style={{
                                    borderColor: "var(--dashboard-border-muted)",
                                    color: "var(--dashboard-text-primary)",
                                  }}
                                  aria-label={`Decrease question count for ${subName}`}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={1}
                                  max={200}
                                  value={config.subjectCounts?.[subject.id] ?? 10}
                                  onChange={(e) => {
                                    const val = Math.max(1, Math.min(200, Math.floor(Number(e.target.value) || 1)));
                                    onConfigChange({
                                      ...config,
                                      subjectCounts: {
                                        ...(config.subjectCounts || {}),
                                        [subject.id]: val,
                                      },
                                    });
                                  }}
                                  className="h-8 w-14 rounded-lg border px-1 text-center font-mono text-xs font-bold"
                                  style={{
                                    background: "var(--dashboard-input-bg)",
                                    borderColor: "var(--dashboard-input-border)",
                                    color: "var(--dashboard-text-primary)",
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const currentCount = config.subjectCounts?.[subject.id] ?? 10;
                                    const newCount = Math.min(200, currentCount + 5);
                                    onConfigChange({
                                      ...config,
                                      subjectCounts: {
                                        ...(config.subjectCounts || {}),
                                        [subject.id]: newCount,
                                      },
                                    });
                                  }}
                                  className="h-8 w-8 min-h-[32px] min-w-[32px] rounded-lg border flex items-center justify-center transition-colors hover:bg-[var(--dashboard-surface-hover)]"
                                  style={{
                                    borderColor: "var(--dashboard-border-muted)",
                                    color: "var(--dashboard-text-primary)",
                                  }}
                                  aria-label={`Increase question count for ${subName}`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Level 2: Topic Rows */}
                          {subExpanded && subject.children.length > 0 && (
                            <div
                              className="border-t px-2 sm:px-3 py-2 space-y-1.5"
                              style={{
                                borderColor: "var(--dashboard-border-muted)",
                                background: "var(--dashboard-surface)",
                              }}
                            >
                              {subject.children.map((topic) => {
                                const topicState = getNodeTriState(topic, selection[subject.id]);
                                const topicKey = `${subject.id}:${topic.path}`;
                                const topicExpanded = Boolean(
                                  expandedTopics[topicKey] || searchQuery.trim(),
                                );
                                const topicName = topic.nameEn;

                                return (
                                  <div key={topic.path} className="space-y-1">
                                    <div className="flex items-center gap-1.5 pl-2">
                                      <TriStateCheckbox
                                        state={topicState}
                                        label={topicName}
                                        onToggle={() =>
                                          onSelectionChange(
                                            toggleNodeInMap(selection, subject.id, topic),
                                          )
                                        }
                                      />
                                      <button
                                        type="button"
                                        aria-expanded={
                                          topic.children.length > 0 ? topicExpanded : undefined
                                        }
                                        onClick={() => {
                                          if (topic.children.length > 0) {
                                            setExpandedTopics((prev) => ({
                                              ...prev,
                                              [topicKey]: !topicExpanded,
                                            }));
                                          } else {
                                            onSelectionChange(
                                              toggleNodeInMap(selection, subject.id, topic),
                                            );
                                          }
                                        }}
                                        className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-2 px-2 py-1.5 text-left rounded-lg hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
                                      >
                                        <span
                                          className="text-sm font-medium break-words"
                                          style={{ color: "var(--dashboard-text-primary)" }}
                                        >
                                          {topicName}
                                        </span>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <AccuracyBadge
                                            accuracyPct={topic.accuracyPct}
                                            lang={lang}
                                          />
                                          <span
                                            className="text-xs font-mono tabular-nums"
                                            style={{ color: "var(--dashboard-text-muted)" }}
                                          >
                                            {formatNumberLocale(topic.questionCount, lang)}
                                          </span>
                                          {topic.children.length > 0 &&
                                            (topicExpanded ? (
                                              <CaretDown
                                                className="w-3.5 h-3.5 shrink-0"
                                                aria-hidden="true"
                                              />
                                            ) : (
                                              <CaretRight
                                                className="w-3.5 h-3.5 shrink-0"
                                                aria-hidden="true"
                                              />
                                            ))}
                                        </div>
                                      </button>
                                    </div>

                                    {/* Level 3: Subtopic Rows */}
                                    {topicExpanded && topic.children.length > 0 && (
                                      <div className="pl-8 space-y-1">
                                        {topic.children.map((subtopic) => {
                                          const subtopicState = getNodeTriState(
                                            subtopic,
                                            selection[subject.id],
                                          );
                                          const subtopicName = subtopic.nameEn;

                                          return (
                                            <div
                                              key={subtopic.path}
                                              className="flex items-center gap-1.5 rounded-lg"
                                            >
                                              <TriStateCheckbox
                                                state={subtopicState}
                                                label={subtopicName}
                                                onToggle={() =>
                                                  onSelectionChange(
                                                    toggleNodeInMap(selection, subject.id, subtopic),
                                                  )
                                                }
                                              />
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onSelectionChange(
                                                    toggleNodeInMap(selection, subject.id, subtopic),
                                                  )
                                                }
                                                className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-2 px-2 py-1 text-left rounded-lg hover:bg-[var(--dashboard-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] [touch-action:manipulation]"
                                              >
                                                <span
                                                  className="text-xs font-medium break-words"
                                                  style={{
                                                    color: "var(--dashboard-text-secondary)",
                                                  }}
                                                >
                                                  {subtopicName}
                                                </span>
                                                <div className="flex items-center gap-2 shrink-0">
                                                  <AccuracyBadge
                                                    accuracyPct={subtopic.accuracyPct}
                                                    lang={lang}
                                                  />
                                                  <span
                                                    className="text-xs font-mono tabular-nums"
                                                    style={{ color: "var(--dashboard-text-muted)" }}
                                                  >
                                                    {formatNumberLocale(
                                                      subtopic.questionCount,
                                                      lang,
                                                    )}
                                                  </span>
                                                </div>
                                              </button>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Desktop (>= 1024px) Persistent Sticky Exam Blueprint Summary Rail */}
        <aside
          aria-label={pickText(lang, PRACTICE_COPY.blueprint.title)}
          className="hidden lg:block sticky top-4 rounded-2xl border p-5 shadow-sm"
          style={{
            background: "var(--dashboard-surface-solid)",
            borderColor: "var(--dashboard-border-muted)",
          }}
        >
          {BlueprintSummaryBody}
        </aside>
      </div>

      {/* Mobile & Tablet (< 1024px) Non-Overlapping Fixed Summary Bar */}
      <div
        className="lg:hidden fixed left-0 right-0 bottom-[calc(var(--bottom-nav-h,64px)+env(safe-area-inset-bottom,0px))] z-[var(--z-sticky)] border-t px-3 py-2.5 backdrop-blur-md"
        style={{
          background: "var(--dashboard-surface-solid)",
          borderColor: "var(--dashboard-border-muted)",
        }}
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="min-h-[44px] flex-1 min-w-0 flex items-center gap-2 rounded-xl border px-3 text-left transition-colors hover:bg-[var(--dashboard-surface-hover)]"
            style={{
              borderColor: "var(--dashboard-border-muted)",
              background: "var(--dashboard-surface-muted)",
            }}
          >
            <SlidersHorizontal
              className="w-4 h-4 shrink-0 text-[var(--dashboard-primary)]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p
                className="text-xs font-bold truncate"
                style={{ color: "var(--dashboard-text-primary)" }}
              >
                {formatNumberLocale(availablePool, lang)}{" "}
                {pickText(lang, PRACTICE_COPY.tree.questionsUnit)}
              </p>
              <p
                className="text-[11px] font-mono truncate flex items-center gap-1"
                style={{ color: "var(--dashboard-text-secondary)" }}
              >
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                {formatMinutesLabel(Math.round(effectiveDurationSec / 60), lang)}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onStart}
            disabled={!canStart}
            className="min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-bold flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            style={{
              background: "var(--dashboard-primary)",
              color: "var(--dashboard-text-inverse)",
            }}
          >
            <Play className="w-4 h-4" weight="fill" aria-hidden="true" />
            <span>{pickText(lang, PRACTICE_COPY.blueprint.startButton)}</span>
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet / Tablet Drawer for Full Blueprint Summary */}
      {mobileSheetOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[var(--z-modal)] lg:hidden flex items-end md:items-stretch md:justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={pickText(lang, PRACTICE_COPY.blueprint.title)}
          >
            <div
              className="absolute inset-0 backdrop-blur-sm"
              style={{ background: "var(--dashboard-overlay)" }}
              onClick={closeMobileSheet}
            />
            <div
              ref={mobileSheetRef}
              tabIndex={-1}
              className="relative w-full md:w-[380px] rounded-t-3xl md:rounded-none md:rounded-l-2xl border p-5 max-h-[80dvh] md:max-h-full overflow-y-auto pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
              style={{
                background: "var(--dashboard-surface-solid)",
                borderColor: "var(--dashboard-border-muted)",
              }}
            >
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={closeMobileSheet}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border"
                  style={{
                    borderColor: "var(--dashboard-border-muted)",
                    color: "var(--dashboard-text-secondary)",
                  }}
                  aria-label={pickText(lang, PRACTICE_COPY.blueprint.closeSummary)}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {BlueprintSummaryBody}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
