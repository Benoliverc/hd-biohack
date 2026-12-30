"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BiohackingEntitlementGate } from "@/components/BiohackingEntitlementGate";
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
  type SavedChartRow,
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
import { pruneDatedStorageKeys } from "@/lib/pruneDatedStorage";
import { formatResetsIn, noveltyDayKey, prevNoveltyDayKey } from "@/lib/timezone";
import { youChipLabel } from "@/lib/youChipLabel";
import { authorityShortLabel } from "@/lib/chartBodygraphInteractive";
import {
  type CompletionKind,
  type DayCompletions,
  type WeekCompletedRow,
  isTodayMoveDone,
  dayKeyInZone,
  clearStaleTimedLeads,
  doneMapForProtocolRows,
  clearPendingCompletion,
  enqueuePendingCompletion,
  formatWeekDayLabel,
  loadDayCompletions,
  loadWeekCompleted,
  mergeServerCompletions,
  pendingItemIdsForDay,
  timedLeadCountsAsDone,
  resolveProtocolsTz,
  saveDayCompletions,
  setCompletionNote,
  toggleCompletion,
  weekDayKeysInZone,
  weekRangeLabelPart,
} from "@/lib/protocolCompletions";
import {
  ProtocolsCupboardTab,
  ProtocolsDesignTab,
  ProtocolsRhythmTab,
  type WhatsNew,
  type CheckItem,
} from "@/components/protocols";
import "@/components/protocols/protocols-blueprint.css";
import type { WeekdayToken } from "@/components/protocols/shelfDay";
import {
  extractActiveChannelKeys,
  fallbackGuardrails,
  formatProtocolNoteKey,
  loadDialLevel,
  normalizeCenterList,
  pickTop3FocusAreas,
  resolveDialGuidance,
  saveDialLevel,
  type BlueprintCenterKey,
  type EnergyDialLevel,
  type ProtocolsTab,
} from "@/lib/protocolsBlueprint";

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
  pruneDatedStorageKeys("hd-biohack:protocol-leads:v1:", 45);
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
  // Confirmations always name the shelf item that changed, never another shelf row.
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
  const [activeTab, setActiveTab] = useState<ProtocolsTab>("rhythm");
  const [cupView, setCupView] = useState<"schedule" | "manage">("schedule");
  const cupDefaultApplied = useRef(false);
  const [dialLevel, setDialLevel] = useState<EnergyDialLevel>(1);
  const [chartRow, setChartRow] = useState<SavedChartRow | null>(null);
  const [designSelected, setDesignSelected] = useState<BlueprintCenterKey | null>(null);
  const [designFlipped, setDesignFlipped] = useState(false);
  const [usualConfirmOpen, setUsualConfirmOpen] = useState(false);
  const [usualDraft, setUsualDraft] = useState<Record<number, boolean>>({});
  const [usualSaving, setUsualSaving] = useState(false);
  const [patchingUsualId, setPatchingUsualId] = useState<number | null>(null);
  const [completions, setCompletions] = useState<DayCompletions>({});
  const [weekRows, setWeekRows] = useState<WeekCompletedRow[]>([]);
  const [completeFlash, setCompleteFlash] = useState(false);
  const stackKeyRef = useRef<string | null>(null);
  const shelfAddInputRef = useRef<HTMLInputElement | null>(null);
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
      setCupView("manage");
      return;
    }
    setInventoryLoading(true);
    (async () => {
      try {
        const list = await api.inventory(activeUserId);
        if (!cancelled) {
          setInventory(list);
          const deep = shelfDeepLinkRequested();
          setCupView(!deep && list.length > 0 ? "schedule" : "manage");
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

  // Quietly read cached self SavedChartRow for exact V2 Body Blueprint centers/channels.
  useEffect(() => {
    if (activeUserId == null || activeChartId == null || !biohackingUnlocked) {
      setChartRow(null);
      return;
    }
    let cancelled = false;
    api
      .charts(activeUserId)
      .then((rows) => {
        if (cancelled) return;
        const match = rows.find((r) => r.id === activeChartId) ?? null;
        setChartRow(match);
      })
      .catch(() => {
        if (!cancelled) setChartRow(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeUserId, activeChartId, biohackingUnlocked]);

  // Hydrate persisted daily Energy Dial stop.
  useEffect(() => {
    if (activeUserId == null || activeChartId == null) {
      setDialLevel(1);
      return;
    }
    setDialLevel(loadDialLevel(activeUserId, activeChartId, dayKey));
  }, [activeUserId, activeChartId, dayKey]);

  useEffect(() => {
    cupDefaultApplied.current = false;
  }, [user?.id]);

  useEffect(() => {
    if (inventoryLoading) return;
    const deep = shelfDeepLinkRequested();
    const stackDeep = stackDeepLinkRequested();
    if (!cupDefaultApplied.current) {
      cupDefaultApplied.current = true;
      if (deep && !stackDeep) {
        setActiveTab("cupboard");
        setCupView("manage");
      } else if (stackDeep) {
        setActiveTab("rhythm");
      }
    } else if (deep && !stackDeep) {
      setActiveTab("cupboard");
      setCupView("manage");
    }
  }, [inventoryLoading]);

  useEffect(() => {
    const onHash = () => {
      if (!shelfDeepLinkRequested()) return;
      setActiveTab("cupboard");
      setCupView("manage");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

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
      const payload = {
        chart_id: youChart.id,
        day: dayKey,
        item_id: itemId,
        kind: item.kind,
        label: item.label,
        done: item.done,
        note: item.done ? item.note ?? null : null,
      };
      void api
        .putProtocolCompletion(user.id, payload)
        .then(() => {
          clearPendingCompletion(user.id, youChart.id, dayKey, itemId);
        })
        .catch(() => {
          enqueuePendingCompletion({
            userId: user.id,
            chartId: youChart.id,
            day: dayKey,
            itemId,
            payload,
          });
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
        const merged = mergeServerCompletions(
          completionsRef.current,
          todayRows,
          pendingItemIdsForDay(activeUserId, activeChartId, dayKey)
        );
        completionsRef.current = merged;
        setCompletions(merged);
        saveDayCompletions(activeUserId, activeChartId, dayKey, merged);

        for (const [d, rows] of Array.from(byDay.entries())) {
          if (d === dayKey) continue;
          const base = loadDayCompletions(activeUserId, activeChartId, d);
          const m = mergeServerCompletions(base, rows, pendingItemIdsForDay(activeUserId, activeChartId, d));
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
      const next = setCompletionNote(completionsRef.current, id, note);
      completionsRef.current = next;
      setCompletions(next);
      saveDayCompletions(user.id, youChart.id, dayKey, next);
      const item = next[id];
      if (item) syncCompletionToServer(id, item);
      refreshWeek();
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
          force: Boolean(opts?.rebuild),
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
    const prevInventory = inventory;
    const prevProtocol = protocol;
    const prevIndication = indication;
    setInventory((list) => list.filter((row) => row.id !== item.id));
    setProtocol((prev) => dropShelfItemFromPlan(prev, item.name));
    setIndication((prev) => dropShelfItemFromIndication(prev, item.name));
    const before = snapTimedLeads(prevProtocol);
    try {
      await api.removeInventory(user.id, item.id);
      await refreshInventory();
      if (focusInvId === item.id) setFocusInvId(null);
      if (prevProtocol) {
        const next = await loadProtocol({ rebuild: true });
        if (next) {
          setKitStatus(announceKitChange(before, snapTimedLeads(next), "remove", item.name, t));
        }
      } else {
        setKitStatus(t("protocols.removedPlanRefreshed", { name: item.name }));
      }
    } catch (e) {
      setInventory(prevInventory);
      setProtocol(prevProtocol);
      setIndication(prevIndication);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRemovingId(null);
    }
  };

  const daily = (protocol?.daily_plan as Record<string, unknown>) || null;
  const weekly = (protocol?.weekly_plan as Record<string, unknown>) || null;
  const baseline = (protocol?.natal_baseline as Record<string, unknown>) || null;

  const asOfLabel = formatResetsIn(new Date(), user?.preferred_timezone, t);
  const resolvingYou = natalBindingLoading || !youReady;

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
    const localizedName = localizeProtocolText(locale, kit.name);
    return {
      id: kit.item_id || `today-kit:${kit.kit_supplement_id || kit.name}`,
      label: kit.dose ? `${localizedName} · ${kit.dose}` : localizedName,
      why: kit.why ? localizeProtocolText(locale, kit.why) : undefined,
      slot,
      kind: "kit" as const,
    };
  }, [indication, locale]);

  useEffect(() => {
    if (!stackDeepLinkRequested()) return;
    if (!protocol) return;
    setActiveTab("rhythm");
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
      setActiveTab("rhythm");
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

  const doneMap = useMemo(
    () => doneMapForProtocolRows(completions, checkItems),
    [completions, checkItems],
  );
  const doneCount = checkItems.filter((it) => doneMap[it.id]).length;
  const moveComplete = checkItems.length > 0 && doneCount === checkItems.length;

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
      const prev = completionsRef.current;
      const wasComplete =
        checkItems.length > 0 &&
        checkItems.every((c) => timedLeadCountsAsDone(prev[c.id], c.label, c.altLabels));
      const next = toggleCompletion(prev, it.id, { label: it.label, kind: it.kind });
      completionsRef.current = next;
      setCompletions(next);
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
      refreshWeek();
    },
    [user, youChart, dayKey, checkItems, refreshWeek, syncCompletionToServer]
  );

  const definedCenters = useMemo(() => {
    const fromChart = normalizeCenterList(
      (chartRow?.chart as { defined_centers?: unknown } | undefined)?.defined_centers,
    );
    if (fromChart.length > 0) return fromChart;
    return normalizeCenterList(baseline?.defined_centers);
  }, [chartRow, baseline]);

  const activeChannelKeys = useMemo(
    () => extractActiveChannelKeys((chartRow?.chart as { channels?: unknown } | undefined)?.channels),
    [chartRow],
  );

  const hdType = chartRow?.type || (typeof baseline?.type === "string" ? baseline.type : null);
  const authority = chartRow?.authority || null;

  const { top3, additional } = useMemo(
    () => pickTop3FocusAreas({ definedCenters, hdType, authority, locale }),
    [definedCenters, hdType, authority, locale],
  );

  const effectiveDesignSelected: BlueprintCenterKey =
    designSelected ?? top3[0]?.key ?? "Root";

  const dialGuidance = useMemo(
    () => resolveDialGuidance({ level: dialLevel, definedCenters, hdType, authority, locale }),
    [dialLevel, definedCenters, hdType, authority, locale],
  );

  const guardrails = useMemo(() => {
    const rawDo = Array.isArray(daily?.do)
      ? (daily.do as unknown[])
          .map((x) => localizeProtocolText(locale, String(x || "")))
          .filter(Boolean)
          .slice(0, 3)
      : [];
    const rawDont = Array.isArray(daily?.dont)
      ? (daily.dont as unknown[])
          .map((x) => localizeProtocolText(locale, String(x || "")))
          .filter(Boolean)
          .slice(0, 3)
      : [];
    if (rawDo.length > 0 || rawDont.length > 0) {
      return { doList: rawDo, dontList: rawDont };
    }
    return fallbackGuardrails(definedCenters, hdType, locale);
  }, [daily, definedCenters, hdType, locale]);

  const kitFact = (protocol?.kit_fact || daily?.kit_fact || null) as KitFact | null;

  const handleDialChange = useCallback(
    (next: EnergyDialLevel) => {
      setDialLevel(next);
      if (activeUserId != null && activeChartId != null) {
        saveDialLevel(activeUserId, activeChartId, dayKey, next);
      }
    },
    [activeUserId, activeChartId, dayKey],
  );

  const handleJumpToCenter = useCallback((center: BlueprintCenterKey) => {
    setDesignSelected(center);
    setDesignFlipped(true);
    setActiveTab("design");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleToggleCupboardByName = (name: string) => {
    const existing = inventory.find(
      (it) => it.name.trim().toLowerCase() === name.trim().toLowerCase(),
    );
    if (existing) void removeInv(existing);
    else void addInv(name);
  };

  const unlockedBody = (
    <div className="proto-root">
      {kitStatus && (
        <div
          className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-growth bg-growth-soft px-3 py-2.5 text-sm text-growth-ink"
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
          className="rounded-2xl border border-dashed border-border bg-elevated px-5 py-8 text-center"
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

      {(protocol || (youChart && !loading)) && !resolvingYou ? (
        <>
          <div
            className="proto-tabs"
            role="group"
            aria-label={t("protocols.v2.tabsAria")}
          >
            {(
              [
                { id: "rhythm" as const, label: t("protocols.v2.tabRhythm") },
                { id: "design" as const, label: t("protocols.v2.tabDesign") },
                { id: "cupboard" as const, label: t("protocols.v2.tabCupboard") },
              ]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`protocols-tab-${tab.id}`}
                  className={`proto-tab${active ? " is-active" : ""}`}
                  onClick={() => {
                    void triggerHaptic("light");
                    setActiveTab(tab.id);
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "rhythm" && protocol && daily ? (
            <ProtocolsRhythmTab
              checkItems={checkItems}
              todayKitPick={todayKitPick}
              highlightTodayKitPick={highlightTodayKitPick}
              baselineCheckItems={baselineCheckItems}
              completions={completions}
              doneMap={doneMap}
              onToggle={onToggleItem}
              onNote={saveNote}
              dialLevel={dialLevel}
              onDialChange={handleDialChange}
              dialGuidance={dialGuidance}
              definedCenters={definedCenters}
              authority={authority}
              doList={guardrails.doList}
              dontList={guardrails.dontList}
              onJumpToCenter={handleJumpToCenter}
              todayMoveLogged={isTodayMoveDone(completions, indication?.move_item_id)}
              weekCardSlot={
                weekly ? (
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
                ) : null
              }
            />
          ) : null}

          {activeTab === "design" ? (
            <ProtocolsDesignTab
              hdType={hdType}
              authority={authority}
              definedCenters={definedCenters}
              activeChannelKeys={activeChannelKeys}
              top3={top3}
              additional={additional}
              selectedCenter={effectiveDesignSelected}
              flipped={designFlipped}
              onSelectAndFlip={(center) => {
                setDesignSelected(center);
                setDesignFlipped(true);
              }}
              onFlipBack={() => setDesignFlipped(false)}
              onSwitchCenter={(center) => setDesignSelected(center)}
              inventory={inventory}
              adding={adding}
              removingId={removingId}
              onToggleCupboard={handleToggleCupboardByName}
              baselineByCenter={baseline?.by_center}
            />
          ) : null}

          {activeTab === "cupboard" ? (
            <ProtocolsCupboardTab
              inventory={inventory}
              inventoryLoading={inventoryLoading}
              resolvingYou={resolvingYou}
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
              kitFact={kitFact}
              cupView={cupView}
              setCupView={setCupView}
              usualConfirmOpen={usualConfirmOpen}
              usualDraft={usualDraft}
              setUsualDraft={setUsualDraft}
              usualSaving={usualSaving}
              saveUsualConfirm={saveUsualConfirm}
              dismissUsualConfirm={dismissUsualConfirm}
            />
          ) : null}

          <p className="text-center text-xs text-fg-muted">
            {t("page.protocols.disclaimer")}
          </p>
        </>
      ) : null}
    </div>
  );

  return (
    <div className="-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5">
      <ProtocolsHeader
        youChart={youChart}
        resolvingYou={resolvingYou}
        biohackingUnlocked={biohackingUnlocked}
        asOfLabel={asOfLabel}
        hdType={hdType}
        authority={authority}
        moveComplete={moveComplete}
        completeFlash={completeFlash}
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
  hdType,
  authority,
  moveComplete,
  completeFlash,
}: {
  youChart: NatalChartSummary | null;
  resolvingYou: boolean;
  biohackingUnlocked: boolean;
  asOfLabel: string | null;
  hdType?: string | null;
  authority?: string | null;
  moveComplete?: boolean;
  completeFlash?: boolean;
}) {
  const { t, locale } = useI18n();
  const chipIdentity = [hdType, authority ? authorityShortLabel(authority, locale) : ""]
    .filter(Boolean)
    .join(" · ");
  return (
    <header data-testid="protocols-compact-bar">
      <h1 className="sr-only">{t("page.protocols.h1")}</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex min-w-0 items-center gap-2">
          {resolvingYou ? (
            <div
              className="inline-flex h-8 w-28 animate-pulse items-center rounded-full border border-border bg-sunken"
              aria-hidden
            />
          ) : youChart ? (
            <span
              className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-semibold text-growth-ink"
              title={t("page.protocols.alwaysUsesChart")}
              data-testid="protocols-you-chip"
            >
              <span className="proto-dot" aria-hidden />
              <span className="truncate">
                {youChipLabel(youChart, t("chart.people.youLabel"))}
                {chipIdentity ? ` · ${chipIdentity}` : ""}
              </span>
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
        <div className="flex shrink-0 items-center gap-2">
          {moveComplete ? (
            <span
              className={`proto-settled-pill${completeFlash ? " animate-pulse" : ""}`}
              data-testid="protocol-move-complete"
              role="status"
            >
              ✓ {t("protocols.v2.settled")}
            </span>
          ) : null}
          {asOfLabel ? (
            <p
              className={`type-caption text-fg-secondary${moveComplete ? " hidden sm:block" : ""}`}
              data-testid="protocols-resets-in"
            >
              {asOfLabel}
            </p>
          ) : null}
        </div>
      </div>
      {!biohackingUnlocked && (
        <p className="mt-1.5 text-xs text-fg-secondary">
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
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});
  const shownRows = weekRows.filter(
    (r) => !isEveningCloseCompletion({ itemId: r.id, kind: r.kind }),
  );
  const rowDisplay = (r: WeekCompletedRow) => {
    const evening = isEveningCloseCompletion({ itemId: r.id, kind: r.kind });
    const display = evening ? eveningCloseDisplay(r.label) : null;
    return {
      title: display ? t(display.titleKey) : localizeProtocolText(locale, r.label),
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
  const recentGroupedDays = [...groupedDays].reverse();
  const cleanWeekLabel = weekLabel
    .replace(/\s*·\s*[A-Za-z_]+\/[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)?\s*$/, "")
    .trim();
  const dayLetters =
    locale === "nl"
      ? ["M", "D", "W", "D", "V", "Z", "Z"]
      : ["M", "T", "W", "T", "F", "S", "S"];
  const activeDaysCount = weekKeys.filter(
    (day) => (rowsByDay.get(day)?.length ?? 0) > 0,
  ).length;

  return (
    <details
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      className="disclosure group proto-card px-4 py-3"
      data-testid="week-plan"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-start gap-2 marker:content-none [&::-webkit-details-marker]:hidden">
        <ChevronRight
          data-disclosure-chevron
          className="mt-1 h-4 w-4 shrink-0 text-fg-secondary transition-transform"
          aria-hidden
        />
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">
              {t("page.protocols.thisWeek")}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {!open ? (
                <span className="proto-role-pill">
                  {t("protocols.v2.weekDaysPill", { done: activeDaysCount })}
                </span>
              ) : null}
              {shownRows.length > 0 ? (
                <span className="shrink-0 text-xs font-normal text-fg-muted" data-testid="week-line-count">
                  {t("page.protocols.checkedShort", { n: shownRows.length })}
                </span>
              ) : null}
            </span>
          </span>
          <span className="proto-week-dots" data-testid="week-day-dots" aria-hidden="true">
            {weekKeys.map((day, idx) => {
              const hasActivity = (rowsByDay.get(day)?.length ?? 0) > 0;
              return (
                <span
                  key={day}
                  className={`proto-week-dot${hasActivity ? " is-done" : ""}`}
                >
                  {dayLetters[idx] ?? ""}
                </span>
              );
            })}
          </span>
        </span>
      </summary>
      <div className="mt-3 space-y-3 border-t border-border pt-3">
        {(theme || skyNote) ? (
          <div className="space-y-1.5">
            {theme ? (
              <p className="text-xs leading-relaxed text-fg-secondary" data-testid="week-theme">
                {localizeProtocolText(locale, theme)}
              </p>
            ) : null}
            {skyNote ? (
              <details className="disclosure group" data-testid="week-sky-note">
                <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg marker:content-none [&::-webkit-details-marker]:hidden">
                  <span aria-hidden data-disclosure-chevron className="inline-block">▸</span>
                  <span>{t("page.protocols.skyNoteThisWeek")}</span>
                </summary>
                <p className="mt-1.5 text-[13px] leading-relaxed text-fg-secondary">
                  {localizeProtocolText(locale, skyNote)}
                </p>
              </details>
            ) : null}
          </div>
        ) : null}

        <div
          className={(theme || skyNote) ? "border-t border-border pt-3" : ""}
          data-testid="week-completed"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
            <span className="proto-kicker is-growth">
              {t("page.protocols.completedThisWeek")}
            </span>
            <span className="text-xs text-fg-muted" data-testid="week-completed-count">
              {shownRows.length > 0
                ? t("page.protocols.completedCount", { n: shownRows.length, weekLabel: cleanWeekLabel })
                : t("page.protocols.completedNoneClosed", { weekLabel: cleanWeekLabel })}
            </span>
          </div>
          {shownRows.length === 0 ? (
            <p className="text-sm text-fg-secondary" data-testid="week-completed-empty">
              {t("page.protocols.completedEmpty")}
            </p>
          ) : (
            <ul className="divide-y divide-border" data-testid="week-completed-list">
              {recentGroupedDays.map(({ day, rows }, idx) => {
                const isDayOpen = day in openDays ? Boolean(openDays[day]) : idx === 0;
                return (
                  <li key={day} className="proto-week-day-row">
                    <button
                      type="button"
                      aria-expanded={isDayOpen}
                      className="proto-week-day-trigger"
                      onClick={() => {
                        void triggerHaptic("light");
                        setOpenDays((prev) => ({ ...prev, [day]: !isDayOpen }));
                      }}
                    >
                      <span className="text-xs font-semibold text-fg">
                        {formatWeekDayLabel(day, locale)}
                      </span>
                      <span className="flex items-center gap-2 text-xs text-fg-muted">
                        <span>{t("page.protocols.checkedShort", { n: rows.length })}</span>
                        <ChevronRight
                          className={`h-3.5 w-3.5 transition-transform duration-150 ${
                            isDayOpen ? "rotate-90" : ""
                          }`}
                          aria-hidden
                        />
                      </span>
                    </button>
                    {isDayOpen ? (
                      <ul className="space-y-2 pb-3 pt-1">
                        {rows.map((r) => {
                          const { title, answer } = rowDisplay(r);
                          const noteKey = r.note ? formatProtocolNoteKey(r.note) : null;
                          const notePillClass =
                            r.note === "good"
                              ? "border-growth bg-growth-soft text-growth-ink"
                              : r.note === "too_much"
                                ? "border-energy bg-energy-soft text-energy-ink"
                                : "border-border bg-sunken text-fg-secondary";
                          return (
                            <li
                              key={`${r.day}:${r.id}`}
                              className="flex items-start gap-2.5 text-[13px] leading-snug"
                            >
                              <span
                                className={`proto-dot mt-1.5${r.kind === "baseline" ? " is-empty" : ""}`}
                                aria-hidden
                              />
                              <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className={r.kind === "baseline" ? "text-fg-secondary" : "text-fg"}>
                                  {title}
                                </span>
                                {answer ? (
                                  <span className="text-fg-secondary">{answer}</span>
                                ) : null}
                                {r.kind === "baseline" ? (
                                  <span className="rounded-full bg-sunken px-2 py-0.5 text-xs text-fg-muted">
                                    {t("protocols.week.pillBaseline")}
                                  </span>
                                ) : null}
                                {(r.kind === "kit" || r.id.startsWith("today-kit:")) ? (
                                  <span className="rounded-full bg-sunken px-2 py-0.5 text-xs text-fg-muted">
                                    {t("protocols.week.pillKit")}
                                  </span>
                                ) : null}
                                {r.reflection ? (
                                  <span
                                    data-testid="week-completed-reflection"
                                    className={`rounded-full border px-2 py-0.5 text-xs ${
                                      r.reflection === "aligned"
                                        ? "border-growth bg-growth-soft text-growth-ink"
                                        : "border-energy bg-energy-soft text-energy-ink"
                                    }`}
                                  >
                                    {t(reflectionLabelKey(r.reflection))}
                                  </span>
                                ) : null}
                                {r.note ? (
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${notePillClass}`}
                                  >
                                    {noteKey ? t(noteKey) : r.note}
                                  </span>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          {(moveRows.length > 0 || baselineRows.length > 0) ? (
            <p className="mt-2.5 text-xs text-fg-muted">
              {t("protocols.week.syncSummary", {
                moves: moveRows.length,
                baseline: baselineRows.length,
              })}
            </p>
          ) : null}
        </div>

        {open && userId && chartId ? (
          <div className="border-t border-border pt-3">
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
    </details>
  );
}

/* ─── Locked preview ────────────────────────────────────────────────────── */

function LockedPaywallMock() {
  const { t } = useI18n();
  return (
    <div className="space-y-4" aria-hidden>
      <div className="rounded-2xl border border-energy bg-energy-soft p-4">
        <p className="text-sm font-semibold text-energy-ink">{t("protocols.weatherEnergySpace")}</p>
        <div className="mt-2 h-8 rounded-lg bg-elevated" />
      </div>
      <div className="rounded-2xl border border-growth bg-growth-soft p-5">
        <p className="text-lg font-semibold text-growth-ink">{t("protocols.week.todaysMove")}</p>
        <p className="mt-2 type-body text-fg-secondary">{t("protocols.checklistSlots")}</p>
        <div className="mt-3 space-y-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-10 rounded-xl border border-border bg-elevated" />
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
