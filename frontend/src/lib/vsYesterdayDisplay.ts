/**
 * Humanize Vs yesterday from/to keys for user-facing pills.
 * API comparison keys may keep underscores and pipes; display must not.
 */

import { displayCenter, displayPlanet, type DisplayLocale } from "@/lib/hdCore";

const SPACE_NL_MAP: Record<string, string> = {
  people: "Mensen",
  alone: "Alleen",
  nature: "Natuur",
  focus: "Focus",
  out: "Onderweg",
};

const SPACE_ES_MAP: Record<string, string> = {
  people: "Con gente",
  alone: "A solas",
  nature: "Naturaleza",
  focus: "Enfoque",
  out: "Fuera",
};

const ENERGY_NL_MAP: Record<string, string> = {
  Drained: "Leeg",
  Low: "Laag",
  Steady: "Stabiel",
  Charged: "Opgeladen",
  Hyper: "Zeer hoog",
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
};

const ENERGY_ES_MAP: Record<string, string> = {
  Drained: "Agotada",
  Low: "Baja",
  Steady: "Estable",
  Charged: "Cargada",
  Hyper: "Muy alta",
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
};

/** Centers: Solar_Plexus,Spleen → Solar Plexus, Spleen (or Milt in NL, Bazo in ES) */
export function formatVsCentersKey(raw: string, locale: DisplayLocale = "en"): string {
  const s = String(raw || "").trim();
  if (!s || s === "none") return locale === "nl" ? "geen" : locale === "es" ? "ninguno" : s || "none";
  return s
    .split(",")
    .map((part) => {
      const clean = part.trim();
      if (!clean) return "";
      return locale === "nl" || locale === "es" ? displayCenter(clean, locale) : clean.replace(/_/g, " ");
    })
    .filter(Boolean)
    .join(", ");
}

/** Bridges: 10-20|28-38 → 10-20, 28-38 */
export function formatVsBridgeKey(raw: string, locale: DisplayLocale = "en"): string {
  const s = String(raw || "").trim();
  if (!s || s === "none") return locale === "nl" ? "geen" : locale === "es" ? "ninguno" : s || "none";
  return s
    .split("|")
    .map((part) => part.trim().replace(/[–—]/g, "-"))
    .filter(Boolean)
    .join(", ");
}

/** Hanging gates stay numeric lists; normalize separators. */
export function formatVsHangingKey(raw: string, locale: DisplayLocale = "en"): string {
  const s = String(raw || "").trim();
  if (!s || s === "none") return locale === "nl" ? "geen" : locale === "es" ? "ninguno" : s || "none";
  return s
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export type VsField =
  | "moon"
  | "sun"
  | "earth"
  | "hanging_pressure"
  | "bridge"
  | "newly_defined"
  | "energy"
  | "space"
  | string;

/** Format one from/to value for a Vs yesterday field. */
export function formatVsYesterdayValue(
  field: VsField,
  raw: string,
  locale: DisplayLocale = "en",
): string {
  const s = String(raw ?? "").trim();
  if (field === "newly_defined") return formatVsCentersKey(s, locale);
  if (field === "bridge") return formatVsBridgeKey(s, locale);
  if (field === "hanging_pressure") return formatVsHangingKey(s, locale);
  if (locale === "nl") {
    if (!s || s === "none") return s === "none" ? "geen" : "";
    if (field === "space") return SPACE_NL_MAP[s.toLowerCase()] || s;
    if (field === "energy") {
      return ENERGY_NL_MAP[s] || ENERGY_NL_MAP[s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()] || s;
    }
  }
  if (locale === "es") {
    if (!s || s === "none") return s === "none" ? "ninguno" : "";
    if (field === "space") return SPACE_ES_MAP[s.toLowerCase()] || s;
    if (field === "energy") {
      return ENERGY_ES_MAP[s] || ENERGY_ES_MAP[s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()] || s;
    }
  }
  return String(raw ?? "");
}

/** Sky / weather deltas that mean Today is not "same weather" even if Energy/Space are quiet. */
export const VS_SKY_FIELDS = new Set([
  "moon",
  "sun",
  "earth",
  "hanging_pressure",
  "bridge",
  "newly_defined",
]);

export function vsYesterdayHasSkyChange(
  deltas: ReadonlyArray<{ field: string }> | null | undefined
): boolean {
  if (!deltas || deltas.length === 0) return false;
  return deltas.some((d) => VS_SKY_FIELDS.has(d.field));
}

/** Change-line / daily_signal sources that mean Moon/Sun/sky moved. */
export const SKY_CHANGE_SOURCES = new Set([
  "moon_gate",
  "moon_line",
  "sun_gate",
  "sun_line",
  "hanging_pressure",
  "conditioning",
]);

export function changeLineIsSkyChange(source: string | null | undefined): boolean {
  if (!source) return false;
  return SKY_CHANGE_SOURCES.has(source);
}

/** Planetary gates table: North_Node / South_Node and localized planet names. */
export function formatPlanetLabel(raw: string, locale: DisplayLocale = "en"): string {
  return displayPlanet(raw, locale);
}
