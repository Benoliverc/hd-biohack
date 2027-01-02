"use client";

import type { CSSProperties } from "react";
import {
  SHARE_PAPER_TOKENS,
  SHARE_SIZES,
  type ShareAspect,
  type SharePaper,
} from "@/lib/share/palette";
import {
  soulSignatureArtworkSrc,
  soulSignatureDarkArtworkSrc,
} from "@/lib/soulPairCardCopy";
import { resolveShareLocale } from "@/lib/share/shareNatalCopy";

export type SharePairBar = {
  id: string;
  label: string;
  lowLabel: string;
  highLabel: string;
  position: number;
};

export type SharePairCardProps = {
  aspect: ShareAspect;
  paper: SharePaper;
  locale?: string;
  signatureId?: string | null;
  signatureTitle: string;
  signatureSubtext?: string | null;
  personALabel: string;
  personAMeta?: string | null;
  personBLabel: string;
  personBMeta?: string | null;
  spectrums: SharePairBar[];
  highlightTitle?: string | null;
  highlightBody?: string | null;
};

const DISPLAY_FONT =
  "var(--font-display, Georgia, 'Iowan Old Style', 'Palatino Linotype', serif)";

/**
 * Pure Atelier Print A1 Soul Pair Card (1080x1920 Story or 1080x1350 Feed).
 * Inline styles throughout so offscreen PNG rasterization matches live preview pixel-for-pixel.
 * Zero raw birth details, zero email addresses.
 */
export function SharePairCard({
  aspect,
  paper,
  locale,
  signatureId,
  signatureTitle,
  signatureSubtext,
  personALabel,
  personAMeta,
  personBLabel,
  personBMeta,
  spectrums,
  highlightTitle,
  highlightBody,
}: SharePairCardProps) {
  const size = SHARE_SIZES[aspect];
  const tokens = SHARE_PAPER_TOKENS[paper];
  const shareLocale = resolveShareLocale(locale);
  const isNl = shareLocale === "nl";
  const isStory = aspect === "story";

  const frameInset = isStory ? 44 : 38;
  const innerInset = frameInset + 14;
  const contentPadTop = isStory ? 190 : 88;
  const contentPadBottom = isStory ? 340 : 86;
  const contentPadX = isStory ? 104 : 96;

  const lightArt = soulSignatureArtworkSrc(signatureId);
  const darkArt = soulSignatureDarkArtworkSrc(signatureId);
  const artworkSrc = paper === "linen" ? lightArt : darkArt || lightArt;

  const visibleBars = spectrums.slice(0, 3);

  const rootStyle: CSSProperties = {
    position: "relative",
    width: size.w,
    height: size.h,
    overflow: "hidden",
    backgroundColor: tokens.bg,
    color: tokens.fg,
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    boxSizing: "border-box",
  };

  const trackBg =
    paper === "linen"
      ? "rgba(55, 79, 62, 0.14)"
      : "rgba(242, 239, 231, 0.18)";
  const pillSurface =
    paper === "linen"
      ? "rgba(255, 253, 248, 0.72)"
      : "rgba(255, 255, 255, 0.06)";

  return (
    <div data-share-card="pair" style={rootStyle}>
      {/* Ambient corner washes */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -220,
          right: -180,
          width: 780,
          height: 780,
          background: tokens.washTop,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: -240,
          left: -180,
          width: 820,
          height: 820,
          background: tokens.washBottom,
          pointerEvents: "none",
        }}
      />

      {/* Double Atelier hairline frame */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: frameInset,
          borderRadius: 18,
          border: `2px solid ${tokens.rule}`,
          background: tokens.frameFill,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: innerInset,
          borderRadius: 11,
          border: `1px solid ${tokens.ruleInner}`,
          pointerEvents: "none",
        }}
      />

      {/* Main editorial column */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          height: "100%",
          boxSizing: "border-box",
          padding: `${contentPadTop}px ${contentPadX}px ${contentPadBottom}px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          textAlign: "center",
        }}
      >
        {/* Top brand stamp */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 11,
              backgroundColor: tokens.markBg,
              color: tokens.markFg,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: DISPLAY_FONT,
              fontSize: 25,
              fontWeight: 600,
              lineHeight: 1,
            }}
          >
            B
          </span>
          <span
            style={{
              fontSize: 19,
              fontWeight: 600,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: tokens.brandInk,
            }}
          >
            BASELINE · SOUL
          </span>
        </div>

        {/* Center focal block */}
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: isStory ? 34 : 24,
          }}
        >
          {artworkSrc ? (
            <img
              src={artworkSrc}
              alt=""
              width={isStory ? 660 : 560}
              height={isStory ? 102 : 86}
              style={{
                width: isStory ? 660 : 560,
                height: "auto",
                display: "block",
                objectFit: "contain",
              }}
            />
          ) : null}

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: isStory ? 84 : 68,
                lineHeight: 1.06,
                letterSpacing: "-0.02em",
                color: tokens.fg,
                maxWidth: 820,
              }}
            >
              {signatureTitle}
            </div>
            {signatureSubtext ? (
              <div
                style={{
                  fontSize: isStory ? 28 : 23,
                  lineHeight: 1.42,
                  color: tokens.fgMuted,
                  maxWidth: 740,
                }}
              >
                {signatureSubtext}
              </div>
            ) : null}
          </div>

          {/* Pair chips */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 18,
              width: "100%",
            }}
          >
            {[
              { name: personALabel, meta: personAMeta },
              { name: personBLabel, meta: personBMeta },
            ].map((p, idx) => (
              <div
                key={`${p.name}-${idx}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                {idx === 1 ? (
                  <span
                    style={{
                      fontSize: 28,
                      color: tokens.accent,
                      fontFamily: DISPLAY_FONT,
                    }}
                  >
                    &amp;
                  </span>
                ) : null}
                <div
                  style={{
                    borderRadius: 999,
                    border: `1.5px solid ${tokens.rule}`,
                    backgroundColor: pillSurface,
                    padding: isStory ? "16px 28px" : "12px 24px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <span
                    style={{
                      fontSize: isStory ? 26 : 22,
                      fontWeight: 600,
                      color: tokens.fg,
                    }}
                  >
                    {p.name}
                  </span>
                  {p.meta ? (
                    <span
                      style={{
                        fontSize: isStory ? 20 : 18,
                        color: tokens.fgMuted,
                      }}
                    >
                      {p.meta}
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* Divider rule */}
          <div
            aria-hidden="true"
            style={{
              width: 96,
              height: 2,
              backgroundColor: tokens.accent,
              opacity: 0.72,
            }}
          />

          {/* Three calm rhythm spectrum bars */}
          {visibleBars.length > 0 ? (
            <div
              style={{
                width: "100%",
                maxWidth: 740,
                display: "flex",
                flexDirection: "column",
                gap: isStory ? 22 : 16,
              }}
            >
              {visibleBars.map((bar) => {
                const pos = Math.max(4, Math.min(96, Math.round(bar.position)));
                return (
                  <div
                    key={bar.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        fontSize: isStory ? 21 : 18,
                      }}
                    >
                      <span style={{ color: tokens.fgMuted }}>{bar.lowLabel}</span>
                      <span
                        style={{
                          fontWeight: 600,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          fontSize: isStory ? 18 : 16,
                          color: tokens.fg,
                        }}
                      >
                        {bar.label}
                      </span>
                      <span style={{ color: tokens.fgMuted }}>{bar.highLabel}</span>
                    </div>
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: trackBg,
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          top: "50%",
                          left: `${pos}%`,
                          width: 20,
                          height: 20,
                          borderRadius: "50%",
                          transform: "translate(-50%, -50%)",
                          backgroundColor: tokens.accent,
                          border: `3px solid ${tokens.bg}`,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Positive highlight line */}
          {highlightTitle ? (
            <div
              style={{
                width: "100%",
                maxWidth: 740,
                borderRadius: 18,
                border: `1.5px solid ${tokens.rule}`,
                backgroundColor: pillSurface,
                padding: isStory ? "26px 32px" : "20px 26px",
                textAlign: "left",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: isStory ? 17 : 15,
                  fontWeight: 600,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: tokens.accent,
                }}
              >
                {isNl
                  ? "Opvallend pluspunt"
                  : shareLocale === "es"
                    ? "Chispa principal"
                    : "Key spark"}
              </div>
              <div
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: isStory ? 34 : 28,
                  color: tokens.fg,
                  lineHeight: 1.2,
                }}
              >
                {highlightTitle}
              </div>
              {highlightBody ? (
                <div
                  style={{
                    fontSize: isStory ? 22 : 19,
                    lineHeight: 1.42,
                    color: tokens.fgMuted,
                  }}
                >
                  {highlightBody}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Bottom colophon pill */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              backgroundColor: tokens.pillBg,
              color: tokens.pillFg,
              padding: "13px 34px",
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: "0.02em",
            }}
          >
            hdbaseline.com
          </span>
          <span
            style={{
              fontSize: 17,
              color: tokens.fgMuted,
            }}
          >
            {isNl
              ? "Zonder geboortegegevens op de kaart"
              : shareLocale === "es"
                ? "Sin datos de nacimiento en la tarjeta"
                : "Shared without birth details"}
          </span>
        </div>
      </div>
    </div>
  );
}
