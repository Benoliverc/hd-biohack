"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Heart,
} from "lucide-react";
import type { SoulSyncResult } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import {
  buildSoulEssentialsModel,
  type EssAlignKind,
  type EssBead,
  type EssMoment,
} from "@/lib/soulEssentials";
import type { SoulChannelJump } from "@/lib/soulMechanicsUpgrade";

export type SoulEssentialsSectionTarget =
  | "essentials"
  | "love"
  | "playbook"
  | "channels"
  | "centers";

type Props = {
  result: SoulSyncResult;
  friendLabel?: string | null;
  isPartner: boolean;
  expandAllSignal?: { expanded: boolean; seq: number } | null;
  onSelectSection: (section: SoulEssentialsSectionTarget) => void;
  onJumpToCenter: (center: string) => void;
  onJumpToChannel: (jump: SoulChannelJump) => void;
  onJumpToPlaybookCard: (cardId: string) => void;
};

const COMPARE_LABELS = {
  battery: "soul.ess.qcBattery",
  decisions: "soul.ess.qcDecisions",
  stressed: "soul.ess.qcStressed",
  role: "soul.ess.qcRole",
  loved: "soul.ess.qcLoved",
} as const;

const ALIGN_LABELS: Record<EssAlignKind, "soul.ess.alignSame" | "soul.ess.alignDifferent" | "soul.ess.alignTeamwork" | "soul.ess.alignLove"> = {
  same: "soul.ess.alignSame",
  different: "soul.ess.alignDifferent",
  teamwork: "soul.ess.alignTeamwork",
  love: "soul.ess.alignLove",
};

const MOMENT_LABELS: Record<EssMoment["id"], "soul.ess.momentDay" | "soul.ess.momentChoice" | "soul.ess.momentSpark"> = {
  energy: "soul.ess.momentDay",
  decisions: "soul.ess.momentChoice",
  spark: "soul.ess.momentSpark",
};

export default function SoulEssentialsPanel({
  result,
  friendLabel = null,
  isPartner,
  expandAllSignal = null,
  onSelectSection,
  onJumpToCenter,
  onJumpToChannel,
  onJumpToPlaybookCard,
}: Props) {
  const { t, locale } = useI18n();
  const model = useMemo(
    () => buildSoulEssentialsModel({ result, friendLabel, isPartner, locale }),
    [result, friendLabel, isPartner, locale],
  );

  const [selectedBeadKey, setSelectedBeadKey] = useState<string | null>(null);
  const [watchOpen, setWatchOpen] = useState(false);
  const [copiedQuestion, setCopiedQuestion] = useState(false);
  const [openCompareRows, setOpenCompareRows] = useState<Record<string, boolean>>({});
  const [openMomentScripts, setOpenMomentScripts] = useState<Record<string, boolean>>({});
  const [deeperOpen, setDeeperOpen] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const friendId = result.friend?.id ?? null;

  useEffect(() => {
    setSelectedBeadKey(null);
    setWatchOpen(false);
    setCopiedQuestion(false);
    setOpenCompareRows({});
    setOpenMomentScripts({});
    setDeeperOpen(false);
  }, [friendId]);

  useEffect(() => {
    if (!expandAllSignal) return;
    if (expandAllSignal.expanded) {
      setWatchOpen(true);
      const nextCompare: Record<string, boolean> = {};
      for (const row of model.quickCompare) nextCompare[row.key] = true;
      setOpenCompareRows(nextCompare);
      const nextMoments: Record<string, boolean> = {};
      for (const m of model.moments) nextMoments[m.id] = true;
      setOpenMomentScripts(nextMoments);
      setDeeperOpen(true);
    } else {
      setWatchOpen(false);
      setOpenCompareRows({});
      setOpenMomentScripts({});
      setDeeperOpen(false);
    }
  }, [expandAllSignal, model.quickCompare, model.moments]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current != null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const selectedBead: EssBead | null = useMemo(
    () => model.beads.find((b) => b.key === selectedBeadKey) ?? null,
    [model.beads, selectedBeadKey],
  );

  const beadStateLabel = useCallback(
    (state: EssBead["state"]) => {
      if (state === "steady") return t("soul.ess.stateSteady");
      if (state === "sparked") return t("soul.ess.stateSparked");
      return t("soul.ess.stateOpen");
    },
    [t],
  );

  const handleToggleBead = useCallback((key: string) => {
    void triggerHaptic("light");
    setSelectedBeadKey((prev) => (prev === key ? null : key));
  }, []);

  const handleCopyQuestion = useCallback(async () => {
    const text = model.watchQuestion;
    if (!text) return;
    void triggerHaptic("light");
    let copied = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== "undefined") {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedQuestion(true);
      if (copyTimerRef.current != null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedQuestion(false);
        copyTimerRef.current = null;
      }, 1800);
    }
  }, [model.watchQuestion]);

  const handleToggleCompareRow = useCallback((key: string) => {
    void triggerHaptic("light");
    setOpenCompareRows((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleToggleMomentScript = useCallback((id: string) => {
    void triggerHaptic("light");
    setOpenMomentScripts((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleMomentJump = useCallback(
    (moment: EssMoment) => {
      void triggerHaptic("light");
      if (moment.id === "energy") {
        onJumpToPlaybookCard("somatic_playbook");
        return;
      }
      if (moment.id === "decisions") {
        onSelectSection(isPartner ? "love" : "playbook");
        return;
      }
      if (moment.jumpChannel) {
        onJumpToChannel(moment.jumpChannel);
      } else {
        onSelectSection("channels");
      }
    },
    [isPartner, onJumpToChannel, onJumpToPlaybookCard, onSelectSection],
  );

  return (
    <div
      id="soul-chapter-essentials"
      data-testid="soul-essentials"
      className="soul-p1-enter space-y-3"
    >
      {/* Beat 1: Compass headline, Flow/Rub boxes, interactive 9-bead strip, Watch footer */}
      <section className="soul-aligned-card" data-testid="soul-essentials-compass">
        <div className="space-y-4 px-4 pt-4 pb-4 sm:px-5 sm:pt-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="soul-love-kicker">{t("soul.ess.kicker")}</span>
              {model.pairMeta ? (
                <span className="text-xs text-fg-muted">{model.pairMeta}</span>
              ) : null}
            </div>
            <h2 className="font-serif text-[22px] leading-snug tracking-tight text-fg sm:text-[25px]">
              {model.headline}
            </h2>
          </div>

          <div className="soul-ess-compass-grid">
            <div className="soul-ess-compass-box is-flows">
              <div className="flex items-center gap-1.5">
                <span className="soul-ess-dot is-flows" aria-hidden />
                <span className="text-xs font-semibold text-growth-ink">
                  {t("soul.ess.whenFlows")}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-fg">{model.flowsLabel}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
                {model.flowsDesc}
              </p>
            </div>

            <div className="soul-ess-compass-box is-rubs">
              <div className="flex items-center gap-1.5">
                <span className="soul-ess-dot is-rubs" aria-hidden />
                <span className="text-xs font-semibold text-energy-ink">
                  {t("soul.ess.whenRubs")}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-fg">{model.rubsLabel}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
                {model.rubsDesc}
              </p>
            </div>
          </div>

          <div className="soul-ess-beads-block" data-testid="soul-essentials-beads">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-fg">
                {t("soul.ess.beadsTitle")}
              </span>
              <button
                type="button"
                onClick={() => {
                  void triggerHaptic("light");
                  onSelectSection("centers");
                }}
                className="soul-ess-link-btn"
              >
                <span>{t("soul.ess.beadsSeeAll")}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </button>
            </div>

            <div
              className="soul-ess-bead-bar"
              role="group"
              aria-label={t("soul.ess.beadsTitle")}
            >
              {model.beads.map((bead) => {
                const selected = selectedBead?.key === bead.key;
                const stateText = beadStateLabel(bead.state);
                return (
                  <button
                    key={bead.key}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${bead.name}: ${stateText}`}
                    title={`${bead.name}: ${stateText}`}
                    onClick={() => handleToggleBead(bead.key)}
                    className={`soul-ess-bead-btn${selected ? " is-selected" : ""}`}
                    data-testid={`soul-ess-bead-${bead.key}`}
                  >
                    <span className={`soul-ess-bead is-${bead.state}`} aria-hidden />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="soul-ess-legend-dot is-steady" aria-hidden />
                {t("soul.ess.beadsLegendSteady")} · {model.steadyCount}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="soul-ess-legend-dot is-sparked" aria-hidden />
                {t("soul.ess.beadsLegendSparked")} · {model.sparkedCount}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="soul-ess-legend-dot is-open" aria-hidden />
                {t("soul.ess.beadsLegendOpen")} · {model.openCount}
              </span>
            </div>

            {selectedBead ? (
              <div
                className="soul-ess-bead-detail soul-p1-enter"
                data-testid="soul-ess-bead-detail"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-fg">
                      {selectedBead.name}
                    </span>
                    <span className={`soul-ess-state-pill is-${selectedBead.state}`}>
                      {beadStateLabel(selectedBead.state)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHaptic("light");
                      onJumpToCenter(selectedBead.key);
                    }}
                    className="soul-ess-link-btn"
                  >
                    <span>{t("soul.ess.inspectInCenters")}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </button>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                  {selectedBead.desc}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {/* Flush Watch / Check-in footer */}
        <div className="soul-ess-antenna-footer" data-testid="soul-essentials-watch">
          <button
            type="button"
            aria-expanded={watchOpen}
            onClick={() => {
              void triggerHaptic("light");
              setWatchOpen((prev) => !prev);
            }}
            className="soul-ess-watch-toggle"
          >
            <div className="min-w-0 flex-1 space-y-0.5 text-left">
              <div className="flex items-center gap-1.5">
                <span className="soul-ess-dot is-rubs" aria-hidden />
                <span className="text-xs font-semibold text-energy-ink">
                  {t("soul.ess.watchLabel")}
                </span>
              </div>
              <p className="text-sm font-medium text-fg">{model.watchTopic}</p>
            </div>
            <span className="soul-ess-watch-chip">
              <span>{watchOpen ? t("soul.ess.hideBtn") : t("soul.ess.checkInBtn")}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${watchOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </span>
          </button>

          {watchOpen ? (
            <div className="soul-ess-watch-body soul-p1-enter">
              <p className="text-sm italic leading-relaxed text-fg">
                {`"${model.watchQuestion}"`}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="soul-essentials-copy-q"
                  onClick={() => {
                    void handleCopyQuestion();
                  }}
                  className={`soul-ess-copy-btn${copiedQuestion ? " is-copied" : ""}`}
                >
                  {copiedQuestion ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  )}
                  <span>
                    {copiedQuestion ? t("soul.ess.copied") : t("soul.ess.copyQuestion")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void triggerHaptic("light");
                    onSelectSection("centers");
                  }}
                  className="soul-ess-link-btn"
                >
                  <span>{t("soul.ess.seeAllCenters")}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Beat 2: Quick Compare Table */}
      <section className="soul-aligned-card" data-testid="soul-essentials-compare">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-3.5 sm:px-5">
          <h3 className="text-sm font-semibold text-fg">
            {t("soul.ess.quickCompareTitle", { name: model.friendName })}
          </h3>
          <span className="text-xs text-fg-muted">{t("soul.ess.quickCompareHint")}</span>
        </div>

        <div className="soul-ess-qc-head" aria-hidden>
          <span />
          <span className="text-xs font-semibold text-fg-secondary">
            {t("soul.pair.you")}
          </span>
          <span className="text-xs font-semibold text-fg-secondary">
            {model.friendName}
          </span>
          <span />
        </div>

        <div className="divide-y divide-border">
          {model.quickCompare.map((row) => {
            const expanded = Boolean(openCompareRows[row.key]);
            return (
              <div
                key={row.key}
                className={`soul-ess-qc-row${row.isLove ? " is-love" : ""}`}
                data-testid={`soul-ess-qc-${row.key}`}
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => handleToggleCompareRow(row.key)}
                  className="soul-ess-qc-btn"
                >
                  <div className="soul-ess-qc-label">
                    <span className="text-xs font-semibold text-fg">
                      {t(COMPARE_LABELS[row.key])}
                    </span>
                    <span className="inline-flex items-center gap-1.5 sm:hidden">
                      <span className={`soul-ess-align-pill is-${row.align}`}>
                        {t(ALIGN_LABELS[row.align])}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-fg-muted transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
                        aria-hidden
                      />
                    </span>
                  </div>

                  <div className="soul-ess-qc-pair">
                    <div className="min-w-0">
                      <span className="mb-0.5 block text-xs font-medium text-fg-muted sm:hidden">
                        {t("soul.pair.you")}
                      </span>
                      <span className="block text-xs leading-snug text-fg-secondary">
                        {row.you}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="mb-0.5 block text-xs font-medium text-fg-muted sm:hidden">
                        {model.friendName}
                      </span>
                      <span className="block text-xs leading-snug text-fg-secondary">
                        {row.them}
                      </span>
                    </div>
                  </div>

                  <div className="soul-ess-qc-status hidden sm:flex">
                    <span className={`soul-ess-align-pill is-${row.align} hidden sm:inline-flex`}>
                      {t(ALIGN_LABELS[row.align])}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-fg-muted transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </div>
                </button>

                {expanded ? (
                  <div className="soul-ess-qc-bridge soul-p1-enter">
                    <span className="font-semibold text-fg">
                      {t("soul.ess.bridgeLabel")}{" "}
                    </span>
                    <span className="text-fg-secondary">{row.bridge}</span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Beat 3: 3 Real-Life Moments */}
      <section className="space-y-2" data-testid="soul-essentials-moments">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h3 className="text-sm font-semibold text-fg">
            {t("soul.ess.momentsTitle")}
          </h3>
          <span className="text-xs text-fg-muted">{model.channelsStatLabel}</span>
        </div>

        <div className="soul-aligned-card divide-y divide-border">
          {model.moments.map((moment) => {
            const scriptOpen = Boolean(openMomentScripts[moment.id]);
            const jumpLabel =
              moment.id === "energy"
                ? t("soul.ess.openInPlaybook")
                : moment.id === "decisions"
                  ? t(isPartner ? "soul.ess.openInLove" : "soul.ess.openInPlaybook")
                  : t("soul.ess.seeInChannels");
            return (
              <article
                key={moment.id}
                className="space-y-2.5 px-4 py-4 sm:px-5"
                data-testid={`soul-ess-moment-${moment.id}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-growth-ink">
                    {t(MOMENT_LABELS[moment.id])}
                  </span>
                  <span className="text-xs text-fg-muted">{moment.meta}</span>
                </div>

                <div className="space-y-1">
                  <h4 className="text-[15px] font-semibold leading-snug text-fg">
                    {moment.title}
                  </h4>
                  <p className="text-sm leading-relaxed text-fg-secondary">
                    {moment.body}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    aria-expanded={scriptOpen}
                    onClick={() => handleToggleMomentScript(moment.id)}
                    className={`soul-ess-words-btn${scriptOpen ? " is-open" : ""}`}
                  >
                    <span>
                      {scriptOpen ? t("soul.ess.hideWords") : t("soul.ess.wordsBtn")}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${scriptOpen ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMomentJump(moment)}
                    className="soul-ess-link-btn"
                  >
                    <span>{jumpLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </button>
                </div>

                {scriptOpen ? (
                  <div className="soul-ess-script-box soul-p1-enter">
                    <span className="soul-ess-say-badge">{t("soul.ess.trySaying")}</span>
                    <p className="mt-1.5 text-sm italic leading-relaxed text-fg">
                      {`"${moment.script}"`}
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      {/* Beat 4: One Small Move This Week (+ attached Partner Love teaser) */}
      <section className="soul-ess-move-shell" data-testid="soul-essentials-move">
        <div className="soul-ess-move-body">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-growth-ink">
              {t("soul.ess.oneMoveKicker")}
            </span>
            <button
              type="button"
              onClick={() => {
                void triggerHaptic("light");
                onSelectSection("playbook");
              }}
              className="soul-ess-link-btn"
            >
              <span>{t("soul.ess.allTipsPlaybook")}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          </div>

          <p className="mt-2 text-[15px] font-medium leading-snug text-fg sm:text-base">
            {model.oneMoveAction}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
            <span className="font-semibold text-fg">{t("soul.ess.oneMoveWhy")} </span>
            {model.oneMoveWhy}
          </p>
        </div>

        {isPartner ? (
          <div className="soul-ess-love-teaser" data-testid="soul-essentials-love-teaser">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 shrink-0 text-energy-ink" aria-hidden />
                <span className="text-xs font-semibold text-fg">
                  {t("soul.ess.loveTeaserTitle")}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-fg-secondary">
                {t("soul.ess.loveTeaserDesc")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void triggerHaptic("light");
                onSelectSection("love");
              }}
              className="soul-ess-love-cta"
            >
              <span>{t("soul.ess.loveTeaserCta")}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          </div>
        ) : null}
      </section>

      {/* Beat 5: Collapsed drawer pointing to deeper tabs */}
      <section className="soul-aligned-card" data-testid="soul-essentials-deeper">
        <button
          type="button"
          aria-expanded={deeperOpen}
          onClick={() => {
            void triggerHaptic("light");
            setDeeperOpen((prev) => !prev);
          }}
          className="soul-calm-row-btn items-center"
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-sm font-semibold text-fg">
              {t("soul.ess.deeperTitle")}
            </span>
            <span className="block text-xs text-fg-muted">
              {t("soul.ess.deeperSubtitle")}
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-fg-muted transition-transform duration-150 ${deeperOpen ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        {deeperOpen ? (
          <div className="divide-y divide-border border-t border-border soul-p1-enter">
            {(
              [
                {
                  id: "playbook" as const,
                  title: t("soul.nav.tabPlaybook"),
                  desc: t("soul.ess.deeperPlaybookDesc"),
                  meta: null,
                },
                {
                  id: "channels" as const,
                  title: t("soul.nav.tabChannels"),
                  desc: t("soul.ess.deeperChannelsDesc"),
                  meta: model.channelsStatLabel,
                },
                {
                  id: "centers" as const,
                  title: t("soul.nav.tabCenters"),
                  desc: t("soul.ess.deeperCentersDesc"),
                  meta: model.centersStatLabel,
                },
              ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  void triggerHaptic("light");
                  onSelectSection(item.id);
                }}
                className="soul-ess-deeper-row"
              >
                <div className="min-w-0 flex-1 space-y-0.5 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-fg">{item.title}</span>
                    {item.meta ? (
                      <span className="text-xs text-fg-muted">{item.meta}</span>
                    ) : null}
                  </div>
                  <p className="text-xs leading-relaxed text-fg-secondary">{item.desc}</p>
                </div>
                <span className="soul-ess-open-pill">
                  <span>{t("soul.ess.openTab")}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
