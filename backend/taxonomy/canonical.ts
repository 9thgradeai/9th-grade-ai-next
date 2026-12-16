/**
 * Canonical taxonomy helpers — the single source of truth for subject/topic
 * display names and canonical slugs. Raw database/folder slugs (e.g.
 * `01_বাংলা_ভাষা_ও_সাহিত্য`, `Part_04_জ্যামিতি`) must never reach the UI.
 *
 * Server and client safe (no Node-only imports).
 */

export type LocalizedName = { en: string; bn: string };

export type SubjectAlias = {
  /** Stable canonical id (subject id in the database where available). */
  canonicalId: string;
  /** Slug used in URLs / data files — never rendered as a display name. */
  slug: string;
  displayName: LocalizedName;
  /** Legacy/folder slugs, legacy ids and misspelled names that map here. */
  aliases: string[];
};

const SUBJECT_ALIASES: SubjectAlias[] = [
  {
    canonicalId: "bangla",
    slug: "bangla",
    displayName: { en: "Bangla Language & Literature", bn: "বাংলা ভাষা ও সাহিত্য" },
    aliases: [
      "বাংলা ভাষা ও সাহিত্য",
      "01_বাংলা_ভাষা_ও_সাহিত্য",
      "01 বাংলা ভাষা ও সাহিত্য",
      "01_Bangla_Language_and_Literature",
      "bangla",
      "Bangla",
      "Bangla Language & Literature",
      "Bangla Language and Literature",
      "Bangla — Grammar and Language",
      "বাংলা",
    ],
  },
  {
    canonicalId: "english",
    slug: "english",
    displayName: { en: "English Language & Literature", bn: "ইংরেজি ভাষা ও সাহিত্য" },
    aliases: [
      "02_English_.Language_and_Literature",
      "02_English_Language_and_Literature",
      "02 English Language and Literature",
      "English Language & Literature",
      "English Language and Literature",
      "English — Grammar and Language",
      "English",
      "english",
      "ইংরেজি",
      "ইংরেজি ভাষা ও সাহিত্য",
    ],
  },
  {
    canonicalId: "bangladesh-affairs",
    slug: "bangladesh-affairs",
    displayName: { en: "Bangladesh Affairs", bn: "বাংলাদেশ বিষয়াবলি" },
    aliases: [
      "03_বাংলাদেশ_বিষয়াবলি",
      "বাংলাদেশ বিষয়াবলি",
      "বাংলাদেশ বিষয়াবলী",
      "Bangladesh Affairs",
      "bangladesh affairs",
    ],
  },
  {
    canonicalId: "international-affairs",
    slug: "international-affairs",
    displayName: { en: "International Affairs", bn: "আন্তর্জাতিক বিষয়াবলি" },
    aliases: [
      "04_আন্তর্জাতিক_বিষয়াবলি",
      "আন্তর্জাতিক বিষয়াবলি",
      "আন্তর্জাতিক বিষয়াবলী",
      "International Affairs",
      "international affairs",
      "আন্তর্জাতিক সম্পর্ক",
      "আন্তর্জাতিক বিষয়",
    ],
  },
  {
    canonicalId: "geography",
    slug: "geography",
    displayName: { en: "Geography, Environment & Disaster Management", bn: "ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা" },
    aliases: [
      "05_ভূগোল_পরিবেশ_ও_দুর্যোগ_ব্যবস্থাপনা",
      "ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা",
      "ভূগোল ও পরিবেশ",
      "Geography, Environment and Disaster Management",
      "Geography",
    ],
  },
  {
    canonicalId: "science",
    slug: "science",
    displayName: { en: "General Science", bn: "সাধারণ বিজ্ঞান" },
    aliases: [
      "06_সাধারণ_বিজ্ঞান",
      "সাধারণ বিজ্ঞান",
      "General Science",
      "Science",
    ],
  },
  {
    canonicalId: "ict",
    slug: "ict",
    displayName: { en: "Computer & Information Technology", bn: "কম্পিউটার ও তথ্য প্রযুক্তি" },
    aliases: [
      "07_কম্পিউটার_ও_তথ্য_প্রযুক্তি",
      "05_ICT",
      "কম্পিউটার ও তথ্য প্রযুক্তি",
      "তথ্য ও যোগাযোগ প্রযুক্তি",
      "Computer and Information Technology",
      "Basic Knowledge on ICT",
      "ICT",
    ],
  },
  {
    canonicalId: "mathematics",
    slug: "mathematics",
    displayName: { en: "Mathematics", bn: "গাণিতিক যুক্তি ও গণিত" },
    aliases: [
      "08_গাণিতিক_যুক্তি",
      "03_Mathematics",
      "গাণিতিক যুক্তি",
      "General Mathematics",
      "Mathematical Reasoning",
      "Part_04_জ্যামিতি",
      "Part 04 জ্যামিতি",
      "জ্যামিতি",
      "Geometry",
      "গণিত",
      "Mathematics",
    ],
  },
  {
    canonicalId: "mental-ability",
    slug: "mental-ability",
    displayName: { en: "Mental Ability", bn: "মানসিক দক্ষতা" },
    aliases: [
      "09_মানসিক_দক্ষতা",
      "মানসিক দক্ষতা",
      "Mental Ability",
    ],
  },
  {
    canonicalId: "ethics",
    slug: "ethics",
    displayName: { en: "Ethics, Values & Good Governance", bn: "নৈতিকতা, মূল্যবোধ ও সু-শাসন" },
    aliases: [
      "10_নৈতিকতা_মূল্যবোধ_ও_সু-শাসন",
      "নৈতিকতা, মূল্যবোধ ও সু-শাসন",
      "নৈতিকতা ও সুশাসন",
      "Ethics, Values and Good Governance",
      "Ethics",
    ],
  },
  {
    canonicalId: "analytical-skills",
    slug: "analytical-skills",
    displayName: { en: "Analytical Skills", bn: "বিশ্লেষণী দক্ষতা" },
    aliases: [
      "04_Analytical_Skills",
      "Analytical Skills",
      "analytical skills",
      "বিশ্লেষণী দক্ষতা",
    ],
  },
  {
    canonicalId: "financial-knowledge",
    slug: "financial-knowledge",
    displayName: { en: "Financial & Banking Knowledge", bn: "ব্যাংকিং ও আর্থিক জ্ঞান" },
    aliases: [
      "06_Financial_Knowledge",
      "Financial and Banking Knowledge",
      "Financial & Banking Knowledge",
      "ব্যাংকিং ও আর্থিক জ্ঞান",
      "ব্যাংকিং ও অর্থনীতি",
    ],
  },
];

const TOPIC_ALIASES: Array<{ aliases: string[]; displayName: LocalizedName }> = [
  { aliases: ["ভাষা", "Language", "PART-I_Language", "PART-I: Language"], displayName: { en: "Language & Grammar", bn: "ভাষা ও ব্যাকরণ" } },
  { aliases: ["সাহিত্য", "Literature", "PART-II_Literature", "PART-II: Literature"], displayName: { en: "Literature", bn: "সাহিত্য" } },
  { aliases: ["শব্দতত্ত্ব"], displayName: { en: "Morphology & Word Structure", bn: "শব্দতত্ত্ব" } },
  { aliases: ["ধ্বনিতত্ত্ব"], displayName: { en: "Phonology & Sandhi", bn: "ধ্বনিতত্ত্ব" } },
  { aliases: ["বাক্যতত্ত্ব"], displayName: { en: "Syntax & Sentence Structure", bn: "বাক্যতত্ত্ব" } },
  { aliases: ["প্রাচীন_যুগ", "প্রাচীন যুগ"], displayName: { en: "Ancient Era", bn: "প্রাচীন যুগ" } },
  { aliases: ["মধ্যযুগ"], displayName: { en: "Medieval Era", bn: "মধ্যযুগ" } },
  { aliases: ["আধুনিক_যুগ_১৮০০_হতে_বর্তমান", "আধুনিক যুগ"], displayName: { en: "Modern Era (1800–Present)", bn: "আধুনিক যুগ (১৮০০–বর্তমান)" } },
  { aliases: ["Part_01_পাটিগণিত", "পাটিগণিত", "Part_01_Arithmetic", "Arithmetic"], displayName: { en: "Arithmetic", bn: "পাটিগণিত" } },
  { aliases: ["Part_02_বীজগণিত", "বীজগণিত", "Part_02_Algebra", "Algebra"], displayName: { en: "Algebra", bn: "বীজগণিত" } },
  { aliases: ["Part_03_সূচক_ও_ধারা", "সূচক ও ধারা", "Part_03_Sequences_and_Series", "Sequences and Series"], displayName: { en: "Exponents, Logs & Series", bn: "সূচক, লগারিদম ও ধারা" } },
  { aliases: ["Part_04_জ্যামিতি", "জ্যামিতি", "Part_04_Geometry_and_Mensuration", "Geometry and Mensuration"], displayName: { en: "Geometry & Mensuration", bn: "জ্যামিতি ও পরিমিতি" } },
  { aliases: ["Part_05_সেট_ও_পরিসংখ্যান", "সেট ও পরিসংখ্যান", "Part_05_Statistics_and_Probability", "Statistics and Probability"], displayName: { en: "Sets, Statistics & Probability", bn: "সেট, পরিসংখ্যান ও সম্ভাবনা" } },
  { aliases: ["ভৌত_বিজ্ঞান", "ভৌত বিজ্ঞান"], displayName: { en: "Physical Science", bn: "ভৌত বিজ্ঞান" } },
  { aliases: ["জীব_বিজ্ঞান", "জীব বিজ্ঞান"], displayName: { en: "Biological Science", bn: "জীব বিজ্ঞান" } },
  { aliases: ["আধুনিক_বিজ্ঞান", "আধুনিক বিজ্ঞান"], displayName: { en: "Modern Science", bn: "আধুনিক বিজ্ঞান" } },
  { aliases: ["কম্পিউটার"], displayName: { en: "Computer Fundamentals", bn: "কম্পিউটার" } },
  { aliases: ["তথ্যপ্রযুক্তি"], displayName: { en: "Information Technology", bn: "তথ্যপ্রযুক্তি" } },
  { aliases: ["Parts_of_Speech", "Parts of Speech"], displayName: { en: "Parts of Speech", bn: "পার্টস অব স্পিচ" } },
  { aliases: ["Idioms_and_Phrases", "Idioms and Phrases"], displayName: { en: "Idioms & Phrases", bn: "ইডিয়মস ও ফ্রেজ" } },
  { aliases: ["Corrections"], displayName: { en: "Corrections & Agreement", bn: "সংশোধন ও ব্যবহার" } },
  { aliases: ["Sentences_and_Transformations", "Sentences and Transformations"], displayName: { en: "Sentences & Transformations", bn: "বাক্য ও রূপান্তর" } },
  { aliases: ["Words", "Words and Vocabulary"], displayName: { en: "Words & Vocabulary", bn: "শব্দভান্ডার" } },
  { aliases: ["Clauses"], displayName: { en: "Clauses", bn: "ক্লজ" } },
  { aliases: ["Composition"], displayName: { en: "Composition", bn: "কম্পোজিশন" } },
  { aliases: ["01_জাতীয়_বিষয়াবলি", "০১_জাতীয়_বিষয়াবলি"], displayName: { en: "National Affairs", bn: "জাতীয় বিষয়াবলি" } },
  { aliases: ["02_কৃষিজ_সম্পদ", "০২_কৃষিজ_সম্পদ"], displayName: { en: "Agricultural Resources", bn: "কৃষিজ সম্পদ" } },
  { aliases: ["03_জনসংখ্যা", "০৩_জনসংখ্যা"], displayName: { en: "Population & Demography", bn: "জনসংখ্যা" } },
  { aliases: ["04_অর্থনীতি", "০৪_অর্থনীতি"], displayName: { en: "Economy of Bangladesh", bn: "অর্থনীতি" } },
  { aliases: ["05_শিল্প_ও_বাণিজ্য", "০৫_শিল্প_ও_বাণিজ্য"], displayName: { en: "Industry & Commerce", bn: "শিল্প ও বাণিজ্য" } },
  { aliases: ["06_সংবিধান", "০৬_সংবিধান"], displayName: { en: "Constitution of Bangladesh", bn: "সংবিধান" } },
  { aliases: ["07_রাজনৈতিক_ব্যবস্থা", "০৭_রাজনৈতিক_ব্যবস্থা"], displayName: { en: "Political System", bn: "রাজনৈতিক ব্যবস্থা" } },
  { aliases: ["08_সরকার_ব্যবস্থা", "০৮_সরকার_ব্যবস্থা"], displayName: { en: "Government & Administration", bn: "সরকার ব্যবস্থা" } },
  { aliases: ["09_জাতীয়_বিষয়াদি", "০৯_জাতীয়_বিষয়াদি"], displayName: { en: "National Achievements & Culture", bn: "জাতীয় অর্জন ও সংস্কৃতি" } },
  { aliases: ["01_Verbal_Reasoning", "Verbal Reasoning"], displayName: { en: "Verbal Reasoning", bn: "ভার্বাল রিজনিং" } },
  { aliases: ["02_Problem_Solving", "Problem Solving"], displayName: { en: "Problem Solving", bn: "সমস্যা সমাধান" } },
  { aliases: ["03_Space_Relation", "Space Relation"], displayName: { en: "Space Relation", bn: "স্থানিক দক্ষতা" } },
  { aliases: ["04_Numerical_and_Series_Ability", "Numerical and Series Ability"], displayName: { en: "Numerical & Series Ability", bn: "সংখ্যা ও ধারা দক্ষতা" } },
  { aliases: ["01_Computer_Hardware_and_Architecture"], displayName: { en: "Computer Hardware & Architecture", bn: "কম্পিউটার হার্ডওয়্যার" } },
  { aliases: ["02_Software_and_OS"], displayName: { en: "Software & Operating Systems", bn: "সফটওয়্যার ও অপারেটিং সিস্টেম" } },
  { aliases: ["03_MS_Office_Suite"], displayName: { en: "MS Office Suite", bn: "এমএস অফিস" } },
  { aliases: ["04_Networking_and_Web"], displayName: { en: "Networking & Web", bn: "নেটওয়ার্কিং ও ওয়েব" } },
  { aliases: ["05_Emerging_Tech_and_Number_Systems"], displayName: { en: "Emerging Tech & Number Systems", bn: "আধুনিক প্রযুক্তি ও সংখ্যা পদ্ধতি" } },
  { aliases: ["01_Bangladesh_Bank_Framework"], displayName: { en: "Bangladesh Bank Framework", bn: "বাংলাদেশ ব্যাংক কাঠামো" } },
  { aliases: ["02_Payment_and_Settlement_Systems"], displayName: { en: "Payment & Settlement Systems", bn: "পেমেন্ট ও সেটেলমেন্ট সিস্টেম" } },
  { aliases: ["03_Macroeconomics_and_Indicators"], displayName: { en: "Macroeconomics & Indicators", bn: "সামষ্টিক অর্থনীতি" } },
  { aliases: ["04_Banking_Commerce_and_Taxation"], displayName: { en: "Banking, Commerce & Taxation", bn: "ব্যাংকিং, বাণিজ্য ও কর" } },
];

const ALIAS_TO_CANONICAL = new Map<string, SubjectAlias>();
for (const entry of SUBJECT_ALIASES) {
  for (const alias of [entry.canonicalId, entry.slug, ...entry.aliases]) {
    ALIAS_TO_CANONICAL.set(normalizeKey(alias), entry);
  }
}

const TOPIC_MAP = new Map<string, LocalizedName>();
for (const entry of TOPIC_ALIASES) {
  for (const alias of entry.aliases) {
    TOPIC_MAP.set(normalizeKey(alias), entry.displayName);
  }
}

function normalizeKey(value: string): string {
  return value
    .replace(/^[0-9০-৯]+[\s_.-]*/u, "") // strip leading "01_" / "০১_" numbering
    .replace(/^part[\s_-]*(?:[0-9০-৯]+|i{1,3}|iv|v)?[\s_:-]*/iu, "")
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("bn-BD");
}

/** Clean human-readable fallback for any taxonomy segment so raw slugs never show. */
export function cleanSlugText(raw: string): string {
  return raw
    .replace(/^[0-9০-৯]+[\s_.-]+/u, "")
    .replace(/^part[\s_-]*[0-9০-৯]+[\s_:-]+/iu, "")
    .replace(/[_]+/g, " ")
    .replace(/\s*\.\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when a raw value is a folder/DB slug rather than a display name. */
export function isRawSlug(value: string): boolean {
  return /^[0-9০-৯]+[\s_.-]/u.test(value) || /^part[\s_-]*/iu.test(value) || /[_]/u.test(value);
}

/**
 * Resolve any legacy slug/name/id to its canonical subject entry. Returns
 * null for unknown names so callers can fall back safely without inventing
 * a merged identity.
 */
export function canonicalSubject(raw: string | number | null | undefined): SubjectAlias | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const key = normalizeKey(String(raw));
  const direct = ALIAS_TO_CANONICAL.get(key);
  if (direct) return direct;
  // Folder slugs may include a subject suffix (e.g. "01_..." nested folders).
  for (const [alias, entry] of ALIAS_TO_CANONICAL) {
    if (alias.length > 2 && (key.includes(alias) || alias.includes(key))) return entry;
  }
  return null;
}

/** Localized display name. Never returns a raw slug for known subjects. */
export function subjectDisplayName(
  raw: string | number | null | undefined,
  lang: "en" | "bn" = "bn",
): string {
  const entry = canonicalSubject(raw);
  if (!entry) {
    const value = raw == null ? "" : String(raw);
    return isRawSlug(value) ? cleanSlugText(value) : value;
  }
  return entry.displayName[lang];
}

/** Localized topic/subtopic display name. Strips DB numbering & underscores. */
export function topicDisplayName(
  raw: string | null | undefined,
  lang: "en" | "bn" = "bn",
): string {
  if (!raw) return "";
  const leaf = raw.includes("/") ? raw.split("/").filter(Boolean).pop() ?? raw : raw;
  const key = normalizeKey(leaf);
  const matched = TOPIC_MAP.get(key);
  if (matched) return matched[lang];
  return cleanSlugText(leaf) || leaf;
}

export function subtopicDisplayName(
  raw: string | null | undefined,
  lang: "en" | "bn" = "bn",
): string {
  return topicDisplayName(raw, lang);
}

/** Stable canonical id for grouping/merging. Unknown values keep a safe key. */
export function canonicalSubjectId(raw: string | number | null | undefined): string {
  const entry = canonicalSubject(raw);
  if (entry) return entry.canonicalId;
  const value = raw == null ? "" : String(raw);
  return normalizeKey(value).replace(/\s+/g, "-") || "unknown";
}

export function canonicalSlug(raw: string | number | null | undefined): string {
  return canonicalSubject(raw)?.slug ?? canonicalSubjectId(raw);
}
