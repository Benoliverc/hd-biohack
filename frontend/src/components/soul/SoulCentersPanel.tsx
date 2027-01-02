"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import type { CopyPart } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import {
  buildSoulCenterGroups,
  type CenterFilterId,
  type SoulCenterViewRow,
} from "@/lib/soulBottomTabs";
import { soulUpgradeText } from "@/lib/soulMechanicsUpgrade";
import SoulCompositeMiniSvg, { type CompositeSvgCenter } from "./SoulCompositeMiniSvg";

type StripRow = {
  center: string;
  self: "defined" | "open" | string;
  friend: "defined" | "open" | string;
  direction: string;
  hint: string;
  hint_part?: CopyPart | null;
};

type Props = {
  strip: readonly StripRow[];
  composite?: {
    defined_count?: number;
    open_count?: number;
    defined_centers?: string[];
  } | null;
  friendName?: string | null;
  highlightedCenter?: string | null;
  expandAllSignal?: { expanded: boolean; seq: number } | null;
  onClearHighlight?: () => void;
  onOpenChannels?: () => void;
};

const FILTERS: ReadonlyArray<{
  id: CenterFilterId;
  tone: "all" | "together" | "spark" | "shared" | "open";
  labelKey:
    | "soul.aligned.centers.filterAll"
    | "soul.aligned.centers.filterTogether"
    | "soul.aligned.centers.filterFlows"
    | "soul.aligned.centers.filterShared"
    | "soul.aligned.centers.filterOpen";
}> = [
  { id: "all", tone: "all", labelKey: "soul.aligned.centers.filterAll" },
  { id: "together", tone: "together", labelKey: "soul.aligned.centers.filterTogether" },
  { id: "flows", tone: "spark", labelKey: "soul.aligned.centers.filterFlows" },
  { id: "shared", tone: "shared", labelKey: "soul.aligned.centers.filterShared" },
  { id: "open", tone: "open", labelKey: "soul.aligned.centers.filterOpen" },
];

export default function SoulCentersPanel({
  strip,
  composite = null,
  friendName = null,
  highlightedCenter = null,
  expandAllSignal = null,
  onClearHighlight,
  onOpenChannels,
}: Props) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<CenterFilterId>("all");
  const [openCenters, setOpenCenters] = useState<Record<string, boolean>>({});
  const [selectedSvgCenter, setSelectedSvgCenter] = useState<string | null>(highlightedCenter);

  useEffect(() => {
    if (highlightedCenter) {
      setFilter("all");
      setSelectedSvgCenter(highlightedCenter);
      setOpenCenters((prev) => ({ ...prev, [highlightedCenter]: true }));
    }
  }, [highlightedCenter]);

  const cleanName = (friendName || "").trim();
  const kicker = cleanName
    ? t("soul.aligned.centersKicker", { name: cleanName })
    : t("soul.aligned.centersKickerFallback");

  const groups = useMemo(
    () =>
      buildSoulCenterGroups({
        strip,
        compositeDefinedCenters: composite?.defined_centers ?? null,
        locale,
        friendName: cleanName || null,
      }),
    [strip, composite?.defined_centers, locale, cleanName],
  );

  const svgCenters = useMemo<CompositeSvgCenter[]>(() => {
    const out: CompositeSvgCenter[] = [];
    for (const item of groups.together) {
      out.push({ center: item.center, key: item.key, displayName: item.displayName, group: "together" });
    }
    for (const item of groups.flows) {
      out.push({ center: item.center, key: item.key, displayName: item.displayName, group: "flows" });
    }
    for (const item of groups.shared) {
      out.push({ center: item.center, key: item.key, displayName: item.displayName, group: "shared" });
    }
    for (const item of groups.open) {
      out.push({ center: item.center, key: item.key, displayName: item.displayName, group: "open" });
    }
    return out;
  }, [groups]);

  useEffect(() => {
    if (!expandAllSignal) return;
    if (expandAllSignal.expanded) {
      const next: Record<string, boolean> = {};
      for (const item of svgCenters) next[item.center] = true;
      setOpenCenters(next);
    } else {
      setOpenCenters({});
    }
  }, [expandAllSignal, svgCenters]);

  function handleSelectSvgCenter(center: string) {
    setFilter("all");
    setSelectedSvgCenter(center);
    setOpenCenters((prev) => ({ ...prev, [center]: true }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        document
          .getElementById(`soul-center-${center}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 40);
    }
  }

  function renderHighlightPill(item: SoulCenterViewRow) {
    if (highlightedCenter !== item.center) return null;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClearHighlight?.();
        }}
        aria-label={soulUpgradeText(locale, "soul.upgrade.channels.clearHighlight")}
        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-growth bg-growth-soft px-2 py-1 text-xs font-semibold text-growth-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <span>{soulUpgradeText(locale, "soul.upgrade.centers.highlighted")}</span>
        <X className="h-3 w-3 shrink-0" aria-hidden />
      </button>
    );
  }

  function renderCenterRow(item: SoulCenterViewRow, grp: "together" | "flows" | "shared" | "open") {
    const isOpen = Boolean(openCenters[item.center]);
    const isHighlighted = highlightedCenter === item.center || selectedSvgCenter === item.center;
    const dotClass =
      grp === "together"
        ? "soul-person-dot is-together"
        : grp === "flows"
          ? "soul-person-dot is-flows"
          : grp === "shared"
            ? "soul-person-dot is-shared"
            : "soul-person-dot is-open";
    const flowPill =
      grp === "together"
        ? t("soul.calm.centersFlowTurnsOn")
        : grp === "flows"
          ? `${item.fromName} → ${item.toName}`
          : grp === "shared"
            ? t("soul.calm.centersFlowBothSteady")
            : t("soul.calm.centersFlowBothOpen");
    const badgeTone =
      grp === "together"
        ? "tone-together"
        : grp === "flows" || grp === "shared"
          ? "tone-shared"
          : "tone-open";

    return (
      <section
        key={item.center}
        id={`soul-center-${item.center}`}
        data-testid={`soul-center-${item.center}`}
        data-highlighted={isHighlighted ? "true" : undefined}
        className={isHighlighted ? "bg-sunken" : ""}
      >
        <div className="flex items-start gap-2">
          <button
            type="button"
            aria-expanded={isOpen}
            className="soul-calm-row-btn min-w-0 flex-1"
            onClick={() => {
              void triggerHaptic("light");
              const nextOpen = !openCenters[item.center];
              setOpenCenters((prev) => ({ ...prev, [item.center]: nextOpen }));
              setSelectedSvgCenter(nextOpen ? item.center : null);
            }}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <span className={`${dotClass} mt-1.5`} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-semibold leading-snug text-fg">
                    {item.humanName}
                  </span>
                  <span className={`soul-aligned-badge ${badgeTone}`}>{flowPill}</span>
                </div>
                {!isOpen ? (
                  <p className="mt-0.5 truncate text-xs text-fg-secondary">{item.cue}</p>
                ) : null}
              </div>
            </div>
            <ChevronDown
              aria-hidden
              className={`mt-1 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {highlightedCenter === item.center ? (
            <div className="shrink-0 pr-3 pt-2.5 sm:pr-5">
              {renderHighlightPill(item)}
            </div>
          ) : null}
        </div>

        {isOpen ? (
          <div className="soul-calm-row-body soul-p1-enter">
            <div className="space-y-2.5 px-4 py-3 sm:px-5">
              {grp === "together" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="soul-person-chip is-open">
                    <span className="soul-person-dot is-open" aria-hidden />
                    {item.youState}
                  </span>
                  <span className="text-xs font-semibold text-fg-muted" aria-hidden>+</span>
                  <span className="soul-person-chip is-open">
                    <span className="soul-person-dot is-open" aria-hidden />
                    {item.friendState}
                  </span>
                  <span className="text-xs font-semibold text-fg-muted" aria-hidden>→</span>
                  <span className="soul-aligned-badge tone-together">
                    {t("soul.aligned.centers.activeShort")}
                  </span>
                </div>
              ) : null}

              {grp === "flows" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`soul-person-chip ${item.fromIsYou ? "is-you" : "is-them"}`}>
                    <span
                      className={`soul-person-dot ${item.fromIsYou ? "is-you" : "is-them"}`}
                      aria-hidden
                    />
                    <span className="font-semibold">{item.fromName}</span>
                  </span>
                  <span className="text-xs font-semibold text-fg-muted" aria-hidden>→</span>
                  <span className="soul-person-chip is-open">
                    <span className="soul-person-dot is-open" aria-hidden />
                    <span className="font-semibold">{item.toName}</span>
                  </span>
                  {item.roleLine ? (
                    <span className="soul-aligned-badge tone-shared">{item.roleLine}</span>
                  ) : null}
                </div>
              ) : null}

              {grp === "shared" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="soul-person-chip is-you">
                    <span className="soul-person-dot is-you" aria-hidden />
                    <span>{item.youState}</span>
                  </span>
                  <span className="text-xs font-semibold text-fg-muted" aria-hidden>+</span>
                  <span className="soul-person-chip is-them">
                    <span className="soul-person-dot is-them" aria-hidden />
                    <span>{item.friendState}</span>
                  </span>
                </div>
              ) : null}

              {grp === "open" ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="soul-person-chip is-open">
                    <span className="soul-person-dot is-open" aria-hidden />
                    <span>{item.youState}</span>
                  </span>
                  <span className="text-xs font-semibold text-fg-muted" aria-hidden>+</span>
                  <span className="soul-person-chip is-open">
                    <span className="soul-person-dot is-open" aria-hidden />
                    <span>{item.friendState}</span>
                  </span>
                </div>
              ) : null}

              <p className="max-w-prose text-[13.5px] leading-relaxed text-fg">{item.cue}</p>
            </div>

            {item.tip ? (
              <div
                className={`soul-aligned-footer${
                  grp === "together" ? " is-warm" : grp === "open" ? " is-quiet" : ""
                }`}
              >
                <div className="soul-aligned-footer-row is-inline">
                  <span
                    className={`soul-cue-pill${
                      grp === "together" ? " is-warm" : grp === "open" ? " is-neutral" : ""
                    }`}
                  >
                    {grp === "flows"
                      ? t("soul.aligned.centers.checkinLabel")
                      : t("soul.aligned.centers.noticeLabel")}
                  </span>
                  <span>{item.tip}</span>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    );
  }

  const showTogether = (filter === "all" || filter === "together") && groups.together.length > 0;
  const showFlows = (filter === "all" || filter === "flows") && groups.flows.length > 0;
  const showShared = (filter === "all" || filter === "shared") && groups.shared.length > 0;
  const showOpen = (filter === "all" || filter === "open") && groups.open.length > 0;
  const hasVisible = showTogether || showFlows || showShared || showOpen;

  return (
    <div id="soul-conditioning" className="space-y-3" data-testid="soul-conditioning">
      {/* Composite 9-Center Glance Card */}
      <article className="soul-aligned-card">
        <div className="flex flex-col items-center gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
          <SoulCompositeMiniSvg
            centers={svgCenters}
            selectedCenter={selectedSvgCenter}
            ariaLabel={t("soul.calm.centersMapAria")}
            legendLabels={{
              together: t("soul.aligned.centers.filterTogether"),
              flows: t("soul.aligned.centers.filterFlows"),
              shared: t("soul.aligned.centers.filterShared"),
              open: t("soul.aligned.centers.filterOpen"),
            }}
            onSelectCenter={handleSelectSvgCenter}
          />
          <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
            <div>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
                <p className="soul-aligned-kicker">{kicker}</p>
                <span className="text-xs tabular-nums text-fg-muted">
                  {t("soul.tab.centersStatPill", { defined: groups.definedCount })}
                </span>
              </div>
              <h2 className="display-serif mt-1 text-[22px] leading-snug tracking-tight text-fg sm:text-[25px]">
                {t("soul.aligned.centers.title", { defined: groups.definedCount })}
              </h2>
              <p
                className="mt-1 max-w-prose text-sm leading-relaxed text-fg-secondary"
                data-testid="soul-centers-together-count"
              >
                {groups.lead}
              </p>
              <p className="mt-1 text-xs text-fg-muted">{t("soul.calm.centersMapHint")}</p>
            </div>
            <div
              className="flex flex-wrap justify-center gap-1.5 sm:justify-start"
              role="group"
              aria-label={t("soul.aligned.centers.filterAria")}
              data-testid="soul-centers-filter"
            >
              {FILTERS.map((item) => {
                const pressed = filter === item.id;
                const count = groups.counts[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={pressed}
                    data-testid={`soul-centers-filter-${item.id}`}
                    onClick={() => {
                      void triggerHaptic("light");
                      setFilter(item.id);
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
                      <span
                        className={`soul-person-dot is-${item.id === "flows" ? "flows" : item.tone}`}
                        aria-hidden
                      />
                    )}
                    <span>{t(item.labelKey)}</span>
                    <span className="tabular-nums opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </article>

      {!hasVisible ? (
        <p className="soul-aligned-card px-4 py-4 text-sm text-fg-secondary">
          {t("soul.aligned.centers.filterEmpty")}
        </p>
      ) : null}

      {showTogether ? (
        <section className="space-y-2" data-testid="soul-centers-group-together">
          <div className="px-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <span className="soul-person-dot is-together" aria-hidden />
                <h3 className="text-sm font-semibold text-fg">
                  {t("soul.aligned.centers.groupTogether")}
                </h3>
              </span>
              <span className="soul-playbook-count tabular-nums">
                {groups.together.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
              {t("soul.aligned.centers.groupTogetherDesc")}
            </p>
          </div>
          <div className="soul-aligned-card divide-y divide-border">
            {groups.together.map((item) => renderCenterRow(item, "together"))}
          </div>
        </section>
      ) : null}

      {showFlows ? (
        <section className="space-y-2" data-testid="soul-centers-group-flows">
          <div className="px-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <span className="soul-person-dot is-flows" aria-hidden />
                <h3 className="text-sm font-semibold text-fg">
                  {t("soul.aligned.centers.groupFlows")}
                </h3>
              </span>
              <span className="soul-playbook-count tabular-nums">
                {groups.flows.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
              {t("soul.aligned.centers.groupFlowsDesc")}
            </p>
          </div>
          <div className="soul-aligned-card divide-y divide-border">
            {groups.flows.map((item) => renderCenterRow(item, "flows"))}
          </div>
        </section>
      ) : null}

      {showShared ? (
        <section className="space-y-2" data-testid="soul-centers-group-shared">
          <div className="px-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <span className="soul-person-dot is-shared" aria-hidden />
                <h3 className="text-sm font-semibold text-fg">
                  {t("soul.aligned.centers.groupShared")}
                </h3>
              </span>
              <span className="soul-playbook-count tabular-nums">
                {groups.shared.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
              {t("soul.aligned.centers.groupSharedDesc")}
            </p>
          </div>
          <div className="soul-aligned-card divide-y divide-border">
            {groups.shared.map((item) => renderCenterRow(item, "shared"))}
          </div>
        </section>
      ) : null}

      {showOpen ? (
        <section className="space-y-2" data-testid="soul-centers-group-open">
          <div className="px-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <span className="soul-person-dot is-open" aria-hidden />
                <h3 className="text-sm font-semibold text-fg">
                  {t("soul.aligned.centers.groupOpen")}
                </h3>
              </span>
              <span className="soul-playbook-count tabular-nums">
                {groups.open.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
              {t("soul.aligned.centers.groupOpenDesc")}
            </p>
          </div>
          <div className="soul-aligned-card divide-y divide-border">
            {groups.open.map((item) => renderCenterRow(item, "open"))}
          </div>
        </section>
      ) : null}

      {onOpenChannels ? (
        <section className="soul-aligned-card" data-testid="soul-centers-next-channels">
          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              onOpenChannels();
            }}
            className="soul-ess-deeper-row"
          >
            <div className="min-w-0 flex-1 space-y-0.5 text-left">
              <span className="block text-sm font-semibold text-fg">
                {t("soul.tab.nextFromCentersTitle")}
              </span>
              <span className="block text-xs leading-relaxed text-fg-secondary">
                {t("soul.tab.nextFromCentersDesc")}
              </span>
            </div>
            <span className="soul-ess-open-pill">
              <span>{t("soul.nav.tabChannels")}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </span>
          </button>
        </section>
      ) : null}
    </div>
  );
}
