"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { User, Envelope, At, Calendar, Key, ShieldCheck, Bell, Sun, Moon, Download, Trash, Database, Info, CheckCircle, Warning, X, Pencil, Spinner, DeviceMobile, ArrowCounterClockwise, PencilSimple } from "@phosphor-icons/react";
import DataStorageCard from "./DataStorageCard";
import { useAuth } from "@/lib/auth-ctx";
import { useDashboardTheme, ACCENT_PALETTES } from "@/lib/dashboard-theme-ctx";
import { useDashboardStore } from "@/lib/store-ctx/dashboard";
import { useDialogA11y } from "@/lib/use-dialog-a11y";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { account } from "@/lib/services/api";
import { handleApiError } from "@/lib/errors";
import LogoutButton from "./LogoutButton";
import { useT } from "@/lib/i18n";
import { useToastSafe } from "@/lib/toast-ctx";

const STORE_KEY = "9th_grade_ai_store_v2";
const NOTIF_KEY = "9th_grade_ai_notif_pref"; // gitleaks:allow — localStorage preference key name, not a credential

const APP_VERSION = "0.4.0";

// Notification preference lives in localStorage, sourced via an external
// store (same pattern as theme-ctx) to stay hydration-safe and lint-clean.
function readNotifPref(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(NOTIF_KEY);
    return stored === null || stored === "on";
  } catch {
    return true;
  }
}
function getNotifSnapshot(): boolean {
  return readNotifPref();
}
function getNotifServerSnapshot(): boolean {
  return true;
}
function subscribeNotif(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function formatDate(iso: string | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl border border-default p-5 sm:p-6"
    >
      <header className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-[var(--dashboard-primary-subtle)] border border-[var(--accent)]/25 flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] uppercase tracking-wider">{title}</h3>
          {description ? <p className="text-xs text-[var(--dashboard-text-muted)] mt-0.5">{description}</p> : null}
        </div>
      </header>
      {children}
    </motion.section>
  );
}

function Field({
  label,
  id,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-[11px] font-mono uppercase tracking-wider text-[var(--dashboard-text-muted)] mb-1.5">
        {label}
      </span>
      <input
        id={id}
        {...props}
        className="w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none transition-colors focus:border-[var(--accent)]/50 focus:ring-2 focus:ring-[var(--accent)]/20"
      />
    </label>
  );
}

export default function SettingsTab() {
  const t = useT();
  const toast = useToastSafe();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const { user, updateProfile, logout, tokenExpiry, refreshToken } = useAuth();
  const { theme, preference, setPreference, accent, setAccent } = useDashboardTheme();
  const { resetStore } = useDashboardStore();

  // ── Profile edit ──
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // ── Password ──
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [changingPw, setChangingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // ── Revoke all sessions ──
  const [revokingAll, setRevokingAll] = useState(false);
  const [revokeMsg, setRevokeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // ── Notifications pref ──
  const notifPref = useSyncExternalStore(subscribeNotif, getNotifSnapshot, getNotifServerSnapshot);

  const toggleNotif = () => {
    const next = !notifPref;
    try {
      localStorage.setItem(NOTIF_KEY, next ? "on" : "off");
    } catch {
      /* ignore */
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("storage"));
    }
  };

  // ── Delete account modal ──
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteDialogRef = useDialogA11y<HTMLDivElement>(confirmDelete, () => setConfirmDelete(false));
  useScrollLock(confirmDelete);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // ── Clear local data modal ──
  // Clearing the local store discards cached UI state; it is destructive and
  // must be confirmed, exactly like account deletion.
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);
  const clearLocalDialogRef = useDialogA11y<HTMLDivElement>(confirmClearLocal, () => setConfirmClearLocal(false));
  useScrollLock(confirmClearLocal);

  // ── Unsaved changes tracker ──
  // A draft counts as unsaved only while it differs from the saved name —
  // cancelling an edit must not leave a stale "unsaved" badge behind.
  const hasUnsavedNameChange =
    nameDraft.trim().length > 0 && nameDraft.trim() !== (user?.name ?? "").trim();
  const hasUnsavedPwChange = pw.next.length > 0 || pw.current.length > 0;
  const hasUnsavedChanges = hasUnsavedNameChange || hasUnsavedPwChange;

  const unsavedNameBadge = hasUnsavedNameChange && (
    <span className="ml-2 text-[11px] leading-none font-bold bg-[var(--dashboard-warning)] text-[var(--dashboard-text-inverse)] rounded-full inline-flex items-center justify-center min-w-2.5 h-2.5 px-0.5" title="Unsaved name change">
      +
    </span>
  );

  const unsavedPwBadge = hasUnsavedPwChange && (
    <span className="ml-2 text-[11px] leading-none font-bold bg-[var(--dashboard-warning)] text-[var(--dashboard-text-inverse)] rounded-full inline-flex items-center justify-center min-w-2.5 h-2.5 px-0.5" title="Unsaved password change">
      +
    </span>
  );

  const sessionInfo = useMemo(() => {
    if (!user) return null;
    return {
      expires: tokenExpiry ? new Date(tokenExpiry).toLocaleString("bn-BD") : "7 দিন",
    };
  }, [user, tokenExpiry]);

  const initial = user?.name?.charAt(0) ?? "U";

  const saveName = async () => {
    const trimmed = nameDraft.trim();
    if (trimmed.length < 2) {
      setNameMsg({ ok: false, text: t("settings.nameTooShort") });
      return;
    }
    setSavingName(true);
    setNameMsg(null);
    try {
      await updateProfile(trimmed);
      setNameMsg({ ok: true, text: t("settings.profileUpdated") });
      setEditingName(false);
    } catch (error) {
      setNameMsg({ ok: false, text: handleApiError(error).message });
    } finally {
      setSavingName(false);
    }
  };

  const changePassword = async () => {
    if (pw.next.length < 8) {
      setPwMsg({ ok: false, text: t("settings.pwTooShort") });
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwMsg({ ok: false, text: t("settings.pwMismatch") });
      return;
    }
    setChangingPw(true);
    setPwMsg(null);
    try {
      await account.changePassword(pw.current, pw.next, pw.confirm);
      // The server re-minted this device's cookie with a new tokenVersion —
      // resync the client's session timer so auto-refresh keeps working.
      await refreshToken();
      setPwMsg({ ok: true, text: t("settings.pwChanged") });
      setPw({ current: "", next: "", confirm: "" });
    } catch (error) {
      setPwMsg({ ok: false, text: handleApiError(error).message });
    } finally {
      setChangingPw(false);
    }
  };

  const handleRevokeSessions = async () => {
    setRevokingAll(true);
    setRevokeMsg(null);
    try {
      await account.revokeAllSessions();
      await logout();
    } catch (error) {
      setRevokeMsg({ ok: false, text: handleApiError(error).message });
      setRevokingAll(false);
    }
  };

  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Full account export comes from the server (GDPR Article 15/20). The
  // previous client-side version only dumped four profile fields and the
  // local UI cache, so it was not a real export of the user's data.
  const exportData = async () => {
    setExporting(true);
    setExportMsg(null);
    try {
      const blob = await account.exportData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `9th-grade-ai-export-${user?.handle ?? "user"}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportMsg({ ok: true, text: t("settings.exportDone") });
    } catch (error) {
      setExportMsg({ ok: false, text: handleApiError(error).message });
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await account.deleteAccount();
      await logout();
      router.replace("/");
    } catch (error) {
      setDeleteError(handleApiError(error).message);
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Page heading */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <div className="w-11 h-11 rounded-2xl bg-[var(--dashboard-primary-subtle)] border border-[var(--accent)]/25 flex items-center justify-center">
          <DeviceMobile className="w-5.5 h-5.5 text-[var(--dashboard-primary)]" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-display text-xl font-semibold text-[var(--text-primary)]">{t("settings.heading")}</h1>
          <p className="text-xs text-[var(--dashboard-text-muted)] font-mono">{t("settings.subheading")}</p>
        </div>
      </motion.div>

      {/* Profile */}
      <SectionCard
        icon={<User className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" />}
        title={t("settings.profileTitle")}
        description={t("settings.profileDesc")}
      >
        <div className="flex items-center gap-4 mb-5">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--primary)]/30 to-[var(--info)]/10 border border-[var(--accent)]/35 flex items-center justify-center text-xl font-bold text-[var(--dashboard-primary)]">
              {initial}
            </div>
            {(hasUnsavedNameChange || hasUnsavedPwChange) && (
              <span
                className="absolute top-1 left-1 text-[11px] leading-none font-bold bg-[var(--dashboard-warning)] text-[var(--dashboard-text-inverse)] rounded-full inline-flex items-center justify-center min-w-2.5 h-2.5 px-0.5"
                title={hasUnsavedPwChange ? "Unsaved password change" : "Unsaved changes"}
              >
                +
              </span>
            )}
            <span className="absolute bottom-1 right-1 w-3 h-3 rounded-full bg-[var(--accent)] border-2 border-[var(--surface-solid)]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void saveName();
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  autoFocus
                  aria-label={t("settings.editNameLabel")}
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-subtle border border-[var(--accent)]/40 text-sm text-[var(--text-primary)] outline-none"
                />
                <button
                  onClick={() => void saveName()}
                  disabled={savingName}
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--dashboard-text-inverse)] text-xs font-mono font-semibold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-60"
                >
                  {savingName ? t("settings.saving") : t("common.save")}
                </button>
                <button
                  onClick={() => {
                    setEditingName(false);
                    setNameDraft("");
                    setNameMsg(null);
                  }}
                  className="min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs font-mono text-[var(--dashboard-text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  aria-label={t("settings.cancelEditing")}
                >
                  {t("settings.cancel")}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-lg font-semibold text-[var(--text-primary)] truncate">{user?.name ?? "Student"}</p>
                <button
                  onClick={() => {
                    setNameDraft(user?.name ?? "");
                    setNameMsg(null);
                    setEditingName(true);
                  }}
                  className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg text-[var(--dashboard-text-muted)] hover:text-[var(--dashboard-primary)] hover:bg-[var(--dashboard-primary-subtle)] transition-colors"
                  aria-label={t("settings.editName")}
                >
                  <PencilSimple className="w-4 h-4" />
                </button>
              </div>
            )}
            <p className="text-xs text-[var(--dashboard-text-muted)] font-mono truncate">@{user?.handle ?? "student"}</p>
          </div>
        </div>
        {nameMsg ? (
          <p
            role={nameMsg.ok ? "status" : "alert"}
            className={`text-xs font-mono mb-4 flex items-center gap-1.5 ${nameMsg.ok ? "text-[var(--dashboard-primary)]" : "text-[var(--dashboard-danger)]"}`}
          >
            <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
            {nameMsg.text}
          </p>
        ) : null}
        <dl className="grid sm:grid-cols-2 gap-3">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 p-3 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <Envelope className="w-4 h-4 row-span-2 text-[var(--dashboard-primary)] flex-shrink-0" aria-hidden="true" />
            <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--dashboard-text-muted)]">{t("settings.email")}</dt>
            <dd className="text-sm text-[var(--dashboard-text-primary)] truncate">{user?.email ?? "—"}</dd>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 p-3 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <At className="w-4 h-4 row-span-2 text-[var(--dashboard-primary)] flex-shrink-0" aria-hidden="true" />
            <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--dashboard-text-muted)]">{t("settings.handle")}</dt>
            <dd className="text-sm text-[var(--dashboard-text-primary)] truncate">@{user?.handle ?? "student"}</dd>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 p-3 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)] sm:col-span-2">
            <Calendar className="w-4 h-4 row-span-2 text-[var(--dashboard-primary)] flex-shrink-0" aria-hidden="true" />
            <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--dashboard-text-muted)]">{t("settings.memberSince")}</dt>
            <dd className="text-sm text-[var(--dashboard-text-primary)]">{formatDate(user?.createdAt)}</dd>
          </div>
        </dl>
      </SectionCard>

      {/* Security */}
      <SectionCard
        icon={<Key className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" />}
        title={t("settings.securityTitle")}
        description={t("settings.securityDesc")}
      >
        <div className="grid sm:grid-cols-3 gap-3">
          <Field
            label={t("settings.currentPw")}
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={pw.current}
            onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
          />
          <Field
            label={t("settings.newPw")}
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={pw.next}
            onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
          />
          <Field
            label={t("settings.confirmPw")}
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={pw.confirm}
            onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
          />
        </div>
        {pwMsg ? (
          <p
            role={pwMsg.ok ? "status" : "alert"}
            className={`text-xs font-mono mt-3 flex items-center gap-1.5 ${pwMsg.ok ? "text-[var(--dashboard-primary)]" : "text-[var(--dashboard-danger)]"}`}
          >
            <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
            {pwMsg.text}
          </p>
        ) : null}
        <button
          onClick={() => void changePassword()}
          disabled={changingPw}
          className="mt-4 inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--dashboard-text-inverse)] text-sm font-mono font-semibold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {changingPw ? <Spinner className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Key className="w-4 h-4" aria-hidden="true" />}
          {changingPw ? t("settings.updating") : t("settings.changePw")}
        </button>
        <p className="mt-3 text-[11px] text-[var(--dashboard-text-muted)] font-mono flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--dashboard-primary)]" aria-hidden="true" />
          {t("settings.pwNote")}
        </p>

        {/* Revoke every active session across devices */}
        <div className="mt-5 pt-5 border-t border-default flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <DeviceMobile className="w-4 h-4 text-[var(--dashboard-primary)] flex-shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm text-[var(--dashboard-text-primary)] font-medium">{t("settings.revokeTitle")}</p>
              <p className="text-[11px] text-[var(--dashboard-text-muted)] font-mono">
                {t("settings.revokeDesc")}
              </p>
            </div>
          </div>
          <button
            onClick={() => void handleRevokeSessions()}
            disabled={revokingAll}
            className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--dashboard-danger-subtle)] text-[var(--dashboard-danger)] text-sm font-mono font-semibold hover:bg-[var(--dashboard-danger-subtle)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex-shrink-0"
          >
            {revokingAll ? <Spinner className="w-4 h-4 animate-spin" aria-hidden="true" /> : <ArrowCounterClockwise className="w-4 h-4" aria-hidden="true" />}
            {revokingAll ? t("auth.signingOut") : t("settings.revokeAll")}
          </button>
        </div>
        {revokeMsg && !revokeMsg.ok ? (
          <p role="alert" className="mt-2 text-xs font-mono text-[var(--dashboard-danger)] flex items-center gap-1.5">
            <Warning className="w-3.5 h-3.5" aria-hidden="true" />
            {revokeMsg.text}
          </p>
        ) : null}
      </SectionCard>

      {/* Preferences */}
      <SectionCard
        icon={<Bell className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" />}
        title={t("settings.prefsTitle")}
        description={t("settings.prefsDesc")}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <div className="flex items-center gap-3">
              {theme === "dark" ? <Moon className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" /> : <Sun className="w-5 h-5 text-[var(--dashboard-warning)]" aria-hidden="true" />}
              <div>
                <p className="text-sm text-[var(--dashboard-text-primary)] font-medium">{t("settings.appearance")}</p>
                <p className="text-[11px] text-[var(--dashboard-text-muted)] font-mono">
                  {preference === "system" ? t("settings.systemActive", { theme }) : t("settings.modeActive", { theme })}
                </p>
              </div>
            </div>
            <div
              className="flex items-center gap-1 rounded-xl border border-[var(--dashboard-border-muted)] bg-[var(--dashboard-surface-muted)] p-1"
              role="group"
              aria-label={t("settings.appearancePref")}
            >
              {(
                [
                  { id: "light", label: t("settings.light") },
                  { id: "dark", label: t("settings.dark") },
                  { id: "system", label: t("settings.auto") },
                ] as const
              ).map((opt) => {
                const active = preference === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setPreference(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] min-w-[52px] rounded-lg px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] ${
                      active
                        ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-text-inverse)] shadow-sm"
                        : "text-[var(--dashboard-text-secondary)] hover:text-[var(--dashboard-text-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <div>
              <p className="text-sm text-[var(--dashboard-text-primary)] font-medium">Accent Palette</p>
              <p className="text-[11px] text-[var(--dashboard-text-muted)] font-mono">
                {ACCENT_PALETTES.find((p) => p.id === accent)?.label ?? "Teal"} theme accent
              </p>
            </div>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Accent color palette"
            >
              {ACCENT_PALETTES.map((p) => {
                const active = accent === p.id;
                const swatch = theme === "dark" ? p.swatchDark : p.swatchLight;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setAccent(p.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)] ${
                      active
                        ? "border-[var(--dashboard-primary)] bg-[var(--dashboard-primary-subtle)] text-[var(--dashboard-text-primary)]"
                        : "border-[var(--dashboard-border-muted)] bg-[var(--dashboard-surface-muted)] text-[var(--dashboard-text-secondary)] hover:text-[var(--dashboard-text-primary)]"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: swatch }}
                      aria-hidden="true"
                    />
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" />
              <div>
                <p className="text-sm text-[var(--dashboard-text-primary)] font-medium">{t("settings.notifTitle")}</p>
                <p className="text-[11px] text-[var(--dashboard-text-muted)] font-mono">{t("settings.notifDesc")}</p>
              </div>
            </div>
            <button
              onClick={toggleNotif}
              className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
              role="switch"
              aria-checked={notifPref}
              aria-label={t("settings.toggleNotif")}
            >
              <span className="relative block w-14 h-7 rounded-full bg-[var(--surface-overlay)] border border-[var(--border-strong)]" aria-hidden="true">
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 32 }}
                  className={`absolute top-0.5 w-6 h-6 rounded-full bg-[var(--accent)] ${notifPref ? "left-[30px]" : "left-0.5"}`}
                />
              </span>
            </button>
          </div>
        </div>
      </SectionCard>

      {/* BYOS: Data & Storage, User-Owned Google Drive */}
      <DataStorageCard />

      {/* Session & data */}
      <SectionCard
        icon={<Database className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" />}
        title={t("settings.sessionTitle")}
        description={t("settings.sessionDesc")}
      >
        <dl className="grid sm:grid-cols-2 gap-3 mb-5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 p-3 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <DeviceMobile className="w-4 h-4 row-span-2 text-[var(--dashboard-primary)] flex-shrink-0" aria-hidden="true" />
            <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--dashboard-text-muted)]">{t("settings.signedInAs")}</dt>
            <dd className="text-sm text-[var(--dashboard-text-primary)] truncate">{user?.email ?? "—"}</dd>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 p-3 rounded-xl bg-subtle border border-[var(--dashboard-border-muted)]">
            <ArrowCounterClockwise className="w-4 h-4 row-span-2 text-[var(--dashboard-primary)] flex-shrink-0" aria-hidden="true" />
            <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--dashboard-text-muted)]">{t("settings.sessionExpiry")}</dt>
            <dd className="text-sm text-[var(--dashboard-text-primary)] truncate">{sessionInfo?.expires ?? "—"}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => void exportData()}
            disabled={exporting}
            aria-busy={exporting}
            className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl border border-[var(--accent)]/30 bg-[var(--dashboard-primary-subtle)] text-[var(--dashboard-primary)] text-sm font-mono hover:bg-[var(--dashboard-primary-subtle)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {exporting ? (
              <Spinner className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4" aria-hidden="true" />
            )}
            {exporting ? t("settings.exporting") : t("settings.exportData")}
          </button>
          <button
            onClick={() => setConfirmClearLocal(true)}
            className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-subtle text-[var(--dashboard-text-secondary)] text-sm font-mono hover:border-[var(--border-default)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            {t("settings.clearLocal")}
          </button>
        </div>
        {exportMsg ? (
          <p
            role={exportMsg.ok ? "status" : "alert"}
            className={`mt-3 text-xs font-mono ${exportMsg.ok ? "text-[var(--dashboard-primary)]" : "text-[var(--dashboard-danger)]"}`}
          >
            {exportMsg.text}
          </p>
        ) : null}
      </SectionCard>

      {/* Danger zone */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[var(--danger)]/25 bg-[var(--dashboard-danger-subtle)] p-5 sm:p-6"
      >
        <header className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--dashboard-danger-subtle)] border border-[var(--danger)]/25 flex items-center justify-center flex-shrink-0">
            <Warning className="w-5 h-5 text-[var(--dashboard-danger)]" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--dashboard-danger)] uppercase tracking-wider">{t("settings.dangerTitle")}</h3>
            <p className="text-xs text-[var(--dashboard-text-muted)] mt-0.5">{t("settings.dangerDesc")}</p>
          </div>
        </header>
        <div className="flex flex-wrap items-center gap-3">
          <LogoutButton variant="solid" aria-label={t("settings.logoutAccount")} />
          <button
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl bg-[var(--dashboard-danger-subtle)] border border-[var(--danger)]/30 text-[var(--dashboard-danger)] text-sm font-mono hover:bg-[var(--dashboard-danger-subtle)] transition-colors"
          >
            <Trash className="w-4 h-4" aria-hidden="true" />
            {t("settings.deleteAccount")}
          </button>
        </div>
      </motion.section>

      {/* About */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl border border-default p-5 sm:p-6"
      >
        <header className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--dashboard-primary-subtle)] border border-[var(--accent)]/25 flex items-center justify-center flex-shrink-0">
            <Info className="w-5 h-5 text-[var(--dashboard-primary)]" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] uppercase tracking-wider">{t("settings.aboutTitle")}</h3>
            <p className="text-xs text-[var(--dashboard-text-muted)] mt-0.5">              {t("settings.aboutDesc")}</p>
          </div>
        </header>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-xs font-mono">
          <div>
            <dt className="text-[var(--dashboard-text-muted)] uppercase tracking-wider text-[11px]">{t("settings.version")}</dt>
            <dd className="text-[var(--dashboard-text-primary)] mt-0.5">v{APP_VERSION}</dd>
          </div>
          <div>
            <dt className="text-[var(--dashboard-text-muted)] uppercase tracking-wider text-[11px]">{t("settings.plan")}</dt>
            <dd className="text-[var(--dashboard-text-primary)] mt-0.5">{t("settings.freeForever")}</dd>
          </div>
          <div>
            <dt className="text-[var(--dashboard-text-muted)] uppercase tracking-wider text-[11px]">{t("settings.oss")}</dt>
            <dd className="text-[var(--dashboard-text-primary)] mt-0.5">MIT License</dd>
          </div>
        </dl>
      </motion.section>

      {/* Clear local data confirmation modal */}
      <AnimatePresence>
        {confirmClearLocal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-local-title"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-sm"
              onClick={() => setConfirmClearLocal(false)}
            />
            <motion.div
              ref={clearLocalDialogRef}
              tabIndex={-1}
              initial={{ scale: shouldReduceMotion ? 1 : 0.95, y: shouldReduceMotion ? 0 : 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="relative w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-raised)] p-6 shadow-panel"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-subtle border border-[var(--border-strong)] flex items-center justify-center">
                    <Database className="w-5 h-5 text-[var(--dashboard-text-primary)]" aria-hidden="true" />
                  </div>
                  <h2 id="clear-local-title" className="text-lg font-semibold text-[var(--text-primary)]">
                    {t("settings.clearLocalTitle")}
                  </h2>
                </div>
                <button
                  onClick={() => setConfirmClearLocal(false)}
                  className="p-1.5 rounded-lg text-[var(--dashboard-text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  aria-label={t("common.close")}
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-sm text-[var(--dashboard-text-muted)] leading-relaxed">
                {t("settings.clearLocalBody")}
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setConfirmClearLocal(false)}
                  className="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] text-sm font-mono text-[var(--dashboard-text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {t("common.cancel")}
                </button>
                <button
                  onClick={() => {
                    resetStore();
                    setConfirmClearLocal(false);
                    toast.success(t("settings.clearLocalDone"));
                  }}
                  className="min-h-11 px-4 py-2 rounded-xl bg-[var(--dashboard-danger-subtle)] border border-[var(--danger)]/30 text-[var(--dashboard-danger)] text-sm font-mono hover:brightness-110 transition-colors"
                >
                  {t("settings.clearLocalConfirm")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t("settings.confirmDeleteLabel")}
          >
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-sm"
              onClick={() => setConfirmDelete(false)}
            />
            <motion.div
              ref={deleteDialogRef}
              tabIndex={-1}
              initial={{ scale: shouldReduceMotion ? 1 : 0.95, y: shouldReduceMotion ? 0 : 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="relative w-full max-w-md rounded-2xl border border-[var(--danger)]/25 bg-[var(--surface-raised)] p-6 shadow-panel"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--dashboard-danger-subtle)] border border-[var(--danger)]/25 flex items-center justify-center">
                    <Trash className="w-5 h-5 text-[var(--dashboard-danger)]" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t("settings.deleteTitle")}</h2>
                </div>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="p-1.5 rounded-lg text-[var(--dashboard-text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  aria-label={t("common.close")}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[var(--dashboard-text-muted)] leading-relaxed">
                {t("settings.deleteBody")}
              </p>
              {deleteError ? (
                <p role="alert" className="mt-3 text-xs font-mono text-[var(--dashboard-danger)]">{deleteError}</p>
              ) : null}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl border border-[var(--border-strong)] text-sm font-mono text-[var(--dashboard-text-secondary)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-60"
                >
                  {t("settings.cancel")}
                </button>
                <button
                  onClick={() => void handleDelete()}
                  disabled={deleting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--danger)] text-[var(--dashboard-text-inverse)] text-sm font-mono font-semibold hover:bg-[var(--danger)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {deleting ? <Spinner className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Trash className="w-4 h-4" aria-hidden="true" />}
                  {deleting ? t("settings.deleting") : t("settings.deleteForever")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}