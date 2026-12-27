import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();
const TARGET_SUBJECT_IDS = [4958, 4959, 4960, 4961, 4962, 4963, 3877];

function makeSlug(subjectId: number, pathStr: string): string {
  const hash = crypto.createHash("md5").update(`${subjectId}:${pathStr}`).digest("hex").slice(0, 8);
  const tail = pathStr.split("/").pop() || "node";
  const clean = tail.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "topic";
  return `${subjectId}-${clean}-${hash}`;
}

async function main() {
  for (const subjectId of TARGET_SUBJECT_IDS) {
    const existing = await prisma.topic.findMany({ where: { subjectId } });
    const byPath = new Map(existing.map((t) => [t.path, t]));

    const qGroups = await prisma.question.groupBy({
      by: ["path"],
      where: { subjectId, active: true },
      _count: { _all: true },
    });

    let created = 0;
    const directCounts = new Map<string, number>();

    for (const g of qGroups) {
      const fullPath = (g.path || "").trim();
      if (!fullPath) continue;
      directCounts.set(fullPath, (directCounts.get(fullPath) || 0) + g._count._all);

      const parts = fullPath.split("/").filter(Boolean);
      let acc = "";
      let parentId: number | null = null;

      for (let i = 0; i < parts.length; i++) {
        acc = i === 0 ? parts[i] : `${acc}/${parts[i]}`;
        let node = byPath.get(acc);
        if (!node) {
          node = await prisma.topic.create({
            data: {
              subjectId,
              parentId,
              name: parts[i],
              path: acc,
              slug: makeSlug(subjectId, acc),
              depth: i + 1,
              sortOrder: i,
              questionCount: 0,
            },
          });
          byPath.set(acc, node);
          created++;
        }
        parentId = node.id;
      }
    }

    for (const [tPath, node] of byPath.entries()) {
      const cnt = directCounts.get(tPath) || 0;
      if (node.questionCount !== cnt) {
        await prisma.topic.update({
          where: { id: node.id },
          data: { questionCount: cnt },
        });
      }
    }

    console.log(`Subject ${subjectId}: created ${created} missing topic nodes | total nodes = ${byPath.size}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
