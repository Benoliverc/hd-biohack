import type { BridgedChannel, TodayIndicationPayload } from "@/lib/api";
import type { MessageKey } from "@/lib/i18n/messages";
import type { DisplayLocale } from "@/lib/hdCore";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { bridgeMeaningText, formatBridgeDate, parseIsoDate } from "@/lib/bridgedChannels";
import { isMessageKey, localizeTomorrow } from "@/lib/todayCopy";
import { significantChanges, type UpcomingChange, type UpcomingDay } from "@/lib/upcomingSky";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

export type AheadTag = {
  text: string;
  warm?: boolean;
};

export type HumanAheadRow = {
  key: string;
  dayLabel: string;
  steady: boolean;
  human: string;
  tags: AheadTag[];
};

export type TomorrowForecast = {
  headline: string;
  tags: AheadTag[];
  tip: string;
};

function validGate(n: unknown): number | null {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 64 ? n : null;
}

function capitalize(text: string): string {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Crisp 1-line summary for Sky (4) highlight rows. */
export function shortBridgeSummary(
  channel: Pick<BridgedChannel, "gates" | "name">,
  t: TFn,
): string {
  const raw = bridgeMeaningText(channel, t).trim();
  if (!raw) return "";
  const firstSentence = raw.split(/\.\s+/)[0]?.replace(/\.$/, "").trim() || raw;
  const cleaned = firstSentence
    .replace(/^(?:while this is on|zolang deze brug aanstaat|mientras este puente está activo),\s*/i, "")
    .replace(/^(?:you may find it easier to|you may|kun je|kan het makkelijker zijn om|kan het|puedes|te resulta más fácil)\s+/i, "")
    .replace(/\bte\s+blijven\b/i, "blijven")
    .replace(/,\s*and want to\b/i, " and a pull to")
    .trim();
  return capitalize(cleaned || firstSentence);
}

/** Natural full-clause summary for Ahead bridge_on rows (EN, NL, and ES). */
export function aheadBridgeSummary(
  channel: Pick<BridgedChannel, "gates" | "name">,
  t: TFn,
): string {
  const raw = bridgeMeaningText(channel, t).trim();
  if (!raw) return "";
  const firstSentence = raw.split(/\.\s+/)[0]?.replace(/\.$/, "").trim() || raw;
  const cleaned = firstSentence
    .replace(/^(?:while this is on|zolang deze brug aanstaat|mientras este puente está activo),\s*/i, "")
    .replace(/^kun je\s+/i, "je kunt ")
    .replace(/^kan het\s+/i, "het kan ")
    .replace(/^kunnen (je vaardigheid en je diepte)\s+/i, "$1 kunnen ")
    .trim();
  return capitalize(cleaned || firstSentence);
}

/** Compact duration badge label for Sky highlight rows and the flipped Move card. */
export function shortBridgeDuration(
  channel: Pick<BridgedChannel, "window_start" | "window_end">,
  noveltyDay: string | null | undefined,
  locale: DisplayLocale,
  t: TFn,
): string {
  const start = channel.window_start ?? null;
  const end = channel.window_end ?? null;
  const hasDay = Boolean(noveltyDay && parseIsoDate(noveltyDay));
  if (hasDay && start === noveltyDay && end === noveltyDay) {
    return t("today.v2.durTodayOnly");
  }
  if (hasDay && end === noveltyDay) {
    return t("today.v2.durLastDay");
  }
  const endDate = end ? parseIsoDate(end) : null;
  if (end && endDate) {
    const baseDate = (hasDay ? parseIsoDate(noveltyDay as string) : null) ?? new Date();
    const showYear =
      endDate.getFullYear() !== baseDate.getFullYear() &&
      endDate.getTime() - baseDate.getTime() > 180 * 86_400_000;
    return t("today.v2.durUntil", { date: formatBridgeDate(end, locale, showYear) });
  }
  return t("today.v2.durOngoing");
}

/** Localized human cue for gate 1..64 when available in the message catalog. */
export function humanGateCue(gate: number | null | undefined, t: TFn): string {
  const g = validGate(gate);
  if (g == null) return "";
  const key = `today.gateCue.${g}`;
  if (!isMessageKey(key)) return "";
  return t(key);
}

/** Future-safe gate cue for Tomorrow and Next 7 Days without "today" / "vandaag" / "hoy". */
export function futureGateCue(gate: number | null | undefined, t: TFn): string {
  const raw = humanGateCue(gate, t);
  if (!raw) return "";
  return raw
    .replace(/\bThe pace today\b/g, "The pace")
    .replace(/\bHet tempo van vandaag\b/g, "Het tempo")
    .replace(/,\s*(?:today|vandaag|hoy)\b/gi, "")
    .replace(/\b(?:today|vandaag|hoy)\s*(?=[.,;:!?])/gi, "")
    .replace(/\s+\b(?:today|vandaag|hoy)\b(?=\s)/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

/** Short capitalized weekday label (e.g. Wed / Wo / Mié) for an ISO YYYY-MM-DD date. */
export function shortWeekdayOf(isoDay: string, locale: string): string {
  const d = parseIsoDate(isoDay);
  if (!d) return isoDay;
  const raw = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(d).replace(/\.$/, "");
  return capitalize(raw);
}

function bridgeDisplayName(change: UpcomingChange, locale: DisplayLocale = "en"): string {
  const gates = (change.gates || []).join("-");
  const rawName = (change.channel || "").trim();
  const name =
    locale === "nl" && gates && NL_SOUL_CHANNEL_NAMES[gates]
      ? NL_SOUL_CHANNEL_NAMES[gates]
      : locale === "es" && gates && ES_SOUL_CHANNEL_NAMES[gates]
        ? ES_SOUL_CHANNEL_NAMES[gates]
        : rawName;
  if (name && gates) return `${name} (${gates})`;
  return name || gates || (locale === "nl" ? "Brug" : locale === "es" ? "Puente" : "Bridge");
}

function changeTag(change: UpcomingChange, t: TFn, locale: DisplayLocale = "en"): AheadTag | null {
  if (change.kind === "moon_leaves") {
    const g = validGate(change.moon_gate);
    return g != null ? { text: t("today.v2.tagMoonGate", { gate: g }) } : null;
  }
  if (change.kind === "sun_theme_turns") {
    const g = validGate(change.sun_gate);
    return g != null ? { text: t("today.v2.tagSunGate", { gate: g }), warm: true } : null;
  }
  if (change.kind === "bridge_on") {
    return { text: t("today.v2.tagBridgeOn", { name: bridgeDisplayName(change, locale) }), warm: true };
  }
  if (change.kind === "bridge_clears") {
    return { text: t("today.v2.tagBridgeClears", { name: bridgeDisplayName(change, locale) }) };
  }
  return null;
}

/** Human-first Tomorrow card model built from sky_story.tomorrow and optional upcoming day 0. */
export function tomorrowForecast(
  indication: TodayIndicationPayload,
  firstUpcomingDay: UpcomingDay | null | undefined,
  t: TFn,
  locale: DisplayLocale = "en",
): TomorrowForecast | null {
  const tm = indication.sky_story?.tomorrow;
  if (!tm?.kind) return null;

  const isSun = tm.kind === "sun_theme_leaves" || tm.kind === "sun_theme_holds";
  const targetGate = isSun
    ? validGate(tm.sun_gate_tomorrow) ?? validGate(tm.sun_gate_today)
    : validGate(tm.moon_gate_tomorrow) ?? validGate(tm.moon_gate_today);

  const cue = futureGateCue(targetGate, t);
  const headline = cue || localizeTomorrow(indication, t);
  if (!headline) return null;

  const tags: AheadTag[] = [];
  if (targetGate != null && (tm.kind === "moon_leaves" || tm.kind === "sun_theme_leaves")) {
    tags.push({
      text: isSun
        ? t("today.v2.tagSunGate", { gate: targetGate })
        : t("today.v2.tagMoonGate", { gate: targetGate }),
      warm: isSun,
    });
  }

  const bridgeChanges = (firstUpcomingDay?.changes || []).filter(
    (c) => c.kind === "bridge_on" || c.kind === "bridge_clears",
  );
  for (const ch of bridgeChanges.slice(0, 2)) {
    const tag = changeTag(ch, t, locale);
    if (tag) tags.push(tag);
  }

  const tip =
    tm.kind === "sun_theme_leaves"
      ? t("today.v2.tmrwTipSun")
      : tm.kind === "moon_leaves" || bridgeChanges.length > 0
        ? t("today.v2.tmrwTipShift")
        : t("today.v2.tmrwTipHold");

  return { headline, tags, tip };
}

function primaryHumanChangeLine(changes: UpcomingChange[], t: TFn, locale: DisplayLocale = "en"): string {
  const top = changes[0];
  if (!top) return "";
  if (top.kind === "sun_theme_turns") {
    const cue = futureGateCue(top.sun_gate, t);
    return cue
      ? t("today.v2.aheadSunTurns", { cue })
      : t("today.v2.aheadSunTurnsPlain");
  }
  if (top.kind === "bridge_on") {
    const name = bridgeDisplayName(top, locale);
    const summary = aheadBridgeSummary({ gates: top.gates ?? [], name: top.channel || "" }, t);
    return t("today.v2.aheadBridgeOn", { name, summary });
  }
  if (top.kind === "bridge_clears") {
    return t("today.v2.aheadBridgeClears", { name: bridgeDisplayName(top, locale) });
  }
  if (top.kind === "moon_leaves") {
    const cue = futureGateCue(top.moon_gate, t);
    if (cue) return cue;
    const g = validGate(top.moon_gate);
    return g != null ? t("today.v2.tagMoonGate", { gate: g }) : "";
  }
  return "";
}

/** Human-first upcoming timeline rows with consecutive quiet days grouped cleanly. */
export function buildHumanAheadRows(
  days: UpcomingDay[],
  locale: DisplayLocale,
  t: TFn,
  skipFirstDay = false,
): HumanAheadRow[] {
  const slice = skipFirstDay && days.length > 1 ? days.slice(1) : days;
  const rows: HumanAheadRow[] = [];
  let holdRun: UpcomingDay[] = [];

  const flushHold = () => {
    if (!holdRun.length) return;
    const first = holdRun[0];
    const last = holdRun[holdRun.length - 1];
    const startLabel = shortWeekdayOf(first.day, locale);
    const endLabel = shortWeekdayOf(last.day, locale);
    const dayLabel = holdRun.length > 1 && startLabel !== endLabel ? `${startLabel}-${endLabel}` : endLabel;
    rows.push({
      key: `hold-${first.day}-${last.day}`,
      dayLabel,
      steady: true,
      human: t("today.v2.aheadHoldHuman", { weekday: endLabel }),
      tags: [{ text: t("today.v2.aheadQuietTag", { weekday: endLabel }) }],
    });
    holdRun = [];
  };

  for (const day of slice) {
    const changes = significantChanges(day);
    if (changes.length > 0) {
      flushHold();
      const human = primaryHumanChangeLine(changes, t, locale);
      const tags = changes
        .map((ch) => changeTag(ch, t, locale))
        .filter((tag): tag is AheadTag => Boolean(tag))
        .slice(0, 3);
      rows.push({
        key: `day-${day.day}`,
        dayLabel: shortWeekdayOf(day.day, locale),
        steady: false,
        human,
        tags,
      });
    } else {
      holdRun.push(day);
    }
  }
  flushHold();
  return rows;
}
