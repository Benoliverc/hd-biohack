"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Bell, Check } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import {
  api,
  type BridgedChannel,
  type TodayIndicationPayload,
} from "@/lib/api";
import { contextualHdFact, hdFactByKey } from "@/lib/hdFactOfTheDay";
import { dailyNoteMetaForKey } from "@/lib/hdFactPlain";
import { STARTER_SUPPLEMENTS, starterSlug } from "@/components/protocols/constants";
import {
  readKitSetupDismissed,
  writeKitSetupDismissed,
} from "@/lib/kitSetupDismiss";
import {
  enableMorningReminder,
  morningReminderShowsDenied,
  morningReminderToggleOn,
  readMorningReminderUi,
  type MorningReminderPermission,
} from "@/lib/morningReminder";
import {
  readMorningReminderNudgeDismissed,
  shouldShowMorningReminderNudge,
  writeMorningReminderNudgeDismissed,
} from "@/lib/morningReminderNudge";
import { triggerHaptic } from "@/lib/haptics";
import {
  baselineDayKeyInZone,
  clearPendingCompletion,
  DEFAULT_PROTOCOLS_TZ,
  enqueuePendingCompletion,
  loadDayCompletions,
  mergeServerCompletions,
  pendingItemIdsForDay,
  rollingDayKeysEndingAt,
  saveDayCompletions,
  setCompletionNote,
  setCompletionReflection,
  showUpStartDayFromCreatedAt,
  toggleCompletion,
  type DayCompletions,
  type MoveContextSnapshot,
  type MoveReflection,
} from "@/lib/protocolCompletions";
import {
  buildRecallLine,
} from "@/lib/moveReflection";
import { displayCenter, displayChannelName, displayStrategy, displayType } from "@/lib/hdCore";
import { localizeProtocolText } from "@/lib/protocolNl";
import {
  localizeEnergyLabel,
  localizeSpaceLabel,
  useI18n,
  type MessageKey,
} from "@/lib/i18n";
import { moonMoveCopy } from "@/lib/todayMoonMoveCopy";
import { moonMoveTypeLine } from "@/lib/todayMoonMoveTypeCopy";
import {
  localizeDisclaimer,
  localizeDrivers,
  localizeMove,
  localizeWhy,
  whyPlainLayers,
} from "@/lib/todayCopy";
import {
  bridgeChannelSlug,
} from "@/lib/bridgedChannels";
import {
  partitionBridgedChannels,
  pickFeaturedTodayBridge,
  todayBackTitleMode,
} from "@/lib/skyWeather";
import {
  humanGateCue,
  shortBridgeDuration,
  shortBridgeSummary,
} from "@/lib/todayV2Helpers";
import TodaySoulHighlight from "@/components/TodaySoulHighlight";
import "./today-editorial.css";
type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

type TodayTabId = "today" | "sky" | "ahead";

type Props = {
  indication: TodayIndicationPayload | null | undefined;
  loading?: boolean;
  error?: string | null;
  bindingLoading?: boolean;
  /** For I-did-it persistence (same HKT/account day key as Protocols). */
  userId?: number | null;
  chartId?: number | null;
  preferredTimezone?: string | null;
  /** Account created_at (UTC ISO). Drives Show-up startDay; omit keeps legacy scoring. */
  createdAt?: string | null;
  /** Natal Type of Me only (People never drive Today). */
  natalType?: string | null;
  /** Natal Authority of Me only. Authority-aware copy. */
  natalAuthority?: string | null;
  /** Natal Strategy of Me only, visible on the default Today scan. */
  natalStrategy?: string | null;
  /** True when the loaded You natal was saved with an unknown birth time. */
  timeUnknown?: boolean;
  /** Protocols unlocked (Pro access). Omit the stack handoff when locked. */
  protocolsUnlocked?: boolean;
  /** GET /inventory status, unknown while the first fetch is in flight. */
  inventoryStatus?: "unknown" | "ready" | "error";
  /** Active inventory length from GET /inventory (not kit_placeholder). */
  inventoryCount?: number;
  /** Add a starter or typed name, then refetch inventory + GET /transits/today. */
  onAddToKit?: (name: string) => Promise<{ name: string; duplicate?: boolean }>;
  onRetryInventory?: () => void;
  /** Open How to read Today, optionally at this literacy step id (pulse). */
  onHowToRead?: (stepId?: string, returnFocus?: HTMLElement | null) => void;
  /** Today literacy coach mount under the Move + Energy/Space hero. No in-page chip. */
  literacyCoach?: ReactNode;
  /** Personal + sky channels already on GET /transits/today. */
  bridgedChannels?: BridgedChannel[];
  /** Unified 04:00 Baseline day. Used to prefer a channel that completes today. */
  noveltyDay?: string | null;
  /** Live unified 04:00 Baseline day key from useBaselineDayClock. */
  baselineDayKey?: string | null;
  /** Overlay centers defined by today's sky, already on GET /transits/today. */
  newlyDefinedCenters?: string[] | null;
  /** Overlay centers defined by fast daily transits only. */
  dailyNewlyDefinedCenters?: string[] | null;
  /** Transit Sun and Moon gate numbers for reflection context snapshots. */
  sunGate?: number | null;
  moonGate?: number | null;
  /** Transit gate list reused by TodaySoulHighlight to avoid a second /transits/today fetch. */
  transitGates?: number[] | null;
  /** Opens Sky deep dive and scrolls to a section (page owns the disclosure). */
  onOpenSkyDetails?: (targetId: string) => void;
  /** Increment to flip the Move card to its Why this back face. */
  openWhySignal?: number;
  /** Increment to reset transient flip/expand states without touching saved data. */
  resetSeq?: number;
  /** Flat underlined section tabs (Today | Sky | Ahead) rendered in the right column on desktop. */
  tabsBar?: ReactNode;
  activeTab?: TodayTabId;
  skyTabContent?: ReactNode;
  aheadTabContent?: ReactNode;
};

const EMPTY_BRIDGED_CHANNELS: BridgedChannel[] = [];
const EMPTY_CENTERS: string[] = [];

function whenLabel(slot: string | null | undefined, t: TFn): string {
  if (slot === "morning") return t("today.when.morning");
  if (slot === "midday") return t("today.when.midday");
  if (slot === "evening") return t("today.when.evening");
  return t("today.when.morning");
}

const KIT_CARD = "today-aligned-card bg-elevated";
const KIT_CTA = "today-aligned-footer-link min-h-11";

const FIRST_MOVE_LOGGED_KEY_PREFIX = "baseline.firstMoveLogged.";

function readFirstMoveLogged(userId: number | null): boolean {
  if (userId == null || typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(`${FIRST_MOVE_LOGGED_KEY_PREFIX}${userId}`) === "1";
  } catch {
    return false;
  }
}

function writeFirstMoveLogged(userId: number | null): void {
  if (userId == null || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${FIRST_MOVE_LOGGED_KEY_PREFIX}${userId}`, "1");
  } catch {
    /* ignore storage failures */
  }
}


function TodayIndicationImpl({
  indication,
  loading = false,
  error = null,
  bindingLoading = false,
  userId = null,
  chartId = null,
  preferredTimezone = null,
  createdAt = null,
  natalType = null,
  natalStrategy = null,
  timeUnknown = false,
  protocolsUnlocked = false,
  inventoryStatus = "unknown",
  inventoryCount = 0,
  onAddToKit,
  onRetryInventory,
  onHowToRead,
  literacyCoach,
  bridgedChannels = EMPTY_BRIDGED_CHANNELS,
  noveltyDay = null,
  baselineDayKey = null,
  newlyDefinedCenters = EMPTY_CENTERS,
  dailyNewlyDefinedCenters,
  sunGate = null,
  moonGate = null,
  transitGates = null,
  onOpenSkyDetails,
  openWhySignal = 0,
  resetSeq = 0,
  tabsBar,
  activeTab = "today",
  skyTabContent,
  aheadTabContent,
}: Props) {
  const { t, locale } = useI18n();
  const protocolsTz = preferredTimezone || DEFAULT_PROTOCOLS_TZ;
  const dayKey = baselineDayKey || baselineDayKeyInZone(protocolsTz);
  const [completions, setCompletions] = useState<DayCompletions>({});
  const completionsRef = useRef<DayCompletions>({});
  completionsRef.current = completions;
  const dirtyItemsRef = useRef<Set<string>>(new Set());
  const [reflectionSyncOffline, setReflectionSyncOffline] = useState(false);

  const weekKeys = rollingDayKeysEndingAt(dayKey, 7);
  const weekKeysSig = weekKeys.join("|");
  const [kitSetupDismissed, setKitSetupDismissed] = useState(false);
  const [kitName, setKitName] = useState("");
  const [kitAdding, setKitAdding] = useState(false);
  const [kitFeedback, setKitFeedback] = useState<string | null>(null);
  const [kitAddError, setKitAddError] = useState(false);
  const [noteFieldOpen, setNoteFieldOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const noteFieldRef = useRef<HTMLInputElement>(null);
  const putQueueRef = useRef<Map<string, Promise<void>>>(new Map());
  const enqueueItemPut = useCallback((itemId: string, run: () => Promise<void>) => {
    const prev = putQueueRef.current.get(itemId) ?? Promise.resolve();
    const next = prev.then(run, run);
    putQueueRef.current.set(itemId, next);
    void next.finally(() => {
      if (putQueueRef.current.get(itemId) === next) {
        putQueueRef.current.delete(itemId);
      }
    });
  }, []);
  const [whyFlipped, setWhyFlipped] = useState(false);
  const frontFaceRef = useRef<HTMLElement>(null);
  const backFaceRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const front = frontFaceRef.current as (HTMLElement & { inert?: boolean }) | null;
    const back = backFaceRef.current as (HTMLElement & { inert?: boolean }) | null;
    if (front) front.inert = whyFlipped;
    if (back) back.inert = !whyFlipped;
  }, [whyFlipped]);
  const [factFlipped, setFactFlipped] = useState(false);
  const [backChartTerms, setBackChartTerms] = useState(false);
  const [moveCheckPulse, setMoveCheckPulse] = useState(false);
  const [moveHistoryLoaded, setMoveHistoryLoaded] = useState(false);
  const [hasPriorMoveLogged, setHasPriorMoveLogged] = useState(false);
  const [reminderNudgeNative, setReminderNudgeNative] = useState(false);
  const [reminderNudgeOn, setReminderNudgeOn] = useState(false);
  const [reminderNudgePermission, setReminderNudgePermission] =
    useState<MorningReminderPermission>("prompt");
  const [reminderNudgeDismissed, setReminderNudgeDismissed] = useState(false);
  const [reminderNudgeBusy, setReminderNudgeBusy] = useState(false);
  const [reminderNudgeStatus, setReminderNudgeStatus] = useState<"enabled" | "denied" | null>(
    null,
  );
  const movePulseTimerRef = useRef<number | null>(null);
  const lastWhySignalRef = useRef(openWhySignal);
  const lastResetSeqRef = useRef(resetSeq);

  useEffect(() => {
    if (resetSeq === lastResetSeqRef.current) return;
    lastResetSeqRef.current = resetSeq;
    setWhyFlipped(false);
    setFactFlipped(false);
    setBackChartTerms(false);
    setNoteFieldOpen(false);
  }, [resetSeq]);

  useEffect(() => {
    if (userId == null) {
      setKitSetupDismissed(false);
      return;
    }
    setKitSetupDismissed(readKitSetupDismissed(userId));
  }, [userId]);

  useEffect(() => {
    if (typeof window === "undefined" || !Capacitor.isNativePlatform()) {
      setReminderNudgeNative(false);
      return;
    }
    let active = true;
    setReminderNudgeNative(true);
    setReminderNudgeStatus(null);
    setReminderNudgeDismissed(readMorningReminderNudgeDismissed(userId));
    void readMorningReminderUi().then((next) => {
      if (!active) return;
      setReminderNudgeOn(morningReminderToggleOn(next.preferenceOn, next.permission));
      setReminderNudgePermission(next.permission);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    setNoteFieldOpen(false);
    setNoteDraft("");
    setWhyFlipped(false);
    setFactFlipped(false);
    setBackChartTerms(false);
  }, [dayKey, chartId, userId]);

  useEffect(() => {
    setFactFlipped(false);
  }, [indication?.hd_fact_key, noveltyDay]);

  useEffect(() => {
    if (openWhySignal !== lastWhySignalRef.current) {
      lastWhySignalRef.current = openWhySignal;
      if (openWhySignal > 0) {
        setWhyFlipped(true);
      }
    }
  }, [openWhySignal]);

  useEffect(() => {
    if (!noteFieldOpen) return;
    noteFieldRef.current?.focus();
  }, [noteFieldOpen]);

  useEffect(() => {
    return () => {
      if (movePulseTimerRef.current != null) window.clearTimeout(movePulseTimerRef.current);
    };
  }, []);

  const addKitItem = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || !onAddToKit || kitAdding) return;
      setKitAdding(true);
      setKitAddError(false);
      setKitFeedback(null);
      try {
        const res = await onAddToKit(trimmed);
        setKitName("");
        setKitFeedback(
          res.duplicate
            ? t("today.kitSetupAlready", { name: res.name })
            : t("today.kitSetupAdded", { name: res.name })
        );
      } catch {
        setKitAddError(true);
      } finally {
        setKitAdding(false);
      }
    },
    [onAddToKit, kitAdding, t]
  );

  const skipKitSetup = useCallback(() => {
    if (userId != null) writeKitSetupDismissed(userId);
    setKitSetupDismissed(true);
  }, [userId]);

  useEffect(() => {
    if (!userId || !chartId) {
      setCompletions({});
      completionsRef.current = {};
      dirtyItemsRef.current.clear();
      setMoveHistoryLoaded(false);
      setHasPriorMoveLogged(false);
      return;
    }
    let cancelled = false;
    dirtyItemsRef.current.clear();
    setReflectionSyncOffline(false);
    setMoveHistoryLoaded(false);
    const persistedFirst = readFirstMoveLogged(userId);
    setHasPriorMoveLogged(persistedFirst);
    const local = loadDayCompletions(userId, chartId, dayKey);
    completionsRef.current = local;
    setCompletions(local);
    if (!persistedFirst && Object.values(local).some((row) => row.done && row.kind === "move")) {
      writeFirstMoveLogged(userId);
      setHasPriorMoveLogged(true);
    }
    const keys = weekKeysSig.split("|");
    const from = keys[0];
    const to = keys[6];
    (async () => {
      try {
        const weekRes = await api.listProtocolCompletions(userId, chartId, { from, to });
        if (cancelled) return;
        const anyDoneMove = (weekRes.items || []).some(
          (row) => Boolean(row.done) && row.kind === "move"
        );
        if (anyDoneMove) {
          writeFirstMoveLogged(userId);
          setHasPriorMoveLogged(true);
        }
        const byDay = new Map<string, typeof weekRes.items>();
        for (const row of weekRes.items || []) {
          const list = byDay.get(row.day) || [];
          list.push(row);
          byDay.set(row.day, list);
        }
        const baseForToday = completionsRef.current;
        const dirty = dirtyItemsRef.current;
        const pendingToday = pendingItemIdsForDay(userId, chartId, dayKey);
        const todayRows = (byDay.get(dayKey) || []).filter(
          (row) => !dirty.has(row.item_id)
        );
        const merged = mergeServerCompletions(baseForToday, todayRows, pendingToday);
        completionsRef.current = merged;
        setCompletions(merged);
        saveDayCompletions(userId, chartId, dayKey, merged);

        for (const [d, rows] of Array.from(byDay.entries())) {
          if (d === dayKey) continue;
          const base = loadDayCompletions(userId, chartId, d);
          const m = mergeServerCompletions(base, rows, pendingItemIdsForDay(userId, chartId, d));
          saveDayCompletions(userId, chartId, d, m);
        }
      } catch {
        /* local cache still valid */
      } finally {
        if (!cancelled) setMoveHistoryLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, chartId, dayKey, weekKeysSig]);

  const moveContextSnapshot = useMemo<MoveContextSnapshot | undefined>(() => {
    if (!indication) return undefined;
    const ctx: MoveContextSnapshot = {};
    if (indication.moment) ctx.moment = indication.moment;
    if (indication.energy_level != null) ctx.energy_level = indication.energy_level;
    if (indication.preferred_space) ctx.preferred_space = indication.preferred_space;
    if (newlyDefinedCenters && newlyDefinedCenters.length > 0) {
      ctx.newly_defined_centers = newlyDefinedCenters.slice(0, 9);
    }
    if (bridgedChannels && bridgedChannels.length > 0) {
      const slugs = bridgedChannels
        .map((c) => bridgeChannelSlug(c.gates))
        .filter(Boolean)
        .slice(0, 12);
      if (slugs.length > 0) ctx.bridged_channels = slugs;
    }
    if (sunGate != null) ctx.sun_gate = sunGate;
    if (moonGate != null) ctx.moon_gate = moonGate;
    return Object.keys(ctx).length > 0 ? ctx : undefined;
  }, [indication, newlyDefinedCenters, bridgedChannels, sunGate, moonGate]);

  const { daily: dailyBridges, seasonal: seasonalBridges } = useMemo(
    () => partitionBridgedChannels(bridgedChannels, noveltyDay),
    [bridgedChannels, noveltyDay],
  );
  const featuredBridge = useMemo(
    () => pickFeaturedTodayBridge(bridgedChannels, noveltyDay, indication?.energy_level),
    [bridgedChannels, noveltyDay, indication?.energy_level],
  );

  const initialTodayReflectedRef = useRef<boolean | null>(null);
  useEffect(() => {
    initialTodayReflectedRef.current = null;
  }, [userId, chartId, dayKey, indication]);

  const persistToggle = useCallback(
    (itemId: string, label: string, kind: "move" | "baseline" | "evening" | "kit" = "move") => {
      if (!userId || !chartId || !itemId) return;
      void triggerHaptic("light");
      dirtyItemsRef.current.add(itemId);
      const next = toggleCompletion(completionsRef.current, itemId, { label, kind });
      if (next[itemId]?.done && moveContextSnapshot) {
        next[itemId] = { ...next[itemId], context: moveContextSnapshot };
      }
      completionsRef.current = next;
      setCompletions(next);
      saveDayCompletions(userId, chartId, dayKey, next);
      if (kind === "move" && !next[itemId]?.done) {
        setNoteFieldOpen(false);
        setMoveCheckPulse(false);
      }
      if (kind === "move" && next[itemId]?.done) {
        writeFirstMoveLogged(userId);
        setHasPriorMoveLogged(true);
        setMoveCheckPulse(true);
        if (movePulseTimerRef.current != null) window.clearTimeout(movePulseTimerRef.current);
        movePulseTimerRef.current = window.setTimeout(() => {
          setMoveCheckPulse(false);
          movePulseTimerRef.current = null;
        }, 520);
      }
      const row = next[itemId];
      const payload: {
        chart_id: number;
        day: string;
        item_id: string;
        kind: "move" | "baseline" | "evening" | "kit";
        label: string;
        done: boolean;
        note?: string | null;
        reflection?: MoveReflection | null;
        context_json: MoveContextSnapshot | null;
      } = {
        chart_id: chartId,
        day: dayKey,
        item_id: itemId,
        kind,
        label: row?.label || label,
        done: Boolean(row?.done),
        context_json: row?.context ?? moveContextSnapshot ?? null,
      };
      if (!row?.done) {
        payload.note = null;
        payload.reflection = null;
      } else {
        if (row.note != null) payload.note = row.note;
        if (row.reflection != null) payload.reflection = row.reflection;
      }
      enqueueItemPut(itemId, async () => {
        try {
          await api.putProtocolCompletion(userId, payload);
          clearPendingCompletion(userId, chartId, dayKey, itemId);
        } catch {
          enqueuePendingCompletion({ userId, chartId, day: dayKey, itemId, payload });
        }
      });
    },
    [userId, chartId, dayKey, moveContextSnapshot, enqueueItemPut]
  );

  const persistReflection = useCallback(
    (itemId: string, reflection: MoveReflection | null) => {
      if (!userId || !chartId || !itemId) return;
      void triggerHaptic("light");
      const prev = completionsRef.current;
      if (initialTodayReflectedRef.current === null) {
        initialTodayReflectedRef.current = Boolean(prev[itemId]?.reflection);
      }
      dirtyItemsRef.current.add(itemId);
      const next = setCompletionReflection(prev, itemId, reflection, moveContextSnapshot);
      const row = next[itemId];
      if (!row) return;
      completionsRef.current = next;
      setCompletions(next);
      saveDayCompletions(userId, chartId, dayKey, next);
      setReflectionSyncOffline(false);
      const payload = {
        chart_id: chartId,
        day: dayKey,
        item_id: itemId,
        kind: row.kind,
        label: row.label,
        done: Boolean(row.done),
        note: row.note ?? null,
        reflection: row.reflection ?? null,
        context_json: row.context ?? moveContextSnapshot ?? null,
      };
      enqueueItemPut(itemId, async () => {
        try {
          await api.putProtocolCompletion(userId, payload);
          clearPendingCompletion(userId, chartId, dayKey, itemId);
        } catch {
          enqueuePendingCompletion({ userId, chartId, day: dayKey, itemId, payload });
          setReflectionSyncOffline(true);
        }
      });
    },
    [userId, chartId, dayKey, moveContextSnapshot, enqueueItemPut]
  );

  const persistNote = useCallback(
    (itemId: string, note: string) => {
      if (!userId || !chartId || !itemId) return;
      dirtyItemsRef.current.add(itemId);
      const next = setCompletionNote(completionsRef.current, itemId, note);
      const row = next[itemId];
      if (!row) return;
      completionsRef.current = next;
      setCompletions(next);
      saveDayCompletions(userId, chartId, dayKey, next);
      const payload = {
        chart_id: chartId,
        day: dayKey,
        item_id: itemId,
        kind: row.kind,
        label: row.label,
        done: Boolean(row.done),
        note: row.note ?? null,
        reflection: row.reflection ?? null,
        context_json: row.context ?? moveContextSnapshot ?? null,
      };
      enqueueItemPut(itemId, async () => {
        try {
          await api.putProtocolCompletion(userId, payload);
          clearPendingCompletion(userId, chartId, dayKey, itemId);
        } catch {
          enqueuePendingCompletion({ userId, chartId, day: dayKey, itemId, payload });
        }
      });
    },
    [userId, chartId, dayKey, moveContextSnapshot, enqueueItemPut]
  );

  if (bindingLoading || loading) {
    return (
      <div
        className="rounded-2xl border border-border bg-elevated p-5"
        data-testid="today-indication-loading"
      >
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-fg-muted">
          {t("today.indication")}
        </h2>
        <p className="text-sm text-fg-secondary">{t("today.reading")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="rounded-2xl border border-danger bg-elevated p-5"
        data-testid="today-indication-error"
      >
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-fg-muted">
          {t("today.indication")}
        </h2>
        <p className="text-sm text-danger">{error}</p>
      </div>
    );
  }

  if (!indication) {
    return null;
  }

  // Defense: never paint a filled Move cockpit without a Me natal.
  // (Transits page also gates the fetch/mount; this covers any other caller.)
  if (!indication.has_natal) {
    return (
      <div
        className="rounded-2xl border border-dashed border-border bg-elevated px-5 py-8 text-center"
        data-testid="today-indication-needs-natal"
      >
        <p className="text-base font-semibold text-fg">{t("page.today.emptyTitle")}</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">
          {t("page.today.emptyBody")}
        </p>
        <Link
          href="/profile"
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
          data-testid="indication-save-chart-cta"
        >
          {t("today.saveNatal")}
        </Link>
      </div>
    );
  }

  const daily = indication.daily_signal;
  const vs = indication.vs_yesterday || [];
  const moonMove = moonMoveCopy(moonGate, locale);
  const typeLine = moonMoveTypeLine(moonGate, locale, natalType);
  // Option 1: Sky Setup sits below the Type-specific Display Serif Move.
  const skySetupText = (humanGateCue(moonGate, t) || moonMove?.support || "").trim();
  const moveText = typeLine || moonMove?.headline || localizeMove(indication, t);
  const whyText = localizeWhy(indication, t, locale);
  const whyLayers = whyPlainLayers(indication, t, locale);
  const whyLead = whyLayers.lead || whyLayers.sky || whyText;
  const driverLines = localizeDrivers(indication, t, locale);
  const moveId = indication.move_item_id || "today-move";
  const moveDone = Boolean(completions[moveId]?.done);
  const moveNote = completions[moveId]?.note || "";
  const moveReflection = completions[moveId]?.reflection ?? null;
  const recallCopy = buildRecallLine({
    recall: indication.reflection_recall,
    locale,
    t,
    displayCenter: (c) => displayCenter(c, locale),
  });
  const showUpStartDay = showUpStartDayFromCreatedAt(createdAt, protocolsTz);
  const firstShowUpWeek = Boolean(
    showUpStartDay && weekKeys[0] && showUpStartDay >= weekKeys[0]
  );
  const hideSkySetup = !skySetupText;
  const savedMoveNote = (moveNote || "").trim();
  const showMoveNoteField = noteFieldOpen;
  const canTap = Boolean(userId && chartId);
  const typeMetaLine = [
    natalType ? displayType(natalType, locale) : "",
    natalStrategy ? displayStrategy(natalStrategy, locale) : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const bridgeCount = bridgedChannels.length;
  const bridgeSummaryText =
    bridgeCount === 0
      ? t("today.v2.quietSkyShort")
      : bridgeCount === 1
        ? t("today.v2.bridgesShortOne")
        : t("today.v2.bridgesShortMany", { n: bridgeCount });
  const footerSkySummary = moonGate
    ? `${t("today.v2.moonGateShort", { gate: moonGate })} · ${bridgeSummaryText}`
    : bridgeSummaryText;
  const sunMoonVal = [
    sunGate != null ? `${t("today.planet.Sun")} ${sunGate}` : null,
    moonGate != null ? `${t("today.planet.Moon")} ${moonGate}` : null,
  ]
    .filter(Boolean)
    .join(" / ");
  const dailyCenters =
    dailyNewlyDefinedCenters !== undefined
      ? dailyNewlyDefinedCenters ?? EMPTY_CENTERS
      : seasonalBridges.length > 0 && dailyBridges.length === 0
        ? EMPTY_CENTERS
        : newlyDefinedCenters ?? EMPTY_CENTERS;
  const dailyTempCenterNames = dailyCenters
    .map((c) => displayCenter(c, locale))
    .join(", ");
  const energyLabelText = localizeEnergyLabel(t, indication.energy_level, indication.energy_label);
  const spaceLabelText = localizeSpaceLabel(t, indication.preferred_space, indication.preferred_space_label);
  const energyTone =
    indication.energy_level >= 4
      ? "is-charged"
      : indication.energy_level <= 2
        ? "is-low"
        : "is-steady";
  const backTitleMode = todayBackTitleMode(indication.energy_level, featuredBridge);
  const backTitle =
    backTitleMode === "extra"
      ? t("today.weather.titleExtra")
      : backTitleMode === "protect"
        ? t("today.weather.titleProtect")
        : backTitleMode === "theme"
          ? t("today.weather.titleTheme")
          : t("today.weather.titleSteady");
  const showBackTrigger = Boolean(
    whyLead || driverLines.length || whyLayers.chartLines.length || featuredBridge || recallCopy
  );
  const showFirstMoveCue =
    !moveDone && moveHistoryLoaded && !hasPriorMoveLogged && !recallCopy;
  const showReminderNudge = shouldShowMorningReminderNudge({
    native: reminderNudgeNative,
    moveDone,
    reminderOn: reminderNudgeOn,
    permission: reminderNudgePermission,
    dismissed: reminderNudgeDismissed,
  });

  const moveCard = (
    <div
      id="main-action"
      className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]"
      data-testid="main-action"
      data-achieved={moveDone ? "true" : "false"}
    >
      <div className="today-flip-stage">
        <div className={`today-flip-inner${whyFlipped ? " is-flipped" : ""}`}>
          {/* Front face: Type Move + Sky Setup + top-right 54px check + locked-height Option A footer */}
          <section
            ref={frontFaceRef}
            className={`today-flip-face is-front today-move-card${moveDone ? " today-move-achieved" : ""}`}
            aria-label={t("today.moveForToday")}
            aria-hidden={whyFlipped}
          >
            <div className="today-move-body">
              <div className="today-move-top-row">
                <div className="min-w-0 pt-0.5">
                  <div className="today-move-kicker-slot">
                    {moveDone ? (
                      <span className="today-move-logged-pill" data-testid="today-move-logged-pill">
                        <Check className="h-3 w-3 shrink-0" strokeWidth={3} aria-hidden />
                        <span>{t("today.move.logged")}</span>
                      </span>
                    ) : (
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-growth">
                        {t("today.moveForToday")}
                      </h3>
                    )}
                  </div>
                  {typeMetaLine ? (
                    <p className="mt-1 text-xs font-medium text-fg-secondary">{typeMetaLine}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={!canTap}
                  aria-pressed={moveDone}
                  aria-label={t("today.iDidIt")}
                  data-testid="today-move-done"
                  data-done={moveDone ? "true" : "false"}
                  data-just-checked={moveCheckPulse ? "true" : "false"}
                  onClick={() => persistToggle(moveId, moveText || t("today.move"))}
                  className={`today-hero-check-btn today-move-done-btn today-done-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                    !canTap ? "opacity-50" : ""
                  }`}
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      className="today-move-check-draw"
                      d="M5 12.5 9.8 17.2 19 7.2"
                      stroke="currentColor"
                      strokeWidth="2.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              <div className="today-move-stage">
                <p
                  className="display-serif text-[26px] sm:text-[28px] leading-[1.16] text-fg"
                  data-testid="main-action-text"
                  data-move-personalized={typeLine ? "true" : "false"}
                >
                  {moveText}
                </p>

                {hideSkySetup ? null : (
                  <aside
                    id="main-action-status"
                    data-testid="main-action-status"
                    aria-label={skySetupText}
                    className="today-sky-setup-row"
                  >
                    <span className="today-sky-setup-dot is-warm" aria-hidden />
                    <p className="today-sky-setup-text" data-testid="main-action-weather-meaning">
                      {skySetupText}
                    </p>
                  </aside>
                )}
              </div>

              {showFirstMoveCue ? (
                <p className="today-first-move-cue" data-testid="today-first-move-cue">
                  <span className="today-first-move-cue-ring" aria-hidden />
                  <span>{t("today.move.firstCue")}</span>
                </p>
              ) : null}
            </div>

            <div className="today-card-footer">
              <div className="today-footer-left">
                {moveDone ? (
                  <div
                    className="today-move-closure-in min-w-0"
                    data-testid="today-move-closure"
                    role="status"
                  >
                    {moveReflection ? (
                      <>
                        <p className="today-footer-caption text-xs font-medium text-fg-muted">
                          {t("today.v2.experimentLogged")}
                        </p>
                        <div className="mt-1 flex flex-nowrap items-center gap-1.5" data-testid="today-move-reflection">
                          {moveReflection === "aligned" ? (
                            <button
                              type="button"
                              disabled={!canTap}
                              aria-pressed
                              data-testid="today-move-reflect-aligned"
                              onClick={() => persistReflection(moveId, null)}
                              className="today-feel-pill is-aligned focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              <span>{t("today.reflection.aligned")}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canTap}
                              aria-pressed
                              data-testid="today-move-reflect-stretched"
                              onClick={() => persistReflection(moveId, null)}
                              className="today-feel-pill is-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              <span>{t("today.reflection.stretched")}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            data-testid="today-move-note-add"
                            className="today-note-mini-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            onClick={() => {
                              setNoteFieldOpen((open) => {
                                const nextOpen = !open;
                                if (nextOpen) setNoteDraft(moveNote);
                                return nextOpen;
                              });
                            }}
                          >
                            {savedMoveNote ? t("today.v2.noteEdit") : t("today.moveNoteAdd")}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="today-footer-caption text-xs font-medium text-fg-muted">
                          {t("today.reflection.prompt")}
                        </p>
                        <div
                          className="mt-1 flex flex-nowrap items-center gap-1.5"
                          role="group"
                          aria-label={t("today.reflection.prompt")}
                          data-testid="today-move-reflection"
                        >
                          <button
                            type="button"
                            disabled={!canTap}
                            aria-pressed={false}
                            data-testid="today-move-reflect-aligned"
                            onClick={() => persistReflection(moveId, "aligned")}
                            className="today-feel-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                          >
                            {t("today.reflection.aligned")}
                          </button>
                          <button
                            type="button"
                            disabled={!canTap}
                            aria-pressed={false}
                            data-testid="today-move-reflect-stretched"
                            onClick={() => persistReflection(moveId, "stretched")}
                            className="today-feel-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                          >
                            {t("today.reflection.stretched")}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <span className="today-footer-caption text-xs font-medium text-fg-muted">
                      {t("today.v2.todaysSky")}
                    </span>
                    <button
                      type="button"
                      className="today-footer-sky-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      onClick={() => {
                        void triggerHaptic("light");
                        onOpenSkyDetails?.("today-sky-overview");
                      }}
                    >
                      <span className="truncate">{footerSkySummary}</span>
                      <span aria-hidden>→</span>
                    </button>
                  </>
                )}
              </div>

              {showBackTrigger ? (
                <button
                  type="button"
                  data-testid="today-move-flip-open"
                  className="today-flip-pill-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  onClick={() => {
                    void triggerHaptic("light");
                    setWhyFlipped(true);
                  }}
                >
                  <span>{t("today.why")}</span>
                  <span aria-hidden>↻</span>
                </button>
              ) : null}
            </div>
          </section>

          {/* Back face: Why this today (exact same CSS Grid height as front face) */}
          <section
            ref={backFaceRef}
            className="today-flip-face is-back"
            data-testid="main-action-why-details"
            aria-label={t("today.v2.backKicker")}
            aria-hidden={!whyFlipped}
          >
            <div className="today-move-body">
              <div className="today-move-top-row items-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                  {t("today.v2.backKicker")}
                </p>
                <button
                  type="button"
                  data-testid="today-move-flip-close"
                  className="today-flip-pill-btn is-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  onClick={() => {
                    void triggerHaptic("light");
                    setWhyFlipped(false);
                  }}
                >
                  <span>{t("today.v2.moveSide")}</span>
                  <span aria-hidden>↻</span>
                </button>
              </div>

              {backChartTerms ? (
                <div className="space-y-2" data-testid="main-action-why-chart-terms">
                  <h3 className="display-serif text-[19px] leading-tight text-fg">
                    {t("today.v2.mechTitle")}
                  </h3>
                  <div className="today-mech-list">
                    {sunMoonVal ? (
                      <div className="today-mech-row">
                        <span className="text-xs font-semibold text-fg-muted">
                          {t("today.v2.mechSunMoon")}
                        </span>
                        <span className="font-semibold text-fg">{sunMoonVal}</span>
                      </div>
                    ) : null}
                    <div className="today-mech-row" data-testid="today-mech-energy-place-row">
                      <span className="text-xs font-semibold text-fg-muted">
                        {t("today.weather.energyLabel")} / {t("today.weather.placeLabel")}
                      </span>
                      <span className="text-right font-semibold text-fg">
                        {energyLabelText} · {spaceLabelText}
                      </span>
                    </div>
                    <div className="today-mech-row" data-testid="today-mech-daily-row">
                      <span className="text-xs font-semibold text-fg-muted">
                        {t("today.weather.mechDailyLabel")}
                      </span>
                      <span className="text-right font-semibold text-fg">
                        {dailyTempCenterNames ||
                          (dailyBridges.length > 0
                            ? `${displayChannelName(dailyBridges[0].gates, dailyBridges[0].name, locale)} (${bridgeChannelSlug(dailyBridges[0].gates)})`
                            : t("today.weather.mechDailyQuiet"))}
                      </span>
                    </div>
                    {seasonalBridges.length > 0 ? (
                      <div className="today-mech-row" data-testid="today-mech-season-row">
                        <span className="text-xs font-semibold text-fg-muted">
                          {t("today.weather.mechSeasonLabel")}
                        </span>
                        <span className="text-right font-semibold text-fg">
                          {seasonalBridges.length === 1
                            ? t("today.weather.mechSeasonOne")
                            : t("today.weather.mechSeasonMany", { n: seasonalBridges.length })}
                        </span>
                      </div>
                    ) : null}
                    {driverLines[0] ? (
                      <div className="today-mech-row" data-testid="indication-drivers">
                        <span className="text-xs leading-snug text-fg-secondary">
                          {driverLines[0]}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <p className="text-[12px] leading-[1.4] text-fg-secondary">
                    {t("today.v2.mechFoot")}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <h3 className="display-serif text-[19px] leading-[1.2] text-fg">{backTitle}</h3>
                  <div className="today-ep-strip" data-testid="today-back-energy-place">
                    <span
                      className={`today-ep-pill ${energyTone}`}
                      data-testid="today-back-energy-pill"
                    >
                      <span className="today-ep-dot" aria-hidden />
                      <span className="today-ep-k">{t("today.weather.energyLabel")}</span>
                      <span className="today-ep-v">{energyLabelText}</span>
                    </span>
                    <span className="today-ep-pill" data-testid="today-back-place-pill">
                      <span className="today-ep-k">{t("today.weather.placeLabel")}</span>
                      <span className="today-ep-v">{spaceLabelText}</span>
                    </span>
                  </div>
                  {whyLead ? (
                    <p
                      className="today-why-lead text-[13px] leading-[1.45] text-fg-secondary"
                      data-testid="main-action-why"
                    >
                      {whyLead}
                    </p>
                  ) : null}
                  {featuredBridge?.kind === "daily" ? (
                    <div
                      id="today-sky-completes"
                      className={`today-lead-bridge-tile${
                        indication.energy_level <= 2
                          ? " is-recover"
                          : indication.energy_level >= 4
                            ? ""
                            : " is-theme"
                      }`}
                      data-testid="today-sky-completes"
                      data-pace="daily"
                      data-gates={bridgeChannelSlug(featuredBridge.channel.gates)}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-fg">
                          {displayChannelName(
                            featuredBridge.channel.gates,
                            featuredBridge.channel.name,
                            locale,
                          )}{" "}
                          ({bridgeChannelSlug(featuredBridge.channel.gates)})
                        </span>
                        <span
                          className={
                            indication.energy_level <= 2
                              ? "today-recover-pill"
                              : indication.energy_level >= 4
                                ? "today-amber-pill"
                                : "today-sage-pill"
                          }
                        >
                          {shortBridgeDuration(featuredBridge.channel, noveltyDay, locale, t)}
                        </span>
                      </div>
                      <p className="today-bridge-summary text-[12px] leading-[1.4] text-fg-secondary">
                        {shortBridgeSummary(featuredBridge.channel, t)}
                      </p>
                    </div>
                  ) : featuredBridge?.kind === "season_only" ? (
                    <div
                      id="today-sky-completes"
                      className="today-lead-bridge-tile is-season"
                      data-testid="today-sky-completes"
                      data-pace="season"
                      data-gates={bridgeChannelSlug(featuredBridge.lead.gates)}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-fg">
                          {featuredBridge.channels.length === 1
                            ? t("today.weather.seasonOne")
                            : t("today.weather.seasonMany", {
                                n: featuredBridge.channels.length,
                              })}
                        </span>
                        <span className="today-neutral-pill">
                          {t("today.weather.seasonBadge")}
                        </span>
                      </div>
                      <p className="today-bridge-summary text-[12px] leading-[1.4] text-fg-secondary">
                        {t("today.weather.seasonSummary", {
                          channel: `${displayChannelName(
                            featuredBridge.lead.gates,
                            featuredBridge.lead.name,
                            locale,
                          )} (${bridgeChannelSlug(featuredBridge.lead.gates)})`,
                          duration: shortBridgeDuration(
                            featuredBridge.lead,
                            noveltyDay,
                            locale,
                            t,
                          ),
                        })}
                      </p>
                    </div>
                  ) : recallCopy ? (
                    <div
                      className="rounded-xl border border-border bg-canvas px-3 py-2.5"
                      data-testid="today-reflection-recall"
                    >
                      <p className="type-chip uppercase tracking-wide text-fg-muted">
                        {t("today.reflection.recallLabel")}
                      </p>
                      <p
                        className="mt-0.5 text-xs leading-relaxed text-fg-secondary"
                        data-testid="today-reflection-recall-line"
                      >
                        {recallCopy.headline}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div className="today-card-footer">
              <button
                type="button"
                data-testid="today-sky-completes-open"
                className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-growth hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                onClick={() => {
                  void triggerHaptic("light");
                  setWhyFlipped(false);
                  onOpenSkyDetails?.("today-sky-overview");
                }}
              >
                <span>
                  {bridgeCount > 0
                    ? t("today.v2.seeAllSky", { n: bridgeCount })
                    : t("today.v2.exploreSky")}
                </span>
                <span aria-hidden>→</span>
              </button>
              <button
                type="button"
                data-testid="today-move-chart-terms-toggle"
                aria-pressed={backChartTerms}
                className={`today-flip-pill-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus${
                  backChartTerms ? " is-active" : ""
                }`}
                onClick={() => {
                  void triggerHaptic("light");
                  setBackChartTerms((prev) => !prev);
                }}
              >
                <span>{backChartTerms ? t("today.v2.plainView") : t("today.whyChartTerms")}</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {moveDone && showMoveNoteField ? (
        <form
          className="mt-2.5 flex items-center gap-2 rounded-2xl border border-border bg-elevated px-3 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            persistNote(moveId, noteDraft);
            setNoteFieldOpen(false);
          }}
        >
          <label className="sr-only" htmlFor={`today-move-note-${moveId}`}>
            {t("today.moveNoteLabel")}
          </label>
          <input
            ref={noteFieldRef}
            id={`today-move-note-${moveId}`}
            type="text"
            maxLength={120}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder={t("today.moveNotePlaceholder")}
            disabled={!canTap}
            data-testid="today-move-note"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-base sm:text-xs text-fg placeholder:text-fg-muted focus-visible:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!canTap}
            className="today-flip-pill-btn is-active min-h-9 px-3"
          >
            {t("today.v2.noteSave")}
          </button>
        </form>
      ) : null}

      {moveDone && reflectionSyncOffline ? (
        <p
          className="mt-2 px-1 type-caption text-fg-muted"
          data-testid="today-move-reflection-offline"
        >
          {t("today.reflection.syncOffline")}
        </p>
      ) : null}

      {showReminderNudge || reminderNudgeStatus !== null ? (
        <div
          className="mt-2.5 rounded-2xl border border-border bg-elevated px-4 py-3.5"
          data-testid="today-morning-reminder-nudge"
        >
          {reminderNudgeStatus !== null ? (
            <p className="text-xs font-medium text-fg-secondary" role="status">
              {reminderNudgeStatus === "enabled"
                ? t("today.reminderNudge.enabled")
                : t("today.reminderNudge.denied")}
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-growth" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-fg">
                    {t("today.reminderNudge.title")}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
                    {t("today.reminderNudge.body")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={reminderNudgeBusy}
                  data-testid="today-morning-reminder-enable"
                  onClick={() => {
                    if (reminderNudgeBusy) return;
                    setReminderNudgeBusy(true);
                    void (async () => {
                      try {
                        await enableMorningReminder(locale);
                        const next = await readMorningReminderUi();
                        const on = morningReminderToggleOn(next.preferenceOn, next.permission);
                        setReminderNudgeOn(on);
                        setReminderNudgePermission(next.permission);
                        writeMorningReminderNudgeDismissed(userId);
                        setReminderNudgeDismissed(true);
                        setReminderNudgeStatus(
                          on
                            ? "enabled"
                            : morningReminderShowsDenied(next.permission)
                              ? "denied"
                              : null,
                        );
                        void triggerHaptic("light");
                      } finally {
                        setReminderNudgeBusy(false);
                      }
                    })();
                  }}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-growth px-4 text-xs font-semibold text-fg-inverse hover:bg-growth-deep disabled:opacity-60"
                >
                  {t("today.reminderNudge.enable")}
                </button>
                <button
                  type="button"
                  disabled={reminderNudgeBusy}
                  data-testid="today-morning-reminder-dismiss"
                  onClick={() => {
                    writeMorningReminderNudgeDismissed(userId);
                    setReminderNudgeDismissed(true);
                  }}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border bg-canvas px-4 text-xs font-medium text-fg-secondary hover:bg-sunken hover:text-fg disabled:opacity-60"
                >
                  {t("today.reminderNudge.notNow")}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {indication.has_previous_indication === false ? (
        <button
          type="button"
          data-testid="today-first-filled-invite"
          className="mt-2 block px-1 text-left text-sm text-fg underline-offset-2 hover:underline"
          onClick={(e) => {
            onHowToRead?.(undefined, e.currentTarget);
          }}
        >
          {t("today.firstFilledInvite")}
        </button>
      ) : null}
    </div>
  );

  const metaNotices = (
    <div className="space-y-3">
      {timeUnknown ? (
        <p
          className="mt-1 type-body text-fg-secondary"
          data-testid="today-time-unknown-caveat"
        >
          {t("chart.timeUnknownCaveat")}{" "}
          <Link
            href="/profile?edit=me#people-form"
            className="type-body text-fg-secondary underline-offset-2 hover:underline"
          >
            {t("chart.timeUnknownEdit")}
          </Link>
        </p>
      ) : null}
      {indication.save_chart_cta ? (
        <Link
          href="/profile"
          className="inline-flex min-h-11 items-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
          data-testid="indication-save-chart-cta"
        >
          {t("today.saveNatal")}
        </Link>
      ) : null}
    </div>
  );

  const todayCards = (
    <div className="space-y-4 today-panel-enter" data-testid="today-panel-daily">
      <TodaySoulHighlight
        userId={userId}
        chartId={chartId}
        preferredTimezone={preferredTimezone}
        noveltyDay={noveltyDay}
        hasNatal={Boolean(indication.has_natal)}
        transitGates={transitGates}
      />

      {(() => {
        const fallback = contextualHdFact({
          vsYesterday: vs,
          dailySignal: daily,
          timeZone: preferredTimezone,
          bankFirst: userId != null,
        });
        const fromServer = indication.hd_fact_key
          ? hdFactByKey(indication.hd_fact_key, fallback.dayKey)
          : null;
        const pulse = fromServer ?? fallback;
        const noteMeta = dailyNoteMetaForKey(pulse.factKey);
        return (
          <aside
            id="hd-fact-of-the-day"
            className="today-note-flip-stage today-hd-fact scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border bg-elevated"
            aria-label={t("today.hdFactLabel")}
            data-testid="hd-fact-of-the-day"
            data-day-key={pulse.dayKey}
            data-sky-keyed={pulse.skyKeyed ? "true" : "false"}
            data-literacy-field={pulse.field || undefined}
          >
            <div className={`today-note-flip-inner ${factFlipped ? "is-flipped" : ""}`}>
              <div className="today-note-flip-face is-front" aria-hidden={factFlipped}>
                <div className="today-aligned-body">
                  <div className="today-aligned-top">
                    <div className="today-aligned-kicker-wrap">
                      <span className="today-aligned-dot is-warm" aria-hidden="true" />
                      <p className="today-aligned-kicker is-warm">{t("today.lower.noteKicker")}</p>
                    </div>
                    <button
                      type="button"
                      className="today-flip-pill-btn"
                      data-testid="hd-fact-flip-open"
                      aria-pressed={factFlipped}
                      tabIndex={factFlipped ? -1 : undefined}
                      onClick={() => {
                        triggerHaptic("light");
                        setFactFlipped(true);
                      }}
                    >
                      {t("today.lower.plainWords")} &#8635;
                    </button>
                  </div>
                  <p className="today-aligned-headline is-compact display-serif" data-testid="hd-fact-text">
                    {t(pulse.factKey)}
                  </p>
                  <p className="today-aligned-meta">{t("today.lower.noteFrontHint")}</p>
                </div>
                <div className="today-aligned-footer is-warm is-row">
                  <span className="today-aligned-footer-caption">{t(noteMeta.captionKey)}</span>
                  <Link
                    href={noteMeta.href}
                    className="today-aligned-footer-link is-warm min-h-11"
                    tabIndex={factFlipped ? -1 : undefined}
                    data-testid="hd-fact-chart-link"
                  >
                    {t(noteMeta.linkKey)} &rarr;
                  </Link>
                </div>
              </div>

              <div className="today-note-flip-face is-back" aria-hidden={!factFlipped}>
                <div className="today-aligned-body">
                  <div className="today-aligned-top">
                    <div className="today-aligned-kicker-wrap">
                      <span className="today-aligned-dot is-warm" aria-hidden="true" />
                      <p className="today-aligned-kicker is-warm">{t("today.lower.noteBackKicker")}</p>
                    </div>
                    <button
                      type="button"
                      className="today-flip-pill-btn"
                      data-testid="hd-fact-flip-close"
                      aria-pressed={factFlipped}
                      tabIndex={factFlipped ? undefined : -1}
                      onClick={() => {
                        triggerHaptic("light");
                        setFactFlipped(false);
                      }}
                    >
                      {t("today.lower.back")} &#8635;
                    </button>
                  </div>
                  <p className="m-0 text-[15px] leading-[1.5] text-fg" data-testid="hd-fact-plain-body">
                    {t(noteMeta.plainKey)}
                  </p>
                </div>
                <div className="today-aligned-footer is-warm is-row">
                  <span className="today-aligned-footer-caption">{t(noteMeta.captionKey)}</span>
                  <Link
                    href={noteMeta.href}
                    className="today-aligned-footer-link is-warm min-h-11"
                    tabIndex={factFlipped ? undefined : -1}
                  >
                    {t(noteMeta.linkKey)} &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        );
      })()}

      {indication.kit_item && !indication.kit_placeholder ? (
        (() => {
          const kit = indication.kit_item;
          const kitMeta = kit.when
            ? `${whenLabel(kit.when, t)} · ${t("today.lower.kitActiveCupboard")}`
            : t("today.lower.kitActiveCupboard");
          return (
            <div className={KIT_CARD} data-testid="today-kit-line">
              <div className="today-aligned-body">
                <div className="today-aligned-top">
                  <div className="today-aligned-kicker-wrap">
                    <span className="today-aligned-dot" aria-hidden="true" />
                    <p className="today-aligned-kicker">{t("today.kitPick")}</p>
                  </div>
                  <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
                </div>
                <p className="today-aligned-headline display-serif">
                  {localizeProtocolText(locale, kit.name)}
                  {kit.dose ? <span className="ml-1.5 text-[15px] font-normal text-fg">· {kit.dose}</span> : null}
                </p>
                <p className="today-aligned-meta">{kitMeta}</p>
                {kitFeedback ? (
                  <p className="mt-1.5 type-caption text-fg" role="status">{kitFeedback}</p>
                ) : null}
                {indication.usual_delta?.kind === "ease" ? (
                  <p className="today-aligned-meta" data-testid="today-usual-ease">
                    {t("today.usualEase", { name: indication.usual_delta.name })}
                  </p>
                ) : null}
                {indication.usual_delta?.kind === "time_shift" &&
                indication.usual_delta.from_when &&
                indication.usual_delta.to_when ? (
                  <p className="today-aligned-meta" data-testid="today-usual-time-shift">
                    {t("today.usualTimeShift", {
                      name: indication.usual_delta.name,
                      from: whenLabel(indication.usual_delta.from_when, t),
                      to: whenLabel(indication.usual_delta.to_when, t),
                    })}
                  </p>
                ) : null}
              </div>
              <div className="today-aligned-footer is-row">
                <span className="today-aligned-footer-caption">{t("today.lower.kitFooterLeft")}</span>
                <Link href="/biohack#stack" className={`${KIT_CTA} min-h-11`}>
                  {t("today.lower.kitCtaShort")} &rarr;
                </Link>
              </div>
            </div>
          );
        })()
      ) : indication.kit_usual_applies ? (
        <div className={KIT_CARD} data-testid="today-usual-applies">
          <div className="today-aligned-body">
            <div className="today-aligned-top">
              <div className="today-aligned-kicker-wrap">
                <span className="today-aligned-dot" aria-hidden="true" />
                <p className="today-aligned-kicker">{t("today.kitPick")}</p>
              </div>
              <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
            </div>
            <p className="today-aligned-headline is-compact display-serif">{t("today.usualStillApplies")}</p>
            {indication.usual_delta?.kind === "ease" ? (
              <p className="today-aligned-meta" data-testid="today-usual-ease">
                {t("today.usualEase", { name: indication.usual_delta.name })}
              </p>
            ) : null}
            {indication.usual_delta?.kind === "time_shift" &&
            indication.usual_delta.from_when &&
            indication.usual_delta.to_when ? (
              <p className="today-aligned-meta" data-testid="today-usual-time-shift">
                {t("today.usualTimeShift", {
                  name: indication.usual_delta.name,
                  from: whenLabel(indication.usual_delta.from_when, t),
                  to: whenLabel(indication.usual_delta.to_when, t),
                })}
              </p>
            ) : null}
          </div>
          <div className="today-aligned-footer is-row">
            <span className="today-aligned-footer-caption">{t("today.lower.kitFooterLeft")}</span>
            <Link href="/biohack#stack" className={KIT_CTA}>
              {t("today.lower.kitCtaShort")} &rarr;
            </Link>
          </div>
        </div>
      ) : (
        <div data-testid="today-empty-kit-slot">
          {!protocolsUnlocked ? (
            <div className={KIT_CARD}>
              <div className="today-aligned-body">
                <div className="today-aligned-top">
                  <div className="today-aligned-kicker-wrap">
                    <span className="today-aligned-dot" aria-hidden="true" />
                    <p className="today-aligned-kicker">{t("today.kitPick")}</p>
                  </div>
                  <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
                </div>
                <p className="today-aligned-headline is-compact display-serif">{t("today.kitSetupEmpty")}</p>
              </div>
              <div className="today-aligned-footer is-row">
                <span className="today-aligned-footer-caption">{t("today.lower.kitFooterLeft")}</span>
                <Link href="/biohack" className={`${KIT_CTA} min-h-11`} data-testid="today-kit-placeholder">
                  {t("today.lower.kitCtaShort")} &rarr;
                </Link>
              </div>
            </div>
          ) : inventoryStatus === "unknown" ? (
            <div className={KIT_CARD} data-testid="today-kit-setup-wait">
              <div className="today-aligned-body">
                <div className="today-aligned-top">
                  <div className="today-aligned-kicker-wrap">
                    <span className="today-aligned-dot" aria-hidden="true" />
                    <p className="today-aligned-kicker">{t("today.kitPick")}</p>
                  </div>
                  <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
                </div>
                <p className="type-body text-fg">{t("today.kitSetupWait")}</p>
              </div>
            </div>
          ) : inventoryStatus === "error" ? (
            <div className={KIT_CARD} data-testid="today-kit-setup-error">
              <div className="today-aligned-body">
                <div className="today-aligned-top">
                  <div className="today-aligned-kicker-wrap">
                    <span className="today-aligned-dot" aria-hidden="true" />
                    <p className="today-aligned-kicker">{t("today.kitPick")}</p>
                  </div>
                  <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
                </div>
                <p className="type-body text-fg">{t("today.kitSetupLoadError")}</p>
              </div>
              {onRetryInventory ? (
                <div className="today-aligned-footer is-row">
                  <span className="today-aligned-footer-caption">{t("today.lower.kitFooterLeft")}</span>
                  <button
                    type="button"
                    onClick={onRetryInventory}
                    className={KIT_CTA}
                    data-testid="today-kit-setup-retry"
                  >
                    {t("today.kitSetupRetry")}
                  </button>
                </div>
              ) : null}
            </div>
          ) : inventoryCount === 0 && userId && !kitSetupDismissed && onAddToKit && firstShowUpWeek ? (
            <div className={KIT_CARD} data-testid="today-kit-setup">
              <div className="today-aligned-body">
                <div className="today-aligned-top">
                  <div className="today-aligned-kicker-wrap">
                    <span className="today-aligned-dot" aria-hidden="true" />
                    <p className="today-aligned-kicker">{t("today.kitPick")}</p>
                  </div>
                  <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
                </div>
                <p className="today-aligned-headline is-compact display-serif">{t("today.kitSetupLead")}</p>
                <p className="mt-1.5 type-body text-fg">{t("today.kitSetupHint")}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {STARTER_SUPPLEMENTS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      disabled={kitAdding}
                      onClick={() => void addKitItem(name)}
                      className="type-chip rounded-full border border-border bg-sunken px-2.5 py-1 text-fg hover:border-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      data-testid={`today-kit-starter-${starterSlug(name)}`}
                    >
                      + {name}
                    </button>
                  ))}
                </div>
                <form
                  className="mt-2 flex flex-wrap items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!kitName.trim()) return;
                    void addKitItem(kitName);
                  }}
                >
                  <input
                    type="text"
                    value={kitName}
                    onChange={(e) => setKitName(e.target.value)}
                    placeholder={t("today.kitSetupInputPlaceholder")}
                    disabled={kitAdding}
                    autoComplete="off"
                    data-testid="today-kit-setup-input"
                    className="min-h-9 min-w-[12rem] flex-1 rounded-lg border border-border bg-sunken px-2.5 py-1.5 type-body text-fg placeholder:text-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  />
                  <button
                    type="submit"
                    disabled={kitAdding || !kitName.trim()}
                    data-testid="today-kit-setup-add"
                    className="inline-flex min-h-9 items-center rounded-lg border border-border bg-sunken px-3 py-1.5 type-body text-fg hover:border-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {kitAdding ? t("today.kitSetupAdding") : t("today.kitSetupAdd")}
                  </button>
                </form>
                {kitFeedback ? (
                  <p className="mt-1.5 type-caption text-fg" role="status">{kitFeedback}</p>
                ) : null}
                {kitAddError ? (
                  <p className="mt-1.5 type-body text-fg" role="alert">{t("today.kitSetupAddError")}</p>
                ) : null}
              </div>
              <div className="today-aligned-footer is-row">
                <span className="today-aligned-footer-caption">{t("today.lower.kitFooterLeft")}</span>
                <button
                  type="button"
                  onClick={skipKitSetup}
                  data-testid="today-kit-setup-skip"
                  className="today-aligned-footer-link min-h-11"
                >
                  {t("today.kitSetupSkip")}
                </button>
              </div>
            </div>
          ) : (
            <div className={KIT_CARD} data-testid="today-kit-placeholder-wrap">
              <div className="today-aligned-body">
                <div className="today-aligned-top">
                  <div className="today-aligned-kicker-wrap">
                    <span className="today-aligned-dot" aria-hidden="true" />
                    <p className="today-aligned-kicker">{t("today.kitPick")}</p>
                  </div>
                  <span className="today-aligned-pill is-quiet">{t("today.lower.kitOptional")}</span>
                </div>
                {kitFeedback ? (
                  <p className="mb-1.5 type-caption text-fg" role="status">{kitFeedback}</p>
                ) : null}
                <p className="today-aligned-headline is-compact display-serif">
                  {inventoryCount > 0 ? t("today.kitSetupNoMatch") : t("today.kitSetupEmpty")}
                </p>
              </div>
              <div className="today-aligned-footer is-row">
                <span className="today-aligned-footer-caption">{t("today.lower.kitFooterLeft")}</span>
                <Link
                  href={inventoryCount > 0 ? "/biohack#stack" : "/biohack#shelf"}
                  className={`${KIT_CTA} min-h-11`}
                  data-testid="today-kit-placeholder"
                >
                  {t("today.lower.kitCtaShort")} &rarr;
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const footerBlock = (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      {literacyCoach ? <div>{literacyCoach}</div> : null}
      <p
        className="text-center type-caption leading-relaxed text-fg-secondary"
        data-testid="indication-disclaimer"
      >
        {localizeDisclaimer(indication, t)}
      </p>
    </div>
  );

  if (tabsBar) {
    return (
      <div className="today-shell-grid" data-testid="today-indication">
        <div className="today-move-col">
          {moveCard}
          {metaNotices}
        </div>
        <div className="min-w-0 space-y-4">
          {tabsBar}
          {activeTab === "sky"
            ? skyTabContent
            : activeTab === "ahead"
              ? aheadTabContent
              : todayCards}
          {footerBlock}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-5"
      data-testid="today-indication"
    >
      {moveCard}
      {metaNotices}
      {todayCards}
      {footerBlock}
    </div>
  );
}

const TodayIndication = memo(TodayIndicationImpl);
export default TodayIndication;
