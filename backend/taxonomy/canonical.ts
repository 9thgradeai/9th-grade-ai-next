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
  { aliases: ["Conditionals_and_Subjunctive", "Conditionals and Subjunctive"], displayName: { en: "Conditionals and Subjunctive", bn: "শর্তবিশেষ ওsubjunctive" } },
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

  // ── BCS Bangla grammar (new) ─────────────────────────────────────────────
  { aliases: ["ণCriterion-ষট्ठ_bিধan"], displayName: { en: "Noun-ness Rule", bn: "ণCriterion-ষট्ठ_bিধan" } },
  { aliases: ["বাগধারা_ও_প্রবাদ"], displayName: { en: "Proverb", bn: "বাগধারা_ও_প্রবাদ" } },
  { aliases: ["এক_কথায়_প্রকাশ"], displayName: { en: "In One Word", bn: "এক_কথায়_প্রকাশ" } },
  { aliases: ["যদি_চিহ্ন"], displayName: { en: "Interjection", bn: "যদি_চিহ্ন" } },
  { aliases: ["বাচ্য_ও_উক্তি"], displayName: { en: "Voice & Utterance", bn: "বাচ্য_ও_উক্তি" } },
  { aliases: ["কারক_ও_বিভক্তি"], displayName: { en: "Karak & Vibhakti", bn: "কারক_ও_বিভক্তি" } },
  { aliases: ["উপসর্গ"], displayName: { en: "Prefix", bn: "উপসর্গ" } },

  // ── BCS English (new) ───────────────────────────────────────────────────
  { aliases: ["Conditionals_and_Subjunctive", "Conditionals and Subjunctive"], displayName: { en: "Conditionals and Subjunctive", bn: "শর্তবিশেষ ওsubjunctive" } },
  { aliases: ["Narration_Direct_and_Indirect"], displayName: { en: "Narration: Direct and Indirect", bn: "গবেষণা_দirect_এবং_অিমল" } },
  { aliases: ["Words_Analogy"], displayName: { en: "Analogy", bn: "Analogy" } },
  { aliases: ["Words_One-Word_Substitution"], displayName: { en: "One-Word Substitution", bn: "One-Word Substitution" } },
  { aliases: ["Figures_of_Speech"], displayName: { en: "Figures of Speech", bn: "Figures of Speech" } },

  // ── BCS Bangladesh (new) ────────────────────────────────────────────────
  { aliases: ["৬_দফা_আন্দোলন_১৯৬৬"], displayName: { en: "Six-Point Movement 1966", bn: "৬_দফা_আন্দোলন_১৯৬৬" } },
  { aliases: ["১৯৭০_সালের_নির্বাচন"], displayName: { en: "1970 Election", bn: "১৯৭০_সালের_নির্বাচন" } },
  { aliases: ["ভৌগোলিক_নির্দেশক_GI_পণ্য"], displayName: { en: "Geographic Indicator Products", bn: "ভৌগোলিক_নির্দেশক_GI_পণ্য" } },
  { aliases: ["মেগা_প্রকল্প_ও_যোগাযোগ"], displayName: { en: "Mega Project & Communication", bn: "মেগা_প্রকল্প_ও_যোগাযোগ" } },

  // ── BCS ICT (new) ───────────────────────────────────────────────────────
  { aliases: ["লজিক_গেট_ও_বুলিয়ান_অ্যালজেবরা"], displayName: { en: "Logic Gates and Boolean Algebra", bn: "লজিক_গেট_ও_বুলিয়ান_অ্যালজেবরা" } },
  { aliases: ["কম্পিউটার_প্রোগ্রাম_প্রোগ্রামিং_ও_ফ্লোচার্ট"], displayName: { en: "Computer Program & Flowchart", bn: "কম্পিউটার_প্রোগ্রাম_প্রোগ্রামিং_ও_ফ্লোচার্ট" } },
  { aliases: ["ডেটাবেইস_সিস্টেম_SQL_ও_রিলেশনাল_ডেটাবেস"], displayName: { en: "Database System & Relational Database", bn: "ডেটাবেইস_সিস্টেম_SQL_ও_রিলেশনাল_ডেটাবেস" } },

  // ── BCS Math (new) ─────────────────────────────────────────────────────
  { aliases: ["গড়_ও_বয়স"], displayName: { en: "Average and Age", bn: "গড়_ও_বয়স" } },
  { aliases: ["কাজ_ও_সময়"], displayName: { en: "Work and Time", bn: "কাজ_ও_সময়" } },
  { aliases: ["নল_ও_চৌবাচ্চা"], displayName: { en: "Pipe and Cistern", bn: "নল_ও_চৌবাচ্চা" } },
  { aliases: ["গতিবেগ_নৌকা_ও_ট্রেন"], displayName: { en: "Speed of Boat and Train", bn: "গতি_গদা_ও_ট্রেন" } },
  { aliases: ["ত্রিকোণমিতি"], displayName: { en: "Trigonometry", bn: "ত্রিকোণমিতি" } },
  { aliases: ["স্থানাঙ্ক_জ্যামিতি"], displayName: { en: "Coordinate Geometry", bn: "স্থানাঙ্ক_জ্যামিতি" } },

  // ── Bank English (new) ─────────────────────────────────────────────────
  { aliases: ["Conditionals_Subjunctive_and_Inversion"], displayName: { en: "Conditionals, Subjunctive and Inversion", bn: "Conditionals_Subjunctive_and_Inversion" } },
  { aliases: ["Words_Vocabulary_Analogy"], displayName: { en: "Analogy", bn: "Analogy" } },
  { aliases: ["PART-I_Language_Comprehension_and_Usage"], displayName: { en: "Comprehension and Usage", bn: "PART-I_Language_Comprehension_and_Usage" } },
  { aliases: ["Reading_Comprehension_and_Cloze_Test"], displayName: { en: "Reading Comprehension and Cloze Test", bn: "Reading_Comprehension_and_Cloze_Test" } },
  { aliases: ["Figures_of_Speech_Simile_Metaphor_Irony"], displayName: { en: "Figures of Speech: Simile, Metaphor, Irony", bn: "Figures_of_Speech_Simile_Metaphor_Irony" } },

  // ── Bank Math (new) ─────────────────────────────────────────────────────
  { aliases: ["Averages_and_Age_Problems"], displayName: { en: "Averages and Age Problems", bn: "Averages_and_Age_Problems" } },
  { aliases: ["Partnership"], displayName: { en: "Partnership", bn: "Partnership" } },
  { aliases: ["Time_Work_Pipes_and_Cisterns"], displayName: { en: "Time, Work, Pipes and Cisterns", bn: "Time_Work_Pipes_and_Cisterns" } },
  { aliases: ["Speed_Distance_Trains_Boats_Streams"], displayName: { en: "Speed, Distance, Trains, Boats and Streams", bn: "Speed_Distance_Trains_Boats_Streams" } },
  { aliases: ["Trigonometry_and_Heights"], displayName: { en: "Trigonometry and Heights", bn: "Trigonometry_and_Heights" } },
  { aliases: ["Coordinate_Geometry_and_Matrices"], displayName: { en: "Coordinate Geometry and Matrices", bn: "Coordinate_Geometry_and_Matrices" } },

  // ── Bank Analytical (new) ───────────────────────────────────────────────
  { aliases: ["Coding_Decoding_and_Cryptarithmetic"], displayName: { en: "Coding, Decoding and Cryptarithmetic", bn: "Coding_Decoding_and_Cryptarithmetic" } },
  { aliases: ["Data_Interpretation_Charts_and_Tables"], displayName: { en: "Data Interpretation Charts and Tables", bn: "Data_Interpretation_Charts_and_Tables" } },

  // ── Bank ICT (new) ─────────────────────────────────────────────────────
  { aliases: ["Logic_Gates_and_Boolean_Algebra"], displayName: { en: "Logic Gates and Boolean Algebra", bn: "Logic_Gates_and_Boolean_Algebra" } },
  { aliases: ["06_Database_and_Programming_SQL_and_Relational_Databases"], displayName: { en: "SQL and Relational Databases", bn: "06_Database_and_Programming_SQL_and_Relational_Databases" } },
  { aliases: ["06_Database_and_Programming_Programming_SDLC_Flowcharts_and_Data_Structures"], displayName: { en: "Programming SDLC Flowcharts and Data Structures", bn: "06_Database_and_Programming_Programming_SDLC_Flowcharts_and_Data_Structures" } },

  // ── Bank Financial (new) ────────────────────────────────────────────────
  { aliases: ["Basel_III_CAMELS_and_NPL_Provisioning"], displayName: { en: "Basel III CAMELS and NPL Provisioning", bn: "Basel_III_CAMELS_and_NPL_Provisioning" } },
  { aliases: ["AML_CFT_BFIU_and_Banking_Laws"], displayName: { en: "AML CFT BFIU and Banking Laws", bn: "AML_CFT_BFIU_and_Banking_Laws" } },
  { aliases: ["Islamic_Banking_and_Sukuk"], displayName: { en: "Islamic Banking and Sukuk", bn: "Islamic_Banking_and_Sukuk" } },

  // ── Bank General Knowledge (new 07_General_Knowledge tree) ─────────────
  { aliases: ["07_General_Knowledge"], displayName: { en: "General Knowledge", bn: "07_General_Knowledge" } },
  { aliases: ["01_Bangladesh_Affairs"], displayName: { en: "Bangladesh Affairs", bn: "01_Bangladesh_Affairs" } },
  { aliases: ["History_of_Bengal_and_Liberation_War"], displayName: { en: "History of Bengal and Liberation War", bn: "History_of_Bengal_and_Liberation_War" } },
  { aliases: ["Constitution_Governance_and_Administration"], displayName: { en: "Constitution, Governance and Administration", bn: "Constitution_Governance_and_Administration" } },
  { aliases: ["Geography_Rivers_Borders_and_Mega-Projects"], displayName: { en: "Geography, Rivers, Borders and Mega-Projects", bn: "Geography_Rivers_Borders_and_Mega-Projects" } },
  { aliases: ["GI_Products_Culture_Heritage_and_National_Awards"], displayName: { en: "GI Products, Culture, Heritage and National Awards", bn: "GI_Products_Culture_Heritage_and_National_Awards" } },
  { aliases: ["02_International_Affairs"], displayName: { en: "International Affairs", bn: "02_International_Affairs" } },
  { aliases: ["International_Organizations_HQ_and_Summits"], displayName: { en: "International Organizations HQ and Summits", bn: "International_Organizations_HQ_and_Summits" } },
  { aliases: ["World_Geography_Capitals_Currencies_and_Straits"], displayName: { en: "World Geography: Capitals, Currencies and Straits", bn: "World_Geography_Capitals_Currencies_and_Straits" } },
  { aliases: ["Treaties_Conflicts_and_Geopolitics"], displayName: { en: "Treaties, Conflicts and Geopolitics", bn: "Treaties_Conflicts_and_Geopolitics" } },
  { aliases: ["03_Awards_Sports_and_Current_Affairs"], displayName: { en: "Awards, Sports and Current Affairs", bn: "03_Awards_Sports_and_Current_Affairs" } },
  { aliases: ["Nobel_Booker_and_International_Awards"], displayName: { en: "Nobel, Booker and International Awards", bn: "Nobel_Booker_and_International_Awards" } },
  { aliases: ["Sports_World_Cups_and_Olympics"], displayName: { en: "Sports, World Cups and Olympics", bn: "Sports_World_Cups_and_Olympics" } },
  { aliases: ["Important_Days_Books_and_Authors"], displayName: { en: "Important Days, Books and Authors", bn: "Important_Days_Books_and_Authors" } },
  { aliases: ["04_General_Science_and_Environment"], displayName: { en: "General Science and Environment", bn: "04_General_Science_and_Environment" } },
  { aliases: ["Human_Body_Vitamins_Blood_and_Diseases"], displayName: { en: "Human Body, Vitamins, Blood and Diseases", bn: "Human_Body_Vitamins_Blood_and_Diseases" } },
  { aliases: ["Climate_Ozone_Greenhouse_and_Space"], displayName: { en: "Climate, Ozone, Greenhouse and Space", bn: "Climate_Ozone_Greenhouse_and_Space" } },
  { aliases: ["Physics_Chemistry_Units_and_Inventions"], displayName: { en: "Physics, Chemistry, Units and Inventions", bn: "Physics_Chemistry_Units_and_Inventions" } },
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
