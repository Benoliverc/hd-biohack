"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { SoulCard, SoulPartnerNuance } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { resolveSoulChannelNickname, useSoulCopy } from "@/lib/soulCopy";
import { triggerHaptic } from "@/lib/haptics";
import PartnerNuanceBlock from "@/components/soul/PartnerNuanceBlock";
import {
  SOUL_CHANNEL_JUMP_EVENT,
  SOUL_CHANNEL_ROLES,
  computeChannelOwnershipLabel,
  extractCompromiseTuningByChannel,
  lookupCompromiseTuning,
  readChannelEntries,
  soulChannelElementId,
  soulUpgradeText,
  type ChannelRolesInput,
  type SoulChannelEntry,
  type SoulChannelJump,
  type SoulChannelRole,
  type SoulUpgradeKey,
} from "@/lib/soulMechanicsUpgrade";

type FilterId = "all" | "spark" | "shared" | "growth" | "solo";

const FILTERS: ReadonlyArray<{ id: FilterId; role: SoulChannelRole | null; label: SoulUpgradeKey }> = [
  { id: "all", role: null, label: "soul.upgrade.channels.filter.all" },
  { id: "spark", role: "electromagnetic", label: "soul.upgrade.channels.filter.spark" },
  { id: "shared", role: "companionship", label: "soul.upgrade.channels.filter.shared" },
  { id: "growth", role: "compromise", label: "soul.upgrade.channels.filter.growth" },
  { id: "solo", role: "dominance", label: "soul.upgrade.channels.filter.solo" },
];

export type SoulChannelsExplorerProps = {
  channelRoles: ChannelRolesInput;
  cards?: readonly SoulCard[] | null;
  showPartnerNuance?: boolean;
  selfType?: string | null;
  friendType?: string | null;
  /** Highlight request from a spectrum driver chip. */
  highlight?: SoulChannelJump | null;
};

function isReflector(type: string | null | undefined): boolean {
  return (type ?? "").trim().toLowerCase() === "reflector";
}

function roleLabelKey(role: SoulChannelRole): SoulUpgradeKey {
  return `soul.upgrade.channels.role.${role}`;
}

function chipClass(role: SoulChannelRole): string {
  if (role === "electromagnetic") {
    return "inline-flex items-center rounded-full border border-energy bg-energy-soft px-2.5 py-0.5 text-xs font-medium text-energy-ink";
  }
  if (role === "companionship") {
    return "inline-flex items-center rounded-full border border-growth bg-growth-soft px-2.5 py-0.5 text-xs font-medium text-growth-ink";
  }
  return "inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-medium text-fg-secondary";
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

export default function SoulChannelsExplorer({
  channelRoles,
  cards,
  showPartnerNuance = false,
  selfType,
  friendType,
  highlight = null,
}: SoulChannelsExplorerProps) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  const [filter, setFilter] = useState<FilterId>("all");
  const [soloOpen, setSoloOpen] = useState(false);
  const [eventHighlight, setEventHighlight] = useState<SoulChannelJump | null>(null);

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
    const targetId = activeHighlight.elementId || "soul-completed-channels";
    const handle = window.setTimeout(() => {
      const el = document.getElementById(targetId) ?? document.getElementById("soul-completed-channels");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    return () => window.clearTimeout(handle);
  }, [activeHighlight]);

  const reflector = isReflector(selfType) || isReflector(friendType);

  if (total === 0) {
    return (
      <p
        id="soul-completed-channels"
        className="soul-panel-card p-4 type-body text-fg-secondary"
        data-testid="soul-completed-channels"
      >
        {soulUpgradeText(
          locale,
          reflector ? "soul.upgrade.channels.emptyReflector" : "soul.upgrade.channels.empty",
        )}
      </p>
    );
  }

  const showSpark = filter === "all" || filter === "spark";
  const showShared = filter === "all" || filter === "shared";
  const showGrowth = filter === "all" || filter === "growth";
  const showSolo = filter === "all" || filter === "solo";
  const soloExpanded = soloOpen;

  const visibleCount =
    (showSpark ? byRole.electromagnetic.length : 0) +
    (showShared ? byRole.companionship.length : 0) +
    (showGrowth ? byRole.compromise.length : 0) +
    (showSolo ? byRole.dominance.length : 0);

  function channelName(entry: SoulChannelEntry): string {
    return resolveSoulChannelNickname(
      locale,
      entry.gates,
      entry.channel || t("soul.chrome.channelFallback"),
    );
  }

  function renderTile(entry: SoulChannelEntry) {
    const elementId = soulChannelElementId(entry);
    const highlighted = matchesHighlight(entry, activeHighlight);
    const name = channelName(entry);
    const gateTxt = entry.gates.length ? entry.gates.join("-") : "";
    const ownership = computeChannelOwnershipLabel(entry.role, entry, locale);
    const nuance: SoulPartnerNuance | null =
      showPartnerNuance && (entry.role === "electromagnetic" || entry.role === "companionship")
        ? entry.partnerNuance
        : null;
    const growth = entry.role === "compromise" ? lookupCompromiseTuning(tuning, entry) : null;
    const localizedBody = growth ? sc(growth.bodyPart, growth.body) : "";
    const tryThis = growth
      ? localizedBody && localizedBody !== growth.body
        ? extractLocalizedTry(localizedBody)
        : growth.tryThis
      : "";

    return (
      <li
        key={`${entry.role}-${elementId}-${entry.index}`}
        id={elementId}
        className={`soul-channel-tile${highlighted ? " is-highlighted ring-2 ring-focus" : ""}`}
        data-testid={elementId}
        data-highlighted={highlighted ? "true" : undefined}
        data-channel-role={entry.role}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="type-body font-medium text-fg">
            {name}
            {gateTxt ? (
              <span className="ml-1 text-xs tabular-nums text-fg-muted">({gateTxt})</span>
            ) : null}
          </p>
          <span className={chipClass(entry.role)}>
            {soulUpgradeText(locale, roleLabelKey(entry.role))}
          </span>
        </div>
        <p className="mt-1 type-caption text-fg-secondary">{ownership}</p>
        {highlighted ? (
          <p className="mt-1 type-caption text-growth">
            {soulUpgradeText(locale, "soul.upgrade.channels.highlighted")}
          </p>
        ) : null}
        {entry.role === "compromise" ? (
          <div
            className="mt-2 rounded-xl border border-border bg-elevated px-3 py-2"
            data-testid={`soul-channel-try-${gateTxt || entry.index}`}
          >
            <p className="type-caption font-semibold text-fg">
              {soulUpgradeText(locale, "soul.upgrade.channels.tryThis")}
            </p>
            <p className="mt-0.5 type-caption text-fg-secondary">
              {tryThis || soulUpgradeText(locale, "soul.upgrade.channels.tryThisFallback")}
            </p>
          </div>
        ) : null}
        {nuance ? <PartnerNuanceBlock nuance={nuance} /> : null}
      </li>
    );
  }

  function renderGroup(role: SoulChannelRole, entries: SoulChannelEntry[]) {
    if (!entries.length) return null;
    return (
      <section className="space-y-2" data-testid={`soul-channel-group-${role}`}>
        <div>
          <h3 className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
            {soulUpgradeText(locale, roleLabelKey(role))}
          </h3>
          <p className="type-caption text-fg-muted">
            {soulUpgradeText(locale, `soul.upgrade.channels.roleHelp.${role}`)}
          </p>
        </div>
        <ul className="space-y-2.5">{entries.map((entry) => renderTile(entry))}</ul>
      </section>
    );
  }

  return (
    <div
      id="soul-completed-channels"
      className="soul-panel-card space-y-4 p-4 sm:p-5"
      data-testid="soul-completed-channels"
    >
      <div>
        <h2 className="mb-1 type-caption font-semibold uppercase tracking-wide text-fg-secondary">
          {soulUpgradeText(locale, "soul.upgrade.channels.title")}
        </h2>
        <p className="type-caption text-fg-secondary">
          {soulUpgradeText(locale, "soul.upgrade.channels.help")}
        </p>
      </div>

      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label={soulUpgradeText(locale, "soul.upgrade.channels.filterAria")}
        data-testid="soul-channel-role-filter"
      >
        {FILTERS.map((item) => {
          const pressed = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={pressed}
              data-testid={`soul-channel-filter-${item.id}`}
              onClick={() => {
                void triggerHaptic("light");
                setFilter(item.id);
                if (item.id === "solo") setSoloOpen(true);
              }}
              className={[
                "inline-flex min-h-9 items-center rounded-full border px-3 py-1 text-xs font-medium",
                pressed
                  ? "border-growth bg-growth-soft text-growth-ink"
                  : "border-border bg-sunken text-fg-secondary",
              ].join(" ")}
            >
              {soulUpgradeText(locale, item.label)}
            </button>
          );
        })}
      </div>

      {visibleCount === 0 ? (
        <p className="type-body text-fg-secondary" data-testid="soul-channel-filter-empty">
          {soulUpgradeText(locale, "soul.upgrade.channels.filterEmpty")}
        </p>
      ) : null}

      {showSpark ? renderGroup("electromagnetic", byRole.electromagnetic) : null}
      {showShared ? renderGroup("companionship", byRole.companionship) : null}
      {showGrowth ? renderGroup("compromise", byRole.compromise) : null}

      {showSolo ? (
        <section className="space-y-2" data-testid="soul-channel-group-dominance">
          <button
            type="button"
            aria-expanded={soloExpanded}
            aria-controls="soul-solo-strengths"
            data-testid="soul-solo-strengths-toggle"
            onClick={() => {
              void triggerHaptic("light");
              setSoloOpen((prev) => !prev);
            }}
            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-border bg-sunken px-3 py-2 text-left"
          >
            <span className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
              {soulUpgradeText(locale, "soul.upgrade.channels.soloTitle")}
              <span className="ml-1 tabular-nums text-fg-muted">
                {soulUpgradeText(locale, "soul.upgrade.channels.soloCount", {
                  count: byRole.dominance.length,
                })}
              </span>
            </span>
            <ChevronDown
              aria-hidden
              className={`h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                soloExpanded ? "rotate-180" : ""
              }`}
            />
          </button>
          {soloExpanded ? (
            <div id="soul-solo-strengths" className="space-y-2">
              <p className="type-caption text-fg-muted">
                {soulUpgradeText(locale, "soul.upgrade.channels.roleHelp.dominance")}
              </p>
              {byRole.dominance.length ? (
                <ul className="space-y-2.5">{byRole.dominance.map((entry) => renderTile(entry))}</ul>
              ) : (
                <p className="type-caption text-fg-secondary">
                  {soulUpgradeText(locale, "soul.upgrade.channels.soloEmpty")}
                </p>
              )}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function extractLocalizedTry(body: string): string {
  const match = /(?:^|\n)\s*(?:What to do|Wat te doen)\s*:\s*/i.exec(body);
  if (!match) {
    const parts = body.split(/\n\s*\n/);
    return (parts.length > 1 ? parts[parts.length - 1] : body).trim();
  }
  return body.slice(match.index + match[0].length).trim();
}
