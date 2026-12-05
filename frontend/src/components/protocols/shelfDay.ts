export type ShelfWhenSlot = "morning" | "midday" | "evening";

export const WEEKDAY_TOKENS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type WeekdayToken = (typeof WEEKDAY_TOKENS)[number];

export type ShelfDayItem = {
  id: number;
  name: string;
  is_usual?: boolean;
  usual_when?: ShelfWhenSlot | null | "";
  /** Null or empty means every day. Week starts Monday. */
  usual_days?: readonly string[] | null;
};

export type ShelfDayGroups<T> = {
  morning: T[];
  midday: T[];
  evening: T[];
  unset: T[];
  notUsual: T[];
};

/** Name chips in the Shelf overviews. Stronger than sunken, still bordered. */
export const SHELF_NAME_CHIP_CLASS =
  "inline-flex max-w-full flex-wrap items-baseline gap-x-1 rounded-full border border-border bg-canvas px-2.5 py-1 type-caption text-fg";

function isWeekdayToken(value: string): value is WeekdayToken {
  return (WEEKDAY_TOKENS as readonly string[]).includes(value);
}

/** Custom weekday set, Monday-first. Null means every day, including a full week. */
export function customUsualDays(item: {
  usual_days?: readonly string[] | null;
}): WeekdayToken[] | null {
  const raw = item.usual_days;
  if (!raw || raw.length === 0) return null;
  const selected = new Set(raw.filter(isWeekdayToken));
  if (selected.size === 0 || selected.size === WEEKDAY_TOKENS.length) return null;
  return WEEKDAY_TOKENS.filter((token) => selected.has(token));
}

/** Toggle one day. Empty and a full week both return null (every day). */
export function toggleUsualDay(
  current: readonly string[] | null | undefined,
  token: WeekdayToken,
): WeekdayToken[] | null {
  const selected = new Set(customUsualDays({ usual_days: current }) ?? []);
  if (selected.has(token)) selected.delete(token);
  else selected.add(token);
  if (selected.size === 0 || selected.size === WEEKDAY_TOKENS.length) return null;
  return WEEKDAY_TOKENS.filter((day) => selected.has(day));
}

export function usualDayLabel(
  item: { usual_days?: readonly string[] | null },
  labels: Record<WeekdayToken, string>,
): string | null {
  const days = customUsualDays(item);
  if (!days) return null;
  return days.map((token) => labels[token]).join(", ");
}

export function usualWhenSlot(item: {
  usual_when?: ShelfWhenSlot | null | "";
}): ShelfWhenSlot | null {
  const when = item.usual_when;
  if (when === "morning" || when === "midday" || when === "evening") return when;
  return null;
}

/** Usual rows stay in inventory order. Not-usual is the muted footer, not a schedule row. */
export function splitShelfUsual<T extends ShelfDayItem>(
  inventory: readonly T[],
): { usual: T[]; notUsual: T[] } {
  const usual: T[] = [];
  const notUsual: T[] = [];
  for (const item of inventory) {
    if (item.is_usual === true) usual.push(item);
    else notUsual.push(item);
  }
  return { usual, notUsual };
}

export function appliesOnWeekday(item: ShelfDayItem, token: WeekdayToken): boolean {
  if (item.is_usual !== true) return false;
  const days = customUsualDays(item);
  if (!days) return true;
  return days.includes(token);
}

/** Inventory order is kept inside each bucket. */
export function groupShelfByWhen<T extends ShelfDayItem>(
  inventory: readonly T[],
): ShelfDayGroups<T> {
  const groups: ShelfDayGroups<T> = {
    morning: [],
    midday: [],
    evening: [],
    unset: [],
    notUsual: [],
  };
  for (const item of inventory) {
    if (item.is_usual === true) {
      const when = item.usual_when;
      if (when === "morning" || when === "midday" || when === "evening") {
        groups[when].push(item);
      } else {
        groups.unset.push(item);
      }
    } else {
      groups.notUsual.push(item);
    }
  }
  return groups;
}

/** Usual items that apply on this weekday, grouped by time. Not-usual stays empty. */
export function groupShelfForWeekday<T extends ShelfDayItem>(
  inventory: readonly T[],
  token: WeekdayToken,
): ShelfDayGroups<T> {
  return groupShelfByWhen(inventory.filter((item) => appliesOnWeekday(item, token)));
}
