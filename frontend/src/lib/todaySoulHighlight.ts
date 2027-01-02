/** Today Soul highlight: pair themes, sky touch, two day rotation, and box copy. */

import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { partnerFirstNameFromLabel } from "@/lib/soulPairNames";
import {
  CHANNEL_HIGHLIGHT_COPY,
  HIGHLIGHT_UI,
  interpolateHighlight,
  type HighlightLocale,
} from "@/lib/todaySoulHighlightCopy";

export const TODAY_SOUL_HIGHLIGHT_KEY_PREFIX = "hd-biohack:today-soul-highlight:";

export type HighlightPerson = {
  id: number;
  label?: string | null;
  slot_kind?: string | null;
  role?: string | null;
};

export type SharedThemeKind = "electromagnetic" | "companionship" | "split";

export type SharedTheme = {
  key: string;
  gates: [number, number];
  kind: SharedThemeKind;
  nameEn: string;
};

export type SoulHighlightRoleRow = {
  channel?: unknown;
  gates?: unknown;
};

export type SoulHighlightBridgeRow = {
  gate?: unknown;
  channel?: unknown;
};

export type SoulHighlightPairInput = {
  channel_roles?: Record<string, SoulHighlightRoleRow[] | undefined> | null;
  split_bridges?: SoulHighlightBridgeRow[] | null;
  friend_split_bridges?: SoulHighlightBridgeRow[] | null;
};

export type SoulHighlightState = "sky" | "fallback" | "quiet";

export type SoulHighlightView = {
  state: SoulHighlightState;
  personId: number;
  personName: string;
  isPartner: boolean;
  channelKey: string | null;
  channelLabel: string | null;
  label: string;
  line: string;
  actionLead: string;
  actionBody: string;
  pill: string | null;
  openSoul: string;
};

const CHANNEL_KEY_BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(CHANNEL_NAMES).map(([key, name]) => [name, key]),
);

const CHANNEL_GATES: Record<string, [number, number]> = Object.fromEntries(
  Object.keys(CHANNEL_NAMES).map((key) => {
    const [a, b] = key.split("-").map(Number);
    return [key, [a, b] as [number, number]];
  }),
);

export function todaySoulHighlightKey(userId: number): string {
  return `${TODAY_SOUL_HIGHLIGHT_KEY_PREFIX}${userId}`;
}

export function highlightLocale(locale: string | null | undefined): HighlightLocale {
  return locale === "nl" ? "nl" : locale === "es" ? "es" : "en";
}

export function channelKeyFromGates(gates: unknown): string | null {
  if (!Array.isArray(gates) || gates.length < 2) return null;
  const nums = gates.map(Number).filter((n) => Number.isFinite(n));
  if (nums.length < 2) return null;
  const key = [...nums].sort((a, b) => a - b).slice(0, 2).join("-");
  return CHANNEL_GATES[key] ? key : null;
}

export function channelKeyFromName(name: unknown): string | null {
  const raw = String(name || "").trim();
  if (!raw) return null;
  if (CHANNEL_GATES[raw]) return raw;
  return CHANNEL_KEY_BY_NAME[raw] ?? null;
}

function asGates(key: string): [number, number] | null {
  return CHANNEL_GATES[key] ?? null;
}

function pushTheme(
  out: Map<string, SharedTheme>,
  key: string | null,
  kind: SharedThemeKind,
): void {
  if (!key || out.has(key)) return;
  const gates = asGates(key);
  if (!gates) return;
  out.set(key, {
    key,
    gates,
    kind,
    nameEn: CHANNEL_NAMES[key] || key,
  });
}

/** Electromagnetic, companionship, and split bridges. Dominance and compromise stay out. */
export function sharedThemesFromPair(pair: SoulHighlightPairInput | null | undefined): SharedTheme[] {
  const out = new Map<string, SharedTheme>();
  const roles = pair?.channel_roles || {};
  for (const row of roles.electromagnetic || []) {
    pushTheme(out, channelKeyFromGates(row.gates) || channelKeyFromName(row.channel), "electromagnetic");
  }
  for (const row of roles.companionship || []) {
    pushTheme(out, channelKeyFromGates(row.gates) || channelKeyFromName(row.channel), "companionship");
  }
  for (const row of [...(pair?.split_bridges || []), ...(pair?.friend_split_bridges || [])]) {
    const fromName = channelKeyFromName(row.channel);
    if (fromName) {
      pushTheme(out, fromName, "split");
      continue;
    }
    const gate = Number(row.gate);
    if (!Number.isFinite(gate)) continue;
    const match = Object.entries(CHANNEL_GATES).find(([, gates]) => gates.includes(gate));
    if (match) pushTheme(out, match[0], "split");
  }
  return Array.from(out.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function skyTouchesTheme(theme: SharedTheme, transitGates: Iterable<number>): boolean {
  const sky = new Set(
    Array.from(transitGates).map(Number).filter((n) => Number.isFinite(n)),
  );
  return sky.has(theme.gates[0]) || sky.has(theme.gates[1]);
}

export function dayIndexFromKey(dayKey: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey.trim());
  if (!m) return null;
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (!Number.isFinite(utc)) return null;
  return Math.floor(utc / 86400000);
}

/** Two local novelty days share a bucket, so a reload on the same day stays put. */
export function twoDayBucket(dayKey: string): number {
  const idx = dayIndexFromKey(dayKey);
  if (idx == null) return 0;
  return Math.floor(idx / 2);
}

export function stableOtherPeople(
  rows: HighlightPerson[],
  meId: number | null,
): HighlightPerson[] {
  const others =
    meId == null
      ? rows.filter((row) => row.slot_kind === "friend")
      : rows.filter((row) => row.id !== meId);
  const friends = others.filter((row) => row.slot_kind === "friend");
  const list = friends.length ? friends : others;
  return [...list].sort((a, b) => a.id - b.id);
}

export function pickRotatedPerson(
  people: HighlightPerson[],
  dayKey: string,
): HighlightPerson | null {
  if (!people.length) return null;
  const ordered = [...people].sort((a, b) => a.id - b.id);
  const partners = ordered.filter((row) => row.role === "partner");
  const pool = partners.length ? partners : ordered;
  return pool[twoDayBucket(dayKey) % pool.length] ?? null;
}

export function pickRotatedTheme(
  themes: SharedTheme[],
  dayKey: string,
): SharedTheme | null {
  if (!themes.length) return null;
  const ordered = [...themes].sort((a, b) => a.key.localeCompare(b.key));
  const idx = dayIndexFromKey(dayKey) ?? 0;
  return ordered[((idx % ordered.length) + ordered.length) % ordered.length] ?? null;
}

export function displayPersonName(
  label: string | null | undefined,
  locale: HighlightLocale,
): string {
  return partnerFirstNameFromLabel(label) || HIGHLIGHT_UI[locale].personFallback;
}

export function channelDisplayName(key: string, locale: HighlightLocale): string {
  if (locale === "nl") {
    return NL_SOUL_CHANNEL_NAMES[key] || CHANNEL_NAMES[key] || key;
  }
  if (locale === "es") {
    return ES_SOUL_CHANNEL_NAMES[key] || CHANNEL_NAMES[key] || key;
  }
  return CHANNEL_NAMES[key] || key;
}

function themePhrase(key: string, locale: HighlightLocale): string {
  return CHANNEL_HIGHLIGHT_COPY[key]?.theme[locale] || CHANNEL_HIGHLIGHT_COPY[key]?.theme.en || "";
}

function themeAction(key: string, locale: HighlightLocale, name: string): string {
  const raw =
    CHANNEL_HIGHLIGHT_COPY[key]?.action[locale] ||
    CHANNEL_HIGHLIGHT_COPY[key]?.action.en ||
    "";
  return interpolateHighlight(raw, { name });
}

export function buildSoulHighlightView(args: {
  locale: string;
  dayKey: string;
  person: HighlightPerson;
  pair: SoulHighlightPairInput | null | undefined;
  transitGates: number[] | null | undefined;
}): SoulHighlightView | null {
  const locale = highlightLocale(args.locale);
  const ui = HIGHLIGHT_UI[locale];
  const name = displayPersonName(args.person.label, locale);
  const isPartner = args.person.role === "partner";
  const themes = sharedThemesFromPair(args.pair);
  const skyGates = args.transitGates || [];
  const touched = themes.filter((theme) => skyTouchesTheme(theme, skyGates));

  if (!themes.length) {
    return {
      state: "quiet",
      personId: args.person.id,
      personName: name,
      isPartner,
      channelKey: null,
      channelLabel: null,
      label: "",
      line: interpolateHighlight(ui.quietLine, { name }),
      actionLead: ui.tryThis,
      actionBody: interpolateHighlight(ui.quietAction, { name }),
      pill: null,
      openSoul: ui.openSoul,
    };
  }

  if (touched.length) {
    const theme = pickRotatedTheme(touched, args.dayKey);
    if (!theme) return null;
    const phrase = themePhrase(theme.key, locale);
    const channel = channelDisplayName(theme.key, locale);
    return {
      state: "sky",
      personId: args.person.id,
      personName: name,
      isPartner,
      channelKey: theme.key,
      channelLabel: `${channel} · ${theme.key}`,
      label: interpolateHighlight(ui.skyLabel, { name }),
      line: interpolateHighlight(ui.skyLine, { name, theme: phrase }),
      actionLead: ui.tryThis,
      actionBody: themeAction(theme.key, locale, name),
      pill: ui.sharedToday,
      openSoul: ui.openSoul,
    };
  }

  const standing = pickRotatedTheme(themes, args.dayKey);
  if (!standing) return null;
  const phrase = themePhrase(standing.key, locale);
  const channel = channelDisplayName(standing.key, locale);
  const fitted = themeAction(standing.key, locale, name);
  return {
    state: "fallback",
    personId: args.person.id,
    personName: name,
    isPartner,
    channelKey: standing.key,
    channelLabel: `${channel} · ${standing.key}`,
    label: interpolateHighlight(ui.fallbackLabel, { name }),
    line: interpolateHighlight(ui.fallbackLine, { channel, theme: phrase }),
    actionLead: ui.tryThis,
    actionBody: fitted || interpolateHighlight(ui.fallbackAction, { name }),
    pill: channel,
    openSoul: ui.openSoul,
  };
}

export function shouldShowSoulHighlight(args: {
  proUnlocked: boolean;
  hasNatal: boolean;
  otherPeopleCount: number;
  pairLoaded: boolean;
  pairFailed: boolean;
}): boolean {
  if (!args.proUnlocked) return false;
  if (!args.hasNatal) return false;
  if (args.otherPeopleCount < 1) return false;
  if (args.pairFailed) return false;
  if (!args.pairLoaded) return false;
  return true;
}

function getLocalStorage(): Storage | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls ?? null;
  } catch {
    return null;
  }
}

export function readTodaySoulHighlightPersonId(userId: number): number | null {
  try {
    const raw = getLocalStorage()?.getItem(todaySoulHighlightKey(userId));
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function writeTodaySoulHighlightPersonId(userId: number, id: number | null): void {
  try {
    const ls = getLocalStorage();
    if (!ls) return;
    const key = todaySoulHighlightKey(userId);
    if (id == null) ls.removeItem(key);
    else ls.setItem(key, String(id));
  } catch {
    /* ignore quota / private mode */
  }
}
