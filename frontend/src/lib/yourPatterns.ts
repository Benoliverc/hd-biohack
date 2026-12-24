/**
 * Your patterns copy helpers. Deterministic, no scores.
 */

import type { ExperimentPattern, ExperimentPatternNote } from "@/lib/api";
import { displayCenter } from "@/lib/hdCore";
import type { Locale, MessageKey } from "@/lib/i18n";
import { formatRecallDay, reflectionMomentLabelKey } from "@/lib/moveReflection";

type Translate = (
  key: MessageKey,
  vars?: Record<string, string | number>
) => string;

const PATTERN_MOMENT_KEYS: Record<string, MessageKey> = {
  quiet_sky: "history.patterns.moment.quietSky",
  emotional_wave: "history.patterns.moment.emotionalWave",
  borrowed_fuel: "history.patterns.moment.borrowedFuel",
  mental_pressure: "history.patterns.moment.mentalPressure",
  surplus: "history.patterns.moment.surplus",
  recover: "history.patterns.moment.recover",
};

export function patternMomentPhraseKey(
  moment: string | null | undefined
): MessageKey | null {
  const key = PATTERN_MOMENT_KEYS[(moment || "").trim()];
  return key || null;
}

export function buildPatternLine(
  pattern: ExperimentPattern,
  t: Translate,
  displayCenterFn: (center: string) => string = displayCenter
): string | null {
  if (pattern.kind === "moment_aligned" || pattern.kind === "moment_stretched") {
    const phraseKey = patternMomentPhraseKey(pattern.moment);
    if (!phraseKey) return null;
    const sky = t(phraseKey);
    return t(
      pattern.kind === "moment_aligned"
        ? "history.patterns.momentAligned"
        : "history.patterns.momentStretched",
      { sky }
    );
  }
  if (pattern.kind === "center_aligned" || pattern.kind === "center_stretched") {
    const center = (pattern.center || "").trim();
    if (!center) return null;
    return t(
      pattern.kind === "center_aligned"
        ? "history.patterns.centerAligned"
        : "history.patterns.centerStretched",
      { center: displayCenterFn(center) }
    );
  }
  return null;
}

export function patternNoteSky(
  note: ExperimentPatternNote,
  t: Translate,
  displayCenterFn: (center: string) => string = displayCenter
): string | null {
  const momentKey = reflectionMomentLabelKey(note.moment);
  if (momentKey) return t(momentKey);
  const center = (note.centers || []).find((value) => value.trim());
  if (!center) return null;
  return displayCenterFn(center);
}

export function buildPatternNoteMeta(
  note: ExperimentPatternNote,
  locale: Locale,
  t: Translate,
  displayCenterFn: (center: string) => string = displayCenter
): string | null {
  const sky = patternNoteSky(note, t, displayCenterFn);
  if (!sky) return null;
  return t("history.patterns.noteMeta", {
    day: formatRecallDay(note.day, locale),
    sky,
  });
}
