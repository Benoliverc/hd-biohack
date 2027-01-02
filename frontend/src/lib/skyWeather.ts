import type { BridgedChannel } from "@/lib/api";

export const FAST_TRANSIT_PLANETS = new Set<string>([
  "Sun",
  "Earth",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
]);

export const MOTOR_CENTERS = new Set<string>([
  "Sacral",
  "Heart",
  "Solar_Plexus",
  "Root",
]);

export type FeaturedTodayBridge =
  | { kind: "daily"; channel: BridgedChannel }
  | { kind: "season_only"; channels: BridgedChannel[]; lead: BridgedChannel };

export type TodayBackTitleMode = "extra" | "protect" | "theme" | "steady";

function windowEndKey(channel: BridgedChannel): string {
  return typeof channel.window_end === "string" && channel.window_end.length > 0
    ? channel.window_end
    : "9999-12-31";
}

function compareByEndThenSlug(a: BridgedChannel, b: BridgedChannel): number {
  const diff = windowEndKey(a).localeCompare(windowEndKey(b));
  if (diff !== 0) return diff;
  return (a.gates || []).join("-").localeCompare((b.gates || []).join("-"));
}

export const DAILY_BRIDGE_MAX_DAYS = 21;

function parseIsoUtcMs(iso: string | null | undefined): number | null {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function windowSpanDays(channel: BridgedChannel): number | null {
  const start = parseIsoUtcMs(channel.window_start);
  const end = parseIsoUtcMs(channel.window_end);
  if (start === null || end === null || end < start) return null;
  return Math.round((end - start) / 86_400_000) + 1;
}

export function isSeasonalBridge(channel: BridgedChannel): boolean {
  if (channel.pace === "season") return true;
  const span = windowSpanDays(channel);
  if (span !== null && span > DAILY_BRIDGE_MAX_DAYS) return true;
  if (channel.pace === "daily") return false;
  const planets = channel.transit_planets || [];
  if (planets.length === 0) return false;
  return planets.every((p) => !FAST_TRANSIT_PLANETS.has(p.name));
}

export function partitionBridgedChannels(
  channels: BridgedChannel[] | null | undefined,
  noveltyDay: string | null | undefined,
): { daily: BridgedChannel[]; seasonal: BridgedChannel[] } {
  const daily: BridgedChannel[] = [];
  const seasonal: BridgedChannel[] = [];
  for (const ch of channels || []) {
    if (isSeasonalBridge(ch)) {
      seasonal.push(ch);
    } else {
      daily.push(ch);
    }
  }
  const day = typeof noveltyDay === "string" && noveltyDay.length > 0 ? noveltyDay : null;
  daily.sort((a, b) => {
    const aStartsToday = day !== null && a.window_start === day ? 0 : 1;
    const bStartsToday = day !== null && b.window_start === day ? 0 : 1;
    if (aStartsToday !== bStartsToday) return aStartsToday - bStartsToday;
    return compareByEndThenSlug(a, b);
  });
  seasonal.sort(compareByEndThenSlug);
  return { daily, seasonal };
}

function touchesCenters(channel: BridgedChannel, targets: Set<string>): boolean {
  return (channel.centers || []).some((c) => targets.has(c));
}

const CHARGED_PRIMARY_CENTERS = new Set<string>(["Sacral", "Heart"]);
const ROOT_ONLY = new Set<string>(["Root"]);

export function pickFeaturedTodayBridge(
  channels: BridgedChannel[] | null | undefined,
  noveltyDay: string | null | undefined,
  energyLevel: number | null | undefined,
): FeaturedTodayBridge | null {
  const { daily, seasonal } = partitionBridgedChannels(channels, noveltyDay);
  if (daily.length > 0) {
    let chosen: BridgedChannel = daily[0];
    if (energyLevel != null && energyLevel >= 4) {
      chosen =
        daily.find((c) => touchesCenters(c, CHARGED_PRIMARY_CENTERS)) ??
        daily.find((c) => touchesCenters(c, MOTOR_CENTERS)) ??
        daily[0];
    } else if (energyLevel != null && energyLevel <= 1) {
      chosen = daily.find((c) => touchesCenters(c, ROOT_ONLY)) ?? daily[0];
    }
    return { kind: "daily", channel: chosen };
  }
  if (seasonal.length > 0) {
    return { kind: "season_only", channels: seasonal, lead: seasonal[0] };
  }
  return null;
}

export function todayBackTitleMode(
  energyLevel: number | null | undefined,
  featured: FeaturedTodayBridge | null,
): TodayBackTitleMode {
  if (energyLevel != null && energyLevel >= 4) return "extra";
  if (energyLevel != null && energyLevel <= 2) return "protect";
  if (featured?.kind === "daily") return "theme";
  return "steady";
}
