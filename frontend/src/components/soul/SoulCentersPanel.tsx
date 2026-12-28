"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import type { CopyPart } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import {
  buildSoulCenterGroups,
  type CenterFilterId,
  type SoulCenterViewRow,
} from "@/lib/soulBottomTabs";
import { soulUpgradeText } from "@/lib/soulMechanicsUpgrade";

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
  onClearHighlight?: () => void;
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
  onClearHighlight,
}: Props) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<CenterFilterId>("all");

  useEffect(() => {
    if (highlightedCenter) {
      setFilter("all");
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

  function renderHighlightPill(item: SoulCenterViewRow) {
    if (highlightedCenter !== item.center) return null;
    return (
      <button
        type="button"
        onClick={() => onClearHighlight?.()}
        aria-label={soulUpgradeText(locale, "soul.upgrade.channels.clearHighlight")}
        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-growth bg-growth-soft px-2 py-1 text-xs font-semibold text-growth-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <span>{soulUpgradeText(locale, "soul.upgrade.centers.highlighted")}</span>
        <X className="h-3 w-3 shrink-0" aria-hidden />
      </button>
    );
  }

  const showTogether = (filter === "all" || filter === "together") && groups.together.length > 0;
  const showFlows = (filter === "all" || filter === "flows") && groups.flows.length > 0;
  const showShared = (filter === "all" || filter === "shared") && groups.shared.length > 0;
  const showOpen = (filter === "all" || filter === "open") && groups.open.length > 0;
  const hasVisible = showTogether || showFlows || showShared || showOpen;

  return (
    <div id="soul-conditioning" className="space-y-3" data-testid="soul-conditioning">
      <article className="soul-aligned-card">
        <div className="p-4 sm:p-5">
          <p className="soul-aligned-kicker">{kicker}</p>
          <h2 className="display-serif mt-1 text-[22px] leading-snug text-fg">
            {t("soul.aligned.centers.title", { defined: groups.definedCount })}
          </h2>
          <p
            className="mt-1.5 max-w-prose text-sm leading-relaxed text-fg-secondary"
            data-testid="soul-centers-together-count"
          >
            {groups.lead}
          </p>
          <div
            className="mt-3 flex flex-wrap gap-1.5"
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
                    <span className={`soul-person-dot is-${item.tone}`} aria-hidden />
                  )}
                  <span>{t(item.labelKey)}</span>
                  <span className="tabular-nums opacity-80">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </article>

      {!hasVisible ? (
        <p className="soul-aligned-card px-4 py-4 text-sm text-fg-secondary">
          {t("soul.aligned.centers.filterEmpty")}
        </p>
      ) : null}

      {showTogether ? (
        <section className="space-y-2.5" data-testid="soul-centers-group-together">
          <div className="px-0.5 pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
              {t("soul.aligned.centers.groupTogether")}
            </h3>
            <p className="mt-0.5 text-xs text-fg-muted">
              {t("soul.aligned.centers.groupTogetherDesc")}
            </p>
          </div>
          {groups.together.map((item) => {
            const isHighlighted = highlightedCenter === item.center;
            return (
              <article
                key={item.center}
                id={`soul-center-${item.center}`}
                data-testid={`soul-center-${item.center}`}
                data-highlighted={isHighlighted ? "true" : undefined}
                className={`soul-aligned-card${isHighlighted ? " is-highlighted" : ""}`}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold text-fg">{item.displayName}</span>
                    <div className="flex items-center gap-1.5">
                      {renderHighlightPill(item)}
                      <span className="soul-aligned-badge tone-together">
                        {t("soul.aligned.centers.badgeTogether")}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="soul-person-chip is-open">
                      <span className="soul-person-dot is-open" aria-hidden />
                      {item.youState}
                    </span>
                    <span className="text-xs font-semibold text-fg-muted" aria-hidden>
                      +
                    </span>
                    <span className="soul-person-chip is-open">
                      <span className="soul-person-dot is-open" aria-hidden />
                      {item.friendState}
                    </span>
                    <span className="text-xs font-semibold text-fg-muted" aria-hidden>
                      →
                    </span>
                    <span className="soul-aligned-badge tone-together">
                      {t("soul.aligned.centers.activeShort")}
                    </span>
                  </div>
                  <p className="mt-2.5 max-w-prose text-sm leading-relaxed text-fg">{item.cue}</p>
                </div>
                <div className="soul-aligned-footer is-warm">
                  <div className="soul-aligned-footer-row is-inline">
                    <span className="soul-cue-pill is-warm">
                      {t("soul.aligned.centers.noticeLabel")}
                    </span>
                    <span>{item.tip}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}

      {showFlows ? (
        <section className="space-y-2.5" data-testid="soul-centers-group-flows">
          <div className="px-0.5 pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
              {t("soul.aligned.centers.groupFlows")}
            </h3>
            <p className="mt-0.5 text-xs text-fg-muted">
              {t("soul.aligned.centers.groupFlowsDesc")}
            </p>
          </div>
          {groups.flows.map((item) => {
            const isHighlighted = highlightedCenter === item.center;
            return (
              <article
                key={item.center}
                id={`soul-center-${item.center}`}
                data-testid={`soul-center-${item.center}`}
                data-highlighted={isHighlighted ? "true" : undefined}
                className={`soul-aligned-card${isHighlighted ? " is-highlighted" : ""}`}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold text-fg">{item.displayName}</span>
                    <div className="flex items-center gap-1.5">
                      {renderHighlightPill(item)}
                      <span className="soul-aligned-badge tone-shared">{item.roleLine}</span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className={`soul-person-chip ${item.fromIsYou ? "is-you" : "is-them"}`}>
                      <span
                        className={`soul-person-dot ${item.fromIsYou ? "is-you" : "is-them"}`}
                        aria-hidden
                      />
                      <span className="font-semibold">{item.fromName}</span>
                    </span>
                    <span className="text-xs font-semibold text-fg-muted" aria-hidden>
                      →
                    </span>
                    <span className="soul-person-chip is-open">
                      <span className="soul-person-dot is-open" aria-hidden />
                      <span className="font-semibold">{item.toName}</span>
                    </span>
                  </div>
                  <p className="mt-2.5 max-w-prose text-sm leading-relaxed text-fg">{item.cue}</p>
                </div>
                <div className="soul-aligned-footer">
                  <div className="soul-aligned-footer-row is-inline">
                    <span className="soul-cue-pill">
                      {t("soul.aligned.centers.checkinLabel")}
                    </span>
                    <span>{item.tip}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}

      {showShared ? (
        <section className="space-y-2.5" data-testid="soul-centers-group-shared">
          <div className="px-0.5 pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
              {t("soul.aligned.centers.groupShared")}
            </h3>
            <p className="mt-0.5 text-xs text-fg-muted">
              {t("soul.aligned.centers.groupSharedDesc")}
            </p>
          </div>
          <article className="soul-aligned-card">
            <ul className="divide-y divide-border">
              {groups.shared.map((item) => {
                const isHighlighted = highlightedCenter === item.center;
                return (
                  <li
                    key={item.center}
                    id={`soul-center-${item.center}`}
                    data-testid={`soul-center-${item.center}`}
                    data-highlighted={isHighlighted ? "true" : undefined}
                    className={`px-4 py-3.5 sm:px-5${isHighlighted ? " bg-growth-soft" : ""}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
                        <span className="soul-person-dot is-shared" aria-hidden />
                        <span>{item.displayName}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {renderHighlightPill(item)}
                        <span className="soul-aligned-badge tone-shared">
                          {t("soul.aligned.centers.badgeShared")}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 max-w-prose pl-4 text-[13.5px] leading-relaxed text-fg-secondary">
                      {item.cue}
                    </p>
                  </li>
                );
              })}
            </ul>
          </article>
        </section>
      ) : null}

      {showOpen ? (
        <section className="space-y-2.5" data-testid="soul-centers-group-open">
          <div className="px-0.5 pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
              {t("soul.aligned.centers.groupOpen")}
            </h3>
            <p className="mt-0.5 text-xs text-fg-muted">
              {t("soul.aligned.centers.groupOpenDesc")}
            </p>
          </div>
          {groups.open.map((item) => {
            const isHighlighted = highlightedCenter === item.center;
            return (
              <article
                key={item.center}
                id={`soul-center-${item.center}`}
                data-testid={`soul-center-${item.center}`}
                data-highlighted={isHighlighted ? "true" : undefined}
                className={`soul-aligned-card${isHighlighted ? " is-highlighted" : ""}`}
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold text-fg">{item.displayName}</span>
                    <div className="flex items-center gap-1.5">
                      {renderHighlightPill(item)}
                      <span className="soul-aligned-badge tone-open">
                        {t("soul.aligned.centers.badgeOpen")}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 max-w-prose text-sm leading-relaxed text-fg">{item.cue}</p>
                </div>
                <div className="soul-aligned-footer is-quiet">
                  <div className="soul-aligned-footer-row is-inline">
                    <span className="soul-cue-pill is-neutral">
                      {t("soul.aligned.centers.noticeLabel")}
                    </span>
                    <span>{item.tip}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
