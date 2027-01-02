/**
 * Deterministic Energy Compass engine for Soul.
 * Computes Human Design composite mechanics (36 channels, 4 channel roles,
 * bridge gates, shared centers, open-motor activations, grounding anchors)
 * directly from saved chart JSON so the Compass needs zero extra API calls.
 */
import type { SavedChartRow } from "./api";
import { CHANNELS, CHANNEL_NAMES, GATE_TO_CENTER } from "./bodygraphGeometryV2";
import type { DisplayLocale } from "./hdCore";
import { quietTypeProfile, soulPersonDisplayName } from "./soulPairNames";

export type CompassQuadrant =
  | "magnetic_allies"
  | "safe_harbors"
  | "wildcards"
  | "mirrors";

export const COMPASS_QUADRANTS: readonly CompassQuadrant[] = [
  "magnetic_allies",
  "safe_harbors",
  "wildcards",
  "mirrors",
] as const;

export const COMPASS_MOTORS = new Set<string>([
  "Sacral",
  "Solar_Plexus",
  "Heart",
  "Root",
]);

export const GROUNDING_CENTERS = new Set<string>(["Spleen", "G"]);

const HIGH_VOLTAGE_EM_KEYS = new Set<string>([
  "6-59",
  "20-34",
  "10-20",
  "10-34",
  "34-57",
]);

export type ChannelHit = {
  key: string;
  gates: [number, number];
  name: string;
  centers: [string, string];
};

export type DominanceChannelHit = ChannelHit & {
  holder: "self" | "friend";
};

export type CompromiseChannelHit = ChannelHit & {
  full: "self" | "friend";
};

export type CompassChannelRoles = {
  electromagnetic: ChannelHit[];
  companionship: ChannelHit[];
  dominance: DominanceChannelHit[];
  compromise: CompromiseChannelHit[];
};

export type BridgeGateHit = {
  gate: number;
  channelKey: string;
  channelName: string;
  direction: "friend_bridges_self" | "self_bridges_friend";
};

export type ExtractedChartMechanics = {
  gates: Set<number>;
  definedCenters: Set<string>;
  authority: string;
  type: string;
};

export type CompositePairAnalysis = {
  roles: CompassChannelRoles;
  sharedDefinedCenters: string[];
  compositeDefinedCenters: string[];
  openMotorActivations: string[];
  sharedGroundingCenters: string[];
  friendGroundingCenters: string[];
  bridgeGates: BridgeGateHit[];
  sharedAuthorityClass: boolean;
  authoritySpeedGap: boolean;
  highVoltageEmCount: number;
  bridgesSelfSplit: boolean;
  hasIntegrationTriad: boolean;
  mirrorGateCount: number;
};

export type CompassCoordinates = {
  x: number;
  y: number;
  rawX: number;
  rawY: number;
  quadrant: CompassQuadrant;
  analysis: CompositePairAnalysis;
};

export type CompassNode = {
  id: number;
  row: SavedChartRow;
  name: string;
  initials: string;
  avatarUrl: string | null;
  typeProfile: string | null;
  isPartner: boolean;
  /** True deterministic energetic coordinates in (-1, 1). */
  x: number;
  y: number;
  /** Display coordinates in [-0.88, 0.88] after origin clearance and collision separation. */
  displayX: number;
  displayY: number;
  quadrant: CompassQuadrant;
  analysis: CompositePairAnalysis;
  highlightChannels: Array<{
    key: string;
    name: string;
    role: "electromagnetic" | "companionship" | "compromise" | "dominance";
  }>;
};

const CENTER_ALIAS: Record<string, string> = {
  head: "Head",
  ajna: "Ajna",
  throat: "Throat",
  g: "G",
  "g center": "G",
  "g / identity": "G",
  heart: "Heart",
  ego: "Heart",
  "ego / heart": "Heart",
  will: "Heart",
  spleen: "Spleen",
  sacral: "Sacral",
  "solar plexus": "Solar_Plexus",
  solar_plexus: "Solar_Plexus",
  solarplexus: "Solar_Plexus",
  root: "Root",
};

export function normalizeCenterKey(raw: string): string {
  const cleaned = raw.trim();
  const mapped = CENTER_ALIAS[cleaned.toLowerCase()];
  return mapped || cleaned;
}

function channelKeyOf(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function parseGateNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 64) {
    return value;
  }
  if (typeof value === "string") {
    const m = /^(\d{1,2})(?:\.\d+)?$/.exec(value.trim());
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 64) return n;
    }
  }
  return null;
}

function addGatesFromPlanetRows(target: Set<number>, rows: unknown): void {
  if (!Array.isArray(rows)) return;
  for (const item of rows) {
    if (!item || typeof item !== "object") continue;
    const g = parseGateNumber((item as Record<string, unknown>).gate);
    if (g != null) target.add(g);
  }
}

export function extractChartMechanics(
  row: Pick<SavedChartRow, "chart" | "authority" | "type"> | null | undefined,
): ExtractedChartMechanics {
  const chart = (row?.chart && typeof row.chart === "object"
    ? row.chart
    : {}) as Record<string, unknown>;
  const gates = new Set<number>();

  if (Array.isArray(chart.activated_gates)) {
    for (const raw of chart.activated_gates) {
      const g = parseGateNumber(raw);
      if (g != null) gates.add(g);
    }
  }
  addGatesFromPlanetRows(gates, chart.personality);
  addGatesFromPlanetRows(gates, chart.design);

  if (Array.isArray(chart.channels)) {
    for (const ch of chart.channels) {
      if (!ch || typeof ch !== "object") continue;
      const chGates = (ch as Record<string, unknown>).gates;
      if (Array.isArray(chGates)) {
        for (const raw of chGates) {
          const g = parseGateNumber(raw);
          if (g != null) gates.add(g);
        }
      }
    }
  }

  const definedCenters = new Set<string>();
  if (Array.isArray(chart.defined_centers)) {
    for (const raw of chart.defined_centers) {
      if (typeof raw === "string" && raw.trim()) {
        definedCenters.add(normalizeCenterKey(raw));
      }
    }
  }
  // Always ensure centers completed by active channels in `gates` are included.
  for (const [g1, g2] of CHANNELS) {
    if (gates.has(g1) && gates.has(g2)) {
      const c1 = GATE_TO_CENTER[g1];
      const c2 = GATE_TO_CENTER[g2];
      if (c1) definedCenters.add(c1);
      if (c2) definedCenters.add(c2);
    }
  }

  const authority = String(
    row?.authority || chart.authority || "",
  ).trim();
  const type = String(row?.type || chart.type || "").trim();

  return { gates, definedCenters, authority, type };
}

function isEmotionalAuth(auth: string): boolean {
  const a = auth.toLowerCase();
  return a.includes("emotional") || a.includes("solar");
}

function isSacralAuth(auth: string): boolean {
  return auth.toLowerCase().startsWith("sacral");
}

function isSplenicAuth(auth: string): boolean {
  const a = auth.toLowerCase();
  return a.includes("splenic") || a === "spleen";
}

function isInstantAuth(auth: string): boolean {
  return isSacralAuth(auth) || isSplenicAuth(auth);
}

function hasSharedAuthorityClass(a: string, b: string): boolean {
  return (
    (isEmotionalAuth(a) && isEmotionalAuth(b)) ||
    (isSacralAuth(a) && isSacralAuth(b)) ||
    (isSplenicAuth(a) && isSplenicAuth(b))
  );
}

function hasAuthoritySpeedGap(a: string, b: string): boolean {
  return (
    (isEmotionalAuth(a) && isInstantAuth(b)) ||
    (isEmotionalAuth(b) && isInstantAuth(a))
  );
}

function countDefinedComponents(gates: Set<number>): number {
  const defined = new Set<string>();
  const adj = new Map<string, Set<string>>();
  for (const [g1, g2] of CHANNELS) {
    if (!gates.has(g1) || !gates.has(g2)) continue;
    const c1 = GATE_TO_CENTER[g1];
    const c2 = GATE_TO_CENTER[g2];
    if (!c1 || !c2) continue;
    defined.add(c1);
    defined.add(c2);
    let n1 = adj.get(c1);
    if (!n1) {
      n1 = new Set<string>();
      adj.set(c1, n1);
    }
    let n2 = adj.get(c2);
    if (!n2) {
      n2 = new Set<string>();
      adj.set(c2, n2);
    }
    n1.add(c2);
    n2.add(c1);
  }
  const seen = new Set<string>();
  let components = 0;
  for (const center of Array.from(defined)) {
    if (seen.has(center)) continue;
    components += 1;
    const stack = [center];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      if (seen.has(cur)) continue;
      seen.add(cur);
      const neighbors = adj.get(cur);
      if (!neighbors) continue;
      for (const next of Array.from(neighbors)) {
        if (!seen.has(next)) stack.push(next);
      }
    }
  }
  return components;
}

export function analyzeCompositePair(
  selfInput: ExtractedChartMechanics,
  friendInput: ExtractedChartMechanics,
): CompositePairAnalysis {
  const roles: CompassChannelRoles = {
    electromagnetic: [],
    companionship: [],
    dominance: [],
    compromise: [],
  };

  const compositeDefined = new Set<string>([
    ...Array.from(selfInput.definedCenters),
    ...Array.from(friendInput.definedCenters),
  ]);

  const bridgeGates: BridgeGateHit[] = [];
  const seenBridgeKeys = new Set<string>();

  for (const [a, b] of CHANNELS) {
    const g1 = a < b ? a : b;
    const g2 = a < b ? b : a;
    const key = channelKeyOf(g1, g2);
    const name = CHANNEL_NAMES[key] || key;
    const c1 = GATE_TO_CENTER[g1] || "";
    const c2 = GATE_TO_CENTER[g2] || "";
    const centers: [string, string] = [c1, c2];

    const aHas1 = selfInput.gates.has(g1);
    const aHas2 = selfInput.gates.has(g2);
    const bHas1 = friendInput.gates.has(g1);
    const bHas2 = friendInput.gates.has(g2);

    const nA = (aHas1 ? 1 : 0) + (aHas2 ? 1 : 0);
    const nB = (bHas1 ? 1 : 0) + (bHas2 ? 1 : 0);

    const base: ChannelHit = { key, gates: [g1, g2], name, centers };

    if (nA === 1 && nB === 1 && aHas1 !== bHas1) {
      roles.electromagnetic.push(base);
      if (c1) compositeDefined.add(c1);
      if (c2) compositeDefined.add(c2);
      // Track mutual gate bridging for split / hanging gate completion.
      const friendGate = bHas1 ? g1 : g2;
      const selfGate = aHas1 ? g1 : g2;
      const k1 = `f:${friendGate}:${key}`;
      if (!seenBridgeKeys.has(k1)) {
        seenBridgeKeys.add(k1);
        bridgeGates.push({
          gate: friendGate,
          channelKey: key,
          channelName: name,
          direction: "friend_bridges_self",
        });
      }
      const k2 = `s:${selfGate}:${key}`;
      if (!seenBridgeKeys.has(k2)) {
        seenBridgeKeys.add(k2);
        bridgeGates.push({
          gate: selfGate,
          channelKey: key,
          channelName: name,
          direction: "self_bridges_friend",
        });
      }
    } else if (nA === 2 && nB === 2) {
      roles.companionship.push(base);
    } else if ((nA === 2 && nB === 0) || (nB === 2 && nA === 0)) {
      roles.dominance.push({
        ...base,
        holder: nA === 2 ? "self" : "friend",
      });
    } else if ((nA === 2 && nB === 1) || (nB === 2 && nA === 1)) {
      roles.compromise.push({
        ...base,
        full: nA === 2 ? "self" : "friend",
      });
    }
  }

  const sharedDefinedCenters = Array.from(selfInput.definedCenters)
    .filter((c) => friendInput.definedCenters.has(c))
    .sort();

  const openMotorActivations = Array.from(COMPASS_MOTORS)
    .filter(
      (motor) =>
        !selfInput.definedCenters.has(motor) &&
        (friendInput.definedCenters.has(motor) || compositeDefined.has(motor)),
    )
    .sort();

  const sharedGroundingCenters = Array.from(GROUNDING_CENTERS)
    .filter(
      (c) =>
        selfInput.definedCenters.has(c) && friendInput.definedCenters.has(c),
    )
    .sort();

  const friendGroundingCenters = Array.from(GROUNDING_CENTERS)
    .filter(
      (c) =>
        !selfInput.definedCenters.has(c) &&
        (friendInput.definedCenters.has(c) || compositeDefined.has(c)),
    )
    .sort();

  const highVoltageEmCount = roles.electromagnetic.filter((ch) =>
    HIGH_VOLTAGE_EM_KEYS.has(ch.key),
  ).length;

  const compositeGates = new Set<number>([
    ...Array.from(selfInput.gates),
    ...Array.from(friendInput.gates),
  ]);
  const selfComps = countDefinedComponents(selfInput.gates);
  const compComps = countDefinedComponents(compositeGates);
  const bridgesSelfSplit = selfComps >= 2 && compComps === 1;

  const hasIntegrationTriad =
    compositeGates.has(10) &&
    compositeGates.has(20) &&
    compositeGates.has(34) &&
    !(selfInput.gates.has(10) && selfInput.gates.has(20) && selfInput.gates.has(34)) &&
    !(friendInput.gates.has(10) && friendInput.gates.has(20) && friendInput.gates.has(34));

  let mirrorGateCount = 0;
  for (const gate of Array.from(selfInput.gates)) {
    if (!friendInput.gates.has(gate)) continue;
    const center = GATE_TO_CENTER[gate];
    if (
      center &&
      !selfInput.definedCenters.has(center) &&
      !friendInput.definedCenters.has(center)
    ) {
      mirrorGateCount += 1;
    }
  }

  return {
    roles,
    sharedDefinedCenters,
    compositeDefinedCenters: Array.from(compositeDefined).sort(),
    openMotorActivations,
    sharedGroundingCenters,
    friendGroundingCenters,
    bridgeGates,
    sharedAuthorityClass: hasSharedAuthorityClass(
      selfInput.authority,
      friendInput.authority,
    ),
    authoritySpeedGap: hasAuthoritySpeedGap(
      selfInput.authority,
      friendInput.authority,
    ),
    highVoltageEmCount,
    bridgesSelfSplit,
    hasIntegrationTriad,
    mirrorGateCount,
  };
}

export function quadrantForCoordinates(x: number, y: number): CompassQuadrant {
  if (x >= 0 && y >= 0) return "magnetic_allies";
  if (x >= 0 && y < 0) return "safe_harbors";
  if (x < 0 && y >= 0) return "wildcards";
  return "mirrors";
}

/**
 * Compute deterministic normalized Energy Compass coordinates for a single pair.
 * Calibrated around real natal Human Design base rates conditioned solely on the
 * user's own chart structure (zero friend-list dependence).
 * - X in (-1, 1): Edge (-) <-> Flow (+)
 * - Y in (-1, 1): Grounding (-) <-> Electric (+)
 */
export function computeCompassCoordinates(
  selfRow: Pick<SavedChartRow, "chart" | "authority" | "type">,
  friendRow: Pick<SavedChartRow, "chart" | "authority" | "type">,
): CompassCoordinates {
  const selfMech = extractChartMechanics(selfRow);
  const friendMech = extractChartMechanics(friendRow);
  const analysis = analyzeCompositePair(selfMech, friendMech);

  const domSelf = analysis.roles.dominance.filter((d) => d.holder === "self").length;
  const domFriend = analysis.roles.dominance.length - domSelf;
  const domAsymmetry = Math.abs(domSelf - domFriend);

  const selfFullChannels =
    analysis.roles.companionship.length +
    domSelf +
    analysis.roles.compromise.filter((c) => c.full === "self").length;

  // Scale natal base-rate expectations gracefully for sparse synthetic charts while
  // staying exact (gateDensity === 1.0) on real 26-planet charts (~18-22 unique gates).
  const gateDensity = Math.min(
    1,
    Math.sqrt(Math.max(1, selfMech.gates.size) * Math.max(1, friendMech.gates.size)) / 18,
  );

  // --- Horizontal Axis: Edge (-) <-> Flow (+) ---
  const expectedSharedCtr = ((selfMech.definedCenters.size * 4.7) / 9) * gateDensity;
  const sharedCtrDelta = analysis.sharedDefinedCenters.length - expectedSharedCtr;

  const expectedCompromise = (1.65 + 0.36 * selfFullChannels) * gateDensity;
  const compromiseExcess = analysis.roles.compromise.length - expectedCompromise;

  const expectedDomAsym = (selfFullChannels === 0 ? 1.85 : 1.15) * gateDensity;
  const domAsymExcess = domAsymmetry - expectedDomAsym;

  const expectedEmForFlow = 3.0 * gateDensity;

  const rawX =
    1.15 * analysis.roles.companionship.length +
    0.42 * sharedCtrDelta +
    0.35 * (analysis.roles.electromagnetic.length - expectedEmForFlow) +
    (analysis.bridgesSelfSplit ? 0.65 : 0) +
    (analysis.hasIntegrationTriad ? 0.65 : 0) +
    (analysis.sharedAuthorityClass ? 0.55 : 0) +
    0.15 * Math.min(analysis.mirrorGateCount, 3) -
    0.95 * compromiseExcess -
    0.45 * domAsymExcess -
    (analysis.authoritySpeedGap ? 0.45 : 0) -
    0.40 * gateDensity;

  const x = Math.tanh(rawX / 2.2);

  // --- Vertical Axis: Grounding (-) <-> Electric (+) ---
  let openMotorWeight = 0;
  for (const motor of analysis.openMotorActivations) {
    openMotorWeight += motor === "Sacral" || motor === "Solar_Plexus" ? 0.85 : 0.55;
  }
  let expectedOpenMotorWeight = 0;
  if (!selfMech.definedCenters.has("Sacral")) expectedOpenMotorWeight += 0.85 * 0.70;
  if (!selfMech.definedCenters.has("Solar_Plexus")) expectedOpenMotorWeight += 0.85 * 0.52;
  if (!selfMech.definedCenters.has("Heart")) expectedOpenMotorWeight += 0.55 * 0.35;
  if (!selfMech.definedCenters.has("Root")) expectedOpenMotorWeight += 0.55 * 0.60;
  expectedOpenMotorWeight *= gateDensity;

  const openMotorDelta = openMotorWeight - expectedOpenMotorWeight;

  const expectedEm = (selfFullChannels === 0 ? 3.85 : 3.05) * gateDensity;
  const emDelta = analysis.roles.electromagnetic.length - expectedEm;

  const expectedCompositeCenters = 7.3 * gateDensity;
  const densityDelta = (analysis.compositeDefinedCenters.length - expectedCompositeCenters) * 0.35;

  const groundingPresence =
    0.60 * analysis.sharedGroundingCenters.length +
    0.35 * analysis.friendGroundingCenters.length -
    0.70 * gateDensity;

  const rawY =
    0.95 * emDelta +
    1.05 * openMotorDelta +
    0.65 * analysis.highVoltageEmCount +
    densityDelta -
    groundingPresence -
    0.45 * analysis.roles.companionship.length -
    0.15 * gateDensity;

  const y = Math.tanh(rawY / 2.2);

  return {
    x,
    y,
    rawX,
    rawY,
    quadrant: quadrantForCoordinates(x, y),
    analysis,
  };
}

/**
 * Build smart initials for compass avatar nodes.
 * Defaults to a single uppercase initial and expands to 2 letters only when
 * multiple people share the same first letter.
 */
export function buildCompassInitials(
  entries: ReadonlyArray<{ id: number; name: string }>,
): Map<number, string> {
  const firstLetterCounts = new Map<string, number>();
  const cleaned = entries.map((entry) => {
    const trimmed = entry.name.trim();
    const first = (trimmed[0] || "P").toUpperCase();
    firstLetterCounts.set(first, (firstLetterCounts.get(first) ?? 0) + 1);
    return { id: entry.id, trimmed, first };
  });

  const usedTwoChar = new Set<string>();
  const out = new Map<number, string>();

  for (const item of cleaned) {
    if ((firstLetterCounts.get(item.first) ?? 0) <= 1) {
      out.set(item.id, item.first);
      continue;
    }
    const words = item.trimmed.split(/\s+/).filter(Boolean);
    let candidate = item.first;
    if (words.length >= 2 && words[1][0]) {
      candidate = `${item.first}${words[1][0].toUpperCase()}`;
    } else if (item.trimmed.length >= 2) {
      candidate = `${item.first}${item.trimmed[1].toLowerCase()}`;
    }
    // If two names still share the first two chars (e.g. Alex / Albert), try third char.
    if (usedTwoChar.has(candidate) && item.trimmed.length >= 3) {
      candidate = `${item.first}${item.trimmed[2].toLowerCase()}`;
    }
    usedTwoChar.add(candidate);
    out.set(item.id, candidate);
  }
  return out;
}

function deterministicAngleForId(id: number): number {
  const goldenAngle = 2.399963229728653;
  return ((Math.abs(id) * goldenAngle) % (Math.PI * 2)) + 0.35;
}

export type PlacedPoint = {
  id: number;
  x: number;
  y: number;
  displayX: number;
  displayY: number;
};

/**
 * Enforce center reticle clearance (r >= minOriginRadius), outer compass bounds
 * (r <= maxRadius), and gentle deterministic anti-collision repulsion so nearby
 * or identical charts stay distinctly tappable.
 */
export function resolveCompassCollisions<T extends { id: number; x: number; y: number }>(
  items: readonly T[],
  options?: {
    minOriginRadius?: number;
    maxRadius?: number;
    iterations?: number;
  },
): Array<T & { displayX: number; displayY: number }> {
  const minOriginRadius = options?.minOriginRadius ?? 0.22;
  const maxRadius = options?.maxRadius ?? 0.85;
  const iterations = options?.iterations ?? 96;
  const count = items.length;
  const minDistX = count <= 6 ? 0.37 : count <= 10 ? 0.345 : count <= 14 ? 0.34 : 0.29;
  const minDistY = count <= 6 ? 0.44 : count <= 10 ? 0.40 : count <= 14 ? 0.34 : 0.29;

  const working = items.map((item) => {
    let dx = Number.isFinite(item.x) ? item.x : 0;
    let dy = Number.isFinite(item.y) ? item.y : 0;
    const r = Math.hypot(dx, dy);
    if (r < minOriginRadius) {
      const angle = r > 1e-4 ? Math.atan2(dy, dx) : deterministicAngleForId(item.id);
      dx = Math.cos(angle) * minOriginRadius;
      dy = Math.sin(angle) * minOriginRadius;
    } else if (r > maxRadius) {
      const scale = maxRadius / r;
      dx *= scale;
      dy *= scale;
    }
    return { item, dx, dy };
  });

  // Sort deterministically by id for order-independent repulsion.
  const ordered = [...working].sort((a, b) => a.item.id - b.item.id);
  const springCutoff = Math.floor(iterations * 0.65);

  for (let step = 0; step < iterations; step += 1) {
    let moved = false;

    for (let i = 0; i < ordered.length; i += 1) {
      for (let j = i + 1; j < ordered.length; j += 1) {
        const a = ordered[i];
        const b = ordered[j];
        const vx = b.dx - a.dx;
        const vy = b.dy - a.dy;
        const nx = vx / minDistX;
        const ny = vy / minDistY;
        const eDist = Math.hypot(nx, ny);
        if (eDist >= 1) continue;

        moved = true;
        const push = (1 - eDist) * 0.56;
        let ux: number;
        let uy: number;
        if (eDist > 1e-5) {
          ux = nx / eDist;
          uy = ny / eDist;
        } else {
          const angle = deterministicAngleForId(a.item.id * 31 + b.item.id + step);
          ux = Math.cos(angle);
          uy = Math.sin(angle);
        }
        a.dx -= ux * push * minDistX;
        a.dy -= uy * push * minDistY;
        b.dx += ux * push * minDistX;
        b.dy += uy * push * minDistY;
      }
    }

    // Gentle spring toward true coordinate early, then let repulsion settle cleanly.
    const springStrength = step < springCutoff ? 0.04 : 0;
    for (const node of ordered) {
      if (springStrength > 0) {
        node.dx += (node.item.x - node.dx) * springStrength;
        node.dy += (node.item.y - node.dy) * springStrength;
      }

      const r = Math.hypot(node.dx, node.dy);
      if (r < minOriginRadius) {
        const angle = r > 1e-4 ? Math.atan2(node.dy, node.dx) : deterministicAngleForId(node.item.id);
        node.dx = Math.cos(angle) * minOriginRadius;
        node.dy = Math.sin(angle) * minOriginRadius;
      } else if (r > maxRadius) {
        const scale = maxRadius / r;
        node.dx *= scale;
        node.dy *= scale;
      }
    }

    if (!moved && step >= springCutoff) break;
  }

  const byId = new Map(ordered.map((n) => [n.item.id, n]));
  return items.map((item) => {
    const placed = byId.get(item.id)!;
    return {
      ...item,
      displayX: Math.max(-maxRadius, Math.min(maxRadius, placed.dx)),
      displayY: Math.max(-maxRadius, Math.min(maxRadius, placed.dy)),
    };
  });
}

function selectHighlightChannels(
  roles: CompassChannelRoles,
): CompassNode["highlightChannels"] {
  const out: CompassNode["highlightChannels"] = [];
  const push = (
    list: ChannelHit[],
    role: CompassNode["highlightChannels"][number]["role"],
    limit: number,
  ) => {
    for (const ch of list.slice(0, limit)) {
      if (out.length >= 3) return;
      out.push({ key: ch.key, name: ch.name, role });
    }
  };
  push(roles.electromagnetic, "electromagnetic", 2);
  push(roles.companionship, "companionship", 2);
  push(roles.compromise, "compromise", 1);
  push(roles.dominance, "dominance", 1);
  return out;
}

export function buildCompassNodes(args: {
  meRow: SavedChartRow;
  personOptions: SavedChartRow[];
  personFallback: string;
  locale?: DisplayLocale;
}): CompassNode[] {
  const { meRow, personOptions, personFallback, locale = "en" } = args;
  const named = personOptions.map((row) => ({
    row,
    id: row.id,
    name: soulPersonDisplayName(row.label, personFallback),
  }));
  const initialsMap = buildCompassInitials(named);

  const scored = named.map(({ row, id, name }) => {
    const coords = computeCompassCoordinates(meRow, row);
    const maybeAvatar = (row as SavedChartRow & { avatar_url?: string | null }).avatar_url;
    return {
      id,
      row,
      name,
      initials: initialsMap.get(id) || "P",
      avatarUrl: typeof maybeAvatar === "string" && maybeAvatar.trim() ? maybeAvatar.trim() : null,
      typeProfile: quietTypeProfile(row.type, row.profile, locale),
      isPartner: row.role === "partner",
      x: coords.x,
      y: coords.y,
      quadrant: coords.quadrant,
      analysis: coords.analysis,
      highlightChannels: selectHighlightChannels(coords.analysis.roles),
    };
  });

  return resolveCompassCollisions(scored);
}

/**
 * Resolve a pointer tap on the Compass stage to the node center strictly closest
 * to the tap point (preferring nodes matching the active quadrant filter).
 */
export function pickNearestCompassNode<
  T extends { id: number; displayX: number; displayY: number; quadrant: CompassQuadrant },
>(args: {
  nodes: readonly T[];
  tapNormX: number;
  tapNormY: number;
  nodePlotRatio: number;
  maxRadiusNorm?: number;
  activeQuadrant?: CompassQuadrant | "all";
}): T | null {
  const {
    nodes,
    tapNormX,
    tapNormY,
    nodePlotRatio,
    maxRadiusNorm = 32 / 360,
    activeQuadrant = "all",
  } = args;
  let bestActive: T | null = null;
  let bestActiveDist = maxRadiusNorm;
  let bestAny: T | null = null;
  let bestAnyDist = maxRadiusNorm;

  for (const node of nodes) {
    const cx = 0.5 + node.displayX * nodePlotRatio;
    const cy = 0.5 - node.displayY * nodePlotRatio;
    const d = Math.hypot(tapNormX - cx, tapNormY - cy);
    if (d <= bestAnyDist) {
      bestAnyDist = d;
      bestAny = node;
    }
    if (activeQuadrant === "all" || node.quadrant === activeQuadrant) {
      if (d <= bestActiveDist) {
        bestActiveDist = d;
        bestActive = node;
      }
    }
  }
  return bestActive ?? bestAny;
}
