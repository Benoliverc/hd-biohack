import type { BridgedChannel, CopyPart, DailySignal, TodayIndicationPayload } from "@/lib/api";
import { sortedGatePair } from "@/lib/bridgedChannels";
import {
  displayCenter,
  displayChannelName,
  displayPlanet,
  displayStrategy,
  displayType,
  type DisplayLocale,
  type LiteracyStepI18n,
} from "@/lib/hdCore";
import { catalogs, type MessageKey } from "@/lib/i18n/messages";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function isMessageKey(key: string | null | undefined): key is MessageKey {
  return Boolean(key && Object.prototype.hasOwnProperty.call(catalogs.en, key));
}

export function resolveCopy(t: TFn, part?: CopyPart | null, fallback = ""): string {
  if (!part?.key) return fallback;
  if (!isMessageKey(part.key)) return fallback;
  return t(part.key, part.params);
}

export function resolveKey(
  t: TFn,
  key: string | null | undefined,
  params?: Record<string, string | number>,
  fallback = ""
): string {
  if (!isMessageKey(key)) return fallback;
  return t(key, params);
}

function resolveBattery(t: TFn, params?: Record<string, string | number>): Record<string, string | number> {
  const next: Record<string, string | number> = { ...(params || {}) };
  const batteryKey = next.battery_key;
  if (typeof batteryKey === "string" && isMessageKey(batteryKey)) {
    next.battery = t(batteryKey);
    delete next.battery_key;
  }
  return next;
}

function formatSunMoon(t: TFn, params?: Record<string, string | number>): string {
  const p = params || {};
  const parts: string[] = [];
  const sunPlanet = t("today.planet.Sun");
  const moonPlanet = t("today.planet.Moon");
  if (p.sun_gate != null && p.sun_gate !== "") {
    parts.push(p.sun_line != null && p.sun_line !== "" ? `${sunPlanet} ${p.sun_gate}.${p.sun_line}` : `${sunPlanet} ${p.sun_gate}`);
  }
  if (p.moon_gate != null && p.moon_gate !== "") {
    parts.push(p.moon_line != null && p.moon_line !== "" ? `${moonPlanet} ${p.moon_gate}.${p.moon_line}` : `${moonPlanet} ${p.moon_gate}`);
  }
  return parts.join(" / ");
}

/** Stored move text can still contain an em dash or en dash. */
function scrubStoredDashes(text: string): string {
  return String(text || "")
    .replace(/(\d)\s*[—–]\s*(\d)/g, "$1-$2")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function localizeMove(indication: TodayIndicationPayload, t: TFn): string {
  const key = indication.main_action_key;
  // Cached protocol text is not a catalog sentence. Keep the API wording, but
  // do not show an em dash or en dash from an older stored line.
  if (key === "today.move.steady.cached") return scrubStoredDashes(indication.main_action_text);
  return resolveKey(t, key, indication.main_action_params, indication.main_action_text);
}

/** Collapse "acceleration.. Notice" / ". ." produced when a perioded {battery} is re-terminated. */
export function collapseDuplicateSentencePunctuation(text: string): string {
  return String(text || "")
    .replace(/[.]{2,}/g, ".")
    .replace(/([.!?])\s+[.]/g, "$1 ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function localizePartParams(
  part: CopyPart,
  t: TFn,
  locale: DisplayLocale,
): Record<string, string | number> {
  const base =
    part.key === "today.why.noticeSunMoon"
      ? { ...part.params, sunMoon: formatSunMoon(t, part.params) }
      : resolveBattery(t, part.params);
  if (locale === "nl" || locale === "es") {
    const isEs = locale === "es";
    if (isEs && typeof base.type === "string" && base.type.trim()) {
      base.type = displayType(base.type, "es");
    }
    if (typeof base.strategy === "string" && base.strategy.trim()) {
      base.strategy = displayStrategy(base.strategy, locale);
    }
    if (part.key === "today.why.sunTheme") {
      if (base.gate != null && base.line != null) {
        base.label = isEs
          ? `Puerta ${base.gate} · línea ${base.line}`
          : `Poort ${base.gate} · lijn ${base.line}`;
      } else if (base.gate != null) {
        base.label = isEs ? `Puerta ${base.gate}` : `Poort ${base.gate}`;
      } else if (typeof base.label === "string") {
        base.label = isEs
          ? base.label
              .replace(/^today's Sun$/i, "el Sol de hoy")
              .replace(/\bGate\b/g, "Puerta")
              .replace(/\bline\b/g, "línea")
          : base.label
              .replace(/^today's Sun$/i, "de Zon van vandaag")
              .replace(/\bGate\b/g, "Poort")
              .replace(/\bline\b/g, "lijn");
      }
    }
    if (part.key === "today.why.bridgeActive" && typeof base.name === "string") {
      const gates = Array.isArray(part.params?.gates)
        ? (part.params?.gates as number[])
        : String(base.gates || "");
      base.name =
        base.name.toLowerCase() === "a bridge"
          ? isEs
            ? "un puente"
            : "een brug"
          : displayChannelName(gates, base.name, locale);
    }
    if (part.key === "today.driver.sun" && base.label != null) {
      base.label = isEs
        ? String(base.label).replace(/\bGate\b/g, "Puerta").replace(/\bline\b/g, "línea")
        : String(base.label).replace(/\bGate\b/g, "Poort").replace(/\bline\b/g, "lijn");
    }
    if (typeof base.centers === "string" && base.centers.trim()) {
      base.centers = base.centers
        .split(",")
        .map((c) => displayCenter(c.trim(), locale))
        .filter(Boolean)
        .join(", ");
    }
    if (typeof base.center === "string" && base.center.trim()) {
      base.center = displayCenter(base.center.trim(), locale);
    }
  }
  return base;
}

export function localizeWhy(
  indication: TodayIndicationPayload,
  t: TFn,
  locale: DisplayLocale = "en",
): string {
  const parts = indication.main_action_why_parts;
  if (!parts?.length) {
    return collapseDuplicateSentencePunctuation(indication.main_action_why || "");
  }
  const sentences = parts
    .map((part) => {
      if (!isMessageKey(part.key)) return "";
      return t(part.key, localizePartParams(part, t, locale));
    })
    .filter(Boolean);
  const joined = sentences.length ? sentences.join(" ") : indication.main_action_why;
  return collapseDuplicateSentencePunctuation(joined || "");
}

const WHY_PLAIN_VARIANTS = new Set([
  "Generator",
  "Generator.emotional",
  "Generator.otherAuth",
  "ManifestingGenerator",
  "ManifestingGenerator.emotional",
  "ManifestingGenerator.otherAuth",
  "Manifestor",
  "Projector",
  "Reflector",
  "generic",
]);

const WHY_PLAIN_KNOWN_TYPES = new Set([
  "Generator",
  "Manifesting Generator",
  "Manifestor",
  "Projector",
  "Reflector",
]);

const WHY_PLAIN_SKY_KEYS: Record<string, MessageKey> = {
  "today.why.noticeSunMoon": "today.whyPlain.sky.colour",
  "today.why.sunTheme": "today.whyPlain.sky.colour",
  "today.why.tempEnergy": "today.whyPlain.sky.tempEnergy",
  "today.why.bridgeActive": "today.whyPlain.sky.bridgeActive",
  "today.why.decideWithAuthority": "today.whyPlain.sky.decideWithAuthority",
};

export type WhyPlainLayers = {
  lead: string;
  sky: string;
  extras: string[];
  strategyLine: string;
  chartLines: string[];
};

function localizeWhyPart(part: CopyPart, t: TFn, locale: DisplayLocale): string {
  if (!isMessageKey(part.key)) return "";
  return t(part.key, localizePartParams(part, t, locale));
}

function splitWhySentences(text: string): string[] {
  const cleaned = collapseDuplicateSentencePunctuation(text);
  if (!cleaned) return [];
  const sentences: string[] = [];
  let current = "";
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    current += ch;
    if (ch !== "." && ch !== "!" && ch !== "?") continue;
    const prev = cleaned[i - 1] || "";
    const next = cleaned[i + 1] || "";
    const decimal = ch === "." && /\d/.test(prev) && /\d/.test(next);
    if (!decimal && (next === "" || next === " ")) {
      const sentence = current.trim();
      if (sentence) sentences.push(sentence);
      current = "";
    }
  }
  if (current.trim()) sentences.push(current.trim());
  return sentences;
}

function whyPlainVariant(parts: CopyPart[]): string {
  const front = parts[0];
  const batteryKey = front?.params?.battery_key;
  if (typeof batteryKey === "string" && batteryKey.startsWith("today.battery.")) {
    const variant = batteryKey.slice("today.battery.".length);
    if (WHY_PLAIN_VARIANTS.has(variant)) return variant;
  }
  for (const part of parts) {
    const match = /^today\.why\.(?:surplus|recover)\.(.+)$/.exec(part.key);
    if (match && WHY_PLAIN_VARIANTS.has(match[1])) return match[1];
  }
  return "generic";
}

function whyPlainLeadKey(frontKey: string, variant: string): MessageKey | null {
  if (frontKey === "today.why.surplusBattery") {
    return `today.whyPlain.charged.${variant}` as MessageKey;
  }
  if (frontKey === "today.why.hyperBattery") {
    return `today.whyPlain.hyper.${variant}` as MessageKey;
  }
  if (frontKey === "today.why.protectRecover") {
    return `today.whyPlain.recover.${variant}` as MessageKey;
  }
  return null;
}

/**
 * Plain Why this layers from backend copy keys.
 * localizeWhy stays the chart-terms source and the empty-parts fallback.
 */
export function whyPlainLayers(
  indication: TodayIndicationPayload,
  t: TFn,
  locale: DisplayLocale = "en",
): WhyPlainLayers {
  const parts = indication.main_action_why_parts;
  if (!parts?.length) {
    return {
      lead: localizeWhy(indication, t, locale),
      sky: "",
      extras: [],
      strategyLine: "",
      chartLines: [],
    };
  }

  const chartLines = parts.flatMap((part) => splitWhySentences(localizeWhyPart(part, t, locale)));
  const front = parts[0];
  let lead = "";
  let strategyLine = "";

  if (front?.key === "today.why.runTypeStrategy") {
    const typeName = String(front.params?.type || "");
    lead = WHY_PLAIN_KNOWN_TYPES.has(typeName)
      ? t("today.whyPlain.steady.typed", { type: displayType(typeName, locale) })
      : t("today.whyPlain.steady.untyped");
    const strategy = front.params?.strategy;
    if (strategy != null && String(strategy).trim() !== "") {
      strategyLine = t("today.whyPlain.strategy", {
        strategy: displayStrategy(String(strategy), locale),
      });
    }
  } else if (front?.key === "today.why.simpleNoNatal") {
    lead = t("today.whyPlain.simpleNoNatal");
  } else if (front?.key) {
    const leadKey = whyPlainLeadKey(front.key, whyPlainVariant(parts));
    if (leadKey && isMessageKey(leadKey)) lead = t(leadKey);
  }

  const skyBits: string[] = [];
  const extras: string[] = [];
  for (const part of parts) {
    const skyKey = WHY_PLAIN_SKY_KEYS[part.key];
    if (skyKey) {
      const sentence = t(skyKey);
      if (sentence && !skyBits.includes(sentence)) skyBits.push(sentence);
      continue;
    }
    if (part.key === "today.why.borrowedSacral") {
      extras.push(t("today.whyPlain.borrowedSacral"));
    } else if (part.key === "today.why.chartWeatherOnly") {
      extras.push(t("today.whyPlain.chartWeatherOnly"));
    }
  }

  return {
    lead,
    sky: skyBits.join(" "),
    extras,
    strategyLine,
    chartLines,
  };
}

export function localizeMicro(indication: TodayIndicationPayload, t: TFn): string {
  return resolveKey(t, indication.main_action_micro_key, undefined, indication.main_action_micro);
}

export function localizeDrivers(
  indication: TodayIndicationPayload,
  t: TFn,
  locale: DisplayLocale = "en",
): string[] {
  const parts = indication.driver_parts;
  if (parts?.length) {
    return parts
      .slice(0, 4)
      .map((part, i) =>
        isMessageKey(part.key)
          ? t(part.key, localizePartParams(part, t, locale))
          : resolveCopy(t, part, indication.drivers?.[i] || ""),
      );
  }
  return (indication.drivers || []).slice(0, 4);
}

export function localizeDisclaimer(indication: TodayIndicationPayload, t: TFn): string {
  if (indication.has_natal === false) return t("today.disclaimer.noNatal");
  return t("today.disclaimerFallback");
}

export type ChangeLineLead = {
  text: string;
  quiet: boolean;
  source: string;
  /** True when the sentence already names today's gate and line. */
  namesGateAndLine?: boolean;
};

function planetChangeLine(
  t: TFn,
  daily: DailySignal,
  key: MessageKey,
  source: string
): ChangeLineLead {
  const gate = typeof daily.gate === "number" ? daily.gate : null;
  const line = typeof daily.line === "number" ? daily.line : null;
  return {
    text: t(key, {
      gate: gate != null ? gate : "?",
      line: line != null ? line : "?",
    }),
    quiet: false,
    source,
    namesGateAndLine: gate != null && line != null,
  };
}

export function changeLineLead(
  indication: TodayIndicationPayload,
  t: TFn
): ChangeLineLead | null {
  const hasMove = Boolean(indication.main_action_text || indication.main_action_key);
  if (!hasMove) return null;
  if (indication.has_previous_indication === false) {
    return { text: t("today.changeLine.firstFilled"), quiet: false, source: "first_filled" };
  }
  const daily = indication.daily_signal;
  if (!daily) return null;
  const source = daily.source;
  if (source === "continuity") {
    const n = daily.continuity_day ?? 1;
    return { text: t("today.changeLine.continuity", { n }), quiet: true, source };
  }
  if (source === "moon_gate") return planetChangeLine(t, daily, "today.changeLine.moonGate", source);
  if (source === "moon_line") return planetChangeLine(t, daily, "today.changeLine.moonLine", source);
  if (source === "sun_line") return planetChangeLine(t, daily, "today.changeLine.sunLine", source);
  if (source === "sun_gate") return planetChangeLine(t, daily, "today.changeLine.sunGate", source);
  if (source === "hanging_pressure") {
    const on = daily.phase !== "clear";
    return {
      text: t(on ? "today.changeLine.hangingOn" : "today.changeLine.hangingClear"),
      quiet: false,
      source,
    };
  }
  if (source === "conditioning") {
    const on = daily.phase !== "clear";
    return {
      text: t(on ? "today.changeLine.conditioningOn" : "today.changeLine.conditioningClear"),
      quiet: false,
      source,
    };
  }
  return null;
}

export function termSecondCaption(
  daily: DailySignal | null | undefined,
  t: TFn
): string {
  if (!daily) return "";
  const planetRaw = daily.planet;
  const planet =
    planetRaw === "Moon"
      ? t("today.planet.Moon")
      : planetRaw === "Sun"
        ? t("today.planet.Sun")
        : planetRaw || "";
  const gateLabel = t("today.term.gate");
  const lineLabel = t("today.term.line");
  const gate = daily.gate;
  const line = daily.line;
  if (planet && gate != null && line != null) {
    return t("today.termCaption.full", { planet, gateLabel, gate, lineLabel, line });
  }
  if (planet && gate != null) {
    return t("today.termCaption.planetGate", { planet, gateLabel, gate });
  }
  if (gate != null && line != null) {
    return t("today.termCaption.gateLine", { gateLabel, gate, lineLabel, line });
  }
  if (gate != null) {
    return t("today.termCaption.gate", { gateLabel, gate });
  }
  return "";
}

export function localizeCueBody(
  daily: DailySignal | null | undefined,
  t: TFn,
  locale: DisplayLocale = "en",
): string {
  if (!daily) return "";
  if (daily.body_part) {
    if ((locale === "nl" || locale === "es") && daily.body_part.params) {
      const nextParams = { ...daily.body_part.params };
      if (typeof nextParams.planet === "string" && nextParams.planet.trim()) {
        nextParams.planet = displayPlanet(nextParams.planet.trim(), locale);
      }
      if (typeof nextParams.center === "string" && nextParams.center.trim()) {
        nextParams.center = displayCenter(nextParams.center.trim(), locale);
      }
      return resolveCopy(t, { ...daily.body_part, params: nextParams }, daily.body);
    }
    return resolveCopy(t, daily.body_part, daily.body);
  }
  if (daily.cue_gate != null && isMessageKey(`today.gateCue.${daily.cue_gate}`)) {
    return t(`today.gateCue.${daily.cue_gate}` as MessageKey);
  }
  return daily.body;
}

export function localizeSkyLines(
  indication: TodayIndicationPayload,
  t: TFn
): string[] {
  const story = indication.sky_story;
  if (!story) return [];
  if (story.line_parts?.length) {
    return story.line_parts.map((part, i) => resolveCopy(t, part, story.lines[i] || ""));
  }
  return story.lines.slice(0, 4);
}

const MOON_LINE_KEYS = new Set([
  "today.skyStory.moonMoved",
  "today.skyStory.moonInGateLine",
  "today.skyStory.moonInGate",
  "today.skyStory.moonNewLine",
  "today.skyStory.moonHolds",
  "today.skyStory.moonInLabel",
]);

const UNNAMED_BRIDGE_KEYS = new Set([
  "today.skyStory.bridgeOn",
  "today.skyStory.bridgeActive",
  "today.skyStory.bridgeDay",
]);

export type AlsoTodayContext = {
  hasCompletes: boolean;
  bridgedChannels?: BridgedChannel[] | null;
  noveltyDay?: string | null;
  /** Lead channel transit gate (`{m}` on the completes line). Absent means no completes lead. */
  completesLeadGate?: number | null;
};

function partRefersToDailyGate(part: CopyPart, gate: number): boolean {
  const gateText = String(gate);
  const params = part.params;
  if (params?.gate != null && String(params.gate) === gateText) return true;
  if (params?.label != null) {
    const label = String(params.label);
    if (label === gateText || label.startsWith(`${gateText}.`)) return true;
  }
  return false;
}

/** First channel that starts on noveltyDay, otherwise the first channel. Any kind. */
function namedBridgePart(
  channels: BridgedChannel[] | null | undefined,
  noveltyDay: string | null | undefined
): CopyPart | null {
  const list = channels ?? [];
  if (list.length === 0) return null;
  const onDay =
    typeof noveltyDay === "string" && noveltyDay.length > 0
      ? list.find((channel) => channel.window_start === noveltyDay)
      : undefined;
  const channel = onDay ?? list[0];
  const pair = sortedGatePair(channel.gates);
  if (pair.length < 2 || pair[0] == null || pair[1] == null) return null;
  return { key: "today.skyStory.bridgeNamed", params: { a: pair[0], b: pair[1] } };
}

function tempCenterPart(part: CopyPart, t: TFn, locale: DisplayLocale = "en"): CopyPart | null {
  const names = String(part.params?.centers ?? "")
    .split(", ")
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => (locale === "nl" || locale === "es" ? displayCenter(name, locale) : name));
  if (names.length === 0) return null;
  if (names.length === 1) {
    return { key: "today.skyStory.tempCentersOne", params: { center: names[0] } };
  }
  return {
    key: "today.skyStory.tempCenters",
    params: {
      centers:
        names.length <= 2
          ? names.join(` ${t("chart.v9.and")} `)
          : `${names.slice(0, -1).join(", ")} ${t("chart.v9.and")} ${names[names.length - 1]}`,
    },
  };
}

function selectAlsoTodayParts(
  indication: TodayIndicationPayload,
  t: TFn,
  ctx: AlsoTodayContext,
  locale: DisplayLocale = "en",
): CopyPart[] {
  const parts = indication.sky_story?.line_parts ?? [];
  const daily = indication.daily_signal;
  const moonHeadline = Boolean(daily && daily.planet === "Moon" && termSecondCaption(daily, t));
  const out: CopyPart[] = [];
  let named: CopyPart | null | undefined;
  let namedUsed = false;
  for (const part of parts) {
    if (
      MOON_LINE_KEYS.has(part.key) &&
      moonHeadline &&
      daily?.gate != null &&
      partRefersToDailyGate(part, daily.gate)
    ) {
      continue;
    }
    if (UNNAMED_BRIDGE_KEYS.has(part.key)) {
      if (ctx.hasCompletes) continue;
      if (named === undefined) named = namedBridgePart(ctx.bridgedChannels, ctx.noveltyDay);
      if (named && !namedUsed) {
        out.push(named);
        namedUsed = true;
      }
      continue;
    }
    if (
      part.key === "today.skyStory.hangingPeek" &&
      ctx.completesLeadGate != null &&
      part.params?.gate != null &&
      partRefersToDailyGate(part, ctx.completesLeadGate)
    ) {
      continue;
    }
    if (part.key === "today.skyStory.tempCenters") {
      const next = tempCenterPart(part, t, locale);
      if (next) out.push(next);
      continue;
    }
    if (
      part.key === "today.skyStory.hangingPeek" &&
      (locale === "nl" || locale === "es") &&
      typeof part.params?.center === "string" &&
      part.params.center.trim()
    ) {
      out.push({
        ...part,
        params: {
          ...part.params,
          center: displayCenter(part.params.center.trim(), locale),
        },
      });
      continue;
    }
    out.push(part);
  }
  return out;
}

/**
 * Leftover sky facts under "Also today".
 * Drops a Moon line already named in the signal headline, replaces an unnamed
 * bridge with one named channel (or omits it), and retunes temporary centers.
 * Caps at 4. Does not pad.
 */
export function alsoTodayLines(
  indication: TodayIndicationPayload,
  t: TFn,
  ctx: AlsoTodayContext,
  locale: DisplayLocale = "en",
): string[] {
  const story = indication.sky_story;
  if (!story) return [];
  if (!story.line_parts?.length) return localizeSkyLines(indication, t).slice(0, 4);
  const parts = selectAlsoTodayParts(indication, t, ctx, locale).slice(0, 4);
  if (parts.length === 0) return [];
  return localizeSkyLines(
    {
      ...indication,
      sky_story: { ...story, line_parts: parts, lines: [] },
    },
    t
  )
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
}

function tomorrowGate(n: unknown): number | null {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 64 ? n : null;
}

export function localizeTomorrow(
  indication: TodayIndicationPayload,
  t: TFn
): string {
  const tm = indication.sky_story?.tomorrow;
  const kind = tm?.kind;
  if (!tm || !kind) return "";
  if (kind === "moon_leaves") {
    const g = tomorrowGate(tm.moon_gate_tomorrow);
    return g ? t("today.tomorrow.moonMovesTo", { gate: g }) : t("today.tomorrow.moonLeaves");
  }
  if (kind === "moon_holds") {
    const g = tomorrowGate(tm.moon_gate_tomorrow) ?? tomorrowGate(tm.moon_gate_today);
    return g ? t("today.tomorrow.moonStaysIn", { gate: g }) : t("today.tomorrow.moonHolds");
  }
  if (kind === "sun_theme_leaves") {
    const g = tomorrowGate(tm.sun_gate_tomorrow);
    return g ? t("today.tomorrow.sunMovesTo", { gate: g }) : t("today.tomorrow.sunThemeLeaves");
  }
  const g = tomorrowGate(tm.sun_gate_tomorrow) ?? tomorrowGate(tm.sun_gate_today);
  return g ? t("today.tomorrow.sunStaysIn", { gate: g }) : t("today.tomorrow.sunThemeHolds");
}

export const TODAY_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "today-move",
    railKey: "guide.today.move.rail",
    titleKey: "guide.today.move.title",
    howKey: "guide.today.move.how",
    whyKey: "guide.today.move.why",
    jumpKey: "guide.today.move.jump",
    targetId: "main-action",
    cueId: "today-move",
  },
  {
    id: "today-why",
    railKey: "guide.today.why.rail",
    titleKey: "guide.today.why.title",
    howKey: "guide.today.why.how",
    whyKey: "guide.today.why.why",
    jumpKey: "guide.today.why.jump",
    targetId: "today-why-card",
    cueId: "today-why",
  },
  {
    id: "today-sky-details",
    railKey: "guide.today.sky.rail",
    titleKey: "guide.today.sky.title",
    howKey: "guide.today.sky.how",
    whyKey: "guide.today.sky.why",
    jumpKey: "guide.today.sky.jump",
    targetId: "today-sky-overview",
    cueId: "today-sky",
  },
  {
    id: "today-ahead",
    railKey: "guide.today.ahead.rail",
    titleKey: "guide.today.ahead.title",
    howKey: "guide.today.ahead.how",
    whyKey: "guide.today.ahead.why",
    jumpKey: "guide.today.ahead.jump",
    targetId: "today-coming-up",
    cueId: "today-ahead",
  },
];
