"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BirthDateInput } from "@/components/BirthDateInput";
import { CityPicker } from "@/components/CityPicker";
import type { FirstRunBirth } from "@/components/FirstRunChartForm";
import { FirstChartDrawing } from "@/components/FirstChartDrawing";
import { TryChartMirror } from "@/components/try/TryChartMirror";
import { TrySaveSheet } from "@/components/try/TrySaveSheet";
import { api } from "@/lib/api";
import { TRY_REVEAL_DURATION_MS, formatBirthStamp } from "@/lib/chartDrawingTimeline";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";
import "@/app/profile/chart-field-notes.css";
import "./try-chart.css";

type TryStage = "entry" | "drawing" | "mirror" | "save";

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

const REVEAL_HOLD_MS = TRY_REVEAL_DURATION_MS;

export default function TryChartPage() {
  const { user } = useApp();
  const { t, locale, setLocale } = useI18n();

  const [stage, setStage] = useState<TryStage>("entry");
  const [saveIntent, setSaveIntent] = useState<"general" | "soul">("general");
  const [birth, setBirth] = useState<FirstRunBirth>(INITIAL_BIRTH);
  const [chart, setChart] = useState<Record<string, unknown> | null>(null);
  const [transit, setTransit] = useState<Record<string, unknown> | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const dateRef = useRef<HTMLInputElement>(null);
  const genRef = useRef(0);

  useEffect(() => {
    return () => {
      genRef.current += 1;
    };
  }, []);

  const patchBirth = (patch: Partial<FirstRunBirth>) => {
    setBirth((prev) => ({ ...prev, ...patch }));
  };

  async function onDrawSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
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
          setFieldErrors((prev) => ({
            ...prev,
            city: t("chart.firstRun.cityNotFound"),
          }));
          setBusy(false);
          return;
        }
      }

      const gen = ++genRef.current;
      setChart(null);
      setTransit(null);

      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      setStage("drawing");

      const [chartRes, transitRes] = await Promise.all([
        api.calculateChart({
          birth_date: resolvedBirth.birthDate,
          birth_time: resolvedBirth.timeUnknown ? "12:00" : resolvedBirth.birthTime,
          birth_city: resolvedBirth.birthCity,
          lat: resolvedBirth.lat,
          lon: resolvedBirth.lon,
          time_unknown: resolvedBirth.timeUnknown,
          save: false,
        }),
        api.transitsToday().catch(() => null),
      ]);

      if (gen !== genRef.current) return;
      setChart(chartRes.chart);
      setTransit(transitRes?.transit ?? null);
      setBusy(false);
      if (reduceMotion) {
        setStage("mirror");
      }
    } catch (err) {
      setStage("entry");
      setBusy(false);
      setError(
        err instanceof Error && err.message ? err.message : t("try.errorCalculate"),
      );
    }
  }

  return (
    <div className="try-stage min-h-[100dvh] bg-canvas text-fg">
      {stage === "entry" ? (
        <div
          className="try-stage-fade mx-auto max-w-5xl px-4 py-6 sm:px-7 sm:py-10"
          data-testid="try-entry-stage"
        >
          {/* Minimal header */}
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
                {(["en", "nl", "es"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLocale(code)}
                    aria-pressed={locale === code}
                    className={`min-h-8 rounded-full px-2.5 font-medium transition ${
                      locale === code
                        ? "bg-growth text-fg-inverse"
                        : "text-fg-secondary hover:text-fg"
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
              <Link
                href={user ? "/transits" : "/login"}
                data-testid="try-entry-signin-link"
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-4 text-sm font-medium text-fg transition hover:border-growth"
              >
                {user ? t("try.openApp") : t("nav.signIn")}
              </Link>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.05fr_0.95fr] md:items-start">
            {/* Value story (second on mobile so form is immediately visible) */}
            <section className="order-2 space-y-5 pt-2 md:order-1">
              <div className="inline-flex items-center rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-medium text-growth-ink">
                {t("try.entryBadge")}
              </div>
              <h1 className="text-3xl leading-tight tracking-tight text-fg [font-family:var(--font-display,inherit)] sm:text-4xl">
                {t("try.entryH1")}
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-fg-secondary">
                {t("try.entrySub")}
              </p>
              <div className="max-w-md space-y-3 pt-2">
                {[
                  [t("try.p1Title"), t("try.p1Body")],
                  [t("try.p2Title"), t("try.p2Body")],
                  [t("try.p3Title"), t("try.p3Body")],
                ].map(([title, body]) => (
                  <div key={title} className="border-t border-border pt-3">
                    <p className="text-sm font-semibold text-fg">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">{body}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Birth form card (first on mobile) */}
            <section className="order-1 rounded-[18px] border border-border bg-elevated p-5 sm:p-6 md:order-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-fg">{t("try.cardTitle")}</h2>
                <span className="text-xs font-medium text-fg-muted">~15s</span>
              </div>

              <form className="mt-5 space-y-4" onSubmit={onDrawSubmit} noValidate>
                <div className="space-y-1.5 text-sm">
                  <span id="try-date-label" className="block text-xs font-medium text-fg-secondary">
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
                    testId="try-birth-date"
                    ariaLabelledBy="try-date-label"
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
                      data-testid="try-birth-time"
                      value={birth.birthTime}
                      disabled={busy || birth.timeUnknown}
                      onChange={(e) => {
                        patchBirth({ birthTime: e.target.value });
                        if (fieldErrors.time) {
                          setFieldErrors((prev) => ({ ...prev, time: undefined }));
                        }
                      }}
                      className="min-h-11 w-full rounded-lg border border-border bg-sunken px-3 py-2 text-base text-fg disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                    />
                  </label>
                  {fieldErrors.time ? (
                    <p className="type-caption text-danger">{fieldErrors.time}</p>
                  ) : null}
                  <label className="flex min-h-10 cursor-pointer items-center gap-2 pt-0.5 text-xs text-fg-secondary">
                    <input
                      type="checkbox"
                      data-testid="try-time-unknown"
                      checked={birth.timeUnknown}
                      disabled={busy}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        patchBirth({ timeUnknown: checked });
                        if (checked && fieldErrors.time) {
                          setFieldErrors((prev) => ({ ...prev, time: undefined }));
                        }
                      }}
                      className="h-4 w-4 shrink-0 rounded border-border accent-growth"
                    />
                    <span>{t("chart.timeUnknown")}</span>
                  </label>
                  {birth.timeUnknown ? (
                    <p className="text-xs text-fg-muted">{t("chart.timeUnknownDisclosure")}</p>
                  ) : null}
                </div>

                <CityPicker
                  variant="first-run"
                  dropdownMode="inline"
                  value={birth.birthCity}
                  lat={birth.lat}
                  lon={birth.lon}
                  timezone={birth.timezone}
                  birthDate={birth.birthDate}
                  birthTime={birth.birthTime}
                  disabled={busy}
                  fieldError={fieldErrors.city ?? null}
                  onChange={(city, lat, lon, timezone) => {
                    patchBirth({
                      birthCity: city,
                      lat,
                      lon,
                      timezone: timezone === undefined ? birth.timezone : timezone,
                    });
                    if (
                      ((lat != null && lon != null) || city.trim().length >= 2) &&
                      fieldErrors.city
                    ) {
                      setFieldErrors((prev) => ({ ...prev, city: undefined }));
                    }
                  }}
                />

                {error ? (
                  <p
                    role="alert"
                    data-testid="try-entry-error"
                    className="rounded-lg border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
                  >
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="try-draw-submit"
                  className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-wait disabled:opacity-60"
                >
                  <span>{busy ? t("try.drawingCta") : t("try.ctaDraw")}</span>
                  {busy ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>

                <p className="text-center text-xs text-fg-muted">{t("try.privacy")}</p>
              </form>
            </section>
          </div>

          <footer className="mt-10 space-y-1 text-center text-xs text-fg-secondary">
            <p>
              <Link href="/privacy" className="underline-offset-2 hover:underline">
                {t("privacy.link")}
              </Link>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span suppressHydrationWarning>{t("privacy.copyrightShort", { year: new Date().getFullYear() })}</span>
            </p>
            <p>{t("home.trust.disclaimer")}</p>
          </footer>
        </div>
      ) : null}

      {stage === "drawing" ? (
        <div className="try-stage-fade" data-testid="try-drawing-stage">
          <FirstChartDrawing
            mode="try"
            durationMs={REVEAL_HOLD_MS}
            chart={chart}
            definedCenters={
              Array.isArray(chart?.defined_centers)
                ? (chart.defined_centers as string[])
                : null
            }
            natalReady={Boolean(chart)}
            birthStamp={formatBirthStamp({
              birthCity: birth.birthCity,
              birthDate: birth.birthDate,
              birthTime: birth.birthTime,
              timeUnknown: birth.timeUnknown,
              locale,
            })}
            skipButtonTestId="try-skip-reveal"
            onComplete={() => setStage("mirror")}
          />
        </div>
      ) : null}

      {stage === "mirror" && chart ? (
        <TryChartMirror
          chart={chart}
          transit={transit}
          birthCity={birth.birthCity}
          birthDate={birth.birthDate}
          isSignedIn={Boolean(user)}
          onEditDetails={() => setStage("entry")}
          onOpenSave={(intent) => {
            setSaveIntent(intent);
            setStage("save");
          }}
        />
      ) : null}

      {stage === "save" && chart ? (
        <TrySaveSheet
          birth={birth}
          chart={chart}
          intent={saveIntent}
          onBack={() => setStage("mirror")}
        />
      ) : null}
    </div>
  );
}
