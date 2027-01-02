"use client";

import { FormEvent, Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BirthDateInput } from "@/components/BirthDateInput";
import { CityPicker } from "@/components/CityPicker";
import type { FirstRunBirth } from "@/components/FirstRunChartForm";
import { SharePairSheet } from "@/components/share/SharePairSheet";
import type { SharePairBar } from "@/components/share/SharePairCard";
import {
  api,
  isApiError,
  type SoulInvitePreview,
  type SoulInvitePublic,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { writeSessionToken } from "@/lib/session";
import {
  isValidSoulInviteCode,
  savePendingSoulInvite,
} from "@/lib/soulInvitePending";
import { composeSoulClosedCard } from "@/lib/soulPairCardCopy";
import { quietTypeProfile } from "@/lib/soulPairNames";
import { displayCenter } from "@/lib/hdCore";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { useApp } from "@/lib/store";
import "./meet.css";

type Stage =
  | "loading"
  | "missing"
  | "paused"
  | "self"
  | "connected"
  | "entry"
  | "reveal"
  | "glimpse"
  | "save";

type FieldErrors = {
  date?: string;
  time?: string;
  city?: string;
};

const INITIAL_BIRTH: FirstRunBirth = {
  birthDate: "",
  birthTime: "",
  birthCity: "",
  lat: null,
  lon: null,
  timezone: null,
  timeUnknown: false,
};

const REVEAL_MIN_MS = 900;

function localizedSpectrumCopy(
  id: string,
  fallback: { label: string; low_label: string; high_label: string },
  t: ReturnType<typeof useI18n>["t"],
): { label: string; lowLabel: string; highLabel: string } {
  if (id === "auric_charge") {
    return {
      label: t("soulLink.spec.intensity"),
      lowLabel: t("soulLink.spec.intensityLow"),
      highLabel: t("soulLink.spec.intensityHigh"),
    };
  }
  if (id === "circuit_continuity") {
    return {
      label: t("soulLink.spec.steadiness"),
      lowLabel: t("soulLink.spec.steadinessLow"),
      highLabel: t("soulLink.spec.steadinessHigh"),
    };
  }
  if (id === "somatic_pacing") {
    return {
      label: t("soulLink.spec.pace"),
      lowLabel: t("soulLink.spec.paceLow"),
      highLabel: t("soulLink.spec.paceHigh"),
    };
  }
  return {
    label: fallback.label,
    lowLabel: fallback.low_label,
    highLabel: fallback.high_label,
  };
}

function localizePositiveHighlight(
  hl: SoulInvitePreview["positive_highlight"],
  locale: string,
  closedCopy: { heading: string; paragraph1: string } | null,
  t: ReturnType<typeof useI18n>["t"],
): { title: string; body: string } {
  const normalizedChannelId = hl.channel_id
    ? hl.channel_id
        .split("-")
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n))
        .sort((a, b) => a - b)
        .join("-")
    : "";
  const channelLabel =
    locale === "nl" && normalizedChannelId && NL_SOUL_CHANNEL_NAMES[normalizedChannelId]
      ? NL_SOUL_CHANNEL_NAMES[normalizedChannelId]
      : (locale as string) === "es" &&
          normalizedChannelId &&
          ES_SOUL_CHANNEL_NAMES[normalizedChannelId]
        ? ES_SOUL_CHANNEL_NAMES[normalizedChannelId]
        : hl.channel_name || hl.title;
  if (hl.kind === "spark") {
    return {
      title: t("soulLink.hl.sparkTitle", { channel: channelLabel }),
      body: t("soulLink.hl.sparkBody"),
    };
  }
  if (hl.kind === "bedrock") {
    return {
      title: t("soulLink.hl.bedrockTitle", { channel: channelLabel }),
      body: t("soulLink.hl.bedrockBody"),
    };
  }
  if (hl.kind === "center" && hl.center) {
    return {
      title: t("soulLink.hl.centerTitle", {
        center: displayCenter(
          hl.center,
          locale === "nl" ? "nl" : (locale as string) === "es" ? "es" : "en",
        ),
      }),
      body: t("soulLink.hl.centerBody"),
    };
  }
  return {
    title: closedCopy?.heading || hl.title,
    body: closedCopy?.paragraph1 || hl.body,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function MeetInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, sessionReady, natalChart, natalBindingLoading, setSessionUser, setNatalChart } = useApp();
  const { t, locale, setLocale } = useI18n();

  const code = useMemo(() => {
    const fromHook = searchParams?.get("c") || "";
    if (fromHook.trim()) return fromHook.trim();
    if (typeof window !== "undefined") {
      return (new URLSearchParams(window.location.search).get("c") || "").trim();
    }
    return "";
  }, [searchParams]);

  const [stage, setStage] = useState<Stage>("loading");
  const [invite, setInvite] = useState<SoulInvitePublic | null>(null);
  const [preview, setPreview] = useState<SoulInvitePreview | null>(null);
  const [birth, setBirth] = useState<FirstRunBirth>(INITIAL_BIRTH);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedSelf, setCopiedSelf] = useState(false);
  const [pairSheetOpen, setPairSheetOpen] = useState(false);

  // Account creation state for guests saving from First Glimpse
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSignInHint, setShowSignInHint] = useState(false);

  const dateRef = useRef<HTMLInputElement>(null);
  const autoPreviewDoneRef = useRef<string | null>(null);
  const tRef = useRef(t);
  tRef.current = t;
  const loadedKeyRef = useRef<string | null>(null);
  const navigatingOutRef = useRef(false);
  const genRef = useRef(0);

  useEffect(() => {
    return () => {
      genRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!sessionReady) return;
    if (user && natalBindingLoading) return;
    if (navigatingOutRef.current) return;

    const loadKey = `${code}:${user?.id ?? "guest"}:${natalChart?.id ?? "none"}`;
    if (loadedKeyRef.current === loadKey) return;
    loadedKeyRef.current = loadKey;

    if (!isValidSoulInviteCode(code)) {
      setStage("missing");
      return;
    }

    const gen = ++genRef.current;
    setError(null);
    setStage("loading");

    void (async () => {
      try {
        const info = await api.getPublicSoulInvite(code);
        if (gen !== genRef.current) return;
        setInvite(info);

        if (info.is_self) {
          setStage("self");
          return;
        }
        if (info.status === "paused") {
          setStage("paused");
          return;
        }
        if (info.already_connected) {
          setStage("connected");
          return;
        }

        // Signed-in fast path: if user already has a Me chart, skip birth entry.
        if (user && natalChart && autoPreviewDoneRef.current !== `${user.id}:${code}`) {
          autoPreviewDoneRef.current = `${user.id}:${code}`;
          try {
            const fast = await api.previewSoulInvite(code, { use_my_chart: true });
            if (gen !== genRef.current) return;
            setPreview(fast);
            setStage("glimpse");
            return;
          } catch {
            if (gen !== genRef.current) return;
          }
        }
        setStage("entry");
      } catch (err) {
        if (gen !== genRef.current) return;
        if (isApiError(err) && err.status === 404) {
          setStage("missing");
        } else {
          setError(err instanceof Error ? err.message : tRef.current("soulLink.loadError"));
          setStage("missing");
        }
      }
    })();
  }, [code, sessionReady, user, natalChart, natalBindingLoading]);

  const patchBirth = (patch: Partial<FirstRunBirth>) => {
    setBirth((prev) => ({ ...prev, ...patch }));
  };

  async function onBirthSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy || !code) return;
    setError(null);

    const nextErrors: FieldErrors = {};
    const cityPinned = birth.lat != null && birth.lon != null;
    const cityReady = cityPinned || birth.birthCity.trim().length >= 2;
    if (!birth.birthDate) nextErrors.date = t("chart.firstRun.errorDate");
    if (!birth.timeUnknown && !birth.birthTime) nextErrors.time = t("chart.firstRun.errorTime");
    if (!cityReady) nextErrors.city = t("chart.firstRun.errorCity");
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    let resolvedBirth: FirstRunBirth = { ...birth };

    try {
      if (resolvedBirth.lat == null || resolvedBirth.lon == null) {
        try {
          const place = await api.geocode(resolvedBirth.birthCity.trim());
          resolvedBirth = {
            ...resolvedBirth,
            birthCity: place.display_name || resolvedBirth.birthCity.trim(),
            lat: place.lat,
            lon: place.lon,
            timezone: place.timezone ?? resolvedBirth.timezone,
          };
          setBirth(resolvedBirth);
        } catch {
          setFieldErrors((prev) => ({ ...prev, city: t("chart.firstRun.cityNotFound") }));
          setBusy(false);
          return;
        }
      }

      const gen = ++genRef.current;
      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      setStage("reveal");
      const previewPromise = api.previewSoulInvite(code, {
        birth_date: resolvedBirth.birthDate,
        birth_time: resolvedBirth.timeUnknown ? "12:00" : resolvedBirth.birthTime,
        birth_city: resolvedBirth.birthCity,
        lat: resolvedBirth.lat,
        lon: resolvedBirth.lon,
        time_unknown: resolvedBirth.timeUnknown,
        guest_name: user?.first_name || t("soulLink.youFallback"),
      });

      const [res] = await Promise.all([
        previewPromise,
        reduceMotion ? Promise.resolve() : sleep(REVEAL_MIN_MS),
      ]);
      if (gen !== genRef.current) return;
      setPreview(res);
      setStage("glimpse");
    } catch (err) {
      if (isApiError(err) && err.status === 409) {
        setStage("paused");
      } else {
        setStage("entry");
        setError(err instanceof Error && err.message ? err.message : t("try.errorCalculate"));
      }
    } finally {
      setBusy(false);
    }
  }

  async function onSignedInConnect() {
    if (busy || !code) return;
    setBusy(true);
    setError(null);
    try {
      // If signed-in user had no Me chart yet, save it first from the birth form.
      if (!natalChart) {
        const saved = await api.calculateChart({
          birth_date: birth.birthDate,
          birth_time: birth.timeUnknown ? "12:00" : birth.birthTime,
          birth_city: birth.birthCity,
          lat: birth.lat,
          lon: birth.lon,
          time_unknown: birth.timeUnknown,
          label: "Me",
          slot_kind: "self",
          role: "self",
          save: true,
        });
        if (saved.natal_chart_id) {
          setNatalChart({
            id: saved.natal_chart_id,
            label: "Me",
            birth_city: birth.birthCity,
            birth_date: birth.birthDate,
            birth_time: birth.timeUnknown ? "12:00" : birth.birthTime,
            time_unknown: birth.timeUnknown,
            timezone:
              typeof saved.chart?.timezone === "string"
                ? saved.chart.timezone
                : birth.timezone ?? null,
            slot_kind: "self",
            role: "self",
          });
        }
      }
      const acc = await api.acceptSoulInvite(code);
      navigatingOutRef.current = true;
      router.replace(`/soul?person=${encodeURIComponent(String(acc.virtual_chart_id))}`);
    } catch (err) {
      navigatingOutRef.current = false;
      setError(err instanceof Error ? err.message : t("soulLink.acceptError"));
    } finally {
      setBusy(false);
    }
  }

  async function onGuestSave(e: FormEvent) {
    e.preventDefault();
    if (busy || !code) return;
    setSaveError(null);
    setShowSignInHint(false);

    const em = email.trim();
    if (!em || !password) {
      setSaveError(t("login.missingCreateFields"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) {
      setSaveError(t("login.invalidEmail"));
      return;
    }
    if (password.length < 8) {
      setSaveError(t("login.passwordTooShort"));
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setSaveError(t("login.passwordTooLong"));
      return;
    }

    setBusy(true);
    try {
      const cleanName = firstName.trim();
      const session = await api.register({
        email: em,
        password,
        first_name: cleanName || undefined,
        preferred_locale: locale === "nl" ? "nl" : (locale as string) === "es" ? "es" : "en",
      });
      writeSessionToken(session.access_token);

      let chartSaved = false;
      try {
        const saved = await api.calculateChart({
          birth_date: birth.birthDate,
          birth_time: birth.timeUnknown ? "12:00" : birth.birthTime,
          birth_city: birth.birthCity,
          lat: birth.lat,
          lon: birth.lon,
          time_unknown: birth.timeUnknown,
          label: "Me",
          slot_kind: "self",
          role: "self",
          save: true,
        });
        chartSaved = Boolean(saved.natal_chart_id);
      } catch {
        chartSaved = false;
      }

      let dest = "/profile";
      if (chartSaved) {
        try {
          const accepted = await api.acceptSoulInvite(code);
          dest = `/soul?person=${encodeURIComponent(String(accepted.virtual_chart_id))}`;
        } catch {
          dest = "/soul";
        }
      } else if (isValidSoulInviteCode(code)) {
        savePendingSoulInvite(code);
      }

      navigatingOutRef.current = true;
      setSessionUser(session.user);
      router.replace(dest);
    } catch (err) {
      navigatingOutRef.current = false;
      const status = isApiError(err) ? err.status : 0;
      const msg = err instanceof Error ? err.message : "";
      if (status === 400) {
        const lower = msg.toLowerCase();
        if (lower.includes("email")) setSaveError(t("login.invalidEmail"));
        else if (lower.includes("72")) setSaveError(t("login.passwordTooLong"));
        else if (lower.includes("8")) setSaveError(t("login.passwordTooShort"));
        else setSaveError(msg || t("login.invalidEmail"));
      } else if (status === 401 || status === 403) {
        setSaveError(t("login.genericAuthError"));
        setShowSignInHint(true);
      } else {
        setSaveError(msg || t("login.genericAuthError"));
      }
    } finally {
      setBusy(false);
    }
  }

  const copyOwnLink = async () => {
    if (!code) return;
    const url = `https://hdbaseline.com/meet?c=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSelf(true);
      window.setTimeout(() => setCopiedSelf(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const senderName = invite?.sender_name || preview?.sender.label || t("soulLink.senderFallback");
  const senderMeta = quietTypeProfile(
    preview?.sender.type ?? invite?.sender_type ?? undefined,
    preview?.sender.profile ?? invite?.sender_profile ?? undefined,
    locale,
  );
  const guestMeta = quietTypeProfile(
    preview?.guest.type ?? undefined,
    preview?.guest.profile ?? undefined,
    locale,
  );

  const closedCopy = useMemo(() => {
    if (!preview) return null;
    return composeSoulClosedCard({
      locale,
      mode: "person",
      signatureId: preview.signature.id,
      fallbackHeading: preview.signature.label,
      fallbackBody: preview.signature.subtext,
      badges: [],
      friendLabel: senderName,
    });
  }, [preview, locale, senderName]);

  const pairBars: SharePairBar[] = useMemo(() => {
    if (!preview) return [];
    return preview.spectrums.slice(0, 3).map((s) => {
      const loc = localizedSpectrumCopy(s.id, s, t);
      return {
        id: s.id,
        label: loc.label,
        lowLabel: loc.lowLabel,
        highLabel: loc.highLabel,
        position: s.position,
      };
    });
  }, [preview, t]);

  const localizedHighlight = useMemo(() => {
    if (!preview) return null;
    return localizePositiveHighlight(preview.positive_highlight, locale, closedCopy, t);
  }, [preview, locale, closedCopy, t]);

  const handleExistingSignIn = () => {
    if (isValidSoulInviteCode(code)) {
      savePendingSoulInvite(code);
    }
    router.push("/login");
  };

  return (
    <div className="meet-stage min-h-[100dvh] bg-canvas text-fg">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-7 sm:py-9">
        {/* Minimal header matching /try */}
        <header className="mb-8 flex items-center justify-between gap-3">
          <div>
            <p className="text-2xl font-semibold leading-none tracking-tight text-fg">
              {t("brand.name")}
            </p>
            <div className="mt-2 h-px w-16 bg-growth" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-full border border-border bg-elevated p-0.5 text-xs"
              role="group"
              aria-label={t("settings.languageTitle")}
            >
              {(["en", "nl", "es"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  aria-pressed={locale === lang}
                  className={`min-h-8 rounded-full px-2.5 font-medium transition ${
                    locale === lang
                      ? "bg-growth text-fg-inverse"
                      : "text-fg-secondary hover:text-fg"
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            {user ? (
              <Link
                href="/soul"
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-4 text-sm font-medium text-fg transition hover:border-growth"
              >
                {t("try.openApp")}
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleExistingSignIn}
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-4 text-sm font-medium text-fg transition hover:border-growth"
              >
                {t("nav.signIn")}
              </button>
            )}
          </div>
        </header>

        {stage === "loading" ? (
          <div className="rounded-[20px] border border-border bg-elevated p-8 text-center">
            <p className="text-sm text-fg-secondary">{t("soulLink.loading")}</p>
          </div>
        ) : stage === "missing" ? (
          <div
            data-testid="meet-missing"
            className="meet-fade space-y-4 rounded-[20px] border border-border bg-elevated p-6 text-center sm:p-8"
          >
            <h1 className="text-2xl text-fg [font-family:var(--font-display,inherit)]">
              {t("soulLink.missingTitle")}
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-fg-secondary">
              {error || t("soulLink.missingBody")}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <Link
                href="/try"
                className="inline-flex min-h-11 items-center rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse hover:bg-growth-deep"
              >
                {t("soulLink.tryBaselineCta")}
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-canvas px-5 text-sm font-medium text-fg hover:bg-sunken"
              >
                {t("nav.signIn")}
              </Link>
            </div>
          </div>
        ) : stage === "paused" ? (
          <div
            data-testid="meet-paused"
            className="meet-fade space-y-4 rounded-[20px] border border-border bg-elevated p-6 text-center sm:p-8"
          >
            <h1 className="text-2xl text-fg [font-family:var(--font-display,inherit)]">
              {t("soulLink.pausedTitle", { name: senderName })}
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-fg-secondary">
              {t("soulLink.pausedBody")}
            </p>
            <div className="pt-2">
              <Link
                href="/try"
                className="inline-flex min-h-11 items-center rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse hover:bg-growth-deep"
              >
                {t("soulLink.tryBaselineCta")}
              </Link>
            </div>
          </div>
        ) : stage === "self" ? (
          <div
            data-testid="meet-self"
            className="meet-fade space-y-4 rounded-[20px] border border-border bg-elevated p-6 text-center sm:p-8"
          >
            <h1 className="text-2xl text-fg [font-family:var(--font-display,inherit)]">
              {t("soulLink.selfTitle")}
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-fg-secondary">
              {t("soulLink.selfBody")}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void copyOwnLink()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse hover:bg-growth-deep"
              >
                {copiedSelf ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>{t("soulLink.copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t("soulLink.copy")}</span>
                  </>
                )}
              </button>
              <Link
                href="/soul"
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-canvas px-5 text-sm font-medium text-fg hover:bg-sunken"
              >
                {t("soulLink.openSoulCta")}
              </Link>
            </div>
          </div>
        ) : stage === "connected" ? (
          <div
            data-testid="meet-already-connected"
            className="meet-fade space-y-4 rounded-[20px] border border-border bg-elevated p-6 text-center sm:p-8"
          >
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-medium text-growth-ink">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("soulLink.connectedBadge")}</span>
            </div>
            <h1 className="text-2xl text-fg [font-family:var(--font-display,inherit)]">
              {t("soulLink.connectedTitle", { name: senderName })}
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-fg-secondary">
              {t("soulLink.connectedBody", { name: senderName })}
            </p>
            <div className="pt-2">
              <Link
                href={
                  invite?.existing_virtual_chart_id != null
                    ? `/soul?person=${encodeURIComponent(String(invite.existing_virtual_chart_id))}`
                    : "/soul"
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse hover:bg-growth-deep"
              >
                <span>{t("soulLink.openNamedInSoul", { name: senderName })}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : stage === "entry" ? (
          <div className="meet-fade space-y-5" data-testid="meet-entry">
            <section className="space-y-3 rounded-[20px] border border-border bg-elevated p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-medium text-growth-ink">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("soulLink.inviteBadge")}</span>
                </span>
                {senderMeta ? (
                  <span className="rounded-full border border-border bg-canvas px-2.5 py-1 text-xs text-fg-secondary">
                    {senderMeta}
                  </span>
                ) : null}
              </div>

              <h1 className="text-3xl leading-tight tracking-tight text-fg [font-family:var(--font-display,inherit)]">
                {t("soulLink.entryTitle", { name: senderName })}
              </h1>
              <p className="text-sm leading-relaxed text-fg-secondary">
                {t("soulLink.entrySub", { name: senderName })}
              </p>

              <div className="flex items-start gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5 text-xs leading-relaxed text-fg-secondary">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-growth-text" aria-hidden="true" />
                <span>{t("soulLink.entryPrivacy")}</span>
              </div>

              <form className="space-y-4 pt-2" onSubmit={onBirthSubmit} noValidate>
                <div className="space-y-1.5 text-sm">
                  <span id="meet-date-label" className="block text-xs font-medium text-fg-secondary">
                    {t("chart.firstRun.dateLabel")}
                  </span>
                  <BirthDateInput
                    value={birth.birthDate}
                    onChange={(nextIso) => {
                      patchBirth({ birthDate: nextIso });
                      if (fieldErrors.date) {
                        setFieldErrors((prev) => ({ ...prev, date: undefined }));
                      }
                    }}
                    dayInputRef={dateRef}
                    testId="meet-birth-date"
                    ariaLabelledBy="meet-date-label"
                    disabled={busy}
                    invalid={Boolean(fieldErrors.date)}
                  />
                  {fieldErrors.date ? (
                    <p className="type-caption text-danger">{fieldErrors.date}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5 text-sm">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-medium text-fg-secondary">
                      {t("chart.firstRun.timeLabel")}
                    </span>
                    <input
                      type="time"
                      step={60}
                      data-testid="meet-birth-time"
                      value={birth.birthTime}
                      disabled={busy || birth.timeUnknown}
                      onChange={(e) => {
                        patchBirth({ birthTime: e.target.value });
                        if (fieldErrors.time) {
                          setFieldErrors((prev) => ({ ...prev, time: undefined }));
                        }
                      }}
                      className="min-h-11 w-full rounded-xl border border-border bg-canvas px-3 text-base text-fg outline-none focus:border-growth focus:ring-2 focus:ring-growth disabled:opacity-60"
                    />
                  </label>
                  <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs text-fg-secondary">
                    <input
                      type="checkbox"
                      checked={birth.timeUnknown}
                      data-testid="meet-time-unknown"
                      disabled={busy}
                      onChange={(e) => {
                        patchBirth({ timeUnknown: e.target.checked, birthTime: "" });
                        if (fieldErrors.time) {
                          setFieldErrors((prev) => ({ ...prev, time: undefined }));
                        }
                      }}
                      className="h-4 w-4 rounded border-border accent-growth"
                    />
                    <span>{t("addPerson.timeUnknownShort")}</span>
                  </label>
                  {birth.timeUnknown ? (
                    <p className="text-[11px] leading-relaxed text-fg-muted">
                      {t("soulLink.unknownTimeHint")}
                    </p>
                  ) : null}
                  {fieldErrors.time ? (
                    <p className="type-caption text-danger">{fieldErrors.time}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5 text-sm">
                  <span className="block text-xs font-medium text-fg-secondary">
                    {t("chart.firstRun.cityLabel")}
                  </span>
                  <CityPicker
                    value={birth.birthCity}
                    lat={birth.lat}
                    lon={birth.lon}
                    timezone={birth.timezone}
                    birthDate={birth.birthDate}
                    birthTime={birth.birthTime}
                    dropdownMode="inline"
                    variant="first-run"
                    disabled={busy}
                    fieldError={fieldErrors.city ?? null}
                    onChange={(nextCity, nextLat, nextLon, nextTz) => {
                      patchBirth({
                        birthCity: nextCity,
                        lat: nextLat,
                        lon: nextLon,
                        timezone: nextTz ?? null,
                      });
                      if (fieldErrors.city) {
                        setFieldErrors((prev) => ({ ...prev, city: undefined }));
                      }
                    }}
                  />
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
                  >
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="meet-preview-submit"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:opacity-60"
                >
                  <span>{busy ? t("soulLink.calculating") : t("soulLink.entryCta")}</span>
                  {busy ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </form>

              {!user ? (
                <div className="border-t border-border pt-3 text-center">
                  <button
                    type="button"
                    data-testid="meet-existing-signin"
                    onClick={handleExistingSignIn}
                    className="text-xs font-medium text-fg-secondary underline-offset-2 hover:text-fg hover:underline"
                  >
                    {t("soulLink.alreadyHaveAccount")}
                  </button>
                </div>
              ) : null}
            </section>
          </div>
        ) : stage === "reveal" ? (
          <div
            data-testid="meet-reveal"
            className="meet-fade flex min-h-[55dvh] flex-col items-center justify-center gap-6 rounded-[20px] border border-border bg-elevated p-8 text-center"
          >
            <div className="relative flex h-24 w-24 items-center justify-center">
              <span
                aria-hidden="true"
                className="meet-orbit-a absolute h-16 w-16 rounded-full border-2 border-growth bg-growth-soft"
              />
              <span
                aria-hidden="true"
                className="meet-orbit-b absolute h-16 w-16 rounded-full border-2 border-energy bg-energy-soft"
              />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-2xl text-fg [font-family:var(--font-display,inherit)]">
                {t("soulLink.revealTitle")}
              </h2>
              <p className="text-sm text-fg-secondary">
                {t("soulLink.revealSub", { name: senderName })}
              </p>
            </div>
          </div>
        ) : stage === "glimpse" && preview && closedCopy ? (
          <div className="meet-fade space-y-4" data-testid="meet-glimpse">
            <section className="space-y-5 rounded-[20px] border border-border bg-elevated p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-muted">
                  {t("soulLink.glimpseKicker")}
                </span>
                <button
                  type="button"
                  data-testid="meet-open-pair-card"
                  onClick={() => setPairSheetOpen(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-canvas px-3 text-xs font-medium text-fg transition hover:bg-sunken"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("soulLink.sharePairBtn")}</span>
                </button>
              </div>

              {/* Real Soul signature artwork */}
              {closedCopy.artworkSrc ? (
                <div className="flex justify-center overflow-hidden rounded-xl border border-border bg-canvas px-3 py-4">
                  <img
                    src={closedCopy.artworkSrc}
                    alt=""
                    width={610}
                    height={94}
                    className={`h-auto w-full max-w-[440px] object-contain${closedCopy.darkArtworkSrc ? " meet-art-light" : ""}`}
                  />
                  {closedCopy.darkArtworkSrc ? (
                    <img
                      src={closedCopy.darkArtworkSrc}
                      alt=""
                      width={610}
                      height={94}
                      className="meet-art-dark h-auto w-full max-w-[440px] object-contain"
                    />
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-2 text-center">
                <h1 className="text-3xl leading-tight text-fg [font-family:var(--font-display,inherit)]">
                  {closedCopy.heading}
                </h1>
                <p className="mx-auto max-w-lg text-sm leading-relaxed text-fg-secondary">
                  {closedCopy.paragraph1 || preview.signature.subtext}
                </p>
              </div>

              {/* Both Type + Profile pills */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-full border border-border bg-canvas px-3.5 py-1.5 text-xs text-fg">
                  <strong>{senderName}</strong>
                  {senderMeta ? <span className="text-fg-secondary"> · {senderMeta}</span> : null}
                </span>
                <span className="text-xs text-fg-muted">&amp;</span>
                <span className="rounded-full border border-border bg-canvas px-3.5 py-1.5 text-xs text-fg">
                  <strong>{preview.guest.label || t("soulLink.youFallback")}</strong>
                  {guestMeta ? <span className="text-fg-secondary"> · {guestMeta}</span> : null}
                </span>
              </div>

              {/* Three exact rhythm bars */}
              <div className="space-y-3 rounded-2xl border border-border bg-canvas p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-muted">
                  {t("soulLink.spectrumHeading")}
                </p>
                {pairBars.map((bar) => {
                  const pos = Math.max(4, Math.min(96, Math.round(bar.position)));
                  return (
                    <div key={bar.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-fg-muted">{bar.lowLabel}</span>
                        <span className="font-semibold text-fg">{bar.label}</span>
                        <span className="text-fg-muted">{bar.highLabel}</span>
                      </div>
                      <div className="relative h-2 rounded-full bg-sunken">
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-energy"
                          style={{ left: `${pos}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Single positive highlight (no friction warnings on first impression) */}
              <div className="space-y-1.5 rounded-2xl border border-border bg-canvas p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-growth-text">
                  {t("soulLink.highlightKicker")}
                </p>
                <p className="text-lg text-fg [font-family:var(--font-display,inherit)]">
                  {localizedHighlight?.title || preview.positive_highlight.title}
                </p>
                <p className="text-sm leading-relaxed text-fg-secondary">
                  {localizedHighlight?.body || preview.positive_highlight.body}
                </p>
              </div>

              {preview.time_unknown ? (
                <p className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs leading-relaxed text-fg-muted">
                  {t("soulLink.unknownTimeNote")}
                </p>
              ) : null}

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
                >
                  {error}
                </p>
              ) : null}

              {user ? (
                <button
                  type="button"
                  disabled={busy}
                  data-testid="meet-accept-signed-in"
                  onClick={() => void onSignedInConnect()}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:opacity-60"
                >
                  <span>
                    {busy
                      ? t("soulLink.connecting")
                      : t("soulLink.addNamedToSoul", { name: senderName })}
                  </span>
                  {busy ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              ) : (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    data-testid="meet-open-save"
                    onClick={() => setStage("save")}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
                  >
                    <span>{t("soulLink.saveAndOpenCta", { name: senderName })}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <p className="text-center text-xs text-fg-muted">
                    {t("soulLink.saveSubNote", { name: senderName })}
                  </p>
                </div>
              )}
            </section>
          </div>
        ) : stage === "save" && preview ? (
          <div className="meet-fade" data-testid="meet-save-stage">
            <section className="mx-auto max-w-md space-y-5 rounded-[20px] border border-border bg-elevated p-6 sm:p-7">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-medium text-growth-ink">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("soulLink.savePill", { name: senderName })}</span>
                </span>
                <h1 className="text-3xl leading-tight text-fg [font-family:var(--font-display,inherit)]">
                  {t("soulLink.saveTitle")}
                </h1>
                <p className="text-xs leading-relaxed text-fg-secondary">
                  {t("soulLink.saveBody", { name: senderName })}
                </p>
              </div>

              <form className="space-y-3.5" onSubmit={onGuestSave} noValidate>
                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-fg-secondary">
                    {t("soulLink.firstNameOptional")}
                  </span>
                  <input
                    type="text"
                    maxLength={64}
                    autoComplete="given-name"
                    data-testid="meet-save-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder={t("soulLink.namePlaceholder")}
                    disabled={busy}
                    className="min-h-11 w-full rounded-xl border border-border bg-canvas px-3.5 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-fg-secondary">{t("login.email")}</span>
                  <input
                    type="email"
                    autoComplete="email"
                    data-testid="meet-save-email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("login.emailPlaceholder")}
                    disabled={busy}
                    className="min-h-11 w-full rounded-xl border border-border bg-canvas px-3.5 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-fg-secondary">{t("login.password")}</span>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      autoComplete="new-password"
                      data-testid="meet-save-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      disabled={busy}
                      className="min-h-11 w-full rounded-xl border border-border bg-canvas px-3.5 pr-12 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((prev) => !prev)}
                      aria-label={showPw ? t("login.hidePassword") : t("login.showPassword")}
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-fg-secondary hover:text-fg"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                {password.length >= 8 ? (
                  <p className="text-xs font-medium text-growth-text">
                    ✓ {t("login.passwordReady")}
                  </p>
                ) : (
                  <p className="text-xs text-fg-muted">{t("login.passwordLengthHint")}</p>
                )}

                {saveError ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
                  >
                    {saveError}
                  </p>
                ) : null}

                {showSignInHint ? (
                  <button
                    type="button"
                    onClick={handleExistingSignIn}
                    className="inline-flex min-h-9 items-center text-xs font-medium text-growth-text underline-offset-2 hover:underline"
                  >
                    {t("login.switchToSignInHint")}
                  </button>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="meet-save-submit"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:opacity-60"
                >
                  <span>{busy ? t("login.creating") : t("soulLink.saveSubmit")}</span>
                  {busy ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setStage("glimpse")}
                  className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-fg-secondary underline-offset-2 hover:underline disabled:opacity-60"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("soulLink.backToGlimpse")}</span>
                </button>
              </form>
            </section>
          </div>
        ) : null}
      </div>

      {preview && closedCopy ? (
        <SharePairSheet
          open={pairSheetOpen}
          onClose={() => setPairSheetOpen(false)}
          signatureId={preview.signature.id}
          signatureTitle={closedCopy.heading}
          signatureSubtext={closedCopy.paragraph1 || preview.signature.subtext}
          personALabel={senderName}
          personAMeta={senderMeta}
          personBLabel={preview.guest.label || t("soulLink.youFallback")}
          personBMeta={guestMeta}
          spectrums={pairBars}
          highlightTitle={localizedHighlight?.title || preview.positive_highlight.title}
          highlightBody={localizedHighlight?.body || preview.positive_highlight.body}
        />
      ) : null}
    </div>
  );
}

export default function MeetPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60dvh] items-center justify-center bg-canvas px-4 text-sm text-fg-muted">
          Baseline
        </div>
      }
    >
      <MeetInner />
    </Suspense>
  );
}
