"use client";

import { useEffect, useRef, type CSSProperties } from "react";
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
