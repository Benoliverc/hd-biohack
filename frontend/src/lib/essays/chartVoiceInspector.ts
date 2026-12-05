/**
 * Center inspector voice. Kept separate from the deep-dive essays so the
 * Chart shell can load this without the channel and profile catalogs.
 */
import type { Locale } from "@/lib/i18n/types";
import type { CenterKey } from "@/lib/hdCopy";
import { resolveHdCopy } from "./resolveHdCopy";
import { CENTER_VOICE_EN } from "./chartVoiceCenters.en";
import { CENTER_VOICE_NL } from "./chartVoiceCenters.nl";
import { chartVoiceLanguage, fillChartVoiceName, spokenChartVoiceName } from "./chartVoiceFormat";

export function centerInspectorCopy(center: string, locale: Locale, personName?: string) {
  const name = spokenChartVoiceName(personName);
  const language = chartVoiceLanguage(locale);
  const self = resolveHdCopy(language).CENTER_COPY[center as CenterKey];
  if (!self) return undefined;
  if (!name) return self;
  const other = (language === "nl" ? CENTER_VOICE_NL : CENTER_VOICE_EN)[center as CenterKey];
  if (!other) return self;
  return {
    defined: fillChartVoiceName(other.defined, name),
    open: fillChartVoiceName(other.open, name),
    bodyHint: fillChartVoiceName(other.bodyHint, name),
  };
}
