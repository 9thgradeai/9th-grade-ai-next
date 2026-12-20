import "server-only";

import fs from "node:fs";
import path from "node:path";

import { prisma } from "~backend/db";
import { InternalServerError } from "~backend/errors";
import { resolveEcosystemId } from "~backend/services/ecosystem";
import {
  canonicalSubjectId,
  subjectDisplayName,
  topicDisplayName,
} from "~backend/taxonomy/canonical";

export type PracticeDifficultyFilter = "ALL" | "EASY" | "MEDIUM" | "HARD";

export type PracticeTreeFilters = {
  ecosystem?: string | null;
  difficulty?: PracticeDifficultyFilter;
  pyqOnly?: boolean;
  unseenOnly?: boolean;
  weakOnly?: boolean;
};

export type PracticeTreeNodeDTO = {
  id: number;
  path: string;
  nameEn: string;
  nameBn: string;
  depth: number;
  questionCount: number;
  totalCount: number;
  attempted: number;
  correct: number;
  accuracyPct: number | null;
  isWeak: boolean;
  children: PracticeTreeNodeDTO[];
};

export type PracticeSubjectTreeDTO = {
  id: number;
  canonicalId: string;
  nameEn: string;
  nameBn: string;
  icon: string;
  color: string;
  bg: string;
  questionCount: number;
  totalCount: number;
  attempted: number;
  correct: number;
  accuracyPct: number | null;
  isWeak: boolean;
  children: PracticeTreeNodeDTO[];
};

export type OfficialMockBlueprintDTO = {
  id: "bcs-preliminary" | "bank-officer" | "ntrca-9th";
  ecosystem: "BCS" | "BANGLADESH_BANK";
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  totalQuestions: number;
  durationSec: number;
  negativeMarks: number;
  positiveMarks: number;
  availableCount: number;
};

export type PracticeConfigResponseDTO = {
  subjects: PracticeSubjectTreeDTO[];
  totalAvailable: number;
  totalUnfiltered: number;
  officialBlueprints: OfficialMockBlueprintDTO[];
  filters: {
    ecosystem: string | null;
    difficulty: PracticeDifficultyFilter;
    pyqOnly: boolean;
    unseenOnly: boolean;
    weakOnly: boolean;
  };
};

type ProgressAgg = {
  attempted: number;
  correct: number;
  seenMatchingFilter: number;
};

function computeAccuracy(attempted: number, correct: number): number | null {
  if (attempted <= 0) return null;
  return Math.round((correct / attempted) * 100);
}

type TaxNode = { name: string; children?: TaxNode[] };

function normalizeKey(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function loadCanonicalTaxonomy(ecosystemCode: string | null): TaxNode | null {
  const file =
    ecosystemCode === "BANGLADESH_BANK"
      ? "bb-taxonomy.json"
      : ecosystemCode === "BCS"
        ? "taxonomy.json"
        : null;
  if (!file) return null;
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "database", "data", file), "utf8");
    return JSON.parse(raw) as TaxNode;
  } catch {
    return null;
  }
}

function canonicalSubjectNode(root: TaxNode | null, subjectName: string): TaxNode | null {
  if (!root?.children) return null;
  const target = canonicalSubjectId(subjectName);
  return (
    root.children.find((c) => canonicalSubjectId(c.name) === target) ??
    root.children.find((c) => normalizeKey(c.name) === normalizeKey(subjectName)) ??
    null
  );
}

function buildAllowedPathIndex(subjectNode: TaxNode): Set<string> {
  // Keys are normalized display/topic names by depth path (level1/level2/...)
  const allowed = new Set<string>();
  const walk = (node: TaxNode, parts: string[]) => {
    if (parts.length > 0) allowed.add(parts.map(normalizeKey).join("/"));
    for (const child of node.children ?? []) {
      walk(child, [...parts, child.name]);
    }
  };
  for (const top of subjectNode.children ?? []) walk(top, [top.name]);
  return allowed;
}

function topicPathMatchesCanonical(topicPath: string, subjectName: string, allowed: Set<string>): boolean {
  // Topic.path in DB is usually "Subject/..."; also tolerate paths without subject prefix.
  const raw = topicPath.split("/").map((p) => p.trim()).filter(Boolean);
  if (raw.length === 0) return false;
  const candidates: string[][] = [raw];
  if (raw.length > 1 && (canonicalSubjectId(raw[0]) === canonicalSubjectId(subjectName) || normalizeKey(raw[0]) === normalizeKey(subjectName))) {
    candidates.push(raw.slice(1));
  }
  // Also tolerate numeric-prefixless subject match as first segment.
  if (raw.length > 1) candidates.push(raw.slice(1));

  for (const parts of candidates) {
    const key = parts.map(normalizeKey).join("/");
    if (allowed.has(key)) return true;
    // allow DB nodes that are ancestors of canonical leaves (topic level present)
    for (const a of allowed) {
      if (a === key || a.startsWith(key + "/") || key.startsWith(a + "/")) return true;
    }
  }
  return false;
}

/**
 * Returns the canonical Subject -> Topic -> Subtopic tree with exact
 * filtered question counts (matching Question Bank 1:1 when pyqOnly=true)
 * and per-user historical accuracy badges.
 */
export async function getPracticeConfigTree(
  userId: string | null,
  filters: PracticeTreeFilters = {},
): Promise<PracticeConfigResponseDTO> {
  const difficulty: PracticeDifficultyFilter =
    filters.difficulty && ["ALL", "EASY", "MEDIUM", "HARD"].includes(filters.difficulty)
      ? filters.difficulty
      : "ALL";
  const pyqOnly = Boolean(filters.pyqOnly);
  const unseenOnly = Boolean(filters.unseenOnly);
  const weakOnly = Boolean(filters.weakOnly);
  const ecosystemCode = filters.ecosystem ?? null;

  try {
    const ecosystemId = ecosystemCode ? await resolveEcosystemId(ecosystemCode) : undefined;
    const subjectWhere = ecosystemId ? { ecosystemId } : {};
    const canonicalRoot = loadCanonicalTaxonomy(ecosystemCode);

    const subjectsRaw = await prisma.subject.findMany({
      where: subjectWhere,
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });

    // Keep only canonical subjects for the selected ecosystem to prevent
    // duplicate/legacy DB rows from polluting the Practice taxonomy.
    const subjects = canonicalRoot
      ? subjectsRaw.filter((s) => canonicalSubjectNode(canonicalRoot, s.nameBn || s.nameEn) !== null)
      : subjectsRaw;

    const subjectIds = subjects.map((s) => s.id);
    const topicRows = await prisma.topic.findMany({
      where: subjectIds.length > 0 ? { subjectId: { in: subjectIds } } : undefined,
      orderBy: [{ subjectId: "asc" }, { sortOrder: "asc" }, { id: "asc" }],
    });

    const baseWhere = {
      active: true,
      ...(subjectIds.length > 0 ? { subjectId: { in: subjectIds } } : {}),
    };

    const filteredWhere = {
      ...baseWhere,
      ...(difficulty !== "ALL" ? { difficulty } : {}),
      ...(pyqOnly ? { paperId: { not: null } } : {}),
    };

    const [totalRows, filteredRows, userProgressRows, allEcoCounts] = await Promise.all([
      prisma.question.groupBy({
        by: ["subjectId", "path"],
        _count: { _all: true },
        where: baseWhere,
      }),
      prisma.question.groupBy({
        by: ["subjectId", "path"],
        _count: { _all: true },
        where: filteredWhere,
      }),
      userId
        ? prisma.userQuestionProgress.findMany({
            where: { userId },
            select: { questionId: true, totalAttempts: true, correctAttempts: true },
          })
        : Promise.resolve([]),
      prisma.question.groupBy({
        by: ["ecosystemId"],
        _count: { _all: true },
        where: { active: true },
      }),
    ]);

    // Map user progress onto (subjectId, path) leaves
    const progressByLeaf = new Map<string, ProgressAgg>();
    if (userProgressRows.length > 0) {
      const progressByQid = new Map(
        userProgressRows.map((p) => [p.questionId, p]),
      );
      const seenQuestions = await prisma.question.findMany({
        where: {
          id: { in: userProgressRows.map((p) => p.questionId) },
          active: true,
          ...(subjectIds.length > 0 ? { subjectId: { in: subjectIds } } : {}),
        },
        select: {
          id: true,
          subjectId: true,
          path: true,
          difficulty: true,
          paperId: true,
        },
      });
      for (const q of seenQuestions) {
        const p = progressByQid.get(q.id);
        if (!p) continue;
        const key = `${q.subjectId}::${q.path}`;
        const cur = progressByLeaf.get(key) ?? {
          attempted: 0,
          correct: 0,
          seenMatchingFilter: 0,
        };
        cur.attempted += p.totalAttempts;
        cur.correct += p.correctAttempts;
        const matchesDiff = difficulty === "ALL" || q.difficulty === difficulty;
        const matchesPyq = !pyqOnly || q.paperId !== null;
        if (matchesDiff && matchesPyq) {
          cur.seenMatchingFilter += 1;
        }
        progressByLeaf.set(key, cur);
      }
    }

    const totalByLeaf = new Map<string, number>();
    for (const r of totalRows) {
      totalByLeaf.set(`${r.subjectId}::${r.path}`, r._count._all);
    }

    const filteredByLeaf = new Map<string, number>();
    for (const r of filteredRows) {
      const key = `${r.subjectId}::${r.path}`;
      const rawCount = r._count._all;
      const seenMatch = unseenOnly ? (progressByLeaf.get(key)?.seenMatchingFilter ?? 0) : 0;
      filteredByLeaf.set(key, Math.max(0, rawCount - seenMatch));
    }

    // Build recursive tree first, then fold deeper than 3 levels into Subtopics
    type RawTopic = (typeof topicRows)[number];
    const buildRawNode = (
      topic: RawTopic,
      childrenByParent: Map<string, RawTopic[]>,
    ): PracticeTreeNodeDTO | null => {
      const kids = (childrenByParent.get(String(topic.id)) ?? [])
        .map((c) => buildRawNode(c, childrenByParent))
        .filter((n): n is PracticeTreeNodeDTO => n !== null);

      const leafKey = `${topic.subjectId}::${topic.path}`;
      const directTotal = totalByLeaf.get(leafKey) ?? 0;
      const directFiltered = filteredByLeaf.get(leafKey) ?? 0;
      const directProg = progressByLeaf.get(leafKey);

      const totalCount = directTotal + kids.reduce((sum, c) => sum + c.totalCount, 0);

      const attempted =
        (directProg?.attempted ?? 0) + kids.reduce((sum, c) => sum + c.attempted, 0);
      const correct =
        (directProg?.correct ?? 0) + kids.reduce((sum, c) => sum + c.correct, 0);
      const accuracyPct = computeAccuracy(attempted, correct);
      const isWeak = accuracyPct !== null && accuracyPct < 60;

      let questionCount = directFiltered + kids.reduce((sum, c) => sum + c.questionCount, 0);
      if (weakOnly && kids.length === 0 && !isWeak) {
        questionCount = 0;
      } else if (weakOnly && kids.length > 0) {
        const directWeakCount = isWeak ? directFiltered : 0;
        questionCount = directWeakCount + kids.reduce((sum, c) => sum + c.questionCount, 0);
      }

      return {
        id: topic.id,
        path: topic.path,
        nameEn: topicDisplayName(topic.name || topic.path, "en"),
        nameBn: topicDisplayName(topic.name || topic.path, "bn"),
        depth: topic.depth,
        questionCount,
        totalCount,
        attempted,
        correct,
        accuracyPct,
        isWeak,
        children: kids,
      };
    };

    // Collapse any grandchildren deeper than Subtopic (Level 3) so UI shows clean
    // Subject (L1) -> Topic (L2) -> Subtopic (L3), while preserving subtree counts.
    const normalizeToSubtopics = (nodes: PracticeTreeNodeDTO[]): PracticeTreeNodeDTO[] =>
      nodes.map((topicNode) => ({
        ...topicNode,
        children: topicNode.children.map((subtopicNode) => ({
          ...subtopicNode,
          children: [],
        })),
      }));

    const subjectTrees: PracticeSubjectTreeDTO[] = subjects
      .map((s) => {
        const subjectTopics = topicRows.filter((t) => t.subjectId === s.id);
        const childrenByParent = new Map<string, RawTopic[]>();
        const roots: RawTopic[] = [];
        for (const t of subjectTopics) {
          if (t.parentId === null) {
            roots.push(t);
          } else {
            const k = String(t.parentId);
            const list = childrenByParent.get(k) ?? [];
            list.push(t);
            childrenByParent.set(k, list);
          }
        }

        const rawChildren = roots
          .map((r) => buildRawNode(r, childrenByParent))
          .filter((n): n is PracticeTreeNodeDTO => n !== null);

        const normalizedChildren = normalizeToSubtopics(rawChildren);
        const totalCount =
          normalizedChildren.length > 0
            ? normalizedChildren.reduce((sum, n) => sum + n.totalCount, 0)
            : (totalByLeaf.get(`${s.id}::`) ?? 0);
        const questionCount =
          normalizedChildren.length > 0
            ? normalizedChildren.reduce((sum, n) => sum + n.questionCount, 0)
            : (filteredByLeaf.get(`${s.id}::`) ?? 0);
        const attempted = normalizedChildren.reduce((sum, n) => sum + n.attempted, 0);
        const correct = normalizedChildren.reduce((sum, n) => sum + n.correct, 0);
        const accuracyPct = computeAccuracy(attempted, correct);

        return {
          id: s.id,
          canonicalId: canonicalSubjectId(s.nameBn || s.nameEn),
          nameEn: subjectDisplayName(s.nameEn || s.nameBn, "en"),
          nameBn: subjectDisplayName(s.nameBn || s.nameEn, "bn"),
          icon: s.icon,
          color: s.color ?? "text-emerald-400",
          bg: s.bg ?? "bg-emerald-500/10",
          questionCount,
          totalCount,
          attempted,
          correct,
          accuracyPct,
          isWeak: accuracyPct !== null && accuracyPct < 60,
          children: normalizedChildren,
        };
      });

    const ecoTotalMap = new Map(allEcoCounts.map((r) => [r.ecosystemId, r._count._all]));
    const bcsPool = ecoTotalMap.get(1) ?? subjectTrees.reduce((sum, s) => sum + s.totalCount, 0);
    const bankPool = ecoTotalMap.get(2) ?? bcsPool;

    const officialBlueprints: OfficialMockBlueprintDTO[] = [
      {
        id: "bcs-preliminary",
        ecosystem: "BCS",
        titleEn: "BCS Preliminary Full Mock",
        titleBn: "বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ মক",
        subtitleEn: "200 MCQ · 120m · -0.50 negative marking",
        subtitleBn: "২০০টি প্রশ্ন · ১২০ মিনিট · -০.৫০ নেগেটিভ",
        totalQuestions: 200,
        durationSec: 120 * 60,
        negativeMarks: 0.5,
        positiveMarks: 1,
        availableCount: Math.min(200, bcsPool),
      },
      {
        id: "bank-officer",
        ecosystem: "BANGLADESH_BANK",
        titleEn: "Bangladesh Bank Officer / AD",
        titleBn: "বাংলাদেশ ব্যাংক অফিসার / এডি মক",
        subtitleEn: "100 MCQ · 60m · -0.25 negative marking",
        subtitleBn: "১০০টি প্রশ্ন · ৬০ মিনিট · -০.২৫ নেগেটিভ",
        totalQuestions: 100,
        durationSec: 60 * 60,
        negativeMarks: 0.25,
        positiveMarks: 1,
        availableCount: Math.min(100, bankPool),
      },
      {
        id: "ntrca-9th",
        ecosystem: "BCS",
        titleEn: "NTRCA & 9th-Grade Recruitment",
        titleBn: "এনটিআরসিএ ও ৯ম গ্রেড নিয়োগ মক",
        subtitleEn: "100 MCQ · 60m · -0.25 negative marking",
        subtitleBn: "১০০টি প্রশ্ন · ৬০ মিনিট · -০.২৫ নেগেটিভ",
        totalQuestions: 100,
        durationSec: 60 * 60,
        negativeMarks: 0.25,
        positiveMarks: 1,
        availableCount: Math.min(100, bcsPool),
      },
    ];

    return {
      subjects: subjectTrees,
      totalAvailable: subjectTrees.reduce((sum, s) => sum + s.questionCount, 0),
      totalUnfiltered: subjectTrees.reduce((sum, s) => sum + s.totalCount, 0),
      officialBlueprints,
      filters: {
        ecosystem: ecosystemCode,
        difficulty,
        pyqOnly,
        unseenOnly,
        weakOnly,
      },
    };
  } catch {
    throw new InternalServerError("Failed to fetch practice configuration tree.");
  }
}
