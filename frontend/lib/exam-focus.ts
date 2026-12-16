"use client";

import { useSyncExternalStore } from "react";

let examFocusActive = false;
const listeners = new Set<() => void>();

export function setExamFocusMode(active: boolean): void {
  if (examFocusActive === active) return;
  examFocusActive = active;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): boolean {
  return examFocusActive;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useExamFocusMode(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
