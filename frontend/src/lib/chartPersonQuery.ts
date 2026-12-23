/**
 * Chart person query helpers. Switching You or a saved person rewrites ?person=
 * with replace semantics and keeps every other query parameter plus the hash.
 */

export function chartUrlAfterPersonSwitch(
  pathname: string,
  search: string,
  hash: string,
  personId: number | null,
): string {
  const rawSearch = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(rawSearch);
  if (personId != null && Number.isFinite(personId) && personId > 0) {
    params.set("person", String(personId));
  } else {
    params.delete("person");
  }
  const query = params.toString();
  const nextHash = !hash || hash.startsWith("#") ? hash : `#${hash}`;
  return `${pathname}${query ? `?${query}` : ""}${nextHash}`;
}

export function personIdForChartSwitch(row: {
  id: number;
  slot_kind?: string | null;
}): number | null {
  // You (and any other self chart) clears ?person=. A saved person writes their id.
  return row.slot_kind === "friend" ? row.id : null;
}
