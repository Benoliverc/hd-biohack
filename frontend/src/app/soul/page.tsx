"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  api,
  isApiError,
  type SavedChartRow,
  type SoulCard,
  type SoulContext,
  type SoulSyncResult,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSoulCopy } from "@/lib/soulCopy";
import { useApp } from "@/lib/store";
import { readSessionToken } from "@/lib/session";
import { Heart } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import LiteracyCoach from "@/components/LiteracyCoach";
import { AddPersonSheet } from "@/components/AddPersonSheet";
import { BiohackingEntitlementGate } from "@/components/BiohackingEntitlementGate";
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
import { partnerFirstNameFromLabel } from "@/lib/soulPairNames";
import { computeCompassCoordinates, extractChartMechanics } from "@/lib/soulEnergyCompass";
import SoulPairCard from "@/components/soul/SoulPairCard";
import SoulUtilityBar from "@/components/soul/SoulUtilityBar";
import EnergyCompass from "@/components/soul/EnergyCompass";
import SoulHeroCard from "@/components/soul/SoulHeroCard";
import SoulSpectrumsPanel from "@/components/soul/SoulSpectrumsPanel";
import SoulChannelsExplorer from "@/components/soul/SoulChannelsExplorer";
import SoulCentersPanel from "@/components/soul/SoulCentersPanel";
import { type SoulChannelJump } from "@/lib/soulMechanicsUpgrade";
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

type SoulSectionId = "love" | "playbook" | "channels" | "centers";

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

function SoulUnlockedContent() {
  const { t } = useI18n();
  const sc = useSoulCopy();
  const { user, natalChartId, sessionReady, biohackingUnlocked } = useApp();
  const [charts, setCharts] = useState<SavedChartRow[]>([]);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartsError, setChartsError] = useState<string | null>(null);
  const chartsReqRef = useRef(0);
  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const appliedAddQueryRef = useRef(false);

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
  const [activeSection, setActiveSection] = useState<SoulSectionId>("playbook");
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

  const loadCharts = useCallback(async () => {
    const reqId = ++chartsReqRef.current;
    if (!user?.id) {
      // Stay in loading if a session is still hydrating so we never flash empty Soul.
      if (!sessionReady || readSessionToken()) return;
      setCharts([]);
      setChartsLoading(false);
      return;
    }
    setChartsLoading(true);
    setChartsError(null);
    try {
      const rows = await api.charts(user.id);
      if (reqId !== chartsReqRef.current) return;
      setCharts(rows);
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
    if (meId == null) return charts.filter((r) => r.slot_kind === "friend");
    const others = charts.filter((r) => r.id !== meId);
    const friends = others.filter((r) => r.slot_kind === "friend");
    return friends.length ? friends : others;
  }, [charts, meId]);

  const lastUserIdRef = useRef<number | null>(null);

  useEffect(() => {
    const userChanged = lastUserIdRef.current !== (user?.id ?? null);
    lastUserIdRef.current = user?.id ?? null;
    if (userChanged) {
      syncCacheRef.current.clear();
    }
    if (!personOptions.length) {
      setFriendId(null);
      return;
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

  // Changing person resets nested states and selects Love (for Partner) or Playbook.
  useEffect(() => {
    setOpenPlaybookCard(null);
    setLoveFocusElementId(null);
    setChannelJump(null);
    setHighlightedCenter(null);
    setAllExpanded(false);
    setExpandAllSignal(null);
    setMarkPartnerError(null);
    setRemovePartnerError(null);
    hashJumpDoneRef.current = false;
    setActiveSection(selectedFriend?.role === "partner" ? "love" : "playbook");
  }, [friendId, selectedFriend?.role]);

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
      await api.renameChart(targetId, safeLabel, "partner");
      if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
      // Quiet charts refresh (avoid soul-loading flash) so switcher & ribbon gain Partner.
      if (targetUserId != null) {
        const rows = await api.charts(targetUserId);
        if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
        setCharts(rows);
      }
      // Clear stale pre-partner reading before re-sync so Love never snaps back.
      syncCacheRef.current.clear();
      setReading(null);
      setSyncLoading(true);
      setSyncEpoch((n) => n + 1);
      setActiveSection("love");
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
      // Clear the Partner tag only: same label, existing rename API, person stays selected.
      await api.renameChart(targetId, safeLabel, "person");
      if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
      if (targetUserId != null) {
        const rows = await api.charts(targetUserId);
        if (lastUserIdRef.current !== targetUserId || reqId !== chartsReqRef.current) return;
        setCharts(rows);
      }
      syncCacheRef.current.clear();
      setReading(null);
      setSyncLoading(true);
      setSyncEpoch((n) => n + 1);
      setActiveSection((prev) => (prev === "love" ? "playbook" : prev));
    } catch (e) {
      if (lastUserIdRef.current === targetUserId) {
        setRemovePartnerError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setRemovingPartner(false);
    }
  }, [selectedFriend, removingPartner, user?.id]);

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
    setHighlightedCenter(null);
    setChannelJump(jump);
    setActiveSection("channels");
  }, []);

  const handleJumpToCenter = useCallback((center: string) => {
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
      setChannelJump(null);
      setHighlightedCenter(null);
      void handleSoulJump(`soul-card-${cardId}`);
    },
    [handleSoulJump],
  );

  const handleJumpToLove = useCallback((elementId: string) => {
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

  const handleOpenCentersFromChannels = useCallback(() => {
    void triggerHaptic("light");
    setActiveSection("centers");
  }, []);

  // Keep activeSection valid when Partner Love overview is absent.
  useEffect(() => {
    if (!result || syncLoading) return;
    const loveAvailable =
      result.friend?.role === "partner" && Boolean(result.partner_overview);
    if (!loveAvailable && activeSection === "love") {
      setActiveSection("playbook");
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

  const handleSelectSection = useCallback((sectionId: SoulSectionId) => {
    void triggerHaptic("light");
    setAllExpanded(false);
    setExpandAllSignal(null);
    setActiveSection(sectionId);
  }, []);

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
    activeSection === "love" && !isPartner ? "playbook" : activeSection;

  const sectionTabs: Array<{ id: SoulSectionId; label: string; isLove?: boolean }> = [];
  if (isPartner) {
    sectionTabs.push({ id: "love", label: t("soul.nav.tabLove"), isLove: true });
  }
  sectionTabs.push(
    { id: "playbook", label: t("soul.nav.tabPlaybook") },
    { id: "channels", label: t("soul.nav.tabChannels") },
    { id: "centers", label: t("soul.nav.tabCenters") },
  );


  useEffect(() => {
    if (!hasMe || !biohackingUnlocked || appliedAddQueryRef.current) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("add") !== "person") return;
    appliedAddQueryRef.current = true;
    setAddPersonOpen(true);
    params.delete("add");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
    );
  }, [hasMe, biohackingUnlocked]);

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
            onChangeViewMode={setViewMode}
            onAddPerson={() => setAddPersonOpen(true)}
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
                  setViewMode("connections");
                }}
                onAddPerson={() => setAddPersonOpen(true)}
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
              <button
                type="button"
                onClick={() => setAddPersonOpen(true)}
                data-soul-cta-add-person="soul-cta-add-person"
                className="inline-flex min-h-11 items-center rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
                data-testid="soul-cta-chart"
              >
                {t("soul.chrome.addPerson")}
              </button>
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
                  onAddPerson={() => setAddPersonOpen(true)}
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
                      key={`spectrums-${friendId ?? "none"}`}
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
                  <div className="soul-p1-enter" key={currentSection}>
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
                        isPartner={isPartner}
                        openCardId={openPlaybookCard}
                        expandAllSignal={expandAllSignal}
                        onToggleCard={handleTogglePlaybookCard}
                        onJumpToChannel={handleJumpToChannel}
                      />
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
        savedCount={charts.length}
        maxPeople={10}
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
  return (
    <div className="-mt-5 sm:-mt-3" data-testid="soul-page">
      <h1 className="sr-only">{t("page.soul.h1")}</h1>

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
        <SoulUnlockedContent />
      </BiohackingEntitlementGate>
    </div>
  );
}
