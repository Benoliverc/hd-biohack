/**
 * Locked Today Morning Brief copy. English and Dutch only.
 * These strings stay out of the five-locale catalogs so de, es, and fr stay untouched.
 * Feature name Sky stays English. Dutch uses informal je/jij. No typographic dashes.
 */

export function moreSkyLabel(locale: string): string {
  return locale === "nl" ? "Meer sky" : "More sky";
}

/** Feature name stays English in both locales. */
export function typeCompassLabel(): string {
  return "Type compass";
}

export function eveningCloseTickPrompt(locale: string): string {
  return locale === "nl"
    ? "Vink af wanneer je de dag wilt sluiten."
    : "Tick when you are ready to close the day.";
}

export function eveningCloseTickAria(locale: string): string {
  return locale === "nl" ? "Sluit de dag" : "Close the day";
}
