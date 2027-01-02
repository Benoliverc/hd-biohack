/** Lightweight Human Design core helpers and literacy constants (zero essay imports). */

import type { MessageKey } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/types";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";

export type DisplayLocale = Locale | "es";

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

const CENTER_ES_MAP: Record<string, string> = {
  Head: "Cabeza",
  Ajna: "Ajna",
  Throat: "Garganta",
  G: "Centro G",
  Heart: "Corazón",
  Solar_Plexus: "Plexo Solar",
  Sacral: "Sacral",
  Spleen: "Bazo",
  Root: "Raíz",
};

function normCenterKeyForDisplay(raw: string): string {
  const trimmed = String(raw || "").trim();
  const lower = trimmed
    .toLowerCase()
    .replace(/[\s/_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (lower === "head" || lower === "crown" || lower === "hoofd" || lower === "cabeza") return "Head";
  if (lower === "ajna") return "Ajna";
  if (lower === "throat" || lower === "keel" || lower === "garganta") return "Throat";
  if (
    lower === "g" ||
    lower === "g_center" ||
    lower === "g_centrum" ||
    lower === "centro_g" ||
    lower === "g_identity" ||
    lower === "identity" ||
    lower === "self"
  ) {
    return "G";
  }
  if (
    lower === "heart" ||
    lower === "ego" ||
    lower === "ego_heart" ||
    lower === "hart" ||
    lower === "corazon" ||
    lower === "corazón" ||
    lower === "will"
  ) {
    return "Heart";
  }
  if (
    lower === "solar_plexus" ||
    lower === "solarplexus" ||
    lower === "plexo_solar" ||
    lower === "emotional" ||
    lower === "zonnevlecht"
  ) {
    return "Solar_Plexus";
  }
  if (lower === "sacral" || lower === "sacraal") return "Sacral";
  if (lower === "spleen" || lower === "splenic" || lower === "milt" || lower === "bazo") return "Spleen";
  if (lower === "root" || lower === "wortel" || lower === "raiz" || lower === "raíz") return "Root";
  return trimmed;
}

export function displayType(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || locale !== "es") return value;
  const lower = value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  if (lower === "generator" || lower === "generador") return "Generador";
  if (
    lower === "manifesting generator" ||
    lower === "generador manifestante"
  ) {
    return "Generador Manifestante";
  }
  if (lower === "projector" || lower === "proyector") return "Proyector";
  if (lower === "manifestor" || lower === "manifestador") return "Manifestador";
  if (lower === "reflector") return "Reflector";
  return value;
}

export function displayCenter(key: string, locale: DisplayLocale = "en"): string {
  const norm = normCenterKeyForDisplay(key);
  if (locale === "nl") return CENTER_NL_MAP[norm] || key;
  if (locale === "es") return CENTER_ES_MAP[norm] || key;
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

export const PROFILE_LINE_NAMES_ES: Record<number, string> = {
  1: "Investigador",
  2: "Ermitaño",
  3: "Mártir",
  4: "Oportunista",
  5: "Hereje",
  6: "Modelo de Rol",
};

export function displayAuthority(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || (locale !== "nl" && locale !== "es")) return value;
  const lower = value.toLowerCase();
  if (locale === "es") {
    if (lower.startsWith("emotional") || lower.includes("solar plexus") || lower.includes("plexo solar")) {
      return "Autoridad Emocional (Plexo Solar)";
    }
    if (lower.startsWith("sacral")) return "Autoridad Sacral";
    if (lower.startsWith("splenic") || lower.includes("spleen") || lower.includes("esplén") || lower.includes("bazo")) {
      return "Autoridad Esplénica (Bazo)";
    }
    if (lower.startsWith("ego") || lower.includes("heart") || lower.includes("coraz")) {
      return "Autoridad del Ego (Corazón)";
    }
    if (lower.startsWith("self-projected") || lower.startsWith("self projected") || lower.includes("autoproyect")) {
      return "Autoridad Autoproyectada";
    }
    if (lower.startsWith("mental") || lower.includes("environment") || lower.includes("outer") || lower.includes("entorno")) {
      return "Autoridad Mental (Entorno)";
    }
    if (lower.startsWith("none") || lower.includes("lunar") || lower.includes("maancyclus")) {
      return "Autoridad Lunar (Ciclo lunar)";
    }
    return value;
  }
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

export function displayAuthorityShort(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  const lower = value.toLowerCase();
  if (locale === "es") {
    if (lower.startsWith("emotional") || lower.includes("solar plexus") || lower.includes("plexo solar")) return "Emocional";
    if (lower.startsWith("sacral")) return "Sacral";
    if (lower.startsWith("splenic") || lower.includes("spleen") || lower.includes("esplén") || lower.includes("bazo")) return "Esplénica";
    if (lower.startsWith("ego") || lower.includes("heart") || lower.includes("coraz")) return "Ego";
    if (lower.startsWith("self-projected") || lower.startsWith("self projected") || lower.includes("autoproyect")) return "Autoproyectada";
    if (lower.startsWith("mental") || lower.includes("environment") || lower.includes("outer") || lower.includes("entorno")) return "Mental";
    if (lower.startsWith("none") || lower.includes("lunar") || lower.includes("maancyclus")) return "Lunar";
    return value;
  }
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

export function displayStrategy(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || (locale !== "nl" && locale !== "es")) return value;
  const lower = value.toLowerCase();
  if (locale === "es") {
    if (lower.startsWith("wait for the invitation") || lower.startsWith("wait for invitation")) {
      return "Esperar la invitación";
    }
    if (
      lower.startsWith("respond, then inform") ||
      lower.startsWith("to respond (then inform)") ||
      (lower.includes("respond") && lower.includes("inform"))
    ) {
      return "Responder y luego informar";
    }
    if (lower.startsWith("wait to respond") || lower.startsWith("to respond") || lower === "respond") {
      return "Esperar para responder";
    }
    if (lower.startsWith("inform") || lower.startsWith("to inform")) {
      return "Informar antes de actuar";
    }
    if (lower.includes("lunar") || lower.includes("maancyclus")) {
      return "Esperar un ciclo lunar";
    }
    return value;
  }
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

export function displayStrategyShort(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  const lower = value.toLowerCase();
  if (lower.startsWith("wait for the invitation") || lower.startsWith("wait for invitation")) {
    return locale === "nl"
      ? "Wachten op uitnodiging"
      : locale === "es"
        ? "Esperar invitación"
        : "Wait · Invite";
  }
  if (
    lower.startsWith("respond, then inform") ||
    lower.startsWith("to respond (then inform)") ||
    (lower.includes("respond") && lower.includes("inform"))
  ) {
    return locale === "nl"
      ? "Reageren + informeren"
      : locale === "es"
        ? "Responder e informar"
        : "Respond + Inform";
  }
  if (lower.startsWith("wait to respond") || lower.startsWith("to respond") || lower === "respond") {
    return locale === "nl" ? "Reageren" : locale === "es" ? "Responder" : "Respond";
  }
  if (lower.startsWith("inform") || lower.startsWith("to inform")) {
    return locale === "nl" ? "Informeren" : locale === "es" ? "Informar" : "Inform first";
  }
  if (lower.includes("lunar") || lower.includes("maancyclus")) {
    return locale === "nl" ? "Maancyclus" : locale === "es" ? "Ciclo lunar" : "Lunar cycle";
  }
  return value || (locale === "nl" ? "Strategie" : locale === "es" ? "Estrategia" : "Strategy");
}

export function displayDefinition(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value || (locale !== "nl" && locale !== "es")) return value;
  const lower = value.toLowerCase();
  if (locale === "es") {
    if (lower === "none (reflector)" || lower === "no definition" || lower === "none") {
      return "Sin definición (Reflector)";
    }
    if (lower === "single" || lower === "single definition") return "Definición simple";
    if (lower === "split" || lower === "split definition") return "Definición partida";
    if (lower === "triple split" || lower === "triple split definition") return "Definición triple partida";
    if (lower === "quadruple split" || lower === "quadruple split definition") return "Definición cuádruple partida";
    return value;
  }
  if (lower === "none (reflector)" || lower === "no definition" || lower === "none") {
    return "Geen definitie (Reflector)";
  }
  if (lower === "single" || lower === "single definition") return "Enkelvoudige definitie";
  if (lower === "split" || lower === "split definition") return "Gespleten definitie";
  if (lower === "triple split" || lower === "triple split definition") return "Drievoudig gespleten definitie";
  if (lower === "quadruple split" || lower === "quadruple split definition") return "Viervoudig gespleten definitie";
  return value;
}

export function displayDefinitionShort(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  const lower = value.toLowerCase();
  if (lower === "no definition" || lower === "none" || lower === "none (reflector)") {
    return locale === "nl" ? "Open" : locale === "es" ? "Abierta" : "None";
  }
  if (locale === "es") {
    if (lower === "single" || lower === "single definition") return "Simple";
    if (lower === "split" || lower === "split definition") return "Partida";
    if (lower === "triple split" || lower === "triple split definition") return "Triple partida";
    if (lower === "quadruple split" || lower === "quadruple split definition") return "Cuádruple partida";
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

const PLANET_ES_MAP: Record<string, string> = {
  Sun: "Sol",
  Earth: "Tierra",
  Moon: "Luna",
  North_Node: "Nodo Norte",
  "North Node": "Nodo Norte",
  South_Node: "Nodo Sur",
  "South Node": "Nodo Sur",
  Mercury: "Mercurio",
  Venus: "Venus",
  Mars: "Marte",
  Jupiter: "Júpiter",
  Saturn: "Saturno",
  Uranus: "Urano",
  Neptune: "Neptuno",
  Pluto: "Plutón",
};

export function displayPlanet(raw: string, locale: DisplayLocale = "en"): string {
  const value = String(raw || "").trim();
  if (!value) return "";
  if (locale === "nl") return PLANET_NL_MAP[value] || value.replace(/_/g, " ");
  if (locale === "es") return PLANET_ES_MAP[value] || value.replace(/_/g, " ");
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

const VARIABLE_VALUE_ES: Record<VariableKind, Record<string, string>> = {
  digestion: {
    Appetite: "Apetito",
    Taste: "Gusto",
    Thirst: "Sed",
    Touch: "Tacto",
    Sound: "Sonido",
    Light: "Luz",
  },
  environment: {
    Caves: "Cuevas",
    Markets: "Mercados",
    Workshops: "Talleres",
    Mountains: "Montañas",
    Valleys: "Valles",
    Shores: "Costas",
  },
  perspective: {
    Personal: "Personal",
    Possibility: "Posibilidad",
    Power: "Poder",
    Wanting: "Deseo",
    Probability: "Probabilidad",
    Communion: "Comunión",
  },
  motivation: {
    Fear: "Miedo",
    Hope: "Esperanza",
    Desire: "Deseo",
    Need: "Necesidad",
    Guilt: "Culpa",
    Innocence: "Inocencia",
  },
};

export function displayVariableValue(
  kind: VariableKind,
  raw: string,
  locale: DisplayLocale = "en",
): string {
  const value = String(raw || "").trim();
  if (!value || (locale !== "nl" && locale !== "es")) return value;
  if (locale === "es") return VARIABLE_VALUE_ES[kind]?.[value] || value;
  return VARIABLE_VALUE_NL[kind]?.[value] || value;
}

export function displayChannelName(
  gatesOrKey: string | readonly number[],
  fallback = "",
  locale: DisplayLocale = "en",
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
  if (locale === "es" && key && ES_SOUL_CHANNEL_NAMES[key]) return ES_SOUL_CHANNEL_NAMES[key];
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

export type LiteracyCueId =
  | "proto-dial"
  | "proto-moments"
  | "proto-week"
  | "proto-design"
  | "proto-cupboard"
  | "today-move"
  | "today-why"
  | "today-sky"
  | "today-ahead"
  | "chart-bg"
  | "chart-essentials"
  | "chart-centers"
  | "chart-channels"
  | "chart-deeper"
  | "chart-mind"
  | "soul-sig"
  | "soul-spec"
  | "soul-play"
  | "soul-love"
  | "soul-compass";

export type LiteracyStep = {
  id: string;
  railLabel: string;
  title: string;
  how: string;
  why: string;
  /** Jump chip label shown to the user */
  jumpLabel: string;
  /** Element id to scroll to (without #) */
  targetId: string;
  cueId: LiteracyCueId;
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
  railKey: MessageKey;
  titleKey: MessageKey;
  howKey: MessageKey;
  whyKey: MessageKey;
  otherHowKey?: MessageKey;
  otherWhyKey?: MessageKey;
  jumpKey: MessageKey;
  targetId: string;
  cueId: LiteracyCueId;
  deepDiveTab?: LiteracyDeepDiveTab;
  requireMindStyle?: boolean;
};

export const CHART_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "chart-bodygraph",
    railKey: "guide.chart.bg.rail",
    titleKey: "guide.chart.bg.title",
    howKey: "guide.chart.bg.how",
    whyKey: "guide.chart.bg.why",
    otherHowKey: "guide.chart.bg.how.other",
    otherWhyKey: "guide.chart.bg.why.other",
    jumpKey: "guide.chart.bg.jump",
    targetId: "bodygraph",
    cueId: "chart-bg",
  },
  {
    id: "chart-essentials",
    railKey: "guide.chart.essentials.rail",
    titleKey: "guide.chart.essentials.title",
    howKey: "guide.chart.essentials.how",
    whyKey: "guide.chart.essentials.why",
    otherHowKey: "guide.chart.essentials.how.other",
    otherWhyKey: "guide.chart.essentials.why.other",
    jumpKey: "guide.chart.essentials.jump",
    targetId: "deep-dive-type",
    cueId: "chart-essentials",
  },
  {
    id: "chart-centers",
    railKey: "guide.chart.centers.rail",
    titleKey: "guide.chart.centers.title",
    howKey: "guide.chart.centers.how",
    whyKey: "guide.chart.centers.why",
    otherHowKey: "guide.chart.centers.how.other",
    otherWhyKey: "guide.chart.centers.why.other",
    jumpKey: "guide.chart.centers.jump",
    targetId: "centers",
    cueId: "chart-centers",
  },
  {
    id: "chart-channels",
    railKey: "guide.chart.channels.rail",
    titleKey: "guide.chart.channels.title",
    howKey: "guide.chart.channels.how",
    whyKey: "guide.chart.channels.why",
    otherHowKey: "guide.chart.channels.how.other",
    otherWhyKey: "guide.chart.channels.why.other",
    jumpKey: "guide.chart.channels.jump",
    targetId: "channels",
    cueId: "chart-channels",
  },
  {
    id: "chart-deeper",
    railKey: "guide.chart.deeper.rail",
    titleKey: "guide.chart.deeper.title",
    howKey: "guide.chart.deeper.how",
    whyKey: "guide.chart.deeper.why",
    otherHowKey: "guide.chart.deeper.how.other",
    otherWhyKey: "guide.chart.deeper.why.other",
    jumpKey: "guide.chart.deeper.jump",
    targetId: "deep-dive-definition",
    cueId: "chart-deeper",
  },
  {
    id: "chart-mind-style",
    railKey: "guide.chart.mind.rail",
    titleKey: "guide.chart.mind.title",
    howKey: "guide.chart.mind.how",
    whyKey: "guide.chart.mind.why",
    jumpKey: "guide.chart.mind.jump",
    targetId: "mind-style",
    cueId: "chart-mind",
    requireMindStyle: true,
  },
];

export const SOUL_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "soul-signature",
    railKey: "guide.soul.sig.rail",
    titleKey: "guide.soul.sig.title",
    howKey: "guide.soul.sig.how",
    whyKey: "guide.soul.sig.why",
    jumpKey: "guide.soul.sig.jump",
    targetId: "soul-hero",
    cueId: "soul-sig",
  },
  {
    id: "soul-spectrums",
    railKey: "guide.soul.spec.rail",
    titleKey: "guide.soul.spec.title",
    howKey: "guide.soul.spec.how",
    whyKey: "guide.soul.spec.why",
    jumpKey: "guide.soul.spec.jump",
    targetId: "soul-spectrums",
    cueId: "soul-spec",
  },
  {
    id: "soul-playbook",
    railKey: "guide.soul.play.rail",
    titleKey: "guide.soul.play.title",
    howKey: "guide.soul.play.how",
    whyKey: "guide.soul.play.why",
    jumpKey: "guide.soul.play.jump",
    targetId: "soul-cards",
    cueId: "soul-play",
  },
  {
    id: "soul-love",
    railKey: "guide.soul.love.rail",
    titleKey: "guide.soul.love.title",
    howKey: "guide.soul.love.how",
    whyKey: "guide.soul.love.why",
    jumpKey: "guide.soul.love.jump",
    targetId: "soul-chapter-love",
    cueId: "soul-love",
  },
  {
    id: "soul-compass",
    railKey: "guide.soul.compass.rail",
    titleKey: "guide.soul.compass.title",
    howKey: "guide.soul.compass.how",
    whyKey: "guide.soul.compass.why",
    jumpKey: "guide.soul.compass.jump",
    targetId: "soul-compass",
    cueId: "soul-compass",
  },
];

export const PROTOCOLS_LITERACY_I18N: LiteracyStepI18n[] = [
  {
    id: "protocols-dial",
    railKey: "guide.protocols.dial.rail",
    titleKey: "guide.protocols.dial.title",
    howKey: "guide.protocols.dial.how",
    whyKey: "guide.protocols.dial.why",
    jumpKey: "guide.protocols.dial.jump",
    targetId: "protocols-energy-dial",
    cueId: "proto-dial",
  },
  {
    id: "protocols-steps",
    railKey: "guide.protocols.steps.rail",
    titleKey: "guide.protocols.steps.title",
    howKey: "guide.protocols.steps.how",
    whyKey: "guide.protocols.steps.why",
    jumpKey: "guide.protocols.steps.jump",
    targetId: "todays-move",
    cueId: "proto-moments",
  },
  {
    id: "protocols-week",
    railKey: "guide.protocols.week.rail",
    titleKey: "guide.protocols.week.title",
    howKey: "guide.protocols.week.how",
    whyKey: "guide.protocols.week.why",
    jumpKey: "guide.protocols.week.jump",
    targetId: "week-plan",
    cueId: "proto-week",
  },
  {
    id: "protocols-design",
    railKey: "guide.protocols.design.rail",
    titleKey: "guide.protocols.design.title",
    howKey: "guide.protocols.design.how",
    whyKey: "guide.protocols.design.why",
    jumpKey: "guide.protocols.design.jump",
    targetId: "protocols-blueprint-card",
    cueId: "proto-design",
  },
  {
    id: "protocols-cupboard",
    railKey: "guide.protocols.cupboard.rail",
    titleKey: "guide.protocols.cupboard.title",
    howKey: "guide.protocols.cupboard.how",
    whyKey: "guide.protocols.cupboard.why",
    jumpKey: "guide.protocols.cupboard.jump",
    targetId: "shelf",
    cueId: "proto-cupboard",
  },
];
