import { noveltyDayKey } from "@/lib/timezone";
import type { DailySignal, VsYesterdayDelta } from "@/lib/api";
import type { MessageKey } from "@/lib/i18n/messages";

/** Progressive curriculum thresholds (login events or distinct prior novelty days). */
export const STAGE_1_MIN_LOGINS = 10;
export const STAGE_2_MIN_LOGINS = 24;

/** 42 rotating Human Design notes (EN-first). One per unified Baseline day (04:00 in the account timezone). */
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
  "today.fact.12",
  "today.fact.13",
  "today.fact.14",
  "today.fact.15",
  "today.fact.16",
  "today.fact.17",
  "today.fact.18",
  "today.fact.19",
  "today.fact.20",
  "today.fact.21",
  "today.fact.22",
  "today.fact.23",
  "today.fact.24",
  "today.fact.25",
  "today.fact.26",
  "today.fact.27",
  "today.fact.28",
  "today.fact.29",
  "today.fact.30",
  "today.fact.31",
  "today.fact.32",
  "today.fact.33",
  "today.fact.34",
  "today.fact.35",
  "today.fact.36",
  "today.fact.37",
  "today.fact.38",
  "today.fact.39",
  "today.fact.40",
  "today.fact.41",
] as const satisfies readonly MessageKey[];

export const STAGE_1_FACT_KEYS = [
  "today.fact.0",
  "today.fact.1",
  "today.fact.2",
  "today.fact.12",
  "today.fact.10",
  "today.fact.6",
  "today.fact.7",
  "today.fact.13",
  "today.fact.8",
  "today.fact.5",
  "today.fact.14",
  "today.fact.3",
  "today.fact.15",
  "today.fact.11",
] as const satisfies readonly MessageKey[];

export const STAGE_2_FACT_KEYS = [
  "today.fact.16",
  "today.fact.17",
  "today.fact.18",
  "today.fact.19",
  "today.fact.20",
  "today.fact.21",
  "today.fact.4",
  "today.fact.9",
  "today.fact.22",
  "today.fact.23",
  "today.fact.24",
  "today.fact.25",
  "today.fact.26",
  "today.fact.27",
] as const satisfies readonly MessageKey[];

export const STAGE_3_FACT_KEYS = [
  "today.fact.28",
  "today.fact.29",
  "today.fact.30",
  "today.fact.31",
  "today.fact.32",
  "today.fact.33",
  "today.fact.34",
  "today.fact.35",
  "today.fact.36",
  "today.fact.37",
  "today.fact.38",
  "today.fact.39",
  "today.fact.40",
  "today.fact.41",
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
  "Your Signature is the quiet signal that you are moving in tune with your energy.",
  "Manifesting Generators move in bursts and skip steps once something lights them up.",
  "Black lines show traits you recognize consciously; red lines show instincts your body runs automatically.",
  "Human Design is not a belief system; test one small cue in real life and watch what happens.",
  "Emotional Authority brings clarity after the mood wave settles, not at the high or the low.",
  "Sacral Authority answers in the body with an instant pull or a flat no, before the mind argues.",
  "Splenic Authority speaks once, softly, in the moment; overthinking usually drowns it out.",
  "Non-motor Authorities rely on hearing yourself talk, sensing the room, or giving decisions real time.",
  "Single Definition wires all your defined centers into one circuit, so you process choices on your own.",
  "Split Definition means your energy runs in separate islands; certain people or transits bridge the gap.",
  "An open Solar Plexus feels everyone else's mood loudly; pausing lets you check if the emotion is yours.",
  "An open Heart has nothing to prove; over-promising is usually borrowed willpower talking.",
  "An open Root absorbs other people's rush; slow your exhale before treating someone else's deadline as yours.",
  "An open Head and Ajna take in everyone's questions; you do not have to solve thoughts that are not yours.",
  "Without a defined Sacral, energy comes in waves from others; step away before you hit empty.",
  "Sacral, Solar Plexus, Heart, and Root are the four motors; they fuel action, feeling, will, and momentum.",
  "The four arrows at the top of your chart show how your body digests, notices, and takes in the world.",
  "Your top-left arrow points to how you best take in food and information, from focused to relaxed.",
  "Your bottom-left arrow describes the physical setting where your nervous system settles most easily.",
  "The two right-side arrows show what naturally catches your eye and the clean fuel behind your voice.",
  "Your Incarnation Cross is formed by your four Sun and Earth gates: a recurring life theme, not a job title.",
  "Line 1 builds safety through deep study; Line 3 discovers what works by testing life firsthand.",
  "Line 2 needs uninterrupted solo space for its gift; Line 4 thrives through trusted people and warm ties.",
  "Line 5 draws practical expectations from strangers; Line 6 shifts from trial to perspective over time.",
  "Your mind is brilliant at spotting patterns for others, while your Authority handles your own decisions.",
  "When you hold one end of a channel and someone else holds the other, sparks fly and the pull feels instant.",
  "When two people share the same complete channel, you recognize each other's rhythm with less explaining.",
  "When one person holds a full channel and the other has one gate or none, naming the pace prevents quiet friction.",
  "The Throat turns energy into words and action; when it is open, waiting for the room makes your voice land harder.",
  "Unlearning borrowed habits happens gradually; one honest pause a day changes more than trying to do it all at once.",
] as const;

/** One short educational sentence keyed to today's live sky (shorter than Sky Story lines). */
export const SKY_LITERACY_FACTS = {
  moon: "The Moon changes gate every few days: today's lunar colour on your chart.",
  sun: "The Sun holds one gate about six days: a weekly theme behind the Move.",
  hanging_pressure:
    "A hanging gate waits for the sky to bring the missing end: pressure is information, not a to-do.",
  bridge:
    "A bridge is temporary: for a while, the sky connects a gate you already have with the gate that completes it. It is not a Type change.",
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
 * Contextual Daily HD Note fallback mirroring backend/app/checkin/hd_fact.py.
 *
 * Anonymous callers omit history and `bankFirst`. They prefer a truthful sky
 * sentence, then the rotating bank, and may repeat that sky sentence.
 *
 * Logged-in callers pass `bankFirst`. Today's `seededFactKey` wins. Otherwise
 * Stage 1 foundations stay active while max(loginCount, servedFactKeys.length)
 * < STAGE_1_MIN_LOGINS (10), then Stage 2, then Stage 3, then truthful sky keys.
 */
export function contextualHdFact(args: {
  vsYesterday?: readonly VsYesterdayDelta[] | null;
  dailySignal?: DailySignal | null;
  now?: Date;
  timeZone?: string | null;
  servedFactKeys?: readonly string[] | null;
  seededFactKey?: string | null;
  loginCount?: number;
  /** Logged-in selection. Anonymous callers leave this unset. */
  bankFirst?: boolean;
}): ContextualHdFact {
  const dayKey = noveltyDayKey(args.timeZone, args.now ?? new Date());
  if (args.seededFactKey) {
    const seeded = hdFactByKey(args.seededFactKey, dayKey);
    if (seeded) return seeded;
  }
  const oldestFirst = args.servedFactKeys || [];
  const served = new Set(oldestFirst);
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
  const unusedFrom = (keys: readonly MessageKey[]): ContextualHdFact | null => {
    for (const key of keys) {
      if (!served.has(key)) return hdFactByKey(key, dayKey);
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

  if (!args.bankFirst) {
    const anonPicked = unusedSky() ?? unusedBank();
    if (anonPicked) return anonPicked;
  } else {
    const engagement = Math.max(args.loginCount ?? 0, served.size);
    if (engagement < STAGE_1_MIN_LOGINS) {
      const stage1 = unusedFrom(STAGE_1_FACT_KEYS);
      if (stage1) return stage1;
      const stage1Key = STAGE_1_FACT_KEYS[0]!;
      return hdFactByKey(stage1Key, dayKey)!;
    }
    const picked =
      (engagement < STAGE_2_MIN_LOGINS ? unusedFrom(STAGE_2_FACT_KEYS) : null) ??
      unusedFrom(STAGE_3_FACT_KEYS) ??
      unusedFrom(STAGE_2_FACT_KEYS) ??
      unusedFrom(STAGE_1_FACT_KEYS) ??
      unusedSky();
    if (picked) return picked;
  }

  const valid = [
    ...truthful.map((field) => SKY_FACT_KEYS[field]),
    ...HD_FACT_KEYS,
  ];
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
