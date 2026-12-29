"use client";

import { Fragment, useId } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export type HowBaselineWorksMapProps = {
  variant: "story" | "settings";
  onNavigate?: () => void;
  onStayOnChart?: () => void;
};

function TodayMapArt({ sunGradId, glowGradId }: { sunGradId: string; glowGradId: string }) {
  return (
    <svg viewBox="0 0 240 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id={sunGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.34} />
          <stop offset="100%" stopColor="var(--energy)" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--growth)" stopOpacity={0.28} />
          <stop offset="100%" stopColor="var(--growth)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <path d="M12,68 Q120,50 228,68" fill="none" stroke="var(--growth)" strokeOpacity={0.24} strokeWidth={1.25} />
      <path
        d="M36,52 Q120,6 204,52"
        fill="none"
        stroke="var(--fg-muted)"
        strokeOpacity={0.45}
        strokeWidth={1.2}
        strokeDasharray="2.5 4.5"
      />
      <circle cx={76} cy={29} r={20} fill={`url(#${sunGradId})`} />
      <g stroke="var(--energy)" strokeWidth={1.6} strokeLinecap="round">
        <line x1={76} y1={13} x2={76} y2={16.5} />
        <line x1={76} y1={41.5} x2={76} y2={45} />
        <line x1={60} y1={29} x2={63.5} y2={29} />
        <line x1={88.5} y1={29} x2={92} y2={29} />
        <line x1={64.7} y1={17.7} x2={67.2} y2={20.2} />
        <line x1={84.8} y1={37.8} x2={87.3} y2={40.3} />
        <line x1={87.3} y1={17.7} x2={84.8} y2={20.2} />
        <line x1={67.2} y1={37.8} x2={64.7} y2={40.3} />
      </g>
      <circle cx={76} cy={29} r={8.2} fill="var(--energy)" />
      <circle
        cx={164}
        cy={29}
        r={14}
        fill="none"
        stroke="var(--growth)"
        strokeOpacity={0.2}
        strokeWidth={1}
        strokeDasharray="2 3"
      />
      <path
        d="M167.5,20.5 A9,9 0 1,0 172.5,35.5 A7,7 0 1,1 167.5,20.5 Z"
        fill="var(--growth-text)"
      />
      <circle cx={176} cy={20} r={1.6} fill="var(--energy)" />
      <circle cx={152} cy={18} r={1.3} fill="var(--growth-text)" fillOpacity={0.7} />
      <line
        x1={120}
        y1={29}
        x2={120}
        y2={39}
        stroke="var(--growth-text)"
        strokeWidth={1.4}
        strokeDasharray="2.5 2.5"
        strokeOpacity={0.7}
      />
      <circle cx={120} cy={29} r={2.8} fill="var(--canvas)" stroke="var(--growth-text)" strokeWidth={1.5} />
      <circle cx={120} cy={52} r={22} fill={`url(#${glowGradId})`} />
      <circle cx={120} cy={52} r={12.5} fill="var(--growth)" />
      <path
        d="M114.6,52.4 L118.4,56 L125.6,48.2"
        fill="none"
        stroke="var(--fg-inverse)"
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProtocolsMapArt({ fillGradId }: { fillGradId: string }) {
  return (
    <svg viewBox="0 0 240 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id={fillGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--energy)" stopOpacity={0.26} />
          <stop offset="100%" stopColor="var(--energy)" stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <path d="M18,58 C52,58 66,24 120,24 C174,24 188,58 222,58 L222,68 L18,68 Z" fill={`url(#${fillGradId})`} />
      <g stroke="var(--fact-border)" strokeWidth={1.2} strokeOpacity={0.58} strokeLinecap="round">
        <line x1={36} y1={62} x2={36} y2={67} />
        <line x1={64} y1={53} x2={64} y2={67} />
        <line x1={92} y1={36} x2={92} y2={67} />
        <line x1={120} y1={35} x2={120} y2={67} />
        <line x1={148} y1={36} x2={148} y2={67} />
        <line x1={176} y1={53} x2={176} y2={67} />
        <line x1={204} y1={62} x2={204} y2={67} />
      </g>
      <line x1={14} y1={67} x2={226} y2={67} stroke="var(--fact-border)" strokeWidth={1.1} strokeOpacity={0.55} />
      <path
        d="M18,58 C52,58 66,24 120,24 C174,24 188,58 222,58"
        fill="none"
        stroke="var(--energy)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <circle cx={54} cy={46} r={8.5} fill="var(--energy)" />
      <path
        d="M50.5,46.3 L53,48.8 L57.7,43.8"
        fill="none"
        stroke="var(--canvas)"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={120} cy={24} r={14} fill="var(--energy)" fillOpacity={0.16} />
      <circle cx={120} cy={24} r={9} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={2.2} />
      <circle cx={120} cy={24} r={3.4} fill="var(--energy)" />
      <circle cx={186} cy={46} r={8.5} fill="var(--fact-border)" />
      <path
        d="M187.5,41.6 A4.8,4.8 0 1,0 190.4,49.8 A3.8,3.8 0 1,1 187.5,41.6 Z"
        fill="var(--canvas)"
      />
    </svg>
  );
}

function ChartMapArt() {
  return (
    <svg viewBox="0 0 240 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <circle
        cx={120}
        cy={40}
        r={33}
        fill="none"
        stroke="var(--ms-border, #bdb5e8)"
        strokeWidth={1}
        strokeDasharray="2.5 3.5"
        strokeOpacity={0.7}
      />
      <circle cx={120} cy={40} r={24} fill="none" stroke="var(--ms-ink, #2c2568)" strokeWidth={0.9} strokeOpacity={0.18} />
      <g stroke="var(--ms-ink, #2c2568)" strokeOpacity={0.35} strokeWidth={1.4} strokeLinecap="round">
        <line x1={120} y1={15} x2={120} y2={66} />
        <line x1={99} y1={49} x2={120} y2={42} />
        <line x1={141} y1={49} x2={120} y2={42} />
        <line x1={120} y1={53} x2={99} y2={49} />
        <line x1={120} y1={53} x2={141} y2={49} />
      </g>
      <polygon
        points="120,8 126.5,16.5 113.5,16.5"
        fill="var(--canvas)"
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1.3}
        strokeOpacity={0.65}
        strokeLinejoin="round"
      />
      <polygon
        points="113.5,20 126.5,20 120,28.5"
        fill="var(--ms-ink, #2c2568)"
        fillOpacity={0.86}
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <rect
        x={114.5}
        y={31.5}
        width={11}
        height={8}
        rx={1.2}
        fill="var(--canvas)"
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1.3}
        strokeOpacity={0.75}
      />
      <polygon
        points="120,42 126,47.5 120,53 114,47.5"
        fill="var(--growth)"
        fillOpacity={0.9}
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1}
        strokeLinejoin="round"
      />
      <polygon
        points="94,43 104,49.5 94,56"
        fill="var(--energy)"
        fillOpacity={0.88}
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1}
        strokeLinejoin="round"
      />
      <polygon
        points="146,43 146,56 136,49.5"
        fill="var(--canvas)"
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1.2}
        strokeOpacity={0.65}
        strokeLinejoin="round"
      />
      <rect
        x={114.5}
        y={55.5}
        width={11}
        height={7.5}
        rx={1.2}
        fill="var(--fact-border)"
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1}
        strokeOpacity={0.55}
      />
      <rect
        x={114.5}
        y={65.5}
        width={11}
        height={7}
        rx={1.2}
        fill="var(--ms-soft, #eeecfb)"
        stroke="var(--ms-ink, #2c2568)"
        strokeWidth={1.2}
        strokeOpacity={0.7}
      />
      <g>
        <rect x={44} y={18} width={24} height={16} rx={8} fill="var(--canvas)" stroke="var(--ms-border, #bdb5e8)" strokeWidth={1.2} />
        <path
          d="M61,26 L51,26 M54.5,22.5 L51,26 L54.5,29.5"
          fill="none"
          stroke="var(--ms-ink, #2c2568)"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x={44} y={46} width={24} height={16} rx={8} fill="var(--canvas)" stroke="var(--ms-border, #bdb5e8)" strokeWidth={1.2} />
        <path
          d="M51,54 L61,54 M57.5,50.5 L61,54 L57.5,57.5"
          fill="none"
          stroke="var(--ms-ink, #2c2568)"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x={172} y={18} width={24} height={16} rx={8} fill="var(--canvas)" stroke="var(--ms-border, #bdb5e8)" strokeWidth={1.2} />
        <path
          d="M179,26 L189,26 M185.5,22.5 L189,26 L185.5,29.5"
          fill="none"
          stroke="var(--ms-ink, #2c2568)"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x={172} y={46} width={24} height={16} rx={8} fill="var(--canvas)" stroke="var(--ms-border, #bdb5e8)" strokeWidth={1.2} />
        <path
          d="M189,54 L179,54 M182.5,50.5 L179,54 L182.5,57.5"
          fill="none"
          stroke="var(--ms-ink, #2c2568)"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

function SoulMapArt() {
  return (
    <svg viewBox="0 0 240 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <circle cx={95} cy={40} r={31} fill="var(--growth)" fillOpacity={0.11} stroke="var(--growth)" strokeOpacity={0.34} strokeWidth={1.2} />
      <circle
        cx={95}
        cy={40}
        r={21.5}
        fill="none"
        stroke="var(--growth)"
        strokeOpacity={0.38}
        strokeWidth={1.1}
        strokeDasharray="2.5 3.5"
      />
      <circle cx={145} cy={40} r={31} fill="var(--energy)" fillOpacity={0.14} stroke="var(--energy)" strokeOpacity={0.44} strokeWidth={1.2} />
      <circle
        cx={145}
        cy={40}
        r={21.5}
        fill="none"
        stroke="var(--energy)"
        strokeOpacity={0.48}
        strokeWidth={1.1}
        strokeDasharray="2.5 3.5"
      />
      <path d="M102,35 Q120,21 138,35" fill="none" stroke="var(--growth-text)" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M102,45 Q120,59 138,45" fill="none" stroke="var(--energy)" strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={95} cy={40} r={9} fill="var(--growth)" />
      <circle cx={95} cy={40} r={3.2} fill="var(--canvas)" />
      <circle cx={145} cy={40} r={9} fill="var(--energy)" />
      <circle cx={145} cy={40} r={3.2} fill="var(--canvas)" />
      <circle cx={120} cy={28} r={2.6} fill="var(--canvas)" stroke="var(--growth-text)" strokeWidth={1.4} />
      <circle cx={120} cy={52} r={2.6} fill="var(--canvas)" stroke="var(--energy)" strokeWidth={1.4} />
      <path
        d="M120,31.5 L122.4,37.6 L128.5,40 L122.4,42.4 L120,48.5 L117.6,42.4 L111.5,40 L117.6,37.6 Z"
        fill="var(--canvas)"
        stroke="var(--energy)"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <circle cx={120} cy={40} r={1.8} fill="var(--energy)" />
    </svg>
  );
}

export function HowBaselineWorksMap({
  variant,
  onNavigate,
  onStayOnChart,
}: HowBaselineWorksMapProps) {
  const { t } = useI18n();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const cards = [
    {
      id: "today" as const,
      href: "/transits",
      spaceClass: "is-today",
      phase: t("welcome.map.rhythmToday"),
      title: t("welcome.map.todayTitle"),
      when: t("welcome.map.todayWhen"),
      body: t("welcome.map.todayBody"),
      art: <TodayMapArt sunGradId={`ws-today-sun-${uid}`} glowGradId={`ws-today-glow-${uid}`} />,
    },
    {
      id: "protocols" as const,
      href: "/biohack",
      spaceClass: "is-protocols",
      phase: t("welcome.map.rhythmProtocols"),
      title: t("welcome.map.protocolsTitle"),
      when: t("welcome.map.protocolsWhen"),
      body: t("welcome.map.protocolsBody"),
      art: <ProtocolsMapArt fillGradId={`ws-proto-fill-${uid}`} />,
    },
    {
      id: "chart" as const,
      href: "/profile",
      spaceClass: "is-chart",
      phase: t("welcome.map.rhythmChart"),
      title: t("welcome.map.chartTitle"),
      when: t("welcome.map.chartWhen"),
      body: t("welcome.map.chartBody"),
      art: <ChartMapArt />,
    },
    {
      id: "soul" as const,
      href: "/soul",
      spaceClass: "is-soul",
      phase: t("welcome.map.rhythmSoul"),
      title: t("welcome.map.soulTitle"),
      when: t("welcome.map.soulWhen"),
      body: t("welcome.map.soulBody"),
      art: <SoulMapArt />,
    },
  ];

  return (
    <div className={`ws-map-wrap${variant === "settings" ? " is-settings" : ""}`}>
      <div className="ws-rhythm-strip" data-testid="how-baseline-works-rhythm" aria-hidden="true">
        {cards.map((item, idx) => (
          <Fragment key={item.id}>
            <span className="ws-rhythm-step">
              <span className={`ws-rhythm-dot ${item.spaceClass}`} />
              <span>{item.phase}</span>
            </span>
            {idx < cards.length - 1 ? <span className="ws-rhythm-line" /> : null}
          </Fragment>
        ))}
      </div>

      <div data-testid="how-baseline-works-map" className="ws-map-grid">
        {cards.map((item) => {
          const isStay = variant === "story" && item.id === "chart";
          const ctaLabel = isStay
            ? t("welcome.map.stayOnChart")
            : t("welcome.map.openAction", { tab: item.title });
          const inner = (
            <>
              <div className={`ws-map-art ${item.spaceClass}`} aria-hidden="true">
                {item.art}
              </div>
              <div className="ws-map-body">
                <div>
                  <div className="ws-map-title-row">
                    <span className="ws-map-title-group">
                      <span className={`ws-rhythm-dot ${item.spaceClass}`} aria-hidden="true" />
                      <span className="ws-map-title display-serif">{item.title}</span>
                    </span>
                    <span className={`ws-when-pill ${item.spaceClass}`}>{item.when}</span>
                  </div>
                  <p className="ws-map-desc">{item.body}</p>
                </div>
                <span className={`ws-map-cta ${item.spaceClass}`}>
                  <span>{ctaLabel}</span>
                  {isStay ? null : <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
              </div>
            </>
          );

          if (isStay) {
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`how-map-card-${item.id}`}
                onClick={onStayOnChart}
                className={`ws-map-card ${item.spaceClass}`}
              >
                {inner}
              </button>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              data-testid={`how-map-card-${item.id}`}
              onClick={onNavigate}
              className={`ws-map-card ${item.spaceClass}`}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
