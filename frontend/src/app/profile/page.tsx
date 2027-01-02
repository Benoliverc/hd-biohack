"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, SavedChartRow, type TransitOverlay } from "@/lib/api";
import { skyMarks, type TodaySkyStatus } from "@/lib/chartTodaySky";
import { useI18n } from "@/lib/i18n";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";
import { useApp } from "@/lib/store";
import { AddPersonSheet } from "@/components/AddPersonSheet";
import { BirthDateInput } from "@/components/BirthDateInput";
import { CityPicker } from "@/components/CityPicker";
import { FirstRunChartForm, type FirstRunBirth } from "@/components/FirstRunChartForm";
import type { DeepDiveDomain } from "@/components/ChartDeepDive";
import { ChartBodygraph } from "@/components/ChartBodygraph";
import { ChartUtilityBar } from "@/components/ChartUtilityBar";
import { ChartInspectorPanel, ChartVisualKeyModal } from "@/components/ChartInspectorPanel";
import { ChartProposalTabs } from "@/components/ChartProposalTabs";
import { ChartRelationalBridgeCard } from "@/components/ChartRelationalBridgeCard";
import {
  buildRelationalBridgeSummary,
  type RelationalBridgeChip,
} from "@/lib/chartCircleBridge";
import {
  CHANNEL_NAMES,
  joiningGates,
} from "@/lib/bodygraphGeometryV2";
import {
  normalizeActiveChannels,
  type ChartMapLayer,
  type ChartSelection,
  type ChartTab,
} from "@/lib/chartBodygraphInteractive";
import "./chart-field-notes.css";
import "@/components/mind-style.css";
import "@/components/welcome-story.css";
import { ChartWelcomeStory } from "@/components/ChartWelcomeStory";
import {
  readWelcomeStorySeen,
  writeWelcomeStorySeen,
  type WelcomeStorySlide,
} from "@/lib/welcomeStoryCopy";
import { variableArrowsFromChart } from "@/lib/chartVariables";
import { chartHeaderCross } from "@/lib/incarnationCross";
import { ShareBaselineButton } from "@/components/share/ShareBaselineButton";
import { graphFromChart } from "@/lib/share/graphFromChart";
import {
  ChartAccountSkeleton,
  ChartFormSkeleton,
  ChartSkeleton,
} from "@/components/PageSkeleton";
import { formatTimezoneLabel, toTimeInputValue } from "@/lib/timezone";
import { useBaselineDayClock } from "@/lib/useBaselineDayClock";
import { displayType, type CenterKey, type DisplayLocale } from "@/lib/hdCore";
import { youChipLabel } from "@/lib/youChipLabel";
import { chartVoiceName } from "@/lib/chartVoice";
import { writeChartTypeOpenIfNull } from "@/lib/chartTypeOpen";
import { writeSoulLastPersonId } from "@/lib/soulLastSelected";
import {
  NAV_RESET_EVENT,
  resetWindowScrollToTop,
} from "@/lib/primaryTabScroll";
import {
  chartUrlAfterPersonSwitch,
  personIdForChartSwitch,
} from "@/lib/chartPersonQuery";
import {
  MAX_RECENT_SWITCHER_PEOPLE,
  partitionChartQuickSwitchRows,
  readChartRecentPersonIds,
  recordChartRecentPersonId,
  writeChartRecentPersonIds,
} from "@/lib/chartRecentPeople";
import { formatBirthStamp } from "@/lib/chartDrawingTimeline";

const FirstChartDrawing = dynamic(
  () => import("@/components/FirstChartDrawing").then((m) => m.FirstChartDrawing),
  { ssr: false },
);

type Chart = Record<string, unknown>;
type BusyMode = "preview" | "save" | null;
type ViewMode = "saved" | "preview" | null;
type SaveAs = "self" | "friend";

type FormSnapshot = {
  birthDate: string;
  birthTime: string;
  birthCity: string;
  lat: number | null;
  lon: number | null;
  timeUnknown: boolean;
};

const UNKNOWN_BIRTH_TIME = "12:00:00";

function effectiveBirthTime(birthTime: string, timeUnknown: boolean): string {
  if (timeUnknown) return UNKNOWN_BIRTH_TIME;
  return birthTime.length === 5 ? `${birthTime}:00` : birthTime;
}

function near(a: number | null, b: number | null, eps = 0.0001): boolean {
  if (a == null && b == null) return true;
  if (a == null || b == null) return false;
  return Math.abs(a - b) < eps;
}

function snapshotsEqual(a: FormSnapshot, b: FormSnapshot): boolean {
  return (
    a.birthDate === b.birthDate &&
    toTimeInputValue(a.birthTime) === toTimeInputValue(b.birthTime) &&
    a.birthCity.trim() === b.birthCity.trim() &&
    near(a.lat, b.lat) &&
    near(a.lon, b.lon) &&
    a.timeUnknown === b.timeUnknown
  );
}

const DEMO_BIRTH = {
  birthDate: "1948-04-09",
  birthTime: "00:05",
  birthCity: "Montreal, Canada",
  lat: 45.5017,
  lon: -73.5673,
  timezone: "America/Toronto",
} as const;

const MAX_PEOPLE = 10;

function isSelfRow(row: SavedChartRow): boolean {
  return row.slot_kind !== "friend";
}

/** People never fall back to "Me" — empty labels become the localized Person word. */
function friendChipLabel(row: SavedChartRow, personFallback: string): string {
  const label = (row.label || "").trim();
  if (!label || label.toLowerCase() === "me") return personFallback;
  return label;
}

const DEEP_SECTION_IDS = new Set([
  "deep-dive",
  "core",
  "centers",
  "channels",
  "activations",
  "planets",
]);

function motionScrollBehavior(): ScrollBehavior {
  if (typeof window.matchMedia !== "function") return "smooth";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function tabFromDomain(domain?: DeepDiveDomain | null): ChartTab {
  if (domain === "centers") return "centers";
  if (domain === "channels") return "channels";
  return "essentials";
}

function domainFromHash(hash: string): DeepDiveDomain | null {
  const h = hash.replace(/^#/, "");
  if (h === "core") return "core";
  if (h === "centers") return "centers";
  if (h === "channels") return "channels";
  if (h === "activations" || h === "planets") return "planets";
  return null;
}

/** True once Header + ChartSectionNav have published measured heights via inline CSS vars. */
function chartScrollMtMeasured(): boolean {
  const root = document.documentElement.style;
  return Boolean(root.getPropertyValue("--app-header-h").trim() && root.getPropertyValue("--chart-section-nav-h").trim());
}

function waitTwoFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

/** Wait until sticky stack heights are published and stable (avoids hash scroll race). */
async function waitForChartScrollMt(timeoutMs = 2500): Promise<void> {
  const start = performance.now();
  let lastNav = "";
  let stable = 0;
  while (performance.now() - start < timeoutMs) {
    const nav = document.documentElement.style.getPropertyValue("--chart-section-nav-h").trim();
    if (chartScrollMtMeasured()) {
      if (nav === lastNav && nav) stable += 1;
      else {
        lastNav = nav;
        stable = 0;
      }
      if (stable >= 2) {
        await waitTwoFrames();
        return;
      }
    }
    await waitTwoFrames();
  }
}

async function scrollChartSectionIntoView(
  targetId: string,
  behavior: ScrollBehavior = "smooth",
  opts?: { correctAfterSettle?: boolean; signal?: { cancelled: boolean } }
): Promise<void> {
  const alive = () => !opts?.signal?.cancelled;
  try {
    if (document.fonts?.ready) await document.fonts.ready;
  } catch {
    /* ignore */
  }
  if (!alive()) return;
  await waitForChartScrollMt();
  if (!alive()) return;
  await waitTwoFrames();
  if (!alive()) return;
  const go = (b: ScrollBehavior) => {
    document.getElementById(targetId)?.scrollIntoView({ behavior: b, block: "start" });
  };
  // Hash path: auto-only. Smooth + later auto-correct races (smooth finishes last, undershoots).
  if (opts?.correctAfterSettle) {
    go("auto");
    await new Promise((r) => window.setTimeout(r, 100));
    if (!alive()) return;
    await waitForChartScrollMt(800);
    if (!alive()) return;
    await waitTwoFrames();
    if (!alive()) return;
    go("auto");
    await new Promise((r) => window.setTimeout(r, 200));
    if (!alive()) return;
    go("auto");
    return;
  }
  go(behavior);
}

const CENTER_BY_SLUG = {
  head: "Head",
  ajna: "Ajna",
  throat: "Throat",
  g: "G",
  heart: "Heart",
  solar_plexus: "Solar_Plexus",
  sacral: "Sacral",
  spleen: "Spleen",
  root: "Root",
} as const satisfies Record<string, CenterKey>;

function centerKeyFromSlug(slug: string | null): CenterKey | null {
  if (!slug || !Object.prototype.hasOwnProperty.call(CENTER_BY_SLUG, slug)) return null;
  return CENTER_BY_SLUG[slug as keyof typeof CENTER_BY_SLUG];
}

function isCenterKey(value: string | null): value is CenterKey {
  return value != null && (Object.values(CENTER_BY_SLUG) as string[]).includes(value);
}

function slugFromCenterKey(key: CenterKey): string {
  const pair = (Object.entries(CENTER_BY_SLUG) as [string, CenterKey][]).find(([, center]) => center === key);
  return pair?.[0] ?? "head";
}

/** Name on Share My Baseline: first name, else a non-email given name. Never an email. */
function shareCardGivenName(
  user: { first_name?: string | null; display_name?: string | null } | null | undefined,
): string | null {
  const emailish = (value: string) => value.includes("@");
  const first = (user?.first_name || "").trim();
  if (first && !emailish(first)) return first;
  const display = (user?.display_name || "").trim();
  if (!display || emailish(display)) return null;
  const given = display.split(/\s+/)[0] || "";
  if (!given || emailish(given)) return null;
  return given;
}

function replaceCenterParam(slug: string | null) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set("center", slug);
  else url.searchParams.delete("center");
  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) window.history.replaceState(null, "", next);
}

function replacePersonParam(personId: number | null) {
  if (typeof window === "undefined") return;
  const next = chartUrlAfterPersonSwitch(
    window.location.pathname,
    window.location.search,
    window.location.hash,
    personId,
  );
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  // Pass null so Next's replaceState patch copies router state and updates useSearchParams.
  if (next !== current) window.history.replaceState(null, "", next);
}

function ProfilePage() {
  const { t, locale } = useI18n();
  const searchParams = useSearchParams();
  const personQueryRaw = Number(searchParams.get("person") || "");
  const requestedPersonId =
    Number.isFinite(personQueryRaw) && personQueryRaw > 0 ? personQueryRaw : null;
  // Open Chart (?person=) wins if both are present.
  const wantsNewPerson =
    requestedPersonId == null && searchParams.get("new") === "person";
  const wantsEditYou =
    requestedPersonId == null && searchParams.get("edit") === "me";
  const {
    user,
    usersLoading,
    usersError,
    ensureUser,
    refreshUsers,
    setNatalChart,
    natalChartId,
    natalBindingLoading,
    biohackingUnlocked,
  } = useApp();
  const { dayKey: baselineDayKey } = useBaselineDayClock(user?.preferred_timezone);
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [savedTimeUnknown, setSavedTimeUnknown] = useState(false);
  /** time_unknown of the last unsaved preview calculation (drives the Environment approximate mark). */
  const [previewTimeUnknown, setPreviewTimeUnknown] = useState(false);
  const [birthCity, setBirthCity] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [chart, setChart] = useState<Chart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyMode, setBusyMode] = useState<BusyMode>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(null);
  const [savedForm, setSavedForm] = useState<FormSnapshot | null>(null);
  const [hydratedUserId, setHydratedUserId] = useState<number | null>(null);
  const [savedPeople, setSavedPeople] = useState<SavedChartRow[]>([]);
  /** Local selection used for upsert — independent of store race/clear. */
  const [editingChartId, setEditingChartId] = useState<number | null>(null);
  const [todaySkyOverlay, setTodaySkyOverlay] = useState<TransitOverlay | null>(null);
  const [todaySkyStatus, setTodaySkyStatus] = useState<TodaySkyStatus>("unavailable");
  const [skyRefreshNonce, setSkyRefreshNonce] = useState(0);
  const todaySkyChartId =
    viewMode === "saved" && editingChartId != null ? editingChartId : null;
  const [seenSkyChartId, setSeenSkyChartId] = useState<number | null>(todaySkyChartId);
  let skyOverlayForChart = todaySkyOverlay;
  let skyStatusForChart = todaySkyStatus;
  if (seenSkyChartId !== todaySkyChartId) {
    const nextStatus: TodaySkyStatus = todaySkyChartId == null ? "unavailable" : "loading";
    setSeenSkyChartId(todaySkyChartId);
    setTodaySkyOverlay(null);
    setTodaySkyStatus(nextStatus);
    skyOverlayForChart = null;
    skyStatusForChart = nextStatus;
  }
  const [friendName, setFriendName] = useState("");
  const [saveAs, setSaveAs] = useState<SaveAs>("self");
  /** People charts only: person | partner relationship label. */
  const [personRole, setPersonRole] = useState<"person" | "partner">("person");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [chartsLoadError, setChartsLoadError] = useState<string | null>(null);
  const [chartsRetryNonce, setChartsRetryNonce] = useState(0);
  const [pendingConfirm, setPendingConfirm] = useState<{
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [personEditorOpen, setPersonEditorOpen] = useState(true);
  const [recentPersonIds, setRecentPersonIds] = useState<number[]>([]);
  const [morePeopleOpen, setMorePeopleOpen] = useState(false);
  const peopleFormRef = useRef<HTMLDivElement | null>(null);
  const confirmCancelRef = useRef<HTMLButtonElement | null>(null);
  const userId = user?.id ?? null;

  useDialogFocusReturn(Boolean(pendingConfirm));

  useEffect(() => {
    if (!pendingConfirm) return;
    confirmCancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPendingConfirm(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pendingConfirm]);

  useEffect(() => {
    setRecentPersonIds(userId != null ? readChartRecentPersonIds(userId) : []);
    setMorePeopleOpen(false);
  }, [userId]);

  useEffect(() => {
    if (userId == null || viewMode !== "saved" || editingChartId == null) return;
    const next = recordChartRecentPersonId(
      readChartRecentPersonIds(userId),
      editingChartId,
    );
    writeChartRecentPersonIds(userId, next);
    setRecentPersonIds(next);
  }, [userId, editingChartId, viewMode]);

  /** True after a You natal is first saved in this session — drives the first-run reveal. */
  const [firstRunYouReveal, setFirstRunYouReveal] = useState(false);
  /** First-chart ink ritual for this session's You save. Not persisted. */
  const [firstChartDrawing, setFirstChartDrawing] = useState(false);
  const drawingRevealFocusRef = useRef(false);
  const [welcomeStoryOpen, setWelcomeStoryOpen] = useState(false);
  const [welcomeStorySlide, setWelcomeStorySlide] = useState<WelcomeStorySlide>(0);
  const [welcomeStorySeen, setWelcomeStorySeen] = useState(true);
  const autoOpenedWelcomeRef = useRef(false);
  /** True while DEMO_BIRTH is loaded into the form (never implied as "your" chart). */
  const [demoBirthActive, setDemoBirthActive] = useState(false);
  const [p1Tab, setP1Tab] = useState<ChartTab>("essentials");
  const [chartTabResetSeq, setChartTabResetSeq] = useState(0);
  const [defEssayExpandToken, setDefEssayExpandToken] = useState(0);
  const [crossExpandToken, setCrossExpandToken] = useState(0);
  const [planetsExpandToken, setPlanetsExpandToken] = useState(0);
  const [centerExpandRequest, setCenterExpandRequest] = useState<{ center: CenterKey; seq: number } | null>(null);
  const [channelExpandRequest, setChannelExpandRequest] = useState<{ key: string; seq: number } | null>(null);
  const desktopInspectorRef = useRef<HTMLDivElement>(null);
  const [p1Selection, setP1Selection] = useState<ChartSelection | null>(() => {
    const initialCenter = centerKeyFromSlug(searchParams.get("center"));
    return initialCenter ? { kind: "center", center: initialCenter } : null;
  });
  const [visualKeyOpen, setVisualKeyOpen] = useState(false);
  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const layerQuery = searchParams.get("layer");
  const [skyLayerOn, setSkyLayerOn] = useState(() => layerQuery === "sky");
  const [p1CenterFilter, setP1CenterFilter] = useState<"all" | "defined" | "open">("all");
  const [mapLayer, setMapLayer] = useState<ChartMapLayer>(() =>
    layerQuery === "sky" ? "sky" : "chart",
  );
  const [activeBridgeChipId, setActiveBridgeChipId] = useState<string | null>(null);
  const [showAllBridges, setShowAllBridges] = useState(false);
  const selectedCenter: CenterKey | null =
    p1Selection?.kind === "center" ? p1Selection.center : null;
  const centerQuery = searchParams.get("center");
  const centerSearchKey = searchParams.toString();
  const appliedCenterSearch = useRef<string | null>(null);
  const appliedLayerSearchRef = useRef<string | null>(null);
  const hadChartRef = useRef(false);
  const peopleFetchGen = useRef(0);
  /** Imperative selection for async refreshPeopleOnOpen (avoid stale Me overwrite after create). */
  const editingChartIdRef = useRef<number | null>(null);
  const viewModeRef = useRef<ViewMode>(null);
  /** Latched new-person intent: wins the race with Me hydration and collapse. */
  const newPersonIntentRef = useRef(false);
  const appliedNewPersonQueryRef = useRef(false);
  const personNameInputRef = useRef<HTMLInputElement>(null);
  /** Latched edit-You intent: wins the same collapse/hydration race. Not new-person. */
  const editYouIntentRef = useRef(false);
  const appliedEditYouQueryRef = useRef(false);
  /** After a switcher pick, ignore a stale ?person= until the query value changes. */
  const chartPersonPickRef = useRef(false);
  const lastPersonQueryRef = useRef<number | null | undefined>(undefined);
  const timeUnknownInputRef = useRef<HTMLInputElement>(null);
  const birthDateInputRef = useRef<HTMLInputElement>(null);
  const birthDateFocusPendingRef = useRef(false);

  useEffect(() => {
    if (!personEditorOpen || !birthDateFocusPendingRef.current) return;
    birthDateFocusPendingRef.current = false;
    birthDateInputRef.current?.focus();
  }, [personEditorOpen]);

  const formReady = Boolean(user && hydratedUserId === user.id && !natalBindingLoading);

  // Latch URL intent before the hydrate effect (same commit, earlier in declaration order).
  useEffect(() => {
    if (requestedPersonId != null) {
      appliedNewPersonQueryRef.current = false;
      appliedEditYouQueryRef.current = false;
      editYouIntentRef.current = false;
      return;
    }
    if (searchParams.get("new") === "person") {
      newPersonIntentRef.current = true;
    }
    if (searchParams.get("edit") === "me") {
      editYouIntentRef.current = true;
    } else {
      editYouIntentRef.current = false;
      appliedEditYouQueryRef.current = false;
    }
  }, [requestedPersonId, searchParams]);

  useEffect(() => {
    if (!chart) return;
    if (appliedCenterSearch.current === centerSearchKey) return;
    appliedCenterSearch.current = centerSearchKey;
    const c = centerKeyFromSlug(centerQuery);
    setP1Selection(c ? { kind: "center", center: c } : null);
  }, [chart, centerSearchKey, centerQuery]);

  useEffect(() => {
    if (!chart) return;
    if (appliedLayerSearchRef.current === centerSearchKey) return;
    appliedLayerSearchRef.current = centerSearchKey;
    if (layerQuery === "sky") {
      setMapLayer("sky");
      setSkyLayerOn(true);
    }
  }, [chart, centerSearchKey, layerQuery]);

  const refreshPeople = useCallback(async (userId: number) => {
    const rows = await api.charts(userId);
    setSavedPeople(rows);
    return rows;
  }, []);

  const applyDemoBirth = useCallback(() => {
    setBirthDate(DEMO_BIRTH.birthDate);
    setBirthTime(DEMO_BIRTH.birthTime);
    setTimeUnknown(false);
    setSavedTimeUnknown(false);
    setBirthCity(DEMO_BIRTH.birthCity);
    setLat(DEMO_BIRTH.lat);
    setLon(DEMO_BIRTH.lon);
    setTimezone(DEMO_BIRTH.timezone);
    setChart(null);
    setViewMode(null);
    setSavedForm(null);
    setEditingChartId(null);
    editingChartIdRef.current = null;
    viewModeRef.current = null;
    setDemoBirthActive(true);
    setPersonEditorOpen(true);
  }, []);

  const clearDemoBirth = useCallback(() => {
    setBirthDate("");
    setBirthTime("");
    setTimeUnknown(false);
    setSavedTimeUnknown(false);
    setBirthCity("");
    setLat(null);
    setLon(null);
    setTimezone(null);
    setChart(null);
    setViewMode(null);
    setSavedForm(null);
    setEditingChartId(null);
    editingChartIdRef.current = null;
    viewModeRef.current = null;
    setDemoBirthActive(false);
    setPersonEditorOpen(true);
  }, []);

  const applyRow = useCallback(
    (latest: SavedChartRow, opts?: { bindStore?: boolean }) => {
      newPersonIntentRef.current = false;
      const c = (latest.chart || {}) as Chart;
      const nextDate = latest.birth_date || "";
      const nextTime = toTimeInputValue(latest.birth_time) || "";
      const nextCity = latest.birth_city || "";
      const nextLat =
        typeof latest.lat === "number"
          ? latest.lat
          : typeof c.lat === "number"
            ? c.lat
            : null;
      const nextLon =
        typeof latest.lon === "number"
          ? latest.lon
          : typeof c.lon === "number"
            ? c.lon
            : null;
      const nextTz =
        (typeof latest.timezone === "string" && latest.timezone) ||
        (typeof c.timezone === "string" ? c.timezone : null);
      const kind: SaveAs = latest.slot_kind === "friend" ? "friend" : "self";
      const bindStore = opts?.bindStore ?? true;
      setDemoBirthActive(false);

      const nextUnknown = latest.time_unknown === true;
      setBirthDate(nextDate);
      setBirthTime(nextTime);
      setTimeUnknown(nextUnknown);
      setSavedTimeUnknown(nextUnknown);
      setBirthCity(nextCity);
      setLat(nextLat);
      setLon(nextLon);
      setTimezone(nextTz);
      setChart(c);
      setEditingChartId(latest.id);
      editingChartIdRef.current = latest.id;
      viewModeRef.current = "saved";
      if (bindStore) {
        setNatalChart({
          id: latest.id,
          label: latest.label || "Me",
          birth_city: nextCity,
          birth_date: nextDate,
          birth_time: latest.birth_time,
          time_unknown: nextUnknown,
          timezone: nextTz,
          slot_kind: latest.slot_kind,
        });
      }
      setViewMode("saved");
      setSavedForm({
        birthDate: nextDate,
        birthTime: nextTime,
        birthCity: nextCity,
        lat: nextLat,
        lon: nextLon,
        timeUnknown: nextUnknown,
      });
      setSaveAs(kind);
      // You: leave name empty so "Save as new friend" cannot reuse "Me".
      // Friend: use label (never fall back to "Me").
      setFriendName(kind === "friend" ? (latest.label || "").trim() : "");
      setPersonRole(
        kind === "friend" && latest.role === "partner" ? "partner" : "person"
      );
    },
    [setNatalChart]
  );

  const pickPreferredRow = useCallback(
    (rows: SavedChartRow[], preferId: number | null) => {
      if (preferId != null) {
        const match = rows.find((r) => r.id === preferId);
        if (match) return match;
      }
      const self = rows.find((r) => isSelfRow(r));
      return self ?? rows[0] ?? null;
    },
    []
  );

  // Hydrate form + people list once store natal bind has settled for this user.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) {
        setHydratedUserId(null);
        setEditingChartId(null);
        editingChartIdRef.current = null;
        viewModeRef.current = null;
        return;
      }
      // Wait so we do not lock empty form while /charts is still in flight in the store.
      if (natalBindingLoading) return;
      if (hydratedUserId === user.id) return;

      const gen = ++peopleFetchGen.current;
      setBirthDate("");
      setBirthTime("");
      setTimeUnknown(false);
      setSavedTimeUnknown(false);
      setBirthCity("");
      setLat(null);
      setLon(null);
      setTimezone(null);
      setChart(null);
      setViewMode(null);
      setSavedForm(null);
      setError(null);
      setChartsLoadError(null);
      setSavedPeople([]);
      setEditingChartId(null);
      editingChartIdRef.current = null;
      viewModeRef.current = null;

      try {
        const rows = await refreshPeople(user.id);
        if (cancelled || peopleFetchGen.current !== gen) return;
        setChartsLoadError(null);
        if (!rows.length) {
          // Leave birth fields empty — demo only via labeled "Try demo chart" control.
          setDemoBirthActive(false);
          setHydratedUserId(user.id);
          return;
        }
        // New-person intent wins: keep the saved list; when Me exists and user can add people,
        // keep Me visible behind the AddPersonSheet modal instead of blanking the screen.
        if (newPersonIntentRef.current) {
          setDemoBirthActive(false);
          const youRow = rows.find((r) => isSelfRow(r));
          if (biohackingUnlocked && youRow) {
            applyRow(youRow);
          } else {
            setPersonEditorOpen(true);
          }
          setHydratedUserId(user.id);
          return;
        }
        const preferred = pickPreferredRow(rows, requestedPersonId ?? natalChartId);
        if (preferred && requestedPersonId != null && preferred.id === requestedPersonId) {
          applyRow(preferred, { bindStore: preferred.slot_kind !== "friend" });
        }
        // Edit-You intent: apply You (not a last-bound person) and keep the editor open.
        if (editYouIntentRef.current) {
          const youRow = rows.find((r) => isSelfRow(r));
          if (youRow) applyRow(youRow);
          setPersonEditorOpen(true);
          setHydratedUserId(user.id);
          return;
        }
        // No You yet: leave fields empty for first-run. Do not auto-apply a person chart.
        if (preferred && isSelfRow(preferred)) applyRow(preferred);
        setHydratedUserId(user.id);
      } catch (e) {
        if (!cancelled && peopleFetchGen.current === gen) {
          setChartsLoadError(e instanceof Error ? e.message : String(e));
          setHydratedUserId(user.id);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once per user after natal bind
  }, [
    user,
    hydratedUserId,
    natalBindingLoading,
    refreshPeople,
    applyRow,
    pickPreferredRow,
    chartsRetryNonce,
  ]);

  // Honor a new ?person= (Soul arrival, reload, or the query catching up after a switch).
  // A switcher pick sets chartPersonPickRef so a stale query cannot snap the chart back
  // while useSearchParams is still on the previous value (replaceState updates in a transition).
  useEffect(() => {
    if (lastPersonQueryRef.current !== requestedPersonId) {
      lastPersonQueryRef.current = requestedPersonId;
      chartPersonPickRef.current = false;
    }
  }, [requestedPersonId]);

  useEffect(() => {
    if (chartPersonPickRef.current) return;
    if (requestedPersonId == null) return;
    const row = savedPeople.find((r) => r.id === requestedPersonId);
    if (!row) return;
    if (editingChartId === row.id && viewMode === "saved") return;
    const bindStore = row.slot_kind !== "friend";
    applyRow(row, { bindStore });
  }, [requestedPersonId, savedPeople, editingChartId, viewMode, natalChartId, applyRow]);

  const hasNatalInList =
    natalChartId != null && savedPeople.some((r) => r.id === natalChartId);
  const resyncAttemptRef = useRef<string | null>(null);

  // If store bound a natal the people list missed (stale empty hydrate), pull once.
  useEffect(() => {
    if (!user) {
      resyncAttemptRef.current = null;
      return;
    }
    if (!formReady || natalBindingLoading || natalChartId == null) return;
    if (hasNatalInList) {
      resyncAttemptRef.current = null;
      return;
    }
    const token = `${user.id}:${natalChartId}`;
    if (resyncAttemptRef.current === token) return;
    resyncAttemptRef.current = token;

    let cancelled = false;
    const gen = ++peopleFetchGen.current;
    (async () => {
      try {
        const rows = await refreshPeople(user.id);
        if (cancelled || peopleFetchGen.current !== gen) return;
        if (!rows.length) return;
        const preferred = pickPreferredRow(rows, natalChartId);
        // Only auto-apply when we had no saved selection yet (DEMO / empty).
        // Use ref so a mid-flight create pin is respected across await.
        if (preferred && editingChartIdRef.current == null && !newPersonIntentRef.current) {
          if (editYouIntentRef.current) {
            const youRow = rows.find((r) => isSelfRow(r));
            if (youRow) applyRow(youRow);
          } else {
            applyRow(preferred);
          }
        }
      } catch {
        /* keep current UI */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    user,
    formReady,
    natalBindingLoading,
    natalChartId,
    hasNatalInList,
    editingChartId,
    refreshPeople,
    applyRow,
    pickPreferredRow,
  ]);

  const refreshPeopleOnOpen = useCallback(async () => {
    if (!user) return;
    try {
      const rows = await refreshPeople(user.id);
      if (!rows.length) return;
      // Use refs so a mid-flight create applyRow is not clobbered by stale Me preferred.
      const currentId = editingChartIdRef.current;
      const currentView = viewModeRef.current;
      if (editYouIntentRef.current) {
        const youRow = rows.find((r) => isSelfRow(r));
        if (
          youRow &&
          (currentId == null ||
            currentView !== "saved" ||
            Number(currentId) !== Number(youRow.id))
        ) {
          applyRow(youRow);
        }
        return;
      }
      if (currentId == null || !rows.some((r) => Number(r.id) === Number(currentId))) {
        const preferred = pickPreferredRow(rows, natalChartId ?? currentId);
        if (
          preferred &&
          (currentId == null || currentView !== "saved") &&
          !newPersonIntentRef.current
        ) {
          applyRow(preferred);
        }
      }
    } catch {
      /* keep current UI */
    }
  }, [user, refreshPeople, natalChartId, pickPreferredRow, applyRow]);

  // Reading mode: collapse birth tooling once a chart first appears; reopen if cleared.
  // New-person intent must not be collapsed behind Edit / switch person.
  // Edit-You intent (Today "Edit on Chart") must also win this shared collapse root.
  useEffect(() => {
    if (chart && !hadChartRef.current) {
      if (!newPersonIntentRef.current) setPersonEditorOpen(false);
      // Edit-You must win this shared collapse root (Today "Edit on Chart").
      if (editYouIntentRef.current) setPersonEditorOpen(true);
    }
    if (!chart) {
      setPersonEditorOpen(true);
    }
    hadChartRef.current = Boolean(chart);
  }, [chart]);

  const formNow: FormSnapshot = {
    birthDate,
    birthTime,
    birthCity,
    lat,
    lon,
    timeUnknown,
  };

  const formDirtyVsSaved = Boolean(savedForm && !snapshotsEqual(formNow, savedForm));

  // Surface the editor when something needs attention.
  useEffect(() => {
    if (error || formDirtyVsSaved) setPersonEditorOpen(true);
  }, [error, formDirtyVsSaved]);

  useEffect(() => {
    const apply = (scroll: boolean) => {
      const raw = window.location.hash.replace(/^#/, "");
      const fromHash = domainFromHash(raw);
      if (fromHash) {
        setP1Tab(tabFromDomain(fromHash));
        if (fromHash === "planets") setPlanetsExpandToken((v) => v + 1);
        if (scroll) {
          const scrollTarget = fromHash === "planets" ? "deep-dive-planets" : "deep-dive";
          void (async () => {
            await waitTwoFrames();
            await scrollChartSectionIntoView(scrollTarget, motionScrollBehavior());
          })();
        }
      } else if (raw === "mind-style" || raw === "mind-style-combined") {
        setP1Tab("mind_style");
        if (scroll) {
          void (async () => {
            await waitTwoFrames();
            await scrollChartSectionIntoView(raw, motionScrollBehavior());
          })();
        }
      } else if (
        raw.startsWith("deep-dive-") ||
        raw === "snapshot-definition" ||
        raw === "snapshot-incarnation-cross" ||
        raw === "snapshot-digestion"
      ) {
        setP1Tab("essentials");
        if (raw === "deep-dive-planets") setPlanetsExpandToken((v) => v + 1);
        if (raw === "deep-dive-definition" || raw === "snapshot-definition") {
          setDefEssayExpandToken((v) => v + 1);
        }
        if (
          raw === "snapshot-incarnation-cross" ||
          raw === "deep-dive-incarnation-cross"
        ) {
          setCrossExpandToken((v) => v + 1);
        }
        if (scroll) {
          const scrollTarget =
            raw === "snapshot-incarnation-cross"
              ? "deep-dive-incarnation-cross"
              : raw === "snapshot-definition"
                ? "deep-dive-definition"
                : raw;
          void (async () => {
            await waitTwoFrames();
            await scrollChartSectionIntoView(scrollTarget, motionScrollBehavior());
          })();
        }
      }
    };
    apply(false);
    const onHash = () => apply(true);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Avoid bfcache restoring a mid-page scroll before sticky heights exist.
  useEffect(() => {
    if (typeof window === "undefined" || !("scrollRestoration" in history)) return;
    const prev = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = prev;
    };
  }, []);

  const chartNavKey = `${viewMode ?? "none"}:${editingChartId ?? "unsaved"}`;
  const [seenNavKey, setSeenNavKey] = useState(chartNavKey);
  if (seenNavKey !== chartNavKey) {
    setSeenNavKey(chartNavKey);
    setSkyLayerOn(false);
    setMapLayer("chart");
    setP1CenterFilter("all");
    setP1Tab("essentials");
    setCenterExpandRequest(null);
    setChannelExpandRequest(null);
    setActiveBridgeChipId(null);
    setShowAllBridges(false);
    setP1Selection(null);
  }

  // After chart hydrates, honor deep-link hash once sticky stack heights are measured.
  useEffect(() => {
    if (!chart) return;
    const raw = window.location.hash.replace(/^#/, "");
    const fromHash = domainFromHash(raw);
    if (fromHash) {
      setP1Tab(tabFromDomain(fromHash));
      if (fromHash === "planets") setPlanetsExpandToken((v) => v + 1);
    } else if (raw === "mind-style" || raw === "mind-style-combined") {
      setP1Tab("mind_style");
    } else if (
      raw.startsWith("deep-dive-") ||
      raw === "snapshot-definition" ||
      raw === "snapshot-incarnation-cross" ||
      raw === "snapshot-digestion"
    ) {
      setP1Tab("essentials");
      if (raw === "deep-dive-planets") setPlanetsExpandToken((v) => v + 1);
      if (raw === "deep-dive-definition" || raw === "snapshot-definition") {
        setDefEssayExpandToken((v) => v + 1);
      }
      if (
        raw === "snapshot-incarnation-cross" ||
        raw === "deep-dive-incarnation-cross"
      ) {
        setCrossExpandToken((v) => v + 1);
      }
    }
    if (!raw) return;
    const targetId =
      fromHash === "planets"
        ? "deep-dive-planets"
        : raw === "snapshot-incarnation-cross"
          ? "deep-dive-incarnation-cross"
          : raw === "snapshot-definition"
            ? "deep-dive-definition"
            : DEEP_SECTION_IDS.has(raw)
              ? "deep-dive"
              : raw;
    let cancelled = false;
    void (async () => {
      await waitTwoFrames();
      if (cancelled) return;
      await scrollChartSectionIntoView(targetId, "auto", {
        correctAfterSettle: true,
        signal: { get cancelled() { return cancelled; } },
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, chartNavKey]);

  const onCityChange = (
    city: string,
    nextLat: number | null,
    nextLon: number | null,
    nextTz?: string | null
  ) => {
    setBirthCity(city);
    setLat(nextLat);
    setLon(nextLon);
    if (nextTz !== undefined) setTimezone(nextTz);
  };

  const selectedSavedRow =
    editingChartId != null
      ? savedPeople.find((r) => r.id === editingChartId) ?? null
      : null;
  const isNewPersonUi = editingChartId == null || viewMode !== "saved";
  const frozenSlot: SaveAs =
    selectedSavedRow?.slot_kind === "friend" ? "friend" : "self";
  const hasSelfSaved = savedPeople.some((r) => isSelfRow(r));

  const revealNewPersonForm = useCallback(() => {
    void (async () => {
      await waitTwoFrames();
      await scrollChartSectionIntoView("people-form", "auto", {
        correctAfterSettle: true,
      });
      personNameInputRef.current?.focus();
    })();
  }, []);

  const startNewPerson = useCallback(() => {
    newPersonIntentRef.current = true;
    setEditingChartId(null);
    editingChartIdRef.current = null;
    viewModeRef.current = null;
    setBirthDate("");
    setBirthTime("");
    setTimeUnknown(false);
    setSavedTimeUnknown(false);
    setBirthCity("");
    setLat(null);
    setLon(null);
    setTimezone(null);
    setChart(null);
    setViewMode(null);
    setSavedForm(null);
    setError(null);
    setFriendName("");
    setPersonRole("person");
    setSaveAs(biohackingUnlocked && hasSelfSaved ? "friend" : "self");
    setDemoBirthActive(false);
    setMorePeopleOpen(false);
    setPersonEditorOpen(true);
    revealNewPersonForm();
  }, [biohackingUnlocked, hasSelfSaved, revealNewPersonForm]);

  const openAddPerson = useCallback(() => {
    setMorePeopleOpen(false);
    if (biohackingUnlocked && savedPeople.some((r) => isSelfRow(r))) {
      newPersonIntentRef.current = false;
      setAddPersonOpen(true);
      return;
    }
    startNewPerson();
  }, [biohackingUnlocked, savedPeople, startNewPerson]);

  const handlePersonAdded = useCallback(
    async (created: SavedChartRow) => {
      newPersonIntentRef.current = false;
      setAddPersonOpen(false);
      setPersonEditorOpen(false);
      try {
        const activeUser = user ?? (await ensureUser());
        if (activeUser?.id) {
          const rows = await refreshPeople(activeUser.id);
          const fresh = rows.find((r) => Number(r.id) === Number(created.id)) ?? created;
          writeChartTypeOpenIfNull(activeUser.id, fresh.id);
          applyRow(fresh, { bindStore: false });
          replacePersonParam(fresh.id);
          return;
        }
      } catch {
        /* fallback to newly created response row */
      }
      applyRow(created, { bindStore: false });
      replacePersonParam(created.id);
    },
    [user, ensureUser, refreshPeople, applyRow],
  );

  // Deep link /profile?new=person#people-form: open AddPersonSheet when Me exists and user can add people;
  // otherwise run the existing inline new-person path.
  useEffect(() => {
    if (!wantsNewPerson || !formReady) return;
    if (appliedNewPersonQueryRef.current) return;
    appliedNewPersonQueryRef.current = true;
    if (biohackingUnlocked && savedPeople.some((r) => isSelfRow(r))) {
      newPersonIntentRef.current = false;
      setMorePeopleOpen(false);
      setAddPersonOpen(true);
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        params.delete("new");
        const qs = params.toString();
        const nextHash = window.location.hash === "#people-form" ? "" : window.location.hash;
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${qs ? `?${qs}` : ""}${nextHash}`,
        );
      }
      return;
    }
    startNewPerson();
  }, [wantsNewPerson, formReady, biohackingUnlocked, savedPeople, startNewPerson]);

  const revealEditYouForm = useCallback(() => {
    void (async () => {
      await waitTwoFrames();
      await scrollChartSectionIntoView("people-form", "auto", {
        correctAfterSettle: true,
      });
      timeUnknownInputRef.current?.focus();
    })();
  }, []);

  // Deep link /profile?edit=me#people-form: open the existing You editor once form is ready.
  // Do not reuse the new-person path — this is an update of You, not a create.
  useEffect(() => {
    if (!wantsEditYou || !formReady) return;
    if (appliedEditYouQueryRef.current) return;
    const youRow = savedPeople.find((r) => isSelfRow(r));
    if (!youRow) return;
    appliedEditYouQueryRef.current = true;
    if (editingChartId !== youRow.id || viewMode !== "saved") {
      applyRow(youRow);
    }
    setPersonEditorOpen(true);
    revealEditYouForm();
  }, [
    wantsEditYou,
    formReady,
    savedPeople,
    editingChartId,
    viewMode,
    applyRow,
    revealEditYouForm,
  ]);

  const mapSaveError = (raw: string): string => {
    const lower = raw.toLowerCase();
    if (lower.includes("chart not found") || lower.includes("was deleted")) {
      return t("chart.people.deletedNotice");
    }
    return raw;
  };

  /** saveIntent: update = overwrite selected; create = always insert; preview = calc only. */
  const submit = async (
    saveIntent: "update" | "create" | "preview",
    kindOverride?: SaveAs,
    skipReplaceConfirm = false
  ) => {
    const save = saveIntent !== "preview";
    setBusyMode(save ? "save" : "preview");
    setError(null);
    try {
      if (!birthDate) throw new Error(t("chart.firstRun.errorDate"));
      if (!timeUnknown && !birthTime) throw new Error(t("chart.firstRun.errorTime"));
      let city = birthCity.trim();
      if (!city) throw new Error(t("chart.people.errorCityOrCoords"));

      const activeUser = user ?? (await ensureUser());
      if (!activeUser?.id) throw new Error(t("chart.people.noUserRetry"));

      if (saveIntent === "update") {
        if (editingChartId == null || !selectedSavedRow) {
          throw new Error(t("chart.people.pickOrAdd"));
        }
      }

      // Cap only blocks *new* people. Updating a selected saved chart is always allowed.
      if (saveIntent === "create" && savedPeople.length >= MAX_PEOPLE) {
        throw new Error(
          t("chart.people.atPersonLimit", { max: MAX_PEOPLE })
        );
      }

      const kind: SaveAs =
        saveIntent === "update"
          ? frozenSlot
          : saveIntent === "create"
            ? (kindOverride ?? saveAs)
            : (kindOverride ?? saveAs);

      // Free (and Preview as Free): Me create/update only — no new People charts.
      if (saveIntent === "create" && !biohackingUnlocked) {
        if (kind === "friend") {
          throw new Error(t("chart.people.savingPeopleRequiresPro"));
        }
        if (hasSelfSaved) {
          throw new Error(
            t("chart.people.freeOneMe")
          );
        }
      }

      if (save && kind === "friend" && !friendName.trim()) {
        throw new Error(t("chart.people.enterName"));
      }
      if (
        save &&
        kind === "friend" &&
        friendName.trim().toLowerCase() === "me"
      ) {
        throw new Error(t("chart.people.enterNameNotMe"));
      }

      if (saveIntent === "update" && selectedSavedRow && !skipReplaceConfirm) {
        const message =
          frozenSlot === "self"
            ? t("chart.people.confirmReplaceYou")
            : t("chart.people.confirmReplacePerson", {
                name: friendChipLabel(selectedSavedRow, t("chart.people.personFallback")),
              });
        setPendingConfirm({
          message,
          confirmLabel: (locale as DisplayLocale) === "es" ? "Reemplazar" : locale === "nl" ? "Overschrijven" : "Replace",
          onConfirm: () => {
            setPendingConfirm(null);
            void submit(saveIntent, kindOverride, true);
          },
        });
        return;
      }

      let useLat = lat;
      let useLon = lon;
      if (useLat == null || useLon == null) {
        const place = await api.geocode(city);
        city = place.display_name;
        useLat = place.lat;
        useLon = place.lon;
        setBirthCity(city);
        setLat(useLat);
        setLon(useLon);
        if (place.timezone) setTimezone(place.timezone);
      }

      const label =
        kind === "friend"
          ? friendName.trim()
          : friendName.trim() || selectedSavedRow?.label?.trim() || "Me";

      const birthTimeFull = effectiveBirthTime(birthTime, timeUnknown);
      const res = await api.calculateChart({
        birth_date: birthDate,
        birth_time: birthTimeFull,
        birth_city: city,
        user_id: activeUser.id,
        save,
        lat: useLat,
        lon: useLon,
        label: save ? label : undefined,
        slot_kind: save ? kind : undefined,
        role:
          save && kind === "friend"
            ? personRole
            : save && kind === "self"
              ? "self"
              : undefined,
        // create never sends natal_chart_id even if a stale id exists
        natal_chart_id:
          saveIntent === "update" ? editingChartId ?? undefined : undefined,
        time_unknown: timeUnknown,
      });
      const chartTz =
        typeof res.chart?.timezone === "string" ? (res.chart.timezone as string) : null;
      if (chartTz) setTimezone(chartTz);
      if (timeUnknown) setBirthTime("12:00");

      if (save) {
        if (!res.natal_chart_id) {
          setError(t("chart.people.saveNoId"));
          return;
        }
        setDemoBirthActive(false);
        const newId = Number(res.natal_chart_id);
        // Pin selection refs before any await flush so refreshPeopleOnOpen cannot re-apply Me.
        if (saveIntent === "create") {
          editingChartIdRef.current = newId;
          viewModeRef.current = "saved";
        }
        const rows = await refreshPeople(activeUser.id);
        let createdOrUpdated =
          rows.find((r) => Number(r.id) === newId) ?? null;
        if (!createdOrUpdated) {
          createdOrUpdated = {
            id: newId,
            label,
            slot_kind: kind,
            birth_date: birthDate,
            birth_time: birthTimeFull,
            time_unknown: timeUnknown,
            birth_city: city,
            lat: useLat ?? undefined,
            lon: useLon ?? undefined,
            timezone: chartTz || timezone,
            type: String((res.chart as Chart)?.type ?? ""),
            profile: String((res.chart as Chart)?.profile ?? ""),
            chart: res.chart as Record<string, unknown>,
          };
        }

        if (saveIntent === "update") {
          setChart(res.chart);
          setSkyRefreshNonce((n) => n + 1);
          setEditingChartId(newId);
          editingChartIdRef.current = newId;
          viewModeRef.current = "saved";
          setViewMode("saved");
          setSavedForm({
            birthDate,
            birthTime: toTimeInputValue(birthTimeFull),
            birthCity: city,
            lat: useLat,
            lon: useLon,
            timeUnknown,
          });
          setSavedTimeUnknown(timeUnknown);
          setSaveAs(kind);
          setFriendName(kind === "friend" ? label : "");
          if (natalChartId != null && newId === natalChartId) {
            setNatalChart({
              id: newId,
              label,
              birth_city: city,
              birth_date: birthDate,
              birth_time: birthTimeFull,
              time_unknown: timeUnknown,
              timezone: chartTz || timezone,
            });
          }
        } else {
          // create-friend / create-self: always applyRow the new id (never fall back to store Me)
          writeChartTypeOpenIfNull(activeUser.id, newId);
          const bindStore =
            kind === "self" && (!hasSelfSaved || natalChartId == null);
          applyRow(createdOrUpdated, { bindStore });
        }
      } else {
        setChart(res.chart);
        setPreviewTimeUnknown(timeUnknown);
        setViewMode("preview");
      }
    } catch (e) {
      setError(mapSaveError(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusyMode(null);
    }
  };

  const submitFirstRun = async () => {
    setBusyMode("save");
    setError(null);
    try {
      if (
        !birthDate ||
        (!timeUnknown && !birthTime) ||
        (!birthCity.trim() && (lat == null || lon == null))
      ) {
        return;
      }
      let useCity = birthCity.trim();
      let useLat = lat;
      let useLon = lon;
      if (useLat == null || useLon == null) {
        try {
          const place = await api.geocode(useCity);
          useCity = place.display_name;
          useLat = place.lat;
          useLon = place.lon;
          setBirthCity(useCity);
          setLat(useLat);
          setLon(useLon);
          if (place.timezone) setTimezone(place.timezone);
        } catch {
          setError(t("chart.firstRun.cityNotFound"));
          return;
        }
      }
      // Valid first-run You save: ink the chart, then reveal. Session state only.
      // The 3.4s Two Skies ritual stays inside FirstChartDrawing. This only starts its chunk.
      void import("@/components/FirstChartDrawing");
      setFirstChartDrawing(true);
      const activeUser = user ?? (await ensureUser());
      if (!activeUser?.id) {
        setFirstChartDrawing(false);
        setError(t("chart.firstRun.saveFailed"));
        return;
      }
      const birthTimeFull = effectiveBirthTime(birthTime, timeUnknown);
      const res = await api.calculateChart({
        birth_date: birthDate,
        birth_time: birthTimeFull,
        birth_city: useCity,
        user_id: activeUser.id,
        save: true,
        lat: useLat,
        lon: useLon,
        label: "Me",
        slot_kind: "self",
        role: "self",
        time_unknown: timeUnknown,
      });
      if (!res.natal_chart_id) {
        setFirstChartDrawing(false);
        setError(t("chart.firstRun.saveFailed"));
        return;
      }
      setDemoBirthActive(false);
      const newId = Number(res.natal_chart_id);
      editingChartIdRef.current = newId;
      viewModeRef.current = "saved";
      const rows = await refreshPeople(activeUser.id);
      const chartTz =
        typeof res.chart?.timezone === "string" ? (res.chart.timezone as string) : null;
      if (chartTz) setTimezone(chartTz);
      if (timeUnknown) setBirthTime("12:00");
      const created =
        rows.find((r) => Number(r.id) === newId) ??
        ({
          id: newId,
          label: "Me",
          slot_kind: "self",
          role: "self",
          birth_date: birthDate,
          birth_time: birthTimeFull,
          time_unknown: timeUnknown,
          birth_city: useCity,
          lat: useLat ?? undefined,
          lon: useLon ?? undefined,
          timezone: chartTz || timezone,
          type: String((res.chart as Chart)?.type ?? ""),
          profile: String((res.chart as Chart)?.profile ?? ""),
          chart: res.chart as Record<string, unknown>,
        } satisfies SavedChartRow);
      writeChartTypeOpenIfNull(activeUser.id, newId);
      applyRow(created, { bindStore: true });
      setFirstRunYouReveal(true);
    } catch {
      setFirstChartDrawing(false);
      setError(t("chart.firstRun.saveFailed"));
    } finally {
      setBusyMode(null);
    }
  };

  const patchFirstRunBirth = (patch: Partial<FirstRunBirth>) => {
    if (patch.birthDate !== undefined) setBirthDate(patch.birthDate);
    if (patch.birthTime !== undefined) setBirthTime(patch.birthTime);
    if (patch.birthCity !== undefined) setBirthCity(patch.birthCity);
    if (patch.lat !== undefined) setLat(patch.lat);
    if (patch.lon !== undefined) setLon(patch.lon);
    if (patch.timezone !== undefined) setTimezone(patch.timezone);
    if (patch.timeUnknown !== undefined) setTimeUnknown(patch.timeUnknown);
  };

  const selectPerson = (row: SavedChartRow) => {
    // Chart edit target is local; keep Today’s Me unless selecting self.
    const bindStore = row.slot_kind !== "friend";
    // URL agrees with the choice so reload keeps this person and ?person= cannot snap back.
    chartPersonPickRef.current = true;
    replacePersonParam(personIdForChartSwitch(row));
    applyRow(row, { bindStore });
    setError(null);
    setMorePeopleOpen(false);
    setPersonEditorOpen(false);
    resetWindowScrollToTop();
  };

  const executeDeletePerson = async (row: SavedChartRow) => {
    if (!user) return;
    setDeletingId(row.id);
    setError(null);
    try {
      await api.deleteChart(row.id, user.id);
      const rows = await refreshPeople(user.id);
      if (requestedPersonId === row.id) {
        replacePersonParam(null);
      }
      if (editingChartId === row.id || natalChartId === row.id) {
        const self = rows.find((r) => isSelfRow(r));
        if (self) {
          // Rebound to You; friends never become the Today/Protocols sticky.
          applyRow(self, { bindStore: true });
        } else {
          setBirthDate("");
          setBirthTime("");
          setBirthCity("");
          setLat(null);
          setLon(null);
          setTimezone(null);
          setTimeUnknown(false);
          setChart(null);
          setNatalChart(null);
          setViewMode(null);
          setSavedForm(null);
          setEditingChartId(null);
          editingChartIdRef.current = null;
          viewModeRef.current = null;
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeletingId(null);
    }
  };

  const deletePerson = (row: SavedChartRow) => {
    if (!user) return;
    const message = isSelfRow(row)
      ? t("chart.people.confirmRemoveYou")
      : t("chart.people.confirmRemovePerson", {
          name: friendChipLabel(row, t("chart.people.personFallback")),
        });
    setPendingConfirm({
      message,
      confirmLabel: (locale as DisplayLocale) === "es" ? "Quitar" : locale === "nl" ? "Verwijderen" : "Remove",
      destructive: true,
      onConfirm: () => {
        setPendingConfirm(null);
        void executeDeletePerson(row);
      },
    });
  };

  const handleTabChange = (next: ChartTab) => {
    setP1Tab(next);
    setMapLayer("chart");
    setSkyLayerOn(false);
  };

  const handleUserTabChange = (next: ChartTab) => {
    handleTabChange(next);
    setP1Selection(null);
    setCenterExpandRequest(null);
    setChannelExpandRequest(null);
    setChartTabResetSeq((n) => n + 1);
  };

  useEffect(() => {
    const onNavReset = (ev: Event) => {
      const path = (ev as CustomEvent<{ path?: string }>).detail?.path;
      if (path !== "/profile") return;
      setP1Tab("essentials");
      setP1CenterFilter("all");
      setP1Selection(null);
      setCenterExpandRequest(null);
      setChannelExpandRequest(null);
      setMapLayer("chart");
      setSkyLayerOn(false);
      setMorePeopleOpen(false);
      setChartTabResetSeq((n) => n + 1);
      resetWindowScrollToTop();
    };
    window.addEventListener(NAV_RESET_EVENT, onNavReset);
    return () => {
      window.removeEventListener(NAV_RESET_EVENT, onNavReset);
    };
  }, []);

  const handleCenterFilterChange = (next: "all" | "defined" | "open") => {
    setP1CenterFilter(next);
    setMapLayer("chart");
    setSkyLayerOn(false);
  };

  const jumpToSection = (id: string, domain?: DeepDiveDomain) => {
    let scrollTarget = DEEP_SECTION_IDS.has(id) ? "deep-dive" : id;
    if (domain) {
      handleTabChange(tabFromDomain(domain));
      if (domain === "planets") {
        setPlanetsExpandToken((v) => v + 1);
        scrollTarget = "deep-dive-planets";
      }
    } else if (id === "centers") handleTabChange("centers");
    else if (id === "channels") handleTabChange("channels");
    else if (id === "planets" || id === "activations") {
      handleTabChange("essentials");
      setPlanetsExpandToken((v) => v + 1);
      scrollTarget = "deep-dive-planets";
    } else if (id === "deep-dive-definition" || id === "snapshot-definition") {
      handleTabChange("essentials");
      setDefEssayExpandToken((v) => v + 1);
      scrollTarget = "deep-dive-definition";
    } else if (
      id === "snapshot-incarnation-cross" ||
      id === "deep-dive-incarnation-cross"
    ) {
      handleTabChange("essentials");
      setCrossExpandToken((v) => v + 1);
      scrollTarget = "deep-dive-incarnation-cross";
    } else if (id === "snapshot-digestion") {
      handleTabChange("essentials");
      scrollTarget = "snapshot-digestion";
    } else if (id === "mind-style" || id === "mind-style-combined") {
      handleTabChange("mind_style");
      scrollTarget = id;
    } else if (id.startsWith("deep-dive-")) {
      handleTabChange("essentials");
      if (id === "deep-dive-planets") setPlanetsExpandToken((v) => v + 1);
    }
    const url = `${window.location.pathname}${window.location.search}#${id}`;
    window.history.replaceState(null, "", url);
    void (async () => {
      await waitTwoFrames();
      await scrollChartSectionIntoView(scrollTarget, motionScrollBehavior());
    })();
  };

  const handleP1Select = (next: ChartSelection | null) => {
    setP1Selection(next);
    if (next == null) setActiveBridgeChipId(null);
    else setShowAllBridges(false);
    if (next?.kind === "center") replaceCenterParam(slugFromCenterKey(next.center));
    else replaceCenterParam(null);
  };

  const highlightOnMap = (next: ChartSelection | null) => {
    handleP1Select(next);
    if (
      next &&
      typeof window !== "undefined" &&
      window.innerWidth < 1024
    ) {
      void scrollChartSectionIntoView("bodygraph", motionScrollBehavior());
    } else if (
      next &&
      typeof window !== "undefined" &&
      window.innerWidth >= 1024 &&
      desktopInspectorRef.current
    ) {
      const headerH =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--app-header-h"),
        ) || 88;
      const utilH =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--chart-section-nav-h"),
        ) || 52;
      const rect = desktopInspectorRef.current.getBoundingClientRect();
      if (rect.top < headerH + utilH) {
        desktopInspectorRef.current.scrollIntoView({
          behavior: motionScrollBehavior(),
          block: "nearest",
        });
      }
    }
  };

  const onSelectCenter = (next: string | null) => {
    const center = isCenterKey(next) ? next : null;
    handleP1Select(center ? { kind: "center", center } : null);
  };

  const onInspectCenter = (center: string) => {
    if (!isCenterKey(center)) return;
    handleP1Select({ kind: "center", center });
    handleTabChange("centers");
  };

  const personality = useMemo(
    () => (chart?.personality as Array<Record<string, unknown>>) || [],
    [chart],
  );
  const design = useMemo(
    () => (chart?.design as Array<Record<string, unknown>>) || [],
    [chart],
  );
  const defined = useMemo(
    () => (chart?.defined_centers as string[]) || [],
    [chart],
  );
  const channels = useMemo(
    () => (chart?.channels as Array<{ gates: number[]; name?: string; centers?: string[] }>) || [],
    [chart],
  );
  const activatedGates = useMemo(
    () => (chart?.activated_gates as number[]) || [],
    [chart],
  );
  const hangingGates = useMemo(
    () => (chart?.hanging_gates as Array<{ held?: number; missing?: number; channel?: string }>) || [],
    [chart],
  );
  const personalityGateSet = useMemo(
    () => new Set(personality.map((a) => Number(a.gate)).filter((g) => Number.isFinite(g) && g > 0)),
    [personality],
  );
  const designGateSet = useMemo(
    () => new Set(design.map((a) => Number(a.gate)).filter((g) => Number.isFinite(g) && g > 0)),
    [design],
  );
  const activatedGateSet = useMemo(() => {
    const set = new Set(activatedGates.map(Number).filter((g) => Number.isFinite(g) && g > 0));
    personalityGateSet.forEach((g) => set.add(g));
    designGateSet.forEach((g) => set.add(g));
    return set;
  }, [activatedGates, personalityGateSet, designGateSet]);
  const activeChannelList = useMemo(
    () => normalizeActiveChannels(channels, CHANNEL_NAMES),
    [channels],
  );
  const joiningGateSet = useMemo(
    () => new Set(joiningGates(defined, channels, Array.from(activatedGateSet)).map((j) => j.gate)),
    [defined, channels, activatedGateSet],
  );
  const liveSkyMarks = useMemo(
    () => skyMarks(skyOverlayForChart),
    [skyOverlayForChart],
  );
  const liveSkyGateSet = useMemo(
    () => new Set(liveSkyMarks.transitGates),
    [liveSkyMarks],
  );
  const liveSkyBridgeCount = liveSkyMarks.bridges.length;
  const transitGateSet = useMemo(
    () => new Set(skyLayerOn ? liveSkyMarks.transitGates : []),
    [skyLayerOn, liveSkyMarks],
  );
  // "you" only on your own chart. Everyone else, including an unsaved preview, gets their name.
  const chartPersonName = chartVoiceName({
    selectedRow: selectedSavedRow,
    viewMode,
    isNewPersonUi,
    saveAs,
    hasSelfSaved,
    friendName,
    personFallback: t("chart.people.personFallback"),
  });
  const typeKey = String(chart?.type || "");
  const profileStr = String(chart?.profile || "");
  const authorityStr = String(chart?.authority || "");
  const strategyStr = String(chart?.strategy || "");
  const definitionStr = String(chart?.definition || "");
  const environmentApprox =
    viewMode === "saved" ? savedTimeUnknown : viewMode === "preview" ? previewTimeUnknown : false;

  const busy = busyMode !== null;
  const tzBesideTime = formatTimezoneLabel(timezone, birthDate, birthTime);
  const atCap = savedPeople.length >= MAX_PEOPLE;

  const activePersonLabel =
    selectedSavedRow?.label ||
    friendName.trim() ||
    (viewMode === "preview"
      ? t("chart.people.previewChip")
      : isNewPersonUi
        ? t("chart.people.newPerson")
        : t("chart.people.meLabel"));

  const updatingExistingUi = !isNewPersonUi && selectedSavedRow != null;
  const editingYou =
    updatingExistingUi && selectedSavedRow != null && frozenSlot === "self";
  const editingFriend =
    updatingExistingUi && selectedSavedRow != null && frozenSlot === "friend";

  const youRow = useMemo(() => {
    if (!savedPeople.length) return null;
    if (natalChartId != null) {
      const bound = savedPeople.find((r) => r.id === natalChartId && isSelfRow(r));
      if (bound) return bound;
    }
    return savedPeople.find((r) => isSelfRow(r)) ?? null;
  }, [savedPeople, natalChartId]);
  const personFallbackLabel = t("chart.people.personFallback");
  const relationalBridge = useMemo(() => {
    if (
      viewMode !== "saved" ||
      selectedSavedRow == null ||
      isSelfRow(selectedSavedRow) ||
      youRow == null
    ) {
      return null;
    }
    return buildRelationalBridgeSummary({
      selfRow: youRow,
      otherRow: selectedSavedRow,
      locale,
      personFallback: personFallbackLabel,
    });
  }, [viewMode, selectedSavedRow, youRow, locale, personFallbackLabel]);
  const relationalHighlight = useMemo(() => {
    if (!showAllBridges || !relationalBridge) return null;
    return {
      active: true,
      gates: new Set(relationalBridge.highlightGates),
      channels: new Set(relationalBridge.highlightChannels),
      onClear: () => setShowAllBridges(false),
    };
  }, [showAllBridges, relationalBridge]);
  const handleSelectBridgeChip = (chip: RelationalBridgeChip) => {
    if (activeBridgeChipId === chip.id) {
      setActiveBridgeChipId(null);
      handleP1Select(null);
      return;
    }
    setActiveBridgeChipId(chip.id);
    setShowAllBridges(false);
    setMapLayer("chart");
    setSkyLayerOn(false);
    if (chip.kind === "gate" && chip.gate != null) {
      handleP1Select({ kind: "gate", gate: chip.gate });
    } else if (
      chip.kind === "channel" &&
      chip.channelKey &&
      chip.a != null &&
      chip.b != null
    ) {
      handleP1Select({ kind: "channel", key: chip.channelKey, a: chip.a, b: chip.b });
    } else if (chip.kind === "center" && chip.center) {
      handleP1Select({ kind: "center", center: chip.center });
    }
  };
  const handleToggleShowAllBridges = () => {
    const next = !showAllBridges;
    setShowAllBridges(next);
    if (next) {
      setActiveBridgeChipId(null);
      handleP1Select(null);
      setMapLayer("chart");
      setSkyLayerOn(false);
    }
  };
  const friendRows = savedPeople.filter((r) => r.slot_kind === "friend");
  const storeHasYou = natalChartId != null;
  const isFirstRun = !storeHasYou && formReady && !hasSelfSaved && Boolean(user);
  const showFirstRunWait = !storeHasYou && (natalBindingLoading || !formReady || !user) && !usersError;
  const showFirstRunAccountError = !storeHasYou && !user && Boolean(usersError) && !natalBindingLoading;
  const extraSelfRows =
    youRow != null
      ? savedPeople.filter((r) => isSelfRow(r) && r.id !== youRow.id)
      : savedPeople.filter((r) => isSelfRow(r));
  const duplicateSelfCount = savedPeople.filter((r) => isSelfRow(r)).length;
  const canCreatePeople = biohackingUnlocked;
  const showMeFriendSegment = isNewPersonUi && !hasSelfSaved && canCreatePeople;
  const createFriendDisabled =
    busy || !formReady || atCap || !friendName.trim() || !canCreatePeople;

  const stateBar = (() => {
    if (editingYou) {
      return {
        testId: "editing-banner" as const,
        className:
          "rounded-xl border border-energy bg-energy-soft px-4 py-3 text-sm text-energy-ink",
        body: (
          <>
            <span className="font-semibold">{t("chart.people.editingYourChart")}</span> {t("chart.people.peopleUnchanged")}
          </>
        ),
      };
    }
    if (editingFriend && selectedSavedRow) {
      return {
        testId: "editing-banner" as const,
        className:
          "rounded-xl border border-growth bg-growth-soft px-4 py-3 text-sm text-growth-ink",
        body: (
          <>
            <span className="font-semibold">
              {t("chart.people.editingNamed", { name: friendChipLabel(selectedSavedRow, t("chart.people.personFallback")) })}
            </span>{" "}
            {(locale as DisplayLocale) === "es"
              ? "Tu carta queda tal como está."
              : locale === "nl"
                ? "Je eigen chart blijft zoals die is."
                : "Your chart stays as-is."}
          </>
        ),
      };
    }
    return {
      testId: "editing-banner" as const,
      className:
        "rounded-xl border border-border bg-sunken px-4 py-3 text-sm text-fg-secondary",
      body: hasSelfSaved ? (
        canCreatePeople ? (
          <>
            <span className="font-semibold text-fg">{t("chart.people.newPersonNothingOverwritten")}</span>
          </>
        ) : (
          <>
            <span className="font-semibold text-fg">{t("chart.people.peopleUnlockPro")}</span>{" "}
            {t("chart.people.updateMeOrView")}
          </>
        )
      ) : (
        <>
          <span className="font-semibold text-fg">
            {canCreatePeople
              ? t("chart.people.newChartYouOrPerson")
              : t("chart.people.newChartYou")}
          </span>
        </>
      ),
    };
  })();

  const peopleAndForm = (
    <>
      {user && formReady && (
        <div className="rounded-2xl border border-border bg-elevated p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-fg">{t("chart.people.savedPeople")}</h2>
            <span className="text-xs text-fg-muted">
              {savedPeople.length}/{MAX_PEOPLE}
            </span>
          </div>
          {savedPeople.length === 0 ? (
            <p className="text-sm text-fg-muted">{t("chart.people.noneYetAdd")}</p>
          ) : (
            <div className="space-y-4">
              {youRow && (
                <div>
                  <p className="mb-1.5 type-chip uppercase tracking-wide text-growth">
                    {t("chart.people.youLabel")}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="you-row"
                      onClick={() => selectPerson(youRow)}
                      className={`min-h-11 flex-1 rounded-xl border px-4 py-2.5 text-left text-sm transition sm:flex-none ${
                        editingChartId === youRow.id && viewMode === "saved"
                          ? "border-growth bg-growth-soft font-semibold text-growth-ink ring-2 ring-growth"
                          : "border-growth bg-growth-soft text-growth-ink hover:border-growth"
                      }`}
                    >
                      <span className="font-semibold">{t("chart.people.youBadge")}</span>
                      <span className="text-fg-muted">
                        {(() => {
                          const name = youChipLabel(youRow, t("chart.people.youLabel"));
                          const meta =
                            youRow.type || youRow.profile
                              ? ` · ${youRow.type ? displayType(youRow.type, locale) : "n/a"} · ${youRow.profile || "n/a"}`
                              : "";
                          // Badge already says YOU — if label is You, don't repeat it.
                          return name === t("chart.people.youLabel") ? meta : ` · ${name}${meta}`;
                        })()}
                      </span>
                      <span className="mt-0.5 block type-caption leading-snug text-fg-secondary">
                        {[youRow.birth_city, youRow.birth_date].filter(Boolean).join(" · ") ||
                          "n/a"}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={t("chart.people.removeYourChart")}
                      disabled={deletingId === youRow.id}
                      onClick={() => void deletePerson(youRow)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-fg-muted hover:bg-sunken hover:text-danger disabled:opacity-50"
                      title={t("chart.people.removeYourChart")}
                    >
                      {deletingId === youRow.id ? "…" : "×"}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 type-chip uppercase tracking-wide text-energy-ink">
                  {t("chart.people.peopleLabel")}
                </p>
                {friendRows.length === 0 ? (
                  <p className="text-sm text-fg-muted">
                    {canCreatePeople
                      ? t("chart.people.noPeopleSaveAs")
                      : t("chart.people.noPeoplePro")}
                  </p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {friendRows.map((row) => {
                      const active = editingChartId === row.id && viewMode === "saved";
                      const name = friendChipLabel(row, t("chart.people.personFallback"));
                      return (
                        <li key={row.id} className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            data-testid={`friend-chip-${row.id}`}
                            onClick={() => selectPerson(row)}
                            className={`min-h-10 rounded-full border px-3 py-2 text-left text-xs transition ${
                              active
                                ? "border-energy bg-energy-soft font-semibold text-energy-ink ring-2 ring-energy"
                                : "border-border bg-sunken text-fg hover:border-energy"
                            }`}
                          >
                            <span className="font-medium">{name}</span>
                            <span className="text-fg-muted">
                              {" "}
                              · {row.type ? displayType(row.type, locale) : "n/a"} · {row.profile || "n/a"}
                              {row.role === "partner" ? ` ${t("chart.people.partnerSuffix")}` : ""}
                            </span>
                            <span className="mt-0.5 block type-caption leading-snug text-fg-secondary">
                              {[row.birth_city, row.birth_date].filter(Boolean).join(" · ") ||
                                "n/a"}
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={t("chart.people.deleteName", { name })}
                            disabled={deletingId === row.id}
                            onClick={() => void deletePerson(row)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-fg-muted hover:bg-sunken hover:text-danger disabled:opacity-50"
                          >
                            {deletingId === row.id ? "…" : "×"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {extraSelfRows.length > 0 && (
                <div>
                  <p className="mb-1.5 type-chip uppercase tracking-wide text-fg-secondary">
                    {t("chart.people.otherChartsYou")}
                  </p>
                  <p className="mb-2 text-xs text-energy-ink">
                    {t("chart.people.extraMeHelp")}
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {extraSelfRows.map((row) => {
                      const active = editingChartId === row.id && viewMode === "saved";
                      return (
                        <li key={row.id} className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => selectPerson(row)}
                            className={`min-h-10 rounded-full border px-3 py-2 text-left text-xs transition ${
                              active
                                ? "border-growth bg-growth-soft text-growth-ink ring-2 ring-growth"
                                : "border-border bg-sunken text-fg-muted hover:border-growth"
                            }`}
                          >
                            <span className="font-medium">
                              {youChipLabel(row, t("chart.people.youLabel"))} #{row.id}
                            </span>
                            <span className="mt-0.5 block type-caption leading-snug">
                              {[row.birth_city, row.birth_date].filter(Boolean).join(" · ") ||
                                "n/a"}
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={t("chart.people.deleteDuplicate", { id: row.id })}
                            disabled={deletingId === row.id}
                            onClick={() => void deletePerson(row)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-fg-muted hover:bg-sunken hover:text-danger disabled:opacity-50"
                          >
                            {deletingId === row.id ? "…" : "×"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {canCreatePeople ? (
              !chart ? (
                <button
                  type="button"
                  data-testid="add-new-person"
                  disabled={busy}
                  onClick={startNewPerson}
                  className="min-h-10 rounded-full border border-border bg-sunken px-3 py-2 text-xs font-medium text-fg hover:border-growth disabled:opacity-60"
                >
                  {t("chart.people.addNewPerson")}
                </button>
              ) : null
            ) : (
              <p className="text-xs text-fg-muted" data-testid="free-people-pro-hint">
                {t("chart.people.addPeopleWithPro")}
              </p>
            )}
          </div>
          {atCap && (
            <p className="mt-2 text-xs text-energy-ink">
              {t("chart.people.atPersonLimit", { max: MAX_PEOPLE })}
              {duplicateSelfCount > 1 ? ` ${t("chart.people.cleanupDupes")}` : ""}
            </p>
          )}
          {!atCap && duplicateSelfCount > 1 && (
            <p className="mt-2 text-xs text-energy-ink">
              {t("chart.people.severalMeCleanup")}
            </p>
          )}
        </div>
      )}

      {user && !formReady && <ChartFormSkeleton />}

      {user && formReady && (
        <div data-testid={stateBar.testId} className={stateBar.className}>
          {stateBar.body}
        </div>
      )}

      {user && formReady && demoBirthActive && (
        <div
          role="status"
          data-testid="demo-chart-banner"
          className="flex flex-col gap-2 rounded-xl border border-energy bg-energy-soft px-4 py-3 text-sm text-energy-ink sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            <span className="font-semibold">{t("chart.people.demoChart")}</span> {t("chart.people.demoCaption")}
          </p>
          <button
            type="button"
            data-testid="clear-demo-chart"
            disabled={busy}
            onClick={clearDemoBirth}
            className="min-h-10 shrink-0 rounded-lg border border-energy-ink px-3 py-2 text-xs font-medium hover:bg-energy-soft disabled:opacity-60"
          >
            {t("chart.people.clearDemo")}
          </button>
        </div>
      )}

      {user && formReady && !demoBirthActive && !editingChartId && !birthDate && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="try-demo-chart"
            disabled={busy}
            onClick={() => applyDemoBirth()}
            className="min-h-10 rounded-full border border-border bg-sunken px-3 py-2 text-xs font-medium text-fg hover:border-growth disabled:opacity-60"
          >
            {t("chart.people.tryDemo")} (Ra Uru Hu)
          </button>
          <span className="text-xs text-fg-muted">{t("chart.people.referenceOnly")}</span>
        </div>
      )}

      <div className="relative z-0 grid gap-4 rounded-2xl border border-border bg-elevated p-5 md:grid-cols-4">
        <div className="text-sm">
          <span id="chart-birth-date-label" className="mb-1 block text-fg-muted">
            {t("chart.firstRun.dateLabel")}
          </span>
          <BirthDateInput
            value={birthDate}
            onChange={setBirthDate}
            dayInputRef={birthDateInputRef}
            testId="chart-birth-date"
            ariaLabelledBy="chart-birth-date-label"
            disabled={!formReady || busy}
          />
        </div>
        <div className="text-sm">
          <label className="block">
            <span className="mb-1 block text-fg-muted">
              {t("chart.people.birthTimeLocal", {
                suffix: tzBesideTime ? ` ${t("chart.people.local")}` : "",
              })}
            </span>
            <input
              type="time"
              step={60}
              className="w-full rounded-lg border border-border bg-sunken px-3 py-2 text-base sm:text-sm disabled:cursor-wait disabled:opacity-60"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              disabled={!formReady || busy || timeUnknown}
              required={!timeUnknown}
            />
          </label>
          {tzBesideTime && (
            <span className="mt-1 block type-caption text-fg-secondary">{tzBesideTime}</span>
          )}
          <label className="mt-2 flex min-h-10 items-start gap-2 text-fg">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0 rounded border-border"
              data-testid="chart-time-unknown"
              ref={timeUnknownInputRef}
              checked={timeUnknown}
              onChange={(e) => setTimeUnknown(e.target.checked)}
              disabled={!formReady || busy}
            />
            <span className="type-body">{t("chart.timeUnknown")}</span>
          </label>
          {timeUnknown ? (
            <p className="mt-1 type-caption text-fg-secondary" data-testid="chart-time-unknown-disclosure">
              {chartPersonName
                ? t("chart.timeUnknownDisclosure.other", { name: chartPersonName })
                : t("chart.timeUnknownDisclosure")}
            </p>
          ) : null}
          <span className="mt-1 block type-caption text-fg-secondary">
            {t("chart.people.timeApprox")}
          </span>
        </div>
        <CityPicker
          value={birthCity}
          lat={lat}
          lon={lon}
          timezone={timezone}
          birthDate={birthDate}
          birthTime={birthTime}
          onChange={onCityChange}
          disabled={!formReady || busy}
        />

        <div className="md:col-span-4 space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-fg-muted">
                {editingYou
                  ? t("chart.people.personNameForSave")
                  : editingFriend
                    ? t("chart.people.nameLabel")
                    : saveAs === "friend" || hasSelfSaved
                      ? t("chart.people.personName")
                      : t("chart.people.displayName")}
              </span>
              <input
                ref={personNameInputRef}
                data-testid="person-name-input"
                className="w-48 rounded-lg border border-border bg-sunken px-3 py-2 text-base sm:text-sm"
                placeholder={
                  editingYou || saveAs === "friend" || (isNewPersonUi && hasSelfSaved)
                    ? t("chart.people.personName")
                    : t("chart.people.optional")
                }
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                disabled={!formReady || busy}
              />
            </label>
            {updatingExistingUi ? (
              <span className="mb-2 inline-flex min-h-10 items-center rounded-lg border border-border bg-sunken px-3 py-2 text-sm text-fg-muted">
                {t("chart.people.roleFixed", {
                  role: frozenSlot === "self" ? t("chart.people.youLabel") : t("chart.people.personFallback"),
                })}
              </span>
            ) : showMeFriendSegment ? (
              <div className="flex gap-1 rounded-xl border border-border bg-sunken p-1">
                <button
                  type="button"
                  disabled={!formReady || busy}
                  onClick={() => setSaveAs("self")}
                  className={`min-h-10 rounded-lg px-3 py-2 text-sm ${
                    saveAs === "self" ? "bg-growth-soft text-growth-ink" : "text-fg-muted"
                  }`}
                >
                  {t("chart.people.meLabel")}
                </button>
                <button
                  type="button"
                  disabled={!formReady || busy}
                  onClick={() => setSaveAs("friend")}
                  className={`min-h-10 rounded-lg px-3 py-2 text-sm ${
                    saveAs === "friend" ? "bg-growth-soft text-growth-ink" : "text-fg-muted"
                  }`}
                >
                  {t("chart.people.personFallback")}
                </button>
              </div>
            ) : isNewPersonUi && !hasSelfSaved ? (
              <span className="mb-2 inline-flex min-h-10 items-center rounded-lg border border-growth bg-growth-soft px-3 py-2 text-sm text-growth-ink">
                {t("chart.people.savingAsYou")}
              </span>
            ) : isNewPersonUi && !canCreatePeople ? (
              <span className="mb-2 inline-flex min-h-10 items-center rounded-lg border border-border bg-sunken px-3 py-2 text-sm text-fg-muted">
                {t("chart.people.peopleUnlockWithPro")}
              </span>
            ) : (
              <span className="mb-2 inline-flex min-h-10 items-center rounded-lg border border-energy bg-energy-soft px-3 py-2 text-sm text-energy-ink">
                {t("chart.people.savingAsPerson")}
              </span>
            )}
            {(editingFriend ||
              (isNewPersonUi &&
                canCreatePeople &&
                (saveAs === "friend" || hasSelfSaved))) && (
              <div
                className="flex gap-1 rounded-xl border border-border bg-sunken p-1"
                data-testid="person-role-control"
                title={t("chart.people.relationshipLabel")}
              >
                <button
                  type="button"
                  disabled={!formReady || busy}
                  onClick={() => setPersonRole("person")}
                  className={`min-h-10 rounded-lg px-3 py-2 text-sm ${
                    personRole === "person"
                      ? "bg-elevated text-fg"
                      : "text-fg-muted"
                  }`}
                  data-testid="person-role-person"
                >
                  {t("chart.people.personFallback")}
                </button>
                <button
                  type="button"
                  disabled={!formReady || busy}
                  onClick={() => setPersonRole("partner")}
                  className={`min-h-10 rounded-lg px-3 py-2 text-sm ${
                    personRole === "partner"
                      ? "bg-elevated text-fg"
                      : "text-fg-muted"
                  }`}
                  data-testid="person-role-partner"
                >
                  {t("chart.people.partnerRole")}
                </button>
              </div>
            )}
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3">
            {editingYou ? (
              <>
                {canCreatePeople && (
                  <button
                    type="button"
                    data-testid="save-as-new-friend"
                    disabled={createFriendDisabled}
                    onClick={() => void submit("create", "friend")}
                    className="min-h-10 rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busyMode === "save" ? t("common.saving") : t("chart.people.saveAsNewPerson")}
                  </button>
                )}
                <button
                  type="button"
                  data-testid="calculate-save"
                  disabled={busy || !formReady}
                  onClick={() => void submit("update")}
                  className="min-h-10 rounded-xl border border-border bg-sunken px-4 py-2.5 text-sm font-medium text-fg hover:border-energy disabled:cursor-wait disabled:opacity-60"
                >
                  {busyMode === "save" ? t("common.saving") : t("chart.people.updateYourChart")}
                </button>
              </>
            ) : editingFriend ? (
              <>
                <button
                  type="button"
                  data-testid="calculate-save"
                  disabled={busy || !formReady}
                  onClick={() => void submit("update")}
                  className="min-h-10 rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep disabled:cursor-wait disabled:opacity-60"
                >
                  {busyMode === "save"
                    ? t("common.saving")
                    : t("chart.people.updateNamed", { name: friendChipLabel(selectedSavedRow!, t("chart.people.personFallback")) })}
                </button>
                {canCreatePeople && (
                  <button
                    type="button"
                    data-testid="save-as-new-friend"
                    disabled={createFriendDisabled}
                    onClick={() => void submit("create", "friend")}
                    className="min-h-10 rounded-xl border border-border bg-sunken px-4 py-2.5 text-sm font-medium text-fg hover:border-growth disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {t("chart.people.saveAsAnotherPerson")}
                  </button>
                )}
              </>
            ) : canCreatePeople || !hasSelfSaved ? (
              <button
                type="button"
                data-testid="calculate-save"
                disabled={
                  busy ||
                  !formReady ||
                  atCap ||
                  ((canCreatePeople && (saveAs === "friend" || hasSelfSaved)) &&
                    !friendName.trim()) ||
                  (!canCreatePeople && hasSelfSaved)
                }
                onClick={() =>
                  void submit(
                    "create",
                    !canCreatePeople ? "self" : hasSelfSaved ? "friend" : saveAs
                  )
                }
                className="min-h-10 rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep disabled:cursor-wait disabled:opacity-60"
              >
                {busyMode === "save"
                  ? t("common.saving")
                  : !canCreatePeople
                    ? t("chart.people.calculateAndSave")
                    : hasSelfSaved || saveAs === "friend"
                      ? t("chart.people.savePerson")
                      : t("chart.people.calculateAndSave")}
              </button>
            ) : null}
            <button
              type="button"
              data-testid="preview-only"
              disabled={busy || !formReady}
              onClick={() => void submit("preview")}
              className="min-h-10 px-1 py-2.5 text-sm text-fg-muted underline-offset-2 hover:text-fg hover:underline disabled:cursor-wait disabled:opacity-60"
              title={t("chart.people.tryWithoutSaving")}
            >
              {busyMode === "preview" ? t("chart.people.working") : t("chart.people.previewOnly")}
            </button>
            {user && (
              <span className="self-center text-xs text-fg-muted">{t("chart.people.asUser", { name: user.display_name })}</span>
            )}
            {viewMode === "preview" && chart && (
              <span className="self-center rounded-full border border-energy bg-energy-soft px-2.5 py-1 text-xs text-energy-ink">
                {t("chart.people.previewNotSaved", {
                  suffix: natalChartId ? t("chart.people.priorSaved", { id: natalChartId }) : "",
                })}
              </span>
            )}
            {viewMode === "saved" && editingChartId && (
              <span className="self-center text-xs text-growth">{t("chart.people.savedChartId", { id: editingChartId })}</span>
            )}
          </div>
        </div>

        {formDirtyVsSaved && viewMode === "saved" && (
          <p className="md:col-span-4 rounded-lg border border-energy bg-energy-soft px-3 py-2 text-xs text-energy-ink">
            {t("chart.people.formMismatch")}
          </p>
        )}
        {error && (
          <p className="md:col-span-4 whitespace-pre-wrap rounded-lg border border-danger bg-sunken px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </>
  );

  const shareGraph = chart ? graphFromChart(chart as Record<string, unknown>) : null;
  const shareFirstName = shareCardGivenName(user);
  // Natal poster is for You only — never present a friend's chart as "my Baseline".
  const canShareNatal = Boolean(chart) && Boolean(shareGraph) && frozenSlot === "self";

  const finishFirstChartDrawing = () => {
    drawingRevealFocusRef.current = true;
    setFirstChartDrawing(false);
  };

  useEffect(() => {
    if (firstChartDrawing || !drawingRevealFocusRef.current || !firstRunYouReveal) return;
    drawingRevealFocusRef.current = false;
    // Same hash write as tapping Body in the Chart section nav. Instant scroll,
    // then focus the section without pulling Snapshot back into view.
    const url = `${window.location.pathname}${window.location.search}#bodygraph`;
    window.history.replaceState(null, "", url);
    const signal = { cancelled: false };
    void (async () => {
      await scrollChartSectionIntoView("bodygraph", "auto", {
        correctAfterSettle: true,
        signal,
      });
      if (signal.cancelled) return;
      document.getElementById("bodygraph")?.focus({ preventScroll: true });
    })();
    return () => {
      signal.cancelled = true;
    };
  }, [firstChartDrawing, firstRunYouReveal]);

  const ownChartId =
    viewMode === "saved" && selectedSavedRow && isSelfRow(selectedSavedRow)
      ? selectedSavedRow.id
      : null;

  useEffect(() => {
    if (ownChartId == null) {
      setWelcomeStorySeen(true);
      return;
    }
    setWelcomeStorySeen(readWelcomeStorySeen(userId, ownChartId));
  }, [userId, ownChartId]);

  useEffect(() => {
    if (
      !firstRunYouReveal ||
      firstChartDrawing ||
      !chart ||
      ownChartId == null ||
      autoOpenedWelcomeRef.current
    ) {
      return;
    }
    if (readWelcomeStorySeen(userId, ownChartId)) return;
    autoOpenedWelcomeRef.current = true;
    setWelcomeStorySlide(0);
    setWelcomeStoryOpen(true);
  }, [firstRunYouReveal, firstChartDrawing, chart, userId, ownChartId]);

  useEffect(() => {
    if (!chart || typeof window === "undefined") return;
    const guide = searchParams.get("guide");
    if (guide !== "story" && guide !== "map") return;
    setWelcomeStorySlide(guide === "map" ? 2 : 0);
    setWelcomeStoryOpen(true);
    const params = new URLSearchParams(window.location.search);
    params.delete("guide");
    const nextSearch = params.toString();
    const url = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", url);
  }, [chart, searchParams]);

  // Today's sky reuses GET /transits/today. Pass natal_chart_id only.
  // user_id is omitted so this read does not seed offered Move, fact, or kit rows.
  useEffect(() => {
    if (todaySkyChartId == null) {
      setTodaySkyOverlay(null);
      setTodaySkyStatus("unavailable");
      return;
    }
    let cancelled = false;
    setTodaySkyOverlay(null);
    setTodaySkyStatus("loading");
    api
      .transitsToday(todaySkyChartId, { dayKey: baselineDayKey })
      .then((res) => {
        if (cancelled) return;
        setTodaySkyOverlay(res.overlay);
        setTodaySkyStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setTodaySkyOverlay(null);
        setTodaySkyStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [todaySkyChartId, baselineDayKey, skyRefreshNonce]);

  if (showFirstRunWait) {
    return (
      <div
        className="flex min-h-[40vh] items-center justify-center"
        data-testid="first-run-wait"
      >
        <p className="type-body text-fg-muted">{t("chart.firstRun.waiting")}</p>
      </div>
    );
  }

  if (showFirstRunAccountError) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-4">
        <p className="type-body text-fg">{t("chart.firstRun.accountFailed")}</p>
        <button
          type="button"
          className="min-h-10 rounded-lg border border-border bg-elevated px-3 py-2.5 type-body text-fg hover:border-growth"
          onClick={() => void refreshUsers()}
        >
          {t("chart.firstRun.retry")}
        </button>
      </div>
    );
  }

  if (firstChartDrawing) {
    return (
      <FirstChartDrawing
        mode="firstRun"
        chart={firstRunYouReveal ? (chart as Record<string, unknown> | null) : null}
        definedCenters={firstRunYouReveal ? defined : null}
        natalReady={firstRunYouReveal}
        birthStamp={formatBirthStamp({
          birthCity,
          birthDate,
          birthTime,
          timeUnknown,
          locale,
        })}
        onComplete={finishFirstChartDrawing}
      />
    );
  }

  if (isFirstRun) {
    return (
      <div className="space-y-6">
        {friendRows.length > 0 && (
          <div
            className="mx-auto max-w-xl rounded-2xl border border-border bg-elevated p-4"
            data-testid="first-run-saved-people"
          >
            <h2 className="text-sm font-semibold text-fg">{t("chart.people.savedPeople")}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {friendRows.map((row) => {
                const name = friendChipLabel(row, t("chart.people.personFallback"));
                return (
                  <li
                    key={row.id}
                    className="rounded-full border border-border bg-sunken px-3 py-2 text-xs text-fg"
                  >
                    <span className="font-medium">{name}</span>
                    <span className="text-fg-muted">
                      {" "}
                      · {row.type ? displayType(row.type, locale) : "n/a"} · {row.profile || "n/a"}
                      {row.role === "partner" ? ` ${t("chart.people.partnerSuffix")}` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <FirstRunChartForm
          firstName={(user?.first_name || "").trim() || null}
          birth={{
            birthDate,
            birthTime,
            birthCity,
            lat,
            lon,
            timezone,
            timeUnknown,
          }}
          onChange={patchFirstRunBirth}
          busy={busyMode === "save"}
          ready={formReady}
          saveError={error}
          onSave={() => void submitFirstRun()}
        />
      </div>
    );
  }

  const quickSwitchRows = [
    ...(youRow ? [youRow] : []),
    ...friendRows,
    ...extraSelfRows,
  ];
  const hasMultiplePeople = quickSwitchRows.length > 1;
  const activeQuickSwitchId = viewMode === "saved" ? editingChartId : null;
  const { visible: visibleSwitchRows, overflow: overflowSwitchRows } =
    partitionChartQuickSwitchRows({
      rows: quickSwitchRows,
      recentIds: recentPersonIds,
      activeId: activeQuickSwitchId,
      maxVisible: MAX_RECENT_SWITCHER_PEOPLE,
    });
  const compactShareButton =
    canShareNatal && shareGraph ? (
      <ShareBaselineButton
        appearance="compact"
        variant="natal"
        typeLabel={typeKey}
        profileLabel={profileStr}
        strategyLabel={strategyStr}
        authorityLabel={authorityStr}
        firstName={shareFirstName}
        graph={shareGraph}
      />
    ) : null;

  const inspectorSharedProps = {
    selection: p1Selection,
    onSelect: handleP1Select,
    onOpenVisualKey: () => setVisualKeyOpen(true),
    onJumpToCenterDeepDive: (center: CenterKey) => {
      handleP1Select(null);
      handleTabChange("centers");
      setCenterExpandRequest((prev) => ({ center, seq: (prev?.seq ?? 0) + 1 }));
      jumpToSection("deep-dive", "centers");
    },
    onJumpToChannelDeepDive: (key: string) => {
      handleP1Select(null);
      handleTabChange("channels");
      setChannelExpandRequest((prev) => ({ key, seq: (prev?.seq ?? 0) + 1 }));
      jumpToSection("deep-dive", "channels");
    },
    onJumpToTab: (next: ChartTab) => {
      handleP1Select(null);
      handleTabChange(next);
      jumpToSection("deep-dive");
    },
    chart: chart ?? {},
    definedCenters: defined,
    activeChannels: activeChannelList,
    activatedGates: activatedGateSet,
    joiningGateSet,
    transitGateSet,
    personality,
    design,
    personalityGates: personalityGateSet,
    designGates: designGateSet,
    typeName: typeKey,
    strategy: strategyStr,
    authority: authorityStr,
    personName: chartPersonName,
    timeUnknown: environmentApprox,
    variableArrows: chart ? variableArrowsFromChart(chart) : undefined,
    liveSkyGateSet,
    skyLayerOn,
    onShowSkyLayer: () => {
      setMapLayer("sky");
      setSkyLayerOn(true);
      setShowAllBridges(false);
      setActiveBridgeChipId(null);
    },
    savedPeople,
    currentChartId: viewMode === "saved" ? editingChartId : null,
    onSwitchPersonById: (id: number) => {
      const row = savedPeople.find((r) => r.id === id);
      if (row) selectPerson(row);
    },
    onOpenSoulForPerson: (id: number) => {
      if (user) writeSoulLastPersonId(user.id, id);
    },
  };

  return (
    <>
      {chart ? (
        <h1 className="sr-only">
          {chartPersonName
            ? t("page.chart.h1.other", { name: chartPersonName })
            : t("page.chart.h1")}
        </h1>
      ) : null}
      <div className={chart ? "-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5" : "space-y-6"}>
        {!chart ? (
          <div>
            <h1 className="type-title">
              {chartPersonName
                ? t("page.chart.h1.other", { name: chartPersonName })
                : t("page.chart.h1")}
            </h1>
            <p className="mt-1 type-meta">
              {chartPersonName
                ? t("chart.people.pageLead.other", { max: MAX_PEOPLE, name: chartPersonName })
                : t("chart.people.pageLead", { max: MAX_PEOPLE })}
            </p>
          </div>
        ) : null}

        {usersLoading && !usersError ? <ChartAccountSkeleton /> : null}
        {(usersError || (!usersLoading && !user)) && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-energy bg-energy-soft px-4 py-3 text-sm text-energy-ink">
            {usersError && <span>{t("chart.people.accountLoadIssue", { error: usersError })}</span>}
            {!usersLoading && !user && <span>{t("chart.people.noDevUser")}</span>}
            {(usersError || (!usersLoading && !user)) && (
              <button
                type="button"
                className="min-h-10 rounded-lg border border-energy-ink px-3 py-2.5 text-sm hover:bg-energy-soft"
                onClick={() => refreshUsers()}
              >
                {t("chart.people.retryUser")}
              </button>
            )}
          </div>
        )}

        {chartsLoadError && savedPeople.length === 0 && (
          <div
            role="alert"
            data-testid="profile-charts-load-error"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-energy bg-elevated px-4 py-3 text-sm text-fg"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="font-semibold text-fg">
                {(locale as DisplayLocale) === "es"
                  ? "No pudimos cargar tus cartas guardadas"
                  : locale === "nl"
                    ? "We konden je opgeslagen charts niet laden"
                    : "We could not load your saved charts"}
              </p>
              <p className="text-xs text-fg-secondary">{chartsLoadError}</p>
            </div>
            <button
              type="button"
              data-testid="profile-charts-load-retry"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-growth px-4 py-2 text-sm font-medium text-fg-inverse"
              onClick={() => {
                setChartsLoadError(null);
                setHydratedUserId(null);
                setChartsRetryNonce((n) => n + 1);
              }}
            >
              {t("page.protocols.retry")}
            </button>
          </div>
        )}

        {chart ? (
          <ChartUtilityBar
            hasMultiplePeople={hasMultiplePeople}
            visibleRows={visibleSwitchRows}
            overflowRows={overflowSwitchRows}
            activeChartId={activeQuickSwitchId}
            activePersonLabel={activePersonLabel}
            isPreview={viewMode === "preview"}
            moreOpen={morePeopleOpen}
            onToggleMore={() => {
              setPersonEditorOpen(false);
              setMorePeopleOpen((v) => !v);
            }}
            onCloseMore={() => setMorePeopleOpen(false)}
            onSelectPerson={selectPerson}
            editorOpen={personEditorOpen}
            onToggleEditor={() => {
              setMorePeopleOpen(false);
              const nextOpen = !personEditorOpen;
              setPersonEditorOpen(nextOpen);
              if (nextOpen) void refreshPeopleOnOpen();
            }}
            onOpenEditorAndFocus={() => {
              setMorePeopleOpen(false);
              birthDateFocusPendingRef.current = true;
              setPersonEditorOpen(true);
              void refreshPeopleOnOpen();
              if (personEditorOpen) {
                birthDateFocusPendingRef.current = false;
                birthDateInputRef.current?.focus();
              }
            }}
            canCreatePeople={canCreatePeople}
            busy={busy}
            onAddPerson={openAddPerson}
            shareSlot={compactShareButton}
            barAriaLabel={
              firstRunYouReveal
                ? t("chart.firstRun.editDetails")
                : t("chart.people.editSwitchPerson")
            }
            getChipName={(row) =>
              isSelfRow(row)
                ? youChipLabel(row, t("chart.people.youLabel"))
                : friendChipLabel(row, t("chart.people.personFallback"))
            }
            isSelfRow={isSelfRow}
          />
        ) : null}

        <div
          id="people-form"
          ref={peopleFormRef}
          className={`relative scroll-mt-[calc(var(--app-header-h,4.5rem)+var(--chart-section-nav-h,3.25rem)+0.5rem)] ${chart ? "space-y-2" : "space-y-4"}`}
        >
          {chart ? (
            <>
              {personEditorOpen ? (
                <div className="space-y-4 rounded-2xl border border-border bg-elevated px-4 py-4">
                  <p className="type-meta">
                    {chartPersonName
                      ? t("chart.people.pageLead.other", { max: MAX_PEOPLE, name: chartPersonName })
                      : t("chart.people.pageLead", { max: MAX_PEOPLE })}
                  </p>
                  {peopleAndForm}
                </div>
              ) : null}
            </>
          ) : (
            peopleAndForm
          )}
        </div>

        {chart ? (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,470px)_minmax(0,1fr)] lg:items-start lg:gap-5">
              <div
                id="bodygraph"
                tabIndex={-1}
                className="min-w-0 max-w-full scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] lg:sticky lg:top-[calc(var(--app-header-h,5.5rem)+var(--chart-section-nav-h,3.25rem)+0.5rem)]"
              >
                <ChartBodygraph
                  definedCenters={defined}
                  channels={channels}
                  activatedGates={activatedGates}
                  hangingGates={hangingGates}
                  personalityGates={Array.from(personalityGateSet)}
                  designGates={Array.from(designGateSet)}
                  personality={personality}
                  design={design}
                  typeName={typeKey}
                  profile={profileStr}
                  authority={authorityStr}
                  strategy={strategyStr}
                  definition={definitionStr}
                  ownerName={chartPersonName}
                  crossLabel={chartHeaderCross(chart) ?? ""}
                  variableArrows={variableArrowsFromChart(chart)}
                  selectedCenter={selectedCenter}
                  onSelectCenter={onSelectCenter}
                  selection={p1Selection}
                  onSelect={handleP1Select}
                  onInspectDeepDive={onInspectCenter}
                  onOpenJoiningGate={() => {
                    handleP1Select(null);
                    handleTabChange("essentials");
                    setDefEssayExpandToken((v) => v + 1);
                    jumpToSection("deep-dive-definition");
                  }}
                  onOpenVisualKey={() => setVisualKeyOpen(true)}
                  soulHref={
                    selectedSavedRow && !isSelfRow(selectedSavedRow) ? "/soul" : undefined
                  }
                  onOpenSoul={() => {
                    if (user && selectedSavedRow && !isSelfRow(selectedSavedRow)) {
                      writeSoulLastPersonId(user.id, selectedSavedRow.id);
                    }
                  }}
                  showSignalStrip
                  syncedTab={p1Tab}
                  syncedCenterFilter={p1CenterFilter}
                  mapLayer={mapLayer}
                  onMapLayerChange={(layer) => {
                    setMapLayer(layer);
                    setSkyLayerOn(layer === "sky");
                    if (layer !== "chart") {
                      setShowAllBridges(false);
                      setActiveBridgeChipId(null);
                    }
                  }}
                  liveSkyBridgeCount={liveSkyBridgeCount}
                  relationalHighlight={relationalHighlight}
                  relationalBridgeSlot={
                    relationalBridge && selectedSavedRow && !isSelfRow(selectedSavedRow) ? (
                      <ChartRelationalBridgeCard
                        summary={relationalBridge}
                        soulHref="/soul"
                        onOpenSoul={() => {
                          if (user && selectedSavedRow) {
                            writeSoulLastPersonId(user.id, selectedSavedRow.id);
                          }
                        }}
                        activeChipId={activeBridgeChipId}
                        showAllOnMap={showAllBridges}
                        onSelectChip={handleSelectBridgeChip}
                        onToggleShowAll={handleToggleShowAllBridges}
                      />
                    ) : null
                  }
                  todaySky={skyOverlayForChart}
                  todaySkyStatus={skyStatusForChart}
                  todaySkyChartKey={chartNavKey}
                  todaySkyOn={skyLayerOn}
                  onTodaySkyOnChange={(on) => {
                    setSkyLayerOn(on);
                    setMapLayer((prev) => (on ? "sky" : prev === "sky" ? "chart" : prev));
                  }}
                />
              </div>

              <div id="snapshot" className="min-w-0 space-y-3 scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]">
                {firstRunYouReveal ? (
                  <div
                    data-testid="first-run-natal-reveal"
                    className="rounded-2xl border border-growth bg-growth-soft p-3.5 text-sm text-growth-ink"
                  >
                    <p data-testid="first-run-natal-line" tabIndex={-1}>
                      {t("chart.firstRun.natalLine")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <Link
                        href="/transits"
                        data-testid="first-run-see-todays-move"
                        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                      >
                        {t("chart.firstRun.seeTodaysMove")}
                      </Link>
                      <button
                        type="button"
                        data-testid="first-run-open-story"
                        onClick={() => {
                          setWelcomeStorySlide(0);
                          setWelcomeStoryOpen(true);
                        }}
                        className="inline-flex min-h-11 items-center font-medium underline underline-offset-2"
                      >
                        {t("welcome.firstRun.openStory")}
                      </button>
                    </div>
                  </div>
                ) : null}
                <div
                  ref={desktopInspectorRef}
                  className="scroll-mt-[calc(var(--app-header-h,5.5rem)+var(--chart-section-nav-h,3.25rem)+0.5rem)]"
                >
                  <ChartInspectorPanel variant="desktop" {...inspectorSharedProps} />
                </div>
                {viewMode === "saved" && savedTimeUnknown ? (
                  <p
                    data-testid="chart-time-unknown-caveat"
                    className="rounded-xl border border-border bg-sunken px-3.5 py-2.5 text-xs leading-relaxed text-fg-secondary"
                  >
                    {chartPersonName
                      ? t("chart.timeUnknownCaveat.other", { name: chartPersonName })
                      : t("chart.timeUnknownCaveat")}
                  </p>
                ) : null}
                <ChartProposalTabs
                  tab={p1Tab}
                  onTabChange={handleUserTabChange}
                  tabResetSeq={chartTabResetSeq}
                  centerFilter={p1CenterFilter}
                  onCenterFilterChange={handleCenterFilterChange}
                  savedPeople={savedPeople}
                  currentChartId={viewMode === "saved" ? editingChartId : null}
                  selection={p1Selection}
                  onHighlightChannelOnMap={highlightOnMap}
                  onHighlightCenterOnMap={highlightOnMap}
                  onSelect={(next) => {
                    handleP1Select(next);
                    if (
                      next &&
                      typeof window !== "undefined" &&
                      window.innerWidth >= 1024 &&
                      desktopInspectorRef.current
                    ) {
                      const headerH =
                        parseFloat(
                          getComputedStyle(document.documentElement).getPropertyValue("--app-header-h"),
                        ) || 88;
                      const utilH =
                        parseFloat(
                          getComputedStyle(document.documentElement).getPropertyValue("--chart-section-nav-h"),
                        ) || 52;
                      const rect = desktopInspectorRef.current.getBoundingClientRect();
                      if (rect.top < headerH + utilH) {
                        desktopInspectorRef.current.scrollIntoView({
                          behavior: motionScrollBehavior(),
                          block: "nearest",
                        });
                      }
                    }
                  }}
                  chart={chart}
                  personality={personality}
                  design={design}
                  definedCenters={defined}
                  activeChannels={activeChannelList}
                  hangingGates={hangingGates}
                  activatedGates={activatedGateSet}
                  personalityGates={personalityGateSet}
                  designGates={designGateSet}
                  typeKey={typeKey}
                  profileStr={profileStr}
                  strategyStr={strategyStr}
                  authorityStr={authorityStr}
                  definitionStr={definitionStr}
                  personName={chartPersonName}
                  variableArrows={variableArrowsFromChart(chart)}
                  timeUnknown={environmentApprox}
                  defEssayExpandToken={defEssayExpandToken}
                  crossExpandToken={crossExpandToken}
                  planetsExpandToken={planetsExpandToken}
                  centerExpandRequest={centerExpandRequest}
                  channelExpandRequest={channelExpandRequest}
                  liveSkyGateSet={liveSkyGateSet}
                  liveSkyBridgeCount={liveSkyBridgeCount}
                  onActivateSkyLens={() => {
                    setMapLayer("sky");
                    setSkyLayerOn(true);
                    setShowAllBridges(false);
                    setActiveBridgeChipId(null);
                  }}
                  mindStyleEnabled={
                    viewMode === "saved" &&
                    selectedSavedRow != null &&
                    isSelfRow(selectedSavedRow)
                  }
                  mindStyleChartId={selectedSavedRow?.id ?? null}
                  welcomeStorySeen={welcomeStorySeen}
                  onOpenWelcomeStory={(slide = 0) => {
                    setWelcomeStorySlide(slide);
                    setWelcomeStoryOpen(true);
                  }}
                  onDismissWelcomeBanner={() => {
                    writeWelcomeStorySeen(userId, ownChartId);
                    setWelcomeStorySeen(true);
                  }}
                  onCoachJump={(targetId, domain) => jumpToSection(targetId, domain)}
                />
              </div>
            </div>

            <ChartInspectorPanel variant="sheet" {...inspectorSharedProps} />
            <ChartVisualKeyModal open={visualKeyOpen} onClose={() => setVisualKeyOpen(false)} />
            <ChartWelcomeStory
              open={welcomeStoryOpen}
              initialSlide={welcomeStorySlide}
              onClose={(markSeen = true) => {
                setWelcomeStoryOpen(false);
                if (markSeen) {
                  writeWelcomeStorySeen(userId, ownChartId);
                  setWelcomeStorySeen(true);
                }
              }}
              typeKey={typeKey}
              profileStr={profileStr}
              strategyStr={strategyStr}
              authorityStr={authorityStr}
              definitionStr={definitionStr}
              definedCenters={defined}
              activeChannelCount={activeChannelList.length}
              onInspectOpenCenter={(ck) => {
                setWelcomeStoryOpen(false);
                writeWelcomeStorySeen(userId, ownChartId);
                setWelcomeStorySeen(true);
                handleP1Select({ kind: "center", center: ck });
                handleTabChange("centers");
                setCenterExpandRequest((prev) => ({ center: ck, seq: (prev?.seq ?? 0) + 1 }));
              }}
            />
          </>
        ) : null}
      </div>

      {pendingConfirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPendingConfirm(null)}
          data-testid="profile-confirm-backdrop"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={(locale as DisplayLocale) === "es" ? "Confirmación" : locale === "nl" ? "Bevestiging" : "Confirmation"}
            className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
            data-testid="profile-confirm-dialog"
          >
            <p className="text-sm leading-relaxed text-fg">{pendingConfirm.message}</p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                ref={confirmCancelRef}
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border bg-sunken px-4 py-2 text-sm font-medium text-fg transition hover:opacity-90"
                data-testid="profile-confirm-cancel"
              >
                {t("settings.cancel")}
              </button>
              <button
                type="button"
                onClick={pendingConfirm.onConfirm}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-sm font-medium text-fg-inverse transition hover:opacity-90 ${
                  pendingConfirm.destructive ? "bg-danger" : "bg-growth"
                }`}
                data-testid="profile-confirm-accept"
              >
                {pendingConfirm.confirmLabel || ((locale as DisplayLocale) === "es" ? "Confirmar" : locale === "nl" ? "Bevestigen" : "Confirm")}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <AddPersonSheet
        open={addPersonOpen}
        onClose={() => setAddPersonOpen(false)}
        context="chart"
        savedCount={savedPeople.length}
        maxPeople={MAX_PEOPLE}
        onCreated={(created) => {
          void handlePersonAdded(created);
        }}
      />
    </>
  );
}

export default function ProfilePageRoute() {
  return (
    <Suspense fallback={<ChartSkeleton />}>
      <ProfilePage />
    </Suspense>
  );
}
