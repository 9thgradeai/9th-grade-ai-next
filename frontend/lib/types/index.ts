// Shared types for 9Th-Grade AI
// Client-facing types + server-side DTOs
/* eslint-disable @typescript-eslint/no-namespace */

// ── Common utility types ────────────────────────────────────

export type ApiResponse<T> = {
  data?: T;
  error?: { message: string; code: string };
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type QueryParams = Record<string, string | number | boolean | undefined>;

export type ExamEcosystemCode = "BCS" | "BANGLADESH_BANK";

// ── Client types (Client.Auth, Client.Content, etc.) ────────

export namespace Client {
  export type User = {
    id: string;
    name: string;
    email: string;
    handle: string;
    role?: "student" | "admin";
    createdAt?: string;
    authProvider?: "password" | "google" | "both";
    emailVerified: boolean;
    onboarded?: boolean;
    examTarget?: string;
    examDate?: string;
    prepLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    studyHoursPerDay?: number;
    goal?: string;
  };

  export type TutorMessage = {
    id: string;
    role: "user" | "ai";
    text: string;
    timestamp: number;
  };

  export type FlashNews = {
    id: string;
    tag: string;
    title: {
      bn: string;
      en?: string;
    };
    text: string;
    time: string;
    full?: string;
    date?: string;
    readTime?: number;
    category?: {
      bn: string;
      en?: string;
    };
    sourceUrl?: string;
    verified?: boolean;
  };

  export type SubjectCard = {
    id: string;
    name: {
      bn: string;
      en: string;
    };
    icon: string;
    bg: string;
    color: string;
  };

  export type PresetPrompt = {
    id: string;
    label: {
      bn: string;
      en: string;
    };
  };

  export type Flashcard = {
    id: string;
    subject: string;
    question: string;
    answer: string;
    hint?: string;
    difficulty: "easy" | "medium" | "hard";
    nextReview: number;
    interval: number;
    easeFactor: number;
    repetitions: number;
  };

  export type StudyTask = {
    id: string;
    title: string;
    subject: string;
    duration: number;
    completed: boolean;
    priority: "high" | "medium" | "low";
    description: string;
  };

  export type StudyPlanDay = {
    day: string;
    date: string;
    tasks: StudyTask[];
    totalMinutes: number;
    focusAreas: string[];
  };

  export type MockQuestion = {
    id: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    subject: string;
    topic: string;
  };

  export type MockTest = {
    id: string;
    title: string;
    subject: string;
    totalQuestions: number;
    duration: number;
    questions: MockQuestion[];
    currentQuestion: number;
    answers: Record<number, string>;
    timeRemaining: number;
    isActive: boolean;
    isCompleted: boolean;
    score: number;
  };

  export type DailyQuiz = {
    id: string;
    title?: string;
    date: string;
    questions: MockQuestion[];
    completed: boolean;
    score: number;
    claimed: boolean;
  };

  export type Badge = {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlocked: boolean;
    unlockedAt?: string;
    rarity: "common" | "rare" | "epic" | "legendary";
  };

  export type LeaderboardEntry = {
    rank: number;
    name: string;
    points: number;
    streak: number;
    avatar?: string;
  };

  export type SolverInput = {
    type: "text" | "image";
    content: string;
    subject?: string;
  };

  // ── AI domain (conversations, solver, assistant) ──────────
  export type AIConversationKind = "TUTOR" | "ASSISTANT" | "SOLVER" | "COACH";

  export type AIConversationSummary = {
    id: string;
    kind: AIConversationKind;
    title: string;
    pinned: boolean;
    subjectId: number | null;
    topicId: number | null;
    topicPath: string;
    messageCount: number;
    createdAt: string;
    updatedAt: string;
  };

  export type AIMessageDto = {
    id: string;
    conversationId: string;
    role: "USER" | "ASSISTANT" | "SYSTEM";
    status: "COMPLETE" | "STREAMING" | "FAILED";
    content: string;
    intent: string | null;
    provider: string | null;
    model: string | null;
    errorCode: string | null;
    createdAt: string;
    metadata: Record<string, unknown> | null;
  };

  export type SolverResultDto = {
    solution: string;
    steps: string[];
    explanation?: string;
    relatedConcept?: string;
    misconception?: string;
    source: string;
    model?: string;
    conversationId?: string;
  };

  export type AIExplanationDto = {
    correctAnswerExplanation: string;
    whyOthersWrong: { option: string; reason: string }[];
    keyDefinitions?: string[];
    relatedConcepts?: string;
    examTip?: string;
    source: string;
    model?: string;
  };

  export type SuggestedActionDto = {
    id: string;
    labelBn: string;
    labelEn: string;
    action: string;
  };

  export type AssistantResultDto = {
    reply: string;
    suggestedActions: SuggestedActionDto[];
    source: string;
    conversationId: string;
  };

  export type EvaluationResultDto = {
    score: number;
    verdict: "correct" | "partial" | "incorrect";
    strengths: string[];
    gaps: string[];
    modelAnswer: string;
    improvementTips: string[];
    source: string;
    model?: string;
    conversationId?: string;
  };

  export type GeneratedMockOption = { id: string; text: string };
  export type GeneratedMockQuestion = {
    id: string;
    question: string;
    options: GeneratedMockOption[];
    answer: string;
    explanation: string;
    topic: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
  };
  export type GeneratedMockTest = {
    title: string;
    questions: GeneratedMockQuestion[];
    source: string;
    model?: string;
  };
  export type AdvisorPlanDto = {
    summary: string;
    recommendedExam: string;
    focusAreas: string[];
    timelineWeeks: number;
    weeklyPlan: { week: number; focus: string; tasks: string[] }[];
    tips: string[];
    source: string;
    model?: string;
  };
  export type StudentModelTopicDto = { topic: string; detail: string; confidence: number };
  export type StudentModelDto = {
    examGoal?: string;
    preferredLanguage?: string;
    weakTopics: StudentModelTopicDto[];
    strongTopics: { topic: string; detail: string }[];
    totalAiQuestions: number;
    evaluatedCount: number;
    usageByTask: { task: string; count: number }[];
    lastActive?: string;
  };
  export type UsageSummaryDto = {
    totalCalls: number;
    totalCostUsd: number;
    successRate: number;
    avgLatencyMs: number;
    byProvider: { provider: string; calls: number; costUsd: number }[];
    byDay: { date: string; calls: number; costUsd: number }[];
  };
  export type AIOpeningInsightDto = {
    id: string;
    type: string;
    text: string;
    priority: "high" | "medium" | "low";
  };
  export type AIOpeningPromptDto = {
    id: string;
    labelBn: string;
    prompt: string;
  };
  export type AIOpeningDto = {
    greeting: string;
    hasHistory: boolean;
    summary: string[];
    insights: AIOpeningInsightDto[];
    suggestedPrompts: AIOpeningPromptDto[];
  };

  export type ChatTurn = {
    role: "user" | "assistant";
    content: string;
  };

  // ── AI study coach (tool-using agent) ─────────────
  export type AgentActionType =
    | "practice"
    | "revision"
    | "mock_exam"
    | "open_tab"
    | "open_question"
    | "open_wrong_answers"
    | "open_study_plan"
    | "refresh";

  export type AgentActionDto = {
    type: AgentActionType;
    label: string;
    params?: Record<string, unknown>;
  };

  export type AgentBlockDto =
    | { type: "text"; text: string }
    | {
        type: "study_recommendation";
        title: string;
        reason: string;
        subject?: string;
        topic?: string;
        actions: AgentActionDto[];
      }
    | {
        type: "weakness";
        subject: string;
        topic: string;
        accuracy: number;
        attempts: number;
        wrongCount: number;
        advice: string;
        actions: AgentActionDto[];
      }
    | {
        type: "practice_action";
        label: string;
        questionCount?: number;
        actions?: AgentActionDto[];
      }
    | {
        type: "revision_action";
        label: string;
        actions?: AgentActionDto[];
      }
    | {
        type: "exam_action";
        label: string;
        actions?: AgentActionDto[];
      }
    | {
        type: "progress";
        accuracy: number;
        streak: number;
        questionsAnswered: number;
        actions?: AgentActionDto[];
      };

  export type AgentActivityStepDto = {
    name: string;
    label: string;
    ok?: boolean;
  };

  export type AgentTurnResultDto = {
    conversationId: string;
    runId: string;
    provider: string;
    model: string;
    steps: number;
    latencyMs?: number;
    text: string;
    blocks: AgentBlockDto[];
    source: string;
  };

  export type Notification = {
    id: string;
    title: string;
    message: string;
    type: "info" | "success" | "warning" | "reminder";
    timestamp: number;
    read: boolean;
  };
}

// ── Adaptive Exam V2 DTOs ──────────────────────────────────
// Candidate-safe mirror of backend/services/adaptive-exam/contracts.ts.
// Nothing here can express a correct answer in a paper or a submission.

export namespace AdaptiveExam {
  export type Family = "BCS" | "BANK" | "OTHERS";
  export type DifficultyBand = "EASY" | "MEDIUM" | "HARD";
  export type OptionKey = "A" | "B" | "C" | "D";
  export type LanguageCode = "bn" | "en";
  export type QuestionSourceType =
    | "PYQ"
    | "PYQ_DERIVED"
    | "ORIGINAL"
    | "CURRENT_AFFAIRS"
    | "DIAGNOSTIC";
  export type BlueprintMode =
    | "HISTORICAL_PATTERN"
    | "BALANCED"
    | "HIGH_YIELD"
    | "ADAPTIVE"
    | "WEAKNESS_FOCUSED"
    | "FULL_EXAM_SIMULATION";
  export type PublicationStatus = "DRAFT" | "UPCOMING" | "PUBLISHED" | "ARCHIVED";

  export type CatalogNode = {
    id: string;
    code: string;
    nameBn: string;
    nameEn: string;
    active: boolean;
  };

  export type ExamCatalog = {
    families: Family[];
    organizations: Array<CatalogNode & { family: Family }>;
    posts: Array<CatalogNode & { organizationId: string }>;
    types: Array<CatalogNode & { postId: string; profileId?: string }>;
  };

  export type ProfileSummary = {
    id: string;
    version: number;
    family: Family;
    organization: string;
    recruitmentPost: string;
    stage: string;
    labelBn: string;
    labelEn: string;
    totalQuestions: number;
    totalMarks: number;
    durationMin: number;
    verificationStatus: "draft" | "reviewed" | "approved" | "rejected";
    provisional: boolean;
    historicalDataEligible: boolean;
    subjects: Array<{
      subjectId: string;
      nameBn: string;
      nameEn: string;
      count: number;
      language: LanguageCode;
    }>;
  };

  export type Blueprint = {
    id: string;
    version: number;
    hash: string;
    profileId: string;
    profileVersion: number;
    family: Family;
    mode: BlueprintMode;
    totalQuestionCount: number;
    totalMarks: number;
    durationSec: number;
    allocations: Array<{
      subjectId: string;
      count: number;
      difficulty: Record<DifficultyBand, number>;
      sources: Record<QuestionSourceType, number>;
      language: LanguageCode;
    }>;
    difficultyAllocation: Record<DifficultyBand, number>;
    sourceAllocation: Record<QuestionSourceType, number>;
    duplicateExclusions: string[];
    dataSufficiency: {
      sufficient: boolean;
      reasons: string[];
      coverage: { historicalYears: number; verifiedShare: number; topicCoverage: number };
    };
    warnings: string[];
    status: "draft" | "committed" | "superseded";
  };

  export type PreparedExam = {
    blueprint: Blueprint;
    estimatedHistoricalCount: number;
    estimatedGeneratedCount: number;
    warnings: string[];
  };

  export type CandidateQuestion = {
    position: number;
    questionId?: string;
    sourceType: QuestionSourceType;
    subjectId: string;
    subjectName: string;
    topicPath: string;
    subtopicPath?: string;
    language: LanguageCode;
    difficulty: DifficultyBand;
    questionText: string;
    options: Record<OptionKey, string>;
    marks: number;
  };

  export type Paper = {
    id: string;
    version: number;
    blueprintId: string;
    blueprintHash: string;
    createdAt: string;
    questions: CandidateQuestion[];
    contentHash: string;
  };

  export type GenerationJob = {
    id: string;
    userId: string;
    blueprintId: string;
    status: "QUEUED" | "RUNNING" | "PARTIAL" | "FAILED" | "COMPLETED";
    stage: string;
    progress: number;
    total: number;
    paperId?: string;
    attempts: number;
    error?: Record<string, unknown>;
    telemetry?: {
      providers: string[];
      models: string[];
      promptVersions: string[];
      mock: boolean;
      batches: number;
      questions: number;
      inputTokens: number;
      outputTokens: number;
      costUsd: number;
      durationMs: number;
    };
  };

  export type Session = {
    attemptId: string;
    paperId: string;
    blueprintId: string;
    profileId: string;
    profileVersion: number;
    status: "IN_PROGRESS" | "SUBMITTING" | "COMPLETED" | "EXPIRED";
    startsAt: string;
    expiresAt: string;
    submittedAt?: string;
    answers: Record<number, OptionKey>;
    flags: number[];
    version: number;
    idempotencyKey: string;
  };

  export type PerformanceSlice = {
    subjectId?: string;
    topicPath?: string;
    attempted: number;
    correct: number;
    wrong: number;
    unanswered: number;
    accuracy: number;
  };

  export type Score = {
    attemptId: string;
    paperId: string;
    correct: number;
    incorrect: number;
    unanswered: number;
    total: number;
    obtainedMarks: number;
    maxMarks: number;
    accuracy: number;
    percentage: number;
    subjectPerformance: PerformanceSlice[];
    topicPerformance: PerformanceSlice[];
    timeMetrics: { elapsedSec: number; avgSecPerQuestion?: number };
  };

  export type Report = {
    attemptId: string;
    score: Score;
    revisionPriorities: Array<{
      subjectId: string;
      topicPath: string;
      priority: number;
      reason: string;
      confidence: number;
    }>;
    limitations: string[];
    generatedAt: string;
  };

  export type AnswerKey = {
    paperId: string;
    entries: Array<{ position: number; correctOption: OptionKey; explanation: string }>;
    createdAt: string;
  };

  export type Publication = {
    id: string;
    paperId: string;
    status: PublicationStatus;
    titleBn: string;
    titleEn: string;
    availableFrom?: string;
    availableTo?: string;
    createdAt: string;
  };

  export type LibraryEntry = Publication & {
    paper?: Paper;
  };

  // Short adaptive practice — candidate-safe stream (no answer key).
  export type PracticeQuestion = {
    type?: "question";
    position: number;
    questionId: string;
    question: string;
    options: Record<OptionKey, string>;
    difficulty: DifficultyBand;
    topicArea: string;
    provider: string;
    model: string;
    mock: boolean;
  };

  export type PracticeMeta = {
    type?: "meta";
    practiceSetId: string;
    profileId: string;
    family: Family;
    subjectId: string;
    topicArea: string;
    difficulty: DifficultyBand;
    adaptationReason: string;
    provider: string;
    model: string;
    mock: boolean;
    count: number;
    promptVersion: string;
    usage: {
      inputTokens: number;
      outputTokens: number;
      costUsd: number;
      durationMs: number;
    };
  };

  export type PracticeReview = {
    position: number;
    selected?: OptionKey;
    correctOption: OptionKey;
    explanation: string;
    method: string;
  };

  export type PracticeResult = {
    practiceSetId: string;
    correct: number;
    total: number;
    percentage: number;
    nextDifficulty: DifficultyBand;
    reviews: PracticeReview[];
  };
}

// ── Server-side DTOs ────────────────────────────────────────

export namespace Server {
  export type SubjectDTO = {
    id: number;
    nameBn: string;
    nameEn: string;
    icon: string;
    color: string;
    bg: string;
    sortOrder: number;
  };

  export type TopicDTO = {
    id: number;
    subjectId: number;
    parentId: number | null;
    name: string;
    slug: string;
    path: string;
    depth: number;
    sortOrder: number;
    questionCount: number;
  };

  export type QuestionDTO = {
    id: number;
    subjectId: number;
    subject: string;
    topic: string;
    subtopic: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    year: number | null;
    sourceExam: string;
    bcsTerm: string | null;
    /** Answering format — every legacy row is SINGLE_CHOICE. */
    questionType: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "STATEMENT_COMBINATION" | "SCENARIO_BASED";
    /** Authoritative correct set iff non-empty; else [correctAnswer]. */
    correctAnswers: string[];
    /** I/II/III stems for STATEMENT_COMBINATION. */
    statements: string[];
    /** [{ kind: "image", url, alt }] — URLs only. */
    media: { kind: string; url: string; alt?: string }[];
    /** Exam-library linkage (absent for generic subject-wise questions). */
    paperId?: number | null;
    examId?: number | null;
    questionNumber?: number | null;
    /** True when the text is authoritative book Unicode and was emitted
     *  byte-identical (no LaTeX normalisation) — see ADR-036. */
    rawMath?: boolean;
  };

  /** Exam-library hierarchy: ExamCategory "BCS" → Exam "BCS Preliminary" → papers. */
  export type ExamPaperDTO = {
    id: number;
    slug: string;
    titleBn: string;
    titleEn: string;
    bcsTerm: number | null;
    termLabel: string | null;
    year: number | null;
    heldOn: string | null;
    durationMin: number | null;
    totalQuestions: number | null;
    availableQuestions: number;
    provenance: "OFFICIAL" | "CURATED" | "UNKNOWN";
    verified: boolean;
  };

  export type ExamDTO = {
    id: number;
    slug: string;
    nameBn: string;
    nameEn: string;
    type: "PRELIMINARY" | "WRITTEN" | "VIVA" | "OTHER";
    durationMin: number | null;
    totalQuestions: number | null;
    year: number | null;
    heldOn: string | null;
    verified: boolean;
    sortOrder: number;
    papers: ExamPaperDTO[];
  };

  export type ExamEcosystemDTO = {
    id: number;
    code: ExamEcosystemCode;
    slug: string;
    name: string;
    nameBn: string;
    description: string;
    descriptionBn: string;
    isActive: boolean;
    sortOrder: number;
  };

  export type ExamCategoryDTO = {
    id: number;
    ecosystemId: number;
    slug: string;
    nameBn: string;
    nameEn: string;
    icon: string;
    color: string;
    bg: string;
    sortOrder: number;
    exams: ExamDTO[];
  };

  export type QuestionBankCategoryDTO = {
    id: number;
    label: string;
    count: number;
  };

  /** Distinct PYQ facet values for one subject (server-aggregated, not a
   *  limited question page — 5k+ rows make client-side derivation unsound). */
  export type QuestionBankFacetsDTO = {
    years: number[];
    terms: string[];
    sources: string[];
  };

  export type ExamArchiveDTO = {
    id: number;
    name: string;
    icon: string;
    count: number;
    yearRange: string;
    status: string;
    accent: string;
  };

  export type FlashcardDTO = {
    id: number;
    subjectName: string;
    question: string;
    answer: string;
    hint: string;
    difficulty: "easy" | "medium" | "hard";
    /** Which exam tracks this card serves, e.g. ["BCS","Bank"]. */
    examRelevance?: string[] | null;
    /** Present only for authenticated callers with prior review history. */
    srs?: {
      nextReview: string;
      intervalDays: number;
      easeFactor: number;
      repetitions: number;
      lapses: number;
      lastRating?: number; // 0=again 1=hard 2=good 3=easy
    };
  };

  export type StudyTaskDTO = {
    id: number;
    dayId: number;
    day: string;
    date: string;
    title: string;
    subject: string;
    duration: number;
    priority: "high" | "medium" | "low";
    description: string;
    completed: boolean;
  };

  export type DailyQuizDTO = {
    id: number;
    title?: string;
    date: string;
    completed: boolean;
    score: number;
    claimed: boolean;
    questions: {
      id: number;
      subject: string;
      topic: string;
      question: string;
      options: string[];
      correctAnswer: string;
      explanation: string;
    }[];
  };

  export type WeakTopicDTO = {
    subject: string;
    topic: string;
    attempted: number;
    correct: number;
    score: number;
  };

  export type LeaderboardEntryDTO = {
    rank: number;
    name: string;
    points: number;
    streak: number;
  };

  export type DailyQuizHistoryItemDTO = {
    quizId: number;
    date: string;
    score: number;
    correct: number;
    total: number;
    completedAt: string;
  };

  export type MockTestDTO = {
    id: number;
    title: string;
    subject: string;
    totalQuestions: number;
    duration: number;
    questions: QuestionDTO[];
  };

  export type FlashNewsDTO = {
    id: number;
    tag: string;
    titleBn: string;
    titleEn: string;
    text: string;
    full: string;
    date: string;
    readTime: number;
    categoryBn: string;
    categoryEn: string;
    sourceUrl?: string;
    verified?: boolean;
  };

  export type BadgeDTO = {
    id: number;
    name: string;
    description: string;
    icon: string;
    rarity: string;
    unlocked: boolean;
  };

  export type NotificationDTO = {
    id: number;
    title: string;
    message: string;
    type: string;
    timestamp: string;
    read: boolean;
    sourceKey?: string;
  };

  export type OfflinePackDTO = {
    id: number;
    name: string;
    size: string;
    downloaded: boolean;
    subject: string;
  };

  export type DocumentDTO = {
    id: number;
    title: string;
    category: string;
    type: string;
    url: string;
    description: string;
    year: string;
  };

  export type UserProgressDTO = {
    points: number;
    streak: number;
    accuracy: number;
    questionsAnswered: number;
    flashcardsReviewed: number;
    aiQuestionsAsked: number;
    examsAttempted: number;
    rank: number;
  };

  export type ExamScheduleDTO = {
    id: number;
    titleBn: string;
    titleEn: string;
    type: string;
    date: string;
    year: string;
    circularNo: string;
    note: string;
    sourceUrl?: string;
    verified?: boolean;
  };

  // ── Exam History (previous attempts + upcoming) ─────────────
  export type ExamHistoryItemDTO = {
    id: number;
    attemptId: string;
    title: string;
    type: "mock" | "custom" | "daily" | "exam";
    score: number;
    correct: number;
    total: number;
    durationSec: number;
    percentage: number;
    finalScore: number;
    createdAt: string;
    subject?: string;
    examId?: number;
    paperId?: number;
  };

  export type UpcomingExamDTO = {
    id: number;
    titleBn: string;
    titleEn: string;
    type: string;
    date: string;
    year: string;
    circularNo: string;
    note: string;
    sourceUrl?: string;
    verified: boolean;
    daysUntil: number;
  };

  export type ExamHistoryDTO = {
    past: ExamHistoryItemDTO[];
    upcoming: UpcomingExamDTO[];
  };

  // ── Real Exam (Offline PDF) ────────────────────────────────
  export type RealExamExportOptions = {
    includeAnswers: boolean;
    includeExplanations: boolean;
    shuffleQuestions: boolean;
    questionsPerPage?: number;
  };

  export type RealExamQuestionDTO = {
    id: number;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    subject: string;
    topic: string;
    subtopic: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    year?: number | null;
    sourceExam?: string;
    questionNumber?: number | null;
  };

  export type RealExamConfigDTO = {
    subjectId: number;
    paths: string[];
    questionCount: number;
    durationMin: number;
    exportOptions: RealExamExportOptions;
  };

  export type MockTestResultDTO = {
    id: number;
    mockTestId: number | null;
    title: string;
    score: number;
    correct: number;
    total: number;
    durationSec: number;
    createdAt: string;
  };

  // ── Custom exam engine (BCS-style) ─────────────────────────
  // The selection tree mirrors the recursive Topic taxonomy: every node carries
  // an aggregated question count and children, so the dashboard can render the
  // full subject → group → subtopic → … hierarchy at any depth.
  export type ExamSelectionNodeDTO = {
    id: number;
    name: string;
    path: string; // relative path from subject root, e.g. "০২_নিরাপ্তা_ও_ক্ষমতা/আন্তর্জাতিক_নিরাপ্তা"
    depth: number; // 1 = top-level group under the subject
    questionCount: number; // aggregated over the whole subtree
    children: ExamSelectionNodeDTO[];
  };

  export type ExamSubjectDTO = {
    id: number;
    nameBn: string;
    nameEn: string;
    icon: string;
    color: string;
    bg: string;
    questionCount: number;
    nodes: ExamSelectionNodeDTO[];
  };

  export type ExamSelectionRequest = {
    subjects: {
      subjectId: number;
      paths: string[]; // selected node paths; empty = whole subject
      count?: number; // per-subject question count; when provided for every selected subject, questionCount becomes the sum
    }[];
    questionCount: number;
    durationSec: number;
    shuffleQuestions?: boolean;
    seed?: number;
    /** Optional difficulty band for the built exam (P-U1/P11). Absent = mixed pool. */
    difficulty?: string;
  };

  export type ExamQuestionDTO = {
    id: number;
    subject: string;
    subjectId: number;
    topic: string;
    subtopic: string;
    question: string;
    options: string[];
    difficulty: "EASY" | "MEDIUM" | "HARD";
    sourceExam: string;
    year: number | null;
    /**
     * Present only on practice-drill exam builders (e.g. the mistake exam),
     * which are studied rather than graded — so the drill can grade and reveal
     * the correct answer. Graded exam builds keep these absent by design.
     */
    correctAnswer?: string;
    explanation?: string;
    /**
     * Multi-type answering (drill builders only, same absence rule as above).
     * correctAnswers is authoritative iff non-empty.
     */
    questionType?: QuestionDTO["questionType"];
    correctAnswers?: string[];
    statements?: string[];
    media?: QuestionDTO["media"];
  };

  export type ExamBuildResultDTO = {
    examId: string;
    questions: ExamQuestionDTO[];
    totalQuestions: number;
    requested: number;
    available: number;
    shortfall: number;
    durationSec: number;
    config: ExamSelectionRequest;
  };

  export type ExamSummaryDTO = {
    total: number;
    attempted: number;
    correct: number;
    wrong: number;
    unanswered: number;
    positiveMarks: number;
    negativeMarks: number;
    finalScore: number;
    accuracy: number;
    percentage: number;
    pointsEarned: number;
  };

  export type ExamReviewDTO = {
    questionId: number;
    subject: string;
    topic: string;
    subtopic: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    userAnswer: string;
    status: "correct" | "wrong" | "unanswered";
    marks: number;
    /** Mistake/mastery feedback for this attempt (present during mistake practice). */
    masteryStatus?: MasteryStatus | null;
    justMastered?: boolean;
  };

  export type ExamResultDTO = {
    summary: ExamSummaryDTO;
    review: ExamReviewDTO[];
    attemptId: string;
    /** "submitted" on success, "resumed" when an earlier SUBMITTED row was returned. */
    outcome: "submitted" | "resumed";
    submittedAt: string;
  };

  export type DashboardStatsDTO = {
    points: number;
    exams: number;
    rank: number;
    streak: number;
    questionsAnswered: number;
    accuracy: number;
    completion: number;
    flashcardsReviewed: number;
    aiQuestionsAsked: number;
    activity: { date: string; answered: number; correct: number }[];
  };

  // ── Mistake / Mastery system ─────────────────────────────
  export type MasteryStatus = "NEW" | "STRUGGLING" | "REVIEWING" | "IMPROVING" | "MASTERED";

  /** Server-validated error classification for a wrong answer (Phase 2). */
  export type MistakeErrorType =
    | "CONCEPTUAL_GAP"
    | "CARELESS_MISTAKE"
    | "MEMORY_FAILURE"
    | "MISREADING"
    | "CALCULATION_ERROR"
    | "CONFUSION"
    | "GUESSING"
    | "TIME_PRESSURE"
    | "UNKNOWN";

  export type MistakeItemDTO = {
    id: number;
    questionId: number;
    totalAttempts: number;
    correctAttempts: number;
    incorrectAttempts: number;
    consecutiveCorrect: number;
    mistakeCount: number;
    masteryScore: number;
    masteryStatus: MasteryStatus;
    isMistake: boolean;
    firstIncorrectAt: string | null;
    lastIncorrectAt: string | null;
    lastCorrectAt: string | null;
    lastReviewedAt: string | null;
    reviewCount: number;
    lastSubject: string;
    lastTopic: string;
    latestErrorType: MistakeErrorType | null;
    question: QuestionDTO;
  };

  export type MistakeStatsDTO = {
    totalMistakes: number;
    unmastered: number;
    struggling: number;
    reviewing: number;
    improving: number;
    mastered: number;
    accuracy: number;
    totalAttempts: number;
    totalCorrect: number;
  };

  export type SubjectMistakeCountDTO = {
    subject: string;
    count: number;
    unmastered: number;
  };

  export type MistakeExamConfigDTO = {
    subject?: string;
    topic?: string;
    subtopic?: string;
    count: number;
    difficulty?: string;
    focus?: string;
    durationSec?: number;
  };

  /** Overall answer-history accuracy stats (ALL attempts, not just mistakes). */
  export type OverallStatsDTO = {
    totalAttempts: number;
    totalCorrect: number;
    totalWrong: number;
    accuracy: number;
    questionsAttempted: number;
  };

  /** Mistake-scoped subject → topic → subtopic selection tree with wrong-question counts. */
  export type MistakeSelectionSubtopicDTO = { subtopic: string; count: number };
  export type MistakeSelectionTopicDTO = {
    topic: string;
    count: number;
    subtopics: MistakeSelectionSubtopicDTO[];
  };
  export type MistakeSelectionSubjectDTO = {
    subject: string;
    count: number;
    topics: MistakeSelectionTopicDTO[];
  };

  export type UserDTO = {
    id: string;
    name: string;
    email: string;
    handle: string;
    role: "student" | "admin";
    createdAt: string;
    emailVerified: boolean;
    onboarded?: boolean;
    authProvider?: "password" | "google" | "both";
    imageUrl?: string;
    examTarget?: string;
    examDate?: string;
    prepLevel?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    studyHoursPerDay?: number;
    goal?: string;
  };

  // ── Preparation Intelligence (unified dashboard analytics) ──

  export type PrepIntelligenceOverall = {
    totalAttempts: number;
    totalCorrect: number;
    totalWrong: number;
    accuracy: number;
    questionsAttempted: number;
    points: number;
    rank: number;
    streak: number;
    flashcardsReviewed: number;
    aiQuestionsAsked: number;
    examsAttempted: number;
    /** Sum of QuestionAttempt + MockTestResult durationSec (whole history). */
    studyTimeSec: number;
  };

  export type PrepIntelligencePeriodComparison = {
    currentAccuracy: number;
    previousAccuracy: number;
    accuracyDelta: number;
    currentAttempts: number;
    previousAttempts: number;
    attemptsDelta: number;
    currentCorrect: number;
    previousCorrect: number;
    correctDelta: number;
    currentStudyTimeSec: number;
    previousStudyTimeSec: number;
    studyTimeDeltaSec: number;
  };

  export type PrepIntelligenceTopicPerformance = {
    subject: string;
    topic: string;
    attempted: number;
    correct: number;
    accuracy: number;
    /** ISO timestamp of the newest attempt (forgetting-risk flags). Null when unknown. */
    lastAttemptedAt?: string | null;
  };

  export type PrepIntelligenceSubjectPerformance = {
    subject: string;
    attempted: number;
    correct: number;
    accuracy: number;
    topics: PrepIntelligenceTopicPerformance[];
  };

  export type PrepIntelligenceWeaknessItem = {
    subject: string;
    topic: string;
    attempted: number;
    correct: number;
    accuracy: number;
  };

  export type PrepIntelligenceMasteryDistribution = {
    status: MasteryStatus;
    count: number;
  };

  export type PrepIntelligenceMistakes = {
    totalMistakes: number;
    unmastered: number;
    struggling: number;
    reviewing: number;
    improving: number;
    mastered: number;
    bySubject: SubjectMistakeCountDTO[];
  };

  export type PrepIntelligenceUnfinishedActivity = {
    type: "mock_test" | "daily_quiz";
    id: string;
    startedAt: string;
  };

  export type PrepIntelligenceRecommendation = {
    /** Stable rule id — the client maps it to localized copy. */
    id:
      | "diagnostic"
      | "resume-exam"
      | "practice-weak-subject"
      | "practice-weak-topic"
      | "review-mistakes"
      | "review-flashcards"
      | "daily-quiz"
      | "daily-warmup"
      | "exam-near"
      | "keep-going";
    /** Expected preparation value, not urgency. Decides tab priority ordering. */
    priority: "high" | "medium" | "low";
    target: "practice" | "mistakes" | "flashcards" | "study-planner" | "question-bank";
    subject?: string;
    topic?: string;
    accuracy?: number;
    count?: number;
  };

  export type PreparationIntelligenceDTO = {
    overall: PrepIntelligenceOverall;
    activity: { date: string; answered: number; correct: number; durationSec: number }[];
    period: PrepIntelligencePeriodComparison;
    subjectPerformance: PrepIntelligenceSubjectPerformance[];
    weakTopics: WeakTopicDTO[];
    flashcardsDue: number;
    streak: number;
    masteryDistribution: PrepIntelligenceMasteryDistribution[];
    mistakes: PrepIntelligenceMistakes;
    recentResults: MockTestResultDTO[];
    nextExam: ExamScheduleDTO | null;
    studyTasks: StudyTaskDTO[];
    unfinishedActivities: PrepIntelligenceUnfinishedActivity[];
    recommendations: PrepIntelligenceRecommendation[];
    dailyQuizAvailable: boolean;
  };

  export type VocabWordDTO = {
    id: number;
    word: string;
    bengaliMeaning: string;
    partOfSpeech: string;
    verbForms: string[] | null;
    synonyms: string[] | null;
    antonyms: string[] | null;
    exampleSentence: string;
    exampleSentenceBn?: string | null;
    context: string;
    mnemonic: string;
    examRelevance: string[] | null;
    frequency: number;
    difficulty: string;
    /** Enrichment fields — all optional at runtime (older words may lack them). */
    ipa?: string | null;
    audioUrl?: string | null;
    register?: string | null;
    collocations?: string[] | null;
    wordFamily?: string[] | null;
    confusables?: string[] | null;
    progress?: {
      status: string;
      nextReview: string | null;
      interval: number;
      repetitions: number;
      totalReviews: number;
      correctCount: number;
      consecutiveCorrect?: number;
      isLeech?: boolean;
    } | null;
  };

  export type VocabNoteDTO = {
    wordId: number;
    note: string;
    word: VocabWordDTO;
  };

  export type VocabQuizWordDTO = {
    id: number;
    word: string;
    bengaliMeaning: string;
    partOfSpeech: string;
    exampleSentence: string;
    distractors: { id: number; word: string; bengaliMeaning: string }[];
    mode?: "recognize" | "recall" | "context" | "collocation";
    /** For "recall": the answer is the target word; distractors are meanings. */
    recallPrompt?: string;
    /** For "context": the target word is blanked out; distractors are candidates. */
    clozeSentence?: string;
    /** For "collocation": the target word plus a partner; distractors are wrong pairs. */
    collocation?: { word: string; partner: string; meaning: string };
  };

  export type WordOfDayDTO = {
    word: string;
    bengaliMeaning: string;
    partOfSpeech: string;
    exampleSentence: string;
    exampleSentenceBn: string | null;
    mnemonic: string;
    synonyms: string[];
    antonyms: string[];
    difficulty: string;
    examRelevance: string[];
    ipa?: string | null;
    audioUrl?: string | null;
    register?: string | null;
    collocations?: string[] | null;
    wordFamily?: string[] | null;
    confusables?: string[] | null;
    isCustom: boolean;
    /** 10-minute rotation slot this word was picked for. */
    slotIndex: number;
    /** ISO timestamp when the next word rotates in. */
    rotatesAt: string;
  };

  export type VocabAnalyticsDTO = {
    overview: {
      totalWords: number;
      wordsLearned: number;
      wordsMastered: number;
      masteryRate: number;
      averageAccuracy: number;
      totalReviews: number;
      studyStreak: number;
    };
    difficultyBreakdown: { difficulty: string; count: number; mastered: number }[];
    posBreakdown: { partOfSpeech: string; count: number; learned: number }[];
    recentActivity: { date: string; wordsReviewed: number; accuracy: number }[];
    topWeakWords: { word: string; accuracy: number; reviews: number }[];
    weeklyGoalProgress: { day: string; reviewed: number; goal: number }[];
  };

  export type VocabDeckDTO = {
    id: number;
    name: string;
    nameBn: string | null;
    description: string | null;
    icon: string | null;
    color: string | null;
    isDefault: boolean;
    isPublic: boolean;
    wordCount: number;
    masteredCount: number;
    isFavorited?: boolean;
  };

  export type VocabStreamWord = {
    id: number;
    word: string;
    bengaliMeaning: string;
    partOfSpeech: string;
    verbForms: string[] | null;
    synonyms: string[] | null;
    antonyms: string[] | null;
    exampleSentence: string;
    exampleSentenceBn: string | null;
    context: string;
    mnemonic: string;
    examRelevance: string[] | null;
    frequency: number;
    difficulty: string;
    ipa?: string | null;
    audioUrl?: string | null;
    register?: string | null;
    collocations?: string[] | null;
    wordFamily?: string[] | null;
    confusables?: string[] | null;
    status: string;
    source: "DUE" | "DAILY" | "FRESH";
  };

  export type VocabStreamResponse = {
    words: VocabStreamWord[];
    cursor: number;
    nextCursor: number | null;
    total: number;
    mode: "due" | "daily" | "mixed" | "all";
    slotIndex: number;
    rotatesAt: string;
    wordOfDay: WordOfDayDTO | null;
  };

  // ── Daily Current Affairs (autonomous agent) ──────────
  export type CurrentAffairsCitationDTO = {
    id: string;
    publisher: string;
    articleTitle: string;
    sourceUrl: string;
    publishedAt: string | null;
  };

  export type CurrentAffairsMcqDTO = {
    id: string;
    question: string;
    options: string[];
    correctOption: number;
    explanation: string | null;
    explanationBn: string | null;
    relevantExam: string;
  };

  export type CurrentAffairsNoteDTO = {
    id: string;
    date: string; // YYYY-MM-DD
    title: string;
    summary: string | null;
    contentJson: unknown; // TipTap doc JSON AST
    status: string;
    source: string;
    citations: CurrentAffairsCitationDTO[];
    mcqs: CurrentAffairsMcqDTO[];
  };

  export type CurrentAffairsLatestDTO = {
    note: CurrentAffairsNoteDTO | null;
    userNote: { customContentJson: unknown; updatedAt: string } | null;
  };

  // ── Syllabus-driven exam configuration (canonical paper shape) ──
  // Mirrors backend/services/exam-config/types.ts. Served by /api/exam/config.
  export type ExamEcosystemCode = "BCS" | "BANGLADESH_BANK";
  export type ExamMode = "practice" | "mock" | "real";
  export type ExamAllocationSource = "official" | "configured" | "inferred";
  export type ExamConfigProvenance = "OFFICIAL" | "CURATED" | "UNKNOWN";

  export type ExamScoringPolicyDTO = {
    marksPerQuestion: number;
    penaltyPerWrong: number;
    marksForUnanswered: number;
  };

  export type ExamTopicNodeDTO = {
    id: string;
    nameBn: string;
    nameEn?: string;
    paths: string[];
    marks?: number;
    allocationSource: ExamAllocationSource;
    weight?: number;
    minQuota?: number;
    maxQuota?: number;
    mandatory?: boolean;
    children: ExamTopicNodeDTO[];
  };

  export type ExamConfigSubjectDTO = {
    id: string;
    nameBn: string;
    nameEn: string;
    marks: number;
    allocationSource: ExamAllocationSource;
    rootSegment: string;
    matchNameBn?: string;
    children: ExamTopicNodeDTO[];
  };

  export type ExamConfigDTO = {
    examCode: ExamEcosystemCode;
    version: number;
    label: string;
    labelBn: string;
    effectiveFrom?: string;
    effectiveTo?: string | null;
    provenance: ExamConfigProvenance;
    reviewStatus: "draft" | "reviewed" | "approved";
    scoring: ExamScoringPolicyDTO;
    totalMarks: number;
    totalQuestions: number;
    durationMin?: number;
    subjects: ExamConfigSubjectDTO[];
    notes: string[];
  };

  export type ExamConfigSummaryDTO = {
    examCode: ExamEcosystemCode;
    version: number;
    label: string;
    labelBn: string;
    totalMarks: number;
    totalQuestions: number;
    durationMin?: number;
    provenance: ExamConfigProvenance;
    reviewStatus: "draft" | "reviewed" | "approved";
    scoring: ExamScoringPolicyDTO;
    subjectCount: number;
    valid: boolean;
  };

  export type AllocationDiagnosticDTO = {
    code: string;
    severity: "info" | "warning" | "error";
    message: string;
    subjectId?: string;
    topicId?: string;
    requested?: number;
    achievable?: number;
    deficit?: number;
  };

  export type PaperSubjectPlanDTO = {
    id: string;
    nameBn: string;
    nameEn: string;
    requested: number;
    allocated: number;
    capacity: number;
    source: ExamAllocationSource;
    mandatory: boolean;
  };

  /** A syllabus-driven paper built by POST /api/exam/paper. */
  export type ConfiguredPaperDTO = {
    examCode: ExamEcosystemCode;
    configVersion: number;
    mode: ExamMode;
    examId: string;
    questions: ExamQuestionDTO[];
    requested: number;
    achievable: number;
    totalQuestions: number;
    durationSec: number;
    scoring: ExamScoringPolicyDTO;
    seed: number;
    allocation: {
      outcome: "feasible" | "redistributed" | "deviations" | "infeasible" | "invalid";
      subjects: PaperSubjectPlanDTO[];
      diagnostics: AllocationDiagnosticDTO[];
    };
  };

  export type PaperReadinessDTO = {
    examCode: ExamEcosystemCode;
    configVersion: number;
    mode: ExamMode;
    feasible: boolean;
    outcome: "feasible" | "redistributed" | "deviations" | "infeasible" | "invalid";
    required: number;
    achievable: number;
    subjects: Array<{
      id: string;
      nameBn: string;
      required: number;
      capacity: number;
      deficit: number;
    }>;
    diagnostics: AllocationDiagnosticDTO[];
  };
}

// ── Re-exports for convenience ──────────────────────────────

export type { Client as Types, Server as DTOs };

// Backward-compatible top-level aliases for existing imports
export type SubjectDTO = Server.SubjectDTO;
export type TopicDTO = Server.TopicDTO;
export type QuestionDTO = Server.QuestionDTO;
export type VocabWordDTO = Server.VocabWordDTO;
export type QuestionBankCategoryDTO = Server.QuestionBankCategoryDTO;
export type QuestionBankFacetsDTO = Server.QuestionBankFacetsDTO;
export type ExamPaperDTO = Server.ExamPaperDTO;
export type ExamDTO = Server.ExamDTO;
export type ExamCategoryDTO = Server.ExamCategoryDTO;
export type ExamArchiveDTO = Server.ExamArchiveDTO;
export type FlashcardDTO = Server.FlashcardDTO;
export type StudyTaskDTO = Server.StudyTaskDTO;
export type DailyQuizDTO = Server.DailyQuizDTO;
export type MockTestDTO = Server.MockTestDTO;
export type FlashNewsDTO = Server.FlashNewsDTO;
export type BadgeDTO = Server.BadgeDTO;
export type NotificationDTO = Server.NotificationDTO;
export type OfflinePackDTO = Server.OfflinePackDTO;
export type DocumentDTO = Server.DocumentDTO;
export type UserProgressDTO = Server.UserProgressDTO;
export type UserDTO = Server.UserDTO;
export type ExamScheduleDTO = Server.ExamScheduleDTO;
export type MockTestResultDTO = Server.MockTestResultDTO;
export type DashboardStatsDTO = Server.DashboardStatsDTO;
export type ExamSelectionNodeDTO = Server.ExamSelectionNodeDTO;
export type ExamSubjectDTO = Server.ExamSubjectDTO;
export type ExamSelectionRequest = Server.ExamSelectionRequest;
export type ExamQuestionDTO = Server.ExamQuestionDTO;
export type ExamBuildResultDTO = Server.ExamBuildResultDTO;
export type ExamSummaryDTO = Server.ExamSummaryDTO;
export type ExamReviewDTO = Server.ExamReviewDTO;
export type ExamResultDTO = Server.ExamResultDTO;
export type WeakTopicDTO = Server.WeakTopicDTO;
export type LeaderboardEntryDTO = Server.LeaderboardEntryDTO;
export type DailyQuizHistoryItemDTO = Server.DailyQuizHistoryItemDTO;
export type MistakeItemDTO = Server.MistakeItemDTO;
export type MistakeErrorType = Server.MistakeErrorType;
export type MistakeStatsDTO = Server.MistakeStatsDTO;
export type SubjectMistakeCountDTO = Server.SubjectMistakeCountDTO;
export type MistakeExamConfigDTO = Server.MistakeExamConfigDTO;
export type MasteryStatus = Server.MasteryStatus;
export type OverallStatsDTO = Server.OverallStatsDTO;
export type MistakeSelectionSubjectDTO = Server.MistakeSelectionSubjectDTO;
export type MistakeSelectionTopicDTO = Server.MistakeSelectionTopicDTO;
export type MistakeSelectionSubtopicDTO = Server.MistakeSelectionSubtopicDTO;
export type TutorMessage = Client.TutorMessage;
export type FlashNews = Client.FlashNews;
export type SubjectCard = Client.SubjectCard;
export type PresetPrompt = Client.PresetPrompt;
export type Flashcard = Client.Flashcard;
export type StudyTask = Client.StudyTask;
export type StudyPlanDay = Client.StudyPlanDay;
export type MockQuestion = Client.MockQuestion;
export type MockTest = Client.MockTest;
export type DailyQuiz = Client.DailyQuiz;
export type Badge = Client.Badge;
export type LeaderboardEntry = Client.LeaderboardEntry;
export type SolverInput = Client.SolverInput;
export type Notification = Client.Notification;
export type AIConversationKind = Client.AIConversationKind;
export type AIConversationSummary = Client.AIConversationSummary;
export type AIMessageDto = Client.AIMessageDto;
export type SolverResultDto = Client.SolverResultDto;
export type AIExplanationDto = Client.AIExplanationDto;
export type SuggestedActionDto = Client.SuggestedActionDto;
export type AssistantResultDto = Client.AssistantResultDto;
export type EvaluationResultDto = Client.EvaluationResultDto;
export type GeneratedMockTest = Client.GeneratedMockTest;
export type GeneratedMockQuestion = Client.GeneratedMockQuestion;
export type AdvisorPlanDto = Client.AdvisorPlanDto;
export type StudentModelDto = Client.StudentModelDto;
export type UsageSummaryDto = Client.UsageSummaryDto;
export type AIOpeningInsightDto = Client.AIOpeningInsightDto;
export type AIOpeningPromptDto = Client.AIOpeningPromptDto;
export type AIOpeningDto = Client.AIOpeningDto;
export type ChatTurn = Client.ChatTurn;
export type AgentActionType = Client.AgentActionType;
export type AgentActionDto = Client.AgentActionDto;
export type AgentBlockDto = Client.AgentBlockDto;
export type AgentTurnResultDto = Client.AgentTurnResultDto;
  export type AgentActivityStepDto = Client.AgentActivityStepDto;
export type PreparationIntelligenceDTO = Server.PreparationIntelligenceDTO;
export type PrepIntelligenceOverall = Server.PrepIntelligenceOverall;
export type PrepIntelligencePeriodComparison = Server.PrepIntelligencePeriodComparison;
export type PrepIntelligenceSubjectPerformance = Server.PrepIntelligenceSubjectPerformance;
export type PrepIntelligenceTopicPerformance = Server.PrepIntelligenceTopicPerformance;
export type PrepIntelligenceWeaknessItem = Server.PrepIntelligenceWeaknessItem;
export type PrepIntelligenceMasteryDistribution = Server.PrepIntelligenceMasteryDistribution;
export type PrepIntelligenceMistakes = Server.PrepIntelligenceMistakes;
export type PrepIntelligenceRecommendation = Server.PrepIntelligenceRecommendation;
export type PrepIntelligenceUnfinishedActivity = Server.PrepIntelligenceUnfinishedActivity;
export type ExamHistoryItemDTO = Server.ExamHistoryItemDTO;
export type UpcomingExamDTO = Server.UpcomingExamDTO;
export type ExamHistoryDTO = Server.ExamHistoryDTO;
export type RealExamExportOptions = Server.RealExamExportOptions;
export type RealExamQuestionDTO = Server.RealExamQuestionDTO;
export type RealExamConfigDTO = Server.RealExamConfigDTO;

// ── Syllabus-driven exam config / paper DTOs ─────────────
// `ExamEcosystemCode` is already exported at the top of this file (line ~22),
// so it is intentionally not re-aliased here.
export type ExamMode = Server.ExamMode;
export type ExamAllocationSource = Server.ExamAllocationSource;
export type ExamConfigProvenance = Server.ExamConfigProvenance;
export type ExamScoringPolicyDTO = Server.ExamScoringPolicyDTO;
export type ExamTopicNodeDTO = Server.ExamTopicNodeDTO;
export type ExamConfigSubjectDTO = Server.ExamConfigSubjectDTO;
export type ExamConfigDTO = Server.ExamConfigDTO;
export type ExamConfigSummaryDTO = Server.ExamConfigSummaryDTO;
export type AllocationDiagnosticDTO = Server.AllocationDiagnosticDTO;
export type PaperSubjectPlanDTO = Server.PaperSubjectPlanDTO;
export type ConfiguredPaperDTO = Server.ConfiguredPaperDTO;
export type PaperReadinessDTO = Server.PaperReadinessDTO;

// ── Verified MCQ explanation (single server contract, type-only) ─────────
export type {
  VerifiedExplanationDto,
  VerifiedOptionAnalysis,
  VerifiedEvidence,
  VerifiedEvidenceRecord,
  VerifiedDatabaseAudit,
  VerifiedStatus,
  VerifiedQuestionValidity,
  VerifiedOptionVerdict,
  VerifiedDatabaseAuditStatus,
} from "./verified-explanation";
