"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { SoulSyncResult } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n, type MessageKey } from "@/lib/i18n";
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

function quadrantLabelKey(q: CompassQuadrant): MessageKey {
  return `soul.compass.quadrant.${q}` as MessageKey;
}

type SoulHeroCardProps = {
  result: SoulSyncResult;
  isPartner: boolean;
  friendLabel: string | null | undefined;
  disclaimer: string;
  compassQuadrant?: CompassQuadrant | null;
  hideDisclaimer?: boolean;
  expandAllSignal?: { expanded: boolean; seq: number } | null;
  onJumpToCompass?: () => void;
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
  hideDisclaimer = false,
  expandAllSignal = null,
  onJumpToCompass,
  onJumpToChannel,
  onJumpToCenter,
  onJumpToPlaybookCard,
  onJumpToLove,
  onJumpSection,
}: SoulHeroCardProps) {
  const { t, locale } = useI18n();
  const [whyOpen, setWhyOpen] = useState(false);

  useEffect(() => {
    setWhyOpen(false);
  }, [result.friend?.id]);

  useEffect(() => {
    if (!expandAllSignal) return;
    setWhyOpen(expandAllSignal.expanded);
  }, [expandAllSignal]);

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
      className={`soul-hero-calm rounded-2xl border border-border bg-elevated overflow-hidden${
        isPartner ? " is-partner" : ""
      }`}
      data-testid="soul-hero"
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="soul-hero-kicker type-caption uppercase tracking-wide text-fg-secondary">
            {kicker}
          </p>
          {compassQuadrant && onJumpToCompass ? (
            <button
              type="button"
              data-testid="soul-ribbon-quadrant"
              onClick={onJumpToCompass}
              className={`soul-quad-pill q-${compassQuadrant} shrink-0`}
              title={t("soul.nav.jumpToCompassAria", { name: friendLabel || "" })}
            >
              <span>{t(quadrantLabelKey(compassQuadrant))}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          ) : null}
        </div>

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
              {isPartner
                ? t("soul.sig.magnetic_alchemy.chip")
                : t("soul.sig.person.magnetic_alchemy.chip")}
            </span>
          ) : null}
        </div>

        {closed.paragraph1 ? (
          <p
            className="soul-hero-copy mt-2.5 max-w-2xl"
            data-testid={isPartner ? "soul-partner-signature-hook" : "soul-person-signature-body"}
          >
            {closed.paragraph1}
          </p>
        ) : null}
        {!showWhy && closed.paragraph2 ? (
          <p className="soul-hero-copy mt-2.5 max-w-2xl" data-testid="soul-hero-paragraph-2">
            {closed.paragraph2}
          </p>
        ) : null}
      </div>

      {showWhy ? (
        <details
          open={whyOpen}
          onToggle={(e) => setWhyOpen((e.currentTarget as HTMLDetailsElement).open)}
          className="disclosure group soul-hero-why is-flush"
          data-testid="soul-hero-why"
        >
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
            className="soul-hero-why-body space-y-4 px-4 pb-4 pt-2 sm:px-5"
            data-testid={result.badges.length > 0 ? "soul-badges" : undefined}
          >
            {closed.paragraph2 ? (
              <p
                className="text-[14px] leading-relaxed text-fg-secondary max-w-prose"
                data-testid="soul-hero-paragraph-2"
              >
                {closed.paragraph2}
              </p>
            ) : null}
            {/* Beat 1: One-sentence mental model + open 9-center map + 3 hairline summary rows */}
            <section className="space-y-3.5" data-testid="soul-why-overview">
              <p className="text-[15px] leading-relaxed text-fg max-w-prose">
                {whyModel.mentalModel}
              </p>

              <SoulWhyMiniChart
                centers={whyModel.centers}
                defaultCenterKey={whyModel.defaultCenterKey}
                labels={whyModel.labels}
                onJumpToCenter={onJumpToCenter}
              >
                <ul className="soul-why-summary-list">
                  {whyModel.summaryRows.map((row) => (
                    <li key={row.id} className="soul-why-summary-row">
                      <span
                        className={`soul-why-summary-dot tone-${row.tone}`}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        {canJump ? (
                          <button
                            type="button"
                            onClick={() => handleWhyJump(row.target)}
                            className="soul-why-row-btn"
                          >
                            <span className="block text-sm font-semibold leading-snug text-fg">
                              {row.title}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-fg-secondary">
                              {row.body}
                            </span>
                          </button>
                        ) : (
                          <>
                            <p className="text-sm font-semibold leading-snug text-fg">
                              {row.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
                              {row.body}
                            </p>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </SoulWhyMiniChart>
            </section>

            {/* Beat 2: Warm main pattern prose + Card Footer highlights */}
            <section className="space-y-3 border-t border-border pt-3.5">
              {whyModel.mainPattern ? (
                <div className="space-y-1.5" data-testid="soul-hero-why-line">
                  <p className="text-sm leading-relaxed text-fg max-w-prose">
                    {whyModel.mainPattern.explanation}
                  </p>
                  {whyModel.mainPattern.undertone ? (
                    <p
                      className="text-xs leading-relaxed text-fg-secondary max-w-prose"
                      data-testid="soul-secondary-signature"
                    >
                      {whyModel.mainPattern.undertone}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {whyModel.signals.length > 0 ? (
                <div className="space-y-2.5">
                  {whyModel.signals.map((signal) => (
                    <article
                      key={signal.id}
                      className="soul-why-card"
                      data-testid={`soul-badge-${signal.id}`}
                    >
                      <div className="space-y-1.5 px-4 py-3.5">
                        <h3 className="text-[15px] font-semibold leading-snug text-fg">
                          {signal.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-fg-secondary max-w-prose">
                          {signal.whatItFeelsLike}
                        </p>
                        {signal.footnote ? (
                          <p className="pt-0.5 text-xs text-fg-muted">
                            {signal.footnote}
                          </p>
                        ) : null}
                      </div>

                      <div
                        className={`soul-why-card-footer${
                          signal.warm ? " is-warm" : ""
                        }`}
                      >
                        <p className="text-xs leading-relaxed text-fg max-w-prose">
                          {signal.takeaway}
                        </p>
                        {canJump ? (
                          <button
                            type="button"
                            onClick={() => handleWhyJump(signal.target)}
                            className={`soul-why-inline-link${
                              signal.warm ? " is-warm" : ""
                            }`}
                          >
                            <span>{signal.ctaLabel}</span>
                            <span aria-hidden>→</span>
                          </button>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>

            {/* Beat 3: Calm bridge pills */}
            <section className="space-y-2 pt-1" data-testid="soul-why-explore">
              <p className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
                {whyModel.labels.bridgeTitle}
              </p>
              <div className="soul-why-bridge-strip">
                {whyModel.bridgePills.map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => handleWhyJump(pill.target)}
                    disabled={!canJump}
                    className={`soul-why-bridge-pill${
                      pill.warm ? " is-warm" : ""
                    }`}
                  >
                    <span>{pill.label}</span>
                    {pill.meta ? (
                      <span className="soul-why-bridge-meta">{pill.meta}</span>
                    ) : null}
                    <span className="text-fg-muted" aria-hidden>
                      →
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </details>
      ) : null}

      {!hideDisclaimer && disclaimer ? (
        <p className="soul-hero-disclaimer type-caption px-4 pb-4 sm:px-5" data-testid="soul-disclaimer">
          {disclaimer}
        </p>
      ) : null}
    </div>
  );
}
