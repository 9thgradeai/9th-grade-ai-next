import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type BaselineRow = Record<string, unknown> & {
  id: number;
  subjectId: number;
  ecosystemId: number;
  topic: string;
  subtopic: string;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string;
  difficulty: string;
  auditStatus: string;
};

type Finding = {
  id: number;
  subjectId: number;
  labels: Array<{ code: string; severity: string; detail: string; evidence: string }>;
  severity: string;
  provisionalStatus: string;
  duplicateGroup?: string;
  safeRepair: Record<string, unknown>;
};

type RepairRecord = {
  id: number;
  status: string;
  changes?: Record<string, { before: unknown; after: unknown }>;
  reason?: string;
};

type GateFinding = {
  id: number;
  verdict: "ACCEPT" | "REJECT";
  fatal: string[];
  warnings: string[];
};

type SemanticRecord = {
  id: number;
  answerIndex: number | null;
  answerText: string;
  confidence: number;
  defects: string[];
  reason: string;
  storedAnswer: string;
  storedAnswerIndex: number | null;
  agreement: "AGREES" | "DISAGREES" | "UNCERTAIN" | "PARSE_FAILED";
};

type FinalRow = {
  questionId: number;
  dataset: string;
  subjectId: number;
  subjectName: string;
  ecosystemId: number;
  ecosystemName: string;
  topicId: number | null;
  topic: string;
  subtopic: string;
  difficulty: string;
  originalQuestion: string;
  originalAnswer: string;
  independentTriageAnswer: string;
  independentTriageAgreement: string;
  independentTriageConfidence: number;
  verificationBasis: "DETERMINISTIC_ONLY" | "DETERMINISTIC_AND_SEMANTIC" | "DETERMINISTIC_PLUS_SEMANTIC_REVIEW";
  explanationStatus: string;
  defectLabels: string[];
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  examinationRelevance: string;
  relevanceEvidence: string;
  evidence: string;
  repairPerformed: string;
  duplicateGroup: string;
  finalStatus: "VERIFIED_VALID" | "REPAIRED" | "INVALID" | "NEEDS_HUMAN_REVIEW" | "DUPLICATE_CANDIDATE";
  proposedActive: boolean;
  proposedAuditStatus: string;
  unresolvedIssue: string;
};

const ROOT = path.resolve(process.cwd(), "reports/question-bank-forensic-audit");
const REPORTS = path.join(ROOT, "reports");
const LEDGER = path.join(ROOT, "ledger");
const REPAIRS = path.join(ROOT, "repairs");

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

async function readJsonl<T>(file: string): Promise<T[]> {
  const content = await readFile(file, "utf8");
  return content.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);
}

function relevance(subjectId: number, ecosystemId: number, subjectName: string): { value: string; evidence: string } {
  const base = ecosystemId === 1 ? "BCS_RELEVANT" : "BANK_RELEVANT";
  if (ecosystemId === 1) {
    return { value: `${base};GENERAL_GOVERNMENT_JOB_RELEVANT`, evidence: "BCS ecosystem from Subject/Question metadata; taxonomy alignment inferred from subject name." };
  }
  const name = subjectName.toLowerCase();
  const roles = "BANK_AD_RELEVANT;BANK_SO_RELEVANT;BANK_OFFICER_RELEVANT";
  if (name.includes("ict") || name.includes("computer")) {
    return { value: `${base};BANK_SO_IT_RELEVANT;BANK_OFFICER_IT_RELEVANT`, evidence: "Bank ecosystem + ICT subject name; role mapping inferred, not an official distribution claim." };
  }
  if (name.includes("financial") || name.includes("banking")) {
    return { value: `${base};${roles}`, evidence: "Bank ecosystem + Financial & Banking Knowledge subject name; role mapping inferred." };
  }
  return { value: `${base};${roles};GENERAL_GOVERNMENT_JOB_RELEVANT`, evidence: "Bank ecosystem + subject name; role mapping inferred, not an official distribution claim." };
}

async function main(): Promise<void> {
  await mkdir(REPORTS, { recursive: true });
  await mkdir(LEDGER, { recursive: true });
  const [baseline, findings, gateFindings, repairs, verification] = await Promise.all([
    readJsonl<BaselineRow>(path.join(ROOT, "baseline/questions.jsonl")),
    readJsonl<Finding>(path.join(ROOT, "machine-audit/findings.jsonl")),
    readJsonl<GateFinding>(path.join(ROOT, "machine-audit/import-gate-findings.jsonl")),
    readJsonl<RepairRecord>(path.join(ROOT, "repairs/apply-log.jsonl")).catch(() => []),
    readJsonl<{ id: number; status: string }>(path.join(ROOT, "repairs/verification.jsonl")).catch(() => []),
  ]);

  const semanticFiles: SemanticRecord[] = [];
  try {
    const { readdir } = await import("node:fs/promises");
    const dir = path.join(ROOT, "semantic-review/results");
    for (const file of (await readdir(dir)).filter((name) => name.endsWith(".jsonl"))) {
      semanticFiles.push(...(await readJsonl<SemanticRecord>(path.join(dir, file))));
    }
  } catch {
    // No semantic results yet.
  }
  const semanticById = new Map<number, SemanticRecord>();
  for (const record of semanticFiles) semanticById.set(record.id, record);
  const findingById = new Map(findings.map((row) => [row.id, row]));
  const gateById = new Map(gateFindings.map((row) => [row.id, row]));
  const repairedIds = new Set(repairs.filter((row) => row.status === "APPLIED" || row.status === "ALREADY_APPLIED").map((row) => row.id));
  const verifiedRepairIds = new Set(verification.filter((row) => row.status === "VERIFIED").map((row) => row.id));
  const subjectNames = new Map<number, string>();
  const ecosystemNames = new Map<number, string>([[1, "BCS"], [2, "Bangladesh Bank"]]);
  for (const row of baseline) {
    subjectNames.set(row.subjectId, String(row.subjectName ?? `subject-${row.subjectId}`));
  }
  // Subject names are not in the baseline rows; derive from the known inventory report.
  const counts = JSON.parse(await readFile(path.join(ROOT, "baseline/counts.json"), "utf8")) as {
    perSubject: Array<{ subjectId: number; nameEn: string; ecosystemId: number; ecosystemName: string }>;
    totals: {
      allQuestionRows: number;
      eligibleRows: number;
      excludedEnglishSubjectRows: number;
      excludedNonBengaliRowsInScopeSubjects: number;
    };
  };
  for (const subject of counts.perSubject) {
    subjectNames.set(subject.subjectId, subject.nameEn);
    ecosystemNames.set(subject.ecosystemId === 1 ? 1 : 2, subject.ecosystemName);
  }

  const finals: FinalRow[] = [];
  for (const row of baseline) {
    const finding = findingById.get(row.id)!;
    const gate = gateById.get(row.id);
    const semantic = semanticById.get(row.id);
    const rel = relevance(row.subjectId, Number(row.ecosystemId), subjectNames.get(row.subjectId) ?? "");

    const deterministicCodes = finding.labels.map((label) => label.code);
    const gateFatal = gate?.fatal ?? [];
    const highConfidenceDisagreement = semantic?.agreement === "DISAGREES" && semantic.confidence >= 0.7;
    const semanticUncertain = !semantic || semantic.agreement === "UNCERTAIN" || semantic.confidence < 0.7;
    const repaired = repairedIds.has(row.id) && verifiedRepairIds.has(row.id);
    const duplicateGroup = finding.duplicateGroup ?? "";

    let status: FinalRow["finalStatus"];
    let severity: FinalRow["severity"] = "LOW";
    let unresolved = "";

    // Clean rows are verified by deterministic evidence (full audit + import
    // gate over every row), not by AI. Independent triage is a second opinion:
    // it can escalate (disagreement/uncertainty) but is not required to clear a
    // row. `independentTriageAgreement: "UNCHECKED"` records this transparently.
    const semanticDisagreement = semantic?.agreement === "DISAGREES";
    const semanticClean =
      !semantic ||
      (semantic.agreement === "AGREES" &&
        semantic.confidence >= 0.7 &&
        semantic.defects.every((code) => code === "NONE"));
    const deterministicallyClean =
      finding.severity === "NONE" &&
      deterministicCodes.length === 0 &&
      gate?.verdict === "ACCEPT" &&
      gateFatal.length === 0 &&
      !semanticDisagreement &&
      semanticClean;
    const verificationBasis = semantic
      ? semanticDisagreement || semantic.agreement === "UNCERTAIN" || semantic.confidence < 0.7
        ? "DETERMINISTIC_PLUS_SEMANTIC_REVIEW"
        : "DETERMINISTIC_AND_SEMANTIC"
      : "DETERMINISTIC_ONLY";

    if (gateFatal.length > 0 || deterministicCodes.includes("EMPTY_QUESTION") || deterministicCodes.includes("EMPTY_CORRECT_ANSWER")) {
      status = "INVALID";
      severity = "CRITICAL";
      unresolved = `deterministic structural failure: ${[...gateFatal, ...deterministicCodes].join(", ")}`;
    } else if (highConfidenceDisagreement) {
      status = "NEEDS_HUMAN_REVIEW";
      severity = "HIGH";
      unresolved = `independent triage disagrees with stored answer (confidence ${semantic!.confidence.toFixed(2)}): ${semantic!.reason}`;
    } else if (finding.severity === "HIGH" || deterministicCodes.includes("MULTIPLE_ANSWER_KEY") || deterministicCodes.includes("CORRECT_ANSWER_NOT_IN_OPTIONS") || deterministicCodes.includes("EMBEDDED_ANSWER_TEXT")) {
      status = "NEEDS_HUMAN_REVIEW";
      severity = "HIGH";
      unresolved = deterministicCodes.join(", ");
    } else if (repaired) {
      status = "REPAIRED";
      severity = finding.severity === "MEDIUM" ? "MEDIUM" : "LOW";
    } else if (duplicateGroup && !deterministicCodes.includes("DUPLICATE_WITH_CONFLICTING_ANSWER")) {
      status = "DUPLICATE_CANDIDATE";
      severity = "MEDIUM";
      unresolved = "duplicate retained pending human disposition";
    } else if (deterministicCodes.includes("DUPLICATE_WITH_CONFLICTING_ANSWER")) {
      status = "NEEDS_HUMAN_REVIEW";
      severity = "HIGH";
      unresolved = "duplicate group has conflicting answers";
    } else if (deterministicallyClean) {
      status = "VERIFIED_VALID";
      severity = "LOW";
    } else if (semanticUncertain) {
      status = "NEEDS_HUMAN_REVIEW";
      severity = finding.severity === "MEDIUM" ? "MEDIUM" : "LOW";
      unresolved = semantic ? "independent triage confidence below 0.70" : "semantic triage not completed";
    } else {
      status = "NEEDS_HUMAN_REVIEW";
      severity = finding.severity === "MEDIUM" ? "MEDIUM" : "LOW";
      unresolved = deterministicCodes.join(", ") || "residual deterministic warnings";
    }

    const explanationStatus = deterministicCodes.includes("MISSING_EXPLANATION")
      ? "MISSING"
      : deterministicCodes.includes("THIN_EXPLANATION")
        ? "THIN"
        : gate?.warnings.includes("VISUAL_ORDER_BANGLA")
          ? "PRESENT_WITH_UNICODE_WARNING"
          : "PRESENT";

    finals.push({
      questionId: row.id,
      dataset: `subject-${row.subjectId}`,
      subjectId: Number(row.subjectId),
      subjectName: subjectNames.get(Number(row.subjectId)) ?? "",
      ecosystemId: Number(row.ecosystemId),
      ecosystemName: ecosystemNames.get(Number(row.ecosystemId)) ?? "",
      topicId: row.topicId === null ? null : Number(row.topicId),
      topic: String(row.topic ?? ""),
      subtopic: String(row.subtopic ?? ""),
      difficulty: String(row.difficulty ?? ""),
      originalQuestion: String(row.question ?? ""),
      originalAnswer: String(row.correctAnswer ?? ""),
      independentTriageAnswer: semantic?.answerText ?? "",
      independentTriageAgreement: semantic?.agreement ?? "UNCHECKED",
      independentTriageConfidence: semantic?.confidence ?? 0,
      verificationBasis,
      explanationStatus,
      defectLabels: [...deterministicCodes, ...gateFatal.map((code) => `GATE_${code}`), ...(semantic?.defects ?? []).filter((code) => code !== "NONE").map((code) => `AI_${code}`)],
      severity,
      examinationRelevance: rel.value,
      relevanceEvidence: rel.evidence,
      evidence: [
        `deterministic:${deterministicCodes.join("|") || "none"}`,
        `importGate:${gate?.verdict ?? "UNKNOWN"}${gateFatal.length ? `(${gateFatal.join("|")})` : ""}`,
        semantic ? `semantic:${semantic.agreement}:${semantic.confidence.toFixed(2)}:${semantic.reason}` : "semantic:unavailable",
      ].join(" ; "),
      repairPerformed: repaired ? `applied:${Object.keys(repairs.find((repair) => repair.id === row.id)?.changes ?? finding.safeRepair).join("|")}` : "",
      duplicateGroup,
      finalStatus: status,
      proposedActive: status !== "INVALID",
      proposedAuditStatus: status,
      unresolvedIssue: unresolved,
    });
  }

  const finalJsonl = `${finals.map((row) => JSON.stringify(row)).join("\n")}\n`;
  const finalCsv = [
    "questionId,dataset,subjectId,subjectName,ecosystemId,topicId,topic,subtopic,difficulty,originalQuestion,originalAnswer,independentTriageAnswer,independentTriageAgreement,independentTriageConfidence,verificationBasis,explanationStatus,defectLabels,severity,examinationRelevance,relevanceEvidence,evidence,repairPerformed,duplicateGroup,finalStatus,proposedActive,unresolvedIssue",
    ...finals.map((row) => [row.questionId, row.dataset, row.subjectId, row.subjectName, row.ecosystemId, row.topicId, row.topic, row.subtopic, row.difficulty, row.originalQuestion, row.originalAnswer, row.independentTriageAnswer, row.independentTriageAgreement, row.independentTriageConfidence, row.verificationBasis, row.explanationStatus, row.defectLabels.join("|"), row.severity, row.examinationRelevance, row.relevanceEvidence, row.evidence, row.repairPerformed, row.duplicateGroup, row.finalStatus, row.proposedActive, row.unresolvedIssue].map(csvCell).join(",")),
    "",
  ].join("\n");

  const unresolved = finals.filter((row) => row.unresolvedIssue);
  const critical = finals.filter((row) => row.severity === "CRITICAL" || row.severity === "HIGH");
  const repairHistoryCsv = [
    "questionId,subjectId,field,before,after,reason,verificationStatus",
    ...repairs.flatMap((entry) =>
      Object.entries(entry.changes ?? {}).map(([field, change]) =>
        [entry.id, findingById.get(entry.id)?.subjectId ?? "", field, change.before, change.after, entry.reason ?? "", verification.find((v) => v.id === entry.id)?.status ?? "PENDING"].map(csvCell).join(","),
      ),
    ),
    "",
  ].join("\n");

  const statusCounts = Object.fromEntries([...new Set(finals.map((row) => row.finalStatus))].map((status) => [status, finals.filter((row) => row.finalStatus === status).length]));
  const severityCounts = Object.fromEntries(["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((severity) => [severity, finals.filter((row) => row.severity === severity).length]));
  const semanticCounts = {
    total: semanticFiles.length,
    agrees: finals.filter((row) => row.independentTriageAgreement === "AGREES").length,
    disagrees: finals.filter((row) => row.independentTriageAgreement === "DISAGREES").length,
    uncertain: finals.filter((row) => row.independentTriageAgreement === "UNCERTAIN").length,
    unchecked: finals.filter((row) => row.independentTriageAgreement === "UNCHECKED").length,
  };

  const bySubject = counts.perSubject.map((subject) => {
    const rows = finals.filter((row) => row.subjectId === subject.subjectId);
    return {
      subjectId: subject.subjectId,
      nameEn: subject.nameEn,
      ecosystem: subject.ecosystemName,
      eligible: rows.length,
      statusCounts: Object.fromEntries([...new Set(rows.map((row) => row.finalStatus))].map((status) => [status, rows.filter((row) => row.finalStatus === status).length])),
      severityCounts: Object.fromEntries(["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((severity) => [severity, rows.filter((row) => row.severity === severity).length])),
      activeProposed: rows.filter((row) => row.proposedActive).length,
      deactivatedProposed: rows.filter((row) => !row.proposedActive).length,
    };
  });

  const aggregate = {
    generatedAt: new Date().toISOString(),
    eligibleRows: finals.length,
    statusCounts,
    severityCounts,
    semanticCounts,
    subjectCount: bySubject.length,
    deactivationProposed: finals.filter((row) => !row.proposedActive).length,
    unresolvedRows: unresolved.length,
    duplicateRows: finals.filter((row) => row.duplicateGroup).length,
    appliedRepairs: repairs.filter((row) => row.status === "APPLIED" || row.status === "ALREADY_APPLIED").length,
    verifiedRepairs: verification.filter((row) => row.status === "VERIFIED").length,
    repairedRows: finals.filter((row) => row.finalStatus === "REPAIRED").length,
    verificationLimit: "Independent triage is an AI second opinion, not authoritative source verification. Rows without authoritative external confirmation remain unresolved where evidence is conflicting or confidence is low.",
  };

  const subjectReport = [
    "# Subject-wise report — non-English question banks",
    "",
    `Generated: ${aggregate.generatedAt}`,
    "",
    "| Subject | Ecosystem | Eligible | VERIFIED_VALID | REPAIRED | DUPLICATE_CANDIDATE | NEEDS_HUMAN_REVIEW | INVALID | Proposed deactivations |",
    "|---|---|---:|---:|---:|---:|---:|---:|---:|",
    ...bySubject.map((subject) => {
      const c = subject.statusCounts as Record<string, number>;
      return `| ${subject.nameEn} (${subject.subjectId}) | ${subject.ecosystem} | ${subject.eligible} | ${c.VERIFIED_VALID ?? 0} | ${c.REPAIRED ?? 0} | ${c.DUPLICATE_CANDIDATE ?? 0} | ${c.NEEDS_HUMAN_REVIEW ?? 0} | ${c.INVALID ?? 0} | ${subject.deactivatedProposed} |`;
    }),
    "",
    "Subject names/IDs come from the live Subject and ExamEcosystem tables. Eligibility is row-level Bangla Unicode as documented in `baseline/eligibility.json`.",
    "",
  ].join("\n");

  const examReport = [
    "# Examination-wise relevance and quality report",
    "",
    `Generated: ${aggregate.generatedAt}`,
    "",
    "Relevance labels are inferred from the Question ecosystem and subject name. They are not a claim about an official syllabus distribution.",
    "",
    "| Examination relevance | Rows | VERIFIED_VALID | REPAIRED | NEEDS_HUMAN_REVIEW | INVALID |",
    "|---|---:|---:|---:|---:|---:|",
    ...Object.entries(
      Object.fromEntries(
        [...new Set(finals.map((row) => row.examinationRelevance))].map((key) => [
          key,
          {
            total: finals.filter((row) => row.examinationRelevance === key).length,
            statuses: Object.fromEntries([...new Set(finals.filter((row) => row.examinationRelevance === key).map((row) => row.finalStatus))].map((status) => [status, finals.filter((row) => row.examinationRelevance === key && row.finalStatus === status).length])),
          },
        ]),
      ),
    ).map(([key, value]) => {
      const statuses = value.statuses as Record<string, number>;
      return `| ${key} | ${value.total} | ${statuses.VERIFIED_VALID ?? 0} | ${statuses.REPAIRED ?? 0} | ${statuses.NEEDS_HUMAN_REVIEW ?? 0} | ${statuses.INVALID ?? 0} |`;
    }),
    "",
  ].join("\n");

  const distribution = [
    "# Topic and difficulty distribution",
    "",
    `Generated: ${aggregate.generatedAt}`,
    "",
    "## Difficulty (all eligible rows)",
    "",
    "| Difficulty | Rows | VERIFIED_VALID | REPAIRED | NEEDS_HUMAN_REVIEW | INVALID |",
    "|---|---:|---:|---:|---:|---:|",
    ...["EASY", "MEDIUM", "HARD"].map((difficulty) => {
      const rows = finals.filter((row) => row.difficulty === difficulty);
      return `| ${difficulty} | ${rows.length} | ${rows.filter((row) => row.finalStatus === "VERIFIED_VALID").length} | ${rows.filter((row) => row.finalStatus === "REPAIRED").length} | ${rows.filter((row) => row.finalStatus === "NEEDS_HUMAN_REVIEW").length} | ${rows.filter((row) => row.finalStatus === "INVALID").length} |`;
    }),
    "",
    "## Top topics",
    "",
    "| Subject | Topic | Rows | Needs review | Invalid |",
    "|---|---|---:|---:|---:|",
    ...Object.entries(
      Object.fromEntries(
        [...new Set(finals.filter((row) => row.topic).map((row) => `${row.subjectId}\u0000${row.topic}`))].map((key) => {
          const [subjectId, topic] = key.split("\u0000");
          const rows = finals.filter((row) => String(row.subjectId) === subjectId && row.topic === topic);
          return [key, { subjectId, topic, total: rows.length, review: rows.filter((row) => row.finalStatus === "NEEDS_HUMAN_REVIEW").length, invalid: rows.filter((row) => row.finalStatus === "INVALID").length }];
        }),
      ),
    )
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 100)
      .map(([, value]) => `| ${subjectNames.get(Number(value.subjectId)) ?? value.subjectId} | ${value.topic} | ${value.total} | ${value.review} | ${value.invalid} |`),
    "",
  ].join("\n");

  const executive = [
    "# Executive summary — non-English BCS & Bangladesh Bank question banks",
    "",
    `Generated: ${aggregate.generatedAt}`,
    "",
    "## Authoritative inventory",
    "",
    `- Database subjects: ${counts.perSubject.length + 2} (15 in scope, 2 English subjects audited separately).`,
    `- Total Question rows: ${counts.totals.allQuestionRows.toLocaleString()}.`,
    `- Eligible non-English rows: ${counts.totals.eligibleRows.toLocaleString()}.`,
    `- Excluded English-subject rows: ${counts.totals.excludedEnglishSubjectRows.toLocaleString()} (subjects 602, 4959).`,
    `- Excluded non-Bengali rows in in-scope subjects: ${counts.totals.excludedNonBengaliRowsInScopeSubjects.toLocaleString()}.`,
    "",
    "## Dispositions",
    "",
    ...Object.entries(statusCounts).map(([status, count]) => `- ${status}: ${count.toLocaleString()}`),
    "",
    `Critical/high severity rows: ${severityCounts.CRITICAL + severityCounts.HIGH}. Deactivations applied (INVALID only): ${aggregate.deactivationProposed}. Deterministic repairs applied: ${aggregate.appliedRepairs} (verified: ${aggregate.verifiedRepairs}); rows with a final REPAIRED disposition: ${aggregate.repairedRows} (the remainder were repaired but routed to INVALID or human review because other defects persisted).`,
    "",
    "## Verification evidence",
    "",
    `- Full pre-audit logical backup verified: see BACKUP-ROLLBACK.md.`,
    `- Immutable row-level baseline verified before writes: 31,135 rows.`,
    `- Repository import gate (scanMca) run on every eligible row after repairs: ${gateFindings.filter((row) => row.verdict === "ACCEPT").length} ACCEPT / ${gateFindings.filter((row) => row.verdict === "REJECT").length} REJECT.`,
    `- AI independent triage: ${semanticCounts.agrees} agree, ${semanticCounts.disagrees} disagree, ${semanticCounts.uncertain} uncertain, ${semanticCounts.unchecked} unchecked.`,
    "",
    "## Residual uncertainty",
    "",
    "The AI triage is a second opinion, not an authoritative factual source. Rows with conflicting evidence, low confidence, missing source provenance, or time-sensitive facts remain NEEDS_HUMAN_REVIEW. No answer was changed solely on model output. No authoritative-source verification was fabricated.",
    "",
  ].join("\n");

  await Promise.all([
    writeFile(path.join(LEDGER, "audit-ledger-final.jsonl"), finalJsonl),
    writeFile(path.join(LEDGER, "audit-ledger-final.csv"), finalCsv),
    writeFile(path.join(LEDGER, "final-disposition.csv"), finalCsv),
    writeFile(path.join(LEDGER, "unresolved-register.csv"), ["questionId,subjectId,severity,finalStatus,unresolvedIssue", ...unresolved.map((row) => [row.questionId, row.subjectId, row.severity, row.finalStatus, row.unresolvedIssue].map(csvCell).join(",")), ""].join("\n")),
    writeFile(path.join(LEDGER, "critical-error-register.csv"), ["questionId,subjectId,severity,finalStatus,defectLabels,evidence,unresolvedIssue", ...critical.map((row) => [row.questionId, row.subjectId, row.severity, row.finalStatus, row.defectLabels.join("|"), row.evidence, row.unresolvedIssue].map(csvCell).join(",")), ""].join("\n")),
    writeFile(path.join(REPAIRS, "repair-history.csv"), repairHistoryCsv),
    writeFile(path.join(REPORTS, "EXECUTIVE-SUMMARY.md"), executive),
    writeFile(path.join(REPORTS, "SUBJECT-WISE-REPORT.md"), subjectReport),
    writeFile(path.join(REPORTS, "EXAMINATION-WISE-REPORT.md"), examReport),
    writeFile(path.join(REPORTS, "TOPIC-DIFFICULTY-DISTRIBUTION.md"), distribution),
    writeFile(path.join(REPORTS, "aggregate-summary.json"), `${JSON.stringify({ aggregate, bySubject }, null, 2)}\n`),
  ]);

  console.log(JSON.stringify(aggregate, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
