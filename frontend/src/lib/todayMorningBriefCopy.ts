/**
 * Locked Today Morning Brief copy. English and Dutch only.
 * These strings stay out of the five-locale catalogs so de, es, and fr stay untouched.
 * Dutch uses informal je/jij. No typographic dashes.
 */

export function moreSkyLabel(locale: string): string {
  return locale === "nl" ? "Meer hemel" : "More sky";
}

/** Feature name stays English in both locales. */
export function typeCompassLabel(): string {
  return "Type compass";
}
