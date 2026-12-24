"use client";

import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { api, type MindStyleState } from "@/lib/api";
import { useApp } from "@/lib/store";
import { DEFAULT_PROTOCOLS_TZ } from "@/lib/protocolCompletions";
import { detectDeviceTimezone } from "@/lib/deviceTimezone";
import { ensureLocaleCatalog, useI18n, translate, type Locale } from "@/lib/i18n";
import {
  disableMorningReminder,
  enableMorningReminder,
  morningReminderShowsDenied,
  morningReminderToggleOn,
  readMorningReminderUi,
  syncMorningReminder,
} from "@/lib/morningReminder";
import { triggerHaptic } from "@/lib/haptics";
import { useTheme } from "@/components/ThemeProvider";
import { THEME_PREFERENCES, type ThemePreference } from "@/lib/theme";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock,
  KeyRound,
  Languages,
  Monitor,
  Moon,
  Sun,
  SunMoon,
  UserRound,
  X,
} from "lucide-react";
import { SettingsSkeleton } from "@/components/PageSkeleton";

function scrollBannerIntoViewIfOffscreen(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;
  const rect = el.getBoundingClientRect();
  const headerRaw = getComputedStyle(document.documentElement).getPropertyValue("--app-header-h");
  const headerH = Number.parseFloat(headerRaw) || 96;
  if (rect.top >= headerH && rect.bottom <= window.innerHeight) return;
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
}

function SettingsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, setSessionUser, sessionReady, previewAsFree, signOut } = useApp();
  const { t, locale, setLocale, locales, labels } = useI18n();
  const { preference: themePreference, setPreference: setThemePreference } = useTheme();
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
  const bannerRef = useRef<HTMLDivElement>(null);
  const [mindStyle, setMindStyle] = useState<MindStyleState | null>(null);

  const passwordUpdated = searchParams.get("password") === "updated";
  const displayFeedback = feedback ?? (passwordUpdated ? t("settings.passwordUpdated") : null);
  const savedFirstName = user?.first_name?.trim() || "";
  const isNameDirty = firstName.trim() !== savedFirstName;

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
    let stateHandle: PluginListenerHandle | null = null;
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
    void App.addListener("appStateChange", ({ isActive }) => {
      if (isActive && active) refresh();
    }).then((listener) => {
      if (!active) {
        void listener.remove();
      } else {
        stateHandle = listener;
      }
    });
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", refresh);
      if (stateHandle) void stateHandle.remove();
    };
  }, []);

  useEffect(() => {
    setLangSelect(locale);
  }, [locale]);

  const activeUserId = user?.id ?? null;
  const activeUserFirstName = user?.first_name ?? null;
  useEffect(() => {
    if (activeUserId == null) return;
    setFirstName(activeUserFirstName?.trim() || "");
  }, [activeUserId, activeUserFirstName]);

  useEffect(() => {
    if (!user) return;
    let cancel = false;
    void api.getMindStyle().then((next) => {
      if (!cancel) setMindStyle(next);
    }).catch(() => {
      if (!cancel) setMindStyle({ status: "off" });
    });
    return () => {
      cancel = true;
    };
  }, [user]);

  useEffect(() => {
    if (!passwordUpdated) return;
    setFeedback(t("settings.passwordUpdated"));
    setError(null);
    router.replace("/settings");
  }, [passwordUpdated, router, t]);

  useEffect(() => {
    if (!displayFeedback && !error) return;
    scrollBannerIntoViewIfOffscreen(bannerRef.current);
  }, [displayFeedback, error]);

  const saveFirstName = useCallback(async () => {
    if (!user || savingName || !isNameDirty) return;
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
      void triggerHaptic("light");
      setFeedback(
        next ? t("settings.savedName", { name: next }) : t("settings.savedNameCleared")
      );
    } catch {
      setError(t("settings.saveFailed"));
    } finally {
      setSavingName(false);
    }
  }, [user, savingName, isNameDirty, firstName, setSessionUser, t]);

  const onFirstNameSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      void saveFirstName();
    },
    [saveFirstName]
  );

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
        const [, updated] = await Promise.all([
          ensureLocaleCatalog(next).catch(() => undefined),
          api.patchUserSettings(user.id, {
            preferred_locale: next,
          }),
        ]);
        if (gen !== langSaveGen.current) return;
        setSessionUser(updated);
        void triggerHaptic("selection");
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

  const onThemeChange = useCallback(
    (next: ThemePreference) => {
      if (next === themePreference) return;
      setThemePreference(next);
      void triggerHaptic("selection");
      setError(null);
      const label =
        next === "system"
          ? t("settings.appearanceSystem")
          : next === "light"
            ? t("settings.appearanceLight")
            : t("settings.appearanceDark");
      setFeedback(t("settings.savedAppearance", { label }));
    },
    [themePreference, setThemePreference, t]
  );

  const onMorningReminderToggle = useCallback(async () => {
    if (!showMorningReminder || reminderPending) return;
    void triggerHaptic("light");
    setReminderPending(true);
    setError(null);
    try {
      if (reminderOn) await disableMorningReminder();
      else await enableMorningReminder(locale);
    } catch {
      setError(t("settings.saveFailed"));
    } finally {
      const next = await readMorningReminderUi();
      setReminderOn(morningReminderToggleOn(next.preferenceOn, next.permission));
      setReminderDenied(morningReminderShowsDenied(next.permission));
      setReminderPending(false);
    }
  }, [showMorningReminder, reminderPending, reminderOn, locale, t]);

  const displayTz =
    deviceTz || user?.preferred_timezone?.trim() || DEFAULT_PROTOCOLS_TZ;

  // Badge follows effective entitlement (BETA_FULL_ACCESS → unlocked) and Preview as Free.
  const tierIsPro =
    !previewAsFree &&
    Boolean(
      user?.biohacking_unlocked === true ||
        user?.biohacking_enabled ||
        user?.subscription_tier === "biohacker_pro"
    );
  const tierBadge = tierIsPro ? t("tier.pro") : t("tier.free");

  const themeOptions: { value: ThemePreference; label: string; icon: typeof Monitor }[] = [
    { value: "system", label: t("settings.appearanceSystem"), icon: Monitor },
    { value: "light", label: t("settings.appearanceLight"), icon: Sun },
    { value: "dark", label: t("settings.appearanceDark"), icon: Moon },
  ];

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
        <div
          ref={bannerRef}
          className="scroll-mt-28 space-y-2"
          data-testid="settings-feedback-banner"
        >
          {displayFeedback && (
            <div
              role="status"
              data-testid="settings-feedback"
              className="flex items-start justify-between gap-3 rounded-xl border border-growth bg-growth-soft px-4 py-3 text-sm text-growth-ink"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-growth-ink" aria-hidden />
                <p className="min-w-0 leading-snug">{displayFeedback}</p>
              </div>
              <button
                type="button"
                aria-label={t("settings.dismissNotice")}
                data-testid="settings-feedback-dismiss"
                onClick={() => setFeedback(null)}
                className="-my-2 -mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-growth-ink hover:bg-canvas"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
          {error && (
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
                data-testid="settings-error-dismiss"
                onClick={() => setError(null)}
                className="-my-2 -mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-sunken"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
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

        <form className="space-y-3" onSubmit={onFirstNameSubmit} noValidate>
          <label className="block text-sm font-medium text-fg" htmlFor="first-name">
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
            className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 text-base text-fg placeholder:text-fg-muted disabled:opacity-60 sm:text-sm"
            onChange={(e) => {
              setFirstName(e.target.value);
              if (error) setError(null);
            }}
          />

          <button
            type="submit"
            disabled={savingName || !isNameDirty}
            data-testid="settings-first-name-save"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {savingName ? t("common.saving") : t("settings.saveName")}
          </button>
        </form>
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

        <label className="block text-sm font-medium text-fg" htmlFor="lang-select">
          {t("settings.languageLabel")}
        </label>
        <select
          id="lang-select"
          disabled={savingLang}
          className="min-h-11 w-full rounded-xl border border-border bg-sunken px-3 py-2.5 text-base text-fg disabled:opacity-60 sm:text-sm"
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
        data-testid="settings-mind-style"
      >
        <div>
          <h2 className="text-base font-semibold text-fg">{t("settings.mindStyle")}</h2>
          <p className="mt-1 text-sm text-fg">{t("settings.mindStyleHelp")}</p>
        </div>
        <Link
          href="/profile"
          className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-sunken px-3 py-2.5 text-sm text-fg"
          data-testid="settings-mind-style-row"
          onClick={async (e) => {
            if (mindStyle?.status === "hidden") {
              e.preventDefault();
              try {
                if (mindStyle.letters) await api.patchMindStyle("active");
                else await api.deleteMindStyle();
              } catch {
                /* still navigate to Chart */
              }
              router.push("/profile");
            }
          }}
        >
          <span>
            {mindStyle?.status === "hidden"
              ? t("settings.mindStyleHidden")
              : mindStyle?.status === "paused"
                ? t("mindStyle.off")
                : mindStyle?.letters || t("mindStyle.off")}
          </span>
          <ChevronRight className="h-4 w-4 text-fg-muted" aria-hidden />
        </Link>
      </section>

      <section
        className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-appearance"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
            <SunMoon className="h-4 w-4 shrink-0 text-growth" aria-hidden />
            {t("settings.appearanceTitle")}
          </h2>
          <p className="mt-1 text-sm text-fg">{t("settings.appearanceHelp")}</p>
        </div>

        <div
          role="group"
          aria-label={t("settings.appearanceGroupLabel")}
          data-testid="settings-appearance-group"
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-sunken p-1"
        >
          {THEME_PREFERENCES.map((mode) => {
            const option = themeOptions.find((o) => o.value === mode)!;
            const Icon = option.icon;
            const active = themePreference === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                data-testid={`settings-theme-${mode}`}
                onClick={() => onThemeChange(mode)}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-sm motion-safe:transition-colors ${
                  active
                    ? "bg-growth font-semibold text-white shadow-soft"
                    : "bg-transparent font-medium text-fg hover:bg-elevated"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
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
            className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 text-left hover:bg-sunken disabled:opacity-60 motion-safe:transition-colors"
          >
            <span className="text-sm font-medium text-fg">{t("settings.morningReminderToggle")}</span>
            <span
              aria-hidden
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-border motion-safe:transition-colors ${reminderOn ? "bg-growth" : "bg-sunken"}`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-soft motion-safe:transition-transform ${reminderOn ? "translate-x-5" : "translate-x-0.5"}`}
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
        className="rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-account"
      >
        <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-fg">
          <KeyRound className="h-4 w-4 shrink-0 text-growth" aria-hidden />
          {t("settings.accountTitle")}
        </h2>

        <div className="divide-y divide-border">
          <div
            className="flex min-h-11 items-center justify-between gap-3 py-0.5 text-sm font-medium text-fg"
            data-testid="settings-plan"
          >
            <span>{t("settings.plan")}</span>
            <span
              data-testid="settings-plan-badge"
              className={`rounded-full px-2 py-1 ${
                tierIsPro
                  ? "bg-growth-soft text-growth-ink"
                  : "bg-energy/15 text-energy-ink"
              }`}
            >
              {tierBadge}
            </span>
          </div>

          <div className="py-0.5">
            <Link
              href="/settings/password"
              data-testid="settings-change-password-link"
              className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 text-sm font-medium text-fg hover:bg-sunken motion-safe:transition-colors"
            >
              <span>{t("settings.changePasswordTitle")}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-fg" aria-hidden />
            </Link>
          </div>

          <div className="py-0.5">
            <Link
              href="/settings/delete-account"
              data-testid="settings-delete-account-link"
              className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 text-sm font-medium text-danger hover:bg-sunken motion-safe:transition-colors"
            >
              <span>{t("settings.deleteAccountTitle")}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-danger" aria-hidden />
            </Link>
          </div>

          <div className="py-0.5">
            <button
              type="button"
              data-testid="settings-sign-out"
              className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 text-sm font-medium text-fg hover:bg-sunken motion-safe:transition-colors"
              onClick={() => {
                signOut();
                router.replace("/login");
              }}
            >
              <span>{t("nav.signOut")}</span>
            </button>
          </div>
        </div>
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
