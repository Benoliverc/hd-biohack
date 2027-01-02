"use client";

import { useCallback, useEffect, useState } from "react";
import type { CopyPart } from "@/lib/api";
import type { DisplayLocale } from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";

type Params = Record<string, string | number>;

const SOUL_READING_CATALOGS: Record<string, Record<string, string>> = {};
let nlLoadPromise: Promise<void> | null = null;
const nlListeners = new Set<() => void>();
let esLoadPromise: Promise<void> | null = null;
const esListeners = new Set<() => void>();

function ensureNlSoulReadingsLoaded(): void {
  if (SOUL_READING_CATALOGS.nl || nlLoadPromise) return;
  nlLoadPromise = import("@/lib/i18n/soulReadings/nl")
    .then((mod) => {
      SOUL_READING_CATALOGS.nl = mod.nlSoulReadings;
      nlListeners.forEach((fn) => fn());
    })
    .catch(() => {
      nlLoadPromise = null;
    });
}

function ensureEsSoulReadingsLoaded(): void {
  if (SOUL_READING_CATALOGS.es || esLoadPromise) return;
  esLoadPromise = import("@/lib/i18n/soulReadings/es")
    .then((mod) => {
      SOUL_READING_CATALOGS.es = mod.esSoulReadings;
      esListeners.forEach((fn) => fn());
    })
    .catch(() => {
      esLoadPromise = null;
    });
}

function catalogFor(locale: string): Record<string, string> | null {
  return SOUL_READING_CATALOGS[locale] ?? null;
}

function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] != null ? String(params[name]) : match
  );
}

function lookup(locale: string, key: string | null | undefined): string | null {
  if (!key) return null;
  const catalog = catalogFor(locale);
  if (!catalog) return null;
  const raw = catalog[key];
  return raw ? raw : null;
}

function normalizeChannelId(raw: string): string {
  const parts = raw.split("-").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2 && parts.every((p) => /^\d+$/.test(p))) {
    return [...parts].map((n) => Number(n)).sort((a, b) => a - b).join("-");
  }
  return raw.trim();
}

function channelName(locale: string, id: string): string {
  const cid = normalizeChannelId(id);
  return lookup(locale, `soul.read.channelName.${cid}`) || id.trim();
}

function listJoin(locale: string, items: string[]): string {
  const clean = items.map((item) => item.trim()).filter(Boolean);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0];
  const conj = locale === "nl" ? "en" : "y";
  if (clean.length === 2) return `${clean[0]} ${conj} ${clean[1]}`;
  const sep = locale === "nl" || locale === "es" ? " " : ", ";
  return `${clean.slice(0, -1).join(", ")}${sep}${conj} ${clean[clean.length - 1]}`;
}

function holderFallback(locale: string, holder: "self" | "friend"): string {
  if (locale === "es") return holder === "self" ? "Tu" : "Su";
  if (locale === "nl") return holder === "self" ? "Jouw" : "Van de ander";
  return holder === "self" ? "Your" : "Their";
}

function channelIdsFrom(params?: Params): string[] {
  if (!params?.channel_ids) return [];
  return String(params.channel_ids)
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}


const CHANNEL_ARTICLES = /^(the|el|la|les|los|las|der|die|das|de|het)\s+/i;

/** "Your" + "The Money Line" → "Your Money Line". */
export function possessChannel(poss: string, name: string): string {
  const label = (poss || "").trim();
  const raw = (name || "").trim();
  if (!raw) return label;
  const bare = raw.replace(CHANNEL_ARTICLES, "");
  return label ? `${label} ${bare}` : bare;
}

function formatCites(locale: string, params?: Params): string {
  const ids = channelIdsFrom(params);
  if (!ids.length) return params?.cites != null ? String(params.cites) : "";
  const holders = params?.holders != null ? String(params.holders).split(",") : [];
  return ids
    .map((id, i) => {
      const name = channelName(locale, id);
      const holder = holders[i]?.trim();
      const gateTxt = normalizeChannelId(id);
      if (holder === "self" || holder === "friend") {
        const label =
          lookup(locale, holder === "self" ? "soul.read.holder.your" : "soul.read.holder.their") ||
          holderFallback(locale, holder);
        return possessChannel(label, name);
      }
      return gateTxt ? `${name} (${gateTxt})` : name;
    })
    .join(", ");
}

function formatListed(locale: string, params?: Params): string {
  if (params?.channel_ids) return listJoin(locale, channelIdsFrom(params).map((id) => channelName(locale, id)));
  return params?.listed != null ? String(params.listed) : "";
}

function formatExtras(locale: string, params?: Params): string {
  if (!params?.extras) return "";
  const names = String(params.extras)
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => lookup(locale, `soul.read.extra.${id}`) || id);
  return listJoin(locale, names);
}

function enrichParams(locale: string, part: CopyPart): Params {
  const params: Params = { ...(part.params || {}) };
  if (params.channel_ids) {
    params.cites = formatCites(locale, params);
    params.listed = formatListed(locale, params);
  }
  if (params.channel_id) {
    params.channel = channelName(locale, String(params.channel_id));
  } else if (params.channel) {
    const raw = String(params.channel);
    params.channel = /^\d/.test(raw) ? channelName(locale, raw) : raw;
  }
  if (params.extras) {
    params.extras = formatExtras(locale, params);
  }
  return params;
}

function resolveComposed(locale: string, params: Params, fallback: string): string {
  const bits = [params.lead_key, params.you_key, params.they_key, params.tail_key]
    .map((key) => (key != null ? lookup(locale, String(key)) : null))
    .map((tpl) => {
      if (!tpl) return "";
      return interpolate(tpl, params);
    })
    .filter(Boolean);
  return bits.length ? bits.join(" ") : fallback;
}

function isTranslatedLocale(locale: string): locale is "nl" | "es" {
  return locale === "nl" || locale === "es";
}

const ES_TYPE_CANON: Record<string, string> = {
  "manifesting generator": "Generador Manifestante",
  "generador manifestante": "Generador Manifestante",
  mg: "Generador Manifestante",
  manifestor: "Manifestador",
  manifestador: "Manifestador",
  projector: "Proyector",
  proyector: "Proyector",
  reflector: "Reflector",
  generator: "Generador",
  generador: "Generador",
};

const ES_TYPE_FORMS = [
  "Generador Manifestante",
  "Manifestador",
  "Proyector",
  "Reflector",
  "Generador",
];

function normEsType(raw: string): string {
  return ES_TYPE_CANON[(raw || "").trim().toLowerCase()] || (raw || "").trim();
}

/**
 * Replaces Spanish canonical Type phrases ("el Generador", "al Proyector", etc.)
 * with the partner's first name and "Tu lado {Type}" (3rd-person singular so verbs,
 * reflexives, and possessives remain 100% grammatical for both directions).
 */
export function personalizeSpanishTypes(
  text: string,
  name: string,
  youType: string,
  theyType: string,
): string {
  const cleanName = (name || "").trim();
  const you = normEsType(youType);
  const they = normEsType(theyType);
  if (!text || !cleanName || !you || !they) return text;
  let out = text;

  if (you === they) {
    const esc = you.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out
      .replace(new RegExp(`\\b(A|a)l otro ${esc}\\b`, "g"), (_m, a: string) => `${a} ${cleanName}`)
      .replace(new RegExp(`\\b(D|d)el otro ${esc}\\b`, "g"), (_m, d: string) => `${d}e ${cleanName}`)
      .replace(new RegExp(`\\b[Ee]l otro ${esc}\\b`, "g"), cleanName);
    return out;
  }

  for (const type of ES_TYPE_FORMS) {
    const subject = type === they ? "them" : type === you ? "you" : "";
    if (!subject) continue;
    const esc = type.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(
      new RegExp(`(^|[\\n.;:!?]\\s*|\\s)${esc}:`, "g"),
      (_m, prefix: string) => `${prefix}${subject === "you" ? "Tú" : cleanName}:`,
    );
    out = out.replace(
      new RegExp(`\\b(P|p)ara el ${esc}\\b`, "g"),
      (_m, p: string) => (subject === "you" ? `${p}ara ti` : `${p}ara ${cleanName}`),
    );
    out = out.replace(
      new RegExp(`\\b(C|c)on el ${esc}\\b`, "g"),
      (_m, c: string) => (subject === "you" ? `${c}ontigo` : `${c}on ${cleanName}`),
    );
    out = out.replace(
      new RegExp(`\\b(A|a)l ${esc}\\b`, "g"),
      (_m, a: string) => (subject === "you" ? `${a} tu lado ${type}` : `${a} ${cleanName}`),
    );
    out = out.replace(
      new RegExp(`\\b(D|d)el ${esc}\\b`, "g"),
      (_m, d: string) => (subject === "you" ? `${d}e tu lado ${type}` : `${d}e ${cleanName}`),
    );
    out = out.replace(
      new RegExp(`\\b(E|e)l ${esc}\\b`, "g"),
      (_m, e: string) =>
        subject === "you" ? `${e === "E" ? "T" : "t"}u lado ${type}` : cleanName,
    );
  }
  return out;
}

const DUTCH_TYPE_FORMS = [
  "Manifesting Generator",
  "Manifestor",
  "Projector",
  "Reflector",
  "Generator",
];

const NL_OBJECT_BEFORE_JIJ =
  /\b(voor|met|van|aan|op|naar|bij|tegen|naast|achter|rond|tussen|over|door|zonder|geeft|vraagt|helpt|laat|houdt|ziet|kent|trekt|duwt|raakt|maakt|brengt|leert|herinnert)\s+jij\b/gi;

/**
 * English overview prose replaces "The Manifestor" with the partner's name at
 * apply time. Dutch catalogs keep the type words, so do the same replacement
 * here when a first name and the two types are on the CopyPart.
 */
export function personalizeDutchTypes(
  text: string,
  name: string,
  youType: string,
  theyType: string
): string {
  if (!text || !name || !youType || !theyType) return text;
  let out = text;
  if (youType === theyType) {
    const esc = youType.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return out.replace(new RegExp(`\\b[Dd]e andere ${esc}\\b`, "g"), name);
  }
  for (const type of DUTCH_TYPE_FORMS) {
    const subject = type === theyType ? name : type === youType ? "you" : "";
    if (!subject) continue;
    const esc = type.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\b(De|de) ${esc}\\b`, "g"), (_m, art: string) => {
      if (subject === "you") return art === "De" ? "Jij" : "jij";
      return name;
    });
    out = out.replace(
      new RegExp(`(^|[\\n.;:!?]\\s*|\\s)${esc}:`, "g"),
      (_m, prefix: string) => `${prefix}${subject === "you" ? "Jij" : name}:`
    );
  }
  return out
    .replace(NL_OBJECT_BEFORE_JIJ, "$1 jou")
    .replace(/\bJij is\b/g, "Jij bent")
    .replace(/\bjij is\b/g, "jij bent")
    .replace(/\bJij heeft\b/g, "Jij hebt")
    .replace(/\bjij heeft\b/g, "jij hebt")
    .replace(/\bJij wil\b/g, "Jij wilt")
    .replace(/\bjij wil\b/g, "jij wilt")
    .replace(/\bIs jij\b/g, "Ben jij")
    .replace(/\bis jij\b/g, "ben jij")
    .replace(/\bHeeft jij\b/g, "Heb jij")
    .replace(/\bheeft jij\b/g, "heb jij")
    .replace(/\b([Jj]ij\b[^.!?\n;]*?)\bzichzelf\b/g, "$1jezelf")
    .replace(/\b([Jj]ij\b[^.!?\n;]*?)\bzich\b/g, "$1je");
}

/** Nickname for a completed channel when locale is nl or es; otherwise the English fallback. */
export function resolveSoulChannelNickname(
  locale: string,
  gates: Array<number | string> | string | null | undefined,
  fallback: string,
): string {
  if (!isTranslatedLocale(locale)) return fallback;
  let id = "";
  if (Array.isArray(gates) && gates.length >= 2) {
    const nums = gates.map(Number).filter((n) => Number.isFinite(n));
    if (nums.length >= 2) id = [...nums].sort((a, b) => a - b).join("-");
  } else if (typeof gates === "string" && gates.trim()) {
    id = normalizeChannelId(gates);
  }
  if (!id) return fallback;
  return lookup(locale, `soul.read.channelName.${id}`) || fallback;
}

/** Resolve a Soul CopyPart for the current UI locale. Non-nl/es (and missing keys) fall back to the English API body. */
export function resolveSoulCopy(
  locale: string,
  part?: CopyPart | null,
  fallback = ""
): string {
  if (!isTranslatedLocale(locale) || !part?.key) return fallback;
  if (part.key === "soul.read.decide.composed") {
    return resolveComposed(locale, enrichParams(locale, part), fallback);
  }
  const tpl = lookup(locale, part.key);
  if (!tpl) return fallback;
  const params = enrichParams(locale, part);
  const text = interpolate(tpl, params);
  if (locale === "nl") {
    return personalizeDutchTypes(
      text,
      params.name != null ? String(params.name) : "",
      params.you_type != null ? String(params.you_type) : "",
      params.they_type != null ? String(params.they_type) : ""
    );
  }
  if (locale === "es") {
    return personalizeSpanishTypes(
      text,
      params.name != null ? String(params.name) : "",
      params.you_type != null ? String(params.you_type) : "",
      params.they_type != null ? String(params.they_type) : ""
    );
  }
  return text;
}

export function useSoulCopy(): (part: CopyPart | null | undefined, fallback?: string) => string {
  const { locale } = useI18n();
  const loc: DisplayLocale = locale;
  const [nlReady, setNlReady] = useState(() => Boolean(SOUL_READING_CATALOGS.nl));
  const [esReady, setEsReady] = useState(() => Boolean(SOUL_READING_CATALOGS.es));

  useEffect(() => {
    if (loc === "nl") {
      if (SOUL_READING_CATALOGS.nl) {
        if (!nlReady) setNlReady(true);
        return;
      }
      const onLoaded = () => setNlReady(true);
      nlListeners.add(onLoaded);
      ensureNlSoulReadingsLoaded();
      return () => {
        nlListeners.delete(onLoaded);
      };
    }
    if (loc === "es") {
      if (SOUL_READING_CATALOGS.es) {
        if (!esReady) setEsReady(true);
        return;
      }
      const onLoaded = () => setEsReady(true);
      esListeners.add(onLoaded);
      ensureEsSoulReadingsLoaded();
      return () => {
        esListeners.delete(onLoaded);
      };
    }
  }, [loc, nlReady, esReady]);

  return useCallback(
    (part, fallback = "") => resolveSoulCopy(loc, part, fallback),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loc, nlReady, esReady]
  );
}
