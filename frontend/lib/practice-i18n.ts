import type { Language } from "@/lib/lang-ctx";

export type BilingualText = { en: string; bn: string };

export function pickText(lang: Language, text: BilingualText): string {
  return lang === "bn" ? text.bn : text.en;
}

export function formatNumberLocale(n: number, lang: Language): string {
  return new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(n);
}

export function formatScoreLocale(n: number, lang: Language): string {
  return new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatTimerClock(totalSec: number, lang: Language): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (v: number) => v.toString().padStart(2, "0");
  const base = h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
  if (lang === "bn") {
    return base.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
  }
  return base;
}

export function formatMinutesLabel(minutes: number, lang: Language): string {
  if (minutes <= 0) return lang === "bn" ? "সময়সীমাহীন" : "Untimed";
  return lang === "bn" ? `${formatNumberLocale(minutes, "bn")} মিনিট` : `${minutes} min`;
}

export function formatSecondsUnit(seconds: number, lang: Language): string {
  return lang === "bn" ? `${formatNumberLocale(seconds, "bn")} সেকেন্ড` : `${seconds}s`;
}

export const PRACTICE_COPY = {
  pageEyebrow: { en: "Practice & Exam Engine", bn: "প্র্যাকটিস ও এক্সাম ইঞ্জিন" },
  pageTitle: { en: "Practice & Mock Exams", bn: "প্র্যাকটিস ও মক পরীক্ষা" },
  pageSubtitle: {
    en: "Build targeted drills, custom papers, or full official mock exams from verified questions.",
    bn: "বিষয় ও টপিক বেছে কুইক ড্রিল, কাস্টম পরীক্ষা অথবা পূর্ণাঙ্গ অফিশিয়াল মক টেস্ট দিন।",
  },
  workspace: {
    verifiedPool: { en: "Verified question pool", bn: "ভেরিফাইড প্রশ্ন পুল" },
    autosave: { en: "Answers autosave during exam", bn: "পরীক্ষার সময় উত্তর অটো-সেভ হয়" },
    resume: { en: "Resume session", bn: "সেশন চালিয়ে যান" },
    resumeHint: { en: "An in-progress attempt was found on this device.", bn: "এই ডিভাইসে একটি অসমাপ্ত সেশন পাওয়া গেছে।" },
    recommended: { en: "Recommended", bn: "সুপারিশকৃত" },
    recommendedAction: { en: "Run weak-topic drill", bn: "দুর্বল টপিক ড্রিল চালান" },
    recommendedHint: {
      en: "A short timed drill focused on low-accuracy topics.",
      bn: "কম সঠিকতার টপিকে ফোকাস করা ছোট সময়বদ্ধ ড্রিল।",
    },
    lastUsed: { en: "Last used setup", bn: "শেষ ব্যবহৃত সেটআপ" },
    recentSessions: { en: "Recent sessions", bn: "সাম্প্রতিক সেশন" },
    noRecent: { en: "No recent practice sessions yet.", bn: "এখনো কোনো সাম্প্রতিক প্র্যাকটিস সেশন নেই।" },
    presets: { en: "Presets", bn: "প্রিসেট" },
    savePreset: { en: "Save preset", bn: "প্রিসেট সেভ করুন" },
    presetName: { en: "Preset name", bn: "প্রিসেট নাম" },
    load: { en: "Load", bn: "লোড" },
    saved: { en: "Saved", bn: "সেভ হয়েছে" },
  },
  modes: {
    quick: {
      title: { en: "Quick Drill", bn: "কুইক ড্রিল" },
      subtitle: { en: "10–25 MCQs · Instant or End Review", bn: "১০–২৫ প্রশ্ন · তাৎক্ষণিক বা শেষে উত্তর" },
      bestFor: { en: "Best for weak-topic repair and speed", bn: "দুর্বল টপিক ঠিক করা ও গতি বাড়ানোর জন্য" },
    },
    custom: {
      title: { en: "Custom Exam", bn: "কাস্টম পরীক্ষা" },
      subtitle: { en: "Full Tree · Custom Time & Negative Mark", bn: "সম্পূর্ণ ট্রি · কাস্টম সময় ও নেগেটিভ মার্ক" },
      bestFor: { en: "Best for targeted mixed practice", bn: "টার্গেটেড মিক্সড প্র্যাকটিসের জন্য" },
    },
    official: {
      title: { en: "Official Mock", bn: "অফিশিয়াল মক" },
      subtitle: { en: "Real BCS / Bank / NTRCA Blueprints", bn: "আসল বিসিএস / ব্যাংক / এনটিআরসিএ ব্লুপ্রিন্ট" },
      bestFor: { en: "Best for real exam simulation", bn: "আসল পরীক্ষার সিমুলেশনের জন্য" },
    },
  },
  filters: {
    title: { en: "Smart Filters", bn: "স্মার্ট ফিল্টার" },
    weakOnly: { en: "Weak Topics (<60%)", bn: "দুর্বল টপিক (<৬০%)" },
    unseenOnly: { en: "Unseen Only", bn: "শুধু অদেখা প্রশ্ন" },
    pyqOnly: { en: "Previous Year (PYQ)", bn: "বিগত বছরের প্রশ্ন (PYQ)" },
    difficultyLabel: { en: "Difficulty", bn: "কাঠিন্য" },
    difficulty: {
      ALL: { en: "All", bn: "সব" },
      EASY: { en: "Easy", bn: "সহজ" },
      MEDIUM: { en: "Medium", bn: "মাঝারি" },
      HARD: { en: "Hard", bn: "কঠিন" },
    },
  },
  tree: {
    heading: { en: "Subject → Topic → Subtopic", bn: "বিষয় → টপিক → সাবটপিক" },
    searchPlaceholder: { en: "Search subjects or topics…", bn: "বিষয় বা টপিক খুঁজুন…" },
    clearSearch: { en: "Clear search", bn: "খোঁজা মুছুন" },
    selectAll: { en: "Select All", bn: "সব নির্বাচন" },
    clearAll: { en: "Clear Selection", bn: "নির্বাচন মুছুন" },
    expandAll: { en: "Expand", bn: "বিস্তৃত করুন" },
    collapseAll: { en: "Collapse", bn: "সংকুচিত করুন" },
    questionsUnit: { en: "Qs", bn: "টি প্রশ্ন" },
    accuracyLabel: { en: "Accuracy", bn: "সঠিকতা" },
    emptyTree: {
      en: "No topics match the active filters. Try relaxing a filter chip.",
      bn: "সক্রিয় ফিল্টারে কোনো টপিক পাওয়া যায়নি। ফিল্টার পরিবর্তন করে দেখুন।",
    },
    loadingTree: { en: "Loading syllabus tree…", bn: "সিলেবাস ট্রি লোড হচ্ছে…" },
    retryLoad: { en: "Retry", bn: "আবার চেষ্টা করুন" },
  },
  blueprint: {
    title: { en: "Exam Blueprint Summary", bn: "পরীক্ষার ব্লুপ্রিন্ট সারসংক্ষেপ" },
    readiness: { en: "Readiness & rules", bn: "প্রস্তুতি ও নিয়ম" },
    selectedTopics: { en: "Selected Scope", bn: "নির্বাচিত পরিসর" },
    selectedSubjects: { en: "Subjects", bn: "বিষয়" },
    selectedLeaves: { en: "Selections", bn: "নির্বাচন" },
    availablePool: { en: "Available Questions", bn: "উপলব্ধ প্রশ্ন" },
    questionCount: { en: "Question Count", bn: "প্রশ্ন সংখ্যা" },
    duration: { en: "Duration", bn: "সময়সীমা" },
    untimed: { en: "Untimed", bn: "সময়সীমাহীন" },
    timed: { en: "Timed", bn: "সময় নির্ধারিত" },
    feedbackMode: { en: "Feedback Mode", bn: "ফলাফল প্রদর্শন" },
    viewMode: { en: "Exam View", bn: "পরীক্ষার ধরন" },
    viewStepped: { en: "One by One", bn: "একটি করে" },
    viewSteppedHint: {
      en: "Classic OMR — one question at a time",
      bn: "ক্লাসিক OMR — একবারে একটি প্রশ্ন",
    },
    viewScroll: { en: "Scroll All Questions", bn: "সব প্রশ্ন স্ক্রল করুন" },
    viewScrollHint: {
      en: "See every question — scroll up and down freely",
      bn: "সব প্রশ্ন দেখুন — স্বাধীনভাবে ওপরে-নিচে স্ক্রল করুন",
    },
    instantFeedback: { en: "Instant Feedback", bn: "তাৎক্ষণিক উত্তর" },
    endFeedback: { en: "End-of-Test", bn: "পরীক্ষা শেষে" },
    negativeMarking: { en: "Negative Marking", bn: "নেগেটিভ মার্কিং" },
    noNegative: { en: "None (0)", bn: "নেই (০)" },
    markingScheme: { en: "Marking Scheme", bn: "নম্বর বণ্টন" },
    estimatedPace: { en: "Target Pace", bn: "লক্ষ্য গতি" },
    secPerQ: { en: "s / Q", bn: "সে. / প্রশ্ন" },
    startButton: { en: "Start Exam", bn: "পরীক্ষা শুরু করুন" },
    reviewAndStart: { en: "Review & Start", bn: "রিভিউ করে শুরু করুন" },
    selectPrompt: { en: "Select at least one topic or blueprint", bn: "কমপক্ষে একটি টপিক বা মক নির্বাচন করুন" },
    insufficientPool: {
      en: "Available pool is smaller than requested count; exam will use all available questions.",
      bn: "উপলব্ধ প্রশ্ন চাহিদার চেয়ে কম; সব উপলব্ধ প্রশ্ন দিয়ে শুরু হবে।",
    },
    openSummary: { en: "Configure & Start", bn: "ব্লুপ্রিন্ট ও শুরু" },
    closeSummary: { en: "Close Summary", bn: "সারসংক্ষেপ বন্ধ করুন" },
    officialLocked: {
      en: "Locked to official syllabus quotas & marking.",
      bn: "অফিশিয়াল সিলেবাস কোটা ও নম্বর অনুযায়ী নির্ধারিত।",
    },
    trustVerified: { en: "Verified question pool only", bn: "শুধুমাত্র ভেরিফাইড প্রশ্ন" },
    trustAutosave: { en: "Progress autosaves during the exam", bn: "পরীক্ষার সময় অগ্রগতি অটো-সেভ হয়" },
    trustResume: { en: "You can resume if interrupted", bn: "বাধাপ্রাপ্ত হলে আবার চালিয়ে যেতে পারবেন" },
  },
  briefing: {
    title: { en: "Pre-Exam Briefing", bn: "পরীক্ষা-পূর্ব নির্দেশনা" },
    subtitle: {
      en: "Review the exam parameters and rules before starting the timer.",
      bn: "টাইমার শুরু হওয়ার আগে পরীক্ষার নিয়ম ও নম্বর বণ্টন দেখে নিন।",
    },
    totalQuestions: { en: "Total Questions", bn: "মোট প্রশ্ন" },
    duration: { en: "Duration", bn: "সময়সীমা" },
    marking: { en: "Marking Scheme", bn: "নম্বর বণ্টন" },
    correctMark: { en: "+1 per correct", bn: "সঠিক +১" },
    wrongPenalty: { en: "wrong", bn: "ভুলে" },
    rulesTitle: { en: "Exam Rules & Resilience", bn: "পরীক্ষার নিয়মাবলি" },
    scope: { en: "Scope", bn: "পরিসর" },
    sessionSafety: { en: "Timer starts after confirmation. Answers autosave during the session.", bn: "নিশ্চিত করার পর টাইমার শুরু হবে। সেশনে উত্তর অটো-সেভ হবে।" },
    rules: [
      {
        en: "Your answers, review flags, and time per question auto-save locally and sync to the server.",
        bn: "আপনার উত্তর, রিভিউ ফ্ল্যাগ ও প্রতি প্রশ্নের সময় স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।",
      },
      {
        en: "Use Clear Selection to avoid negative marking on uncertain questions.",
        bn: "নেগেটিভ মার্কিং এড়াতে অনিশ্চিত প্রশ্নে উত্তর মুছুন বাটন ব্যবহার করুন।",
      },
      {
        en: "Shortcuts on desktop: 1–4 / A–D to answer, N/→ next, P/← previous, F to mark for review.",
        bn: "কীবোর্ড শর্টকাট: ১–৪ বা A–D উত্তর, N/→ পরবর্তী, P/← পূর্ববর্তী, F রিভিউ ফ্ল্যাগ।",
      },
      {
        en: "Timed exams auto-submit when the server deadline expires.",
        bn: "নির্ধারিত সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।",
      },
    ],
    cancel: { en: "Back to Config", bn: "ফিরে যান" },
    begin: { en: "Begin Exam Now", bn: "এখনই শুরু করুন" },
    creating: { en: "Preparing secure paper…", bn: "নিরাপদ প্রশ্নপত্র প্রস্তুত হচ্ছে…" },
  },
  runner: {
    questionOf: { en: "of", bn: "/" },
    remaining: { en: "Time Left", bn: "বাকি সময়" },
    elapsed: { en: "Elapsed", bn: "অতিবাহিত" },
    pause: { en: "Pause", bn: "বিরতি" },
    resume: { en: "Resume", bn: "চালু করুন" },
    pausedTitle: { en: "Exam Paused", bn: "পরীক্ষা বিরতিতে আছে" },
    pausedDesc: {
      en: "Take a short break. Resume whenever you are ready.",
      bn: "সামান্য বিরতি নিন। প্রস্তুত হলে পুনরায় চালু করুন।",
    },
    submit: { en: "Submit", bn: "জমা দিন" },
    exit: { en: "Exit", bn: "বের হন" },
    clearSelection: { en: "Clear Selection", bn: "উত্তর মুছুন" },
    switchToScroll: { en: "Scroll View", bn: "স্ক্রল ভিউ" },
    switchToStepped: { en: "One-by-One View", bn: "একটি করে ভিউ" },
    markReview: { en: "Mark for Review", bn: "রিভিউতে রাখুন" },
    markedReview: { en: "Marked", bn: "চিহ্নিত" },
    previous: { en: "Previous", bn: "পূর্ববর্তী" },
    next: { en: "Next", bn: "পরবর্তী" },
    paletteTitle: { en: "OMR Question Palette", bn: "OMR প্রশ্ন প্যালেট" },
    allSubjects: { en: "All", bn: "সব" },
    states: {
      notVisited: { en: "Not Visited", bn: "অদেখা" },
      answered: { en: "Answered", bn: "উত্তরিত" },
      unanswered: { en: "Unanswered", bn: "অনুত্তরিত" },
      marked: { en: "Marked", bn: "রিভিউ" },
      answeredMarked: { en: "Answered & Marked", bn: "উত্তরিত ও চিহ্নিত" },
    },
    sync: {
      saved: { en: "Synced", bn: "সংরক্ষিত" },
      syncing: { en: "Syncing…", bn: "সিঙ্ক হচ্ছে…" },
      offline: { en: "Offline · Saved locally", bn: "অফলাইন · লোকালি সেভড" },
    },
    instantCheck: {
      correct: { en: "Correct!", bn: "সঠিক উত্তর!" },
      wrong: { en: "Incorrect", bn: "ভুল উত্তর" },
      correctOptionIs: { en: "Correct Answer:", bn: "সঠিক উত্তর:" },
    },
    submitModal: {
      title: { en: "Submit Exam?", bn: "পরীক্ষা জমা দেবেন?" },
      subtitle: {
        en: "Review your attempt counts before final submission.",
        bn: "চূড়ান্ত জমা দেওয়ার আগে আপনার উত্তর পরিসংখ্যান দেখে নিন।",
      },
      answered: { en: "Answered", bn: "উত্তরিত" },
      unanswered: { en: "Unanswered", bn: "অনুত্তরিত" },
      marked: { en: "Marked for Review", bn: "রিভিউর জন্য চিহ্নিত" },
      confirm: { en: "Confirm Submit", bn: "নিশ্চিত জমা দিন" },
      submitting: { en: "Grading & saving…", bn: "মূল্যায়ন ও সংরক্ষণ হচ্ছে…" },
      cancel: { en: "Continue Exam", bn: "পরীক্ষা চালিয়ে যান" },
    },
    exitModal: {
      title: { en: "Leave Active Exam?", bn: "চলমান পরীক্ষা ছেড়ে যাবেন?" },
      subtitle: {
        en: "Your progress is saved locally and on the server. You can resume before the timer expires.",
        bn: "আপনার অগ্রগতি সংরক্ষিত আছে। সময় শেষ হওয়ার আগে আবার ফিরে এসে চালিয়ে যেতে পারবেন।",
      },
      stay: { en: "Stay in Exam", bn: "পরীক্ষায় থাকুন" },
      leave: { en: "Save & Exit", bn: "সংরক্ষণ করে বের হন" },
    },
  },
  review: {
    title: { en: "Exam Diagnostic Scorecard", bn: "পরীক্ষার বিস্তারিত ফলাফল" },
    netScore: { en: "Net Score", bn: "নিট নম্বর" },
    rawCorrect: { en: "Raw Correct", bn: "সঠিক উত্তর" },
    negativeDeducted: { en: "Negative Marks", bn: "নেগেটিভ কর্তন" },
    unattempted: { en: "Unattempted", bn: "অনুত্তরিত" },
    accuracy: { en: "Accuracy", bn: "সঠিকতা" },
    avgPace: { en: "Avg Pace", bn: "গড় গতি" },
    targetPace: { en: "Target", bn: "লক্ষ্য" },
    breakdownTitle: { en: "Subject & Topic Diagnostic", bn: "বিষয় ও টপিকভিত্তিক বিশ্লেষণ" },
    drillWeak: { en: "Drill Weak Topics", bn: "দুর্বল টপিক অনুশীলন" },
    newExam: { en: "New Practice / Exam", bn: "নতুন প্র্যাকটিস / পরীক্ষা" },
    solutionTitle: { en: "Solution Review", bn: "ব্যাখ্যাসহ উত্তর পর্যালোচনা" },
    tabs: {
      all: { en: "All", bn: "সব" },
      wrong: { en: "Wrong", bn: "ভুল" },
      unattempted: { en: "Unattempted", bn: "অনুত্তরিত" },
      flagged: { en: "Flagged", bn: "চিহ্নিত" },
      slowest: { en: "Slowest", bn: "সবচেয়ে ধীর" },
    },
    yourAnswer: { en: "Your Answer", bn: "আপনার উত্তর" },
    correctAnswer: { en: "Correct Answer", bn: "সঠিক উত্তর" },
    notAttemptedLabel: { en: "Not attempted", bn: "উত্তর দেওয়া হয়নি" },
    explanationLabel: { en: "Official Explanation", bn: "অফিশিয়াল ব্যাখ্যা" },
    noExplanation: {
      en: "No stored explanation for this item. Ask AI Tutor for a step-by-step walkthrough.",
      bn: "এই প্রশ্নের সংরক্ষিত ব্যাখ্যা নেই। ধাপে ধাপে বুঝতে AI টিউটরকে জিজ্ঞাসা করুন।",
    },
    bookmarkSave: { en: "Save Bookmark", bn: "সংরক্ষণ করুন" },
    bookmarkSaved: { en: "Saved", bn: "সংরক্ষিত" },
    askTutor: { en: "Ask AI Tutor", bn: "AI টিউটরকে জিজ্ঞাসা করুন" },
    timeSpent: { en: "Time", bn: "সময়" },
  },
} as const;
