"use client";

/**
 * Other-person Chart voice for deep dive. No name: today's self copy.
 * A name fills {name} with a function replacer.
 * Dutch and Spanish voice tables load lazily via useChartVoiceDeepLazy() so EN never downloads them.
 */
import { useEffect, useState } from "react";
import { PROFILE_LINE_NAMES_ES, PROFILE_LINE_NAMES_NL, type DisplayLocale } from "@/lib/hdCore";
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
import type { ChartVoiceDeepEs } from "./chartVoiceDeep.es";

const LINE_NAME = ["", "Investigator", "Hermit", "Martyr", "Opportunist", "Heretic", "Role Model"];

let cachedNl: ChartVoiceDeepNl | null = null;
let nlPromise: Promise<ChartVoiceDeepNl> | null = null;
let cachedEs: ChartVoiceDeepEs | null = null;
let esPromise: Promise<ChartVoiceDeepEs> | null = null;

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

function loadEsChartVoiceDeep(): Promise<ChartVoiceDeepEs> {
  if (cachedEs) return Promise.resolve(cachedEs);
  if (!esPromise) {
    esPromise = import("./chartVoiceDeep.es")
      .then((mod) => {
        cachedEs = mod.CHART_VOICE_DEEP_ES;
        return cachedEs;
      })
      .catch((err) => {
        esPromise = null;
        throw err;
      });
  }
  return esPromise;
}

function isChartVoiceDeepReady(loc: DisplayLocale): boolean {
  return loc === "nl" ? cachedNl !== null : loc === "es" ? cachedEs !== null : true;
}

/** Triggers lazy load of Dutch/Spanish deep-dive voice essays and re-renders once ready. */
export function useChartVoiceDeepLazy(locale: DisplayLocale): boolean {
  const [ready, setReady] = useState<boolean>(isChartVoiceDeepReady(locale));

  useEffect(() => {
    if (isChartVoiceDeepReady(locale)) {
      setReady(true);
      return;
    }
    let cancelled = false;
    const loader = locale === "es" ? loadEsChartVoiceDeep() : loadNlChartVoiceDeep();
    void loader
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        /* keep EN fallback; next retry clears promise */
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  return ready;
}

export function deepDiveProfileLearnMore(profile: string, locale: DisplayLocale, personName?: string): string {
  const name = spokenChartVoiceName(personName);
  const lang = chartVoiceLanguage(locale);
  const nl = lang === "nl" ? cachedNl : null;
  const es = lang === "es" ? cachedEs : null;
  if (!name) return es ? es.profileLearnMore(profile) : nl ? nl.profileLearnMore(profile) : profileLearnMoreEn(profile);
  const raw = profile.trim();
  const match = /^(\d)\s*\/\s*(\d)$/.exec(raw);
  if (!match) {
    const inv = es ? es.PROFILE_INVALID_VOICE_ES : nl ? nl.PROFILE_INVALID_VOICE_NL : PROFILE_INVALID_VOICE_EN;
    return fillChartVoiceName(inv, name);
  }
  const key = `${match[1]}/${match[2]}`;
  const combos = es ? es.PROFILE_VOICE_ES : nl ? nl.PROFILE_VOICE_NL : PROFILE_VOICE_EN;
  if (combos[key]) return fillChartVoiceName(combos[key], name);
  const lines = es ? es.PROFILE_LINE_VOICE_ES : nl ? nl.PROFILE_LINE_VOICE_NL : PROFILE_LINE_VOICE_EN;
  const stitch = es ? es.PROFILE_STITCH_VOICE_ES : nl ? nl.PROFILE_STITCH_VOICE_NL : PROFILE_STITCH_VOICE_EN;
  const a = Number(match[1]);
  const b = Number(match[2]);
  const lineLabel = (n: number) =>
    es
      ? PROFILE_LINE_NAMES_ES[n] || LINE_NAME[n] || ""
      : nl
        ? PROFILE_LINE_NAMES_NL[n] || LINE_NAME[n] || ""
        : LINE_NAME[n] || "";
  return stitch
    .replaceAll("{a}", () => String(a))
    .replaceAll("{b}", () => String(b))
    .replaceAll("{lineA}", () => lineLabel(a))
    .replaceAll("{lineB}", () => lineLabel(b))
    .replaceAll("{briefA}", () => fillChartVoiceName(lines[String(a)] || "", name))
    .replaceAll("{briefB}", () => fillChartVoiceName(lines[String(b)] || "", name))
    .replaceAll("{name}", () => name);
}

export function deepDiveDefinitionCopy(definition: string, locale: DisplayLocale, personName?: string) {
  const name = spokenChartVoiceName(personName);
  const lang = chartVoiceLanguage(locale);
  const nl = lang === "nl" ? cachedNl : null;
  const es = lang === "es" ? cachedEs : null;
  const self = (es ? es.DEFINITION_COPY : nl ? nl.DEFINITION_COPY : DEFINITION_COPY_EN)[definition];
  if (!name) return self;
  const other = (es ? es.DEFINITION_VOICE_ES : nl ? nl.DEFINITION_VOICE_NL : DEFINITION_VOICE_EN)[definition];
  if (!other) return self;
  return {
    summary: fillChartVoiceName(other.summary, name),
    learnMore: fillChartVoiceName(other.learnMore, name),
  };
}

export function deepDiveDefinedCenterCopy(center: CenterKey, locale: DisplayLocale, personName?: string): string {
  const name = spokenChartVoiceName(personName);
  const lang = chartVoiceLanguage(locale);
  const nl = lang === "nl" ? cachedNl : null;
  const es = lang === "es" ? cachedEs : null;
  if (!name) {
    return (es ? es.DEEP_DIVE_DEFINED_CENTER_COPY : nl ? nl.DEEP_DIVE_DEFINED_CENTER_COPY : DEEP_DIVE_DEFINED_CENTER_COPY_EN)[center];
  }
  const other = (es ? es.DEFINED_CENTER_VOICE_ES : nl ? nl.DEFINED_CENTER_VOICE_NL : DEFINED_CENTER_VOICE_EN)[center];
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
  locale: DisplayLocale,
  personName?: string,
): string {
  const name = spokenChartVoiceName(personName);
  const lang = chartVoiceLanguage(locale);
  const nl = lang === "nl" ? cachedNl : null;
  const es = lang === "es" ? cachedEs : null;
  if (!name) {
    return es
      ? es.channelMeaning(gates, channelName)
      : nl
        ? nl.channelMeaning(gates, channelName)
        : channelMeaningEn(gates, channelName);
  }
  const self = es ? es.CHANNEL_COPY_ES : nl ? nl.CHANNEL_COPY_NL : CHANNEL_COPY_EN;
  const other = es ? es.CHANNEL_VOICE_ES : nl ? nl.CHANNEL_VOICE_NL : CHANNEL_VOICE_EN;
  const fallback = es ? es.CHANNEL_FALLBACK_VOICE_ES : nl ? nl.CHANNEL_FALLBACK_VOICE_NL : CHANNEL_FALLBACK_VOICE_EN;
  const key = channelKey(gates, channelName, self);
  if (key && other[key]) return fillChartVoiceName(other[key], name);
  return fillChartVoiceName(fallback, name);
}
