"use client";

/**
 * Zero-loss local persistence for active exam attempts (Stage 4).
 *
 * Writes synchronously to localStorage (immediate durability across reloads and
 * tab kills) AND mirrors asynchronously to IndexedDB when available. Also tracks
 * a stable per-attempt submission `idempotencyKey` so slow-3G retries/double-taps
 * never double-score.
 */

export type LocalAttemptState = {
  attemptId: string;
  currentIndex: number;
  answers: Record<string, string>;
  visitedIds: number[];
  flaggedIds: number[];
  timeSpentMs: Record<string, number>;
  submissionKey: string;
  /** Runner presentation chosen by the user ("stepped" one-by-one | "scroll" all stacked). */
  viewMode?: "stepped" | "scroll";
  updatedAt: string;
};

const KEY_PREFIX = "ninth-grade-ai:attempt:";
const IDB_NAME = "ninth-grade-ai-exams";
const IDB_STORE = "attempts";

function storageKey(attemptId: string): string {
  return `${KEY_PREFIX}${attemptId}`;
}

export function mintIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function openExamIdb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: "attemptId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function saveLocalAttemptState(state: LocalAttemptState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(state.attemptId), JSON.stringify(state));
  } catch {
    /* ignore storage quota */
  }
  void openExamIdb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(state);
    } catch {
      /* ignore */
    }
  });
}

export function loadLocalAttemptState(attemptId: string): LocalAttemptState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(attemptId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAttemptState>;
    if (!parsed || parsed.attemptId !== attemptId) return null;
    return {
      attemptId,
      currentIndex: typeof parsed.currentIndex === "number" ? parsed.currentIndex : 0,
      answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
      visitedIds: Array.isArray(parsed.visitedIds) ? parsed.visitedIds : [],
      flaggedIds: Array.isArray(parsed.flaggedIds) ? parsed.flaggedIds : [],
      timeSpentMs:
        parsed.timeSpentMs && typeof parsed.timeSpentMs === "object" ? parsed.timeSpentMs : {},
      submissionKey:
        typeof parsed.submissionKey === "string" && parsed.submissionKey.length > 0
          ? parsed.submissionKey
          : mintIdempotencyKey(),
      viewMode: parsed.viewMode === "scroll" ? "scroll" : parsed.viewMode === "stepped" ? "stepped" : undefined,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function loadLocalAttemptStateAsync(
  attemptId: string,
): Promise<LocalAttemptState | null> {
  const syncState = loadLocalAttemptState(attemptId);
  if (syncState) return syncState;
  const db = await openExamIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(attemptId);
      req.onsuccess = () => resolve((req.result as LocalAttemptState | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function clearLocalAttemptState(attemptId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(attemptId));
  } catch {
    /* ignore */
  }
  void openExamIdb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(attemptId);
    } catch {
      /* ignore */
    }
  });
}

export function flushResponsesBeacon(
  attemptId: string,
  payload: {
    answers: Record<string, string>;
    flaggedIds: number[];
    timeSpentMs: Record<string, number>;
    currentIndex: number;
  },
): boolean {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
    return false;
  }
  try {
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    return navigator.sendBeacon(`/api/exams/${attemptId}/responses`, blob);
  } catch {
    return false;
  }
}
