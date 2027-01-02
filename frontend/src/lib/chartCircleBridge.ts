/**
 * Pure client-side circle intelligence & relational bridge helpers for Chart Round 2.
 * Reuses soulEnergyCompass mechanics and bodygraphGeometryV2 with zero extra API calls.
 */
import type { SavedChartRow } from "@/lib/api";
import {
  CHANNEL_NAMES,
  CHANNELS,
  GATE_TO_CENTER,
  channelKey,
  joiningGates,
  type GraphChannel,
} from "@/lib/bodygraphGeometryV2";
import { displayCenter, type CenterKey, type DisplayLocale } from "@/lib/hdCore";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import type { Locale } from "@/lib/i18n/types";
import {
  computeCompassCoordinates,
  extractChartMechanics,
  type CompassQuadrant,
} from "@/lib/soulEnergyCompass";
import { soulPersonDisplayName } from "@/lib/soulPairNames";

export type CenterContrast = {
  grounded: string;
  amplified: string;
};

export const OPEN_CENTER_CONTRAST: Record<CenterKey, { en: CenterContrast; nl: CenterContrast; es: CenterContrast }> = {
  Head: {
    en: {
      grounded: "Curious without urgency",
      amplified: "Spinning on borrowed thoughts",
    },
    nl: {
      grounded: "Nieuwsgierig zonder haast",
      amplified: "Malen om andermans vragen",
    },
    es: {
      grounded: "Curiosidad sin urgencia",
      amplified: "Dando vueltas a ideas prestadas",
    },
  },
  Ajna: {
    en: {
      grounded: "Holding perspectives lightly",
      amplified: "Forcing certainty too soon",
    },
    nl: {
      grounded: "Perspectieven losjes zien",
      amplified: "Te snel zekerheid forceren",
    },
    es: {
      grounded: "Sostener perspectivas con ligereza",
      amplified: "Forzar certezas antes de tiempo",
    },
  },
  Throat: {
    en: {
      grounded: "Quiet until invited to speak",
      amplified: "Rushing words for attention",
    },
    nl: {
      grounded: "Stil tot het juiste moment",
      amplified: "Haasten om gehoord te worden",
    },
    es: {
      grounded: "Silencio hasta que inviten a hablar",
      amplified: "Apresurar palabras buscando atención",
    },
  },
  G: {
    en: {
      grounded: "Right place, right people",
      amplified: "Chasing one fixed identity",
    },
    nl: {
      grounded: "Juiste plek, juiste mensen",
      amplified: "Eén vast pad najagen",
    },
    es: {
      grounded: "Lugar adecuado, personas adecuadas",
      amplified: "Perseguir una identidad fija",
    },
  },
  Heart: {
    en: {
      grounded: "Nothing to prove, steady pace",
      amplified: "Overpromising for approval",
    },
    nl: {
      grounded: "Niets te bewijzen, rustig tempo",
      amplified: "Te veel beloven voor erkenning",
    },
    es: {
      grounded: "Nada que demostrar, ritmo sereno",
      amplified: "Prometer de más por aprobación",
    },
  },
  Solar_Plexus: {
    en: {
      grounded: "Calm observer of moods",
      amplified: "Avoiding truth to keep peace",
    },
    nl: {
      grounded: "Kalm observeren van stemming",
      amplified: "Waarheid mijden voor de vrede",
    },
    es: {
      grounded: "Observar estados de ánimo en calma",
      amplified: "Evitar la verdad para mantener la paz",
    },
  },
  Sacral: {
    en: {
      grounded: "Knowing when enough is enough",
      amplified: "Grinding past natural fatigue",
    },
    nl: {
      grounded: "Weten wanneer het genoeg is",
      amplified: "Doorgaan voorbij gezonde grens",
    },
    es: {
      grounded: "Saber cuándo es suficiente",
      amplified: "Seguir más allá del cansancio natural",
    },
  },
  Spleen: {
    en: {
      grounded: "Letting go cleanly when done",
      amplified: "Clinging to outdated safety",
    },
    nl: {
      grounded: "Helder loslaten wat klaar is",
      amplified: "Vasthouden aan oude zekerheid",
    },
    es: {
      grounded: "Soltar con claridad cuando algo termina",
      amplified: "Aferrarse a una seguridad del pasado",
    },
  },
  Root: {
    en: {
      grounded: "Grounded pace under deadlines",
      amplified: "Sprinting to empty the list",
    },
    nl: {
      grounded: "Rustig tempo onder deadlines",
      amplified: "Haasten om alles weg te werken",
    },
    es: {
      grounded: "Ritmo firme ante los plazos",
      amplified: "Correr para vaciar la lista",
    },
  },
};

export function openCenterContrast(center: CenterKey, locale: DisplayLocale): CenterContrast {
  const row = OPEN_CENTER_CONTRAST[center];
  return locale === "es" ? row.es : locale === "nl" ? row.nl : row.en;
}

export type CircleGateBridgeHit = {
  personId: number;
  name: string;
  isPartner: boolean;
  isSelf: boolean;
  gate: number;
  channelKey: string;
  channelName: string;
  bridgesSplit: boolean;
};

export type CircleCenterDefinerHit = {
  personId: number;
  name: string;
  isPartner: boolean;
  isSelf: boolean;
};

function isSelfSlot(row: SavedChartRow): boolean {
  return row.slot_kind !== "friend";
}

function localizedChName(key: string, fallback: string, locale: DisplayLocale): string {
  if (locale === "es" && ES_SOUL_CHANNEL_NAMES[key]) return ES_SOUL_CHANNEL_NAMES[key];
  if (locale === "nl" && NL_SOUL_CHANNEL_NAMES[key]) return NL_SOUL_CHANNEL_NAMES[key];
  return fallback || CHANNEL_NAMES[key] || key;
}

function sortCircleHits<T extends { isSelf: boolean; isPartner: boolean; name: string }>(
  list: T[],
): T[] {
  return [...list].sort((a, b) => {
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    if (a.isPartner !== b.isPartner) return a.isPartner ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

function formatName(row: SavedChartRow, personFallback: string, youLabel: string): string {
  if (isSelfSlot(row)) return youLabel;
  return soulPersonDisplayName(row.label, personFallback);
}

/**
 * Scan savedPeople already in memory to find who holds `targetMissingGate`
 * and would complete a hanging gate or split bridge for the chart being viewed.
 */
export function findCircleGateBridges(args: {
  targetMissingGate: number;
  channelKey: string;
  channelName: string;
  isSplitBridge: boolean;
  currentChartId: number | null;
  savedPeople: readonly SavedChartRow[];
  personFallback: string;
  youLabel: string;
}): CircleGateBridgeHit[] {
  const {
    targetMissingGate,
    channelKey: chKey,
    channelName,
    isSplitBridge,
    currentChartId,
    savedPeople,
    personFallback,
    youLabel,
  } = args;

  const hits: CircleGateBridgeHit[] = [];
  for (const row of savedPeople) {
    if (currentChartId != null && row.id === currentChartId) continue;
    const mech = extractChartMechanics(row);
    if (!mech.gates.has(targetMissingGate)) continue;
    const selfFlag = isSelfSlot(row);
    hits.push({
      personId: row.id,
      name: formatName(row, personFallback, youLabel),
      isPartner: row.role === "partner",
      isSelf: selfFlag,
      gate: targetMissingGate,
      channelKey: chKey,
      channelName,
      bridgesSplit: isSplitBridge,
    });
  }
  return sortCircleHits(hits);
}

/**
 * Scan savedPeople already in memory to find who defines an open center.
 */
export function findCircleCenterDefiners(args: {
  center: CenterKey;
  currentChartId: number | null;
  savedPeople: readonly SavedChartRow[];
  personFallback: string;
  youLabel: string;
}): CircleCenterDefinerHit[] {
  const { center, currentChartId, savedPeople, personFallback, youLabel } = args;
  const hits: CircleCenterDefinerHit[] = [];
  for (const row of savedPeople) {
    if (currentChartId != null && row.id === currentChartId) continue;
    const mech = extractChartMechanics(row);
    if (!mech.definedCenters.has(center)) continue;
    hits.push({
      personId: row.id,
      name: formatName(row, personFallback, youLabel),
      isPartner: row.role === "partner",
      isSelf: isSelfSlot(row),
    });
  }
  return sortCircleHits(hits);
}

export type RelationalBridgeChip = {
  id: string;
  kind: "gate" | "channel" | "center";
  gate?: number;
  channelKey?: string;
  a?: number;
  b?: number;
  center?: CenterKey;
  isSpark: boolean;
  isSplitBridge?: boolean;
  label: string;
};

export type RelationalBridgeSummary = {
  quadrant: CompassQuadrant;
  quadrantLabel: string;
  headline: string;
  chips: RelationalBridgeChip[];
  highlightGates: number[];
  highlightChannels: string[];
  otherName: string;
};

const QUADRANT_LABELS: Record<CompassQuadrant, { en: string; nl: string; es: string }> = {
  magnetic_allies: { en: "Magnetic Allies", nl: "Magnetische bondgenoten", es: "Alianzas magnéticas" },
  safe_harbors: { en: "Safe Harbors", nl: "Veilige havens", es: "Refugios seguros" },
  wildcards: { en: "Wildcards", nl: "Wildcards", es: "Comodines" },
  mirrors: { en: "Mirrors", nl: "Spiegels", es: "Espejos" },
};

function readGraphChannels(gates: ReadonlySet<number>): GraphChannel[] {
  const list: GraphChannel[] = [];
  for (const [a, b] of CHANNELS) {
    if (gates.has(a) && gates.has(b)) {
      const k = channelKey(a, b);
      list.push({
        gates: [a, b],
        name: CHANNEL_NAMES[k] || k,
        centers: [GATE_TO_CENTER[a], GATE_TO_CENTER[b]].filter(Boolean),
      });
    }
  }
  return list;
}

function safeNameReplace(template: string, name: string): string {
  return template.replaceAll("{name}", () => name);
}

/**
 * Compute a concise, deterministic "With your chart" relational bridge summary
 * purely client-side using computeCompassCoordinates. Zero extra API calls.
 */
export function buildRelationalBridgeSummary(args: {
  selfRow: SavedChartRow;
  otherRow: SavedChartRow;
  locale: DisplayLocale;
  personFallback: string;
}): RelationalBridgeSummary {
  const { selfRow, otherRow, locale, personFallback } = args;
  const otherName = soulPersonDisplayName(otherRow.label, personFallback);
  const selfMech = extractChartMechanics(selfRow);
  const otherMech = extractChartMechanics(otherRow);
  const coords = computeCompassCoordinates(selfRow, otherRow);
  const { analysis, quadrant } = coords;

  const selfChannels = readGraphChannels(selfMech.gates);
  const selfJoins = joiningGates(
    Array.from(selfMech.definedCenters),
    selfChannels,
    Array.from(selfMech.gates),
  );
  const splitBridgeHit =
    selfJoins.find((j) => otherMech.gates.has(j.gate)) ?? null;

  const emList = analysis.roles.electromagnetic;
  const compList = analysis.roles.companionship;
  const compromiseList = analysis.roles.compromise;
  const emCount = emList.length;
  const compCount = compList.length;

  const statTailParts: string[] = [];
  if (emCount > 0) {
    statTailParts.push(
      locale === "es"
        ? emCount === 1
          ? "1 chispa"
          : `${emCount} chispas`
        : locale === "nl"
          ? emCount === 1
            ? "1 vonk"
            : `${emCount} vonken`
          : emCount === 1
            ? "1 spark"
            : `${emCount} sparks`,
    );
  }
  if (compCount > 0) {
    statTailParts.push(
      locale === "es"
        ? compCount === 1
          ? "1 compartido"
          : `${compCount} compartidos`
        : locale === "nl"
          ? `${compCount} gedeeld`
          : `${compCount} shared`,
    );
  }
  const statTail = statTailParts.length ? ` · ${statTailParts.join(", ")}` : "";

  let headline = "";
  if (analysis.bridgesSelfSplit && splitBridgeHit) {
    headline = safeNameReplace(
      locale === "es"
        ? `{name} une tu división a través de la Puerta ${splitBridgeHit.gate}`
        : locale === "nl"
          ? `{name} overbrugt jouw splitsing via Poort ${splitBridgeHit.gate}`
          : `{name} bridges your Split via Gate ${splitBridgeHit.gate}`,
      otherName,
    ) + statTail;
  } else if (splitBridgeHit) {
    headline = safeNameReplace(
      locale === "es"
        ? `{name} aporta la Puerta ${splitBridgeHit.gate} hacia tu división`
        : locale === "nl"
          ? `{name} reikt Poort ${splitBridgeHit.gate} aan voor jouw splitsing`
          : `{name} holds Gate ${splitBridgeHit.gate} toward your Split`,
      otherName,
    ) + statTail;
  } else if (emCount > 0) {
    const firstSpark = localizedChName(emList[0].key, emList[0].name, locale);
    headline = safeNameReplace(
      locale === "es"
        ? emCount === 1
          ? `1 chispa magnética con {name}: ${firstSpark}`
          : `${emCount} chispas magnéticas con {name}`
        : locale === "nl"
          ? emCount === 1
            ? `1 magnetische vonk met {name}: ${firstSpark}`
            : `${emCount} magnetische vonken met {name}`
          : emCount === 1
            ? `1 magnetic spark with {name}: ${firstSpark}`
            : `${emCount} magnetic sparks with {name}`,
      otherName,
    );
    if (emCount > 1 && compCount > 0) {
      headline +=
        locale === "es"
          ? ` · ${compCount} ${compCount === 1 ? "compartido" : "compartidos"}`
          : locale === "nl"
            ? ` · ${compCount} gedeeld`
            : ` · ${compCount} shared`;
    }
  } else if (compCount > 0) {
    const firstShared = localizedChName(compList[0].key, compList[0].name, locale);
    headline = safeNameReplace(
      locale === "es"
        ? `Ritmo compartido con {name} en ${firstShared}`
        : locale === "nl"
          ? `Gedeeld ritme met {name} in ${firstShared}`
          : `Shared rhythm with {name} in ${firstShared}`,
      otherName,
    );
  } else if (analysis.openMotorActivations.length > 0) {
    const motorKey = analysis.openMotorActivations[0];
    const motor = displayCenter(motorKey, locale);
    headline = safeNameReplace(
      locale === "es"
        ? `{name} activa tu ${motor} ${motorKey === "Root" ? "abierta" : "abierto"}`
        : locale === "nl"
          ? `{name} activeert jouw open ${motor}`
          : `{name} activates your open ${motor}`,
      otherName,
    );
  } else if (otherMech.definedCenters.size === 0) {
    const n = selfMech.definedCenters.size;
    headline =
      locale === "es"
        ? `Espejo Reflector · refleja tus ${n} centros definidos`
        : locale === "nl"
          ? `Reflector-spiegel · weerspiegelt jouw ${n} gedefinieerde centra`
          : `Reflector mirror · samples all ${n} of your defined centers`;
  } else {
    headline = safeNameReplace(
      locale === "es"
        ? `Espacio tranquilo y abierto con {name}`
        : locale === "nl"
          ? `Rustig, open speelveld met {name}`
          : `Calm open field with {name}`,
      otherName,
    );
  }

  const chips: RelationalBridgeChip[] = [];
  const highlightGates = new Set<number>();
  const highlightChannels = new Set<string>();

  if (splitBridgeHit) {
    const splitChKey = channelKey(splitBridgeHit.from, splitBridgeHit.to);
    chips.push({
      id: `split-${splitBridgeHit.gate}`,
      kind: "gate",
      gate: splitBridgeHit.gate,
      channelKey: splitChKey,
      isSpark: false,
      isSplitBridge: true,
      label:
        locale === "es"
          ? `✦ Puerta ${splitBridgeHit.gate} · Puerta puente`
          : locale === "nl"
            ? `✦ Poort ${splitBridgeHit.gate} · Brugpoort`
            : `✦ Gate ${splitBridgeHit.gate} · Split bridge`,
    });
    highlightGates.add(splitBridgeHit.gate);
    highlightChannels.add(splitChKey);
  }

  if (emList.length > 0 && chips.length < 3) {
    const ch = emList[0];
    chips.push({
      id: `spark-${ch.key}`,
      kind: "channel",
      channelKey: ch.key,
      a: ch.gates[0],
      b: ch.gates[1],
      isSpark: true,
      label:
        locale === "es"
          ? `⚡ ${ch.key} · Chispa`
          : locale === "nl"
            ? `⚡ ${ch.key} · Vonk`
            : `⚡ ${ch.key} · Spark`,
    });
    highlightChannels.add(ch.key);
    if (otherMech.gates.has(ch.gates[0])) highlightGates.add(ch.gates[0]);
    if (otherMech.gates.has(ch.gates[1])) highlightGates.add(ch.gates[1]);
  }

  if (analysis.openMotorActivations.length > 0 && !splitBridgeHit && chips.length < 3) {
    const motorKey = analysis.openMotorActivations[0] as CenterKey;
    const motorLabel = displayCenter(motorKey, locale);
    chips.push({
      id: `motor-${motorKey}`,
      kind: "center",
      center: motorKey,
      isSpark: true,
      label:
        locale === "es"
          ? motorKey === "Root"
            ? "◆ Activa tu Raíz abierta"
            : `◆ Activa tu ${motorLabel} abierto`
          : locale === "nl"
            ? `◆ Vult open ${motorLabel}`
            : `◆ Defines open ${motorLabel}`,
    });
  }

  if (compList.length > 0 && chips.length < 3) {
    const ch = compList[0];
    chips.push({
      id: `shared-${ch.key}`,
      kind: "channel",
      channelKey: ch.key,
      a: ch.gates[0],
      b: ch.gates[1],
      isSpark: false,
      label:
        locale === "es"
          ? `◎ ${ch.key} · Compartido`
          : locale === "nl"
            ? `◎ ${ch.key} · Gedeeld`
            : `◎ ${ch.key} · Shared`,
    });
    highlightChannels.add(ch.key);
    highlightGates.add(ch.gates[0]);
    highlightGates.add(ch.gates[1]);
  }

  if (compromiseList.length > 0 && chips.length < 3) {
    const ch = compromiseList[0];
    chips.push({
      id: `edge-${ch.key}`,
      kind: "channel",
      channelKey: ch.key,
      a: ch.gates[0],
      b: ch.gates[1],
      isSpark: false,
      label:
        locale === "es"
          ? `⇄ ${ch.key} · Contraste`
          : locale === "nl"
            ? `⇄ ${ch.key} · Groeirand`
            : `⇄ ${ch.key} · Edge`,
    });
    highlightChannels.add(ch.key);
    if (otherMech.gates.has(ch.gates[0])) highlightGates.add(ch.gates[0]);
    if (otherMech.gates.has(ch.gates[1])) highlightGates.add(ch.gates[1]);
  }

  if (otherMech.definedCenters.size === 0 && chips.length < 3) {
    chips.push({
      id: "mirror-open",
      kind: "center",
      center: "G",
      isSpark: false,
      label: locale === "es" ? "◌ 9 antenas abiertas" : locale === "nl" ? "◌ 9 open antennes" : "◌ 9 open antennae",
    });
    const firstGate = Array.from(otherMech.gates).sort((x, y) => x - y)[0];
    if (firstGate != null && chips.length < 3) {
      chips.push({
        id: `mirror-gate-${firstGate}`,
        kind: "gate",
        gate: firstGate,
        isSpark: false,
        label: locale === "es" ? `Puerta ${firstGate}` : locale === "nl" ? `Poort ${firstGate}` : `Gate ${firstGate}`,
      });
      highlightGates.add(firstGate);
    }
  }

  return {
    quadrant,
    quadrantLabel: QUADRANT_LABELS[quadrant][locale],
    headline,
    chips,
    highlightGates: Array.from(highlightGates),
    highlightChannels: Array.from(highlightChannels),
    otherName,
  };
}
