"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNetworkStatus } from "@/lib/ui-states";

/* ── Compact inline loading panel, 9G circle + slim progress.
     Used at route boundaries (app/loading.tsx, app/dashboard/loading.tsx),
     dashboard auth gate, and lazy tab chunk fallback.

     On a slow connection the ring is dimmed and the elapsed-time percentage
     becomes the primary signal, so the wait never reads as a frozen spinner.
     When the browser reports no connectivity we say so instead of spinning. */

export function LoadingShell({
  title = "LOADING",
  progressLabel = "loading",
  className = "",
  showProgress = true,
}: {
  title?: string;
  progressLabel?: string;
  className?: string;
  showProgress?: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);
  const networkStatus = useNetworkStatus();
  const slow = networkStatus === "slow";
  const offline = networkStatus === "offline";

  // These screens are genuinely indeterminate (auth check, redirect, lazy
  // chunk) — there is no real progress to report. A percentage that creeps
  // toward 90% and then freezes reads as a broken app, so we report elapsed
  // time instead, which is both honest and still shows that work is ongoing.
  useEffect(() => {
    const start = Date.now();
    const tick = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 250);
    return () => clearInterval(tick);
  }, []);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] ${className}`}
      role="status"
      aria-label={title}
      aria-live="polite"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% -10%, color-mix(in srgb, var(--primary) 16%, transparent), transparent 60%), radial-gradient(ellipse 50% 40% at 90% 80%, color-mix(in srgb, var(--primary-hover) 12%, transparent), transparent 55%)",
        }}
      />

      <div className="relative flex flex-col items-center gap-4 px-6 py-8 text-center">
        <p className="font-mono text-[11px] tracking-[0.32em] text-[var(--primary)]/85">
          {title} {offline && <span className="text-[var(--text-muted)]">(offline)</span>}
        </p>

        {offline ? (
          <p className="max-w-[260px] text-xs leading-relaxed text-[var(--text-secondary)]">
            No connection. We&apos;ll keep this screen open — reconnect and it will
            pick up where it left off.
          </p>
        ) : showProgress ? (
          <>
            <div
              className={`relative flex h-[84px] w-[84px] items-center justify-center ${
                slow ? "opacity-60" : ""
              }`}
            >
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 rounded-full"
                style={{
                  border: "1px solid color-mix(in srgb, var(--primary) 24%, transparent)",
                  background:
                    "conic-gradient(from 0deg, transparent 0deg, color-mix(in srgb, var(--primary) 60%, transparent) 42deg, color-mix(in srgb, var(--primary-hover) 45%, transparent) 160deg, transparent 240deg)",
                  mask: "radial-gradient(circle, transparent 62%, black 63%)",
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
              />
              <motion.div
                aria-hidden="true"
                className="absolute inset-[18%] rounded-full blur-[0.5px]"
                style={{
                  background:
                    "linear-gradient(135deg, var(--primary), var(--primary-hover), var(--primary))",
                }}
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              />
              <div
                className="absolute inset-[22%] rounded-full bg-[var(--surface)]"
                style={{
                  boxShadow: "0 0 22px color-mix(in srgb, var(--primary) 45%, transparent)",
                }}
              />
              <span className="relative font-display text-[22px] font-bold text-[var(--text-primary)]">9G</span>
            </div>

            {/* The ticking counter must not re-announce every second — the
                surrounding role="status" announces the title once. */}
            <div className="w-full max-w-[220px]" aria-live="off">
              <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-[var(--text-muted)]">
                <span>{slow ? "slow connection" : progressLabel}</span>
                <span className="tabular-nums text-[var(--primary)]">{elapsed}s</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <motion.div
                  className="h-full w-1/3 rounded-full"
                  style={{
                    background: "linear-gradient(90deg, var(--primary), var(--primary-hover))",
                  }}
                  animate={{ x: ["-100%", "300%"] }}
                  transition={{ ease: "easeInOut", duration: 1.4, repeat: Infinity }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-[84px] w-[84px] items-center justify-center">
            <motion.div
              aria-hidden="true"
              className="absolute h-[84px] w-[84px] rounded-full"
              style={{
                border: "1px solid color-mix(in srgb, var(--primary) 24%, transparent)",
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
            />
            <span className="relative text-2xl text-[var(--primary)]">9G</span>
          </div>
        )}
      </div>
    </div>
  );
}
