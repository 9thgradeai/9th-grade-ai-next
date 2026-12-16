"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/services/api";
import { useEcosystem } from "@/lib/ecosystem-ctx";
import { useLanguageSafe } from "@/lib/lang-ctx";
import { useDashboardStore } from "@/lib/store-ctx/dashboard";
import { PRACTICE_COPY, pickText } from "@/lib/practice-i18n";
import {
  type TreeSelectionMap,
  countAvailableForSelection,
  serializeTreeSelection,
  toggleSubjectInMap,
} from "@/lib/practice-tree";
import type {
  OfficialMockBlueprintDTO,
  PracticeSubjectTreeDTO,
} from "~backend/services/practice-engine";
import HierarchicalConfigurator, {
  type ConfiguratorFilters,
  type ExamConfigSnapshot,
} from "./practice/HierarchicalConfigurator";
import PreExamBriefingModal, {
  type ExamBriefingSummary,
} from "./practice/PreExamBriefingModal";

export default function PracticeTab() {
  const router = useRouter();
  const { ecosystem } = useEcosystem();
  const { lang } = useLanguageSafe();
  const { practiceIntent, setPracticeIntent } = useDashboardStore((s) => ({
    practiceIntent: s.practiceIntent,
    setPracticeIntent: s.setPracticeIntent,
  }));

  const [subjects, setSubjects] = useState<PracticeSubjectTreeDTO[]>([]);
  const [officialBlueprints, setOfficialBlueprints] = useState<OfficialMockBlueprintDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<ConfiguratorFilters>({
    weakOnly: false,
    unseenOnly: false,
    pyqOnly: false,
    difficulty: "ALL",
  });

  const [selection, setSelection] = useState<TreeSelectionMap>({});
  const [config, setConfig] = useState<ExamConfigSnapshot>({
    mode: "quick",
    blueprintId: "bcs-preliminary",
    questionCount: 15,
    durationSec: 600,
    untimed: false,
    negativeMarks: 0.25,
    instantFeedback: true,
    viewMode: "stepped",
  });

  const [briefingOpen, setBriefingOpen] = useState(false);
  const [creatingAttempt, setCreatingAttempt] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchTree = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.practiceEngineConfig({
        ecosystem,
        difficulty: filters.difficulty,
        pyqOnly: filters.pyqOnly,
        unseenOnly: filters.unseenOnly,
        weakOnly: filters.weakOnly,
      });
      setSubjects(data.subjects);
      setOfficialBlueprints(data.officialBlueprints);
    } catch {
      setError(
        lang === "bn"
          ? "সিলেবাস কনফিগারেশন লোড করা যায়নি।"
          : "Failed to load practice syllabus configuration.",
      );
    } finally {
      setLoading(false);
    }
  }, [ecosystem, filters, lang]);

  useEffect(() => {
    void fetchTree();
  }, [fetchTree]);

  // Reset subject selection when ecosystem switches
  useEffect(() => {
    setSelection({});
  }, [ecosystem]);

  // Consume cross-tab intent (e.g., Drill Weak Topics or Command Center handoff)
  useEffect(() => {
    if (!practiceIntent || subjects.length === 0) return;
    if (practiceIntent.mode === "mock") {
      setConfig((prev) => ({ ...prev, mode: "official" }));
    } else if (practiceIntent.mode === "custom") {
      setConfig((prev) => ({ ...prev, mode: "custom" }));
    } else if (practiceIntent.mode === "quick") {
      setConfig((prev) => ({ ...prev, mode: "quick" }));
    }
    if (practiceIntent.subject) {
      const match = subjects.find(
        (s) =>
          s.nameBn === practiceIntent.subject ||
          s.nameEn === practiceIntent.subject ||
          s.nameBn.includes(practiceIntent.subject!) ||
          s.nameEn.toLowerCase().includes(practiceIntent.subject!.toLowerCase()),
      );
      if (match) {
        setSelection((prev) => toggleSubjectInMap(prev, match));
      }
    }
    setPracticeIntent(null);
  }, [practiceIntent, subjects, setPracticeIntent]);

  const briefing: ExamBriefingSummary | null = useMemo(() => {
    if (config.mode === "official") {
      const bp =
        officialBlueprints.find((b) => b.id === config.blueprintId) ?? officialBlueprints[0];
      if (!bp) return null;
      return {
        mode: "official",
        titleEn: bp.titleEn,
        titleBn: bp.titleBn,
        questionCount: Math.min(bp.totalQuestions, Math.max(1, bp.availableCount)),
        durationSec: bp.durationSec,
        negativeMarks: bp.negativeMarks as 0 | 0.25 | 0.5,
        instantFeedback: false,
        viewMode: config.viewMode,
        scopeSummaryEn: bp.subtitleEn,
        scopeSummaryBn: bp.subtitleBn,
      };
    }

    const available = countAvailableForSelection(subjects, selection);
    const actualCount = Math.min(config.questionCount, Math.max(1, available));
    return {
      mode: config.mode,
      titleEn: config.mode === "quick" ? "Quick Drill Session" : "Custom Practice Exam",
      titleBn: config.mode === "quick" ? "কুইক ড্রিল সেশন" : "কাস্টম প্র্যাকটিস পরীক্ষা",
      questionCount: actualCount,
      durationSec: config.untimed ? 0 : config.durationSec,
      negativeMarks: config.negativeMarks,
      instantFeedback: config.mode === "quick" && config.instantFeedback,
      viewMode: config.viewMode,
      scopeSummaryEn: `${actualCount} MCQs`,
      scopeSummaryBn: `${actualCount}টি প্রশ্ন`,
    };
  }, [config, officialBlueprints, subjects, selection]);

  const handleBeginExam = async () => {
    if (!briefing) return;
    setCreatingAttempt(true);
    setCreateError(null);
    try {
      const serializedSubjects =
        config.mode === "official" ? undefined : serializeTreeSelection(subjects, selection);
      const created = await api.createExamAttempt({
        mode: config.mode,
        ecosystem: config.mode === "official" ? undefined : ecosystem,
        blueprintId: config.mode === "official" ? config.blueprintId : undefined,
        subjects: serializedSubjects,
        questionCount: briefing.questionCount,
        durationSec: briefing.durationSec,
        markingScheme: {
          positiveMarks: 1,
          negativeMarks: briefing.negativeMarks,
        },
        difficulty: filters.difficulty,
        pyqOnly: filters.pyqOnly,
        unseenOnly: filters.unseenOnly,
        weakOnly: filters.weakOnly,
        instantFeedback: briefing.instantFeedback,
        viewMode: briefing.viewMode,
      });

      setBriefingOpen(false);
      router.push(`/dashboard/practice/${created.attemptId}`);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : lang === "bn"
            ? "পরীক্ষা শুরু করা যায়নি। আবার চেষ্টা করুন।"
            : "Could not start the exam. Please try again.",
      );
    } finally {
      setCreatingAttempt(false);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <p className="command-eyebrow">{pickText(lang, PRACTICE_COPY.pageEyebrow)}</p>
        <h1
          className="font-display text-xl sm:text-2xl font-bold tracking-tight mt-1"
          style={{ color: "var(--dashboard-text-primary)" }}
        >
          {pickText(lang, PRACTICE_COPY.pageTitle)}
        </h1>
        <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--dashboard-text-secondary)" }}>
          {pickText(lang, PRACTICE_COPY.pageSubtitle)}
        </p>
      </header>

      <HierarchicalConfigurator
        subjects={subjects}
        officialBlueprints={officialBlueprints}
        loading={loading}
        error={error}
        filters={filters}
        selection={selection}
        config={config}
        onFiltersChange={setFilters}
        onSelectionChange={setSelection}
        onConfigChange={setConfig}
        onRetryLoad={() => void fetchTree()}
        onStart={() => {
          setCreateError(null);
          setBriefingOpen(true);
        }}
      />

      <PreExamBriefingModal
        open={briefingOpen}
        briefing={briefing}
        submitting={creatingAttempt}
        error={createError}
        onClose={() => setBriefingOpen(false)}
        onBegin={() => void handleBeginExam()}
      />
    </div>
  );
}
