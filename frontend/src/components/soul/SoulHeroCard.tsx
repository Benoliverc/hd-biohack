"use client";

import Image from "next/image";
import type { SoulSyncResult } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { CompassQuadrant } from "@/lib/soulEnergyCompass";
import {
  composeSoulClosedCard,
  composeSoulWhySections,
} from "@/lib/soulPairCardCopy";
import SoulQuadrantGraphic from "@/components/soul/SoulQuadrantGraphic";
import "./soul-pair.css";

type SoulHeroCardProps = {
  result: SoulSyncResult;
  isPartner: boolean;
  friendLabel: string | null | undefined;
  disclaimer: string;
  compassQuadrant?: CompassQuadrant | null;
};

export default function SoulHeroCard({
  result,
  isPartner,
  friendLabel,
  disclaimer,
  compassQuadrant = null,
}: SoulHeroCardProps) {
  const { t, locale } = useI18n();
  const mode = isPartner ? "partner" : "person";
  const closed = composeSoulClosedCard({
    locale,
    mode,
    signatureId: result.signature?.id,
    fallbackHeading: result.signature?.label || "",
    fallbackBody: result.signature?.subtext || "",
    badges: result.badges,
    friendLabel,
  });
  const whySections = composeSoulWhySections({
    locale,
    signatureId: result.signature?.id,
    secondaryId: result.secondary_signature?.id,
    secondaryFallbackLabel: result.secondary_signature?.label || "",
    secondaryFallbackBody: result.secondary_signature?.subtext || "",
    badges: result.badges,
  });
  const showChip =
    result.signature?.tier === "highest" || result.signature?.id === "magnetic_alchemy";
  const showWhy = whySections.length > 0;
  const kicker = isPartner ? t("soul.chrome.betweenYou") : t("soul.chrome.auraSignature");

  return (
    <div
      className="rounded-2xl border border-border bg-elevated p-4 sm:p-5"
      data-testid="soul-hero"
    >
      <p className="soul-hero-kicker type-caption uppercase tracking-wide text-fg-secondary">
        {kicker}
      </p>

      {closed.artworkSrc ? (
        <div
          className="soul-hero-art"
          data-testid="soul-hero-art"
          data-signature-id={result.signature?.id ?? ""}
        >
          <Image
            src={closed.artworkSrc}
            alt=""
            width={610}
            height={94}
            className={
              closed.darkArtworkSrc
                ? "soul-hero-art-img soul-hero-art-img-light"
                : "soul-hero-art-img"
            }
            unoptimized
          />
          {closed.darkArtworkSrc ? (
            <Image
              src={closed.darkArtworkSrc}
              alt=""
              width={610}
              height={94}
              className="soul-hero-art-img soul-hero-art-img-dark"
              unoptimized
            />
          ) : null}
        </div>
      ) : compassQuadrant ? (
        <div
          className="soul-hero-art soul-hero-art-quadrant"
          data-testid="soul-hero-art"
        >
          <SoulQuadrantGraphic
            quadrant={compassQuadrant}
            unframed
            svgClassName="block h-[64px] w-full"
          />
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h2 className="soul-hero-title display-serif" data-testid="soul-signature">
          {closed.heading}
        </h2>
        {showChip ? (
          <span
            data-testid="soul-signature-tier"
            className={
              isPartner
                ? "type-chip rounded-full border border-energy bg-energy-soft px-2.5 py-0.5 uppercase tracking-wide text-energy-ink"
                : "type-chip rounded-full border border-growth bg-growth-soft px-2.5 py-0.5 uppercase tracking-wide text-growth-ink"
            }
          >
            {t("soul.sig.magnetic_alchemy.chip")}
          </span>
        ) : null}
      </div>

      {closed.paragraph1 ? (
        <p
          className="soul-hero-copy mt-3 max-w-2xl"
          data-testid={isPartner ? "soul-partner-signature-hook" : "soul-person-signature-body"}
        >
          {closed.paragraph1}
        </p>
      ) : null}
      {closed.paragraph2 ? (
        <p className="soul-hero-copy mt-3 max-w-2xl" data-testid="soul-hero-paragraph-2">
          {closed.paragraph2}
        </p>
      ) : null}

      {showWhy ? (
        <details className="disclosure group soul-hero-why" data-testid="soul-hero-why">
          <summary className="soul-hero-why-summary list-none outline-none marker:content-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden">
            <span aria-hidden data-disclosure-chevron className="soul-hero-why-chevron">
              ▸
            </span>
            <span className="soul-hero-why-summary-text">
              <span className="soul-hero-why-label">{t("soul.chrome.whyItFeels")}</span>
              <span className="soul-hero-why-hint">{t("soul.chrome.whyHint")}</span>
            </span>
          </summary>
          <div
            className="soul-hero-why-body"
            data-testid={result.badges.length > 0 ? "soul-badges" : undefined}
          >
            {whySections.map((section) => (
              <section
                key={section.key}
                className="soul-hero-why-section"
                data-testid={
                  section.kind === "badge"
                    ? `soul-badge-${section.key.replace("badge-", "")}`
                    : section.kind === "secondary"
                      ? "soul-secondary-signature"
                      : "soul-hero-why-line"
                }
              >
                {section.heading ? (
                  <h3 className="soul-hero-why-heading">{section.heading}</h3>
                ) : null}
                {section.body ? (
                  <p
                    className={
                      section.kind === "why" ? "soul-hero-why-lead" : "soul-hero-why-copy"
                    }
                  >
                    {section.body}
                  </p>
                ) : null}
                {section.footer ? (
                  <p className="soul-hero-why-foot">{section.footer}</p>
                ) : null}
              </section>
            ))}
          </div>
        </details>
      ) : null}

      <p className="soul-hero-disclaimer type-caption" data-testid="soul-disclaimer">
        {disclaimer}
      </p>
    </div>
  );
}
