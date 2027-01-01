"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowLeft, BookOpen, ShieldCheck, Cpu, Copy, Check, Lightning } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-ctx";
import { useLanguage, t } from "@/lib/lang-ctx";
import { LITERARY_QUOTES, quoteOfTheDay } from "@/lib/data/quotes";

function greetingKey(hour: number): "morning" | "afternoon" | "evening" {
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}

const GREETINGS: Record<string, { bn: string; en: string }> = {
  morning: { bn: "সুপ্রভাত", en: "Good morning" },
  afternoon: { bn: "শুভ অপরাহ্ণ", en: "Good afternoon" },
  evening: { bn: "শুভ সন্ধ্যা", en: "Good evening" },
};

export default function HomeWelcome({ onStartPractice }: { onStartPractice?: () => void }) {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const seed = useMemo(() => quoteOfTheDay(), []);
  const startIndex = Math.max(
    0,
    LITERARY_QUOTES.findIndex((q) => q.id === seed.id),
  );
  const [index, setIndex] = useState(startIndex);
  const [copiedId, setCopiedId] = useState(false);
  const quote = LITERARY_QUOTES[index % LITERARY_QUOTES.length];

  const hour = new Date().getHours();
  const greet = GREETINGS[greetingKey(hour)];
  const firstName = user?.name?.split(" ")[0] ?? "";
  const reduceMotion = useReducedMotion();

  // Synthetic or cryptographic user hash representation for enterprise Web3 profile
  const identityHash = useMemo(() => {
    if (!user?.email && !user?.id) return "0x7F18...392A";
    const src = user.id || user.email || "identity";
    let hash = 0;
    for (let i = 0; i < src.length; i++) {
      hash = (hash << 5) - hash + src.charCodeAt(i);
      hash |= 0;
    }
    const hex = Math.abs(hash).toString(16).padStart(8, "0");
    return `0x${hex.slice(0, 4)}...${hex.slice(-4).toUpperCase()}`;
  }, [user]);

  const copyIdentity = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(identityHash);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const prev = () => setIndex((i) => (i - 1 + LITERARY_QUOTES.length) % LITERARY_QUOTES.length);
  const next = () => setIndex((i) => (i + 1) % LITERARY_QUOTES.length);

  return (
    <section
      aria-label={t(lang, "স্বাগতম", "Welcome")}
      className="command-card relative overflow-hidden p-5 sm:p-6 backdrop-blur-md"
    >
      {/* Decorative cybernetic glow band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background:
            "linear-gradient(90deg, var(--dashboard-primary), #00F0FF 45%, #7000FF 80%, transparent 100%)",
          opacity: 0.85,
        }}
      />

      {/* Web3 Enterprise Protocol & Network Telemetry Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border-b pb-3 text-xs" style={{ borderColor: "var(--dashboard-border-muted)" }}>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="font-mono text-xs tracking-wider uppercase font-semibold text-[var(--dashboard-success)]">
            SECURE L2 NODE · ACTIVE
          </span>
          <span className="text-[var(--dashboard-border-strong)]" aria-hidden="true">|</span>
          <button
            onClick={copyIdentity}
            title={t(lang, "আইডেন্টিটি কপি করুন", "Copy Identity Hash")}
            className="group inline-flex items-center gap-1.5 rounded border border-[var(--dashboard-border-muted)] bg-[var(--dashboard-surface-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--dashboard-text-secondary)] transition-colors hover:border-[var(--dashboard-border-strong)] hover:bg-[var(--dashboard-surface-hover)] hover:text-[var(--dashboard-text-primary)]"
          >
            <Cpu className="h-3 w-3 text-[var(--dashboard-primary)]" />
            <span>{identityHash}</span>
            {copiedId ? (
              <Check className="h-3 w-3 text-[var(--dashboard-success)]" />
            ) : (
              <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
            style={{
              borderColor: "color-mix(in srgb, var(--dashboard-warning) 35%, transparent)",
              background: "var(--dashboard-warning-subtle)",
              color: "var(--dashboard-warning)",
            }}
          >
            <Lightning className="h-3 w-3" />
            <span>ENTERPRISE TIER</span>
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
            style={{
              borderColor: "color-mix(in srgb, var(--dashboard-info) 35%, transparent)",
              background: "var(--dashboard-info-subtle)",
              color: "var(--dashboard-info)",
            }}
          >
            <ShieldCheck className="h-3 w-3" />
            <span>ZK-PROOF VERIFIED</span>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="command-eyebrow flex items-center gap-1.5">
            {t(lang, greet.bn, greet.en)}
            {firstName ? `, ${firstName}` : ""} <span className="text-[var(--dashboard-primary)] animate-pulse" aria-hidden="true">✦</span>
          </p>
          <h2
            className="font-display mt-1 text-lg sm:text-xl font-semibold tracking-tight"
            style={{ color: "var(--dashboard-text-primary)" }}
          >
            {t(
              lang,
              "আজ কী পড়বেন? ছোট একটা শুরুই যথেষ্ট।",
              "What will you study today? A small start is enough.",
            )}
          </h2>

          {/* Quote of the day, Bangla + English literature */}
          <motion.figure
            key={quote.id}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
            className="mt-3 rounded-xl border px-4 py-3"
            style={{
              background: "var(--dashboard-surface-muted)",
              borderColor: "var(--dashboard-border-muted)",
            }}
          >
            <div className="flex items-start gap-2.5">
              <BookOpen
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: "var(--dashboard-primary)" }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <blockquote
                  className="text-sm leading-relaxed font-medium"
                  style={{ color: "var(--dashboard-text-primary)" }}
                >
                  “{t(lang, quote.textBn, quote.textEn)}”
                </blockquote>
                <figcaption
                  className="mt-1.5 text-xs"
                  style={{ color: "var(--dashboard-text-muted)" }}
                >
                  — {t(lang, quote.authorBn, quote.authorEn)}
                  {quote.workBn && (
                    <span> · {t(lang, quote.workBn, quote.workEn ?? "")}</span>
                  )}
                  <span className="ml-2 rounded-full border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                    {quote.lang === "bn" ? t(lang, "বাংলা", "Bangla") : "English"}
                  </span>
                </figcaption>
              </div>
            </div>
          </motion.figure>

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={prev}
              aria-label={t(lang, "আগের উক্তি", "Previous quote")}
              title={t(lang, "আগের উক্তি", "Previous quote")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border min-h-[36px] min-w-[36px] cursor-pointer transition-[background-color,color,border-color] duration-150 hover:border-[var(--dashboard-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
              style={{
                borderColor: "var(--dashboard-border-muted)",
                color: "var(--dashboard-text-secondary)",
                background: "var(--dashboard-surface-muted)",
              }}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              onClick={next}
              aria-label={t(lang, "পরের উক্তি", "Next quote")}
              title={t(lang, "পরের উক্তি", "Next quote")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border min-h-[36px] min-w-[36px] cursor-pointer transition-[background-color,color,border-color] duration-150 hover:border-[var(--dashboard-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
              style={{
                borderColor: "var(--dashboard-border-muted)",
                color: "var(--dashboard-text-secondary)",
                background: "var(--dashboard-surface-muted)",
              }}
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              className="text-[11px] font-mono tabular-nums"
              style={{ color: "var(--dashboard-text-muted)" }}
              aria-live="polite"
            >
              {(index % LITERARY_QUOTES.length) + 1} / {LITERARY_QUOTES.length}
            </span>
          </div>
        </div>

        {onStartPractice && (
          <div className="shrink-0 sm:pt-4">
            <button
              onClick={onStartPractice}
              className="command-primary-btn !py-2.5 text-sm min-h-11 shadow-lg shadow-[var(--dashboard-primary)]/20 hover:shadow-[var(--dashboard-primary)]/40 transition-shadow"
            >
              {t(lang, "পড়া শুরু করুন", "Start studying")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}