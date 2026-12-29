"use client";

import { useId } from "react";
import {
  CENTER_SHAPES,
  CURVE_BY_KEY,
  GATES,
  centerFamily,
  channelKey,
  normCenter,
  roundedPolyPath,
} from "@/lib/bodygraphGeometryV2";
import type { ArrowDirection, VariableArrows } from "@/lib/chartVariables";
import type { graphFromChart } from "@/lib/share/graphFromChart";

function useSvgPrefix(label: string): string {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return `${label}-${raw}`;
}

/** 1. Today card calm minimalist sky horizon (420x72). */
export function HomeTodayHorizonArt({ settled }: { settled: boolean }) {
  const prefix = useSvgPrefix("home-today");
  const sunGrad = `${prefix}-sun`;
  const moonGrad = `${prefix}-moon`;
  const horizonGrad = `${prefix}-horizon`;
  const mainTone = settled ? "var(--growth-text)" : "var(--energy)";
  const mainFill = settled ? "var(--growth)" : "var(--energy)";

  return (
    <svg
      viewBox="0 0 420 72"
      className="block h-[66px] w-full"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={sunGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--energy)" stopOpacity={settled ? 0.18 : 0.28} />
          <stop offset="100%" stopColor="var(--energy)" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={moonGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={mainFill} stopOpacity={0.24} />
          <stop offset="100%" stopColor={mainFill} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={horizonGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mainFill} stopOpacity={settled ? 0.14 : 0.08} />
          <stop offset="100%" stopColor={mainFill} stopOpacity={0} />
        </linearGradient>
      </defs>

      <path d="M24,56 Q210,34 396,56 L396,72 L24,72 Z" fill={`url(#${horizonGrad})`} />
      <path
        d="M24,56 Q210,34 396,56"
        fill="none"
        stroke={mainTone}
        strokeOpacity={settled ? 0.42 : 0.32}
        strokeWidth={1.4}
        strokeLinecap="round"
      />

      <circle cx={96} cy={32} r={20} fill={`url(#${sunGrad})`} />
      <circle cx={96} cy={32} r={8} fill="var(--energy)" />

      <path
        d="M210,30 L210,45"
        fill="none"
        stroke={mainTone}
        strokeWidth={1.35}
        strokeOpacity={settled ? 0.35 : 0.55}
        strokeLinecap="round"
      />

      <circle cx={210} cy={22} r={20} fill={`url(#${moonGrad})`} />
      <path d="M212.5,14.8 A7.6,7.6 0 1,0 217,27.5 A6,6 0 1,1 212.5,14.8 Z" fill={mainTone} />

      {settled ? (
        <>
          <circle cx={210} cy={45} r={9.5} fill="var(--growth)" />
          <path
            d="M206,45.2 L208.8,48 L214.2,42.4"
            fill="none"
            stroke="var(--fg-inverse)"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <circle cx={210} cy={45} r={5} fill="var(--canvas)" stroke="var(--growth-text)" strokeWidth={1.9} />
      )}
    </svg>
  );
}

/** 2. Protocols card calm minimalist rhythm curve (420x72). */
export function HomeProtocolsCurveArt({
  doneCount,
  total,
}: {
  doneCount: number;
  total: number;
}) {
  const prefix = useSvgPrefix("home-proto");
  const fillGrad = `${prefix}-fill`;
  const nextHalo = `${prefix}-next-halo`;
  const curveFull = "M28,54 C98,54 128,18 210,18 C292,18 322,54 392,54";
  const allDone = total > 0 && doneCount >= total;

  const slotPoints = [
    { x: 106, y: 40 },
    { x: 210, y: 18 },
    { x: 314, y: 40 },
  ];
  const visibleCount = Math.min(3, Math.max(1, total));
  const points =
    visibleCount === 1
      ? [slotPoints[1]]
      : visibleCount === 2
        ? [slotPoints[0], slotPoints[2]]
        : slotPoints;

  const clampedDone = Math.min(visibleCount, Math.max(0, doneCount));
  const completedPath =
    clampedDone <= 0
      ? ""
      : clampedDone >= visibleCount
        ? curveFull
        : visibleCount === 2
          ? "M28,54 C60,54 84,48 106,40"
          : clampedDone === 1
            ? "M28,54 C60,54 84,48 106,40"
            : "M28,54 C98,54 128,18 210,18";

  return (
    <svg
      viewBox="0 0 420 72"
      className="block h-[64px] w-full"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={fillGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={allDone ? "var(--growth)" : "var(--energy)"} stopOpacity={0.18} />
          <stop offset="100%" stopColor={allDone ? "var(--growth)" : "var(--energy)"} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={nextHalo} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.3} />
          <stop offset="100%" stopColor="var(--energy)" stopOpacity={0} />
        </radialGradient>
      </defs>

      <path d={`${curveFull} L392,66 L28,66 Z`} fill={`url(#${fillGrad})`} />
      <path
        d={curveFull}
        fill="none"
        stroke="var(--fg-muted)"
        strokeOpacity={0.34}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      {completedPath ? (
        <path
          d={completedPath}
          fill="none"
          stroke="var(--growth)"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      ) : null}

      {points.map((pt, idx) => {
        const isDone = idx < clampedDone;
        const isNext = idx === clampedDone && !allDone;
        if (isDone) {
          return (
            <g key={`${pt.x}-${pt.y}`}>
              <circle cx={pt.x} cy={pt.y} r={8.5} fill="var(--growth)" />
              <path
                d={`M${pt.x - 3.6},${pt.y + 0.2} L${pt.x - 1},${pt.y + 2.8} L${pt.x + 3.8},${pt.y - 2.4}`}
                fill="none"
                stroke="var(--fg-inverse)"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        }
        if (isNext) {
          return (
            <g key={`${pt.x}-${pt.y}`}>
              <circle cx={pt.x} cy={pt.y} r={18} fill={`url(#${nextHalo})`} />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={7.5}
                fill="var(--canvas)"
                stroke="var(--energy)"
                strokeWidth={2.2}
              />
              <circle cx={pt.x} cy={pt.y} r={2.6} fill="var(--energy)" />
            </g>
          );
        }
        return (
          <circle
            key={`${pt.x}-${pt.y}`}
            cx={pt.x}
            cy={pt.y}
            r={5.5}
            fill="var(--canvas)"
            stroke="var(--fg-muted)"
            strokeOpacity={0.6}
            strokeWidth={1.6}
          />
        );
      })}
    </svg>
  );
}

/** 3. Chart card minimalist 9-center BodyGraph thumbnail. */
export function HomeBodygraphMini({
  graph,
}: {
  graph: ReturnType<typeof graphFromChart>;
}) {
  const prefix = useSvgPrefix("home-bg");
  const sageGrad = `${prefix}-sage`;
  const sandGrad = `${prefix}-sand`;
  const openGrad = `${prefix}-open`;
  const defined = new Set((graph.definedCenters || []).map(normCenter));

  const seenChannels = new Set<string>();
  const channelPaths: Array<{ key: string; d: string; tone: string }> = [];
  for (const ch of graph.channels || []) {
    const gates = (ch.gates || [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => a - b);
    if (gates.length < 2) continue;
    const key = channelKey(gates[0], gates[1]);
    if (seenChannels.has(key)) continue;
    seenChannels.add(key);
    const route = CURVE_BY_KEY[key];
    const pa = GATES[gates[0]];
    const pb = GATES[gates[1]];
    const d = route?.d || (pa && pb ? `M${pa[0]},${pa[1]} L${pb[0]},${pb[1]}` : "");
    if (!d) continue;
    channelPaths.push({
      key,
      d,
      tone: channelPaths.length % 2 === 0 ? "var(--home-clay)" : "var(--growth-text)",
    });
    if (channelPaths.length >= 6) break;
  }

  return (
    <svg
      viewBox="-10 0 440 740"
      className="block h-[128px] w-[76px]"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={sageGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--home-bg-sage-top)" />
          <stop offset="100%" stopColor="var(--home-bg-sage-bot)" />
        </linearGradient>
        <linearGradient id={sandGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--home-bg-sand-top)" />
          <stop offset="100%" stopColor="var(--home-bg-sand-bot)" />
        </linearGradient>
        <linearGradient id={openGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--home-bg-open-top)" />
          <stop offset="100%" stopColor="var(--home-bg-open-bot)" />
        </linearGradient>
      </defs>

      <path
        d="M210,4 C166,4 134,38 134,88 C134,126 152,158 176,174 L174,198 C130,214 78,244 58,312 L10,492 C-6,554 20,626 78,668 L138,712 C164,730 186,736 210,736 C234,736 256,730 282,712 L342,668 C400,626 426,554 410,492 L362,312 C342,244 290,214 246,198 L244,174 C268,158 286,126 286,88 C286,38 254,4 210,4 Z"
        fill="var(--home-bg-sil)"
        fillOpacity={0.05}
        stroke="var(--home-bg-sil-stroke)"
        strokeOpacity={0.34}
        strokeWidth={3}
        strokeLinejoin="round"
      />

      {channelPaths.map((ch) => (
        <path
          key={ch.key}
          d={ch.d}
          fill="none"
          stroke={ch.tone}
          strokeWidth={8}
          strokeLinecap="round"
        />
      ))}

      {Object.entries(CENTER_SHAPES).map(([center, pts]) => {
        const isDef = defined.has(center);
        const fam = centerFamily(center);
        const fill = !isDef
          ? `url(#${openGrad})`
          : fam === "sage"
            ? `url(#${sageGrad})`
            : `url(#${sandGrad})`;
        const stroke = !isDef
          ? "var(--home-bg-open-stroke)"
          : fam === "sage"
            ? "var(--home-bg-sage-stroke)"
            : "var(--home-bg-sand-stroke)";
        const isRect = center === "Throat" || center === "Sacral" || center === "Root";
        if (isRect) {
          const xs = pts.map((p) => p[0]);
          const ys = pts.map((p) => p[1]);
          const x = Math.min(...xs);
          const y = Math.min(...ys);
          return (
            <rect
              key={center}
              x={x}
              y={y}
              width={Math.max(...xs) - x}
              height={Math.max(...ys) - y}
              rx={10}
              fill={fill}
              stroke={stroke}
              strokeWidth={isDef ? 4 : 3.6}
            />
          );
        }
        return (
          <path
            key={center}
            d={roundedPolyPath(pts, 4)}
            fill={fill}
            stroke={stroke}
            strokeWidth={isDef ? 4 : 3.6}
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

function ArrowCapsule({ dir, label }: { dir: ArrowDirection; label: string }) {
  const path =
    dir === "left"
      ? "M16,8 L6,8 M9.5,4.5 L6,8 L9.5,11.5"
      : "M6,8 L16,8 M12.5,4.5 L16,8 L12.5,11.5";
  return (
    <span className="home-arrow-capsule" title={label} aria-label={label}>
      <svg width="20" height="14" viewBox="0 0 22 16" fill="none" aria-hidden="true">
        <path
          d={path}
          stroke="var(--growth-text)"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** 3b. Sculpted 4 Variable Arrows strip. */
export function HomeFourArrowsStrip({
  arrows,
  labels,
}: {
  arrows: VariableArrows;
  labels: {
    title: string;
    active: string;
    receptive: string;
    names: {
      digestion: string;
      environment: string;
      perspective: string;
      motivation: string;
    };
  };
}) {
  const entries: Array<{ key: keyof VariableArrows; dir: ArrowDirection | null }> = [
    { key: "digestion", dir: arrows.digestion },
    { key: "environment", dir: arrows.environment },
    { key: "perspective", dir: arrows.perspective },
    { key: "motivation", dir: arrows.motivation },
  ];
  const visible = entries.filter((e): e is { key: keyof VariableArrows; dir: ArrowDirection } => Boolean(e.dir));
  if (!visible.length) return null;

  const summary = visible
    .map((item) => `${labels.names[item.key]}: ${item.dir === "left" ? labels.active : labels.receptive}`)
    .join(" · ");

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-fg">{labels.title}</span>
        <div className="inline-flex items-center gap-1" role="img" aria-label={summary}>
          {visible.map((item) => (
            <ArrowCapsule
              key={item.key}
              dir={item.dir}
              label={`${labels.names[item.key]}: ${item.dir === "left" ? labels.active : labels.receptive}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** 4. Soul card quiet overlapping orbs (420x96). */
export function HomeSoulOrbsArt({
  mode,
  youLabel,
  youSub,
  themLabel,
  themSub,
}: {
  mode: "partner" | "person" | "empty";
  youLabel: string;
  youSub?: string;
  themLabel: string;
  themSub?: string;
}) {
  const prefix = useSvgPrefix(`home-soul-${mode}`);
  const gYou = `${prefix}-you`;
  const gThem = `${prefix}-them`;

  if (mode === "partner") {
    return (
      <svg
        viewBox="0 0 420 96"
        className="block h-[90px] w-full"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gYou} cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--growth)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--growth)" stopOpacity={0.08} />
          </radialGradient>
          <radialGradient id={gThem} cx="60%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.34} />
            <stop offset="100%" stopColor="var(--energy)" stopOpacity={0.1} />
          </radialGradient>
        </defs>
        <circle cx={182} cy={48} r={34} fill={`url(#${gYou})`} stroke="var(--growth-text)" strokeOpacity={0.34} strokeWidth={1.2} />
        <circle cx={238} cy={48} r={34} fill={`url(#${gThem})`} stroke="var(--energy)" strokeOpacity={0.46} strokeWidth={1.2} />
        <path
          d="M210,54.2 C204.6,50.5 203.5,46.8 206.4,44.9 C208,43.9 209.4,44.8 210,46.1 C210.6,44.8 212,43.9 213.6,44.9 C216.5,46.8 215.4,50.5 210,54.2 Z"
          fill="var(--energy)"
        />
        <text x={68} y={youSub ? 45 : 52} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">
          {youLabel}
        </text>
        {youSub ? (
          <text x={68} y={62} textAnchor="middle" fontSize={12} fill="var(--fg-secondary)">
            {youSub}
          </text>
        ) : null}
        <text x={352} y={themSub ? 45 : 52} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">
          {themLabel}
        </text>
        {themSub ? (
          <text x={352} y={62} textAnchor="middle" fontSize={12} fill="var(--fg-secondary)">
            {themSub}
          </text>
        ) : null}
      </svg>
    );
  }

  if (mode === "person") {
    return (
      <svg
        viewBox="0 0 420 96"
        className="block h-[90px] w-full"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gYou} cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--growth)" stopOpacity={0.24} />
            <stop offset="100%" stopColor="var(--growth)" stopOpacity={0.06} />
          </radialGradient>
          <radialGradient id={gThem} cx="60%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--home-slate-aura)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--home-slate-aura)" stopOpacity={0.08} />
          </radialGradient>
        </defs>
        <circle cx={182} cy={48} r={34} fill={`url(#${gYou})`} stroke="var(--growth-text)" strokeOpacity={0.32} strokeWidth={1.2} />
        <circle cx={238} cy={48} r={34} fill={`url(#${gThem})`} stroke="var(--home-slate-aura)" strokeOpacity={0.4} strokeWidth={1.2} />
        <path
          d="M158,48 Q184,36 210,48 T262,48"
          fill="none"
          stroke="var(--growth-text)"
          strokeOpacity={0.72}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
        <text x={68} y={youSub ? 45 : 52} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">
          {youLabel}
        </text>
        {youSub ? (
          <text x={68} y={62} textAnchor="middle" fontSize={12} fill="var(--fg-secondary)">
            {youSub}
          </text>
        ) : null}
        <text x={352} y={themSub ? 45 : 52} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">
          {themLabel}
        </text>
        {themSub ? (
          <text x={352} y={62} textAnchor="middle" fontSize={12} fill="var(--fg-secondary)">
            {themSub}
          </text>
        ) : null}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 96"
      className="block h-[90px] w-full"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gYou} cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="var(--growth)" stopOpacity={0.26} />
          <stop offset="100%" stopColor="var(--growth)" stopOpacity={0.06} />
        </radialGradient>
      </defs>
      <circle cx={182} cy={48} r={32} fill={`url(#${gYou})`} stroke="var(--growth-text)" strokeOpacity={0.34} strokeWidth={1.2} />
      <circle cx={238} cy={48} r={32} fill="none" stroke="var(--fg-muted)" strokeOpacity={0.58} strokeWidth={1.35} strokeDasharray="4 4" />
      <path d="M231,48 L245,48 M238,41 L238,55" stroke="var(--fg-secondary)" strokeWidth={1.8} strokeLinecap="round" />
      <text x={74} y={52} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">
        {youLabel}
      </text>
      <text x={346} y={52} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--fg-secondary)">
        {themLabel}
      </text>
    </svg>
  );
}

/** 5. Minimalist Beginner hero emblem (128x128). */
export function HomeBeginnerEmblem() {
  const prefix = useSvgPrefix("home-hero");
  const grad = `${prefix}-astro`;
  return (
    <svg
      viewBox="0 0 128 128"
      className="hidden h-[128px] w-[128px] shrink-0 sm:block"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={grad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.24} />
          <stop offset="70%" stopColor="var(--growth)" stopOpacity={0.07} />
          <stop offset="100%" stopColor="var(--growth)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={64} cy={64} r={60} fill={`url(#${grad})`} />
      <path
        d="M22,82 Q64,34 106,82"
        fill="none"
        stroke="var(--growth-text)"
        strokeOpacity={0.36}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <circle cx={46} cy={54} r={10} fill="var(--energy)" />
      <path d="M84,42 A11,11 0 1,0 91,60.5 A8.8,8.8 0 1,1 84,42 Z" fill="var(--growth-text)" />
    </svg>
  );
}

/** 6. Minimalist 3-element App Map illustrations (240x64). */
export function HomeAppMapArt({ kind }: { kind: "today" | "protocols" | "chart" | "soul" }) {
  const prefix = useSvgPrefix(`home-map-${kind}`);

  if (kind === "today") {
    const sunId = `${prefix}-tsun`;
    return (
      <svg viewBox="0 0 240 64" className="block h-[62px] w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <radialGradient id={sunId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.26} />
            <stop offset="100%" stopColor="var(--energy)" stopOpacity={0} />
          </radialGradient>
        </defs>
        <path d="M24,48 Q120,28 216,48" fill="none" stroke="var(--growth-text)" strokeOpacity={0.34} strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={76} cy={28} r={16} fill={`url(#${sunId})`} />
        <circle cx={76} cy={28} r={7} fill="var(--energy)" />
        <path d="M164,17 A8.5,8.5 0 1,0 169.5,31 A6.8,6.8 0 1,1 164,17 Z" fill="var(--growth-text)" />
        <circle cx={120} cy={38} r={7} fill="var(--growth)" />
        <path d="M116.8,38.2 L119.1,40.4 L123.5,35.8" fill="none" stroke="var(--fg-inverse)" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === "protocols") {
    const fillId = `${prefix}-pfill`;
    return (
      <svg viewBox="0 0 240 64" className="block h-[62px] w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.18} />
            <stop offset="100%" stopColor="var(--energy)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d="M24,46 C68,46 84,18 120,18 C156,18 172,46 216,46 L216,56 L24,56 Z" fill={`url(#${fillId})`} />
        <path d="M24,46 C68,46 84,18 120,18 C156,18 172,46 216,46" fill="none" stroke="var(--fg-muted)" strokeOpacity={0.4} strokeWidth={1.6} strokeLinecap="round" />
        <path d="M24,46 C48,46 62,40 76,34" fill="none" stroke="var(--growth)" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={76} cy={34} r={6} fill="var(--growth)" />
        <circle cx={120} cy={18} r={6.5} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={2} />
        <circle cx={120} cy={18} r={2.2} fill="var(--energy)" />
        <circle cx={164} cy={34} r={4.8} fill="var(--canvas)" stroke="var(--fg-muted)" strokeOpacity={0.6} strokeWidth={1.5} />
      </svg>
    );
  }

  if (kind === "chart") {
    return (
      <svg viewBox="0 0 240 64" className="block h-[62px] w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <polygon points="120,8 130,21 110,21" fill="var(--canvas)" stroke="var(--growth-text)" strokeWidth={1.4} strokeLinejoin="round" />
        <rect x={111} y={25} width={18} height={14} rx={2} fill="var(--growth)" />
        <polygon points="120,42 129,51 120,60 111,51" fill="var(--energy)" fillOpacity={0.88} />
        <rect x={58} y={24} width={28} height={16} rx={8} fill="var(--canvas)" stroke="var(--border)" strokeWidth={1.2} />
        <path d="M77,32 L67,32 M70.5,28.5 L67,32 L70.5,35.5" fill="none" stroke="var(--growth-text)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={154} y={24} width={28} height={16} rx={8} fill="var(--canvas)" stroke="var(--border)" strokeWidth={1.2} />
        <path d="M163,32 L173,32 M169.5,28.5 L173,32 L169.5,35.5" fill="none" stroke="var(--growth-text)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 64" className="block h-[62px] w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <circle cx={102} cy={32} r={22} fill="var(--growth)" fillOpacity={0.16} stroke="var(--growth-text)" strokeOpacity={0.4} strokeWidth={1.2} />
      <circle cx={138} cy={32} r={22} fill="var(--energy)" fillOpacity={0.2} stroke="var(--energy)" strokeOpacity={0.48} strokeWidth={1.2} />
      <circle cx={120} cy={32} r={3} fill="var(--energy)" />
    </svg>
  );
}
