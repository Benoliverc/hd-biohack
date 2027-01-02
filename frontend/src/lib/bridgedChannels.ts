import type { BridgedChannel, TransitPlanet } from "@/lib/api";
import { GATE_TO_CENTER } from "@/lib/bodygraphGeometryV2";
import { displayCenter, displayChannelName, displayPlanet, type DisplayLocale } from "@/lib/hdCore";
import type { MessageKey } from "@/lib/i18n/messages";

export const BRIDGE_MEANING_FALLBACK_KEY = "page.today.bridgeMeaningFallback" as const;

const CHANNEL_PAIRS = [
  [1, 8],
  [2, 14],
  [3, 60],
  [4, 63],
  [5, 15],
  [6, 59],
  [7, 31],
  [9, 52],
  [10, 20],
  [10, 34],
  [10, 57],
  [11, 56],
  [12, 22],
  [13, 33],
  [16, 48],
  [17, 62],
  [18, 58],
  [19, 49],
  [20, 34],
  [20, 57],
  [21, 45],
  [23, 43],
  [24, 61],
  [25, 51],
  [26, 44],
  [27, 50],
  [28, 38],
  [29, 46],
  [30, 41],
  [32, 54],
  [34, 57],
  [35, 36],
  [37, 40],
  [39, 55],
  [42, 53],
  [47, 64],
] as const;

export const BRIDGE_MEANING_KEYS: Record<string, MessageKey> = Object.fromEntries(
  CHANNEL_PAIRS.map(([a, b]) => {
    const slug = `${a}-${b}`;
    return [slug, `page.today.bridgeMeaning.${slug}` as MessageKey];
  })
) as Record<string, MessageKey>;

export function sortedGatePair(gates: number[] | undefined | null): number[] {
  return [...(gates || [])].map((g) => Number(g)).filter((g) => Number.isFinite(g)).sort((a, b) => a - b);
}

export function bridgeChannelSlug(gates: number[] | undefined | null): string {
  return sortedGatePair(gates).join("-");
}

export function bridgeChannelTestId(gates: number[] | undefined | null): string {
  return `today-bridged-channel-${bridgeChannelSlug(gates)}`;
}

export function bridgeMeaningKey(gates: number[] | undefined | null): MessageKey | null {
  const slug = bridgeChannelSlug(gates);
  return BRIDGE_MEANING_KEYS[slug] ?? null;
}

const LOCALE_TAGS: Record<DisplayLocale, string> = {
  en: "en-GB",
  nl: "nl",
  es: "es-ES",
};

export function parseIsoDate(iso: string | null | undefined): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map((n) => Number(n));
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function isoYear(iso: string): number {
  return Number(iso.slice(0, 4));
}

/** Whether to print a year on start/end, per the locked brief. */
export function bridgeDateYearFlags(
  start: string | null | undefined,
  end: string | null | undefined,
  noveltyYear: number
): { startYear: boolean; endYear: boolean } {
  const hasStart = Boolean(start && parseIsoDate(start));
  const hasEnd = Boolean(end && parseIsoDate(end));
  if (hasStart && hasEnd) {
    const sy = isoYear(start as string);
    const ey = isoYear(end as string);
    if (sy !== ey) return { startYear: true, endYear: true };
    if (sy === noveltyYear && ey === noveltyYear) return { startYear: false, endYear: true };
    return { startYear: true, endYear: true };
  }
  return {
    startYear: hasStart ? isoYear(start as string) !== noveltyYear : false,
    endYear: hasEnd, // lone end always includes the year
  };
}

export function formatBridgeDate(iso: string, locale: DisplayLocale, withYear: boolean): string {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale] || "en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(d);
}

export function skyDetailsSummaryKey(count: number): MessageKey {
  if (count <= 0) return "page.today.skyDetails";
  if (count === 1) return "page.today.skyDetailsBorrowedOne";
  return "page.today.skyDetailsBorrowedMany";
}

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function bridgeMeaningText(
  channel: Pick<BridgedChannel, "gates" | "name">,
  t: TFn,
  locale: DisplayLocale = "en",
): string {
  const key = bridgeMeaningKey(channel.gates);
  if (key) return t(key);
  const name = (channel.name || "").trim();
  const fallback = t(BRIDGE_MEANING_FALLBACK_KEY);
  return name ? `${displayChannelName(channel.gates, name, locale)}. ${fallback}` : fallback;
}

export function formatTransitPlanets(
  planets: TransitPlanet[] | undefined,
  locale: DisplayLocale = "en",
): string {
  const names = (planets || []).map((p) => p.name).filter(Boolean);
  // Unique, preserve order
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const n of names) {
    const label = displayPlanet(n, locale);
    if (seen.has(label)) continue;
    seen.add(label);
    unique.push(label);
  }
  return unique.join(", ");
}

export function bridgeOwnershipText(
  channel: BridgedChannel,
  t: TFn,
  locale: DisplayLocale = "en",
): string {
  if (channel.kind === "transit_transit") {
    return t("page.today.bridgeSkyHoldsBoth");
  }
  const natal = channel.natal_gates || [];
  const sky = channel.transit_gates || [];
  const n = natal[0];
  const m = sky[0];
  if (n == null || m == null) {
    // Don't invent an end. If kind is hanging but payload is incomplete, stay quiet.
    return t("page.today.bridgeSkyHoldsBoth");
  }
  const planet = formatTransitPlanets(channel.transit_planets, locale);
  return t("page.today.bridgeYouHold", { n, m, planet });
}

export function bridgeWindowText(
  channel: Pick<BridgedChannel, "window_start" | "window_end">,
  t: TFn,
  locale: DisplayLocale,
  noveltyYear: number
): string {
  const start = channel.window_start ?? null;
  const end = channel.window_end ?? null;
  const hasStart = Boolean(start && parseIsoDate(start));
  const hasEnd = Boolean(end && parseIsoDate(end));
  const flags = bridgeDateYearFlags(hasStart ? start : null, hasEnd ? end : null, noveltyYear);
  if (hasStart && hasEnd) {
    return t("page.today.bridgeOnSinceThrough", {
      start: formatBridgeDate(start as string, locale, flags.startYear),
      end: formatBridgeDate(end as string, locale, flags.endYear),
    });
  }
  if (!hasStart && hasEnd) {
    return t("page.today.bridgeOnLongStretchThrough", {
      end: formatBridgeDate(end as string, locale, flags.endYear),
    });
  }
  if (hasStart && !hasEnd) {
    return t("page.today.bridgeOnSinceNoEnd", {
      start: formatBridgeDate(start as string, locale, flags.startYear),
    });
  }
  return t("page.today.bridgeOnLongStretch");
}

export function bridgeWindowCaption(
  channel: Pick<BridgedChannel, "window_start" | "window_end">,
  noveltyDay: string | null | undefined,
  t: TFn
): string | null {
  if (!noveltyDay || !parseIsoDate(noveltyDay)) return null;
  if (channel.window_start === noveltyDay) return t("page.today.bridgeCompletesToday");
  if (channel.window_end === noveltyDay) return t("page.today.bridgeLastDay");
  return null;
}

/** Personal completion: you hold one gate, the sky brings the other, two centers. */
function isPersonalSkyCompletion(channel: BridgedChannel): boolean {
  if (channel.kind === "transit_transit") return false;
  if (channel.natal_gates?.[0] == null || channel.transit_gates?.[0] == null) return false;
  return (channel.centers?.length ?? 0) === 2;
}

/**
 * Lead personal channel for the sky-completes sentence.
 * Prefers the first eligible channel that completes on noveltyDay; otherwise payload order.
 * `more` is the rest of the eligible set.
 */
export function skyCompletesPick(
  channels: BridgedChannel[] | null | undefined,
  noveltyDay: string | null | undefined
): { lead: BridgedChannel; more: number } | null {
  const eligible = (channels || []).filter(isPersonalSkyCompletion);
  if (eligible.length === 0) return null;
  const completesToday =
    typeof noveltyDay === "string" && noveltyDay.length > 0
      ? eligible.find((channel) => channel.window_start === noveltyDay)
      : undefined;
  return { lead: completesToday ?? eligible[0], more: eligible.length - 1 };
}

/** Everyday center names for the sky-completes sentence only. */
function everydayCenter(key: string, locale: DisplayLocale = "en"): string {
  if (locale === "nl" || locale === "es") return displayCenter(key, locale);
  if (key === "G") return "Identity";
  if (key === "Heart") return "Heart";
  if (key === "Solar_Plexus") return "Solar Plexus";
  return key.replace(/_/g, " ");
}

export type BridgeEndsSide = "you" | "sky";

export type BridgeEndsTile = {
  side: BridgeEndsSide;
  gate: number;
  centerKey: string;
  tileCenter: string;
  sentenceCenter: string;
  planet: string | null;
};

export type BridgeEndsPanelModel = {
  skyHoldsBoth: boolean;
  left: BridgeEndsTile;
  right: BridgeEndsTile;
};

/** Tile label: Identity without the word center (or canonical Dutch/Spanish center name). */
export function bridgeTileCenterName(centerKey: string, locale: DisplayLocale = "en"): string {
  return everydayCenter(centerKey, locale);
}

/** Joins sentence: Identity is written Identity center (Dutch uses G-centrum, Spanish uses Centro G). */
export function bridgeSentenceCenterName(centerKey: string, locale: DisplayLocale = "en"): string {
  const name = everydayCenter(centerKey, locale);
  if (locale === "nl" || locale === "es") return name;
  return name === "Identity" ? "Identity center" : name;
}

function finiteGate(value: unknown): number | null {
  const gate = Number(value);
  return Number.isFinite(gate) ? gate : null;
}

function centerKeyForGate(gate: number | null): string | null {
  if (gate == null) return null;
  const key = GATE_TO_CENTER[gate];
  return key ? key : null;
}

function planetsForGate(
  channel: BridgedChannel,
  gate: number,
  locale: DisplayLocale = "en",
): string | null {
  const names = (channel.transit_planets || [])
    .filter((row) => finiteGate(row.gate) === gate)
    .map((row) => (row.name || "").trim())
    .filter(Boolean);
  if (names.length === 0) return null;
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const name of names) {
    const label = displayPlanet(name, locale);
    if (seen.has(label)) continue;
    seen.add(label);
    unique.push(label);
  }
  return unique.join(", ");
}

function tileForGate(
  channel: BridgedChannel,
  gate: number,
  side: BridgeEndsSide,
  locale: DisplayLocale = "en",
): BridgeEndsTile | null {
  const centerKey = centerKeyForGate(gate);
  if (!centerKey) return null;
  return {
    side,
    gate,
    centerKey,
    tileCenter: bridgeTileCenterName(centerKey, locale),
    sentenceCenter: bridgeSentenceCenterName(centerKey, locale),
    planet: side === "sky" ? planetsForGate(channel, gate, locale) : null,
  };
}

/**
 * Two ends for the Sky deep dive bridge panel.
 * Centers come from natal_gates and transit_gates via GATE_TO_CENTER,
 * not from the order of the centers array.
 * Missing gate or center: return null and leave the card unchanged.
 */
export function bridgeEndsPanel(
  channel: BridgedChannel,
  locale: DisplayLocale = "en",
): BridgeEndsPanelModel | null {
  if (channel.kind === "transit_transit") {
    const skyGates = (channel.transit_gates || [])
      .map((gate) => finiteGate(gate))
      .filter((gate): gate is number => gate != null);
    if (skyGates.length < 2) return null;
    const left = tileForGate(channel, skyGates[0], "sky", locale);
    const right = tileForGate(channel, skyGates[1], "sky", locale);
    if (!left || !right) return null;
    return { skyHoldsBoth: true, left, right };
  }

  const natal = finiteGate(channel.natal_gates?.[0]);
  const sky = finiteGate(channel.transit_gates?.[0]);
  if (natal == null || sky == null) return null;
  const left = tileForGate(channel, natal, "you", locale);
  const right = tileForGate(channel, sky, "sky", locale);
  if (!left || !right) return null;
  return { skyHoldsBoth: false, left, right };
}

export function bridgeEndsGateLine(
  tile: Pick<BridgeEndsTile, "gate" | "planet">,
  t: TFn,
): string {
  if (tile.planet) {
    return t("page.today.bridgeEndsGatePlanet", { m: tile.gate, planet: tile.planet });
  }
  return t("page.today.bridgeEndsGate", { n: tile.gate });
}

export function bridgeEndsJoinsLine(panel: BridgeEndsPanelModel, t: TFn): string {
  const vars = {
    a: panel.left.sentenceCenter,
    b: panel.right.sentenceCenter,
  };
  return panel.skyHoldsBoth
    ? t("page.today.bridgeJoinsSky", vars)
    : t("page.today.bridgeJoinsYour", vars);
}

/**
 * Today may say the bridge started today only when both dates are real
 * YYYY-MM-DD values and the window opened on this novelty day.
 */
export function bridgeStartedOnNoveltyDay(
  channel: Pick<BridgedChannel, "window_start">,
  noveltyDay: string | null | undefined
): boolean {
  if (!noveltyDay || !parseIsoDate(noveltyDay)) return false;
  const start = channel.window_start;
  if (!start || !parseIsoDate(start)) return false;
  return start === noveltyDay;
}

function planetPhrase(channel: BridgedChannel, locale: DisplayLocale = "en"): string {
  const planet = formatTransitPlanets(channel.transit_planets, locale);
  return planet ? ` (${planet})` : "";
}

function skySentenceVars(
  channel: BridgedChannel,
  locale: DisplayLocale = "en",
): Record<string, string | number> {
  const [a, b] = sortedGatePair(channel.gates);
  const pairKey = a != null && b != null ? `${a}-${b}` : "";
  return {
    m: channel.transit_gates?.[0] ?? "",
    n: channel.natal_gates?.[0] ?? "",
    planetPhrase: planetPhrase(channel, locale),
    a: a ?? "",
    b: b ?? "",
    name: displayChannelName(pairKey, channel.name, locale),
    centerA: everydayCenter(channel.centers?.[0] ?? "", locale),
    centerB: everydayCenter(channel.centers?.[1] ?? "", locale),
  };
}

export type SkyCompletesParts = {
  heading: string;
  caption: string;
  line: string;
  /** Text before `(Bridge a-b): name`. No markup. */
  lead: string;
  /** The span `(Bridge a-b): name` only. No markup. */
  emphasis: string;
  /** Comma and the joining clause after the short name. No markup. */
  trail: string;
  windowLine: string | null;
  /** Ongoing bridge whose window closes on the novelty day. Never set for a start-today block. */
  lastDay: string | null;
};

/**
 * Heading, not-always-on caption, body, and the truthful window line for Today.
 * Started-today wording is impossible unless `noveltyDay` is a known ISO date
 * equal to a known `window_start`.
 */
export function skyCompletesParts(
  channel: BridgedChannel,
  t: TFn,
  noveltyDay: string | null | undefined,
  locale: DisplayLocale,
  noveltyYear: number
): SkyCompletesParts {
  const startedToday = bridgeStartedOnNoveltyDay(channel, noveltyDay);
  const vars = skySentenceVars(channel, locale);
  const heading = t("today.skyCompletes.heading");
  const caption = t("today.skyCompletes.notAlwaysOn");
  const line = t(
    startedToday ? "today.skyCompletes.startedToday" : "today.skyCompletes.ongoing",
    vars
  );
  const bridgeWord = locale === "nl" ? "Brug" : locale === "es" ? "Puente" : "Bridge";
  const emphasisSpan = `(${bridgeWord} ${vars.a}-${vars.b}): ${vars.name}`;
  const altEmphasisSpan = `(Bridge ${vars.a}-${vars.b}): ${vars.name}`;
  const matchedSpan =
    line.indexOf(emphasisSpan) >= 0 ? emphasisSpan : altEmphasisSpan;
  const emphasisAt = line.indexOf(matchedSpan);
  const body = {
    heading,
    caption,
    line,
    lead: emphasisAt >= 0 ? line.slice(0, emphasisAt) : line,
    emphasis: emphasisAt >= 0 ? matchedSpan : "",
    trail: emphasisAt >= 0 ? line.slice(emphasisAt + matchedSpan.length) : "",
  };
  if (startedToday) {
    const end = channel.window_end ?? null;
    const endKnown = Boolean(end && parseIsoDate(end));
    if (endKnown && end === noveltyDay) {
      return { ...body, windowLine: t("today.skyCompletes.justForToday"), lastDay: null };
    }
    if (endKnown && end !== noveltyDay) {
      const flags = bridgeDateYearFlags(channel.window_start, end, noveltyYear);
      return {
        ...body,
        windowLine: t("today.skyCompletes.onThrough", {
          end: formatBridgeDate(end as string, locale, flags.endYear),
        }),
        lastDay: null,
      };
    }
    return { ...body, windowLine: null, lastDay: null };
  }
  const lastDay =
    noveltyDay && parseIsoDate(noveltyDay) && channel.window_end === noveltyDay
      ? t("page.today.bridgeLastDay")
      : null;
  return {
    ...body,
    windowLine: bridgeWindowText(channel, t, locale, noveltyYear),
    lastDay,
  };
}

/** Body line only. Callers must pass novelty day, locale, and novelty year. */
export function skyCompletesText(
  channel: BridgedChannel,
  t: TFn,
  noveltyDay: string | null | undefined,
  locale: DisplayLocale,
  noveltyYear: number
): string {
  return skyCompletesParts(channel, t, noveltyDay, locale, noveltyYear).line;
}

/**
 * Personal sky completions whose window opens on the novelty day, in payload order.
 * Same eligible set and order Completes uses, limited to a start on that day.
 * Does not assemble the Completes sentence.
 */
export function skyBridgeHighlightChannels(
  channels: BridgedChannel[] | null | undefined,
  noveltyDay: string | null | undefined
): BridgedChannel[] {
  return (channels || []).filter(
    (channel) => isPersonalSkyCompletion(channel) && bridgeStartedOnNoveltyDay(channel, noveltyDay)
  );
}

/**
 * Qualifier only when the window opens on the novelty day and closes that same day.
 * Same start-today and end-equals-novelty-day rule as today.skyCompletes.justForToday.
 */
export function skyBridgeHighlightJustForToday(
  channel: Pick<BridgedChannel, "window_start" | "window_end">,
  noveltyDay: string | null | undefined
): boolean {
  if (!bridgeStartedOnNoveltyDay(channel, noveltyDay)) return false;
  const end = channel.window_end ?? null;
  return Boolean(end && parseIsoDate(end) && end === noveltyDay);
}

/** Visible chip text. Gate pair matches bridgeChannelSlug. */
export function skyBridgeHighlightLabel(
  channel: Pick<BridgedChannel, "gates" | "name" | "window_start" | "window_end">,
  noveltyDay: string | null | undefined,
  t: TFn,
  locale: DisplayLocale = "en",
): string {
  const [a, b] = sortedGatePair(channel.gates);
  const pairKey = a != null && b != null ? `${a}-${b}` : "";
  const line = t("today.skyBridgeHighlight.line", {
    name: displayChannelName(pairKey, channel.name, locale),
    a: a ?? "",
    b: b ?? "",
  });
  if (!skyBridgeHighlightJustForToday(channel, noveltyDay)) return line;
  return `${line} ${t("today.skyBridgeHighlight.justForToday")}`;
}

/** Grouped chip heading. Existing phrase, shown uppercase by style. */
export function skyBridgeHighlightGroupedLabel(t: TFn): string {
  return t("today.skyBridgeHighlight.groupedLabel");
}

/**
 * Grouped chip body. Theme name only, plus a muted just-for-today suffix
 * when that window opens and closes on the novelty day.
 */
export function skyBridgeHighlightGroupedChip(
  channel: Pick<BridgedChannel, "name" | "window_start" | "window_end"> & { gates?: number[] },
  noveltyDay: string | null | undefined,
  t: TFn,
  locale: DisplayLocale = "en",
): { name: string; suffix: string | null } {
  const [a, b] = sortedGatePair(channel.gates);
  const pairKey = a != null && b != null ? `${a}-${b}` : "";
  return {
    name: displayChannelName(pairKey, channel.name, locale),
    suffix: skyBridgeHighlightJustForToday(channel, noveltyDay)
      ? `· ${t("today.skyBridgeHighlight.groupedJustForToday")}`
      : null,
  };
}
