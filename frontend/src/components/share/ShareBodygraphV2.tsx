"use client";

import { useId, useMemo, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import type { SharePaper } from "@/lib/share/palette";
import {
  BOTH_CASING_EXTRA,
  BOTH_CORE_WEIGHT,
  CENTER_SHAPES,
  CHANNELS,
  CHANNEL_NAMES,
  CHANNEL_WEIGHT,
  CURVE_BY_KEY,
  FIGURE_VIEWBOX,
  GATES,
  HAIRLINE_WEIGHT,
  HANGING_WEIGHT,
  HD_PLANET_ORDER,
  PLANET_GLYPH,
  SILHOUETTE_D,
  VBW,
  centerFamily,
  channelKey,
  normCenter,
  pointsPath,
  roundedPolyPath,
  splitRoute,
} from "@/lib/bodygraphGeometryV2";

type BodygraphPaperPalette = {
  ink: string;
  inkText: string;
  clay: string;
  clayChip: string;
  clayText: string;
  bg: string;
  fg: string;
  fg2: string;
  hair: string;
  hairOp: number;
  sage: string;
  sageTop: string;
  sageStroke: string;
  clayFill: string;
  clayTop: string;
  clayStroke: string;
  sand: string;
  sandTop: string;
  sandStroke: string;
  open: string;
  openTop: string;
  openStroke: string;
  silFill: string;
  silLine: string;
  silTop: number;
  silMid: number;
  silLineOp: number;
  shadow: string;
  shadowOp: number;
  chipShadowColor: string;
  chipShadowOp: number;
  sheenColor: string;
  sheenOp: number;
  pGateText: string;
  halo: string;
};

/**
 * Inlined paper tokens so the off-screen share card stays deterministic
 * regardless of the active app theme or external stylesheets.
 */
const PAPER_V2: Record<SharePaper, BodygraphPaperPalette> = {
  linen: {
    ink: "#1c201d",
    inkText: "#f7f6f2",
    clay: "#c45b38",
    clayChip: "#b04f2e",
    clayText: "#f7f6f2",
    bg: "#f6f3ec",
    fg: "#1c201d",
    fg2: "#5e645c",
    hair: "#bfb29a",
    hairOp: 0.42,
    sage: "#aec2ac",
    sageTop: "#d0dccf",
    sageStroke: "#5c7d63",
    clayFill: "#e6b093",
    clayTop: "#f0d1c0",
    clayStroke: "#ae6446",
    sand: "#dbc69e",
    sandTop: "#eadec7",
    sandStroke: "#9a7c4c",
    open: "#f6f3ec",
    openTop: "#fbfaf6",
    openStroke: "#a39c8e",
    silFill: "#7a6650",
    silLine: "#8a745c",
    silTop: 0.045,
    silMid: 0.03,
    silLineOp: 0.9,
    shadow: "#3b2f22",
    shadowOp: 0.13,
    chipShadowColor: "#000",
    chipShadowOp: 0.22,
    sheenColor: "#ffffff",
    sheenOp: 0.45,
    pGateText: "#f7f6f2",
    halo: "#f6f3ec",
  },
  forest: {
    ink: "#F2EFE7",
    inkText: "#1C201D",
    clay: "#DC7A53",
    clayChip: "#CC6641",
    clayText: "#FAF8F3",
    bg: "#1B2E22",
    fg: "#F2EFE7",
    fg2: "#A8B9AD",
    hair: "#738C7B",
    hairOp: 0.34,
    sage: "#6D9177",
    sageTop: "#8FB198",
    sageStroke: "#A8C8B0",
    clayFill: "#C97957",
    clayTop: "#E49F7E",
    clayStroke: "#F0B59A",
    sand: "#C4A874",
    sandTop: "#DFC89B",
    sandStroke: "#EEDBB6",
    open: "#243A2C",
    openTop: "#2A4333",
    openStroke: "#66806F",
    silFill: "#E8E2D4",
    silLine: "#E8E2D4",
    silTop: 0.07,
    silMid: 0.035,
    silLineOp: 0.42,
    shadow: "#07100A",
    shadowOp: 0.34,
    chipShadowColor: "#07100A",
    chipShadowOp: 0.38,
    sheenColor: "#F2EFE7",
    sheenOp: 0.2,
    pGateText: "#1C201D",
    halo: "#1B2E22",
  },
  basalt: {
    ink: "#F1EEE6",
    inkText: "#141715",
    clay: "#DE7B54",
    clayChip: "#CD6842",
    clayText: "#FAF8F3",
    bg: "#141715",
    fg: "#F1EEE6",
    fg2: "#9EA6A0",
    hair: "#626B65",
    hairOp: 0.36,
    sage: "#678770",
    sageTop: "#85A68E",
    sageStroke: "#A2BFA9",
    clayFill: "#C97856",
    clayTop: "#E29D7C",
    clayStroke: "#EFB598",
    sand: "#C2A673",
    sandTop: "#DBC498",
    sandStroke: "#ECD7AF",
    open: "#1D221E",
    openTop: "#232924",
    openStroke: "#57605A",
    silFill: "#DDD6C8",
    silLine: "#DDD6C8",
    silTop: 0.06,
    silMid: 0.03,
    silLineOp: 0.38,
    shadow: "#000000",
    shadowOp: 0.42,
    chipShadowColor: "#000000",
    chipShadowOp: 0.45,
    sheenColor: "#F1EEE6",
    sheenOp: 0.16,
    pGateText: "#141715",
    halo: "#141715",
  },
};

const GLYPH_FONT = '"DejaVu Sans", "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols", sans-serif';

type Activation = {
  planet?: unknown;
  gate?: unknown;
  line?: unknown;
  label?: unknown;
};

export type ShareBodygraphV2Props = {
  definedCenters: string[];
  channels: Array<{ gates?: number[]; name?: string; centers?: string[] }>;
  activatedGates?: number[];
  hangingGates?: Array<{ held?: number; missing?: number; channel?: string }>;
  personalityGates?: number[];
  designGates?: number[];
  personality?: Activation[];
  design?: Activation[];
  paper?: SharePaper;
  locale?: "en" | "nl" | "es";
};

function nums(values: number[] | undefined): number[] {
  return (values || []).map(Number).filter((n) => Number.isFinite(n) && n > 0);
}

function gateLine(row: Activation): { gate: string; line: string } | null {
  const label = String(row.label ?? "");
  if (label.includes(".")) {
    const [gate, line] = label.split(".");
    if (gate) return { gate, line: line || "" };
  }
  const gate = Number(row.gate);
  const line = Number(row.line);
  if (!Number.isFinite(gate) || gate <= 0) return null;
  return { gate: String(gate), line: Number.isFinite(line) ? String(line) : "" };
}

/**
 * Chrome-free Chart Body figure for Share My Baseline.
 * Reads geometry V2 and paints the same silhouette, centers, channels, and chips.
 */
export function ShareBodygraphV2({
  definedCenters,
  channels,
  activatedGates = [],
  hangingGates = [],
  personalityGates,
  designGates,
  personality = [],
  design = [],
  paper = "linen",
  locale,
}: ShareBodygraphV2Props) {
  const { t, locale: ctxLocale } = useI18n();
  const effectiveLocale = locale ?? ctxLocale;
  const uid = useId().replace(/:/g, "");
  const V2 = PAPER_V2[paper] || PAPER_V2.linen;
  const familyFill = {
    sage: { top: V2.sageTop, bottom: V2.sage, stroke: V2.sageStroke },
    clay: { top: V2.clayTop, bottom: V2.clayFill, stroke: V2.clayStroke },
    sand: { top: V2.sandTop, bottom: V2.sand, stroke: V2.sandStroke },
    open: { top: V2.openTop, bottom: V2.open, stroke: V2.openStroke },
  } as const;

  const personalitySet = useMemo(() => new Set(nums(personalityGates)), [personalityGates]);
  const designSet = useMemo(() => new Set(nums(designGates)), [designGates]);
  const activated = useMemo(() => {
    const set = new Set(nums(activatedGates));
    personalitySet.forEach((g) => set.add(g));
    designSet.forEach((g) => set.add(g));
    return set;
  }, [activatedGates, personalitySet, designSet]);
  const defined = useMemo(() => new Set(definedCenters.map(normCenter)), [definedCenters]);

  const nameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const ch of channels) {
      if (ch.gates && ch.gates.length >= 2 && ch.name) {
        map.set(channelKey(Number(ch.gates[0]), Number(ch.gates[1])), ch.name);
      }
    }
    return map;
  }, [channels]);

  const hangingName = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of hangingGates) {
      if (h.held && h.missing) map.set(channelKey(Number(h.held), Number(h.missing)), h.channel || "");
    }
    return map;
  }, [hangingGates]);

  function ownerOf(gates: number[]): "both" | "p" | "d" {
    const p = gates.some((g) => personalitySet.has(g));
    const d = gates.some((g) => designSet.has(g));
    if (p && d) return "both";
    if (d && !p) return "d";
    return "p";
  }

  const lanes = (rows: Activation[], side: "design" | "personality") => {
    const byPlanet = new Map<string, Activation>();
    for (const row of rows) {
      const planet = String(row.planet || "");
      if (planet) byPlanet.set(planet, row);
    }
    if (byPlanet.size === 0) return null;
    const left = side === "design";
    const x = left ? 14 : VBW - 14;
    const head =
      effectiveLocale === "es"
        ? left
          ? "DISEÑO"
          : "PERSONALIDAD"
        : left
          ? "DESIGN"
          : "PERSONALITY";
    const headFill = left ? V2.clayChip : V2.fg;
    const out: ReactNode[] = [
      <text
        key="h"
        x={x}
        y={20}
        fontSize={8.6}
        fontWeight={700}
        letterSpacing={2.1}
        fill={headFill}
        textAnchor={left ? "start" : "end"}
      >
        {head}
      </text>,
      <line
        key="r"
        x1={left ? x : x - 22}
        x2={left ? x + 22 : x}
        y1={28}
        y2={28}
        stroke={headFill}
        strokeOpacity={0.55}
        strokeWidth={1}
      />,
    ];
    let y = 48;
    for (const planet of HD_PLANET_ORDER) {
      const row = byPlanet.get(planet);
      const parts = row ? gateLine(row) : null;
      if (!parts) {
        y += 19;
        continue;
      }
      const glyph = PLANET_GLYPH[planet] || "";
      if (left) {
        out.push(
          <text key={`${planet}-g`} x={x + 6} y={y} fontSize={12} fill={headFill} textAnchor="middle" fontFamily={GLYPH_FONT}>
            {glyph}
          </text>,
          <text key={`${planet}-v`} x={x + 20} y={y} fontSize={11.6} fill={V2.fg}>
            <tspan fontWeight={650}>{parts.gate}</tspan>
            <tspan fill={V2.fg2} fontWeight={400}>
              .{parts.line}
            </tspan>
          </text>,
        );
      } else {
        out.push(
          <text key={`${planet}-v`} x={x - 20} y={y} fontSize={11.6} fill={V2.fg} textAnchor="end">
            <tspan fontWeight={650}>{parts.gate}</tspan>
            <tspan fill={V2.fg2} fontWeight={400}>
              .{parts.line}
            </tspan>
          </text>,
          <text key={`${planet}-g`} x={x - 6} y={y} fontSize={12} fill={headFill} textAnchor="middle" fontFamily={GLYPH_FONT}>
            {glyph}
          </text>,
        );
      }
      y += 19;
    }
    return out;
  };

  const hair: ReactNode[] = [];
  const bridges: ReactNode[] = [];
  const defs: ReactNode[] = [];
  let grad = 0;

  for (const [a, b] of CHANNELS) {
    const key = channelKey(a, b);
    const curve = CURVE_BY_KEY[key];
    if (!curve) continue;
    const onA = activated.has(a);
    const onB = activated.has(b);
    const title = nameByKey.get(key) || hangingName.get(key) || CHANNEL_NAMES[key] || "";
    if (!(onA && onB)) {
      hair.push(
        <path
          key={`hair-${key}`}
          d={curve.d}
          fill="none"
          stroke={V2.hair}
          strokeOpacity={V2.hairOp}
          strokeWidth={HAIRLINE_WEIGHT}
        />,
      );
    }
    if (onA && onB) {
      const own = ownerOf([a, b]);
      if (own === "both") {
        bridges.push(
          <path
            key={`c-${key}`}
            d={curve.d}
            fill="none"
            stroke={V2.clay}
            strokeWidth={CHANNEL_WEIGHT + BOTH_CASING_EXTRA}
            strokeLinecap="round"
          >
            <title>{title ? `${a}-${b} ${title}` : `${a}-${b}`}</title>
          </path>,
          <path
            key={`k-${key}`}
            d={curve.d}
            fill="none"
            stroke={V2.ink}
            strokeWidth={BOTH_CORE_WEIGHT}
            strokeLinecap="round"
          />,
        );
      } else {
        bridges.push(
          <path
            key={`f-${key}`}
            d={curve.d}
            fill="none"
            stroke={own === "d" ? V2.clay : V2.ink}
            strokeWidth={CHANNEL_WEIGHT}
            strokeLinecap="round"
          >
            <title>{title ? `${a}-${b} ${title}` : `${a}-${b}`}</title>
          </path>,
        );
      }
    } else if (onA || onB) {
      const held = onA ? a : b;
      const [first, second] = splitRoute(curve.samples);
      const half = onA ? first : [...second].reverse();
      const own = ownerOf([held]);
      const d = pointsPath(half);
      const start = half[0];
      const end = half[half.length - 1];
      const paint = (color: string, width: number, suffix: string) => {
        const id = `${uid}f${grad++}${suffix}`;
        defs.push(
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
        bridges.push(
          <path key={`${id}-p`} d={d} fill="none" stroke={`url(#${id})`} strokeWidth={width} strokeLinecap="round" />,
        );
      };
      if (own === "both") {
        paint(V2.clay, CHANNEL_WEIGHT - 0.8, "c");
        paint(V2.ink, 2.4, "k");
      } else {
        paint(own === "d" ? V2.clay : V2.ink, HANGING_WEIGHT, "h");
      }
    }
  }

  const designLanes = lanes(design, "design");
  const personalityLanes = lanes(personality, "personality");
  const label = t("chart.v9.aria");

  return (
    <svg
      viewBox={FIGURE_VIEWBOX}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
      data-share-figure="v2"
      data-share-paper={paper}
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={`${uid}silf`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={V2.silFill} stopOpacity={V2.silTop} />
          <stop offset="0.84" stopColor={V2.silFill} stopOpacity={V2.silMid} />
          <stop offset="1" stopColor={V2.silFill} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${uid}sill`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={V2.silLine} stopOpacity={V2.silLineOp} />
          <stop offset="0.97" stopColor={V2.silLine} stopOpacity={V2.silLineOp} />
          <stop offset="1" stopColor={V2.silLine} stopOpacity={0} />
        </linearGradient>
        <filter id={`${uid}sh`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="2.4" stdDeviation="3.2" floodColor={V2.shadow} floodOpacity={V2.shadowOp} />
        </filter>
        <filter id={`${uid}cs`} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="0.8" stdDeviation="0.9" floodColor={V2.chipShadowColor} floodOpacity={V2.chipShadowOp} />
        </filter>
        {(["sage", "clay", "sand", "open"] as const).map((fam) => (
          <linearGradient key={fam} id={`${uid}${fam}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={familyFill[fam].top} />
            <stop offset="1" stopColor={familyFill[fam].bottom} />
          </linearGradient>
        ))}
        {defs}
      </defs>

      <path
        d={SILHOUETTE_D}
        fill={`url(#${uid}silf)`}
        stroke={`url(#${uid}sill)`}
        strokeWidth={1.65}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {hair}
        {bridges}
      </g>
      {Object.entries(CENTER_SHAPES).map(([key, pts]) => {
        const isDef = defined.has(key);
        const fam = isDef ? centerFamily(key) : "open";
        const d = roundedPolyPath(pts, 13);
        return (
          <g key={key}>
            <path
              d={d}
              fill={`url(#${uid}${fam})`}
              stroke={familyFill[fam].stroke}
              strokeWidth={isDef ? 1.1 : 0.9}
              filter={isDef ? `url(#${uid}sh)` : undefined}
            />
            {isDef ? (
              <path d={d} fill="none" stroke={V2.sheenColor} strokeOpacity={V2.sheenOp} strokeWidth={0.8} transform="translate(0,0.9)" />
            ) : null}
          </g>
        );
      })}
      <g textAnchor="middle" fontWeight={600} style={{ fontVariantNumeric: "tabular-nums" }}>
        {Object.entries(GATES).map(([id, [x, y]]) => {
          const gate = Number(id);
          const p = personalitySet.has(gate);
          const dOn = designSet.has(gate);
          if (!p && !dOn && !activated.has(gate)) return null;
          if (p && dOn) {
            return (
              <g key={gate} filter={`url(#${uid}cs)`}>
                <circle cx={x} cy={y} r={10.6} fill={V2.clayChip} stroke={V2.halo} strokeWidth={1.4} />
                <circle cx={x} cy={y} r={7.4} fill={V2.ink} />
                <text x={x} y={y} fontSize={9.6} fill={V2.pGateText} dominantBaseline="central">
                  {gate}
                </text>
              </g>
            );
          }
          const designChip = dOn && !p;
          return (
            <g key={gate} filter={`url(#${uid}cs)`}>
              <circle cx={x} cy={y} r={10.6} fill={designChip ? V2.clayChip : V2.ink} stroke={V2.halo} strokeWidth={1.4} />
              <text
                x={x}
                y={y}
                fontSize={10.4}
                fill={designChip ? V2.clayText : V2.pGateText}
                dominantBaseline="central"
              >
                {gate}
              </text>
            </g>
          );
        })}
      </g>
      {designLanes ? <g>{designLanes}</g> : null}
      {personalityLanes ? <g>{personalityLanes}</g> : null}
    </svg>
  );
}
