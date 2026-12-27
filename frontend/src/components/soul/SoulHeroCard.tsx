"use client";

import { useMemo } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { SoulSyncResult } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import type { CompassQuadrant } from "@/lib/soulEnergyCompass";
import type { SoulChannelJump } from "@/lib/soulMechanicsUpgrade";
import {
  composeSoulClosedCard,
  composeSoulWhySections,
} from "@/lib/soulPairCardCopy";
import { buildSoulWhyModel, type WhyJumpTarget } from "@/lib/soulWhyExplainer";
import SoulQuadrantGraphic from "@/components/soul/SoulQuadrantGraphic";
import SoulWhyMiniChart from "@/components/soul/SoulWhyMiniChart";
import "./soul-pair.css";

type SoulHeroCardProps = {
  result: SoulSyncResult;
  isPartner: boolean;
  friendLabel: string | null | undefined;
  disclaimer: string;
  compassQuadrant?: CompassQuadrant | null;
  onJumpToChannel?: (jump: SoulChannelJump) => void;
  onJumpToCenter?: (center: string) => void;
  onJumpToPlaybookCard?: (cardId: string) => void;
  onJumpToLove?: (elementId: string) => void;
  onJumpSection?: (targetId: string) => void;
};

export default function SoulHeroCard({
  result,
  isPartner,
  friendLabel,
  disclaimer,
  compassQuadrant = null,
  onJumpToChannel,
  onJumpToCenter,
  onJumpToPlaybookCard,
  onJumpToLove,
  onJumpSection,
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
  const whyModel = useMemo(
    () => buildSoulWhyModel({ locale, result, isPartner, friendLabel }),
    [locale, result, isPartner, friendLabel],
  );
  const showChip =
    result.signature?.tier === "highest" || result.signature?.id === "magnetic_alchemy";
  const showWhy =
    whySections.length > 0 ||
    whyModel.signals.length > 0 ||
    Boolean(whyModel.mainPattern);
  const kicker = isPartner ? t("soul.chrome.betweenYou") : t("soul.chrome.auraSignature");
  const canJump = Boolean(
    onJumpToChannel ||
      onJumpToCenter ||
      onJumpToPlaybookCard ||
      onJumpToLove ||
      onJumpSection,
  );

  function handleWhyJump(target: WhyJumpTarget) {
    void triggerHaptic("light");
    if (target.kind === "channels") {
      if (onJumpToChannel) {
        onJumpToChannel({
          role: target.role ?? null,
          channelId: target.channelId ?? null,
          channelName: null,
          elementId: target.elementId || "soul-completed-channels",
          expandGrowth: target.role === "compromise",
          expandSolo: target.role === "dominance",
        });
      } else {
        onJumpSection?.(target.elementId || "soul-completed-channels");
      }
      return;
    }
    if (target.kind === "center") {
      if (target.center && onJumpToCenter) {
        onJumpToCenter(target.center);
      } else {
        onJumpSection?.("soul-conditioning");
      }
      return;
    }
    if (target.kind === "playbook") {
      if (target.cardId && onJumpToPlaybookCard) {
        onJumpToPlaybookCard(target.cardId);
      } else {
        onJumpSection?.("soul-cards");
      }
      return;
    }
    if (target.kind === "love") {
      if (onJumpToLove) {
        onJumpToLove(target.elementId || "soul-chapter-love");
      } else {
        onJumpSection?.(target.elementId || "soul-chapter-love");
      }
      return;
    }
    onJumpSection?.("soul-spectrums");
  }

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
            <span className="soul-hero-why-summary-text min-w-0 flex-1">
              <span className="soul-hero-why-label">{t("soul.chrome.whyItFeels")}</span>
              <span className="soul-hero-why-hint">{t("soul.chrome.whyHint")}</span>
            </span>
            {whyModel.summaryPill ? (
              <span
                className="soul-why-summary-pill"
                data-testid="soul-why-summary-pill"
              >
                {whyModel.summaryPill}
              </span>
            ) : null}
          </summary>

          <div
            className="soul-hero-why-body space-y-3"
            data-testid={result.badges.length > 0 ? "soul-badges" : undefined}
          >
            {/* 1. Visual 2-chart overlap schematic + 3 beginner recipe rows */}
            <section
              className="soul-why-overview-card"
              data-testid="soul-why-overview"
            >
              <div className="soul-why-equation">
                <span className="soul-why-eq-chip">
                  <strong>{whyModel.labels.you}</strong>
                  <span>{whyModel.selfType}</span>
                </span>
                <span className="soul-why-eq-op" aria-hidden>
                  +
                </span>
                <span className="soul-why-eq-chip is-them">
                  <strong>{whyModel.friendName}</strong>
                  <span>{whyModel.friendType}</span>
                </span>
                {whyModel.compositeDefined != null ? (
                  <>
                    <span className="soul-why-eq-op" aria-hidden>
                      →
                    </span>
                    <span className="soul-why-eq-chip is-together">
                      <strong>{whyModel.labels.together}</strong>
                      <span>{`${whyModel.compositeDefined}/9`}</span>
                    </span>
                  </>
                ) : null}
              </div>

              <div className="soul-why-overview-grid">
                <SoulWhyMiniChart
                  centers={whyModel.centers}
                  defaultCenterKey={whyModel.defaultCenterKey}
                  labels={whyModel.labels}
                  onJumpToCenter={onJumpToCenter}
                />

                <div className="space-y-2">
                  <p className="soul-why-section-kicker">
                    {whyModel.labels.howChartsCombine}
                  </p>
                  <div className="space-y-2">
                    {whyModel.recipeRows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => handleWhyJump(row.target)}
                        className={`soul-why-recipe-btn tone-${row.tone}`}
                        disabled={!canJump}
                      >
                        <span className={`soul-why-recipe-badge tone-${row.tone}`}>
                          {row.badge}
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block text-xs font-semibold text-fg">
                            {row.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-snug text-fg-secondary">
                            {row.explanation}
                          </span>
                        </span>
                        {canJump ? (
                          <ArrowUpRight
                            className="h-3.5 w-3.5 shrink-0 text-fg-muted"
                            aria-hidden
                          />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Main pattern + live channel tags + optional undertone Card Footer */}
            {whyModel.mainPattern ? (
              <section
                className="soul-why-card"
                data-testid="soul-hero-why-line"
              >
                <div className="space-y-2 px-3.5 py-3">
                  <p className="soul-why-section-kicker">
                    {whyModel.mainPattern.eyebrow}
                  </p>
                  <h3 className="text-sm font-semibold text-fg">
                    {whyModel.mainPattern.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-fg-secondary">
                    {whyModel.mainPattern.explanation}
                  </p>
                  {whyModel.mainPattern.activeTags.length > 0 ? (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-xs font-medium text-fg-muted">
                        {whyModel.labels.activeLinks}
                      </p>
                      <div className="soul-playbook-tags">
                        {whyModel.mainPattern.activeTags.map((tag) => (
                          <span key={tag} className="soul-playbook-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                {whyModel.mainPattern.undertone ? (
                  <div
                    className="soul-why-card-footer is-warm"
                    data-testid="soul-secondary-signature"
                  >
                    <p className="text-xs leading-relaxed text-fg">
                      <span className="soul-cue-pill is-warm">
                        {whyModel.mainPattern.undertone.eyebrow}
                      </span>
                      <span className="font-semibold text-fg">
                        {whyModel.mainPattern.undertone.title}:
                      </span>{" "}
                      <span className="text-fg-secondary">
                        {whyModel.mainPattern.undertone.explanation}
                      </span>
                    </p>
                  </div>
                ) : null}
              </section>
            ) : null}

            {/* 3. Key chart signal cards (Card Footer aesthetic + direct jump CTAs) */}
            {whyModel.signals.length > 0 ? (
              <div className="space-y-2.5">
                <p className="soul-why-section-kicker px-0.5">
                  {whyModel.labels.keySignals}
                </p>
                {whyModel.signals.map((signal) => {
                  const isWarm = signal.tone === "warm";
                  return (
                    <section
                      key={signal.id}
                      className="soul-why-card"
                      data-testid={`soul-badge-${signal.id}`}
                    >
                      <div className="space-y-1.5 px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`soul-why-cat-pill tone-${signal.tone}`}>
                            {signal.category}
                          </span>
                          <span
                            className="soul-why-term-pill"
                            title={whyModel.labels.inHdTerms}
                          >
                            {signal.hdTerm}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-fg">
                          {signal.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-fg-secondary">
                          {signal.whatItFeelsLike}
                        </p>
                      </div>

                      <div
                        className={`soul-why-card-footer${isWarm ? " is-warm" : ""}`}
                      >
                        <p className="text-xs leading-relaxed text-fg">
                          <span
                            className={`soul-cue-pill${isWarm ? " is-warm" : ""}`}
                          >
                            {whyModel.labels.whatThisMeans}
                          </span>
                          {signal.takeaway}
                        </p>
                        {canJump ? (
                          <button
                            type="button"
                            onClick={() => handleWhyJump(signal.target)}
                            className={`soul-why-jump-btn mt-2${isWarm ? " is-warm" : ""}`}
                          >
                            <span>{signal.ctaLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          </button>
                        ) : null}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : null}

            {/* 4. Keep reading below roadmap */}
            <div className="space-y-2 pt-1" data-testid="soul-why-explore">
              <p className="soul-why-section-kicker px-0.5">
                {whyModel.labels.keepReading}
              </p>
              <div className="soul-why-explore-grid">
                {whyModel.exploreTiles.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => handleWhyJump(tile.target)}
                    disabled={!canJump}
                    className={`soul-why-explore-tile tone-${tile.tone}`}
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-fg">
                        {tile.title}
                      </span>
                      {tile.countBadge ? (
                        <span className={`soul-why-recipe-badge tone-${tile.tone}`}>
                          {tile.countBadge}
                        </span>
                      ) : (
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-fg-muted"
                          aria-hidden
                        />
                      )}
                    </span>
                    <span className="mt-1 block text-left text-xs leading-snug text-fg-secondary">
                      {tile.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </details>
      ) : null}

      <p className="soul-hero-disclaimer type-caption" data-testid="soul-disclaimer">
        {disclaimer}
      </p>
    </div>
  );
}
