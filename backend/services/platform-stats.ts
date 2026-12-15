// Single source of truth for public platform metrics.
// Every surface (landing, about, tracks, press, archive, navigation) must read
// from this helper so counts never disagree. No hardcoded/fake stats.

import "server-only";

import { prisma } from "~backend/db";
import { log } from "~backend/infrastructure/observability/logger";

export type PlatformStats = {
  /** Active, learner-visible questions only. */
  questionCount: number;
  subjectCount: number;
  /** Availability flag so callers can hide unpopulated modules cleanly. */
  hasQuestions: boolean;
};

type StatsSource = {
  questionCount: () => Promise<number>;
  subjectCount: () => Promise<number>;
};

const source: StatsSource = {
  questionCount: () => prisma.question.count({ where: { active: true } }),
  subjectCount: () => prisma.subject.count(),
};

/** Override the data source in tests without touching production code. */
export function __setPlatformStatsSourceForTests(next: Partial<StatsSource>): void {
  if (process.env.NODE_ENV === "production") return;
  Object.assign(source, next);
}

/**
 * Live platform stats. Returns zeros with `hasQuestions: false` on DB failure
 * so callers can hide the module instead of showing fake data.
 */
export async function getPlatformStats(): Promise<PlatformStats> {
  try {
    const [questionCount, subjectCount] = await Promise.all([
      source.questionCount(),
      source.subjectCount(),
    ]);
    return {
      questionCount,
      subjectCount,
      hasQuestions: questionCount > 0,
    };
  } catch (err) {
    log.error("platform.stats.failed", {
      message: err instanceof Error ? err.message : String(err),
    });
    return { questionCount: 0, subjectCount: 0, hasQuestions: false };
  }
}
