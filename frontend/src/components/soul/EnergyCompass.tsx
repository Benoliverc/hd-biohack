"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { SavedChartRow } from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";
import {
  buildCompassNodes,
  COMPASS_QUADRANTS,
  pickNearestCompassNode,
  type CompassNode,
  type CompassQuadrant,
} from "@/lib/soulEnergyCompass";
import EnergyCompassSheet from "@/components/soul/EnergyCompassSheet";
import "./energy-compass.css";

type Props = {
  meRow: SavedChartRow;
  personOptions: SavedChartRow[];
  initialSelectedId?: number | null;
  onSelectNode?: (friendId: number) => void;
  onOpenReading: (friendId: number) => void;
  onAddPerson?: () => void;
};

const VIEW_SIZE = 360;
const CENTER = VIEW_SIZE / 2;
const PLOT_RADIUS = 138;
const NODE_PLOT_RADIUS = 130;

function toSvgCoord(displayX: number, displayY: number): { cx: number; cy: number } {
  return {
    cx: CENTER + displayX * NODE_PLOT_RADIUS,
    cy: CENTER - displayY * NODE_PLOT_RADIUS,
  };
}

function toPercentCoord(displayX: number, displayY: number): { left: string; top: string } {
  const { cx, cy } = toSvgCoord(displayX, displayY);
  return {
    left: `${(cx / VIEW_SIZE) * 100}%`,
    top: `${(cy / VIEW_SIZE) * 100}%`,
  };
}

function quadrantLabelKey(q: CompassQuadrant): MessageKey {
  return `soul.compass.quadrant.${q}` as MessageKey;
}

function projectionStrokeFor(q: CompassQuadrant): string {
  if (q === "magnetic_allies" || q === "wildcards") return "var(--energy)";
  if (q === "safe_harbors") return "var(--growth)";
  return "var(--fg-secondary)";
}

function EnergyCompassImpl({
  meRow,
  personOptions,
  initialSelectedId = null,
  onSelectNode,
  onOpenReading,
  onAddPerson,
}: Props) {
  const { t, locale } = useI18n();
  const [selectedId, setSelectedId] = useState<number | null>(initialSelectedId);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [activeQuadrant, setActiveQuadrant] = useState<CompassQuadrant | "all">("all");
  const [isDesktop, setIsDesktop] = useState(false);
  const lastSyncedInitialRef = useRef<number | null>(initialSelectedId);
  const stageRef = useRef<HTMLDivElement>(null);
  const handleCloseDocked = useCallback(() => setSelectedId(null), []);
  const handleCloseMobileSheet = useCallback(() => setMobileSheetOpen(false), []);

  useEffect(() => {
    if (initialSelectedId != null && initialSelectedId !== lastSyncedInitialRef.current) {
      lastSyncedInitialRef.current = initialSelectedId;
      if (initialSelectedId !== selectedId) {
        setSelectedId(initialSelectedId);
        setMobileSheetOpen(false);
      }
    }
  }, [initialSelectedId, selectedId]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const nodes = useMemo(
    () =>
      buildCompassNodes({
        meRow,
        personOptions,
        personFallback: t("chart.people.personFallback"),
        locale,
      }),
    [meRow, personOptions, t, locale],
  );

  const quadrantCounts = useMemo(() => {
    const counts: Record<CompassQuadrant, number> = {
      magnetic_allies: 0,
      safe_harbors: 0,
      wildcards: 0,
      mirrors: 0,
    };
    for (const node of nodes) {
      counts[node.quadrant] += 1;
    }
    return counts;
  }, [nodes]);

  const selectedNode: CompassNode | null = useMemo(() => {
    if (selectedId == null) return null;
    return nodes.find((n) => n.id === selectedId) ?? null;
  }, [nodes, selectedId]);

  const isDense = nodes.length >= 11;
  const isEmpty = nodes.length === 0;
  const isSmallCircle = nodes.length > 0 && nodes.length <= 2;

  const selectedSvg = selectedNode
    ? toSvgCoord(selectedNode.displayX, selectedNode.displayY)
    : null;

  const quadrantOpacity = (q: CompassQuadrant): number => {
    if (selectedNode) return selectedNode.quadrant === q ? 1 : 0.34;
    if (activeQuadrant === "all") return 0.78;
    return activeQuadrant === q ? 1 : 0.28;
  };

  const quadrantWashOpacity = (q: CompassQuadrant): number => {
    if (selectedNode) return selectedNode.quadrant === q ? 0.16 : 0;
    if (activeQuadrant === "all") return 0;
    return activeQuadrant === q ? 0.14 : 0;
  };

  const handleSelectNode = (node: CompassNode) => {
    void triggerHaptic("light");
    if (isDesktop) {
      if (selectedId === node.id) {
        setSelectedId(null);
      } else {
        setSelectedId(node.id);
        lastSyncedInitialRef.current = node.id;
        onSelectNode?.(node.id);
      }
    } else if (selectedId === node.id && mobileSheetOpen) {
      setMobileSheetOpen(false);
      setSelectedId(null);
    } else {
      setSelectedId(node.id);
      setMobileSheetOpen(true);
      lastSyncedInitialRef.current = node.id;
      onSelectNode?.(node.id);
    }
  };

  const handleSelectFilter = (next: CompassQuadrant | "all") => {
    void triggerHaptic("light");
    setActiveQuadrant(next);
    if (next !== "all" && selectedNode && selectedNode.quadrant !== next) {
      setSelectedId(null);
      setMobileSheetOpen(false);
    }
  };

  return (
    <div
      className="compass-panel-enter space-y-4"
      data-testid="soul-energy-compass"
    >
      <div className={isEmpty ? "space-y-4" : "space-y-4 md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-start md:gap-5 md:space-y-0"}>
        {/* Left/Primary Column: Bio-telemetry Compass Card */}
        <div className="energy-compass-card">
          {/* Compact header strip */}
          <div className="flex items-center justify-between gap-2 px-1 pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-growth bg-growth-soft"
                aria-hidden
              />
              <span className="truncate text-xs font-medium text-fg-secondary">
                {t("soul.compass.origin")}
              </span>
            </div>
            {!isEmpty ? (
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className="shrink-0 rounded-full border border-border bg-canvas px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-fg-secondary"
                  data-testid="compass-mapped-count"
                >
                  {t("soul.compass.countPeople", { n: nodes.length })}
                </span>
                <Link
                  href="/profile?new=person#people-form"
                  data-testid="compass-header-add"
                  className="soul-add-header-pill"
                >
                  <Plus className="h-3 w-3 shrink-0" aria-hidden />
                  <span>{t("soul.nav.addShort")}</span>
                </Link>
              </div>
            ) : null}
          </div>

          {/* Interactive circular compass field */}
          <div
            ref={stageRef}
            className="energy-compass-stage"
            data-testid="compass-canvas"
            onClick={(e) => {
              if (e.target === e.currentTarget && selectedId != null) {
                setSelectedId(null);
                setMobileSheetOpen(false);
              }
            }}
          >
            <svg
              className="energy-compass-svg"
              viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
              role="img"
              aria-label={t("soul.compass.title")}
            >
              <defs>
                <clipPath id="compass-circle-clip">
                  <circle cx={CENTER} cy={CENTER} r={PLOT_RADIUS} />
                </clipPath>
              </defs>

              {/* Outer field circle */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={PLOT_RADIUS}
                className="compass-ring-outer"
              />

              {/* Subtle quadrant highlight washes when filtered or selected */}
              <g clipPath="url(#compass-circle-clip)">
                <rect
                  x={CENTER}
                  y={CENTER - PLOT_RADIUS}
                  width={PLOT_RADIUS}
                  height={PLOT_RADIUS}
                  fill="var(--energy)"
                  className="compass-quadrant-wash"
                  style={{ opacity: quadrantWashOpacity("magnetic_allies") }}
                />
                <rect
                  x={CENTER}
                  y={CENTER}
                  width={PLOT_RADIUS}
                  height={PLOT_RADIUS}
                  fill="var(--growth)"
                  className="compass-quadrant-wash"
                  style={{ opacity: quadrantWashOpacity("safe_harbors") }}
                />
                <rect
                  x={CENTER - PLOT_RADIUS}
                  y={CENTER - PLOT_RADIUS}
                  width={PLOT_RADIUS}
                  height={PLOT_RADIUS}
                  fill="var(--danger)"
                  className="compass-quadrant-wash"
                  style={{ opacity: quadrantWashOpacity("wildcards") }}
                />
                <rect
                  x={CENTER - PLOT_RADIUS}
                  y={CENTER}
                  width={PLOT_RADIUS}
                  height={PLOT_RADIUS}
                  fill="var(--recovery)"
                  className="compass-quadrant-wash"
                  style={{ opacity: quadrantWashOpacity("mirrors") }}
                />
              </g>

              {/* Concentric calibration rings */}
              <circle cx={CENTER} cy={CENTER} r={PLOT_RADIUS * 0.66} className="compass-ring" />
              <circle cx={CENTER} cy={CENTER} r={PLOT_RADIUS * 0.34} className="compass-ring" />

              {/* Crosshair axes */}
              <line
                x1={CENTER - PLOT_RADIUS}
                y1={CENTER}
                x2={CENTER + PLOT_RADIUS}
                y2={CENTER}
                className="compass-axis"
              />
              <line
                x1={CENTER}
                y1={CENTER - PLOT_RADIUS}
                x2={CENTER}
                y2={CENTER + PLOT_RADIUS}
                className="compass-axis"
              />

              {/* Fine cardinal ticks */}
              <line x1={CENTER} y1={CENTER - PLOT_RADIUS - 4} x2={CENTER} y2={CENTER - PLOT_RADIUS + 4} className="compass-axis" />
              <line x1={CENTER} y1={CENTER + PLOT_RADIUS - 4} x2={CENTER} y2={CENTER + PLOT_RADIUS + 4} className="compass-axis" />
              <line x1={CENTER - PLOT_RADIUS - 4} y1={CENTER} x2={CENTER - PLOT_RADIUS + 4} y2={CENTER} className="compass-axis" />
              <line x1={CENTER + PLOT_RADIUS - 4} y1={CENTER} x2={CENTER + PLOT_RADIUS + 4} y2={CENTER} className="compass-axis" />

              {/* Coordinate projections for active selected node */}
              {selectedNode && selectedSvg ? (
                <g data-testid="compass-projection-lines">
                  <line
                    x1={selectedSvg.cx}
                    y1={selectedSvg.cy}
                    x2={selectedSvg.cx}
                    y2={CENTER}
                    stroke={projectionStrokeFor(selectedNode.quadrant)}
                    className="compass-projection-line"
                  />
                  <line
                    x1={selectedSvg.cx}
                    y1={selectedSvg.cy}
                    x2={CENTER}
                    y2={selectedSvg.cy}
                    stroke={projectionStrokeFor(selectedNode.quadrant)}
                    className="compass-projection-line"
                  />
                  <circle
                    cx={selectedSvg.cx}
                    cy={CENTER}
                    r={3}
                    fill={projectionStrokeFor(selectedNode.quadrant)}
                  />
                  <circle
                    cx={CENTER}
                    cy={selectedSvg.cy}
                    r={3}
                    fill={projectionStrokeFor(selectedNode.quadrant)}
                  />
                </g>
              ) : null}

              {/* Origin (0, 0): Your Baseline glowing reticle */}
              <g data-testid="compass-origin-reticle">
                <circle cx={CENTER} cy={CENTER} r={16} className="compass-core-halo" />
                <circle cx={CENTER} cy={CENTER} r={9} className="compass-core-ring" />
                <circle cx={CENTER} cy={CENTER} r={3.2} className="compass-core-dot" />
              </g>
            </svg>

            {/* Cardinal Axis Labels */}
            <span className="compass-axis-label top" data-testid="compass-axis-electric">
              {t("soul.compass.axis.electric")}
            </span>
            <span className="compass-axis-label bottom" data-testid="compass-axis-grounding">
              {t("soul.compass.axis.grounding")}
            </span>
            <span className="compass-axis-label left" data-testid="compass-axis-edge">
              {t("soul.compass.axis.edge")}
            </span>
            <span className="compass-axis-label right" data-testid="compass-axis-flow">
              {t("soul.compass.axis.flow")}
            </span>

            {/* Editorial Quadrant Labels */}
            <div
              className="compass-quad-label tl"
              style={{ opacity: quadrantOpacity("wildcards") }}
            >
              <span className="compass-quad-name">
                {t("soul.compass.quadrant.wildcards")}
              </span>
              <span className="compass-quad-tag hidden sm:block">
                {t("soul.compass.quadrant.wildcards.tag")}
              </span>
            </div>
            <div
              className="compass-quad-label tr"
              style={{ opacity: quadrantOpacity("magnetic_allies") }}
            >
              <span className="compass-quad-name">
                {t("soul.compass.quadrant.magnetic_allies")}
              </span>
              <span className="compass-quad-tag hidden sm:block">
                {t("soul.compass.quadrant.magnetic_allies.tag")}
              </span>
            </div>
            <div
              className="compass-quad-label bl"
              style={{ opacity: quadrantOpacity("mirrors") }}
            >
              <span className="compass-quad-name">
                {t("soul.compass.quadrant.mirrors")}
              </span>
              <span className="compass-quad-tag hidden sm:block">
                {t("soul.compass.quadrant.mirrors.tag")}
              </span>
            </div>
            <div
              className="compass-quad-label br"
              style={{ opacity: quadrantOpacity("safe_harbors") }}
            >
              <span className="compass-quad-name">
                {t("soul.compass.quadrant.safe_harbors")}
              </span>
              <span className="compass-quad-tag hidden sm:block">
                {t("soul.compass.quadrant.safe_harbors.tag")}
              </span>
            </div>

            {/* Interactive friend nodes */}
            {nodes.map((node) => {
              const pos = toPercentCoord(node.displayX, node.displayY);
              const isSelected = selectedId === node.id;
              const matchesFilter =
                activeQuadrant === "all" || node.quadrant === activeQuadrant;
              const isDimmed =
                (selectedId != null && !isSelected) ||
                (selectedId == null && !matchesFilter);
              const showLabel = !isDense || isSelected;
              const quadLabel = t(quadrantLabelKey(node.quadrant));

              return (
                <button
                  key={node.id}
                  type="button"
                  data-testid={`compass-node-${node.id}`}
                  data-quadrant={node.quadrant}
                  aria-pressed={isSelected}
                  aria-label={t("soul.compass.nodeAria", {
                    name: node.name,
                    quadrant: quadLabel,
                  })}
                  style={{ left: pos.left, top: pos.top }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (e.detail > 0 && stageRef.current) {
                      const rect = stageRef.current.getBoundingClientRect();
                      if (rect.width > 0 && rect.height > 0) {
                        const nearest = pickNearestCompassNode({
                          nodes,
                          tapNormX: (e.clientX - rect.left) / rect.width,
                          tapNormY: (e.clientY - rect.top) / rect.height,
                          nodePlotRatio: NODE_PLOT_RADIUS / VIEW_SIZE,
                          activeQuadrant,
                        });
                        handleSelectNode(nearest ?? node);
                        return;
                      }
                    }
                    handleSelectNode(node);
                  }}
                  className={[
                    "compass-node-btn",
                    `q-${node.quadrant}`,
                    isDense ? "is-dense" : "",
                    node.isPartner ? "is-partner" : "",
                    isSelected ? "is-selected" : "",
                    isDimmed ? "is-dimmed" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span className="compass-node-disc" aria-hidden>
                    {node.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={node.avatarUrl}
                        alt=""
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      node.initials
                    )}
                    {node.isPartner ? (
                      <span className="compass-node-partner-badge">♡</span>
                    ) : null}
                  </span>
                  {showLabel ? (
                    <span className="compass-node-label">{node.name}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Empty state (0 friends) */}
          {isEmpty ? (
            <div
              className="mt-4 rounded-xl border border-border bg-canvas p-4 text-center"
              data-testid="compass-empty"
            >
              <p className="display-serif text-lg font-medium text-fg">
                {t("soul.compass.emptyTitle")}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-fg-secondary">
                {t("soul.compass.emptyBody")}
              </p>
              {onAddPerson ? (
                <button
                  type="button"
                  data-testid="compass-empty-add"
                  onClick={onAddPerson}
                  className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  <span>{t("soul.chrome.addPerson")}</span>
                </button>
              ) : (
                <Link
                  href="/profile?new=person#people-form"
                  data-testid="compass-empty-add"
                  className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  <span>{t("soul.chrome.addPersonOnChart")}</span>
                </Link>
              )}
            </div>
          ) : (
            <>
              {/* Quadrant filter pills when >= 2 friends */}
              {nodes.length >= 2 ? (
                <div
                  className="mt-4 flex flex-wrap items-center justify-center gap-1.5"
                  role="group"
                  aria-label={t("soul.compass.filter.aria")}
                  data-testid="compass-quadrant-filters"
                >
                  <button
                    type="button"
                    data-testid="compass-filter-all"
                    aria-pressed={activeQuadrant === "all"}
                    onClick={() => handleSelectFilter("all")}
                    className={`compass-filter-chip${activeQuadrant === "all" ? " is-active" : ""}`}
                  >
                    <span>{t("soul.compass.filter.all")}</span>
                    <span className="tabular-nums opacity-75">{nodes.length}</span>
                  </button>
                  {COMPASS_QUADRANTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      data-testid={`compass-filter-${q}`}
                      aria-pressed={activeQuadrant === q}
                      onClick={() => handleSelectFilter(q)}
                      className={`compass-filter-chip q-${q}${activeQuadrant === q ? " is-active" : ""}`}
                    >
                      <span>{t(quadrantLabelKey(q))}</span>
                      <span className="tabular-nums opacity-75">{quadrantCounts[q]}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {/* Quiet helper copy for 1-2 friends or tap prompt on mobile */}
              <p className="mt-3 text-center type-caption text-fg-secondary">
                {isSmallCircle
                  ? t("soul.compass.fewHint")
                  : t("soul.compass.tapPrompt")}
              </p>
            </>
          )}
        </div>

        {/* Desktop docked inspection column */}
        {!isEmpty && isDesktop ? (
          <EnergyCompassSheet
            node={selectedNode}
            mode="docked"
            onClose={handleCloseDocked}
            onOpenReading={onOpenReading}
          />
        ) : null}
      </div>

      {/* Mobile bottom inspection sheet */}
      {!isEmpty && !isDesktop ? (
        <EnergyCompassSheet
          node={mobileSheetOpen ? selectedNode : null}
          mode="sheet"
          onClose={handleCloseMobileSheet}
          onOpenReading={onOpenReading}
        />
      ) : null}
    </div>
  );
}

const EnergyCompass = memo(EnergyCompassImpl);
export default EnergyCompass;
