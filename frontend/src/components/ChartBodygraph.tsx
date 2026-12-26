"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { displayCenter, type CenterKey } from "@/lib/hdCore";
import { joiningGateLinkLabel } from "@/lib/essays/joiningGateDeepDive";
import { useI18n } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { crossGateMeaning } from "@/lib/incarnationCrossGateMeanings";
import {
  CENTER_SHAPES,
  CHANNEL_NAMES,
  CHANNELS,
  CURVE_BY_KEY,
  GATES,
  HAIRLINE_WEIGHT,
  HD_PLANET_ORDER,
  PLANET_GLYPH,
  SILHOUETTE_D,
  centerFamily,
  channelKey,
  definitionAreas,
  joiningGates,
  normCenter,
  pointsPath,
  roundedPolyPath,
  splitRoute,
  type GraphChannel,
} from "@/lib/bodygraphGeometryV2";
import {
  TODAY_SKY_DEFAULT_ON,
  skyMarks,
  todaySkyCopy,
  type TodaySkyOverlay,
  type TodaySkyStatus,
} from "@/lib/chartTodaySky";
import {
  CENTER_LABEL_LAYOUT,
  PLANET_META,
  UPGRADED_VIEWBOX,
  authorityShortLabel,
  centerCentroid,
  channelBadgeOffset,
  computeBodygraphHighlight,
  curveMidpoint,
  definitionShortLabel,
  insetPoly,
  normalizeActiveChannels,
  strategyShortLabel,
  typeSignatureInfo,
  type ChartLens,
  type ChartMapLayer,
  type ChartSelection,
  type ChartTab,
  type SignalKey,
  type VariableKey,
} from "@/lib/chartBodygraphInteractive";

type Activation = {
  planet?: unknown;
  gate?: unknown;
  line?: unknown;
  label?: unknown;
};

export type RelationalHighlight = {
  active: boolean;
  gates: ReadonlySet<number>;
  channels: ReadonlySet<string>;
  onClear?: () => void;
};

export type ChartBodygraphProps = {
  afterSvg?: ReactNode;
  definedCenters: string[];
  channels: GraphChannel[];
  activatedGates?: number[];
  hangingGates?: Array<{ held?: number; missing?: number; channel?: string }>;
  personalityGates?: number[];
  designGates?: number[];
  personality?: Activation[];
  design?: Activation[];
  typeName?: string;
  profile?: string;
  authority?: string;
  strategy?: string;
  definition?: string;
  /** A real first name or friend label. Empty means the self chart. */
  ownerName?: string;
  /** Optional control in the header row. */
  headerAction?: ReactNode;
  /** Controlled center (legacy compatibility). */
  selectedCenter?: string | null;
  onSelectCenter?: (center: string | null) => void;
  /** Unified Proposal 1 interactive selection. */
  selection?: ChartSelection | null;
  onSelect?: (next: ChartSelection | null) => void;
  /** "Read more in Deep dive" callback. */
  onInspectDeepDive?: (center: string) => void;
  /** Split-note joining gate callback. */
  onOpenJoiningGate?: () => void;
  /** Open Soul link when viewing another saved person. */
  soulHref?: string;
  onOpenSoul?: () => void;
  /** Opens visual symbol key modal. */
  onOpenVisualKey?: () => void;
  /** Optional 3-pill strip rendered directly below the BodyGraph card. */
  showSignalStrip?: boolean;
  onSelectSignal?: (signal: SignalKey) => void;
  /** Controlled or uncontrolled lens override (useful for SSR tests). */
  initialLens?: ChartLens;
  /** Controlled lower tab for passive cross-highlighting on Chart layer. */
  syncedTab?: ChartTab;
  /** Controlled Centers tab filter for passive open/defined highlighting. */
  syncedCenterFilter?: "all" | "defined" | "open";
  /** Controlled 3-layer map mode (Chart | Sky | Variables). */
  mapLayer?: ChartMapLayer;
  onMapLayerChange?: (layer: ChartMapLayer) => void;
  /** Optional count badge shown inside the Sky layer pill. */
  liveSkyBridgeCount?: number;
  /** Cross-chart bridge highlight overlay when viewing another saved person. */
  relationalHighlight?: RelationalHighlight | null;
  /** Compact "With your chart" Relational Bridge Card slot beneath BodyGraph. */
  relationalBridgeSlot?: ReactNode;
  /** Today's sky overlay from GET /transits/today. */
  todaySky?: TodaySkyOverlay | null;
  todaySkyStatus?: TodaySkyStatus;
  todaySkyChartKey?: string;
  todaySkyOn?: boolean;
  onTodaySkyOnChange?: (on: boolean) => void;
  /** Quiet line under Type and Profile. */
  crossLabel?: string;
  /** Left or right for the four Variables. */
  variableArrows?: {
    digestion?: "left" | "right" | null;
    environment?: "left" | "right" | null;
    perspective?: "left" | "right" | null;
    motivation?: "left" | "right" | null;
  };
  className?: string;
};

const GLYPH_FONT = '"DejaVu Sans", "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols", sans-serif';

function nums(values: number[] | undefined): number[] {
  return (values || []).map(Number).filter((n) => Number.isFinite(n) && n > 0);
}

function gateLine(row: Activation): { gate: number; line: string } | null {
  const label = String(row.label ?? "");
  if (label.includes(".")) {
    const [gRaw, line] = label.split(".");
    const g = Number(gRaw);
    if (Number.isFinite(g) && g > 0) return { gate: g, line: line || "" };
  }
  const gate = Number(row.gate);
  const line = Number(row.line);
  if (!Number.isFinite(gate) || gate <= 0) return null;
  return { gate, line: Number.isFinite(line) && line > 0 ? String(line) : "" };
}

function localizedChannelTitle(key: string, fallback: string, locale: string): string {
  if (locale === "nl" && NL_SOUL_CHANNEL_NAMES[key]) return NL_SOUL_CHANNEL_NAMES[key];
  return fallback || CHANNEL_NAMES[key] || key;
}

function variableBadgeLabel(key: VariableKey): string {
  if (key === "digestion") return "DIG";
  if (key === "environment") return "ENV";
  if (key === "perspective") return "PER";
  return "MOT";
}

function variableTitleShort(key: VariableKey, locale: string): string {
  if (locale !== "nl") {
    if (key === "digestion") return "Digestion";
    if (key === "environment") return "Environment";
    if (key === "perspective") return "Perspective";
    return "Motivation";
  }
  if (key === "digestion") return "Spijsvertering";
  if (key === "environment") return "Omgeving";
  if (key === "perspective") return "Perspectief";
  return "Motivatie";
}

export function ChartBodygraph({
  definedCenters,
  channels,
  activatedGates = [],
  hangingGates = [],
  personalityGates,
  designGates,
  personality = [],
  design = [],
  typeName = "",
  profile = "",
  authority = "",
  strategy = "",
  definition = "",
  ownerName,
  headerAction,
  afterSvg,
  selectedCenter,
  onSelectCenter,
  selection,
  onSelect,
  onOpenJoiningGate,
  soulHref,
  onOpenSoul,
  onOpenVisualKey,
  showSignalStrip = false,
  onSelectSignal,
  initialLens = "basics",
  syncedTab,
  syncedCenterFilter = "all",
  mapLayer,
  onMapLayerChange,
  liveSkyBridgeCount,
  relationalHighlight = null,
  relationalBridgeSlot,
  todaySky = null,
  todaySkyStatus,
  todaySkyChartKey = "",
  todaySkyOn,
  onTodaySkyOnChange,
  crossLabel = "",
  variableArrows,
  className = "",
}: ChartBodygraphProps) {
  const { t, locale } = useI18n();
  const skyCopy = todaySkyCopy(locale);
  const uid = useId().replace(/:/g, "");

  const initialLayer: ChartMapLayer =
    initialLens === "sky" ? "sky" : initialLens === "arrows" ? "variables" : "chart";
  const [internalLayer, setInternalLayer] = useState<ChartMapLayer>(initialLayer);
  const [showLabels, setShowLabels] = useState<boolean>(initialLens !== "channels");
  const [internalSel, setInternalSel] = useState<ChartSelection | null>(null);
  const [skyOn, setSkyOn] = useState<boolean>(TODAY_SKY_DEFAULT_ON || initialLens === "sky");
  const [skyChartKey, setSkyChartKey] = useState<string>(todaySkyChartKey);

  const layerControlled = mapLayer !== undefined;
  const skyControlled = todaySkyOn !== undefined;
  let skyIsOn = skyOn;
  let currentLayer: ChartMapLayer = layerControlled ? mapLayer : internalLayer;
  if (skyChartKey !== todaySkyChartKey) {
    setSkyChartKey(todaySkyChartKey);
    if (!skyControlled) {
      setSkyOn(TODAY_SKY_DEFAULT_ON);
      skyIsOn = TODAY_SKY_DEFAULT_ON;
    }
    if (!layerControlled && currentLayer === "sky") {
      setInternalLayer("chart");
      currentLayer = "chart";
    }
  }
  const skyVisible = skyControlled ? Boolean(todaySkyOn) : skyIsOn || currentLayer === "sky";
  const activeMapLayer: ChartMapLayer =
    currentLayer === "variables"
      ? "variables"
      : skyVisible || currentLayer === "sky"
        ? "sky"
        : "chart";

  let lens: ChartLens | "defined" | "advanced" = initialLens;
  if (activeMapLayer === "sky") lens = "sky";
  else if (activeMapLayer === "variables") lens = "arrows";
  else if (syncedTab === "centers" && syncedCenterFilter === "open") lens = "openness";
  else if (syncedTab === "centers" && syncedCenterFilter === "defined") lens = "defined";
  else if (syncedTab === "channels") lens = "channels";
  else if (syncedTab === "advanced") lens = "advanced";

  const selectionControlled = selection !== undefined;
  const legacyCenterControlled = selectedCenter !== undefined;
  const activeSelection = useMemo<ChartSelection | null>(
    () =>
      selectionControlled
        ? selection ?? null
        : legacyCenterControlled && selectedCenter
          ? { kind: "center", center: normCenter(selectedCenter) as CenterKey }
          : internalSel,
    [selectionControlled, selection, legacyCenterControlled, selectedCenter, internalSel],
  );

  const activeCenterKey =
    activeSelection?.kind === "center" ? activeSelection.center : null;

  const centerPathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const previousCenter = useRef<string | null>(null);
  const emitSelectionRef = useRef<(next: ChartSelection | null) => void>(() => {});

  const emitSelection = (next: ChartSelection | null) => {
    if (!selectionControlled) setInternalSel(next);
    onSelect?.(next);
    if (next?.kind === "center") {
      onSelectCenter?.(next.center);
    } else if (activeCenterKey) {
      onSelectCenter?.(null);
    }
  };
  emitSelectionRef.current = emitSelection;

  const toggleSelection = (next: ChartSelection) => {
    void triggerHaptic("light");
    const same =
      activeSelection != null &&
      activeSelection.kind === next.kind &&
      JSON.stringify(activeSelection) === JSON.stringify(next);
    emitSelection(same ? null : next);
  };

  useEffect(() => {
    const prev = previousCenter.current;
    previousCenter.current = activeCenterKey;
    if (prev && !activeCenterKey) centerPathRefs.current[prev]?.focus();
  }, [activeCenterKey]);

  useEffect(() => {
    if (!activeSelection) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      emitSelectionRef.current(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSelection]);

  const setActiveMapLayer = (nextLayer: ChartMapLayer) => {
    void triggerHaptic("light");
    if (!layerControlled) setInternalLayer(nextLayer);
    onMapLayerChange?.(nextLayer);
    const nextSky = nextLayer === "sky";
    if (!skyControlled) setSkyOn(nextSky);
    if (!onMapLayerChange) onTodaySkyOnChange?.(nextSky);
  };

  const personalitySet = useMemo(() => new Set(nums(personalityGates)), [personalityGates]);
  const designSet = useMemo(() => new Set(nums(designGates)), [designGates]);
  const activated = useMemo(() => {
    const set = new Set(nums(activatedGates));
    personalitySet.forEach((g) => set.add(g));
    designSet.forEach((g) => set.add(g));
    return set;
  }, [activatedGates, personalitySet, designSet]);

  const defined = useMemo(() => new Set(definedCenters.map(normCenter)), [definedCenters]);
  const areas = useMemo(() => definitionAreas(definedCenters, channels), [definedCenters, channels]);
  const joins = useMemo(
    () => joiningGates(definedCenters, channels, Array.from(activated)),
    [definedCenters, channels, activated],
  );
  const joinSet = useMemo(() => new Set(joins.map((j) => j.gate)), [joins]);
  const joinKeySet = useMemo(() => new Set(joins.map((j) => channelKey(j.from, j.to))), [joins]);
  const activeChannelList = useMemo(
    () => normalizeActiveChannels(channels, CHANNEL_NAMES),
    [channels],
  );

  const nameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const ch of activeChannelList) map.set(ch.key, ch.name);
    return map;
  }, [activeChannelList]);

  const hangingName = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of hangingGates) {
      if (h.held && h.missing) map.set(channelKey(Number(h.held), Number(h.missing)), h.channel || "");
    }
    return map;
  }, [hangingGates]);

  const hl = useMemo(
    () =>
      computeBodygraphHighlight({
        selection: activeSelection,
        activated,
        activeChannels: activeChannelList,
        hangingGates,
        personality,
        design,
      }),
    [activeSelection, activated, activeChannelList, hangingGates, personality, design],
  );

  const skyStatus = todaySkyStatus ?? "ready";
  const sky =
    skyVisible && skyStatus === "ready"
      ? skyMarks(todaySky)
      : { transitGates: [], bridges: [] };
  const skyGateSet = useMemo(() => new Set(sky.transitGates), [sky.transitGates]);
  const skyBridgeMap = useMemo(() => {
    const m = new Map<string, { key: string; a: number; b: number; name: string }>();
    for (const br of sky.bridges) m.set(br.key, br);
    return m;
  }, [sky.bridges]);

  function ownerOf(gates: number[]): "both" | "p" | "d" {
    const p = gates.some((g) => personalitySet.has(g));
    const d = gates.some((g) => designSet.has(g));
    if (p && d) return "both";
    if (d && !p) return "d";
    return "p";
  }

  const name = (ownerName || "").trim();
  const hasAnyArrows = Boolean(
    variableArrows &&
      (variableArrows.digestion ||
        variableArrows.environment ||
        variableArrows.perspective ||
        variableArrows.motivation),
  );

  const relActive = Boolean(!activeSelection && relationalHighlight?.active);
  const skyBadgeCount =
    liveSkyBridgeCount !== undefined
      ? liveSkyBridgeCount
      : skyStatus === "ready"
        ? skyMarks(todaySky).bridges.length
        : 0;

  // Build dynamic 1-line lens banner copy
  let bannerText = t("chart.p1.bannerBasics");
  let bannerAction: ReactNode = null;
  let bannerSky = false;
  let bannerBridge = false;

  if (activeSelection) {
    let focusLabel = "";
    if (activeSelection.kind === "center") focusLabel = displayCenter(activeSelection.center);
    else if (activeSelection.kind === "channel") focusLabel = `${activeSelection.key} ${localizedChannelTitle(activeSelection.key, nameByKey.get(activeSelection.key) || "", locale)}`;
    else if (activeSelection.kind === "gate") focusLabel = `Gate ${activeSelection.gate}`;
    else if (activeSelection.kind === "planet") {
      const sideTxt = activeSelection.side === "design" ? "Design" : "Personality";
      const pm = PLANET_META[activeSelection.planet];
      focusLabel = `${sideTxt} ${pm ? pm.name[locale] : activeSelection.planet.replace("_", " ")}`;
    } else if (activeSelection.kind === "variable") {
      focusLabel = variableTitleShort(activeSelection.variable, locale);
    } else {
      focusLabel =
        activeSelection.signal === "strategy"
          ? t("chart.people.strategy")
          : activeSelection.signal === "authority"
            ? t("chart.people.authority")
            : t("chart.p1.signalLabel");
    }
    bannerText = `${t("chart.p1.focusedPrefix")} ${focusLabel}`;
    bannerAction = (
      <button
        type="button"
        className="chart-p1-banner-link"
        onClick={() => emitSelection(null)}
      >
        {t("chart.p1.clearFocus")}
      </button>
    );
  } else if (relActive) {
    bannerBridge = true;
    bannerText = t("chart.p1.bannerRelationalMap", { name: name || t("chart.people.personFallback") });
    if (relationalHighlight?.onClear) {
      bannerAction = (
        <button
          type="button"
          className="chart-p1-banner-link"
          onClick={relationalHighlight.onClear}
        >
          {t("chart.p1.clearFocus")}
        </button>
      );
    }
  } else if (lens === "openness") {
    bannerText =
      syncedTab === "centers"
        ? t("chart.p1.bannerSyncedOpen", { n: Math.max(0, 9 - defined.size) })
        : t("chart.p1.bannerOpen", { n: Math.max(0, 9 - defined.size) });
  } else if (lens === "defined") {
    bannerText = t("chart.p1.bannerSyncedDefined", { n: defined.size });
  } else if (lens === "channels") {
    bannerText =
      syncedTab === "channels"
        ? joins.length
          ? t("chart.p1.bannerSyncedChannelsSplit", { n: activeChannelList.length, joins: joins.length })
          : t("chart.p1.bannerSyncedChannels", { n: activeChannelList.length })
        : joins.length
          ? t("chart.p1.bannerChannelsSplit", { n: activeChannelList.length, joins: joins.length })
          : t("chart.p1.bannerChannels", { n: activeChannelList.length });
  } else if (lens === "advanced") {
    bannerText = t("chart.p1.bannerSyncedAdvanced");
  } else if (lens === "sky" || skyVisible) {
    bannerSky = true;
    if (skyStatus === "loading") bannerText = skyCopy.loading;
    else if (skyStatus === "unavailable") bannerText = skyCopy.needsSaved;
    else if (skyStatus === "error") bannerText = skyCopy.error;
    else if (sky.bridges.length === 1) bannerText = t("chart.p1.bannerSkyBridgedOne");
    else if (sky.bridges.length > 1) bannerText = t("chart.p1.bannerSkyBridged", { n: sky.bridges.length });
    else if (sky.transitGates.length === 1) bannerText = t("chart.p1.bannerSkyActiveOne");
    else if (sky.transitGates.length > 1) bannerText = t("chart.p1.bannerSkyActive", { n: sky.transitGates.length });
    else bannerText = t("chart.p1.bannerSkyQuiet");
    bannerAction = (
      <Link href="/transits" className="chart-p1-banner-link">
        {t("chart.p1.todayLink")} ↗
      </Link>
    );
  } else if (lens === "arrows") {
    bannerText = t("chart.p1.bannerArrows");
  } else if (syncedTab === "centers") {
    bannerText = t("chart.p1.bannerSyncedCenters", {
      def: defined.size,
      open: Math.max(0, 9 - defined.size),
    });
  }

  // Build SVG channel layers
  const hairNodes: ReactNode[] = [];
  const hangingNodes: ReactNode[] = [];
  const joinNodes: ReactNode[] = [];
  const bridgeNodes: ReactNode[] = [];
  const skyNodes: ReactNode[] = [];
  const chBadgeNodes: ReactNode[] = [];
  const gradDefs: ReactNode[] = [];
  let gradIdx = 0;
  const usedBadgeSpots: Array<[number, number]> = [];

  for (const [a, b] of CHANNELS) {
    const key = channelKey(a, b);
    const curve = CURVE_BY_KEY[key];
    if (!curve) continue;
    const onA = activated.has(a);
    const onB = activated.has(b);
    const isRelCh = relActive && Boolean(relationalHighlight?.channels.has(key));
    const isHl = hl.channels.has(key) || isRelCh;
    const dimOther = (hl.hasFocus || relActive) && !isHl;
    const chName = localizedChannelTitle(key, nameByKey.get(key) || hangingName.get(key) || "", locale);

    if (!(onA && onB)) {
      hairNodes.push(
        <path
          key={`hair-${key}`}
          d={curve.d}
          stroke={isRelCh ? "var(--v9-growth)" : "var(--v9-hair)"}
          strokeOpacity={isRelCh ? 0.9 : lens === "openness" ? 0.16 : "var(--v9-hair-op)"}
          strokeWidth={isRelCh ? 2.6 : HAIRLINE_WEIGHT}
          strokeDasharray={isRelCh ? "5 3.5" : undefined}
        />,
      );
    }

    if (onA && onB) {
      const own = ownerOf([a, b]);
      const chOp = lens === "openness" ? 0.25 : dimOther ? 0.24 : 1;
      const boost = lens === "channels" ? 1.0 : isHl ? 1.3 : 0;
      const filterUrl = `url(#${uid}glow-${own === "p" ? "p" : "d"})`;
      const selectCh = () => toggleSelection({ kind: "channel", key, a, b });

      bridgeNodes.push(
        <g
          key={`br-${key}`}
          opacity={chOp}
          filter={filterUrl}
          className="chart-v9-channel-hit"
          onClick={selectCh}
        >
          {own === "both" ? (
            <>
              <path
                className="chart-v9-bridge chart-v9-bridge-both"
                d={curve.d}
                stroke="var(--v9-clay)"
                strokeWidth={9.1 + boost}
              />
              <path
                d={curve.d}
                stroke="var(--v9-ink)"
                strokeWidth={3.1 + boost * 0.4}
              />
            </>
          ) : (
            <path
              className={own === "d" ? "chart-v9-bridge chart-v9-bridge-d" : "chart-v9-bridge chart-v9-bridge-p"}
              d={curve.d}
              stroke={own === "d" ? "var(--v9-clay)" : "var(--v9-ink)"}
              strokeWidth={7.6 + boost}
            />
          )}
          <path
            className="chart-v9-flow-filament"
            d={curve.d}
            stroke="var(--v9-pulse)"
            strokeWidth={1.3}
            strokeOpacity={lens === "channels" || isHl ? 0.78 : 0.38}
          />
          <path d={curve.d} stroke="transparent" strokeWidth={18} />
          <title>{`${a}-${b} ${chName}`}</title>
        </g>,
      );

      if (lens === "channels") {
        let [mx, my] = curveMidpoint(curve.samples);
        const [ox, oy] = channelBadgeOffset(key);
        mx += ox;
        my += oy;
        for (const [sx, sy] of usedBadgeSpots) {
          if (Math.hypot(mx - sx, my - sy) < 24) my += 22;
        }
        usedBadgeSpots.push([mx, my]);
        const labelTxt = `${key} ${chName}`;
        const pillW = Math.max(76, labelTxt.length * 5.6 + 14);
        const clampedX = Math.max(46, Math.min(374, mx));
        chBadgeNodes.push(
          <g
            key={`pill-${key}`}
            className="chart-v9-ch-pill"
            opacity={dimOther ? 0.35 : 1}
            onClick={selectCh}
          >
            <rect
              x={clampedX - pillW / 2}
              y={my - 9.5}
              width={pillW}
              height={19}
              rx={9.5}
              fill="var(--v9-pill-bg)"
              stroke={own === "d" ? "var(--v9-clay)" : "var(--v9-pill-border)"}
              strokeWidth={1}
              filter={`url(#${uid}cs)`}
            />
            <text
              x={clampedX}
              y={my + 0.4}
              fontSize={8.5}
              fontWeight={650}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--v9-fg)"
            >
              {labelTxt}
            </text>
          </g>,
        );
      }
    } else if (onA || onB) {
      const held = onA ? a : b;
      const missing = onA ? b : a;
      const [first, second] = splitRoute(curve.samples);
      const half = onA ? first : [...second].reverse();
      const dStr = pointsPath(half);
      const own = ownerOf([held]);
      const start = half[0];
      const end = half[half.length - 1];
      const hOp = lens === "openness" ? 0.24 : dimOther ? 0.24 : isHl ? 1 : 0.92;

      const makeFade = (color: string, width: number, suffix: string) => {
        const id = `${uid}hf${gradIdx++}${suffix}`;
        gradDefs.push(
          <linearGradient
            key={id}
            id={id}
            gradientUnits="userSpaceOnUse"
            x1={start[0]}
            y1={start[1]}
            x2={end[0]}
            y2={end[1]}
          >
            <stop offset="0" stopColor={color} />
            <stop offset="0.62" stopColor={color} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>,
        );
        return <path key={`${id}-p`} d={dStr} stroke={`url(#${id})`} strokeWidth={width} />;
      };

      hangingNodes.push(
        <g
          key={`hang-${key}`}
          opacity={hOp}
          className="chart-v9-channel-hit"
          onClick={() => toggleSelection({ kind: "gate", gate: held })}
        >
          {own === "both" ? (
            <>
              {makeFade("var(--v9-clay)", isHl ? 7.6 : 6.6, "c")}
              {makeFade("var(--v9-ink)", 2.3, "k")}
            </>
          ) : (
            makeFade(own === "d" ? "var(--v9-clay)" : "var(--v9-ink)", isHl ? 6.2 : 5.0, "h")
          )}
          <path d={dStr} stroke="transparent" strokeWidth={14} />
          <title>{t("chart.bodygraph.hangingTitle", { held, missing })}</title>
        </g>,
      );

      if (joinSet.has(missing) && joinKeySet.has(key)) {
        const jBoost = lens === "channels" || isHl;
        joinNodes.push(
          <path
            key={`join-${key}`}
            className={jBoost ? "chart-v9-join-pulse" : undefined}
            d={curve.d}
            stroke="var(--v9-growth)"
            strokeWidth={jBoost ? 2.3 : 1.5}
            strokeDasharray="4.5 4"
            strokeOpacity={lens === "openness" ? 0.2 : jBoost ? 0.95 : 0.65}
            pointerEvents="none"
          />,
        );
      }
    }

    const skyBridge = skyBridgeMap.get(key);
    if (skyBridge) {
      skyNodes.push(
        <g key={`sky-${key}`} pointerEvents="none">
          <path
            data-testid={`chart-today-sky-bridge-${key}-halo`}
            d={curve.d}
            stroke="var(--v9-sky-halo)"
            strokeWidth={7.8}
            strokeDasharray="6.5 3.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            className="chart-v9-sky-channel"
            data-testid={`chart-today-sky-bridge-${key}`}
            d={curve.d}
            stroke="var(--v9-sky)"
            strokeWidth={3.6}
            strokeDasharray="6.5 3.5"
            strokeLinecap="round"
            fill="none"
            filter={`url(#${uid}glow-sky)`}
          >
            <title>{skyCopy.skyBridgeTitle(skyBridge)}</title>
          </path>
        </g>,
      );
    }
  }

  // Ambient aura blooms behind defined centers
  const auraNodes: ReactNode[] = [];
  for (const key of Object.keys(CENTER_SHAPES)) {
    if (!defined.has(key)) continue;
    const fam = centerFamily(key);
    const [cx, cy] = centerCentroid(key);
    const rad = key === "Sacral" || key === "Throat" || key === "Root" ? 112 : 96;
    const gid = `${uid}aura-${key}`;
    const op = lens === "openness" ? 0.04 : lens === "channels" ? 0.1 : 0.17;
    gradDefs.push(
      <radialGradient key={gid} id={gid} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={`var(--v9-${fam}-aura)`} stopOpacity={op} />
        <stop offset="100%" stopColor={`var(--v9-${fam}-aura)`} stopOpacity={0} />
      </radialGradient>,
    );
    auraNodes.push(
      <circle
        key={`aura-c-${key}`}
        cx={cx}
        cy={cy}
        r={rad}
        fill={`url(#${gid})`}
        pointerEvents="none"
      />,
    );
  }

  // Interactive 13-planet columns (Design left clay, Personality right ivory/ink)
  const renderPlanetLane = (rows: Activation[], side: "design" | "personality") => {
    const byPlanet = new Map<string, Activation>();
    for (const row of rows) {
      const planet = String(row.planet || "");
      if (planet) byPlanet.set(planet, row);
    }
    const isLeft = side === "design";
    const xBase = isLeft ? -58 : 394;
    const colW = 84;
    const headText = isLeft ? "DESIGN" : "PERSONALITY";
    const accent = isLeft ? "var(--v9-clay)" : "var(--v9-fg)";
    const nodes: ReactNode[] = [
      <text
        key={`${side}-h`}
        x={isLeft ? xBase + 8 : xBase + colW - 8}
        y={14}
        fontSize={8.0}
        fontWeight={700}
        letterSpacing={1.6}
        fill={accent}
        textAnchor={isLeft ? "start" : "end"}
      >
        {headText}
      </text>,
      <line
        key={`${side}-r`}
        x1={isLeft ? xBase + 8 : xBase + colW - 36}
        x2={isLeft ? xBase + 36 : xBase + colW - 8}
        y1={21}
        y2={21}
        stroke={accent}
        strokeOpacity={0.55}
        strokeWidth={1}
      />,
    ];

    let y = 38;
    HD_PLANET_ORDER.forEach((planet, idx) => {
      if (idx === 4) {
        nodes.push(
          <line
            key={`${side}-sep`}
            x1={xBase + 8}
            x2={xBase + colW - 8}
            y1={y - 10}
            y2={y - 10}
            stroke="var(--v9-hair)"
            strokeOpacity={0.45}
            strokeWidth={0.8}
          />,
        );
        y += 7;
      }
      const row = byPlanet.get(planet);
      const parts = row ? gateLine(row) : null;
      if (!parts) {
        y += 19.6;
        return;
      }
      const isBig4 = idx < 4;
      const isActive = hl.planets.has(`${side}:${planet}`) || (lens === "advanced" && !hl.hasFocus && isBig4);
      const glyph = PLANET_GLYPH[planet] || "";
      const rowTextColor = isActive ? (isLeft ? "var(--v9-clay)" : "var(--v9-fg)") : "var(--v9-fg)";
      const pm = PLANET_META[planet];
      const pTitle = `${isLeft ? "Design" : "Personality"} ${pm ? pm.name[locale] : planet}: ${parts.gate}.${parts.line}`;

      nodes.push(
        <g
          key={`${side}-${planet}`}
          className={`chart-v9-planet-row ${isActive ? (isLeft ? "is-active-d" : "is-active-p") : ""}`}
          role="button"
          tabIndex={0}
          aria-label={pTitle}
          data-testid={`chart-planet-${side}-${planet}`}
          onClick={() => toggleSelection({ kind: "planet", side, planet })}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            toggleSelection({ kind: "planet", side, planet });
          }}
        >
          <rect
            className="planet-bg"
            x={xBase + 2}
            y={y - 9.5}
            width={colW - 4}
            height={18.8}
            rx={6}
          />
          {isActive ? (
            <rect
              x={xBase + 2}
              y={y - 9.5}
              width={colW - 4}
              height={18.8}
              rx={6}
              fill="none"
              stroke={isLeft ? "var(--v9-clay)" : "var(--v9-sage-stroke)"}
              strokeWidth={0.95}
              strokeOpacity={0.72}
            />
          ) : null}
          {isLeft ? (
            <>
              <text
                x={xBase + 16}
                y={y}
                fontSize={isBig4 ? 13.0 : 12.0}
                fill={accent}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={GLYPH_FONT}
              >
                {glyph}
              </text>
              <text
                x={xBase + 31}
                y={y}
                fontSize={isBig4 ? 12.6 : 11.7}
                fill={rowTextColor}
                dominantBaseline="central"
              >
                <tspan fontWeight={isBig4 || isActive ? 700 : 600}>{parts.gate}</tspan>
                <tspan fill="var(--v9-fg2)" fontWeight={400}>
                  .{parts.line}
                </tspan>
              </text>
            </>
          ) : (
            <>
              <text
                x={xBase + colW - 31}
                y={y}
                fontSize={isBig4 ? 12.6 : 11.7}
                fill={rowTextColor}
                textAnchor="end"
                dominantBaseline="central"
              >
                <tspan fontWeight={isBig4 || isActive ? 700 : 600}>{parts.gate}</tspan>
                <tspan fill="var(--v9-fg2)" fontWeight={400}>
                  .{parts.line}
                </tspan>
              </text>
              <text
                x={xBase + colW - 15}
                y={y}
                fontSize={isBig4 ? 13.0 : 12.0}
                fill={accent}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={GLYPH_FONT}
              >
                {glyph}
              </text>
            </>
          )}
          <title>{pTitle}</title>
        </g>,
      );
      y += 19.6;
    });
    return nodes;
  };

  // Variable arrow badges positioned cleanly beside the Head/Ajna (Arrows lens)
  const arrowSlots: Array<{ id: VariableKey; x: number; y: number; side: "design" | "personality" }> = [
    { id: "digestion", x: 70, y: 58, side: "design" },
    { id: "environment", x: 70, y: 106, side: "design" },
    { id: "perspective", x: 350, y: 58, side: "personality" },
    { id: "motivation", x: 350, y: 106, side: "personality" },
  ];

  const sigInfo = typeSignatureInfo(typeName, locale);

  return (
    <div className={className}>
      {/* Compact Identity Header above BodyGraph card */}
      <div className="chart-p1-id-header">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="chart-v9-title display-serif">
            <span className="chart-v9-title-type">{typeName}</span>
            {profile ? <span className="chart-v9-title-profile">{profile}</span> : null}
          </h2>
          <div className="flex items-center gap-2 text-xs text-fg-secondary">
            {name && soulHref && !relationalBridgeSlot ? (
              <Link
                href={soulHref}
                onClick={onOpenSoul}
                data-testid="chart-open-in-soul"
                className="inline-flex items-center rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink transition hover:opacity-90"
              >
                {t("chart.p1.openInSoul")} ↗
              </Link>
            ) : authority || definition ? (
              <span>
                {[authorityShortLabel(authority), definitionShortLabel(definition, locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            ) : null}
            {headerAction ? <div>{headerAction}</div> : null}
          </div>
        </div>
        {crossLabel ? (
          <p
            data-testid="chart-header-cross"
            className="mt-0.5 break-words text-xs font-normal leading-snug text-fg-muted"
          >
            {crossLabel}
            {name && soulHref && !relationalBridgeSlot && (authority || definition)
              ? ` · ${[authorityShortLabel(authority), definitionShortLabel(definition, locale)].filter(Boolean).join(" · ")}`
              : ""}
          </p>
        ) : null}
      </div>

      {/* Flagship Field Notes BodyGraph Card */}
      <section
        className="chart-v9"
        data-testid="chart-bodygraph-v9"
        data-today-sky={skyVisible ? "on" : "off"}
        data-today-sky-default={TODAY_SKY_DEFAULT_ON ? "on" : "off"}
      >
        <div className="chart-v9-inner">
          {/* 3-Layer Map Bar (Chart | Sky +N | Variables) + Aa labels + ? key */}
          <div className="chart-r2-layer-row" data-testid="chart-map-layers">
            <div
              className={`chart-r2-layer-seg ${hasAnyArrows ? "" : "is-two"}`}
              role="tablist"
              aria-label={t("chart.people.chartSections")}
            >
              <button
                type="button"
                role="tab"
                data-testid="chart-layer-chart"
                aria-selected={activeMapLayer === "chart"}
                className={`chart-r2-layer-btn ${activeMapLayer === "chart" ? "is-active" : ""}`}
                onClick={() => setActiveMapLayer("chart")}
              >
                {t("chart.p1.layerChart")}
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={skyVisible}
                data-testid="chart-today-sky-toggle"
                className={`chart-r2-layer-btn is-sky ${skyVisible || activeMapLayer === "sky" ? "is-active" : ""}`}
                onClick={() => setActiveMapLayer(activeMapLayer === "sky" ? "chart" : "sky")}
              >
                <span>{t("chart.p1.layerSky")}</span>
                {skyBadgeCount > 0 ? (
                  <span className="chart-r2-sky-badge">+{skyBadgeCount}</span>
                ) : null}
              </button>
              {hasAnyArrows ? (
                <button
                  type="button"
                  role="tab"
                  data-testid="chart-layer-variables"
                  aria-selected={activeMapLayer === "variables"}
                  className={`chart-r2-layer-btn ${activeMapLayer === "variables" ? "is-active" : ""}`}
                  onClick={() => setActiveMapLayer("variables")}
                >
                  {t("chart.p1.layerVariables")}
                </button>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                data-testid="chart-toggle-center-labels"
                aria-pressed={showLabels}
                aria-label={t("chart.p1.toggleLabelsAria")}
                onClick={() => setShowLabels((v) => !v)}
                className={`chart-p1-util-chip ${showLabels ? "is-on" : ""}`}
              >
                Aa
              </button>
              {onOpenVisualKey ? (
                <button
                  type="button"
                  data-testid="chart-open-visual-key"
                  aria-label={t("chart.p1.visualKeyTitle")}
                  onClick={onOpenVisualKey}
                  className="chart-p1-util-chip"
                >
                  ?
                </button>
              ) : null}
            </div>
          </div>

          {/* 1-line dynamic lens context strip */}
          <div
            className={`chart-p1-banner ${bannerSky ? "is-sky" : bannerBridge ? "is-bridge" : ""}`}
            data-testid="chart-lens-banner"
          >
            <span className="min-w-0 flex-1 leading-snug">{bannerText}</span>
            {bannerAction}
          </div>

          {/* BodyGraph SVG */}
          <div className="chart-v9-figure">
            <svg
              viewBox={UPGRADED_VIEWBOX}
              className="chart-v9-svg"
              role="img"
              aria-label={t("chart.v9.aria")}
              fontFamily="inherit"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              <title>{t("chart.v9.aria")}</title>
              <defs>
                <linearGradient id={`${uid}silf`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="var(--v9-sil-fill)" stopOpacity="var(--v9-sil-top)" />
                  <stop offset="0.82" stopColor="var(--v9-sil-fill)" stopOpacity="var(--v9-sil-mid)" />
                  <stop offset="1" stopColor="var(--v9-sil-fill)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${uid}sill`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="var(--v9-sil-line)" stopOpacity="var(--v9-sil-line-op)" />
                  <stop offset="0.95" stopColor="var(--v9-sil-line)" stopOpacity="var(--v9-sil-line-op)" />
                  <stop offset="1" stopColor="var(--v9-sil-line)" stopOpacity="0" />
                </linearGradient>
                {(["sage", "clay", "sand"] as const).map((fam) => (
                  <linearGradient key={fam} id={`${uid}${fam}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={`var(--v9-${fam}-top)`} />
                    <stop offset="52%" stopColor={`var(--v9-${fam}-mid)`} />
                    <stop offset="100%" stopColor={`var(--v9-${fam}-bot)`} />
                  </linearGradient>
                ))}
                <linearGradient id={`${uid}open`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--v9-open-top)" />
                  <stop offset="100%" stopColor="var(--v9-open-fill)" />
                </linearGradient>
                <filter id={`${uid}sh`} x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="2.5" stdDeviation="3.4" floodColor="var(--v9-shadow)" floodOpacity="var(--v9-shadow-op)" />
                </filter>
                <filter id={`${uid}cs`} x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="1" stdDeviation="1.1" floodColor="#000" floodOpacity="var(--v9-chip-shadow-op)" />
                </filter>
                <filter id={`${uid}glow-d`} x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="var(--v9-clay)" floodOpacity="0.38" />
                </filter>
                <filter id={`${uid}glow-p`} x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="var(--v9-ink)" floodOpacity="0.28" />
                </filter>
                <filter id={`${uid}glow-sky`} x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2.8" floodColor="var(--v9-sky-glow)" floodOpacity="0.55" />
                </filter>
                {gradDefs}
              </defs>

              {/* Meridian spine and concentric calibration arcs */}
              <g pointerEvents="none" opacity={lens === "channels" ? 0.42 : 0.68}>
                <line
                  x1={210}
                  y1={8}
                  x2={210}
                  y2={762}
                  stroke="var(--v9-sil-line)"
                  strokeOpacity={0.09}
                  strokeWidth={0.9}
                  strokeDasharray="2 7"
                />
                <circle cx={210} cy={394} r={142} fill="none" stroke="var(--v9-sil-line)" strokeOpacity={0.075} strokeWidth={0.8} strokeDasharray="2 6" />
                <circle cx={210} cy={394} r={224} fill="none" stroke="var(--v9-sil-line)" strokeOpacity={0.055} strokeWidth={0.8} strokeDasharray="3 8" />
                <circle cx={210} cy={394} r={306} fill="none" stroke="var(--v9-sil-line)" strokeOpacity={0.04} strokeWidth={0.7} />
              </g>

              {auraNodes}

              {/* Anatomical silhouette with soft outer halo */}
              <path
                d={SILHOUETTE_D}
                fill="none"
                stroke="var(--v9-sil-halo)"
                strokeOpacity={0.08}
                strokeWidth={5.5}
                strokeLinejoin="round"
                pointerEvents="none"
              />
              <path
                d={SILHOUETTE_D}
                fill={`url(#${uid}silf)`}
                stroke={`url(#${uid}sill)`}
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                pointerEvents="none"
              />

              {/* Channels, hanging fades, split bridges, and sky bridges */}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {hairNodes}
                {hangingNodes}
                {joinNodes}
                {bridgeNodes}
                {skyNodes}
              </g>

              {/* 9 Luminous Centers */}
              <g>
                {Object.entries(CENTER_SHAPES).map(([key, pts]) => {
                  const isDef = defined.has(key);
                  const fam = isDef ? centerFamily(key) : "open";
                  const d = roundedPolyPath(pts, 13);
                  const innerD = roundedPolyPath(insetPoly(pts, 0.8), 9);
                  const isSelCenter = hl.centers.has(key);
                  const labelSpec = CENTER_LABEL_LAYOUT[key as CenterKey];
                  const ariaLabel = isDef
                    ? t("chart.bodygraph.definedCenter", { center: displayCenter(key) })
                    : t("chart.bodygraph.openCenter", { center: displayCenter(key) });

                  let cOp = 1;
                  if (lens === "openness") cOp = isDef ? 0.3 : 1;
                  else if (lens === "defined") cOp = isDef ? 1 : 0.36;
                  else if (lens === "channels") cOp = isDef ? 0.72 : 0.48;
                  if (hl.hasFocus && !isSelCenter) cOp *= 0.62;

                  const labelFill = isDef
                    ? `var(--v9-${fam}-label)`
                    : lens === "openness"
                      ? "var(--v9-open-glow)"
                      : "var(--v9-open-label)";
                  const lo = isDef ? 0.84 : lens === "openness" ? 0.94 : 0.74;

                  return (
                    <g key={key} className="chart-v9-center-group" opacity={cOp}>
                      {lens === "openness" && !isDef ? (
                        <path
                          d={d}
                          fill="none"
                          stroke="var(--v9-open-glow)"
                          strokeWidth={5.5}
                          strokeOpacity={0.22}
                          pointerEvents="none"
                        />
                      ) : null}
                      <path
                        className="chart-v9-center"
                        d={d}
                        fill={`url(#${uid}${fam})`}
                        stroke={
                          isDef
                            ? `var(--v9-${fam}-stroke)`
                            : lens === "openness"
                              ? "var(--v9-open-glow)"
                              : "var(--v9-open-stroke)"
                        }
                        strokeWidth={isDef ? 1.25 : lens === "openness" ? 1.7 : 1.05}
                        filter={isDef ? `url(#${uid}sh)` : undefined}
                        tabIndex={0}
                        role="button"
                        aria-label={ariaLabel}
                        aria-pressed={activeCenterKey === key}
                        ref={(node) => {
                          centerPathRefs.current[key] = node;
                        }}
                        onClick={() => toggleSelection({ kind: "center", center: key as CenterKey })}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          toggleSelection({ kind: "center", center: key as CenterKey });
                        }}
                      >
                        <title>{ariaLabel}</title>
                      </path>
                      <path
                        className="chart-v9-center-focus"
                        d={d}
                        fill="none"
                        stroke="var(--focus)"
                        strokeWidth={2.2}
                        pointerEvents="none"
                        aria-hidden="true"
                      />
                      {isDef ? (
                        <path
                          className="chart-v9-highlight"
                          d={d}
                          fill="none"
                          strokeWidth={0.9}
                          transform="translate(0,0.8)"
                          pointerEvents="none"
                        />
                      ) : (
                        <path
                          d={innerD}
                          fill="none"
                          stroke={lens === "openness" ? "var(--v9-open-glow)" : "var(--v9-open-inner)"}
                          strokeWidth={0.85}
                          strokeDasharray="2.4 2.8"
                          pointerEvents="none"
                        />
                      )}
                      {isSelCenter ? (
                        <path
                          d={d}
                          fill="none"
                          stroke="var(--v9-sage-stroke)"
                          strokeWidth={2.4}
                          pointerEvents="none"
                        />
                      ) : null}
                      {showLabels && labelSpec ? (
                        labelSpec.sub ? (
                          <>
                            <text
                              x={labelSpec.pos[0]}
                              y={labelSpec.pos[1]}
                              fontSize={labelSpec.size}
                              fontWeight={700}
                              letterSpacing={key === "G" ? 0.2 : 0.6}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill={labelFill}
                              opacity={lo}
                              pointerEvents="none"
                            >
                              {labelSpec.short}
                            </text>
                            <text
                              x={labelSpec.pos[0]}
                              y={labelSpec.pos[1] + (key === "G" ? 10 : 8.5)}
                              fontSize={4.9}
                              fontWeight={650}
                              letterSpacing={0.55}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill={labelFill}
                              opacity={lo * 0.85}
                              pointerEvents="none"
                            >
                              {labelSpec.sub}
                            </text>
                          </>
                        ) : (
                          <text
                            x={labelSpec.pos[0]}
                            y={labelSpec.pos[1]}
                            fontSize={labelSpec.size}
                            fontWeight={700}
                            letterSpacing={labelSpec.short.length <= 4 ? 0.65 : 0.55}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={labelFill}
                            opacity={lo}
                            pointerEvents="none"
                          >
                            {labelSpec.short}
                          </text>
                        )
                      ) : null}
                    </g>
                  );
                })}
              </g>

              {/* Tappable Gate Chips */}
              <g textAnchor="middle" fontWeight={700}>
                {Object.entries(GATES).map(([id, [x, y]]) => {
                  const gate = Number(id);
                  const p = personalitySet.has(gate);
                  const d = designSet.has(gate);
                  const isActive = p || d || activated.has(gate);
                  const isJoin = joinSet.has(gate);
                  const isSky = skyGateSet.has(gate);
                  const isRelGate = relActive && Boolean(relationalHighlight?.gates.has(gate));
                  const isHl = hl.gates.has(gate) || isRelGate;
                  if (!isActive && !isJoin && !isSky) return null;

                  const gOp =
                    (hl.hasFocus || relActive) && !isHl && !isSky
                      ? 0.36
                      : lens === "openness" && !isSky && !isHl
                        ? 0.42
                        : 1;
                  const onGateClick = () => toggleSelection({ kind: "gate", gate });

                  if (!isActive && isJoin && !isSky) {
                    const jBoost = lens === "channels" || isHl;
                    return (
                      <g
                        key={gate}
                        className={`chart-v9-gate-group ${jBoost ? "chart-v9-join-pulse" : ""}`}
                        opacity={gOp}
                        onClick={onGateClick}
                      >
                        {jBoost ? (
                          <circle
                            cx={x}
                            cy={y}
                            r={12.8}
                            fill="none"
                            stroke="var(--v9-growth)"
                            strokeWidth={1.2}
                            strokeOpacity={0.48}
                          />
                        ) : null}
                        <circle
                          cx={x}
                          cy={y}
                          r={8.8}
                          fill="var(--v9-bg)"
                          stroke="var(--v9-growth)"
                          strokeWidth={jBoost ? 1.85 : 1.4}
                          strokeDasharray="2.6 2.1"
                        />
                        <text x={x} y={y} fontSize={8.2} fill="var(--v9-growth)" dominantBaseline="central">
                          {gate}
                        </text>
                        <title>{`Joining gate ${gate}`}</title>
                      </g>
                    );
                  }

                  if (!isActive && isSky) {
                    return (
                      <g
                        key={gate}
                        data-testid={`chart-today-sky-gate-${gate}`}
                        className="chart-v9-gate-group"
                        onClick={onGateClick}
                      >
                        <circle cx={x} cy={y} r={12.8} fill="var(--v9-sky-glow)" fillOpacity={0.24} />
                        <circle
                          cx={x}
                          cy={y}
                          r={9.2}
                          fill="var(--v9-sky-halo)"
                          stroke="var(--v9-sky)"
                          strokeWidth={2.1}
                        />
                        <text x={x} y={y} fontSize={8.6} fill="var(--v9-sky)" dominantBaseline="central">
                          {gate}
                        </text>
                        <title>{skyCopy.skyGateTitle(gate)}</title>
                      </g>
                    );
                  }

                  const title = `Gate ${gate} (${crossGateMeaning(gate).shortName})`;
                  return (
                    <g
                      key={gate}
                      className="chart-v9-gate-group"
                      opacity={gOp}
                      filter={`url(#${uid}cs)`}
                      onClick={onGateClick}
                    >
                      {isHl ? (
                        <circle
                          cx={x}
                          cy={y}
                          r={13.8}
                          fill="none"
                          stroke={d && !p ? "var(--v9-clay)" : "var(--v9-sage-stroke)"}
                          strokeWidth={2.2}
                          strokeOpacity={0.92}
                        />
                      ) : null}
                      {isSky ? (
                        <circle
                          data-testid={`chart-today-sky-gate-${gate}`}
                          cx={x}
                          cy={y}
                          r={12.4}
                          fill="none"
                          stroke="var(--v9-sky)"
                          strokeWidth={2.0}
                        />
                      ) : null}
                      {p && d ? (
                        <>
                          <circle cx={x} cy={y} r={9.4} fill="var(--v9-clay-chip)" stroke="var(--v9-bg)" strokeWidth={1.3} />
                          <circle cx={x} cy={y} r={6.6} fill="var(--v9-ink)" />
                          <text x={x} y={y} fontSize={8.2} fill="var(--v9-ink-text)" dominantBaseline="central">
                            {gate}
                          </text>
                        </>
                      ) : (
                        <>
                          <circle
                            cx={x}
                            cy={y}
                            r={9.0}
                            fill={d && !p ? "var(--v9-clay-chip)" : "var(--v9-ink)"}
                            stroke="var(--v9-bg)"
                            strokeWidth={1.3}
                          />
                          <text
                            x={x}
                            y={y}
                            fontSize={8.6}
                            fill={d && !p ? "var(--v9-clay-text)" : "var(--v9-ink-text)"}
                            dominantBaseline="central"
                          >
                            {gate}
                          </text>
                        </>
                      )}
                      <title>{title}</title>
                    </g>
                  );
                })}
              </g>

              {/* Floating Channel Name Pills (Channels lens) */}
              <g>{chBadgeNodes}</g>

              {/* 4 Tappable Variable Arrow Badges (Arrows lens) */}
              {lens === "arrows" && variableArrows ? (
                <g data-testid="chart-variable-arrows">
                  {arrowSlots.map((slot) => {
                    const dir = variableArrows[slot.id];
                    if (!dir) return null;
                    const strokeCol = slot.side === "design" ? "var(--v9-clay)" : "var(--v9-fg)";
                    const isSel =
                      activeSelection?.kind === "variable" && activeSelection.variable === slot.id;
                    const arrowPath =
                      dir === "left"
                        ? `M${slot.x - 10},${slot.y - 5} L${slot.x - 20},${slot.y - 5} M${slot.x - 15},${slot.y - 9} L${slot.x - 20},${slot.y - 5} L${slot.x - 15},${slot.y - 1}`
                        : `M${slot.x - 20},${slot.y - 5} L${slot.x - 10},${slot.y - 5} M${slot.x - 15},${slot.y - 9} L${slot.x - 10},${slot.y - 5} L${slot.x - 15},${slot.y - 1}`;
                    return (
                      <g
                        key={slot.id}
                        data-testid={`chart-arrow-${slot.id}`}
                        className="chart-v9-var-badge"
                        role="button"
                        tabIndex={0}
                        aria-label={`${variableTitleShort(slot.id, locale)}, ${dir}`}
                        onClick={() => toggleSelection({ kind: "variable", variable: slot.id })}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" && e.key !== " ") return;
                          e.preventDefault();
                          toggleSelection({ kind: "variable", variable: slot.id });
                        }}
                      >
                        <rect
                          x={slot.x - 32}
                          y={slot.y - 18}
                          width={64}
                          height={31}
                          rx={9}
                          fill="var(--v9-pill-bg)"
                          stroke={strokeCol}
                          strokeWidth={isSel ? 1.8 : 1}
                          strokeOpacity={isSel ? 1 : 0.65}
                          filter={`url(#${uid}cs)`}
                        />
                        <path
                          d={arrowPath}
                          fill="none"
                          stroke={strokeCol}
                          strokeWidth={1.9}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <text
                          x={slot.x + 12}
                          y={slot.y - 5}
                          fontSize={8.2}
                          fontWeight={720}
                          letterSpacing={0.5}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={strokeCol}
                        >
                          {variableBadgeLabel(slot.id)}
                        </text>
                        <text
                          x={slot.x}
                          y={slot.y + 6.5}
                          fontSize={6.8}
                          fontWeight={550}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="var(--v9-fg2)"
                        >
                          {dir === "left" ? t("chart.p1.activeDir") : t("chart.p1.receptiveDir")}
                        </text>
                        <title>{`${variableTitleShort(slot.id, locale)}: ${dir}`}</title>
                      </g>
                    );
                  })}
                </g>
              ) : null}

              {/* Interactive 13-Planet Columns */}
              <g>{renderPlanetLane(design, "design")}</g>
              <g>{renderPlanetLane(personality, "personality")}</g>
            </svg>
          </div>

          {/* Swatch Footer */}
          <div className="chart-p1-bg-foot">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--v9-clay)" }} aria-hidden="true" />
                {t("chart.p1.swatchDesign")}
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-full border border-border" style={{ background: "var(--v9-ink)" }} aria-hidden="true" />
                {t("chart.p1.swatchPersonality")}
              </span>
              {joins.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 rounded-full border border-dashed" style={{ borderColor: "var(--v9-growth)" }} aria-hidden="true" />
                  {t("chart.p1.swatchBridge")}
                </span>
              ) : null}
              {skyVisible ? (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--v9-sky)" }} aria-hidden="true" />
                  {t("chart.p1.swatchTransit")}
                </span>
              ) : null}
            </div>
            {onOpenVisualKey ? (
              <button
                type="button"
                className="chart-p1-banner-link"
                onClick={onOpenVisualKey}
              >
                {t("chart.p1.visualKey")}
              </button>
            ) : null}
          </div>

          {afterSvg ? <div className="mt-3">{afterSvg}</div> : null}

          {areas.length >= 2 && onOpenJoiningGate && joins.length > 0 ? (
            <p className="chart-v9-note">
              <WouldJoinSentence gates={joins.map((j) => j.gate)} onOpen={onOpenJoiningGate} />
            </p>
          ) : areas.length >= 2 && joins.length === 0 ? (
            <p className="chart-v9-note">{t("chart.v9.splitNoJoin")}</p>
          ) : null}
        </div>
      </section>

      {relationalBridgeSlot ? <div className="mt-2.5">{relationalBridgeSlot}</div> : null}

      {/* Compact 3-pill strip directly below BodyGraph */}
      {showSignalStrip ? (
        <div className="chart-p1-signal-strip" data-testid="chart-signal-strip">
          <button
            type="button"
            className={`chart-p1-sig-pill ${activeSelection?.kind === "signal" && activeSelection.signal === "strategy" ? "is-active" : ""}`}
            onClick={() => {
              if (onSelectSignal) onSelectSignal("strategy");
              else toggleSelection({ kind: "signal", signal: "strategy" });
            }}
          >
            <span className="text-xs leading-tight text-fg-muted">{t("chart.people.strategy")}</span>
            <span className="max-w-full truncate text-xs font-semibold text-fg">
              {strategyShortLabel(strategy, locale)}
            </span>
          </button>
          <button
            type="button"
            className={`chart-p1-sig-pill ${activeSelection?.kind === "signal" && activeSelection.signal === "authority" ? "is-active" : ""}`}
            onClick={() => {
              if (onSelectSignal) onSelectSignal("authority");
              else toggleSelection({ kind: "signal", signal: "authority" });
            }}
          >
            <span className="text-xs leading-tight text-fg-muted">{t("chart.people.authority")}</span>
            <span className="max-w-full truncate text-xs font-semibold text-fg">
              {authorityShortLabel(authority) || authority}
            </span>
          </button>
          <button
            type="button"
            className={`chart-p1-sig-pill ${activeSelection?.kind === "signal" && activeSelection.signal === "signature" ? "is-active" : ""}`}
            onClick={() => {
              if (onSelectSignal) onSelectSignal("signature");
              else toggleSelection({ kind: "signal", signal: "signature" });
            }}
          >
            <span className="text-xs leading-tight text-fg-muted">{t("chart.p1.signalLabel")}</span>
            <span className="max-w-full truncate text-xs font-semibold text-fg">{sigInfo.short}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function JoiningGateLink({
  gate,
  onOpen,
  children,
}: {
  gate: number;
  onOpen?: () => void;
  children: ReactNode;
}) {
  const { locale } = useI18n();
  return (
    <a
      href="#deep-dive-definition"
      data-testid={`chart-v9-joining-gate-${gate}`}
      aria-label={joiningGateLinkLabel(locale, gate)}
      onClick={(event) => {
        if (!onOpen) return;
        event.preventDefault();
        onOpen();
      }}
      onKeyDown={(event) => {
        if (event.key !== " " || !onOpen) return;
        event.preventDefault();
        onOpen();
      }}
    >
      {children}
    </a>
  );
}

/** Each gate number is its own link. Visible wording stays chart.v9.splitWouldJoin. */
export function WouldJoinSentence({ gates, onOpen }: { gates: number[]; onOpen?: () => void }) {
  const { t } = useI18n();
  const parts = t("chart.v9.splitWouldJoin", { gates: "\u0000" }).split("\u0000");
  const before = parts[0] ?? "";
  const after = parts[1] ?? "";
  if (gates.length === 1) {
    const gate = gates[0];
    return (
      <>
        <JoiningGateLink gate={gate} onOpen={onOpen}>
          {before}
          {gate}
        </JoiningGateLink>
        {after}
      </>
    );
  }
  return (
    <>
      {before}
      {gates.map((gate, index) => (
        <Fragment key={`${gate}-${index}`}>
          {index > 0 ? ", " : null}
          <JoiningGateLink gate={gate} onOpen={onOpen}>
            {gate}
          </JoiningGateLink>
        </Fragment>
      ))}
      {after}
    </>
  );
}
