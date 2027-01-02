import type { SoulBadge } from "@/lib/api";
import type { DisplayLocale } from "@/lib/hdCore";
import { translate, type MessageKey } from "@/lib/i18n";
import { enSoulBadgeCopy } from "@/lib/i18n/soulReadings/enBadgeDescriptions";
import { esSoulBadgeCopy } from "@/lib/i18n/soulReadings/esBadgeDescriptions";
import { nlSoulBadgeCopy } from "@/lib/i18n/soulReadings/nlBadgeDescriptions";
import { partnerFirstNameFromLabel } from "@/lib/soulPairNames";

export const SOUL_SIGNATURE_IDS = [
  "magnetic_alchemy",
  "integrated_flow",
  "harmonic_sanctuary",
  "catalytic_growth",
  "spacious_explorers",
] as const;

export type SoulSignatureId = (typeof SOUL_SIGNATURE_IDS)[number];
export type SoulPairMode = "partner" | "person";

const BADGE_THEME_ORDER = [
  "mutual_split_bridge",
  "shared_compass",
  "intimacy_lock",
  "integration_triad",
  "tribal_bond",
  "mirror_gates",
  "composite_8_1",
  "composite_9_0",
] as const;

const SKIP_THEME_FOR_SIGNATURE: Record<string, string[]> = {
  integrated_flow: ["integration_triad"],
  magnetic_alchemy: ["intimacy_lock"],
};

export function isSoulSignatureId(id: string | null | undefined): id is SoulSignatureId {
  return Boolean(id && (SOUL_SIGNATURE_IDS as readonly string[]).includes(id));
}

export function soulSignatureArtworkSrc(id: string | null | undefined): string | null {
  if (!isSoulSignatureId(id)) return null;
  return `/soul/signatures/${id}.webp`;
}

export function soulSignatureDarkArtworkSrc(id: string | null | undefined): string | null {
  if (!isSoulSignatureId(id)) return null;
  return `/soul/signatures/${id}_dark.webp`;
}

export function soulPairDisplayName(
  locale: DisplayLocale,
  mode: SoulPairMode,
  label: string | null | undefined,
): string {
  const first = partnerFirstNameFromLabel(label);
  if (first) return first;
  return translate(
    locale,
    mode === "partner" ? "soul.chrome.yourPartner" : "soul.chrome.theOtherPerson",
  );
}

function t(locale: DisplayLocale, key: MessageKey, vars?: Record<string, string | number>): string {
  return translate(locale, key, vars);
}

function badgeIds(badges: SoulBadge[] | null | undefined): string[] {
  return (badges || []).map((badge) => badge.id).filter(Boolean);
}

export function closedCardBadgeThemes(
  signatureId: string | null | undefined,
  badges: SoulBadge[] | null | undefined,
): string[] {
  const present = new Set(badgeIds(badges));
  const skip = new Set(SKIP_THEME_FOR_SIGNATURE[signatureId || ""] || []);
  const themes = BADGE_THEME_ORDER.filter((id) => present.has(id) && !skip.has(id));
  const rest = themes.filter((id) => id === "composite_8_1" || id === "composite_9_0");
  const others = themes.filter((id) => id !== "composite_8_1" && id !== "composite_9_0");
  if (rest.length === 0) return others.slice(0, 2);
  if (others.length === 0) return rest.slice(0, 2);
  return [others[0], rest[0]];
}

export type SoulClosedCardCopy = {
  heading: string;
  paragraph1: string;
  paragraph2: string;
  artworkSrc: string | null;
  darkArtworkSrc: string | null;
  knownSignature: boolean;
};

export function composeSoulClosedCard(args: {
  locale: DisplayLocale;
  mode: SoulPairMode;
  signatureId: string | null | undefined;
  fallbackHeading: string;
  fallbackBody: string;
  badges: SoulBadge[] | null | undefined;
  friendLabel: string | null | undefined;
}): SoulClosedCardCopy {
  const { locale, mode, signatureId, badges, friendLabel } = args;
  if (!isSoulSignatureId(signatureId)) {
    return {
      heading: args.fallbackHeading,
      paragraph1: args.fallbackBody,
      paragraph2: "",
      artworkSrc: null,
      darkArtworkSrc: null,
      knownSignature: false,
    };
  }

  const name = soulPairDisplayName(locale, mode, friendLabel);
  const headingKey: MessageKey =
    mode === "person" && signatureId === "magnetic_alchemy"
      ? "soul.sig.person.magnetic_alchemy.title"
      : (`soul.sig.${signatureId}.title` as MessageKey);
  const heading = t(locale, headingKey);
  const paragraph1 = t(
    locale,
    `soul.pairCard.${mode}.${signatureId}.p1` as MessageKey,
    { name },
  );
  const themes = closedCardBadgeThemes(signatureId, badges);
  const paragraph2 =
    themes.length > 0
      ? themes
          .map((id) => t(locale, `soul.pairCard.theme.${id}` as MessageKey))
          .join(" ")
      : t(locale, `soul.pairCard.${mode}.${signatureId}.note` as MessageKey);

  return {
    heading,
    paragraph1,
    paragraph2,
    artworkSrc: soulSignatureArtworkSrc(signatureId),
    darkArtworkSrc: soulSignatureDarkArtworkSrc(signatureId),
    knownSignature: true,
  };
}

export type SoulWhySection = {
  key: string;
  heading?: string;
  body: string;
  footer?: string;
  kind: "why" | "secondary" | "badge";
};

export function soulBadgeDrawerCopy(
  locale: DisplayLocale,
  badge: SoulBadge,
): { label: string; description: string; detail: string } {
  const override =
    locale === "es"
      ? esSoulBadgeCopy(badge.id, badge.detail)
      : locale === "nl"
        ? nlSoulBadgeCopy(badge.id, badge.detail)
        : enSoulBadgeCopy(badge.id, badge.detail);
  if (override) return override;
  return {
    label: badge.label,
    description: badge.description || "",
    detail: badge.detail || "",
  };
}

export function composeSoulWhySections(args: {
  locale: DisplayLocale;
  signatureId: string | null | undefined;
  secondaryId: string | null | undefined;
  secondaryFallbackLabel: string;
  secondaryFallbackBody: string;
  badges: SoulBadge[] | null | undefined;
}): SoulWhySection[] {
  const sections: SoulWhySection[] = [];
  const { locale, signatureId } = args;

  if (isSoulSignatureId(signatureId)) {
    sections.push({
      key: `why-${signatureId}`,
      body: t(locale, `soul.sig.why.${signatureId}` as MessageKey),
      footer: t(locale, `soul.sig.whyFoot.${signatureId}` as MessageKey),
      kind: "why",
    });
  }

  if (args.secondaryId) {
    if (isSoulSignatureId(args.secondaryId)) {
      sections.push({
        key: `secondary-${args.secondaryId}`,
        heading: t(locale, `soul.sig.secondary.${args.secondaryId}.title` as MessageKey),
        body: t(locale, `soul.sig.secondary.${args.secondaryId}.body` as MessageKey),
        footer: `${t(locale, "soul.chrome.secondSignature")} ${t(
          locale,
          `soul.sig.secondary.${args.secondaryId}.foot` as MessageKey,
        )}`,
        kind: "secondary",
      });
    } else if (args.secondaryFallbackLabel || args.secondaryFallbackBody) {
      sections.push({
        key: "secondary-fallback",
        heading: args.secondaryFallbackLabel,
        body: args.secondaryFallbackBody,
        footer: t(locale, "soul.chrome.secondSignature"),
        kind: "secondary",
      });
    }
  }

  for (const badge of args.badges || []) {
    const copy = soulBadgeDrawerCopy(locale, badge);
    if (!copy.label && !copy.description) continue;
    sections.push({
      key: `badge-${badge.id}`,
      heading: copy.label,
      body: copy.description,
      footer: copy.detail,
      kind: "badge",
    });
  }

  return sections;
}
