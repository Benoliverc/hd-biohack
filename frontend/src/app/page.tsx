"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Compass, UserRound } from "lucide-react";
import { HomeAppMapModal } from "@/components/home/HomeAppMapModal";
import { HomeAppMapArt, HomeBeginnerEmblem } from "@/components/home/HomeCardArtwork";
import { HomeLiveCards } from "@/components/home/HomeLiveCards";
import { useApp } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_PROTOCOLS_TZ } from "@/lib/protocolCompletions";
import { formatHomeDate } from "@/lib/homeLive";
import { useBaselineDayClock } from "@/lib/useBaselineDayClock";
import { useHomeLive } from "@/lib/useHomeLive";
import { NAV_RESET_EVENT } from "@/lib/primaryTabScroll";
import "./home-pro.css";

type Daypart = "morning" | "afternoon" | "evening";

function hourInZone(timeZone: string, now = new Date()): number | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(now);
    const raw = parts.find((p) => p.type === "hour")?.value;
    const hour = raw == null ? NaN : Number(raw);
    return Number.isFinite(hour) ? hour : null;
  } catch {
    return null;
  }
}

function daypartInZone(timeZone: string, now = new Date()): Daypart {
  const hour = hourInZone(timeZone, now);
  if (hour == null) return "morning";
  if (hour < 4) return "evening";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export default function HomePage() {
  const { user, natalChart, natalBindingLoading, biohackingUnlocked } = useApp();
  const { t, locale } = useI18n();
  const ready = !natalBindingLoading;
  const hasChart = ready && Boolean(natalChart) && natalChart?.slot_kind !== "friend";
  const zone = user?.preferred_timezone?.trim() || DEFAULT_PROTOCOLS_TZ;
  const { dayKey: baselineDayKey, now: clockNow } = useBaselineDayClock(zone);
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    const onNavReset = (ev: Event) => {
      const path = (ev as CustomEvent<{ path?: string }>).detail?.path;
      if (path === "/") {
        setMapOpen(false);
      }
    };
    window.addEventListener(NAV_RESET_EVENT, onNavReset);
    return () => {
      window.removeEventListener(NAV_RESET_EVENT, onNavReset);
    };
  }, []);

  const firstName = user?.first_name?.trim() || "";
  const greeting = useMemo(() => {
    if (!firstName) return null;
    const part = daypartInZone(zone, clockNow);
    const key =
      part === "morning"
        ? "home.greeting.morning"
        : part === "afternoon"
          ? "home.greeting.afternoon"
          : "home.greeting.evening";
    return t(key, { name: firstName });
  }, [firstName, zone, clockNow, t]);

  const chartLabel = natalChart?.label?.trim() || t("common.me");

  const [homeDate, setHomeDate] = useState("");
  useEffect(() => {
    if (!hasChart) {
      setHomeDate("");
      return;
    }
    setHomeDate(formatHomeDate(locale, zone, new Date(), baselineDayKey));
  }, [hasChart, locale, zone, baselineDayKey]);

  const live = useHomeLive({
    enabled: Boolean(hasChart && user?.id && natalChart?.id),
    userId: user?.id ?? null,
    chartId: natalChart?.id ?? null,
    timeZone: zone,
    biohackingUnlocked,
    dayKey: baselineDayKey,
  });

  const chipSummary = live.chart?.shortTypeProfile
    ? `${chartLabel} · ${live.chart.shortTypeProfile}`
    : chartLabel;

  const todaySettled = Boolean(biohackingUnlocked && live.today?.moveDone);

  const beginnerMapCards = [
    {
      kind: "today" as const,
      href: "/transits",
      testId: "home-card-today",
      title: t("home.outcome.today.title"),
      pill: t("home.map.todayPill"),
      desc: t("home.map.todayDesc"),
    },
    {
      kind: "protocols" as const,
      href: "/biohack",
      testId: "home-view-protocols",
      title: t("home.outcome.protocols.title"),
      pill: t("home.map.protocolsPill"),
      desc: t("home.map.protocolsDesc"),
    },
    {
      kind: "chart" as const,
      href: "/profile",
      testId: "home-card-chart",
      title: t("home.outcome.chart.title"),
      pill: t("home.map.chartPill"),
      desc: t("home.map.chartDesc"),
    },
    {
      kind: "soul" as const,
      href: "/soul",
      testId: "home-card-soul",
      title: t("home.outcome.soul.title"),
      pill: t("home.map.soulPill"),
      desc: t("home.map.soulDesc"),
    },
  ];

  return (
    <div className="space-y-6 pb-6 pt-1">
      {natalBindingLoading ? (
        <section className="space-y-6" aria-busy="true" aria-live="polite">
          <div className="space-y-3">
            <div className="h-4 w-28 animate-pulse rounded bg-sunken" />
            <div className="h-10 w-64 max-w-full animate-pulse rounded-lg bg-sunken" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-sunken" />
            <div
              className="mt-2 h-11 w-40 animate-pulse rounded-xl bg-sunken"
              aria-hidden
              data-testid="home-calculate-chart-skeleton"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="home-card h-64 animate-pulse bg-elevated p-5"
                aria-hidden
              />
            ))}
          </div>
        </section>
      ) : hasChart ? (
        <>
          {/* Compact Editorial Greeting Header */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <time
                data-testid="home-date"
                className="min-h-[1.15em] text-xs font-semibold uppercase tracking-[0.1em] text-growth-text"
              >
                {homeDate}
                {homeDate && !biohackingUnlocked ? ` · ${t("home.eyebrow.freeSuffix")}` : ""}
              </time>
              <Link
                href="/profile"
                data-testid="home-chart-chip"
                className="inline-flex min-h-11 max-w-[65%] items-center gap-1.5 rounded-full border border-border bg-elevated px-3.5 text-[13px] font-medium text-fg transition hover:border-growth-text"
              >
                <UserRound className="h-3.5 w-3.5 shrink-0 text-fg-secondary" aria-hidden />
                <span className="min-w-0 truncate">{chipSummary}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-fg-secondary" aria-hidden />
              </Link>
            </div>

            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-6">
              <div className="min-w-0 space-y-2">
                <h1
                  className="text-[32px] font-medium leading-[1.12] tracking-[-0.015em] text-fg [font-family:var(--font-display,inherit)] sm:text-[38px]"
                  data-testid={greeting ? "home-greeting" : "home-title"}
                >
                  {greeting ? greeting : t("home.title.hasChart")}
                </h1>

                {live.decideLine ? (
                  <p
                    className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-relaxed text-fg-secondary"
                    data-testid="home-how-you-decide"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-growth-text">
                      <Compass className="h-[15px] w-[15px]" aria-hidden />
                      {t("chart.people.howYouDecide")}:
                    </span>
                    <span data-testid="home-how-you-decide-line">{live.decideLine}</span>
                    <Link
                      href="/profile"
                      data-testid="home-open-chart"
                      className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-growth-ink underline-offset-2 hover:underline dark:text-growth-text"
                    >
                      <span>{t("home.cta.yourChart")}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </p>
                ) : !biohackingUnlocked ? (
                  <p className="text-sm leading-relaxed text-fg-secondary">
                    {t("home.free.subtitle")}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center md:shrink-0">
                <Link
                  href="/transits"
                  data-testid="home-primary-today"
                  className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-growth px-[18px] text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
                >
                  <span>
                    {todaySettled ? t("home.cta.reviewToday") : t("home.cta.openToday")}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <button
                  type="button"
                  data-testid="home-how-it-works"
                  onClick={() => setMapOpen(true)}
                  className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-border bg-elevated px-3.5 text-[13px] font-medium text-fg transition hover:border-growth-text hover:bg-sunken"
                >
                  {t("home.cta.howItWorks")}
                </button>
              </div>
            </div>
          </section>

          <HomeLiveCards
            chartLabel={chartLabel}
            biohackingUnlocked={biohackingUnlocked}
            timeZone={zone}
            today={live.today}
            stackRows={live.stackRows}
            chart={live.chart}
            mindStyleLetters={live.mindStyleLetters}
            soul={live.soul}
            soulEmpty={live.soulEmpty}
            clockNow={clockNow}
          />
        </>
      ) : (
        <>
          {/* Calm Beginner Welcome Hero */}
          <section className="home-card p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 space-y-4">
                <div className="max-w-xl space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-growth-text">
                    {t("home.eyebrow.welcome")}
                  </p>
                  <h1
                    className="text-[32px] font-medium leading-[1.12] tracking-[-0.015em] text-fg [font-family:var(--font-display,inherit)] sm:text-[40px]"
                    data-testid={greeting ? "home-greeting" : "home-title"}
                  >
                    {greeting ? greeting : t("home.title.noChart")}
                  </h1>
                  <p className="text-[15px] leading-relaxed text-fg-secondary">
                    {t("home.blurb.noChart")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/profile"
                    data-testid="home-calculate-chart"
                    className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-growth px-[18px] text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
                  >
                    <span>{t("home.cta.calculate")}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    href="/transits"
                    data-testid="home-secondary-sky"
                    className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl border border-border bg-elevated px-4 text-[13px] font-medium text-fg transition hover:border-growth-text hover:bg-sunken"
                  >
                    {t("home.cta.seeSky")}
                  </Link>
                </div>
              </div>
              <HomeBeginnerEmblem />
            </div>
          </section>

          {/* 4-Card Minimalist App Map */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-[22px] font-medium text-fg [font-family:var(--font-display,inherit)]">
                {t("home.map.title")}
              </h2>
              <span className="text-xs text-fg-secondary">{t("home.map.calmHint")}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {beginnerMapCards.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  data-testid={card.testId}
                  className="home-card home-card-link gap-3 p-4"
                >
                  <div className="home-art-frame flex items-center justify-center p-2">
                    <HomeAppMapArt kind={card.kind} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[20px] font-medium text-fg [font-family:var(--font-display,inherit)]">
                        {card.title}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
                        {card.pill}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-fg-secondary">{card.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Thin trust footer */}
      <footer className="space-y-1 border-t border-border pt-4 text-center">
        <p className="text-xs leading-relaxed text-fg-secondary">{t("home.trust.line")}</p>
        <p className="text-xs text-fg-muted">{t("home.trust.disclaimer")}</p>
      </footer>

      <HomeAppMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        isBeginner={!hasChart}
      />
    </div>
  );
}
