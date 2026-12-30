"use client";

import { FormEvent, useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, isApiError } from "@/lib/api";
import { useApp } from "@/lib/store";
import { writeSessionToken } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { AlertCircle, ChevronLeft, Eye, EyeOff, X } from "lucide-react";
import { accountApiMessage } from "../accountApiMessage";
import { SettingsSkeleton } from "@/components/PageSkeleton";

export default function SettingsPasswordPage() {
  const router = useRouter();
  const { user, setSessionUser, sessionReady } = useApp();
  const { t } = useI18n();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentRef = useRef<HTMLInputElement>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const onChangePassword = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!user) return;
      setError(null);
      if (!currentPassword) {
        setError(t("settings.deletePasswordRequired"));
        currentRef.current?.focus();
        return;
      }
      if (!newPassword.trim() || newPassword.length < 8) {
        setError(t("login.passwordTooShort"));
        newRef.current?.focus();
        return;
      }
      if (new TextEncoder().encode(newPassword).length > 72) {
        setError(t("login.passwordTooLong"));
        newRef.current?.focus();
        return;
      }
      if (newPassword === currentPassword) {
        setError(t("settings.chooseDifferentPassword"));
        newRef.current?.focus();
        return;
      }
      if (newPassword !== confirmPassword) {
        setError(t("settings.passwordMismatch"));
        confirmRef.current?.focus();
        return;
      }
      setSavingPassword(true);
      try {
        const session = await api.changePassword(currentPassword, newPassword);
        writeSessionToken(session.access_token);
        setSessionUser(session.user);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        router.replace("/settings?password=updated");
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const status = isApiError(err) ? err.status : undefined;
        if (status === 401 || message.includes("Email or password") || /didn['’]t work/i.test(message)) {
          setError(t("settings.currentPasswordIncorrect"));
        } else {
          setError(accountApiMessage(message, t, status));
        }
      } finally {
        setSavingPassword(false);
      }
    },
    [user, currentPassword, newPassword, confirmPassword, setSessionUser, router, t]
  );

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
    <div className="mx-auto max-w-lg space-y-6" data-testid="settings-password-page">
      <div>
        <Link
          href="/settings"
          data-testid="settings-password-back"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-fg hover:underline underline-offset-2"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
          {t("settings.backToSettings")}
        </Link>
        <h1 className="type-title text-fg">{t("settings.changePasswordTitle")}</h1>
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
        data-testid="settings-change-password"
        onSubmit={(e) => void onChangePassword(e)}
        noValidate
      >
        <label className="block text-sm text-fg" htmlFor="current-password">
          {t("settings.currentPassword")}
        </label>
        <div className="relative">
          <input
            ref={currentRef}
            id="current-password"
            type={showCurrentPassword ? "text" : "password"}
            autoComplete="current-password"
            value={currentPassword}
            disabled={savingPassword}
            data-testid="settings-change-password-current"
            className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 pr-14 text-base text-fg placeholder:text-fg-muted disabled:opacity-60 sm:text-sm"
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (error) setError(null);
            }}
          />
          <button
            type="button"
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-sunken"
            onClick={() => setShowCurrentPassword((v) => !v)}
            aria-label={showCurrentPassword ? t("login.hidePassword") : t("login.showPassword")}
            data-testid="settings-change-password-current-toggle"
          >
            {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="space-y-1">
          <label className="block text-sm text-fg" htmlFor="new-password">
            {t("settings.newPassword")}
          </label>
          <p id="new-password-rule" className="text-sm text-fg" data-testid="settings-password-rule">
            {t("settings.passwordRuleHint")}
          </p>
        </div>
        <div className="relative">
          <input
            ref={newRef}
            id="new-password"
            type={showNewPassword ? "text" : "password"}
            autoComplete="new-password"
            value={newPassword}
            disabled={savingPassword}
            aria-describedby="new-password-rule"
            data-testid="settings-change-password-new"
            className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 pr-14 text-base text-fg placeholder:text-fg-muted disabled:opacity-60 sm:text-sm"
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (error) setError(null);
            }}
          />
          <button
            type="button"
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-sunken"
            onClick={() => setShowNewPassword((v) => !v)}
            aria-label={showNewPassword ? t("login.hidePassword") : t("login.showPassword")}
            data-testid="settings-change-password-new-toggle"
          >
            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <label className="block text-sm text-fg" htmlFor="confirm-password">
          {t("settings.confirmPassword")}
        </label>
        <div className="relative">
          <input
            ref={confirmRef}
            id="confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            disabled={savingPassword}
            data-testid="settings-change-password-confirm"
            className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 pr-14 text-base text-fg placeholder:text-fg-muted disabled:opacity-60 sm:text-sm"
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError(null);
            }}
          />
          <button
            type="button"
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-sunken"
            onClick={() => setShowConfirmPassword((v) => !v)}
            aria-label={showConfirmPassword ? t("login.hidePassword") : t("login.showPassword")}
            data-testid="settings-change-password-confirm-toggle"
          >
            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          data-testid="settings-change-password-submit"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 sm:w-auto"
        >
          {savingPassword ? t("common.saving") : t("settings.updatePassword")}
        </button>
      </form>
    </div>
  );
}
