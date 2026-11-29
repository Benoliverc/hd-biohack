"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { useI18n } from "@/lib/i18n";
import {
  CENTER_READING_ORDER,
  CENTER_SHAPES,
  FIGURE_VIEWBOX,
  SILHOUETTE_D,
  normCenter,
  type Pt,
} from "@/lib/bodygraphGeometryV2";
import "./FirstChartDrawing.css";

/** Minimum hold before the first chart may reveal. */
export const FIRST_CHART_DRAWING_HOLD_MS = 4000;

/**
 * One continuous ink stroke. The rest of the four-second hold is a still last frame.
 * Kept inside 3–3.5s so the completed figure can rest before the reveal.
 */
export const FIRST_CHART_DRAWING_STROKE_MS = 3200;

/**
 * Fixed ink-dots in the figure viewBox. They settle with the stroke and stay still.
 * No random placement: every coordinate is written here.
 */
const STAR_INK: ReadonlyArray<{
  cx: number;
  cy: number;
  r: number;
  ink: number;
  dx: string;
  dy: string;
}> = [
  { cx: -18, cy: 48, r: 1.5, ink: 0.62, dx: "-5px", dy: "-4px" },
  { cx: 42, cy: 14, r: 1.1, ink: 0.4, dx: "-3px", dy: "-6px" },
  { cx: 124, cy: 8, r: 2.0, ink: 0.7, dx: "0px", dy: "-5px" },
  { cx: 286, cy: 12, r: 1.3, ink: 0.48, dx: "3px", dy: "-5px" },
  { cx: 368, cy: 28, r: 1.7, ink: 0.58, dx: "4px", dy: "-3px" },
  { cx: 448, cy: 72, r: 1.2, ink: 0.42, dx: "6px", dy: "-2px" },
  { cx: 496, cy: 168, r: 1.8, ink: 0.55, dx: "5px", dy: "0px" },
  { cx: 458, cy: 268, r: 1.1, ink: 0.36, dx: "4px", dy: "2px" },
  { cx: 508, cy: 390, r: 2.1, ink: 0.64, dx: "6px", dy: "1px" },
  { cx: 472, cy: 520, r: 1.4, ink: 0.5, dx: "5px", dy: "3px" },
  { cx: 498, cy: 640, r: 1.2, ink: 0.38, dx: "4px", dy: "4px" },
  { cx: 420, cy: 748, r: 1.6, ink: 0.52, dx: "3px", dy: "5px" },
  { cx: 292, cy: 788, r: 1.3, ink: 0.44, dx: "1px", dy: "6px" },
  { cx: 140, cy: 776, r: 1.9, ink: 0.6, dx: "-2px", dy: "5px" },
  { cx: 12, cy: 720, r: 1.2, ink: 0.4, dx: "-5px", dy: "4px" },
  { cx: -32, cy: 560, r: 1.7, ink: 0.56, dx: "-6px", dy: "2px" },
  { cx: -24, cy: 390, r: 1.1, ink: 0.34, dx: "-5px", dy: "0px" },
  { cx: -6, cy: 240, r: 1.5, ink: 0.48, dx: "-4px", dy: "-2px" },
  { cx: 78, cy: 128, r: 1.3, ink: 0.46, dx: "-3px", dy: "-3px" },
  { cx: 404, cy: 210, r: 1.4, ink: 0.5, dx: "4px", dy: "-2px" },
  { cx: 96, cy: 430, r: 1.0, ink: 0.32, dx: "-3px", dy: "1px" },
  { cx: 360, cy: 690, r: 1.2, ink: 0.4, dx: "3px", dy: "3px" },
];

type Props = {
  /**
   * Defined-center names once the You natal is in hand.
   * Null until then: every center uses the same faint wash.
   */
  definedCenters: readonly string[] | null;
  /** True only after the You natal from this save is in hand. */
  natalReady: boolean;
  /** Fires when the hold has elapsed and the You natal is in hand. */
  onComplete: () => void;
};

function centerPath(pts: readonly Pt[]): string {
  const head = pts[0];
  if (!head) return "";
  let d = `M${head[0]},${head[1]}`;
  for (let i = 1; i < pts.length; i += 1) {
    const point = pts[i];
    d += `L${point[0]},${point[1]}`;
  }
  return `${d}Z`;
}

/**
 * First-chart opening. One ink line, centers in reading order, then the existing chart.
 * Session-only: the parent mounts this from submitFirstRun and unmounts it on failure.
 */
export function FirstChartDrawing({ definedCenters, natalReady, onComplete }: Props) {
  const { t } = useI18n();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const startedAtRef = useRef<number | null>(null);

  const defined =
    definedCenters == null ? null : new Set(definedCenters.map((name) => normCenter(name)));

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-first-chart-drawing", "");
    return () => {
      root.removeAttribute("data-first-chart-drawing");
    };
  }, []);

  useEffect(() => {
    statusRef.current?.focus();
  }, []);

  useEffect(() => {
    if (startedAtRef.current == null) startedAtRef.current = Date.now();
    if (!natalReady) return;
    const elapsed = Date.now() - startedAtRef.current;
    const wait = Math.max(0, FIRST_CHART_DRAWING_HOLD_MS - elapsed);
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, wait);
    return () => window.clearTimeout(timer);
  }, [natalReady]);

  const strokeStyle = {
    "--first-chart-stroke-ms": `${FIRST_CHART_DRAWING_STROKE_MS}ms`,
  } as CSSProperties;

  return (
    <div className="first-chart-drawing" style={strokeStyle} data-testid="first-chart-drawing">
      <div className="first-chart-drawing-panel">
        <svg
          className="first-chart-drawing-figure"
          viewBox={FIGURE_VIEWBOX}
          aria-hidden="true"
          focusable="false"
        >
          <g data-testid="first-chart-drawing-dots">
            {STAR_INK.map((dot, index) => (
              <circle
                key={`${dot.cx},${dot.cy}`}
                className="first-chart-drawing-dot"
                cx={dot.cx}
                cy={dot.cy}
                r={dot.r}
                style={
                  {
                    "--i": String(index),
                    "--ink": String(dot.ink),
                    "--dx": dot.dx,
                    "--dy": dot.dy,
                  } as CSSProperties
                }
              />
            ))}
          </g>
          {CENTER_READING_ORDER.map((name, index) => {
            const tone = defined == null ? "uniform" : defined.has(name) ? "defined" : "open";
            return (
              <path
                key={name}
                d={centerPath(CENTER_SHAPES[name])}
                className={`first-chart-drawing-center is-${tone}`}
                style={{ "--i": String(index) } as CSSProperties}
              />
            );
          })}
          <path
            className="first-chart-drawing-stroke"
            d={SILHOUETTE_D}
            pathLength={1}
            fill="none"
          />
        </svg>
        <div className="first-chart-drawing-rule" aria-hidden="true" />
        <p
          ref={statusRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          data-testid="first-chart-drawing-line"
          className="type-body text-fg first-chart-drawing-line"
        >
          {t("chart.firstRun.writing")}
        </p>
      </div>
    </div>
  );
}
