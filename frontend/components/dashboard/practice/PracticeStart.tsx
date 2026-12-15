"use client";

import { useState, useCallback } from "react";
import { useLanguage } from "@/lib/lang-ctx";
import { useNavigate } from "react-router-dom";

interface PracticeStartProps {
  onStart: (config: {
    subjectIds: number[];
    topicIds: number[];
    mode: "quick" | "custom" | "official";
    questionCount: number;
    durationSec: number;
    markingScheme: string;
    includeExplanations: boolean;
  }) => void;
}

export function PracticeStart({ onStart }: PracticeStartProps) {
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const handleStart = useCallback((
    subjectIds: number[],
    topicIds: number[],
    mode: "quick" | "custom" | "official",
    questionCount: number,
    durationSec: number,
    markingScheme: string,
  ) => {
    onStart({
      subjectIds,
      topicIds: [],
      mode,
      questionCount,
      durationSec,
      markingScheme,
      includeExplanations: mode !== "official",
    });
  });

  const baseButtonClass =
    "rounded-lg border py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]";

  const surfaceClass = "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]";
  const primaryClass = "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleStart([], [], "quick", 10, 300, "+1 / -0.25")}
          className={lang === "bn" ? surfaceClass + " py-3 text-center" : primaryClass + " py-3 text-center"}
        >
          {lang === "bn" ? "Quick Drill (10 প্রশ্ন)" : "Quick Drill (10 Questions)"}
        </button>
        <button
          type="button"
          onClick={() => handleStart([], [], "custom", 20, 600, "+1 / -0.5")}
          className={lang === "bn" ? surfaceClass + " py-3 text-center" : primaryClass + " py-3 text-center"}
        >
          {lang === "bn" ? "Custom Exam (20 প্রশ্ন)" : "Custom Exam (20 Questions)"}
        </button>
        <button
          type="button"
          onClick={() => handleStart([], [], "official", 100, 1200, "+1 / -0.5")}
          className={lang === "bn" ? surfaceClass + " py-3 text-center" : primaryClass + " py-3 text-center"}
        >
          {lang === "bn" ? "Official Mock (100 প্রশ্ন · 120m · -0.5)" : "Official Mock (100 Qs · 120m · -0.5)"}
        </button>
      </div>

      <div className="mt-4 p-3 rounded-lg bg-[var(--dashboard-surface)]">
        <p className="text-[12px] text-[var(--dashboard-text-secondary)] mb-2">
          {lang === "bn" ? "অনুমান marking scheme" : "Marking scheme"}
        </p>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => handleStart([], [], "quick", 10, 300, "+1 / -0.25")}
            className={lang === "bn" ? surfaceClass + " px-4 py-2 text-sm" : primaryClass + " px-4 py-2 text-sm"}
          >
            {lang === "bn" ? "+1 / -0.25" : "+1 / -0.25"}
          </button>
          <button
            type="button"
            onClick={() => handleStart([], [], "quick", 10, 300, "+1 / -0.5")}
            className={lang === "bn" ? surfaceClass + " px-4 py-2 text-sm" : primaryClass + " px-4 py-2 text-sm"}
          >
            {lang === "bn" ? "+1 / -0.5" : "+1 / -0.5"}
          </button>
        </div>
      </div>
    </div>
  );
}
