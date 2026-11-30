/**
 * Generate a deterministic checksum manifest for the forensic audit bundle.
 * Every evidence file is hashed so later readers can prove nothing changed.
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

async function main(): Promise<void> {
  const files = (await walk(ROOT))
    .filter((file) => path.basename(file) !== "MANIFEST.json")
    .sort((a, b) => a.localeCompare(b));

  const entries: Array<{ path: string; bytes: number; sha256: string }> = [];
  for (const file of files) {
    const bytes = await readFile(file);
    entries.push({
      path: path.relative(process.cwd(), file),
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    });
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    fileCount: entries.length,
    totalBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
    files: entries,
  };
  await mkdir(path.join(ROOT, "reports"), { recursive: true });
  await writeFile(path.join(ROOT, "MANIFEST.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ fileCount: manifest.fileCount, totalBytes: manifest.totalBytes }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
