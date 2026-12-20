"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BatteryMedium, MapPin, Check } from "lucide-react";
import {
  api,
  type BridgedChannel,
  type TodayIndicationPayload,
  type UpcomingSkyPayload,
  type VsYesterdayDelta,
} from "@/lib/api";
import { contextualHdFact, hdFactByKey } from "@/lib/hdFactOfTheDay";
import { STARTER_SUPPLEMENTS, starterSlug } from "@/components/protocols/constants";
import {
  readKitSetupDismissed,
  writeKitSetupDismissed,
} from "@/lib/kitSetupDismiss";
import { triggerHaptic } from "@/lib/haptics";
import {
  computeMoveShowUpWeek,
  dayKeyInZone,
  DEFAULT_PROTOCOLS_TZ,
  loadDayCompletions,
  loadMoveCompletedDaysInWeek,
  mergeServerCompletions,
  readShowUpDayMemory,
  saveDayCompletions,
  setCompletionNote,
  setCompletionReflection,
  showUpStartDayFromCreatedAt,
  toggleCompletion,
  weekDayKeysInZone,
  type DayCompletions,
  type MoveContextSnapshot,
  type MoveReflection,
  type ShowUpStatus,
} from "@/lib/protocolCompletions";
import {
  buildRecallLine,
  countWeekReflections,
  formatReflectionCounts,
  reflectionLabelKey,
  reflectionMicroEchoKey,
  reflectionPostEchoKey,
} from "@/lib/moveReflection";
import { displayCenter } from "@/lib/hdCopy";
import { buildUpcomingRows, weekdayOf, type UpcomingChangeKind } from "@/lib/upcomingSky";
import EarlierWeeksHistory from "@/components/EarlierWeeksHistory";
import {
  useI18n,
  localizeEnergyLabel,
  localizeSpaceLabel,
  type MessageKey,
} from "@/lib/i18n";
import { energySpaceAsideLine } from "@/lib/energySpaceRotation";
import {
  alsoTodayLines,
  changeLineLead,
  localizeCueBody,
  localizeDisclaimer,
  localizeDrivers,
  localizeMicro,
  localizeMove,
  localizeTomorrow,
  localizeWhy,
  termSecondCaption,
  whyPlainLayers,
} from "@/lib/todayCopy";
import {
  changeLineIsSkyChange,
  formatVsYesterdayValue,
  vsYesterdayHasSkyChange,
} from "@/lib/vsYesterdayDisplay";
import {
  bridgeChannelSlug,
  bridgeChannelTestId,
  skyBridgeHighlightChannels,
  skyBridgeHighlightLabel,
  skyCompletesParts,
  skyCompletesPick,
} from "@/lib/bridgedChannels";
import { yourWayKeys } from "@/lib/todayYourWay";
import { moreSkyLabel, typeCompassLabel } from "@/lib/todayMorningBriefCopy";

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

function vsPillLabel(d: VsYesterdayDelta, t: TFn): string {
  if (d.field === "moon" && d.from === "same conditioning") {
    return t("today.vs.sameConditioning");
  }
  const from = formatVsYesterdayValue(d.field, d.from);
  const to = formatVsYesterdayValue(d.field, d.to);
  const vars = { from, to };
  if (d.field === "moon") return t("vs.moon", vars);
  if (d.field === "sun") return t("vs.sun", vars);
  if (d.field === "earth") return t("vs.earth", vars);
  if (d.field === "hanging_pressure") return t("vs.hanging", vars);
  if (d.field === "bridge") return t("vs.bridge", vars);
  if (d.field === "newly_defined") return t("vs.centers", vars);
  if (d.field === "energy") return t("vs.energy", vars);
  if (d.field === "space") return t("vs.space", vars);
  return `${from} → ${to}`;
}

function upcomingLeadSentence(
  kind: UpcomingChangeKind,
  weekday: string,
  t: TFn,
  gate?: number | null,
): string {
  if (kind === "sun_theme_turns") return t("today.upcoming.sunThemeTurns", { weekday });
  if (kind === "bridge_on") return t("today.upcoming.bridgeOn", { weekday });
  if (kind === "bridge_clears") return t("today.upcoming.bridgeClears", { weekday });
  const vars: Record<string, string | number> = { weekday };
  if (gate != null) vars.gate = gate;
  return t("today.upcoming.moonLeaves", vars);
}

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
  /** Protocols unlocked (Pro or beta full access). Omit the stack handoff when locked. */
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
  /** Account 07:00 novelty day. Used to prefer a channel that completes today. */
  noveltyDay?: string | null;
  /** Natal defined centers from the You chart already loaded on Today. */
  definedCenters?: string[] | null;
  /** Overlay centers defined by today's sky, already on GET /transits/today. */
  newlyDefinedCenters?: string[] | null;
  /** Transit Sun and Moon gate numbers for reflection context snapshots. */
  sunGate?: number | null;
  moonGate?: number | null;
  /** Opens Sky details and scrolls to a section (page owns the disclosure). */
  onOpenSkyDetails?: (targetId: string) => void;
  /** Block 4 More sky drawer. The page opens it for How to read sky anchors. */
  skyFoldOpen?: boolean;
  onSkyFoldOpenChange?: (open: boolean) => void;
};

function whenLabel(slot: string | null | undefined, t: TFn): string {
  if (slot === "morning") return t("today.when.morning");
  if (slot === "midday") return t("today.when.midday");
  if (slot === "evening") return t("today.when.evening");
  return t("today.when.morning");
}

export default function TodayIndication({
  indication,
  loading = false,
  error = null,
  bindingLoading = false,
  userId = null,
  chartId = null,
  preferredTimezone = null,
  createdAt = null,
  natalType = null,
  natalAuthority = null,
  natalStrategy = null,
  timeUnknown = false,
  protocolsUnlocked = false,
  inventoryStatus = "unknown",
  inventoryCount = 0,
  onAddToKit,
  onRetryInventory,
  onHowToRead,
  literacyCoach,
  bridgedChannels = [],
  noveltyDay = null,
  definedCenters = [],
  newlyDefinedCenters = [],
  sunGate = null,
  moonGate = null,
  onOpenSkyDetails,
  skyFoldOpen,
  onSkyFoldOpenChange,
}: Props) {
  const { t, locale } = useI18n();
  const dayKey = dayKeyInZone(preferredTimezone || DEFAULT_PROTOCOLS_TZ);
  const [completions, setCompletions] = useState<DayCompletions>({});
  const completionsRef = useRef<DayCompletions>({});
  completionsRef.current = completions;
  const dirtyItemsRef = useRef<Set<string>>(new Set());
  const [reflectionSyncOffline, setReflectionSyncOffline] = useState(false);

  const protocolsTz = preferredTimezone || DEFAULT_PROTOCOLS_TZ;
  const weekKeys = weekDayKeysInZone(protocolsTz);
  const weekKeysSig = weekKeys.join("|");
  const [showUpRevision, setShowUpRevision] = useState(0);
  const [kitSetupDismissed, setKitSetupDismissed] = useState(false);
  const [kitName, setKitName] = useState("");
  const [kitAdding, setKitAdding] = useState(false);
  const [kitFeedback, setKitFeedback] = useState<string | null>(null);
  const [kitAddError, setKitAddError] = useState(false);
  const [upcomingOpen, setUpcomingOpen] = useState(false);
  const [moreSkyOpenLocal, setMoreSkyOpenLocal] = useState(false);
  const moreSkyOpen = skyFoldOpen ?? moreSkyOpenLocal;
  const setMoreSkyOpen = (open: boolean | ((current: boolean) => boolean)) => {
    const next = typeof open === "function" ? open(moreSkyOpen) : open;
    setMoreSkyOpenLocal(next);
    onSkyFoldOpenChange?.(next);
  };
  const [upcomingStatus, setUpcomingStatus] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [upcomingPayload, setUpcomingPayload] = useState<UpcomingSkyPayload | null>(null);
  const upcomingReq = useRef(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyLinkRef = useRef<HTMLButtonElement>(null);
  const [noteFieldOpen, setNoteFieldOpen] = useState(false);
  const noteFieldRef = useRef<HTMLInputElement>(null);
  const [showUpMemoryDay, setShowUpMemoryDay] = useState<string | null>(null);
  const showUpRef = useRef<HTMLDivElement>(null);
  const whyChartTermsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (userId == null) {
      setKitSetupDismissed(false);
      return;
    }
    setKitSetupDismissed(readKitSetupDismissed(userId));
  }, [userId]);

  useEffect(() => {
    setShowUpMemoryDay(null);
    setNoteFieldOpen(false);
    if (whyChartTermsRef.current) whyChartTermsRef.current.open = false;
  }, [dayKey, chartId, userId]);

  useEffect(() => {
    if (!noteFieldOpen) return;
    noteFieldRef.current?.focus();
  }, [noteFieldOpen]);

  useEffect(() => {
    if (!showUpMemoryDay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowUpMemoryDay(null);
    };
    const onPointer = (e: MouseEvent | PointerEvent) => {
      const root = showUpRef.current;
      if (!root) return;
      const target = e.target as Element | null;
      if (!target) return;
      if (target.closest?.('[data-testid="today-show-up-memory"]')) return;
      if (target.closest?.('[data-testid^="today-show-up-open-"]')) return;
      setShowUpMemoryDay(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [showUpMemoryDay]);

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

  const loadUpcoming = useCallback(async () => {
    const req = ++upcomingReq.current;
    setUpcomingStatus("loading");
    try {
      const res = await api.transitsUpcoming(chartId ?? undefined, {
        userId: userId ?? undefined,
      });
      if (req !== upcomingReq.current) return;
      setUpcomingPayload(res);
      setUpcomingStatus("ready");
    } catch {
      if (req !== upcomingReq.current) return;
      setUpcomingStatus("error");
    }
  }, [chartId, userId]);

  const toggleUpcoming = useCallback(() => {
    setUpcomingOpen((open) => !open);
  }, []);

  useEffect(() => {
    if (upcomingOpen && upcomingStatus === "idle") {
      void loadUpcoming();
    }
  }, [upcomingOpen, upcomingStatus, loadUpcoming]);

  useEffect(() => {
    upcomingReq.current += 1;
    setUpcomingPayload(null);
    setUpcomingStatus("idle");
    setUpcomingOpen(false);
  }, [chartId, userId]);

  const upcomingRows = useMemo(() => {
    if (!upcomingPayload?.days?.length) return [];
    return buildUpcomingRows(upcomingPayload.days, (iso) => weekdayOf(iso, locale));
  }, [upcomingPayload, locale]);

  useEffect(() => {
    if (!userId || !chartId) {
      setCompletions({});
      completionsRef.current = {};
      dirtyItemsRef.current.clear();
      return;
    }
    let cancelled = false;
    dirtyItemsRef.current.clear();
    setReflectionSyncOffline(false);
    const local = loadDayCompletions(userId, chartId, dayKey);
    completionsRef.current = local;
    setCompletions(local);
    const from = weekKeys[0];
    const to = weekKeys[6];
    (async () => {
      try {
        const [dayRes, weekRes] = await Promise.all([
          api.listProtocolCompletions(userId, chartId, { day: dayKey }),
          api.listProtocolCompletions(userId, chartId, { from, to }),
        ]);
        if (cancelled) return;
        const baseForToday = completionsRef.current;
        const dirty = dirtyItemsRef.current;
        const filteredServerItems = (dayRes.items || []).filter(
          (row) => !dirty.has(row.item_id)
        );
        const merged = mergeServerCompletions(baseForToday, filteredServerItems);
        completionsRef.current = merged;
        setCompletions(merged);
        saveDayCompletions(userId, chartId, dayKey, merged);

        const byDay = new Map<string, typeof weekRes.items>();
        for (const row of weekRes.items || []) {
          const list = byDay.get(row.day) || [];
          list.push(row);
          byDay.set(row.day, list);
        }
        for (const [d, rows] of Array.from(byDay.entries())) {
          const base = d === dayKey ? merged : loadDayCompletions(userId, chartId, d);
          const safeRows =
            d === dayKey ? rows.filter((row) => !dirty.has(row.item_id)) : rows;
          const m = mergeServerCompletions(base, safeRows);
          saveDayCompletions(userId, chartId, d, m);
        }
        setShowUpRevision((n) => n + 1);
      } catch {
        /* local cache still valid */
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
      if (kind === "move" && !next[itemId]?.done) setNoteFieldOpen(false);
      setShowUpRevision((n) => n + 1);
      const row = next[itemId];
      void api
        .putProtocolCompletion(userId, {
          chart_id: chartId,
          day: dayKey,
          item_id: itemId,
          kind,
          label: row?.label || label,
          done: Boolean(row?.done),
          note: row?.note ?? null,
          reflection: row?.done ? (row?.reflection ?? null) : null,
          context_json: row?.context ?? moveContextSnapshot ?? null,
        })
        .catch(() => {
          /* offline, local cache keeps the tap */
        });
    },
    [userId, chartId, dayKey, moveContextSnapshot]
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
      setShowUpRevision((n) => n + 1);
      void api
        .putProtocolCompletion(userId, {
          chart_id: chartId,
          day: dayKey,
          item_id: itemId,
          kind: row.kind,
          label: row.label,
          done: Boolean(row.done),
          note: row.note ?? null,
          reflection: row.reflection ?? null,
          context_json: row.context ?? moveContextSnapshot ?? null,
        })
        .catch(() => {
          setReflectionSyncOffline(true);
        });
    },
    [userId, chartId, dayKey, moveContextSnapshot]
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
      void api
        .putProtocolCompletion(userId, {
          chart_id: chartId,
          day: dayKey,
          item_id: itemId,
          kind: row.kind,
          label: row.label,
          done: Boolean(row.done),
          note: row.note ?? null,
          reflection: row.reflection ?? null,
          context_json: row.context ?? moveContextSnapshot ?? null,
        })
        .catch(() => {
          /* offline, local cache keeps the note */
        });
    },
    [userId, chartId, dayKey, moveContextSnapshot]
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
        className="rounded-2xl border border-danger/40 bg-elevated p-5"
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
        className="rounded-2xl border border-dashed border-border bg-elevated/60 px-5 py-8 text-center"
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

  const energy = indication.energy_level as 1 | 2 | 3 | 4 | 5;
  const space = indication.preferred_space;
  const daily = indication.daily_signal;
  const vs = indication.vs_yesterday || [];
  const energyLabel = localizeEnergyLabel(t, energy, indication.energy_label);
  const spaceLabel = localizeSpaceLabel(t, space, indication.preferred_space_label);
  const energySpaceHighlight = indication.energy_space_slot !== "quiet";
  const moveText = localizeMove(indication, t);
  const whyText = localizeWhy(indication, t);
  const whyLayers = whyPlainLayers(indication, t);
  const whyLead = whyLayers.lead;
  // When the Space action is already the Move headline, Why this keeps only the rationale.
  // A leftover Space micro that is not today's Move is not a Why this lead either.
  // Both branches withhold the lead: do not reprint today's hero to fill the slot.
  const spaceMicro = localizeMicro(indication, t);
  const spaceMicroLead = spaceMicro && spaceMicro.trim() === moveText.trim() ? "" : "";
  const driverLines = localizeDrivers(indication, t);
  const changeLine = changeLineLead(indication, t);
  // Quiet Energy/Space must not claim "same weather" when sky (Moon/Sun/bridges/centers) moved.
  const skyWeatherChanged =
    vsYesterdayHasSkyChange(vs) ||
    (changeLine != null && !changeLine.quiet && changeLineIsSkyChange(changeLine.source));
  const showSameWeather = !energySpaceHighlight && !skyWeatherChanged;
  const hasEnergySpaceValues = energy != null && Boolean(space);
  const showEnergySpace =
    hasEnergySpaceValues && (energySpaceHighlight || skyWeatherChanged);
  const changeTerms = changeLine?.namesGateAndLine ? "" : termSecondCaption(daily, t);
  const cueBody = localizeCueBody(daily, t);
  const tomorrowText = localizeTomorrow(indication, t);
  const moveId = indication.move_item_id || "today-move";
  const moveDone = Boolean(completions[moveId]?.done);
  const moveNote = completions[moveId]?.note || "";
  const moveReflection = completions[moveId]?.reflection ?? null;
  const recallCopy = buildRecallLine({
    recall: indication.reflection_recall,
    locale,
    t,
    displayCenter,
  });
  const baseTotalReflections = indication.reflection_recall?.total_reflections ?? 0;
  const reflectionDelta =
    initialTodayReflectedRef.current === null
      ? 0
      : (moveReflection ? 1 : 0) - (initialTodayReflectedRef.current ? 1 : 0);
  const effectiveTotalReflections = Math.max(
    moveReflection ? 1 : 0,
    baseTotalReflections + reflectionDelta
  );
  const showUpStartDay = showUpStartDayFromCreatedAt(createdAt, protocolsTz);
  const firstShowUpWeek = Boolean(
    showUpStartDay && weekKeys[0] && showUpStartDay >= weekKeys[0]
  );
  const hasFilledKitTease = Boolean(indication.kit_item && !indication.kit_placeholder);
  const hasKitStackHandoff =
    hasFilledKitTease ||
    (protocolsUnlocked &&
      !hasFilledKitTease &&
      inventoryStatus === "ready" &&
      inventoryCount > 0);
  const noveltyYear =
    noveltyDay && /^\d{4}-/.test(noveltyDay)
      ? Number(noveltyDay.slice(0, 4))
      : new Date().getFullYear();
  const skyPick = skyCompletesPick(bridgedChannels, noveltyDay);
  const skyParts = skyPick
    ? skyCompletesParts(skyPick.lead, t, noveltyDay, locale, noveltyYear)
    : null;
  const alsoLines = alsoTodayLines(indication, t, {
    hasCompletes: skyPick != null,
    bridgedChannels,
    noveltyDay,
    completesLeadGate: skyPick?.lead.transit_gates?.[0] ?? null,
  });
  const visibleSkyLines = [skyParts?.line, ...alsoLines].filter(
    (line): line is string => typeof line === "string" && line.trim().length > 0
  );
  const asideMeaning = energySpaceAsideLine({
    t,
    energy,
    space,
    energyLabel: indication.energy_label,
    spaceLabel: indication.preferred_space_label,
    natalType,
    hasNatal: indication.has_natal,
    noveltyDay,
    chipsShown: Boolean(energySpaceHighlight || (hasEnergySpaceValues && skyWeatherChanged)),
    definedCenters,
    newlyDefinedCenters,
    bridgedChannels,
    driverParts: indication.driver_parts,
    moveHeadline: moveText,
    visibleSkyLines,
  });
  const bottomAsideText =
    showSameWeather && asideMeaning.kind === "same"
      ? t("today.weatherSame")
      : asideMeaning.text;
  const hideBottomAside = bottomAsideText.trim() === moveText.trim();
  const savedMoveNote = (moveNote || "").trim();
  const showMoveNoteField = noteFieldOpen || Boolean(savedMoveNote);
  const skyBridgeHighlights = skyBridgeHighlightChannels(bridgedChannels, noveltyDay);
  const yourWay = yourWayKeys(natalType, natalAuthority);

  return (
    <div
      className="flex flex-col gap-5"
      data-testid="today-indication"
    >
      {/* Move content. The achieved wash ends before the sky and Show-up. */}
      <div
        id="main-action"
        className={`order-1 scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated p-5 transition-[background-color,background-image] duration-300 ease-out sm:p-6 ${
          moveDone ? "today-move-achieved" : ""
        }`}
        data-testid="main-action"
        data-achieved={moveDone ? "true" : "false"}
      >
            {(() => {
              const canTap = Boolean(userId && chartId);
              return (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3">
                  <div className="col-span-2 row-start-2">
                  <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-growth">
                    {t("today.move")}
                  </h3>
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={!canTap}
                      aria-pressed={moveDone}
                      aria-label={t("today.iDidIt")}
                      data-testid="today-move-done"
                      data-done={moveDone ? "true" : "false"}
                      onClick={() =>
                        persistToggle(moveId, moveText || t("today.move"))
                      }
                      className={`today-move-done-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth/40 ${!canTap ? "opacity-50" : ""}`}
                    >
                      <Check className="h-5 w-5" aria-hidden />
                    </button>
                    <p
                      className="text-2xl sm:text-[26px] leading-snug text-fg"
                      data-testid="main-action-text"
                    >
                      {moveText}
                    </p>
                  </div>
                  </div>

                  {moveText || cueBody || skyBridgeHighlights.length > 0 || recallCopy ? (
                    <div
                      className="col-span-2 row-start-3 min-h-[1.625rem]"
                      data-testid="today-change-line"
                      data-change-source={changeLine?.source || "reserved"}
                    >
                      <div className="flex flex-col">
                      {moveText && changeLine ? (
                        <>
                          <p
                            className={
                              changeLine.quiet
                                ? "type-meta text-fg"
                                : "type-body text-fg"
                            }
                          >
                            {changeLine.text}
                          </p>
                          {changeTerms ? (
                            <p
                              className="mt-0.5 type-caption text-fg"
                              data-testid="today-change-line-terms"
                            >
                              {changeTerms}
                            </p>
                          ) : null}
                        </>
                      ) : null}
                      {cueBody ? (
                        <div
                          id="today-new-signal"
                          className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]"
                          data-testid="daily-signal"
                        >
                          <p className="text-sm text-fg" data-testid="daily-signal-body">
                            {cueBody}
                          </p>
                        </div>
                      ) : null}
                      </div>
                      {skyBridgeHighlights.length > 0 ? (
                        <div
                          className={`${(moveText && changeLine) || cueBody ? "mt-2 " : ""}flex flex-col items-start gap-2`}
                          data-testid="today-sky-bridge-highlights"
                        >
                          {skyBridgeHighlights.map((channel) => {
                            const label = skyBridgeHighlightLabel(channel, noveltyDay, t);
                            return (
                              <button
                                key={bridgeChannelTestId(channel.gates)}
                                type="button"
                                data-testid={`today-sky-bridge-highlight-${bridgeChannelSlug(channel.gates)}`}
                                className="inline-flex min-h-11 max-w-full items-center rounded-lg border border-border bg-growth-soft px-2.5 py-1 text-left text-xs text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth/40"
                                onClick={() => {
                                  if (onOpenSkyDetails) onOpenSkyDetails(bridgeChannelTestId(channel.gates));
                                }}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                      {recallCopy && !moveReflection ? (
                        <div
                          className="mt-2.5 border-l-2 border-growth pl-3 py-0.5"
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
                          {recallCopy.quote ? (
                            <>
                              {recallCopy.noteLabel ? (
                                <p className="mt-0.5 type-chip uppercase tracking-wide text-fg-muted">
                                  {recallCopy.noteLabel}
                                </p>
                              ) : null}
                              <p
                                className="mt-0.5 text-xs italic text-fg-muted"
                                data-testid="today-reflection-recall-quote"
                              >
                                {recallCopy.quote}
                              </p>
                            </>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {(showEnergySpace || showSameWeather) ? (
                  <aside
                    id="main-action-status"
                    style={{ display: "contents" }}
                    className="flex w-full flex-row flex-wrap items-center gap-2"
                    data-testid="main-action-status"
                    aria-label={
                      showEnergySpace
                        ? `${t("today.energy")} · ${t("today.space")}`
                        : asideMeaning.kind === "same"
                          ? t("today.weatherSame")
                          : asideMeaning.text
                    }
                  >
                    {energySpaceHighlight || (hasEnergySpaceValues && skyWeatherChanged) ? (
                      <>
                        <div className="col-start-1 row-start-1 flex min-w-0 flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-growth-soft px-2.5 py-1 text-xs text-fg">
                          <BatteryMedium className="h-3 w-3" aria-hidden />
                          {t("today.energy")}: {energyLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-energy-soft px-2.5 py-1 text-xs text-fg">
                          <MapPin className="h-3 w-3" aria-hidden />
                          {t("today.space")}: {spaceLabel}
                        </span>
                        </div>
                        {hideBottomAside ? null : (
                        <p
                          className="col-span-2 row-start-4 w-full text-sm text-fg-secondary"
                          data-testid="main-action-weather-meaning"
                        >
                          {asideMeaning.text}
                        </p>
                        )}
                      </>
                    ) : showSameWeather ? (
                      hideBottomAside ? null : asideMeaning.kind === "same" ? (
                      <p
                        className="col-span-2 row-start-4 w-full text-sm text-fg-secondary"
                        data-testid="main-action-weather-same"
                      >
                        {t("today.weatherSame")}
                      </p>
                      ) : (
                      <p
                        className="col-span-2 row-start-4 w-full text-sm text-fg-secondary"
                        data-testid="main-action-weather-meaning"
                      >
                        {asideMeaning.text}
                      </p>
                      )
                    ) : null}
                  </aside>
                  ) : null}

                  {indication.when_slot ? (
                    <p
                      className="col-start-2 row-start-1 text-xs font-medium uppercase tracking-wide text-fg-muted"
                      data-testid="today-when"
                    >
                      {t("today.when")}:{" "}
                      <span className="text-fg-secondary normal-case tracking-normal">
                        {whenLabel(indication.when_slot, t)}
                      </span>
                    </p>
                  ) : null}
                  <div className="col-span-2 row-start-5 flex flex-col gap-3 border-t border-border pt-4 mt-5">
                    {moveDone ? (
                      <div
                        className="w-full"
                        data-testid="today-move-closure"
                        role="status"
                      >
                        <p
                          className="type-body font-medium text-growth-ink"
                          data-testid="today-move-receipt"
                        >
                          {t("today.moveComplete")}
                        </p>
                        <div className="mt-2.5" data-testid="today-move-reflection">
                          <p className="type-caption text-fg-secondary">
                            {t("today.reflection.prompt")}
                          </p>
                          <div
                            className="mt-1.5 flex flex-nowrap gap-2"
                            role="group"
                            aria-label={t("today.reflection.prompt")}
                          >
                            <button
                              type="button"
                              disabled={!canTap}
                              aria-pressed={moveReflection === "aligned"}
                              data-testid="today-move-reflect-aligned"
                              onClick={() =>
                                persistReflection(
                                  moveId,
                                  moveReflection === "aligned" ? null : "aligned"
                                )
                              }
                              className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50 ${
                                moveReflection === "aligned"
                                  ? "border-growth bg-growth text-fg-inverse font-semibold shadow-sm"
                                  : "border-border bg-elevated text-fg-secondary font-medium hover:border-growth hover:text-fg"
                              }`}
                            >
                              {moveReflection === "aligned" ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              ) : null}
                              <span>{t("today.reflection.aligned")}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!canTap}
                              aria-pressed={moveReflection === "stretched"}
                              data-testid="today-move-reflect-stretched"
                              onClick={() =>
                                persistReflection(
                                  moveId,
                                  moveReflection === "stretched" ? null : "stretched"
                                )
                              }
                              className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50 ${
                                moveReflection === "stretched"
                                  ? "border-energy bg-energy text-[#1c201d] font-semibold shadow-sm"
                                  : "border-border bg-elevated text-fg-secondary font-medium hover:border-energy hover:text-fg"
                              }`}
                            >
                              {moveReflection === "stretched" ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              ) : null}
                              <span>{t("today.reflection.stretched")}</span>
                            </button>
                          </div>
                          {moveReflection ? (
                            <p
                              data-testid="today-move-reflection-echo"
                              className={`mt-2 border-l-2 pl-2.5 text-xs leading-relaxed ${
                                moveReflection === "aligned"
                                  ? "border-growth text-growth-ink"
                                  : "border-energy text-energy-ink"
                              }`}
                            >
                              {t(
                                reflectionPostEchoKey({
                                  reflection: moveReflection,
                                  note: moveNote,
                                  recall: indication.reflection_recall,
                                }) ||
                                  reflectionMicroEchoKey({
                                    reflection: moveReflection,
                                    natalType,
                                    natalAuthority,
                                    moment: indication.moment,
                                  })
                              )}
                            </p>
                          ) : null}
                          {reflectionSyncOffline ? (
                            <p
                              className="mt-1.5 type-caption text-fg-muted"
                              data-testid="today-move-reflection-offline"
                            >
                              {t("today.reflection.syncOffline")}
                            </p>
                          ) : null}
                        </div>
                        {showMoveNoteField ? (
                          <>
                        <label
                          className="mt-2.5 block type-caption text-fg-secondary"
                          htmlFor={`today-move-note-${moveId}`}
                        >
                          {t("today.moveNoteLabel")}
                        </label>
                        <input
                          ref={noteFieldRef}
                          key={`${moveId}:${moveNote}`}
                          id={`today-move-note-${moveId}`}
                          type="text"
                          maxLength={120}
                          defaultValue={moveNote}
                          placeholder={t("today.moveNotePlaceholder")}
                          disabled={!canTap}
                          className="mt-0.5 w-full rounded-lg border border-border bg-sunken px-2.5 py-1.5 text-xs text-fg placeholder:text-fg-muted disabled:opacity-50"
                          data-testid="today-move-note"
                          onBlur={(e) => {
                            if (e.target.value.trim() !== (moveNote || "").trim()) {
                              persistNote(moveId, e.target.value);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                        />
                          </>
                        ) : (
                          <button
                            type="button"
                            data-testid="today-move-note-add"
                            className="mt-2.5 inline-flex min-h-11 items-center text-sm text-fg-secondary underline-offset-2 hover:underline"
                            onClick={() => setNoteFieldOpen(true)}
                          >
                            {t("today.moveNoteAdd")}
                          </button>
                        )}
                      </div>
                    ) : null}
                    <div className="w-full">
                      {whyLead || whyText || spaceMicroLead || driverLines.length || whyLayers.chartLines.length ? (
                        <details className="disclosure group" data-testid="main-action-why-details" onToggle={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (!event.currentTarget.open && whyChartTermsRef.current) {
                            whyChartTermsRef.current.open = false;
                          }
                        }}>
                          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold text-fg marker:content-none [&::-webkit-details-marker]:hidden">
                            <span
                              aria-hidden
                              data-disclosure-chevron
                              className="inline-block text-fg-muted transition-transform group-open:rotate-90"
                            >
                              ▸
                            </span>
                            <span>{t("today.why")}</span>
                            <span className="font-normal text-fg-muted group-open:hidden">
                              · {t("today.whyHint")}
                            </span>
                          </summary>
                          {/* data-testid="main-action-micro" stays in this disclosure for a later render path. */}
                          {whyLead ? (
                            <p className="mt-2 text-sm text-fg" data-testid="main-action-why">
                              {whyLead}
                            </p>
                          ) : null}
                          {whyLayers.sky ? (
                            <p className="mt-2 text-sm text-fg" data-testid="main-action-why-sky">
                              {whyLayers.sky}
                            </p>
                          ) : null}
                          {whyLayers.extras.map((line) => (
                            <p key={line} className="mt-2 text-sm text-fg" data-testid="main-action-why-extra">
                              {line}
                            </p>
                          ))}
                          {whyLayers.strategyLine ? (
                            <p className="mt-2 text-xs text-fg-secondary" data-testid="main-action-why-strategy">
                              {whyLayers.strategyLine}
                            </p>
                          ) : null}
                          {whyLayers.chartLines.length || driverLines.length ? (
                            <details
                              ref={whyChartTermsRef}
                              className="disclosure group mt-2"
                              data-testid="main-action-why-chart-terms"
                            >
                              <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold text-fg-secondary marker:content-none [&::-webkit-details-marker]:hidden">
                                <span
                                  aria-hidden
                                  data-disclosure-chevron
                                  className="inline-block text-fg-muted transition-transform group-open:rotate-90"
                                >
                                  ▸
                                </span>
                                <span>{t("today.whyChartTerms")}</span>
                              </summary>
                              <div className="mt-3.5 rounded-[10px] border border-[rgba(74,107,83,0.16)] bg-canvas/55 px-3 py-2.5 dark:border-border dark:bg-sunken">
                                {whyLayers.chartLines.map((line, index) => (
                                  <p
                                    key={`${index}:${line}`}
                                    className="text-xs leading-relaxed text-fg-secondary"
                                  >
                                    {line}
                                  </p>
                                ))}
                                {driverLines.length ? (
                                  <div data-testid="indication-drivers">
                                    {driverLines.map((d) => (
                                      <p key={d} className="text-xs leading-relaxed text-fg-secondary">
                                        {d}
                                      </p>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            </details>
                          ) : null}
                        </details>
                      ) : null}
                      {indication.has_previous_indication === false ? (
                        <button
                          type="button"
                          data-testid="today-first-filled-invite"
                          className="mt-3 block text-left text-sm text-fg underline-offset-2 hover:underline"
                          onClick={(e) => {
                            onHowToRead?.(undefined, e.currentTarget);
                          }}
                        >
                          {t("today.firstFilledInvite")}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })()}
      </div>

      <div className="order-2 space-y-3">
            {timeUnknown ? (
              <p
                className="mt-3 type-body text-fg-secondary"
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
                className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
                data-testid="indication-save-chart-cta"
              >
                {t("today.saveNatal")}
              </Link>
            ) : null}
      </div>

      <div className="order-2">{literacyCoach}</div>

      <div className="order-4 overflow-hidden rounded-xl border border-border bg-elevated divide-y divide-border">
      {/* Block 4. Sky drawer, fact, then the always-visible Show-up row. */}
      {daily || indication.sky_story || skyPick || vs.length > 0 ? (
        <div
          className="min-w-0"
          data-testid="today-sky-block"
        >
          <details
            className="disclosure group"
            open={moreSkyOpen}
            onToggle={(e) => {
              if (e.currentTarget.open !== moreSkyOpen) setMoreSkyOpen(e.currentTarget.open);
            }}
          >
            <summary
              className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-fg marker:content-none [&::-webkit-details-marker]:hidden"
              data-testid="today-more-sky"
            >
              <span
                aria-hidden
                data-disclosure-chevron
                className="inline-block text-fg-muted transition-transform group-open:rotate-90"
              >
                ▸
              </span>
              <span>{moreSkyLabel(locale)}</span>
              {bridgedChannels.length > 0 ? (
                <span className="inline-flex min-h-6 items-center rounded-full bg-energy-soft px-2 text-xs font-semibold text-energy-ink">
                  {bridgedChannels.length}
                </span>
              ) : null}
            </summary>
            <div className="space-y-3 px-4 pb-4">
          {skyPick && skyParts ? (
            <div
              id="today-sky-completes"
              data-testid="today-sky-completes"
              data-gates={bridgeChannelSlug(skyPick.lead.gates)}
            >
              <p
                id="today-in-your-chart"
                className="mb-1 text-xs font-semibold tracking-wide text-fg-muted"
                data-testid="today-in-your-chart"
              >
                {skyParts.heading}
              </p>
              <p className="type-caption text-fg-muted" data-testid="today-sky-completes-caption">
                {skyParts.caption}
              </p>
              <p className="mt-1 text-sm text-fg" data-testid="today-sky-completes-line">
                {skyParts.lead}
                <strong className="font-semibold">{skyParts.emphasis}</strong>
                {skyParts.trail}
              </p>
              {skyParts.windowLine ? (
                <p className="mt-1 text-sm text-fg" data-testid="today-sky-completes-window">
                  {skyParts.windowLine}
                </p>
              ) : null}
              {skyParts.lastDay ? (
                <p className="mt-1 type-caption text-fg-secondary" data-testid="today-sky-completes-last-day">
                  {skyParts.lastDay}
                </p>
              ) : null}
              {onOpenSkyDetails ? (
                <button
                  type="button"
                  data-testid="today-sky-completes-open"
                  onClick={() => onOpenSkyDetails("today-bridged-channels")}
                  className="inline-flex min-h-11 items-center type-caption text-fg underline underline-offset-2 hover:underline"
                >
                  {skyPick.more > 0
                    ? t("today.skyCompletes.more", { k: skyPick.more })
                    : t("today.skyCompletes.open")}
                </button>
              ) : null}
            </div>
          ) : null}
          {alsoLines.length ? (
            <div
              className="mt-3"
              data-testid="sky-story"
              aria-labelledby="today-also-today"
            >
              <p
                id="today-also-today"
                className="mb-1 text-xs font-semibold tracking-wide text-fg-muted"
                data-testid="today-also-today"
              >
                {t("today.alsoToday")}
              </p>
              <div className="space-y-1.5">
                {alsoLines.map((line, i) => (
                  <p
                    key={`${i}-${line.slice(0, 24)}`}
                    className="text-sm text-fg"
                    data-testid="sky-story-line"
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ) : null}

          {tomorrowText ? (
            <div className="mt-3">
              <p
                className="mb-1 text-xs font-semibold tracking-wide text-fg-muted"
                data-testid="today-coming-up"
              >
                {t("today.comingUp")}
              </p>
              <p
                className="type-caption text-fg"
                data-testid="sky-story-tomorrow"
              >
                {tomorrowText}
              </p>
            </div>
          ) : null}

          <div className={tomorrowText ? "mt-1" : "mt-3"}>
            <button
              type="button"
              aria-expanded={upcomingOpen}
              onClick={toggleUpcoming}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold tracking-wide text-fg-muted transition hover:text-fg"
              data-testid="today-upcoming-toggle"
            >
              <span
                aria-hidden
                className={`inline-block text-fg-muted transition-transform ${upcomingOpen ? "rotate-90" : ""}`}
              >
                ▸
              </span>
              <span>{t("today.upcoming.toggle")}</span>
            </button>
            {upcomingOpen ? (
              <div className="mt-2 space-y-1.5" data-testid="today-upcoming">
                {upcomingStatus === "loading" || upcomingStatus === "idle" ? (
                  <p className="text-xs text-fg-muted" data-testid="today-upcoming-loading">
                    {t("today.upcoming.loading")}
                  </p>
                ) : upcomingStatus === "error" ? (
                  <div data-testid="today-upcoming-error">
                    <p className="text-xs text-fg-muted">{t("today.upcoming.error")}</p>
                    <button
                      type="button"
                      onClick={() => void loadUpcoming()}
                      className="mt-1 inline-flex min-h-9 items-center text-xs text-fg underline-offset-2 hover:underline"
                      data-testid="today-upcoming-retry"
                    >
                      {t("today.upcoming.retry")}
                    </button>
                  </div>
                ) : upcomingRows.length === 0 ? (
                  <p className="text-xs text-fg-muted">{t("today.upcoming.empty")}</p>
                ) : (
                  upcomingRows.map((row) =>
                    row.type === "hold" ? (
                      <p
                        key={`hold-${row.throughDay}`}
                        className="text-sm leading-relaxed text-fg-secondary"
                        data-testid="today-upcoming-row"
                      >
                        {t("today.upcoming.sunThemeHoldsThrough", { weekday: row.weekday })}
                      </p>
                    ) : (
                      <div
                        key={row.day}
                        className="space-y-0.5"
                        data-testid="today-upcoming-row"
                      >
                        {row.leads.map((lead, i) => {
                          const sentence = upcomingLeadSentence(
                            lead.kind,
                            lead.weekday,
                            t,
                            lead.gate,
                          );
                          const leadNamesGate =
                            lead.gate != null && sentence.includes(String(lead.gate));
                          const showOfficialLabel = Boolean(lead.label) && !leadNamesGate;
                          return (
                            <div key={`${row.day}-${lead.kind}-${i}`}>
                              <p className="text-sm leading-relaxed text-fg-secondary">
                                {sentence}
                              </p>
                              {showOfficialLabel ? (
                                <p className="text-xs text-fg-muted">{lead.label}</p>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )
                  )
                )}
              </div>
            ) : null}
          </div>

          {vs.length > 0 ? (
            <details className="disclosure mt-3 group" data-testid="vs-yesterday">
              <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold tracking-wide text-fg-muted transition hover:text-fg marker:content-none [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden
                  data-disclosure-chevron
                  className="inline-block text-fg-muted transition-transform group-open:rotate-90"
                >
                  ▸
                </span>
                <span>{t("today.vsYesterday")}</span>
              </summary>
              <div
                className="mt-2 flex flex-wrap gap-2"
                role="list"
                aria-label={t("today.vsYesterday")}
              >
                {vs.map((d) => (
                  <span
                    key={`${d.field}-${d.from}-${d.to}`}
                    role="listitem"
                    className="inline-flex min-h-9 items-center rounded-full border border-border bg-sunken px-3 py-1.5 text-xs text-fg-secondary"
                    data-testid={`vs-${d.field}`}
                  >
                    {vsPillLabel(d, t)}
                  </span>
                ))}
              </div>
            </details>
          ) : null}
            </div>
          </details>
        </div>
      ) : vs.length > 0 ? (
        <div className="mb-3">
          <button
            type="button"
            aria-expanded={moreSkyOpen}
            onClick={() => setMoreSkyOpen((open) => !open)}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold tracking-wide text-fg-muted transition hover:text-fg"
            data-testid="today-more-sky"
          >
            <span
              aria-hidden
              className={`inline-block text-fg-muted transition-transform ${moreSkyOpen ? "rotate-90" : ""}`}
            >
              ▸
            </span>
            <span>{moreSkyLabel(locale)}</span>
          </button>
          {moreSkyOpen ? (
        <details className="disclosure mb-3 group" data-testid="vs-yesterday">
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-lg px-0 py-1 text-xs font-semibold tracking-wide text-fg-muted transition hover:text-fg marker:content-none [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden
              className="inline-block text-fg-muted transition-transform group-open:rotate-90"
            >
              ▸
            </span>
            <span>{t("today.vsYesterday")}</span>
          </summary>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="list"
            aria-label={t("today.vsYesterday")}
          >
            {vs.map((d) => (
              <span
                key={`${d.field}-${d.from}-${d.to}`}
                role="listitem"
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-sunken px-3 py-1.5 text-xs text-fg-secondary"
                data-testid={`vs-${d.field}`}
              >
                {vsPillLabel(d, t)}
              </span>
            ))}
          </div>
        </details>
          ) : null}
        </div>
      ) : null}

      <div className="px-4">
        {(() => {
          const fallback = contextualHdFact({
            vsYesterday: vs,
            dailySignal: daily,
            timeZone: preferredTimezone,
            // Logged-in with no server key: monotonic bank fact for this novelty day.
            // Anonymous keeps bankFirst false and the sky-preferring picker.
            bankFirst: userId != null,
          });
          const fromServer = indication.hd_fact_key
            ? hdFactByKey(indication.hd_fact_key, fallback.dayKey)
            : null;
          const pulse = fromServer ?? fallback;
          return (
            <aside
              id="hd-fact-of-the-day"
              className="today-hd-fact scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] !mt-4 !mb-4 rounded-lg border px-3 py-3"
              data-testid="hd-fact-of-the-day"
              data-day-key={pulse.dayKey}
              data-sky-keyed={pulse.skyKeyed ? "true" : "false"}
              data-literacy-field={pulse.field || undefined}
            >
              <p className="mb-1 type-chip tracking-wide text-fg-secondary">
                {t("today.hdFactLabel")}
              </p>
              <p className="type-body text-fg display-serif" data-testid="hd-fact-text">
                {t(pulse.factKey)}
              </p>
            </aside>
          );
        })()}
      </div>

            {(() => {
              void showUpRevision; // recompute when completions / week hydrate
              if (!userId || !chartId) return null;
              const completedMoveDays = loadMoveCompletedDaysInWeek({
                userId,
                chartId,
                weekKeys,
                todayKey: dayKey,
                todayMap: completions,
              });
              const weekRhythm = countWeekReflections({
                userId,
                chartId,
                weekKeys,
                todayKey: dayKey,
                todayMap: completions,
              });
              const weekRhythmSummary =
                weekRhythm.total >= 3
                  ? formatReflectionCounts(weekRhythm.aligned, weekRhythm.stretched, t)
                  : null;
              const startDay = showUpStartDayFromCreatedAt(createdAt, protocolsTz);
              const { days: showUpDays, hadMiss } = computeMoveShowUpWeek({
                weekKeys,
                todayKey: dayKey,
                completedMoveDays,
                allowGrace: true,
                startDay,
              });
              const weekdayLabel = (day: string) => {
                const [y, m, d] = day.split("-").map(Number);
                if (!y || !m || !d) return day;
                const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
                try {
                  return new Intl.DateTimeFormat(locale === "nl" ? "nl" : "en", {
                    timeZone: "UTC",
                    weekday: "short",
                  }).format(utc);
                } catch {
                  return day.slice(5);
                }
              };
              const dotClass = (status: ShowUpStatus) => {
                if (status === "filled") {
                  return "border-growth bg-growth";
                }
                if (status === "empty") {
                  return "border-border bg-elevated";
                }
                if (status === "future" || status === "beforeStart") {
                  // beforeStart paints like future: muted, unfilled, not tappable
                  return "border-border/50 bg-transparent opacity-50";
                }
                // missed + grace: muted only (not warning colors)
                return "border-border bg-fg-muted/30";
              };
              const isPastShowUpDay = (status: ShowUpStatus, day: string) =>
                day < dayKey &&
                (status === "filled" || status === "grace" || status === "missed");
              const openDay = showUpMemoryDay;
              const openStatus =
                openDay != null
                  ? showUpDays.find((d) => d.day === openDay)?.status ?? null
                  : null;
              const openIsPast =
                openDay != null &&
                openStatus != null &&
                isPastShowUpDay(openStatus, openDay);
              const memory =
                openIsPast && openDay != null
                  ? readShowUpDayMemory(loadDayCompletions(userId, chartId, openDay))
                  : null;
              const memoryMuted =
                openStatus === "missed" || openStatus === "grace";
              return (
                <div
                  ref={showUpRef}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3"
                  data-testid="today-show-up"
                  aria-label={t("today.showUpLabel")}
                >
                  <div className="w-full min-w-0 basis-full sm:w-auto sm:min-w-[12rem] sm:basis-0 sm:grow">
                  <p className="mb-1 whitespace-nowrap type-caption text-fg-secondary">
                    {t("today.showUpLabel")}
                  </p>
                  {hadMiss ? (
                    <p
                      className="mt-1 text-xs text-fg-muted"
                      data-testid="today-show-up-kind"
                    >
                      {t("today.showUpStill")}
                    </p>
                  ) : null}
                  {weekRhythmSummary ? (
                    <p
                      className="mt-1 text-xs text-fg-secondary"
                      data-testid="today-show-up-rhythm"
                    >
                      {t("today.reflection.thisWeek", { summary: weekRhythmSummary })}
                    </p>
                  ) : null}
                  <button
                    ref={historyLinkRef}
                    type="button"
                    data-testid="today-history-link"
                    aria-expanded={historyOpen}
                    aria-controls="today-earlier-weeks"
                    className="mt-1 inline-flex min-h-11 scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] items-center gap-1.5 type-caption text-fg-secondary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
                    onClick={() => {
                      setHistoryOpen((v) => !v);
                      requestAnimationFrame(() => {
                        const el = historyLinkRef.current;
                        if (!el) return;
                        const headerH =
                          document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
                        if (el.getBoundingClientRect().top < headerH) {
                          el.scrollIntoView({ behavior: "smooth", block: "start" });
                        }
                      });
                    }}
                  >
                    <span
                      aria-hidden
                      className={`inline-block text-fg-muted transition-transform ${historyOpen ? "rotate-90" : ""}`}
                    >
                      ▸
                    </span>
                    {t("history.earlierWeeks")}
                  </button>
                  </div>
                  <ol className="grid w-full basis-full grid-cols-7 sm:flex sm:w-auto sm:shrink-0 sm:basis-auto sm:flex-nowrap sm:items-center sm:justify-end sm:gap-1.5" data-testid="today-show-up-dots">
                    {showUpDays.map((d) => {
                      const past = isPastShowUpDay(d.status, d.day);
                      const expanded = past && openDay === d.day;
                      const cellInner = (
                        <>
                          <span
                            className={`inline-block h-2.5 w-2.5 rounded-full border ${dotClass(d.status)}`}
                            aria-hidden
                          />
                          <span className="whitespace-nowrap type-caption text-fg-secondary">
                            {weekdayLabel(d.day)}
                          </span>
                          <span className="sr-only">
                            {d.day}: {d.status}
                          </span>
                        </>
                      );
                      return (
                        <li
                          key={d.day}
                          className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 sm:min-w-11"
                          data-testid={`today-show-up-day-${d.day}`}
                          data-status={d.status}
                        >
                          {past ? (
                            <button
                              type="button"
                              data-testid={`today-show-up-open-${d.day}`}
                              className="flex min-h-11 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30 sm:min-w-11"
                              aria-expanded={expanded}
                              aria-controls="today-show-up-memory"
                              onClick={() => {
                                setShowUpMemoryDay((cur) =>
                                  cur === d.day ? null : d.day
                                );
                              }}
                            >
                              {cellInner}
                            </button>
                          ) : (
                            cellInner
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  {openIsPast && openDay && memory ? (
                    <div
                      id="today-show-up-memory"
                      className={`mt-2 w-full basis-full rounded-lg border border-border bg-elevated/60 px-3 py-2 ${
                        memoryMuted ? "text-fg-muted" : "text-fg"
                      }`}
                      data-testid="today-show-up-memory"
                      data-day={openDay}
                    >
                      <p className="type-caption text-fg-secondary">
                        {weekdayLabel(openDay)}
                      </p>
                      {memory.moveLabel ? (
                        <p
                          className="mt-1 type-body"
                          data-testid="today-show-up-memory-move"
                        >
                          {memory.moveLabel}
                        </p>
                      ) : null}
                      {memory.reflection ? (
                        <p className="mt-1.5">
                          <span
                            data-testid="today-show-up-memory-reflection"
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              memory.reflection === "aligned"
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-energy bg-energy-soft text-energy-ink"
                            }`}
                          >
                            {t(reflectionLabelKey(memory.reflection))}
                          </span>
                        </p>
                      ) : null}
                      {memory.note ? (
                        <p
                          className="mt-1.5 type-caption italic text-fg-secondary"
                          data-testid="today-show-up-memory-note"
                        >
                          {memory.note}
                        </p>
                      ) : null}
                      <button
                        type="button"
                        data-testid="today-show-up-memory-close"
                        className="mt-2 inline-flex min-h-11 items-center type-caption text-fg-secondary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
                        onClick={() => setShowUpMemoryDay(null)}
                      >
                        {t("literacy.chrome.close")}
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })()}


            {userId && chartId ? (
              <div className={historyOpen ? "mb-4" : "hidden"} data-testid="today-earlier-weeks-slot">
                <EarlierWeeksHistory
                  testId="today-history"
                  userId={userId}
                  chartId={chartId}
                  timeZone={protocolsTz}
                  scope="today"
                  includeEveningClose={false}
                  open={historyOpen}
                  regionId="today-earlier-weeks"
                  totalReflections={effectiveTotalReflections}
                />
              </div>
            ) : null}
      </div>

      <div className="order-2 grid grid-cols-1 items-stretch gap-3.5 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col justify-between rounded-xl border border-border bg-elevated p-4">
            {/* Filled kit / usual stay in the hero; empty starter is after the next action. */}
            {indication.kit_item && !indication.kit_placeholder ? (
              (() => {
                const kit = indication.kit_item;
                return (
                  <>
                  <Link
                    href="/biohack#stack"
                    className="mt-3 flex min-h-11 items-start rounded-lg border border-border bg-elevated/80 px-3 py-2 text-fg transition hover:border-growth/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
                    data-testid="today-kit-line"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="type-chip uppercase tracking-wide text-fg">
                        {t("today.kitPick")}
                      </p>
                      <p className="type-body font-medium text-fg">
                        {kit.name}
                        {kit.dose ? (
                          <span className="ml-1.5 font-normal text-fg">· {kit.dose}</span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 type-body text-fg">{t("today.kitPickCta")}</p>
                      {kitFeedback ? (
                        <p className="mt-1 type-caption text-fg" role="status">
                          {kitFeedback}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                  {indication.usual_delta?.kind === "ease" ? (
                    <p className="mt-1.5 type-caption text-fg-secondary" data-testid="today-usual-ease">
                      {t("today.usualEase", { name: indication.usual_delta.name })}
                    </p>
                  ) : null}
                  {indication.usual_delta?.kind === "time_shift" &&
                  indication.usual_delta.from_when &&
                  indication.usual_delta.to_when ? (
                    <p className="mt-1.5 type-caption text-fg-secondary" data-testid="today-usual-time-shift">
                      {t("today.usualTimeShift", {
                        name: indication.usual_delta.name,
                        from: whenLabel(indication.usual_delta.from_when, t),
                        to: whenLabel(indication.usual_delta.to_when, t),
                      })}
                    </p>
                  ) : null}
                  </>
                );
              })()
            ) : indication.kit_usual_applies ? (
              <div
                className="mt-3 rounded-lg border border-border/70 bg-elevated/60 px-3 py-2"
                data-testid="today-usual-applies"
              >
                <p className="type-chip uppercase tracking-wide text-fg">{t("usual.title")}</p>
                <p className="mt-1 type-body text-fg">{t("today.usualStillApplies")}</p>
                {indication.usual_delta?.kind === "ease" ? (
                  <p className="mt-1 type-caption text-fg-secondary" data-testid="today-usual-ease">
                    {t("today.usualEase", { name: indication.usual_delta.name })}
                  </p>
                ) : null}
                {indication.usual_delta?.kind === "time_shift" &&
                indication.usual_delta.from_when &&
                indication.usual_delta.to_when ? (
                  <p className="mt-1 type-caption text-fg-secondary" data-testid="today-usual-time-shift">
                    {t("today.usualTimeShift", {
                      name: indication.usual_delta.name,
                      from: whenLabel(indication.usual_delta.from_when, t),
                      to: whenLabel(indication.usual_delta.to_when, t),
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}
        </div>
        <div className="flex min-w-0 flex-col justify-between rounded-xl border border-border bg-elevated p-4">
            <p className="type-chip uppercase tracking-wide text-fg">{typeCompassLabel()}</p>
            {yourWay ? (
              <p
                className="mt-3 text-sm text-fg"
                data-testid="today-type-strategy"
                data-your-way="sentence"
              >
                {t(yourWay.typeKey, { authority: yourWay.authorityKey ? ` ${t(yourWay.authorityKey)}` : "" })}
              </p>
            ) : natalType || natalStrategy ? (
              <p
                className="mt-3 text-sm text-fg"
                data-testid="today-type-strategy"
                data-your-way="fallback"
              >
                {natalType ? (
                  <span data-testid="today-natal-type">
                    {t("today.natalType")}: {natalType}
                  </span>
                ) : null}
                {natalType && natalStrategy ? (
                  <span className="text-fg-muted"> · </span>
                ) : null}
                {natalStrategy ? (
                  <span data-testid="today-natal-strategy">
                    {t("today.natalStrategy")}: {natalStrategy}
                  </span>
                ) : null}
              </p>
            ) : null}
        </div>
      </div>

      {protocolsUnlocked && !hasKitStackHandoff ? (
        <p className="order-3">
          <Link
            href="/biohack"
            data-testid="open-protocols-secondary"
            className="inline-flex min-h-10 items-center type-body text-fg underline-offset-2 hover:underline"
          >
            {t("today.tickStack")}
          </Link>
        </p>
      ) : null}

      {!(indication.kit_item && !indication.kit_placeholder) && !indication.kit_usual_applies ? (
        <div className="order-7" data-testid="today-empty-kit-slot">
            {!protocolsUnlocked ? (
              <Link
                href="/biohack"
                className="mt-3 flex min-h-11 items-start gap-2 rounded-lg border border-dashed border-border/80 bg-sunken/40 px-3 py-2 text-sm text-fg transition hover:border-growth/30 hover:text-fg-secondary"
                data-testid="today-kit-placeholder"
              >
                <span className="font-medium text-fg">{t("today.kitPick")}:</span>
                <span className="type-body text-fg">{t("today.kitSetupEmpty")}</span>
              </Link>
            ) : inventoryStatus === "unknown" ? (
              <div
                className="mt-3 rounded-lg border border-border bg-elevated/80 px-3 py-2"
                data-testid="today-kit-setup-wait"
              >
                <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
                <p className="mt-1 type-body text-fg">{t("today.kitSetupWait")}</p>
              </div>
            ) : inventoryStatus === "error" ? (
              <div
                className="mt-3 rounded-lg border border-border bg-elevated/80 px-3 py-2"
                data-testid="today-kit-setup-error"
              >
                <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
                <p className="mt-1 type-body text-fg">{t("today.kitSetupLoadError")}</p>
                {onRetryInventory ? (
                  <button
                    type="button"
                    onClick={onRetryInventory}
                    className="mt-2 inline-flex min-h-9 items-center type-body text-fg underline-offset-2 hover:underline"
                    data-testid="today-kit-setup-retry"
                  >
                    {t("today.kitSetupRetry")}
                  </button>
                ) : null}
              </div>
            ) : inventoryCount === 0 && userId && !kitSetupDismissed && onAddToKit && firstShowUpWeek ? (
              <div
                className="mt-3 rounded-lg border border-border bg-elevated/80 px-3 py-2"
                data-testid="today-kit-setup"
              >
                <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
                <p className="mt-1 type-body text-fg">{t("today.kitSetupLead")}</p>
                <p className="mt-1.5 type-body text-fg">{t("today.kitSetupHint")}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {STARTER_SUPPLEMENTS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      disabled={kitAdding}
                      onClick={() => void addKitItem(name)}
                      className="type-chip rounded-full border border-border bg-sunken px-2.5 py-1 text-fg hover:border-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
                      data-testid={`today-kit-starter-${starterSlug(name)}`}
                    >
                      + {name}
                    </button>
                  ))}
                </div>
                <form
                  className="mt-1.5 flex flex-wrap items-center gap-2"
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
                    className="min-h-9 min-w-[12rem] flex-1 rounded-lg border border-border bg-sunken px-2.5 py-1.5 type-body text-fg placeholder:text-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
                  />
                  <button
                    type="submit"
                    disabled={kitAdding || !kitName.trim()}
                    data-testid="today-kit-setup-add"
                    className="inline-flex min-h-9 items-center rounded-lg border border-border bg-sunken px-3 py-1.5 type-body text-fg hover:border-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg/30"
                  >
                    {kitAdding ? t("today.kitSetupAdding") : t("today.kitSetupAdd")}
                  </button>
                </form>
                {kitFeedback ? (
                  <p className="mt-1.5 type-caption text-fg" role="status">
                    {kitFeedback}
                  </p>
                ) : null}
                {kitAddError ? (
                  <p className="mt-1.5 type-body text-fg" role="alert">
                    {t("today.kitSetupAddError")}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={skipKitSetup}
                  data-testid="today-kit-setup-skip"
                  className="mt-1.5 inline-flex min-h-9 items-center type-body text-fg underline-offset-2 hover:underline"
                >
                  {t("today.kitSetupSkip")}
                </button>
              </div>
            ) : (
              <div
                className="mt-3"
                data-testid="today-kit-placeholder-wrap"
              >
                {kitFeedback ? (
                  <p className="mb-1.5 type-caption text-fg" role="status">
                    {kitFeedback}
                  </p>
                ) : null}
                <Link
                  href={inventoryCount > 0 ? "/biohack#stack" : "/biohack#shelf"}
                  className="flex min-h-11 items-start gap-2 rounded-lg border border-dashed border-border/80 bg-sunken/40 px-3 py-2 text-sm text-fg transition hover:border-growth/30 hover:text-fg-secondary"
                  data-testid="today-kit-placeholder"
                >
                  <span className="font-medium text-fg">{t("today.kitPick")}:</span>
                  <span className="type-body text-fg">
                    {inventoryCount > 0 ? t("today.kitSetupNoMatch") : t("today.kitSetupEmpty")}
                  </span>
                </Link>
              </div>
            )
        }
        </div>
      ) : null}

      {/* Quiet disclaimer, centered under Block 4. */}
      <p
        className="order-8 mt-6 border-t border-border/40 pt-4 text-center type-caption leading-relaxed text-fg-secondary"
        data-testid="indication-disclaimer"
      >
        {localizeDisclaimer(indication, t)}
      </p>
    </div>
  );
}
