"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  api,
  isApiError,
  type SavedChartRow,
  type SoulCard,
  type SoulContext,
  type SoulPendingConnection,
  type SoulSyncResult,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSoulCopy } from "@/lib/soulCopy";
import { useApp } from "@/lib/store";
import { readSessionToken } from "@/lib/session";
import { Heart, Link2 } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import LiteracyCoach from "@/components/LiteracyCoach";
import { AddPersonSheet } from "@/components/AddPersonSheet";
import { BiohackingEntitlementGate } from "@/components/BiohackingEntitlementGate";
import { SharePairSheet } from "@/components/share/SharePairSheet";
import type { SharePairBar } from "@/components/share/SharePairCard";
import { SoulSkeleton } from "@/components/PageSkeleton";
import PartnerOverviewCard from "@/components/soul/PartnerOverviewCard";
import SoulPlaybookPanel from "@/components/soul/SoulPlaybookPanel";
import {
  pickSoulOpenPerson,
  readSoulLastPersonId,
  readSoulRecentPersonIds,
  recordSoulRecentPersonId,
  writeSoulLastPersonId,
  writeSoulRecentPersonIds,
} from "@/lib/soulLastSelected";
import { composeSoulClosedCard } from "@/lib/soulPairCardCopy";
import { displayChannelName, displayType } from "@/lib/hdCore";
import { partnerFirstNameFromLabel, quietTypeProfile } from "@/lib/soulPairNames";
import { computeCompassCoordinates, extractChartMechanics } from "@/lib/soulEnergyCompass";
import SoulPairCard from "@/components/soul/SoulPairCard";
import SoulUtilityBar from "@/components/soul/SoulUtilityBar";
import EnergyCompass from "@/components/soul/EnergyCompass";
import SoulHeroCard from "@/components/soul/SoulHeroCard";
import { SoulInviteSheet } from "@/components/soul/SoulInviteSheet";
import { SoulPendingBanner } from "@/components/soul/SoulPendingBanner";
import { SOUL_CONNECTIONS_CHANGED_EVENT } from "@/lib/soulPendingEvents";
import SoulSpectrumsPanel from "@/components/soul/SoulSpectrumsPanel";
import SoulChannelsExplorer from "@/components/soul/SoulChannelsExplorer";
import SoulCentersPanel from "@/components/soul/SoulCentersPanel";
import SoulEssentialsPanel from "@/components/soul/SoulEssentialsPanel";
import { type SoulChannelJump } from "@/lib/soulMechanicsUpgrade";
import {
  NAV_RESET_EVENT,
  resetWindowScrollToTop,
  scheduleTabAreaScrollToTop,
} from "@/lib/primaryTabScroll";
import "@/components/soul/soul-nav.css";

/** Default playbook context (tabs removed, single Playbook view). */
const PLAYBOOK_CONTEXT: SoulContext = "life";

/** Fallback card order for life context when API omits playbook.card_order. */
const LIFE_CARD_ORDER = [
  "somatic_playbook",
  "power_dynamics",
  "circuit_bridge",
  "spark_glue",
];

function isAuraSchema(res: SoulSyncResult): boolean {
  return Boolean(res?.signature?.id) && res.natural_fit == null;
}

function soulSyncCacheKey(
  userId: number,
  selfChartId: number,
  friendChartId: number,
  ctx: SoulContext,
): string {
  return `${userId}:${selfChartId}:${friendChartId}:${ctx}`;
}

function isSelfSlot(row: SavedChartRow): boolean {
  return row.slot_kind !== "friend";
}

/** You = Me only: prefer store natal when that row is self. */
function pickMeRow(rows: SavedChartRow[], natalId: number | null): SavedChartRow | null {
  if (natalId != null) {
    const bound = rows.find((r) => r.id === natalId && isSelfSlot(r));
    if (bound) return bound;
  }
  return rows.find((r) => r.slot_kind === "self") ?? rows.find((r) => isSelfSlot(r)) ?? null;
}

function waitTwoFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

/** Smooth-scroll Soul anchors using sticky header offset (--app-header-h / scroll-margin). */
async function jumpSoulSection(id: string) {
  const url = `${window.location.pathname}${window.location.search}#${id}`;
  window.history.replaceState(null, "", url);
  await waitTwoFrames();
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

type SoulSectionId = "essentials" | "love" | "playbook" | "centers" | "channels";

type SoulJumpPlan = {
  section: SoulSectionId | null;
  playbookCard: string | null;
  scrollOnlySpectrums?: boolean;
  viewMode?: "connections" | "compass";
};

function planSoulJump(targetId: string): SoulJumpPlan {
  if (targetId === "soul-compass") {
    return { section: null, playbookCard: null, viewMode: "compass" };
  }
  if (targetId === "soul-chapter-essentials") {
    return { section: "essentials", playbookCard: null, viewMode: "connections" };
  }
  if (targetId === "soul-chapter-love") {
    return { section: "love", playbookCard: null, viewMode: "connections" };
  }
  if (targetId === "soul-hero") {
    return { section: null, playbookCard: null, viewMode: "connections" };
  }
  if (targetId === "soul-spectrums") {
    return { section: null, playbookCard: null, scrollOnlySpectrums: true, viewMode: "connections" };
  }
  if (targetId === "soul-completed-channels") {
    return { section: "channels", playbookCard: null, viewMode: "connections" };
  }
  if (targetId === "soul-conditioning") {
    return { section: "centers", playbookCard: null, viewMode: "connections" };
  }
  if (targetId === "soul-cards") {
    return { section: "playbook", playbookCard: null, viewMode: "connections" };
  }
  const cardMatch = /^soul-card-(.+)$/.exec(targetId);
  if (cardMatch) {
    return { section: "playbook", playbookCard: cardMatch[1], viewMode: "connections" };
  }
  return { section: null, playbookCard: null };
}

function SoulUnlockedContent({ canAddMore = true }: { canAddMore?: boolean }) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  const { user, natalChartId, sessionReady, biohackingUnlocked } = useApp();
  const [charts, setCharts] = useState<SavedChartRow[]>([]);
  const [linkedPeople, setLinkedPeople] = useState<SavedChartRow[]>([]);
  const [pendingConnections, setPendingConnections] = useState<SoulPendingConnection[]>([]);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartsError, setChartsError] = useState<string | null>(null);
  const chartsReqRef = useRef(0);
  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pairShareOpen, setPairShareOpen] = useState(false);
  const [proAddNote, setProAddNote] = useState<string | null>(null);
  const appliedAddQueryRef = useRef(false);
  const appliedPersonQueryRef = useRef(false);

  const [friendId, setFriendId] = useState<number | null>(null);
  const [recentPersonIds, setRecentPersonIds] = useState<number[]>([]);
  const recentPersonIdsRef = useRef<number[]>([]);
  recentPersonIdsRef.current = recentPersonIds;
  const context = PLAYBOOK_CONTEXT;

  // A reading is stored with the person it was requested for; render only when that is
  // still the selected person so a switch never paints the previous person's reading.
  const [reading, setReading] = useState<{ friendId: number; data: SoulSyncResult } | null>(
    null,
  );
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [apiMissing, setApiMissing] = useState(false);
  const [schemaLag, setSchemaLag] = useState(false);
  const [activeSection, setActiveSection] = useState<SoulSectionId>("essentials");
  const [channelJump, setChannelJump] = useState<SoulChannelJump | null>(null);
  const [highlightedCenter, setHighlightedCenter] = useState<string | null>(null);
  const [openPlaybookCard, setOpenPlaybookCard] = useState<string | null>(null);
  const [loveFocusElementId, setLoveFocusElementId] = useState<string | null>(null);
  const [allExpanded, setAllExpanded] = useState(false);
  const [expandAllSignal, setExpandAllSignal] = useState<{
    expanded: boolean;
    seq: number;
  } | null>(null);
  const [markingPartner, setMarkingPartner] = useState(false);
  const [markPartnerError, setMarkPartnerError] = useState<string | null>(null);
  const [removingPartner, setRemovingPartner] = useState(false);
  const [removePartnerError, setRemovePartnerError] = useState<string | null>(null);
  const [syncEpoch, setSyncEpoch] = useState(0);
  const [viewMode, setViewMode] = useState<"connections" | "compass">("connections");
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const [chromeResetSeq, setChromeResetSeq] = useState(0);
  const [tabResetSeq, setTabResetSeq] = useState(0);
  const hashJumpDoneRef = useRef(false);
  const syncCacheRef = useRef<Map<string, SoulSyncResult>>(new Map());

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "compass") {
      setViewMode("compass");
    }
  }, []);

  useEffect(() => {
    if (user?.id == null) {
      setRecentPersonIds([]);
      return;
    }
    setRecentPersonIds(readSoulRecentPersonIds(user.id));
  }, [user?.id]);

  const applySoulJumpPlan = useCallback((targetId: string) => {
    const plan = planSoulJump(targetId);
    if (plan.viewMode) {
      setViewMode(plan.viewMode);
    }
    if (plan.section) {
      setViewMode("connections");
      setActiveSection(plan.section);
      if (plan.section === "playbook" && plan.playbookCard) {
        setOpenPlaybookCard(plan.playbookCard);
      }
    } else if (plan.scrollOnlySpectrums) {
      setViewMode("connections");
    }
  }, []);

  const handleSoulJump = useCallback(
    async (targetId: string) => {
      applySoulJumpPlan(targetId);
      // Let React commit active tab / nested card before scrolling.
      await waitTwoFrames();
      await waitTwoFrames();
      await jumpSoulSection(targetId);
    },
    [applySoulJumpPlan],
  );

  const refreshConnections = useCallback(async () => {
    if (!user?.id) {
      setLinkedPeople([]);
      setPendingConnections([]);
      return;
    }
    try {
      const data = await api.getSoulConnections();
      setLinkedPeople(data.connected || []);
      setPendingConnections(data.pending || []);
    } catch {
      /* keep existing manual charts unaffected if connections endpoint lags */
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    const onChanged = () => {
      syncCacheRef.current.clear();
      void refreshConnections();
    };
    window.addEventListener(SOUL_CONNECTIONS_CHANGED_EVENT, onChanged);
    return () => {
      window.removeEventListener(SOUL_CONNECTIONS_CHANGED_EVENT, onChanged);
    };
  }, [user?.id, refreshConnections]);

  const loadCharts = useCallback(async () => {
    const reqId = ++chartsReqRef.current;
    if (!user?.id) {
      // Stay in loading if a session is still hydrating so we never flash empty Soul.
      if (!sessionReady || readSessionToken()) return;
      setCharts([]);
      setLinkedPeople([]);
      setPendingConnections([]);
      setChartsLoading(false);
      return;
    }
    setChartsLoading(true);
    setChartsError(null);
    try {
      const [rows, connData] = await Promise.all([
        api.charts(user.id),
        api.getSoulConnections().catch(() => ({ connected: [], pending: [] })),
      ]);
      if (reqId !== chartsReqRef.current) return;
      setCharts(rows);
      setLinkedPeople(connData.connected || []);
      setPendingConnections(connData.pending || []);
    } catch (e) {
      if (reqId !== chartsReqRef.current) return;
      setChartsError(e instanceof Error ? e.message : String(e));
      setCharts([]);
    } finally {
      if (reqId === chartsReqRef.current) {
        setChartsLoading(false);
      }
    }
  }, [user?.id, sessionReady]);

  useEffect(() => {
    if (!sessionReady) return;
    void loadCharts();
  }, [sessionReady, loadCharts]);

  const meRow = useMemo(
    () => pickMeRow(charts, natalChartId),
    [charts, natalChartId],
  );
  const meId = meRow?.id ?? null;

  const personOptions = useMemo(() => {
    const manual =
      meId == null
        ? charts.filter((r) => r.slot_kind === "friend")
        : (() => {
            const others = charts.filter((r) => r.id !== meId);
            const friends = others.filter((r) => r.slot_kind === "friend");
            return friends.length ? friends : others;
          })();
    return [...manual, ...linkedPeople];
  }, [charts, linkedPeople, meId]);

  const lastUserIdRef = useRef<number | null>(null);

  useEffect(() => {
    const userChanged = lastUserIdRef.current !== (user?.id ?? null);
    lastUserIdRef.current = user?.id ?? null;
    if (userChanged) {
      syncCacheRef.current.clear();
      appliedPersonQueryRef.current = false;
    }
    if (!personOptions.length) {
      setFriendId(null);
      return;
    }
    if (!appliedPersonQueryRef.current && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const rawPerson = params.get("person");
      if (rawPerson != null) {
        const parsed = Number(rawPerson);
        if (Number.isFinite(parsed) && personOptions.some((o) => o.id === parsed)) {
          appliedPersonQueryRef.current = true;
          setFriendId(parsed);
          if (user?.id != null) writeSoulLastPersonId(user.id, parsed);
          params.delete("person");
          const qs = params.toString();
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
          );
          return;
        }
      }
    }
    const rememberedId = user?.id != null ? readSoulLastPersonId(user.id) : null;
    setFriendId((prev) =>
      pickSoulOpenPerson({
        options: personOptions,
        meId,
        previousId: userChanged ? null : prev,
        rememberedId,
      }),
    );
  }, [personOptions, meId, user?.id]);

  const selectedFriend = useMemo(
    () => personOptions.find((r) => r.id === friendId) ?? null,
    [personOptions, friendId],
  );
  const isPartnerSelected = selectedFriend?.role === "partner";

  // Changing person resets nested states and always opens on Essentials.
  useEffect(() => {
    setOpenPlaybookCard(null);
    setLoveFocusElementId(null);
    setChannelJump(null);
    setHighlightedCenter(null);
    setAllExpanded(false);
    setExpandAllSignal(null);
    setMarkPartnerError(null);
    setRemovePartnerError(null);
    setChromeResetSeq((n) => n + 1);
    setTabResetSeq((n) => n + 1);
    hashJumpDoneRef.current = false;
    setActiveSection("essentials");
  }, [friendId]);

  const handleChangeViewMode = useCallback((next: "connections" | "compass") => {
    setViewMode(next);
    setOpenPlaybookCard(null);
    setLoveFocusElementId(null);
    setChannelJump(null);
    setHighlightedCenter(null);
    setAllExpanded(false);
    setExpandAllSignal(null);
    setChromeResetSeq((n) => n + 1);
    setTabResetSeq((n) => n + 1);
    if (next === "connections") {
      setActiveSection("essentials");
    }
    resetWindowScrollToTop();
  }, []);

  useEffect(() => {
    const onNavReset = (ev: Event) => {
      const path = (ev as CustomEvent<{ path?: string }>).detail?.path;
      if (path !== "/soul") return;
      setViewMode("connections");
      setActiveSection("essentials");
      setOpenPlaybookCard(null);
      setLoveFocusElementId(null);
      setChannelJump(null);
      setHighlightedCenter(null);
      setAllExpanded(false);
      setExpandAllSignal(null);
      setChromeResetSeq((n) => n + 1);
      setTabResetSeq((n) => n + 1);
      hashJumpDoneRef.current = false;
      resetWindowScrollToTop();
    };
    window.addEventListener(NAV_RESET_EVENT, onNavReset);
    return () => {
      window.removeEventListener(NAV_RESET_EVENT, onNavReset);
    };
  }, []);

  const handleSelectPerson = useCallback(
    (next: number) => {
      if (user?.id != null && meId != null) {
        const hit = syncCacheRef.current.get(
          soulSyncCacheKey(user.id, meId, next, context),
        );
        if (hit) {
          setReading({ friendId: next, data: hit });
          setSyncLoading(false);
          setSyncError(null);
        }
      }
      setFriendId(next);
      if (viewModeRef.current === "connections") {
        resetWindowScrollToTop();
      }
      if (user?.id != null) {
        writeSoulLastPersonId(user.id, next);
        const updated = recordSoulRecentPersonId(recentPersonIdsRef.current, next);
        recentPersonIdsRef.current = updated;
        setRecentPersonIds(updated);
        writeSoulRecentPersonIds(user.id, updated);
      }
    },
    [user?.id, meId, context],
  );

  const handleMarkAsPartner = useCallback(async () => {
    if (!selectedFriend || markingPartner) return;
    const targetId = selectedFriend.id;
    const targetUserId = user?.id ?? null;
    const reqId = ++chartsReqRef.current;
    const safeLabel = (selectedFriend.label || "").trim() || "Friend";
    setMarkingPartner(true);
    setMarkPartnerError(null);
    try {
      if (selectedFriend.source === "linked" && selectedFriend.connection_id != null) {
        await api.setSoulConnectionRole(selectedFriend.connection_id, "partner");
        if (lastUserIdRef.current !== targetUserId) return;
        setLinkedPeople((prev) =>
          prev.map((row) =>
            row.connection_id === selectedFriend.connection_id ? { ...row, role: "partner" } : row,
          ),
        );
      } else {
        await api.renameChart(targetId, safeLabel, "partner");
        if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
        // Quiet charts refresh (avoid soul-loading flash) so switcher & ribbon gain Partner.
        if (targetUserId != null) {
          const rows = await api.charts(targetUserId);
          if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
          setCharts(rows);
        }
      }
      // Clear stale pre-partner reading before re-sync so Love never snaps back.
      syncCacheRef.current.clear();
      setReading(null);
      setSyncLoading(true);
      setSyncEpoch((n) => n + 1);
    } catch (e) {
      if (lastUserIdRef.current === targetUserId) {
        setMarkPartnerError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setMarkingPartner(false);
    }
  }, [selectedFriend, markingPartner, user?.id]);

  const handleRemoveAsPartner = useCallback(async () => {
    if (!selectedFriend || removingPartner) return;
    const targetId = selectedFriend.id;
    const targetUserId = user?.id ?? null;
    const reqId = ++chartsReqRef.current;
    const safeLabel = (selectedFriend.label || "").trim() || "Friend";
    setRemovingPartner(true);
    setRemovePartnerError(null);
    try {
      if (selectedFriend.source === "linked" && selectedFriend.connection_id != null) {
        await api.setSoulConnectionRole(selectedFriend.connection_id, "person");
        if (lastUserIdRef.current !== targetUserId) return;
        setLinkedPeople((prev) =>
          prev.map((row) =>
            row.connection_id === selectedFriend.connection_id ? { ...row, role: "person" } : row,
          ),
        );
      } else {
        // Clear the Partner tag only: same label, existing rename API, person stays selected.
        await api.renameChart(targetId, safeLabel, "person");
        if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
        if (targetUserId != null) {
          const rows = await api.charts(targetUserId);
          if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
          setCharts(rows);
        }
      }
      syncCacheRef.current.clear();
      setReading(null);
      setSyncLoading(true);
      setSyncEpoch((n) => n + 1);
      setActiveSection((prev) => (prev === "love" ? "essentials" : prev));
    } catch (e) {
      if (lastUserIdRef.current === targetUserId) {
        setRemovePartnerError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setRemovingPartner(false);
    }
  }, [selectedFriend, removingPartner, user?.id]);

  const handleDisconnect = useCallback(
    async (connectionId: number) => {
      try {
        await api.deleteSoulConnection(connectionId);
        void triggerHaptic("light");
        syncCacheRef.current.clear();
        setLinkedPeople((prev) => prev.filter((row) => row.connection_id !== connectionId));
        setReading((prev) => (prev?.friendId === -connectionId ? null : prev));
      } catch (e) {
        setSyncError(e instanceof Error ? e.message : String(e));
      }
    },
    [],
  );

  const result = reading && reading.friendId === friendId ? reading.data : null;

  const activeCompassCoords = useMemo(
    () => (meRow && selectedFriend ? computeCompassCoordinates(meRow, selectedFriend) : null),
    [meRow, selectedFriend],
  );

  const selfGates = useMemo(
    () => (meRow ? extractChartMechanics(meRow).gates : null),
    [meRow],
  );
  const friendGates = useMemo(
    () => (selectedFriend ? extractChartMechanics(selectedFriend).gates : null),
    [selectedFriend],
  );
  const friendFirstName = partnerFirstNameFromLabel(
    result?.friend?.label || selectedFriend?.label,
  );
  const allBridges = useMemo(
    () => [...(result?.split_bridges ?? []), ...(result?.friend_split_bridges ?? [])],
    [result],
  );

  useEffect(() => {
    if (viewMode !== "connections") return;
    if (!user?.id || meId == null || friendId == null || meId === friendId) {
      setReading(null);
      return;
    }
    const requestedFor = friendId;
    const cacheKey = soulSyncCacheKey(user.id, meId, friendId, context);
    const cached = syncCacheRef.current.get(cacheKey);
    if (cached) {
      setReading((prev) =>
        prev?.friendId === requestedFor && prev.data === cached
          ? prev
          : { friendId: requestedFor, data: cached },
      );
      setSyncLoading(false);
      setSyncError(null);
      setApiMissing(false);
      setSchemaLag(false);
      return;
    }
    let cancelled = false;
    setSyncLoading(true);
    setSyncError(null);
    setApiMissing(false);
    setSchemaLag(false);
    api
      .soulSync({
        user_id: user.id,
        self_chart_id: meId,
        friend_chart_id: friendId,
        context,
      })
      .then((res) => {
        if (cancelled) return;
        if (!isAuraSchema(res)) {
          setSchemaLag(true);
          setReading(null);
          return;
        }
        // Drop a payload that names a different person than the one requested.
        if (res.friend?.id != null && res.friend.id !== requestedFor) return;
        syncCacheRef.current.set(cacheKey, res);
        setReading({ friendId: requestedFor, data: res });
      })
      .catch((e) => {
        if (cancelled) return;
        const status = isApiError(e) ? e.status : 0;
        const msg = e instanceof Error ? e.message : String(e);
        if (status === 405 || (status === 404 && !/chart not found/i.test(msg))) {
          setApiMissing(true);
          setSyncError(null);
        } else {
          setSyncError(msg);
        }
        setReading(null);
      })
      .finally(() => {
        if (!cancelled) setSyncLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, meId, friendId, context, syncEpoch, viewMode]);

  const handleJumpToChannel = useCallback((jump: SoulChannelJump) => {
    setAllExpanded(false);
    setExpandAllSignal(null);
    setChromeResetSeq((n) => n + 1);
    setHighlightedCenter(null);
    setChannelJump(jump);
    setActiveSection("channels");
  }, []);

  const handleJumpToCenter = useCallback((center: string) => {
    setAllExpanded(false);
    setExpandAllSignal(null);
    setChromeResetSeq((n) => n + 1);
    setChannelJump(null);
    setHighlightedCenter(center);
    setActiveSection("centers");
    void (async () => {
      await waitTwoFrames();
      await waitTwoFrames();
      document
        .getElementById(`soul-center-${center}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    })();
  }, []);

  const handleJumpToPlaybookCard = useCallback(
    (cardId: string) => {
      setAllExpanded(false);
      setExpandAllSignal(null);
      setChromeResetSeq((n) => n + 1);
      setChannelJump(null);
      setHighlightedCenter(null);
      void handleSoulJump(`soul-card-${cardId}`);
    },
    [handleSoulJump],
  );

  const handleJumpToLove = useCallback((elementId: string) => {
    setAllExpanded(false);
    setExpandAllSignal(null);
    setChromeResetSeq((n) => n + 1);
    setChannelJump(null);
    setHighlightedCenter(null);
    setLoveFocusElementId(elementId);
    setActiveSection("love");
    void (async () => {
      await waitTwoFrames();
      await waitTwoFrames();
      (
        document.getElementById(elementId) ??
        document.getElementById("soul-chapter-love")
      )?.scrollIntoView({ behavior: "smooth", block: "center" });
    })();
  }, []);

  const handleClearChannelJump = useCallback(() => {
    setChannelJump(null);
  }, []);

  const handleSelectSection = useCallback((sectionId: SoulSectionId) => {
    void triggerHaptic("light");
    setAllExpanded(false);
    setExpandAllSignal(null);
    setOpenPlaybookCard(null);
    setLoveFocusElementId(null);
    setChannelJump(null);
    setHighlightedCenter(null);
    setChromeResetSeq((n) => n + 1);
    setTabResetSeq((n) => n + 1);
    setActiveSection(sectionId);
    scheduleTabAreaScrollToTop(tabsAnchorRef.current, [
      "--app-header-h",
      "--soul-utility-bar-h",
    ]);
  }, []);

  const handleOpenCentersFromChannels = useCallback(() => {
    handleSelectSection("centers");
  }, [handleSelectSection]);

  // Keep activeSection valid when Partner Love overview is absent.
  useEffect(() => {
    if (!result || syncLoading) return;
    const loveAvailable =
      result.friend?.role === "partner" && Boolean(result.partner_overview);
    if (!loveAvailable && activeSection === "love") {
      setActiveSection("essentials");
    }
  }, [result, syncLoading, activeSection]);

  // Deep-link: activate matching tab/card then scroll once result is ready.
  useEffect(() => {
    if (!result || hashJumpDoneRef.current) return;
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) {
      hashJumpDoneRef.current = true;
      return;
    }
    hashJumpDoneRef.current = true;
    applySoulJumpPlan(hash);
    void (async () => {
      await waitTwoFrames();
      await waitTwoFrames();
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    })();
  }, [result, applySoulJumpPlan]);

  const hasMe = meId != null;
  const enoughPeople = hasMe && personOptions.length >= 1;

  const orderedCards = useMemo(() => {
    if (!result?.cards) return [];
    const byId = new Map(result.cards.map((c) => [c.id, c]));
    const order = result.playbook?.card_order?.length
      ? result.playbook.card_order
      : LIFE_CARD_ORDER;
    const ordered = order.map((id) => byId.get(id)).filter(Boolean) as SoulCard[];
    for (const c of result.cards) {
      if (!order.includes(c.id)) ordered.push(c);
    }
    return ordered;
  }, [result]);

  const handleTogglePlaybookCard = useCallback((cardId: string) => {
    setOpenPlaybookCard((prev) => {
      const cur = prev;
      return cur === cardId ? null : cardId;
    });
  }, []);

  const handleToggleExpandAll = useCallback(() => {
    void triggerHaptic("light");
    const next = !allExpanded;
    setAllExpanded(next);
    setExpandAllSignal((signal) => ({
      expanded: next,
      seq: (signal?.seq ?? 0) + 1,
    }));
  }, [allExpanded]);

  const handleJumpToCompass = useCallback(() => {
    void triggerHaptic("light");
    setViewMode("compass");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const isPartner = Boolean(
    result && result.friend?.role === "partner" && Boolean(result.partner_overview),
  );
  const currentSection: SoulSectionId =
    activeSection === "love" && !isPartner ? "essentials" : activeSection;

  const playbookPairMeta = useMemo(() => {
    if (!result) return null;
    const selfMeta =
      quietTypeProfile(result.self?.type, result.self?.profile, locale) ||
      (result.self?.type ? displayType(result.self.type, locale) : "");
    const friendMeta =
      quietTypeProfile(result.friend?.type, result.friend?.profile, locale) ||
      (result.friend?.type ? displayType(result.friend.type, locale) : "");
    const joined = [selfMeta, friendMeta].filter(Boolean).join(" + ");
    return joined || null;
  }, [result, locale]);

  const sectionTabs: Array<{ id: SoulSectionId; label: string; isLove?: boolean }> = [
    { id: "essentials", label: t("soul.ess.tabEssentials") },
  ];
  if (isPartner) {
    sectionTabs.push({ id: "love", label: t("soul.nav.tabLove"), isLove: true });
  }
  sectionTabs.push(
    { id: "playbook", label: t("soul.nav.tabPlaybook") },
    { id: "centers", label: t("soul.nav.tabCenters") },
    { id: "channels", label: t("soul.nav.tabChannels") },
  );


  useEffect(() => {
    if (!hasMe || !biohackingUnlocked || appliedAddQueryRef.current) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("add") !== "person") return;
    appliedAddQueryRef.current = true;
    if (canAddMore || personOptions.length === 0) {
      setAddPersonOpen(true);
    } else {
      setProAddNote(t("soulLink.limitProNote"));
    }
    params.delete("add");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
    );
  }, [hasMe, biohackingUnlocked, canAddMore, personOptions.length, t]);

  const handleOpenAddPerson = useCallback(() => {
    if (!canAddMore && personOptions.length >= 1) {
      setProAddNote(t("soulLink.limitProNote"));
      return;
    }
    setProAddNote(null);
    setAddPersonOpen(true);
  }, [canAddMore, personOptions.length, t]);

  const handleOpenInvite = useCallback(() => {
    if (!canAddMore && personOptions.length >= 1) {
      setProAddNote(t("soulLink.limitProNote"));
      return;
    }
    setProAddNote(null);
    setInviteOpen(true);
  }, [canAddMore, personOptions.length, t]);

  const pairCardModel = useMemo(() => {
    if (!result || !meRow || !selectedFriend) return null;
    const closed = composeSoulClosedCard({
      locale,
      mode: result.friend?.role === "partner" ? "partner" : "person",
      signatureId: result.signature?.id,
      fallbackHeading: result.signature?.label || "",
      fallbackBody: result.signature?.subtext || "",
      badges: result.badges || [],
      friendLabel: selectedFriend.label,
    });
    const bars: SharePairBar[] = (result.spectrums || []).slice(0, 3).map((s) => ({
      id: s.id,
      label:
        s.id === "auric_charge"
          ? t("soulLink.spec.intensity")
          : s.id === "circuit_continuity"
            ? t("soulLink.spec.steadiness")
            : s.id === "somatic_pacing"
              ? t("soulLink.spec.pace")
              : s.label,
      lowLabel:
        s.id === "auric_charge"
          ? t("soulLink.spec.intensityLow")
          : s.id === "circuit_continuity"
            ? t("soulLink.spec.steadinessLow")
            : s.id === "somatic_pacing"
              ? t("soulLink.spec.paceLow")
              : s.low_label,
      highLabel:
        s.id === "auric_charge"
          ? t("soulLink.spec.intensityHigh")
          : s.id === "circuit_continuity"
            ? t("soulLink.spec.steadinessHigh")
            : s.id === "somatic_pacing"
              ? t("soulLink.spec.paceHigh")
              : s.high_label,
      position: s.position,
    }));
    const firstEm = result.channel_roles?.electromagnetic?.[0];
    const firstComp = result.channel_roles?.companionship?.[0];
    const emGates = Array.isArray(firstEm?.gates) ? (firstEm.gates as number[]) : [];
    const compGates = Array.isArray(firstComp?.gates) ? (firstComp.gates as number[]) : [];
    const highlightTitle = firstEm
      ? displayChannelName(emGates, String(firstEm.channel || ""), locale)
      : firstComp
        ? displayChannelName(compGates, String(firstComp.channel || ""), locale)
        : closed.heading;
    const highlightBody = closed.paragraph1 || result.signature?.subtext || "";
    return {
      signatureId: result.signature?.id ?? null,
      signatureTitle: closed.heading,
      signatureSubtext: closed.paragraph1 || result.signature?.subtext || "",
      personALabel: user?.first_name?.trim() || t("soul.pair.you"),
      personAMeta: quietTypeProfile(meRow.type, meRow.profile, locale),
      personBLabel: selectedFriend.label || t("chart.people.personFallback"),
      personBMeta: quietTypeProfile(selectedFriend.type, selectedFriend.profile, locale),
      spectrums: bars,
      highlightTitle,
      highlightBody,
    };
  }, [result, meRow, selectedFriend, locale, t, user?.first_name]);

  return (
    <div className="space-y-3 sm:space-y-4" data-testid="soul-unlocked">
      {!sessionReady || chartsLoading || Boolean(!user && readSessionToken()) ? (
        <SoulSkeleton data-testid="soul-loading" />
      ) : chartsError ? (
        <p className="text-sm text-danger" data-testid="soul-charts-error">
          {chartsError}
        </p>
      ) : !hasMe ? (
        <div
          className="rounded-2xl border border-border bg-elevated p-5"
          data-testid="soul-empty-me"
        >
          <p className="mb-3 type-body text-fg-secondary">
            {t("soul.chrome.needsMe")}
          </p>
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
            data-testid="soul-cta-me"
          >
            {t("soul.chrome.openChartSaveMe")}
          </Link>
        </div>
      ) : (
        <>
          <SoulUtilityBar
            personOptions={personOptions}
            selectedId={friendId}
            recentIds={recentPersonIds}
            viewMode={viewMode}
            onSelectPerson={handleSelectPerson}
            onChangeViewMode={handleChangeViewMode}
            onAddPerson={handleOpenAddPerson}
            onInvite={handleOpenInvite}
          />

          {proAddNote ? (
            <p
              role="status"
              data-testid="soul-pro-add-note"
              className="rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-fg-secondary"
            >
              {proAddNote}
            </p>
          ) : null}

          <SoulPendingBanner
            pending={pendingConnections}
            onApproved={(_connId, virtualChartId) => {
              syncCacheRef.current.clear();
              void refreshConnections().then(() => {
                handleSelectPerson(virtualChartId);
                handleChangeViewMode("connections");
              });
            }}
            onIgnored={(connId) => {
              setPendingConnections((prev) => prev.filter((item) => item.connection_id !== connId));
            }}
          />

          {viewMode === "compass" && meRow ? (
            <div id="soul-compass" className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]">
              <EnergyCompass
                meRow={meRow}
                personOptions={personOptions}
                initialSelectedId={friendId}
                onSelectNode={handleSelectPerson}
                onOpenReading={(nextId) => {
                  handleSelectPerson(nextId);
                  handleChangeViewMode("connections");
                }}
                onAddPerson={handleOpenAddPerson}
              />
            </div>
          ) : !enoughPeople ? (
            <div
              className="rounded-2xl border border-border bg-elevated p-5"
              data-testid="soul-empty"
            >
              <p className="mb-1 type-body text-fg-secondary">
                {t("soul.chrome.emptyAddLead")}
              </p>
              <p className="mb-3 type-caption text-fg-secondary">
                {t("soul.chrome.emptyAddBody")}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenAddPerson}
                  data-soul-cta-add-person="soul-cta-add-person"
                  className="inline-flex min-h-11 items-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
                  data-testid="soul-cta-chart"
                >
                  {t("soul.chrome.addPerson")}
                </button>
                <button
                  type="button"
                  onClick={handleOpenInvite}
                  data-testid="soul-empty-invite"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-medium text-fg transition hover:bg-sunken"
                >
                  <Link2 className="h-4 w-4" aria-hidden />
                  <span>{t("soulLink.inviteAction")}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:items-start lg:gap-5 lg:space-y-0">
              {/* Left Column on desktop / Top stack on mobile: Slim Pair Ribbon + Calm Hero Card */}
              <div className="soul-pair-sticky-col">
                <SoulPairCard
                  meRow={meRow}
                  personOptions={personOptions}
                  selectedFriend={selectedFriend}
                  isPartnerSelected={Boolean(isPartnerSelected)}
                  markingPartner={markingPartner}
                  removingPartner={removingPartner}
                  markPartnerError={markPartnerError}
                  removePartnerError={removePartnerError}
                  compassQuadrant={activeCompassCoords?.quadrant ?? null}
                  hideQuadrant
                  onJumpToCompass={handleJumpToCompass}
                  onSelectPerson={handleSelectPerson}
                  onMarkAsPartner={() => {
                    void handleMarkAsPartner();
                  }}
                  onRemoveAsPartner={() => {
                    void handleRemoveAsPartner();
                  }}
                  onAddPerson={handleOpenAddPerson}
                  onInvite={handleOpenInvite}
                  onDisconnect={(connectionId) => {
                    void handleDisconnect(connectionId);
                  }}
                  onSharePair={pairCardModel ? () => setPairShareOpen(true) : undefined}
                />

                <div data-testid="soul-playbook" className="space-y-3">
                  {(apiMissing || schemaLag) && (
                    <div className="soul-muted-banner" data-testid="soul-api-missing">
                      <p className="type-body text-fg-secondary">
                        {t("soul.chrome.staleApi")}
                      </p>
                    </div>
                  )}

                  {syncError && (
                    <p className="text-sm text-danger" data-testid="soul-sync-error">
                      {syncError}
                    </p>
                  )}

                  {syncLoading && !result && (
                    <div
                      className="soul-panel-card p-5"
                      data-testid="soul-sync-loading"
                    >
                      <p className="type-meta">{t("soul.chrome.readingMeet")}</p>
                    </div>
                  )}

                  {result ? (
                    <>
                      {result.friend?.role === "partner" && !result.partner_overview ? (
                        <div
                          className="soul-panel-card p-4"
                          data-testid="soul-partner-overview-missing"
                        >
                          <p className="type-body text-fg-secondary">
                            {t("soul.chrome.partnerOnNeedsSync")}
                          </p>
                        </div>
                      ) : null}

                      <div id="soul-hero">
                        <SoulHeroCard
                          key={`hero-${friendId ?? "none"}-${chromeResetSeq}`}
                          result={result}
                          isPartner={result.friend?.role === "partner"}
                          friendLabel={selectedFriend?.label}
                          disclaimer={sc(result.disclaimer_part, result.disclaimer)}
                          compassQuadrant={activeCompassCoords?.quadrant ?? null}
                          hideDisclaimer
                          expandAllSignal={expandAllSignal}
                          onJumpToCompass={handleJumpToCompass}
                          onJumpToChannel={handleJumpToChannel}
                          onJumpToCenter={handleJumpToCenter}
                          onJumpToPlaybookCard={handleJumpToPlaybookCard}
                          onJumpToLove={handleJumpToLove}
                          onJumpSection={handleSoulJump}
                        />
                      </div>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Right Column on desktop / Below Hero on mobile: Glanceable Spectrums + Flat Section Tabs */}
              {result ? (
                <div className="min-w-0 space-y-3">
                  <div
                    id="soul-spectrums"
                    className="space-y-2"
                    data-testid="soul-spectrums"
                  >
                    <SoulSpectrumsPanel
                      key={`spectrums-${friendId ?? "none"}-${chromeResetSeq}`}
                      spectrums={result.spectrums}
                      channelRoles={result.channel_roles || {}}
                      bridges={allBridges}
                      isPartner={isPartner}
                      onJumpToChannel={handleJumpToChannel}
                      onJumpToCenter={handleJumpToCenter}
                      onJumpToPlaybookCard={handleJumpToPlaybookCard}
                      onJumpToLove={handleJumpToLove}
                    />
                  </div>

                  <div ref={tabsAnchorRef} className="h-0" aria-hidden />
                  {/* Sticky flat section tabs (uses role="group" + aria-pressed) */}
                  <div
                    className="soul-section-tabs"
                    role="group"
                    aria-label={t("soul.nav.sectionsAria")}
                    data-testid="soul-chapter-map"
                  >
                    {sectionTabs.map((tab) => {
                      const active = currentSection === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          data-testid={`soul-tab-${tab.id}`}
                          aria-pressed={active}
                          onClick={() => handleSelectSection(tab.id)}
                          className={[
                            "soul-section-tab",
                            tab.isLove ? "is-love" : "",
                            active ? "is-active" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          {tab.isLove ? (
                            <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          ) : null}
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Flat active section panel */}
                  <div className="soul-p1-enter" key={`${currentSection}-${tabResetSeq}`}>
                    {currentSection === "essentials" ? (
                      <SoulEssentialsPanel
                        key={`essentials-${friendId ?? "none"}`}
                        result={result}
                        friendLabel={result.friend?.label || selectedFriend?.label}
                        isPartner={isPartner}
                        expandAllSignal={expandAllSignal}
                        onSelectSection={handleSelectSection}
                        onJumpToCenter={handleJumpToCenter}
                        onJumpToChannel={handleJumpToChannel}
                        onJumpToPlaybookCard={handleJumpToPlaybookCard}
                      />
                    ) : null}

                    {currentSection === "love" && isPartner && result.partner_overview ? (
                      <div
                        id="soul-chapter-love"
                        data-testid="soul-chapter-love"
                      >
                        <PartnerOverviewCard
                          key={`love-${friendId ?? "none"}`}
                          overview={result.partner_overview}
                          partnerFirstName={partnerFirstNameFromLabel(
                            result.friend?.label || selectedFriend?.label,
                          )}
                          yourType={result.self?.type}
                          theirType={result.friend?.type}
                          yourProfile={result.self?.profile}
                          theirProfile={result.friend?.profile}
                          yourAuthority={result.self?.authority}
                          theirAuthority={result.friend?.authority}
                          channelRoles={result.channel_roles || {}}
                          chapterActive
                          compositeDefinedCenters={result.composite?.defined_centers ?? null}
                          conditioningStrip={result.conditioning_strip}
                          expandAllSignal={expandAllSignal}
                          focusElementId={loveFocusElementId}
                          onJumpToChannel={handleJumpToChannel}
                          onJumpToCenter={handleJumpToCenter}
                          onOpenPlaybook={() => handleSelectSection("playbook")}
                        />
                      </div>
                    ) : null}

                    {currentSection === "playbook" ? (
                      <SoulPlaybookPanel
                        cards={orderedCards}
                        lede={result.playbook?.lede}
                        ledePart={result.playbook?.lede_part}
                        focusHint={result.playbook?.focus_hint}
                        focusHintPart={result.playbook?.focus_hint_part}
                        channelRoles={result.channel_roles || {}}
                        friendName={friendFirstName}
                        pairMeta={playbookPairMeta}
                        isPartner={isPartner}
                        openCardId={openPlaybookCard}
                        expandAllSignal={expandAllSignal}
                        onToggleCard={handleTogglePlaybookCard}
                        onJumpToChannel={handleJumpToChannel}
                        onOpenCenters={() => handleSelectSection("centers")}
                      />
                    ) : null}

                    {currentSection === "centers" ? (
                      <div
                        id="soul-chapter-centers"
                        data-testid="soul-chapter-centers"
                      >
                        <SoulCentersPanel
                          key={`centers-${friendId ?? "none"}`}
                          strip={result.conditioning_strip}
                          composite={result.composite}
                          friendName={friendFirstName}
                          highlightedCenter={highlightedCenter}
                          expandAllSignal={expandAllSignal}
                          onClearHighlight={() => setHighlightedCenter(null)}
                          onOpenChannels={() => handleSelectSection("channels")}
                        />
                      </div>
                    ) : null}

                    {currentSection === "channels" ? (
                      <div
                        id="soul-chapter-channels"
                        data-testid="soul-chapter-channels"
                      >
                        <SoulChannelsExplorer
                          key={`channels-${friendId ?? "none"}`}
                          channelRoles={result.channel_roles || {}}
                          cards={result.cards}
                          showPartnerNuance={result.friend?.role === "partner"}
                          selfType={result.self?.type}
                          friendType={result.friend?.type}
                          friendName={friendFirstName}
                          selfGates={selfGates}
                          friendGates={friendGates}
                          highlight={channelJump}
                          expandAllSignal={expandAllSignal}
                          onClearHighlight={handleClearChannelJump}
                          onOpenCenters={handleOpenCentersFromChannels}
                        />
                      </div>
                    ) : null}
                  </div>

                  {/* Calm toggle: expand or collapse everything on the active tab */}
                  <div className="soul-calm-expand-bar" data-testid="soul-expand-all-bar">
                    <span className="text-xs text-fg-secondary">
                      {t("soul.calm.expandAllPrompt")}
                    </span>
                    <button
                      type="button"
                      data-testid="soul-expand-all-btn"
                      aria-pressed={allExpanded}
                      onClick={handleToggleExpandAll}
                      className="inline-flex min-h-9 items-center rounded-full border border-border bg-elevated px-3.5 py-1.5 text-xs font-semibold text-fg transition hover:border-growth hover:text-growth-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      {allExpanded
                        ? t("soul.calm.collapseAllBtn")
                        : t("soul.calm.expandAllBtn")}
                    </button>
                  </div>

                  {/* Quiet disclaimer below content */}
                  <div className="flex flex-col gap-2 pt-1">
                    <p
                      className="type-caption text-center text-fg-muted"
                      data-testid="soul-disclaimer"
                    >
                      {sc(result.disclaimer_part, result.disclaimer)}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {meRow ? (
            <div className="mt-4 border-t border-border pt-4">
              <LiteracyCoach
                variant="soul"
                onJump={(targetId) => {
                  const loveJump =
                    targetId === "soul-pickers" || targetId === "soul-chapter-love";
                  if (loveJump) {
                    const partnerReady =
                      result?.friend?.role === "partner" &&
                      Boolean(result?.partner_overview);
                    void handleSoulJump(
                      partnerReady ? "soul-chapter-love" : "soul-pickers",
                    );
                    return;
                  }
                  void handleSoulJump(targetId);
                }}
              />
            </div>
          ) : null}
        </>
      )}
      <AddPersonSheet
        open={addPersonOpen}
        onClose={() => setAddPersonOpen(false)}
        context="soul"
        savedCount={charts.length + linkedPeople.length}
        maxPeople={10}
        onInvite={handleOpenInvite}
        onCreated={(created) => {
          setCharts((prev) =>
            prev.some((r) => r.id === created.id) ? prev : [...prev, created],
          );
          handleSelectPerson(created.id);
          setViewMode("connections");
          setAddPersonOpen(false);
          if (user?.id) {
            const targetUserId = user.id;
            const reqId = ++chartsReqRef.current;
            void api
              .charts(targetUserId)
              .then((rows) => {
                if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
                setCharts(rows);
              })
              .catch(() => undefined);
          }
        }}
      />
      <SoulInviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} />
      {pairCardModel ? (
        <SharePairSheet
          open={pairShareOpen}
          onClose={() => setPairShareOpen(false)}
          {...pairCardModel}
        />
      ) : null}
    </div>
  );
}

function LockedSoulMock() {
  const { t } = useI18n();
  return (
    <div className="space-y-4" aria-hidden data-testid="soul-locked-mock">
      <div className="rounded-2xl border border-border bg-elevated p-5">
        <p className="type-caption uppercase tracking-wide text-fg-secondary">
          {t("soul.chrome.auraSignature")}
        </p>
        <p className="mt-1 text-3xl font-bold text-growth">
          ⚡ {t("soul.sig.magnetic_alchemy.title")}
        </p>
        <p className="mt-2 text-sm text-fg-secondary">
          {t("soul.chrome.staticPreview")}
        </p>
        <div className="mt-3 h-12 rounded-xl border border-border bg-sunken" />
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="rounded-xl border border-border bg-sunken p-4">
            <div className="mb-2 h-3 w-24 rounded bg-elevated" />
            <div className="h-2 rounded-full bg-elevated" />
            <div className="mt-2 h-8 rounded bg-elevated" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-elevated p-5">
        <p className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
          {t("page.soul.h1")} {t("soul.chrome.playbookTitle")}
        </p>
        <div className="mt-3 space-y-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 rounded-xl border border-border bg-sunken" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SoulPage() {
  const { t } = useI18n();
  const { user, sessionReady, biohackingUnlocked } = useApp();
  const [grandfatheredState, setGrandfatheredState] = useState<{
    userId: number;
    hasExisting: boolean;
  } | null>(null);

  useEffect(() => {
    if (!sessionReady || biohackingUnlocked || !user?.id) return;
    const uid = user.id;
    let cancelled = false;
    void Promise.all([
      api.charts(uid).catch(() => []),
      api.getSoulConnections().catch(() => ({ connected: [], pending: [] })),
    ]).then(([rows, conns]) => {
      if (cancelled) return;
      const hasManualFriend = rows.some((r) => r.slot_kind === "friend");
      const hasLinked =
        (conns.connected?.length ?? 0) > 0 || (conns.pending?.length ?? 0) > 0;
      setGrandfatheredState({
        userId: uid,
        hasExisting: hasManualFriend || hasLinked,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [sessionReady, biohackingUnlocked, user?.id]);

  const checkingGrandfathered = Boolean(
    !biohackingUnlocked &&
      sessionReady &&
      user?.id &&
      grandfatheredState?.userId !== user.id,
  );
  const hasExistingSoulPeople = Boolean(
    user?.id &&
      grandfatheredState?.userId === user.id &&
      grandfatheredState.hasExisting,
  );

  return (
    <div className="-mt-5 sm:-mt-3" data-testid="soul-page">
      <h1 className="sr-only">{t("page.soul.h1")}</h1>

      {biohackingUnlocked ? (
        <SoulUnlockedContent canAddMore={true} />
      ) : checkingGrandfathered ? (
        <SoulSkeleton data-testid="soul-loading" />
      ) : hasExistingSoulPeople ? (
        <SoulUnlockedContent canAddMore={false} />
      ) : (
        <BiohackingEntitlementGate
          blurredPreview={<LockedSoulMock />}
          teaserTitle={t("gate.unlockTitle")}
          teaserLines={[
            t("gate.soul.signature"),
            t("gate.soul.spectrums"),
            t("gate.soul.playbook"),
          ]}
          previewLockLabel={t("gate.soul.previewLock")}
        >
          <SoulUnlockedContent canAddMore={false} />
        </BiohackingEntitlementGate>
      )}
    </div>
  );
}
