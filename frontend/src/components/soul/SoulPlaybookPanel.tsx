"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { CopyPart, SoulCard } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import { playbookCollapsedSummary } from "@/lib/soulBottomTabs";
import { useSoulCopy } from "@/lib/soulCopy";
import {
  resolvePlaybookBlock,
  resolvePlaybookCardTitle,
  resolvePlaybookLede,
} from "@/lib/soulEditorialCopy";
import {
  resolveDriverChannelJump,
  type ChannelRolesInput,
  type SoulChannelJump,
} from "@/lib/soulMechanicsUpgrade";

type Props = {
  cards: SoulCard[];
  lede?: string | null;
  ledePart?: CopyPart | null;
  focusHint?: string | null;
  focusHintPart?: CopyPart | null;
  channelRoles?: ChannelRolesInput;
  friendName?: string | null;
  isPartner?: boolean;
  /** null = all collapsed by default; string = jumped/focused card to open. */
  openCardId: string | null | undefined;
  expandAllSignal?: { expanded: boolean; seq: number } | null;
  onToggleCard: (cardId: string) => void;
  onJumpToChannel?: (jump: SoulChannelJump) => void;
};

export default function SoulPlaybookPanel({
  cards,
  lede,
  ledePart,
  focusHint,
  focusHintPart,
  channelRoles,
  friendName = null,
  isPartner = false,
  openCardId,
  expandAllSignal = null,
  onToggleCard,
  onJumpToChannel,
}: Props) {
  const { t, locale } = useI18n();
  const sc = useSoulCopy();
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (openCardId) {
      setOpenMap((prev) => (prev[openCardId] ? prev : { ...prev, [openCardId]: true }));
    }
  }, [openCardId]);

  useEffect(() => {
    if (!expandAllSignal) return;
    if (expandAllSignal.expanded) {
      const next: Record<string, boolean> = {};
      for (const card of cards) next[card.id] = true;
      setOpenMap(next);
    } else {
      setOpenMap({});
    }
  }, [expandAllSignal, cards]);

  const cleanName = (friendName || "").trim();
  const kicker = cleanName
    ? t("soul.aligned.playbookKicker", { name: cleanName })
    : t("soul.aligned.playbookKickerFallback");
  const resolvedHint = focusHint
    ? resolvePlaybookLede(locale, focusHintPart, sc(focusHintPart, focusHint), isPartner)
    : "";
  const resolvedLede = lede
    ? resolvePlaybookLede(locale, ledePart, sc(ledePart, lede), isPartner)
    : "";

  return (
    <div
      id="soul-chapter-playbook"
      data-testid="soul-chapter-playbook"
      className="space-y-3"
    >
      {resolvedLede || resolvedHint ? (
        <article
          className="soul-aligned-card flex flex-wrap items-center gap-x-2.5 gap-y-1.5 px-4 py-3"
          data-testid="soul-playbook-lede"
        >
          <span className="sr-only">{kicker}</span>
          {resolvedHint ? (
            <span className="inline-flex shrink-0 items-center rounded-full border border-growth bg-growth-soft px-2.5 py-0.5 text-xs font-semibold text-growth-ink">
              {resolvedHint}
            </span>
          ) : null}
          {resolvedLede ? (
            <p className="min-w-0 flex-1 text-sm leading-snug text-fg-secondary">
              {resolvedLede}
            </p>
          ) : null}
        </article>
      ) : null}

      <div
        id="soul-cards"
        className="soul-aligned-card divide-y divide-border"
        data-testid="soul-cards"
      >
        {cards.map((card) => {
          const isOpen = Boolean(openMap[card.id]);
          const cardTitle = resolvePlaybookCardTitle(
            locale,
            card.id,
            card.title_part,
            sc(card.title_part, card.title),
          );
          const blocks = card.body_blocks.map((blk) =>
            resolvePlaybookBlock(
              locale,
              blk,
              sc(blk.headline_part, blk.headline),
              sc(blk.body_part, blk.body),
            ),
          );
          const collapsedSummary = playbookCollapsedSummary(blocks);
          const countLabel =
            blocks.length === 1
              ? t("soul.playbook.notesOne")
              : t("soul.playbook.notesMany", { n: blocks.length });
          const isTuningCard = card.id === "power_dynamics";
          const dotClass = isTuningCard
            ? "soul-person-dot is-them"
            : card.id === "spark_glue"
              ? "soul-person-dot is-spark"
              : "soul-person-dot is-shared";

          return (
            <section
              key={card.id}
              id={`soul-card-${card.id}`}
              data-testid={`soul-card-${card.id}`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  void triggerHaptic("light");
                  setOpenMap((prev) => ({ ...prev, [card.id]: !isOpen }));
                  onToggleCard(card.id);
                }}
                className="soul-calm-row-btn"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className={`${dotClass} mt-1.5`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[13px] font-semibold text-fg">{cardTitle}</h2>
                      <span className="soul-playbook-count">{countLabel}</span>
                    </div>
                    {!isOpen && collapsedSummary ? (
                      <p className="mt-0.5 truncate text-xs text-fg-secondary">
                        {collapsedSummary}
                      </p>
                    ) : null}
                  </div>
                </div>
                <ChevronDown
                  aria-hidden
                  className={`mt-1 h-4 w-4 shrink-0 text-fg-muted transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen ? (
                <div className="soul-calm-row-body soul-p1-enter">
                  <ul className="divide-y divide-border">
                    {blocks.map((item, idx) => (
                      <li key={`${card.id}-${idx}`} className="space-y-2 px-4 py-3.5 sm:px-5">
                        <div>
                          <p className="text-sm font-semibold text-fg">{item.headline}</p>
                          <p className="mt-1 max-w-prose text-[13.5px] leading-relaxed text-fg-secondary">
                            {item.summary}
                          </p>
                        </div>

                        {item.tags && item.tags.length > 0 ? (
                          <div className="soul-playbook-tags">
                            {item.tags.map((tag) => (
                              <span key={tag} className="soul-playbook-tag">
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {item.action ? (
                          <p className="flex items-baseline gap-2 pt-0.5 text-[13px] leading-relaxed text-fg">
                            <span
                              className={`soul-cue-pill shrink-0${
                                isTuningCard ? " is-warm" : ""
                              }`}
                              style={{ marginRight: 0 }}
                            >
                              {item.actionKind === "habit"
                                ? t("soul.playbook.habitLabel")
                                : t("soul.playbook.tryLabel")}
                            </span>
                            <span>{item.action}</span>
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>

                  {card.id === "circuit_bridge" &&
                  card.bridges &&
                  card.bridges.length > 0 ? (
                    <div className="border-t border-border px-4 py-3.5 sm:px-5">
                      <p className="mb-2 type-caption font-semibold uppercase tracking-wide text-fg-secondary">
                        {t("soul.playbook.bridgesLabel")}
                      </p>
                      <ul className="space-y-2 text-xs text-fg-secondary">
                        {card.bridges.map((b) => (
                          <li key={`${b.missing_for}-${b.gate}`}>
                            <button
                              type="button"
                              data-testid={`soul-playbook-bridge-${b.gate}`}
                              onClick={() => {
                                void triggerHaptic("light");
                                onJumpToChannel?.(
                                  resolveDriverChannelJump(
                                    { kind: "hanging_bridge", gate: b.gate, pts: 0 },
                                    channelRoles,
                                    card.bridges,
                                  ),
                                );
                              }}
                              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-canvas px-3 py-2 text-left transition-colors hover:border-growth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                              <span className="text-fg">
                                {t(
                                  b.missing_for === "self"
                                    ? "soul.chrome.bridgeCompletesYou"
                                    : "soul.chrome.bridgeCompletesThem",
                                  {
                                    n: b.gate,
                                    channel:
                                      b.channel ||
                                      t("soul.chrome.channelFallbackLower"),
                                  },
                                )}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-growth-ink">
                                <span>{t("soul.playbook.viewInChannels")}</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
