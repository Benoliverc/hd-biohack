"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { InventoryItem } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { displayAuthority, displayType } from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";
import {
  buildBlueprintSummary,
  centerProfileHref,
  getCenterGuide,
  getCenterMeta,
  type BlueprintCenterKey,
  type FocusArea,
} from "@/lib/protocolsBlueprint";
import { ProtocolsBlueprintSvg, ProtocolsMiniBlueprintSvg } from "./ProtocolsBlueprintSvg";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProtocolsDesignTab({
  hdType,
  authority,
  definedCenters,
  activeChannelKeys,
  top3,
  additional,
  selectedCenter,
  flipped,
  onSelectAndFlip,
  onFlipBack,
  onSwitchCenter,
  inventory,
  adding,
  removingId,
  onToggleCupboard,
  baselineByCenter,
}: {
  hdType?: string | null;
  authority?: string | null;
  definedCenters: BlueprintCenterKey[];
  activeChannelKeys: string[];
  top3: FocusArea[];
  additional: BlueprintCenterKey[];
  selectedCenter: BlueprintCenterKey;
  flipped: boolean;
  onSelectAndFlip: (center: BlueprintCenterKey) => void;
  onFlipBack: () => void;
  onSwitchCenter: (center: BlueprintCenterKey) => void;
  inventory: InventoryItem[];
  adding: boolean;
  removingId: number | null;
  onToggleCupboard: (name: string) => void;
  baselineByCenter?: unknown;
}) {
  const { t, locale } = useI18n();
  const [hoveredKey, setHoveredKey] = useState<BlueprintCenterKey | null>(null);
  const [additionalOpen, setAdditionalOpen] = useState(false);
  const [flipPhase, setFlipPhase] = useState<"idle" | "out" | "in">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function runFlip(action: () => void) {
    void triggerHaptic("light");
    if (prefersReducedMotion()) {
      action();
      return;
    }
    setFlipPhase("out");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      action();
      setFlipPhase("in");
      timerRef.current = setTimeout(() => setFlipPhase("idle"), 240);
    }, 145);
  }

  const definedCount = definedCenters.length;
  const openCount = Math.max(0, 9 - definedCount);
  const summary = buildBlueprintSummary({
    hdType,
    authority,
    definedCenters,
    top3,
    locale,
  });

  const selDefined = definedCenters.includes(selectedCenter);
  const selTopIdx = top3.findIndex((f) => f.key === selectedCenter);
  const guide = getCenterGuide(selectedCenter, selDefined, locale, baselineByCenter);
  const existingInv = inventory.find(
    (it) => it.name.trim().toLowerCase() === guide.supplement.trim().toLowerCase(),
  );
  const isOwned = Boolean(existingInv);
  const busy = adding || (existingInv != null && removingId === existingInv.id);

  const kickerParts = [
    hdType ? displayType(hdType, locale) : null,
    authority ? displayAuthority(authority, locale) : null,
    t("protocols.v2.centerSplit", { steady: definedCount, open: openCount }),
  ].filter(Boolean);

  const additionalPreview = additional
    .map((key) => getCenterMeta(key, locale).short)
    .join(" · ");

  const viewingAdditionalKey = flipped && selTopIdx < 0 ? selectedCenter : null;
  const flipCls =
    flipPhase === "out" ? " is-flip-out" : flipPhase === "in" ? " is-flip-in" : "";

  return (
    <div className="space-y-3.5">
      <div className="proto-flip-stage">
        <section
          ref={cardRef}
          id="protocols-blueprint-card"
          data-testid="protocols-blueprint-card"
          className={`proto-card scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]${
            flipped ? ` is-flipped${!selDefined ? " is-open-center" : ""}` : ""
          }${flipCls}`}
        >
          {!flipped ? (
            <>
              <div className="proto-card-body">
                <p className="proto-kicker is-growth">{kickerParts.join(" · ")}</p>
                <h2 className="display-serif mt-1 font-serif text-[22px] font-medium leading-[1.2] text-fg">
                  {t("protocols.v2.designHeading")}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">{summary}</p>

                <div className="proto-bp-front-grid">
                  <ProtocolsBlueprintSvg
                    definedCenters={definedCenters}
                    activeChannelKeys={activeChannelKeys}
                    top3={top3}
                    hoveredKey={hoveredKey}
                    onHover={setHoveredKey}
                    onSelect={(key) => runFlip(() => onSelectAndFlip(key))}
                    getCenterLabel={(key) => getCenterMeta(key, locale).name}
                  />

                  <div>
                    <p className="proto-kicker">{t("protocols.v2.top3Kicker")}</p>
                    <div
                      className="proto-focus-list"
                      role="group"
                      aria-label={t("protocols.v2.top3Kicker")}
                    >
                      {top3.map((item, idx) => {
                        const meta = getCenterMeta(item.key, locale);
                        const linked = hoveredKey === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            data-testid={`protocols-focus-row-${item.key}`}
                            className={`proto-focus-row${!item.isDefined ? " is-open" : ""}${
                              linked ? " is-linked-hover" : ""
                            }`}
                            onMouseEnter={() => setHoveredKey(item.key)}
                            onMouseLeave={() => setHoveredKey(null)}
                            onFocus={() => setHoveredKey(item.key)}
                            onBlur={() => setHoveredKey(null)}
                            onClick={() => runFlip(() => onSelectAndFlip(item.key))}
                          >
                            <span
                              className={`proto-rank-beacon${!item.isDefined ? " is-open" : ""}`}
                              aria-hidden
                            >
                              {idx + 1}
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="text-[15px] font-semibold text-fg">
                                  {meta.name}
                                </span>
                                <span
                                  className={`text-xs font-semibold ${
                                    item.isDefined ? "text-growth-ink" : "text-energy-ink"
                                  }`}
                                >
                                  {item.isDefined
                                    ? t("protocols.v2.centerSteady")
                                    : t("protocols.v2.centerOpen")}
                                </span>
                              </span>
                              <span className="text-[12.5px] leading-snug text-fg-secondary">
                                {item.reason}
                              </span>
                            </span>
                            <span className="proto-row-flip-cue" aria-hidden>
                              {t("protocols.v2.flipCue")} ↻
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="proto-card-footer is-neutral">
                <div className="proto-footer-split">
                  <span className="text-[12.5px] text-fg-secondary">
                    {t("protocols.v2.designFooterNote")}
                  </span>
                  <Link href="/profile" className="proto-chart-cta">
                    {t("protocols.v2.openFullChart")} ↗
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="proto-card-body">
                <div className="proto-back-nav">
                  <button
                    type="button"
                    className="proto-flip-btn is-flipped"
                    data-testid="protocols-blueprint-back"
                    onClick={() => runFlip(() => onFlipBack())}
                  >
                    ← {t("protocols.v2.backBlueprint")} ↻
                  </button>

                  <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label={t("protocols.v2.top3Kicker")}
                  >
                    {top3.map((item, idx) => {
                      const active = selectedCenter === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={active}
                          data-testid={`protocols-qs-${item.key}`}
                          className={`proto-qs-pill${!item.isDefined ? " is-open" : ""}${
                            active ? " is-active" : ""
                          }`}
                          onClick={() => {
                            void triggerHaptic("light");
                            onSwitchCenter(item.key);
                          }}
                        >
                          <span className="font-bold opacity-75">{idx + 1}</span>
                          <span>{getCenterMeta(item.key, locale).short}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="proto-reading-head">
                  <div className="proto-mini-frame">
                    <ProtocolsMiniBlueprintSvg
                      definedCenters={definedCenters}
                      highlightKey={selectedCenter}
                      width={56}
                    />
                    <span className="text-center text-xs text-fg-muted">{guide.short}</span>
                  </div>
                  <div className="min-w-0">
                    <p className={`proto-kicker ${selDefined ? "is-growth" : "is-warm"}`}>
                      {t("protocols.v2.bodyFeelKicker")}
                    </p>
                    <h3 className="proto-reading-title">{guide.name}</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`proto-status-pill${!selDefined ? " is-open" : ""}`}>
                        {selDefined
                          ? t("protocols.v2.centerBadgeSteady")
                          : t("protocols.v2.centerBadgeOpen")}
                      </span>
                      <span className="proto-role-pill">
                        {selTopIdx >= 0
                          ? t("protocols.v2.focusN", { n: selTopIdx + 1 })
                          : t("protocols.v2.additionalArea")}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-1.5 text-[14.5px] leading-relaxed text-fg-secondary">
                  {guide.body}
                </p>

                <div className="mt-3 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-[13.5px] leading-snug text-fg">
                  <span className="mb-0.5 block text-xs font-bold uppercase tracking-wider text-fg-muted">
                    {t("protocols.v2.checkInQuestion")}
                  </span>
                  &ldquo;{guide.question}&rdquo;
                </div>

                <p className="proto-kicker mt-4">{t("protocols.v2.careTitle")}</p>
                <div className="mt-2 space-y-2">
                  <div className="proto-ladder-row">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-fg-muted">
                        {t("protocols.v2.tier1")}
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-fg">{guide.habit}</p>
                    </div>
                  </div>
                  <div className="proto-ladder-row">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-fg-muted">
                        {t("protocols.v2.tier2")}
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-fg">{guide.env}</p>
                    </div>
                  </div>
                  <div className="proto-ladder-row">
                    <div className="min-w-[180px] flex-1">
                      <p className="text-xs font-bold uppercase tracking-wide text-fg-muted">
                        {t("protocols.v2.tier3")}
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-medium text-fg">
                        {guide.supplement}
                      </p>
                      <p className="mt-0.5 text-xs text-fg-secondary">{guide.supplementWhy}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={isOwned}
                      data-testid="protocols-design-cupboard-btn"
                      onClick={() => {
                        void triggerHaptic("light");
                        onToggleCupboard(guide.supplement);
                      }}
                      className={`proto-action-pill${isOwned ? " is-owned" : ""}`}
                    >
                      {isOwned
                        ? `✓ ${t("protocols.v2.inCupboard")}`
                        : t("protocols.v2.addCupboard")}
                    </button>
                  </div>
                </div>
              </div>

              <div className={`proto-card-footer${!selDefined ? " is-warm" : ""}`}>
                <div className="proto-footer-split">
                  <Link
                    href={centerProfileHref(selectedCenter)}
                    className="proto-chart-cta"
                    data-testid="protocols-design-open-chart"
                  >
                    {t("protocols.v2.openCenterInChart", { name: guide.short })} ↗
                  </Link>
                  <button
                    type="button"
                    className="proto-link-btn"
                    onClick={() => runFlip(() => onFlipBack())}
                  >
                    ← {t("protocols.v2.backBlueprintFull")}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Collapsed Additional 6 Energy Areas */}
      <section className="proto-card" data-testid="protocols-additional-areas">
        <button
          type="button"
          className="proto-add-toggle"
          aria-expanded={additionalOpen}
          aria-controls="protocols-additional-panel"
          onClick={() => {
            void triggerHaptic("light");
            setAdditionalOpen((v) => !v);
          }}
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-fg">
              <span>{t("protocols.v2.additionalTitle")}</span>
              {viewingAdditionalKey ? (
                <span className="proto-role-pill">
                  {t("protocols.v2.viewing")}: {getCenterMeta(viewingAdditionalKey, locale).short}
                </span>
              ) : null}
            </span>
            <span className="mt-0.5 block text-[12.5px] text-fg-muted">{additionalPreview}</span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-growth-ink">
            {additionalOpen ? `${t("protocols.v2.hide")} ^` : `${t("protocols.v2.show")} v`}
          </span>
        </button>

        {additionalOpen ? (
          <div id="protocols-additional-panel" className="proto-add-panel">
            <p className="mb-2.5 text-[12.5px] text-fg-secondary">
              {t("protocols.v2.additionalNote")}
            </p>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t("protocols.v2.additionalTitle")}
            >
              {additional.map((key) => {
                const isDef = definedCenters.includes(key);
                const active = flipped && selectedCenter === key;
                const meta = getCenterMeta(key, locale);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    data-testid={`protocols-additional-chip-${key}`}
                    className={`proto-center-chip-alt${!isDef ? " is-open" : ""}${
                      active ? " is-active" : ""
                    }`}
                    onClick={() => {
                      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                      runFlip(() => onSelectAndFlip(key));
                    }}
                  >
                    <span className={`proto-dot${!isDef ? " is-open" : ""}`} aria-hidden />
                    <span>
                      {meta.short} ·{" "}
                      {isDef ? t("protocols.v2.centerSteady") : t("protocols.v2.centerOpen")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
