"use client";

import { useState, useEffect, useCallback } from "react";
import { t } from "@/lib/lang-ctx";
import { useLanguage } from "@/lib/lang-ctx";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { HierarchicalConfigurator } from "./HierarchicalConfigurator";
import { PracticeStart } from "./PracticeStart";
import { LiveExamRunner } from "./LiveExamRunner";
import { ExamQuestion } from "./ExamQuestionTypes";

interface PracticeTabProps {
  params: { tab?: string; mode?: string; attemptId?: string };
}

export function PracticeTab({ params }: PracticeTabProps) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  // State management
  const [mode, setMode] = useState<"configurator" | "exam" | "review">("configurator");
  const [selectedSubjects, setSelectedSubjects] = useState<Set<number>>(new Set());
  const [selectedTopics, setSelectedTopics] = useState<Set<number>>(new Set());
  const [selectedSubtopics, setSelectedSubtopics] = useState<Set<string>>(new Set());
  const [questionCount, setQuestionCount] = useState(10);
  const [durationSec, setDurationSec] = useState(600);
  const [markingScheme, setMarkingScheme] = useState("+1 / -0.25");
  const [filters, setFilters] = useState({
    weakOnly: false,
    unseenOnly: false,
    pyqOnly: false,
    difficulty: "All" as "All" | "Easy" | "Medium" | "Hard",
  });

  // Exam attempt state
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, string>>({});
  const [questionStatuses, setQuestionStatuses] = useState<Record<number, "not-visited" | "answered" | "marked">>({});
  const [markedForReview, setMarkedForReview] = useState<Set<number>>(new Set());

  // Load question bank data (simulated - in production would come from API)
  const [treeData, setTreeData] = useState<
    | {
        subjectId: number;
        subjectNameEn: string;
        subjectNameBn: string;
        topics: {
          topicId: number;
          topicNameEn: string;
          topicNameBn: string;
          subtopic: string;
          questionCount: number;
        }[];
      }[]
    | null
  >(null);

  // Load tree data on mount
  useEffect(() => {
    // In production, this would fetch from the question bank API
    // For now, use mock data structure
    const mockTree = [
      {
        subjectId: 1,
        subjectNameEn: "Bangla Language & Literature",
        subjectNameBn: "বাংলা ভাষা ও সাহিত্য",
        topics: [
          {
            topicId: 1,
            topicNameEn: "Poetry",
            topicNameBn: "পদ্য",
            subtopic: "",
            questionCount: 45,
          },
          {
            topicId: 2,
            topicNameEn: "Prose",
            topicNameBn: "গদ্য",
            subtopic: "",
            questionCount: 38,
          },
        ],
      },
      {
        subjectId: 2,
        subjectNameEn: "English Language & Literature",
        subjectNameEn: "English Language & Literature",
        subjectNameBn: "ইংরেজি ভাষা ও সাহিত্য",
        topics: [
          {
            topicId: 3,
            topicNameEn: "Grammar",
            topicNameBn: "ব্যানামিক্স",
            subtopic: "",
            questionCount: 52,
          },
          {
            topicId: 4,
            topicNameEn: "Composition",
            topicNameBn: "রচনা",
            subtopic: "",
            questionCount: 31,
          },
        ],
      },
    ];
    setTreeData(mockTree);
  }, []);

  // Start exam handler
  const handleStartExam = useCallback(async ({
    subjectIds,
    topicIds,
    mode,
    questionCount,
    durationSec,
    markingScheme,
  }: {
    subjectIds: number[];
    topicIds: number[];
    mode: "quick" | "custom" | "official";
    questionCount: number;
    durationSec: number;
    markingScheme: "+1 / -0.25" | "+1 / -0.5";
  }) => {
    // Generate UUID for attempt ID
    const attemptId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setAttemptId(attemptId);

    // In production, fetch questions from API based on filters
    // For now, use mock questions
    const mockQuestions: ExamQuestion[] = [
      {
        id: 1,
        question: "If 2x + 5 = 15, what is x?",
        options: ["2", "3", "5", "7"],
        correctAnswer: "5",
        explanation: "Solving: 2x + 5 = 15 → 2x = 10 → x = 5",
        subject: "Mathematics",
        topic: "Algebra",
        subtopic: "",
        difficulty: "EASY",
      },
      {
        id: 2,
        question: "Who is the current Prime Minister of Bangladesh?",
        options: ["Sheikh Hasina", "Khaleda Zia", "Mujibur Rahman", "Abdul Hamid"],
        correctAnswer: "Sheikh Hasina",
        explanation: "Sheikh Hasina has been the Prime Minister of Bangladesh since 2009",
        subject: "General Knowledge",
        topic: "Politics",
        subtopic: "",
        difficulty: "EASY",
      },
      // ... more mock questions
    ];

    setExamQuestions(mockQuestions.slice(0, questionCount));
    setCurrentQuestionIdx(0);
    setSelectedOptions({});
    setQuestionStatuses({});
    setMarkedForReview(new Set());

    // Navigate to exam view
    navigate(`/dashboard/practice/${attemptId}`, {
      state: { mode, fromConfigurator: true },
    });
  }, []);

  // Submit answer handler
  const handleSubmit = useCallback(async (answers: Record<number, string>) => {
    // In production, call API to submit exam attempt
    // For now, just navigate to review
    setMode("review");
  }, []);

  // Navigate back handler
  const handleNavigateBack = useCallback(() => {
    const previousMode = mode === "exam" ? "configurator" : "home";
    navigate(`/dashboard/${previousMode}`);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-[var(--dashboard-background)]">
      {/* Header with language toggle and mode selector */}
      <header className="border-b border-[var(--dashboard-border-muted)] bg-[var(--dashboard-surface)]/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-[18px] font-semibold text-[var(--dashboard-text-primary)]">
              {lang === "bn" ? "প্র্যাকটিস" : "Practice"}
            </h1>
            <button
              type="button"
              onClick={() => navigate("/dashboard/home")}
              className="rounded-lg border p-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] hover:bg-[var(--dashboard-surface-hover)]"
              aria-label={lang === "bn" ? "হোম পাতা" : "Home"}
            >
              ← 
            </button>
          </div>

          {/* Mode selector */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("configurator")}
              className={`
                rounded-lg border px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-[var(--dashboard-focus-ring)] ${
                  mode === "configurator"
                    ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                    : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"
                }`}
              aria-pressed={mode === "configurator"}
              aria-label={lang === "bn" ? "কনফিগারেটর" : "Configurator"}
            >
              {lang === "bn" ? "কনফিগারেটর" : "Configurator"}
            </button>
            <button
              type="button"
              onClick={() => setMode("exam")}
              className={`
                rounded-lg border px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-[var(--dashboard-focus-ring)] ${
                  mode === "exam"
                    ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                    : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"
                }`}
              aria-pressed={mode === "exam"}
              aria-label={lang === "bn" ? "লাইভ exam" : "Live Exam"}
            >
              {lang === "bn" ? "লাইভ exam" : "Live Exam"}
            </button>
            <button
              type="button"
              onClick={() => setMode("review")}
              className={`
                rounded-lg border px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-[var(--dashboard-focus-ring)] ${
                  mode === "review"
                    ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                    : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"
                }`}
              aria-pressed={mode === "review"}
              aria-label={lang === "bn" ? "বিকল্পনাকরণ" : "Review"}
            >
              {lang === "bn" ? "বিকল্পনাকরণ" : "Review"}
            </button>
          </div>
        </div>
      </header>

      {/* Main content area */}
      <main className="max-w-7xl mx-auto p-4">
        {mode === "configurator" && (
          <div className="space-y-4">
            {/* Hierarchical Configurator */}
            {treeData && (
              <HierarchicalConfigurator
                tree={treeData}
                selected={{
                  ...Object.fromEntries(selectedSubjects.map((s) => [s.toString(), 1])),
                  ...Object.fromEntries(selectedTopics.map((t) => [t.toString(), 1])),
                  ...Object.fromEntries(selectedSubtopics.map((s) => [s.toString(), 1])),
                }}
                questionCounts={/* would come from API */}
                userAccuracy={/* would come from API */}
                filters={filters}
                onFilterChange={setFilters}
                onSubjectChange={(id, state) => setSelectedSubjects(new Set([...selectedSubjects].has(Number(id)) ? new Set([...selectedSubjects].filter((x) => x !== Number(id))) : new Set([Number(id)])))}
                onTopicChange={(id, state) => setSelectedTopics(new Set([...selectedTopics].has(Number(id)) ? new Set([...selectedTopics].filter((x) => x !== Number(id))) : new Set([Number(id)])))}
              />
            )}

            {/* Practice Start Form */}
            <PracticeStart onStart={handleStartExam} />
          </div>
        )}

        {mode === "exam" && attemptId && (
          <LiveExamRunner
            attemptId={attemptId}
            questions={examQuestions}
            durationSec={durationSec}
            onSubmit={handleSubmit}
            onNavigateBack={handleNavigateBack}
          />
        )}

        {mode === "review" && attemptId && (
          <div className="p-4 bg-[var(--dashboard-surface)] rounded-2xl min-h-screen">
            <h2 className="text-[16px] font-semibold mb-4">
              {lang === "bn" ? "Exam Review" : "Exam Review"}
            </h2>
            <p className="text-[12px] text-[var(--dashboard-text-secondary)] mb-4">
              {lang === "bn"
                ? "Exam submission functionality would be available here"
                : "Exam review and diagnostic loop"}
            </p>
            <button
              type="button"
              onClick={() => setMode("configurator")}
              className="mt-4 rounded-lg border px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
            >
              {lang === "bn" ? " নতুন exam শুরু করুন" : "Start New Exam"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
