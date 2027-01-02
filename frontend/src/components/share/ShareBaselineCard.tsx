"use client";

import type { CSSProperties } from "react";
import { ShareBodygraphV2 } from "@/components/share/ShareBodygraphV2";
import { useI18n } from "@/lib/i18n";
import {
  SHARE_GRAPH_ASPECT,
  SHARE_PALETTE,
  SHARE_PAPER_TOKENS,
  SHARE_SIZES,
  shareGraphHeightFrac,
  shareGraphTypeGapPx,
  shareLayoutPad,
  type ShareAspect,
  type SharePaper,
} from "@/lib/share/palette";
import {
  buildNatalShareCopy,
  resolveShareLocale,
  type ShareLocale,
} from "@/lib/share/shareNatalCopy";

export type ShareChannel = {
  gates: number[];
  name?: string;
  centers?: string[];
};

export type ShareGraphProps = {
  definedCenters: string[];
  channels: ShareChannel[];
  activatedGates?: number[];
  hangingGates?: Array<{ held?: number; missing?: number; channel?: string }>;
  personalityGates?: number[];
  designGates?: number[];
  personality?: Array<{ planet?: unknown; gate?: unknown; line?: unknown; label?: unknown }>;
  design?: Array<{ planet?: unknown; gate?: unknown; line?: unknown; label?: unknown }>;
};

export type NatalShareProps = {
  variant: "natal";
  aspect: ShareAspect;
  paper?: SharePaper;
  typeLabel: string;
  profileLabel: string;
  strategyLabel: string;
  authorityLabel?: string;
  firstName?: string | null;
  locale?: ShareLocale;
  graph: ShareGraphProps;
  /** Optional localized chrome label (legacy compatibility). */
  kicker?: string;
};

export type TodayShareProps = {
  variant: "today";
  aspect: ShareAspect;
  paper?: SharePaper;
  /** Exact same Move string as the on-page Today Move (localized). */
  moveText: string;
  typeLabel: string;
  graph: ShareGraphProps;
  /** Localized "My Baseline · today" chrome. */
  kicker?: string;
  /** Localized "Move" label. */
  moveLabel?: string;
};

export type ShareBaselineCardProps = NatalShareProps | TodayShareProps;

const DISPLAY_SERIF =
  'var(--font-display, "Iowan Old Style", "Palatino Linotype", Georgia, serif)';
const SANS_STACK =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/**
 * Dedicated off-screen share card.
 * Natal uses Atelier Print A1 across Linen, Forest, and Basalt papers.
 * All critical layout uses inline styles so rasterization does not depend on
 * external Tailwind stylesheets.
 */
export function ShareBaselineCard(props: ShareBaselineCardProps) {
  const { locale: ctxLocale } = useI18n();
  const activeLocale = resolveShareLocale(
    props.variant === "natal" && props.locale ? props.locale : ctxLocale,
  );
  const paper: SharePaper = props.paper ?? "linen";
  const { w, h } = SHARE_SIZES[props.aspect];

  if (props.variant === "natal") {
    return (
      <NatalAtelierCard
        canvasW={w}
        canvasH={h}
        aspect={props.aspect}
        paper={paper}
        locale={activeLocale}
        typeLabel={props.typeLabel}
        profileLabel={props.profileLabel}
        strategyLabel={props.strategyLabel}
        authorityLabel={props.authorityLabel}
        firstName={props.firstName}
        graph={props.graph}
      />
    );
  }

  const pad = shareLayoutPad(props.aspect, w, h);
  const contentW = w - pad.side * 2;
  const shell: CSSProperties = {
    width: w,
    height: h,
    boxSizing: "border-box",
    margin: 0,
    padding: 0,
    backgroundColor: SHARE_PALETTE.linen,
    color: SHARE_PALETTE.obsidian,
    fontFamily: SANS_STACK,
    position: "relative",
    overflow: "hidden",
  };
  const column: CSSProperties = {
    position: "absolute",
    top: pad.top,
    left: pad.side,
    width: contentW,
    height: h - pad.top - pad.bottom,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start",
  };
  const washTopH =
    props.aspect === "story" ? Math.round(h * 0.14) : Math.round(h * 0.1);
  const washBottomH =
    props.aspect === "story" ? Math.round(h * 0.28) : Math.round(h * 0.14);

  return (
    <div
      data-share-card
      data-share-variant={props.variant}
      data-share-aspect={props.aspect}
      data-share-paper={paper}
      style={shell}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: washTopH,
          background: `linear-gradient(180deg, ${SHARE_PALETTE.softTerracotta} 0%, transparent 100%)`,
        }}
      />
      <div
        aria-hidden
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: washBottomH,
          background: `linear-gradient(0deg, ${SHARE_PALETTE.softSage} 0%, transparent 100%)`,
        }}
      />
      <div style={column}>
        <TodayBody
          canvasW={w}
          canvasH={h}
          contentW={contentW}
          aspect={props.aspect}
          paper={paper}
          locale={activeLocale}
          moveText={props.moveText}
          typeLabel={props.typeLabel}
          graph={props.graph}
          kicker={props.kicker}
          moveLabel={props.moveLabel}
        />
      </div>
    </div>
  );
}

function BrandMark({
  size,
  bg,
  fg,
}: {
  size: number;
  bg: string;
  fg: string;
}) {
  return (
    <div
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.225),
        backgroundColor: bg,
        color: fg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS_STACK,
        fontSize: Math.round(size * 0.625),
        fontWeight: 800,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      B
    </div>
  );
}

function CompassHalo({
  size,
  ringColor,
  accentColor,
}: {
  size: number;
  ringColor: string;
  accentColor: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 260 260"
      fill="none"
      aria-hidden
      style={{
        position: "absolute",
        width: size,
        height: size,
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <circle cx={130} cy={130} r={120} stroke={ringColor} strokeWidth={0.9} />
      <circle
        cx={130}
        cy={130}
        r={97}
        stroke={ringColor}
        strokeWidth={0.8}
        strokeDasharray="2.5 5"
      />
      <line
        x1={130}
        y1={4}
        x2={130}
        y2={16}
        stroke={accentColor}
        strokeWidth={1}
        strokeOpacity={0.55}
      />
      <line
        x1={130}
        y1={244}
        x2={130}
        y2={256}
        stroke={accentColor}
        strokeWidth={1}
        strokeOpacity={0.55}
      />
      <line x1={4} y1={130} x2={16} y2={130} stroke={ringColor} strokeWidth={1} />
      <line x1={244} y1={130} x2={256} y2={130} stroke={ringColor} strokeWidth={1} />
      <circle cx={130} cy={10} r={2} fill={accentColor} fillOpacity={0.55} />
      <circle cx={130} cy={250} r={2} fill={accentColor} fillOpacity={0.55} />
      <circle cx={10} cy={130} r={1.4} fill={ringColor} />
      <circle cx={250} cy={130} r={1.4} fill={ringColor} />
    </svg>
  );
}

function Wordmark({ size }: { size: number }) {
  return (
    <div
      style={{
        fontSize: size,
        fontWeight: 700,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        color: SHARE_PALETTE.sage,
        textAlign: "center",
      }}
    >
      Baseline
    </div>
  );
}

function GraphSpotlight({ size }: { size: number }) {
  const spot = Math.round(size * 1.35);
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        width: spot,
        height: spot,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${SHARE_PALETTE.graphSpotlight} 0%, transparent 68%)`,
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

function NatalAtelierCard({
  canvasW,
  canvasH,
  aspect,
  paper,
  locale,
  typeLabel,
  profileLabel,
  strategyLabel,
  authorityLabel,
  firstName,
  graph,
}: {
  canvasW: number;
  canvasH: number;
  aspect: ShareAspect;
  paper: SharePaper;
  locale: ShareLocale;
  typeLabel: string;
  profileLabel: string;
  strategyLabel: string;
  authorityLabel?: string;
  firstName?: string | null;
  graph: ShareGraphProps;
}) {
  const isFeed = aspect === "feed";
  const t = SHARE_PAPER_TOKENS[paper] || SHARE_PAPER_TOKENS.linen;
  const copy = buildNatalShareCopy({
    typeLabel,
    profileLabel,
    strategyLabel,
    authorityLabel,
    locale,
  });

  const name = (firstName || "").trim();
  const topRight = name
    ? `${name.toUpperCase()} · ${copy.natalPlateLabel}`
    : copy.natalPlateLabel;

  // Story safe insets: 186px top (~9.7%) and 384px bottom (20%) at 1080x1920.
  const insetTop = isFeed ? 42 : 186;
  const insetBottom = isFeed ? 42 : 384;
  const insetSide = 42;
  const graphH = isFeed ? 684 : 750;
  const haloSize = isFeed ? 648 : 714;
  const glowSize = Math.round(graphH * 1.05);
  const typeFontSize = copy.isLongType
    ? isFeed
      ? 58
      : 62
    : isFeed
      ? 82
      : 90;
  const profileFontSize = copy.isLongType ? 46 : 54;
  const hasAuthority = Boolean(copy.authorityDisplay);

  const shell: CSSProperties = {
    width: canvasW,
    height: canvasH,
    boxSizing: "border-box",
    margin: 0,
    padding: 0,
    backgroundColor: t.bg,
    backgroundImage: `radial-gradient(${t.grainDotA} 1.5px, transparent 1.5px), radial-gradient(${t.grainDotB} 1.5px, transparent 1.5px)`,
    backgroundSize: "39px 39px",
    backgroundPosition: "0 0, 19px 19px",
    color: t.fg,
    fontFamily: SANS_STACK,
    position: "relative",
    overflow: "hidden",
  };

  return (
    <div
      data-share-card
      data-share-variant="natal"
      data-share-aspect={aspect}
      data-share-paper={paper}
      style={shell}
    >
      {/* Atmospheric corner washes extending across the full Story mat */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: -150,
          right: -150,
          width: 720,
          height: 720,
          borderRadius: "50%",
          background: t.washTop,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "absolute",
          bottom: -180,
          left: -150,
          width: 840,
          height: 840,
          borderRadius: "50%",
          background: t.washBottom,
          pointerEvents: "none",
        }}
      />

      {/* Double-hairline gallery frame floating inside IG safe zones */}
      <div
        style={{
          position: "absolute",
          top: insetTop,
          bottom: insetBottom,
          left: insetSide,
          right: insetSide,
          border: `3px solid ${t.rule}`,
          borderRadius: 33,
          backgroundColor: t.frameFill,
          padding: 12,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            border: `2px solid ${t.ruleInner}`,
            borderRadius: 21,
            padding: "30px 39px 27px",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top colophon */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 18,
              paddingBottom: 21,
              borderBottom: `2px solid ${t.rule}`,
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <BrandMark size={51} bg={t.markBg} fg={t.markFg} />
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  letterSpacing: "0.17em",
                  textTransform: "uppercase",
                  color: t.brandInk,
                  lineHeight: 1,
                }}
              >
                Baseline
              </span>
            </div>
            <span
              style={{
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: t.fgMuted,
                lineHeight: 1,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: 480,
              }}
            >
              {topRight}
            </span>
          </div>

          {/* Halo-lit Hero Bodygraph */}
          <div
            style={{
              position: "relative",
              height: graphH,
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <div
              aria-hidden
              style={{
                position: "absolute",
                width: glowSize,
                height: glowSize,
                borderRadius: "50%",
                background: t.glow,
                pointerEvents: "none",
              }}
            />
            <CompassHalo
              size={haloSize}
              ringColor={t.ringColor}
              accentColor={t.accent}
            />
            <div
              style={{
                position: "relative",
                zIndex: 1,
                width: "100%",
                height: "100%",
              }}
            >
              <ShareBodygraphV2
                paper={paper}
                locale={locale}
                definedCenters={graph.definedCenters}
                channels={graph.channels}
                activatedGates={graph.activatedGates}
                hangingGates={graph.hangingGates}
                personalityGates={graph.personalityGates}
                designGates={graph.designGates}
                personality={graph.personality}
                design={graph.design}
              />
            </div>
          </div>

          {/* Editorial serif identity, spec strip, and colophon footer */}
          <div style={{ flexShrink: 0 }}>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "center",
                  gap: 18,
                  lineHeight: 1,
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    fontFamily: DISPLAY_SERIF,
                    fontSize: typeFontSize,
                    fontWeight: 500,
                    letterSpacing: "-0.018em",
                    color: t.fg,
                    lineHeight: 1,
                  }}
                >
                  {copy.typeDisplay}
                </span>
                {copy.profileDisplay ? (
                  <>
                    <span
                      aria-hidden
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        backgroundColor: t.accent,
                        display: "inline-block",
                        transform: "translateY(-10px)",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: DISPLAY_SERIF,
                        fontSize: profileFontSize,
                        fontWeight: 500,
                        color: t.accent,
                        fontVariantNumeric: "tabular-nums",
                        lineHeight: 1,
                      }}
                    >
                      {copy.profileDisplay}
                    </span>
                  </>
                ) : null}
              </div>
              {copy.subtitle ? (
                <div
                  style={{
                    marginTop: 11,
                    fontSize: 25,
                    fontWeight: 500,
                    color: t.fgMuted,
                    letterSpacing: "0.015em",
                    lineHeight: 1.25,
                  }}
                >
                  {copy.subtitle}
                </div>
              ) : null}
            </div>

            {/* Spec strip */}
            <div
              style={{
                marginTop: 24,
                display: "grid",
                gridTemplateColumns: hasAuthority
                  ? "1.38fr 0.85fr 0.82fr"
                  : "1.35fr 1fr",
                borderTop: `2px solid ${t.rule}`,
                borderBottom: `2px solid ${t.rule}`,
                padding: "17px 0",
                textAlign: "center",
              }}
            >
              <div style={{ padding: "0 12px", borderRight: `2px solid ${t.rule}` }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    color: t.fgMuted,
                    lineHeight: 1.1,
                  }}
                >
                  {copy.strategyHeading}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 22,
                    fontWeight: 600,
                    color: t.fg,
                    lineHeight: 1.18,
                  }}
                >
                  {copy.strategyDisplay}
                </div>
              </div>
              {hasAuthority ? (
                <div style={{ padding: "0 12px", borderRight: `2px solid ${t.rule}` }}>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: "0.12em",
                      color: t.fgMuted,
                      lineHeight: 1.1,
                    }}
                  >
                    {copy.authorityHeading}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 22,
                      fontWeight: 600,
                      color: t.fg,
                      lineHeight: 1.18,
                    }}
                  >
                    {copy.authorityDisplay}
                  </div>
                </div>
              ) : null}
              <div style={{ padding: "0 12px" }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    color: t.fgMuted,
                    lineHeight: 1.1,
                  }}
                >
                  {copy.signatureHeading}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 22,
                    fontWeight: 600,
                    color: t.fg,
                    lineHeight: 1.18,
                  }}
                >
                  {copy.signatureDisplay}
                </div>
              </div>
            </div>

            {/* Colophon footer */}
            <div
              style={{
                marginTop: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 24,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
                <BrandMark size={36} bg={t.markBg} fg={t.markFg} />
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    color: t.fgMuted,
                    lineHeight: 1,
                  }}
                >
                  {copy.tagline}
                </span>
              </div>
              <span
                style={{
                  backgroundColor: t.pillBg,
                  color: t.pillFg,
                  borderRadius: 999,
                  padding: "9px 26px",
                  fontSize: 21,
                  fontWeight: 700,
                  letterSpacing: "0.03em",
                  lineHeight: 1.1,
                  whiteSpace: "nowrap",
                }}
              >
                {copy.domain}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TodayBody({
  canvasH,
  contentW,
  aspect,
  paper,
  locale,
  moveText,
  typeLabel,
  graph,
  kicker = "My Baseline · today",
  moveLabel = "Move",
}: {
  canvasW: number;
  canvasH: number;
  contentW: number;
  aspect: ShareAspect;
  paper: SharePaper;
  locale: ShareLocale;
  moveText: string;
  typeLabel: string;
  graph: ShareGraphProps;
  kicker?: string;
  moveLabel?: string;
}) {
  const isFeed = aspect === "feed";
  const move = (moveText || "").trim();
  const graphH = Math.round(canvasH * shareGraphHeightFrac("today", aspect));
  const graphW = Math.min(Math.round(graphH / SHARE_GRAPH_ASPECT), contentW);
  const gapGraphType = shareGraphTypeGapPx(aspect);
  const moveMaxH = Math.round(canvasH * 0.24);
  const headerSize = isFeed ? 16 : 18;
  const typeSize = isFeed ? 30 : 32;
  const wordmarkSize = isFeed ? 18 : 20;
  const moveFont = move.length > 70 ? (isFeed ? 26 : 28) : isFeed ? 30 : 34;
  const wordmarkTargetFromColumnTop = isFeed
    ? null
    : Math.round(canvasH * 0.74) - Math.round(canvasH * 0.1);
  const approxUsedAboveWordmark = isFeed
    ? 0
    : headerSize +
      28 +
      Math.min(moveMaxH, 200) +
      32 +
      graphH +
      gapGraphType +
      13 +
      8 +
      typeSize +
      8;
  const wordmarkSpacer = isFeed
    ? 22
    : Math.max(28, (wordmarkTargetFromColumnTop as number) - approxUsedAboveWordmark);

  return (
    <>
      <div
        style={{
          fontSize: headerSize,
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: SHARE_PALETTE.terracotta,
          textAlign: "center",
          flexShrink: 0,
        }}
      >
        {kicker}
      </div>

      <div
        style={{
          marginTop: isFeed ? 20 : 28,
          width: "100%",
          maxHeight: moveMaxH,
          boxSizing: "border-box",
          padding: isFeed ? "20px 22px" : "26px 28px",
          borderRadius: 28,
          background: SHARE_PALETTE.alabaster,
          border: "1px solid rgba(63, 98, 77, 0.18)",
          boxShadow: "0 12px 40px rgba(26, 26, 26, 0.06)",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: SHARE_PALETTE.sage,
            marginBottom: 12,
          }}
        >
          {moveLabel}
        </div>
        <div
          style={{
            fontSize: moveFont,
            fontWeight: 600,
            color: SHARE_PALETTE.obsidian,
            lineHeight: 1.35,
            textAlign: "left",
          }}
        >
          {move || "n/a"}
        </div>
      </div>

      <div
        style={{
          marginTop: isFeed ? 24 : 32,
          width: graphW,
          height: graphH,
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <GraphSpotlight size={Math.max(graphW, graphH)} />
        <div style={{ position: "relative", zIndex: 1, width: "100%", height: "100%" }}>
          <ShareBodygraphV2
            paper={paper}
            locale={locale}
            definedCenters={graph.definedCenters}
            channels={graph.channels}
            activatedGates={graph.activatedGates}
            hangingGates={graph.hangingGates}
            personalityGates={graph.personalityGates}
            designGates={graph.designGates}
            personality={graph.personality}
            design={graph.design}
          />
        </div>
      </div>

      <div
        style={{
          marginTop: gapGraphType,
          textAlign: "center",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: SHARE_PALETTE.muted,
          }}
        >
          Type
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: typeSize,
            fontWeight: 700,
            color: SHARE_PALETTE.sage,
            lineHeight: 1.15,
          }}
        >
          {typeLabel || "n/a"}
        </div>
      </div>

      <div style={{ marginTop: wordmarkSpacer, flexShrink: 0 }}>
        <Wordmark size={wordmarkSize} />
      </div>
    </>
  );
}
