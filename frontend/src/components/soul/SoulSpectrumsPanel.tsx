"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, X } from "lucide-react";
import type { SoulSpectrum } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { resolveSoulChannelNickname, useSoulCopy } from "@/lib/soulCopy";
import { triggerHaptic } from "@/lib/haptics";
import {
  SOUL_CHANNEL_JUMP_EVENT,
  dedupeSpectrumDrivers,
  driverTone,
  formatSpectrumDriver,
  resolveDriverTarget,
  soulUpgradeText,
  spectrumBand,
  spectrumDriverTestId,
  spectrumPolarityLabel,
  type ChannelRolesInput,
  type SoulBridgeRef,
  type SoulChannelJump,
  type SoulDriverTarget,
  type SoulUpgradeKey,
} from "@/lib/soulMechanicsUpgrade";

export type SoulSpectrumsPanelProps = {
  spectrums: readonly SoulSpectrum[];
  channelRoles?: ChannelRolesInput;
  bridges?: readonly SoulBridgeRef[] | null;
  isPartner?: boolean;
  /**
   * Called when a channel-linked driver chip is activated. The page should
   * switch to the Channels section, then pass the jump to SoulChannelsExplorer.
   * When omitted, a window event named SOUL_CHANNEL_JUMP_EVENT is dispatched.
   */
  onJumpToChannel?: (jump: SoulChannelJump) => void;
  onJumpToCenter?: (center: string) => void;
  onJumpToPlaybookCard?: (cardId: "circuit_bridge" | "somatic_playbook") => void;
  onJumpToLove?: (elementId: string) => void;
};

const MAX_VISIBLE_DRIVERS = 5;

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function defaultOpenId(spectrums: readonly SoulSpectrum[]): string | null {
  if (spectrums.some((s) => s.id === "auric_charge")) return "auric_charge";
  return spectrums[0]?.id ?? null;
}

function destinationAriaKey(target: Exclude<SoulDriverTarget, { kind: "none" }>): SoulUpgradeKey {
  if (target.kind === "channel") return "soul.upgrade.spectrum.jumpAria";
  if (target.kind === "center") return "soul.upgrade.spectrum.jumpCentersAria";
  if (target.kind === "playbook") return "soul.upgrade.spectrum.jumpPlaybookAria";
  return "soul.upgrade.spectrum.jumpLoveAria";
}

export default function SoulSpectrumsPanel({
  spectrums,
  channelRoles,
  bridges,
  isPartner = false,
  onJumpToChannel,
  onJumpToCenter,
  onJumpToPlaybookCard,
  onJumpToLove,
}: SoulSpectrumsPanelProps) {
  const { locale } = useI18n();
  const sc = useSoulCopy();
  const [openId, setOpenId] = useState<string | null>(() => defaultOpenId(spectrums));
  const [userChose, setUserChose] = useState(false);
  const [expandedDriversFor, setExpandedDriversFor] = useState<string | null>(null);

  useEffect(() => {
    if (userChose) return;
    setOpenId(defaultOpenId(spectrums));
  }, [spectrums, userChose]);

  const openSpectrum = useMemo(
    () => spectrums.find((s) => s.id === openId) ?? null,
    [spectrums, openId],
  );

  const dedupedDrivers = useMemo(
    () => (openSpectrum ? dedupeSpectrumDrivers(openSpectrum.drivers) : []),
    [openSpectrum],
  );

  const resolvedDrivers = useMemo(() => {
    if (!openSpectrum) return [];
    return dedupedDrivers.map((driver, index) => {
      const nickname = resolveSoulChannelNickname(
        locale,
        driver.gates ?? null,
        driver.channel || "",
      );
      const label = formatSpectrumDriver(driver, locale, {
        channelName: nickname || driver.channel,
      });
      const target = resolveDriverTarget(driver, channelRoles, bridges, {
        isPartner,
      });
      const tone = driverTone(driver, target);
      const testId = spectrumDriverTestId(openSpectrum.id, driver, index);
      const isNavigable =
        target.kind === "channel" ||
        (target.kind === "center" && Boolean(onJumpToCenter)) ||
        (target.kind === "playbook" && Boolean(onJumpToPlaybookCard)) ||
        (target.kind === "love" && Boolean(onJumpToLove));
      return {
        key: `${openSpectrum.id}-${driver.kind}-${index}`,
        label,
        target,
        tone,
        testId,
        isNavigable,
      };
    });
  }, [
    openSpectrum,
    dedupedDrivers,
    locale,
    channelRoles,
    bridges,
    isPartner,
    onJumpToCenter,
    onJumpToPlaybookCard,
    onJumpToLove,
  ]);

  function handleDriverJump(target: Exclude<SoulDriverTarget, { kind: "none" }>) {
    void triggerHaptic("light");
    if (target.kind === "channel") {
      if (onJumpToChannel) {
        onJumpToChannel(target.jump);
        return;
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent<SoulChannelJump>(SOUL_CHANNEL_JUMP_EVENT, { detail: target.jump }),
        );
      }
      return;
    }
    if (target.kind === "center") {
      onJumpToCenter?.(target.center);
      return;
    }
    if (target.kind === "playbook") {
      onJumpToPlaybookCard?.(target.cardId);
      return;
    }
    onJumpToLove?.(target.elementId);
  }

  const openPct = openSpectrum ? clampPct(Number(openSpectrum.position) || 0) : 0;
  const openIsPace = openSpectrum?.id === "somatic_pacing";
  const openLabel = openSpectrum ? sc(openSpectrum.label_part, openSpectrum.label) : "";
  const openLow = openSpectrum ? sc(openSpectrum.low_label_part, openSpectrum.low_label) : "";
  const openHigh = openSpectrum ? sc(openSpectrum.high_label_part, openSpectrum.high_label) : "";
  const openPolarityLabel = openSpectrum
    ? spectrumPolarityLabel(
        { id: openSpectrum.id, position: openPct },
        { low: openLow, high: openHigh },
        locale,
      )
    : "";
  const openDriverCount = resolvedDrivers.length;
  const hasAnyNavigable = resolvedDrivers.some((item) => item.isNavigable);
  const showAllDrivers = openSpectrum != null && expandedDriversFor === openSpectrum.id;
  const visibleDrivers = showAllDrivers
    ? resolvedDrivers
    : resolvedDrivers.slice(0, MAX_VISIBLE_DRIVERS);
  const remainingCount = Math.max(0, openDriverCount - MAX_VISIBLE_DRIVERS);

  return (
    <div className="space-y-2.5" data-testid="soul-spectrums-panel">
      <div className="soul-spectrum-strip">
        {spectrums.map((s) => {
          const isPace = s.id === "somatic_pacing";
          const fillPct = clampPct(Number(s.position) || 0);
          const thumbPct = Math.max(7, Math.min(93, fillPct));
          const band = spectrumBand(fillPct);
          const isOpen = openId === s.id;
          const label = sc(s.label_part, s.label);
          const low = sc(s.low_label_part, s.low_label);
          const high = sc(s.high_label_part, s.high_label);
          const polarityLabel = spectrumPolarityLabel(
            { id: s.id, position: fillPct },
            { low, high },
            locale,
          );
          return (
            <button
              key={s.id}
              type="button"
              data-testid={`soul-spectrum-${s.id}`}
              aria-pressed={isOpen}
              aria-expanded={isOpen}
              aria-controls={isOpen ? "soul-spectrum-detail" : undefined}
              aria-label={soulUpgradeText(locale, "soul.upgrade.spectrum.toggleAria", {
                label,
                band: polarityLabel,
              })}
              onClick={() => {
                void triggerHaptic("light");
                setUserChose(true);
                setOpenId((prev) => (prev === s.id ? null : s.id));
              }}
              className={[
                "soul-spectrum-mini",
                isPace ? "is-pace" : "",
                isOpen ? "is-selected" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="soul-spectrum-mini-head">
                <span className="soul-spectrum-mini-label">{label}</span>
                <ChevronDown
                  className="soul-spectrum-mini-chev h-3.5 w-3.5 shrink-0"
                  aria-hidden
                />
              </span>
              <span
                className={`soul-spectrum-mini-band${band === "low" ? " is-low" : ""}`}
                data-testid={`soul-spectrum-band-${s.id}`}
              >
                {polarityLabel}
              </span>
              <span className="soul-spectrum-track" aria-hidden>
                <span
                  className="soul-spectrum-fill"
                  style={{ width: `${fillPct}%` }}
                  data-testid={`soul-spectrum-fill-${s.id}`}
                />
                <span className="soul-spectrum-track-tick" aria-hidden />
                <span
                  className="soul-spectrum-thumb"
                  style={{ left: `${thumbPct}%` }}
                  aria-hidden
                />
              </span>
            </button>
          );
        })}
      </div>

      {openSpectrum ? (
        <div
          id="soul-spectrum-detail"
          className={`soul-spectrum-detail-card soul-p1-enter space-y-2.5${openIsPace ? " is-pace" : ""}`}
          data-testid="soul-spectrum-detail"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h3 className="display-serif text-lg font-medium leading-tight text-fg">
                {openLabel}
              </h3>
              <span className="soul-spectrum-band">{openPolarityLabel}</span>
            </div>
            <button
              type="button"
              aria-label={soulUpgradeText(locale, "soul.upgrade.spectrum.closeAria")}
              onClick={() => {
                void triggerHaptic("light");
                setUserChose(true);
                setOpenId(null);
              }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-sunken hover:text-fg focus-visible:ring-2 focus-visible:ring-focus"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="soul-spectrum-ruler" aria-hidden>
              <div className="soul-spectrum-ruler-fill" style={{ width: `${openPct}%` }} />
              <span className="soul-spectrum-midpoint" />
              <span
                className="soul-spectrum-ruler-thumb"
                style={{ left: `${Math.max(4, Math.min(96, openPct))}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs leading-tight">
              <span
                className={openPct < 50 ? "font-semibold text-fg" : "text-fg-muted"}
                data-testid={`soul-spectrum-low-${openSpectrum.id}`}
              >
                {openLow}
              </span>
              <span
                className={
                  openPct >= 50 ? "text-right font-semibold text-fg" : "text-right text-fg-muted"
                }
                data-testid={`soul-spectrum-high-${openSpectrum.id}`}
              >
                {openHigh}
              </span>
            </div>
          </div>

          <p className="max-w-prose text-[13px] leading-relaxed text-fg-secondary">
            {sc(openSpectrum.summary_part, openSpectrum.summary)}
          </p>

          <div className="border-t border-border pt-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
                {soulUpgradeText(locale, "soul.upgrade.spectrum.whatDrives")}
              </p>
              {hasAnyNavigable ? (
                <span className="type-caption text-fg-muted">
                  {soulUpgradeText(locale, "soul.upgrade.spectrum.tapToInspect")}
                </span>
              ) : null}
            </div>
            {openDriverCount === 0 ? (
              <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
                {soulUpgradeText(locale, "soul.upgrade.spectrum.noDrivers")}
              </p>
            ) : (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {visibleDrivers.map((item) => {
                  if (item.target.kind === "none" || !item.isNavigable) {
                    return (
                      <li key={item.key}>
                        <span
                          data-testid={item.testId}
                          data-target-kind="none"
                          className={`soul-driver-chip is-static tone-${item.tone}`}
                        >
                          <span className="soul-driver-dot" aria-hidden />
                          <span>{item.label}</span>
                        </span>
                      </li>
                    );
                  }

                  const activeTarget: Exclude<SoulDriverTarget, { kind: "none" }> = item.target;

                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        data-testid={item.testId}
                        data-channel-id={
                          activeTarget.kind === "channel"
                            ? (activeTarget.jump.channelId ?? undefined)
                            : undefined
                        }
                        data-target-kind={activeTarget.kind}
                        aria-label={soulUpgradeText(locale, destinationAriaKey(activeTarget), {
                          label: item.label,
                        })}
                        onClick={() => handleDriverJump(activeTarget)}
                        className={`soul-driver-chip is-interactive tone-${item.tone} focus-visible:ring-2 focus-visible:ring-focus`}
                      >
                        <span className="soul-driver-dot" aria-hidden />
                        <span>{item.label}</span>
                        <ArrowUpRight className="soul-driver-arrow h-3 w-3 shrink-0" aria-hidden />
                      </button>
                    </li>
                  );
                })}
                {remainingCount > 0 ? (
                  <li>
                    <button
                      type="button"
                      data-testid="soul-spectrum-drivers-more"
                      aria-expanded={showAllDrivers}
                      onClick={() => {
                        void triggerHaptic("light");
                        setExpandedDriversFor(showAllDrivers ? null : openSpectrum.id);
                      }}
                      className="soul-driver-chip is-more focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      {showAllDrivers
                        ? soulUpgradeText(locale, "soul.upgrade.spectrum.showLessDrivers")
                        : soulUpgradeText(locale, "soul.upgrade.spectrum.moreDrivers", {
                            count: remainingCount,
                          })}
                    </button>
                  </li>
                ) : null}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
