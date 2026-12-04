/**
 * Other-person Chart voice for leftovers after the shipped third-person pass.
 * No name: today's self copy. A name fills {name} with a function replacer.
 * Anything other than Dutch resolves to English, same as Type.
 */
import type { Locale } from "@/lib/i18n/types";
import type { CenterKey } from "@/lib/hdCopy";
import { CHANNEL_COPY as CHANNEL_COPY_EN } from "@/lib/hdChannelCopy";
import { CHANNEL_COPY as CHANNEL_COPY_NL } from "@/lib/essays/hdChannelCopy.nl";
import { CENTER_VOICE_EN } from "./chartVoiceCenters.en";
import { CENTER_VOICE_NL } from "./chartVoiceCenters.nl";
import { DEFINED_CENTER_VOICE_EN } from "./chartVoiceDefinedCenters.en";
import { DEFINED_CENTER_VOICE_NL } from "./chartVoiceDefinedCenters.nl";
import { CHANNEL_FALLBACK_VOICE_EN, CHANNEL_VOICE_EN } from "./chartVoiceChannels.en";
import { CHANNEL_FALLBACK_VOICE_NL, CHANNEL_VOICE_NL } from "./chartVoiceChannels.nl";
import { DEFINITION_VOICE_EN } from "./chartVoiceDefinition.en";
import { DEFINITION_VOICE_NL } from "./chartVoiceDefinition.nl";
import {
  PROFILE_INVALID_VOICE_EN,
  PROFILE_LINE_VOICE_EN,
  PROFILE_STITCH_VOICE_EN,
  PROFILE_VOICE_EN,
} from "./chartVoiceProfile.en";
import {
  PROFILE_INVALID_VOICE_NL,
  PROFILE_LINE_VOICE_NL,
  PROFILE_STITCH_VOICE_NL,
  PROFILE_VOICE_NL,
} from "./chartVoiceProfile.nl";
import { resolveHdCopy } from "./resolveHdCopy";

const LINE_NAME = ["", "Investigator", "Hermit", "Martyr", "Opportunist", "Heretic", "Role Model"];

function languageOf(locale: Locale): "en" | "nl" {
  return locale === "nl" ? "nl" : "en";
}

function fillName(template: string, name: string): string {
  return template.replaceAll("{name}", () => name);
}

function spokenName(personName?: string): string {
  return (personName || "").trim();
}

export function deepDiveProfileLearnMore(profile: string, locale: Locale, personName?: string): string {
  const name = spokenName(personName);
  const language = languageOf(locale);
  if (!name) return resolveHdCopy(language).profileLearnMore(profile);
  const raw = profile.trim();
  const match = /^(\d)\s*\/\s*(\d)$/.exec(raw);
  if (!match) {
    return fillName(language === "nl" ? PROFILE_INVALID_VOICE_NL : PROFILE_INVALID_VOICE_EN, name);
  }
  const key = `${match[1]}/${match[2]}`;
  const combos = language === "nl" ? PROFILE_VOICE_NL : PROFILE_VOICE_EN;
  if (combos[key]) return fillName(combos[key], name);
  const lines = language === "nl" ? PROFILE_LINE_VOICE_NL : PROFILE_LINE_VOICE_EN;
  const stitch = language === "nl" ? PROFILE_STITCH_VOICE_NL : PROFILE_STITCH_VOICE_EN;
  const a = Number(match[1]);
  const b = Number(match[2]);
  return stitch
    .replaceAll("{a}", () => String(a))
    .replaceAll("{b}", () => String(b))
    .replaceAll("{lineA}", () => LINE_NAME[a] || "")
    .replaceAll("{lineB}", () => LINE_NAME[b] || "")
    .replaceAll("{briefA}", () => fillName(lines[String(a)] || "", name))
    .replaceAll("{briefB}", () => fillName(lines[String(b)] || "", name))
    .replaceAll("{name}", () => name);
}

export function deepDiveDefinitionCopy(definition: string, locale: Locale, personName?: string) {
  const name = spokenName(personName);
  const language = languageOf(locale);
  const self = resolveHdCopy(language).DEFINITION_COPY[definition];
  if (!name) return self;
  const other = (language === "nl" ? DEFINITION_VOICE_NL : DEFINITION_VOICE_EN)[definition];
  if (!other) return self;
  return {
    summary: fillName(other.summary, name),
    learnMore: fillName(other.learnMore, name),
  };
}

export function deepDiveDefinedCenterCopy(center: CenterKey, locale: Locale, personName?: string): string {
  const name = spokenName(personName);
  const language = languageOf(locale);
  if (!name) return resolveHdCopy(language).DEEP_DIVE_DEFINED_CENTER_COPY[center];
  const other = (language === "nl" ? DEFINED_CENTER_VOICE_NL : DEFINED_CENTER_VOICE_EN)[center];
  return fillName(other, name);
}

export function centerInspectorCopy(center: string, locale: Locale, personName?: string) {
  const name = spokenName(personName);
  const language = languageOf(locale);
  const self = resolveHdCopy(language).CENTER_COPY[center as CenterKey];
  if (!self) return undefined;
  if (!name) return self;
  const other = (language === "nl" ? CENTER_VOICE_NL : CENTER_VOICE_EN)[center as CenterKey];
  if (!other) return self;
  return {
    defined: fillName(other.defined, name),
    open: fillName(other.open, name),
    bodyHint: fillName(other.bodyHint, name),
  };
}

function channelKey(
  gates: number[],
  channelName: string | undefined,
  self: Record<string, string>,
): string | undefined {
  if (gates.length >= 2) {
    const key = [...gates].map(Number).sort((a, b) => a - b).join("-");
    if (self[key]) return key;
  }
  if (channelName) {
    const needle = channelName.toLowerCase() + " ";
    const hit = Object.entries(self).find(([, text]) => text.toLowerCase().startsWith(needle));
    if (hit) return hit[0];
  }
  return undefined;
}

export function channelEssayForPerson(
  gates: number[],
  channelName: string | undefined,
  locale: Locale,
  personName?: string,
): string {
  const name = spokenName(personName);
  const language = languageOf(locale);
  if (!name) return resolveHdCopy(language).channelMeaning(gates, channelName);
  const self = language === "nl" ? CHANNEL_COPY_NL : CHANNEL_COPY_EN;
  const other = language === "nl" ? CHANNEL_VOICE_NL : CHANNEL_VOICE_EN;
  const fallback = language === "nl" ? CHANNEL_FALLBACK_VOICE_NL : CHANNEL_FALLBACK_VOICE_EN;
  const key = channelKey(gates, channelName, self);
  if (key && other[key]) return fillName(other[key], name);
  return fillName(fallback, name);
}
