/**
 * Client-safe canonical taxonomy helpers — re-exports the single canonical
 * source from `~backend/taxonomy/canonical` (no Node-only imports).
 */
export {
  type LocalizedName,
  type SubjectAlias,
  cleanSlugText,
  isRawSlug,
  canonicalSubject,
  subjectDisplayName,
  topicDisplayName,
  subtopicDisplayName,
  canonicalSubjectId,
  canonicalSlug,
} from "~backend/taxonomy/canonical";
