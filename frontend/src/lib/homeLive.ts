/**
 * Logged-in Home live card helpers.
 * Reads existing chart, Today, Protocols, and Soul payloads. No new endpoints.
 */

import type { SavedChartRow, TodayIndicationPayload, TransitResponse } from "@/lib/api";
import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";
import { variableArrowsFromChart, type VariableArrows } from "@/lib/chartVariables";
import { snapshotStrategyCopy } from "@/lib/essays/snapshotShortCopy";
import { displayAuthorityShort, displayChannelName, type DisplayLocale } from "@/lib/hdCore";
import type { Locale } from "@/lib/i18n/types";
import { profilePresentation } from "@/lib/profilePresentation";
import { graphFromChart } from "@/lib/share/graphFromChart";
import {
  pickSoulOpenPerson,
  readSoulLastPersonId,
  type SoulPersonOption,
} from "@/lib/soulLastSelected";
import { quietTypeProfile } from "@/lib/soulPairNames";
import { localizeMove, localizeTomorrow } from "@/lib/todayCopy";
import { moonMoveCopy } from "@/lib/todayMoonMoveCopy";
import { moonMoveTypeLine } from "@/lib/todayMoonMoveTypeCopy";
import { humanGateCue, tomorrowForecast } from "@/lib/todayV2Helpers";
import type { MessageKey } from "@/lib/i18n";
import { localizeProtocolText } from "@/lib/protocolNl";
import {
  doneMapForProtocolRows,
  type DayCompletions,
} from "@/lib/protocolCompletions";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function firstSentence(text: string): string {
  const raw = String(text || "").trim();
  if (!raw) return "";
  const match = raw.match(/^[\s\S]*?[.!?](?=\s|$)/);
  return (match ? match[0] : raw).trim();
}

export function strategyFromChartRow(row: SavedChartRow | null | undefined): string {
  if (!row) return "";
  const top = String(row.strategy || "").trim();
  if (top) return top;
  const nested = row.chart && typeof row.chart === "object" ? row.chart.strategy : "";
  return String(nested || "").trim();
}

export function howYouDecideLine(
  row: SavedChartRow | null | undefined,
  locale: Locale,
): string | null {
  const strategy = strategyFromChartRow(row);
  if (!strategy) return null;
  const copy = snapshotStrategyCopy(strategy, locale);
  if (!copy) return null;
  const sentence = firstSentence(copy);
  return sentence || null;
}

export function isSelfChartRow(row: SavedChartRow): boolean {
  return row.slot_kind !== "friend";
}

export function pickYouChartRow(
  rows: SavedChartRow[],
  natalId: number | null,
): SavedChartRow | null {
  if (natalId != null) {
    const bound = rows.find((row) => row.id === natalId && isSelfChartRow(row));
    if (bound) return bound;
  }
  return rows.find((row) => row.slot_kind === "self") ?? rows.find(isSelfChartRow) ?? null;
}

export function soulPersonOptions(
  rows: SavedChartRow[],
  meId: number | null,
): SavedChartRow[] {
  if (meId == null) return rows.filter((row) => row.slot_kind === "friend");
  const others = rows.filter((row) => row.id !== meId);
  const friends = others.filter((row) => row.slot_kind === "friend");
  return friends.length ? friends : others;
}

export function pickHomeSoulPerson(
  rows: SavedChartRow[],
  meId: number | null,
  userId: number | null,
): SavedChartRow | null {
  const options = soulPersonOptions(rows, meId);
  if (!options.length) return null;
  const rememberedId = userId != null ? readSoulLastPersonId(userId) : null;
  const picked = pickSoulOpenPerson({
    options: options as SoulPersonOption[],
    meId,
    previousId: null,
    rememberedId,
  });
  return options.find((row) => row.id === picked) ?? null;
}

export function moveHeadline(
  indication: TodayIndicationPayload | null | undefined,
  t: TFn,
): string | null {
  if (!indication) return null;
  const text = localizeMove(indication, t).trim();
  return text || null;
}

export function authorityShort(authority: string, locale: DisplayLocale = "en"): string {
  return displayAuthorityShort(authority, locale);
}

export function profileLine(profile: string, locale: DisplayLocale = "en"): string {
  const raw = String(profile || "").trim();
  if (!raw) return "";
  return profilePresentation(raw, "", locale).value;
}

export function channelChipLabel(
  channel: {
    gates?: number[];
    name?: string;
  },
  locale: DisplayLocale = "en",
): string | null {
  const gates = (channel.gates || [])
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  if (gates.length < 2) return null;
  const key = `${gates[0]}-${gates[1]}`;
  const fallbackName = String(channel.name || CHANNEL_NAMES[key] || "").trim();
  const name = displayChannelName(key, fallbackName, locale);
  return name ? `${key}: ${name}` : key;
}

export type HomeTodaySummary = {
  headline: string;
  personalCue: string | null;
  moonGate: number | null;
  bridgeCount: number;
  moveDone: boolean;
  tomorrowLine: string | null;
};

export type HomeSoulSummary = {
  personName: string;
  isPartner: boolean;
  youTypeProfile: string;
  personTypeProfile: string;
  signatureTitle: string;
  signatureChip?: string;
  signatureCue?: string;
};

function extractMoonGate(transit: Record<string, unknown> | null | undefined): number | null {
  if (!transit || typeof transit !== "object") return null;
  const activations = (transit as { activations?: unknown }).activations;
  if (!Array.isArray(activations)) return null;
  for (const row of activations) {
    if (!row || typeof row !== "object") continue;
    const rec = row as { planet?: unknown; gate?: unknown };
    if (String(rec.planet || "").toLowerCase() === "moon") {
      const g = Number(rec.gate);
      if (Number.isInteger(g) && g >= 1 && g <= 64) return g;
    }
  }
  return null;
}

export function todaySummaryFromResponse(args: {
  response: TransitResponse | null | undefined;
  completions: DayCompletions;
  natalType: string | null;
  locale: DisplayLocale;
  t: TFn;
}): HomeTodaySummary | null {
  const indication = args.response?.indication;
  if (!indication || !indication.has_natal) return null;

  const moonGate = extractMoonGate(args.response?.transit ?? null);
  const bridgeCount = args.response?.overlay?.bridged_channels?.length ?? 0;
  const moonMove = moonMoveCopy(moonGate, args.locale);
  const headline = (moonMove?.headline || moveHeadline(indication, args.t) || "").trim();
  if (!headline) return null;

  const typeLine = (moonMoveTypeLine(moonGate, args.locale, args.natalType) || "").trim();
  const fallbackCue = (humanGateCue(moonGate, args.t) || moonMove?.support || "").trim();
  const personalCue =
    typeLine && typeLine !== headline
      ? typeLine
      : fallbackCue && fallbackCue !== headline
        ? fallbackCue
        : null;

  const moveId = indication.move_item_id || "today-move";
  const moveDone = Boolean(args.completions[moveId]?.done);
  const forecast = tomorrowForecast(indication, null, args.t, args.locale);
  const tomorrowLine = (forecast?.headline || localizeTomorrow(indication, args.t) || "").trim() || null;

  return {
    headline,
    personalCue,
    moonGate,
    bridgeCount,
    moveDone,
    tomorrowLine,
  };
}

export type HomeChartDetails = {
  type: string;
  profile: string;
  authority: string;
  strategy: string;
  channels: string[];
  graph: ReturnType<typeof graphFromChart>;
  variableArrows: VariableArrows;
  hasAnyArrow: boolean;
  shortTypeProfile: string;
};

export function chartDetailsFromRow(
  row: SavedChartRow | null | undefined,
  locale: DisplayLocale = "en",
): HomeChartDetails | null {
  if (!row) return null;
  const chart = row.chart && typeof row.chart === "object" ? row.chart : null;
  const type = String(row.type || chart?.type || "").trim();
  const profile = String(row.profile || chart?.profile || "").trim();
  const authority = String(row.authority || chart?.authority || "").trim();
  const strategy = strategyFromChartRow(row);
  if (!type || !profile || !chart) return null;
  const graph = graphFromChart(chart);
  const channels = (graph.channels || [])
    .map((channel) => channelChipLabel(channel, locale))
    .filter((label): label is string => Boolean(label));
  const variableArrows = variableArrowsFromChart(chart as Record<string, unknown>);
  const hasAnyArrow = Boolean(
    variableArrows.digestion ||
      variableArrows.environment ||
      variableArrows.perspective ||
      variableArrows.motivation,
  );
  return {
    type,
    profile: profileLine(profile, locale),
    authority: authorityShort(authority, locale),
    strategy,
    channels,
    graph,
    variableArrows,
    hasAnyArrow,
    shortTypeProfile: quietPairLabel(type, profile, locale),
  };
}

export function quietPairLabel(
  type: string | null | undefined,
  profile: string | null | undefined,
  locale: DisplayLocale = "en",
): string {
  const shortProfile = String(profile || "").trim().split(":")[0]?.trim() || "";
  return quietTypeProfile(type, shortProfile, locale) || "";
}

type PlanItem = {
  item?: string;
};

export type HomeStackRow = {
  id: "morning" | "midday" | "evening";
  slotLabel: string;
  routine: string;
  done: boolean;
};

export function protocolStackRows(args: {
  protocol: Record<string, unknown> | null | undefined;
  completions: DayCompletions;
  locale: string;
  slotLabel: (slot: "morning" | "midday" | "evening") => string;
}): HomeStackRow[] {
  const daily = (args.protocol?.daily_plan as Record<string, unknown>) || null;
  if (!daily) return [];
  const rows: Array<HomeStackRow & { altLabels: string[] }> = [];
  for (const slot of ["morning", "midday", "evening"] as const) {
    const row = ((daily[slot] as PlanItem[]) || [])[0];
    if (!row) continue;
    const bare = String(row.item || "")
      .replace(/\s*\(consider adding\)\s*$/i, "")
      .trim();
    const routine = localizeProtocolText(args.locale, bare);
    if (!routine) continue;
    const slotLabel = args.slotLabel(slot);
    const enSlot = slot === "morning" ? "Morning" : slot === "midday" ? "Midday" : "Evening";
    const nlSlot = slot === "morning" ? "Ochtend" : slot === "midday" ? "Middag" : "Avond";
    const esSlot = slot === "morning" ? "Mañana" : slot === "midday" ? "Mediodía" : "Noche";
    rows.push({
      id: slot,
      slotLabel,
      routine,
      done: false,
      altLabels: [
        `${enSlot}: ${localizeProtocolText("en", bare)}`,
        `${nlSlot}: ${localizeProtocolText("nl", bare)}`,
        `${esSlot}: ${localizeProtocolText("es", bare)}`,
      ],
    });
  }
  const doneMap = doneMapForProtocolRows(
    args.completions,
    rows.map((row) => ({
      id: row.id,
      label: `${row.slotLabel}: ${row.routine}`,
      altLabels: row.altLabels,
    })),
  );
  return rows.map((row) => ({
    id: row.id,
    slotLabel: row.slotLabel,
    routine: row.routine,
    done: Boolean(doneMap[row.id]),
  }));
}

export function joinSlotNames(names: string[], locale: string): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (locale === "nl") {
    if (names.length === 2) return `${names[0]}- en ${names[1].toLowerCase()}`;
    return `${names[0]}-, ${names[1].toLowerCase()}- en ${names[2].toLowerCase()}`;
  }
  if (locale === "es") {
    if (names.length === 2) return `${names[0]} y ${names[1].toLowerCase()}`;
    return `${names[0]}, ${names[1].toLowerCase()} y ${names[2].toLowerCase()}`;
  }
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]}, ${names[1]} & ${names[2]}`;
}

export function formatHomeDate(
  locale: DisplayLocale,
  timeZone: string,
  now = new Date(),
  baselineDayKey?: string,
): string {
  const tag = locale === "nl" ? "nl-NL" : locale === "es" ? "es-ES" : "en-GB";
  if (baselineDayKey && /^\d{4}-\d{2}-\d{2}$/.test(baselineDayKey)) {
    const [y, m, d] = baselineDayKey.split("-").map(Number);
    if (y && m && d) {
      return new Intl.DateTimeFormat(tag, {
        timeZone: "UTC",
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date(Date.UTC(y, m - 1, d, 12, 0, 0)));
    }
  }
  try {
    return new Intl.DateTimeFormat(tag, {
      timeZone,
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat(tag, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now);
  }
}
