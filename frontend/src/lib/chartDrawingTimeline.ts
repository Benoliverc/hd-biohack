/**
 * Pure timeline and astronomical geometry engine for the Two Skies -> Living Blueprint
 * chart-generation ritual (Concept A).
 *
 * Zero runtime relative imports so pure Node 22 assertion scripts can unit-test this
 * module directly via stripTypeScriptTypes.
 * Never spread a Set because tsconfig omits downlevelIteration.
 */

export type ChartDrawingMode = "firstRun" | "try";
export type ChartDrawingBeatIndex = 0 | 1 | 2 | 3 | 4;

export const FIRST_RUN_DRAWING_DURATION_MS = 3400;
export const TRY_REVEAL_DURATION_MS = 2700;
export const SLOW_API_IGNITION_MS = 2200;
export const POST_SETTLE_AUTO_ADVANCE_MS = 520;

export const TWO_SKIES_VIEWBOX = "-105 -16 630 812";
export const MANDALA_CX = 210;
export const MANDALA_CY = 386;
export const MANDALA_R = 286;
export const MANDALA_TICKS = 64;
export const MANDALA_START_LON = 302.0;
export const MANDALA_GATE_SPAN = 5.625;

/** Exact 64-gate Rave Mandala order matching backend/app/hd/mandala.py. */
export const MANDALA_GATE_ORDER: readonly number[] = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3,
  27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56,
  31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50,
  28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
];

/** Exact 36 channel pairs matching frontend/src/lib/bodygraphGeometryV2.ts CHANNELS. */
export const CHANNEL_PAIRS_LIST: ReadonlyArray<readonly [number, number]> = [
  [1, 8], [2, 14], [3, 60], [4, 63], [5, 15], [6, 59], [7, 31], [9, 52],
  [10, 20], [10, 34], [10, 57], [11, 56], [12, 22], [13, 33], [16, 48], [17, 62],
  [18, 58], [19, 49], [20, 34], [20, 57], [21, 45], [23, 43], [24, 61], [25, 51],
  [26, 44], [27, 50], [28, 38], [29, 46], [30, 41], [32, 54], [34, 57], [35, 36],
  [37, 40], [39, 55], [42, 53], [47, 64],
];

export type TwoSkiesKickerKey =
  | "chart.drawing.beat1Kicker"
  | "chart.drawing.beat2Kicker"
  | "chart.drawing.beat3Kicker"
  | "chart.drawing.beat4Kicker"
  | "chart.drawing.beat5Kicker";

export type TwoSkiesLineKey =
  | "chart.drawing.beat1Line"
  | "chart.drawing.beat2Line"
  | "chart.drawing.beat3Line"
  | "chart.drawing.beat4Line"
  | "chart.drawing.beat5Line";

export type TwoSkiesBeatSpec = {
  index: ChartDrawingBeatIndex;
  start: number;
  end: number;
  kickerKey: TwoSkiesKickerKey;
  lineKey: TwoSkiesLineKey;
  reflectorLineKey?: "chart.drawing.beat4ReflectorLine";
};

export const TWO_SKIES_BEATS: readonly TwoSkiesBeatSpec[] = [
  {
    index: 0,
    start: 0.0,
    end: 0.19,
    kickerKey: "chart.drawing.beat1Kicker",
    lineKey: "chart.drawing.beat1Line",
  },
  {
    index: 1,
    start: 0.19,
    end: 0.4,
    kickerKey: "chart.drawing.beat2Kicker",
    lineKey: "chart.drawing.beat2Line",
  },
  {
    index: 2,
    start: 0.4,
    end: 0.59,
    kickerKey: "chart.drawing.beat3Kicker",
    lineKey: "chart.drawing.beat3Line",
  },
  {
    index: 3,
    start: 0.59,
    end: 0.82,
    kickerKey: "chart.drawing.beat4Kicker",
    lineKey: "chart.drawing.beat4Line",
    reflectorLineKey: "chart.drawing.beat4ReflectorLine",
  },
  {
    index: 4,
    start: 0.82,
    end: 1.0,
    kickerKey: "chart.drawing.beat5Kicker",
    lineKey: "chart.drawing.beat5Line",
  },
];

export function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

export function seg(p: number, a: number, b: number): number {
  if (b <= a) return p >= b ? 1 : 0;
  return clamp01((p - a) / (b - a));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number, s = 1.45): number {
  const x = clamp01(t) - 1;
  return 1 + (s + 1) * Math.pow(x, 3) + s * Math.pow(x, 2);
}

function normCenterLocal(name: string): string {
  const map: Record<string, string> = {
    Solar_Plexus: "Solar_Plexus",
    "Solar Plexus": "Solar_Plexus",
    Ego: "Heart",
    "Ego / Heart": "Heart",
    Heart: "Heart",
    "G / Identity": "G",
    Identity: "G",
  };
  return map[name] || name.replace(/ /g, "_");
}

function pairKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function longitudeToCompassDeg(lon: number): number {
  if (!Number.isFinite(lon)) return -90;
  const offset = (((lon - MANDALA_START_LON) % 360) + 360) % 360;
  return -90 + offset;
}

export function gateMandalaAngle(gate: number): number {
  const idx = MANDALA_GATE_ORDER.indexOf(gate);
  if (idx >= 0) return -90 + (idx + 0.5) * MANDALA_GATE_SPAN;
  return -90 + ((Math.max(1, gate) * MANDALA_GATE_SPAN) % 360);
}

export function polarPoint(
  deg: number,
  r: number,
  cx = MANDALA_CX,
  cy = MANDALA_CY,
): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

export function polarArcPath(
  startDeg: number,
  sweepDeg: number,
  r: number,
  cx = MANDALA_CX,
  cy = MANDALA_CY,
): string {
  if (!Number.isFinite(startDeg) || !Number.isFinite(sweepDeg) || !Number.isFinite(r) || r <= 0) {
    return "";
  }
  const absSweep = Math.abs(sweepDeg);
  if (absSweep < 0.01) return "";
  const clamped = absSweep >= 359.9 ? Math.sign(sweepDeg) * 359.9 : sweepDeg;
  const [x0, y0] = polarPoint(startDeg, r, cx, cy);
  const [x1, y1] = polarPoint(startDeg + clamped, r, cx, cy);
  const largeArc = Math.abs(clamped) > 180 ? 1 : 0;
  const sweepFlag = clamped >= 0 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 ${largeArc} ${sweepFlag} ${x1.toFixed(2)},${y1.toFixed(2)}`;
}

export function filamentPath(
  fromPt: readonly [number, number],
  toPt: readonly [number, number],
  cx = MANDALA_CX,
  cy = MANDALA_CY,
): string {
  const mx = (fromPt[0] + toPt[0]) * 0.5;
  const my = (fromPt[1] + toPt[1]) * 0.5;
  const ctrlX = mx + (cx - mx) * 0.28;
  const ctrlY = my + (cy - my) * 0.28;
  return `M${fromPt[0].toFixed(1)},${fromPt[1].toFixed(1)} Q${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${toPt[0].toFixed(1)},${toPt[1].toFixed(1)}`;
}

export function samplePolylineAt(
  pts: ReadonlyArray<readonly [number, number]>,
  t: number,
): [number, number] {
  if (!pts.length) return [MANDALA_CX, MANDALA_CY];
  if (pts.length === 1) return [pts[0][0], pts[0][1]];
  const clamped = clamp01(t);
  if (clamped <= 0) return [pts[0][0], pts[0][1]];
  const last = pts[pts.length - 1];
  if (clamped >= 1) return [last[0], last[1]];
  const segLengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segLengths.push(total);
  }
  if (total <= 1e-6) return [pts[0][0], pts[0][1]];
  const target = total * clamped;
  let i = 1;
  while (i < segLengths.length && segLengths[i] < target) i += 1;
  const prevLen = segLengths[i - 1];
  const span = segLengths[i] - prevLen || 1;
  const local = (target - prevLen) / span;
  const p0 = pts[i - 1];
  const p1 = pts[i];
  return [p0[0] + (p1[0] - p0[0]) * local, p0[1] + (p1[1] - p0[1]) * local];
}

export type SunCompassAngles = {
  birthDeg: number;
  designDeg: number;
  arcSweepDeg: number;
};

function findSunLongitude(rows: unknown): number | null {
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    if (String(rec.planet || "").toLowerCase() !== "sun") continue;
    const lon = Number(rec.longitude);
    if (Number.isFinite(lon)) return lon;
  }
  return null;
}

export function extractSunCompassAngles(
  chart: Record<string, unknown> | null | undefined,
): SunCompassAngles {
  const fallback: SunCompassAngles = { birthDeg: -42, designDeg: -130, arcSweepDeg: -88 };
  if (!chart) return fallback;
  const pLon = findSunLongitude(chart.personality);
  const dLon = findSunLongitude(chart.design);
  if (pLon == null) return fallback;
  const birthDeg = longitudeToCompassDeg(pLon);
  if (dLon == null) {
    return { birthDeg, designDeg: birthDeg - 88, arcSweepDeg: -88 };
  }
  // Measure counterclockwise angular distance from birth Sun to design Sun.
  const ccwDelta = (((pLon - dLon) % 360) + 360) % 360;
  const arcSweepDeg = ccwDelta >= 60 && ccwDelta <= 120 ? -ccwDelta : -88;
  return { birthDeg, designDeg: birthDeg + arcSweepDeg, arcSweepDeg };
}

export type ChartDrawingOwner = "both" | "p" | "d";

export type HangingGateSpec = {
  channelKey: string;
  heldGate: number;
  side: "a" | "b";
  owner: ChartDrawingOwner;
};

export type ChartDrawingModel = {
  personalityGates: number[];
  designGates: number[];
  activatedGates: number[];
  definedCenters: string[];
  completedChannelKeys: string[];
  channelOwners: Record<string, ChartDrawingOwner>;
  hangingGates: HangingGateSpec[];
  isReflector: boolean;
  type: string;
  profile: string;
  authority: string;
  strategy: string;
  birthDeg: number;
  designDeg: number;
  arcSweepDeg: number;
};

function collectGatesFromActivations(rows: unknown): number[] {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const g = Number((row as Record<string, unknown>).gate);
    if (Number.isFinite(g) && g >= 1 && g <= 64 && !seen.has(g)) {
      seen.add(g);
      out.push(g);
    }
  }
  return out;
}

export function deriveChartDrawingModel(
  chart: Record<string, unknown> | null | undefined,
  definedCentersFallback?: readonly string[] | null,
): ChartDrawingModel {
  const personalityGates = collectGatesFromActivations(chart?.personality);
  const designGates = collectGatesFromActivations(chart?.design);
  const pSet = new Set(personalityGates);
  const dSet = new Set(designGates);

  const activeSet = new Set<number>();
  if (Array.isArray(chart?.activated_gates)) {
    for (const raw of chart.activated_gates) {
      const g = Number(raw);
      if (Number.isFinite(g) && g >= 1 && g <= 64) activeSet.add(g);
    }
  }
  pSet.forEach((g) => activeSet.add(g));
  dSet.forEach((g) => activeSet.add(g));

  const definedSet = new Set<string>();
  const rawCenters = Array.isArray(chart?.defined_centers)
    ? (chart.defined_centers as unknown[])
    : definedCentersFallback ?? [];
  for (const c of rawCenters) {
    if (typeof c === "string" && c.trim()) definedSet.add(normCenterLocal(c.trim()));
  }

  const explicitChannelSet = new Set<string>();
  if (Array.isArray(chart?.channels)) {
    for (const ch of chart.channels) {
      if (!ch || typeof ch !== "object") continue;
      const gates = (ch as Record<string, unknown>).gates;
      if (Array.isArray(gates) && gates.length >= 2) {
        const a = Number(gates[0]);
        const b = Number(gates[1]);
        if (Number.isFinite(a) && Number.isFinite(b)) explicitChannelSet.add(pairKey(a, b));
      }
    }
  }

  function ownerFor(gates: number[]): ChartDrawingOwner {
    const hasP = gates.some((g) => pSet.has(g));
    const hasD = gates.some((g) => dSet.has(g));
    if (hasP && hasD) return "both";
    if (hasD && !hasP) return "d";
    return "p";
  }

  const completedChannelKeys: string[] = [];
  const channelOwners: Record<string, ChartDrawingOwner> = {};
  const hangingGates: HangingGateSpec[] = [];

  for (const [a, b] of CHANNEL_PAIRS_LIST) {
    const key = pairKey(a, b);
    const onA = activeSet.has(a);
    const onB = activeSet.has(b);
    if ((onA && onB) || explicitChannelSet.has(key)) {
      completedChannelKeys.push(key);
      channelOwners[key] = ownerFor([a, b]);
    } else if (onA || onB) {
      const heldGate = onA ? a : b;
      hangingGates.push({
        channelKey: key,
        heldGate,
        side: onA ? "a" : "b",
        owner: ownerFor([heldGate]),
      });
    }
  }

  const type = String(chart?.type || "").trim();
  const profile = String(chart?.profile || "").trim();
  const authority = String(chart?.authority || "").trim();
  const strategy = String(chart?.strategy || "").trim();
  const definedCenters = Array.from(definedSet);
  const activatedGates = Array.from(activeSet).sort((x, y) => x - y);
  const isReflector =
    type.toLowerCase() === "reflector" ||
    (chart != null && definedCenters.length === 0 && completedChannelKeys.length === 0);

  const { birthDeg, designDeg, arcSweepDeg } = extractSunCompassAngles(chart);

  return {
    personalityGates,
    designGates,
    activatedGates,
    definedCenters,
    completedChannelKeys,
    channelOwners,
    hangingGates,
    isReflector,
    type,
    profile,
    authority,
    strategy,
    birthDeg,
    designDeg,
    arcSweepDeg,
  };
}

export type TimelineStateInput = {
  elapsedMs: number;
  durationMs: number;
  natalReady: boolean;
  readyAtElapsedMs: number | null;
  reducedMotion: boolean;
  mode: ChartDrawingMode;
};

export type TimelineState = {
  progress: number;
  beatIndex: ChartDrawingBeatIndex;
  waitingForApi: boolean;
  breatheSeconds: number;
  signatureVisible: boolean;
  canSkip: boolean;
  shouldAutoComplete: boolean;
};

const HOLD_PROGRESS = 0.185;

export function beatIndexForProgress(progress: number): ChartDrawingBeatIndex {
  if (progress < 0.19) return 0;
  if (progress < 0.4) return 1;
  if (progress < 0.59) return 2;
  if (progress < 0.82) return 3;
  return 4;
}

export function computeTimelineState(input: TimelineStateInput): TimelineState {
  const safeDuration = Math.max(800, input.durationMs);
  const elapsed = Math.max(0, input.elapsedMs);

  if (input.reducedMotion) {
    return {
      progress: input.natalReady ? 1 : 0.16,
      beatIndex: input.natalReady ? 4 : 0,
      waitingForApi: !input.natalReady,
      breatheSeconds: 0,
      signatureVisible: input.natalReady,
      canSkip: input.natalReady,
      shouldAutoComplete: input.natalReady,
    };
  }

  const beat1EndMs = safeDuration * 0.19;

  if (!input.natalReady) {
    const progress =
      elapsed <= beat1EndMs ? clamp01(elapsed / beat1EndMs) * HOLD_PROGRESS : HOLD_PROGRESS;
    const waitingForApi = elapsed > beat1EndMs;
    const breatheSeconds = waitingForApi ? (elapsed - beat1EndMs) / 1000 : 0;
    return {
      progress,
      beatIndex: 0,
      waitingForApi,
      breatheSeconds,
      signatureVisible: false,
      canSkip: false,
      shouldAutoComplete: false,
    };
  }

  const readyAt = input.readyAtElapsedMs == null ? elapsed : Math.max(0, input.readyAtElapsedMs);
  let progress: number;
  let finishedAt: number;

  if (readyAt <= beat1EndMs) {
    progress = clamp01(elapsed / safeDuration);
    finishedAt = safeDuration;
  } else {
    const postReady = Math.max(0, elapsed - readyAt);
    progress = HOLD_PROGRESS + (1 - HOLD_PROGRESS) * clamp01(postReady / SLOW_API_IGNITION_MS);
    finishedAt = readyAt + SLOW_API_IGNITION_MS;
  }

  const signatureVisible = progress >= 0.82;
  const canSkip = input.mode === "try" ? true : progress >= 0.82;
  const shouldAutoComplete = elapsed >= finishedAt + POST_SETTLE_AUTO_ADVANCE_MS;

  return {
    progress,
    beatIndex: beatIndexForProgress(progress),
    waitingForApi: false,
    breatheSeconds: 0,
    signatureVisible,
    canSkip,
    shouldAutoComplete,
  };
}

const MONTHS_EN = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const MONTHS_NL = [
  "jan", "feb", "mrt", "apr", "mei", "jun",
  "jul", "aug", "sep", "okt", "nov", "dec",
] as const;

const MONTHS_ES = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
] as const;

export function formatBirthStamp(input: {
  birthCity?: string | null;
  birthDate?: string | null;
  birthTime?: string | null;
  timeUnknown?: boolean;
  locale?: "en" | "nl" | "es";
}): string | null {
  const parts: string[] = [];
  const cityRaw = String(input.birthCity || "").trim();
  if (cityRaw) {
    const shortCity = cityRaw.split(",")[0]?.trim();
    if (shortCity) parts.push(shortCity);
  }
  const dateRaw = String(input.birthDate || "").trim();
  const match = dateRaw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = match[1];
    const monthIdx = Number(match[2]) - 1;
    const day = Number(match[3]);
    const table =
      input.locale === "es"
        ? MONTHS_ES
        : input.locale === "nl"
          ? MONTHS_NL
          : MONTHS_EN;
    if (monthIdx >= 0 && monthIdx < 12 && day >= 1 && day <= 31) {
      parts.push(`${day} ${table[monthIdx]} ${year}`);
    }
  }
  if (!input.timeUnknown) {
    const timeRaw = String(input.birthTime || "").trim();
    const tm = timeRaw.match(/^(\d{2}:\d{2})/);
    if (tm) parts.push(tm[1]);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}
