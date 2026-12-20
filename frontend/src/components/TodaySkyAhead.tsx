"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  type BridgedChannel,
  type TodayIndicationPayload,
  type UpcomingSkyPayload,
  type VsYesterdayDelta,
} from "@/lib/api";
import { energySpaceAsideLine } from "@/lib/energySpaceRotation";
import { useI18n, type MessageKey } from "@/lib/i18n";
import {
  alsoTodayLines,
  changeLineLead,
  localizeCueBody,
  localizeMove,
  localizeTomorrow,
  termSecondCaption,
} from "@/lib/todayCopy";
import { skyCompletesParts, skyCompletesPick } from "@/lib/bridgedChannels";
import { buildUpcomingRows, weekdayOf, type UpcomingChangeKind } from "@/lib/upcomingSky";
import {
  changeLineIsSkyChange,
  formatVsYesterdayValue,
  vsYesterdayHasSkyChange,
} from "@/lib/vsYesterdayDisplay";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

function vsPillLabel(d: VsYesterdayDelta, t: TFn): string {
  if (d.field === "moon" && d.from === "same conditioning") {
    return t("today.vs.sameConditioning");
  }
  const from = formatVsYesterdayValue(d.field, d.from);
  const to = formatVsYesterdayValue(d.field, d.to);
  const vars = { from, to };
  if (d.field === "moon") return t("vs.moon", vars);
  if (d.field === "sun") return t("vs.sun", vars);
  if (d.field === "earth") return t("vs.earth", vars);
  if (d.field === "hanging_pressure") return t("vs.hanging", vars);
  if (d.field === "bridge") return t("vs.bridge", vars);
  if (d.field === "newly_defined") return t("vs.centers", vars);
  if (d.field === "energy") return t("vs.energy", vars);
  if (d.field === "space") return t("vs.space", vars);
  return `${from} → ${to}`;
}

function upcomingLeadSentence(
  kind: UpcomingChangeKind,
  weekday: string,
  t: TFn,
  gate?: number | null,
): string {
  if (kind === "sun_theme_turns") return t("today.upcoming.sunThemeTurns", { weekday });
  if (kind === "bridge_on") return t("today.upcoming.bridgeOn", { weekday });
  if (kind === "bridge_clears") return t("today.upcoming.bridgeClears", { weekday });
  const vars: Record<string, string | number> = { weekday };
  if (gate != null) vars.gate = gate;
  return t("today.upcoming.moonLeaves", vars);
}

const SKY_CONTRAST_KINDS = new Set([
  "tempCenter",
  "centerLit",
  "hangingCompleted",
  "typeQuietSky",
  "typeDefaultSpace",
  "mildOverlay",
]);

type Props = {
  indication: TodayIndicationPayload;
  chartId?: number | null;
  userId?: number | null;
  natalType?: string | null;
  definedCenters?: string[] | null;
  newlyDefinedCenters?: string[] | null;
  bridgedChannels?: BridgedChannel[];
  noveltyDay?: string | null;
};

export default function TodaySkyAhead({
  indication,
  chartId = null,
  userId = null,
  natalType = null,
  definedCenters = [],
  newlyDefinedCenters = [],
  bridgedChannels = [],
  noveltyDay = null,
}: Props) {
  const { t, locale } = useI18n();
  const [upcomingOpen, setUpcomingOpen] = useState(false);
  const [upcomingStatus, setUpcomingStatus] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [upcomingPayload, setUpcomingPayload] = useState<UpcomingSkyPayload | null>(null);
  const upcomingReq = useRef(0);

  const loadUpcoming = useCallback(async () => {
    const req = ++upcomingReq.current;
    setUpcomingStatus("loading");
    try {
      const res = await api.transitsUpcoming(chartId ?? undefined, {
        userId: userId ?? undefined,
      });
      if (req !== upcomingReq.current) return;
      setUpcomingPayload(res);
      setUpcomingStatus("ready");
    } catch {
      if (req !== upcomingReq.current) return;
      setUpcomingStatus("error");
    }
  }, [chartId, userId]);

  const toggleUpcoming = useCallback(() => {
    setUpcomingOpen((open) => !open);
  }, []);

  useEffect(() => {
    if (upcomingOpen && upcomingStatus === "idle") {
      void loadUpcoming();
    }
  }, [upcomingOpen, upcomingStatus, loadUpcoming]);

  useEffect(() => {
    upcomingReq.current += 1;
    setUpcomingPayload(null);
    setUpcomingStatus("idle");
    setUpcomingOpen(false);
  }, [chartId, userId]);

  const upcomingRows = useMemo(() => {
    if (!upcomingPayload?.days?.length) return [];
    return buildUpcomingRows(upcomingPayload.days, (iso) => weekdayOf(iso, locale));
  }, [upcomingPayload, locale]);

  const daily = indication.daily_signal;
  const vs = indication.vs_yesterday || [];
  const moveText = localizeMove(indication, t);
  const changeLine = changeLineLead(indication, t);
  const changeTerms = changeLine?.namesGateAndLine ? "" : termSecondCaption(daily, t);
  const cueBody = localizeCueBody(daily, t);
  const tomorrowText = localizeTomorrow(indication, t);
  const noveltyYear =
    noveltyDay && /^\d{4}-/.test(noveltyDay)
      ? Number(noveltyDay.slice(0, 4))
      : new Date().getFullYear();
  const skyPick = skyCompletesPick(bridgedChannels, noveltyDay);
  const skyParts = skyPick
    ? skyCompletesParts(skyPick.lead, t, noveltyDay, locale, noveltyYear)
    : null;
  const alsoLines = alsoTodayLines(indication, t, {
    hasCompletes: skyPick != null,
    bridgedChannels,
    noveltyDay,
    completesLeadGate: skyPick?.lead.transit_gates?.[0] ?? null,
  });
  const visibleSkyLines = [skyParts?.line, ...alsoLines].filter(
    (line): line is string => typeof line === "string" && line.trim().length > 0
  );
  const energy = indication.energy_level as 1 | 2 | 3 | 4 | 5;
  const space = indication.preferred_space;
  const energySpaceHighlight = indication.energy_space_slot !== "quiet";
  const skyWeatherChanged =
    vsYesterdayHasSkyChange(vs) ||
    (changeLine != null && !changeLine.quiet && changeLineIsSkyChange(changeLine.source));
  const hasEnergySpaceValues = energy != null && Boolean(space);
  const asideMeaning = energySpaceAsideLine({
    t,
    energy,
    space,
    energyLabel: indication.energy_label,
    spaceLabel: indication.preferred_space_label,
    natalType,
    hasNatal: indication.has_natal,
    noveltyDay,
    chipsShown: Boolean(energySpaceHighlight || (hasEnergySpaceValues && skyWeatherChanged)),
    definedCenters,
    newlyDefinedCenters,
    bridgedChannels,
    driverParts: indication.driver_parts,
    moveHeadline: moveText,
    visibleSkyLines,
  });
  const skyContrastText =
    SKY_CONTRAST_KINDS.has(asideMeaning.kind) &&
    asideMeaning.text.trim() &&
    asideMeaning.text.trim() !== moveText.trim()
      ? asideMeaning.text
      : "";

  const showChange = Boolean(moveText && changeLine);
  const showCue = Boolean(cueBody);
  const showContrast = Boolean(skyContrastText);
  const showAlso = alsoLines.length > 0;
  const showComing = Boolean(tomorrowText);
  const showVs = vs.length > 0;

  return (
    <div
      id="today-sky-block"
      className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]"
      data-testid="today-sky-block"
    >
      <h2 className="mb-2 text-sm uppercase tracking-wide text-energy-ink">
        {t("page.today.skyAhead")}
      </h2>

      {showChange || showCue ? (
        <div
          className="min-h-[1.625rem]"
          data-testid="today-change-line"
          data-change-source={changeLine?.source || "reserved"}
        >
          {showChange && changeLine ? (
            <>
              <p className={changeLine.quiet ? "type-meta text-fg" : "type-body text-fg"}>
                {changeLine.text}
              </p>
              {changeTerms ? (
                <p className="mt-0.5 type-caption text-fg" data-testid="today-change-line-terms">
                  {changeTerms}
                </p>
              ) : null}
            </>
          ) : null}
          {showCue ? (
            <div
              id="today-new-signal"
              className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]"
              data-testid="daily-signal"
            >
              <p className="text-sm text-fg" data-testid="daily-signal-body">
                {cueBody}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {showContrast ? (
        <p className="mt-2 text-sm text-fg-secondary" data-testid="today-sky-contrast">
          {skyContrastText}
        </p>
      ) : null}

      {showAlso ? (
        <div
          className="mt-3 border-t border-border pt-3"
          data-testid="sky-story"
          aria-labelledby="today-also-today"
        >
          <p
            id="today-also-today"
            className="mb-1 text-xs font-semibold tracking-wide text-fg-muted"
            data-testid="today-also-today"
          >
            {t("today.alsoToday")}
          </p>
          <div className="space-y-1.5">
            {alsoLines.map((line, i) => (
              <p
                key={`${i}-${line.slice(0, 24)}`}
                className="text-sm text-fg"
                data-testid="sky-story-line"
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      ) : null}

      {showComing ? (
        <div className="mt-3 border-t border-border pt-3">
          <p
            id="today-coming-up"
            className="mb-1 text-xs font-semibold tracking-wide text-fg-muted"
            data-testid="today-coming-up"
          >
            {t("today.comingUp")}
          </p>
          <p className="type-caption text-fg" data-testid="sky-story-tomorrow">
            {tomorrowText}
          </p>
        </div>
      ) : null}

      <div className={showComing ? "mt-1 border-t border-border pt-3" : "mt-3 border-t border-border pt-3"}>
        <button
          type="button"
          aria-expanded={upcomingOpen}
          onClick={toggleUpcoming}
          className="inline-flex min-h-9 items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold tracking-wide text-fg-muted transition hover:text-fg"
          data-testid="today-upcoming-toggle"
        >
          <span
            aria-hidden
            className={`inline-block text-fg-muted transition-transform ${upcomingOpen ? "rotate-90" : ""}`}
          >
            ▸
          </span>
          <span>{t("today.upcoming.toggle")}</span>
        </button>
        {upcomingOpen ? (
          <div className="mt-2 space-y-1.5" data-testid="today-upcoming">
            {upcomingStatus === "loading" || upcomingStatus === "idle" ? (
              <p className="text-xs text-fg-muted" data-testid="today-upcoming-loading">
                {t("today.upcoming.loading")}
              </p>
            ) : upcomingStatus === "error" ? (
              <div data-testid="today-upcoming-error">
                <p className="text-xs text-fg-muted">{t("today.upcoming.error")}</p>
                <button
                  type="button"
                  onClick={() => void loadUpcoming()}
                  className="mt-1 inline-flex min-h-9 items-center text-xs text-fg underline-offset-2 hover:underline"
                  data-testid="today-upcoming-retry"
                >
                  {t("today.upcoming.retry")}
                </button>
              </div>
            ) : upcomingRows.length === 0 ? (
              <p className="text-xs text-fg-muted">{t("today.upcoming.empty")}</p>
            ) : (
              upcomingRows.map((row) =>
                row.type === "hold" ? (
                  <p
                    key={`hold-${row.throughDay}`}
                    className="text-sm leading-relaxed text-fg-secondary"
                    data-testid="today-upcoming-row"
                  >
                    {t("today.upcoming.sunThemeHoldsThrough", { weekday: row.weekday })}
                  </p>
                ) : (
                  <div
                    key={row.day}
                    className="space-y-0.5"
                    data-testid="today-upcoming-row"
                  >
                    {row.leads.map((lead, i) => {
                      const sentence = upcomingLeadSentence(
                        lead.kind,
                        lead.weekday,
                        t,
                        lead.gate,
                      );
                      const leadNamesGate =
                        lead.gate != null && sentence.includes(String(lead.gate));
                      const showOfficialLabel = Boolean(lead.label) && !leadNamesGate;
                      return (
                        <div key={`${row.day}-${lead.kind}-${i}`}>
                          <p className="text-sm leading-relaxed text-fg-secondary">
                            {sentence}
                          </p>
                          {showOfficialLabel ? (
                            <p className="text-xs text-fg-muted">{lead.label}</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )
              )
            )}
          </div>
        ) : null}
      </div>

      {showVs ? (
        <details
          id="today-vs-yesterday"
          className="disclosure mt-3 group border-t border-border pt-3"
          data-testid="vs-yesterday"
        >
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold tracking-wide text-fg-muted transition hover:text-fg marker:content-none [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden
              data-disclosure-chevron
              className="inline-block text-fg-muted transition-transform group-open:rotate-90"
            >
              ▸
            </span>
            <span>{t("today.vsYesterday")}</span>
          </summary>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="list"
            aria-label={t("today.vsYesterday")}
          >
            {vs.map((d) => (
              <span
                key={`${d.field}-${d.from}-${d.to}`}
                role="listitem"
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-sunken px-3 py-1.5 text-xs text-fg-secondary"
                data-testid={`vs-${d.field}`}
              >
                {vsPillLabel(d, t)}
              </span>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
