/**
 * Incarnation Cross names, lockstep with backend/app/hd/incarnation_cross_catalog.json.
 * English names in every locale. The chart payload supplies the same key, name, and gates.
 */
import catalog from "./incarnationCrossCatalog.json";

export const CROSS_ANGLES = ["Right Angle", "Juxtaposition", "Left Angle"] as const;
export type CrossAngle = (typeof CROSS_ANGLES)[number];

export type CrossGate = { gate: number; line: number };

export type IncarnationCross = {
  key: string;
  name: string;
  angle: CrossAngle;
  personality_sun: CrossGate;
  personality_earth: CrossGate;
  design_sun: CrossGate;
  design_earth: CrossGate;
  shorthand: string;
};

export type CrossCatalogRow = {
  key: string;
  angle_key: "right" | "juxtaposition" | "left";
  angle: CrossAngle;
  name: string;
  personality_sun: number;
  personality_earth: number;
  design_sun: number;
  design_earth: number;
};

export const INCARNATION_CROSS_CATALOG = catalog as CrossCatalogRow[];

const BY_KEY = new Map(INCARNATION_CROSS_CATALOG.map((row) => [row.key, row]));

function isAngle(value: unknown): value is CrossAngle {
  return value === "Right Angle" || value === "Juxtaposition" || value === "Left Angle";
}

function readGate(value: unknown): CrossGate | null {
  if (!value || typeof value !== "object") return null;
  const gate = (value as { gate?: unknown }).gate;
  const line = (value as { line?: unknown }).line;
  if (typeof gate !== "number" || typeof line !== "number") return null;
  if (!Number.isInteger(gate) || !Number.isInteger(line)) return null;
  if (gate < 1 || gate > 64 || line < 1 || line > 6) return null;
  return { gate, line };
}

/** Payload cross, or null when the key, name, angle, or gates are not in the table. */
export function readIncarnationCross(chart: { incarnation_cross?: unknown } | null | undefined): IncarnationCross | null {
  const raw = chart?.incarnation_cross;
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.key !== "string" || typeof row.name !== "string" || !isAngle(row.angle)) return null;
  const known = BY_KEY.get(row.key);
  if (!known || known.name !== row.name || known.angle !== row.angle) return null;
  const personalitySun = readGate(row.personality_sun);
  const personalityEarth = readGate(row.personality_earth);
  const designSun = readGate(row.design_sun);
  const designEarth = readGate(row.design_earth);
  if (!personalitySun || !personalityEarth || !designSun || !designEarth) return null;
  if (
    personalitySun.gate !== known.personality_sun ||
    personalityEarth.gate !== known.personality_earth ||
    designSun.gate !== known.design_sun ||
    designEarth.gate !== known.design_earth
  ) {
    return null;
  }
  const shorthand = `${personalitySun.gate}/${personalityEarth.gate} | ${designSun.gate}/${designEarth.gate}`;
  if (row.shorthand !== undefined && row.shorthand !== shorthand) return null;
  return {
    key: known.key,
    name: known.name,
    angle: known.angle,
    personality_sun: personalitySun,
    personality_earth: personalityEarth,
    design_sun: designSun,
    design_earth: designEarth,
    shorthand,
  };
}

/** Quiet Chart header line under Type and Profile. */
export function chartHeaderCross(chart: { incarnation_cross?: unknown } | null | undefined): string | null {
  const cross = readIncarnationCross(chart);
  if (!cross) return null;
  return `${cross.name} · ${cross.shorthand}`;
}

export function crossGateLabel(gate: CrossGate): string {
  return `${gate.gate}.${gate.line}`;
}
