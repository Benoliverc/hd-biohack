"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowRight } from "lucide-react";
import {
  CENTER_READING_ORDER,
  CENTER_SHAPES,
  CHANNELS,
  CURVE_BY_KEY,
  GATES,
  HAIRLINE_WEIGHT,
  HANGING_WEIGHT,
  SILHOUETTE_D,
  centerFamily,
  channelKey,
  pointsPath,
  roundedPolyPath,
  splitRoute,
  type Pt,
} from "@/lib/bodygraphGeometryV2";
import {
  centerCentroid,
  centerLabelForLocale,
  insetPoly,
} from "@/lib/chartBodygraphInteractive";
import {
  FIRST_RUN_DRAWING_DURATION_MS,
  MANDALA_CX,
  MANDALA_CY,
  MANDALA_R,
  MANDALA_TICKS,
  TRY_REVEAL_DURATION_MS,
  TWO_SKIES_BEATS,
  TWO_SKIES_VIEWBOX,
  computeTimelineState,
  deriveChartDrawingModel,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  filamentPath,
  gateMandalaAngle,
  polarArcPath,
  polarPoint,
  samplePolylineAt,
  seg,
  type ChartDrawingBeatIndex,
  type ChartDrawingMode,
} from "@/lib/chartDrawingTimeline";
import { triggerHaptic, triggerNotificationHaptic } from "@/lib/haptics";
import { displayAuthorityShort, displayStrategyShort, displayType, type CenterKey } from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";
import "@/app/profile/chart-field-notes.css";
import "./FirstChartDrawing.css";

/** Approved duration for the first personal chart ritual on /profile (3.4s). */
export const FIRST_CHART_DRAWING_HOLD_MS = FIRST_RUN_DRAWING_DURATION_MS;

/** Kept exported for callers referencing stroke duration. */
export const FIRST_CHART_DRAWING_STROKE_MS = FIRST_RUN_DRAWING_DURATION_MS;

type Props = {
  /** Real chart JSON from POST /chart/calculate, or null while calculating. */
  chart?: Record<string, unknown> | null;
  /** Defined-center names once natal chart is ready (fallback when chart is null). */
  definedCenters: readonly string[] | null;
  /** True only after the chart for this request is in hand. */
  natalReady: boolean;
  /** Fires once when the ritual finishes settling, under reduced motion, or on skip. */
  onComplete: () => void;
  /** "firstRun" hides /profile chrome via html[data-first-chart-drawing]; "try" stays scoped. */
  mode?: ChartDrawingMode;
  /** Override target duration (defaults to 3400ms firstRun, 2700ms try). */
  durationMs?: number;
  /** Optional formatted birth stamp line above the observatory figure. */
  birthStamp?: string | null;
  /** Optional data-testid for the continue/skip action button. */
  skipButtonTestId?: string;
};

const MANDALA_TICK_SPECS = Array.from({ length: MANDALA_TICKS }, (_, idx) => {
  const deg = -90 + idx * (360 / MANDALA_TICKS);
  const major = idx % 4 === 0;
  const rInner = major ? MANDALA_R - 11 : MANDALA_R - 6;
  const [x1, y1] = polarPoint(deg, rInner);
  const [x2, y2] = polarPoint(deg, MANDALA_R + (major ? 2.5 : 0));
  return { idx, x1, y1, x2, y2, major };
});

type FilamentSpec = {
  gate: number;
  d: string;
  startX: number;
  startY: number;
};

type HangingRenderSpec = {
  key: string;
  d: string;
  start: Pt;
  end: Pt;
  owner: "both" | "p" | "d";
};

type ChannelRenderSpec = {
  key: string;
  owner: "both" | "p" | "d";
  firstPts: Pt[];
  secondPts: Pt[];
  firstD: string;
  secondD: string;
  mid: Pt;
};

function setAttr(el: Element | null | undefined, name: string, value: string | number) {
  if (!el) return;
  el.setAttribute(name, String(value));
}

function setOpacity(el: Element | null | undefined, value: number) {
  if (!el) return;
  const clamped = Math.max(0, Math.min(1, value));
  el.setAttribute("opacity", clamped.toFixed(3));
}

/**
 * Concept A: Two Skies -> Living Blueprint.
 * Draws the 64-gate Mandala compass and silhouette while the chart calculates, then sweeps
 * the 88 degree Design arc (Terracotta), Personality moment (Graphite Ink), dual-pole
 * channel convergence with gold midpoint sparks, and Field Notes v9 radial center blooms
 * (or the serene Lunar Horizon wave for Reflectors).
 */
export function FirstChartDrawing({
  chart = null,
  definedCenters,
  natalReady,
  onComplete,
  mode = "firstRun",
  durationMs,
  birthStamp = null,
  skipButtonTestId,
}: Props) {
  const { t, locale } = useI18n();
  const uid = useId().replace(/:/g, "");
  const effectiveDuration =
    durationMs ?? (mode === "try" ? TRY_REVEAL_DURATION_MS : FIRST_RUN_DRAWING_DURATION_MS);

  const model = useMemo(
    () => deriveChartDrawingModel(chart, definedCenters),
    [chart, definedCenters],
  );

  const definedSet = useMemo(() => new Set(model.definedCenters), [model.definedCenters]);
  const pSet = useMemo(() => new Set(model.personalityGates), [model.personalityGates]);
  const dSet = useMemo(() => new Set(model.designGates), [model.designGates]);

  const designFilaments = useMemo<FilamentSpec[]>(() => {
    const out: FilamentSpec[] = [];
    for (const gate of model.designGates) {
      const anchor = GATES[gate];
      if (!anchor) continue;
      const start = polarPoint(gateMandalaAngle(gate), MANDALA_R);
      out.push({ gate, d: filamentPath(start, anchor), startX: start[0], startY: start[1] });
    }
    return out;
  }, [model.designGates]);

  const personalityFilaments = useMemo<FilamentSpec[]>(() => {
    const out: FilamentSpec[] = [];
    for (const gate of model.personalityGates) {
      const anchor = GATES[gate];
      if (!anchor) continue;
      const start = polarPoint(gateMandalaAngle(gate), MANDALA_R);
      out.push({ gate, d: filamentPath(start, anchor), startX: start[0], startY: start[1] });
    }
    return out;
  }, [model.personalityGates]);

  const hangingSpecs = useMemo<HangingRenderSpec[]>(() => {
    const out: HangingRenderSpec[] = [];
    for (const hg of model.hangingGates) {
      const curve = CURVE_BY_KEY[hg.channelKey];
      if (!curve) continue;
      const [first, second] = splitRoute(curve.samples);
      const half = hg.side === "a" ? first : second.slice().reverse();
      if (half.length < 2) continue;
      out.push({
        key: hg.channelKey,
        d: pointsPath(half),
        start: half[0],
        end: half[half.length - 1],
        owner: hg.owner,
      });
    }
    return out;
  }, [model.hangingGates]);

  const channelSpecs = useMemo<ChannelRenderSpec[]>(() => {
    const out: ChannelRenderSpec[] = [];
    for (const key of model.completedChannelKeys) {
      const curve = CURVE_BY_KEY[key];
      if (!curve) continue;
      const [first, second] = splitRoute(curve.samples);
      const reversedSecond = second.slice().reverse();
      const mid = first[first.length - 1] ?? curve.samples[Math.floor(curve.samples.length / 2)];
      out.push({
        key,
        owner: model.channelOwners[key] ?? "p",
        firstPts: first,
        secondPts: reversedSecond,
        firstD: pointsPath(first),
        secondD: pointsPath(reversedSecond),
        mid,
      });
    }
    return out;
  }, [model.completedChannelKeys, model.channelOwners]);

  const designArcD = useMemo(
    () => polarArcPath(model.birthDeg, model.arcSweepDeg, MANDALA_R),
    [model.birthDeg, model.arcSweepDeg],
  );
  const [birthSunX, birthSunY] = useMemo(
    () => polarPoint(model.birthDeg, MANDALA_R),
    [model.birthDeg],
  );
  const [designSunX, designSunY] = useMemo(
    () => polarPoint(model.designDeg, MANDALA_R),
    [model.designDeg],
  );

  const statusRef = useRef<HTMLParagraphElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completedRef = useRef(false);
  const startTimeRef = useRef<number | null>(null);
  const readyAtElapsedRef = useRef<number | null>(null);
  const natalReadyRef = useRef(natalReady);
  natalReadyRef.current = natalReady;
  const modelRef = useRef(model);
  modelRef.current = model;
  const hangingSpecsRef = useRef(hangingSpecs);
  hangingSpecsRef.current = hangingSpecs;
  const channelSpecsRef = useRef(channelSpecs);
  channelSpecsRef.current = channelSpecs;
  const designFilamentsRef = useRef(designFilaments);
  designFilamentsRef.current = designFilaments;
  const personalityFilamentsRef = useRef(personalityFilaments);
  personalityFilamentsRef.current = personalityFilaments;

  // Coarse React UI state (only flips on beat or milestone changes)
  const [activeBeat, setActiveBeat] = useState<ChartDrawingBeatIndex>(0);
  const [waitingForApi, setWaitingForApi] = useState(false);
  const [signatureVisible, setSignatureVisible] = useState(false);
  const [canSkip, setCanSkip] = useState(false);

  const lastBeatRef = useRef<ChartDrawingBeatIndex>(0);
  const lastWaitingRef = useRef(false);
  const lastSigRef = useRef(false);
  const lastCanSkipRef = useRef(false);
  const segFillRefs = useRef<Record<number, HTMLSpanElement | null>>({});

  // Direct SVG animation refs (60fps mutations without React re-renders)
  const compassGroupRef = useRef<SVGGElement>(null);
  const compassSpinRef = useRef<SVGGElement>(null);
  const designArcRef = useRef<SVGPathElement>(null);
  const designSunRef = useRef<SVGGElement>(null);
  const designSunHaloRef = useRef<SVGCircleElement>(null);
  const birthSunRef = useRef<SVGGElement>(null);
  const birthSunHaloRef = useRef<SVGCircleElement>(null);
  const silhouetteFillRef = useRef<SVGPathElement>(null);
  const silhouetteStrokeRef = useRef<SVGPathElement>(null);
  const silhouetteHaloRef = useRef<SVGPathElement>(null);
  const nibRef = useRef<SVGCircleElement>(null);
  const hairGroupRef = useRef<SVGGElement>(null);
  const lunarRingARef = useRef<SVGCircleElement>(null);
  const lunarRingBRef = useRef<SVGCircleElement>(null);

  const designFilRefs = useRef<Record<number, SVGPathElement | null>>({});
  const designFilDotRefs = useRef<Record<number, SVGCircleElement | null>>({});
  const designFilGroupRef = useRef<SVGGElement>(null);
  const persFilRefs = useRef<Record<number, SVGPathElement | null>>({});
  const persFilDotRefs = useRef<Record<number, SVGCircleElement | null>>({});
  const persFilGroupRef = useRef<SVGGElement>(null);

  const hangingGroupRefs = useRef<Record<string, SVGGElement | null>>({});
  const hangingPathARefs = useRef<Record<string, SVGPathElement | null>>({});
  const hangingPathBRefs = useRef<Record<string, SVGPathElement | null>>({});

  const channelARefs = useRef<Record<string, SVGGElement | null>>({});
  const channelBRefs = useRef<Record<string, SVGGElement | null>>({});
  const channelBeadARefs = useRef<Record<string, SVGCircleElement | null>>({});
  const channelBeadBRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const channelSparkRefs = useRef<Record<string, SVGCircleElement | null>>({});

  const openCenterRefs = useRef<Record<string, SVGGElement | null>>({});
  const bloomClipRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const definedStrokeRefs = useRef<Record<string, SVGPathElement | null>>({});
  const definedAuraRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const centerLabelRefs = useRef<Record<string, SVGGElement | null>>({});
  const gateChipRefs = useRef<Record<number, SVGGElement | null>>({});

  const silLengthRef = useRef<number | null>(null);

  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useLayoutEffect(() => {
    if (mode !== "firstRun") return;
    const root = document.documentElement;
    root.setAttribute("data-first-chart-drawing", "");
    return () => {
      root.removeAttribute("data-first-chart-drawing");
    };
  }, [mode]);

  useEffect(() => {
    statusRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!natalReady) return;
    if (readyAtElapsedRef.current == null && startTimeRef.current != null) {
      readyAtElapsedRef.current = Math.max(0, performance.now() - startTimeRef.current);
    }
  }, [natalReady]);

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let alive = true;
    if (startTimeRef.current == null) startTimeRef.current = performance.now();

    const applyFrame = (p: number, waiting: boolean, breatheSeconds: number) => {
      const m = modelRef.current;

      // 1. Compass ring (fade in Beat 1, glacial spin if waiting, expand & dissolve Beat 4)
      const ringIn = easeOutCubic(seg(p, 0.0, 0.14));
      const ringOut = easeInOutCubic(seg(p, 0.59, 0.8));
      const ringAlpha = ringIn * (1 - ringOut);
      const ringScale = 1 + ringOut * 0.048;
      setOpacity(compassGroupRef.current, ringAlpha);
      setAttr(
        compassGroupRef.current,
        "transform",
        `translate(${MANDALA_CX} ${MANDALA_CY}) scale(${ringScale.toFixed(4)}) translate(${-MANDALA_CX} ${-MANDALA_CY})`,
      );
      if (compassSpinRef.current) {
        const spinDeg = waiting ? breatheSeconds * 2.8 : 0;
        compassSpinRef.current.setAttribute(
          "transform",
          spinDeg > 0 ? `rotate(${spinDeg.toFixed(2)} ${MANDALA_CX} ${MANDALA_CY})` : "",
        );
      }

      // 2. Silhouette stroke + traveling warm nib
      const silT = easeInOutCubic(seg(p, 0.0, 0.18));
      setAttr(silhouetteStrokeRef.current, "stroke-dashoffset", (1 - silT).toFixed(4));
      setOpacity(silhouetteStrokeRef.current, 0.25 + 0.75 * easeOutCubic(seg(p, 0.0, 0.05)));
      setOpacity(silhouetteHaloRef.current, easeOutCubic(seg(p, 0.08, 0.35)) * 0.1);
      setOpacity(silhouetteFillRef.current, easeOutCubic(seg(p, 0.12, 0.6)));

      if (nibRef.current && silhouetteStrokeRef.current) {
        if (silT > 0.01 && silT < 0.99 && !reducedMotion) {
          try {
            if (
              silLengthRef.current == null &&
              typeof silhouetteStrokeRef.current.getTotalLength === "function"
            ) {
              silLengthRef.current = silhouetteStrokeRef.current.getTotalLength();
            }
            if (
              silLengthRef.current != null &&
              silLengthRef.current > 0 &&
              typeof silhouetteStrokeRef.current.getPointAtLength === "function"
            ) {
              const pt = silhouetteStrokeRef.current.getPointAtLength(silT * silLengthRef.current);
              nibRef.current.setAttribute("cx", pt.x.toFixed(1));
              nibRef.current.setAttribute("cy", pt.y.toFixed(1));
              nibRef.current.setAttribute("opacity", Math.sin(silT * Math.PI).toFixed(3));
            } else {
              nibRef.current.setAttribute("opacity", "0");
            }
          } catch {
            nibRef.current.setAttribute("opacity", "0");
          }
        } else {
          nibRef.current.setAttribute("opacity", "0");
        }
      }

      // 3. Hairline web & open centers
      const hairT = easeOutCubic(seg(p, 0.09, 0.2));
      setOpacity(hairGroupRef.current, hairT);

      for (let i = 0; i < CENTER_READING_ORDER.length; i += 1) {
        const name = CENTER_READING_ORDER[i];
        const openStart = 0.06 + i * 0.01;
        const openT = easeOutCubic(seg(p, openStart, openStart + 0.1));
        setOpacity(openCenterRefs.current[name], openT);
      }

      // 4. Two Skies 88° Terracotta arc & Sun pips
      const arcOut = easeInOutCubic(seg(p, 0.59, 0.74));
      const designArcT = easeInOutCubic(seg(p, 0.19, 0.34));
      setAttr(designArcRef.current, "stroke-dashoffset", (1 - designArcT).toFixed(4));
      setOpacity(designArcRef.current, (designArcT > 0.01 ? 0.92 : 0) * (1 - arcOut));

      const dSunT = easeOutBack(seg(p, 0.22, 0.34), 1.3);
      setOpacity(designSunRef.current, Math.min(1, dSunT) * (1 - arcOut));
      if (designSunHaloRef.current) {
        const pulse = 1 + Math.sin(p * Math.PI * 10) * 0.14;
        designSunHaloRef.current.setAttribute("r", (11 * pulse).toFixed(2));
      }

      const bSunT = easeOutBack(seg(p, 0.4, 0.5), 1.3);
      setOpacity(birthSunRef.current, Math.min(1, bSunT) * (1 - arcOut));
      if (birthSunHaloRef.current) {
        const pulse = 1 + Math.sin(p * Math.PI * 12) * 0.14;
        birthSunHaloRef.current.setAttribute("r", (11 * pulse).toFixed(2));
      }

      // 5. Sky filaments (Design terracotta, Personality ink)
      const filOut = 1 - easeInOutCubic(seg(p, 0.59, 0.72));
      setOpacity(designFilGroupRef.current, filOut);
      setOpacity(persFilGroupRef.current, filOut);

      const dFils = designFilamentsRef.current;
      for (let i = 0; i < dFils.length; i += 1) {
        const g = dFils[i].gate;
        const start = 0.22 + (i / Math.max(1, dFils.length)) * 0.1;
        const ft = easeOutCubic(seg(p, start, start + 0.09));
        setAttr(designFilRefs.current[g], "stroke-dashoffset", (1 - ft).toFixed(4));
        setOpacity(designFilRefs.current[g], ft > 0.01 ? 0.56 : 0);
        setOpacity(designFilDotRefs.current[g], ft > 0.01 ? 0.9 : 0);
      }

      const pFils = personalityFilamentsRef.current;
      for (let i = 0; i < pFils.length; i += 1) {
        const g = pFils[i].gate;
        const start = 0.42 + (i / Math.max(1, pFils.length)) * 0.1;
        const ft = easeOutCubic(seg(p, start, start + 0.09));
        setAttr(persFilRefs.current[g], "stroke-dashoffset", (1 - ft).toFixed(4));
        setOpacity(persFilRefs.current[g], ft > 0.01 ? 0.48 : 0);
        setOpacity(persFilDotRefs.current[g], ft > 0.01 ? 0.85 : 0);
      }

      // 6. Hanging fades
      const hangs = hangingSpecsRef.current;
      for (let i = 0; i < hangs.length; i += 1) {
        const hg = hangs[i];
        const baseStart = hg.owner === "d" ? 0.28 : 0.46;
        const hStart = baseStart + (i % 6) * 0.014;
        const ht = easeOutCubic(seg(p, hStart, hStart + 0.12));
        setOpacity(hangingGroupRefs.current[hg.key], ht > 0.01 ? 0.92 : 0);
        setAttr(hangingPathARefs.current[hg.key], "stroke-dashoffset", (1 - ht).toFixed(4));
        setAttr(hangingPathBRefs.current[hg.key], "stroke-dashoffset", (1 - ht).toFixed(4));
      }

      // 7. Completed channels converging from both gate poles toward midpoint
      const chs = channelSpecsRef.current;
      for (let i = 0; i < chs.length; i += 1) {
        const ch = chs[i];
        const cStart = 0.59 + (i / Math.max(1, chs.length)) * 0.07;
        const chT = easeInOutCubic(seg(p, cStart, cStart + 0.14));
        const aGroup = channelARefs.current[ch.key];
        const bGroup = channelBRefs.current[ch.key];
        if (aGroup) {
          aGroup.querySelectorAll("path").forEach((pathEl) => {
            pathEl.setAttribute("stroke-dashoffset", (1 - chT).toFixed(4));
          });
          setOpacity(aGroup, chT > 0.01 ? 1 : 0);
        }
        if (bGroup) {
          bGroup.querySelectorAll("path").forEach((pathEl) => {
            pathEl.setAttribute("stroke-dashoffset", (1 - chT).toFixed(4));
          });
          setOpacity(bGroup, chT > 0.01 ? 1 : 0);
        }

        const beadVisible = chT > 0.03 && chT < 0.96 && !reducedMotion;
        const beadA = channelBeadARefs.current[ch.key];
        const beadB = channelBeadBRefs.current[ch.key];
        if (beadA) {
          if (beadVisible) {
            const [bx, by] = samplePolylineAt(ch.firstPts, chT);
            beadA.setAttribute("cx", bx.toFixed(1));
            beadA.setAttribute("cy", by.toFixed(1));
            beadA.setAttribute("opacity", "0.95");
          } else {
            beadA.setAttribute("opacity", "0");
          }
        }
        if (beadB) {
          if (beadVisible) {
            const [bx, by] = samplePolylineAt(ch.secondPts, chT);
            beadB.setAttribute("cx", bx.toFixed(1));
            beadB.setAttribute("cy", by.toFixed(1));
            beadB.setAttribute("opacity", "0.95");
          } else {
            beadB.setAttribute("opacity", "0");
          }
        }

        const spark = channelSparkRefs.current[ch.key];
        if (spark) {
          const spT = seg(chT, 0.78, 1.0);
          if (spT > 0.01 && spT < 0.99 && !reducedMotion) {
            spark.setAttribute("r", (3 + easeOutCubic(spT) * 14).toFixed(2));
            spark.setAttribute("opacity", (0.86 * (1 - spT)).toFixed(3));
          } else {
            spark.setAttribute("opacity", "0");
          }
        }
      }

      // 8. Radial center blooms (or Reflector Lunar Horizon Wave)
      if (m.isReflector) {
        const waveA = seg(p, 0.59, 0.84);
        const waveB = seg(p, 0.65, 0.9);
        if (lunarRingARef.current) {
          lunarRingARef.current.setAttribute("r", (18 + easeOutCubic(waveA) * 248).toFixed(1));
          lunarRingARef.current.setAttribute(
            "opacity",
            (waveA > 0.01 ? 0.55 * (1 - waveA) : 0).toFixed(3),
          );
        }
        if (lunarRingBRef.current) {
          lunarRingBRef.current.setAttribute("r", (14 + easeOutCubic(waveB) * 212).toFixed(1));
          lunarRingBRef.current.setAttribute(
            "opacity",
            (waveB > 0.01 ? 0.42 * (1 - waveB) : 0).toFixed(3),
          );
        }
      } else {
        for (let i = 0; i < m.definedCenters.length; i += 1) {
          const cName = m.definedCenters[i];
          const bStart = 0.63 + (i / Math.max(1, m.definedCenters.length)) * 0.1;
          const bt = easeOutCubic(seg(p, bStart, bStart + 0.13));
          setAttr(bloomClipRefs.current[cName], "r", (bt * 120).toFixed(1));
          setOpacity(definedStrokeRefs.current[cName], bt);
          setOpacity(definedAuraRefs.current[cName], bt * 0.9);
        }
      }

      // 9. Gate chips (spring settle in Beat 5) & center labels
      const activeList = m.activatedGates;
      for (let i = 0; i < activeList.length; i += 1) {
        const gate = activeList[i];
        const anchor = GATES[gate];
        const el = gateChipRefs.current[gate];
        if (!anchor || !el) continue;
        const gStart = 0.78 + (i / Math.max(1, activeList.length)) * 0.11;
        const raw = seg(p, gStart, gStart + 0.1);
        const s = raw <= 0 ? 0.5 : 0.5 + 0.5 * easeOutBack(raw, 1.45);
        el.setAttribute(
          "transform",
          `translate(${anchor[0]} ${anchor[1]}) scale(${s.toFixed(3)}) translate(${-anchor[0]} ${-anchor[1]})`,
        );
        setOpacity(el, easeOutCubic(raw));
      }

      const labelT = easeOutCubic(seg(p, 0.84, 0.95));
      for (let i = 0; i < CENTER_READING_ORDER.length; i += 1) {
        const name = CENTER_READING_ORDER[i];
        setOpacity(centerLabelRefs.current[name], labelT);
      }
    };

    const tick = (now: number) => {
      if (!alive || completedRef.current) return;
      const elapsedMs = Math.max(0, now - (startTimeRef.current ?? now));
      if (natalReadyRef.current && readyAtElapsedRef.current == null) {
        readyAtElapsedRef.current = elapsedMs;
      }
      const state = computeTimelineState({
        elapsedMs,
        durationMs: effectiveDuration,
        natalReady: natalReadyRef.current,
        readyAtElapsedMs: readyAtElapsedRef.current,
        reducedMotion,
        mode,
      });

      applyFrame(state.progress, state.waitingForApi, state.breatheSeconds);

      for (let i = 0; i < TWO_SKIES_BEATS.length; i += 1) {
        const beat = TWO_SKIES_BEATS[i];
        const fillEl = segFillRefs.current[beat.index];
        if (fillEl) {
          fillEl.style.width = `${Math.round(seg(state.progress, beat.start, beat.end) * 100)}%`;
        }
      }

      if (state.beatIndex !== lastBeatRef.current) {
        const nextBeat = state.beatIndex;
        lastBeatRef.current = nextBeat;
        setActiveBeat(nextBeat);
        if (!reducedMotion) {
          if (nextBeat === 1 || nextBeat === 2) {
            void triggerHaptic("selection");
          } else if (nextBeat === 3) {
            void triggerHaptic("medium");
          } else if (nextBeat === 4) {
            void triggerNotificationHaptic("success");
          }
        }
      }
      if (state.waitingForApi !== lastWaitingRef.current) {
        lastWaitingRef.current = state.waitingForApi;
        setWaitingForApi(state.waitingForApi);
      }
      if (state.signatureVisible !== lastSigRef.current) {
        lastSigRef.current = state.signatureVisible;
        setSignatureVisible(state.signatureVisible);
      }
      if (state.canSkip !== lastCanSkipRef.current) {
        lastCanSkipRef.current = state.canSkip;
        setCanSkip(state.canSkip);
      }

      if (state.shouldAutoComplete) {
        handleComplete();
        return;
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    tick(performance.now());
    return () => {
      alive = false;
      if (rafId != null) window.cancelAnimationFrame(rafId);
    };
  }, [effectiveDuration, handleComplete, mode, natalReady]);

  const beatSpec = TWO_SKIES_BEATS[activeBeat];
  const kickerText = waitingForApi ? t("chart.drawing.beat1Kicker") : t(beatSpec.kickerKey);
  const statusText = waitingForApi
    ? t("chart.drawing.waitingLine")
    : activeBeat === 3 && model.isReflector && beatSpec.reflectorLineKey
      ? t(beatSpec.reflectorLineKey)
      : t(beatSpec.lineKey);

  const strategyShort = model.strategy ? displayStrategyShort(model.strategy, locale) : "";
  const authorityShort = model.authority ? displayAuthorityShort(model.authority, locale) : "";
  const actionLabel =
    mode === "try" && !signatureVisible ? t("try.revealSkip") : t("chart.drawing.continueCta");

  const gradDefs: ReactNode[] = [];
  const hangingFadeMap = new Map<string, string>();
  hangingSpecs.forEach((hg, idx) => {
    const colorA = hg.owner === "d" ? "var(--v9-clay)" : "var(--v9-ink)";
    const idA = `${uid}hf-${idx}-a`;
    gradDefs.push(
      <linearGradient
        key={idA}
        id={idA}
        gradientUnits="userSpaceOnUse"
        x1={hg.start[0]}
        y1={hg.start[1]}
        x2={hg.end[0]}
        y2={hg.end[1]}
      >
        <stop offset="0" stopColor={colorA} />
        <stop offset="0.62" stopColor={colorA} />
        <stop offset="1" stopColor={colorA} stopOpacity={0} />
      </linearGradient>,
    );
    hangingFadeMap.set(`${hg.key}-a`, idA);
    if (hg.owner === "both") {
      const idB = `${uid}hf-${idx}-b`;
      gradDefs.push(
        <linearGradient
          key={idB}
          id={idB}
          gradientUnits="userSpaceOnUse"
          x1={hg.start[0]}
          y1={hg.start[1]}
          x2={hg.end[0]}
          y2={hg.end[1]}
        >
          <stop offset="0" stopColor="var(--v9-clay)" />
          <stop offset="0.62" stopColor="var(--v9-clay)" />
          <stop offset="1" stopColor="var(--v9-clay)" stopOpacity={0} />
        </linearGradient>,
      );
      hangingFadeMap.set(`${hg.key}-b`, idB);
    }
  });

  return (
    <div
      className="chart-v9 first-chart-drawing"
      role="region"
      aria-label={t("chart.firstRun.writing")}
      data-testid="first-chart-drawing"
      data-beat={activeBeat}
      data-mode={mode}
    >
      <div className="first-chart-drawing-panel">
        {birthStamp ? (
          <p className="first-chart-drawing-stamp" data-testid="first-chart-drawing-stamp">
            {birthStamp}
          </p>
        ) : (
          <div className="first-chart-drawing-stamp-spacer" aria-hidden="true" />
        )}

        <svg
          className="first-chart-drawing-figure"
          viewBox={TWO_SKIES_VIEWBOX}
          aria-hidden="true"
          focusable="false"
        >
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
            {CENTER_READING_ORDER.map((center) => {
              const fam = centerFamily(center);
              return (
                <radialGradient key={`aura-${center}`} id={`${uid}aura-${center}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={`var(--v9-${fam}-aura)`} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={`var(--v9-${fam}-aura)`} stopOpacity={0} />
                </radialGradient>
              );
            })}
            {CENTER_READING_ORDER.map((center) => {
              const [cx, cy] = centerCentroid(center);
              return (
                <clipPath key={`clip-${center}`} id={`${uid}bloom-${center}`}>
                  <circle
                    ref={(el) => {
                      bloomClipRefs.current[center] = el;
                    }}
                    cx={cx}
                    cy={cy}
                    r={0}
                  />
                </clipPath>
              );
            })}
            <radialGradient id={`${uid}nib`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--v9-sky-glow)" stopOpacity={0.95} />
              <stop offset="45%" stopColor="var(--v9-clay)" stopOpacity={0.55} />
              <stop offset="100%" stopColor="var(--v9-clay)" stopOpacity={0} />
            </radialGradient>
            <filter id={`${uid}sh`} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="0"
                dy="2.4"
                stdDeviation="3.2"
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
            <filter id={`${uid}glow-d`} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="2.8"
                floodColor="var(--v9-clay)"
                floodOpacity={0.42}
              />
            </filter>
            <filter id={`${uid}glow-p`} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="2.5"
                floodColor="var(--v9-ink)"
                floodOpacity={0.3}
              />
            </filter>
            {gradDefs}
          </defs>

          {/* Layer 1: 64-gate Rave Mandala Observatory compass ring */}
          <g ref={compassGroupRef} opacity={0}>
            <g ref={compassSpinRef}>
              <circle
                cx={MANDALA_CX}
                cy={MANDALA_CY}
                r={MANDALA_R}
                fill="none"
                stroke="var(--v9-hair)"
                strokeOpacity={0.52}
                strokeWidth={0.95}
              />
              <circle
                cx={MANDALA_CX}
                cy={MANDALA_CY}
                r={MANDALA_R - 14}
                fill="none"
                stroke="var(--v9-hair)"
                strokeOpacity={0.28}
                strokeWidth={0.7}
                strokeDasharray="2 6"
              />
              {MANDALA_TICK_SPECS.map((tk) => (
                <line
                  key={tk.idx}
                  x1={tk.x1.toFixed(1)}
                  y1={tk.y1.toFixed(1)}
                  x2={tk.x2.toFixed(1)}
                  y2={tk.y2.toFixed(1)}
                  stroke="var(--v9-hair)"
                  strokeOpacity={tk.major ? 0.7 : 0.36}
                  strokeWidth={tk.major ? 1.15 : 0.7}
                />
              ))}
            </g>
          </g>

          {/* Layer 2: Two Skies 88° Terracotta arc & Sun pips */}
          {designArcD ? (
            <path
              ref={designArcRef}
              d={designArcD}
              pathLength={1}
              fill="none"
              stroke="var(--v9-clay)"
              strokeWidth={3.1}
              strokeLinecap="round"
              strokeDasharray="1"
              strokeDashoffset="1"
              opacity={0}
              filter={`url(#${uid}glow-d)`}
            />
          ) : null}
          <g ref={designSunRef} opacity={0}>
            <circle
              ref={designSunHaloRef}
              cx={designSunX}
              cy={designSunY}
              r={11}
              fill="var(--v9-clay)"
              fillOpacity={0.18}
            />
            <circle
              cx={designSunX}
              cy={designSunY}
              r={5.2}
              fill="var(--v9-clay)"
              stroke="var(--v9-bg)"
              strokeWidth={1.6}
            />
          </g>
          <g ref={birthSunRef} opacity={0}>
            <circle
              ref={birthSunHaloRef}
              cx={birthSunX}
              cy={birthSunY}
              r={11}
              fill="var(--v9-ink)"
              fillOpacity={0.14}
            />
            <circle
              cx={birthSunX}
              cy={birthSunY}
              r={5.2}
              fill="var(--v9-ink)"
              stroke="var(--v9-bg)"
              strokeWidth={1.6}
            />
          </g>

          {/* Layer 3: Sky filaments dropping inward to gate anchors */}
          <g ref={designFilGroupRef} fill="none" strokeLinecap="round">
            {designFilaments.map((f) => (
              <g key={`df-${f.gate}`}>
                <path
                  ref={(el) => {
                    designFilRefs.current[f.gate] = el;
                  }}
                  d={f.d}
                  pathLength={1}
                  stroke="var(--v9-clay)"
                  strokeWidth={1.15}
                  strokeDasharray="1"
                  strokeDashoffset="1"
                  opacity={0}
                />
                <circle
                  ref={(el) => {
                    designFilDotRefs.current[f.gate] = el;
                  }}
                  cx={f.startX}
                  cy={f.startY}
                  r={2.4}
                  fill="var(--v9-clay)"
                  opacity={0}
                />
              </g>
            ))}
          </g>
          <g ref={persFilGroupRef} fill="none" strokeLinecap="round">
            {personalityFilaments.map((f) => (
              <g key={`pf-${f.gate}`}>
                <path
                  ref={(el) => {
                    persFilRefs.current[f.gate] = el;
                  }}
                  d={f.d}
                  pathLength={1}
                  stroke="var(--v9-ink)"
                  strokeWidth={1.05}
                  strokeDasharray="1"
                  strokeDashoffset="1"
                  opacity={0}
                />
                <circle
                  ref={(el) => {
                    persFilDotRefs.current[f.gate] = el;
                  }}
                  cx={f.startX}
                  cy={f.startY}
                  r={2.3}
                  fill="var(--v9-ink)"
                  opacity={0}
                />
              </g>
            ))}
          </g>

          {/* Defined center radial auras behind silhouette */}
          {!model.isReflector &&
            model.definedCenters.map((center) => {
              const [cx, cy] = centerCentroid(center);
              const rad = center === "Sacral" || center === "Throat" || center === "Root" ? 114 : 96;
              return (
                <circle
                  key={`aura-node-${center}`}
                  ref={(el) => {
                    definedAuraRefs.current[center] = el;
                  }}
                  cx={cx}
                  cy={cy}
                  r={rad}
                  fill={`url(#${uid}aura-${center})`}
                  opacity={0}
                />
              );
            })}

          {/* Reflector serene Lunar Horizon wave */}
          {model.isReflector ? (
            <g fill="none">
              <circle
                ref={lunarRingARef}
                cx={MANDALA_CX}
                cy={394}
                r={18}
                stroke="var(--v9-sky)"
                strokeWidth={2.2}
                opacity={0}
              />
              <circle
                ref={lunarRingBRef}
                cx={MANDALA_CX}
                cy={394}
                r={14}
                stroke="var(--v9-open-glow)"
                strokeWidth={1.5}
                strokeDasharray="5 6"
                opacity={0}
              />
            </g>
          ) : null}

          {/* Layer 4: Locked Field Notes v9 silhouette & traveling warm nib */}
          <path
            ref={silhouetteHaloRef}
            d={SILHOUETTE_D}
            fill="none"
            stroke="var(--v9-sil-halo)"
            strokeWidth={5.5}
            strokeLinejoin="round"
            opacity={0}
          />
          <path
            ref={silhouetteFillRef}
            d={SILHOUETTE_D}
            fill={`url(#${uid}silf)`}
            opacity={0}
          />
          <path
            ref={silhouetteStrokeRef}
            d={SILHOUETTE_D}
            pathLength={1}
            fill="none"
            stroke={`url(#${uid}sill)`}
            strokeWidth={1.85}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset="1"
            opacity={0}
          />
          <circle ref={nibRef} cx={210} cy={14} r={10} fill={`url(#${uid}nib)`} opacity={0} />

          {/* Layer 5: Hairline channel web & hanging fades */}
          <g ref={hairGroupRef} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0}>
            {CHANNELS.map(([a, b]) => {
              const key = channelKey(a, b);
              const curve = CURVE_BY_KEY[key];
              if (!curve) return null;
              return (
                <path
                  key={`hair-${key}`}
                  d={curve.d}
                  stroke="var(--v9-hair)"
                  strokeOpacity="var(--v9-hair-op)"
                  strokeWidth={HAIRLINE_WEIGHT}
                />
              );
            })}
          </g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {hangingSpecs.map((hg) => {
              const gradA = hangingFadeMap.get(`${hg.key}-a`);
              const gradB = hangingFadeMap.get(`${hg.key}-b`);
              return (
                <g
                  key={`hg-${hg.key}`}
                  ref={(el) => {
                    hangingGroupRefs.current[hg.key] = el;
                  }}
                  opacity={0}
                >
                  {hg.owner === "both" ? (
                    <>
                      <path
                        ref={(el) => {
                          hangingPathBRefs.current[hg.key] = el;
                        }}
                        d={hg.d}
                        pathLength={1}
                        stroke={`url(#${gradB})`}
                        strokeWidth={6.5}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                      <path
                        ref={(el) => {
                          hangingPathARefs.current[hg.key] = el;
                        }}
                        d={hg.d}
                        pathLength={1}
                        stroke={`url(#${gradA})`}
                        strokeWidth={2.3}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                    </>
                  ) : (
                    <path
                      ref={(el) => {
                        hangingPathARefs.current[hg.key] = el;
                      }}
                      d={hg.d}
                      pathLength={1}
                      stroke={`url(#${gradA})`}
                      strokeWidth={HANGING_WEIGHT}
                      strokeDasharray="1"
                      strokeDashoffset="1"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Layer 6: Dual-pole completed channel convergence + midpoint gold sparks */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {channelSpecs.map((ch) => {
              const glowUrl = `url(#${uid}glow-${ch.owner === "p" ? "p" : "d"})`;
              const renderHalf = (
                d: string,
                halfKey: string,
                refAssign: (el: SVGGElement | null) => void,
              ) => (
                <g key={halfKey} ref={refAssign} filter={glowUrl} opacity={0}>
                  {ch.owner === "both" ? (
                    <>
                      <path
                        d={d}
                        pathLength={1}
                        stroke="var(--v9-clay)"
                        strokeWidth={9.1}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                      <path
                        d={d}
                        pathLength={1}
                        stroke="var(--v9-ink)"
                        strokeWidth={3.1}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                      <path
                        d={d}
                        pathLength={1}
                        stroke="var(--v9-pulse)"
                        strokeWidth={1.3}
                        strokeOpacity={0.38}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        d={d}
                        pathLength={1}
                        stroke={ch.owner === "d" ? "var(--v9-clay)" : "var(--v9-ink)"}
                        strokeWidth={7.6}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                      <path
                        d={d}
                        pathLength={1}
                        stroke="var(--v9-pulse)"
                        strokeWidth={1.3}
                        strokeOpacity={0.38}
                        strokeDasharray="1"
                        strokeDashoffset="1"
                      />
                    </>
                  )}
                </g>
              );
              return (
                <g key={`ch-${ch.key}`}>
                  {renderHalf(ch.firstD, `${ch.key}-1`, (el) => {
                    channelARefs.current[ch.key] = el;
                  })}
                  {renderHalf(ch.secondD, `${ch.key}-2`, (el) => {
                    channelBRefs.current[ch.key] = el;
                  })}
                  <circle
                    ref={(el) => {
                      channelBeadARefs.current[ch.key] = el;
                    }}
                    cx={ch.firstPts[0]?.[0] ?? 210}
                    cy={ch.firstPts[0]?.[1] ?? 394}
                    r={3.2}
                    fill="var(--v9-sky-glow)"
                    opacity={0}
                  />
                  <circle
                    ref={(el) => {
                      channelBeadBRefs.current[ch.key] = el;
                    }}
                    cx={ch.secondPts[0]?.[0] ?? 210}
                    cy={ch.secondPts[0]?.[1] ?? 394}
                    r={3.2}
                    fill="var(--v9-sky-glow)"
                    opacity={0}
                  />
                  <circle
                    ref={(el) => {
                      channelSparkRefs.current[ch.key] = el;
                    }}
                    cx={ch.mid[0]}
                    cy={ch.mid[1]}
                    r={3}
                    stroke="var(--v9-sky)"
                    strokeWidth={2}
                    opacity={0}
                  />
                </g>
              );
            })}
          </g>

          {/* Layer 7: 9 centers (etched open base + radial clipPath defined blooms) */}
          <g>
            {CENTER_READING_ORDER.map((center) => {
              const pts = CENTER_SHAPES[center];
              const d = roundedPolyPath(pts, 13);
              const innerD = roundedPolyPath(insetPoly(pts, 0.8), 9);
              const isDef = !model.isReflector && definedSet.has(center);
              const fam = centerFamily(center);
              const labelSpec = centerLabelForLocale(center as CenterKey, locale);
              const labelFill = isDef ? `var(--v9-${fam}-label)` : "var(--v9-open-label)";

              return (
                <g key={center}>
                  <g
                    ref={(el) => {
                      openCenterRefs.current[center] = el;
                    }}
                    opacity={0}
                  >
                    <path
                      d={d}
                      fill={`url(#${uid}open)`}
                      stroke="var(--v9-open-stroke)"
                      strokeWidth={1.05}
                    />
                    <path
                      d={innerD}
                      fill="none"
                      stroke="var(--v9-open-inner)"
                      strokeWidth={0.85}
                      strokeDasharray="2.4 2.8"
                    />
                  </g>
                  {isDef ? (
                    <g>
                      <path
                        d={d}
                        fill={`url(#${uid}${fam})`}
                        clipPath={`url(#${uid}bloom-${center})`}
                        filter={`url(#${uid}sh)`}
                      />
                      <path
                        ref={(el) => {
                          definedStrokeRefs.current[center] = el;
                        }}
                        d={d}
                        fill="none"
                        stroke={`var(--v9-${fam}-stroke)`}
                        strokeWidth={1.25}
                        opacity={0}
                      />
                    </g>
                  ) : null}
                  <g
                    ref={(el) => {
                      centerLabelRefs.current[center] = el;
                    }}
                    opacity={0}
                  >
                    {labelSpec.sub ? (
                      <>
                        <text
                          x={labelSpec.pos[0]}
                          y={labelSpec.pos[1]}
                          fontSize={labelSpec.size}
                          fontWeight={700}
                          letterSpacing={center === "G" ? 0.2 : 0.6}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={labelFill}
                          opacity={isDef ? 0.88 : 0.78}
                        >
                          {labelSpec.short}
                        </text>
                        <text
                          x={labelSpec.pos[0]}
                          y={labelSpec.pos[1] + (center === "G" ? 10 : 8.5)}
                          fontSize={4.9}
                          fontWeight={650}
                          letterSpacing={0.55}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={labelFill}
                          opacity={isDef ? 0.75 : 0.66}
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
                        opacity={isDef ? 0.88 : 0.78}
                      >
                        {labelSpec.short}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
          </g>

          {/* Layer 8: v9 Gate numeral chips popping in on Beat 5 */}
          <g textAnchor="middle" fontWeight={700}>
            {model.activatedGates.map((gate) => {
              const anchor = GATES[gate];
              if (!anchor) return null;
              const [x, y] = anchor;
              const pOn = pSet.has(gate);
              const dOn = dSet.has(gate);
              const designOnly = dOn && !pOn;
              return (
                <g
                  key={gate}
                  ref={(el) => {
                    gateChipRefs.current[gate] = el;
                  }}
                  opacity={0}
                  filter={`url(#${uid}cs)`}
                >
                  {pOn && dOn ? (
                    <>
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
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Quiet 5-segment progress hairline + optional legend during Beats 2-3 */}
        <div className="first-chart-drawing-segments" aria-hidden="true">
          {TWO_SKIES_BEATS.map((beat) => {
            const isClay = beat.index === 1;
            return (
              <span key={beat.index} className="first-chart-drawing-seg">
                <span
                  ref={(el) => {
                    segFillRefs.current[beat.index] = el;
                  }}
                  className={`first-chart-drawing-seg-fill ${isClay ? "is-clay" : ""}`}
                  style={{ width: "0%" }}
                />
              </span>
            );
          })}
        </div>

        <div
          className={`first-chart-drawing-legend ${activeBeat === 1 || activeBeat === 2 ? "is-shown" : ""}`}
          aria-hidden="true"
        >
          <span className="first-chart-drawing-legend-item">
            <span className="first-chart-drawing-dot-swatch is-clay" />
            <span>{t("chart.drawing.legendDesign")}</span>
          </span>
          <span className="first-chart-drawing-legend-item">
            <span className="first-chart-drawing-dot-swatch is-ink" />
            <span>{t("chart.drawing.legendPersonality")}</span>
          </span>
        </div>

        <p
          className={`first-chart-drawing-kicker ${activeBeat === 1 ? "is-clay" : ""}`}
          data-testid="first-chart-drawing-kicker"
        >
          {kickerText}
        </p>

        <p
          ref={statusRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          data-testid="first-chart-drawing-line"
          className="first-chart-drawing-line"
        >
          {statusText}
        </p>

        <div
          className={`first-chart-drawing-signature ${signatureVisible && model.type ? "is-shown" : ""}`}
          data-testid="first-chart-drawing-signature"
        >
          {model.type ? (
            <>
              <h1 className="first-chart-drawing-title">
                {displayType(model.type, locale)}
                {model.profile ? ` · ${model.profile}` : ""}
              </h1>
              {strategyShort || authorityShort ? (
                <p className="first-chart-drawing-meta">
                  {[strategyShort, authorityShort].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="first-chart-drawing-cta-slot">
          {canSkip ? (
            <button
              type="button"
              data-testid={skipButtonTestId ?? "first-chart-drawing-continue"}
              onClick={handleComplete}
              className="first-chart-drawing-cta"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
