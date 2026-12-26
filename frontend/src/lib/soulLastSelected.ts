/** Last selected Soul person, persisted per signed-in account in the browser. */

export const SOUL_LAST_PERSON_KEY_PREFIX = "hd-biohack:soul-last-person:";

export type SoulPersonOption = {
  id: number;
  role?: string | null;
  slot_kind?: string | null;
};

export function soulLastPersonKey(userId: number): string {
  return `${SOUL_LAST_PERSON_KEY_PREFIX}${userId}`;
}

function getLocalStorage(): Storage | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls ?? null;
  } catch {
    return null;
  }
}

export function readSoulLastPersonId(userId: number): number | null {
  try {
    const raw = getLocalStorage()?.getItem(soulLastPersonKey(userId));
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function writeSoulLastPersonId(userId: number, id: number | null): void {
  try {
    const ls = getLocalStorage();
    if (!ls) return;
    const key = soulLastPersonKey(userId);
    if (id == null) ls.removeItem(key);
    else ls.setItem(key, String(id));
  } catch {
    /* ignore quota / private mode */
  }
}

/** First friend slot, else the first remaining row (existing Soul default). */
export function pickDefaultFriend(
  rows: SoulPersonOption[],
  meId: number | null,
): number | null {
  const others = rows.filter((r) => r.id !== meId);
  const prefer = others.find((r) => r.slot_kind === "friend");
  return (prefer ?? others[0])?.id ?? null;
}

export function pickPartnerId(rows: SoulPersonOption[]): number | null {
  return rows.find((r) => r.role === "partner")?.id ?? null;
}

/**
 * Who Soul should open for this visit:
 * 1. In-session selection if still in options (user picked someone else this visit)
 * 2. Marked Partner if one exists
 * 3. Remembered id if still in options
 * 4. pickDefaultFriend (anyone else)
 * Empty options → null (add-person / empty state).
 */
export function pickSoulOpenPerson(args: {
  options: SoulPersonOption[];
  meId: number | null;
  previousId: number | null;
  rememberedId: number | null;
}): number | null {
  const { options, meId, previousId, rememberedId } = args;
  if (!options.length) return null;
  if (previousId != null && options.some((r) => r.id === previousId)) {
    return previousId;
  }
  const partnerId = pickPartnerId(options);
  if (partnerId != null) return partnerId;
  if (rememberedId != null && options.some((r) => r.id === rememberedId)) {
    return rememberedId;
  }
  return pickDefaultFriend(options, meId);
}

export const SOUL_RECENT_PEOPLE_KEY_PREFIX = "hd-biohack:soul-recent-people:";

export function soulRecentPeopleKey(userId: number): string {
  return `${SOUL_RECENT_PEOPLE_KEY_PREFIX}${userId}`;
}

function dedupeFiniteIds(ids: unknown[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const raw of ids) {
    if (typeof raw !== "number" || !Number.isFinite(raw)) continue;
    if (seen.has(raw)) continue;
    seen.add(raw);
    out.push(raw);
  }
  return out;
}

export function readSoulRecentPersonIds(userId: number): number[] {
  try {
    const raw = getLocalStorage()?.getItem(soulRecentPeopleKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return dedupeFiniteIds(parsed);
  } catch {
    return [];
  }
}

export function writeSoulRecentPersonIds(userId: number, ids: number[]): void {
  try {
    const ls = getLocalStorage();
    if (!ls) return;
    ls.setItem(soulRecentPeopleKey(userId), JSON.stringify(dedupeFiniteIds(ids)));
  } catch {
    /* ignore quota / private mode */
  }
}

/** Place `id` at the front of the recency list, deduplicated and capped. */
export function recordSoulRecentPersonId(
  prevIds: number[],
  id: number,
  maxStored = 20,
): number[] {
  if (!Number.isFinite(id)) return dedupeFiniteIds(prevIds).slice(0, maxStored);
  return dedupeFiniteIds([id, ...prevIds]).slice(0, maxStored);
}
