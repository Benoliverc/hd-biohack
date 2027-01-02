"use client";

import { useId } from "react";
import type { Locale } from "@/lib/i18n/types";
import type { TryAuthorityKind, TryTypeKey } from "@/lib/tryChartCopy";

/** Subtle editorial aura backdrop tailored to each of the 5 Human Design Types. */
export function TryHeroAuraSvg({ typeKey }: { typeKey: TryTypeKey }) {
  if (typeKey === "projector") {
    return (
      <svg viewBox="0 0 260 220" className="h-full w-full" aria-hidden="true">
        <g fill="none" stroke="var(--growth)" strokeOpacity={0.22}>
          <circle cx={195} cy={95} r={46} strokeWidth={1.5} />
          <circle cx={195} cy={95} r={82} strokeWidth={1.2} strokeDasharray="5 7" />
          <circle cx={195} cy={95} r={118} strokeWidth={1} />
          <line x1={195} y1={95} x2={72} y2={28} strokeWidth={1.2} />
          <line x1={195} y1={95} x2={60} y2={108} strokeWidth={1.2} />
          <line x1={195} y1={95} x2={90} y2={188} strokeWidth={1.2} />
        </g>
        <circle cx={195} cy={95} r={22} fill="var(--growth)" fillOpacity={0.1} />
      </svg>
    );
  }
  if (typeKey === "generator") {
    return (
      <svg viewBox="0 0 260 220" className="h-full w-full" aria-hidden="true">
        <circle cx={190} cy={110} r={108} fill="var(--energy)" fillOpacity={0.06} />
        <circle cx={190} cy={110} r={78} fill="none" stroke="var(--energy)" strokeOpacity={0.28} strokeWidth={1.5} />
        <circle cx={190} cy={110} r={50} fill="none" stroke="var(--energy)" strokeOpacity={0.34} strokeWidth={1.5} />
        <circle cx={190} cy={110} r={24} fill="var(--energy)" fillOpacity={0.16} />
      </svg>
    );
  }
  if (typeKey === "manifesting_generator") {
    return (
      <svg viewBox="0 0 260 220" className="h-full w-full" aria-hidden="true">
        <circle cx={192} cy={104} r={76} fill="none" stroke="var(--energy)" strokeOpacity={0.24} strokeWidth={1.5} />
        <circle cx={192} cy={104} r={48} fill="none" stroke="var(--growth)" strokeOpacity={0.28} strokeWidth={1.4} strokeDasharray="4 6" />
        <path d="M58 152 Q128 106 218 52" fill="none" stroke="var(--energy)" strokeOpacity={0.28} strokeWidth={1.8} strokeLinecap="round" />
        <circle cx={218} cy={52} r={8} fill="var(--growth)" fillOpacity={0.22} />
      </svg>
    );
  }
  if (typeKey === "manifestor") {
    return (
      <svg viewBox="0 0 260 220" className="h-full w-full" aria-hidden="true">
        <g fill="none" stroke="var(--energy)" strokeOpacity={0.28} strokeWidth={1.8} strokeLinecap="round">
          <path d="M55 155 Q130 105 225 48" />
          <path d="M75 182 Q155 130 245 78" strokeOpacity={0.2} />
          <path d="M40 120 Q118 76 205 22" strokeOpacity={0.18} strokeDasharray="6 8" />
        </g>
        <circle cx={215} cy={54} r={10} fill="var(--energy)" fillOpacity={0.24} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 220" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke="var(--energy)" strokeOpacity={0.28}>
        <ellipse cx={185} cy={110} rx={88} ry={62} strokeWidth={1.3} transform="rotate(-18 185 110)" />
        <ellipse cx={185} cy={110} rx={56} ry={38} strokeWidth={1.2} strokeDasharray="5 6" transform="rotate(14 185 110)" />
      </g>
      <path d="M196 74 A26 26 0 1 0 196 122 A19 19 0 1 1 196 74 Z" fill="var(--energy)" fillOpacity={0.18} />
    </svg>
  );
}

/** Beginner-friendly decision rhythm SVG covering all 7 Human Design Authorities. */
export function TryAuthorityGraphic({
  kind,
  locale,
}: {
  kind: TryAuthorityKind;
  locale: Locale;
}) {
  const nl = locale === "nl";
  const es = (locale as string) === "es";
  if (kind === "emotional") {
    return (
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
        <line x1={16} y1={54} x2={304} y2={54} stroke="var(--border)" strokeWidth={1.5} strokeDasharray="4 5" />
        <path
          d="M16 54 C52 12, 88 12, 124 54 C160 96, 196 96, 232 54 C256 26, 276 42, 304 52"
          fill="none"
          stroke="var(--energy)"
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <circle cx={70} cy={22} r={4.5} fill="var(--energy)" />
        <text x={70} y={13} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
          {nl ? "Piek" : es ? "Alto" : "High"}
        </text>
        <circle cx={178} cy={86} r={4.5} fill="var(--energy)" />
        <text x={178} y={99} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
          {nl ? "Dal" : es ? "Bajo" : "Low"}
        </text>
        <circle cx={232} cy={54} r={6.5} fill="var(--growth)" />
        <text x={272} y={34} textAnchor="middle" fill="var(--growth-text)" fontSize={12} fontWeight={700}>
          {nl ? "Helder ✓" : es ? "Calma ✓" : "Calm ✓"}
        </text>
      </svg>
    );
  }
  if (kind === "sacral") {
    return (
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
        <circle cx={80} cy={50} r={38} fill="var(--energy)" fillOpacity={0.1} />
        <circle cx={80} cy={50} r={26} fill="none" stroke="var(--energy)" strokeWidth={2} opacity={0.65} />
        <circle cx={80} cy={50} r={14} fill="var(--energy)" />
        <path
          d="M134 50 L166 50 L176 28 L190 72 L202 36 L214 50 L294 50"
          fill="none"
          stroke="var(--growth)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x={234} y={26} textAnchor="middle" fill="var(--growth-text)" fontSize={12} fontWeight={700}>
          {nl ? "Direct buikgevoel" : es ? "Respuesta inmediata" : "Instant gut pulse"}
        </text>
      </svg>
    );
  }
  if (kind === "splenic") {
    return (
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
        <path
          d="M18 68 L112 68 L134 22 L154 68 L302 68"
          fill="none"
          stroke="var(--growth)"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={134} cy={22} r={6} fill="var(--energy)" />
        <text x={218} y={34} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
          {nl ? "Eén stil signaal" : es ? "Una señal sutil" : "One quiet nudge"}
        </text>
      </svg>
    );
  }
  if (kind === "ego") {
    return (
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
        <path
          d="M28 62 L110 62 L145 36 L195 36 L230 62 L292 62"
          fill="none"
          stroke="var(--energy)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={170} cy={36} r={7} fill="var(--growth)" />
        <text x={170} y={20} textAnchor="middle" fill="var(--growth-text)" fontSize={12} fontWeight={700}>
          {nl ? "Oprecht ja" : es ? "Un sí sincero" : "Wholehearted yes"}
        </text>
      </svg>
    );
  }
  if (kind === "self_projected") {
    return (
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
        <circle cx={88} cy={52} r={22} fill="none" stroke="var(--growth)" strokeWidth={2.4} />
        <path d="M126 38 Q144 52 126 66" fill="none" stroke="var(--energy)" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M142 28 Q170 52 142 76" fill="none" stroke="var(--energy)" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
        <circle cx={216} cy={52} r={16} fill="var(--growth)" fillOpacity={0.18} stroke="var(--growth)" strokeWidth={1.8} />
        <text x={216} y={90} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
          {nl ? "Hardop helderheid" : es ? "Claridad en voz alta" : "Clarity spoken aloud"}
        </text>
      </svg>
    );
  }
  if (kind === "mental") {
    return (
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
        <circle cx={72} cy={50} r={18} fill="var(--growth)" fillOpacity={0.14} stroke="var(--growth)" strokeWidth={2} />
        <circle cx={160} cy={50} r={22} fill="var(--energy)" fillOpacity={0.16} stroke="var(--energy)" strokeWidth={2} />
        <circle cx={248} cy={50} r={18} fill="var(--growth)" fillOpacity={0.14} stroke="var(--growth)" strokeWidth={2} />
        <line x1={92} y1={50} x2={136} y2={50} stroke="var(--border)" strokeWidth={2} strokeDasharray="4 4" />
        <line x1={184} y1={50} x2={228} y2={50} stroke="var(--border)" strokeWidth={2} strokeDasharray="4 4" />
        <text x={160} y={92} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
          {nl ? "Verschillende ruimtes" : es ? "Espacios y contraste" : "Calm rooms & friends"}
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden="true">
      <path d="M36 74 Q160 6 284 74" fill="none" stroke="var(--energy)" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
      <circle cx={36} cy={74} r={5} fill="var(--border)" />
      <circle cx={102} cy={40} r={6} fill="var(--energy)" fillOpacity={0.5} />
      <circle cx={160} cy={28} r={8} fill="var(--energy)" />
      <circle cx={222} cy={42} r={6} fill="var(--energy)" fillOpacity={0.5} />
      <circle cx={284} cy={74} r={7} fill="var(--growth)" />
      <text x={40} y={94} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12}>
        {nl ? "Dag 1" : es ? "Día 1" : "Day 1"}
      </text>
      <text x={274} y={94} textAnchor="middle" fill="var(--growth-text)" fontSize={12} fontWeight={700}>
        {nl ? "Dag 28 ✓" : es ? "Día 28 ✓" : "Day 28 ✓"}
      </text>
    </svg>
  );
}

/** Soft, compact overlapping aura orbs for the understated Soul preview. */
export function TrySoulOrbsSvg({
  youLabel,
  partnerLabel,
  bridges,
  orbsLabel,
}: {
  youLabel: string;
  partnerLabel: string;
  bridges: number;
  orbsLabel: string;
}) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 260 176"
      className="h-auto w-full max-w-[215px]"
      role="img"
      aria-label={`${youLabel} & ${partnerLabel}`}
    >
      <defs>
        <radialGradient id={`${uid}-you`} cx="42%" cy="42%" r="58%">
          <stop offset="0%" stopColor="var(--growth)" stopOpacity={0.38} />
          <stop offset="100%" stopColor="var(--growth)" stopOpacity={0.06} />
        </radialGradient>
        <radialGradient id={`${uid}-them`} cx="58%" cy="42%" r="58%">
          <stop offset="0%" stopColor="var(--try-soul-accent)" stopOpacity={0.42} />
          <stop offset="100%" stopColor="var(--try-soul-accent)" stopOpacity={0.08} />
        </radialGradient>
      </defs>
      <path
        d="M92 66 Q130 34 168 66"
        fill="none"
        stroke="var(--try-soul-accent)"
        strokeWidth={1.2}
        strokeDasharray="3 5"
        opacity={0.55}
      />
      <circle
        cx={92}
        cy={86}
        r={56}
        fill={`url(#${uid}-you)`}
        stroke="var(--growth)"
        strokeOpacity={0.42}
        strokeWidth={1.2}
        className="try-orb-a"
      />
      <circle
        cx={168}
        cy={86}
        r={56}
        fill={`url(#${uid}-them)`}
        stroke="var(--try-soul-accent)"
        strokeOpacity={0.45}
        strokeWidth={1.2}
        className="try-orb-b"
      />
      <text x={69} y={90} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
        {youLabel}
      </text>
      <text x={191} y={90} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
        {partnerLabel}
      </text>
      <circle cx={130} cy={86} r={13} fill="var(--try-soul-pill)" stroke="var(--try-soul-border)" strokeWidth={1.2} />
      <text x={130} y={90} textAnchor="middle" fill="var(--try-soul-ink)" fontSize={12} fontWeight={700}>
        {bridges}
      </text>
      <text x={130} y={166} textAnchor="middle" fill="var(--fg-muted)" fontSize={12} fontWeight={500}>
        {orbsLabel}
      </text>
    </svg>
  );
}

export function TrySkyHorizonSvg({ moonLabel }: { moonLabel: string }) {
  return (
    <svg viewBox="0 0 380 68" className="block h-auto w-full" aria-hidden="true">
      <path d="M14 54 Q190 -4 366 54" fill="none" stroke="var(--border)" strokeWidth={2} />
      <path d="M14 54 Q118 14 210 26" fill="none" stroke="var(--energy)" strokeWidth={3} strokeLinecap="round" />
      <circle cx={210} cy={26} r={8} fill="var(--energy)" />
      <circle cx={210} cy={26} r={14} fill="var(--energy)" fillOpacity={0.2} />
      <text x={210} y={56} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12} fontWeight={600}>
        {moonLabel}
      </text>
    </svg>
  );
}

export function TryProtocolsCurveSvg({ locale }: { locale: Locale }) {
  const nl = locale === "nl";
  const es = (locale as string) === "es";
  return (
    <svg viewBox="0 0 380 62" className="block h-auto w-full" aria-hidden="true">
      <path d="M18 46 Q95 8 190 28 T362 44" fill="none" stroke="var(--growth)" strokeWidth={3} strokeLinecap="round" />
      <circle cx={56} cy={30} r={5} fill="var(--growth)" />
      <circle cx={190} cy={28} r={5} fill="var(--energy)" />
      <circle cx={326} cy={40} r={5} fill="var(--energy)" fillOpacity={0.65} />
      <text x={56} y={54} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12}>
        {nl ? "Ochtend" : es ? "Mañana" : "Morning"}
      </text>
      <text x={190} y={54} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12}>
        {nl ? "Middag" : es ? "Mediodía" : "Midday"}
      </text>
      <text x={326} y={54} textAnchor="middle" fill="var(--fg-secondary)" fontSize={12}>
        {nl ? "Avond" : es ? "Noche" : "Evening"}
      </text>
    </svg>
  );
}
