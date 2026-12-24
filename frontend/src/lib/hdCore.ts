/** Lightweight Human Design core helpers and literacy constants (zero essay imports). */

import type { MessageKey } from "@/lib/i18n/messages";

export const CENTER_ORDER = [
  "Head",
  "Ajna",
  "Throat",
  "G",
  "Heart",
  "Solar_Plexus",
  "Sacral",
  "Spleen",
  "Root",
] as const;

export type CenterKey = (typeof CENTER_ORDER)[number];

export function displayCenter(key: string): string {
  const map: Record<string, string> = {
    Solar_Plexus: "Solar Plexus",
    Heart: "Ego / Heart",
    G: "G / Identity",
  };
  return map[key] || key;
}

/** Per-line profile themes. briefs are ~3× the old one-liners for Profile UI. */
export const PROFILE_LINES: Record<
  number,
  { name: string; brief: string }
> = {
  1: {
    name: "Investigator",
    brief:
      "Needs a solid foundation: research, study, and feel secure before trusting the ground. Line 1 digs for the base: facts, frameworks, and lived proof that something is safe enough to stand on. When the foundation feels thin, anxiety and over-preparation show up; when it feels solid, you teach and share with quiet authority. You are here to know enough that others can lean on what you have investigated.",
  },
  2: {
    name: "Hermit",
    brief:
      "Natural gifts others call out; needs alone time and to be called (not forced) into sharing. Line 2 carries talent that often feels effortless from the outside and mysterious to you: people notice what you do without trying. Solitude recharges the gift; performance on demand drains it. The healthy pattern is hermit time plus sincere calls that invite you out, not pressure that pushes you into every room.",
  },
  3: {
    name: "Martyr",
    brief:
      "Learns by trial and error: bonds made and broken; discovery through lived experience. Line 3 is designed to bump into life, test what works, and revise the map after contact with reality. Mistakes are data, not proof of failure; resilience comes from bouncing and telling the truth about what actually happened. You mature by collecting experiments until your lived wisdom becomes useful to others navigating the same terrain.",
  },
  4: {
    name: "Opportunist",
    brief:
      "Network and friendships open doors; influence travels through known people. Line 4 thrives in familiar circles: opportunities arrive through people who already know and trust you, not through cold outreach. Quality of network matters more than size: the right friends, colleagues, and communities become the bridge. When you force stranger-to-stranger launching, doors stick; when you nurture bonds, life opens sideways.",
  },
  5: {
    name: "Heretic",
    brief:
      "Projected problem-solver: others see practical solutions in you; manage projections consciously. Line 5 is cast into the role of fixer: people project that you have the answer for the crisis of the moment. That can be powerful when you truly have a universal, practical solution, and exhausting when you absorb every hope and blame. Clarity about which problems are yours to solve (and which are projections) keeps the heretic honest and effective.",
  },
  6: {
    name: "Role Model",
    brief:
      "Three-part life process (trial → withdrawal → embodiment); becomes a living example over time. Roughly the first third of life often feels like a line-3 experiment: trying, failing, and collecting scars. Then a roof / observer phase arrives where you step back, watch, and integrate before jumping into every fight. Later you step down as a role model: not preaching theory, but embodying what you have lived so others can see a credible path.",
  },
};

type GateLineTranslate = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function formatGateLine(
  gateOrLabel: string | number | null | undefined,
  line?: string | number | null,
  t?: GateLineTranslate
): string {
  if (gateOrLabel == null || gateOrLabel === "") return "n/a";
  const held = (gate: string | number) =>
    t ? t("chart.deepDive.gateHeld", { gate: String(gate) }) : `Gate ${gate}`;
  const full = (gate: string | number, ln: string | number) =>
    t
      ? t("chart.deepDive.gateLineFull", { gate: String(gate), line: String(ln) })
      : `Gate ${gate} · line ${ln}`;
  if (line != null && line !== "") {
    return full(gateOrLabel, line);
  }
  const s = String(gateOrLabel).trim();
  const m = /^(\d+)\s*[.\/]\s*(\d+)$/.exec(s);
  if (m) return full(m[1], m[2]);
  const n = /^(\d+)$/.exec(s);
  if (n) return held(n[1]);
  return s;
}

/* -------------------------------------------------------------------------- */
/* Literacy coach (Opt 1) — Chart /profile + Soul /soul + Today /transits     */
/* -------------------------------------------------------------------------- */

export type LiteracyDeepDiveTab = "core" | "centers" | "channels" | "planets";

export type LiteracyJumpMeta = {
  deepDiveTab?: LiteracyDeepDiveTab;
};

export type LiteracyStep = {
  id: string;
  title: string;
  body: string;
  /** Jump chip label shown to the user */
  jumpLabel: string;
  /** Element id to smooth-scroll to (without #) */
  targetId: string;
  /** Optional Chart deep-dive tab switch when jumping */
  deepDiveTab?: LiteracyDeepDiveTab;
};

/** localStorage: set to "1" when user dismisses (Got it). Absent = first visit expanded. */
export const LITERACY_STORAGE_KEYS = {
  chart: "baseline.literacy.chart.v1",
  soul: "baseline.literacy.soul.v1",
  today: "baseline.literacy.today.v1",
  protocols: "baseline.literacy.protocols.v1",
} as const;

export type LiteracyStepI18n = {
  id: string;
  titleKey: MessageKey;
  bodyKey: MessageKey;
  jumpKey: MessageKey;
  targetId: string;
  deepDiveTab?: LiteracyDeepDiveTab;
};

export const CHART_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "defined-open",
    titleKey: "chart.literacy.definedOpen.title",
    bodyKey: "chart.literacy.definedOpen.body",
    jumpKey: "chart.literacy.definedOpen.jump",
    targetId: "bodygraph",
  },
  {
    id: "channels-hanging",
    titleKey: "chart.literacy.channelsHanging.title",
    bodyKey: "chart.literacy.channelsHanging.body",
    jumpKey: "chart.literacy.channelsHanging.jump",
    targetId: "bodygraph",
  },
  {
    id: "definition",
    titleKey: "chart.literacy.definition.title",
    bodyKey: "chart.literacy.definition.body",
    jumpKey: "chart.literacy.definition.jump",
    targetId: "snapshot-definition",
  },
  {
    id: "conscious-somatic",
    titleKey: "chart.literacy.legend.title",
    bodyKey: "chart.literacy.legend.body",
    jumpKey: "chart.literacy.legend.jump",
    targetId: "bodygraph-legend",
  },
  {
    id: "type-strategy-authority",
    titleKey: "chart.literacy.typeStrategy.title",
    bodyKey: "chart.literacy.typeStrategy.body",
    jumpKey: "chart.literacy.typeStrategy.jump",
    targetId: "snapshot",
  },
  {
    id: "centers-to-watch",
    titleKey: "chart.literacy.centersWatch.title",
    bodyKey: "chart.literacy.centersWatch.body",
    jumpKey: "chart.literacy.centersWatch.jump",
    targetId: "snapshot-centers",
  },
  {
    id: "incarnation-cross",
    titleKey: "chart.literacy.incarnationCross.title",
    bodyKey: "chart.literacy.incarnationCross.body",
    jumpKey: "chart.literacy.incarnationCross.jump",
    targetId: "snapshot-incarnation-cross",
  },
  {
    id: "variables",
    titleKey: "chart.literacy.variables.title",
    bodyKey: "chart.literacy.variables.body",
    jumpKey: "chart.literacy.variables.jump",
    targetId: "snapshot-digestion",
  },
  {
    id: "deep-dive",
    titleKey: "chart.literacy.deepDive.title",
    bodyKey: "chart.literacy.deepDive.body",
    jumpKey: "chart.literacy.deepDive.jump",
    targetId: "deep-dive",
    deepDiveTab: "core",
  },
];

/** Order: Signature first, then Partner-gated Love, then Spectrums → Somatic → Power → Spark. */
export const SOUL_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "signature-not-score",
    titleKey: "soul.literacy.signature.title",
    bodyKey: "soul.literacy.signature.body",
    jumpKey: "soul.literacy.signature.jump",
    targetId: "soul-hero",
  },
  {
    id: "love-is-partner-only",
    titleKey: "soul.literacy.love.title",
    bodyKey: "soul.literacy.love.body",
    jumpKey: "soul.literacy.love.jump",
    targetId: "soul-pickers",
  },
  {
    id: "spectrums-not-fit",
    titleKey: "soul.literacy.spectrums.title",
    bodyKey: "soul.literacy.spectrums.body",
    jumpKey: "soul.literacy.spectrums.jump",
    targetId: "soul-spectrums",
  },
  {
    id: "wire-somatic",
    titleKey: "soul.literacy.playbook.title",
    bodyKey: "soul.literacy.playbook.body",
    jumpKey: "soul.literacy.playbook.jump",
    targetId: "soul-card-somatic_playbook",
  },
  {
    id: "power-dynamics",
    titleKey: "soul.literacy.power.title",
    bodyKey: "soul.literacy.power.body",
    jumpKey: "soul.literacy.power.jump",
    targetId: "soul-card-power_dynamics",
  },
  {
    id: "spark-bedrock-dominance",
    titleKey: "soul.literacy.spark.title",
    bodyKey: "soul.literacy.spark.body",
    jumpKey: "soul.literacy.spark.jump",
    targetId: "soul-card-spark_glue",
  },
];

export const PROTOCOLS_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "protocols-todays-move",
    titleKey: "protocols.literacy.todaysMove.title",
    bodyKey: "protocols.literacy.todaysMove.body",
    jumpKey: "protocols.literacy.todaysMove.jump",
    targetId: "todays-move",
  },
  {
    id: "protocols-shelf-intention",
    titleKey: "protocols.literacy.shelfIntention.title",
    bodyKey: "protocols.literacy.shelfIntention.body",
    jumpKey: "protocols.literacy.shelfIntention.jump",
    targetId: "shelf",
  },
  {
    id: "protocols-natal-week",
    titleKey: "protocols.literacy.natalWeek.title",
    bodyKey: "protocols.literacy.natalWeek.body",
    jumpKey: "protocols.literacy.natalWeek.jump",
    targetId: "natal-baseline-card",
  },
];
