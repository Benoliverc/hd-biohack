/**
 * Center inspector voice. Kept separate from the deep-dive essays so the
 * Chart shell can load this without the channel and profile catalogs.
 */
import type { DisplayLocale } from "@/lib/hdCore";
import type { CenterKey } from "@/lib/hdCopy";
import { resolveHdCopy } from "./resolveHdCopy";
import { CENTER_VOICE_EN } from "./chartVoiceCenters.en";
import { CENTER_VOICE_ES } from "./chartVoiceCenters.es";
import { CENTER_VOICE_NL } from "./chartVoiceCenters.nl";
import { chartVoiceLanguage, fillChartVoiceName, spokenChartVoiceName } from "./chartVoiceFormat";

export function centerInspectorCopy(center: string, locale: DisplayLocale, personName?: string) {
  const name = spokenChartVoiceName(personName);
  const language = chartVoiceLanguage(locale);
  const self = resolveHdCopy(language).CENTER_COPY[center as CenterKey];
  if (!self) return undefined;
  if (!name) return self;
  const other = (language === "es" ? CENTER_VOICE_ES : language === "nl" ? CENTER_VOICE_NL : CENTER_VOICE_EN)[center as CenterKey];
  if (!other) return self;
  return {
    defined: fillChartVoiceName(other.defined, name),
    open: fillChartVoiceName(other.open, name),
    bodyHint: fillChartVoiceName(other.bodyHint, name),
  };
}
