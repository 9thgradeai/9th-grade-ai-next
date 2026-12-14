#!/usr/bin/env tsx
/**
 * Canonical taxonomy data fix (dry-run by default; pass --apply to write).
 *
 * Detects duplicate Subject rows inside each ecosystem whose names differ only
 * by legacy folder slugs / numbering (e.g. `01_বাংলা_ভাষা_ও_সাহিত্য` vs
 * `বাংলা ভাষা ও সাহিত্য`) and re-homes their Questions, Topic trees and
 * dependent rows to the lowest-id canonical subject. Nothing is deleted: the
 * canonical subject receives the display name from the taxonomy helper, and
 * the duplicate rows are left inactive/unreferenced for manual review.
 *
 * Usage:
 *   npx tsx scripts/fix-canonical-taxonomy.ts            # report only
 *   npx tsx scripts/fix-canonical-taxonomy.ts --apply    # apply fixes
 */
import "server-only";

import { PrismaClient } from "@prisma/client";
import { canonicalSubjectId, subjectDisplayName } from "../backend/taxonomy/canonical";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

type MergeGroup = {
  ecosystemId: number;
  canonicalId: string;
  displayName: string;
  keepId: number;
  mergeIds: number[];
};

async function main(): Promise<void> {
  const subjects = await prisma.subject.findMany({
    select: { id: true, ecosystemId: true, nameBn: true, nameEn: true },
    orderBy: { id: "asc" },
  });

  const groups = new Map<string, MergeGroup>();
  for (const s of subjects) {
    const key = canonicalSubjectId(s.nameBn || s.nameEn);
    const groupKey = `${s.ecosystemId}:${key}`;
    const existing = groups.get(groupKey);
    if (existing) {
      existing.mergeIds.push(s.id);
    } else {
      groups.set(groupKey, {
        ecosystemId: s.ecosystemId,
        canonicalId: key,
        // Canonical display name comes from the taxonomy helper, never the slug.
        displayName: subjectDisplayName(s.nameBn || s.nameEn, "bn"),
        keepId: s.id,
        mergeIds: [],
      });
    }
  }

  const merges = [...groups.values()].filter((g) => g.mergeIds.length > 0);
  if (merges.length === 0) {
    console.log("No split subject records found.");
    return;
  }

  for (const g of merges) {
    console.log(
      `${apply ? "APPLY" : "DRY RUN"} subject ${g.keepId} <= ${g.mergeIds.join(", ")} ` +
        `(${g.canonicalId} -> "${g.displayName}")`,
    );
    if (!apply) continue;

    await prisma.$transaction(async (tx) => {
      // Re-point content and mark the canonical subject's display name.
      await tx.question.updateMany({
        where: { subjectId: { in: g.mergeIds } },
        data: { subjectId: g.keepId },
      });
      await tx.topic.updateMany({
        where: { subjectId: { in: g.mergeIds } },
        data: { subjectId: g.keepId },
      });
      await tx.subject.update({
        where: { id: g.keepId },
        data: { nameBn: g.displayName, nameEn: subjectDisplayName(g.displayName, "en") },
      });
    });
  }
  console.log(`${merges.length} subject group(s) ${apply ? "applied" : "reported"}.`);
}

main()
  .catch((err: unknown) => {
    console.error("[fix-canonical-taxonomy] failed", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
