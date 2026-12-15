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
      "bangla",
      "Bangla",
      "Bangla Language & Literature",
      "বাংলা",
    ],
  },
  {
    canonicalId: "english",
    slug: "english",
    displayName: { en: "English Language & Literature", bn: "ইংরেজি ভাষা ও সাহিত্য" },
    aliases: [
      "02_English_.Language_and_Literature",
      "02 English Language and Literature",
      "English Language & Literature",
      "English Language and Literature",
      "English",
      "english",
      "ইংরেজি",
      "ইংরেজি ভাষা ও সাহিত্য",
    ],
  },
  {
    canonicalId: "international-affairs",
    slug: "international-affairs",
    displayName: { en: "International Affairs", bn: "আন্তর্জাতিক সম্পর্ক" },
    aliases: [
      "International Affairs",
      "international affairs",
      "আন্তর্জাতিক সম্পর্ক",
      "আন্তর্জাতিক বিষয়",
    ],
  },
  {
    canonicalId: "mathematics",
    slug: "mathematics",
    displayName: { en: "Mathematics", bn: "গণিত" },
    aliases: ["Part_04_জ্যামিতি", "Part 04 জ্যামিতি", "জ্যামিতি", "Geometry", "গণিত", "Mathematics"],
  },
];

const ALIAS_TO_CANONICAL = new Map<string, SubjectAlias>();
for (const entry of SUBJECT_ALIASES) {
  for (const alias of [entry.canonicalId, entry.slug, ...entry.aliases]) {
    ALIAS_TO_CANONICAL.set(normalizeKey(alias), entry);
  }
}

function normalizeKey(value: string): string {
  return value
    .replace(/^\d+[\s_-]*/, "") // strip leading "01_" / "Part_04_" numbering
    .replace(/^part[\s_-]*/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("bn-BD");
}

/** True when a raw value is a folder/DB slug rather than a display name. */
export function isRawSlug(value: string): boolean {
  return /^\d+[\s_-]/u.test(value) || /^part[\s_-]*/iu.test(value) || /[_-]/u.test(value);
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
    // Unknown value: keep it readable but strip raw folder syntax.
    return isRawSlug(value) ? value.replace(/^\d+[\s_-]*/, "").replace(/[_-]+/g, " ") : value;
  }
  return entry.displayName[lang];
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
