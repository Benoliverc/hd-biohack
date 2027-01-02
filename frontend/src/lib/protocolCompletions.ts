/**
 * Protocols completion store, local cache + server sync.
 *
 * Day/week boundaries use the account preferred timezone (fallback Asia/Hong_Kong).
 * Unified Baseline day buckets use the same account timezone at 04:00, see timezone.ts.
 *
 * Day key (v2): hd-biohack:protocol-done:v2:{userId}:{chartId}:{YYYY-MM-DD}
 * Migrates boolean maps from v1 keys on first read.
 *
 * Note: existing v2 keys written under HKT may orphan mid-day when the user
 * switches timezone, acceptable for v1 (no migration).
 */

export type CompletionKind = "move" | "baseline" | "evening" | "kit";

export type MoveReflection = "aligned" | "stretched";

export type MoveContextSnapshot = {
  moment?: string | null;
  energy_level?: number | null;
  preferred_space?: string | null;
  newly_defined_centers?: string[];
  bridged_channels?: string[];
  sun_gate?: number | null;
  moon_gate?: number | null;
};

export function normalizeMoveReflection(raw: unknown): MoveReflection | undefined {
  if (raw === "aligned" || raw === "stretched") return raw;
  return undefined;
}

export type CompletionItem = {
  done: boolean;
  label: string;
  kind: CompletionKind;
  note?: string;
  reflection?: MoveReflection;
  context?: MoveContextSnapshot;
};

export type DayCompletions = Record<string, CompletionItem>;

export type WeekCompletedRow = {
  id: string;
  label: string;
  kind: CompletionKind;
  note?: string;
  reflection?: MoveReflection;
  day: string; // YYYY-MM-DD in account TZ
};

const V1_PREFIX = "hd-biohack:protocol-done:v1:";
const _prunedPrefixes = new Set<string>();
const _DATE_SUFFIX_RE = /(\d{4}-\d{2}-\d{2})$/;

function pruneDatedStorageKeys(prefix: string, keepDays = 45): void {
  if (typeof window === "undefined" || _prunedPrefixes.has(prefix)) return;
  _prunedPrefixes.add(prefix);
  try {
    const cutoffDay = new Date(Date.now() - Math.max(1, keepDays) * 86_400_000).toISOString().slice(0, 10);
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const m = _DATE_SUFFIX_RE.exec(k);
      if (m && m[1] < cutoffDay) toRemove.push(k);
    }
    for (const k of toRemove) window.localStorage.removeItem(k);
  } catch {
    /* ignore storage errors */
  }
}

const V2_PREFIX = "hd-biohack:protocol-done:v2:";

/** Fallback when preferred_timezone is unset, matches prior HKT behaviour. */
export const DEFAULT_PROTOCOLS_TZ = "Asia/Hong_Kong";

export function resolveProtocolsTz(tz?: string | null): string {
  const cleaned = (tz || "").trim();
  return cleaned || DEFAULT_PROTOCOLS_TZ;
}

const _dayKeyFormatters = new Map<string, Intl.DateTimeFormat>();
const _dayHourFormatters = new Map<string, Intl.DateTimeFormat>();
const _weekdayFormatters = new Map<string, Intl.DateTimeFormat>();
const _weekDayLabelFormatters = new Map<string, Intl.DateTimeFormat>();

/** Unified Baseline daily reset hour in the account timezone (matches backend BUCKET_HOUR). */
export const BASELINE_RESET_HOUR = 4;

function getDayKeyFormatter(zone: string): Intl.DateTimeFormat {
  let fmt = _dayKeyFormatters.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    _dayKeyFormatters.set(zone, fmt);
  }
  return fmt;
}

function getDayHourFormatter(zone: string): Intl.DateTimeFormat {
  let fmt = _dayHourFormatters.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    });
    _dayHourFormatters.set(zone, fmt);
  }
  return fmt;
}

function getWeekdayFormatter(zone: string): Intl.DateTimeFormat {
  let fmt = _weekdayFormatters.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      weekday: "short",
    });
    _weekdayFormatters.set(zone, fmt);
  }
  return fmt;
}

/** Calendar day key (YYYY-MM-DD) in an IANA timezone. */
export function dayKeyInZone(timeZone: string, d = new Date()): string {
  const zone = resolveProtocolsTz(timeZone);
  try {
    return getDayKeyFormatter(zone).format(d);
  } catch {
    return getDayKeyFormatter(DEFAULT_PROTOCOLS_TZ).format(d);
  }
}

/**
 * Unified Baseline day key (YYYY-MM-DD) in an IANA timezone, flipping at 04:00.
 * Before 04:00 local time, returns the previous calendar date (DST- and leap-year-safe).
 */
export function baselineDayKeyInZone(timeZone?: string | null, d = new Date()): string {
  const zone = resolveProtocolsTz(timeZone);
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = getDayHourFormatter(zone);
  } catch {
    fmt = getDayHourFormatter(DEFAULT_PROTOCOLS_TZ);
  }
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(d)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  if (hour >= BASELINE_RESET_HOUR) {
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }
  const prev = new Date(Date.UTC(year, month - 1, day, 12) - 86_400_000);
  return `${prev.getUTCFullYear()}-${pad2(prev.getUTCMonth() + 1)}-${pad2(prev.getUTCDate())}`;
}

/** Rolling day keys oldest -> newest ending at `endDayKey` (YYYY-MM-DD). */
export function rollingDayKeysEndingAt(endDayKey: string, count = 7): string[] {
  const [y, m, d] = endDayKey.split("-").map(Number);
  if (!y || !m || !d) return [];
  const total = Math.max(1, Math.floor(count));
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const baseNoon = Date.UTC(y, m - 1, d, 12);
  const out: string[] = [];
  for (let offset = total - 1; offset >= 0; offset -= 1) {
    const dt = new Date(baseNoon - offset * 86_400_000);
    out.push(`${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`);
  }
  return out;
}

/** Rolling last 7 Baseline days (oldest -> newest) in `timeZone` using the 04:00 reset. */
export function rollingLast7DayKeysInZone(timeZone?: string | null, d = new Date()): string[] {
  return rollingDayKeysEndingAt(baselineDayKeyInZone(timeZone, d), 7);
}

/** Single-letter weekday label for a YYYY-MM-DD day key (locale-aware EN/NL/ES). */
export function weekdayLetterForDayKey(dayKey: string, locale?: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return "";
  const wd = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
  const letters =
    locale === "nl"
      ? ["Z", "M", "D", "W", "D", "V", "Z"]
      : locale === "es"
        ? ["D", "L", "M", "X", "J", "V", "S"]
        : ["S", "M", "T", "W", "T", "F", "S"];
  return letters[wd] ?? "";
}

/** Completed practice rows across the rolling last 7 Baseline days (oldest -> newest). */
export function loadLast7DaysCompleted(
  userId: number,
  chartId: number,
  now = new Date(),
  timeZone?: string | null,
  anchorDay?: string
): WeekCompletedRow[] {
  const keys = anchorDay
    ? rollingDayKeysEndingAt(anchorDay, 7)
    : rollingLast7DayKeysInZone(timeZone, now);
  const rows: WeekCompletedRow[] = [];
  for (const day of keys) {
    const map = loadDayCompletions(userId, chartId, day);
    for (const [id, item] of Object.entries(map)) {
      if (!item.done) continue;
      if (isNonPracticeSeedRow(id, item.kind)) continue;
      rows.push({
        id,
        label: item.label || id,
        kind: item.kind,
        note: item.note,
        reflection: item.reflection,
        day,
      });
    }
  }
  return rows;
}

/** @deprecated Prefer baselineDayKeyInZone (unified 04:00 Baseline day) or dayKeyInZone. */
export function hkDayKey(d = new Date()): string {
  return dayKeyInZone(DEFAULT_PROTOCOLS_TZ, d);
}

function weekdayInZone(timeZone: string, d: Date): number {
  const zone = resolveProtocolsTz(timeZone);
  try {
    const wd = getWeekdayFormatter(zone).format(d);
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    return map[wd] ?? 0;
  } catch {
    return d.getUTCDay();
  }
}

/** Monday-Sunday date keys for the calendar week containing `d` in `timeZone`. */
export function weekDayKeysInZone(timeZone: string, d = new Date()): string[] {
  const zone = resolveProtocolsTz(timeZone);
  const weekday = weekdayInZone(zone, d);
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const keys: string[] = [];
  for (let i = 0; i < 7; i++) {
    const t = new Date(d.getTime() + (mondayOffset + i) * 86_400_000);
    keys.push(dayKeyInZone(zone, t));
  }
  return keys;
}

/** @deprecated Prefer weekDayKeysInZone. */
export function hkWeekDayKeys(d = new Date()): string[] {
  return weekDayKeysInZone(DEFAULT_PROTOCOLS_TZ, d);
}

/** Week rollup label, never claims HKT when account TZ ≠ HKT. */
export function weekRangeLabel(timeZone?: string | null): string {
  const zone = resolveProtocolsTz(timeZone);
  if (zone === DEFAULT_PROTOCOLS_TZ) return "Mon-Sun HKT";
  return `Mon-Sun · ${zone}`;
}

export function weekRangeLabelPart(timeZone?: string | null): {
  key: "protocols.weekRangeHkt" | "protocols.weekRangeZone";
  params?: { zone: string };
} {
  const zone = resolveProtocolsTz(timeZone);
  if (zone === DEFAULT_PROTOCOLS_TZ) return { key: "protocols.weekRangeHkt" };
  return { key: "protocols.weekRangeZone", params: { zone } };
}

export function dayStorageKey(userId: number, chartId: number, day: string): string {
  return `${V2_PREFIX}${userId}:${chartId}:${day}`;
}

function v1StorageKey(userId: number, chartId: number, day: string): string {
  return `${V1_PREFIX}${userId}:${chartId}:${day}`;
}


export function normalizeCompletionKind(kind: unknown): CompletionKind {
  if (kind === "baseline") return "baseline";
  if (kind === "evening") return "evening";
  if (kind === "kit") return "kit";
  return "move";
}

function isCompletionItem(v: unknown): v is CompletionItem {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.done === "boolean" && typeof o.label === "string";
}

/** Normalize any stored payload into DayCompletions. */
export function parseDayCompletions(raw: string | null): DayCompletions {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const root = parsed as Record<string, unknown>;
    const source =
      root.items && typeof root.items === "object"
        ? (root.items as Record<string, unknown>)
        : (parsed as Record<string, unknown>);
    const out: DayCompletions = {};
    for (const [id, val] of Object.entries(source)) {
      if (isNonPracticeSeedRow(id, val && typeof val === "object" ? (val as { kind?: string }).kind : null)) {
        continue;
      }
      if (typeof val === "boolean") {
        out[id] = {
          done: val,
          label: id,
          kind: id.startsWith("baseline:") ? "baseline" : "move",
        };
      } else if (isCompletionItem(val)) {
        const reflection = normalizeMoveReflection((val as Record<string, unknown>).reflection);
        const rawCtx = (val as Record<string, unknown>).context;
        const context =
          rawCtx && typeof rawCtx === "object" && !Array.isArray(rawCtx)
            ? (rawCtx as MoveContextSnapshot)
            : undefined;
        out[id] = {
          done: Boolean(val.done),
          label: String(val.label || id),
          kind: normalizeCompletionKind(val.kind),
          note: typeof val.note === "string" && val.note.trim() ? val.note.trim() : undefined,
          ...(reflection ? { reflection } : {}),
          ...(context ? { context } : {}),
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function loadDayCompletions(
  userId: number,
  chartId: number,
  day: string
): DayCompletions {
  if (typeof window === "undefined") return {};
  try {
    const v2 = window.localStorage.getItem(dayStorageKey(userId, chartId, day));
    if (v2) return parseDayCompletions(v2);
    const v1 = window.localStorage.getItem(v1StorageKey(userId, chartId, day));
    if (v1) {
      const migrated = parseDayCompletions(v1);
      saveDayCompletions(userId, chartId, day, migrated);
      return migrated;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveDayCompletions(
  userId: number,
  chartId: number,
  day: string,
  map: DayCompletions
): void {
  if (typeof window === "undefined") return;
  pruneDatedStorageKeys(V2_PREFIX, 45);
  pruneDatedStorageKeys(V1_PREFIX, 45);
  try {
    window.localStorage.setItem(
      dayStorageKey(userId, chartId, day),
      JSON.stringify({ items: map })
    );
  } catch {
    /* quota */
  }
}

const PENDING_OUTBOX_KEY = "hd-biohack:pending-completions:v1";

export type PendingCompletionEntry = {
  userId: number;
  chartId: number;
  day: string;
  itemId: string;
  payload: {
    chart_id: number;
    day: string;
    item_id: string;
    kind: CompletionKind;
    label: string;
    done: boolean;
    note?: string | null;
    reflection?: MoveReflection | null;
    context_json?: Record<string, unknown> | null;
  };
  queuedAt: number;
};

function pendingOutboxKey(userId: number, chartId: number, day: string, itemId: string): string {
  return `${userId}:${chartId}:${day}:${itemId}`;
}

export function loadPendingCompletions(): PendingCompletionEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PENDING_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingCompletionEntry[]) : [];
  } catch {
    return [];
  }
}

function savePendingCompletions(entries: PendingCompletionEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    if (entries.length === 0) {
      window.localStorage.removeItem(PENDING_OUTBOX_KEY);
    } else {
      window.localStorage.setItem(PENDING_OUTBOX_KEY, JSON.stringify(entries));
    }
  } catch {
    /* ignore quota */
  }
}

export function enqueuePendingCompletion(entry: Omit<PendingCompletionEntry, "queuedAt">): void {
  const targetKey = pendingOutboxKey(entry.userId, entry.chartId, entry.day, entry.itemId);
  const rest = loadPendingCompletions().filter(
    (row) => pendingOutboxKey(row.userId, row.chartId, row.day, row.itemId) !== targetKey
  );
  rest.push({ ...entry, queuedAt: Date.now() });
  savePendingCompletions(rest);
}

export function clearPendingCompletion(
  userId: number,
  chartId: number,
  day: string,
  itemId: string
): void {
  const targetKey = pendingOutboxKey(userId, chartId, day, itemId);
  const next = loadPendingCompletions().filter(
    (row) => pendingOutboxKey(row.userId, row.chartId, row.day, row.itemId) !== targetKey
  );
  savePendingCompletions(next);
}

export function pendingItemIdsForDay(userId: number, chartId: number, day: string): Set<string> {
  const out = new Set<string>();
  for (const row of loadPendingCompletions()) {
    if (row.userId === userId && row.chartId === chartId && row.day === day) {
      out.add(row.itemId);
    }
  }
  return out;
}

let _flushInFlight: Promise<number> | null = null;

function removeFlushedPendingEntry(entry: PendingCompletionEntry) {
  const targetKey = pendingOutboxKey(entry.userId, entry.chartId, entry.day, entry.itemId);
  const next = loadPendingCompletions().filter(
    (row) =>
      !(
        pendingOutboxKey(row.userId, row.chartId, row.day, row.itemId) === targetKey &&
        row.queuedAt === entry.queuedAt
      )
  );
  savePendingCompletions(next);
}

export async function flushPendingCompletions(
  userId: number,
  upsertFn: (userId: number, payload: PendingCompletionEntry["payload"]) => Promise<unknown>
): Promise<number> {
  if (_flushInFlight) return _flushInFlight;
  _flushInFlight = (async () => {
    const entries = loadPendingCompletions().filter((entry) => entry.userId === userId);
    let flushed = 0;
    for (const entry of entries) {
      try {
        await upsertFn(userId, entry.payload);
        flushed += 1;
        removeFlushedPendingEntry(entry);
      } catch (err) {
        const status =
          err && typeof err === "object" && "status" in err
            ? Number((err as { status?: unknown }).status || 0)
            : 0;
        // Drop permanent 4xx errors (except auth/timeout/rate-limit); retry transient/network/5xx.
        const permanent = status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
        if (permanent) {
          removeFlushedPendingEntry(entry);
        }
      }
    }
    return flushed;
  })().finally(() => {
    _flushInFlight = null;
  });
  return _flushInFlight;
}

/** Merge server rows into a day map (server wins except for unsynced local pending items). */
export function mergeServerCompletions(
  local: DayCompletions,
  serverItems: Array<{
    item_id: string;
    kind?: string;
    label?: string;
    done: boolean;
    note?: string | null;
    reflection?: string | null;
    context_json?: Record<string, unknown> | null;
  }>,
  pendingItemIds?: ReadonlySet<string>
): DayCompletions {
  const next: DayCompletions = { ...local };
  for (const row of serverItems) {
    if (isNonPracticeSeedRow(row.item_id, row.kind)) continue;
    if (pendingItemIds && pendingItemIds.has(row.item_id) && next[row.item_id]) continue;
    const reflection = normalizeMoveReflection(row.reflection);
    const context =
      row.context_json && typeof row.context_json === "object" && !Array.isArray(row.context_json)
        ? (row.context_json as MoveContextSnapshot)
        : next[row.item_id]?.context;
    next[row.item_id] = {
      done: Boolean(row.done),
      label: String(row.label || row.item_id),
      kind: normalizeCompletionKind(row.kind),
      note:
        typeof row.note === "string" && row.note.trim() ? row.note.trim() : undefined,
      ...(reflection ? { reflection } : {}),
      ...(context ? { context } : {}),
    };
  }
  return next;
}

/** Timed lead ids. A tick on these belongs to the shown label, not the slot alone. */
export const TIMED_LEAD_SLOT_IDS = ["morning", "midday", "evening"] as const;

export function isTimedLeadSlotId(id: string): boolean {
  return id === "morning" || id === "midday" || id === "evening";
}

/** A timed lead is done only when the stored tick is done and its label matches the item now shown. */
export function timedLeadCountsAsDone(
  stored: CompletionItem | undefined,
  shownLabel: string,
  altLabels?: string[],
): boolean {
  if (!stored?.done) return false;
  if (stored.label === shownLabel) return true;
  if (altLabels && altLabels.length > 0 && altLabels.includes(stored.label)) return true;
  return false;
}

export function clearStaleTimedLeads(
  map: DayCompletions,
  shown: Array<{ id: string; label: string; altLabels?: string[] }>,
): { next: DayCompletions; cleared: Array<{ id: string; item: CompletionItem }> } {
  const cleared: Array<{ id: string; item: CompletionItem }> = [];
  let next = map;
  for (const row of shown) {
    if (!isTimedLeadSlotId(row.id)) continue;
    const stored = next[row.id];
    if (!stored?.done) continue;
    if (timedLeadCountsAsDone(stored, row.label, row.altLabels)) continue;
    const item: CompletionItem = {
      done: false,
      label: stored.label,
      kind: stored.kind,
    };
    if (next === map) next = { ...map };
    next[row.id] = item;
    cleared.push({ id: row.id, item });
  }
  return { next, cleared };
}

export function toggleCompletion(
  map: DayCompletions,
  id: string,
  meta: { label: string; kind: CompletionKind; altLabels?: string[] }
): DayCompletions {
  const prev = map[id];
  // Timed leads ignore a done flag whose label is not the label now shown.
  const currentlyDone = isTimedLeadSlotId(id)
    ? timedLeadCountsAsDone(prev, meta.label || "", meta.altLabels)
    : Boolean(prev?.done);
  const nextDone = !currentlyDone;
  const next: CompletionItem = {
    done: nextDone,
    label: meta.label || prev?.label || id,
    kind: meta.kind,
  };
  if (nextDone && prev?.note) next.note = prev.note;
  if (nextDone && prev?.reflection) next.reflection = prev.reflection;
  if (prev?.context) next.context = prev.context;
  return { ...map, [id]: next };
}

export function setCompletionReflection(
  map: DayCompletions,
  id: string,
  reflection: MoveReflection | null,
  context?: MoveContextSnapshot
): DayCompletions {
  const prev = map[id];
  if (!prev) return map;
  const nextItem: CompletionItem = {
    ...prev,
    reflection: reflection ?? undefined,
    ...(context ? { context } : {}),
  };
  if (!nextItem.reflection) delete nextItem.reflection;
  return {
    ...map,
    [id]: nextItem,
  };
}

export function setCompletionNote(
  map: DayCompletions,
  id: string,
  note: string
): DayCompletions {
  const prev = map[id];
  if (!prev) return map;
  const trimmed = note.trim();
  return {
    ...map,
    [id]: {
      ...prev,
      note: trimmed ? trimmed.slice(0, 120) : undefined,
    },
  };
}

export function doneMapFromCompletions(map: DayCompletions): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const [id, item] of Object.entries(map)) {
    if (item.done) out[id] = true;
  }
  return out;
}

/**
 * Done map for Protocols. Baseline kit ids and kit pick ids stay on the stored
 * done flag. Morning, midday, and evening count only when the stored label
 * equals the label now shown.
 */
export function doneMapForProtocolRows(
  map: DayCompletions,
  timedRows: Array<{ id: string; label: string; altLabels?: string[] }>,
): Record<string, boolean> {
  const out = doneMapFromCompletions(map);
  for (const row of timedRows) {
    if (!isTimedLeadSlotId(row.id)) continue;
    if (timedLeadCountsAsDone(map[row.id], row.label, row.altLabels)) out[row.id] = true;
    else delete out[row.id];
  }
  return out;
}

/** Completed rows for the week containing `now` in `timeZone`, Mon→Sun order. */
export function loadWeekCompleted(
  userId: number,
  chartId: number,
  now = new Date(),
  timeZone?: string | null
): WeekCompletedRow[] {
  const zone = resolveProtocolsTz(timeZone);
  const rows: WeekCompletedRow[] = [];
  for (const day of weekDayKeysInZone(zone, now)) {
    const map = loadDayCompletions(userId, chartId, day);
    for (const [id, item] of Object.entries(map)) {
      if (!item.done) continue;
      if (isNonPracticeSeedRow(id, item.kind)) continue;
      rows.push({
        id,
        label: item.label || id,
        kind: item.kind,
        note: item.note,
        reflection: item.reflection,
        day,
      });
    }
  }
  return rows;
}

export function formatWeekDayLabel(day: string, locale?: string): string {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  // Date-only key → format as calendar date in UTC (weekday matches the YYYY-MM-DD).
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const tag = locale === "nl" ? "nl-NL" : locale === "es" ? "es-ES" : "en-GB";
  try {
    let fmt = _weekDayLabelFormatters.get(tag);
    if (!fmt) {
      fmt = new Intl.DateTimeFormat(tag, {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      _weekDayLabelFormatters.set(tag, fmt);
    }
    return fmt.format(utc);
  } catch {
    return day;
  }
}

export function progressPct(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export type ShowUpStatus = "filled" | "empty" | "missed" | "grace" | "future" | "beforeStart";

export type ShowUpDay = {
  day: string;
  status: ShowUpStatus;
};

/** Literacy-aside seeds. Not a tappable practice item. */
export function isFactUniquenessItemId(id: string): boolean {
  return id.startsWith("today-fact:");
}

export function isFactUniquenessRow(id: string, kind?: string | null): boolean {
  return kind === "fact" || isFactUniquenessItemId(id);
}

/** Backend-seeded recall cooldown rows. Not a tappable practice item. */
export function isRecallSeedItemId(id: string): boolean {
  return id.startsWith("recall:");
}

export function isRecallSeedRow(id: string, kind?: string | null): boolean {
  return kind === "recall" || isRecallSeedItemId(id);
}

export function isNonPracticeSeedRow(id: string, kind?: string | null): boolean {
  return isFactUniquenessRow(id, kind) || isRecallSeedRow(id, kind);
}

/** Lifestyle Move ids: exact `today-move` or any `today-move:*` moment. */
export function isLifestyleMoveItemId(id: string): boolean {
  return id === "today-move" || id.startsWith("today-move:");
}

/** True when the day map has any done lifestyle Move (not kit / evening / baseline / seeds). */
export function dayHasDoneLifestyleMove(map: DayCompletions): boolean {
  for (const [id, item] of Object.entries(map)) {
    if (isNonPracticeSeedRow(id, item?.kind)) continue;
    if (item?.done && isLifestyleMoveItemId(id)) return true;
  }
  return false;
}

export type ShowUpDayMemory = {
  moveLabel: string | null;
  reflection: MoveReflection | null;
  note: string | null;
  eveningNoted: boolean;
};

/**
 * Calm this-week memory for one past day.
 * Move sentence = first done lifestyle Move label in stable item_id order.
 * Evening noted = done today-evening-close or kind evening. Type|answer omitted.
 */
export function readShowUpDayMemory(map: DayCompletions): ShowUpDayMemory {
  const moveIds = Object.keys(map)
    .filter((id) => isLifestyleMoveItemId(id) && map[id]?.done)
    .sort();
  const leadMove = moveIds.length > 0 ? map[moveIds[0]] : undefined;
  const moveLabel = leadMove ? String(leadMove.label || "").trim() || null : null;
  const reflection = leadMove ? normalizeMoveReflection(leadMove.reflection) ?? null : null;
  const note = leadMove && typeof leadMove.note === "string" && leadMove.note.trim()
    ? leadMove.note.trim()
    : null;
  let eveningNoted = false;
  for (const [id, item] of Object.entries(map)) {
    if (!item?.done) continue;
    if (id === "today-evening-close" || item.kind === "evening") {
      eveningNoted = true;
      break;
    }
  }
  return { moveLabel, reflection, note, eveningNoted };
}

/**
 * Account calendar start day for Show-up (YYYY-MM-DD in protocols TZ).
 * Uses the same zone as weekDayKeysInZone / dayKeyInZone. Missing/invalid → undefined
 * so computeMoveShowUpWeek keeps current grace/miss scoring.
 */
export function showUpStartDayFromCreatedAt(
  createdAt: string | Date | null | undefined,
  timeZone: string,
): string | undefined {
  if (createdAt == null || createdAt === "") return undefined;
  const d = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return undefined;
  return baselineDayKeyInZone(timeZone, d);
}

/**
 * Mon-Sun lifestyle-Move show-up for Today.
 * Counts any done lifestyle Move (`today-move` / `today-move:*`), never kit/baseline/evening.
 * One past miss may be grace; remaining past misses are muted (not danger).
 * Optional startDay: days strictly before it (unfilled) are beforeStart, no hadMiss / grace.
 */
export function computeMoveShowUpWeek(args: {
  weekKeys: string[];
  todayKey: string;
  completedMoveDays: ReadonlySet<string>;
  allowGrace?: boolean;
  /** Account local start day (YYYY-MM-DD). Omit to keep legacy mid-week grace. */
  startDay?: string | null;
}): { days: ShowUpDay[]; hadMiss: boolean; usedGrace: boolean } {
  const allowGrace = args.allowGrace !== false;
  const startDay = args.startDay || null;
  let usedGrace = false;
  let hadMiss = false;
  const days: ShowUpDay[] = [];
  for (const day of args.weekKeys) {
    if (args.completedMoveDays.has(day)) {
      days.push({ day, status: "filled" });
      continue;
    }
    if (day > args.todayKey) {
      days.push({ day, status: "future" });
      continue;
    }
    if (day === args.todayKey) {
      days.push({ day, status: "empty" });
      continue;
    }
    // Past day, no Move completion
    if (startDay && day < startDay) {
      days.push({ day, status: "beforeStart" });
      continue;
    }
    hadMiss = true;
    if (allowGrace && !usedGrace) {
      usedGrace = true;
      days.push({ day, status: "grace" });
    } else {
      days.push({ day, status: "missed" });
    }
  }
  return { days, hadMiss, usedGrace };
}

/** Day keys this week where any lifestyle Move is done (local cache). */
export function loadMoveCompletedDaysInWeek(args: {
  userId: number;
  chartId: number;
  weekKeys: string[];
  /** Optional overlay for the current day (live React state). */
  todayKey?: string;
  todayMap?: DayCompletions;
}): Set<string> {
  const out = new Set<string>();
  for (const day of args.weekKeys) {
    const map =
      args.todayKey && args.todayMap && day === args.todayKey
        ? args.todayMap
        : loadDayCompletions(args.userId, args.chartId, day);
    if (dayHasDoneLifestyleMove(map)) out.add(day);
  }
  return out;
}

export type MoveCardState = "complete" | "loggedOnToday" | "progress" | "empty";

/** Protocols Today's Move card: all timed leads vs Today's exact logged Move. */
export function protocolsMoveCardState(args: {
  itemCount: number;
  doneCount: number;
  todayMoveLogged: boolean;
  completeFlash: boolean;
}): MoveCardState {
  // Flash is only a pulse on a card that is already all-ticked. An untick
  // during the 3.2s flash must not keep "complete", so completeFlash is ignored.
  if (args.itemCount === 0) return "empty";
  if (args.doneCount === args.itemCount) return "complete";
  if (args.todayMoveLogged) return "loggedOnToday";
  return "progress";
}

/** Same rule Today uses: the exact current move id, or `today-move` when none is set. */
export function isTodayMoveDone(map: DayCompletions, moveItemId?: string | null): boolean {
  return Boolean(map[moveItemId || "today-move"]?.done);
}
