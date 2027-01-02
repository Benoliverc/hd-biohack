/**
 * Today's sky on the Chart.
 *
 * Default is off. A first visit stays a quiet natal read. The toggle sits on
 * the chart so the layer can be found, and one tap turns it on. The choice is
 * not stored, so the next visit starts off again. Switching charts also
 * returns the toggle to off.
 *
 * Marks come only from the GET /transits/today overlay: transit_gates and
 * bridged_channels. A transit gate is not drawn unless that list includes it.
 * A channel is not drawn as a sky bridge unless bridged_channels includes it.
 * Sky bridges are not natal always-on channels.
 */
import {
  CHANNEL_NAMES,
  CURVE_BY_KEY,
  GATES,
  channelKey,
} from "@/lib/bodygraphGeometryV2";

export const TODAY_SKY_DEFAULT_ON = false;

/** Dashed sage stroke. Not the solid natal bridge, the hanging fade, or the joining dash. */
export const SKY_BRIDGE_DASH = "6 3.5";
export const SKY_BRIDGE_WIDTH = 3.4;
export const SKY_BRIDGE_HALO_WIDTH = 7.2;
export const SKY_STROKE = "var(--v9-sage-stroke)";

/** Pale casing under sky bridges, rings, and chips. The open-top token, not a new color. */
export const SKY_HALO_STROKE = "var(--v9-open-top)";

export const SKY_RING_RADIUS = 14.2;
export const SKY_RING_WIDTH = 2.4;
export const SKY_RING_HALO_WIDTH = 5.6;

export const SKY_CHIP_RADIUS = 11.4;
export const SKY_CHIP_WIDTH = 2.6;
export const SKY_CHIP_HALO_WIDTH = 5.8;

export type TodaySkyStatus = "unavailable" | "loading" | "ready" | "error";

export type TodaySkyBridgeRow = {
  gates?: number[];
  name?: string;
};

export type TodaySkyOverlay = {
  transit_gates?: number[];
  bridged_channels?: TodaySkyBridgeRow[];
};

export type SkyBridgeMark = {
  key: string;
  a: number;
  b: number;
  name: string;
};

export type SkyMarks = {
  transitGates: number[];
  bridges: SkyBridgeMark[];
};

const EMPTY_MARKS: SkyMarks = { transitGates: [], bridges: [] };

function finiteGate(value: unknown): number | null {
  const gate = Number(value);
  if (!Number.isInteger(gate) || gate <= 0) return null;
  return gate;
}

/** Gates and bridges the overlay itself names. Nothing is inferred. */
export function skyMarks(overlay: TodaySkyOverlay | null | undefined): SkyMarks {
  if (!overlay) return EMPTY_MARKS;
  const gates = new Set<number>();
  for (const value of overlay.transit_gates ?? []) {
    const gate = finiteGate(value);
    if (gate != null && GATES[gate]) gates.add(gate);
  }
  const bridges: SkyBridgeMark[] = [];
  const seen = new Set<string>();
  for (const row of overlay.bridged_channels ?? []) {
    const listed = row?.gates ?? [];
    if (listed.length < 2) continue;
    const first = finiteGate(listed[0]);
    const second = finiteGate(listed[1]);
    if (first == null || second == null || first === second) continue;
    const key = channelKey(first, second);
    if (!CURVE_BY_KEY[key] || seen.has(key)) continue;
    seen.add(key);
    const a = Math.min(first, second);
    const b = Math.max(first, second);
    const name = (row.name || "").trim() || CHANNEL_NAMES[key] || "";
    bridges.push({ key, a, b, name });
  }
  return {
    transitGates: Array.from(gates).sort((a, b) => a - b),
    bridges,
  };
}

export type TodaySkyCopy = {
  toggle: string;
  showAria: string;
  hideAria: string;
  skyGate: string;
  skyGateHint: string;
  skyBridge: string;
  skyBridgeHint: string;
  skyGateTitle: (gate: number) => string;
  skyBridgeTitle: (bridge: SkyBridgeMark) => string;
  empty: string;
  needsSaved: string;
  loading: string;
  error: string;
};

const EN: TodaySkyCopy = {
  toggle: "Today's sky",
  showAria: "Show Today's sky on this chart",
  hideAria: "Hide Today's sky on this chart",
  skyGate: "Sky gate",
  skyGateHint:
    "In the sky today. Not a gate in this chart unless a Personality or Design chip is already there.",
  skyBridge: "Sky bridge",
  skyBridgeHint:
    "The sky completes this channel for now. It is not an always-on channel in your chart.",
  skyGateTitle: (gate) =>
    `Sky gate ${gate}. In the sky today, not always on in this chart.`,
  skyBridgeTitle: (bridge) => {
    const named = bridge.name ? ` ${bridge.name}` : "";
    return `Sky bridge ${bridge.a}-${bridge.b}${named}. The sky completes this for now. Not an always-on channel in this chart.`;
  },
  empty: "No sky gates or sky bridges on this chart right now.",
  needsSaved: "Today's sky needs a saved chart.",
  loading: "Loading today's sky.",
  error: "Today's sky did not load. This chart is still the natal chart.",
};

const NL: TodaySkyCopy = {
  toggle: "Hemel van vandaag",
  showAria: "Toon de hemel van vandaag op deze chart",
  hideAria: "Verberg de hemel van vandaag op deze chart",
  skyGate: "Hemelpoort",
  skyGateHint:
    "In de hemel vandaag. Geen poort in deze chart, tenzij er al een Personality- of Design-chip staat.",
  skyBridge: "Hemelbrug",
  skyBridgeHint:
    "De hemel maakt dit kanaal nu compleet. Het is geen kanaal dat altijd aanstaat in je chart.",
  skyGateTitle: (gate) =>
    `Hemelpoort ${gate}. In de hemel vandaag, niet altijd aan in deze chart.`,
  skyBridgeTitle: (bridge) => {
    const named = bridge.name ? ` ${bridge.name}` : "";
    return `Hemelbrug ${bridge.a}-${bridge.b}${named}. De hemel maakt dit nu compleet. Geen kanaal dat altijd aanstaat in deze chart.`;
  },
  empty: "Nu geen hemelpoorten of hemelbruggen op deze chart.",
  needsSaved: "De hemel van vandaag heeft een opgeslagen chart nodig.",
  loading: "De hemel van vandaag wordt geladen.",
  error: "De hemel van vandaag kon niet geladen worden. Deze chart blijft de geboortechart.",
};

const ES: TodaySkyCopy = {
  toggle: "El cielo de hoy",
  showAria: "Mostrar el cielo de hoy en esta carta",
  hideAria: "Ocultar el cielo de hoy en esta carta",
  skyGate: "Puerta celeste",
  skyGateHint: "Activa hoy en el cielo. No es una puerta de esta carta, salvo que ya exista una activación de Personalidad o de Diseño allí.",
  skyBridge: "Puente celeste",
  skyBridgeHint: "El cielo completa este canal por ahora. No es un canal siempre activo en tu carta.",
  skyGateTitle: (gate) =>
    `Puerta celeste ${gate}. Activa hoy en el cielo, no siempre activa en esta carta.`,
  skyBridgeTitle: (bridge) => {
    const named = bridge.name ? ` ${bridge.name}` : "";
    return `Puente celeste ${bridge.a}-${bridge.b}${named}. El cielo lo completa por ahora. No es un canal siempre activo en esta carta.`;
  },
  empty: "No hay puertas celestes ni puentes celestes en esta carta ahora mismo.",
  needsSaved: "El cielo de hoy necesita una carta guardada.",
  loading: "Cargando el cielo de hoy.",
  error: "No se pudo cargar el cielo de hoy. Esta carta sigue siendo la carta natal.",
};

export function todaySkyCopy(locale: string): TodaySkyCopy {
  if (locale === "es") return ES;
  return locale === "nl" ? NL : EN;
}

export function todaySkyHint(
  copy: TodaySkyCopy,
  kind: "gate" | "bridge",
  name: string,
): string {
  if (!name) return kind === "gate" ? copy.skyGateHint : copy.skyBridgeHint;
  if (kind === "gate") {
    return localeGateHint(copy, name);
  }
  return localeBridgeHint(copy, name);
}

function localeGateHint(copy: TodaySkyCopy, name: string): string {
  if (copy === ES) {
    return `Activa hoy en el cielo. No es una puerta en la carta de ${name}, salvo que ya exista una activación de Personalidad o de Diseño allí.`;
  }
  if (copy === NL) {
    return `In de hemel vandaag. Geen gate in de chart van ${name}, tenzij er al een Personality- of Design-chip staat.`;
  }
  return `In the sky today. Not a gate in the chart of ${name} unless a Personality or Design chip is already there.`;
}

function localeBridgeHint(copy: TodaySkyCopy, name: string): string {
  if (copy === ES) {
    return `El cielo completa este canal por ahora. No es un canal siempre activo en la carta de ${name}.`;
  }
  if (copy === NL) {
    return `De hemel maakt dit kanaal nu compleet. Het is geen kanaal dat altijd aanstaat in de chart van ${name}.`;
  }
  return `The sky completes this channel for now. It is not an always-on channel in the chart of ${name}.`;
}
