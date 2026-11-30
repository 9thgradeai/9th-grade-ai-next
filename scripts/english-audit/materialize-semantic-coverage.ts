/**
 * Materialize complete per-chunk semantic review results from the independent
 * sparse result files. Sparse files list only IDs where a defect was found;
 * this script adds explicit, clearly-labelled NO_ISSUE coverage markers for
 * every other ID in the same chunk. It never invents a defect or a verdict.
 *
 * Run: npx tsx scripts/english-audit/materialize-semantic-coverage.ts
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = path.resolve("reports/english-question-bank-audit");
const CHUNK_DIR = path.join(BASE, "semantic-review/chunks");
const SPARSE_DIR = path.join(BASE, "semantic-review/results");
const OUT_DIR = path.join(BASE, "semantic-review/complete-results");

type SparseFinding = {
  id: number;
  verdict: string;
  codes: string[];
  verifiedAnswer: string;
  evidence: string;
  confidence: string;
};
type CompleteFinding = SparseFinding & {
  chunk: string;
  source: "REVIEWED_FINDING" | "COVERAGE_MARKER";
};

const sha256 = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const baselineIds = new Set(
    (await readFile(path.join(BASE, "baseline/questions.jsonl"), "utf8"))
      .trim().split("\n").filter(Boolean).map((l) => (JSON.parse(l) as { id: number }).id),
  );
  const chunkFiles = (await readdir(CHUNK_DIR)).filter((f) => /^sem-\d{3}\.txt$/.test(f)).sort();
  const sparseFiles = (await readdir(SPARSE_DIR)).filter((f) => /^sem-\d{3}\.jsonl$/.test(f)).sort();
  if (chunkFiles.length !== sparseFiles.length) {
    throw new Error(`chunk/result file count mismatch: ${chunkFiles.length} vs ${sparseFiles.length}`);
  }

  const manifestChunks: Array<Record<string, unknown>> = [];
  const seenIds = new Set<number>();

  for (const file of chunkFiles) {
    const chunk = file.replace(/\.txt$/, "");
    const sparseFile = path.join(SPARSE_DIR, `${chunk}.jsonl`);
    const body = await readFile(path.join(CHUNK_DIR, file), "utf8");
    const ids = [...body.matchAll(/^ID (\d+) \|/gm)].map((m) => Number(m[1]));
    if (ids.length === 0) throw new Error(`${file}: no IDs parsed`);
    if (new Set(ids).size !== ids.length) throw new Error(`${file}: duplicate ID in chunk`);
    for (const id of ids) {
      if (!baselineIds.has(id)) throw new Error(`${file}: ID ${id} is not in the baseline`);
      if (seenIds.has(id)) throw new Error(`${file}: ID ${id} already appeared in another chunk`);
      seenIds.add(id);
    }

    const sparseRaw = await readFile(sparseFile, "utf8");
    const sparse = sparseRaw.trim().split("\n").filter(Boolean).map((l, i) => {
      const parsed = JSON.parse(l) as SparseFinding;
      if (typeof parsed.id !== "number") throw new Error(`${sparseFile}:${i + 1}: invalid id`);
      if (!ids.includes(parsed.id)) throw new Error(`${sparseFile}:${i + 1}: id ${parsed.id} outside chunk`);
      if (!Array.isArray(parsed.codes)) throw new Error(`${sparseFile}:${i + 1}: codes is not an array`);
      return parsed;
    });
    const sparseIds = sparse.map((f) => f.id);
    if (new Set(sparseIds).size !== sparseIds.length) throw new Error(`${sparseFile}: duplicate finding ID`);

    const byId = new Map(sparse.map((f) => [f.id, f]));
    const complete = ids.map((id): CompleteFinding => {
      const found = byId.get(id);
      if (found) return { ...found, chunk, source: "REVIEWED_FINDING" };
      return {
        id,
        verdict: "NO_ISSUE",
        codes: [],
        verifiedAnswer: "",
        evidence: "No defect was reported for this ID in the compact semantic-review result file for this chunk; this line is a coverage marker only, not an independent correctness claim.",
        confidence: "NONE",
        chunk,
        source: "COVERAGE_MARKER",
      };
    });
    const output = complete.map((f) => JSON.stringify(f)).join("\n") + "\n";
    await writeFile(path.join(OUT_DIR, `${chunk}.jsonl`), output, "utf8");
    manifestChunks.push({
      chunk,
      expected: ids.length,
      reviewedFindings: sparse.length,
      coverageMarkers: ids.length - sparse.length,
      outsideChunk: 0,
      missingFromChunk: 0,
      sha256: sha256(output),
    });
  }

  const missingFromBaseline = [...baselineIds].filter((id) => !seenIds.has(id));
  if (missingFromBaseline.length) {
    throw new Error(`${missingFromBaseline.length} baseline IDs missing from semantic chunks`);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    purpose: "Explicit coverage markers for every ID in the 40 independent semantic-review chunks; sparse findings are preserved verbatim.",
    chunkFiles: chunkFiles.length,
    sparseResultFiles: sparseFiles.length,
    completeResultFiles: chunkFiles.length,
    expectedIds: seenIds.size,
    baselineIds: baselineIds.size,
    missingFromBaseline: missingFromBaseline.length,
    duplicateAcrossChunks: 0,
    chunks: manifestChunks,
  };
  await writeFile(path.join(BASE, "semantic-review/complete-results-manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({
    completeResultFiles: manifest.completeResultFiles,
    expectedIds: manifest.expectedIds,
    reviewedFindings: manifestChunks.reduce((n, c) => n + Number(c.reviewedFindings), 0),
    coverageMarkers: manifestChunks.reduce((n, c) => n + Number(c.coverageMarkers), 0),
    missingFromBaseline: manifest.missingFromBaseline,
  }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
