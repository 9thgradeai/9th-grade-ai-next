"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Warning } from "@phosphor-icons/react";
import { api } from "@/lib/services/api";
import { useLanguageSafe } from "@/lib/lang-ctx";
import { useDashboardStore } from "@/lib/store-ctx/dashboard";
import { setExamFocusMode } from "@/lib/exam-focus";
import { LoadingShell } from "@/components/ui/LoadingShell";
import LiveExamRunner from "@/components/dashboard/practice/LiveExamRunner";
import PostExamReview from "@/components/dashboard/practice/PostExamReview";
import type {
  ActiveAttemptPayloadDTO,
  SubmittedAttemptPayloadDTO,
} from "~backend/services/exam-attempt";

export default function PracticeAttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = use(params);
  const router = useRouter();
  const { lang } = useLanguageSafe();
  const { setPracticeIntent } = useDashboardStore((s) => ({
    setPracticeIntent: s.setPracticeIntent,
  }));

  const [attemptState, setAttemptState] = useState<
    ActiveAttemptPayloadDTO | SubmittedAttemptPayloadDTO | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAttempt = useCallback(async () => {
    try {
      const data = await api.getExamAttempt(attemptId);
      setAttemptState(data);
      setExamFocusMode(data.status === "IN_PROGRESS");
    } catch (err) {
      setExamFocusMode(false);
      setError(
        err instanceof Error
          ? err.message
          : lang === "bn"
            ? "পরীক্ষার সেশন লোড করা যায়নি।"
            : "Could not load exam attempt.",
      );
    } finally {
      setLoading(false);
    }
  }, [attemptId, lang]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await api.getExamAttempt(attemptId);
        if (cancelled) return;
        setAttemptState(data);
        setExamFocusMode(data.status === "IN_PROGRESS");
      } catch (err) {
        if (cancelled) return;
        setExamFocusMode(false);
        setError(
          err instanceof Error
            ? err.message
            : lang === "bn"
              ? "পরীক্ষার সেশন লোড করা যায়নি।"
              : "Could not load exam attempt.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      setExamFocusMode(false);
    };
  }, [attemptId, lang]);

  if (loading) {
    return (
      <div className="min-h-[60dvh] flex items-center justify-center p-4">
        <LoadingShell
          title={lang === "bn" ? "পরীক্ষার সেশন লোড হচ্ছে…" : "Loading exam session…"}
          progressLabel="loading attempt"
          className="w-full max-w-md"
        />
      </div>
    );
  }

  if (error || !attemptState) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl border p-6 text-center space-y-4" style={{ background: "var(--dashboard-surface-solid)", borderColor: "var(--dashboard-border-muted)" }}>
        <Warning className="w-10 h-10 mx-auto text-[var(--dashboard-danger)]" aria-hidden="true" />
        <p className="text-sm font-medium" style={{ color: "var(--dashboard-text-primary)" }}>
          {error ?? (lang === "bn" ? "পরীক্ষা খুঁজে পাওয়া যায়নি।" : "Exam attempt not found.")}
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              void loadAttempt();
            }}
            className="min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold"
            style={{ borderColor: "var(--dashboard-border-strong)" }}
          >
            {lang === "bn" ? "আবার চেষ্টা করুন" : "Retry"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard/practice")}
            className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold"
            style={{
              background: "var(--dashboard-primary)",
              color: "var(--dashboard-text-inverse)",
            }}
          >
            {lang === "bn" ? "প্র্যাকটিসে ফিরুন" : "Back to Practice"}
          </button>
        </div>
      </div>
    );
  }

  if (attemptState.status === "IN_PROGRESS") {
    return (
      <LiveExamRunner
        attempt={attemptState}
        onSubmitted={(res) => {
          setAttemptState(res);
          setExamFocusMode(false);
        }}
        onExit={() => router.push("/dashboard/practice")}
      />
    );
  }

  return (
    <PostExamReview
      result={attemptState}
      onDrillWeakTopics={(weakSubjectName) => {
        setPracticeIntent({ mode: "quick", subject: weakSubjectName });
        router.push("/dashboard/practice");
      }}
      onNewExam={() => router.push("/dashboard/practice")}
    />
  );
}
