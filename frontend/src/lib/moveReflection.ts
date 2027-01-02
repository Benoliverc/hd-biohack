/**
 * Post-Move 1-tap reflection helpers:
 * - Authority/Type-aware deterministic micro-echoes (no LLM, no scores)
 * - Weather / open-center recall formatting
 * - Calm weekly reflection rhythm summary
 */

import {
  normalizeAuthorityClass,
  normalizeHdType,
} from "@/lib/eveningSignatureClose";
import {
  isLifestyleMoveItemId,
  loadDayCompletions,
  type DayCompletions,
  type MoveReflection,
} from "@/lib/protocolCompletions";
import type { MoveReflectionRecall } from "@/lib/api";
import type { DisplayLocale } from "@/lib/hdCore";
import type { MessageKey } from "@/lib/i18n";

export const REFLECTION_PATTERN_THRESHOLD = 5;

export function reflectionLabelKey(reflection: MoveReflection): MessageKey {
  return reflection === "aligned"
    ? "today.reflection.aligned"
    : "today.reflection.stretched";
}

/**
 * Deterministic 1-line HD echo right after tapping Felt aligned / Felt stretched.
 * Aligned leans on natal Authority first, then Type.
 * Stretched recognizes active conditioning weather first, then Type.
 */
export function reflectionMicroEchoKey(args: {
  reflection: MoveReflection;
  natalType?: string | null;
  natalAuthority?: string | null;
  moment?: string | null;
}): MessageKey {
  const typeKey = normalizeHdType(args.natalType);
  const auth = normalizeAuthorityClass(args.natalAuthority);
  const moment = (args.moment || "").trim();

  if (args.reflection === "aligned") {
    if (auth === "emotional") return "today.reflection.echo.aligned.emotional";
    if (auth === "splenic") return "today.reflection.echo.aligned.splenic";
    if (auth === "ego") return "today.reflection.echo.aligned.ego";
    if (auth === "selfProjected") return "today.reflection.echo.aligned.selfProjected";
    if (auth === "mental") return "today.reflection.echo.aligned.mental";
    if (auth === "lunar") return "today.reflection.echo.aligned.lunar";
    if (typeKey === "Generator" || typeKey === "Manifesting Generator") {
      return "today.reflection.echo.aligned.sacral";
    }
    if (typeKey === "Manifestor") return "today.reflection.echo.aligned.manifestor";
    if (typeKey === "Projector") return "today.reflection.echo.aligned.projector";
    if (typeKey === "Reflector") return "today.reflection.echo.aligned.reflector";
    return "today.reflection.echo.aligned.generic";
  }

  // Stretched: honor transient conditioning weather first, then Type.
  if (moment === "borrowed_fuel") return "today.reflection.echo.stretched.borrowedFuel";
  if (moment === "emotional_wave") return "today.reflection.echo.stretched.emotionalWave";
  if (moment === "mental_pressure") return "today.reflection.echo.stretched.mentalPressure";
  if (typeKey === "Generator" || typeKey === "Manifesting Generator") {
    return "today.reflection.echo.stretched.generator";
  }
  if (typeKey === "Manifestor") return "today.reflection.echo.stretched.manifestor";
  if (typeKey === "Projector") return "today.reflection.echo.stretched.projector";
  if (typeKey === "Reflector") return "today.reflection.echo.stretched.reflector";
  return "today.reflection.echo.stretched.generic";
}

export function reflectionMomentLabelKey(moment: string | null | undefined): MessageKey | null {
  switch ((moment || "").trim()) {
    case "quiet_sky":
      return "today.reflection.moment.quietSky";
    case "emotional_wave":
      return "today.reflection.moment.emotionalWave";
    case "borrowed_fuel":
      return "today.reflection.moment.borrowedFuel";
    case "mental_pressure":
      return "today.reflection.moment.mentalPressure";
    case "surplus":
      return "today.reflection.moment.surplus";
    case "recover":
      return "today.reflection.moment.recover";
    default:
      return null;
  }
}

export function formatRecallDay(isoDay: string, locale: DisplayLocale): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || !m || !d) return isoDay;
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(
      locale === "nl" ? "nl-NL" : locale === "es" ? "es-ES" : "en-GB",
      {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
      },
    ).format(utc);
  } catch {
    return isoDay;
  }
}

export type WeekReflectionTally = {
  aligned: number;
  stretched: number;
  total: number;
};

export function countWeekReflections(args: {
  userId: number;
  chartId: number;
  weekKeys: string[];
  todayKey: string;
  todayMap: DayCompletions;
}): WeekReflectionTally {
  let aligned = 0;
  let stretched = 0;
  for (const day of args.weekKeys) {
    const map =
      day === args.todayKey
        ? args.todayMap
        : loadDayCompletions(args.userId, args.chartId, day);
    const moveIds = Object.keys(map)
      .filter((id) => isLifestyleMoveItemId(id) && map[id]?.done)
      .sort();
    if (moveIds.length === 0) continue;
    const ref = map[moveIds[0]]?.reflection;
    if (ref === "aligned") aligned += 1;
    else if (ref === "stretched") stretched += 1;
  }
  return { aligned, stretched, total: aligned + stretched };
}

export function formatReflectionCounts(
  aligned: number,
  stretched: number,
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
): string | null {
  if (aligned > 0 && stretched > 0) {
    return t("today.reflection.countsBoth", { aligned, stretched });
  }
  if (aligned > 0) {
    return t("today.reflection.countsAligned", { aligned });
  }
  if (stretched > 0) {
    return t("today.reflection.countsStretched", { stretched });
  }
  return null;
}

export function buildRecallLine(args: {
  recall: MoveReflectionRecall | null | undefined;
  locale: DisplayLocale;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  displayCenter: (center: string) => string;
}): { headline: string; quote: string | null; noteLabel: string | null } | null {
  const { recall, locale, t, displayCenter } = args;
  if (!recall || !recall.state) return null;

  const dayText = recall.last_day ? formatRecallDay(recall.last_day, locale) : "";
  const note = recall.last_note?.trim() || null;
  const center = recall.match_center ? displayCenter(recall.match_center) : "";

  switch (recall.state) {
    case "spell_drift":
      return {
        headline: t("today.reflection.state.spellDrift"),
        quote: null,
        noteLabel: null,
      };
    case "note_recall":
      if (!dayText || !note) return null;
      return {
        headline: t("today.reflection.state.noteRecall", { day: dayText }),
        quote: note,
        noteLabel: t("today.reflection.recallNoteLabel"),
      };
    case "contrast_friction":
      return {
        headline: t("today.reflection.state.contrastFriction"),
        quote: null,
        noteLabel: null,
      };
    case "center_pattern":
      if (!center) return null;
      return {
        headline: t(
          recall.direction === "aligned"
            ? "today.reflection.state.centerAligned"
            : "today.reflection.state.centerStretched",
          { center }
        ),
        quote: null,
        noteLabel: null,
      };
    case "contrast_sweet_spot":
      return {
        headline: t("today.reflection.state.contrastSweetSpot"),
        quote: null,
        noteLabel: null,
      };
    case "early_echo":
      if (!dayText) return null;
      return {
        headline: t(
          recall.direction === "stretched"
            ? "today.reflection.state.earlyEchoStretched"
            : "today.reflection.state.earlyEchoAligned",
          { day: dayText }
        ),
        quote: null,
        noteLabel: null,
      };
    default:
      return null;
  }
}

/** Post-tap override for the existing micro-echo slot. Null keeps the HD echo. */
export function reflectionPostEchoKey(args: {
  reflection: MoveReflection;
  note?: string | null;
  recall?: MoveReflectionRecall | null;
}): MessageKey | null {
  if (args.reflection === "aligned" && args.recall?.flip_if_aligned) {
    return "today.reflection.post.patternFlip";
  }
  if (
    args.reflection === "stretched" &&
    !(args.note || "").trim() &&
    args.recall?.nudge_note_if_stretched
  ) {
    return "today.reflection.post.noteNudge";
  }
  return null;
}
