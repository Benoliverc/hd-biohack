"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";
import {
  displayAuthority,
  displayCenter,
  displayDefinition,
  displayStrategy,
  displayType,
  type CenterKey,
} from "@/lib/hdCore";
import { openCenterQuestionKey } from "@/lib/openCenterQuestions";
import {
  CENTER_READING_ORDER,
  CENTER_SHAPES,
  FIGURE_VIEWBOX,
  SILHOUETTE_D,
  centerFamily,
  normCenter,
  type Pt,
} from "@/lib/bodygraphGeometryV2";
import {
  buildWelcomeStory,
  type AuthorityId,
  type HdTypeId,
  type WelcomeStorySlide,
} from "@/lib/welcomeStoryCopy";
import { HowBaselineWorksMap } from "@/components/HowBaselineWorksMap";

export type ChartWelcomeStoryProps = {
  open: boolean;
  initialSlide?: WelcomeStorySlide;
  onClose: (markSeen?: boolean) => void;
  typeKey: string;
  profileStr: string;
  strategyStr: string;
  authorityStr: string;
  definitionStr: string;
  definedCenters: readonly string[];
  activeChannelCount: number;
  onInspectOpenCenter?: (center: CenterKey) => void;
};

function polyPath(pts: readonly Pt[]): string {
  const first = pts[0];
  if (!first) return "";
  let d = `M${first[0]},${first[1]}`;
  for (let i = 1; i < pts.length; i += 1) {
    const pt = pts[i];
    d += `L${pt[0]},${pt[1]}`;
  }
  return `${d}Z`;
}

function centerFillColor(center: CenterKey): string {
  const fam = centerFamily(center);
  if (fam === "clay") return "var(--energy)";
  if (fam === "sand") return "var(--fact-border)";
  return "var(--growth)";
}

function centerCentroid(pts: readonly Pt[]): Pt {
  if (pts.length === 0) return [312, 443];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return [sx / pts.length, sy / pts.length];
}

function AuraBackdrop({ typeId }: { typeId: HdTypeId }) {
  if (typeId === "projector") {
    return (
      <g aria-hidden="true">
        <circle cx={210} cy={390} r={240} fill="var(--growth)" fillOpacity={0.06} />
        <circle cx={210} cy={390} r={196} fill="none" stroke="var(--growth)" strokeOpacity={0.28} strokeWidth={5} />
        <circle
          cx={210}
          cy={390}
          r={142}
          fill="none"
          stroke="var(--growth)"
          strokeOpacity={0.2}
          strokeWidth={4}
          strokeDasharray="18 16"
        />
        <line x1={210} y1={30} x2={210} y2={112} stroke="var(--energy)" strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" />
        <line
          x1={452}
          y1={390}
          x2={388}
          y2={390}
          stroke="var(--growth)"
          strokeOpacity={0.4}
          strokeWidth={4}
          strokeDasharray="12 12"
          strokeLinecap="round"
        />
        <line
          x1={-26}
          y1={390}
          x2={34}
          y2={390}
          stroke="var(--growth)"
          strokeOpacity={0.4}
          strokeWidth={4}
          strokeDasharray="12 12"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (typeId === "generator") {
    return (
      <g aria-hidden="true">
        <circle cx={210} cy={400} r={250} fill="var(--energy)" fillOpacity={0.07} />
        <circle cx={210} cy={400} r={222} fill="none" stroke="var(--energy)" strokeOpacity={0.34} strokeWidth={5} />
        <circle cx={210} cy={400} r={174} fill="none" stroke="var(--growth)" strokeOpacity={0.26} strokeWidth={4} />
        <circle
          cx={210}
          cy={400}
          r={126}
          fill="none"
          stroke="var(--energy)"
          strokeOpacity={0.24}
          strokeWidth={4}
          strokeDasharray="14 14"
        />
      </g>
    );
  }
  if (typeId === "manifesting_generator") {
    return (
      <g aria-hidden="true">
        <circle cx={210} cy={400} r={248} fill="var(--energy)" fillOpacity={0.08} />
        <circle cx={210} cy={400} r={210} fill="none" stroke="var(--energy)" strokeOpacity={0.38} strokeWidth={5} />
        <circle
          cx={210}
          cy={400}
          r={162}
          fill="none"
          stroke="var(--growth)"
          strokeOpacity={0.28}
          strokeWidth={4}
          strokeDasharray="18 12"
        />
        <g stroke="var(--energy)" strokeOpacity={0.65} strokeWidth={7} strokeLinecap="round">
          <line x1={60} y1={158} x2={30} y2={128} />
          <line x1={360} y1={158} x2={390} y2={128} />
          <line x1={42} y1={598} x2={10} y2={626} />
          <line x1={378} y1={598} x2={410} y2={626} />
        </g>
      </g>
    );
  }
  if (typeId === "manifestor") {
    return (
      <g aria-hidden="true">
        <circle cx={210} cy={390} r={236} fill="var(--fg)" fillOpacity={0.04} />
        <circle cx={210} cy={390} r={222} fill="none" stroke="var(--fg-muted)" strokeOpacity={0.48} strokeWidth={7} />
        <path
          d="M58,210 A238,238 0 0,1 362,210"
          fill="none"
          stroke="var(--energy)"
          strokeOpacity={0.72}
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path
          d="M362,575 A238,238 0 0,1 58,575"
          fill="none"
          stroke="var(--growth)"
          strokeOpacity={0.52}
          strokeWidth={6}
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g aria-hidden="true">
      <circle
        cx={210}
        cy={390}
        r={228}
        fill="none"
        stroke="var(--growth)"
        strokeOpacity={0.42}
        strokeWidth={5}
        strokeDasharray="16 18"
      />
      <circle
        cx={210}
        cy={390}
        r={188}
        fill="none"
        stroke="var(--fg-muted)"
        strokeOpacity={0.22}
        strokeWidth={4}
        strokeDasharray="8 16"
      />
      <circle cx={210} cy={162} r={16} fill="var(--energy)" fillOpacity={0.85} />
      <circle cx={38} cy={390} r={12} fill="var(--canvas)" stroke="var(--growth-text)" strokeWidth={6} />
      <circle cx={382} cy={390} r={12} fill="var(--growth)" fillOpacity={0.78} />
      <circle cx={210} cy={618} r={12} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={6} />
    </g>
  );
}

function MiniBodygraphThumb({
  definedCenters,
  typeId,
}: {
  definedCenters: readonly string[];
  typeId: HdTypeId;
}) {
  const defined = new Set(definedCenters.map(normCenter));
  return (
    <div className="ws-mini-bg-wrap" aria-hidden="true">
      <svg
        width="86"
        height="112"
        viewBox={FIGURE_VIEWBOX}
        focusable="false"
        style={{ display: "block", width: "100%", height: "100%" }}
      >
        <AuraBackdrop typeId={typeId} />
        <path
          d={SILHOUETTE_D}
          fill="var(--fg)"
          fillOpacity={0.06}
          stroke="var(--fg-muted)"
          strokeOpacity={0.4}
          strokeWidth={6}
        />
        {CENTER_READING_ORDER.map((ck) => {
          const isDef = defined.has(ck);
          return (
            <path
              key={ck}
              data-center={ck}
              data-defined={isDef ? "true" : "false"}
              d={polyPath(CENTER_SHAPES[ck] ?? [])}
              fill={isDef ? centerFillColor(ck) : "var(--canvas)"}
              fillOpacity={isDef ? 0.94 : 1}
              stroke={isDef ? "var(--fg)" : "var(--fg-muted)"}
              strokeOpacity={isDef ? 0.32 : 0.75}
              strokeWidth={isDef ? 6 : 8}
              strokeDasharray={isDef ? undefined : "18 14"}
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

function CenterMeter({ definedCenters }: { definedCenters: readonly string[] }) {
  const defined = new Set(definedCenters.map(normCenter));
  return (
    <div className="ws-center-meter" data-testid="welcome-center-meter" aria-hidden="true">
      {CENTER_READING_ORDER.map((ck) => {
        const isDef = defined.has(ck);
        if (isDef) {
          return (
            <span
              key={ck}
              className="ws-center-dot is-defined"
              data-meter-defined="true"
              style={{ backgroundColor: centerFillColor(ck) }}
            />
          );
        }
        return <span key={ck} className="ws-center-dot is-open" data-meter-defined="false" />;
      })}
    </div>
  );
}

function StrategyEmblem({ typeId }: { typeId: HdTypeId }) {
  if (typeId === "projector") {
    return (
      <svg viewBox="0 0 48 48" width={38} height={38} aria-hidden="true">
        <rect x={14} y={10} width={20} height={28} rx={4} fill="var(--canvas)" stroke="var(--growth)" strokeWidth={1.8} />
        <path d="M24,10 L24,38" stroke="var(--growth)" strokeOpacity={0.3} strokeWidth={1.4} strokeDasharray="2.5 2.5" />
        <path
          d="M18,24 L30,24 M26,20 L30,24 L26,28"
          fill="none"
          stroke="var(--energy)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={10} cy={24} r={3} fill="var(--growth)" />
      </svg>
    );
  }
  if (typeId === "generator") {
    return (
      <svg viewBox="0 0 48 48" width={38} height={38} aria-hidden="true">
        <circle cx={24} cy={24} r={14} fill="none" stroke="var(--growth)" strokeOpacity={0.32} strokeWidth={1.5} strokeDasharray="3 3" />
        <circle cx={24} cy={24} r={8.5} fill="var(--energy)" fillOpacity={0.22} stroke="var(--energy)" strokeWidth={1.8} />
        <circle cx={24} cy={24} r={3.8} fill="var(--growth)" />
        <path d="M6,18 Q13,18 17,22" fill="none" stroke="var(--growth)" strokeWidth={1.8} strokeLinecap="round" />
        <path d="M42,30 Q35,30 31,26" fill="none" stroke="var(--energy)" strokeWidth={1.8} strokeLinecap="round" />
      </svg>
    );
  }
  if (typeId === "manifesting_generator") {
    return (
      <svg viewBox="0 0 48 48" width={38} height={38} aria-hidden="true">
        <path d="M8,31 Q20,31 24,18 L39,18" fill="none" stroke="var(--growth)" strokeWidth={2} strokeLinecap="round" />
        <path
          d="M35,14 L39,18 L35,22"
          fill="none"
          stroke="var(--growth)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={24} cy={18} r={4.5} fill="var(--energy)" />
        <path d="M27,29 A10,10 0 0,1 37,29" fill="none" stroke="var(--energy)" strokeWidth={1.7} strokeLinecap="round" />
        <path
          d="M24,35 A16,16 0 0,1 40,35"
          fill="none"
          stroke="var(--energy)"
          strokeOpacity={0.5}
          strokeWidth={1.5}
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (typeId === "manifestor") {
    return (
      <svg viewBox="0 0 48 48" width={38} height={38} aria-hidden="true">
        <path
          d="M10,24 L37,24 M30,17 L37,24 L30,31"
          fill="none"
          stroke="var(--growth)"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22,12 A14,14 0 0,1 22,36"
          fill="none"
          stroke="var(--energy)"
          strokeOpacity={0.65}
          strokeWidth={1.6}
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <circle cx={10} cy={24} r={3.4} fill="var(--energy)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" width={38} height={38} aria-hidden="true">
      <circle cx={24} cy={24} r={15} fill="none" stroke="var(--growth)" strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="3 3.5" />
      <path d="M27,16 A8.5,8.5 0 1,0 31.5,29.5 A6.6,6.6 0 1,1 27,16 Z" fill="var(--growth-text)" />
      <circle cx={24} cy={9} r={2.8} fill="var(--energy)" />
      <circle cx={39} cy={24} r={2.4} fill="var(--growth)" />
      <circle cx={24} cy={39} r={2.4} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={1.5} />
    </svg>
  );
}

function InFlowSignalSvg() {
  return (
    <svg width={28} height={14} viewBox="0 0 28 14" fill="none" aria-hidden="true">
      <path d="M2,10 C8,10 10,3 16,3 C20,3 22,5 26,4" stroke="var(--growth)" strokeWidth={1.9} strokeLinecap="round" />
      <circle cx={25.5} cy={4} r={2} fill="var(--growth)" />
    </svg>
  );
}

function OffTrackSignalSvg() {
  return (
    <svg width={28} height={14} viewBox="0 0 28 14" fill="none" aria-hidden="true">
      <path
        d="M2,8 L7,4 L11,11 L16,3 L21,10 L26,7"
        stroke="var(--energy-ink)"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TipCompassSvg() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx={12} cy={12} r={9} />
      <polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" />
    </svg>
  );
}

function WeekBadgeSvg() {
  return (
    <svg width={32} height={32} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx={7} cy={11} r={2.2} fill="var(--fg-muted)" fillOpacity={0.38} />
      <circle cx={16} cy={11} r={2.2} fill="var(--fg-muted)" fillOpacity={0.38} />
      <circle cx={25} cy={11} r={2.2} fill="var(--fg-muted)" fillOpacity={0.38} />
      <circle cx={7} cy={21} r={2.2} fill="var(--fg-muted)" fillOpacity={0.38} />
      <circle cx={16} cy={21} r={5.4} fill="var(--energy)" fillOpacity={0.22} />
      <circle cx={16} cy={21} r={3} fill="var(--growth)" />
      <circle cx={25} cy={21} r={2.2} fill="var(--fg-muted)" fillOpacity={0.38} />
    </svg>
  );
}

function AuthorityArt({ authorityId }: { authorityId: AuthorityId }) {
  if (authorityId === "emotional") {
    return (
      <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <line x1={20} y1={45} x2={340} y2={45} stroke="var(--fg-muted)" strokeOpacity={0.28} strokeWidth={1.2} strokeDasharray="3 4" />
        <path
          d="M26,46 C52,12 76,12 102,46 C128,78 152,78 178,46 C198,24 218,28 242,45 L312,45"
          fill="none"
          stroke="var(--energy)"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <line x1={242} y1={45} x2={322} y2={45} stroke="var(--growth)" strokeWidth={2.6} strokeLinecap="round" />
        <circle cx={64} cy={20} r={4} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={1.8} />
        <circle cx={140} cy={70} r={4} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={1.8} />
        <circle cx={318} cy={45} r={14} fill="var(--growth)" fillOpacity={0.18} />
        <circle cx={318} cy={45} r={8} fill="var(--growth)" />
        <path
          d="M314.5,45.3 L317,47.8 L321.8,42.8"
          fill="none"
          stroke="var(--fg-inverse)"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (authorityId === "sacral") {
    return (
      <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <circle cx={180} cy={43} r={35} fill="var(--energy)" fillOpacity={0.1} stroke="var(--energy)" strokeOpacity={0.34} strokeWidth={1.2} strokeDasharray="3 4" />
        <circle cx={180} cy={43} r={24} fill="var(--growth)" fillOpacity={0.12} stroke="var(--growth)" strokeOpacity={0.4} strokeWidth={1.4} />
        <path
          d="M68,54 Q124,54 156,43"
          fill="none"
          stroke="var(--fg-muted)"
          strokeOpacity={0.45}
          strokeWidth={1.6}
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <path d="M204,43 Q240,38 282,22" fill="none" stroke="var(--growth)" strokeWidth={2.2} strokeLinecap="round" />
        <path
          d="M275,20 L282,22 L278,28"
          fill="none"
          stroke="var(--growth)"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={180} cy={43} r={11} fill="var(--energy)" />
        <circle cx={180} cy={43} r={4} fill="var(--canvas)" />
      </svg>
    );
  }
  if (authorityId === "splenic") {
    return (
      <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <line x1={28} y1={54} x2={332} y2={54} stroke="var(--growth)" strokeOpacity={0.3} strokeWidth={1.5} strokeLinecap="round" />
        <circle cx={180} cy={42} r={29} fill="none" stroke="var(--growth)" strokeOpacity={0.22} strokeWidth={1.2} strokeDasharray="3 5" />
        <circle cx={180} cy={42} r={19} fill="var(--growth)" fillOpacity={0.12} stroke="var(--growth)" strokeOpacity={0.52} strokeWidth={1.5} />
        <line x1={180} y1={54} x2={180} y2={42} stroke="var(--growth)" strokeWidth={1.8} strokeDasharray="2 2.5" />
        <polygon points="180,29 191,42 180,55 169,42" fill="var(--canvas)" stroke="var(--growth)" strokeWidth={2.1} strokeLinejoin="round" />
        <circle cx={180} cy={42} r={3.6} fill="var(--energy)" />
        <circle cx={102} cy={54} r={3} fill="var(--fg-muted)" fillOpacity={0.35} />
        <circle cx={258} cy={54} r={3} fill="var(--fg-muted)" fillOpacity={0.35} />
      </svg>
    );
  }
  if (authorityId === "ego") {
    return (
      <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <line x1={68} y1={60} x2={292} y2={60} stroke="var(--energy)" strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
        <circle cx={180} cy={44} r={28} fill="var(--energy)" fillOpacity={0.1} />
        <polygon points="180,14 212,60 148,60" fill="var(--canvas)" stroke="var(--energy)" strokeWidth={2.2} strokeLinejoin="round" />
        <circle cx={180} cy={44} r={8} fill="var(--energy)" />
        <circle cx={180} cy={44} r={3} fill="var(--canvas)" />
        <circle cx={108} cy={60} r={3.5} fill="var(--growth)" />
        <circle cx={252} cy={60} r={3.5} fill="var(--growth)" />
      </svg>
    );
  }
  if (authorityId === "self_projected") {
    return (
      <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <polygon
          points="118,22 140,43 118,64 96,43"
          fill="var(--growth)"
          fillOpacity={0.16}
          stroke="var(--growth)"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <circle cx={118} cy={43} r={4.5} fill="var(--energy)" />
        <path d="M154,32 Q166,43 154,54" fill="none" stroke="var(--growth)" strokeWidth={2} strokeLinecap="round" />
        <path d="M168,24 Q188,43 168,62" fill="none" stroke="var(--growth)" strokeOpacity={0.65} strokeWidth={1.8} strokeLinecap="round" />
        <path
          d="M184,18 Q210,43 184,68"
          fill="none"
          stroke="var(--growth)"
          strokeOpacity={0.38}
          strokeWidth={1.6}
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
        <path d="M250,24 A24,24 0 0,0 250,62" fill="none" stroke="var(--energy)" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={242} cy={43} r={5} fill="var(--energy)" fillOpacity={0.85} />
      </svg>
    );
  }
  if (authorityId === "lunar") {
    return (
      <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <path d="M40,56 Q180,10 320,56" fill="none" stroke="var(--fg-muted)" strokeOpacity={0.38} strokeWidth={1.4} strokeDasharray="3 4" />
        <circle cx={62} cy={50} r={8} fill="var(--canvas)" stroke="var(--fg-muted)" strokeWidth={1.6} />
        <circle cx={122} cy={36} r={8.5} fill="var(--canvas)" stroke="var(--growth)" strokeWidth={1.6} />
        <path d="M122,27.5 A8.5,8.5 0 0,1 122,44.5 A5,8.5 0 0,0 122,27.5 Z" fill="var(--growth)" />
        <circle cx={180} cy={30} r={16} fill="var(--energy)" fillOpacity={0.18} />
        <circle cx={180} cy={30} r={10.5} fill="var(--energy)" />
        <circle cx={238} cy={36} r={8.5} fill="var(--canvas)" stroke="var(--growth)" strokeWidth={1.6} />
        <path d="M238,27.5 A8.5,8.5 0 0,0 238,44.5 A5,8.5 0 0,1 238,27.5 Z" fill="var(--growth)" />
        <circle cx={298} cy={50} r={9} fill="var(--growth)" />
        <path
          d="M294.5,50.3 L297,52.8 L301.8,47.8"
          fill="none"
          stroke="var(--fg-inverse)"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 86" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path d="M118,22 A28,28 0 0,0 118,64" fill="none" stroke="var(--energy)" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />
      <path
        d="M134,30 A16,16 0 0,0 134,56"
        fill="none"
        stroke="var(--growth)"
        strokeOpacity={0.55}
        strokeWidth={1.6}
        strokeDasharray="2.5 3"
        strokeLinecap="round"
      />
      <path d="M242,22 A28,28 0 0,1 242,64" fill="none" stroke="var(--energy)" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />
      <path
        d="M226,30 A16,16 0 0,1 226,56"
        fill="none"
        stroke="var(--growth)"
        strokeOpacity={0.55}
        strokeWidth={1.6}
        strokeDasharray="2.5 3"
        strokeLinecap="round"
      />
      <polygon points="180,19 204,43 180,67 156,43" fill="var(--canvas)" stroke="var(--growth)" strokeWidth={2.1} strokeLinejoin="round" />
      <polygon points="180,31 192,43 180,55 168,43" fill="var(--growth)" fillOpacity={0.22} />
      <circle cx={180} cy={43} r={4} fill="var(--growth)" />
    </svg>
  );
}

function OpenAntennaSvg({
  keyOpenCenter,
  definedCenters,
}: {
  keyOpenCenter: CenterKey;
  definedCenters: readonly string[];
}) {
  const defined = new Set(definedCenters.map(normCenter));
  const targetPts = CENTER_SHAPES[keyOpenCenter] ?? CENTER_SHAPES.Heart ?? [[312, 443]];
  const [cx, cy] = centerCentroid(targetPts);
  return (
    <svg
      width={74}
      height={100}
      viewBox={FIGURE_VIEWBOX}
      focusable="false"
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      <path
        d={SILHOUETTE_D}
        fill="var(--fg)"
        fillOpacity={0.05}
        stroke="var(--fg-muted)"
        strokeOpacity={0.28}
        strokeWidth={6}
      />
      <g fill="none" stroke="var(--energy)" strokeLinecap="round">
        <circle cx={cx} cy={cy} r={66} strokeOpacity={0.72} strokeWidth={6} />
        <circle cx={cx} cy={cy} r={110} strokeOpacity={0.46} strokeWidth={5} strokeDasharray="18 12" />
        <circle cx={cx} cy={cy} r={158} strokeOpacity={0.26} strokeWidth={4} strokeDasharray="14 18" />
      </g>
      {CENTER_READING_ORDER.map((ck) => {
        const isTarget = ck === keyOpenCenter;
        const isDef = defined.has(ck);
        if (isTarget) {
          return (
            <path
              key={ck}
              data-antenna-center={ck}
              d={polyPath(CENTER_SHAPES[ck] ?? [])}
              fill="var(--energy)"
              fillOpacity={0.96}
              stroke="var(--energy-ink)"
              strokeWidth={10}
              strokeLinejoin="round"
            />
          );
        }
        return (
          <path
            key={ck}
            data-center={ck}
            d={polyPath(CENTER_SHAPES[ck] ?? [])}
            fill={isDef ? "var(--fg-muted)" : "var(--canvas)"}
            fillOpacity={isDef ? 0.24 : 0.7}
            stroke="var(--fg-muted)"
            strokeOpacity={0.32}
            strokeWidth={6}
            strokeDasharray={isDef ? undefined : "18 14"}
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

export function ChartWelcomeStory({
  open,
  initialSlide = 0,
  onClose,
  typeKey,
  profileStr,
  strategyStr,
  authorityStr,
  definitionStr,
  definedCenters,
  activeChannelCount,
  onInspectOpenCenter,
}: ChartWelcomeStoryProps) {
  const { t, locale } = useI18n();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [slide, setSlide] = useState<WelcomeStorySlide>(initialSlide);
  const [seenOpen, setSeenOpen] = useState(open);

  if (seenOpen !== open) {
    setSeenOpen(open);
    if (open) {
      setSlide(initialSlide);
    }
  }

  useDialogFocusReturn(open);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [open, slide]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose(true);
      } else if (event.key === "ArrowRight") {
        setSlide((prev) => (prev < 2 ? ((prev + 1) as WelcomeStorySlide) : prev));
      } else if (event.key === "ArrowLeft") {
        setSlide((prev) => (prev > 0 ? ((prev - 1) as WelcomeStorySlide) : prev));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const model = buildWelcomeStory({
    typeKey,
    authorityStr,
    definedCenters,
    locale,
  });

  const openCenterName = displayCenter(model.keyOpenCenter, locale);
  const openQKey = openCenterQuestionKey(model.keyOpenCenter);
  const openQuestion = openQKey ? t(openQKey) : "";
  const statsText =
    activeChannelCount === 1
      ? t("welcome.story.statsLineOneChannel", {
          def: model.defCount,
          open: model.openCount,
        })
      : t("welcome.story.statsLine", {
          def: model.defCount,
          open: model.openCount,
          channels: activeChannelCount,
        });

  const stepTabs: Array<{ id: WelcomeStorySlide; label: string }> = [
    { id: 0, label: t("welcome.story.step1Tab") },
    { id: 1, label: t("welcome.story.step2Tab") },
    { id: 2, label: t("welcome.story.step3Tab") },
  ];

  const kickerText =
    slide === 0
      ? t("welcome.story.kicker1")
      : slide === 1
        ? t("welcome.story.kicker2")
        : t("welcome.story.kicker3");

  return (
    <div
      className="ws-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(true);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="welcome-story-dialog"
        className="ws-dialog"
      >
        <div className="ws-header">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                {kickerText}
              </p>
              <h2 id={titleId} className="display-serif mt-0.5 text-[22px] font-medium leading-tight text-fg">
                {t("welcome.story.dialogLabel")}
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label={t("welcome.story.close")}
              data-testid="welcome-story-close"
              onClick={() => onClose(true)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-fg transition hover:border-growth"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="ws-step-rail" role="tablist" aria-label={t("welcome.story.dialogLabel")}>
            {stepTabs.map((item, idx) => {
              const active = slide === item.id;
              const done = slide > item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  data-testid={`welcome-story-step-${item.id}`}
                  onClick={() => setSlide(item.id)}
                  onKeyDown={(e) => {
                    let nextIdx: number | null = null;
                    if (e.key === "ArrowRight") {
                      nextIdx = (idx + 1) % stepTabs.length;
                    } else if (e.key === "ArrowLeft") {
                      nextIdx = (idx - 1 + stepTabs.length) % stepTabs.length;
                    } else if (e.key === "Home") {
                      nextIdx = 0;
                    } else if (e.key === "End") {
                      nextIdx = stepTabs.length - 1;
                    }
                    if (nextIdx === null) return;
                    e.preventDefault();
                    e.stopPropagation();
                    const nextItem = stepTabs[nextIdx];
                    if (nextItem) {
                      setSlide(nextItem.id);
                      tabRefs.current[nextIdx]?.focus();
                    }
                  }}
                  className={`ws-step-pill${active ? " is-active" : done ? " is-done" : ""}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div ref={scrollRef} className="ws-scroll">
          {slide === 0 ? (
            <div data-testid="welcome-story-slide-0" className="space-y-3">
              <div className="ws-hero-band">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full border border-growth bg-canvas px-2.5 py-0.5 text-xs font-semibold text-growth-ink">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{displayDefinition(definitionStr, locale) || displayType(typeKey, locale)}</span>
                    </span>
                    <h3 className="display-serif mt-2 break-words text-[24px] font-medium leading-[1.16] text-fg">
                      {displayType(typeKey, locale)}
                      {profileStr ? (
                        <span className="ml-1.5 text-[18px] font-normal text-fg-secondary">
                          {profileStr}
                        </span>
                      ) : null}
                    </h3>
                    <CenterMeter definedCenters={definedCenters} />
                    <p className="mt-1.5 text-xs font-medium text-fg-secondary">{statsText}</p>
                  </div>
                  <MiniBodygraphThumb definedCenters={definedCenters} typeId={model.typeId} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-fg">{model.auraLine}</p>
              </div>

              <div className="ws-strategy-box">
                <div className="ws-strategy-icon-box" aria-hidden="true">
                  <StrategyEmblem typeId={model.typeId} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                    {t("welcome.story.yourMoveLabel")} · {displayStrategy(strategyStr, locale)}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-fg-secondary">
                    {model.strategyAction}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="ws-compass-flow">
                  <div className="ws-compass-top-row">
                    <p className="text-xs font-semibold text-growth">
                      {t("welcome.story.inFlow")}
                    </p>
                    <InFlowSignalSvg />
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-fg">
                    {model.compass.inFlowLabel}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-fg-secondary">
                    {model.compass.inFlowDesc}
                  </p>
                </div>
                <div className="ws-compass-off">
                  <div className="ws-compass-top-row">
                    <p className="text-xs font-semibold text-energy-ink">
                      {t("welcome.story.offTrack")}
                    </p>
                    <OffTrackSignalSvg />
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-fg">
                    {model.compass.offTrackLabel}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-fg-secondary">
                    {model.compass.offTrackDesc}
                  </p>
                </div>
              </div>

              <div className="ws-tip-pill">
                <TipCompassSvg />
                <span>{model.compassTip}</span>
              </div>
            </div>
          ) : null}

          {slide === 1 ? (
            <div data-testid="welcome-story-slide-1" className="space-y-3">
              <div className="ws-auth-card">
                <div className="ws-auth-art" aria-hidden="true">
                  <AuthorityArt authorityId={model.authorityId} />
                </div>
                <div className="ws-auth-body">
                  <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                    {displayAuthority(authorityStr, locale)}
                  </p>
                  <h3 className="display-serif text-[23px] font-medium leading-tight text-fg">
                    {model.decisionTitle}
                  </h3>
                  <p className="text-sm leading-relaxed text-fg-secondary">
                    {model.decisionBody}
                  </p>
                </div>
              </div>

              <div className="ws-test-box">
                <div className="ws-test-badge" aria-hidden="true">
                  <WeekBadgeSvg />
                </div>
                <p className="flex-1 text-[13px] leading-[1.48]">
                  <strong className="font-semibold">{t("welcome.story.testThisWeek")}</strong>{" "}
                  {model.testThisWeek}
                </p>
              </div>

              <div className="ws-antenna-box">
                <div className="ws-antenna-copy">
                  <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                    {t("welcome.story.openAntennaKicker", { center: openCenterName })}
                  </p>
                  <p className="display-serif text-[18px] font-medium leading-snug text-fg">
                    &ldquo;{openQuestion}&rdquo;
                  </p>
                  <p className="text-xs leading-relaxed text-fg-secondary">
                    {t("welcome.story.openAntennaNote")}
                  </p>
                  {onInspectOpenCenter ? (
                    <div>
                      <button
                        type="button"
                        data-testid="welcome-story-inspect-center"
                        onClick={() => onInspectOpenCenter(model.keyOpenCenter)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-energy bg-canvas px-3.5 text-xs font-semibold text-energy-ink transition hover:opacity-90"
                      >
                        <span>{t("welcome.story.seeCenterOnChart")}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="ws-antenna-bg-wrap" aria-hidden="true">
                  <OpenAntennaSvg keyOpenCenter={model.keyOpenCenter} definedCenters={definedCenters} />
                </div>
              </div>
            </div>
          ) : null}

          {slide === 2 ? (
            <div data-testid="welcome-story-slide-2" className="space-y-3">
              <div className="px-0.5">
                <h3 className="display-serif text-[23px] font-medium leading-tight text-fg">
                  {t("welcome.map.headline")}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-fg-secondary">
                  {t("welcome.map.subtitle")}
                </p>
              </div>
              <HowBaselineWorksMap
                variant="story"
                onNavigate={() => onClose(true)}
                onStayOnChart={() => onClose(true)}
              />
            </div>
          ) : null}
        </div>

        <div className="ws-footer">
          {slide === 0 ? (
            <button
              type="button"
              data-testid="welcome-story-skip"
              onClick={() => onClose(true)}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-fg-secondary hover:text-fg"
            >
              {t("welcome.story.skip")}
            </button>
          ) : (
            <button
              type="button"
              data-testid="welcome-story-back"
              onClick={() => setSlide((prev) => (prev > 0 ? ((prev - 1) as WelcomeStorySlide) : prev))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-canvas px-3.5 text-sm font-medium text-fg transition hover:border-growth"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t("welcome.story.back")}</span>
            </button>
          )}

          {slide < 2 ? (
            <button
              type="button"
              data-testid="welcome-story-next"
              onClick={() => setSlide((prev) => (prev < 2 ? ((prev + 1) as WelcomeStorySlide) : prev))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-growth px-5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
            >
              <span>{t("welcome.story.next")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                data-testid="welcome-story-explore-chart"
                onClick={() => onClose(true)}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-canvas px-3.5 text-sm font-medium text-fg transition hover:border-growth"
              >
                {t("welcome.story.keepExploring")}
              </button>
              <Link
                href="/transits"
                data-testid="welcome-story-go-today"
                onClick={() => onClose(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
              >
                <span>{t("welcome.story.goToday")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
