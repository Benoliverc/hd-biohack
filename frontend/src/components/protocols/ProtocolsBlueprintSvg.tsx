"use client";

import { memo, useId, useMemo, useSyncExternalStore } from "react";
import {
  CENTER_SHAPES,
  CURVE_BY_KEY,
  SILHOUETTE_D,
  roundedPolyPath,
  type Pt,
} from "@/lib/bodygraphGeometryV2";
import {
  CENTER_ORDER,
  PIN_ANCHORS,
  type BlueprintCenterKey,
  type FocusArea,
} from "@/lib/protocolsBlueprint";
import { useI18n } from "@/lib/i18n";

function centroid(pts: Pt[]): [number, number] {
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return [sx / pts.length, sy / pts.length];
}

const CURVE_ENTRIES = Object.entries(CURVE_BY_KEY);

const CENTER_PATHS: Partial<Record<BlueprintCenterKey, string>> = {};
const CENTER_CENTROIDS: Partial<Record<BlueprintCenterKey, [number, number]>> = {};
for (const key of CENTER_ORDER) {
  const pts = CENTER_SHAPES[key];
  if (!pts) continue;
  CENTER_PATHS[key] = roundedPolyPath(pts, 13);
  CENTER_CENTROIDS[key] = centroid(pts);
}

let darkObserver: MutationObserver | null = null;
const darkListeners = new Set<() => void>();

function getDarkModeSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return (
    document.documentElement.classList.contains("dark") ||
    document.body.classList.contains("dark")
  );
}

function subscribeDarkMode(listener: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  darkListeners.add(listener);
  if (!darkObserver) {
    darkObserver = new MutationObserver(() => {
      darkListeners.forEach((fn) => fn());
    });
    darkObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    darkObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
  return () => {
    darkListeners.delete(listener);
    if (darkListeners.size === 0 && darkObserver) {
      darkObserver.disconnect();
      darkObserver = null;
    }
  };
}

function useIsDarkMode(): boolean {
  return useSyncExternalStore(subscribeDarkMode, getDarkModeSnapshot, () => false);
}

function blueprintPalette(dark: boolean) {
  if (dark) {
    return {
      silFillTop: "#a39178",
      silFillTopOp: "0.08",
      silFillMidOp: "0.04",
      silLine: "#b7a58c",
      silLineOp: "0.42",
      hair: "#7c7264",
      hairOp: "0.34",
      chanActive: "#8fb398",
      chanHalo: "#4a6b53",
      steadyTop: "#5c8869",
      steadyBot: "#3a5642",
      steadyStroke: "#8fb398",
      openFocusTop: "#6a4c28",
      openFocusBot: "#48331a",
      openFocusStroke: "#c59659",
      openRestTop: "#27241f",
      openRestBot: "#1e1c19",
      openRestStroke: "#6d6458",
      auraOpen: "#c59659",
      auraSteady: "#8fb398",
      specOp: "0.24",
      shadowColor: "#000000",
      shadowOp: "0.42",
      pinCutout: "#202522",
      pinOpenBg: "#c59659",
      pinOpenFg: "#1c1813",
      pinSteadyBg: "#8fb398",
      pinSteadyFg: "#121513",
    };
  }
  return {
    silFillTop: "#7a6650",
    silFillTopOp: "0.065",
    silFillMidOp: "0.032",
    silLine: "#8a745c",
    silLineOp: "0.52",
    hair: "#b9ab94",
    hairOp: "0.32",
    chanActive: "#4a6b53",
    chanHalo: "#4a6b53",
    steadyTop: "#c8dccf",
    steadyBot: "#8eb09a",
    steadyStroke: "#4a6b53",
    openFocusTop: "#f9ecd9",
    openFocusBot: "#e9c99c",
    openFocusStroke: "#c59659",
    openRestTop: "#f7f6f2",
    openRestBot: "#ece8df",
    openRestStroke: "#9f9688",
    auraOpen: "#c59659",
    auraSteady: "#4a6b53",
    specOp: "0.48",
    shadowColor: "#3b2f22",
    shadowOp: "0.14",
    pinCutout: "#efece4",
    pinOpenBg: "#c59659",
    pinOpenFg: "#1c1813",
    pinSteadyBg: "#4a6b53",
    pinSteadyFg: "#f7f6f2",
  };
}

function ProtocolsBlueprintSvgImpl({
  definedCenters,
  activeChannelKeys,
  top3,
  hoveredKey,
  onHover,
  onSelect,
  getCenterLabel,
  width = 204,
}: {
  definedCenters: BlueprintCenterKey[];
  activeChannelKeys: string[];
  top3: FocusArea[];
  hoveredKey: BlueprintCenterKey | null;
  onHover: (key: BlueprintCenterKey | null) => void;
  onSelect: (key: BlueprintCenterKey) => void;
  getCenterLabel: (key: BlueprintCenterKey) => string;
  width?: number;
}) {
  const { t } = useI18n();
  const dark = useIsDarkMode();
  const uid = useId().replace(/:/g, "");
  const pal = useMemo(() => blueprintPalette(dark), [dark]);
  const definedSet = useMemo(() => new Set<BlueprintCenterKey>(definedCenters), [definedCenters]);
  const activeSet = useMemo(() => new Set<string>(activeChannelKeys), [activeChannelKeys]);
  const topIndex = useMemo(() => {
    const map = new Map<BlueprintCenterKey, number>();
    top3.forEach((f, idx) => map.set(f.key, idx));
    return map;
  }, [top3]);

  const staticUnderlay = useMemo(
    () => (
      <>
        <defs>
          <linearGradient id={`${uid}silf`} x1="0" y1="0" x2="0" y2="780" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={pal.silFillTop} stopOpacity={pal.silFillTopOp} />
            <stop offset="0.85" stopColor={pal.silFillTop} stopOpacity={pal.silFillMidOp} />
            <stop offset="1" stopColor={pal.silFillTop} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}sill`} x1="0" y1="0" x2="0" y2="780" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={pal.silLine} stopOpacity={pal.silLineOp} />
            <stop offset="0.9" stopColor={pal.silLine} stopOpacity={pal.silLineOp} />
            <stop offset="1" stopColor={pal.silLine} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}steady`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={pal.steadyTop} />
            <stop offset="1" stopColor={pal.steadyBot} />
          </linearGradient>
          <linearGradient id={`${uid}openf`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={pal.openFocusTop} />
            <stop offset="1" stopColor={pal.openFocusBot} />
          </linearGradient>
          <linearGradient id={`${uid}openr`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={pal.openRestTop} />
            <stop offset="1" stopColor={pal.openRestBot} />
          </linearGradient>
          <radialGradient id={`${uid}aurao`} cx="0.5" cy="0.5" r="0.5" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor={pal.auraOpen} stopOpacity={dark ? "0.34" : "0.26"} />
            <stop offset="0.6" stopColor={pal.auraOpen} stopOpacity={dark ? "0.1" : "0.07"} />
            <stop offset="1" stopColor={pal.auraOpen} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}auras`} cx="0.5" cy="0.5" r="0.5" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor={pal.auraSteady} stopOpacity={dark ? "0.34" : "0.24"} />
            <stop offset="0.6" stopColor={pal.auraSteady} stopOpacity={dark ? "0.1" : "0.06"} />
            <stop offset="1" stopColor={pal.auraSteady} stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}sh`} x="-0.3" y="-0.3" width="1.6" height="1.6">
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="4"
              floodColor={pal.shadowColor}
              floodOpacity={pal.shadowOp}
            />
          </filter>
        </defs>

        <path
          d={SILHOUETTE_D}
          fill={`url(#${uid}silf)`}
          stroke={`url(#${uid}sill)`}
          strokeWidth={1.8}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {CURVE_ENTRIES.map(([ck, curve]) =>
            activeSet.has(ck) ? null : (
              <path
                key={`hair-${ck}`}
                d={curve.d}
                stroke={pal.hair}
                strokeOpacity={pal.hairOp}
                strokeWidth={1.5}
              />
            ),
          )}
        </g>

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {CURVE_ENTRIES.map(([ck, curve]) =>
            activeSet.has(ck) ? (
              <g key={`act-${ck}`}>
                <path
                  d={curve.d}
                  stroke={pal.chanHalo}
                  strokeOpacity={0.18}
                  strokeWidth={13}
                />
                <path
                  d={curve.d}
                  stroke={pal.chanActive}
                  strokeOpacity={0.92}
                  strokeWidth={7.2}
                />
              </g>
            ) : null,
          )}
        </g>

        <g pointerEvents="none">
          {top3.map((item) => {
            const center = CENTER_CENTROIDS[item.key];
            if (!center) return null;
            return (
              <circle
                key={`aura-${item.key}`}
                cx={center[0]}
                cy={center[1]}
                r={82}
                fill={`url(#${uid}${item.isDefined ? "auras" : "aurao"})`}
              />
            );
          })}
        </g>
      </>
    ),
    [uid, pal, dark, activeSet, top3],
  );

  const staticPins = useMemo(
    () => (
      <g pointerEvents="none" aria-hidden="true">
        {top3.map((item, idx) => {
          const anchor = PIN_ANCHORS[item.key];
          if (!anchor) return null;
          return (
            <g key={`pin-${item.key}`}>
              <circle
                cx={anchor[0]}
                cy={anchor[1]}
                r={20}
                fill={item.isDefined ? pal.pinSteadyBg : pal.pinOpenBg}
                stroke={pal.pinCutout}
                strokeWidth={5}
              />
              <text
                x={anchor[0]}
                y={anchor[1]}
                className="proto-bp-pin-num"
                fill={item.isDefined ? pal.pinSteadyFg : pal.pinOpenFg}
              >
                {idx + 1}
              </text>
            </g>
          );
        })}
      </g>
    ),
    [top3, pal],
  );

  const captionText = hoveredKey
    ? t("protocols.v2.mapCaptionHover", {
        name: getCenterLabel(hoveredKey),
        state: definedSet.has(hoveredKey)
          ? t("protocols.v2.centerSteady")
          : t("protocols.v2.centerOpen"),
      })
    : t("protocols.v2.mapCaptionDefault");

  return (
    <div className="proto-bp-stage">
      <svg
        viewBox="-38 -4 496 782"
        width={width}
        className="proto-bp-svg"
        role="group"
        aria-label={t("protocols.v2.designHeading")}
      >
        {staticUnderlay}

        {CENTER_ORDER.map((key) => {
          const d = CENTER_PATHS[key];
          if (!d) return null;
          const isDef = definedSet.has(key);
          const isTop = topIndex.has(key);
          const fillUrl = isDef
            ? `url(#${uid}steady)`
            : isTop
              ? `url(#${uid}openf)`
              : `url(#${uid}openr)`;
          const strokeCol = isDef
            ? pal.steadyStroke
            : isTop
              ? pal.openFocusStroke
              : pal.openRestStroke;
          const isHover = hoveredKey === key;

          return (
            <g
              key={key}
              className="proto-bp-node"
              data-center-key={key}
              opacity={isTop || isHover ? 1 : 0.72}
              role="button"
              tabIndex={0}
              aria-label={`${getCenterLabel(key)} · ${
                isDef ? t("protocols.v2.centerSteady") : t("protocols.v2.centerOpen")
              }`}
              onClick={() => onSelect(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(key);
                }
              }}
              onMouseEnter={() => onHover(key)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(key)}
              onBlur={() => onHover(null)}
            >
              <path
                d={d}
                fill={fillUrl}
                stroke={strokeCol}
                strokeWidth={isTop ? 2.4 : isDef ? 1.6 : 1.35}
                filter={isTop || isDef ? `url(#${uid}sh)` : undefined}
              />
              {isDef || isTop ? (
                <path
                  d={d}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={isDef ? pal.specOp : dark ? "0.14" : "0.42"}
                  strokeWidth={1.05}
                  transform="translate(0,1)"
                />
              ) : null}
              <path
                d={d}
                className={`proto-bp-halo${isHover ? " is-visible is-pulse" : ""}`}
                stroke={isDef ? pal.steadyStroke : pal.openFocusStroke}
              />
            </g>
          );
        })}

        {staticPins}
      </svg>

      <p className={`proto-bp-caption${hoveredKey ? " is-highlight" : ""}`}>
        {captionText}
      </p>

      <div className="proto-bp-legend" aria-hidden="true">
        <span className="proto-legend-item">
          <span className="proto-swatch-steady" />
          <span>{t("protocols.v2.legendSteady")}</span>
        </span>
        <span className="proto-legend-item">
          <span className="proto-swatch-open-focus" />
          <span>{t("protocols.v2.legendOpenFocus")}</span>
        </span>
        <span className="proto-legend-item">
          <span className="proto-swatch-rest" />
          <span>{t("protocols.v2.legendAdditional")}</span>
        </span>
      </div>
    </div>
  );
}

export function ProtocolsMiniBlueprintSvg({
  definedCenters,
  highlightKey,
  width = 58,
}: {
  definedCenters: BlueprintCenterKey[];
  highlightKey: BlueprintCenterKey;
  width?: number;
}) {
  const dark = useIsDarkMode();
  const uid = useId().replace(/:/g, "");
  const pal = useMemo(() => blueprintPalette(dark), [dark]);
  const definedSet = useMemo(() => new Set<BlueprintCenterKey>(definedCenters), [definedCenters]);
  const hitCenter = CENTER_CENTROIDS[highlightKey] ?? null;
  const hitDef = definedSet.has(highlightKey);

  return (
    <svg
      viewBox="-38 -4 496 782"
      width={width}
      className="proto-bp-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}silf`} x1="0" y1="0" x2="0" y2="780" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.silFillTop} stopOpacity={pal.silFillTopOp} />
          <stop offset="0.85" stopColor={pal.silFillTop} stopOpacity={pal.silFillMidOp} />
          <stop offset="1" stopColor={pal.silFillTop} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}sill`} x1="0" y1="0" x2="0" y2="780" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.silLine} stopOpacity={pal.silLineOp} />
          <stop offset="0.9" stopColor={pal.silLine} stopOpacity={pal.silLineOp} />
          <stop offset="1" stopColor={pal.silLine} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${uid}aura`} cx="0.5" cy="0.5" r="0.5" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor={hitDef ? pal.auraSteady : pal.auraOpen} stopOpacity="0.42" />
          <stop offset="1" stopColor={hitDef ? pal.auraSteady : pal.auraOpen} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d={SILHOUETTE_D}
        fill={`url(#${uid}silf)`}
        stroke={`url(#${uid}sill)`}
        strokeWidth={3.2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {hitCenter ? (
        <circle cx={hitCenter[0]} cy={hitCenter[1]} r={112} fill={`url(#${uid}aura)`} />
      ) : null}
      {CENTER_ORDER.map((key) => {
        const d = CENTER_PATHS[key];
        if (!d) return null;
        const isDef = definedSet.has(key);
        const isHit = key === highlightKey;
        return (
          <path
            key={key}
            d={d}
            fill={isHit ? (isDef ? pal.steadyStroke : pal.openFocusStroke) : isDef ? pal.steadyBot : pal.openRestBot}
            stroke={isHit ? (dark ? "#f7f6f2" : "#1c201d") : isDef ? pal.steadyStroke : pal.openRestStroke}
            strokeWidth={isHit ? 5.2 : 2.2}
            opacity={isHit ? 1 : 0.42}
          />
        );
      })}
    </svg>
  );
}

export const ProtocolsBlueprintSvg = memo(ProtocolsBlueprintSvgImpl);
