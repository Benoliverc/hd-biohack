"use client";

import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { api, type MindStyleState } from "@/lib/api";
import { useApp } from "@/lib/store";
import { DEFAULT_PROTOCOLS_TZ } from "@/lib/protocolCompletions";
import { detectDeviceTimezone, readableTimezoneLabel } from "@/lib/deviceTimezone";
import { MindStyleSheet } from "@/components/MindStyleSection";
import { HowBaselineWorksMap } from "@/components/HowBaselineWorksMap";
import "@/components/mind-style.css";
import "@/components/welcome-story.css";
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
import { SUPPORT_EMAIL, buildSupportMailtoHref } from "@/lib/supportFeedback";
import { getClientHeaders, primeClientInfo } from "@/lib/clientInfo";
import { useTheme } from "@/components/ThemeProvider";
import { THEME_PREFERENCES, type ThemePreference } from "@/lib/theme";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  KeyRound,
  Languages,
  MessageSquare,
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
  const [mindStyleSheet, setMindStyleSheet] = useState<"add" | "find" | "change" | null>(null);
  const [mindStyleBusy, setMindStyleBusy] = useState(false);
  const [supportMeta, setSupportMeta] = useState<{
    platform: string | null;
    appVersion: string | null;
    webBuild: string | null;
  }>({ platform: null, appVersion: null, webBuild: null });
  const [supportCopied, setSupportCopied] = useState(false);
  const supportCopyTimerRef = useRef<number | null>(null);

  const passwordUpdated = searchParams.get("password") === "updated";
  const displayFeedback = feedback ?? (passwordUpdated ? t("settings.passwordUpdated") : null);
  const savedFirstName = user?.first_name?.trim() || "";
  const trimmedFirstName = firstName.trim();
  const nameIsSpacesOnly = firstName.length > 0 && trimmedFirstName === "";
  const isNameDirty = !nameIsSpacesOnly && trimmedFirstName !== savedFirstName;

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
    let active = true;
    void primeClientInfo().then(() => {
      if (!active) return;
      const h = getClientHeaders();
      setSupportMeta({
        platform: h["X-Client-Platform"] ?? null,
        appVersion: h["X-Client-App-Version"] ?? null,
        webBuild: h["X-Client-Web-Version"] ?? null,
      });
    });
    return () => {
      active = false;
      if (supportCopyTimerRef.current != null) {
        window.clearTimeout(supportCopyTimerRef.current);
      }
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
    const load = () => {
      void api.getMindStyle().then((next) => {
        if (!cancel) setMindStyle(next);
      }).catch(() => {
        if (!cancel) setMindStyle({ status: "off" });
      });
    };
    load();
    const onVisibility = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", load);
    return () => {
      cancel = true;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", load);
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
    if (firstName.trim() === "" && firstName.length > 0) return;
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
    user?.preferred_timezone?.trim() || deviceTz || DEFAULT_PROTOCOLS_TZ;
  const displayTzLabel = readableTimezoneLabel(displayTz);

  const mindLetters = mindStyle?.letters?.trim() || "";
  const mindStatus = mindStyle?.status || "off";
  const mindVisibility =
    mindStatus === "hidden" ? "hidden" : mindStatus === "paused" ? "off" : "show";
  const mindValue = !mindStyle
    ? t("settings.mindStyleNotSet")
    : mindStatus === "hidden" && mindLetters
      ? t("settings.mindStyleHiddenValue", { letters: mindLetters })
      : mindStatus === "hidden"
        ? t("settings.mindStyleHidden")
        : mindStatus === "paused" && mindLetters
          ? t("settings.mindStyleOffValue", { letters: mindLetters })
          : mindLetters
            ? mindLetters
            : t("settings.mindStyleNotSet");
  const mindStatusLine =
    mindVisibility === "hidden"
      ? t("settings.mindStyleStatusHidden")
      : mindVisibility === "off"
        ? t("settings.mindStyleStatusOff")
        : mindLetters && mindStatus === "active"
          ? t("settings.mindStyleStatusShown")
          : t("settings.mindStyleStatusInvite");

  const refreshMindStyle = useCallback(async () => {
    const next = await api.getMindStyle();
    setMindStyle(next);
    return next;
  }, []);

  const onMindStyleVisibility = useCallback(
    async (next: "show" | "off" | "hidden") => {
      if (!mindStyle || mindStyleBusy || next === mindVisibility) return;
      if (next === "off" && !mindLetters) return;
      setMindStyleBusy(true);
      setError(null);
      try {
        if (next === "hidden") {
          setMindStyle(await api.patchMindStyle("hidden"));
        } else if (next === "off") {
          setMindStyle(await api.patchMindStyle("paused"));
        } else if (mindStatus === "hidden" && !mindLetters) {
          await api.deleteMindStyle();
          setMindStyle({ status: "off" });
        } else if (mindLetters) {
          setMindStyle(await api.patchMindStyle("active"));
        }
        void triggerHaptic("selection");
      } catch {
        setError(t("settings.saveFailed"));
        try {
          await refreshMindStyle();
        } catch {
          /* keep the last known state */
        }
      } finally {
        setMindStyleBusy(false);
      }
    },
    [mindStyle, mindStyleBusy, mindVisibility, mindLetters, mindStatus, refreshMindStyle, t]
  );

  const onMindStyleSaved = useCallback(async () => {
    const previous = mindStyle?.status;
    setMindStyleSheet(null);
    try {
      let next = await api.getMindStyle();
      if ((previous === "hidden" || previous === "paused") && next.letters) {
        next = await api.patchMindStyle(previous);
      }
      setMindStyle(next);
      if (next.letters) {
        setError(null);
        setFeedback(t("settings.savedMindStyle", { letters: next.letters }));
        void triggerHaptic("light");
      }
    } catch {
      setError(t("settings.saveFailed"));
    }
  }, [mindStyle?.status, t]);

  // Badge follows effective entitlement and Preview as Free.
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
        <div
          className="space-y-3 rounded-xl border border-border bg-sunken p-3"
          data-testid="settings-mind-style-card"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-fg">{t("settings.mindStyleYours")}</p>
            <p
              className="text-sm font-medium text-energy-ink"
              data-testid="settings-mind-style-value"
            >
              {mindValue}
            </p>
          </div>
          {mindLetters ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-elevated px-4 text-sm font-medium text-fg"
                data-testid="settings-mind-style-change"
                onClick={() => setMindStyleSheet("change")}
              >
                {t("mindStyle.change")}
              </button>
              {mindStatus === "active" ? (
                <Link
                  href="/profile#mind-style"
                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-elevated px-4 text-sm font-medium text-fg"
                  data-testid="settings-mind-style-see-chart"
                >
                  {t("settings.mindStyleSeeOnChart")}
                </Link>
              ) : null}
            </div>
          ) : mindStatus !== "hidden" ? (
            <div className="flex flex-col items-start gap-1">
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-elevated px-4 text-sm font-medium text-fg"
                data-testid="settings-mind-style-add"
                onClick={() => setMindStyleSheet("add")}
              >
                {t("mindStyle.sheetTitle")}
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center text-sm text-fg-secondary underline-offset-2 hover:underline"
                data-testid="settings-mind-style-help-find"
                onClick={() => setMindStyleSheet("find")}
              >
                {t("mindStyle.pathB")}
              </button>
            </div>
          ) : null}
          <div>
            <p className="mb-1.5 text-sm font-medium text-fg">{t("settings.mindStyleShowOnChart")}</p>
            <div
              role="group"
              aria-label={t("settings.mindStyleShowOnChart")}
              data-testid="settings-mind-style-visibility"
              className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-elevated p-1"
            >
              {(
                [
                  ["show", t("settings.mindStyleShow"), "settings-mind-style-show"],
                  ["off", t("mindStyle.off"), "settings-mind-style-off"],
                  ["hidden", t("settings.mindStyleHidden"), "settings-mind-style-hidden"],
                ] as const
              ).map(([value, label, testId]) => {
                const active = mindVisibility === value;
                const disabled = mindStyleBusy || (value === "off" && !mindLetters);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    disabled={disabled}
                    data-testid={testId}
                    onClick={() => void onMindStyleVisibility(value)}
                    className={`inline-flex min-h-11 items-center justify-center rounded-lg px-2.5 py-2 text-sm motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      active
                        ? "bg-growth font-semibold text-white shadow-soft"
                        : "bg-transparent font-medium text-fg hover:bg-sunken"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-sm text-fg" data-testid="settings-mind-style-status">
              {mindStatusLine}
            </p>
          </div>
        </div>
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
          {t("settings.deviceTimezone", { tz: displayTzLabel })}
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
        className="space-y-3 rounded-2xl border border-border bg-elevated p-5 shadow-soft"
        data-testid="settings-app-map"
      >
        <div>
          <h2 className="text-base font-semibold text-fg">{t("welcome.map.title")}</h2>
          <p className="mt-1 text-sm text-fg-secondary">{t("welcome.map.subtitle")}</p>
        </div>
        <HowBaselineWorksMap variant="settings" />
        <div className="pt-1">
          <Link
            href="/profile?guide=story"
            data-testid="settings-open-welcome-story"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-growth bg-growth-soft px-4 text-sm font-semibold text-growth-ink transition hover:opacity-90"
          >
            {t("welcome.settings.openStory")}
          </Link>
        </div>
      </section>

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
                  : "bg-energy-soft text-energy-ink"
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

          <div className="space-y-2 py-1.5" data-testid="settings-support-row">
            <a
              href={buildSupportMailtoHref({
                platform: supportMeta.platform,
                appVersion: supportMeta.appVersion,
                webBuild: supportMeta.webBuild,
                locale: locale === "nl" ? "nl" : (locale as string) === "es" ? "es" : "en",
              })}
              data-testid="settings-support-link"
              className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 py-1 text-left hover:bg-sunken motion-safe:transition-colors"
            >
              <span className="flex min-w-0 items-start gap-2.5">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-growth" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-fg">
                    {t("settings.supportTitle")}
                  </span>
                  <span className="block text-xs text-fg-secondary">
                    {t("settings.supportSub")} ({SUPPORT_EMAIL})
                  </span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-fg" aria-hidden />
            </a>
            <button
              type="button"
              data-testid="settings-support-copy"
              onClick={() => {
                const done = () => {
                  setSupportCopied(true);
                  void triggerHaptic("light");
                  if (supportCopyTimerRef.current != null) {
                    window.clearTimeout(supportCopyTimerRef.current);
                  }
                  supportCopyTimerRef.current = window.setTimeout(() => {
                    setSupportCopied(false);
                    supportCopyTimerRef.current = null;
                  }, 2000);
                };
                if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                  void navigator.clipboard.writeText(SUPPORT_EMAIL).then(done).catch(() => undefined);
                } else {
                  done();
                }
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-canvas px-3 text-xs font-medium text-fg-secondary hover:bg-sunken hover:text-fg motion-safe:transition-colors"
            >
              {supportCopied ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-growth" aria-hidden />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden />
              )}
              <span>{supportCopied ? t("settings.supportCopied") : t("settings.supportCopy")}</span>
            </button>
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
          className="inline-flex min-h-11 items-center text-fg-secondary underline-offset-2 hover:underline"
        >
          {t("privacy.link")}
        </Link>
        <span aria-hidden className="mx-1.5 text-fg-secondary">
          ·
        </span>
        <span className="text-fg-secondary" suppressHydrationWarning>
          {t("privacy.copyrightShort", { year: new Date().getFullYear() })}
        </span>
      </p>

      {mindStyleSheet ? (
        <MindStyleSheet
          locale={locale}
          initial={mindStyle ?? { status: "off" }}
          startAt={
            mindStyleSheet === "find" ? "spectrum" : mindStyleSheet === "change" ? "letters" : undefined
          }
          onClose={() => setMindStyleSheet(null)}
          onSaved={onMindStyleSaved}
        />
      ) : null}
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
