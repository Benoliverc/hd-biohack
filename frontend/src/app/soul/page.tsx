"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  api,
  type SavedChartRow,
  type SoulCard,
  type SoulContext,
  type SoulPartnerNuance,
  type SoulSpectrum,
  type SoulSyncResult,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { resolveSoulChannelNickname, useSoulCopy } from "@/lib/soulCopy";
import { useApp } from "@/lib/store";
import { readSessionToken } from "@/lib/session";
import { displayCenter } from "@/lib/hdCore";
import { enSoulBadgeDescription } from "@/lib/i18n/soulReadings/enBadgeDescriptions";
import { bothOpenDefinedTogether, soulCenterCounts } from "@/lib/soulCenterCounts";
import { useTogetherCountText } from "@/components/soul/TogetherCountLine";
import { ChevronDown, Compass, Users } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import LiteracyCoach from "@/components/LiteracyCoach";
import { BiohackingEntitlementGate } from "@/components/BiohackingEntitlementGate";
import { SoulSkeleton } from "@/components/PageSkeleton";
import PartnerOverviewCard from "@/components/soul/PartnerOverviewCard";
import PartnerNuanceBlock from "@/components/soul/PartnerNuanceBlock";
import SoulChapterCard from "@/components/soul/SoulChapterCard";
import { partnerSignatureForId } from "@/components/soul/partnerSignatureCopy";
import { friendSignatureForId } from "@/components/soul/friendSignatureCopy";
import {
  pickSoulOpenPerson,
  readSoulLastPersonId,
  writeSoulLastPersonId,
} from "@/lib/soulLastSelected";
import { partnerFirstNameFromLabel } from "@/lib/soulPairNames";
import SoulPairCard from "@/components/soul/SoulPairCard";
import SoulPairMark from "@/components/soul/SoulPairMark";
import EnergyCompass from "@/components/soul/EnergyCompass";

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

function SpectrumBar({ spectrum }: { spectrum: SoulSpectrum }) {
  const sc = useSoulCopy();
  const isPacing = spectrum.id === "somatic_pacing";
  const fillPct = Math.max(0, Math.min(100, Number(spectrum.position) || 0));
  const fillClass = isPacing ? "bg-energy" : "bg-growth";
  const highClass = isPacing ? "text-energy-ink" : "text-growth";
  return (
    <div
      data-testid={`soul-spectrum-${spectrum.id}`}
      className="rounded-xl border border-border bg-sunken/40 p-4"
    >
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="type-meta font-semibold text-fg">{sc(spectrum.label_part, spectrum.label)}</span>
        <span className={`text-xs font-medium tabular-nums ${highClass}`}>
          {fillPct}%
        </span>
      </div>
      <div className="mb-2 flex justify-between gap-2 type-caption uppercase tracking-wide text-fg-secondary">
        <span>{sc(spectrum.low_label_part, spectrum.low_label)}</span>
        <span className={isPacing ? "text-energy-ink" : undefined}>{sc(spectrum.high_label_part, spectrum.high_label)}</span>
      </div>
      <div className="mb-2 h-2.5 overflow-hidden rounded-full bg-elevated">
        <div
          className={`h-full rounded-full transition-[width] ${fillClass}`}
          style={{ width: `${fillPct}%` }}
          data-testid={`soul-spectrum-fill-${spectrum.id}`}
        />
      </div>
      <p className="type-body text-fg-secondary max-w-prose">{sc(spectrum.summary_part, spectrum.summary)}</p>
    </div>
  );
}

function asPartnerNuance(raw: unknown): SoulPartnerNuance | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const gift =
    typeof o.gift_in_love === "string" && o.gift_in_love.trim()
      ? o.gift_in_love
      : typeof o.romantic_synergy === "string"
        ? o.romantic_synergy
        : null;
  const tender =
    typeof o.tender_spot === "string" && o.tender_spot.trim()
      ? o.tender_spot
      : typeof o.romantic_friction === "string"
        ? o.romantic_friction
        : null;
  if (!gift?.trim() || !tender?.trim()) return null;
  return {
    romantic_synergy: gift,
    romantic_friction: tender,
    gift_in_love: gift,
    tender_spot: tender,
  };
}

function InsightCard({
  card,
  showPartnerNuance,
  open,
  onToggle,
}: {
  card: SoulCard;
  showPartnerNuance: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = useI18n();
  const sc = useSoulCopy();
  return (
    <div
      id={`soul-card-${card.id}`}
      className="overflow-hidden rounded-2xl border border-border bg-elevated"
      data-testid={`soul-card-${card.id}`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-5 py-3 text-left outline-none transition-colors hover:bg-sunken/40 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
      >
        <h2 className="min-w-0 flex-1 type-caption font-semibold uppercase tracking-wide text-fg-secondary">
          {sc(card.title_part, card.title)}
        </h2>
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 shrink-0 text-fg-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open ? (
        <div className="border-t border-border/70 px-5 pb-5 pt-3">
          <ul className="space-y-3">
            {card.body_blocks.map((blk, i) => (
              <li key={`${card.id}-${i}`}>
                <p className="type-body font-medium text-fg">{sc(blk.headline_part, blk.headline)}</p>
                <p className="mt-0.5 type-body text-fg-secondary max-w-prose">{sc(blk.body_part, blk.body)}</p>
              </li>
            ))}
          </ul>
          {card.id === "circuit_bridge" && card.bridges && card.bridges.length > 0 && (
            <ul className="mt-3 space-y-2 border-t border-border/60 pt-3 type-caption text-fg-secondary">
              {card.bridges.map((b) => {
                const nuance =
                  showPartnerNuance ? asPartnerNuance(b.partner_nuance) : null;
                return (
                  <li key={`${b.missing_for}-${b.gate}`}>
                    <p>
                      {t(
                        b.missing_for === "self"
                          ? "soul.chrome.bridgeCompletesYou"
                          : "soul.chrome.bridgeCompletesThem",
                        { n: b.gate, channel: b.channel || t("soul.chrome.channelFallbackLower") },
                      )}
                    </p>
                    {nuance ? <PartnerNuanceBlock nuance={nuance} /> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

function CompletedChannelsList({
  channelRoles,
  showPartnerNuance,
}: {
  channelRoles: Record<string, Array<Record<string, unknown>>>;
  showPartnerNuance: boolean;
}) {
  const { t, locale } = useI18n();
  const em = channelRoles.electromagnetic || [];
  const comp = channelRoles.companionship || [];
  if (!em.length && !comp.length) return null;
  return (
    <div
      id="soul-completed-channels"
      className="rounded-2xl border border-border bg-elevated p-5"
      data-testid="soul-completed-channels"
    >
      <h2 className="mb-1 type-caption font-semibold uppercase tracking-wide text-fg-secondary">
        {t("soul.chrome.completedChannels")}
      </h2>
      <p className="mb-3 type-caption text-fg-secondary">
        {t("soul.chrome.completedChannelsHelp")}
      </p>
      <ul className="space-y-3">
        {em.map((ch, i) => {
          const gates = Array.isArray(ch.gates) ? (ch.gates as number[]) : [];
          const name = resolveSoulChannelNickname(
            locale,
            gates,
            String(ch.channel || t("soul.chrome.channelFallback")),
          );
          const gateTxt = gates.length ? gates.join("-") : "";
          const nuance = showPartnerNuance ? asPartnerNuance(ch.partner_nuance) : null;
          return (
            <li
              key={`em-${name}-${gateTxt}-${i}`}
              className="rounded-xl border border-border/70 bg-sunken/40 px-3 py-2.5"
              data-testid={`soul-channel-em-${gateTxt || i}`}
            >
              <p className="type-body font-medium text-fg">
                {name}
                {gateTxt ? ` (${gateTxt})` : ""} {t("soul.chrome.sparkChip")}
              </p>
              {nuance ? <PartnerNuanceBlock nuance={nuance} /> : null}
            </li>
          );
        })}
        {comp.map((ch, i) => {
          const gates = Array.isArray(ch.gates) ? (ch.gates as number[]) : [];
          const name = resolveSoulChannelNickname(
            locale,
            gates,
            String(ch.channel || t("soul.chrome.channelFallback")),
          );
          const gateTxt = gates.length ? gates.join("-") : "";
          const nuance = showPartnerNuance ? asPartnerNuance(ch.partner_nuance) : null;
          return (
            <li
              key={`comp-${name}-${gateTxt}-${i}`}
              className="rounded-xl border border-border/70 bg-sunken/40 px-3 py-2.5"
              data-testid={`soul-channel-comp-${gateTxt || i}`}
            >
              <p className="type-body font-medium text-fg">
                {name}
                {gateTxt ? ` (${gateTxt})` : ""} {t("soul.chrome.sharedBaselineChip")}
              </p>
              {nuance ? <PartnerNuanceBlock nuance={nuance} /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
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

type SoulChapterId = "love" | "spectrums" | "playbook" | "channels" | "centers";

type SoulJumpPlan = {
  chapter: SoulChapterId | null;
  playbookCard: string | null;
};

function planSoulJump(targetId: string): SoulJumpPlan {
  if (targetId === "soul-chapter-love") {
    return { chapter: "love", playbookCard: null };
  }
  if (targetId === "soul-hero") {
    return { chapter: null, playbookCard: null };
  }
  if (targetId === "soul-spectrums") {
    return { chapter: "spectrums", playbookCard: null };
  }
  if (targetId === "soul-completed-channels") {
    return { chapter: "channels", playbookCard: null };
  }
  if (targetId === "soul-conditioning") {
    return { chapter: "centers", playbookCard: null };
  }
  if (targetId === "soul-cards") {
    return { chapter: "playbook", playbookCard: null };
  }
  const cardMatch = /^soul-card-(.+)$/.exec(targetId);
  if (cardMatch) {
    return { chapter: "playbook", playbookCard: cardMatch[1] };
  }
  return { chapter: null, playbookCard: null };
}

function truncateTease(text: string | null | undefined, max = 96): string | null {
  const raw = (text || "").trim();
  if (!raw) return null;
  const sentence = raw.match(/^[^.!?]+[.!?]/);
  if (sentence && sentence[0].trim().length <= max) {
    return sentence[0].trim();
  }
  if (raw.length <= max) return raw;
  const slice = raw.slice(0, max - 1);
  const sp = slice.lastIndexOf(" ");
  const cut = (sp >= 16 ? slice.slice(0, sp) : slice).trimEnd();
  return `${cut}…`;
}

/** Love closed tease: first sentence if it fits, otherwise a mid-word-safe cut. */
function truncateLoveTease(text: string | null | undefined, max = 96): string | null {
  const raw = (text || "").trim();
  if (!raw) return null;
  const sentence = raw.match(/^[^.!?]+[.!?]/);
  if (sentence && sentence[0].trim().length <= max) {
    return sentence[0].trim();
  }
  if (raw.length <= max) return raw;
  const slice = raw.slice(0, max - 1);
  const sp = slice.lastIndexOf(" ");
  const cut = (sp >= 16 ? slice.slice(0, sp) : slice).trimEnd();
  return `${cut}…`;
}

function SoulUnlockedContent() {
  const { t } = useI18n();
  const sc = useSoulCopy();
  const { user, natalChartId, sessionReady } = useApp();
  const [charts, setCharts] = useState<SavedChartRow[]>([]);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartsError, setChartsError] = useState<string | null>(null);

  const [friendId, setFriendId] = useState<number | null>(null);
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
  const [openChapter, setOpenChapter] = useState<SoulChapterId | null>(null);
  const [openPlaybookCard, setOpenPlaybookCard] = useState<string | null>(null);
  const [markingPartner, setMarkingPartner] = useState(false);
  const [markPartnerError, setMarkPartnerError] = useState<string | null>(null);
  const [removingPartner, setRemovingPartner] = useState(false);
  const [removePartnerError, setRemovePartnerError] = useState<string | null>(null);
  const [syncEpoch, setSyncEpoch] = useState(0);
  const [viewMode, setViewMode] = useState<"connections" | "compass">("connections");
  const hashJumpDoneRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "compass") {
      setViewMode("compass");
    }
  }, []);

  const applySoulJumpPlan = useCallback((targetId: string) => {
    const plan = planSoulJump(targetId);
    if (plan.chapter) {
      setOpenChapter(plan.chapter);
      if (plan.chapter === "playbook") {
        setOpenPlaybookCard(plan.playbookCard);
      }
    }
  }, []);

  const handleSoulJump = useCallback(
    async (targetId: string) => {
      applySoulJumpPlan(targetId);
      // Let React commit open chapter / nested card before scrolling.
      await waitTwoFrames();
      await waitTwoFrames();
      await jumpSoulSection(targetId);
    },
    [applySoulJumpPlan],
  );

  const loadCharts = useCallback(async () => {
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
      setCharts(rows);
    } catch (e) {
      setChartsError(e instanceof Error ? e.message : String(e));
      setCharts([]);
    } finally {
      setChartsLoading(false);
    }
  }, [user?.id, sessionReady]);

  useEffect(() => {
    if (!sessionReady) return;
    void loadCharts();
  }, [sessionReady, loadCharts]);

  const meRow = useMemo(
    () => pickMeRow(charts, natalChartId),
    [charts, natalChartId]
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

  // Changing person resets the map so we don't leak Love open into a friend chart.
  useEffect(() => {
    setOpenChapter(null);
    setOpenPlaybookCard(null);
    setMarkPartnerError(null);
    setRemovePartnerError(null);
    hashJumpDoneRef.current = false;
  }, [friendId]);

  const selectedFriend = useMemo(
    () => personOptions.find((r) => r.id === friendId) ?? null,
    [personOptions, friendId]
  );
  const isPartnerSelected = selectedFriend?.role === "partner";

  const handleMarkAsPartner = useCallback(async () => {
    if (!selectedFriend || markingPartner) return;
    setMarkingPartner(true);
    setMarkPartnerError(null);
    try {
      await api.renameChart(selectedFriend.id, selectedFriend.label || "", "partner");
      // Quiet charts refresh (avoid soul-loading flash) so picker gains · Partner.
      if (user?.id) {
        const rows = await api.charts(user.id);
        setCharts(rows);
      }
      // Re-sync so Love can mount under existing partner gates.
      setSyncEpoch((n) => n + 1);
    } catch (e) {
      setMarkPartnerError(e instanceof Error ? e.message : String(e));
    } finally {
      setMarkingPartner(false);
    }
  }, [selectedFriend, markingPartner, user?.id]);

  const handleRemoveAsPartner = useCallback(async () => {
    if (!selectedFriend || removingPartner) return;
    setRemovingPartner(true);
    setRemovePartnerError(null);
    try {
      // Clear the Partner tag only: same label, existing rename API, person stays selected.
      await api.renameChart(selectedFriend.id, selectedFriend.label || "", "person");
      if (user?.id) {
        const rows = await api.charts(user.id);
        setCharts(rows);
      }
      setSyncEpoch((n) => n + 1);
    } catch (e) {
      setRemovePartnerError(e instanceof Error ? e.message : String(e));
    } finally {
      setRemovingPartner(false);
    }
  }, [selectedFriend, removingPartner, user?.id]);

  const result = reading && reading.friendId === friendId ? reading.data : null;
  const centerCounts = result
    ? soulCenterCounts(result.conditioning_strip, result.composite)
    : null;
  const togetherCountText = useTogetherCountText(centerCounts);

  useEffect(() => {
    if (!user?.id || meId == null || friendId == null || meId === friendId) {
      setReading(null);
      return;
    }
    const requestedFor = friendId;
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
        setReading({ friendId: requestedFor, data: res });
      })
      .catch((e) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : String(e);
        const missing =
          /not found|404|method not allowed|soul sync needs/i.test(msg) ||
          msg.trim() === "" ||
          /\/soul\/sync/i.test(msg);
        if (/^not found$/i.test(msg.trim()) || missing) {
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
  }, [user?.id, meId, friendId, context, syncEpoch]);

  // Deep-link: open matching chapter then scroll once result is ready.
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

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="soul-unlocked">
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
            className="inline-flex min-h-11 items-center rounded-xl bg-growth/20 px-4 py-2.5 text-sm font-medium text-growth hover:bg-growth/30"
            data-testid="soul-cta-me"
          >
            {t("soul.chrome.openChartSaveMe")}
          </Link>
        </div>
      ) : (
        <>
          <div className="flex justify-center">
            <div
              className="soul-view-toggle"
              role="group"
              aria-label={t("soul.view.toggleAria")}
              data-testid="soul-view-toggle"
            >
              <button
                type="button"
                aria-pressed={viewMode === "connections"}
                data-testid="soul-tab-connections"
                onClick={() => {
                  if (viewMode !== "connections") {
                    void triggerHaptic("light");
                    setViewMode("connections");
                  }
                }}
                className={`soul-view-toggle-btn${viewMode === "connections" ? " is-active" : ""}`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{t("soul.view.connections")}</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "compass"}
                data-testid="soul-tab-compass"
                onClick={() => {
                  if (viewMode !== "compass") {
                    void triggerHaptic("light");
                    setViewMode("compass");
                  }
                }}
                className={`soul-view-toggle-btn${viewMode === "compass" ? " is-active" : ""}`}
              >
                <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{t("soul.view.compass")}</span>
              </button>
            </div>
          </div>

          {viewMode === "compass" && meRow ? (
            <EnergyCompass
              meRow={meRow}
              personOptions={personOptions}
              onOpenReading={(nextId) => {
                setFriendId(nextId);
                if (user?.id != null) writeSoulLastPersonId(user.id, nextId);
                setViewMode("connections");
              }}
            />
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
              <Link
                href="/profile?new=person#people-form"
                data-soul-cta-add-person="soul-cta-add-person"
                className="inline-flex min-h-11 items-center rounded-xl bg-growth/20 px-4 py-2.5 text-sm font-medium text-growth hover:bg-growth/30"
                data-testid="soul-cta-chart"
              >
                {t("soul.chrome.addPersonOnChart")}
              </Link>
            </div>
          ) : (
            <>
          <SoulPairCard
            meRow={meRow}
            personOptions={personOptions}
            selectedFriend={selectedFriend}
            isPartnerSelected={Boolean(isPartnerSelected)}
            markingPartner={markingPartner}
            removingPartner={removingPartner}
            markPartnerError={markPartnerError}
            removePartnerError={removePartnerError}
            onSelectPerson={(next) => {
              setFriendId(next);
              if (user?.id != null) writeSoulLastPersonId(user.id, next);
            }}
            onMarkAsPartner={() => {
              void handleMarkAsPartner();
            }}
            onRemoveAsPartner={() => {
              void handleRemoveAsPartner();
            }}
          />

          <div data-testid="soul-playbook" className="space-y-4 sm:space-y-5">
          {(apiMissing || schemaLag) && (
            <div
              className="rounded-2xl border border-border bg-growth/10 p-5"
              data-testid="soul-api-missing"
            >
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
              className="rounded-2xl border border-border bg-elevated p-5"
              data-testid="soul-sync-loading"
            >
              <p className="type-meta">{t("soul.chrome.readingMeet")}</p>
            </div>
          )}

          {result && (
            <>
              {result.friend?.role === "partner" && !result.partner_overview ? (
                <div
                  className="rounded-2xl border border-border bg-elevated p-4"
                  data-testid="soul-partner-overview-missing"
                >
                  <p className="type-body text-fg-secondary">
                    {t("soul.chrome.partnerOnNeedsSync")}
                  </p>
                </div>
              ) : null}

              {(() => {
                const isPartner = result.friend?.role === "partner";
                const partnerCopy = isPartner
                  ? partnerSignatureForId(result.signature?.id, t)
                  : null;
                const friendCopy = !isPartner
                  ? friendSignatureForId(result.signature?.id, t)
                  : null;
                const secondaryPartner = isPartner
                  ? partnerSignatureForId(result.secondary_signature?.id, t)
                  : null;
                const secondaryFriend = !isPartner
                  ? friendSignatureForId(result.secondary_signature?.id, t)
                  : null;
                return (
              <div
                id="soul-hero"
                className="rounded-2xl border border-border bg-elevated p-5"
                data-testid="soul-hero"
              >
                {partnerCopy ? (
                  <>
                    <div className="soul-hero-kicker">
                      <SoulPairMark isPartner usLabel={t("soul.pair.us")} />
                      <p className="type-caption uppercase tracking-wide text-fg-secondary">
                        {t("soul.chrome.betweenYou")}
                      </p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <h2
                        className="soul-hero-title display-serif"
                        data-testid="soul-signature"
                      >
                        {partnerCopy.title}
                      </h2>
                      {(result.signature.tier === "highest" ||
                        result.signature.id === "magnetic_alchemy") && (
                        <span
                          data-testid="soul-signature-tier"
                          className="type-chip rounded-full border border-energy/35 bg-energy/5 px-2.5 py-0.5 uppercase tracking-wide text-energy-ink"
                        >
                          {partnerCopy.chip || t("soul.sig.magnetic_alchemy.chip")}
                        </span>
                      )}
                    </div>
                    <blockquote
                      className="soul-hero-quote"
                      data-testid="soul-partner-signature-hook"
                    >
                      <p>{partnerCopy.hook}</p>
                    </blockquote>
                    <p className="mt-3.5 max-w-2xl type-body text-fg-secondary">
                      {partnerCopy.body}
                    </p>
                    <details className="disclosure group soul-hero-why">
                      <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 type-caption font-semibold text-fg-secondary outline-none marker:content-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden">
                        <span aria-hidden data-disclosure-chevron className="inline-block text-fg-muted">▸</span>
                        <span>{t("soul.chrome.whyItFeels")}</span>
                      </summary>
                      <p className="mt-2 text-xs text-fg-secondary">{partnerCopy.why}</p>
                    </details>
                  </>
                ) : friendCopy ? (
                  <>
                    <div className="soul-hero-kicker">
                      <SoulPairMark isPartner={false} usLabel={t("soul.pair.us")} />
                      <p className="type-caption uppercase tracking-wide text-fg-secondary">{t("soul.chrome.auraSignature")}</p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <h2
                        className="soul-hero-title display-serif"
                        data-testid="soul-signature"
                      >
                        {friendCopy.title}
                      </h2>
                      {(result.signature.tier === "highest" ||
                        result.signature.id === "magnetic_alchemy") && (
                        <span
                          data-testid="soul-signature-tier"
                          className="type-chip rounded-full border border-growth/50 bg-growth/20 px-2.5 py-0.5 uppercase tracking-wide text-growth"
                        >
                          {friendCopy.chip || t("soul.sig.magnetic_alchemy.chip")}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 max-w-2xl type-body text-fg-secondary">
                      {friendCopy.body}
                    </p>
                    <details className="disclosure group mt-3 rounded-xl border border-border bg-sunken/40 px-3 py-2">
                      <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 type-caption font-semibold text-fg-secondary outline-none marker:content-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden">
                        <span aria-hidden data-disclosure-chevron className="inline-block text-fg-muted">▸</span>
                        <span>{t("soul.chrome.whyItFeels")}</span>
                      </summary>
                      <p className="mt-2 text-xs text-fg-secondary">{friendCopy.why}</p>
                    </details>
                  </>
                ) : (
                  <>
                    <div className="soul-hero-kicker">
                      <SoulPairMark isPartner={isPartner} usLabel={t("soul.pair.us")} />
                      <p className="type-caption uppercase tracking-wide text-fg-secondary">{t("soul.chrome.auraSignature")}</p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <h2
                        className="soul-hero-title display-serif"
                        data-testid="soul-signature"
                      >
                        {result.signature.label}
                      </h2>
                    </div>
                    <p className="mt-2 max-w-2xl type-body text-fg-secondary">
                      {result.signature.subtext}
                    </p>
                  </>
                )}
                {result.secondary_signature && (
                  <div
                    className="mt-3 rounded-xl border border-border bg-sunken/60 px-3 py-2"
                    data-testid="soul-secondary-signature"
                  >
                    <p className="text-xs font-medium text-fg-secondary">
                      {t("soul.chrome.also")}{" "}
                      {secondaryPartner?.title ||
                        secondaryFriend?.title ||
                        result.secondary_signature.label}
                    </p>
                    {secondaryPartner ? (
                      <p className="mt-1 type-caption text-fg-secondary">
                        {secondaryPartner.hook}
                      </p>
                    ) : secondaryFriend ? (
                      <p className="mt-1 type-caption text-fg-secondary">
                        {secondaryFriend.body}
                      </p>
                    ) : result.secondary_signature.subtext ? (
                      <p className="mt-1 type-caption text-fg-secondary">
                        {result.secondary_signature.subtext.includes(". ")
                          ? `${result.secondary_signature.subtext.split(". ")[0]}.`
                          : result.secondary_signature.subtext}
                      </p>
                    ) : null}
                  </div>
                )}
                {result.badges.length > 0 && (
                  <ul
                    className="mt-4 space-y-3"
                    data-testid="soul-badges"
                  >
                    {result.badges.map((b) => {
                      const descriptionFallback = enSoulBadgeDescription(b.id) ?? b.description;
                      return (
                        <li
                          key={b.id}
                          data-testid={`soul-badge-${b.id}`}
                          className="rounded-xl border border-growth/30 bg-growth/5 px-3 py-2.5"
                        >
                          <p className="text-xs font-semibold text-growth">{sc(b.label_part, b.label)}</p>
                          {descriptionFallback ? (
                            <p className="mt-1 type-body text-fg-secondary max-w-prose">{sc(b.description_part, descriptionFallback)}</p>
                          ) : null}
                          {b.detail ? (
                            <p className="mt-1 type-caption text-fg-secondary">{sc(b.detail_part, b.detail)}</p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p
                  className={
                    partnerCopy
                      ? "soul-hero-disclaimer type-caption text-fg-secondary"
                      : "mt-4 type-caption text-fg-secondary"
                  }
                  data-testid="soul-disclaimer"
                >
                  {sc(result.disclaimer_part, result.disclaimer)}
                </p>
              </div>
                );
              })()}

              {result.friend?.role === "partner" ? (
                <p
                  className="type-caption text-center tracking-wide text-fg-secondary"
                  data-testid="soul-explore-bond"
                >
                  {t("soul.chrome.exploreBond")}
                </p>
              ) : null}

              <LiteracyCoach
                variant="soul"
                onJump={(targetId) => {
                  const loveJump =
                    targetId === "soul-pickers" || targetId === "soul-chapter-love";
                  if (loveJump) {
                    const partnerReady =
                      result.friend?.role === "partner" &&
                      Boolean(result.partner_overview);
                    void handleSoulJump(
                      partnerReady ? "soul-chapter-love" : "soul-pickers",
                    );
                    return;
                  }
                  void handleSoulJump(targetId);
                }}
              />

              {(() => {
                const isPartner =
                  result.friend?.role === "partner" &&
                  Boolean(result.partner_overview);
                const loveTease =
                  truncateLoveTease(sc(result.partner_overview?.hook_part, result.partner_overview?.hook || "")) ||
                  t("soul.chrome.loveHarmonize");
                const playbookTease =
                  truncateTease(sc(result.playbook?.lede_part, result.playbook?.lede || "")) ||
                  truncateTease(sc(result.playbook?.focus_hint_part, result.playbook?.focus_hint || "")) ||
                  t("soul.chrome.playbookLead");
                const toggleChapter = (id: SoulChapterId) => {
                  setOpenChapter((prev) => (prev === id ? null : id));
                  // Chapter header toggles start Playbook nested cards closed.
                  setOpenPlaybookCard(null);
                };

                return (
                  <div
                    className="space-y-3"
                    data-testid="soul-chapter-map"
                  >
                    {isPartner && result.partner_overview ? (
                      <SoulChapterCard
                        testId="soul-chapter-love"
                        title={t("soul.chrome.partnerMode")}
                        tease={loveTease}
                        open={openChapter === "love"}
                        onToggle={() => toggleChapter("love")}
                        accent="energy"
                        hideTitleWhenOpen
                      >
                        <PartnerOverviewCard
                          overview={result.partner_overview}
                          partnerFirstName={partnerFirstNameFromLabel(
                            result.friend?.label || selectedFriend?.label,
                          )}
                          yourType={result.self?.type}
                          theirType={result.friend?.type}
                          chapterActive={openChapter === "love"}
                          togetherCountText={togetherCountText}
                          compositeDefinedCenters={result.composite?.defined_centers ?? null}
                          conditioningStrip={result.conditioning_strip}
                        />
                        {openChapter === "love" ? (
                          <button
                            type="button"
                            className="mt-3 type-caption font-medium text-fg-secondary underline-offset-2 hover:underline"
                            onClick={() => setOpenChapter(null)}
                          >
                            {t("soul.chrome.backToChapters")}
                          </button>
                        ) : null}
                      </SoulChapterCard>
                    ) : null}

                    <SoulChapterCard
                      testId="soul-chapter-spectrums"
                      title={t("soul.literacy.spectrums.jump")}
                      tease={t("soul.chrome.pace")}
                      open={openChapter === "spectrums"}
                      onToggle={() => toggleChapter("spectrums")}
                    >
                      <div
                        id="soul-spectrums"
                        className="grid gap-3 md:grid-cols-3"
                        data-testid="soul-spectrums"
                      >
                        {result.spectrums.map((s) => (
                          <SpectrumBar key={s.id} spectrum={s} />
                        ))}
                      </div>
                    </SoulChapterCard>

                    <SoulChapterCard
                      testId="soul-chapter-playbook"
                      title={t("soul.chrome.playbookTitle")}
                      tease={playbookTease}
                      open={openChapter === "playbook"}
                      onToggle={() => toggleChapter("playbook")}
                    >
                      {(result.playbook?.lede || result.playbook?.focus_hint) && (
                        <div
                          className="mb-4 rounded-2xl border border-growth/30 bg-growth/10 p-4"
                          data-testid="soul-playbook-lede"
                        >
                          {result.playbook.focus_hint ? (
                            <p className="mb-1 type-chip uppercase tracking-wide text-growth">
                              {sc(result.playbook.focus_hint_part, result.playbook.focus_hint)}
                            </p>
                          ) : null}
                          {result.playbook.lede ? (
                            <p className="type-body text-fg-secondary">
                              {sc(result.playbook.lede_part, result.playbook.lede)}
                            </p>
                          ) : null}
                        </div>
                      )}
                      <div
                        id="soul-cards"
                        className="space-y-3"
                        data-testid="soul-cards"
                      >
                        {orderedCards.map((card) => (
                          <InsightCard
                            key={card.id}
                            card={card}
                            showPartnerNuance={result.friend?.role === "partner"}
                            open={openPlaybookCard === card.id}
                            onToggle={() =>
                              setOpenPlaybookCard((prev) =>
                                prev === card.id ? null : card.id,
                              )
                            }
                          />
                        ))}
                      </div>
                    </SoulChapterCard>

                    <SoulChapterCard
                      testId="soul-chapter-channels"
                      title={t("soul.chrome.channelsTitle")}
                      tease={t("soul.chrome.sparkBaseline")}
                      open={openChapter === "channels"}
                      onToggle={() => toggleChapter("channels")}
                    >
                      <CompletedChannelsList
                        channelRoles={result.channel_roles || {}}
                        showPartnerNuance={result.friend?.role === "partner"}
                      />
                      {!(
                        (result.channel_roles?.electromagnetic || []).length ||
                        (result.channel_roles?.companionship || []).length
                      ) ? (
                        <p
                          id="soul-completed-channels"
                          className="type-body text-fg-secondary"
                          data-testid="soul-completed-channels"
                        >
                          {t("soul.chrome.noSparkWires")}
                        </p>
                      ) : null}
                    </SoulChapterCard>

                    <SoulChapterCard
                      testId="soul-chapter-centers"
                      title={t("soul.chrome.centersTitle")}
                      tease={t("soul.chrome.alwaysOn")}
                      open={openChapter === "centers"}
                      onToggle={() => toggleChapter("centers")}
                    >
                      <div
                        id="soul-conditioning"
                        className="space-y-3"
                        data-testid="soul-conditioning"
                      >
                        {togetherCountText ? (
                          <p
                            className="type-body text-fg max-w-prose"
                            data-testid="soul-centers-together-count"
                          >
                            {togetherCountText}
                          </p>
                        ) : null}
                        <ul className="space-y-2">
                          {result.conditioning_strip.map((row) => {
                            const arrow =
                              row.direction === "friend_to_self"
                                ? t("soul.chrome.personToYou")
                                : row.direction === "self_to_friend"
                                  ? t("soul.chrome.youToPerson")
                                  : row.direction === "both_defined"
                                    ? t("soul.chrome.bothDefined")
                                    : bothOpenDefinedTogether(
                                          row.direction,
                                          row.center,
                                          result.composite?.defined_centers,
                                        )
                                      ? t("soul.chrome.bothOpenDefinedTogether")
                                      : t("soul.chrome.bothOpen");
                            return (
                              <li
                                key={row.center}
                                className="rounded-lg border border-border/70 bg-canvas/50 px-3 py-2 text-sm"
                                data-testid={`soul-center-${row.center}`}
                              >
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                  <span className="font-medium text-fg">
                                    {displayCenter(row.center)}
                                  </span>
                                  <span className="type-caption text-fg-secondary">
                                    {arrow}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs text-fg-secondary">
                                  {t("soul.chrome.youPersonStatus", {
                                    self:
                                      row.self === "defined"
                                        ? t("chart.status.defined")
                                        : row.self === "open"
                                          ? t("chart.status.open")
                                          : row.self,
                                    friend:
                                      row.friend === "defined"
                                        ? t("chart.status.defined")
                                        : row.friend === "open"
                                          ? t("chart.status.open")
                                          : row.friend,
                                  })}
                                </p>
                                {row.hint ? (
                                  <p className="mt-1 type-caption text-fg-secondary">
                                    {sc(row.hint_part, row.hint)}
                                  </p>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                        <div className="space-y-2 type-body text-fg-secondary max-w-prose">
                          <p>
                            {t("soul.chrome.spectrumNote")}
                          </p>
                        </div>
                      </div>
                    </SoulChapterCard>
                  </div>
                );
              })()}
            </>
          )}
          </div>
            </>
          )}
        </>
      )}
    </div>
  );
}


function LockedSoulMock() {
  const { t } = useI18n();
  return (
    <div className="space-y-4" aria-hidden data-testid="soul-locked-mock">
      <div className="rounded-2xl border border-border bg-elevated p-5">
        <p className="type-caption uppercase tracking-wide text-fg-secondary">{t("soul.chrome.auraSignature")}</p>
        <p className="mt-1 text-3xl font-bold text-growth">⚡ {t("soul.sig.magnetic_alchemy.title")}</p>
        <p className="mt-2 text-sm text-fg-secondary">
          {t("soul.chrome.staticPreview")}
        </p>
        <div className="mt-3 h-12 rounded-xl border border-growth/30 bg-growth/5" />
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="rounded-xl border border-border bg-sunken/40 p-4">
            <div className="mb-2 h-3 w-24 rounded bg-elevated/80" />
            <div className="h-2 rounded-full bg-elevated" />
            <div className="mt-2 h-8 rounded bg-elevated/60" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-elevated p-5">
        <p className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
          {t("page.soul.h1")} {t("soul.chrome.playbookTitle")}
        </p>
        <div className="mt-3 space-y-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 rounded-xl border border-border bg-sunken/50" />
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
