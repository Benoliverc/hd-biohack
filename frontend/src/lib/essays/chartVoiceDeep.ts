"use client";

/**
 * Other-person Chart voice for deep dive. No name: today's self copy.
 * A name fills {name} with a function replacer.
 * Anything other than Dutch resolves to English, same as Type.
 * Dutch voice tables load lazily via useChartVoiceDeepLazy() so EN never downloads them.
 */
import { useEffect, useState } from "react";
import { PROFILE_LINE_NAMES_NL } from "@/lib/hdCore";
import type { Locale } from "@/lib/i18n/types";
import {
  DEEP_DIVE_DEFINED_CENTER_COPY as DEEP_DIVE_DEFINED_CENTER_COPY_EN,
  DEFINITION_COPY as DEFINITION_COPY_EN,
  channelMeaning as channelMeaningEn,
  profileLearnMore as profileLearnMoreEn,
  type CenterKey,
} from "@/lib/hdCopy";
import { CHANNEL_COPY as CHANNEL_COPY_EN } from "@/lib/hdChannelCopy";
import { DEFINED_CENTER_VOICE_EN } from "./chartVoiceDefinedCenters.en";
import { CHANNEL_FALLBACK_VOICE_EN, CHANNEL_VOICE_EN } from "./chartVoiceChannels.en";
import { DEFINITION_VOICE_EN } from "./chartVoiceDefinition.en";
import {
  PROFILE_INVALID_VOICE_EN,
  PROFILE_LINE_VOICE_EN,
  PROFILE_STITCH_VOICE_EN,
  PROFILE_VOICE_EN,
} from "./chartVoiceProfile.en";
import { chartVoiceLanguage, fillChartVoiceName, spokenChartVoiceName } from "./chartVoiceFormat";
import type { ChartVoiceDeepNl } from "./chartVoiceDeep.nl";

const LINE_NAME = ["", "Investigator", "Hermit", "Martyr", "Opportunist", "Heretic", "Role Model"];

let cachedNl: ChartVoiceDeepNl | null = null;
let nlPromise: Promise<ChartVoiceDeepNl> | null = null;

function loadNlChartVoiceDeep(): Promise<ChartVoiceDeepNl> {
  if (cachedNl) return Promise.resolve(cachedNl);
  if (!nlPromise) {
    nlPromise = import("./chartVoiceDeep.nl")
      .then((mod) => {
        cachedNl = mod.CHART_VOICE_DEEP_NL;
        return cachedNl;
      })
      .catch((err) => {
        nlPromise = null;
        throw err;
      });
  }
  return nlPromise;
}

/** Triggers lazy load of Dutch deep-dive voice essays when locale === "nl" and re-renders once ready. */
export function useChartVoiceDeepLazy(locale: Locale): boolean {
  const [ready, setReady] = useState<boolean>(locale !== "nl" || cachedNl !== null);

  useEffect(() => {
    if (locale !== "nl") {
      setReady(true);
      return;
    }
    if (cachedNl) {
      setReady(true);
      return;
    }
    let cancelled = false;
    void loadNlChartVoiceDeep()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        /* keep EN fallback; next retry clears nlPromise */
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  return ready;
}

export function deepDiveProfileLearnMore(profile: string, locale: Locale, personName?: string): string {
  const name = spokenChartVoiceName(personName);
  const nl = chartVoiceLanguage(locale) === "nl" ? cachedNl : null;
  if (!name) return nl ? nl.profileLearnMore(profile) : profileLearnMoreEn(profile);
  const raw = profile.trim();
  const match = /^(\d)\s*\/\s*(\d)$/.exec(raw);
  if (!match) {
    return fillChartVoiceName(nl ? nl.PROFILE_INVALID_VOICE_NL : PROFILE_INVALID_VOICE_EN, name);
  }
  const key = `${match[1]}/${match[2]}`;
  const combos = nl ? nl.PROFILE_VOICE_NL : PROFILE_VOICE_EN;
  if (combos[key]) return fillChartVoiceName(combos[key], name);
  const lines = nl ? nl.PROFILE_LINE_VOICE_NL : PROFILE_LINE_VOICE_EN;
  const stitch = nl ? nl.PROFILE_STITCH_VOICE_NL : PROFILE_STITCH_VOICE_EN;
  const a = Number(match[1]);
  const b = Number(match[2]);
  const lineLabel = (n: number) => (nl ? PROFILE_LINE_NAMES_NL[n] || LINE_NAME[n] || "" : LINE_NAME[n] || "");
  return stitch
    .replaceAll("{a}", () => String(a))
    .replaceAll("{b}", () => String(b))
    .replaceAll("{lineA}", () => lineLabel(a))
    .replaceAll("{lineB}", () => lineLabel(b))
    .replaceAll("{briefA}", () => fillChartVoiceName(lines[String(a)] || "", name))
    .replaceAll("{briefB}", () => fillChartVoiceName(lines[String(b)] || "", name))
    .replaceAll("{name}", () => name);
}

export function deepDiveDefinitionCopy(definition: string, locale: Locale, personName?: string) {
  const name = spokenChartVoiceName(personName);
  const nl = chartVoiceLanguage(locale) === "nl" ? cachedNl : null;
  const self = (nl ? nl.DEFINITION_COPY : DEFINITION_COPY_EN)[definition];
  if (!name) return self;
  const other = (nl ? nl.DEFINITION_VOICE_NL : DEFINITION_VOICE_EN)[definition];
  if (!other) return self;
  return {
    summary: fillChartVoiceName(other.summary, name),
    learnMore: fillChartVoiceName(other.learnMore, name),
  };
}

export function deepDiveDefinedCenterCopy(center: CenterKey, locale: Locale, personName?: string): string {
  const name = spokenChartVoiceName(personName);
  const nl = chartVoiceLanguage(locale) === "nl" ? cachedNl : null;
  if (!name) return (nl ? nl.DEEP_DIVE_DEFINED_CENTER_COPY : DEEP_DIVE_DEFINED_CENTER_COPY_EN)[center];
  const other = (nl ? nl.DEFINED_CENTER_VOICE_NL : DEFINED_CENTER_VOICE_EN)[center];
  return fillChartVoiceName(other, name);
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
  const name = spokenChartVoiceName(personName);
  const nl = chartVoiceLanguage(locale) === "nl" ? cachedNl : null;
  if (!name) return nl ? nl.channelMeaning(gates, channelName) : channelMeaningEn(gates, channelName);
  const self = nl ? nl.CHANNEL_COPY_NL : CHANNEL_COPY_EN;
  const other = nl ? nl.CHANNEL_VOICE_NL : CHANNEL_VOICE_EN;
  const fallback = nl ? nl.CHANNEL_FALLBACK_VOICE_NL : CHANNEL_FALLBACK_VOICE_EN;
  const key = channelKey(gates, channelName, self);
  if (key && other[key]) return fillChartVoiceName(other[key], name);
  return fillChartVoiceName(fallback, name);
}
