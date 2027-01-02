"use client";

import { useId, useMemo, type ReactNode } from "react";
import {
  CENTER_SHAPES,
  CHANNELS,
  CURVE_BY_KEY,
  FIGURE_VIEWBOX,
  GATES,
  HAIRLINE_WEIGHT,
  HANGING_WEIGHT,
  SILHOUETTE_D,
  centerFamily,
  channelKey,
  normCenter,
  pointsPath,
  roundedPolyPath,
  splitRoute,
} from "@/lib/bodygraphGeometryV2";
import {
  centerCentroid,
  centerLabelForLocale,
  insetPoly,
} from "@/lib/chartBodygraphInteractive";
import { graphFromChart } from "@/lib/share/graphFromChart";
import type { Locale } from "@/lib/i18n/types";
import "@/app/profile/chart-field-notes.css";

type TryBodygraphFigureProps = {
  /** Real chart JSON from POST /chart/calculate, or null while drawing outline. */
  chart: Record<string, unknown> | null;
  locale: Locale;
  animated?: boolean;
  className?: string;
};

/**
 * Authentic Field Notes v9 BodyGraph rendered strictly non-clickable for beginners.
 * Reuses Baseline's locked silhouette, curved channel routes, gradients, and gate chips.
 */
export function TryBodygraphFigure({
  chart,
  locale,
  animated = false,
  className = "",
}: TryBodygraphFigureProps) {
  const uid = useId().replace(/:/g, "");

  const graph = useMemo(() => graphFromChart(chart), [chart]);
  const personalitySet = useMemo(
    () => new Set((graph.personalityGates || []).map(Number).filter((n) => Number.isFinite(n) && n > 0)),
    [graph.personalityGates],
  );
  const designSet = useMemo(
    () => new Set((graph.designGates || []).map(Number).filter((n) => Number.isFinite(n) && n > 0)),
    [graph.designGates],
  );
  const activated = useMemo(() => {
    const next = new Set((graph.activatedGates || []).map(Number).filter((n) => Number.isFinite(n) && n > 0));
    personalitySet.forEach((g) => next.add(g));
    designSet.forEach((g) => next.add(g));
    return next;
  }, [graph.activatedGates, personalitySet, designSet]);
  const defined = useMemo(
    () => new Set((graph.definedCenters || []).map(normCenter)),
    [graph.definedCenters],
  );

  function ownerOf(gates: number[]): "both" | "p" | "d" {
    const hasP = gates.some((g) => personalitySet.has(g));
    const hasD = gates.some((g) => designSet.has(g));
    if (hasP && hasD) return "both";
    if (hasD && !hasP) return "d";
    return "p";
  }

  const gradDefs: ReactNode[] = [];
  const auraNodes: ReactNode[] = [];
  for (const key of Object.keys(CENTER_SHAPES)) {
    if (!defined.has(key)) continue;
    const fam = centerFamily(key);
    const [cx, cy] = centerCentroid(key);
    const rad = key === "Sacral" || key === "Throat" || key === "Root" ? 112 : 96;
    const gid = `${uid}aura-${key}`;
    gradDefs.push(
      <radialGradient key={gid} id={gid} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={`var(--v9-${fam}-aura)`} stopOpacity={0.17} />
        <stop offset="100%" stopColor={`var(--v9-${fam}-aura)`} stopOpacity={0} />
      </radialGradient>,
    );
    auraNodes.push(
      <circle key={`aura-c-${key}`} cx={cx} cy={cy} r={rad} fill={`url(#${gid})`} />,
    );
  }

  const hairNodes: ReactNode[] = [];
  const hangingNodes: ReactNode[] = [];
  const bridgeNodes: ReactNode[] = [];
  let gradIdx = 0;

  for (const [a, b] of CHANNELS) {
    const key = channelKey(a, b);
    const curve = CURVE_BY_KEY[key];
    if (!curve) continue;
    const onA = activated.has(a);
    const onB = activated.has(b);

    if (!(onA && onB)) {
      hairNodes.push(
        <path
          key={`hair-${key}`}
          d={curve.d}
          stroke="var(--v9-hair)"
          strokeOpacity="var(--v9-hair-op)"
          strokeWidth={HAIRLINE_WEIGHT}
        />,
      );
    }

    if (onA && onB) {
      const own = ownerOf([a, b]);
      const filterUrl = `url(#${uid}glow-${own === "p" ? "p" : "d"})`;
      if (own === "both") {
        bridgeNodes.push(
          <g key={`br-${key}`} filter={filterUrl}>
            <path d={curve.d} stroke="var(--v9-clay)" strokeWidth={9.1} />
            <path d={curve.d} stroke="var(--v9-ink)" strokeWidth={3.1} />
            <path
              d={curve.d}
              stroke="var(--v9-pulse)"
              strokeWidth={1.3}
              strokeOpacity={0.38}
            />
          </g>,
        );
      } else {
        bridgeNodes.push(
          <g key={`br-${key}`} filter={filterUrl}>
            <path
              d={curve.d}
              stroke={own === "d" ? "var(--v9-clay)" : "var(--v9-ink)"}
              strokeWidth={7.6}
            />
            <path
              d={curve.d}
              stroke="var(--v9-pulse)"
              strokeWidth={1.3}
              strokeOpacity={0.38}
            />
          </g>,
        );
      }
    } else if (onA || onB) {
      const held = onA ? a : b;
      const [first, second] = splitRoute(curve.samples);
      const half = onA ? first : [...second].reverse();
      const dStr = pointsPath(half);
      const own = ownerOf([held]);
      const start = half[0];
      const end = half[half.length - 1];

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
        <g key={`hg-${key}`} opacity={0.92}>
          {own === "both" ? (
            <>
              {makeFade("var(--v9-clay)", 6.6, "c")}
              {makeFade("var(--v9-ink)", 2.3, "k")}
            </>
          ) : (
            makeFade(own === "d" ? "var(--v9-clay)" : "var(--v9-ink)", HANGING_WEIGHT, "h")
          )}
        </g>,
      );
    }
  }

  const label =
    locale === "nl"
      ? "Jouw Human Design BodyGraph"
      : (locale as string) === "es"
        ? "Tu gráfico de Diseño Humano"
        : "Your Human Design BodyGraph";

  return (
    <svg
      viewBox={FIGURE_VIEWBOX}
      className={`mx-auto block w-full max-w-[300px] ${className}`}
      role="img"
      aria-label={label}
      data-testid="try-bodygraph-svg"
      style={{ fontVariantNumeric: "tabular-nums", pointerEvents: "none" }}
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={`${uid}silf`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--v9-sil-fill)" stopOpacity="var(--v9-sil-top)" />
          <stop offset="0.82" stopColor="var(--v9-sil-fill)" stopOpacity="var(--v9-sil-mid)" />
          <stop offset="1" stopColor="var(--v9-sil-fill)" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${uid}sill`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--v9-sil-line)" stopOpacity="var(--v9-sil-line-op)" />
          <stop offset="0.95" stopColor="var(--v9-sil-line)" stopOpacity="var(--v9-sil-line-op)" />
          <stop offset="1" stopColor="var(--v9-sil-line)" stopOpacity={0} />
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
          <feDropShadow
            dx="0"
            dy="2.5"
            stdDeviation="3.4"
            floodColor="var(--v9-shadow)"
            floodOpacity="var(--v9-shadow-op)"
          />
        </filter>
        <filter id={`${uid}cs`} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow
            dx="0"
            dy="1"
            stdDeviation="1.1"
            floodColor="#000"
            floodOpacity="var(--v9-chip-shadow-op)"
          />
        </filter>
        <filter id={`${uid}glow-d`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="2.6"
            floodColor="var(--v9-clay)"
            floodOpacity={0.38}
          />
        </filter>
        <filter id={`${uid}glow-p`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="2.4"
            floodColor="var(--v9-ink)"
            floodOpacity={0.28}
          />
        </filter>
        {gradDefs}
      </defs>

      {/* Meridian spine and concentric calibration arcs */}
      <g opacity={0.68}>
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
        <circle
          cx={210}
          cy={394}
          r={142}
          fill="none"
          stroke="var(--v9-sil-line)"
          strokeOpacity={0.075}
          strokeWidth={0.8}
          strokeDasharray="2 6"
        />
        <circle
          cx={210}
          cy={394}
          r={224}
          fill="none"
          stroke="var(--v9-sil-line)"
          strokeOpacity={0.055}
          strokeWidth={0.8}
          strokeDasharray="3 8"
        />
        <circle
          cx={210}
          cy={394}
          r={306}
          fill="none"
          stroke="var(--v9-sil-line)"
          strokeOpacity={0.04}
          strokeWidth={0.7}
        />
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
      />
      <path
        d={SILHOUETTE_D}
        fill={animated ? "none" : `url(#${uid}silf)`}
        stroke={`url(#${uid}sill)`}
        strokeWidth={animated ? 3.2 : 1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        className={animated ? "try-ink-outline" : undefined}
      />

      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {hairNodes}
        {hangingNodes}
        {bridgeNodes}
      </g>

      {/* 9 rounded centers */}
      <g>
        {Object.entries(CENTER_SHAPES).map(([key, pts], idx) => {
          const isDef = defined.has(key);
          const fam = isDef ? centerFamily(key) : "open";
          const d = roundedPolyPath(pts, 13);
          const innerD = roundedPolyPath(insetPoly(pts, 0.8), 9);
          const labelSpec = centerLabelForLocale(
            key as keyof typeof CENTER_SHAPES & Parameters<typeof centerLabelForLocale>[0],
            locale,
          );
          const labelFill = isDef ? `var(--v9-${fam}-label)` : "var(--v9-open-label)";
          const lo = isDef ? 0.86 : 0.78;
          return (
            <g
              key={key}
              className={animated ? "try-ink-center" : undefined}
              style={animated ? { animationDelay: `${idx * 95}ms` } : undefined}
            >
              <path
                d={d}
                fill={`url(#${uid}${fam})`}
                stroke={isDef ? `var(--v9-${fam}-stroke)` : "var(--v9-open-stroke)"}
                strokeWidth={isDef ? 1.25 : 1.05}
                filter={isDef ? `url(#${uid}sh)` : undefined}
              />
              {isDef ? (
                <path
                  d={d}
                  fill="none"
                  stroke="var(--v9-bevel)"
                  strokeWidth={0.9}
                  transform="translate(0,0.8)"
                />
              ) : (
                <path
                  d={innerD}
                  fill="none"
                  stroke="var(--v9-open-inner)"
                  strokeWidth={0.85}
                  strokeDasharray="2.4 2.8"
                />
              )}
              {labelSpec.sub ? (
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
                >
                  {labelSpec.short}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Active circular gate chips */}
      <g textAnchor="middle" fontWeight={700}>
        {Object.entries(GATES).map(([id, [x, y]]) => {
          const gate = Number(id);
          const pOn = personalitySet.has(gate);
          const dOn = designSet.has(gate);
          const isAct = pOn || dOn || activated.has(gate);
          if (!isAct) return null;
          if (pOn && dOn) {
            return (
              <g key={gate} filter={`url(#${uid}cs)`}>
                <circle
                  cx={x}
                  cy={y}
                  r={9.4}
                  fill="var(--v9-clay-chip)"
                  stroke="var(--v9-bg)"
                  strokeWidth={1.3}
                />
                <circle cx={x} cy={y} r={6.6} fill="var(--v9-ink)" />
                <text x={x} y={y} fontSize={8.2} fill="var(--v9-ink-text)" dominantBaseline="central">
                  {gate}
                </text>
              </g>
            );
          }
          const designOnly = dOn && !pOn;
          return (
            <g key={gate} filter={`url(#${uid}cs)`}>
              <circle
                cx={x}
                cy={y}
                r={9.4}
                fill={designOnly ? "var(--v9-clay-chip)" : "var(--v9-ink)"}
                stroke="var(--v9-bg)"
                strokeWidth={1.3}
              />
              <text
                x={x}
                y={y}
                fontSize={8.8}
                fill={designOnly ? "var(--v9-clay-text)" : "var(--v9-ink-text)"}
                dominantBaseline="central"
              >
                {gate}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
