const prunedPrefixes = new Set<string>();
const DATE_SUFFIX_RE = /(\d{4}-\d{2}-\d{2})$/;

/**
 * Remove localStorage entries starting with `prefix` whose trailing YYYY-MM-DD
 * key is older than `keepDays`. Runs at most once per prefix per page session.
 */
export function pruneDatedStorageKeys(prefix: string, keepDays = 45): void {
  if (typeof window === "undefined") return;
  if (prunedPrefixes.has(prefix)) return;
  prunedPrefixes.add(prefix);
  try {
    const cutoffMs = Date.now() - Math.max(1, keepDays) * 86_400_000;
    const cutoffDay = new Date(cutoffMs).toISOString().slice(0, 10);
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const m = DATE_SUFFIX_RE.exec(k);
      if (m && m[1] < cutoffDay) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    /* ignore storage errors */
  }
}
