import type { PracticeSubjectTreeDTO, PracticeTreeNodeDTO } from "~backend/services/practice-engine";

export type TriState = "checked" | "indeterminate" | "unchecked";

export type TreeSelectionMap = Record<number, Set<string>>;

const SUBJECT_FALLBACK_PREFIX = "__subject__:";

export function getNodeLeafPaths(node: PracticeTreeNodeDTO): string[] {
  if (node.children.length === 0) return [node.path];
  return node.children.flatMap((c) => getNodeLeafPaths(c));
}

export function getSubjectLeafPaths(subject: PracticeSubjectTreeDTO): string[] {
  if (subject.children.length === 0) return [`${SUBJECT_FALLBACK_PREFIX}${subject.id}`];
  return subject.children.flatMap((c) => getNodeLeafPaths(c));
}

export function computeTriState(leafPaths: string[], selected: Set<string> | undefined): TriState {
  if (leafPaths.length === 0 || !selected || selected.size === 0) return "unchecked";
  let checkedCount = 0;
  for (const p of leafPaths) {
    if (selected.has(p)) checkedCount += 1;
  }
  if (checkedCount === 0) return "unchecked";
  if (checkedCount === leafPaths.length) return "checked";
  return "indeterminate";
}

export function getNodeTriState(node: PracticeTreeNodeDTO, selected: Set<string> | undefined): TriState {
  return computeTriState(getNodeLeafPaths(node), selected);
}

export function getSubjectTriState(subject: PracticeSubjectTreeDTO, selected: Set<string> | undefined): TriState {
  return computeTriState(getSubjectLeafPaths(subject), selected);
}

export function toggleLeafPathsInMap(
  current: TreeSelectionMap,
  subjectId: number,
  pathsToToggle: string[],
  forceChecked?: boolean,
): TreeSelectionMap {
  const existing = new Set(current[subjectId] ?? []);
  const allChecked = pathsToToggle.length > 0 && pathsToToggle.every((p) => existing.has(p));
  const shouldCheck = forceChecked !== undefined ? forceChecked : !allChecked;

  for (const p of pathsToToggle) {
    if (shouldCheck) existing.add(p);
    else existing.delete(p);
  }

  const next: TreeSelectionMap = { ...current };
  if (existing.size === 0) {
    delete next[subjectId];
  } else {
    next[subjectId] = existing;
  }
  return next;
}

export function toggleNodeInMap(
  current: TreeSelectionMap,
  subjectId: number,
  node: PracticeTreeNodeDTO,
): TreeSelectionMap {
  return toggleLeafPathsInMap(current, subjectId, getNodeLeafPaths(node));
}

export function toggleSubjectInMap(
  current: TreeSelectionMap,
  subject: PracticeSubjectTreeDTO,
): TreeSelectionMap {
  const leafPaths = getSubjectLeafPaths(subject);
  const state = getSubjectTriState(subject, current[subject.id]);
  return toggleLeafPathsInMap(current, subject.id, leafPaths, state !== "checked");
}

export function countAvailableForSelection(
  subjects: PracticeSubjectTreeDTO[],
  selection: TreeSelectionMap,
): number {
  let total = 0;
  for (const subject of subjects) {
    const selected = selection[subject.id];
    if (!selected || selected.size === 0) continue;
    if (subject.children.length === 0) {
      if (selected.has(`${SUBJECT_FALLBACK_PREFIX}${subject.id}`)) {
        total += subject.questionCount;
      }
      continue;
    }
    const visit = (node: PracticeTreeNodeDTO) => {
      if (node.children.length === 0) {
        if (selected.has(node.path)) total += node.questionCount;
        return;
      }
      for (const c of node.children) visit(c);
    };
    for (const c of subject.children) visit(c);
  }
  return total;
}

export function countSelectedLeafCount(selection: TreeSelectionMap): number {
  let count = 0;
  for (const set of Object.values(selection)) {
    count += set.size;
  }
  return count;
}

export function serializeTreeSelection(
  subjects: PracticeSubjectTreeDTO[],
  selection: TreeSelectionMap,
): Array<{ subjectId: number; paths: string[] }> {
  const out: Array<{ subjectId: number; paths: string[] }> = [];
  for (const subject of subjects) {
    const selected = selection[subject.id];
    if (!selected || selected.size === 0) continue;
    const allLeaves = getSubjectLeafPaths(subject);
    if (selected.size >= allLeaves.length && allLeaves.every((p) => selected.has(p))) {
      // Whole subject selected
      out.push({ subjectId: subject.id, paths: [] });
    } else {
      out.push({
        subjectId: subject.id,
        paths: [...selected].filter((p) => !p.startsWith(SUBJECT_FALLBACK_PREFIX)),
      });
    }
  }
  return out;
}
