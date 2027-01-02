"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronDown, X } from "lucide-react";
import type { SoulCard, SoulPartnerNuance } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { resolveSoulChannelNickname, useSoulCopy } from "@/lib/soulCopy";
import { triggerHaptic } from "@/lib/haptics";
import { useHdCopyLazy } from "@/lib/essays/useHdCopyLazy";
import { channelCircuitLabel } from "@/lib/chartBodygraphInteractive";
import { channelCardGuidance } from "@/lib/chartChannelCards";
import { DeepDiveEssayBody } from "@/components/DeepDiveEssayBody";
import PartnerNuanceBlock from "@/components/soul/PartnerNuanceBlock";
import {
  SOUL_CHANNEL_JUMP_EVENT,
  SOUL_CHANNEL_ROLES,
  channelConnectedCenters,
  extractCompromiseTuningByChannel,
  extractDynamicIntro,
  extractTryThis,
  lookupCompromiseTuning,
  readChannelEntries,
  resolveChannelGateSplit,
  soulChannelElementId,
  soulUpgradeText,
  type ChannelGateSplit,
  type ChannelRolesInput,
  type SoulChannelEntry,
  type SoulChannelJump,
  type SoulChannelRole,
  type SoulUpgradeKey,
} from "@/lib/soulMechanicsUpgrade";

type FilterId = "all" | "spark" | "shared" | "growth" | "solo";

const FILTERS: ReadonlyArray<{
  id: FilterId;
  role: SoulChannelRole | null;
  tone: "all" | "spark" | "shared" | "edge" | "solo";
  label: SoulUpgradeKey;
}> = [
  { id: "all", role: null, tone: "all", label: "soul.upgrade.channels.filter.all" },
  { id: "spark", role: "electromagnetic", tone: "spark", label: "soul.upgrade.channels.filter.spark" },
  { id: "shared", role: "companionship", tone: "shared", label: "soul.upgrade.channels.filter.shared" },
  { id: "growth", role: "compromise", tone: "edge", label: "soul.upgrade.channels.filter.growth" },
  { id: "solo", role: "dominance", tone: "solo", label: "soul.upgrade.channels.filter.solo" },
];

export type SoulChannelsExplorerProps = {
  channelRoles: ChannelRolesInput;
  cards?: readonly SoulCard[] | null;
  showPartnerNuance?: boolean;
  selfType?: string | null;
  friendType?: string | null;
  friendName?: string | null;
  selfGates?: ReadonlySet<number> | null;
  friendGates?: ReadonlySet<number> | null;
  /** Highlight request from a spectrum driver chip, Playbook bridge, or Love insight. */
  highlight?: SoulChannelJump | null;
  /** Optional expand/collapse-all broadcast from Soul page footer toggle. */
  expandAllSignal?: { expanded: boolean; seq: number } | null;
  onClearHighlight?: () => void;
  onOpenCenters?: () => void;
};

function isReflector(type: string | null | undefined): boolean {
  return (type ?? "").trim().toLowerCase() === "reflector";
}

function roleLabelKey(role: SoulChannelRole): SoulUpgradeKey {
  return `soul.upgrade.channels.role.${role}`;
}

function connectorGlyph(connector: ChannelGateSplit["connector"]): string {
  if (connector === "spark") return "+";
  if (connector === "shared") return "=";
  if (connector === "edge") return "/";
  return "·";
}

function chipToneClass(tone: ChannelGateSplit["selfTone"], isYou: boolean): string {
  if (tone === "open") return "is-open";
  return isYou ? "is-you" : "is-them";
}

function dotToneClass(tone: ChannelGateSplit["selfTone"], isYou: boolean): string {
  if (tone === "open") return "is-open";
  return isYou ? "is-you" : "is-them";
}

function roleDotClass(role: SoulChannelRole): string {
  if (role === "electromagnetic") return "soul-person-dot is-spark";
  if (role === "companionship") return "soul-person-dot is-shared";
  if (role === "compromise") return "soul-person-dot is-edge";
  return "soul-person-dot is-solo";
}

function matchesHighlight(entry: SoulChannelEntry, highlight: SoulChannelJump | null): boolean {
  if (!highlight) return false;
  if (highlight.elementId && highlight.elementId === soulChannelElementId(entry)) return true;
  if (highlight.role && highlight.role !== entry.role) return false;
  if (highlight.channelId && highlight.channelId === entry.channelId) return true;
  if (
    highlight.channelName &&
    entry.channel.trim().toLowerCase() === highlight.channelName.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

function rowKeyFor(entry: SoulChannelEntry): string {
  return `${entry.role}-${soulChannelElementId(entry)}-${entry.index}`;
}

export default function SoulChannelsExplorer({
  channelRoles,
  cards,
  showPartnerNuance = false,
  selfType,
  friendType,
  friendName,
  selfGates = null,
  friendGates = null,
  highlight = null,
  expandAllSignal = null,
  onClearHighlight,
  onOpenCenters,
}: SoulChannelsExplorerProps) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  const { channelMeaning } = useHdCopyLazy();
  const [filter, setFilter] = useState<FilterId>("all");
  const [growthOpen, setGrowthOpen] = useState(false);
  const [soloOpen, setSoloOpen] = useState(false);
  const [eventHighlight, setEventHighlight] = useState<SoulChannelJump | null>(null);
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});

  const activeHighlight = highlight ?? eventHighlight;

  const byRole = useMemo(() => {
    const map = {} as Record<SoulChannelRole, SoulChannelEntry[]>;
    for (const role of SOUL_CHANNEL_ROLES) {
      map[role] = readChannelEntries(channelRoles, role);
    }
    return map;
  }, [channelRoles]);

  const tuning = useMemo(() => extractCompromiseTuningByChannel(cards), [cards]);

  const total =
    byRole.electromagnetic.length +
    byRole.companionship.length +
    byRole.compromise.length +
    byRole.dominance.length;

  useEffect(() => {
    function onJump(event: Event) {
      const detail = (event as CustomEvent<SoulChannelJump>).detail;
      if (!detail) return;
      setEventHighlight(detail);
    }
    window.addEventListener(SOUL_CHANNEL_JUMP_EVENT, onJump);
    return () => window.removeEventListener(SOUL_CHANNEL_JUMP_EVENT, onJump);
  }, []);

  useEffect(() => {
    if (!activeHighlight) return;
    if (activeHighlight.expandGrowth || activeHighlight.role === "compromise") {
      setGrowthOpen(true);
    }
    if (activeHighlight.expandSolo || activeHighlight.role === "dominance") {
      setSoloOpen(true);
    }
    if (activeHighlight.role) {
      setFilter((prev) => {
        if (prev === "all") return prev;
        const current = FILTERS.find((f) => f.id === prev);
        if (current?.role && current.role !== activeHighlight.role) return "all";
        return prev;
      });
    }
    const matchedKeys: string[] = [];
    for (const role of SOUL_CHANNEL_ROLES) {
      for (const entry of byRole[role]) {
        if (matchesHighlight(entry, activeHighlight)) {
          matchedKeys.push(rowKeyFor(entry));
        }
      }
    }
    if (matchedKeys.length > 0) {
      setOpenRows((prev) => {
        const next = { ...prev };
        for (const k of matchedKeys) next[k] = true;
        return next;
      });
    }
    const targetId = activeHighlight.elementId || "soul-completed-channels";
    const handle = window.setTimeout(() => {
      const el =
        document.getElementById(targetId) ?? document.getElementById("soul-completed-channels");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    return () => window.clearTimeout(handle);
  }, [activeHighlight, byRole]);

  useEffect(() => {
    if (!expandAllSignal) return;
    if (expandAllSignal.expanded) {
      setGrowthOpen(true);
      setSoloOpen(true);
      const next: Record<string, boolean> = {};
      for (const role of SOUL_CHANNEL_ROLES) {
        for (const entry of byRole[role]) {
          next[rowKeyFor(entry)] = true;
        }
      }
      setOpenRows(next);
    } else {
      setGrowthOpen(false);
      setSoloOpen(false);
      setOpenRows({});
    }
  }, [expandAllSignal, byRole]);

  const reflector = isReflector(selfType) || isReflector(friendType);
  const cleanFriendName = (friendName ?? "").trim();
  const kicker = cleanFriendName
    ? t("soul.aligned.channelsKicker", { name: cleanFriendName })
    : t("soul.aligned.channelsKickerFallback");
  const displayFriendName =
    cleanFriendName || soulUpgradeText(locale, "soul.upgrade.channels.summaryFallbackName");
  const nodeFriendLabel =
    cleanFriendName || soulUpgradeText(locale, "soul.upgrade.channels.them");
  const youLabel = soulUpgradeText(locale, "soul.upgrade.channels.you");

  if (total === 0) {
    return (
      <div
        id="soul-completed-channels"
        className="soul-aligned-card space-y-2.5 p-5"
        data-testid="soul-completed-channels"
      >
        <p className="soul-aligned-kicker">{kicker}</p>
        <h2 className="display-serif mt-1 text-[22px] leading-snug tracking-tight text-fg sm:text-[25px]">
          {soulUpgradeText(
            locale,
            reflector
              ? "soul.upgrade.channels.emptyReflectorTitle"
              : "soul.upgrade.channels.emptyTitle",
          )}
        </h2>
        <p className="max-w-prose type-body text-fg-secondary">
          {soulUpgradeText(
            locale,
            reflector ? "soul.upgrade.channels.emptyReflector" : "soul.upgrade.channels.empty",
          )}
        </p>
        {onOpenCenters ? (
          <button
            type="button"
            onClick={onOpenCenters}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-growth bg-growth-soft px-3.5 py-1.5 text-xs font-semibold text-growth-ink hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <span>{soulUpgradeText(locale, "soul.upgrade.channels.exploreCentersCta")}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </button>
        ) : null}
      </div>
    );
  }

  const filterCounts: Record<FilterId, number> = {
    all: total,
    spark: byRole.electromagnetic.length,
    shared: byRole.companionship.length,
    growth: byRole.compromise.length,
    solo: byRole.dominance.length,
  };

  const showSpark = filter === "all" || filter === "spark";
  const showShared = filter === "all" || filter === "shared";
  const showGrowth = (filter === "all" && byRole.compromise.length > 0) || filter === "growth";
  const growthExpanded = growthOpen;
  const showSolo = (filter === "all" && byRole.dominance.length > 0) || filter === "solo";
  const soloExpanded = soloOpen;

  const visibleCount =
    (showSpark ? byRole.electromagnetic.length : 0) +
    (showShared ? byRole.companionship.length : 0) +
    (showGrowth ? byRole.compromise.length : 0) +
    (showSolo ? byRole.dominance.length : 0);

  const soloSelfCount = byRole.dominance.filter((e) => e.holder === "self").length;
  const soloFriendCount = byRole.dominance.filter((e) => e.holder === "friend").length;
  const soloBreakdown =
    soloSelfCount > 0 && soloFriendCount > 0
      ? soulUpgradeText(locale, "soul.upgrade.channels.soloBreakdownBoth", {
          self: soloSelfCount,
          friend: soloFriendCount,
          name: nodeFriendLabel,
        })
      : soloSelfCount > 0
        ? soulUpgradeText(locale, "soul.upgrade.channels.soloBreakdownYou", {
            self: soloSelfCount,
          })
        : soloFriendCount > 0
          ? soulUpgradeText(locale, "soul.upgrade.channels.soloBreakdownThem", {
              friend: soloFriendCount,
              name: nodeFriendLabel,
            })
          : "";

  function channelName(entry: SoulChannelEntry): string {
    return resolveSoulChannelNickname(
      locale,
      entry.gates,
      entry.channel || t("soul.chrome.channelFallback"),
    );
  }

  function handleClearHighlight() {
    void triggerHaptic("light");
    setEventHighlight(null);
    onClearHighlight?.();
  }

  function toggleRow(rowKey: string) {
    void triggerHaptic("light");
    setOpenRows((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  }

  function renderTile(entry: SoulChannelEntry) {
    const elementId = soulChannelElementId(entry);
    const rowKey = rowKeyFor(entry);
    const isOpen = Boolean(openRows[rowKey]);
    const highlighted = matchesHighlight(entry, activeHighlight);
    const name = channelName(entry);
    const gateTxt = entry.gates.length ? entry.gates.join("-") : "";
    const circuit = entry.channelId ? channelCircuitLabel(entry.channelId, locale) : "";
    const centers = channelConnectedCenters(entry.gates, locale);
    const techLine = [circuit, centers ? `${centers[0]} ↔ ${centers[1]}` : ""]
      .filter(Boolean)
      .join(" · ");
    const split = resolveChannelGateSplit(entry, locale, {
      friendName: cleanFriendName || null,
      selfGates,
      friendGates,
    });
    const nuance: SoulPartnerNuance | null =
      showPartnerNuance && (entry.role === "electromagnetic" || entry.role === "companionship")
        ? entry.partnerNuance
        : null;
    const growth = entry.role === "compromise" ? lookupCompromiseTuning(tuning, entry) : null;
    const localizedBody = growth ? sc(growth.bodyPart, growth.body) : "";
    const dynamicIntro = localizedBody
      ? extractDynamicIntro(localizedBody)
      : (growth?.dynamicIntro ?? "");
    const tryThis = localizedBody ? extractTryThis(localizedBody) : (growth?.tryThis ?? "");
    const guidancePreview = entry.channelId
      ? channelCardGuidance(entry.channelId, locale)?.inBalance
      : "";
    const preview = guidancePreview || (entry.role === "compromise" ? dynamicIntro : "");
    const compactSplit = `${split.selfLabel} ${connectorGlyph(split.connector)} ${split.friendLabel}`;
    const meaningText = isOpen ? channelMeaning(entry.gates, entry.channel) : "";

    return (
      <li
        key={rowKey}
        id={elementId}
        className={highlighted ? "bg-growth-soft" : undefined}
        data-testid={elementId}
        data-highlighted={highlighted ? "true" : undefined}
        data-channel-role={entry.role}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => toggleRow(rowKey)}
          className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="flex min-w-0 flex-1 items-start gap-2.5">
            <span className={`${roleDotClass(entry.role)} mt-1.5`} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-[15px] font-semibold leading-snug text-fg">{name}</span>
                {gateTxt ? (
                  <span
                    className="rounded-md border border-border bg-canvas px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-fg-secondary"
                    aria-label={soulUpgradeText(locale, "soul.upgrade.channels.gates", {
                      gates: gateTxt,
                    })}
                  >
                    {gateTxt}
                  </span>
                ) : null}
                <span className="text-xs font-normal tabular-nums text-fg-muted">
                  {compactSplit}
                </span>
              </span>
              {!isOpen && preview ? (
                <span className="mt-0.5 block truncate text-xs font-normal text-fg-secondary">
                  {preview}
                </span>
              ) : null}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isOpen ? (
          <div className="soul-calm-row-body soul-p1-enter">
            <div className="space-y-2.5 px-4 pb-3.5 pt-1 sm:px-5">
              {highlighted ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-growth bg-growth-soft px-3 py-1.5">
                  <span className="type-caption font-semibold text-growth-ink">
                    {soulUpgradeText(locale, "soul.upgrade.channels.highlighted")}
                  </span>
                  <button
                    type="button"
                    onClick={handleClearHighlight}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-growth-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <X className="h-3 w-3 shrink-0" aria-hidden />
                    <span>{soulUpgradeText(locale, "soul.upgrade.channels.clearHighlight")}</span>
                  </button>
                </div>
              ) : null}

              <div className="soul-gate-split">
                <span className={`soul-person-chip ${chipToneClass(split.selfTone, true)}`}>
                  <span className={`soul-person-dot ${dotToneClass(split.selfTone, true)}`} aria-hidden />
                  <span className="font-semibold">{youLabel}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums">{split.selfLabel}</span>
                </span>
                <span className="soul-gate-sep" aria-hidden>
                  {connectorGlyph(split.connector)}
                </span>
                <span className={`soul-person-chip ${chipToneClass(split.friendTone, false)}`}>
                  <span className={`soul-person-dot ${dotToneClass(split.friendTone, false)}`} aria-hidden />
                  <span className="font-semibold">{nodeFriendLabel}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums">{split.friendLabel}</span>
                </span>
              </div>

              {entry.role === "compromise" && dynamicIntro ? (
                <p className="max-w-prose text-[13.5px] leading-relaxed text-fg-secondary">
                  {dynamicIntro}
                </p>
              ) : null}

              <div className="rounded-xl border border-border bg-canvas px-3.5 py-3 text-[13px] leading-relaxed text-fg-secondary">
                {techLine ? (
                  <p className="mb-1.5 text-xs font-semibold text-fg-muted">{techLine}</p>
                ) : null}
                <DeepDiveEssayBody text={meaningText} />
              </div>
            </div>

            {entry.role === "compromise" ? (
              <div
                className="soul-aligned-footer is-warm"
                data-testid={`soul-channel-try-${gateTxt || entry.index}`}
              >
                <div className="soul-aligned-footer-row is-inline">
                  <span className="soul-cue-pill is-warm">
                    {soulUpgradeText(locale, "soul.upgrade.channels.tryThis")}
                  </span>
                  <span>
                    {tryThis || soulUpgradeText(locale, "soul.upgrade.channels.tryThisFallback")}
                  </span>
                </div>
              </div>
            ) : nuance ? (
              <PartnerNuanceBlock nuance={nuance} />
            ) : null}
          </div>
        ) : null}
      </li>
    );
  }

  function renderGroup(role: SoulChannelRole, entries: SoulChannelEntry[]) {
    if (!entries.length) return null;
    return (
      <section className="space-y-2" data-testid={`soul-channel-group-${role}`}>
        <div className="px-1 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span className={roleDotClass(role)} aria-hidden />
              <h3 className="text-sm font-semibold text-fg">
                {soulUpgradeText(locale, roleLabelKey(role))}
              </h3>
            </span>
            <span className="soul-playbook-count tabular-nums">{entries.length}</span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
            {soulUpgradeText(locale, `soul.upgrade.channels.roleHelp.${role}`)}
          </p>
        </div>
        <ul className="soul-aligned-card divide-y divide-border">
          {entries.map((entry) => renderTile(entry))}
        </ul>
      </section>
    );
  }

  return (
    <div id="soul-completed-channels" className="space-y-3" data-testid="soul-completed-channels">
      <article className="soul-aligned-card">
        <div className="space-y-3 p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="soul-aligned-kicker">{kicker}</p>
              <span className="text-xs tabular-nums text-fg-muted">
                {t("soul.tab.channelsStatPill", { count: total })}
              </span>
            </div>
            <h2 className="display-serif mt-1.5 text-[22px] leading-snug tracking-tight text-fg sm:text-[25px]">
              {total === 1
                ? t("soul.aligned.channels.titleOne", { name: displayFriendName })
                : t("soul.aligned.channels.titleMany", {
                    count: total,
                    name: displayFriendName,
                  })}
            </h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-fg-secondary">
              {t("soul.aligned.channels.lead")}
            </p>
          </div>

          {reflector ? (
            <p className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs leading-relaxed text-fg-secondary">
              {soulUpgradeText(locale, "soul.upgrade.channels.reflectorNote")}
            </p>
          ) : null}

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={soulUpgradeText(locale, "soul.upgrade.channels.filterAria")}
            data-testid="soul-channel-role-filter"
          >
            {FILTERS.map((item) => {
              const pressed = filter === item.id;
              const count = filterCounts[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={pressed}
                  data-testid={`soul-channel-filter-${item.id}`}
                  onClick={() => {
                    void triggerHaptic("light");
                    setFilter(item.id);
                    if (item.id === "growth") setGrowthOpen(true);
                    if (item.id === "solo") setSoloOpen(true);
                  }}
                  className={[
                    "soul-aligned-filter",
                    `tone-${item.tone}`,
                    pressed ? "is-active" : "",
                    count === 0 && !pressed ? "is-zero" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {item.tone === "all" ? null : (
                    <span className={`soul-person-dot is-${item.tone}`} aria-hidden />
                  )}
                  <span>{soulUpgradeText(locale, item.label)}</span>
                  <span className="tabular-nums opacity-80">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </article>

      {visibleCount === 0 ? (
        <p
          className="soul-aligned-card px-4 py-4 type-body text-fg-secondary"
          data-testid="soul-channel-filter-empty"
        >
          {soulUpgradeText(locale, "soul.upgrade.channels.filterEmpty")}
        </p>
      ) : null}

      {showSpark ? renderGroup("electromagnetic", byRole.electromagnetic) : null}
      {showShared ? renderGroup("companionship", byRole.companionship) : null}

      {showGrowth && byRole.compromise.length > 0 ? (
        filter === "growth" ? (
          <section className="space-y-2" data-testid="soul-channel-group-compromise">
            <ul className="soul-aligned-card divide-y divide-border">
              {byRole.compromise.map((entry) => renderTile(entry))}
            </ul>
          </section>
        ) : (
          <section className="soul-aligned-card" data-testid="soul-channel-group-compromise">
            <button
              type="button"
              aria-expanded={growthExpanded}
              aria-controls={growthExpanded ? "soul-growth-edge" : undefined}
              data-testid="soul-growth-edge-toggle"
              onClick={() => {
                void triggerHaptic("light");
                setGrowthOpen((prev) => !prev);
              }}
              className="soul-aligned-acc-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <span className="min-w-0 space-y-1">
                <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold leading-snug text-fg">
                  <span className="soul-person-dot is-edge" aria-hidden />
                  <span>{soulUpgradeText(locale, "soul.upgrade.channels.role.compromise")}</span>
                  <span className="soul-playbook-count tabular-nums">{byRole.compromise.length}</span>
                </span>
                <span className="block max-w-prose text-[13px] font-normal leading-snug text-fg-secondary">
                  {soulUpgradeText(locale, "soul.upgrade.channels.growthExplainer")}
                </span>
              </span>
              <ChevronDown
                aria-hidden
                className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                  growthExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
            {growthExpanded ? (
              <div
                id="soul-growth-edge"
                className="border-t border-border soul-p1-enter"
              >
                <ul className="divide-y divide-border">
                  {byRole.compromise.map((entry) => renderTile(entry))}
                </ul>
              </div>
            ) : null}
          </section>
        )
      ) : null}

      {showSolo && byRole.dominance.length > 0 ? (
        filter === "solo" ? (
          <section className="space-y-2" data-testid="soul-channel-group-dominance">
            <ul className="soul-aligned-card divide-y divide-border">
              {byRole.dominance.map((entry) => renderTile(entry))}
            </ul>
          </section>
        ) : (
          <section className="soul-aligned-card" data-testid="soul-channel-group-dominance">
            <button
              type="button"
              aria-expanded={soloExpanded}
              aria-controls={soloExpanded ? "soul-solo-strengths" : undefined}
              data-testid="soul-solo-strengths-toggle"
              onClick={() => {
                void triggerHaptic("light");
                setSoloOpen((prev) => !prev);
              }}
              className="soul-aligned-acc-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <span className="min-w-0 space-y-1">
                <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold leading-snug text-fg">
                  <span className="soul-person-dot is-solo" aria-hidden />
                  <span>{soulUpgradeText(locale, "soul.upgrade.channels.soloTitle")}</span>
                  <span className="soul-playbook-count tabular-nums">
                    {soulUpgradeText(locale, "soul.upgrade.channels.soloCount", {
                      count: byRole.dominance.length,
                    })}
                  </span>
                </span>
                <span className="block max-w-prose text-[13px] font-normal leading-snug text-fg-secondary">
                  {soulUpgradeText(locale, "soul.upgrade.channels.soloExplainer")}
                </span>
                {soloBreakdown ? (
                  <span className="block truncate text-xs font-normal text-fg-muted">
                    {soloBreakdown}
                  </span>
                ) : null}
              </span>
              <ChevronDown
                aria-hidden
                className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                  soloExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
            {soloExpanded ? (
              <div
                id="soul-solo-strengths"
                className="border-t border-border soul-p1-enter"
              >
                <p className="border-b border-border bg-canvas px-4 py-2.5 type-caption text-fg-muted sm:px-5">
                  {soulUpgradeText(locale, "soul.upgrade.channels.roleHelp.dominance")}
                </p>
                <ul className="divide-y divide-border">
                  {byRole.dominance.map((entry) => renderTile(entry))}
                </ul>
              </div>
            ) : null}
          </section>
        )
      ) : null}

      {onOpenCenters ? (
        <section className="soul-aligned-card" data-testid="soul-channels-back-centers">
          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              onOpenCenters();
            }}
            className="soul-ess-deeper-row"
          >
            <div className="min-w-0 flex-1 space-y-0.5 text-left">
              <span className="block text-sm font-semibold text-fg">
                {t("soul.tab.backToCentersTitle")}
              </span>
              <span className="block text-xs leading-relaxed text-fg-secondary">
                {t("soul.tab.backToCentersDesc")}
              </span>
            </div>
            <span className="soul-ess-open-pill">
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{t("soul.nav.tabCenters")}</span>
            </span>
          </button>
        </section>
      ) : null}
    </div>
  );
}
