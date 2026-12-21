"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { Hexagon } from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, type BridgedChannel, type SavedChartRow, type TransitResponse } from "@/lib/api";
import {
  bridgeChannelSlug,
  bridgeChannelTestId,
  bridgeMeaningText,
  bridgeOwnershipText,
  bridgeWindowCaption,
  bridgeWindowText,
  skyDetailsSummaryKey,
} from "@/lib/bridgedChannels";
import {
  useApp,
  type NatalChartSummary,
} from "@/lib/store";
import { displayCenter, formatGateLine } from "@/lib/hdCopy";
import { joiningGates } from "@/lib/bodygraphGeometryV2";
import { bridgeUsesJoiningGate, openCenterQuestionKey } from "@/lib/openCenterQuestions";
import { formatResetsIn } from "@/lib/timezone";
import TodayIndication from "@/components/TodayIndication";
import TodaySkyAhead from "@/components/TodaySkyAhead";
import TodayBridgeEndsPanel from "@/components/TodayBridgeEndsPanel";
import LiteracyCoach from "@/components/LiteracyCoach";
import { useLiteracyHowToReadOptional } from "@/components/LiteracyHowToReadContext";
import { youChipLabel } from "@/lib/youChipLabel";
import { authorityFromChart, strategyFromChart, typeFromChart } from "@/lib/share/graphFromChart";
import { formatPlanetLabel } from "@/lib/vsYesterdayDisplay";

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

const TODAY_SKY_DETAILS_OPEN_KEY_PREFIX = "hd-biohack:today-sky-details-open:";
const SKY_DETAILS_JUMP_IDS = new Set([
  "today-sky-details",
  "today-sun-earth",
  "today-bridged-channels",
  "today-newly-defined",
  "today-planetary-gates",
  "today-also-today",
  "today-sky-block",
  "today-coming-up",
  "today-change-line",
  "today-new-signal",
  "today-vs-yesterday",
]);
const WHY_THIS_JUMP_IDS = new Set([
  "today-sky-completes",
  "today-in-your-chart",
]);

function skyDetailsOpenKey(userId: number): string {
  return `${TODAY_SKY_DETAILS_OPEN_KEY_PREFIX}${userId}`;
}

function readSkyDetailsOpen(userId: number): boolean {
  try {
    return window.localStorage.getItem(skyDetailsOpenKey(userId)) === "1";
  } catch {
    return false;
  }
}

function writeSkyDetailsOpen(userId: number, open: boolean): void {
  try {
    window.localStorage.setItem(skyDetailsOpenKey(userId), open ? "1" : "0");
  } catch {
    /* ignore quota / private mode */
  }
}

function scrollToTodaySection(targetId: string): void {
  const el = document.getElementById(targetId);
  if (!el) return;
  const url = `${window.location.pathname}${window.location.search}#${targetId}`;
  window.history.replaceState(window.history.state, "", url);
  el.scrollIntoView({ behavior: "auto", block: "start" });
}

/** Row id from bridgeChannelTestId: today-bridged-channel-{a}-{b}. */
function isBridgedChannelRowTarget(targetId: string): boolean {
  return /^today-bridged-channel-\d+(?:-\d+)+$/.test(targetId);
}

export default function TransitsPage() {
  const { t, locale } = useI18n();
  const { user, natalChartId, natalBindingLoading, setNatalChart, previewAsFree, biohackingUnlocked } = useApp();
  const howToRead = useLiteracyHowToReadOptional();
  const [youChart, setYouChart] = useState<NatalChartSummary | null>(null);
  /** Full natal chart_json for share card BodyGraph (no PII on the image). */
  const [youChartPayload, setYouChartPayload] = useState<Record<string, unknown> | null>(null);
  const [youReady, setYouReady] = useState(false);
  const [data, setData] = useState<TransitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [inventoryCount, setInventoryCount] = useState(0);
  const [inventoryStatus, setInventoryStatus] = useState<"unknown" | "ready" | "error">("unknown");
  const todayReq = useRef(0);
  const inventoryStatusRef = useRef(inventoryStatus);
  inventoryStatusRef.current = inventoryStatus;
  const skyDetailsRef = useRef<HTMLDetailsElement>(null);
  const [skyDetailsOpen, setSkyDetailsOpen] = useState(false);

  useEffect(() => {
    if (user?.id == null) {
      setSkyDetailsOpen(false);
      return;
    }
    setSkyDetailsOpen(readSkyDetailsOpen(user.id));
  }, [user?.id]);

  const persistSkyDetailsOpen = useCallback(
    (open: boolean) => {
      setSkyDetailsOpen(open);
      if (user?.id != null) writeSkyDetailsOpen(user.id, open);
    },
    [user?.id]
  );

  const jumpToTodaySection = useCallback(
    (targetId: string) => {
      if (WHY_THIS_JUMP_IDS.has(targetId)) {
        const why = document.querySelector('[data-testid="main-action-why-details"]');
        if (why instanceof HTMLDetailsElement) why.open = true;
        requestAnimationFrame(() => {
          scrollToTodaySection(targetId);
        });
        return;
      }
      if (SKY_DETAILS_JUMP_IDS.has(targetId) || isBridgedChannelRowTarget(targetId)) {
        if (skyDetailsRef.current && !skyDetailsRef.current.open) {
          skyDetailsRef.current.open = true;
        }
        persistSkyDetailsOpen(true);
        requestAnimationFrame(() => {
          if (document.getElementById(targetId)) {
            scrollToTodaySection(targetId);
            return;
          }
          if (isBridgedChannelRowTarget(targetId)) {
            scrollToTodaySection("today-bridged-channels");
          }
        });
        return;
      }
      scrollToTodaySection(targetId);
    },
    [persistSkyDetailsOpen]
  );

  // Resolve You natal independently of friend sticky; never pass a friend id to the API.
  useEffect(() => {
    if (!user) {
      setYouChart(null);
      setYouChartPayload(null);
      setYouReady(false);
      return;
    }
    if (natalBindingLoading) {
      // Keep a resolved You chart; don't start a second "looking up" cycle.
      if (!youChart) setYouReady(false);
      return;
    }
    let cancelled = false;
    if (!youChart) setYouReady(false);
    api
      .charts(user.id)
      .then((rows) => {
        if (cancelled) return;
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
      .catch(() => {
        if (!cancelled) {
          setYouChart(null);
          setYouChartPayload(null);
          setYouReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, natalBindingLoading, natalChartId, setNatalChart]);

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
      });
      const invPromise =
        user?.id != null ? api.inventory(user.id) : Promise.resolve([]);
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
    [youChart, user?.id, previewAsFree]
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
  const bridgedChannels: BridgedChannel[] = overlay?.bridged_channels ?? [];
  const joiningGateNumbers = useMemo(() => {
    const definedCenters = (youChartPayload?.defined_centers as string[]) || [];
    const channels =
      (youChartPayload?.channels as Array<{ gates?: number[]; name?: string; centers?: string[] }>) || [];
    const activated = (youChartPayload?.activated_gates as number[]) || [];
    return new Set(joiningGates(definedCenters, channels, activated).map((join) => join.gate));
  }, [youChartPayload]);
  const newlyDefinedCenters = (overlay?.newly_defined_centers as string[]) || [];
  const noveltyDay = overlay?.novelty_day ?? null;
  const noveltyYear = noveltyDay && /^\d{4}-/.test(noveltyDay)
    ? Number(noveltyDay.slice(0, 4))
    : new Date().getFullYear();
  const skyDetailsLabel = t(skyDetailsSummaryKey(bridgedChannels.length), {
    n: bridgedChannels.length,
  });
  const asOfLabel = formatResetsIn(new Date(), user?.preferred_timezone, t);
  const resolvingYou = natalBindingLoading || !youReady;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {/* Modest H1 for a11y; visual weight lives on You + Move */}
          <h1 className="text-sm font-semibold uppercase tracking-wide text-fg-secondary">
            {t("page.today.h1")}
          </h1>
          {resolvingYou ? (
            <p className="mt-1 type-meta">{t("page.today.lookingUp")}</p>
          ) : youChart ? (
            <span
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1 text-xs font-medium text-fg"
              title={t("page.today.alwaysUsesChart")}
              data-testid="today-you-chip"
            >
              {youChipLabel(youChart)}
            </span>
          ) : (
            <p className="mt-1 type-meta">
              {t("page.today.savePrompt")}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
          {asOfLabel ? (
            <p className="type-caption text-fg-secondary">{asOfLabel}</p>
          ) : null}
          {youChart ? (
            <button
              type="button"
              data-testid="today-title-how-to-read"
              className="text-xs text-fg underline underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
              onClick={(e) => howToRead?.open({ returnFocus: e.currentTarget })}
            >
              {t("nav.howToRead")}
            </button>
          ) : null}
        </div>
      </div>

      {!resolvingYou && !youChart && (
        <div
          className="rounded-2xl border border-dashed border-border bg-elevated/60 px-5 py-8 text-center"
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

      {error && youChart ? <p className="text-sm text-danger">{error}</p> : null}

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
          newlyDefinedCenters={((overlay?.newly_defined_centers as string[]) || [])}
          sunGate={sunGate}
          moonGate={moonGate}
          onOpenSkyDetails={jumpToTodaySection}
          literacyCoach={
            <LiteracyCoach variant="today" onJump={jumpToTodaySection} />
          }
        />
      ) : null}

      {youChart ? (
        <details
          ref={skyDetailsRef}
          id="today-sky-details"
          className="disclosure group scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] border-t border-border pt-4"
          data-testid="today-sky-details"
          open={skyDetailsOpen}
          onToggle={(e) => {
            const next = e.currentTarget.open;
            if (next !== skyDetailsOpen) persistSkyDetailsOpen(next);
          }}
        >
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-semibold text-fg transition hover:text-fg marker:content-none [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden
              data-disclosure-chevron
              className={`inline-block text-fg-muted transition-transform ${skyDetailsOpen ? "rotate-90" : ""}`}
            >
              ▸
            </span>
            <span>{skyDetailsLabel}</span>
          </summary>

          <div className="mt-4 space-y-4">
            <p className="type-caption text-fg-secondary" data-testid="conditioning-caption">
              {t("today.conditioningCaptionFallback")}
            </p>
            {data?.indication ? (
              <div className="rounded-2xl border border-border bg-elevated p-5">
                <TodaySkyAhead
                  indication={data.indication}
                  chartId={youChart?.id ?? null}
                  userId={user?.id ?? null}
                  natalType={typeFromChart(youChartPayload)}
                  definedCenters={((youChartPayload?.defined_centers as string[]) || [])}
                  newlyDefinedCenters={newlyDefinedCenters}
                  bridgedChannels={bridgedChannels}
                  noveltyDay={noveltyDay}
                />
              </div>
            ) : null}
            <div
              id="today-sun-earth"
              className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated p-5"
            >
              <h2 className="mb-1 text-sm uppercase tracking-wide text-energy-ink">
                {t("page.today.sunEarth")}
              </h2>
              <p className="mb-2 text-xs text-fg-secondary">{t("page.today.sunEarthLead")}</p>
              {sunEarth ? (
                <p className="text-lg text-fg">
                  Sun{" "}
                  {formatGateLine(
                    (sunEarth.sun.gate as number | undefined) ?? String(sunEarth.sun.label ?? ""),
                    sunEarth.sun.line as number | undefined,
                    t
                  )}{" "}
                  · Earth{" "}
                  {formatGateLine(
                    (sunEarth.earth.gate as number | undefined) ?? String(sunEarth.earth.label ?? ""),
                    sunEarth.earth.line as number | undefined,
                    t
                  )}
                </p>
              ) : null}
            </div>

            <div
              id="today-bridged-channels"
              className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated p-5"
            >
              <h2 className="mb-2 text-sm uppercase tracking-wide text-energy-ink">{t("page.today.bridgedChannels")}</h2>
              <p className="mb-2 text-xs text-fg-secondary">{t("page.today.bridgesLead")}</p>
              <ul className="space-y-3">
                {bridgedChannels.length === 0 && (
                  <li className="text-sm text-fg">{t("page.today.bridgesNone")}</li>
                )}
                {bridgedChannels.map((c) => {
                  const caption = bridgeWindowCaption(c, noveltyDay, t);
                  return (
                    <li
                      key={bridgeChannelTestId(c.gates)}
                      id={bridgeChannelTestId(c.gates)}
                      data-testid={bridgeChannelTestId(c.gates)}
                      className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] space-y-1 rounded-xl border border-border px-3 py-3"
                    >
                      <p className="font-semibold text-fg">{c.name} (Bridge {bridgeChannelSlug(c.gates)})</p>
                      <p className="text-sm text-fg">{bridgeMeaningText(c, t)}</p>
                      <p className="text-sm text-fg-secondary">{bridgeOwnershipText(c, t)}</p>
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
            <div
              id="today-newly-defined"
              className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated p-5"
            >
              <h2 className="mb-2 text-sm uppercase tracking-wide text-energy-ink">
                {t("page.today.newlyDefined")}
              </h2>
              <p className="mb-2 text-xs text-fg-secondary">{t("page.today.newlyDefinedLead")}</p>
              <div className="flex flex-col gap-2">
                {newlyDefinedCenters.length === 0 && (
                  <span className="text-sm text-fg">{t("page.today.newlyDefinedNone")}</span>
                )}
                {newlyDefinedCenters.map((c) => {
                  const questionKey = openCenterQuestionKey(c);
                  return (
                    <div key={c} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-energy/30 bg-energy/15 px-3 py-1.5 text-xs font-medium text-energy-ink">
                        <Hexagon className="h-3 w-3 shrink-0 opacity-80" aria-hidden />
                        {displayCenter(c)}
                      </span>
                      {questionKey ? (
                        <span className="text-sm text-fg" data-testid={`today-open-center-question-${c}`}>
                          {t(questionKey)}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              id="today-planetary-gates"
              className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated p-5"
            >
              <h2 className="mb-1 text-sm uppercase tracking-wide text-energy-ink">
                {t("page.today.planetaryGates")}
              </h2>
              <p className="mb-2 text-xs text-fg-secondary">{t("page.today.gatesLead")}</p>
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-fg-muted">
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
                      <td className="pr-4 py-1.5 text-fg">{formatPlanetLabel(String(r.planet))}</td>
                      <td className="pr-4 py-1.5 text-energy-ink">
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
          </div>
        </details>
      ) : null}
    </div>
  );
}
