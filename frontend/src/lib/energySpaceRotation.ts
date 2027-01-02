import type { BridgedChannel } from "@/lib/api";
import { skyCompletesPick, sortedGatePair } from "@/lib/bridgedChannels";
import { CENTER_ORDER, displayCenter, displayType, type DisplayLocale } from "@/lib/hdCore";
import {
  localizeEnergyLabel,
  localizeSpaceLabel,
  weatherMeaningLine,
} from "@/lib/i18n/localizeEnums";
import type { MessageKey } from "@/lib/i18n/messages";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

export type EnergySpaceAsideKind =
  | "standing"
  | "same"
  | "tempCenter"
  | "centerLit"
  | "hangingCompleted"
  | "typeQuietSky"
  | "typeDefaultSpace"
  | "mildOverlay"
  | "alt";

export type EnergySpaceAsideResult = {
  key: string;
  params: Record<string, string | number>;
  text: string;
  /** Even includes a missing or unparseable novelty day, which does not rotate. */
  parity: "even" | "odd";
  kind: EnergySpaceAsideKind;
};

export type EnergySpaceAsideInput = {
  t: TFn;
  locale?: DisplayLocale;
  energy?: number | null;
  space?: string | null;
  energyLabel?: string | null;
  spaceLabel?: string | null;
  natalType?: string | null;
  hasNatal: boolean;
  noveltyDay?: string | null;
  /** True when the Energy and Space chips are shown. */
  chipsShown: boolean;
  definedCenters?: readonly string[] | null;
  newlyDefinedCenters?: readonly string[] | null;
  bridgedChannels?: readonly BridgedChannel[] | null;
  driverParts?: readonly { key?: string | null }[] | null;
  /** Today's Move headline. A contrast equal to this is skipped. */
  moveHeadline?: string | null;
  /**
   * Already-visible Also today lines and the sky-completes line.
   * The hanging sentence is skipped when it equals one of these.
   */
  visibleSkyLines?: readonly string[] | null;
};

const QUIET_SKY_DRIVERS = ["today.driver.typeQuietSky", "today.driver.projectorAlone"] as const;

const TYPE_DEFAULT_DRIVERS = [
  "today.driver.manifestorAlone",
  "today.driver.typeDefaultFocus",
  "today.driver.reflectorOut",
  "today.driver.defaultFocus",
] as const;

const MILD_OVERLAY_DRIVERS = ["today.driver.mildOverlay", "today.driver.noSpike"] as const;

/**
 * Drivers that already chose today's energy or space from the overlay.
 * A type-default sentence must not restate the band when one of these won.
 */
const OVERLAY_WON_DRIVERS = [
  "today.driver.multipleMotorsRoot",
  "today.driver.tempSacralRoot",
  "today.driver.tempSpRoot",
  "today.driver.tempSacralBorrowed",
  "today.driver.tempHeartBorrowed",
  "today.driver.motorBridges",
  "today.driver.rootWithoutSacral",
  "today.driver.mindOnlyNewly",
  "today.driver.skyMotorsNoNatal",
  "today.driver.skyOnlyNoNatal",
  "today.driver.gCenterNature",
  "today.driver.headAjnaFocus",
  "today.driver.spBorrowedAlone",
  "today.driver.spDefinedPeople",
  "today.driver.rootNoSacralNature",
  "today.driver.sacralOut",
  "today.driver.throatPeople",
] as const;

/**
 * UTC day count of an ISO calendar date. The clock is noveltyDay, not the wall clock.
 * Missing or impossible dates return null so the caller does not rotate.
 */
export function noveltyDayOrdinal(noveltyDay: string | null | undefined): number | null {
  if (!noveltyDay || !/^\d{4}-\d{2}-\d{2}$/.test(noveltyDay)) return null;
  const year = Number(noveltyDay.slice(0, 4));
  const month = Number(noveltyDay.slice(5, 7));
  const day = Number(noveltyDay.slice(8, 10));
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utc = Date.UTC(year, month - 1, day);
  const parsed = new Date(utc);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return Math.floor(utc / 86400000);
}

function cleanCenters(list: readonly string[] | null | undefined): string[] {
  const out: string[] = [];
  for (const item of list || []) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (trimmed) out.push(trimmed);
  }
  return out;
}

function firstInCenterOrder(candidates: readonly string[]): string | null {
  const have = new Set(candidates);
  for (const key of CENTER_ORDER) {
    if (have.has(key)) return key;
  }
  return null;
}

/** Everyday center names localized by active display locale. */
function everydayCenter(key: string, locale: DisplayLocale = "en"): string {
  return displayCenter(key, locale);
}

/** Personal hanging bridge: not transit-transit, both gates present, two centers. Missing kind counts as hanging. */
function isPersonalHanging(channel: BridgedChannel): boolean {
  if (channel.kind === "transit_transit") return false;
  if (channel.natal_gates?.[0] == null || channel.transit_gates?.[0] == null) return false;
  return (channel.centers?.length ?? 0) === 2;
}

function gatePair(channel: BridgedChannel): [number, number] | null {
  const sorted = sortedGatePair(channel.gates);
  if (sorted.length >= 2 && sorted[0] != null && sorted[1] != null) {
    return [sorted[0], sorted[1]];
  }
  const natal = Number(channel.natal_gates?.[0]);
  const transit = Number(channel.transit_gates?.[0]);
  if (!Number.isFinite(natal) || !Number.isFinite(transit)) return null;
  const pair = [natal, transit].sort((a, b) => a - b);
  return [pair[0], pair[1]];
}

function driverKeySet(parts: EnergySpaceAsideInput["driverParts"]): Set<string> {
  const keys = new Set<string>();
  for (const part of parts || []) {
    const key = part?.key?.trim();
    if (key) keys.add(key);
  }
  return keys;
}

function hasAny(keys: Set<string>, candidates: readonly string[]): boolean {
  return candidates.some((key) => keys.has(key));
}

function overlayAlreadyWon(keys: Set<string>): boolean {
  return OVERLAY_WON_DRIVERS.some((driver) => keys.has(driver));
}

/**
 * Visible Move aside sentence. Even novelty days keep the standing line, or
 * today.weatherSame when the chips are already hidden. Odd novelty days use the
 * first eligible natal-versus-today contrast, then today.weatherAlt.
 * Same inputs return the same key, params, and text.
 */
export function energySpaceAsideLine(input: EnergySpaceAsideInput): EnergySpaceAsideResult {
  const {
    t,
    locale = "en",
    energy,
    space,
    energyLabel,
    spaceLabel,
    natalType,
    hasNatal,
    noveltyDay,
    chipsShown,
    definedCenters,
    newlyDefinedCenters,
    bridgedChannels,
    driverParts,
    moveHeadline,
    visibleSkyLines,
  } = input;

  const standingText = weatherMeaningLine(t, energy, space, natalType);
  const standing: EnergySpaceAsideResult = {
    key: "weatherMeaningLine",
    params: {
      energy: energy ?? "",
      space: space ?? "",
      natalType: natalType ?? "",
    },
    text: standingText,
    parity: "even",
    kind: "standing",
  };
  const same: EnergySpaceAsideResult = {
    key: "today.weatherSame",
    params: {},
    text: t("today.weatherSame"),
    parity: "even",
    kind: "same",
  };
  const evenLane = chipsShown ? standing : same;

  const ordinal = noveltyDayOrdinal(noveltyDay);
  if (ordinal == null || ordinal % 2 === 0) return evenLane;

  const energyText = localizeEnergyLabel(t, energy, energyLabel);
  const spaceText = localizeSpaceLabel(t, space, spaceLabel);
  const altParams = { energy: energyText, space: spaceText };
  const alt: EnergySpaceAsideResult = {
    key: "today.weatherAlt",
    params: altParams,
    text: t("today.weatherAlt", altParams),
    parity: "odd",
    kind: "alt",
  };

  const move = (moveHeadline || "").trim();
  const skyLines = (visibleSkyLines || []).map((line) => line.trim()).filter(Boolean);

  function accept(
    key: MessageKey,
    params: Record<string, string | number>,
    kind: EnergySpaceAsideKind,
    blockOnSky: boolean
  ): EnergySpaceAsideResult | null {
    const text = t(key, params).trim();
    if (!text) return null;
    if (move && text === move) return null;
    if (blockOnSky && skyLines.some((line) => line === text)) return null;
    return { key, params, text, parity: "odd", kind };
  }

  if (!hasNatal) return alt;

  const natal = new Set(cleanCenters(definedCenters));
  const temporary = firstInCenterOrder(
    cleanCenters(newlyDefinedCenters).filter((center) => !natal.has(center))
  );
  if (temporary) {
    const hit = accept(
      "today.weatherContrast.tempCenter",
      { center: everydayCenter(temporary, locale) },
      "tempCenter",
      false
    );
    if (hit) return hit;
  }

  const litCandidates: string[] = [];
  for (const channel of bridgedChannels || []) {
    if (!isPersonalHanging(channel)) continue;
    for (const center of cleanCenters(channel.centers)) {
      if (natal.has(center)) litCandidates.push(center);
    }
  }
  const lit = firstInCenterOrder(litCandidates);
  if (lit) {
    const hit = accept(
      "today.weatherContrast.centerLit",
      { center: everydayCenter(lit, locale) },
      "centerLit",
      false
    );
    if (hit) return hit;
  }

  const channels = bridgedChannels ? [...bridgedChannels] : [];
  const hangingLead = skyCompletesPick(channels, noveltyDay)?.lead;
  if (hangingLead && isPersonalHanging(hangingLead)) {
    const gate = Number(hangingLead.natal_gates?.[0]);
    const pair = gatePair(hangingLead);
    if (Number.isFinite(gate) && pair) {
      const hit = accept(
        "today.weatherContrast.hangingCompleted",
        { gate, a: pair[0], b: pair[1] },
        "hangingCompleted",
        true
      );
      if (hit) return hit;
    }
  }

  const drivers = driverKeySet(driverParts);
  const typeName = (natalType || "").trim();
  const localizedType = typeName ? displayType(typeName, locale) : "";
  if (localizedType && hasAny(drivers, QUIET_SKY_DRIVERS)) {
    const hit = accept(
      "today.weatherContrast.typeQuietSky",
      { type: localizedType, energy: energyText },
      "typeQuietSky",
      false
    );
    if (hit) return hit;
  }
  if (localizedType && hasAny(drivers, TYPE_DEFAULT_DRIVERS) && !overlayAlreadyWon(drivers)) {
    const hit = accept(
      "today.weatherContrast.typeDefaultSpace",
      { type: localizedType, space: spaceText },
      "typeDefaultSpace",
      false
    );
    if (hit) return hit;
  }
  if (hasAny(drivers, MILD_OVERLAY_DRIVERS)) {
    const hit = accept(
      "today.weatherContrast.mildOverlay",
      { energy: energyText },
      "mildOverlay",
      false
    );
    if (hit) return hit;
  }

  return alt;
}
