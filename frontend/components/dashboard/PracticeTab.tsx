"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowClockwise, ClockCounterClockwise, Lightning, Play, ShieldCheck } from "@phosphor-icons/react";
import { api } from "@/lib/services/api";
import { useEcosystem } from "@/lib/ecosystem-ctx";
import { useLanguageSafe } from "@/lib/lang-ctx";
import { useDashboardStore } from "@/lib/store-ctx/dashboard";
import { PRACTICE_COPY, formatNumberLocale, pickText } from "@/lib/practice-i18n";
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
import type { Server } from "@/lib/types";
import HierarchicalConfigurator, {
  type ConfiguratorFilters,
  type ExamConfigSnapshot,
} from "./practice/HierarchicalConfigurator";
import PreExamBriefingModal, {
  type ExamBriefingSummary,
} from "./practice/PreExamBriefingModal";

const LAST_CONFIG_KEY = "practice:last-config:v1";
const PRESETS_KEY = "practice:presets:v1";
const ACTIVE_ATTEMPT_KEY = "practice:active-attempt:v1";

type SavedPreset = { id: string; name: string; config: ExamConfigSnapshot; filters: ConfiguratorFilters; selection: Record<number, string[]>; ecosystem: string; savedAt: string };
type ActiveAttemptPointer = { attemptId: string; title: string; savedAt: string };

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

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
  const [recentHistory, setRecentHistory] = useState<Server.ExamHistoryItemDTO[]>([]);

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
    subjectCounts: {},
  });
  const [presetName, setPresetName] = useState("");
  const [presets, setPresets] = useState<SavedPreset[]>([]);
  const [activeAttempt, setActiveAttempt] = useState<ActiveAttemptPointer | null>(null);
  const previousEcosystem = useRef(ecosystem);

  const [briefingOpen, setBriefingOpen] = useState(false);
  const [creatingAttempt, setCreatingAttempt] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const selectionFromSerialized = useCallback((serialized: Record<number, string[]> | undefined): TreeSelectionMap => {
    if (!serialized) return {};
    const out: TreeSelectionMap = {};
    for (const [k, arr] of Object.entries(serialized)) out[Number(k)] = new Set(arr);
    return out;
  }, []);

  const serializeSelection = useCallback((sel: TreeSelectionMap): Record<number, string[]> => {
    const out: Record<number, string[]> = {};
    for (const [k, set] of Object.entries(sel)) out[Number(k)] = Array.from(set);
    return out;
  }, []);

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

  // Load local workspace state (presets/last config/resume pointer)
  useEffect(() => {
    const savedPresets = safeParse<SavedPreset[]>(localStorage.getItem(PRESETS_KEY));
    if (Array.isArray(savedPresets)) setPresets(savedPresets.slice(0, 8));
    const pointer = safeParse<ActiveAttemptPointer>(localStorage.getItem(ACTIVE_ATTEMPT_KEY));
    if (pointer?.attemptId) setActiveAttempt(pointer);
    const last = safeParse<{ config: ExamConfigSnapshot; filters: ConfiguratorFilters; selection: Record<number,string[]>; ecosystem: string }>(localStorage.getItem(LAST_CONFIG_KEY));
    if (last && last.ecosystem === ecosystem) {
      if (last.config) setConfig((prev) => ({ ...prev, ...last.config }));
      if (last.filters) setFilters((prev) => ({ ...prev, ...last.filters }));
      if (last.selection) setSelection(selectionFromSerialized(last.selection));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ecosystem]);

  // Recent sessions (server-authoritative)
  useEffect(() => {
    let cancelled = false;
    const fetchHistory = typeof api.examHistory === "function" ? api.examHistory() : Promise.resolve({ past: [], upcoming: [] });
    fetchHistory.then((h) => { if (!cancelled) setRecentHistory((h?.past ?? []).slice(0, 4)); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Reset subject selection when ecosystem switches (but not on first mount —
  // first mount may be restoring the last-used setup above).
  useEffect(() => {
    if (previousEcosystem.current !== ecosystem) {
      setSelection({});
      previousEcosystem.current = ecosystem;
    }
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

  // Persist last-used setup (enterprise: resume-ready config)
  useEffect(() => {
    try {
      localStorage.setItem(LAST_CONFIG_KEY, JSON.stringify({ config, filters, selection: serializeSelection(selection), ecosystem, savedAt: new Date().toISOString() }));
    } catch { /* ignore */ }
  }, [config, filters, selection, ecosystem, serializeSelection]);

  const savePreset = () => {
    const name = presetName.trim() || (lang === "bn" ? `প্রিসেট ${presets.length + 1}` : `Preset ${presets.length + 1}`);
    const preset: SavedPreset = { id: `${Date.now()}`, name, config, filters, selection: serializeSelection(selection), ecosystem, savedAt: new Date().toISOString() };
    const next = [preset, ...presets.filter((p) => p.name !== name)].slice(0, 8);
    setPresets(next);
    setPresetName("");
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(next)); } catch {}
  };
  const loadPreset = (p: SavedPreset) => {
    setConfig(p.config);
    setFilters(p.filters);
    setSelection(selectionFromSerialized(p.selection));
  };
  const removePreset = (id: string) => {
    const next = presets.filter((p) => p.id !== id); setPresets(next); try { localStorage.setItem(PRESETS_KEY, JSON.stringify(next)); } catch {}
  };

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

      const pointer: ActiveAttemptPointer = { attemptId: created.attemptId, title: briefing.titleEn, savedAt: new Date().toISOString() };
      try { localStorage.setItem(ACTIVE_ATTEMPT_KEY, JSON.stringify(pointer)); } catch {}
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

  const selectedLeafCount = Object.values(selection).reduce((n, s) => n + s.size, 0);

  const runRecommended = () => {
    const weakSubject = subjects.find((s) => s.isWeak) ?? subjects[0];
    setConfig((prev) => ({ ...prev, mode: "quick", questionCount: 15, untimed: false, durationSec: 450, instantFeedback: true, viewMode: "stepped" }));
    setFilters((prev) => ({ ...prev, weakOnly: true }));
    setSelection(weakSubject ? { [weakSubject.id]: new Set(weakSubject.children.map((c) => c.path)) } : {});
  };

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border p-4 sm:p-5" style={{ background: "var(--dashboard-surface)", borderColor: "var(--dashboard-border-muted)" }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="command-eyebrow">{pickText(lang, PRACTICE_COPY.pageEyebrow)}</p>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight mt-1" style={{ color: "var(--dashboard-text-primary)" }}>
              {pickText(lang, PRACTICE_COPY.pageTitle)}
            </h1>
            <p className="text-xs sm:text-sm mt-1 max-w-2xl" style={{ color: "var(--dashboard-text-secondary)" }}>
              {pickText(lang, PRACTICE_COPY.pageSubtitle)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold" style={{ borderColor: "var(--dashboard-border-muted)", color: "var(--dashboard-text-secondary)", background: "var(--dashboard-surface-muted)" }}>
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--dashboard-primary)]" aria-hidden="true" />
              {pickText(lang, PRACTICE_COPY.workspace.verifiedPool)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold font-mono tabular-nums" style={{ borderColor: "var(--dashboard-border-muted)", color: "var(--dashboard-text-secondary)", background: "var(--dashboard-surface-muted)" }}>
              {formatNumberLocale(subjects.reduce((n,s)=>n+s.questionCount,0), lang)} {lang === "bn" ? "প্রশ্ন" : "Qs"}
            </span>
          </div>
        </div>

        {activeAttempt && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3" style={{ borderColor: "var(--dashboard-primary)", background: "var(--dashboard-primary-subtle)" }}>
            <div className="min-w-0">
              <p className="text-sm font-semibold" style={{ color: "var(--dashboard-text-primary)" }}>{pickText(lang, PRACTICE_COPY.workspace.resume)}</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--dashboard-text-secondary)" }}>{pickText(lang, PRACTICE_COPY.workspace.resumeHint)}</p>
            </div>
            <button type="button" onClick={() => router.push(`/dashboard/practice/${activeAttempt.attemptId}`)} className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold inline-flex items-center gap-2" style={{ background: "var(--dashboard-primary)", color: "var(--dashboard-text-inverse)" }}>
              <Play className="w-4 h-4" weight="fill" aria-hidden="true" /> {pickText(lang, PRACTICE_COPY.workspace.resume)}
            </button>
          </div>
        )}
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
        <div className="min-w-0 space-y-4">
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
        </div>

        <aside className="space-y-4 xl:sticky xl:top-4">
          <section className="rounded-2xl border p-4" style={{ background: "var(--dashboard-primary-subtle)", borderColor: "var(--dashboard-primary)" }}>
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--dashboard-primary)", color: "var(--dashboard-text-inverse)" }}>
                <Lightning className="w-5 h-5" weight="fill" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--dashboard-primary)" }}>{pickText(lang, PRACTICE_COPY.workspace.recommended)}</p>
                <p className="text-sm font-bold mt-0.5" style={{ color: "var(--dashboard-text-primary)" }}>{pickText(lang, PRACTICE_COPY.workspace.recommendedAction)}</p>
                <p className="text-xs mt-1" style={{ color: "var(--dashboard-text-secondary)" }}>{pickText(lang, PRACTICE_COPY.workspace.recommendedHint)}</p>
                <button type="button" onClick={runRecommended} disabled={subjects.length === 0} className="mt-3 min-h-[44px] w-full rounded-xl px-3 text-sm font-bold disabled:opacity-50" style={{ background: "var(--dashboard-primary)", color: "var(--dashboard-text-inverse)" }}>
                  {pickText(lang, PRACTICE_COPY.workspace.recommendedAction)}
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border p-4" style={{ background: "var(--dashboard-surface)", borderColor: "var(--dashboard-border-muted)" }}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: "var(--dashboard-text-primary)" }}>
                <ClockCounterClockwise className="w-4 h-4 text-[var(--dashboard-primary)]" aria-hidden="true" />
                {pickText(lang, PRACTICE_COPY.workspace.presets)}
              </h2>
              <span className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>{presets.length}/8</span>
            </div>
            <div className="flex gap-2">
              <input value={presetName} onChange={(e)=>setPresetName(e.target.value)} placeholder={pickText(lang, PRACTICE_COPY.workspace.presetName)} className="min-h-[44px] w-full rounded-xl border px-3 text-sm" style={{ background: "var(--dashboard-input-bg)", borderColor: "var(--dashboard-input-border)", color: "var(--dashboard-text-primary)" }} />
              <button type="button" onClick={savePreset} className="min-h-[44px] rounded-xl px-3 text-xs font-bold border whitespace-nowrap" style={{ borderColor: "var(--dashboard-border-muted)", color: "var(--dashboard-text-primary)" }}>{pickText(lang, PRACTICE_COPY.workspace.savePreset)}</button>
            </div>
            {presets.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {presets.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2" style={{ borderColor: "var(--dashboard-border-muted)" }}>
                    <button type="button" onClick={() => loadPreset(p)} className="min-w-0 text-left flex-1">
                      <p className="text-xs font-semibold truncate" style={{ color: "var(--dashboard-text-primary)" }}>{p.name}</p>
                      <p className="text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>{p.config.mode} · {p.config.questionCount}Q</p>
                    </button>
                    <button type="button" onClick={() => removePreset(p.id)} className="min-h-[44px] min-w-[44px] rounded-lg text-xs" style={{ color: "var(--dashboard-danger)" }} aria-label={lang === "bn" ? "মুছুন" : "Remove"}>×</button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs" style={{ color: "var(--dashboard-text-muted)" }}>{lang === "bn" ? "আপনার পছন্দের সেটআপ সেভ করে রাখুন।" : "Save your preferred setup for one-click reuse."}</p>
            )}
          </section>

          <section className="rounded-2xl border p-4" style={{ background: "var(--dashboard-surface)", borderColor: "var(--dashboard-border-muted)" }}>
            <h2 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: "var(--dashboard-text-primary)" }}>
              <ArrowClockwise className="w-4 h-4 text-[var(--dashboard-primary)]" aria-hidden="true" />
              {pickText(lang, PRACTICE_COPY.workspace.recentSessions)}
            </h2>
            {recentHistory.length > 0 ? (
              <ul className="space-y-2">
                {recentHistory.map((h) => (
                  <li key={`${h.type}-${h.id}`} className="rounded-xl border px-3 py-2.5" style={{ borderColor: "var(--dashboard-border-muted)", background: "var(--dashboard-surface-muted)" }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate" style={{ color: "var(--dashboard-text-primary)" }}>{h.title}</p>
                        <p className="text-[11px] font-mono mt-0.5" style={{ color: "var(--dashboard-text-muted)" }}>{h.type} · {new Date(h.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US")}</p>
                      </div>
                      <span className="text-xs font-bold font-mono tabular-nums" style={{ color: h.percentage >= 60 ? "var(--dashboard-success)" : "var(--dashboard-warning)" }}>{Math.round(h.percentage)}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs" style={{ color: "var(--dashboard-text-muted)" }}>{pickText(lang, PRACTICE_COPY.workspace.noRecent)}</p>
            )}
          </section>

          <section className="rounded-2xl border p-4" style={{ background: "var(--dashboard-surface-muted)", borderColor: "var(--dashboard-border-muted)" }}>
            <p className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--dashboard-text-muted)" }}>{pickText(lang, PRACTICE_COPY.blueprint.readiness)}</p>
            <ul className="mt-2 space-y-1.5 text-xs" style={{ color: "var(--dashboard-text-secondary)" }}>
              <li className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-[var(--dashboard-success)]" aria-hidden="true" />{pickText(lang, PRACTICE_COPY.blueprint.trustVerified)}</li>
              <li className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-[var(--dashboard-success)]" aria-hidden="true" />{pickText(lang, PRACTICE_COPY.blueprint.trustAutosave)}</li>
              <li className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-[var(--dashboard-success)]" aria-hidden="true" />{pickText(lang, PRACTICE_COPY.blueprint.trustResume)}</li>
            </ul>
            <p className="mt-3 text-[11px] font-mono" style={{ color: "var(--dashboard-text-muted)" }}>{lang === "bn" ? `নির্বাচিত: ${formatNumberLocale(selectedLeafCount, "bn")}টি` : `Selected: ${selectedLeafCount}`}</p>
          </section>
        </aside>
      </div>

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
