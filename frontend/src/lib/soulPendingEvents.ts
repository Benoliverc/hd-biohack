/** Shared cross-component events and session snooze helpers for pending Soul link approvals. */

export const SOUL_CONNECTIONS_CHANGED_EVENT = "baseline:soul-connections-changed";
export const SOUL_PENDING_COUNT_EVENT = "baseline:soul-pending-count";
export const SNOOZE_KEY_PREFIX = "hd-biohack:soul-pending-snoozed:";

export function dispatchSoulConnectionsChanged(detail?: {
  approvedVirtualId?: number | null;
}): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent(SOUL_CONNECTIONS_CHANGED_EVENT, { detail: detail ?? {} }),
    );
  } catch {
    /* ignore */
  }
}

export function dispatchSoulPendingCount(count: number): void {
  if (typeof window === "undefined") return;
  const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  try {
    window.dispatchEvent(
      new CustomEvent(SOUL_PENDING_COUNT_EVENT, { detail: { count: safe } }),
    );
  } catch {
    /* ignore */
  }
}

function getSessionStorage(): Storage | null {
  try {
    const ss = (globalThis as { sessionStorage?: Storage }).sessionStorage;
    return ss ?? null;
  } catch {
    return null;
  }
}

export function readSnoozedPendingIds(userId: number): number[] {
  try {
    const raw = getSessionStorage()?.getItem(`${SNOOZE_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === "number" && Number.isFinite(id));
  } catch {
    return [];
  }
}

export function writeSnoozedPendingIds(userId: number, ids: number[]): void {
  try {
    const ss = getSessionStorage();
    if (!ss) return;
    const unique = Array.from(
      new Set(ids.filter((id) => typeof id === "number" && Number.isFinite(id))),
    );
    ss.setItem(`${SNOOZE_KEY_PREFIX}${userId}`, JSON.stringify(unique));
  } catch {
    /* ignore quota / private mode */
  }
}

/** True when at least one pending request ID has not been snoozed this session. */
export function hasUnsnoozedPending(
  pendingIds: number[],
  snoozedIds: number[],
): boolean {
  if (!pendingIds.length) return false;
  const snoozed = new Set(snoozedIds);
  return pendingIds.some((id) => !snoozed.has(id));
}
