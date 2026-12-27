"use client";

import { useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { displayCenter } from "@/lib/hdCore";
import { triggerHaptic } from "@/lib/haptics";
import { useSoulCopy } from "@/lib/soulCopy";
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
  SoulLoveGuidanceItem,
  SoulPartnerOverview,
} from "@/lib/api";

type Props = {
  overview: SoulPartnerOverview;
  /** Partner chart first name only (never full name / birth details). */
  partnerFirstName?: string | null;
  yourType?: string | null;
  theirType?: string | null;
  /** One-line reason + Chart link (optional, usually shown with pickers). */
  reasonLine?: ReactNode;
  /**
   * Kept for call-site compatibility. The chapter is now one open surface
   * with no inner subchapters, so this flag is unused.
   */
  chapterActive?: boolean;
  /** Same sentence the Centers chapter renders. Null skips the Together line. */
  togetherCountText: string | null;
  /** Composite defined center keys. Null leaves bank copy unchanged. */
  compositeDefinedCenters?: readonly string[] | null;
  /** Natal conditioning strip. Null leaves bank copy unchanged. */
  conditioningStrip?: readonly ConditioningRow[] | null;
};

type ClickScrapeTab = "harmonies" | "frictions";

function hasText(value?: string | null): boolean {
  return Boolean(value && value.trim());
}

function TryLine({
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
    <p
      className={`soul-love-try type-body text-fg${warm ? " is-warm" : ""}`}
      data-testid={testId}
    >
      <span className={`soul-cue-pill${warm ? " is-warm" : ""}`}>
        {t("soul.partner.try")}
      </span>
      {text}
    </p>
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
  const dotClass = tone === "harmonies" ? "soul-love-dot is-click" : "soul-love-dot is-scrape";
  const opts = { name: partnerFirstName, youType: yourType, theyType: theirType };
  return (
    <section className="pt-0" data-testid={testId}>
      <ul className="divide-y divide-border">
        {items.map((item) => {
          const centerKey = definedTogetherCenterKey(item.id, definedCenters, conditioningStrip);
          const centerName = centerKey ? displayCenter(centerKey) : "";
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
              className="py-3 first:pt-1 last:pb-1"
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
              <p className="mt-1 pl-4 type-body text-fg max-w-prose">
                {bodyText}
              </p>
              {centerKey ? (
                <p className="mt-1.5 pl-4 text-xs leading-relaxed text-fg-secondary max-w-prose">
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
 * Calm, scannable Partner Love guidance. Mount only when friend.role === "partner"
 * and partner_overview is present.
 */
export default function PartnerOverviewCard({
  overview,
  partnerFirstName,
  yourType,
  theirType,
  reasonLine,
  togetherCountText,
  compositeDefinedCenters = null,
  conditioningStrip = null,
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
  const hasMeetBand = hasDecide || hasCommunicate;
  const hasClickBand = hasHarmonyFriction || hasWhenItsHard;

  const activeClickTab: ClickScrapeTab =
    clickTab === "harmonies" && harmonies.length === 0
      ? "frictions"
      : clickTab === "frictions" && frictions.length === 0
        ? "harmonies"
        : clickTab;

  return (
    <div
      className="rounded-2xl bg-transparent p-1 sm:p-2"
      data-testid="soul-partner-overview"
      data-love-guidance="true"
    >
      <h2
        className="display-serif text-2xl font-medium text-fg sm:text-[26px]"
        data-testid="soul-partner-pair-title"
      >
        {title}
      </h2>
      {typeLine ? (
        <p className="mt-2 inline-block rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-medium text-fg-secondary">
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
          className="mt-1.5 type-body text-fg-secondary max-w-prose"
          data-testid="soul-partner-the-current"
        >
          {theCurrent}
        </p>
      ) : null}
      {togetherCountText ? (
        <p
          className="mt-3 flex items-center gap-2 text-xs leading-relaxed text-fg-muted max-w-prose"
          data-testid="soul-love-together-count"
        >
          <span className="soul-love-dot is-click" aria-hidden />
          <span>{togetherCountText}</span>
        </p>
      ) : null}

      <div className="mt-5 space-y-4">
        {hasMeetBand ? (
          <div className="space-y-3">
            {hasDecide && decide ? (
              <section
                id="soul-love-decide"
                className="overflow-hidden rounded-xl border border-border bg-elevated"
                data-testid="soul-love-decide"
              >
                <div className="px-4 py-3.5">
                  <h3 className="soul-love-kicker">{t("soul.partner.howYouDecide")}</h3>
                  {decideTitle ? (
                    <p className="mt-1 text-[15px] font-semibold leading-snug text-fg">
                      {decideTitle}
                    </p>
                  ) : null}
                  <p className="mt-1.5 type-body text-fg max-w-prose">
                    {decideBody}
                  </p>
                </div>
                <TryLine text={decideTry} />
              </section>
            ) : null}

            {hasCommunicate && communicate ? (
              <section
                className="overflow-hidden rounded-xl border border-border bg-elevated"
                data-testid="soul-love-communicate"
              >
                <div className="px-4 py-3.5">
                  <h3 className="soul-love-kicker">{t("soul.partner.howYouTalk")}</h3>
                  <p className="mt-1.5 type-body text-fg max-w-prose">
                    {talkBody}
                  </p>
                  {hasText(talkVoice) ? (
                    <p
                      className="soul-love-voice mt-2.5 text-xs leading-relaxed text-fg-secondary max-w-prose"
                      data-testid="soul-love-communicate-voice"
                    >
                      <span className="font-semibold text-fg">
                        {t("soul.partner.voiceNote")}:
                      </span>{" "}
                      {talkVoice}
                    </p>
                  ) : null}
                </div>
                <TryLine text={talkTry} />
              </section>
            ) : null}
          </div>
        ) : null}

        {hasHowYouLove ? (
          <section className="grid gap-3 sm:grid-cols-2">
            {hasText(howYouLove) ? (
              <div className="rounded-xl border border-border bg-elevated px-4 py-3.5">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                  <span className="soul-love-dot is-you" aria-hidden />
                  <span>{t("soul.partner.howYouLove")}</span>
                </h3>
                <p
                  className="mt-1.5 type-body text-fg max-w-prose"
                  data-testid="soul-partner-how-you-love"
                >
                  {howYouLove}
                </p>
              </div>
            ) : null}
            {hasText(howTheyLove) ? (
              <div className="rounded-xl border border-border bg-elevated px-4 py-3.5">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                  <span className="soul-love-dot is-them" aria-hidden />
                  <span>{theyHeading}</span>
                </h3>
                <p
                  className="mt-1.5 type-body text-fg max-w-prose"
                  data-testid="soul-partner-how-they-love"
                >
                  {howTheyLove}
                </p>
              </div>
            ) : null}
          </section>
        ) : null}

        {hasClickBand ? (
          <div className="space-y-3">
            {hasHarmonyFriction ? (
              <div className="soul-love-list-card" data-testid="soul-love-click-scrape">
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

                <div className="px-4 pb-3 pt-2 soul-p1-enter" key={activeClickTab}>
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
              <section
                className="soul-love-hard-card"
                data-testid="soul-love-hard"
              >
                <div className="px-4 py-3.5">
                  <h3 className="soul-love-kicker">{t("soul.partner.whenItsHard")}</h3>
                  {hasText(hardWhy) ? (
                    <p
                      className="mt-1.5 type-body text-fg max-w-prose"
                      data-testid="soul-love-clash"
                    >
                      {hardWhy}
                    </p>
                  ) : null}
                </div>
                <TryLine
                  text={hardTry}
                  warm
                  testId={hasText(clashTryText) ? undefined : "soul-partner-try-this"}
                />
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
