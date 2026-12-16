"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { api } from "@/lib/api";
import { useApp } from "@/lib/store";
import { DEFAULT_PROTOCOLS_TZ } from "@/lib/protocolCompletions";
import { detectDeviceTimezone } from "@/lib/deviceTimezone";
import { useI18n, translate, type Locale } from "@/lib/i18n";
import {
  disableMorningReminder,
  enableMorningReminder,
  morningReminderShowsDenied,
  morningReminderToggleOn,
  readMorningReminderUi,
  syncMorningReminder,
} from "@/lib/morningReminder";
import { Bell, Languages, Clock, UserRound, KeyRound, ChevronRight } from "lucide-react";
import { SettingsSkeleton } from "@/components/PageSkeleton";

function SettingsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, setSessionUser, sessionReady } = useApp();
  const { t, locale, setLocale, locales, labels } = useI18n();
  const [langSelect, setLangSelect] = useState<Locale>(locale);
  const [firstName, setFirstName] = useState("");
  const [savingLang, setSavingLang] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deviceTz, setDeviceTz] = useState<string | null>(null);
  const [showMorningReminder, setShowMorningReminder] = useState(false);
  const [reminderOn, setReminderOn] = useState(false);
  const [reminderDenied, setReminderDenied] = useState(false);
  const [reminderPending, setReminderPending] = useState(false);
  const langSaveGen = useRef(0);

  const passwordUpdated = searchParams.get("password") === "updated";
  const displayFeedback = feedback ?? (passwordUpdated ? t("settings.passwordUpdated") : null);

  useEffect(() => {
    const read = () => setDeviceTz(detectDeviceTimezone());
    read();
    const onVisibility = () => {
      if (document.visibilityState === "visible") read();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", read);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", read);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    setShowMorningReminder(true);
    let active = true;
    const refresh = () => {
      void readMorningReminderUi().then((next) => {
        if (!active) return;
        setReminderOn(morningReminderToggleOn(next.preferenceOn, next.permission));
        setReminderDenied(morningReminderShowsDenied(next.permission));
      });
    };
    refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    setLangSelect(locale);
  }, [locale]);

  useEffect(() => {
    if (!user) return;
    setFirstName(user.first_name?.trim() || "");
  }, [user?.id, user?.first_name]);

  useEffect(() => {
    if (!passwordUpdated) return;
    setFeedback(t("settings.passwordUpdated"));
    setError(null);
    router.replace("/settings");
  }, [passwordUpdated, router, t]);

  const saveFirstName = useCallback(async () => {
    if (!user) return;
    setSavingName(true);
    setError(null);
    setFeedback(null);
    try {
      const next = firstName.trim() || null;
      const updated = await api.patchUserSettings(user.id, {
        first_name: next,
      });
      setSessionUser(updated);
      setFirstName(updated.first_name?.trim() || "");
      setFeedback(
        next ? t("settings.savedName", { name: next }) : t("settings.savedNameCleared")
      );
    } catch {
      setError(t("settings.saveFailed"));
    } finally {
      setSavingName(false);
    }
  }, [user, firstName, setSessionUser, t]);

  const onLanguageChange = useCallback(
    async (next: Locale) => {
      const previous = locale;
      const gen = ++langSaveGen.current;
      setLangSelect(next);
      // Soft apply on change (same UX as immediate chrome switch).
      setLocale(next);
      if (user) void syncMorningReminder({ locale: next, signedIn: true });
      if (!user) return;
      setSavingLang(true);
      setError(null);
      setFeedback(null);
      try {
        const updated = await api.patchUserSettings(user.id, {
          preferred_locale: next,
        });
        if (gen !== langSaveGen.current) return;
        setSessionUser(updated);
        setFeedback(
          translate(next, "settings.savedLanguage", { label: labels[next] })
        );
      } catch {
        if (gen !== langSaveGen.current) return;
        setLangSelect(previous);
        setLocale(previous);
        void syncMorningReminder({ locale: previous, signedIn: true });
        setError(translate(previous, "settings.saveFailed"));
      } finally {
        if (gen === langSaveGen.current) setSavingLang(false);
      }
    },
    [user, locale, setLocale, setSessionUser, labels]
  );

  const onMorningReminderToggle = useCallback(async () => {
    if (!showMorningReminder || reminderPending) return;
    setReminderPending(true);
    try {
      if (reminderOn) await disableMorningReminder();
      else await enableMorningReminder(locale);
    } finally {
      const next = await readMorningReminderUi();
      setReminderOn(morningReminderToggleOn(next.preferenceOn, next.permission));
      setReminderDenied(morningReminderShowsDenied(next.permission));
      setReminderPending(false);
    }
  }, [showMorningReminder, reminderPending, reminderOn, locale]);

  const displayTz =
    deviceTz || user?.preferred_timezone?.trim() || DEFAULT_PROTOCOLS_TZ;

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
    <div className="mx-auto max-w-lg space-y-6" data-testid="settings-page">
      <div>
        <h1 className="type-title text-fg">{t("settings.title")}</h1>
        <p className="mt-1 text-sm text-fg-secondary">{t("settings.subtitle")}</p>
        <p className="mt-1 text-sm text-fg" data-testid="settings-signed-in">
          {t("settings.signedInAs", { email: user.email })}
        </p>
      </div>

      {(displayFeedback || error) && (
        <div className="space-y-1" data-testid="settings-feedback-banner">
          {displayFeedback && (
            <p className="text-sm text-growth-ink" role="status" data-testid="settings-feedback">
              {displayFeedback}
            </p>
          )}
          {error && (
            <p className="text-sm text-danger" role="alert" data-testid="settings-error">
              {error}
            </p>
          )}
        </div>
      )}

      <section
        className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-first-name"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
            <UserRound className="h-4 w-4 shrink-0 text-growth" aria-hidden />
            {t("settings.nameTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg">{t("settings.nameHelp")}</p>
        </div>

        <label className="block text-sm text-fg-secondary" htmlFor="first-name">
          {t("settings.nameLabel")}
        </label>
        <input
          id="first-name"
          type="text"
          maxLength={64}
          autoComplete="given-name"
          placeholder={t("settings.namePlaceholder")}
          value={firstName}
          disabled={savingName}
          data-testid="settings-first-name-input"
          className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 text-sm text-fg placeholder:text-fg-muted disabled:opacity-60"
          onChange={(e) => setFirstName(e.target.value)}
        />

        <button
          type="button"
          disabled={savingName}
          data-testid="settings-first-name-save"
          onClick={() => void saveFirstName()}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 sm:w-auto"
        >
          {savingName ? t("common.saving") : t("settings.saveName")}
        </button>
      </section>

      <section
        className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-language"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
            <Languages className="h-4 w-4 shrink-0 text-growth" aria-hidden />
            {t("settings.languageTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg">{t("settings.languageHelp")}</p>
        </div>

        <label className="block text-sm text-fg-secondary" htmlFor="lang-select">
          {t("settings.languageLabel")}
        </label>
        <select
          id="lang-select"
          disabled={savingLang}
          className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 text-sm text-fg disabled:opacity-60"
          value={langSelect}
          data-testid="settings-lang-select"
          onChange={(e) => void onLanguageChange(e.target.value as Locale)}
        >
          {locales.map((code) => (
            <option key={code} value={code}>
              {labels[code]}
            </option>
          ))}
        </select>
      </section>

      <section
        className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-timezone"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
            <Clock className="h-4 w-4 shrink-0 text-growth" aria-hidden />
            {t("settings.timezoneTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg">{t("settings.timezoneHelp")}</p>
        </div>

        <p className="text-sm text-fg" data-testid="settings-tz-device">
          {t("settings.deviceTimezone", { tz: displayTz })}
        </p>
      </section>

      {showMorningReminder && (
        <section
          className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
          data-testid="settings-morning-reminder"
        >
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
              <Bell className="h-4 w-4 shrink-0 text-growth" aria-hidden />
              {t("settings.morningReminderTitle")}
            </h2>
            <p className="mt-1 text-sm text-fg" data-testid="settings-morning-reminder-help">
              {t("settings.morningReminderHelp")}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminderOn}
            disabled={reminderPending}
            data-testid="settings-morning-reminder-toggle"
            onClick={() => void onMorningReminderToggle()}
            className="flex min-h-11 w-full items-center justify-between gap-3 text-left disabled:opacity-60"
          >
            <span className="text-sm font-medium text-fg">{t("settings.morningReminderToggle")}</span>
            <span
              aria-hidden
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-border ${reminderOn ? "bg-growth" : "bg-sunken"}`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-soft ${reminderOn ? "translate-x-5" : "translate-x-0.5"}`}
              />
            </span>
          </button>

          {reminderDenied && (
            <p className="text-sm text-fg" role="status" data-testid="settings-morning-reminder-denied">
              {t("settings.morningReminderDenied")}
            </p>
          )}
        </section>
      )}

      <section
        className="space-y-1 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-account"
      >
        <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-fg">
          <KeyRound className="h-4 w-4 shrink-0 text-growth" aria-hidden />
          {t("settings.accountTitle")}
        </h2>

        <Link
          href="/settings/password"
          data-testid="settings-change-password-link"
          className="flex min-h-11 w-full items-center justify-between gap-3 text-sm font-medium text-fg"
        >
          <span>{t("settings.changePasswordTitle")}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-fg" aria-hidden />
        </Link>

        <Link
          href="/settings/delete-account"
          data-testid="settings-delete-account-link"
          className="flex min-h-11 w-full items-center justify-between gap-3 text-sm font-medium text-danger"
        >
          <span>{t("settings.deleteAccountTitle")}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-danger" aria-hidden />
        </Link>
      </section>

      <p
        className="type-caption text-fg-muted"
        data-testid="settings-privacy-footer"
      >
        <Link
          href="/privacy"
          className="text-fg-secondary underline-offset-2 hover:underline"
        >
          {t("privacy.link")}
        </Link>
        <span aria-hidden className="mx-1.5 text-fg-secondary">
          ·
        </span>
        <span className="text-fg-secondary">{t("privacy.copyrightShort")}</span>
      </p>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsList />
    </Suspense>
  );
}
