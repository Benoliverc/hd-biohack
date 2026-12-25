/** Recent saved charts shown in the Chart quick switcher, persisted per account in the browser. */

export const CHART_RECENT_PEOPLE_KEY_PREFIX = "hd-biohack:chart-recent-people:";
export const MAX_RECENT_SWITCHER_PEOPLE = 3;

export function chartRecentPeopleKey(userId: number): string {
  return `${CHART_RECENT_PEOPLE_KEY_PREFIX}${userId}`;
}

function getLocalStorage(): Storage | null {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    return ls ?? null;
  } catch {
    return null;
  }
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

export function readChartRecentPersonIds(userId: number): number[] {
  try {
    const raw = getLocalStorage()?.getItem(chartRecentPeopleKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return dedupeFiniteIds(parsed);
  } catch {
    return [];
  }
}

export function writeChartRecentPersonIds(userId: number, ids: number[]): void {
  try {
    const ls = getLocalStorage();
    if (!ls) return;
    ls.setItem(chartRecentPeopleKey(userId), JSON.stringify(dedupeFiniteIds(ids)));
  } catch {
    /* ignore quota / private mode */
  }
}

/** Place `id` at the front of the recency list, deduplicated and capped. */
export function recordChartRecentPersonId(
  prevIds: number[],
  id: number,
  maxStored = 20,
): number[] {
  if (!Number.isFinite(id)) return dedupeFiniteIds(prevIds).slice(0, maxStored);
  const next = [id, ...prevIds];
  return dedupeFiniteIds(next).slice(0, maxStored);
}

/**
 * Split saved charts into at most `maxVisible` directly shown pills and the
 * remaining rows for the expandable menu. The active chart is always kept
 * visible, followed by most-recent picks, then canonical row order. Returned
 * arrays preserve canonical row order so tapping visible pills stays stable.
 */
export function partitionChartQuickSwitchRows<T extends { id: number }>(args: {
  rows: T[];
  recentIds: number[];
  activeId: number | null;
  maxVisible?: number;
}): { visible: T[]; overflow: T[] } {
  const { rows, recentIds, activeId, maxVisible = MAX_RECENT_SWITCHER_PEOPLE } = args;
  if (rows.length <= maxVisible) {
    return { visible: rows, overflow: [] };
  }

  const rowIds = new Set(rows.map((r) => r.id));
  const picked = new Set<number>();

  if (activeId != null && rowIds.has(activeId) && picked.size < maxVisible) {
    picked.add(activeId);
  }
  for (const id of recentIds) {
    if (picked.size >= maxVisible) break;
    if (rowIds.has(id)) picked.add(id);
  }
  for (const row of rows) {
    if (picked.size >= maxVisible) break;
    picked.add(row.id);
  }

  const visible: T[] = [];
  const overflow: T[] = [];
  for (const row of rows) {
    if (picked.has(row.id)) visible.push(row);
    else overflow.push(row);
  }
  return { visible, overflow };
}
