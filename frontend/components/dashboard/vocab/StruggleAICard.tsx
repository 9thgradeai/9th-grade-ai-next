"use client";

import { useEffect, useState } from "react";
import { Sparkle, X } from "@phosphor-icons/react";
import { blankWordInSentence } from "@/lib/vocab-exercise";
import type { Server } from "@/lib/types";

interface StruggleAICardProps {
  word: Server.VocabWordDTO | null;
  sessionReviewed: number;
  onDismiss: () => void;
}

export default function StruggleAICard({ word, sessionReviewed, onDismiss }: StruggleAICardProps) {
  const [loading, setLoading] = useState(false);
  const [mnemonic, setMnemonic] = useState<string | null>(null);
  const [relationships, setRelationships] = useState<string | null>(null);
  const [clozeSentence, setClozeSentence] = useState<string | null>(null);

  useEffect(() => {
    if (!word) {
      setMnemonic(null);
      setRelationships(null);
      setClozeSentence(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setMnemonic(null);
    setRelationships(null);
    setClozeSentence(null);

    Promise.all([
      fetch("/api/ai/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mnemonic",
          word: word.word,
          bengaliMeaning: word.bengaliMeaning,
          partOfSpeech: word.partOfSpeech,
        }),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/ai/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "relationships",
          word: word.word,
          synonyms: word.synonyms,
          antonyms: word.antonyms,
        }),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/ai/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "examples",
          word: word.word,
          bengaliMeaning: word.bengaliMeaning,
          partOfSpeech: word.partOfSpeech,
        }),
      }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([mRes, rRes, eRes]) => {
        if (cancelled) return;
        setMnemonic(mRes?.mnemonic ?? mRes?.result ?? null);
        setRelationships(rRes?.explanation ?? rRes?.result ?? null);
        const rawEx = eRes?.examples?.[0]?.sentence ?? eRes?.result ?? null;
        setClozeSentence(rawEx ? blankWordInSentence(rawEx, word.word) : null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [word]);

  const dailyPct = Math.min(100, Math.round((Math.min(sessionReviewed, 10) / 10) * 100));

  return (
    <div className="space-y-2.5">
      {/* Daily 10 Micro-Session Progress (Zeigarnik Effect) */}
      <div
        className="rounded-xl border px-3.5 py-2.5"
        style={{
          borderColor: "var(--dashboard-border-muted)",
          background: "var(--dashboard-surface-solid)",
        }}
      >
        <div className="mb-1 flex items-center justify-between text-xs font-medium">
          <span style={{ color: "var(--dashboard-text-primary)" }}>Daily 10 Active Recall</span>
          <span className="font-mono" style={{ color: "var(--dashboard-primary)" }}>
            {Math.min(sessionReviewed, 10)} / 10
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--dashboard-border-muted)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${dailyPct}%`, background: "var(--dashboard-primary)" }}
          />
        </div>
      </div>

      {/* Automatic Struggle-Triggered AI Memory Hook */}
      {word && (
        <div
          className="rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            borderColor: "var(--dashboard-border-muted)",
            background: "var(--dashboard-primary-subtle)",
            color: "var(--dashboard-text-primary)",
          }}
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: "var(--dashboard-primary)" }}>
              <Sparkle className="h-3.5 w-3.5" />
              AI Memory Hook: {word.word}
            </span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss AI Memory Hook"
              className="rounded p-1 hover:opacity-75"
              style={{ color: "var(--dashboard-text-muted)" }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {loading ? (
            <p style={{ color: "var(--dashboard-text-muted)" }}>Generating Bangla-English mnemonic &amp; cluster...</p>
          ) : (
            <div className="space-y-1.5">
              {mnemonic && <p>{mnemonic}</p>}
              {relationships && <p style={{ color: "var(--dashboard-text-secondary)" }}>{relationships}</p>}
              {clozeSentence && (
                <p className="rounded-lg bg-[var(--dashboard-surface-muted)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--dashboard-text-secondary)]">
                  Cloze: {clozeSentence}
                </p>
              )}
              {!mnemonic && !relationships && (
                <p style={{ color: "var(--dashboard-text-muted)" }}>
                  Meaning: {word.bengaliMeaning}
                  {word.synonyms?.length ? ` · Synonyms: ${word.synonyms.slice(0, 3).join(", ")}` : ""}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
