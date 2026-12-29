/**
 * Pure interactive helpers and bilingual metadata for the upgraded Chart BodyGraph (Proposal 1).
 * Imports locked geometry directly from bodygraphGeometryV2.ts without modifying it.
 */
import {
  CENTER_GATES,
  CENTER_SHAPES,
  CHANNELS,
  GATE_TO_CENTER,
  channelKey,
  splitRoute,
  type GraphChannel,
  type Pt,
} from "@/lib/bodygraphGeometryV2";
import type { CenterKey } from "@/lib/hdCore";
import type { Locale } from "@/lib/i18n/types";

export type ChartLens = "basics" | "openness" | "channels" | "sky" | "arrows";
export type ChartMapLayer = "chart" | "sky" | "variables";
export type ChartTab = "essentials" | "centers" | "channels" | "mind_style";
export type VariableKey = "digestion" | "environment" | "perspective" | "motivation";
export type SignalKey = "strategy" | "authority" | "signature";

export type ChartSelection =
  | { kind: "center"; center: CenterKey }
  | { kind: "channel"; key: string; a: number; b: number }
  | { kind: "gate"; gate: number }
  | { kind: "planet"; side: "design" | "personality"; planet: string }
  | { kind: "variable"; variable: VariableKey }
  | { kind: "signal"; signal: SignalKey };

/** Expanded viewBox so the interactive 13-planet columns flank the silhouette without clipping. */
export const UPGRADED_VIEWBOX = "-64 -4 548 784";

export type CenterLabelSpec = {
  short: string;
  sub?: string;
  pos: Pt;
  size: number;
};

/** Verified interior clear coordinates avoiding all 64 gate chips. */
export const CENTER_LABEL_LAYOUT: Record<CenterKey, CenterLabelSpec> = {
  Head: { short: "HEAD", pos: [210, 50], size: 7.4 },
  Ajna: { short: "AJNA", pos: [210, 148], size: 4.8 },
  Throat: { short: "THROAT", pos: [210, 265], size: 8.2 },
  G: { short: "G", sub: "SELF", pos: [210, 391], size: 12 },
  Heart: { short: "HEART", pos: [319, 442], size: 5.0 },
  Spleen: { short: "SPLEEN", pos: [55, 530], size: 6.4 },
  Sacral: { short: "SACRAL", pos: [210, 537], size: 8.2 },
  Solar_Plexus: { short: "SOLAR", sub: "PLEXUS", pos: [365, 526], size: 5.8 },
  Root: { short: "ROOT", pos: [210, 666], size: 8.2 },
};

/** Shrink a polygon toward its centroid for etched open-center inner frames. */
export function insetPoly(pts: Pt[], factor = 0.8): Pt[] {
  if (!pts.length) return [];
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  cx /= pts.length;
  cy /= pts.length;
  return pts.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]);
}

export function centerCentroid(center: string): Pt {
  const pts = CENTER_SHAPES[center];
  if (!pts || !pts.length) return [210, 394];
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  return [cx / pts.length, cy / pts.length];
}

export function curveMidpoint(samples: Pt[]): Pt {
  if (!samples.length) return [210, 394];
  if (samples.length === 1) return samples[0];
  const [first] = splitRoute(samples);
  return first[first.length - 1] ?? samples[Math.floor(samples.length / 2)];
}

/** Nudge short vertical Head/Ajna-Throat channel pills outward so they never cover Gate 43. */
export function channelBadgeOffset(key: string): Pt {
  if (key === "11-56" || key === "4-63") return [44, 0];
  if (key === "17-62" || key === "47-64") return [-44, 0];
  if (key === "23-43" || key === "24-61") return [40, 0];
  return [0, 0];
}

export type HighlightResult = {
  hasFocus: boolean;
  centers: Set<string>;
  channels: Set<string>;
  gates: Set<number>;
  planets: Set<string>;
};

type ActivationLike = {
  planet?: unknown;
  gate?: unknown;
  line?: unknown;
  label?: unknown;
};

function readGateNumber(row: ActivationLike): number | null {
  const g = Number(row.gate);
  if (Number.isFinite(g) && g > 0) return g;
  const label = String(row.label ?? "");
  if (label.includes(".")) {
    const parsed = Number(label.split(".")[0]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
}

export function computeBodygraphHighlight(args: {
  selection: ChartSelection | null;
  activated: Set<number>;
  activeChannels: Array<{ a: number; b: number; key: string }>;
  hangingGates: Array<{ held?: number; missing?: number }>;
  personality: ActivationLike[];
  design: ActivationLike[];
}): HighlightResult {
  const { selection, activated, activeChannels, hangingGates, personality, design } = args;
  const centers = new Set<string>();
  const channels = new Set<string>();
  const gates = new Set<number>();
  const planets = new Set<string>();

  if (!selection) {
    return { hasFocus: false, centers, channels, gates, planets };
  }

  const addPlanetsForGate = (gate: number) => {
    for (const row of design) {
      if (readGateNumber(row) === gate && row.planet) {
        planets.add(`design:${String(row.planet)}`);
      }
    }
    for (const row of personality) {
      if (readGateNumber(row) === gate && row.planet) {
        planets.add(`personality:${String(row.planet)}`);
      }
    }
  };

  if (selection.kind === "center") {
    centers.add(selection.center);
    for (const gate of CENTER_GATES[selection.center] || []) {
      if (activated.has(gate)) {
        gates.add(gate);
        addPlanetsForGate(gate);
      }
    }
    for (const ch of activeChannels) {
      if (GATE_TO_CENTER[ch.a] === selection.center || GATE_TO_CENTER[ch.b] === selection.center) {
        channels.add(ch.key);
      }
    }
  } else if (selection.kind === "channel") {
    channels.add(selection.key);
    gates.add(selection.a);
    gates.add(selection.b);
    const ca = GATE_TO_CENTER[selection.a];
    const cb = GATE_TO_CENTER[selection.b];
    if (ca) centers.add(ca);
    if (cb) centers.add(cb);
    addPlanetsForGate(selection.a);
    addPlanetsForGate(selection.b);
  } else if (selection.kind === "gate") {
    gates.add(selection.gate);
    const c = GATE_TO_CENTER[selection.gate];
    if (c) centers.add(c);
    addPlanetsForGate(selection.gate);
    for (const [a, b] of CHANNELS) {
      if (a === selection.gate || b === selection.gate) {
        channels.add(channelKey(a, b));
      }
    }
  } else if (selection.kind === "planet") {
    const rows = selection.side === "design" ? design : personality;
    const match = rows.find((row) => String(row.planet || "") === selection.planet);
    if (match) {
      planets.add(`${selection.side}:${selection.planet}`);
      const gate = readGateNumber(match);
      if (gate != null) {
        gates.add(gate);
        const c = GATE_TO_CENTER[gate];
        if (c) centers.add(c);
        for (const ch of activeChannels) {
          if (ch.a === gate || ch.b === gate) {
            channels.add(ch.key);
            gates.add(ch.a);
            gates.add(ch.b);
          }
        }
        for (const h of hangingGates) {
          const held = Number(h.held);
          const missing = Number(h.missing);
          if (held === gate && Number.isFinite(missing) && missing > 0) {
            channels.add(channelKey(held, missing));
          }
        }
      }
    }
  }

  return {
    hasFocus: centers.size > 0 || channels.size > 0 || gates.size > 0 || planets.size > 0,
    centers,
    channels,
    gates,
    planets,
  };
}

export type ActiveChannelSummary = {
  key: string;
  a: number;
  b: number;
  name: string;
  centers: string[];
};

export function normalizeActiveChannels(channels: GraphChannel[], channelNames: Record<string, string>): ActiveChannelSummary[] {
  const out: ActiveChannelSummary[] = [];
  const seen = new Set<string>();
  for (const ch of channels) {
    if (!ch.gates || ch.gates.length < 2) continue;
    const g0 = Number(ch.gates[0]);
    const g1 = Number(ch.gates[1]);
    if (!Number.isFinite(g0) || !Number.isFinite(g1) || g0 === g1) continue;
    const a = Math.min(g0, g1);
    const b = Math.max(g0, g1);
    const key = channelKey(a, b);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      key,
      a,
      b,
      name: (ch.name || "").trim() || channelNames[key] || key,
      centers: ch.centers && ch.centers.length >= 2
        ? ch.centers
        : [GATE_TO_CENTER[a], GATE_TO_CENTER[b]].filter(Boolean),
    });
  }
  return out;
}

export type CircuitFamily = "individual" | "collective" | "tribal" | "integration";

export const CHANNEL_CIRCUIT: Record<string, CircuitFamily> = {
  "1-8": "individual",
  "2-14": "individual",
  "3-60": "individual",
  "4-63": "collective",
  "5-15": "collective",
  "6-59": "tribal",
  "7-31": "collective",
  "9-52": "collective",
  "10-20": "integration",
  "10-34": "individual",
  "10-57": "integration",
  "11-56": "collective",
  "12-22": "individual",
  "13-33": "collective",
  "16-48": "collective",
  "17-62": "collective",
  "18-58": "collective",
  "19-49": "tribal",
  "20-34": "integration",
  "20-57": "integration",
  "21-45": "tribal",
  "23-43": "individual",
  "24-61": "individual",
  "25-51": "individual",
  "26-44": "tribal",
  "27-50": "tribal",
  "28-38": "individual",
  "29-46": "collective",
  "30-41": "collective",
  "32-54": "tribal",
  "34-57": "integration",
  "35-36": "collective",
  "37-40": "tribal",
  "39-55": "individual",
  "42-53": "collective",
  "47-64": "collective",
};

const CIRCUIT_LABEL: Record<CircuitFamily, { en: string; nl: string }> = {
  individual: { en: "Individual", nl: "Individueel" },
  collective: { en: "Collective", nl: "Collectief" },
  tribal: { en: "Tribal", nl: "Tribaal" },
  integration: { en: "Integration", nl: "Integratie" },
};

export function channelCircuitLabel(key: string, locale: Locale): string {
  const family = CHANNEL_CIRCUIT[key] ?? "individual";
  return CIRCUIT_LABEL[family][locale];
}

export type PlanetMeta = {
  name: { en: string; nl: string };
  weight: { en: string; nl: string };
  desc: { en: string; nl: string };
};

export const PLANET_META: Record<string, PlanetMeta> = {
  Sun: {
    name: { en: "Sun", nl: "Zon" },
    weight: { en: "Primary expression (~35% of imprint)", nl: "Hoofduitdrukking (~35% van je profiel)" },
    desc: {
      en: "Core life force and radiant theme. Sets the tone of your Incarnation Cross.",
      nl: "Je centrale levenskracht en uitstraling. Bepaalt de kern van je Incarnation Cross.",
    },
  },
  Earth: {
    name: { en: "Earth", nl: "Aarde" },
    weight: { en: "Grounding balance (~35% of imprint)", nl: "Aardende balans (~35% van je profiel)" },
    desc: {
      en: "Anchors and stabilizes your Sun. Keeps your gifts practical and embodied.",
      nl: "Verankert en stabiliseert je Zon. Houdt je talenten praktisch en belichaamd.",
    },
  },
  North_Node: {
    name: { en: "North Node", nl: "Noordknoop" },
    weight: { en: "Second-half trajectory", nl: "Richting tweede levenshelft" },
    desc: {
      en: "The environments, themes, and allies that open up as you mature.",
      nl: "De omgevingen, thema's en bondgenoten die zich openen naarmate je rijpt.",
    },
  },
  South_Node: {
    name: { en: "South Node", nl: "Zuidknoop" },
    weight: { en: "First-half foundation", nl: "Basis eerste levenshelft" },
    desc: {
      en: "The familiar lens and life backdrop you naturally lean on early.",
      nl: "De vertrouwde blik en achtergrond waar je van nature vroeg op leunt.",
    },
  },
  Moon: {
    name: { en: "Moon", nl: "Maan" },
    weight: { en: "Driving force", nl: "Drijvende kracht" },
    desc: {
      en: "What quietly pulls your focus forward from day to day.",
      nl: "Wat je aandacht van dag tot dag stil vooruit trekt.",
    },
  },
  Mercury: {
    name: { en: "Mercury", nl: "Mercurius" },
    weight: { en: "Communication", nl: "Communicatie" },
    desc: {
      en: "What you are naturally wired to talk about, teach, and translate.",
      nl: "Waar je van nature over praat, onderwijst en verheldert.",
    },
  },
  Venus: {
    name: { en: "Venus", nl: "Venus" },
    weight: { en: "Values & morality", nl: "Waarden & integriteit" },
    desc: {
      en: "How you judge alignment, fairness, and relational integrity.",
      nl: "Hoe je eerlijkheid, afstemming en relationele waarden aanvoelt.",
    },
  },
  Mars: {
    name: { en: "Mars", nl: "Mars" },
    weight: { en: "Immature edge & drive", nl: "Gedrevenheid & groeipunt" },
    desc: {
      en: "Where youthful impatience shows up before wisdom tempers it.",
      nl: "Waar ongeduld opduikt voordat ervaring er rust in brengt.",
    },
  },
  Jupiter: {
    name: { en: "Jupiter", nl: "Jupiter" },
    weight: { en: "Inner law & expansion", nl: "Innerlijke wet & groei" },
    desc: {
      en: "Your personal code: staying aligned here invites steady momentum.",
      nl: "Je persoonlijke kompas: trouw blijven hieraan opent natuurlijke stroom.",
    },
  },
  Saturn: {
    name: { en: "Saturn", nl: "Saturnus" },
    weight: { en: "Mastery & discipline", nl: "Meesterschap & structuur" },
    desc: {
      en: "Lessons that reward patience and penalize shortcuts.",
      nl: "Lessen die geduld belonen en kortere wegen afstraffen.",
    },
  },
  Uranus: {
    name: { en: "Uranus", nl: "Uranus" },
    weight: { en: "Originality & disruption", nl: "Originaliteit & vernieuwing" },
    desc: {
      en: "Where unexpected insight breaks stale patterns.",
      nl: "Waar onverwachte inzichten vaste patronen doorbreken.",
    },
  },
  Neptune: {
    name: { en: "Neptune", nl: "Neptunus" },
    weight: { en: "Intuition & fog", nl: "Intuitie & nevel" },
    desc: {
      en: "Subtle spiritual resonance that clears with honest discernment.",
      nl: "Subtiele resonantie die helder wordt met eerlijk onderscheid.",
    },
  },
  Pluto: {
    name: { en: "Pluto", nl: "Pluto" },
    weight: { en: "Deep truth", nl: "Diepe waarheid" },
    desc: {
      en: "A slow generational current reshaping inner integrity over decades.",
      nl: "Een trage stroming die innerlijke waarheid over decennia vormt.",
    },
  },
};

export const LINE_META: Record<number, { en: string; nl: string }> = {
  1: {
    en: "Line 1 (Investigator): Needs solid foundation and proof before trusting.",
    nl: "Lijn 1 (Investigator): Heeft eerst een stevige basis en bewijs nodig.",
  },
  2: {
    en: "Line 2 (Hermit): Natural gift that shines brightest when called out by others.",
    nl: "Lijn 2 (Hermit): Natuurlijk talent dat opbloeit wanneer anderen het herkennen.",
  },
  3: {
    en: "Line 3 (Martyr): Learns by trial, error, and resilient experimentation.",
    nl: "Lijn 3 (Martyr): Leert door proberen, bijsturen en veerkrachtig ervaren.",
  },
  4: {
    en: "Line 4 (Opportunist): Opens doors through warmth, trust, and close networks.",
    nl: "Lijn 4 (Opportunist): Opent deuren via warmte, vertrouwen en je netwerk.",
  },
  5: {
    en: "Line 5 (Heretic): Projected on to deliver practical solutions under pressure.",
    nl: "Lijn 5 (Heretic): Anderen verwachten praktische oplossingen wanneer het spannend wordt.",
  },
  6: {
    en: "Line 6 (Role Model): Matures through three life chapters into lived wisdom.",
    nl: "Lijn 6 (Role Model): Groeit in drie levensfasen naar doorleefde wijsheid.",
  },
};

export function strategyShortLabel(strategy: string, locale: Locale): string {
  const s = strategy.trim();
  const lower = s.toLowerCase();
  if (lower.startsWith("wait for the invitation") || lower.startsWith("wait for invitation")) {
    return locale === "nl" ? "Wacht · Uitnodiging" : "Wait · Invite";
  }
  if (
    lower.startsWith("respond, then inform") ||
    lower.startsWith("to respond (then inform)") ||
    (lower.includes("respond") && lower.includes("inform"))
  ) {
    return locale === "nl" ? "Reageer + Informeer" : "Respond + Inform";
  }
  if (lower.startsWith("wait to respond") || lower.startsWith("to respond")) {
    return locale === "nl" ? "Reageer" : "Respond";
  }
  if (lower.startsWith("inform") || lower.startsWith("to inform")) {
    return locale === "nl" ? "Informeer eerst" : "Inform first";
  }
  if (lower.includes("lunar")) {
    return locale === "nl" ? "Maancyclus" : "Lunar cycle";
  }
  return s || (locale === "nl" ? "Strategie" : "Strategy");
}

export function authorityShortLabel(authority: string): string {
  const lower = authority.trim().toLowerCase();
  if (lower.startsWith("emotional")) return "Emotional";
  if (lower.startsWith("mental")) return "Mental";
  if (lower.startsWith("ego")) return "Ego";
  if (lower.startsWith("none") || lower.includes("lunar")) return "Lunar";
  return authority;
}

export function typeSignatureInfo(typeName: string, locale: Locale): {
  short: string;
  full: string;
  summary: string;
} {
  if (typeName === "Projector") {
    return locale === "nl"
      ? {
          short: "Succes",
          full: "Succes / Bitterheid",
          summary: "Succes voelt als echt gezien en gewaardeerd worden zonder uitputting. Bitterheid waarschuwt dat je ongevraagd energie gaf.",
        }
      : {
          short: "Success",
          full: "Success / Bitterness",
          summary: "Success feels like being deeply seen and impactful without depletion. Bitterness flags pushing uninvited.",
        };
  }
  if (typeName === "Manifesting Generator") {
    return locale === "nl"
      ? {
          short: "Voldoening",
          full: "Voldoening & Rust",
          summary: "Voldoening en rust komen na creatief werk op een echt ja. Frustratie en boosheid wijzen op haast zonder signaal.",
        }
      : {
          short: "Satisfaction",
          full: "Satisfaction & Peace",
          summary: "Satisfaction and peace arrive after responding to real sparks and informing before pivoting.",
        };
  }
  if (typeName === "Generator") {
    return locale === "nl"
      ? {
          short: "Voldoening",
          full: "Voldoening / Frustratie",
          summary: "Voldoening komt wanneer je energie opgaat aan werk dat je buik echt aanzet. Frustratie wijst op forceren.",
        }
      : {
          short: "Satisfaction",
          full: "Satisfaction / Frustration",
          summary: "Satisfaction arrives when your energy empties into work that lights up your gut. Frustration flags forcing.",
        };
  }
  if (typeName === "Manifestor") {
    return locale === "nl"
      ? {
          short: "Rust",
          full: "Rust / Boosheid",
          summary: "Rust betekent vrije ruimte voor je initiatief. Boosheid waarschuwt voor weerstand wanneer anderen niet meegenomen zijn.",
        }
      : {
          short: "Peace",
          full: "Peace / Anger",
          summary: "Peace signals unblocked creative initiative. Anger flags friction from moving without informing.",
        };
  }
  return locale === "nl"
    ? {
        short: "Verrassing",
        full: "Verrassing / Teleurstelling",
        summary: "Verrassing en verwondering tonen dat je op de juiste plek bent. Teleurstelling wijst op een uitputtende omgeving.",
      }
    : {
        short: "Surprise",
        full: "Surprise / Disappointment",
        summary: "Surprise and wonder mean you are in the right place. Disappointment signals a draining environment.",
      };
}

export function definitionShortLabel(definition: string, locale: Locale): string {
  const d = definition.trim();
  if (!d) return "";
  const lower = d.toLowerCase();
  if (lower === "no definition" || lower === "none" || lower === "none (reflector)") {
    return locale === "nl" ? "Open" : "None";
  }
  if (locale === "nl") {
    if (d === "Single") return "Enkel";
    if (d === "Split") return "Split";
    if (d === "Triple Split") return "3-split";
    if (d === "Quadruple Split") return "4-split";
  }
  return d;
}
