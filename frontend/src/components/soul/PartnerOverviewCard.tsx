"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, Heart } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { displayCenter, displayType } from "@/lib/hdCore";
import { triggerHaptic } from "@/lib/haptics";
import { useSoulCopy } from "@/lib/soulCopy";
import { quietTypeProfile } from "@/lib/soulPairNames";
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
  /** Optional expand/collapse-all broadcast from Soul page footer toggle. */
  expandAllSignal?: { expanded: boolean; seq: number } | null;
  /** Optional deep-link focus target inside Love (e.g. soul-love-decide). */
  focusElementId?: string | null;
  onJumpToChannel?: (jump: SoulChannelJump) => void;
  onJumpToCenter?: (center: string) => void;
  onOpenPlaybook?: () => void;
};

type ClickScrapeTab = "harmonies" | "frictions";

function hasText(value?: string | null): boolean {
  return Boolean(value && value.trim());
}

function firstLinePreview(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const match = clean.match(/^(.+?[.!?])(?:\s|$)/);
  const first = match ? match[1] : clean;
  if (first.length <= 96) return first;
  return `${first.slice(0, 93).trimEnd()}...`;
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
  openMap,
  onToggle,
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
  openMap: Record<string, boolean>;
  onToggle: (rowKey: string) => void;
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
          const rowKey = `${tone}:${item.id}`;
          const isOpen = Boolean(openMap[rowKey]);
          const centerKey = definedTogetherCenterKey(item.id, definedCenters, conditioningStrip);
          const centerName = centerKey ? displayCenter(centerKey, locale) : "";
          const titleText = centerKey
            ? t("soul.partner.definedTogether.title", { center: centerName })
            : sc(item.title_part, item.title);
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
              data-testid={`${itemTestIdPrefix}-${item.id}`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggle(rowKey)}
                className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className={`${dotClass} mt-1.5`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-snug text-fg">
                      {titleText}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen ? (
                <div className="soul-calm-row-body soul-p1-enter">
                  <div className="px-4 pb-3.5 pt-1 sm:px-5">
                    <p className="max-w-prose text-[13.5px] leading-relaxed text-fg-secondary">
                      {bodyText}
                    </p>
                  </div>
                  {centerKey ? (
                    <TryFooter
                      text={t("soul.partner.definedTogether.try")}
                      warm={tone === "frictions"}
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Calm Partner Love view: warm intro card stays open, guide topics collapse
 * into one quiet sheet, and click/scrape rows expand on tap.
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
  expandAllSignal = null,
  focusElementId = null,
  onJumpToChannel,
  onJumpToCenter,
  onOpenPlaybook,
}: Props) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  const harmonies = useMemo(() => overview.harmonies ?? [], [overview.harmonies]);
  const frictions = useMemo(() => overview.frictions ?? [], [overview.frictions]);
  const [clickTab, setClickTab] = useState<ClickScrapeTab>(() =>
    harmonies.length > 0 ? "harmonies" : "frictions",
  );
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});
  const [openClickRows, setOpenClickRows] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (focusElementId === "soul-love-decide") {
      setOpenRows((prev) => ({ ...prev, decide: true }));
    }
  }, [focusElementId]);

  useEffect(() => {
    if (!expandAllSignal) return;
    if (expandAllSignal.expanded) {
      setOpenRows({
        chemistry: true,
        decide: true,
        talk: true,
        both: true,
        hard: true,
      });
      const allClick: Record<string, boolean> = {};
      for (const h of harmonies) allClick[`harmonies:${h.id}`] = true;
      for (const f of frictions) allClick[`frictions:${f.id}`] = true;
      setOpenClickRows(allClick);
    } else {
      setOpenRows({});
      setOpenClickRows({});
    }
  }, [expandAllSignal, harmonies, frictions]);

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

  const cleanPartnerName = partnerFirstName?.trim() || "";
  const title = cleanPartnerName
    ? t("soul.partner.youAnd", { name: cleanPartnerName })
    : t("soul.partner.youTwo");
  const theyHeading = cleanPartnerName
    ? t("soul.partner.howNameLoves", { name: cleanPartnerName })
    : t("soul.partner.howTheyLove");
  const pairMeta = [
    quietTypeProfile(yourType, yourProfile, locale) ||
      (yourType ? displayType(yourType, locale) : ""),
    quietTypeProfile(theirType, theirProfile, locale) ||
      (theirType ? displayType(theirType, locale) : ""),
  ]
    .filter(Boolean)
    .join(" + ");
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
  const hasChemistry = chemistry.insights.length > 0;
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

  const guideCount =
    (hasChemistry ? 1 : 0) +
    (hasDecide ? 1 : 0) +
    (hasCommunicate ? 1 : 0) +
    (hasHowYouLove ? 1 : 0) +
    (hasWhenItsHard ? 1 : 0);

  const activeClickTab: ClickScrapeTab =
    clickTab === "harmonies" && harmonies.length === 0
      ? "frictions"
      : clickTab === "frictions" && frictions.length === 0
        ? "harmonies"
        : clickTab;

  function toggleRow(key: string) {
    void triggerHaptic("light");
    setOpenRows((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleClickRow(key: string) {
    void triggerHaptic("light");
    setOpenClickRows((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const bothPill = cleanPartnerName
    ? t("soul.calm.loveBothPill", { name: cleanPartnerName })
    : t("soul.calm.loveBothPillFallback");

  return (
    <div
      className="space-y-3"
      data-testid="soul-partner-overview"
      data-love-guidance="true"
    >
      {/* Card 1: Warm Partner Love Intro Card (always open) */}
      <article className="soul-aligned-card soul-love-intro-card">
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="soul-aligned-kicker is-warm">{t("soul.aligned.loveKicker")}</span>
            {pairMeta ? (
              <span className="text-xs text-fg-muted">{pairMeta}</span>
            ) : null}
          </div>
          <h2
            className="display-serif mt-1.5 text-[22px] leading-snug tracking-tight text-fg sm:text-[25px]"
            data-testid="soul-partner-pair-title"
          >
            {title}
          </h2>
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

      {/* Card 2: Unified Calm Love Guide Sheet */}
      {guideCount > 0 ? (
        <section
          className="soul-aligned-card divide-y divide-border"
          data-testid="soul-love-guide-sheet"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-fg">
              <Heart className="h-3.5 w-3.5 shrink-0 text-energy-ink" aria-hidden />
              <span>{t("soul.calm.loveGuideTitle")}</span>
            </h3>
            <span className="soul-playbook-count tabular-nums">
              {t("soul.calm.loveGuideTopics", { n: guideCount })}
            </span>
          </div>

          {hasChemistry ? (
            <div data-testid="soul-love-chemistry">
              <button
                type="button"
                aria-expanded={Boolean(openRows.chemistry)}
                onClick={() => toggleRow("chemistry")}
                className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="soul-person-dot is-spark mt-1.5" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold leading-snug text-fg">
                        {t("soul.aligned.love.chemistryLead")}
                      </span>
                      <span className="soul-playbook-count tabular-nums">
                        {t("soul.calm.loveInsightsCount", { n: chemistry.insights.length })}
                      </span>
                    </span>
                    {!openRows.chemistry && chemistry.insights[0]?.title ? (
                      <span className="mt-0.5 block truncate text-xs font-normal text-fg-secondary">
                        {firstLinePreview(chemistry.insights[0].title)}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    openRows.chemistry ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openRows.chemistry ? (
                <div className="soul-calm-row-body soul-p1-enter">
                  <ul className="divide-y divide-border border-t border-border">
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
                </div>
              ) : null}
            </div>
          ) : null}

          {hasDecide && decide ? (
            <div id="soul-love-decide" data-testid="soul-love-decide">
              <button
                type="button"
                aria-expanded={Boolean(openRows.decide)}
                onClick={() => toggleRow("decide")}
                className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="soul-person-dot is-shared mt-1.5" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-snug text-fg">
                      {t("soul.partner.howYouDecide")}
                    </span>
                    {!openRows.decide && (decideTitle || decideBody) ? (
                      <span className="mt-0.5 block truncate text-xs font-normal text-fg-secondary">
                        {firstLinePreview(decideTitle || decideBody)}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    openRows.decide ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openRows.decide ? (
                <div className="soul-calm-row-body soul-p1-enter">
                  <div className="px-4 pb-3.5 pt-1 sm:px-5">
                    {decideTitle ? (
                      <p className="text-[15px] font-semibold leading-snug text-fg">
                        {decideTitle}
                      </p>
                    ) : null}
                    <p className={`${decideTitle ? "mt-1.5" : ""} max-w-prose text-sm leading-relaxed text-fg`}>
                      {decideBody}
                    </p>
                  </div>
                  <TryFooter text={decideTry} />
                </div>
              ) : null}
            </div>
          ) : null}

          {hasCommunicate && communicate ? (
            <div data-testid="soul-love-communicate">
              <button
                type="button"
                aria-expanded={Boolean(openRows.talk)}
                onClick={() => toggleRow("talk")}
                className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="soul-person-dot is-shared mt-1.5" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-snug text-fg">
                      {t("soul.partner.howYouTalk")}
                    </span>
                    {!openRows.talk && talkBody ? (
                      <span className="mt-0.5 block truncate text-xs font-normal text-fg-secondary">
                        {firstLinePreview(talkBody)}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    openRows.talk ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openRows.talk ? (
                <div className="soul-calm-row-body soul-p1-enter">
                  <div className="px-4 pb-3.5 pt-1 sm:px-5">
                    <p className="max-w-prose text-sm leading-relaxed text-fg">{talkBody}</p>
                    {hasText(talkVoice) ? (
                      <p
                        className="mt-2.5 max-w-prose rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-fg-secondary"
                        data-testid="soul-love-communicate-voice"
                      >
                        <span className="font-semibold text-fg">
                          {t("soul.partner.voiceNote")}:
                        </span>{" "}
                        {talkVoice}
                      </p>
                    ) : null}
                  </div>
                  <TryFooter text={talkTry} />
                </div>
              ) : null}
            </div>
          ) : null}

          {hasHowYouLove ? (
            <div data-testid="soul-love-both">
              <button
                type="button"
                aria-expanded={Boolean(openRows.both)}
                onClick={() => toggleRow("both")}
                className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="soul-person-dot is-spark mt-1.5" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold leading-snug text-fg">
                        {t("soul.calm.loveBothTitle")}
                      </span>
                      <span className="soul-playbook-count">{bothPill}</span>
                    </span>
                    {!openRows.both && (howYouLove || howTheyLove) ? (
                      <span className="mt-0.5 block truncate text-xs font-normal text-fg-secondary">
                        {firstLinePreview(howYouLove || howTheyLove)}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    openRows.both ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openRows.both ? (
                <div className="soul-calm-row-body soul-p1-enter px-4 pb-4 pt-1 sm:px-5">
                  <div className="soul-ess-compass-grid">
                    {hasText(howYouLove) ? (
                      <div className="soul-ess-compass-box is-flows">
                        <h4 className="flex items-center gap-2 text-xs font-semibold text-growth-ink">
                          <span className="soul-person-dot is-you" aria-hidden />
                          <span>{t("soul.partner.howYouLove")}</span>
                        </h4>
                        <p
                          className="mt-1.5 max-w-prose text-[13.5px] leading-relaxed text-fg"
                          data-testid="soul-partner-how-you-love"
                        >
                          {howYouLove}
                        </p>
                      </div>
                    ) : null}
                    {hasText(howTheyLove) ? (
                      <div className="soul-ess-compass-box is-rubs">
                        <h4 className="flex items-center gap-2 text-xs font-semibold text-energy-ink">
                          <span className="soul-person-dot is-them" aria-hidden />
                          <span>{theyHeading}</span>
                        </h4>
                        <p
                          className="mt-1.5 max-w-prose text-[13.5px] leading-relaxed text-fg"
                          data-testid="soul-partner-how-they-love"
                        >
                          {howTheyLove}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {hasWhenItsHard ? (
            <div data-testid="soul-love-hard">
              <button
                type="button"
                aria-expanded={Boolean(openRows.hard)}
                onClick={() => toggleRow("hard")}
                className="soul-calm-row-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="soul-person-dot is-edge mt-1.5" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-snug text-fg">
                      {t("soul.partner.whenItsHard")}
                    </span>
                    {!openRows.hard && (hardWhy || hardTry) ? (
                      <span className="mt-0.5 block truncate text-xs font-normal text-fg-secondary">
                        {firstLinePreview(hardWhy || hardTry)}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={`mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    openRows.hard ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openRows.hard ? (
                <div className="soul-calm-row-body soul-p1-enter">
                  {hasText(hardWhy) ? (
                    <div className="px-4 pb-3.5 pt-1 sm:px-5">
                      <p
                        className="max-w-prose text-sm leading-relaxed text-fg"
                        data-testid="soul-love-clash"
                      >
                        {hardWhy}
                      </p>
                    </div>
                  ) : null}
                  <TryFooter
                    text={hardTry}
                    warm
                    testId={hasText(clashTryText) ? undefined : "soul-partner-try-this"}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Card 3: Collapsible Where You Click / Where It Scrapes */}
      {hasHarmonyFriction ? (
        <div className="soul-aligned-card" data-testid="soul-love-click-scrape">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-3.5 sm:px-5">
            <h3 className="text-sm font-semibold text-fg">
              {t("soul.tab.loveClickTitle")}
            </h3>
            <span className="text-xs text-fg-muted">{t("soul.tab.tapToOpen")}</span>
          </div>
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
                openMap={openClickRows}
                onToggle={toggleClickRow}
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
                openMap={openClickRows}
                onToggle={toggleClickRow}
              />
            )}
          </div>
        </div>
      ) : null}

      {onOpenPlaybook ? (
        <section className="soul-aligned-card" data-testid="soul-love-next-playbook">
          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              onOpenPlaybook();
            }}
            className="soul-ess-deeper-row"
          >
            <div className="min-w-0 flex-1 space-y-0.5 text-left">
              <span className="block text-sm font-semibold text-fg">
                {t("soul.tab.nextFromLoveTitle")}
              </span>
              <span className="block text-xs leading-relaxed text-fg-secondary">
                {t("soul.tab.nextFromLoveDesc")}
              </span>
            </div>
            <span className="soul-ess-open-pill">
              <span>{t("soul.nav.tabPlaybook")}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </span>
          </button>
        </section>
      ) : null}
    </div>
  );
}
