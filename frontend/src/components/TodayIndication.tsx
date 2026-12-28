"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import {
  api,
  type BridgedChannel,
  type TodayIndicationPayload,
} from "@/lib/api";
import { contextualHdFact, hdFactByKey } from "@/lib/hdFactOfTheDay";
import { STARTER_SUPPLEMENTS, starterSlug } from "@/components/protocols/constants";
import {
  readKitSetupDismissed,
  writeKitSetupDismissed,
} from "@/lib/kitSetupDismiss";
import { triggerHaptic } from "@/lib/haptics";
import {
  dayKeyInZone,
  DEFAULT_PROTOCOLS_TZ,
  loadDayCompletions,
  mergeServerCompletions,
  saveDayCompletions,
  setCompletionNote,
  setCompletionReflection,
  showUpStartDayFromCreatedAt,
  toggleCompletion,
  weekDayKeysInZone,
  type DayCompletions,
  type MoveContextSnapshot,
  type MoveReflection,
} from "@/lib/protocolCompletions";
import {
  buildRecallLine,
  reflectionMicroEchoKey,
  reflectionPostEchoKey,
} from "@/lib/moveReflection";
import { displayCenter } from "@/lib/hdCore";
import {
  useI18n,
  type MessageKey,
} from "@/lib/i18n";
import { moonMoveCopy } from "@/lib/todayMoonMoveCopy";
import { moonMoveTypeLabel, moonMoveTypeLine } from "@/lib/todayMoonMoveTypeCopy";
import {
  localizeDisclaimer,
  localizeDrivers,
  localizeMicro,
  localizeMove,
  localizeWhy,
  whyPlainLayers,
} from "@/lib/todayCopy";
import {
  bridgeChannelSlug,
  bridgeChannelTestId,
  skyBridgeHighlightChannels,
  skyBridgeHighlightGroupedChip,
  skyBridgeHighlightGroupedLabel,
  skyBridgeHighlightLabel,
  skyCompletesParts,
  skyCompletesPick,
} from "@/lib/bridgedChannels";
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
  /** Account 07:00 novelty day. Used to prefer a channel that completes today. */
  noveltyDay?: string | null;
  /** Overlay centers defined by today's sky, already on GET /transits/today. */
  newlyDefinedCenters?: string[] | null;
  /** Transit Sun and Moon gate numbers for reflection context snapshots. */
  sunGate?: number | null;
  moonGate?: number | null;
  /** Transit gate list reused by TodaySoulHighlight to avoid a second /transits/today fetch. */
  transitGates?: number[] | null;
  /** Opens Sky deep dive and scrolls to a section (page owns the disclosure). */
  onOpenSkyDetails?: (targetId: string) => void;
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

const KIT_CARD =
  "rounded-2xl border border-border bg-elevated p-5";
const KIT_CTA =
  "mt-3 inline-flex min-h-11 items-center rounded-xl border border-border bg-canvas px-4 py-2 text-sm text-fg transition hover:border-growth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";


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
  bridgedChannels = EMPTY_BRIDGED_CHANNELS,
  noveltyDay = null,
  newlyDefinedCenters = EMPTY_CENTERS,
  sunGate = null,
  moonGate = null,
  transitGates = null,
  onOpenSkyDetails,
  tabsBar,
  activeTab = "today",
  skyTabContent,
  aheadTabContent,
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
  const [kitSetupDismissed, setKitSetupDismissed] = useState(false);
  const [kitName, setKitName] = useState("");
  const [kitAdding, setKitAdding] = useState(false);
  const [kitFeedback, setKitFeedback] = useState<string | null>(null);
  const [kitAddError, setKitAddError] = useState(false);
  const [noteFieldOpen, setNoteFieldOpen] = useState(false);
  const noteFieldRef = useRef<HTMLInputElement>(null);
  const whyChartTermsRef = useRef<HTMLDetailsElement>(null);
  const [showMoveClosure, setShowMoveClosure] = useState(false);
  const [moveCheckPulse, setMoveCheckPulse] = useState(false);
  const pendingMoveRevealRef = useRef(false);
  const moveRevealTimerRef = useRef<number | null>(null);
  const movePulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (userId == null) {
      setKitSetupDismissed(false);
      return;
    }
    setKitSetupDismissed(readKitSetupDismissed(userId));
  }, [userId]);

  useEffect(() => {
    setNoteFieldOpen(false);
    if (whyChartTermsRef.current) whyChartTermsRef.current.open = false;
  }, [dayKey, chartId, userId]);

  useEffect(() => {
    if (!noteFieldOpen) return;
    noteFieldRef.current?.focus();
  }, [noteFieldOpen]);

  useEffect(() => {
    return () => {
      if (moveRevealTimerRef.current != null) window.clearTimeout(moveRevealTimerRef.current);
      if (movePulseTimerRef.current != null) window.clearTimeout(movePulseTimerRef.current);
    };
  }, []);

  const moveDoneForReveal = Boolean(
    indication && completions[indication.move_item_id || "today-move"]?.done
  );

  useEffect(() => {
    if (!moveDoneForReveal) {
      if (moveRevealTimerRef.current != null) {
        window.clearTimeout(moveRevealTimerRef.current);
        moveRevealTimerRef.current = null;
      }
      setShowMoveClosure(false);
      return;
    }
    if (pendingMoveRevealRef.current) {
      setShowMoveClosure(false);
      moveRevealTimerRef.current = window.setTimeout(() => {
        pendingMoveRevealRef.current = false;
        setShowMoveClosure(true);
        moveRevealTimerRef.current = null;
      }, 700);
      return () => {
        if (moveRevealTimerRef.current != null) {
          window.clearTimeout(moveRevealTimerRef.current);
          moveRevealTimerRef.current = null;
        }
      };
    }
    setShowMoveClosure(true);
  }, [moveDoneForReveal]);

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
      return;
    }
    let cancelled = false;
    dirtyItemsRef.current.clear();
    setReflectionSyncOffline(false);
    const local = loadDayCompletions(userId, chartId, dayKey);
    completionsRef.current = local;
    setCompletions(local);
    const keys = weekKeysSig.split("|");
    const from = keys[0];
    const to = keys[6];
    (async () => {
      try {
        const weekRes = await api.listProtocolCompletions(userId, chartId, { from, to });
        if (cancelled) return;
        const byDay = new Map<string, typeof weekRes.items>();
        for (const row of weekRes.items || []) {
          const list = byDay.get(row.day) || [];
          list.push(row);
          byDay.set(row.day, list);
        }
        const baseForToday = completionsRef.current;
        const dirty = dirtyItemsRef.current;
        const todayRows = (byDay.get(dayKey) || []).filter(
          (row) => !dirty.has(row.item_id)
        );
        const merged = mergeServerCompletions(baseForToday, todayRows);
        completionsRef.current = merged;
        setCompletions(merged);
        saveDayCompletions(userId, chartId, dayKey, merged);

        for (const [d, rows] of Array.from(byDay.entries())) {
          if (d === dayKey) continue;
          const base = loadDayCompletions(userId, chartId, d);
          const m = mergeServerCompletions(base, rows);
          saveDayCompletions(userId, chartId, d, m);
        }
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
      if (kind === "move" && !next[itemId]?.done) {
        setNoteFieldOpen(false);
        pendingMoveRevealRef.current = false;
        setMoveCheckPulse(false);
      }
      if (kind === "move" && next[itemId]?.done) {
        pendingMoveRevealRef.current = true;
        setMoveCheckPulse(true);
        if (movePulseTimerRef.current != null) window.clearTimeout(movePulseTimerRef.current);
        movePulseTimerRef.current = window.setTimeout(() => {
          setMoveCheckPulse(false);
          movePulseTimerRef.current = null;
        }, 520);
      }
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
  // Moon gate copy is the Move. The daily signal can switch to the Sun, so it is not the headline.
  const moveText = moonMove?.headline || localizeMove(indication, t);
  const whyText = localizeWhy(indication, t);
  const whyLayers = whyPlainLayers(indication, t);
  const whyLead = whyLayers.lead;
  // When the Space action is already the Move headline, Why this keeps only the rationale.
  // A leftover Space micro that is not today's Move is not a Why this lead either.
  // Both branches withhold the lead: do not reprint today's hero to fill the slot.
  const spaceMicro = localizeMicro(indication, t);
  const spaceMicroLead = spaceMicro && spaceMicro.trim() === moveText.trim() ? "" : "";
  const driverLines = localizeDrivers(indication, t);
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
  const showUpStartDay = showUpStartDayFromCreatedAt(createdAt, protocolsTz);
  const firstShowUpWeek = Boolean(
    showUpStartDay && weekKeys[0] && showUpStartDay >= weekKeys[0]
  );
  const noveltyYear =
    noveltyDay && /^\d{4}-/.test(noveltyDay)
      ? Number(noveltyDay.slice(0, 4))
      : new Date().getFullYear();
  const skyPick = skyCompletesPick(bridgedChannels, noveltyDay);
  const skyParts = skyPick
    ? skyCompletesParts(skyPick.lead, t, noveltyDay, locale, noveltyYear)
    : null;
  // Missing Moon gate keeps the current headline and hides the supporting line.
  const supportingText = moonMove?.support || "";
  const hideBottomAside = !supportingText.trim();
  const typeLabel = moonMoveTypeLabel(natalType);
  const typeLine = moonMoveTypeLine(moonGate, locale, natalType);
  const savedMoveNote = (moveNote || "").trim();
  const showMoveNoteField = noteFieldOpen || Boolean(savedMoveNote);
  const skyBridgeHighlights = skyBridgeHighlightChannels(bridgedChannels, noveltyDay);

  const moveCard = (
    <div
      id="main-action"
      className={`today-move-card scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] p-5 sm:p-6 ${
        moveDone ? "today-move-achieved" : ""
      }`}
      data-testid="main-action"
      data-achieved={moveDone ? "true" : "false"}
    >
      {(() => {
        const canTap = Boolean(userId && chartId);
        return (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3">
            <div className="col-span-2">
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-growth">
                {t("today.moveForToday")}
              </h3>
              <p
                className="display-serif text-[26px] sm:text-[28px] leading-[1.16] text-fg"
                data-testid="main-action-text"
              >
                {moveText}
              </p>
            </div>

            {hideBottomAside ? null : (
              <aside
                id="main-action-status"
                className="col-span-2"
                data-testid="main-action-status"
                aria-label={supportingText}
              >
                <p
                  className={`w-full text-sm leading-relaxed text-fg-secondary ${moveDone ? "opacity-[0.85]" : ""}`}
                  data-testid="main-action-weather-meaning"
                >
                  {supportingText}
                </p>
              </aside>
            )}

            {typeLine && typeLabel ? (
              <div className="col-span-2">
                <div
                  className="rounded-xl border border-border bg-canvas px-3 py-2.5"
                  data-testid="today-move-type-block"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                    {t("today.moveTypeAs", { type: typeLabel })}
                    {natalStrategy ? (
                      <span className="font-normal normal-case tracking-normal text-fg-muted">
                        {" "}· {natalStrategy}
                      </span>
                    ) : null}
                  </p>
                  <p
                    className="mt-0.5 text-sm leading-relaxed text-fg"
                    data-testid="today-move-type-line"
                  >
                    {typeLine}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="today-move-complete-divider col-span-2 flex flex-col gap-3 border-t border-border pt-4 mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!canTap}
                  aria-pressed={moveDone}
                  aria-label={t("today.iDidIt")}
                  data-testid="today-move-done"
                  data-done={moveDone ? "true" : "false"}
                  data-just-checked={moveCheckPulse ? "true" : "false"}
                  onClick={() =>
                    persistToggle(moveId, moveText || t("today.move"))
                  }
                  className={`today-move-done-btn today-done-pill inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${!canTap ? "opacity-50" : ""}`}
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="none" aria-hidden>
                    <path
                      className="today-move-check-draw"
                      d="M4.5 10.5 8.2 14.2 15.5 6.2"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{moveDone ? t("today.move.done") : t("today.move.markDone")}</span>
                </button>
              </div>
              {moveDone ? (
                showMoveClosure ? (
                <div
                  className="today-move-closure-in w-full"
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
                          {moveReflection ? null : (
                            <p className="type-caption text-fg-secondary">
                              {t("today.reflection.prompt")}
                            </p>
                          )}
                          <div
                            className="mt-1.5 flex flex-nowrap items-center gap-2"
                            role="group"
                            aria-label={t("today.reflection.prompt")}
                          >
                            {moveReflection === "stretched" ? null : (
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
                              className="today-move-reflect-chip inline-flex min-h-11 items-center justify-center bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                            >
                              <span
                                className={`inline-flex h-[29px] items-center justify-center gap-1.5 rounded-full border px-3 text-xs transition ${
                                  moveReflection === "aligned"
                                    ? "border-growth bg-growth text-fg-inverse font-semibold shadow-sm"
                                    : "border-border bg-elevated text-fg-secondary font-medium hover:border-growth hover:text-fg"
                                }`}
                              >
                                {moveReflection === "aligned" ? (
                                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                ) : null}
                                <span>{t("today.reflection.aligned")}</span>
                              </span>
                            </button>
                            )}
                            {moveReflection === "aligned" ? null : (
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
                              className="today-move-reflect-chip inline-flex min-h-11 items-center justify-center bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                            >
                              <span
                                className={`inline-flex h-[29px] items-center justify-center gap-1.5 rounded-full border px-3 text-xs transition ${
                                  moveReflection === "stretched"
                                    ? "border-energy bg-energy text-[#1c201d] font-semibold shadow-sm"
                                    : "border-border bg-elevated text-fg-secondary font-medium hover:border-energy hover:text-fg"
                                }`}
                              >
                                {moveReflection === "stretched" ? (
                                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                ) : null}
                                <span>{t("today.reflection.stretched")}</span>
                              </span>
                            </button>
                            )}
                            {showMoveNoteField ? null : (
                              <>
                                <span className="text-xs text-fg-muted" aria-hidden>
                                  ·
                                </span>
                                <button
                                  type="button"
                                  data-testid="today-move-note-add"
                                  className="inline-flex min-h-11 items-center text-sm text-fg-secondary underline-offset-2 hover:underline"
                                  onClick={() => setNoteFieldOpen(true)}
                                >
                                  {moveReflection ? t("today.moveNoteAfter") : t("today.moveNoteAdd")}
                                </button>
                              </>
                            )}
                          </div>
                          {moveReflection ? (
                            <p
                              data-testid="today-move-reflection-echo"
                              className="mt-2 text-[13px] leading-relaxed text-fg-secondary"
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
                          className="mt-0.5 w-full rounded-lg border border-border bg-sunken px-2.5 py-1.5 text-base sm:text-xs text-fg placeholder:text-fg-muted disabled:opacity-50"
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
                        ) : null}
                      </div>
                      ) : null
                    ) : null}
                    <div className="w-full">
                      {whyLead || whyText || spaceMicroLead || driverLines.length || whyLayers.chartLines.length || (skyPick && skyParts) ? (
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
                          {recallCopy && !moveReflection ? (
                            <div
                              className="mt-3 rounded-xl border border-border bg-canvas px-3 py-2.5"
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
                          {skyBridgeHighlights.length === 1 ? (
                            <div
                              className="mt-3 flex flex-col items-start gap-2"
                              data-testid="today-sky-bridge-highlights"
                            >
                              {skyBridgeHighlights.map((channel) => {
                                const label = skyBridgeHighlightLabel(channel, noveltyDay, t);
                                return (
                                  <button
                                    key={bridgeChannelTestId(channel.gates)}
                                    type="button"
                                    data-testid={`today-sky-bridge-highlight-${bridgeChannelSlug(channel.gates)}`}
                                    className="today-sky-bridge-chip inline-flex min-h-11 max-w-full items-center rounded-lg border border-border bg-growth-soft px-2.5 py-1 text-left text-xs text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                    onClick={() => {
                                      if (onOpenSkyDetails) onOpenSkyDetails(bridgeChannelTestId(channel.gates));
                                    }}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          ) : skyBridgeHighlights.length > 1 ? (
                            <div
                              className="today-sky-bridge-group mt-3 px-3 py-2.5"
                              data-testid="today-sky-bridge-highlights"
                              data-grouped="true"
                            >
                              <p
                                className="mb-2 text-xs font-semibold uppercase tracking-wide text-growth-ink"
                                data-testid="today-sky-bridge-highlights-label"
                              >
                                {skyBridgeHighlightGroupedLabel(t)}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                {skyBridgeHighlights.map((channel) => {
                                  const chip = skyBridgeHighlightGroupedChip(channel, noveltyDay, t);
                                  return (
                                    <button
                                      key={bridgeChannelTestId(channel.gates)}
                                      type="button"
                                      data-testid={`today-sky-bridge-highlight-${bridgeChannelSlug(channel.gates)}`}
                                      className="today-sky-bridge-chip inline-flex min-h-11 max-w-full items-center rounded-lg border border-border bg-canvas px-2.5 py-1 text-left text-xs text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                      onClick={() => {
                                        if (onOpenSkyDetails) onOpenSkyDetails(bridgeChannelTestId(channel.gates));
                                      }}
                                    >
                                      <span>{chip.name}</span>
                                      {chip.suffix ? (
                                        <span className="ml-1 text-xs font-normal text-fg-muted">
                                          {chip.suffix}
                                        </span>
                                      ) : null}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ) : null}
          {skyPick && skyParts ? (
            <div
              id="today-sky-completes"
              className="mt-3 border-t border-border pt-3"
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
                              <div className="mt-3.5 rounded-[10px] border border-border bg-sunken px-3 py-2.5">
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
      {literacyCoach ? <div>{literacyCoach}</div> : null}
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
        return (
          <aside
            id="hd-fact-of-the-day"
            className="today-hd-fact scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-2xl border border-border bg-elevated px-5 py-4"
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

      {indication.kit_item && !indication.kit_placeholder ? (
        (() => {
          const kit = indication.kit_item;
          return (
            <div className={KIT_CARD} data-testid="today-kit-line">
              <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
              <p className="mt-1 type-body text-fg">
                {kit.name}
                {kit.dose ? <span className="ml-1.5 font-normal text-fg">· {kit.dose}</span> : null}
              </p>
              {kitFeedback ? (
                <p className="mt-1 type-caption text-fg" role="status">{kitFeedback}</p>
              ) : null}
              <Link href="/biohack#stack" className={`${KIT_CTA} min-h-11`}>
                {t("today.kitPickCta")}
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
            </div>
          );
        })()
      ) : indication.kit_usual_applies ? (
        <div className={KIT_CARD} data-testid="today-usual-applies">
          <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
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
          <Link href="/biohack#stack" className={KIT_CTA}>
            {t("today.kitPickCta")}
          </Link>
        </div>
      ) : (
        <div data-testid="today-empty-kit-slot">
          {!protocolsUnlocked ? (
            <div className={KIT_CARD}>
              <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
              <p className="mt-1 type-body text-fg">{t("today.kitSetupEmpty")}</p>
              <Link href="/biohack" className={`${KIT_CTA} min-h-11`} data-testid="today-kit-placeholder">
                {t("today.kitPickCta")}
              </Link>
            </div>
          ) : inventoryStatus === "unknown" ? (
            <div className={KIT_CARD} data-testid="today-kit-setup-wait">
              <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
              <p className="mt-1 type-body text-fg">{t("today.kitSetupWait")}</p>
            </div>
          ) : inventoryStatus === "error" ? (
            <div className={KIT_CARD} data-testid="today-kit-setup-error">
              <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
              <p className="mt-1 type-body text-fg">{t("today.kitSetupLoadError")}</p>
              {onRetryInventory ? (
                <button
                  type="button"
                  onClick={onRetryInventory}
                  className={KIT_CTA}
                  data-testid="today-kit-setup-retry"
                >
                  {t("today.kitSetupRetry")}
                </button>
              ) : null}
            </div>
          ) : inventoryCount === 0 && userId && !kitSetupDismissed && onAddToKit && firstShowUpWeek ? (
            <div className={KIT_CARD} data-testid="today-kit-setup">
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
                    className="type-chip rounded-full border border-border bg-sunken px-2.5 py-1 text-fg hover:border-fg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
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
            <div className={KIT_CARD} data-testid="today-kit-placeholder-wrap">
              {kitFeedback ? (
                <p className="mb-1.5 type-caption text-fg" role="status">{kitFeedback}</p>
              ) : null}
              <p className="type-chip uppercase tracking-wide text-fg">{t("today.kitPick")}</p>
              <p className="mt-1 type-body text-fg">
                {inventoryCount > 0 ? t("today.kitSetupNoMatch") : t("today.kitSetupEmpty")}
              </p>
              <Link
                href={inventoryCount > 0 ? "/biohack#stack" : "/biohack#shelf"}
                className={`${KIT_CTA} min-h-11`}
                data-testid="today-kit-placeholder"
              >
                {t("today.kitPickCta")}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Quiet disclaimer, centered under Block 4. */}
      <p
        className="mt-4 border-t border-border pt-4 text-center type-caption leading-relaxed text-fg-secondary"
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
    </div>
  );
}
