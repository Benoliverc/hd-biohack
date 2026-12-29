"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { displayCenter } from "@/lib/hdCore";
import { triggerHaptic } from "@/lib/haptics";
import { useSoulCopy } from "@/lib/soulCopy";
import { buildPartnerLoveChemistry } from "@/lib/soulBottomTabs";
import {
  resolveLoveEditorialText,
  stripDuplicateLead,
} from "@/lib/soulEditorialCopy";
import {
  definedTogetherCenterKey,
  shouldSkipTheCurrent,
  type ConditioningRow,
} from "@/lib/soulCenterCounts";
import type {
  ChannelRolesInput,
  SoulChannelJump,
} from "@/lib/soulMechanicsUpgrade";
import type {
  SoulLoveGuidanceItem,
  SoulPartnerOverview,
} from "@/lib/api";

type Props = {
  overview: SoulPartnerOverview;
  /** Partner chart first name only (never full name / birth details). */
  partnerFirstName?: string | null;
  yourType?: string | null;
  theirType?: string | null;
  yourProfile?: string | null;
  theirProfile?: string | null;
  yourAuthority?: string | null;
  theirAuthority?: string | null;
  channelRoles?: ChannelRolesInput;
  /** One-line reason + Chart link (optional, usually shown with pickers). */
  reasonLine?: ReactNode;
  /** Kept for call-site compatibility. */
  chapterActive?: boolean;
  /** Kept for call-site compatibility; Centers tab now owns the count sentence. */
  togetherCountText?: string | null;
  /** Composite defined center keys. Null leaves bank copy unchanged. */
  compositeDefinedCenters?: readonly string[] | null;
  /** Natal conditioning strip. Null leaves bank copy unchanged. */
  conditioningStrip?: readonly ConditioningRow[] | null;
  onJumpToChannel?: (jump: SoulChannelJump) => void;
  onJumpToCenter?: (center: string) => void;
};

type ClickScrapeTab = "harmonies" | "frictions";

function hasText(value?: string | null): boolean {
  return Boolean(value && value.trim());
}

function TryFooter({
  text,
  testId,
  warm = false,
}: {
  text?: string | null;
  testId?: string;
  warm?: boolean;
}) {
  const { t } = useI18n();
  if (!hasText(text)) return null;
  return (
    <div className={`soul-aligned-footer${warm ? " is-warm" : ""}`} data-testid={testId}>
      <div className="soul-aligned-footer-row is-inline">
        <span className={`soul-cue-pill${warm ? " is-warm" : ""}`}>
          {t("soul.partner.try")}
        </span>
        <span>{text}</span>
      </div>
    </div>
  );
}

function GuidanceBlock({
  testId,
  itemTestIdPrefix,
  items,
  tone,
  definedCenters,
  conditioningStrip,
  partnerFirstName,
  yourType,
  theirType,
}: {
  testId: string;
  itemTestIdPrefix: string;
  items: SoulLoveGuidanceItem[];
  tone: ClickScrapeTab;
  definedCenters: readonly string[] | null;
  conditioningStrip: readonly ConditioningRow[] | null;
  partnerFirstName?: string | null;
  yourType?: string | null;
  theirType?: string | null;
}) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  if (!items.length) return null;
  const dotClass =
    tone === "harmonies" ? "soul-person-dot is-click" : "soul-person-dot is-them";
  const opts = { name: partnerFirstName, youType: yourType, theyType: theirType };
  return (
    <section className="pt-0" data-testid={testId}>
      <ul className="divide-y divide-border">
        {items.map((item) => {
          const centerKey = definedTogetherCenterKey(item.id, definedCenters, conditioningStrip);
          const centerName = centerKey ? displayCenter(centerKey, locale) : "";
          const bodyText = centerKey
            ? t("soul.partner.definedTogether.body")
            : resolveLoveEditorialText(
                locale,
                item.body_part,
                sc(item.body_part, item.body),
                opts,
              );
          return (
            <li
              key={item.id}
              className="px-4 py-3 sm:px-5"
              data-testid={`${itemTestIdPrefix}-${item.id}`}
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-fg">
                <span className={dotClass} aria-hidden />
                <span>
                  {centerKey
                    ? t("soul.partner.definedTogether.title", { center: centerName })
                    : sc(item.title_part, item.title)}
                </span>
              </p>
              <p className="mt-1 max-w-prose pl-4 text-[13.5px] leading-relaxed text-fg-secondary">
                {bodyText}
              </p>
              {centerKey ? (
                <p className="mt-1.5 max-w-prose pl-4 text-xs leading-relaxed text-fg-secondary">
                  {t("soul.partner.definedTogether.try")}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Aligned Partner Love guidance with a warm intro gradient and pair-specific
 * chemistry insights derived from the live composite chart.
 */
export default function PartnerOverviewCard({
  overview,
  partnerFirstName,
  yourType,
  theirType,
  yourProfile,
  theirProfile,
  yourAuthority,
  theirAuthority,
  channelRoles,
  reasonLine,
  compositeDefinedCenters = null,
  conditioningStrip = null,
  onJumpToChannel,
  onJumpToCenter,
}: Props) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  const harmonies = overview.harmonies ?? [];
  const frictions = overview.frictions ?? [];
  const [clickTab, setClickTab] = useState<ClickScrapeTab>(() =>
    harmonies.length > 0 ? "harmonies" : "frictions",
  );

  const opts = { name: partnerFirstName, youType: yourType, theyType: theirType };
  const hook = sc(overview.hook_part, overview.hook);
  const theCurrent = sc(overview.the_current_part, overview.the_current);
  const howYouLove = resolveLoveEditorialText(
    locale,
    overview.how_you_love_part,
    sc(overview.how_you_love_part, overview.how_you_love),
    opts,
  );
  const howTheyLove = resolveLoveEditorialText(
    locale,
    overview.how_they_love_part,
    sc(overview.how_they_love_part, overview.how_they_love),
    opts,
  );
  const whatThisAsks = sc(overview.what_this_asks_part, overview.what_this_asks);
  const tenderSpots = sc(overview.tender_spots_part, overview.tender_spots);
  const tryThis = sc(overview.try_this_part, overview.try_this);
  const decide = overview.how_you_decide;
  const communicate = overview.how_you_communicate;
  const decideTitle = decide ? sc(decide.title_part, decide.title) : "";
  const decideBodyRaw = decide
    ? resolveLoveEditorialText(
        locale,
        decide.body_part,
        sc(decide.body_part, decide.body),
        opts,
      )
    : "";
  const decideBody = stripDuplicateLead(decideTitle, decideBodyRaw);
  const decideTry = decide ? sc(decide.try_part, decide.try) : "";
  const talkBody = communicate
    ? resolveLoveEditorialText(
        locale,
        communicate.body_part,
        sc(communicate.body_part, communicate.body),
        opts,
      )
    : "";
  const talkVoice = communicate
    ? resolveLoveEditorialText(
        locale,
        communicate.voice_part,
        sc(communicate.voice_part, communicate.voice || ""),
        opts,
      )
    : "";
  const talkTry = communicate
    ? resolveLoveEditorialText(
        locale,
        communicate.try_part,
        sc(communicate.try_part, communicate.try),
        opts,
      )
    : "";
  const clashBody = overview.when_you_clash
    ? resolveLoveEditorialText(
        locale,
        overview.when_you_clash.body_part,
        sc(overview.when_you_clash.body_part, overview.when_you_clash.body),
        opts,
      )
    : "";
  const clashTryText = overview.when_you_clash
    ? resolveLoveEditorialText(
        locale,
        overview.when_you_clash.try_part,
        sc(overview.when_you_clash.try_part, overview.when_you_clash.try),
        opts,
      )
    : "";

  const title = partnerFirstName?.trim()
    ? t("soul.partner.youAnd", { name: partnerFirstName.trim() })
    : t("soul.partner.youTwo");
  const theyHeading = partnerFirstName?.trim()
    ? t("soul.partner.howNameLoves", { name: partnerFirstName.trim() })
    : t("soul.partner.howTheyLove");
  const typeLine =
    yourType && theirType
      ? t("soul.partner.typesAnd", { yourType, theirType })
      : null;
  const definedCenters = compositeDefinedCenters ?? null;

  const chemistry = useMemo(
    () =>
      buildPartnerLoveChemistry({
        locale,
        partnerName: partnerFirstName,
        yourType,
        theirType,
        yourProfile,
        theirProfile,
        yourAuthority,
        theirAuthority,
        channelRoles,
        conditioningStrip,
        compositeDefinedCenters: definedCenters,
      }),
    [
      locale,
      partnerFirstName,
      yourType,
      theirType,
      yourProfile,
      theirProfile,
      yourAuthority,
      theirAuthority,
      channelRoles,
      conditioningStrip,
      definedCenters,
    ],
  );

  const hasCurrent = hasText(theCurrent) && !shouldSkipTheCurrent(hook, theCurrent);
  const hasHowYouLove = hasText(howYouLove) || hasText(howTheyLove);
  const hasHarmonyFriction = harmonies.length > 0 || frictions.length > 0;
  const hasDecide = Boolean(decide);
  const hasCommunicate = Boolean(communicate);
  const hardWhy = hasText(clashBody)
    ? clashBody
    : hasText(whatThisAsks)
      ? whatThisAsks
      : tenderSpots;
  const hardTry = hasText(clashTryText) ? clashTryText : tryThis;
  const hasWhenItsHard = hasText(hardWhy) || hasText(hardTry);

  const activeClickTab: ClickScrapeTab =
    clickTab === "harmonies" && harmonies.length === 0
      ? "frictions"
      : clickTab === "frictions" && frictions.length === 0
        ? "harmonies"
        : clickTab;

  return (
    <div
      className="space-y-3"
      data-testid="soul-partner-overview"
      data-love-guidance="true"
    >
      {/* Warm Partner Love Intro Card */}
      <article className="soul-aligned-card soul-love-intro-card">
        <div className="p-4 sm:p-5">
          <p className="soul-aligned-kicker is-warm">{t("soul.aligned.loveKicker")}</p>
          <h2
            className="display-serif mt-1 text-2xl font-medium text-fg sm:text-[26px]"
            data-testid="soul-partner-pair-title"
          >
            {title}
          </h2>
          {typeLine ? (
            <p className="mt-2 inline-block rounded-full border border-border bg-canvas px-2.5 py-0.5 text-xs font-medium text-fg-secondary">
              {typeLine}
            </p>
          ) : null}
          {reasonLine ? <div className="mt-2">{reasonLine}</div> : null}
          <p
            className="mt-3 max-w-prose text-[15px] leading-relaxed text-fg"
            data-testid="soul-partner-hook"
          >
            {hook}
          </p>
          {hasCurrent ? (
            <p
              className="mt-1.5 max-w-prose text-sm leading-relaxed text-fg-secondary"
              data-testid="soul-partner-the-current"
            >
              {theCurrent}
            </p>
          ) : null}
          {chemistry.chips.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5" data-testid="soul-love-chemistry-chips">
              {chemistry.chips.map((chip) => {
                const label =
                  chip.kind === "spark"
                    ? t("soul.aligned.love.chipSpark", {
                        channel: chip.channelName || "",
                        gates: chip.gates || "",
                      })
                    : chip.kind === "shared"
                      ? t("soul.aligned.love.chipShared", {
                          channel: chip.channelName || "",
                          gates: chip.gates || "",
                        })
                      : chip.kind === "center"
                        ? t("soul.aligned.love.chipCenter", {
                            center: chip.centerName || "",
                          })
                        : t("soul.aligned.love.chipProfile", {
                            a: chip.profileA || "",
                            b: chip.profileB || "",
                          });
                const dotClass =
                  chip.tone === "shared"
                    ? "soul-person-dot is-shared"
                    : chip.tone === "profile"
                      ? "soul-person-dot is-solo"
                      : "soul-person-dot is-spark";
                const canJump =
                  (chip.jumpChannel && onJumpToChannel) || (chip.jumpCenter && onJumpToCenter);
                if (!canJump) {
                  return (
                    <span key={chip.id} className="soul-chem-chip is-static">
                      <span className={dotClass} aria-hidden />
                      <span>{label}</span>
                    </span>
                  );
                }
                return (
                  <button
                    key={chip.id}
                    type="button"
                    className="soul-chem-chip focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    onClick={() => {
                      void triggerHaptic("light");
                      if (chip.jumpChannel && onJumpToChannel) {
                        onJumpToChannel(chip.jumpChannel);
                      } else if (chip.jumpCenter && onJumpToCenter) {
                        onJumpToCenter(chip.jumpCenter);
                      }
                    }}
                  >
                    <span className={dotClass} aria-hidden />
                    <span>{label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-fg-muted" aria-hidden />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </article>

      {/* Pair-Specific Partner Chemistry Insights */}
      {chemistry.insights.length > 0 ? (
        <article className="soul-aligned-card" data-testid="soul-love-chemistry">
          <div className="px-4 pb-2 pt-4 sm:px-5 sm:pt-5">
            <p className="soul-aligned-kicker is-warm">
              {t("soul.aligned.love.chemistryKicker")}
            </p>
            <h3 className="display-serif mt-0.5 text-[19px] leading-snug text-fg">
              {t("soul.aligned.love.chemistryLead")}
            </h3>
          </div>
          <ul className="divide-y divide-border">
            {chemistry.insights.map((ins) => (
              <li
                key={ins.id}
                className="px-4 py-3.5 sm:px-5"
                data-testid={`soul-love-insight-${ins.id}`}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                  {t(ins.labelKey)}
                </p>
                <p className="mt-1 text-[15px] font-semibold leading-snug text-fg">
                  {ins.title}
                </p>
                <p className="mt-1 max-w-prose text-[13.5px] leading-relaxed text-fg-secondary">
                  {ins.body}
                </p>
                {ins.jumpChannel && onJumpToChannel ? (
                  <button
                    type="button"
                    className="soul-love-inline-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    onClick={() => {
                      void triggerHaptic("light");
                      onJumpToChannel(ins.jumpChannel!);
                    }}
                  >
                    <span>{t("soul.aligned.love.seeChannel")}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </button>
                ) : ins.jumpCenter && onJumpToCenter ? (
                  <button
                    type="button"
                    className="soul-love-inline-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    onClick={() => {
                      void triggerHaptic("light");
                      onJumpToCenter(ins.jumpCenter!);
                    }}
                  >
                    <span>{t("soul.aligned.love.seeCenter")}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          <TryFooter text={chemistry.tryLine} warm />
        </article>
      ) : null}

      {hasDecide && decide ? (
        <section
          id="soul-love-decide"
          className="soul-aligned-card"
          data-testid="soul-love-decide"
        >
          <div className="p-4 sm:p-5">
            <h3 className="soul-aligned-kicker is-muted">{t("soul.partner.howYouDecide")}</h3>
            {decideTitle ? (
              <p className="mt-1 text-[15px] font-semibold leading-snug text-fg">
                {decideTitle}
              </p>
            ) : null}
            <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-fg">{decideBody}</p>
          </div>
          <TryFooter text={decideTry} />
        </section>
      ) : null}

      {hasCommunicate && communicate ? (
        <section className="soul-aligned-card" data-testid="soul-love-communicate">
          <div className="p-4 sm:p-5">
            <h3 className="soul-aligned-kicker is-muted">{t("soul.partner.howYouTalk")}</h3>
            <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-fg">{talkBody}</p>
            {hasText(talkVoice) ? (
              <p
                className="soul-love-voice mt-2.5 max-w-prose text-[13px] leading-relaxed text-fg-secondary"
                data-testid="soul-love-communicate-voice"
              >
                <span className="font-semibold text-fg">{t("soul.partner.voiceNote")}:</span>{" "}
                {talkVoice}
              </p>
            ) : null}
          </div>
          <TryFooter text={talkTry} />
        </section>
      ) : null}

      {hasHowYouLove ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {hasText(howYouLove) ? (
            <div className="soul-aligned-card p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                <span className="soul-person-dot is-you" aria-hidden />
                <span>{t("soul.partner.howYouLove")}</span>
              </h3>
              <p
                className="mt-1.5 max-w-prose text-[13.5px] leading-relaxed text-fg"
                data-testid="soul-partner-how-you-love"
              >
                {howYouLove}
              </p>
            </div>
          ) : null}
          {hasText(howTheyLove) ? (
            <div className="soul-aligned-card p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                <span className="soul-person-dot is-them" aria-hidden />
                <span>{theyHeading}</span>
              </h3>
              <p
                className="mt-1.5 max-w-prose text-[13.5px] leading-relaxed text-fg"
                data-testid="soul-partner-how-they-love"
              >
                {howTheyLove}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      {hasHarmonyFriction ? (
        <div className="soul-aligned-card" data-testid="soul-love-click-scrape">
          <div
            className="soul-love-segment"
            role="group"
            aria-label={t("soul.partner.clickScrapeAria")}
          >
            {harmonies.length > 0 ? (
              <button
                type="button"
                data-testid="soul-love-segment-harmonies"
                aria-pressed={activeClickTab === "harmonies"}
                onClick={() => {
                  void triggerHaptic("light");
                  setClickTab("harmonies");
                }}
                className={`soul-love-segment-btn${
                  activeClickTab === "harmonies" ? " is-active" : ""
                }`}
              >
                <span>{t("soul.partner.whereYouClick")}</span>
                <span className="soul-love-segment-count">{harmonies.length}</span>
              </button>
            ) : null}
            {frictions.length > 0 ? (
              <button
                type="button"
                data-testid="soul-love-segment-frictions"
                aria-pressed={activeClickTab === "frictions"}
                onClick={() => {
                  void triggerHaptic("light");
                  setClickTab("frictions");
                }}
                className={`soul-love-segment-btn is-scrape${
                  activeClickTab === "frictions" ? " is-active" : ""
                }`}
              >
                <span>{t("soul.partner.whereItScrapes")}</span>
                <span className="soul-love-segment-count">{frictions.length}</span>
              </button>
            ) : null}
          </div>

          <div className="soul-p1-enter" key={activeClickTab}>
            {activeClickTab === "harmonies" ? (
              <GuidanceBlock
                testId="soul-love-harmonies"
                itemTestIdPrefix="soul-love-harmony"
                items={harmonies}
                tone="harmonies"
                definedCenters={definedCenters}
                conditioningStrip={conditioningStrip}
                partnerFirstName={partnerFirstName}
                yourType={yourType}
                theirType={theirType}
              />
            ) : (
              <GuidanceBlock
                testId="soul-love-frictions"
                itemTestIdPrefix="soul-love-friction"
                items={frictions}
                tone="frictions"
                definedCenters={definedCenters}
                conditioningStrip={conditioningStrip}
                partnerFirstName={partnerFirstName}
                yourType={yourType}
                theirType={theirType}
              />
            )}
          </div>
        </div>
      ) : null}

      {hasWhenItsHard ? (
        <section className="soul-aligned-card" data-testid="soul-love-hard">
          <div className="p-4 sm:p-5">
            <h3 className="soul-aligned-kicker is-warm">{t("soul.partner.whenItsHard")}</h3>
            {hasText(hardWhy) ? (
              <p
                className="mt-1.5 max-w-prose text-sm leading-relaxed text-fg"
                data-testid="soul-love-clash"
              >
                {hardWhy}
              </p>
            ) : null}
          </div>
          <TryFooter
            text={hardTry}
            warm
            testId={hasText(clashTryText) ? undefined : "soul-partner-try-this"}
          />
        </section>
      ) : null}
    </div>
  );
}
