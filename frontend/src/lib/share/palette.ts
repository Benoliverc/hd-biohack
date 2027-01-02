/** Grounded Vitality tokens: match BodyGraph.tsx (not Co-Star monochrome). */
export const SHARE_PALETTE = {
  linen: "#F7F6F2",
  sage: "#3F624D",
  terracotta: "#C45B38",
  obsidian: "#1A1A1A",
  alabaster: "#F5F2EB",
  muted: "#6B6560",
  softSage: "rgba(63, 98, 77, 0.12)",
  softTerracotta: "rgba(196, 91, 56, 0.14)",
  /** Subtle linen-family spotlight behind the hero graph (no neon). */
  graphSpotlight: "rgba(255, 255, 255, 0.55)",
} as const;

export type ShareAspect = "story" | "feed";

export const SHARE_SIZES: Record<ShareAspect, { w: number; h: number; label: string }> = {
  story: { w: 1080, h: 1920, label: "9:16" },
  feed: { w: 1080, h: 1350, label: "4:5" },
};

/**
 * Layout padding for the share card content column.
 *
 * Story: ~4% sides; soft top/bottom so critical text can start ~10% from top
 * and finish above ~22% from bottom. Feed: ~5-6% pad, never inherits Story
 * 14/35/6 chrome as an empty content box.
 *
 * BodyGraph size is computed from FULL canvas %, not from this pad box.
 */
export function shareLayoutPad(aspect: ShareAspect, w: number, h: number) {
  if (aspect === "feed") {
    return {
      top: Math.round(h * 0.055),
      bottom: Math.round(h * 0.07),
      side: Math.round(w * 0.055),
    };
  }
  return {
    top: Math.round(h * 0.1),
    bottom: Math.round(h * 0.22),
    side: Math.round(w * 0.04),
  };
}

/**
 * Text-safe bands (critical type / wordmark only). Soft washes and the
 * BodyGraph may enter Story lower third; Type/Profile/Strategy/wordmark stay
 * above the bottom danger. Replaces former shareSafeInsets (14/35/6 empty box).
 */
export function shareTextSafeInsets(aspect: ShareAspect, w: number, h: number) {
  return shareLayoutPad(aspect, w, h);
}

/** Hero graph height as a fraction of full canvas height. */
export function shareGraphHeightFrac(
  variant: "natal" | "today",
  aspect: ShareAspect
): number {
  if (variant === "natal") {
    return aspect === "feed" ? 0.5 : 0.46;
  }
  return aspect === "feed" ? 0.38 : 0.34;
}

/** Gap between graph and identity type (lockup glue). */
export function shareGraphTypeGapPx(aspect: ShareAspect): number {
  return aspect === "feed" ? 18 : 20;
}

/** BodyGraph aspect: width:height = 240:360 -> H = W * 1.5. */
export const SHARE_GRAPH_ASPECT = 360 / 240;

export type SharePaper = "linen" | "forest" | "basalt";

export const SHARE_PAPERS: readonly SharePaper[] = [
  "linen",
  "forest",
  "basalt",
] as const;

export type SharePaperToken = {
  bg: string;
  fg: string;
  fgMuted: string;
  accent: string;
  brandInk: string;
  rule: string;
  ruleInner: string;
  ringColor: string;
  frameFill: string;
  glow: string;
  washTop: string;
  washBottom: string;
  pillBg: string;
  pillFg: string;
  markBg: string;
  markFg: string;
  grainDotA: string;
  grainDotB: string;
  swatch: string;
};

export const SHARE_PAPER_TOKENS: Record<SharePaper, SharePaperToken> = {
  linen: {
    bg: "#F6F3EC",
    fg: "#1C201D",
    fgMuted: "#6B6560",
    accent: "#C45B38",
    brandInk: "#354C3C",
    rule: "rgba(55, 79, 62, 0.22)",
    ruleInner: "rgba(55, 79, 62, 0.12)",
    ringColor: "rgba(55, 79, 62, 0.15)",
    frameFill: "rgba(255, 253, 248, 0.48)",
    glow: "radial-gradient(circle, rgba(255, 255, 255, 0.78) 0%, transparent 66%)",
    washTop: "radial-gradient(circle, rgba(196, 91, 56, 0.12) 0%, transparent 70%)",
    washBottom: "radial-gradient(circle, rgba(63, 98, 77, 0.14) 0%, transparent 70%)",
    pillBg: "#2D4535",
    pillFg: "#F7F6F2",
    markBg: "#374F3E",
    markFg: "#F7F6F2",
    grainDotA: "rgba(55, 79, 62, 0.045)",
    grainDotB: "rgba(196, 91, 56, 0.028)",
    swatch: "#F6F3EC",
  },
  forest: {
    bg: "#1B2E22",
    fg: "#F2EFE7",
    fgMuted: "#A8B9AD",
    accent: "#E1845D",
    brandInk: "#F2EFE7",
    rule: "rgba(242, 239, 231, 0.22)",
    ruleInner: "rgba(242, 239, 231, 0.11)",
    ringColor: "rgba(242, 239, 231, 0.15)",
    frameFill: "rgba(242, 239, 231, 0.035)",
    glow: "radial-gradient(circle, rgba(143, 177, 152, 0.15) 0%, transparent 66%)",
    washTop: "radial-gradient(circle, rgba(225, 132, 93, 0.15) 0%, transparent 70%)",
    washBottom: "radial-gradient(circle, rgba(109, 145, 119, 0.22) 0%, transparent 70%)",
    pillBg: "#F2EFE7",
    pillFg: "#1B2E22",
    markBg: "#F2EFE7",
    markFg: "#1B2E22",
    grainDotA: "rgba(242, 239, 231, 0.036)",
    grainDotB: "rgba(143, 177, 152, 0.034)",
    swatch: "#1B2E22",
  },
  basalt: {
    bg: "#141715",
    fg: "#F1EEE6",
    fgMuted: "#9EA6A0",
    accent: "#E28660",
    brandInk: "#F1EEE6",
    rule: "rgba(241, 238, 230, 0.20)",
    ruleInner: "rgba(241, 238, 230, 0.10)",
    ringColor: "rgba(241, 238, 230, 0.14)",
    frameFill: "rgba(241, 238, 230, 0.03)",
    glow: "radial-gradient(circle, rgba(133, 166, 142, 0.13) 0%, transparent 66%)",
    washTop: "radial-gradient(circle, rgba(226, 134, 96, 0.12) 0%, transparent 70%)",
    washBottom: "radial-gradient(circle, rgba(103, 135, 112, 0.16) 0%, transparent 70%)",
    pillBg: "#F1EEE6",
    pillFg: "#141715",
    markBg: "#F1EEE6",
    markFg: "#141715",
    grainDotA: "rgba(241, 238, 230, 0.03)",
    grainDotB: "rgba(133, 166, 142, 0.025)",
    swatch: "#141715",
  },
};

