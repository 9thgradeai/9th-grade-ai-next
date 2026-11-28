// backend/services/adaptive-exam/adaptive-practice-store.ts
// Short-lived server-side storage for the 5-question adaptive practice flow.
// The record holds the public questions AND the secure answer key; only the
// public fields are ever streamed to the browser. Redis is used when REDIS_URL
// is set (production requirement); an in-process map covers local/test runs.

import "server-only";

import { getSharedRedisClient } from "~backend/infrastructure/cache/redis-client";
import type {
  DifficultyBand,
  GenerationUsage,
  QuestionOptions,
  SecureAnswerKey,
} from "./contracts";

export const ADAPTIVE_PRACTICE_TTL_MS = 30 * 60 * 1000;
const KEY_PREFIX = "adaptive-practice:";
const MAX_FINGERPRINTS = 200;

export type AdaptivePracticeQuestionRecord = {
  position: number;
  questionId: string;
  questionText: string;
  options: QuestionOptions;
  difficulty: DifficultyBand;
  topicArea: string;
  provider: string;
  model: string;
  mock: boolean;
};

export type AdaptivePracticeReviewRecord = {
  position: number;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  method: string;
};

export type AdaptivePracticeResultRecord = {
  practiceSetId: string;
  correct: number;
  total: number;
  percentage: number;
  nextDifficulty: DifficultyBand;
  reviews: AdaptivePracticeReviewRecord[];
};

export type AdaptivePracticeRecord = {
  id: string;
  userId: string;
  profileId: string;
  family: "BCS" | "BANK" | "OTHERS";
  subjectId: string;
  topicArea: string;
  difficulty: DifficultyBand;
  createdAt: string;
  expiresAt: string;
  questions: AdaptivePracticeQuestionRecord[];
  answerKey: SecureAnswerKey;
  fingerprints: string[];
  provider: string;
  model: string;
  mock: boolean;
  usage: GenerationUsage;
  /** Truthful method for each accepted answer, in answer-key position order. */
  verificationMethods: string[];
  result?: AdaptivePracticeResultRecord;
};

export interface AdaptivePracticeStore {
  put(record: AdaptivePracticeRecord): Promise<void>;
  get(practiceSetId: string, userId: string): Promise<AdaptivePracticeRecord | null>;
  recentFingerprints(userId: string, profileId: string): Promise<string[]>;
  appendFingerprints(userId: string, profileId: string, fingerprints: string[]): Promise<void>;
}

const memory = new Map<string, { value: string; expiresAt: number }>();

function memoryGet(key: string): string | null {
  const found = memory.get(key);
  if (!found) return null;
  if (found.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return found.value;
}

function memorySet(key: string, value: string, ttlMs: number): void {
  memory.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function readValue(key: string): Promise<string | null> {
  const client = getSharedRedisClient();
  if (!client) return memoryGet(key);
  try {
    return await client.get(key);
  } catch {
    // A cache outage must not turn a practice request into a 500. The record
    // cannot be recovered, but no answer key is ever leaked by failing closed.
    return null;
  }
}

async function writeValue(key: string, value: string, ttlMs: number): Promise<void> {
  const client = getSharedRedisClient();
  if (!client) {
    memorySet(key, value, ttlMs);
    return;
  }
  await client.set(key, value, "EX", Math.max(1, Math.ceil(ttlMs / 1000)));
}

function parseRecord(raw: string | null): AdaptivePracticeRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AdaptivePracticeRecord;
    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      typeof parsed.userId !== "string" ||
      !Array.isArray(parsed.questions) ||
      !parsed.answerKey ||
      !Array.isArray(parsed.answerKey.entries)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseFingerprints(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(-MAX_FINGERPRINTS)
      : [];
  } catch {
    return [];
  }
}

export function createAdaptivePracticeStore(): AdaptivePracticeStore {
  const setKey = (userId: string, id: string) => `${KEY_PREFIX}set:${userId}:${id}`;
  const fpKey = (userId: string, profileId: string) => `${KEY_PREFIX}fp:${userId}:${profileId}`;

  return {
    async put(record) {
      await writeValue(setKey(record.userId, record.id), JSON.stringify(record), ADAPTIVE_PRACTICE_TTL_MS);
    },

    async get(practiceSetId, userId) {
      // userId is part of the key AND checked again — a guessed id can never
      // resolve another candidate's record.
      const record = parseRecord(await readValue(setKey(userId, practiceSetId)));
      return record?.userId === userId ? record : null;
    },

    async recentFingerprints(userId, profileId) {
      return parseFingerprints(await readValue(fpKey(userId, profileId)));
    },

    async appendFingerprints(userId, profileId, fingerprints) {
      if (fingerprints.length === 0) return;
      const merged = [...new Set([...(await this.recentFingerprints(userId, profileId)), ...fingerprints])]
        .slice(-MAX_FINGERPRINTS);
      await writeValue(fpKey(userId, profileId), JSON.stringify(merged), ADAPTIVE_PRACTICE_TTL_MS);
    },
  };
}
