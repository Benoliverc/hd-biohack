"use client";

import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import { BiohackingEntitlementGate } from "@/components/BiohackingEntitlementGate";
import LiteracyCoach from "@/components/LiteracyCoach";
import EarlierWeeksHistory from "@/components/EarlierWeeksHistory";
import {
  eveningCloseDisplay,
  isEveningCloseCompletion,
} from "@/lib/eveningSignatureClose";
import { reflectionLabelKey } from "@/lib/moveReflection";
import { sanitizeProtocolWhy } from "@/lib/sanitizeProtocolWhy";
import {
  api,
  type InventoryItem,
  type TodayIndicationPayload,
  type UsualWhenSlot,
} from "@/lib/api";
import {
  readUsualConfirmDismissed,
  writeUsualConfirmDismissed,
} from "@/lib/usualConfirmDismiss";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { localizeProtocolText } from "@/lib/protocolNl";
import { useApp, type NatalChartSummary } from "@/lib/store";
import { triggerHaptic } from "@/lib/haptics";
import { displayCenter } from "@/lib/hdCore";
import { formatResetsIn, noveltyDayKey, prevNoveltyDayKey } from "@/lib/timezone";
import { youChipLabel } from "@/lib/youChipLabel";
import {
  type CompletionKind,
  type DayCompletions,
  type WeekCompletedRow,
  isTodayMoveDone,
  dayKeyInZone,
  clearStaleTimedLeads,
  doneMapForProtocolRows,
  formatWeekDayLabel,
  loadDayCompletions,
  loadWeekCompleted,
  mergeServerCompletions,
  timedLeadCountsAsDone,
  resolveProtocolsTz,
  saveDayCompletions,
  setCompletionNote,
  toggleCompletion,
  weekDayKeysInZone,
  weekRangeLabelPart,
} from "@/lib/protocolCompletions";
import {
  TodaysMoveCard,
  BaselineKitCard,
  STARTER_SUPPLEMENTS,
  type WhatsNew,
  type CheckItem,
} from "@/components/protocols";
import { ShelfDayView, ShelfSupplementView, ShelfWeekView } from "@/components/protocols/ShelfDayView";
import {
  WEEKDAY_TOKENS,
  customUsualDays,
  toggleUsualDay,
  type WeekdayToken,
} from "@/components/protocols/shelfDay";

type InvItem = InventoryItem;

type PlanItem = {
  when: string;
  item: string;
  dose_hint?: string;
  why?: string;
  in_inventory?: boolean;
  priority?: number;
  moment_chip?: string;
  covered_by_today?: boolean;
};


type KitFact = {
  supplement: string;
  body: string;
  source_id: string;
  foot?: string;
};

type StackItem = {
  name: string;
  note: string;
  action?: string;
  center?: string;
  center_status?: string;
  in_inventory?: boolean;
};


/** Store natal is already self-only. A friend row must never become You. */
function isSelfNatal(chart: NatalChartSummary | null | undefined): chart is NatalChartSummary {
  return !!chart && chart.slot_kind !== "friend";
}

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function leadFpKey(userId: number, chartId: number, day: string): string {
  return `hd-biohack:protocol-leads:v1:${userId}:${chartId}:${day}`;
}

function loadLeadFingerprint(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { fingerprint?: string };
    return typeof parsed?.fingerprint === "string" && parsed.fingerprint
      ? parsed.fingerprint
      : null;
  } catch {
    return null;
  }
}

function saveLeadFingerprint(key: string, fingerprint: string, whatsNew?: WhatsNew | null) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ fingerprint, whats_new: whatsNew ?? null, saved_at: Date.now() })
    );
  } catch {
    /* ignore quota */
  }
}

type ProtocolStackSnap = {
  protocol: Record<string, unknown>;
  indication: TodayIndicationPayload | null;
  day: string;
  tz: string | null;
};

// Last good stack for one user, one chart, and one novelty day.
// Same day key family as protocol leads (user, chart, day).
// A snapshot is ignored when its day or timezone does not match.
// Shelf rebuilds and timezone changes drop the entry.
const protocolStackMemory = new Map<string, ProtocolStackSnap>();
let protocolStackEpoch = 0;

function nextProtocolStackEpoch(): number {
  protocolStackEpoch += 1;
  return protocolStackEpoch;
}

function isCurrentProtocolStackEpoch(epoch: number): boolean {
  return epoch === protocolStackEpoch;
}

function protocolStackKey(userId: number, chartId: number, day: string): string {
  return `hd-biohack:protocol-stack:v1:${userId}:${chartId}:${day}`;
}

function parseProtocolStackSnap(raw: string): ProtocolStackSnap | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ProtocolStackSnap> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (!parsed.protocol || typeof parsed.protocol !== "object") return null;
    if (typeof parsed.day !== "string") return null;
    const tz = parsed.tz ?? null;
    if (tz != null && typeof tz !== "string") return null;
    const indication = parsed.indication ?? null;
    return {
      protocol: parsed.protocol as Record<string, unknown>,
      indication:
        indication && typeof indication === "object" ? (indication as TodayIndicationPayload) : null,
      day: parsed.day,
      tz,
    };
  } catch {
    return null;
  }
}

function readProtocolStack(
  userId: number,
  chartId: number,
  day: string,
  tz: string | null,
): ProtocolStackSnap | null {
  const key = protocolStackKey(userId, chartId, day);
  const mem = protocolStackMemory.get(key) ?? null;
  let snap = mem;
  if (!snap && typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) snap = parseProtocolStackSnap(raw);
    } catch {
      snap = null;
    }
  }
  if (!snap) return null;
  // Day rollover is a different key. A mismatched day or timezone is ignored.
  if (snap.day !== day || (snap.tz ?? null) !== (tz ?? null)) {
    protocolStackMemory.delete(key);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    }
    return null;
  }
  protocolStackMemory.set(key, snap);
  return snap;
}

function writeProtocolStack(
  userId: number,
  chartId: number,
  day: string,
  tz: string | null,
  protocol: Record<string, unknown>,
  indication: TodayIndicationPayload | null,
) {
  const key = protocolStackKey(userId, chartId, day);
  const snap: ProtocolStackSnap = { protocol, indication, day, tz };
  protocolStackMemory.set(key, snap);
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(snap));
  } catch {
    /* ignore quota */
  }
}

function patchProtocolStackIndication(
  userId: number,
  chartId: number,
  day: string,
  tz: string | null,
  indication: TodayIndicationPayload,
) {
  const snap = readProtocolStack(userId, chartId, day, tz);
  if (!snap) return;
  writeProtocolStack(userId, chartId, day, tz, snap.protocol, indication);
}

function dropProtocolStack(userId: number, chartId: number) {
  const prefix = `hd-biohack:protocol-stack:v1:${userId}:${chartId}:`;
  for (const key of Array.from(protocolStackMemory.keys())) {
    if (key.startsWith(prefix)) protocolStackMemory.delete(key);
  }
  if (typeof window === "undefined") return;
  try {
    const doomed: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(prefix)) doomed.push(key);
    }
    for (const key of doomed) sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}




type TimedLeadSnap = { id: string; item: string; inInventory?: boolean };

function sanitizeWhy(why: string | undefined, inInventory: boolean | undefined): string | undefined {
  return sanitizeProtocolWhy(why, inInventory);
}


function namesShelfItem(text: string | null | undefined, name: string): boolean {
  const a = bareItemName(String(text || "")).toLowerCase();
  const b = name.trim().toLowerCase();
  return Boolean(a && b && (a === b || a.startsWith(`${b} `) || a.startsWith(`${b} ·`)));
}

function dropShelfItemFromPlan(
  proto: Record<string, unknown> | null,
  name: string,
): Record<string, unknown> | null {
  if (!proto) return proto;
  const daily = (proto.daily_plan as Record<string, unknown>) || null;
  if (!daily) return proto;
  const nextDaily = { ...daily };
  let changed = false;
  const target = name.trim().toLowerCase();
  // A KIT FACT about the removed item must not outlive it while the plan refreshes.
  const fact = (proto.kit_fact || nextDaily.kit_fact) as KitFact | null | undefined;
  const dropFact = Boolean(fact && namesShelfItem(fact.supplement, name));
  if (dropFact) {
    nextDaily.kit_fact = null;
    changed = true;
  }
  for (const slot of ["morning", "midday", "evening"] as const) {
    const rows = ([...((nextDaily[slot] as PlanItem[]) || [])] as PlanItem[]);
    const filtered = rows.filter((row) => bareItemName(row.item || "").toLowerCase() !== target);
    if (filtered.length !== rows.length) {
      nextDaily[slot] = filtered;
      changed = true;
    }
  }
  if (!changed) return proto;
  return { ...proto, daily_plan: nextDaily, ...(dropFact ? { kit_fact: null } : {}) };
}

/** Today's kit pick naming the removed item is cleared until the refreshed pick arrives. */
function dropShelfItemFromIndication(
  ind: TodayIndicationPayload | null,
  name: string,
): TodayIndicationPayload | null {
  if (!ind?.kit_item || ind.kit_placeholder) return ind;
  if (!namesShelfItem(ind.kit_item.name, name)) return ind;
  return { ...ind, kit_item: null, kit_placeholder: true };
}

function planSlotForShelfName(
  daily: Record<string, unknown> | null,
  name: string,
): "morning" | "midday" | "evening" | null {
  if (!daily || !name.trim()) return null;
  for (const slot of ["morning", "midday", "evening"] as const) {
    const row = ((daily[slot] as PlanItem[]) || [])[0];
    if (row && namesShelfItem(row.item, name)) return slot;
  }
  return null;
}

function usualWhenLabelKey(slot: "morning" | "midday" | "evening"): MessageKey {
  if (slot === "morning") return "usual.when.morning";
  if (slot === "midday") return "usual.when.midday";
  return "usual.when.evening";
}

function snapTimedLeads(proto: Record<string, unknown> | null): TimedLeadSnap[] {
  if (!proto) return [];
  const daily = (proto.daily_plan as Record<string, unknown>) || null;
  if (!daily) return [];
  const out: TimedLeadSnap[] = [];
  for (const slot of ["morning", "midday", "evening"] as const) {
    const row = ((daily[slot] as PlanItem[]) || [])[0];
    if (!row) continue;
    out.push({ id: slot, item: row.item, inInventory: row.in_inventory });
  }
  return out;
}

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

function slotTitle(id: string, t: Translate): string {
  if (id === "morning") return t("today.when.morning");
  if (id === "midday") return t("today.when.midday");
  if (id === "evening") return t("today.when.evening");
  return id;
}

function bareItemName(item: string): string {
  return item.replace(/\s*\(consider adding\)\s*$/i, "").trim();
}

function announceKitChange(
  before: TimedLeadSnap[],
  after: TimedLeadSnap[],
  kind: "add" | "remove",
  name: string,
  t: Translate,
): string {
  // Confirmations always name the shelf item that changed — never another shelf row.
  if (kind === "remove") {
    return t("protocols.removedPlanRefreshed", { name });
  }
  for (const slot of ["morning", "midday", "evening"]) {
    const b = before.find((x) => x.id === slot);
    const a = after.find((x) => x.id === slot);
    if (!a || !a.inInventory || !namesShelfItem(a.item, name)) continue;
    if (b && b.item === a.item && Boolean(b.inInventory) === Boolean(a.inInventory)) continue;
    return `${t("protocols.planUpdatedUses", {
      slot: slotTitle(slot, t),
      name: bareItemName(a.item),
    })} ${t("protocols.fromYourShelf")}`;
  }
  const planChanged = ["morning", "midday", "evening"].some((slot) => {
    const b = before.find((x) => x.id === slot);
    const a = after.find((x) => x.id === slot);
    return (b?.item ?? null) !== (a?.item ?? null) || Boolean(b?.inInventory) !== Boolean(a?.inInventory);
  });
  return planChanged
    ? t("protocols.addedPlanRefreshed", { name })
    : t("protocols.shelfUpdatedUnchanged");
}


function shelfDeepLinkRequested(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash.replace(/^#/, "");
  const qs = new URLSearchParams(window.location.search);
  return hash === "shelf" || qs.get("shelf") === "1";
}

function stackDeepLinkRequested(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash.replace(/^#/, "");
  const qs = new URLSearchParams(window.location.search);
  return hash === "stack" || qs.get("stack") === "1";
}

type ShelfView = "day" | "week" | "supplement" | "edit";

const SHORT_DAY_KEY: Record<WeekdayToken, MessageKey> = {
  mon: "usual.day.short.mon",
  tue: "usual.day.short.tue",
  wed: "usual.day.short.wed",
  thu: "usual.day.short.thu",
  fri: "usual.day.short.fri",
  sat: "usual.day.short.sat",
  sun: "usual.day.short.sun",
};

function shelfSummaryCaption(inventory: InvItem[], inventoryLoading: boolean, t: Translate): string {
  if (inventoryLoading) return "…";
  if (inventory.length === 0) return t("page.protocols.addWhatYouOwn");
  const names = inventory.slice(0, 3).map((item) => item.name).join(", ");
  if (inventory.length <= 3) return names;
  return t("protocols.shelfCaptionMore", { names, count: inventory.length - 3 });
}

export default function BiohackPage() {
  const { t, locale } = useI18n();
  const { user, natalChart, natalBindingLoading, biohackingUnlocked } = useApp();
  // Seed You from the store natal. No second charts round trip on this page.
  const youChart =
    user && !natalBindingLoading && isSelfNatal(natalChart) ? natalChart : null;
  const youReady = Boolean(user) && !natalBindingLoading;
  const [protocol, setProtocol] = useState<Record<string, unknown> | null>(null);
  const [indication, setIndication] = useState<TodayIndicationPayload | null>(null);
  const [inventory, setInventory] = useState<InvItem[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invName, setInvName] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoTried, setAutoTried] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [invFeedback, setInvFeedback] = useState<string | null>(null);
  const [kitStatus, setKitStatus] = useState<string | null>(null);
  const [focusInvId, setFocusInvId] = useState<number | null>(null);
  const [natalOpen, setNatalOpen] = useState(false);
  const [usualConfirmOpen, setUsualConfirmOpen] = useState(false);
  const [usualDraft, setUsualDraft] = useState<Record<number, boolean>>({});
  const [usualSaving, setUsualSaving] = useState(false);
  const [patchingUsualId, setPatchingUsualId] = useState<number | null>(null);
  const [baselineKitOpen, setBaselineKitOpen] = useState(false);
  const [completions, setCompletions] = useState<DayCompletions>({});
  const [weekRows, setWeekRows] = useState<WeekCompletedRow[]>([]);
  const [completeFlash, setCompleteFlash] = useState(false);
  const shelfRef = useRef<HTMLDetailsElement | null>(null);
  const stackKeyRef = useRef<string | null>(null);
  const shelfAddInputRef = useRef<HTMLInputElement | null>(null);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [shelfView, setShelfView] = useState<ShelfView>("edit");
  const shelfDefaultApplied = useRef(false);
  const [highlightTodayKitPick, setHighlightTodayKitPick] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const protocolsTz = resolveProtocolsTz(user?.preferred_timezone);
  const dayKey = dayKeyInZone(protocolsTz);
  /** Lead-fingerprint / novelty day keys follow the account timezone 07:00 bucket. */
  const noveltyDayKeyNow = noveltyDayKey(user?.preferred_timezone);

  // Show the last good stack for this user, chart, and novelty day, then revalidate.
  useClientLayoutEffect(() => {
    const tz = user?.preferred_timezone ?? null;
    const key =
      user && youChart ? `${user.id}:${youChart.id}:${noveltyDayKeyNow}:${tz ?? ""}` : "";
    if (stackKeyRef.current === key) return;
    const first = stackKeyRef.current === null;
    stackKeyRef.current = key;
    if (!user || !youChart) {
      if (!first) {
        setProtocol(null);
        setIndication(null);
        setError(null);
        setNatalOpen(false);
        setAutoTried(false);
        setKitStatus(null);
      }
      return;
    }
    const snap = readProtocolStack(user.id, youChart.id, noveltyDayKeyNow, tz);
    setProtocol(snap?.protocol ?? null);
    setIndication(snap?.indication ?? null);
    if (!first) {
      setError(null);
      setNatalOpen(false);
      setAutoTried(false);
      setKitStatus(null);
    }
  }, [user, youChart, noveltyDayKeyNow]);

  const refreshInventory = useCallback(async () => {
    if (!user) {
      setInventory([]);
      return;
    }
    const list = await api.inventory(user.id);
    setInventory(list);
  }, [user]);

  // Snapshot the cupboard on first ready load. Your usual may ask about
  // items added later in this visit, never about what was already on Shelf.
  const shelfBaselineRef = useRef<Set<number> | "pending">("pending");
  useEffect(() => {
    if (!user) {
      shelfBaselineRef.current = "pending";
      return;
    }
    if (inventoryLoading) return;
    if (shelfBaselineRef.current === "pending") {
      shelfBaselineRef.current = new Set(inventory.map((it) => it.id));
      return;
    }
    if (inventory.length === 0) return;
    if (inventory.some((it) => it.is_usual)) return;
    if (readUsualConfirmDismissed(user.id)) return;
    const known = shelfBaselineRef.current;
    const newcomers = inventory.filter((it) => !known.has(it.id));
    if (newcomers.length === 0) return;
    setUsualDraft(Object.fromEntries(newcomers.map((it) => [it.id, false])));
    setUsualConfirmOpen(true);
  }, [user, inventory, inventoryLoading]);

  const dismissUsualConfirm = useCallback(() => {
    if (user) writeUsualConfirmDismissed(user.id);
    setUsualConfirmOpen(false);
  }, [user]);

  const patchUsual = useCallback(
    async (
      item: InvItem,
      next: {
        is_usual?: boolean;
        usual_when?: UsualWhenSlot | "";
        usual_days?: WeekdayToken[] | null;
      },
    ) => {
      if (!user) return;
      setPatchingUsualId(item.id);
      setError(null);
      try {
        await api.patchInventory(item.id, next);
        await refreshInventory();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setPatchingUsualId(null);
      }
    },
    [user, refreshInventory],
  );

  const activeUserId = user?.id ?? null;
  const activeChartId = youChart?.id ?? null;
  const completionsRef = useRef<DayCompletions>({});
  completionsRef.current = completions;
  const dirtyItemsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setInventory([]);
    setInvName("");
    setInvFeedback(null);
    setFocusInvId(null);
    setRemovingId(null);
    if (activeUserId == null || !biohackingUnlocked) {
      setInventoryLoading(false);
      setShelfView("edit");
      return;
    }
    setInventoryLoading(true);
    (async () => {
      try {
        const list = await api.inventory(activeUserId);
        if (!cancelled) {
          setInventory(list);
          const deep = shelfDeepLinkRequested();
          const hasUsual = list.some((item) => item.is_usual === true);
          setShelfView(!deep && list.length > 0 && hasUsual ? "day" : "edit");
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setInventoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeUserId, biohackingUnlocked]);

  // Empty loaded Shelf starts open; a filled shelf stays collapsed.
  // Do not persist "I collapsed an empty shelf" — re-apply on remount / user change.
  useEffect(() => {
    shelfDefaultApplied.current = false;
    setShelfOpen(false);
  }, [user?.id]);

  useEffect(() => {
    if (inventoryLoading) return;
    const deep = shelfDeepLinkRequested();
    const stackDeep = stackDeepLinkRequested();
    if (!shelfDefaultApplied.current) {
      shelfDefaultApplied.current = true;
      // #stack must not open Shelf; empty-shelf auto-open still applies on ordinary arrivals.
      setShelfOpen(!stackDeep && (deep || inventory.length === 0));
      if (deep) setShelfView("edit");
    } else if (deep && !stackDeep) {
      setShelfOpen(true);
      setShelfView("edit");
    }
    if (deep && !stackDeep) {
      requestAnimationFrame(() => {
        shelfRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [inventoryLoading, inventory.length]);

  useEffect(() => {
    const onHash = () => {
      if (!shelfDeepLinkRequested()) return;
      setShelfOpen(true);
      setShelfView("edit");
      requestAnimationFrame(() => {
        shelfRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);


  useEffect(() => {
    // Collapse natal when a new protocol arrives — never yank kit panel shut mid-edit.
    if (protocol) {
      setNatalOpen(false);
    }
  }, [protocol]);

  const refreshWeek = useCallback(() => {
    if (!user || !youChart) {
      setWeekRows([]);
      return;
    }
    setWeekRows(loadWeekCompleted(user.id, youChart.id, new Date(), protocolsTz));
  }, [user, youChart, protocolsTz]);

  const syncCompletionToServer = useCallback(
    (
      itemId: string,
      item: { done: boolean; label: string; kind: CompletionKind; note?: string }
    ) => {
      if (!user || !youChart) return;
      void api
        .putProtocolCompletion(user.id, {
          chart_id: youChart.id,
          day: dayKey,
          item_id: itemId,
          kind: item.kind,
          label: item.label,
          done: item.done,
          note: item.done ? item.note ?? null : null,
        })
        .catch(() => {
          /* local cache remains; silent for v1 */
        });
    },
    [user, youChart, dayKey]
  );

  // Local cache first, then hydrate from server (account TZ day/week)
  useEffect(() => {
    if (activeUserId == null || activeChartId == null || !biohackingUnlocked) {
      setCompletions({});
      completionsRef.current = {};
      dirtyItemsRef.current.clear();
      setWeekRows([]);
      return;
    }
    dirtyItemsRef.current.clear();
    const local = loadDayCompletions(activeUserId, activeChartId, dayKey);
    completionsRef.current = local;
    setCompletions(local);
    setWeekRows(loadWeekCompleted(activeUserId, activeChartId, new Date(), protocolsTz));

    let cancelled = false;
    const weekKeys = weekDayKeysInZone(protocolsTz);
    const from = weekKeys[0];
    const to = weekKeys[6];
    (async () => {
      try {
        const weekRes = await api.listProtocolCompletions(activeUserId, activeChartId, { from, to });
        if (cancelled) return;
        // Write each server day into local cache, then rebuild week rows
        const byDay = new Map<string, typeof weekRes.items>();
        for (const row of weekRes.items || []) {
          const list = byDay.get(row.day) || [];
          list.push(row);
          byDay.set(row.day, list);
        }
        const dirty = dirtyItemsRef.current;
        const todayRows = (byDay.get(dayKey) || []).filter((row) => !dirty.has(row.item_id));
        const merged = mergeServerCompletions(completionsRef.current, todayRows);
        completionsRef.current = merged;
        setCompletions(merged);
        saveDayCompletions(activeUserId, activeChartId, dayKey, merged);

        for (const [d, rows] of Array.from(byDay.entries())) {
          if (d === dayKey) continue;
          const base = loadDayCompletions(activeUserId, activeChartId, d);
          const m = mergeServerCompletions(base, rows);
          saveDayCompletions(activeUserId, activeChartId, d, m);
        }
        setWeekRows(loadWeekCompleted(activeUserId, activeChartId, new Date(), protocolsTz));
      } catch {
        /* offline / API error — keep local */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeUserId, activeChartId, biohackingUnlocked, dayKey, protocolsTz]);

  useEffect(() => {
    return () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  const saveNote = useCallback(
    (id: string, note: string) => {
      if (!user || !youChart) return;
      dirtyItemsRef.current.add(id);
      setCompletions((prev) => {
        const next = setCompletionNote(prev, id, note);
        saveDayCompletions(user.id, youChart.id, dayKey, next);
        const item = next[id];
        if (item) syncCompletionToServer(id, item);
        return next;
      });
      queueMicrotask(() => refreshWeek());
    },
    [user, youChart, dayKey, refreshWeek, syncCompletionToServer]
  );

  const protocolReq = useRef(0);
  const loadProtocol = useCallback(
    async (opts?: { rebuild?: boolean }) => {
      if (!user || !youChart) return null;
      // Only the latest request may write state: a late response never repaints old kit.
      const req = ++protocolReq.current;
      const epoch = nextProtocolStackEpoch();
      if (opts?.rebuild) dropProtocolStack(user.id, youChart.id);
      setLoading(true);
      setError(null);
      try {
        const day = noveltyDayKeyNow;
        const tz = user.preferred_timezone ?? null;
        const yFp = loadLeadFingerprint(
          leadFpKey(user.id, youChart.id, prevNoveltyDayKey(user?.preferred_timezone))
        );
        // Today's kit pick comes from /transits/today; apply it as soon as it lands so a
        // slow protocol rebuild cannot leave the pick on a removed or swapped item.
        // Timed rows paint when the protocol returns. Transits stay in parallel.
        let transitIndication: TodayIndicationPayload | null = null;
        const transitP = api
          .transitsToday(youChart.id, { userId: user.id })
          .then((res) => {
            transitIndication = res.indication ?? null;
            if (req === protocolReq.current && isCurrentProtocolStackEpoch(epoch) && transitIndication) {
              setIndication(transitIndication);
              patchProtocolStackIndication(user.id, youChart.id, day, tz, transitIndication);
            }
          })
          .catch(() => {});
        const protoRes = await api.protocol(user.id, youChart.id, {
          yesterdayLeadFingerprint: yFp,
        });
        if (req !== protocolReq.current || !isCurrentProtocolStackEpoch(epoch)) return null;
        setProtocol(protoRes.protocol);
        // Prefer the shared /transits/today indication so Protocols matches Today
        setIndication(transitIndication ?? protoRes.indication ?? null);
        writeProtocolStack(
          user.id,
          youChart.id,
          day,
          tz,
          protoRes.protocol as Record<string, unknown>,
          transitIndication ?? protoRes.indication ?? null,
        );
        void transitP;
        const wn =
          (protoRes.protocol?.whats_new as WhatsNew | undefined) ||
          ((protoRes.protocol?.daily_plan as { whats_new?: WhatsNew } | undefined)
            ?.whats_new ??
            null);
        const fp =
          (typeof protoRes.protocol?.lead_fingerprint === "string" &&
            protoRes.protocol.lead_fingerprint) ||
          wn?.lead_fingerprint ||
          null;
        if (fp) {
          saveLeadFingerprint(leadFpKey(user.id, youChart.id, noveltyDayKeyNow), fp, wn);
        }
        setNatalOpen(false);
        if (opts?.rebuild) {
          await refreshInventory();
        }
        return protoRes.protocol as Record<string, unknown>;
      } catch (e) {
        if (req === protocolReq.current) setError(e instanceof Error ? e.message : String(e));
        return null;
      } finally {
        if (req === protocolReq.current) setLoading(false);
      }
    },
    [user, youChart, refreshInventory, noveltyDayKeyNow]
  );

  // Auto-load today's protocol on enter (no Generate ritual).
  // A cached stack still revalidates; it must not block this call.
  useEffect(() => {
    if (!biohackingUnlocked) return;
    if (!youReady) return;
    if (!user || !youChart) {
      setAutoTried(true);
      return;
    }
    if (loading || autoTried) return;
    setAutoTried(true);
    void loadProtocol();
  }, [
    biohackingUnlocked,
    youReady,
    user,
    youChart,
    loading,
    autoTried,
    loadProtocol,
  ]);

  // If a protocol fetch already went out against a stale zone, reload after a successful TZ sync.
  const lastProtocolTz = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    lastProtocolTz.current = undefined;
  }, [user?.id]);
  useEffect(() => {
    const tz = user?.preferred_timezone ?? null;
    if (lastProtocolTz.current === undefined) {
      lastProtocolTz.current = tz;
      return;
    }
    if (lastProtocolTz.current === tz) return;
    lastProtocolTz.current = tz;
    if (user && youChart) dropProtocolStack(user.id, youChart.id);
    if (!biohackingUnlocked || !youReady || !user || !youChart) return;
    void loadProtocol({ rebuild: true });
  }, [
    user?.preferred_timezone,
    biohackingUnlocked,
    youReady,
    user,
    youChart,
    loadProtocol,
  ]);

  const saveUsualConfirm = useCallback(async () => {
    if (!user) return;
    setUsualSaving(true);
    setError(null);
    try {
      for (const it of inventory) {
        if (usualDraft[it.id]) {
          await api.patchInventory(it.id, { is_usual: true });
        }
      }
      writeUsualConfirmDismissed(user.id);
      setUsualConfirmOpen(false);
      await refreshInventory();
      if (protocol) {
        await loadProtocol({ rebuild: true });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUsualSaving(false);
    }
  }, [user, inventory, usualDraft, protocol, refreshInventory, loadProtocol]);

  const addInv = async (preset?: string) => {
    if (!user) return;
    const name = (preset ?? invName).trim();
    if (!name) return;
    setAdding(true);
    setError(null);
    setInvFeedback(null);
    setKitStatus(null);
    const before = snapTimedLeads(protocol);
    try {
      const res = await api.addInventory(user.id, name);
      await refreshInventory();
      setInvName("");
      setFocusInvId(res.id);
      setInvFeedback(res.duplicate ? t("protocols.alreadyOnShelf", { name: res.name }) : t("protocols.addedName", { name: res.name }));
      setShelfOpen(true);
      if (protocol) {
        const next = await loadProtocol({ rebuild: true });
        if (!res.duplicate && next) {
          setKitStatus(announceKitChange(before, snapTimedLeads(next), "add", res.name, t));
        }
      } else if (!res.duplicate) {
        setKitStatus(t("protocols.addedToShelf", { name: res.name }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAdding(false);
    }
  };

  const removeInv = async (item: InvItem) => {
    if (!user) return;
    setRemovingId(item.id);
    setError(null);
    setKitStatus(null);
    setInvFeedback((prev) =>
      prev && item.name && prev.toLowerCase().includes(item.name.toLowerCase())
        ? null
        : prev
    );
    setInventory((list) => list.filter((row) => row.id !== item.id));
    setProtocol((prev) => dropShelfItemFromPlan(prev, item.name));
    setIndication((prev) => dropShelfItemFromIndication(prev, item.name));
    const before = snapTimedLeads(protocol);
    try {
      await api.removeInventory(user.id, item.id);
      await refreshInventory();
      if (focusInvId === item.id) setFocusInvId(null);
      if (protocol) {
        const next = await loadProtocol({ rebuild: true });
        if (next) {
          setKitStatus(announceKitChange(before, snapTimedLeads(next), "remove", item.name, t));
        }
      } else {
        setKitStatus(t("protocols.removedPlanRefreshed", { name: item.name }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRemovingId(null);
    }
  };

  const openInventory = () => {
    setShelfView("edit");
    setShelfOpen(true);
    if (shelfRef.current && !shelfRef.current.open) {
      shelfRef.current.open = true;
    }
    requestAnimationFrame(() => {
      const el = document.getElementById("shelf") ?? shelfRef.current;
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const daily = (protocol?.daily_plan as Record<string, unknown>) || null;
  const weekly = (protocol?.weekly_plan as Record<string, unknown>) || null;
  const baseline = (protocol?.natal_baseline as Record<string, unknown>) || null;
  const labels = (protocol?.labels as Record<string, string>) || {};

  const asOfLabel = formatResetsIn(new Date(), user?.preferred_timezone, t);
  const resolvingYou = natalBindingLoading || !youReady;
  const whatsNew: WhatsNew | null =
    (protocol?.whats_new as WhatsNew | undefined) ||
    ((daily as { whats_new?: WhatsNew } | null)?.whats_new ?? null);

  const checkItems = useMemo(() => {
    // Timed leads only — Main action stays on Today; never checklist item #1.
    if (!daily) return [] as CheckItem[];
    const items: CheckItem[] = [];
    for (const slot of ["morning", "midday", "evening"] as const) {
      const row = ((daily[slot] as PlanItem[]) || [])[0];
      if (!row) continue;
      const slotLabel =
        slot === "morning"
          ? t("protocols.slotMorning")
          : slot === "midday"
            ? t("protocols.slotMidday")
            : t("protocols.slotEvening");
      const bare = bareItemName(row.item);
      const enSlot = slot === "morning" ? "Morning" : slot === "midday" ? "Midday" : "Evening";
      const nlSlot = slot === "morning" ? "Ochtend" : slot === "midday" ? "Middag" : "Avond";
      const inInv = Boolean(row.in_inventory);
      items.push({
        id: slot,
        label: `${slotLabel}: ${localizeProtocolText(locale, bare)}`,
        altLabels: [
          `${enSlot}: ${localizeProtocolText("en", bare)}`,
          `${nlSlot}: ${localizeProtocolText("nl", bare)}`,
        ],
        sub: row.when ? localizeProtocolText(locale, row.when) : undefined,
        why: sanitizeWhy(localizeProtocolText(locale, row.why), inInv),
        inInventory: inInv,
        momentChip: inInv && row.moment_chip ? localizeProtocolText(locale, row.moment_chip) : undefined,
        slot,
        kind: "move",
      });
    }
    return items;
  }, [daily, t, locale]);

  const todayKitPick = useMemo(() => {
    const kit = indication?.kit_item;
    if (!kit || indication?.kit_placeholder) return null;
    const when = kit.when;
    const slot =
      when === "morning" || when === "midday" || when === "evening" ? when : undefined;
    return {
      id: kit.item_id || `today-kit:${kit.kit_supplement_id || kit.name}`,
      label: kit.dose ? `${kit.name} · ${kit.dose}` : kit.name,
      why: kit.why || undefined,
      slot,
      kind: "kit" as const,
    };
  }, [indication]);

  useEffect(() => {
    if (!stackDeepLinkRequested()) return;
    if (!protocol) return;
    setHighlightTodayKitPick(Boolean(todayKitPick));
    requestAnimationFrame(() => {
      document
        .querySelector('[data-testid="todays-move"]')
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [protocol, todayKitPick]);

  useEffect(() => {
    const onHash = () => {
      if (!stackDeepLinkRequested()) return;
      setHighlightTodayKitPick(Boolean(todayKitPick));
      requestAnimationFrame(() => {
        document
          .querySelector('[data-testid="todays-move"]')
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [todayKitPick]);

  const baselineCheckItems = useMemo(() => {
    if (!daily) return [] as CheckItem[];
    const kit = (daily.baseline_kit as PlanItem[]) || [];
    return kit.map((row, i) => {
      const covered = row.covered_by_today === true;
      const inInv = Boolean(row.in_inventory);
      return {
        // Stable by position: daylight 0, caffeine 1, magnesium 2.
        id: `baseline:${i}`,
        label: localizeProtocolText(locale, bareItemName(row.item)),
        sub: covered ? undefined : row.when ? localizeProtocolText(locale, row.when) : undefined,
        dose: covered ? undefined : row.dose_hint ? localizeProtocolText(locale, row.dose_hint) : undefined,
        why: covered ? undefined : sanitizeWhy(localizeProtocolText(locale, row.why), inInv),
        inInventory: inInv,
        covered,
        kind: "baseline" as const,
      };
    });
  }, [daily, locale]);

  const timedLeadsAllBehavior = useMemo(() => {
    return checkItems.length > 0 && checkItems.every((it) => !it.inInventory);
  }, [checkItems]);

  const doneMap = useMemo(
    () => doneMapForProtocolRows(completions, checkItems),
    [completions, checkItems],
  );
  const doneCount = checkItems.filter((it) => doneMap[it.id]).length;
  const moveComplete = checkItems.length > 0 && doneCount === checkItems.length;
  const baselineTickable = baselineCheckItems.filter((it) => !it.covered);
  const baselineDoneCount = baselineTickable.filter((it) => doneMap[it.id]).length;

  // A timed lead's tick belongs to the label now shown. When that label changes,
  // write the stale completion done=false with its old label, locally and via
  // the existing completion sync, so This week and other devices drop it.
  useEffect(() => {
    if (!user || !youChart || checkItems.length === 0) return;
    const { next, cleared } = clearStaleTimedLeads(completions, checkItems);
    if (cleared.length === 0) return;
    saveDayCompletions(user.id, youChart.id, dayKey, next);
    setCompletions(next);
    for (const row of cleared) {
      syncCompletionToServer(row.id, row.item);
    }
    queueMicrotask(() => refreshWeek());
  }, [user, youChart, dayKey, checkItems, completions, syncCompletionToServer, refreshWeek]);

  const onToggleItem = useCallback(
    (it: CheckItem) => {
      if (!user || !youChart) return;
      dirtyItemsRef.current.add(it.id);
      void triggerHaptic("light");
      setCompletions((prev) => {
        const wasComplete =
          checkItems.length > 0 &&
          checkItems.every((c) => timedLeadCountsAsDone(prev[c.id], c.label, c.altLabels));
        const next = toggleCompletion(prev, it.id, { label: it.label, kind: it.kind });
        saveDayCompletions(user.id, youChart.id, dayKey, next);
        const item = next[it.id];
        if (item) syncCompletionToServer(it.id, item);
        const nowComplete =
          checkItems.length > 0 &&
          checkItems.every((c) => timedLeadCountsAsDone(next[c.id], c.label, c.altLabels));
        if (!wasComplete && nowComplete && it.kind === "move") {
          if (flashTimer.current) clearTimeout(flashTimer.current);
          setCompleteFlash(true);
          flashTimer.current = setTimeout(() => setCompleteFlash(false), 3200);
        } else if (!nowComplete) {
          if (flashTimer.current) clearTimeout(flashTimer.current);
          flashTimer.current = null;
          setCompleteFlash(false);
        }
        return next;
      });
      queueMicrotask(() => refreshWeek());
    },
    [user, youChart, dayKey, checkItems, refreshWeek, syncCompletionToServer]
  );

  const editShelfItem = (id: number) => {
    setShelfView("edit");
    setShelfOpen(true);
    setFocusInvId(id);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document
          .querySelector(`[data-testid="shelf-item-${id}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  };

  const jumpToProtocolsSection = useCallback((targetId: string) => {
    if (targetId === "shelf" || targetId === "shelf-disclosure") {
      setShelfView("edit");
      setShelfOpen(true);
      if (shelfRef.current && !shelfRef.current.open) {
        shelfRef.current.open = true;
      }
      requestAnimationFrame(() => {
        const el = document.getElementById("shelf") ?? shelfRef.current;
        if (!el) return;
        const url = `${window.location.pathname}${window.location.search}#shelf`;
        window.history.replaceState(window.history.state, "", url);
        el.scrollIntoView({ behavior: "auto", block: "start" });
      });
      return;
    }
    const el = document.getElementById(targetId);
    if (!el) return;
    const url = `${window.location.pathname}${window.location.search}#${targetId}`;
    window.history.replaceState(window.history.state, "", url);
    el.scrollIntoView({ behavior: "auto", block: "start" });
  }, []);

  const unlockedBody = (
    <div className="space-y-4">
      {kitStatus && (
        <div
          className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-growth/40 bg-growth-soft px-3 py-2.5 text-sm text-growth-ink"
          data-testid="kit-status"
          role="status"
        >
          <span>{kitStatus}</span>
          <button
            type="button"
            className="shrink-0 text-xs text-fg-muted underline-offset-2 hover:underline"
            onClick={() => setKitStatus(null)}
          >
            {t("page.protocols.dismiss")}
          </button>
        </div>
      )}
      {error && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-danger">
          <span>{error}</span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadProtocol({ rebuild: true })}
            className="underline underline-offset-2 disabled:opacity-50"
          >
            {t("page.protocols.retry")}
          </button>
        </div>
      )}

      {(resolvingYou || (youChart && loading && !protocol)) && (
        <div className="space-y-3" data-testid="protocol-skeleton" aria-busy>
          {resolvingYou ? (
            <p className="sr-only" data-testid="protocols-resolving-you">
              {t("page.protocols.lookingUp")}
            </p>
          ) : null}
          <div className="h-16 animate-pulse rounded-2xl bg-sunken" />
          <div className="h-40 animate-pulse rounded-2xl bg-sunken" />
          <div className="h-24 animate-pulse rounded-2xl bg-sunken" />
        </div>
      )}

      {!resolvingYou && !youChart && (
        <div
          className="rounded-2xl border border-dashed border-border bg-elevated/60 px-5 py-8 text-center"
          data-testid="protocol-empty-no-you"
        >
          <p className="text-base font-semibold text-fg">{t("page.protocols.emptyTitle")}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">
            {t("page.protocols.emptyBody")}
          </p>
          <Link
            href="/profile"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse"
          >
            {t("page.protocols.openChart")}
          </Link>
        </div>
      )}

      {protocol && daily && (
        <TodaysMoveCard
          items={checkItems}
          completions={completions}
          doneMap={doneMap}
          onToggle={onToggleItem}
          onNote={saveNote}
          doneCount={doneCount}
          moveComplete={moveComplete}
          completeFlash={completeFlash}
          showNoKitFootnote={timedLeadsAllBehavior && inventory.length > 0 && !todayKitPick}
          showUsualApplies={Boolean(indication?.kit_usual_applies) && inventory.length > 0 && !todayKitPick}
          rotatedSlot={whatsNew?.rotated_slot || null}
          todayKitPick={todayKitPick}
          highlightTodayKitPick={highlightTodayKitPick}
          todayMoveLogged={isTodayMoveDone(completions, indication?.move_item_id)}
        />
      )}

      {protocol && (
        <NatalBaselineCard
          open={natalOpen}
          onToggle={() => setNatalOpen((v) => !v)}
          baseline={baseline}
          labels={labels}
        />
      )}

      {protocol && daily ? (
        <LiteracyCoach variant="protocols" onJump={jumpToProtocolsSection} />
      ) : null}

      {protocol && daily && (
        <BaselineKitCard
          items={baselineCheckItems}
          completions={completions}
          doneMap={doneMap}
          onToggle={onToggleItem}
          onNote={saveNote}
          doneCount={baselineDoneCount}
          totalCount={baselineTickable.length}
          open={baselineKitOpen}
          onToggleOpen={() => setBaselineKitOpen((v) => !v)}
        />
      )}

      {(protocol || youChart) && (
        <div className="relative">
          <details
            id="shelf"
            ref={shelfRef}
            open={shelfOpen}
            onToggle={(e) => setShelfOpen((e.target as HTMLDetailsElement).open)}
            className="disclosure group scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated px-4 py-3 shadow-soft"
            data-testid="shelf-disclosure"
          >
            <summary className="cursor-pointer list-none marker:content-none [&::-webkit-details-marker]:hidden">
              <span className="flex min-h-11 items-center gap-2 pr-36">
                <ChevronRight data-disclosure-chevron className="h-4 w-4 shrink-0 text-fg-secondary transition-transform" aria-hidden />
                <Package className="h-4 w-4 shrink-0 text-growth" aria-hidden />
                <span className="min-w-0 text-base font-semibold text-fg">{t("page.protocols.shelf")}</span>
              </span>
              <span className="mt-1 block pl-12 type-caption text-fg-secondary" data-testid="shelf-caption">
                {shelfSummaryCaption(inventory, inventoryLoading, t)}
              </span>
            </summary>
            <div className="mt-3 space-y-3">
              {!inventoryLoading && inventory.length > 0 ? (
                <div role="group" aria-label={t("page.protocols.shelf")} className="flex flex-wrap gap-1 rounded-2xl bg-sunken p-1">
                  <button
                    type="button"
                    data-testid="shelf-view-day"
                    aria-pressed={shelfView === "day"}
                    onClick={() => setShelfView("day")}
                    className={`min-h-11 flex-1 basis-[calc(50%-0.25rem)] min-w-0 rounded-xl px-2 text-center text-sm leading-tight sm:basis-0 ${
                      shelfView === "day" ? "bg-elevated font-medium text-fg shadow-soft" : "text-fg-secondary"
                    }`}
                  >
                    {t("protocols.shelfViewDay")}
                  </button>
                  <button
                    type="button"
                    data-testid="shelf-view-week"
                    aria-pressed={shelfView === "week"}
                    onClick={() => setShelfView("week")}
                    className={`min-h-11 flex-1 basis-[calc(50%-0.25rem)] min-w-0 rounded-xl px-2 text-center text-sm leading-tight sm:basis-0 ${
                      shelfView === "week" ? "bg-elevated font-medium text-fg shadow-soft" : "text-fg-secondary"
                    }`}
                  >
                    {t("protocols.shelfViewWeek")}
                  </button>
                  <button
                    type="button"
                    data-testid="shelf-view-supplement"
                    aria-pressed={shelfView === "supplement"}
                    onClick={() => setShelfView("supplement")}
                    className={`min-h-11 flex-1 basis-[calc(50%-0.25rem)] min-w-0 rounded-xl px-2 text-center text-sm leading-tight sm:basis-0 ${
                      shelfView === "supplement" ? "bg-elevated font-medium text-fg shadow-soft" : "text-fg-secondary"
                    }`}
                  >
                    {t("protocols.shelfViewSupplement")}
                  </button>
                  <button
                    type="button"
                    data-testid="shelf-view-edit"
                    aria-pressed={shelfView === "edit"}
                    aria-label={t("protocols.editShelf")}
                    onClick={() => setShelfView("edit")}
                    className={`min-h-11 flex-1 basis-[calc(50%-0.25rem)] min-w-0 rounded-xl px-2 text-center text-sm leading-tight sm:basis-0 ${
                      shelfView === "edit" ? "bg-elevated font-medium text-fg shadow-soft" : "text-fg-secondary"
                    }`}
                  >
                    {t("protocols.shelfViewEdit")}
                  </button>
                </div>
              ) : null}
              {inventoryLoading || inventory.length === 0 || shelfView === "edit" ? (
                <InventoryPanel
                  inventory={inventory}
                  inventoryLoading={inventoryLoading}
                  natalBindingLoading={resolvingYou}
                  invName={invName}
                  setInvName={setInvName}
                  adding={adding}
                  removingId={removingId}
                  invFeedback={invFeedback}
                  focusInvId={focusInvId}
                  patchingUsualId={patchingUsualId}
                  user={Boolean(user)}
                  addInv={addInv}
                  removeInv={removeInv}
                  patchUsual={patchUsual}
                  addInputRef={shelfAddInputRef}
                  planSlotFor={(name) => planSlotForShelfName(daily, name)}
                />
              ) : shelfView === "week" ? (
                <ShelfWeekView inventory={inventory} />
              ) : shelfView === "supplement" ? (
                <ShelfSupplementView
                  inventory={inventory}
                  onEdit={() => setShelfView("edit")}
                  onEditItem={editShelfItem}
                />
              ) : (
                <ShelfDayView inventory={inventory} onEdit={() => setShelfView("edit")} />
              )}
            </div>
          </details>
          <button
            type="button"
            data-testid="shelf-add-header"
            onClick={() => {
              setShelfView("edit");
              openInventory();
              requestAnimationFrame(() => {
                shelfAddInputRef.current?.focus();
              });
            }}
            disabled={!user || adding || inventoryLoading || resolvingYou}
            aria-label={t("protocols.addToShelf")}
            className="absolute right-3 top-2.5 z-10 inline-flex min-h-11 items-center rounded-full border border-growth/40 bg-growth-soft px-3 text-sm font-medium text-growth-ink disabled:opacity-50"
          >
            {t("protocols.shelfAdd")}
          </button>
        </div>
      )}

      {usualConfirmOpen && inventory.length > 0 ? (
        <aside
          className="rounded-2xl border border-growth/40 bg-growth-soft/40 px-4 py-3"
          data-testid="usual-confirm"
        >
          <p className="text-sm font-semibold text-fg">{t("usual.title")}</p>
          <p className="mt-1 type-body text-fg">{t("usual.confirmLead")}</p>
          <p className="mt-1 type-caption text-fg-secondary">{t("usual.confirmHint")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {inventory.map((it) => {
              const on = Boolean(usualDraft[it.id]);
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    data-testid={`usual-confirm-chip-${it.id}`}
                    aria-pressed={on}
                    disabled={usualSaving}
                    onClick={() =>
                      setUsualDraft((d) => ({ ...d, [it.id]: !d[it.id] }))
                    }
                    className={`min-h-11 rounded-full border px-3 py-1.5 text-xs ${
                      on
                        ? "border-growth bg-growth-soft text-growth-ink"
                        : "border-border bg-sunken text-fg"
                    } disabled:opacity-50`}
                  >
                    {it.name}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="usual-confirm-save"
              disabled={usualSaving}
              onClick={() => void saveUsualConfirm()}
              className="min-h-11 rounded-xl border border-growth bg-growth-soft px-3 py-2 text-sm font-medium text-growth-ink disabled:opacity-50"
            >
              {t("usual.confirmDone")}
            </button>
            <button
              type="button"
              data-testid="usual-confirm-skip"
              disabled={usualSaving}
              onClick={dismissUsualConfirm}
              className="min-h-11 rounded-xl border border-border px-3 py-2 text-sm text-fg-secondary disabled:opacity-50"
            >
              {t("usual.confirmSkip")}
            </button>
          </div>
        </aside>
      ) : null}

      {protocol && weekly && (
        <WeekSkyCard
          theme={String(weekly.theme || "")}
          skyNote={String(weekly.sky_note || protocol.daily_directive || "")}
          weekRows={weekRows}
          weekLabel={(() => {
            const weekPart = weekRangeLabelPart(protocolsTz);
            return t(weekPart.key, weekPart.params);
          })()}
          userId={user?.id ?? null}
          chartId={youChart?.id ?? null}
          timeZone={protocolsTz}
        />
      )}

      <p className="text-xs text-energy-ink/90">
        {t("page.protocols.disclaimer")}
      </p>
    </div>
  );

  return (
    <div className="-mt-5 space-y-2.5 sm:-mt-3 sm:space-y-3">
      <ProtocolsHeader
        youChart={youChart}
        resolvingYou={resolvingYou}
        biohackingUnlocked={biohackingUnlocked}
        asOfLabel={asOfLabel}
      />

      <BiohackingEntitlementGate blurredPreview={<LockedPaywallMock />}>
        {unlockedBody}
      </BiohackingEntitlementGate>
    </div>
  );
}

/* ─── Header ────────────────────────────────────────────────────────────── */

function ProtocolsHeader({
  youChart,
  resolvingYou,
  biohackingUnlocked,
  asOfLabel,
}: {
  youChart: NatalChartSummary | null;
  resolvingYou: boolean;
  biohackingUnlocked: boolean;
  asOfLabel: string | null;
}) {
  const { t } = useI18n();
  return (
    <header className="space-y-1.5" data-testid="protocols-compact-bar">
      <h1 className="sr-only">{t("page.protocols.h1")}</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex min-w-0 items-center gap-2">
          {resolvingYou ? (
            <div
              className="inline-flex h-6 w-20 animate-pulse items-center rounded-full border border-border bg-sunken"
              aria-hidden
            />
          ) : youChart ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-medium text-fg"
              title={t("page.protocols.alwaysUsesChart")}
              data-testid="protocols-you-chip"
            >
              {youChipLabel(youChart, t("chart.people.youLabel"))}
            </span>
          ) : (
            <div
              className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-elevated px-3 py-1 text-xs text-fg-secondary shadow-soft"
              data-testid="protocols-you-empty"
            >
              <span>{t("page.protocols.noYouChart")}</span>
              <Link href="/profile" className="font-medium text-growth underline-offset-2 hover:underline">
                {t("page.protocols.saveOnChart")}
              </Link>
            </div>
          )}
        </div>
        {asOfLabel ? (
          <p className="type-caption text-fg-secondary" data-testid="protocols-resets-in">
            {asOfLabel}
          </p>
        ) : null}
      </div>
      {!biohackingUnlocked && (
        <p className="text-xs text-fg-secondary">
          {t("page.protocols.proUnlocks")}
        </p>
      )}
    </header>
  );
}

/* ─── Week: theme + sky + completed ─────────────────────────────────────── */

function WeekSkyCard({
  theme,
  skyNote,
  weekRows,
  weekLabel,
  userId,
  chartId,
  timeZone,
}: {
  theme: string;
  skyNote: string;
  weekRows: WeekCompletedRow[];
  weekLabel: string;
  userId?: number | null;
  chartId?: number | null;
  timeZone?: string | null;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const shownRows = weekRows.filter(
    (r) => !isEveningCloseCompletion({ itemId: r.id, kind: r.kind }),
  );
  const rowDisplay = (r: WeekCompletedRow) => {
    const evening = isEveningCloseCompletion({ itemId: r.id, kind: r.kind });
    const display = evening ? eveningCloseDisplay(r.label) : null;
    return {
      title: display ? t(display.titleKey) : r.label,
      answer: display?.answerKey != null ? t(display.answerKey) : null,
    };
  };
  const isTodayKitRow = (r: WeekCompletedRow) =>
    r.kind === "kit" || r.id.startsWith("today-kit:");
  const moveRows = shownRows.filter((r) => r.kind === "move" && !isTodayKitRow(r));
  const baselineRows = shownRows.filter((r) => r.kind === "baseline");
  const weekKeys = weekDayKeysInZone(resolveProtocolsTz(timeZone));
  const rowsByDay = new Map<string, WeekCompletedRow[]>();
  for (const row of shownRows) {
    const list = rowsByDay.get(row.day) || [];
    list.push(row);
    rowsByDay.set(row.day, list);
  }
  const groupedDays = weekKeys
    .filter((day) => (rowsByDay.get(day)?.length ?? 0) > 0)
    .map((day) => ({ day, rows: rowsByDay.get(day) || [] }));
  const weekQualifier = localizeProtocolText(locale, theme.trim() || weekLabel);

  return (
    <details
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      className="disclosure group rounded-2xl border border-border bg-elevated px-4 py-3 shadow-soft"
      data-testid="week-plan"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 marker:content-none [&::-webkit-details-marker]:hidden">
        <ChevronRight
          data-disclosure-chevron
          className="h-4 w-4 shrink-0 text-fg-secondary transition-transform"
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate text-sm">
          <span className="font-semibold text-fg">{t("page.protocols.thisWeek")}</span>
          {weekQualifier ? (
            <span className="font-normal text-fg-secondary"> · {weekQualifier}</span>
          ) : null}
        </span>
        {shownRows.length > 0 ? (
          <span className="shrink-0 text-xs font-normal text-fg-secondary" data-testid="week-line-count">
            {t("page.protocols.checkedShort", { n: shownRows.length })}
          </span>
        ) : null}
      </summary>
      <div className="mt-3 space-y-3">
      {theme && (
        <p className="type-body text-fg" data-testid="week-theme">
          {theme}
        </p>
      )}
      {skyNote && (
        <details className="disclosure group rounded-xl border border-border bg-sunken/40 px-4 py-3" data-testid="week-sky-note">
          <summary className="flex min-h-11 cursor-pointer list-none items-center type-chip uppercase tracking-wide text-fg-secondary marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden data-disclosure-chevron className="inline-block text-fg-muted">▸</span>
              {t("page.protocols.skyNoteThisWeek")}
            </span>
          </summary>
          <p className="mt-1.5 type-body text-fg-secondary">{skyNote}</p>
        </details>
      )}

      <div
        className="rounded-xl border border-border bg-elevated/80 px-4 py-3"
        data-testid="week-completed"
      >
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2">
            <span className="type-chip uppercase tracking-wide text-growth-ink">
              {t("page.protocols.completedThisWeek")}
            </span>
            <span className="type-caption text-fg-secondary" data-testid="week-completed-count">
              {shownRows.length > 0
                ? t("page.protocols.completedCount", { n: shownRows.length, weekLabel })
                : t("page.protocols.completedNoneClosed", { weekLabel })}
            </span>
          </div>
          {shownRows.length === 0 ? (
            <p className="mt-2 type-body text-fg-secondary" data-testid="week-completed-empty">
              {t("page.protocols.completedEmpty")}
            </p>
          ) : (
            <ul className="mt-2 space-y-3" data-testid="week-completed-list">
              {groupedDays.map(({ day, rows }) => (
                <li key={day}>
                  <p className="type-caption font-medium text-fg-secondary">
                    {formatWeekDayLabel(day)}
                  </p>
                  <ul className="mt-1.5 space-y-1.5">
                    {rows.map((r) => {
                      const { title, answer } = rowDisplay(r);
                      return (
                      <li
                        key={`${r.day}:${r.id}`}
                        className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm text-fg-secondary"
                      >
                        <span className={r.kind === "baseline" ? "text-fg-muted" : "text-fg"}>
                          {title}
                        </span>
                        {answer ? (
                          <span className="text-fg">{answer}</span>
                        ) : null}
                        {r.kind === "baseline" && (
                          <span className="rounded-full bg-sunken px-1.5 py-0.5 type-caption text-fg-secondary">
                            baseline
                          </span>
                        )}
                        {(r.kind === "kit" || r.id.startsWith("today-kit:")) && (
                          <span className="rounded-full bg-sunken px-1.5 py-0.5 type-caption text-fg-secondary">
                            kit
                          </span>
                        )}
                        {r.reflection && (
                          <span
                            data-testid="week-completed-reflection"
                            className={`rounded-full border px-2 py-0.5 type-caption ${
                              r.reflection === "aligned"
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-energy bg-energy-soft text-energy-ink"
                            }`}
                          >
                            {t(reflectionLabelKey(r.reflection))}
                          </span>
                        )}
                        {r.note && (
                          <span className="w-full type-caption italic text-fg-secondary sm:w-auto">
                            : {r.note}
                          </span>
                        )}
                      </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          {(moveRows.length > 0 || baselineRows.length > 0) && (
            <p className="mt-2 type-caption text-fg-secondary">
              {moveRows.length} move · {baselineRows.length} baseline · synced to your account
            </p>
          )}
        {open && userId && chartId ? (
          <div className="mt-3">
            <EarlierWeeksHistory
              testId="week-history"
              userId={userId}
              chartId={chartId}
              timeZone={timeZone}
              scope="protocols"
              includeEveningClose={false}
            />
          </div>
        ) : null}
      </div>
      </div>
    </details>
  );
}

/* ─── Natal baseline (collapsed) ────────────────────────────────────────── */

function NatalBaselineCard({
  open,
  onToggle,
  baseline,
  labels,
}: {
  open: boolean;
  onToggle: () => void;
  baseline: Record<string, unknown> | null;
  labels: Record<string, string>;
}) {
  const { t, locale } = useI18n();
  const baselineLabel = localizeProtocolText(
    locale,
    labels.natal_baseline ||
      String(baseline?.label || t("page.protocols.natalBaselineFallback"))
  );
  const emphasizeCount = Array.isArray(baseline?.emphasize) ? baseline.emphasize.length : 0;
  const increaseCount = Array.isArray(baseline?.increase) ? baseline.increase.length : 0;
  const easeCount = Array.isArray(baseline?.decrease_or_pause)
    ? baseline.decrease_or_pause.length
    : 0;
  const natalCountParts = [
    emphasizeCount > 0
      ? t("page.protocols.natalCountEmphasize", { n: emphasizeCount })
      : null,
    increaseCount > 0
      ? t("page.protocols.natalCountIncrease", { n: increaseCount })
      : null,
    easeCount > 0 ? t("page.protocols.natalCountEase", { n: easeCount }) : null,
  ].filter((part): part is string => Boolean(part));
  const natalCountCaption = natalCountParts.length > 0 ? natalCountParts.join(" · ") : null;
  return (
    <div
      id="natal-baseline-card"
      className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-growth bg-growth-soft shadow-soft"
      data-testid="natal-baseline-card"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="flex min-w-0 items-center gap-2">
          <ChevronRight
            data-disclosure-chevron
            data-open={open ? "true" : "false"}
            className="h-4 w-4 shrink-0 text-fg-secondary"
            aria-hidden
          />
          <span className="min-w-0">
            <span className="type-chip uppercase tracking-wide text-growth-ink">
              {t("page.protocols.startingProtocol")}
            </span>
            <span className="block text-lg font-semibold text-growth-ink">{t("page.protocols.natalBaseline")}</span>
            <span className="block type-caption text-fg-secondary">{baselineLabel}</span>
            {natalCountCaption ? (
              <span className="block type-caption text-fg-muted">{natalCountCaption}</span>
            ) : null}
          </span>
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-growth/30 px-4 pb-4 pt-3 disclosure-panel">
          {baseline ? (
            <>
              <h3 className="text-base font-semibold text-growth-ink">
                {baselineLabel}
              </h3>
              <p className="type-body text-fg-secondary">{String(baseline.description || "")}</p>
              <div className="grid gap-3 md:grid-cols-3">
                <BaselineColumn
                  title={t("protocols.emphasize")}
                  tone="growth"
                  items={(baseline.emphasize as StackItem[]) || []}
                />
                <BaselineColumn
                  title={t("protocols.increase")}
                  tone="recovery"
                  items={(baseline.increase as StackItem[]) || []}
                />
                <BaselineColumn
                  title={t("protocols.decreaseOrPause")}
                  tone="energy"
                  items={(baseline.decrease_or_pause as StackItem[]) || []}
                />
              </div>
            </>
          ) : (
            <p className="text-sm text-fg-muted">{t("protocols.noNatalBaseline")}</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Inventory ─────────────────────────────────────────────────────────── */

function InventoryPanel({
  inventory,
  inventoryLoading,
  natalBindingLoading,
  invName,
  setInvName,
  adding,
  removingId,
  invFeedback,
  focusInvId,
  patchingUsualId,
  user,
  addInv,
  removeInv,
  patchUsual,
  addInputRef,
  planSlotFor,
}: {
  inventory: InvItem[];
  inventoryLoading: boolean;
  natalBindingLoading: boolean;
  invName: string;
  setInvName: (v: string) => void;
  adding: boolean;
  removingId: number | null;
  invFeedback: string | null;
  focusInvId: number | null;
  patchingUsualId: number | null;
  user: boolean;
  addInv: (name?: string) => Promise<unknown>;
  removeInv: (item: InvItem) => Promise<void>;
  patchUsual: (
    item: InvItem,
    next: {
      is_usual?: boolean;
      usual_when?: UsualWhenSlot | "";
      usual_days?: WeekdayToken[] | null;
    },
  ) => Promise<void>;
  addInputRef: Ref<HTMLInputElement>;
  planSlotFor: (name: string) => "morning" | "midday" | "evening" | null;
}) {
  const { t } = useI18n();
  return (
    <div data-testid="shelf-editor">
          <p className="mb-3 text-xs text-fg-muted">
            {t("protocols.shelfHelp")}
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            <input
              ref={addInputRef}
              data-testid="shelf-add-input"
              className="min-h-11 min-w-[12rem] flex-1 rounded-lg border border-border bg-sunken px-3 py-2 text-base sm:text-sm"
              placeholder={t("protocols.addSupplementPlaceholder")}
              value={invName}
              disabled={!user || adding || inventoryLoading || natalBindingLoading}
              onChange={(e) => setInvName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addInv();
                }
              }}
            />
            <button
              type="button"
              disabled={!user || adding || inventoryLoading || natalBindingLoading || !invName.trim()}
              onClick={() => void addInv()}
              className="min-h-11 rounded-xl border border-border px-3 py-2 text-sm hover:border-growth disabled:opacity-50"
            >
              {adding ? t("protocols.adding") : t("protocols.addToShelf")}
            </button>
          </div>
          {invFeedback && (
            <p className="mb-2 text-xs text-growth" role="status">
              {invFeedback}
            </p>
          )}
          {!inventoryLoading && !natalBindingLoading && inventory.length === 0 && (
            <div className="mb-3">
              <p className="mb-2 text-sm text-fg-muted">{t("protocols.shelfEmptyStarters")}</p>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_SUPPLEMENTS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    disabled={!user || adding}
                    data-testid={`starter-${name.toLowerCase().replace(/\s+/g, "-")}`}
                    onClick={() => void addInv(name)}
                    className="min-h-11 rounded-full border border-growth/40 bg-growth-soft px-3 py-2 text-xs text-growth hover:border-growth disabled:opacity-50"
                  >
                    + {name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {inventoryLoading || natalBindingLoading ? (
            <p className="text-sm text-fg-muted">{t("protocols.loadingShelf")}</p>
          ) : inventory.length === 0 ? null : (
            <ul className="space-y-2" data-testid="shelf-usual-list">
              {inventory.map((it) => {
                const usual = Boolean(it.is_usual);
                const busy = patchingUsualId === it.id || removingId === it.id || adding;
                const planSlot = usual ? planSlotFor(it.name) : null;
                const usualWhen =
                  it.usual_when === "morning" ||
                  it.usual_when === "midday" ||
                  it.usual_when === "evening"
                    ? it.usual_when
                    : null;
                const showPlanNote = Boolean(usual && usualWhen && planSlot && planSlot !== usualWhen);
                return (
                  <li
                    key={it.id}
                    className={`rounded-xl border bg-sunken px-3 py-2 text-sm text-fg ${
                      focusInvId === it.id
                        ? "border-growth ring-2 ring-growth/40"
                        : "border-border"
                    }`}
                    data-testid={`shelf-item-${it.id}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 font-medium">{it.name}</span>
                      <button
                        type="button"
                        aria-pressed={usual}
                        disabled={busy}
                        data-testid={`usual-toggle-${it.id}`}
                        onClick={() =>
                          void patchUsual(it, {
                            is_usual: !usual,
                            usual_when: !usual ? undefined : "",
                            usual_days: !usual ? undefined : [],
                          })
                        }
                        className={`min-h-11 rounded-full border px-2.5 py-1 text-xs ${
                          usual
                            ? "border-growth bg-growth-soft text-growth-ink"
                            : "border-border text-fg-secondary"
                        } disabled:opacity-50`}
                      >
                        {usual ? t("usual.markUsual") : t("usual.notUsual")}
                      </button>
                      <button
                        type="button"
                        aria-label={t("protocols.removeItem", { name: it.name })}
                        disabled={busy}
                        onClick={() => void removeInv(it)}
                        className="inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full text-fg-muted hover:bg-elevated hover:text-danger disabled:opacity-50"
                      >
                        {removingId === it.id ? "…" : "×"}
                      </button>
                    </div>
                    {usual ? (
                      <div className="mt-2 flex flex-wrap gap-1.5" data-testid={`usual-when-${it.id}`}>
                        {(["morning", "midday", "evening"] as const).map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            disabled={busy}
                            aria-pressed={it.usual_when === slot}
                            onClick={() =>
                              void patchUsual(it, {
                                usual_when: it.usual_when === slot ? "" : slot,
                              })
                            }
                            className={`min-h-11 rounded-full border px-2 py-0.5 type-caption ${
                              it.usual_when === slot
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-border text-fg-secondary"
                            } disabled:opacity-50`}
                          >
                            {slot === "morning"
                              ? t("usual.when.morning")
                              : slot === "midday"
                                ? t("usual.when.midday")
                                : t("usual.when.evening")}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {usual ? (
                      <div className="mt-2" data-testid={`usual-days-${it.id}`}>
                        <p className="type-caption text-fg-secondary">{t("usual.days.label")}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            data-testid={`usual-day-every-${it.id}`}
                            aria-pressed={!customUsualDays(it)}
                            onClick={() => {
                              if (customUsualDays(it)) void patchUsual(it, { usual_days: [] });
                            }}
                            className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 type-caption ${
                              !customUsualDays(it)
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-border text-fg-secondary"
                            } disabled:opacity-50`}
                          >
                            {t("usual.days.every")}
                          </button>
                          {WEEKDAY_TOKENS.map((token) => {
                            const custom = customUsualDays(it);
                            const on = Boolean(custom?.includes(token));
                            return (
                              <button
                                key={token}
                                type="button"
                                disabled={busy}
                                data-testid={`usual-day-${token}-${it.id}`}
                                aria-pressed={on}
                                onClick={() =>
                                  void patchUsual(it, {
                                    usual_days: toggleUsualDay(it.usual_days, token) ?? [],
                                  })
                                }
                                className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 type-caption ${
                                  on
                                    ? "border-growth bg-growth-soft text-growth-ink"
                                    : "border-border text-fg-secondary"
                                } disabled:opacity-50`}
                              >
                                {t(SHORT_DAY_KEY[token])}
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-1 type-caption text-fg-muted" data-testid={`usual-days-hint-${it.id}`}>
                          {t("usual.days.hint")}
                        </p>
                      </div>
                    ) : null}
                    {showPlanNote && usualWhen && planSlot ? (
                      <p
                        className="mt-2 type-caption text-fg-muted"
                        data-testid={`shelf-usual-plan-note-${it.id}`}
                      >
                        {t("protocols.usualTimeDiffers", {
                          when: t(usualWhenLabelKey(usualWhen)),
                          slot: t(usualWhenLabelKey(planSlot)).toLocaleLowerCase(),
                        })}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
    </div>
  );
}

/* ─── Locked preview ────────────────────────────────────────────────────── */

function LockedPaywallMock() {
  const { t } = useI18n();
  return (
    <div className="space-y-4" aria-hidden>
      <div className="rounded-2xl border border-energy/40 bg-energy/10 p-4">
        <p className="text-sm font-semibold text-energy-ink">{t("protocols.weatherEnergySpace")}</p>
        <div className="mt-2 h-8 rounded-lg bg-elevated/60" />
      </div>
      <div className="rounded-2xl border border-growth/40 bg-growth-soft p-5">
        <p className="text-lg font-semibold text-growth-ink">Today&apos;s Move</p>
        <p className="mt-2 type-body text-fg-secondary">{t("protocols.checklistSlots")}</p>
        <div className="mt-3 space-y-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-10 rounded-xl border border-border bg-elevated/80" />
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-border bg-elevated p-5">
        <p className="text-lg font-semibold text-energy-ink">{t("page.protocols.thisWeek")}</p>
        <p className="mt-2 type-body text-fg-secondary">{t("protocols.sunEarthTheme")}</p>
      </div>
    </div>
  );
}

function BaselineColumn({
  title,
  items,
  tone,
}: {
  title: string;
  items: StackItem[];
  tone: "growth" | "recovery" | "energy";
}) {
  const { t } = useI18n();
  const border =
    tone === "growth"
      ? "border-growth/40"
      : tone === "recovery"
        ? "border-recovery/50"
        : "border-energy/40";
  return (
    <div className={`rounded-xl border ${border} bg-sunken/70 p-3`}>
      <h3 className="mb-2 text-sm font-semibold text-fg">{title}</h3>
      {items.length === 0 && <p className="text-xs text-fg-muted">{t("protocols.noneForSlice")}</p>}
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={`${it.name}-${it.center}`} className="rounded-lg bg-elevated px-3 py-2 text-sm">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="min-w-0 font-medium text-fg">{it.name}</span>
              {it.in_inventory && (
                <span className="shrink-0 whitespace-nowrap type-caption font-medium tracking-wide text-growth">
                  {t("protocols.fromKit")}
                </span>
              )}
            </div>
            {it.center && (
              <div className="mt-0.5 text-xs tracking-wide text-fg-muted">
                {it.center === "Type"
                  ? t("protocols.typeCenter", { status: it.center_status ?? "" })
                  : `${displayCenter(it.center)} · ${it.center_status}`}
              </div>
            )}
            <div className="text-xs text-fg-muted">{it.note}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
