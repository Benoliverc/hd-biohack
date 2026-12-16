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
import type { Locale, MessageKey } from "@/lib/i18n";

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

export function formatRecallDay(isoDay: string, locale: Locale): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || !m || !d) return isoDay;
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(locale === "nl" ? "nl-NL" : "en-GB", {
      timeZone: "UTC",
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(utc);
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
  locale: Locale;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  displayCenter: (center: string) => string;
}): { headline: string; quote: string | null } | null {
  const { recall, locale, t, displayCenter } = args;
  if (!recall || !recall.last_day || !recall.last_reflection) return null;

  const dayText = formatRecallDay(recall.last_day, locale);
  const reflText = t(reflectionLabelKey(recall.last_reflection));
  const note = recall.last_note?.trim() || null;

  // Pattern recall when 3+ matching prior reflections exist.
  if (recall.matched_total >= 3 && recall.match_kind === "moment") {
    const momentKey = reflectionMomentLabelKey(recall.match_moment);
    if (momentKey) {
      const momentLabel = t(momentKey);
      const useAligned = recall.matched_aligned >= recall.matched_stretched;
      const headline = useAligned
        ? t("today.reflection.recallPatternAligned", {
            total: recall.matched_total,
            moment: momentLabel,
            count: recall.matched_aligned,
          })
        : t("today.reflection.recallPatternStretched", {
            total: recall.matched_total,
            moment: momentLabel,
            count: recall.matched_stretched,
          });
      const quote = note
        ? t("today.reflection.recallQuote", { day: dayText, note })
        : null;
      return { headline, quote };
    }
  }

  if (recall.match_kind === "moment") {
    const momentKey = reflectionMomentLabelKey(recall.match_moment);
    if (!momentKey) return null;
    const headline = t("today.reflection.recallMoment", {
      moment: t(momentKey),
      day: dayText,
      reflection: reflText,
    });
    const quote = note ? t("today.reflection.recallNoteOnly", { note }) : null;
    return { headline, quote };
  }

  if (recall.match_kind === "center" && recall.match_center) {
    const headline = t("today.reflection.recallCenter", {
      center: displayCenter(recall.match_center),
      day: dayText,
      reflection: reflText,
    });
    const quote = note ? t("today.reflection.recallNoteOnly", { note }) : null;
    return { headline, quote };
  }

  return null;
}
