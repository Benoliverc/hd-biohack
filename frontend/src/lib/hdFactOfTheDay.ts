import { noveltyDayKey } from "@/lib/timezone";
import type { DailySignal, VsYesterdayDelta } from "@/lib/api";
import type { MessageKey } from "@/lib/i18n/messages";

/** Short rotating Human Design facts (EN-first). One per novelty day (07:00 in the account timezone). */
export const HD_FACT_KEYS = [
  "today.fact.0",
  "today.fact.1",
  "today.fact.2",
  "today.fact.3",
  "today.fact.4",
  "today.fact.5",
  "today.fact.6",
  "today.fact.7",
  "today.fact.8",
  "today.fact.9",
  "today.fact.10",
  "today.fact.11",
] as const satisfies readonly MessageKey[];

export const SKY_FACT_KEYS = {
  moon: "today.skyFact.moon",
  sun: "today.skyFact.sun",
  hanging_pressure: "today.skyFact.hanging_pressure",
  bridge: "today.skyFact.bridge",
  newly_defined: "today.skyFact.newly_defined",
} as const satisfies Record<string, MessageKey>;

export const HD_FACTS_OF_THE_DAY: readonly string[] = [
  "Your Type describes how your energy engages the world, not a personality quiz.",
  "Authority is how a decision lands for you. Strategy is how your Type meets the day.",
  "Defined centers are consistent in you; open centers take in others and amplify.",
  "A channel is two gates talking: a reliable theme when both ends are defined.",
  "Hanging gates wait for someone (or the sky) to complete the channel.",
  "The sky's transits temporarily light gates: today's weather on your chart.",
  "Generators wait for a sacral response; Manifestors inform before they initiate.",
  "Projectors wait for the invitation. Reflectors wait a lunar cycle on big decisions.",
  "Profile lines colour how your Type shows up: the costume, not the engine.",
  "Conditioning isn't failure; it's open centers sampling life until you choose.",
  "Not-self themes are pressure to act out of open centers: pause and check Authority.",
  "Aura is the field you walk in. Soul maps how two charts wire together.",
] as const;

/** One short educational sentence keyed to today's live sky (shorter than Sky Story lines). */
export const SKY_LITERACY_FACTS = {
  moon: "The Moon changes gate every few days: today's lunar colour on your chart.",
  sun: "The Sun holds one gate about six days: a weekly theme behind the Move.",
  hanging_pressure:
    "A hanging gate waits for the sky to bring the missing end: pressure is information, not a to-do.",
  bridge:
    "A bridge is a temporary connection: for a while, the sky connects a gate you already have with the gate that completes it. It does not change your Type.",
  newly_defined:
    "A newly defined center is temporary weather on an open center, not a change to Type.",
} as const;

export type SkyLiteracyField =
  | "moon"
  | "sun"
  | "hanging_pressure"
  | "bridge"
  | "newly_defined";

/** Priority for vs_yesterday literacy key (skip energy/space unless nothing else). */
const VS_LITERACY_PRIORITY: readonly SkyLiteracyField[] = [
  "moon",
  "sun",
  "hanging_pressure",
  "bridge",
  "newly_defined",
] as const;

/** How to read Today step ids that match a literacy field. */
export const LITERACY_JUMP_BY_FIELD: Record<SkyLiteracyField, string> = {
  moon: "today-move",
  sun: "today-sky-details",
  hanging_pressure: "today-move",
  bridge: "today-sky-details",
  newly_defined: "today-sky-details",
};

/** Python date(1970, 1, 1).toordinal(). Added to Unix day counts so both pickers match. */
const UNIX_EPOCH_ORDINAL = 719163;

/** Days since 0001-01-01, matching Python datetime.date.toordinal(). */
export function monotonicNoveltyIndex(dayKey: string): number {
  const [year, month, day] = dayKey.split("-").map(Number);
  const unixDays = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  return unixDays + UNIX_EPOCH_ORDINAL;
}

export function hdFactForDay(now: Date = new Date(), timeZone?: string | null): {
  dayKey: string;
  index: number;
  fact: string;
  factKey: MessageKey;
} {
  const dayKey = noveltyDayKey(timeZone, now);
  const index = monotonicNoveltyIndex(dayKey) % HD_FACTS_OF_THE_DAY.length;
  return {
    dayKey,
    index,
    fact: HD_FACTS_OF_THE_DAY[index]!,
    factKey: HD_FACT_KEYS[index]!,
  };
}

function isRealSkyDelta(d: VsYesterdayDelta): boolean {
  // Continuity filler uses field "moon" with from "same conditioning" — not a Moon move.
  if (d.field === "moon" && d.from === "same conditioning") return false;
  return (VS_LITERACY_PRIORITY as readonly string[]).includes(d.field);
}

/**
 * Pick the literacy key from vs_yesterday (sky fields only), else daily_signal.source,
 * else null (caller falls back to the rotating bank).
 */
export function pickLiteracyField(args: {
  vsYesterday?: readonly VsYesterdayDelta[] | null;
  dailySignal?: DailySignal | null;
}): SkyLiteracyField | null {
  const fields = truthfulSkyFields(args);
  return fields[0] ?? null;
}

/** Every sky-literacy field that is actually true today, in priority order. */
export function truthfulSkyFields(args: {
  vsYesterday?: readonly VsYesterdayDelta[] | null;
  dailySignal?: DailySignal | null;
}): SkyLiteracyField[] {
  const vs = args.vsYesterday || [];
  const found: SkyLiteracyField[] = [];
  for (const field of VS_LITERACY_PRIORITY) {
    if (vs.some((d) => d.field === field && isRealSkyDelta(d))) {
      found.push(field);
    }
  }

  const source = args.dailySignal?.source;
  const key = args.dailySignal?.key || "";
  let mapped: SkyLiteracyField | null = null;
  if (source === "moon_gate" || source === "moon_line") mapped = "moon";
  else if (source === "sun_gate" || source === "sun_line") mapped = "sun";
  else if (source === "hanging_pressure") mapped = "hanging_pressure";
  else if (source === "conditioning") mapped = key.startsWith("newly:") ? "newly_defined" : "bridge";
  else if (source === "continuity") mapped = "sun";
  if (mapped && !found.includes(mapped)) found.push(mapped);
  found.sort(
    (a, b) => VS_LITERACY_PRIORITY.indexOf(a) - VS_LITERACY_PRIORITY.indexOf(b)
  );
  return found;
}

export function hdFactByKey(factKey: string, dayKey: string): ContextualHdFact | null {
  const skyField = (Object.keys(SKY_FACT_KEYS) as SkyLiteracyField[]).find(
    (field) => SKY_FACT_KEYS[field] === factKey
  );
  if (skyField) {
    return {
      dayKey,
      fact: SKY_LITERACY_FACTS[skyField],
      factKey: SKY_FACT_KEYS[skyField],
      skyKeyed: true,
      field: skyField,
      howToReadTargetId: LITERACY_JUMP_BY_FIELD[skyField],
    };
  }
  const index = (HD_FACT_KEYS as readonly string[]).indexOf(factKey);
  if (index < 0) return null;
  return {
    dayKey,
    fact: HD_FACTS_OF_THE_DAY[index]!,
    factKey: HD_FACT_KEYS[index]!,
    skyKeyed: false,
    field: null,
    howToReadTargetId: null,
  };
}

export type ContextualHdFact = {
  dayKey: string;
  fact: string;
  factKey: MessageKey;
  /** Sky-keyed when true; rotating bank when false. */
  skyKeyed: boolean;
  field: SkyLiteracyField | null;
  /** Optional How to read Today target id. */
  howToReadTargetId: string | null;
};

function skyFact(dayKey: string, field: SkyLiteracyField): ContextualHdFact {
  return {
    dayKey,
    fact: SKY_LITERACY_FACTS[field],
    factKey: SKY_FACT_KEYS[field],
    skyKeyed: true,
    field,
    howToReadTargetId: LITERACY_JUMP_BY_FIELD[field],
  };
}

function bankFact(dayKey: string, offset: number): ContextualHdFact {
  const index = (monotonicNoveltyIndex(dayKey) + offset) % HD_FACTS_OF_THE_DAY.length;
  return {
    dayKey,
    fact: HD_FACTS_OF_THE_DAY[index]!,
    factKey: HD_FACT_KEYS[index]!,
    skyKeyed: false,
    field: null,
    howToReadTargetId: null,
  };
}

/**
 * Contextual Literacy Pulse: one short educational sentence.
 *
 * Anonymous callers omit history and `bankFirst`. They prefer a truthful sky
 * sentence, then the rotating bank, and may repeat that sky sentence.
 *
 * Logged-in callers pass `bankFirst`. Today's `seededFactKey` wins. Otherwise
 * an unused bank fact is walked in monotonic novelty-day order before any
 * truthful sky key. A sky key is used only when no unused bank key remains.
 * `servedFactKeys` lists keys already shown on earlier novelty days, oldest first.
 */
export function contextualHdFact(args: {
  vsYesterday?: readonly VsYesterdayDelta[] | null;
  dailySignal?: DailySignal | null;
  now?: Date;
  timeZone?: string | null;
  servedFactKeys?: readonly string[] | null;
  seededFactKey?: string | null;
  /** Logged-in selection. Anonymous callers leave this unset. */
  bankFirst?: boolean;
}): ContextualHdFact {
  const dayKey = noveltyDayKey(args.timeZone, args.now ?? new Date());
  if (args.seededFactKey) {
    const seeded = hdFactByKey(args.seededFactKey, dayKey);
    if (seeded) return seeded;
  }
  const served = new Set(args.servedFactKeys || []);
  const truthful = truthfulSkyFields({
    vsYesterday: args.vsYesterday,
    dailySignal: args.dailySignal,
  });
  const unusedSky = (): ContextualHdFact | null => {
    for (const field of truthful) {
      if (!served.has(SKY_FACT_KEYS[field])) return skyFact(dayKey, field);
    }
    return null;
  };
  const unusedBank = (): ContextualHdFact | null => {
    for (let offset = 0; offset < HD_FACT_KEYS.length; offset += 1) {
      const candidate = bankFact(dayKey, offset);
      if (!served.has(candidate.factKey)) return candidate;
    }
    return null;
  };
  const picked = args.bankFirst ? unusedBank() ?? unusedSky() : unusedSky() ?? unusedBank();
  if (picked) return picked;
  const valid = [
    ...truthful.map((field) => SKY_FACT_KEYS[field]),
    ...HD_FACT_KEYS,
  ];
  const oldestFirst = args.servedFactKeys || [];
  const rank = new Map<string, number>();
  oldestFirst.forEach((key, index) => {
    if (!rank.has(key)) rank.set(key, index);
  });
  const key = valid.slice().sort((a, b) => {
    const left = rank.has(a) ? rank.get(a)! : -1;
    const right = rank.has(b) ? rank.get(b)! : -1;
    return left - right || a.localeCompare(b);
  })[0]!;
  return hdFactByKey(key, dayKey)!;
}
