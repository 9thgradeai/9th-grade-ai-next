"use client"

import type { ReactNode } from "react"
import { Spinner } from "@phosphor-icons/react"

/**
 * AuthSubmitButton, the single primary CTA used across every auth form
 * (sign in, sign up, reset, recovery). Owns the premium gradient, the
 * shine sweep, press compression, focus ring and an inline loading state
 * that never changes the button's footprint (no layout jump on submit).
 */
export function AuthSubmitButton({
  busy,
  busyLabel,
  children,
  type = "submit",
  disabled,
  icon,
  form,
}: {
  busy?: boolean
  busyLabel?: string
  children: ReactNode
  type?: "submit" | "button"
  disabled?: boolean
  icon?: ReactNode
  form?: string
}) {
  const inactive = busy || disabled;
  return (
    <button
      type={type}
      form={form}
      disabled={busy || disabled}
      className={`group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--primary-hover)] px-6 py-3.5 text-base font-semibold text-[var(--text-inverse)] shadow-[0_8px_24px_color-mix(in_srgb,var(--primary)_28%,transparent)] transition-all duration-200 hover:shadow-[0_10px_32px_color-mix(in_srgb,var(--primary)_42%,transparent)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-60 ${inactive ? "" : "btn-shine"}`}
    >
      {busy && <Spinner className="h-4 w-4 animate-spin" aria-hidden="true" />}
      <span className={busy ? "opacity-90" : undefined}>{busy ? busyLabel : children}</span>
      {!busy && icon}
    </button>
  )
}
