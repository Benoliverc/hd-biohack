"use client";

import { FormEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, isApiError } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { AlertCircle, ChevronLeft, Eye, EyeOff, X } from "lucide-react";
import { accountApiMessage } from "../accountApiMessage";
import { SettingsSkeleton } from "@/components/PageSkeleton";
import { triggerHaptic, triggerNotificationHaptic } from "@/lib/haptics";

function focusableInDialog(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  return Array.from(nodes).filter(
    (el) => el.getAttribute("aria-hidden") !== "true" && !el.hasAttribute("inert")
  );
}

export default function SettingsDeleteAccountPage() {
  const router = useRouter();
  const { user, sessionReady, signOut } = useApp();
  const { t } = useI18n();
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [savingDelete, setSavingDelete] = useState(false);
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const deleteSubmitRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusOnClose = useRef(false);

  useLayoutEffect(() => {
    if (!confirmOpen) return;
    restoreFocusOnClose.current = true;
    cancelRef.current?.focus();
  }, [confirmOpen]);

  useEffect(() => {
    if (!confirmOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [confirmOpen]);

  useEffect(() => {
    if (confirmOpen) return;
    if (!restoreFocusOnClose.current) return;
    restoreFocusOnClose.current = false;
    deleteSubmitRef.current?.focus();
  }, [confirmOpen]);

  useEffect(() => {
    if (!confirmOpen || !savingDelete) return;
    const root = dialogRef.current;
    if (!root) return;
    if (!root.contains(document.activeElement)) root.focus();
  }, [confirmOpen, savingDelete]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !savingDelete) {
        event.preventDefault();
        setConfirmOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const list = focusableInDialog(root);
      if (list.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !root.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !root.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, savingDelete]);

  const onRequestDelete = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      if (!user) return;
      setError(null);
      if (deleteEmail.trim().toLowerCase() !== user.email.trim().toLowerCase()) {
        setError(t("settings.deleteConfirmMismatch"));
        emailRef.current?.focus();
        return;
      }
      if (!deletePassword) {
        setError(t("settings.deletePasswordRequired"));
        passwordRef.current?.focus();
        return;
      }
      setConfirmOpen(true);
    },
    [user, deleteEmail, deletePassword, t]
  );

  const onConfirmDelete = useCallback(async () => {
    if (!user || savingDelete) return;
    setError(null);
    setSavingDelete(true);
    try {
      await api.deleteAccount(deletePassword, deleteEmail.trim());
      void triggerNotificationHaptic("warning");
      restoreFocusOnClose.current = false;
      setConfirmOpen(false);
      signOut();
      router.replace("/login");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = isApiError(err) ? err.status : undefined;
      setError(accountApiMessage(message, t, status));
      setConfirmOpen(false);
      setSavingDelete(false);
    }
  }, [user, savingDelete, deleteEmail, deletePassword, signOut, router, t]);

  if (!sessionReady) {
    return <SettingsSkeleton />;
  }

  if (!user) {
    return (
      <p className="text-sm text-fg-muted">
        <Link href="/login" className="underline">
          {t("empty.signInSettings")}
        </Link>{" "}
        {t("settings.signInPrompt")}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6" data-testid="settings-delete-page">
      <div>
        <Link
          href="/settings"
          data-testid="settings-delete-back"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-fg hover:underline underline-offset-2"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
          {t("settings.backToSettings")}
        </Link>
        <h1 className="type-title text-fg">{t("settings.deleteAccountTitle")}</h1>
      </div>

      {error && (
        <div className="space-y-1" data-testid="settings-feedback-banner">
          <div
            role="alert"
            data-testid="settings-error"
            className="flex items-start justify-between gap-3 rounded-xl border border-danger bg-elevated px-4 py-3 text-sm text-danger"
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
              <p className="min-w-0 leading-snug">{error}</p>
            </div>
            <button
              type="button"
              aria-label={t("settings.dismissNotice")}
              onClick={() => setError(null)}
              className="-my-2 -mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-sunken"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      <form
        className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-delete-account"
        onSubmit={onRequestDelete}
        noValidate
      >
        <p className="text-sm text-fg" data-testid="settings-delete-help">
          {t("settings.deleteAccountHelp")}
        </p>
        <p className="text-sm font-medium text-fg" data-testid="settings-delete-email-current">
          {user.email}
        </p>

        <label className="block text-sm text-fg" htmlFor="delete-email">
          {t("settings.deleteConfirmLabel")}
        </label>
        <input
          ref={emailRef}
          id="delete-email"
          type="email"
          autoComplete="off"
          value={deleteEmail}
          disabled={savingDelete}
          data-testid="settings-delete-email"
          className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 text-base text-fg placeholder:text-fg-muted disabled:opacity-60 sm:text-sm"
          onChange={(e) => {
            setDeleteEmail(e.target.value);
            if (error) setError(null);
          }}
        />

        <label className="block text-sm text-fg" htmlFor="delete-password">
          {t("settings.currentPassword")}
        </label>
        <div className="relative">
          <input
            ref={passwordRef}
            id="delete-password"
            type={showDeletePassword ? "text" : "password"}
            autoComplete="current-password"
            value={deletePassword}
            disabled={savingDelete}
            data-testid="settings-delete-password"
            className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 pr-14 text-base text-fg placeholder:text-fg-muted disabled:opacity-60 sm:text-sm"
            onChange={(e) => {
              setDeletePassword(e.target.value);
              if (error) setError(null);
            }}
          />
          <button
            type="button"
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-sunken"
            onClick={() => setShowDeletePassword((v) => !v)}
            aria-label={showDeletePassword ? t("login.hidePassword") : t("login.showPassword")}
            data-testid="settings-delete-password-toggle"
          >
            {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <button
          type="submit"
          ref={deleteSubmitRef}
          disabled={savingDelete}
          data-testid="settings-delete-submit"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-danger bg-transparent px-4 py-2.5 text-sm font-semibold text-danger hover:bg-danger-soft disabled:opacity-50 sm:w-auto"
        >
          {savingDelete ? t("common.saving") : t("settings.deleteAccountSubmit")}
        </button>
      </form>

      {confirmOpen && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 focus-visible:outline-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-confirm-title"
          data-testid="settings-delete-confirm-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingDelete) {
              setConfirmOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-elevated p-5 shadow-soft">
            <h2 id="delete-account-confirm-title" className="type-section text-fg">
              {t("settings.deleteAccountTitle")}
            </h2>
            <p className="text-sm text-fg">{t("settings.deleteAccountHelp")}</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                ref={cancelRef}
                disabled={savingDelete}
                data-testid="settings-delete-confirm-cancel"
                onClick={() => {
                  void triggerHaptic("light");
                  setConfirmOpen(false);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-medium text-fg hover:border-growth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
              >
                {t("settings.cancel")}
              </button>
              <button
                type="button"
                disabled={savingDelete}
                data-testid="settings-delete-confirm-proceed"
                onClick={() => void onConfirmDelete()}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-transparent px-4 py-2.5 text-sm font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
              >
                {savingDelete ? t("common.saving") : t("settings.deleteAccountSubmit")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
