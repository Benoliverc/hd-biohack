"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  FlaskConical,
  Sparkles,
  UserRound,
} from "lucide-react";
import { HomeLiveCards } from "@/components/home/HomeLiveCards";
import { useApp } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_PROTOCOLS_TZ } from "@/lib/protocolCompletions";
import { formatHomeDate } from "@/lib/homeLive";
import { useHomeLive } from "@/lib/useHomeLive";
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

function daypartInZone(timeZone: string): Daypart {
  const hour = hourInZone(timeZone);
  if (hour == null) return "morning";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export default function HomePage() {
  const { user, natalChart, natalBindingLoading, biohackingUnlocked } = useApp();
  const { t, locale } = useI18n();
  const ready = !natalBindingLoading;
  const hasChart = ready && Boolean(natalChart) && natalChart?.slot_kind !== "friend";
  const proHero = hasChart && biohackingUnlocked;
  const zone = user?.preferred_timezone?.trim() || DEFAULT_PROTOCOLS_TZ;

  const firstName = user?.first_name?.trim() || "";
  const greeting = useMemo(() => {
    if (!firstName) return null;
    const part = daypartInZone(zone);
    const key =
      part === "morning"
        ? "home.greeting.morning"
        : part === "afternoon"
          ? "home.greeting.afternoon"
          : "home.greeting.evening";
    return t(key, { name: firstName });
  }, [firstName, zone, t]);

  const chartLabel = natalChart?.label?.trim() || t("common.me");
  const chipParts = [
    natalChart?.label?.trim() || t("common.me"),
    natalChart?.birth_city?.trim(),
    natalChart?.birth_date?.trim(),
  ].filter(Boolean);
  const chipText = chipParts.join(" · ");

  const [homeDate, setHomeDate] = useState("");
  useEffect(() => {
    if (!proHero) {
      setHomeDate("");
      return;
    }
    setHomeDate(formatHomeDate(locale, zone));
  }, [proHero, locale, zone]);

  const live = useHomeLive({
    enabled: Boolean(proHero && user?.id && natalChart?.id),
    userId: user?.id ?? null,
    chartId: natalChart?.id ?? null,
    timeZone: zone,
    biohackingUnlocked,
  });

  const fallbackCards = {
    today: {
      href: "/transits",
      testId: "home-card-today",
      icon: Activity,
      title: t("home.outcome.today.title"),
      body: t("home.outcome.today.body"),
      b1: t("home.outcome.today.b1"),
      b2: t("home.outcome.today.b2"),
      status: !ready
        ? "…"
        : hasChart
          ? t("home.status.ready")
          : t("home.status.needsChart"),
    },
    protocols: {
      href: "/biohack",
      testId: "home-view-protocols",
      icon: FlaskConical,
      title: t("home.outcome.protocols.title"),
      body: t("home.outcome.protocols.body"),
      b1: t("home.outcome.protocols.b1"),
      b2: t("home.outcome.protocols.b2"),
      status: !ready
        ? "…"
        : !hasChart
          ? t("home.status.needsChart")
          : biohackingUnlocked
            ? t("home.status.ready")
            : t("home.status.proUnlock"),
    },
    chart: {
      href: "/profile",
      testId: "home-card-chart",
      icon: UserRound,
      title: t("home.outcome.chart.title"),
      body: t("home.outcome.chart.body"),
      b1: t("home.outcome.chart.b1"),
      b2: t("home.outcome.chart.b2"),
      status: !ready
        ? "…"
        : hasChart
          ? natalChart?.label?.trim()
            ? chartLabel
            : t("home.status.saved")
          : t("home.status.notSaved"),
    },
    soul: {
      href: "/soul",
      testId: "home-card-soul",
      icon: Sparkles,
      title: t("home.outcome.soul.title"),
      body: t("home.outcome.soul.body"),
      b1: t("home.outcome.soul.b1"),
      b2: undefined as string | undefined,
      status: !ready
        ? "…"
        : !hasChart
          ? t("home.status.needsChart")
          : biohackingUnlocked
            ? t("home.status.ready")
            : t("home.status.proUnlock"),
    },
  };

  return (
    <div className="space-y-8 pb-4">
      {/* Hero */}
      <section
        className={`rounded-3xl border border-border bg-elevated p-6 shadow-soft sm:p-8${
          proHero ? " home-pro-hero" : ""
        }`}
      >
        {proHero ? (
          <div className="mb-3 flex items-center justify-between gap-3">
            <time
              data-testid="home-date"
              className="min-h-[1.15em] whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.08em] text-growth"
            >
              {homeDate}
            </time>
            <Link
              href="/profile"
              data-testid="home-chart-chip"
              className="inline-flex max-w-[58%] items-center gap-1 rounded-full border border-border bg-canvas py-1.5 pl-[7px] pr-2 text-[13px] font-medium text-fg"
            >
              <UserRound className="h-3.5 w-3.5 shrink-0 text-fg-secondary" aria-hidden />
              <span className="min-w-0 truncate">{chartLabel}</span>
              <span className="text-fg-secondary" aria-hidden>
                ·
              </span>
              <span className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-0.5 px-1 text-fg-secondary">
                {t("common.change")}
                <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </span>
            </Link>
          </div>
        ) : (
          <p className="mb-2 type-chip tracking-[0.12em] text-growth">
            {t("home.eyebrow")}
          </p>
        )}

        {natalBindingLoading ? (
          <div className="space-y-3" aria-busy="true" aria-live="polite">
            <div className="h-9 w-11/12 max-w-md animate-pulse rounded-lg bg-sunken sm:h-10" />
            <div className="h-4 w-full max-w-xl animate-pulse rounded bg-sunken" />
          </div>
        ) : proHero ? (
          <>
            <h1
              className="mb-3 type-display"
              data-testid={greeting ? "home-greeting" : "home-title"}
            >
              {greeting ? greeting : t("home.title.hasChart")}
            </h1>
            {live.decideLine ? (
              <div className="home-how-you-decide" data-testid="home-how-you-decide">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-growth-ink">
                    {t("chart.people.howYouDecide")}
                  </span>
                  <Link
                    href="/profile"
                    data-testid="home-open-chart"
                    className="relative inline-flex min-h-11 min-w-11 items-center justify-end gap-1 text-sm font-medium text-growth-ink"
                  >
                    {t("home.cta.openChart")}
                    <ArrowRight className="h-[15px] w-[15px]" aria-hidden />
                  </Link>
                </div>
                <p
                  className="mt-1 text-[22px] font-medium leading-[1.28] text-fg [font-family:var(--font-display,inherit)]"
                  data-testid="home-how-you-decide-line"
                >
                  {live.decideLine}
                </p>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <h1
              className="mb-3 type-display"
              data-testid={greeting ? "home-greeting" : "home-title"}
            >
              {greeting
                ? greeting
                : hasChart
                  ? t("home.title.hasChart")
                  : t("home.title.noChart")}
            </h1>
            {greeting && (
              <p className="mb-2 text-base font-medium text-fg sm:text-lg">
                {hasChart
                  ? t("home.title.hasChart")
                  : t("home.title.noChart")}
              </p>
            )}
            <p className="max-w-2xl text-fg-secondary">
              {hasChart
                ? biohackingUnlocked
                  ? t("home.blurb.pro")
                  : t("home.blurb.free")
                : t("home.blurb.noChart")}
            </p>
          </>
        )}

        {/* One filled growth primary per state. Returners go to Today. No Protocols-first flash while loading. */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {natalBindingLoading ? (
            <div
              className="inline-flex h-10 w-full animate-pulse rounded-xl bg-growth/30 sm:w-40"
              aria-hidden
              data-testid="home-calculate-chart-skeleton"
            />
          ) : !hasChart ? (
            <>
              <Link
                href="/profile"
                data-testid="home-calculate-chart"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep sm:w-auto"
              >
                {t("home.cta.calculate")}
              </Link>
              <Link
                href="/transits"
                data-testid="home-secondary-sky"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-border px-4 py-2.5 text-sm text-fg hover:border-energy sm:w-auto"
              >
                {t("home.cta.seeSky")}
              </Link>
            </>
          ) : biohackingUnlocked ? (
            <Link
              href="/transits"
              data-testid="home-primary-today"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-growth px-4 py-2.5 text-[15px] font-medium text-fg-inverse hover:bg-growth-deep"
            >
              {t("home.cta.seeTodaysMove")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <>
              <Link
                href="/transits"
                data-testid="home-primary-today"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep sm:w-auto"
              >
                {t("home.cta.todaysSky")}
              </Link>
              <Link
                href="/profile"
                data-testid="home-calculate-chart"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-border px-4 py-2.5 text-sm text-fg hover:border-growth sm:w-auto"
              >
                {t("home.cta.openYourChart")}
              </Link>
              <Link
                href="/biohack"
                data-testid="home-view-protocols-ghost"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl px-3 py-2.5 text-sm font-medium text-fg-secondary underline-offset-2 hover:underline sm:w-auto"
              >
                {t("home.cta.protocolsPro")}
              </Link>
            </>
          )}
        </div>

        {/* Continue strip for Free with a saved chart. Pro Change lives in the top chip. */}
        {hasChart && natalChart && !biohackingUnlocked ? (
          <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-border bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex max-w-full items-center truncate rounded-full border border-border bg-elevated px-3 py-1.5 font-medium shadow-sm">
                {chipText}
              </span>
              <Link
                href="/profile"
                className="shrink-0 text-sm font-medium text-fg-secondary underline-offset-2 hover:underline"
              >
                {t("common.change")}
              </Link>
            </div>
            <p className="type-caption text-fg-secondary">
              {t("home.morning.free")}
            </p>
          </div>
        ) : null}
      </section>

      {/* Outcome cards: Today, Protocols, Chart, Soul */}
      {proHero ? (
        <HomeLiveCards
          live
          todayHeadline={live.todayHeadline}
          stackRows={live.stackRows}
          chart={live.chart}
          soul={live.soul}
          fallback={fallbackCards}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            fallbackCards.today,
            fallbackCards.protocols,
            fallbackCards.chart,
            fallbackCards.soul,
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                data-testid={card.testId}
                className="group flex flex-col rounded-2xl border border-border bg-elevated p-5 shadow-soft transition hover:border-growth/50"
              >
                <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-sunken text-growth">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h2 className="type-section text-fg group-hover:text-growth">
                    {card.title}
                  </h2>
                  <span className="type-chip inline-flex items-center rounded-full border border-border bg-sunken px-2 py-0.5 font-medium text-fg-secondary">
                    {card.status}
                  </span>
                </div>
                <div className="type-body text-fg-secondary">
                  <p>{card.body}</p>
                  <ul className="mt-2 list-disc space-y-0.5 pl-4">
                    <li>{card.b1}</li>
                    {card.b2 ? <li>{card.b2}</li> : null}
                  </ul>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Thin trust line */}
      <p className="text-center type-body text-fg-secondary">
        {t("home.trust.line")}
        <span className="mt-1 block text-xs text-fg-secondary/80">
          {t("home.trust.disclaimer")}
        </span>
      </p>
    </div>
  );
}
