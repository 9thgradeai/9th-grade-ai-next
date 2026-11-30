/**
 * Regenerates CHECKSUMS.sha256 and MANIFEST.json for the all-subjects evidence
 * directory after any artifact change (repairs, triage resume, report edits).
 * Read-only with respect to the database and all evidence artifacts other than
 * the two generated index files.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(
  process.cwd(),
  process.env.AUDIT_ROOT ?? "reports/question-bank-forensic-audit/all-subjects-quality-audit",
);

async function walk(dir: string, base: string, out: string[]): Promise<void> {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full);
    if (entry.isDirectory()) await walk(full, base, out);
    else if (entry.isFile() && rel !== "CHECKSUMS.sha256") out.push(rel);
  }
}

async function sha256(filePath: string): Promise<string> {
  return createHash("sha256").update(await readFile(filePath)).digest("hex");
}

async function main(): Promise<void> {
  const files: string[] = [];
  await walk(ROOT, ROOT, files);
  const applyLogPath = path.join(ROOT, "REPAIR-APPLY-LOG.jsonl");
  let repairedQuestions = 0;
  let repairClasses: Record<string, number> = {};
  try {
    for (const line of (await readFile(applyLogPath, "utf8")).trim().split("\n")) {
      if (!line) continue;
      repairedQuestions += 1;
      const entry = JSON.parse(line) as { changes: Array<{ class: string }> };
      for (const change of entry.changes) repairClasses[change.class] = (repairClasses[change.class] ?? 0) + 1;
    }
  } catch { /* no repairs applied in this evidence set */ }

  const triageDir = path.join(ROOT, "ai-triage");
  const checkpoint: Record<string, unknown> = { status: "NOT_STARTED" };
  try {
    const progress = JSON.parse(await readFile(path.join(triageDir, "progress-P0.json"), "utf8")) as Record<string, unknown>;
    const resultFiles = (await readdir(path.join(triageDir, "results"))).filter((name) => name.endsWith(".jsonl"));
    let rows = 0;
    const agreement: Record<string, number> = {};
    for (const file of resultFiles) {
      for (const line of (await readFile(path.join(triageDir, "results", file), "utf8")).trim().split("\n")) {
        if (!line) continue;
        const record = JSON.parse(line) as { agreement?: string };
        rows += 1;
        const key = record.agreement ?? "UNKNOWN";
        agreement[key] = (agreement[key] ?? 0) + 1;
      }
    }
    Object.assign(checkpoint, {
      queue: "P0",
      completedBatches: progress.completedBatches ?? 0,
      failedBatches: progress.failedBatches ?? 0,
      rows,
      agreement,
      status: typeof progress.status === "string" && progress.status !== ""
        ? progress.status
        : rows >= Number(progress.totalSelectedRows ?? Infinity) ? "COMPLETE" : "IN_PROGRESS",
      resumable: true,
    });
  } catch { /* no triage checkpoint */ }

  // Raw 110 MB snapshots are gitignored (GitHub 100 MB file limit); their
  // deterministic gzip copies are hashed and committed instead.
  const omittedFromChecksums = ["inventory-full.json", "post-repair/inventory-full.json"];
  const checksumFiles = files.filter((rel) => !omittedFromChecksums.includes(rel));

  const summaryPath = path.join(ROOT, "inventory-summary.json");
  const summary = JSON.parse(await readFile(summaryPath, "utf8")) as { inventoryCsvSha256: string };
  const manifest = {
    generatedAt: new Date().toISOString(),
    purpose: "All-subjects MCQ forensic audit evidence (read-only phase + authorized repairs + AI triage)",
    requiredReports: 20,
    files: checksumFiles.length + 2,
    largeFiles: {
      "COMPLETE-DATABASE-INVENTORY.csv": {
        onDiskSha256: await sha256(path.join(ROOT, "COMPLETE-DATABASE-INVENTORY.csv")),
        contentSha256: summary.inventoryCsvSha256,
        note: "contentSha256 excludes trailing newline; onDiskSha256 includes it",
      },
      "inventory-full.json.gz": {
        onDiskSha256: await sha256(path.join(ROOT, "inventory-full.json.gz")),
        note: "frozen pre-repair rollback baseline; deterministic gzip of the 110 MB raw snapshot (GitHub 100 MB file limit)",
      },
      "post-repair/inventory-full.json.gz": {
        onDiskSha256: await sha256(path.join(ROOT, "post-repair", "inventory-full.json.gz")),
        note: "post-repair verification snapshot; deterministic gzip of the 110 MB raw snapshot",
      },
    },
    inventoryCsvSha256: summary.inventoryCsvSha256,
    repairsApplied: repairedQuestions,
    repairClasses,
    commits: 0,
    checksumNote: "CHECKSUMS.sha256 hashes on-disk bytes of every committed evidence file except itself; raw 110 MB inventory snapshots are gitignored and represented by deterministic .json.gz copies. inventory-summary.json hashes CSV content without the trailing newline.",
    omittedFromChecksums,
    triageCheckpoint: checkpoint,
  };
  await writeFile(path.join(ROOT, "MANIFEST.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  // Hash CHECKSUMS last so MANIFEST.json (written above) is covered too.
  const lines: string[] = [];
  for (const rel of checksumFiles) lines.push(`${await sha256(path.join(ROOT, rel))}  ${rel}`);
  await writeFile(path.join(ROOT, "CHECKSUMS.sha256"), `${lines.join("\n")}\n`, "utf8");
  console.log(JSON.stringify({ files: checksumFiles.length, repairedQuestions, repairClasses, triage: checkpoint }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
