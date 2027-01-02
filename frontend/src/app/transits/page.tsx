"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { ArrowRight, ChevronDown, Hexagon } from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, type BridgedChannel, type SavedChartRow, type TransitResponse } from "@/lib/api";
import {
  bridgeChannelSlug,
  bridgeChannelTestId,
  bridgeMeaningText,
  bridgeOwnershipText,
  bridgeWindowCaption,
  bridgeWindowText,
} from "@/lib/bridgedChannels";
import {
  shortBridgeDuration,
  shortBridgeSummary,
} from "@/lib/todayV2Helpers";
import { isSeasonalBridge, partitionBridgedChannels } from "@/lib/skyWeather";
import {
  useApp,
  type NatalChartSummary,
} from "@/lib/store";
import { displayCenter, displayChannelName, displayPlanet, formatGateLine, type DisplayLocale } from "@/lib/hdCore";
import { joiningGates } from "@/lib/bodygraphGeometryV2";
import { bridgeUsesJoiningGate, openCenterQuestionKey } from "@/lib/openCenterQuestions";
import TodayIndication from "@/components/TodayIndication";
import TodaySkyAhead from "@/components/TodaySkyAhead";
import TodayBridgeEndsPanel from "@/components/TodayBridgeEndsPanel";
import LiteracyCoach from "@/components/LiteracyCoach";
import { useLiteracyHowToReadOptional } from "@/components/LiteracyHowToReadContext";
import { authorityFromChart, strategyFromChart, typeFromChart } from "@/lib/share/graphFromChart";
import { formatPlanetLabel } from "@/lib/vsYesterdayDisplay";
import { useBaselineDayClock } from "@/lib/useBaselineDayClock";
import {
  NAV_RESET_EVENT,
  resetWindowScrollToTop,
  scheduleTabAreaScrollToTop,
} from "@/lib/primaryTabScroll";
import "@/components/today-editorial.css";

function isSelfRow(row: { slot_kind?: string }): boolean {
  return row.slot_kind !== "friend";
}

function summaryFromSelf(row: SavedChartRow): NatalChartSummary {
  return {
    id: row.id,
    label: row.label || "Me",
    birth_city: row.birth_city || "",
    birth_date: row.birth_date,
    birth_time: row.birth_time,
    time_unknown: row.time_unknown === true,
    timezone: row.timezone ?? null,
    slot_kind: row.slot_kind ?? "self",
  };
}

/** Prefer store id only when that row is self; else first self; else null. */
function resolveYouChart(
  rows: SavedChartRow[],
  stickyId: number | null
): SavedChartRow | null {
  if (stickyId != null) {
    const match = rows.find((r) => r.id === stickyId);
    if (match && isSelfRow(match)) return match;
  }
  return rows.find((r) => isSelfRow(r)) ?? null;
}

type TodayTabId = "today" | "sky" | "ahead";

const SKY_TAB_JUMP_IDS = new Set([
  "today-sky-overview",
  "today-sky-details",
  "today-sun-earth",
  "today-bridged-channels",
  "today-newly-defined",
  "today-planetary-gates",
  "today-also-today",
  "today-sky-block",
  "today-change-line",
  "today-new-signal",
]);
const AHEAD_TAB_JUMP_IDS = new Set([
  "today-coming-up",
  "today-vs-yesterday",
]);
const WHY_THIS_JUMP_IDS = new Set([
  "today-sky-completes",
  "today-in-your-chart",
  "today-why-card",
]);

function scrollToTodaySection(targetId: string): void {
  const el = document.getElementById(targetId);
  if (!el) return;
  const url = `${window.location.pathname}${window.location.search}#${targetId}`;
  window.history.replaceState(window.history.state, "", url);
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function waitTwoFrames(cb: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(cb);
  });
}

/** Row id from bridgeChannelTestId: today-bridged-channel-{a}-{b}. */
function isBridgedChannelRowTarget(targetId: string): boolean {
  return /^today-bridged-channel-\d+(?:-\d+)+$/.test(targetId);
}

export default function TransitsPage() {
  const { t, locale } = useI18n();
  const loc: DisplayLocale = locale;
  const { user, natalChartId, natalBindingLoading, setNatalChart, previewAsFree, biohackingUnlocked } = useApp();
  const { dayKey: baselineDayKey } = useBaselineDayClock(user?.preferred_timezone);
  const baselineDayKeyRef = useRef(baselineDayKey);
  baselineDayKeyRef.current = baselineDayKey;
  const howToRead = useLiteracyHowToReadOptional();
  const [youChart, setYouChart] = useState<NatalChartSummary | null>(null);
  /** Full natal chart_json for share card BodyGraph (no PII on the image). */
  const [youChartPayload, setYouChartPayload] = useState<Record<string, unknown> | null>(null);
  const [youReady, setYouReady] = useState(false);
  const [chartsLoadError, setChartsLoadError] = useState<string | null>(null);
  const [chartsRetryNonce, setChartsRetryNonce] = useState(0);
  const [data, setData] = useState<TransitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [inventoryCount, setInventoryCount] = useState(0);
  const [inventoryStatus, setInventoryStatus] = useState<"unknown" | "ready" | "error">("unknown");
  const todayReq = useRef(0);
  const inventoryStatusRef = useRef(inventoryStatus);
  inventoryStatusRef.current = inventoryStatus;
  const [activeTab, setActiveTab] = useState<TodayTabId>("today");
  const [spotlightBridgeId, setSpotlightBridgeId] = useState<string | null>(null);
  const [planetsOpen, setPlanetsOpen] = useState(false);
  const [openWhySignal, setOpenWhySignal] = useState(0);
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const [todayResetSeq, setTodayResetSeq] = useState(0);

  const handleSelectTab = useCallback((next: TodayTabId) => {
    setActiveTab(next);
    setPlanetsOpen(false);
    setSpotlightBridgeId(null);
    setTodayResetSeq((n) => n + 1);
    scheduleTabAreaScrollToTop(tabsAnchorRef.current, ["--app-header-h"]);
  }, []);

  useEffect(() => {
    const onNavReset = (ev: Event) => {
      const path = (ev as CustomEvent<{ path?: string }>).detail?.path;
      if (path !== "/transits") return;
      setActiveTab("today");
      setPlanetsOpen(false);
      setSpotlightBridgeId(null);
      setTodayResetSeq((n) => n + 1);
      resetWindowScrollToTop();
    };
    window.addEventListener(NAV_RESET_EVENT, onNavReset);
    return () => {
      window.removeEventListener(NAV_RESET_EVENT, onNavReset);
    };
  }, []);

  const jumpToTodaySection = useCallback((targetId: string) => {
    if (WHY_THIS_JUMP_IDS.has(targetId)) {
      setActiveTab("today");
      setOpenWhySignal((n) => n + 1);
      waitTwoFrames(() => {
        scrollToTodaySection("main-action");
      });
      return;
    }
    if (targetId === "main-action") {
      setActiveTab("today");
      waitTwoFrames(() => {
        scrollToTodaySection("main-action");
      });
      return;
    }
    if (AHEAD_TAB_JUMP_IDS.has(targetId)) {
      setSpotlightBridgeId(null);
      setActiveTab("ahead");
      waitTwoFrames(() => {
        scrollToTodaySection(targetId);
      });
      return;
    }
    if (SKY_TAB_JUMP_IDS.has(targetId) || isBridgedChannelRowTarget(targetId)) {
      setActiveTab("sky");
      if (targetId === "today-planetary-gates") {
        setPlanetsOpen(true);
      }
      if (isBridgedChannelRowTarget(targetId)) {
        setSpotlightBridgeId(targetId);
      } else {
        setSpotlightBridgeId(null);
      }
      waitTwoFrames(() => {
        if (document.getElementById(targetId)) {
          scrollToTodaySection(targetId);
          return;
        }
        if (isBridgedChannelRowTarget(targetId)) {
          scrollToTodaySection("today-bridged-channels");
          return;
        }
        scrollToTodaySection("today-sky-overview");
      });
      return;
    }
    scrollToTodaySection(targetId);
  }, []);

  // Resolve You natal independently of friend sticky; never pass a friend id to the API.
  const activeUserId = user?.id ?? null;
  const prevUserIdRef = useRef<number | null>(activeUserId);
  useEffect(() => {
    const userChanged = prevUserIdRef.current !== activeUserId;
    prevUserIdRef.current = activeUserId;
    if (userChanged) {
      setYouChart(null);
      setYouChartPayload(null);
      setYouReady(false);
      setData(null);
    }
    if (activeUserId == null) {
      setYouChart(null);
      setYouChartPayload(null);
      setYouReady(false);
      return;
    }
    if (natalBindingLoading) {
      if (userChanged) setYouReady(false);
      return;
    }
    let cancelled = false;
    setChartsLoadError(null);
    api
      .charts(activeUserId)
      .then((rows) => {
        if (cancelled) return;
        setChartsLoadError(null);
        const selfRow = resolveYouChart(rows, natalChartId);
        const summary = selfRow ? summaryFromSelf(selfRow) : null;
        setYouChart(summary);
        setYouChartPayload(
          selfRow?.chart && typeof selfRow.chart === "object"
            ? (selfRow.chart as Record<string, unknown>)
            : null
        );
        setYouReady(true);
        // Nudge sticky back to self when entering Today (aligns Protocols too).
        if (summary && natalChartId !== summary.id) {
          setNatalChart(summary);
        } else if (!summary && natalChartId != null) {
          // No You chart — clear friend sticky so Today stays sky-only.
          setNatalChart(null);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setYouChart(null);
          setYouChartPayload(null);
          setChartsLoadError(e instanceof Error ? e.message : String(e));
          setYouReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeUserId, natalBindingLoading, natalChartId, setNatalChart, chartsRetryNonce]);

  const fetchToday = useCallback(
    async (opts?: { quiet?: boolean }) => {
      if (!youChart) return;
      const req = ++todayReq.current;
      const quiet = Boolean(opts?.quiet);
      if (!quiet) {
        setLoading(true);
        setError(null);
        setData(null);
        setInventoryStatus("unknown");
      }
      const todayPromise = api.transitsToday(youChart.id, {
        userId: user?.id,
        previewAsFree,
        dayKey: baselineDayKeyRef.current,
      });
      const invPromise =
        user?.id != null && biohackingUnlocked && !previewAsFree
          ? api.inventory(user.id)
          : Promise.resolve([]);
      const [todayResult, invResult] = await Promise.allSettled([
        todayPromise,
        invPromise,
      ]);
      if (req !== todayReq.current) return;
      if (todayResult.status === "fulfilled") {
        setData(todayResult.value);
        setError(null);
      } else {
        const reason = todayResult.reason;
        setError(reason instanceof Error ? reason.message : String(reason));
        if (!quiet) setData(null);
      }
      if (invResult.status === "fulfilled") {
        setInventoryCount(invResult.value.length);
        setInventoryStatus("ready");
      } else if (!quiet || inventoryStatusRef.current !== "ready") {
        // Quiet refetch must not wipe a known shelf; initial load stays unknown/error.
        setInventoryStatus("error");
      }
      if (!quiet) setLoading(false);
    },
    [youChart, user?.id, biohackingUnlocked, previewAsFree]
  );

  useEffect(() => {
    if (natalBindingLoading || !youReady) {
      setLoading(true);
      setData(null);
      setInventoryStatus("unknown");
      return;
    }
    // No Me natal → empty Today. Do not call sky/Move API (avoids painting a fake filled day).
    if (!youChart) {
      setLoading(false);
      setData(null);
      setError(null);
      setInventoryCount(0);
      setInventoryStatus("ready");
      return;
    }
    void fetchToday();
    return () => {
      todayReq.current += 1;
    };
  }, [youChart, youReady, natalBindingLoading, fetchToday]);

  // If a Today fetch already went out against a stale zone, reload after a successful TZ sync.
  const lastTodayTz = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    lastTodayTz.current = undefined;
  }, [user?.id]);
  useEffect(() => {
    const tz = user?.preferred_timezone ?? null;
    if (lastTodayTz.current === undefined) {
      lastTodayTz.current = tz;
      return;
    }
    if (lastTodayTz.current === tz) return;
    lastTodayTz.current = tz;
    if (natalBindingLoading || !youReady || !youChart) return;
    void fetchToday({ quiet: true });
  }, [user?.preferred_timezone, natalBindingLoading, youReady, youChart, fetchToday]);

  // Quietly refresh Today when the unified 04:00 Baseline day rolls over.
  const lastTodayDayRef = useRef<string>(baselineDayKey);
  useEffect(() => {
    if (lastTodayDayRef.current === baselineDayKey) return;
    lastTodayDayRef.current = baselineDayKey;
    if (natalBindingLoading || !youReady || !youChart) return;
    void fetchToday({ quiet: true });
  }, [baselineDayKey, natalBindingLoading, youReady, youChart, fetchToday]);

  useEffect(() => {
    const onReconnect = () => {
      if (natalBindingLoading || !youReady || !youChart) return;
      void fetchToday({ quiet: true });
    };
    window.addEventListener("baseline:reconnect", onReconnect);
    return () => window.removeEventListener("baseline:reconnect", onReconnect);
  }, [natalBindingLoading, youReady, youChart, fetchToday]);

  const addToKit = useCallback(
    async (name: string) => {
      if (!user) {
        throw new Error("not signed in");
      }
      const res = await api.addInventory(user.id, name);
      await fetchToday({ quiet: true });
      if (!res.duplicate) {
        setInventoryCount((n) => Math.max(n, 1));
        setInventoryStatus("ready");
      }
      return { name: res.name, duplicate: Boolean(res.duplicate) };
    },
    [user, fetchToday]
  );

  const retryInventory = useCallback(() => {
    if (!youChart) return;
    setInventoryStatus("unknown");
    void fetchToday({ quiet: true });
  }, [youChart, fetchToday]);

  const activations =
    ((data?.transit?.activations as Array<Record<string, unknown>>) || []);
  const sunEarth = data?.transit?.sun_earth as
    | { sun: Record<string, unknown>; earth: Record<string, unknown> }
    | undefined;
  const sunGate =
    typeof sunEarth?.sun?.gate === "number" ? sunEarth.sun.gate : null;
  const moonActivation = activations.find(
    (a) => String(a.planet || "").toLowerCase() === "moon"
  );
  const moonGate =
    typeof moonActivation?.gate === "number" ? moonActivation.gate : null;
  const overlay = data?.overlay;
  const bridgedChannels: BridgedChannel[] = useMemo(
    () => overlay?.bridged_channels ?? [],
    [overlay?.bridged_channels],
  );
  const noveltyDay = overlay?.novelty_day ?? null;
  const { daily: dailyBridges, seasonal: seasonalBridges } = useMemo(
    () => partitionBridgedChannels(bridgedChannels, noveltyDay),
    [bridgedChannels, noveltyDay],
  );
  const orderedBridgedChannels = useMemo(
    () => [...dailyBridges, ...seasonalBridges],
    [dailyBridges, seasonalBridges],
  );
  const joiningGateNumbers = useMemo(() => {
    const definedCenters = (youChartPayload?.defined_centers as string[]) || [];
    const channels =
      (youChartPayload?.channels as Array<{ gates?: number[]; name?: string; centers?: string[] }>) || [];
    const activated = (youChartPayload?.activated_gates as number[]) || [];
    return new Set(joiningGates(definedCenters, channels, activated).map((join) => join.gate));
  }, [youChartPayload]);
  const newlyDefinedCenters = useMemo(
    () => (overlay?.newly_defined_centers as string[] | undefined) ?? [],
    [overlay?.newly_defined_centers]
  );
  const noveltyYear = noveltyDay && /^\d{4}-/.test(noveltyDay)
    ? Number(noveltyDay.slice(0, 4))
    : new Date().getFullYear();
  const resolvingYou = natalBindingLoading || !youReady;
  const bridgeCount = bridgedChannels.length;

  const tabsBar = (
    <>
      <div ref={tabsAnchorRef} className="h-0" aria-hidden />
      <div
        className="today-tabs"
        role="group"
        aria-label={t("today.tabs.aria")}
        data-testid="today-section-tabs"
      >
        <button
          type="button"
          data-testid="today-tab-today"
          aria-pressed={activeTab === "today"}
          onClick={() => handleSelectTab("today")}
          className={`today-tab${activeTab === "today" ? " is-active" : ""}`}
        >
          <span>{t("today.tabs.today")}</span>
        </button>
        <button
          type="button"
          data-testid="today-tab-sky"
          aria-pressed={activeTab === "sky"}
          onClick={() => handleSelectTab("sky")}
          className={`today-tab${activeTab === "sky" ? " is-active" : ""}`}
        >
          <span>{t("today.tabs.sky")}</span>
          {bridgeCount > 0 ? (
            <span className="today-tab-count" data-testid="today-tab-sky-count">
              {bridgeCount}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          data-testid="today-tab-ahead"
          aria-pressed={activeTab === "ahead"}
          onClick={() => handleSelectTab("ahead")}
          className={`today-tab${activeTab === "ahead" ? " is-active" : ""}`}
        >
          <span>{t("today.tabs.ahead")}</span>
        </button>
      </div>
    </>
  );

  const skyFootSunMoon = [
    sunGate != null
      ? `${t("today.planet.Sun")} ${formatGateLine(sunGate, sunEarth?.sun?.line as number | undefined, t)}`
      : null,
    moonGate != null
      ? `${t("today.planet.Moon")} ${formatGateLine(moonGate, moonActivation?.line as number | undefined, t)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const skyTabContent = (
    <div className="space-y-4 today-panel-enter" data-testid="today-panel-sky">
      {spotlightBridgeId ? (
        <div className="today-spotlight-bar" data-testid="today-spotlight-bar">
          <span>
            {t("today.sky.spotlightLabel")}:{" "}
            <strong>{spotlightBridgeId.replace("today-bridged-channel-", "")}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSpotlightBridgeId(null)}
            className="rounded-md px-2 py-1 text-xs font-semibold text-fg-secondary hover:bg-sunken hover:text-fg"
            data-testid="today-spotlight-clear"
          >
            {t("today.sky.clearSpotlight")}
          </button>
        </div>
      ) : null}

      {bridgedChannels.length > 0 ? (
        <article
          id="today-sky-overview"
          data-testid="today-sky-overview"
          className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] overflow-hidden rounded-[18px] border border-border bg-elevated"
        >
          <div className="space-y-3 p-4 sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                {seasonalBridges.length > 0
                  ? t("today.weather.skySplitKicker", {
                      daily: dailyBridges.length,
                      seasonal: seasonalBridges.length,
                    })
                  : bridgedChannels.length === 1
                    ? t("today.v2.skyCountOne")
                    : t("today.v2.skyCountMany", { n: bridgedChannels.length })}
              </p>
              <h2 className="display-serif text-[20px] leading-snug text-fg">
                {t("today.v2.skyOverviewTitle")}
              </h2>
              <p className="text-[13.5px] leading-relaxed text-fg-secondary">
                {bridgedChannels.length === 1
                  ? t("today.v2.skyOverviewLeadOne")
                  : t("today.v2.skyOverviewLeadMany", { n: bridgedChannels.length })}
              </p>
            </div>
            <div className="space-y-2">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                  {t("today.weather.groupDailyTitle")}
                </p>
                <p className="text-xs text-fg-muted">
                  {t("today.weather.groupDailySub")}
                </p>
              </div>
              {dailyBridges.length > 0 ? (
                dailyBridges.map((c) => {
                  const slug = bridgeChannelSlug(c.gates);
                  const targetId = bridgeChannelTestId(c.gates);
                  return (
                    <button
                      key={targetId}
                      type="button"
                      data-testid={`today-sky-highlight-${slug}`}
                      onClick={() => jumpToTodaySection(targetId)}
                      className="today-sky-row focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <span className="flex min-w-0 flex-1 items-start gap-2.5">
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-energy"
                          aria-hidden
                        />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-baseline gap-1.5 text-sm font-semibold text-fg">
                            <span>{displayChannelName(c.gates, c.name, locale)}</span>
                            <span className="text-xs font-medium text-fg-muted">({slug})</span>
                          </span>
                          <span className="mt-0.5 block text-xs leading-snug text-fg-secondary">
                            {shortBridgeSummary(c, t)}
                          </span>
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="today-amber-pill">
                          {shortBridgeDuration(c, noveltyDay, locale, t)}
                        </span>
                        <span className="text-[13px] text-fg-muted" aria-hidden>↓</span>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="today-sky-quiet-box" data-testid="today-sky-daily-quiet">
                  <p className="text-[13px] font-semibold text-fg">
                    {t("today.weather.dailyQuietTitle")}
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-fg-secondary">
                    {t("today.weather.dailyQuietBody")}
                  </p>
                </div>
              )}
            </div>
            {seasonalBridges.length > 0 ? (
              <div className="space-y-2 border-t border-border pt-3" data-testid="today-sky-season-group">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                    {t("today.weather.groupSeasonTitle")}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {t("today.weather.groupSeasonSub")}
                  </p>
                </div>
                {seasonalBridges.map((c) => {
                  const slug = bridgeChannelSlug(c.gates);
                  const targetId = bridgeChannelTestId(c.gates);
                  return (
                    <button
                      key={targetId}
                      type="button"
                      data-testid={`today-sky-highlight-${slug}`}
                      onClick={() => jumpToTodaySection(targetId)}
                      className="today-sky-row is-season focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <span className="flex min-w-0 flex-1 items-start gap-2.5">
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-fg-muted"
                          aria-hidden
                        />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-baseline gap-1.5 text-sm font-semibold text-fg">
                            <span>{displayChannelName(c.gates, c.name, locale)}</span>
                            <span className="text-xs font-medium text-fg-muted">({slug})</span>
                          </span>
                          <span className="mt-0.5 block text-xs leading-snug text-fg-secondary">
                            {shortBridgeSummary(c, t)}
                          </span>
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="today-neutral-pill">
                          {shortBridgeDuration(c, noveltyDay, locale, t)}
                        </span>
                        <span className="text-[13px] text-fg-muted" aria-hidden>↓</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          <div className="today-card-foot-bar">
            <span>{skyFootSunMoon || t("page.today.sunEarth")}</span>
            <Link
              href="/profile?layer=sky"
              className="inline-flex min-h-9 items-center gap-1 text-[13px] font-semibold text-growth underline underline-offset-4 hover:opacity-90"
              data-testid="today-open-chart-sky"
            >
              <span>{t("today.sky.openOnChart")}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </Link>
          </div>
        </article>
      ) : (
        <div
          id="today-sky-overview"
          data-testid="today-sky-overview"
          className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-[18px] border border-border bg-elevated p-4 sm:p-5 space-y-3"
        >
          {data?.indication ? (
            <TodaySkyAhead
              key={`sky-a-${todayResetSeq}`}
              mode="sky"
              indication={data.indication}
              chartId={youChart?.id ?? null}
              userId={user?.id ?? null}
              natalType={typeFromChart(youChartPayload)}
              definedCenters={((youChartPayload?.defined_centers as string[]) || [])}
              newlyDefinedCenters={newlyDefinedCenters}
              bridgedChannels={bridgedChannels}
              noveltyDay={noveltyDay}
            />
          ) : null}
          <p className="type-caption text-fg-secondary" data-testid="conditioning-caption">
            {t("today.conditioningCaptionFallback")}
          </p>
          <div>
            <Link
              href="/profile?layer=sky"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-growth underline underline-offset-4 hover:opacity-90"
              data-testid="today-open-chart-sky"
            >
              <span>{t("today.sky.openOnChart")}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </div>
        </div>
      )}

      {newlyDefinedCenters.length > 0 ? (
        <div
          id="today-newly-defined"
          className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] space-y-2.5"
        >
          <div className="px-0.5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
              {t("page.today.newlyDefined")}
            </h2>
            <p className="mt-0.5 text-xs text-fg-secondary">{t("page.today.newlyDefinedLead")}</p>
          </div>
          <div className="space-y-2.5">
            {newlyDefinedCenters.map((c) => {
              const questionKey = openCenterQuestionKey(c);
              return (
                <article key={c} className="today-center-card space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="today-center-pill">
                      <Hexagon className="h-3 w-3 shrink-0 opacity-80" aria-hidden />
                      {displayCenter(c, locale)}
                    </span>
                    <span className="text-xs font-semibold text-energy-ink">
                      {t("today.sky.tempBadge")}
                    </span>
                  </div>
                  {questionKey ? (
                    <p
                      className="display-serif text-[18px] leading-snug text-fg"
                      data-testid={`today-open-center-question-${c}`}
                    >
                      {t(questionKey)}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      <div
        id="today-bridged-channels"
        className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-[18px] border border-border bg-elevated p-4 sm:p-5"
      >
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-energy-ink">
          {t("page.today.bridgedChannels")}
        </h2>
        <p className="mb-3 text-xs text-fg-secondary">
          {bridgedChannels.length > 0 ? t("today.v2.detailsLead") : t("page.today.bridgesLead")}
        </p>
        <ul className="space-y-3">
          {bridgedChannels.length === 0 && (
            <li className="text-sm text-fg-secondary">{t("page.today.bridgesNone")}</li>
          )}
          {orderedBridgedChannels.map((c) => {
            const caption = bridgeWindowCaption(c, noveltyDay, t);
            const rowId = bridgeChannelTestId(c.gates);
            const isHighlighted = spotlightBridgeId === rowId;
            const seasonal = isSeasonalBridge(c);
            return (
              <li
                key={rowId}
                id={rowId}
                data-testid={rowId}
                data-highlighted={isHighlighted ? "true" : undefined}
                className={`today-bridge-card scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] space-y-1.5${
                  isHighlighted ? " is-highlighted" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-fg">
                    {displayChannelName(c.gates, c.name, locale)} ({loc === "nl" ? "Brug" : loc === "es" ? "Puente" : "Bridge"}{" "}
                    {bridgeChannelSlug(c.gates)})
                  </p>
                  <span className={seasonal ? "today-neutral-pill" : "today-amber-pill"}>
                    {seasonal ? t("today.weather.pillSeason") : t("today.weather.pillDaily")}
                  </span>
                </div>
                <p className="text-sm text-fg">{bridgeMeaningText(c, t)}</p>
                <p className="text-sm text-fg-secondary">{bridgeOwnershipText(c, t, locale)}</p>
                <p className="text-sm text-fg-secondary">
                  {bridgeWindowText(c, t, locale, noveltyYear)}
                </p>
                {caption ? (
                  <p className="type-caption text-fg-secondary">{caption}</p>
                ) : null}
                {bridgeUsesJoiningGate(c, joiningGateNumbers) ? (
                  <p className="text-sm text-fg" data-testid="today-bridge-joins-split">
                    {t("today.bridge.joinsSplit")}
                  </p>
                ) : null}
                <TodayBridgeEndsPanel channel={c} />
              </li>
            );
          })}
        </ul>
      </div>

      {bridgedChannels.length > 0 ? (
        <div className="rounded-[18px] border border-border bg-elevated p-4 sm:p-5 space-y-3">
          {data?.indication ? (
            <TodaySkyAhead
              key={`sky-b-${todayResetSeq}`}
              mode="sky"
              indication={data.indication}
              chartId={youChart?.id ?? null}
              userId={user?.id ?? null}
              natalType={typeFromChart(youChartPayload)}
              definedCenters={((youChartPayload?.defined_centers as string[]) || [])}
              newlyDefinedCenters={newlyDefinedCenters}
              bridgedChannels={bridgedChannels}
              noveltyDay={noveltyDay}
            />
          ) : null}
          <p className="type-caption text-fg-secondary" data-testid="conditioning-caption">
            {t("today.conditioningCaptionFallback")}
          </p>
        </div>
      ) : null}

      <div
        id="today-sun-earth"
        className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-[18px] border border-border bg-elevated p-4 sm:p-5"
      >
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-energy-ink">
          {t("page.today.sunEarth")}
        </h2>
        {sunEarth ? (
          <p className="text-base font-medium text-fg">
            {displayPlanet("Sun", locale)}{" "}
            {formatGateLine(
              (sunEarth.sun.gate as number | undefined) ?? String(sunEarth.sun.label ?? ""),
              sunEarth.sun.line as number | undefined,
              t
            )}{" "}
            · {displayPlanet("Earth", locale)}{" "}
            {formatGateLine(
              (sunEarth.earth.gate as number | undefined) ?? String(sunEarth.earth.label ?? ""),
              sunEarth.earth.line as number | undefined,
              t
            )}
          </p>
        ) : null}
        <p className="mt-1 text-xs text-fg-secondary">{t("page.today.sunEarthLead")}</p>
      </div>

      <div
        id="today-planetary-gates"
        className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]"
      >
        <button
          type="button"
          data-testid="today-planetary-gates-toggle"
          aria-expanded={planetsOpen}
          aria-controls={planetsOpen ? "today-planetary-gates-panel" : undefined}
          onClick={() => setPlanetsOpen((prev) => !prev)}
          className="today-accordion-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-fg">
              {t("page.today.planetaryGates")}
              {activations.length > 0 ? ` (${activations.length})` : ""}
            </span>
            <span className="block text-xs text-fg-secondary">
              {t("page.today.gatesLead")}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={`h-4 w-4 shrink-0 text-fg-muted transition-transform ${
              planetsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {planetsOpen ? (
          <div
            id="today-planetary-gates-panel"
            className="mt-2 rounded-[18px] border border-border bg-elevated p-4 sm:p-5 today-panel-enter"
            data-testid="today-planetary-gates-panel"
          >
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-fg-secondary">
                <tr>
                  <th className="pr-4 py-2">{t("page.today.gatesPlanet")}</th>
                  <th className="pr-4 py-2">{t("page.today.gatesGateLine")}</th>
                </tr>
              </thead>
              <tbody>
                {loading && activations.length === 0 && (
                  <tr>
                    <td colSpan={2} className="pr-4 py-6 text-sm text-fg">
                      {t("page.today.gatesLoading")}
                    </td>
                  </tr>
                )}
                {!loading && activations.length === 0 && !error && (
                  <tr>
                    <td colSpan={2} className="pr-4 py-6 text-sm text-fg">
                      {t("page.today.gatesEmpty")}
                    </td>
                  </tr>
                )}
                {activations.map((r) => (
                  <tr key={String(r.planet)} className="border-t border-border">
                    <td className="pr-4 py-1.5 text-fg">{formatPlanetLabel(String(r.planet), locale)}</td>
                    <td className="pr-4 py-1.5 text-energy-ink font-medium">
                      {formatGateLine(
                        (r.gate as number | undefined) ?? String(r.label ?? ""),
                        r.line as number | undefined,
                        t
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );

  const aheadTabContent = (
    <div className="today-panel-enter" data-testid="today-panel-ahead">
      {data?.indication ? (
        <TodaySkyAhead
          key={`ahead-${todayResetSeq}`}
          mode="ahead"
          indication={data.indication}
          chartId={youChart?.id ?? null}
          userId={user?.id ?? null}
          natalType={typeFromChart(youChartPayload)}
          definedCenters={((youChartPayload?.defined_centers as string[]) || [])}
          newlyDefinedCenters={newlyDefinedCenters}
          bridgedChannels={bridgedChannels}
          noveltyDay={noveltyDay || baselineDayKey}
        />
      ) : null}
    </div>
  );

  return (
    <>
      {/* Visually hidden so the page still has a heading without a gap above Move. */}
      <h1 className="sr-only">{t("page.today.h1")}</h1>
      <div className={`-mt-5 sm:-mt-3 mx-auto ${youChart ? "max-w-5xl" : "max-w-2xl"} space-y-5`}>
        {resolvingYou ? (
          <p className="type-meta">{t("page.today.lookingUp")}</p>
        ) : null}

        {!resolvingYou && !youChart && chartsLoadError && (
          <div
            className="rounded-2xl border border-energy bg-elevated px-5 py-6 text-center"
            data-testid="today-charts-load-error"
            role="alert"
          >
            <p className="text-base font-semibold text-fg">
              {loc === "nl"
                ? "We konden je chart nu niet laden"
                : loc === "es"
                  ? "No pudimos cargar tu carta en este momento"
                  : "We could not load your chart right now"}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">{chartsLoadError}</p>
            <button
              type="button"
              onClick={() => setChartsRetryNonce((n) => n + 1)}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-growth px-5 py-2.5 text-sm font-medium text-fg-inverse"
              data-testid="today-charts-load-retry"
            >
              {t("page.protocols.retry")}
            </button>
          </div>
        )}

        {!resolvingYou && !youChart && !chartsLoadError && (
          <div
            className="rounded-2xl border border-dashed border-border bg-elevated px-5 py-8 text-center"
            data-testid="today-empty-no-you"
          >
            <p className="text-base font-semibold text-fg">{t("page.today.emptyTitle")}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">
              {t("page.today.emptyBody")}
            </p>
            <Link
              href="/profile"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse"
              data-testid="today-empty-open-chart"
            >
              {t("page.today.openChart")}
            </Link>
          </div>
        )}

        {youChart ? (
          <TodayIndication
            indication={data?.indication}
            loading={loading && !data}
            error={error}
            bindingLoading={resolvingYou}
            userId={user?.id ?? null}
            chartId={youChart?.id ?? null}
            preferredTimezone={user?.preferred_timezone ?? null}
            createdAt={user?.created_at ?? null}
            natalType={typeFromChart(youChartPayload)}
            natalAuthority={authorityFromChart(youChartPayload)}
            natalStrategy={strategyFromChart(youChartPayload)}
            timeUnknown={youChart.time_unknown === true}
            protocolsUnlocked={biohackingUnlocked}
            inventoryStatus={inventoryStatus}
            inventoryCount={inventoryCount}
            onAddToKit={addToKit}
            onRetryInventory={retryInventory}
            onHowToRead={(stepId, returnFocus) =>
              howToRead?.open({ stepId, returnFocus })
            }
            bridgedChannels={bridgedChannels}
            noveltyDay={noveltyDay}
            baselineDayKey={baselineDayKey}
            newlyDefinedCenters={newlyDefinedCenters.length ? newlyDefinedCenters : undefined}
            dailyNewlyDefinedCenters={overlay?.daily_newly_defined_centers}
            transitGates={overlay?.transit_gates ?? null}
            sunGate={sunGate}
            moonGate={moonGate}
            onOpenSkyDetails={jumpToTodaySection}
            openWhySignal={openWhySignal}
            resetSeq={todayResetSeq}
            literacyCoach={
              <LiteracyCoach variant="today" onJump={jumpToTodaySection} />
            }
            tabsBar={tabsBar}
            activeTab={activeTab}
            skyTabContent={skyTabContent}
            aheadTabContent={aheadTabContent}
          />
        ) : null}
      </div>
    </>
  );
}
