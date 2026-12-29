/** Lightweight Human Design core helpers and literacy constants (zero essay imports). */

import type { MessageKey } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/types";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";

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

export type VariableKind = "digestion" | "environment" | "perspective" | "motivation";

const CENTER_EN_MAP: Record<string, string> = {
  Solar_Plexus: "Solar Plexus",
  Heart: "Ego / Heart",
  G: "G / Identity",
};

const CENTER_NL_MAP: Record<string, string> = {
  Head: "Hoofd",
  Ajna: "Ajna",
  Throat: "Keel",
  G: "G-centrum",
  Heart: "Hart",
  Solar_Plexus: "Solar Plexus",
  Sacral: "Sacraal",
  Spleen: "Milt",
  Root: "Wortel",
};

function normCenterKeyForDisplay(raw: string): string {
  const trimmed = String(raw || "").trim();
  const lower = trimmed
    .toLowerCase()
    .replace(/[\s/_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (lower === "head" || lower === "crown" || lower === "hoofd") return "Head";
  if (lower === "ajna") return "Ajna";
  if (lower === "throat" || lower === "keel") return "Throat";
  if (
    lower === "g" ||
    lower === "g_center" ||
    lower === "g_centrum" ||
    lower === "g_identity" ||
    lower === "identity" ||
    lower === "self"
  ) {
    return "G";
  }
  if (lower === "heart" || lower === "ego" || lower === "ego_heart" || lower === "hart" || lower === "will") {
    return "Heart";
  }
  if (lower === "solar_plexus" || lower === "solarplexus" || lower === "emotional" || lower === "zonnevlecht") {
    return "Solar_Plexus";
  }
  if (lower === "sacral" || lower === "sacraal") return "Sacral";
  if (lower === "spleen" || lower === "splenic" || lower === "milt") return "Spleen";
  if (lower === "root" || lower === "wortel") return "Root";
  return trimmed;
}

export function displayCenter(key: string, locale: Locale = "en"): string {
  const norm = normCenterKeyForDisplay(key);
  if (locale === "nl") return CENTER_NL_MAP[norm] || key;
  return CENTER_EN_MAP[norm] || key;
}

export const PROFILE_LINE_NAMES_NL: Record<number, string> = {
  1: "Onderzoeker",
  2: "Kluizenaar",
  3: "Martelaar",
  4: "Opportunist",
  5: "Ketter",
  6: "Rolmodel",
};

export function displayAuthority(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || locale !== "nl") return value;
  const lower = value.toLowerCase();
  if (lower.startsWith("emotional") || lower.includes("solar plexus")) {
    return "Emotionele autoriteit (Solar Plexus)";
  }
  if (lower.startsWith("sacral")) return "Sacrale autoriteit";
  if (lower.startsWith("splenic") || lower.includes("spleen")) return "Milt-autoriteit";
  if (lower.startsWith("ego") || lower.includes("heart")) return "Ego-autoriteit (Hart)";
  if (lower.startsWith("self-projected") || lower.startsWith("self projected")) {
    return "Zelf-geprojecteerde autoriteit";
  }
  if (lower.startsWith("mental") || lower.includes("environment") || lower.includes("outer")) {
    return "Mentale autoriteit (Omgeving)";
  }
  if (lower.startsWith("none") || lower.includes("lunar") || lower.includes("maancyclus")) {
    return "Maan-autoriteit (Maancyclus)";
  }
  return value;
}

export function displayAuthorityShort(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  const lower = value.toLowerCase();
  if (locale === "nl") {
    if (lower.startsWith("emotional") || lower.includes("solar plexus")) return "Emotioneel";
    if (lower.startsWith("sacral")) return "Sacraal";
    if (lower.startsWith("splenic") || lower.includes("spleen")) return "Milt";
    if (lower.startsWith("ego") || lower.includes("heart")) return "Ego";
    if (lower.startsWith("self-projected") || lower.startsWith("self projected")) return "Zelf-geprojecteerd";
    if (lower.startsWith("mental") || lower.includes("environment") || lower.includes("outer")) return "Mentaal";
    if (lower.startsWith("none") || lower.includes("lunar") || lower.includes("maancyclus")) return "Maancyclus";
    return value;
  }
  if (lower.startsWith("emotional")) return "Emotional";
  if (lower.startsWith("mental")) return "Mental";
  if (lower.startsWith("ego")) return "Ego";
  if (lower.startsWith("none") || lower.includes("lunar")) return "Lunar";
  return value.replace(/\s+Authority$/i, "").trim() || value;
}

export function displayStrategy(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || locale !== "nl") return value;
  const lower = value.toLowerCase();
  if (lower.startsWith("wait for the invitation") || lower.startsWith("wait for invitation")) {
    return "Wachten op de uitnodiging";
  }
  if (
    lower.startsWith("respond, then inform") ||
    lower.startsWith("to respond (then inform)") ||
    (lower.includes("respond") && lower.includes("inform"))
  ) {
    return "Reageren en informeren";
  }
  if (lower.startsWith("wait to respond") || lower.startsWith("to respond") || lower === "respond") {
    return "Wachten om te reageren";
  }
  if (lower.startsWith("inform") || lower.startsWith("to inform")) {
    return "Informeren";
  }
  if (lower.includes("lunar") || lower.includes("maancyclus")) {
    return "Wachten op een maancyclus";
  }
  return value;
}

export function displayStrategyShort(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  const lower = value.toLowerCase();
  if (lower.startsWith("wait for the invitation") || lower.startsWith("wait for invitation")) {
    return locale === "nl" ? "Wachten op uitnodiging" : "Wait · Invite";
  }
  if (
    lower.startsWith("respond, then inform") ||
    lower.startsWith("to respond (then inform)") ||
    (lower.includes("respond") && lower.includes("inform"))
  ) {
    return locale === "nl" ? "Reageren + informeren" : "Respond + Inform";
  }
  if (lower.startsWith("wait to respond") || lower.startsWith("to respond") || lower === "respond") {
    return locale === "nl" ? "Reageren" : "Respond";
  }
  if (lower.startsWith("inform") || lower.startsWith("to inform")) {
    return locale === "nl" ? "Informeren" : "Inform first";
  }
  if (lower.includes("lunar") || lower.includes("maancyclus")) {
    return locale === "nl" ? "Maancyclus" : "Lunar cycle";
  }
  return value || (locale === "nl" ? "Strategie" : "Strategy");
}

export function displayDefinition(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || locale !== "nl") return value;
  const lower = value.toLowerCase();
  if (lower === "none (reflector)" || lower === "no definition" || lower === "none") {
    return "Geen definitie (Reflector)";
  }
  if (lower === "single" || lower === "single definition") return "Enkelvoudige definitie";
  if (lower === "split" || lower === "split definition") return "Gespleten definitie";
  if (lower === "triple split" || lower === "triple split definition") return "Drievoudig gespleten definitie";
  if (lower === "quadruple split" || lower === "quadruple split definition") return "Viervoudig gespleten definitie";
  return value;
}

export function displayDefinitionShort(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  const lower = value.toLowerCase();
  if (lower === "no definition" || lower === "none" || lower === "none (reflector)") {
    return locale === "nl" ? "Open" : "None";
  }
  if (locale === "nl") {
    if (lower === "single" || lower === "single definition") return "Enkelvoudig";
    if (lower === "split" || lower === "split definition") return "Gespleten";
    if (lower === "triple split" || lower === "triple split definition") return "Drievoudig gespleten";
    if (lower === "quadruple split" || lower === "quadruple split definition") return "Viervoudig gespleten";
  }
  return value;
}

const PLANET_NL_MAP: Record<string, string> = {
  Sun: "Zon",
  Earth: "Aarde",
  Moon: "Maan",
  North_Node: "Noordknoop",
  "North Node": "Noordknoop",
  South_Node: "Zuidknoop",
  "South Node": "Zuidknoop",
  Mercury: "Mercurius",
  Venus: "Venus",
  Mars: "Mars",
  Jupiter: "Jupiter",
  Saturn: "Saturnus",
  Uranus: "Uranus",
  Neptune: "Neptunus",
  Pluto: "Pluto",
};

export function displayPlanet(raw: string, locale: Locale = "en"): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  if (locale === "nl") return PLANET_NL_MAP[value] || value.replace(/_/g, " ");
  if (value === "North_Node") return "North Node";
  if (value === "South_Node") return "South Node";
  return value.replace(/_/g, " ");
}

const VARIABLE_VALUE_NL: Record<VariableKind, Record<string, string>> = {
  digestion: {
    Appetite: "Eetlust",
    Taste: "Smaak",
    Thirst: "Dorst",
    Touch: "Aanraking",
    Sound: "Geluid",
    Light: "Licht",
  },
  environment: {
    Caves: "Grotten",
    Markets: "Markten",
    Workshops: "Werkplaatsen",
    Mountains: "Bergen",
    Valleys: "Valleien",
    Shores: "Kusten",
  },
  perspective: {
    Personal: "Persoonlijk",
    Possibility: "Mogelijkheid",
    Power: "Kracht",
    Wanting: "Verlangen",
    Probability: "Waarschijnlijkheid",
    Communion: "Verbinding",
  },
  motivation: {
    Fear: "Angst",
    Hope: "Hoop",
    Desire: "Verlangen",
    Need: "Behoefte",
    Guilt: "Schuldgevoel",
    Innocence: "Onschuld",
  },
};

export function displayVariableValue(
  kind: VariableKind,
  raw: string,
  locale: Locale = "en",
): string {
  const value = String(raw || "").trim();
  if (!value || locale !== "nl") return value;
  return VARIABLE_VALUE_NL[kind]?.[value] || value;
}

export function displayChannelName(
  gatesOrKey: string | readonly number[],
  fallback = "",
  locale: Locale = "en",
): string {
  let key = "";
  if (typeof gatesOrKey === "string") {
    const parts = gatesOrKey.split("-").map((p) => Number(p.trim())).filter((n) => Number.isFinite(n) && n > 0);
    key = parts.length >= 2 ? [...parts].sort((a, b) => a - b).join("-") : gatesOrKey.trim();
  } else {
    const nums = gatesOrKey.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
    if (nums.length >= 2) key = `${nums[0]}-${nums[1]}`;
  }
  if (locale === "nl" && key && NL_SOUL_CHANNEL_NAMES[key]) return NL_SOUL_CHANNEL_NAMES[key];
  return fallback || key;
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
