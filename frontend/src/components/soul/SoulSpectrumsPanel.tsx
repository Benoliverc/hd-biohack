"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import type { SoulSpectrum } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { resolveSoulChannelNickname, useSoulCopy } from "@/lib/soulCopy";
import { triggerHaptic } from "@/lib/haptics";
import {
  SOUL_CHANNEL_JUMP_EVENT,
  driverTone,
  formatSpectrumDriver,
  formatSpectrumDriverPoints,
  resolveDriverTarget,
  soulUpgradeText,
  spectrumBand,
  spectrumDriverTestId,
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

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function defaultOpenId(spectrums: readonly SoulSpectrum[]): string | null {
  if (spectrums.some((s) => s.id === "auric_charge")) return "auric_charge";
  return spectrums[0]?.id ?? null;
}

function bandLabelKey(band: "low" | "mid" | "high"): SoulUpgradeKey {
  if (band === "high") return "soul.upgrade.spectrum.band.high";
  if (band === "mid") return "soul.upgrade.spectrum.band.mid";
  return "soul.upgrade.spectrum.band.low";
}

function destinationLabelKey(target: Exclude<SoulDriverTarget, { kind: "none" }>): SoulUpgradeKey {
  if (target.kind === "channel") return "soul.upgrade.spectrum.destChannels";
  if (target.kind === "center") return "soul.upgrade.spectrum.destCenters";
  if (target.kind === "playbook") return "soul.upgrade.spectrum.destPlaybook";
  return "soul.upgrade.spectrum.destLove";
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

  useEffect(() => {
    if (userChose) return;
    setOpenId(defaultOpenId(spectrums));
  }, [spectrums, userChose]);

  const openSpectrum = useMemo(
    () => spectrums.find((s) => s.id === openId) ?? null,
    [spectrums, openId],
  );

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
  const openBand = spectrumBand(openPct);
  const openLabel = openSpectrum ? sc(openSpectrum.label_part, openSpectrum.label) : "";
  const openLow = openSpectrum ? sc(openSpectrum.low_label_part, openSpectrum.low_label) : "";
  const openHigh = openSpectrum ? sc(openSpectrum.high_label_part, openSpectrum.high_label) : "";
  const openDriverCount = openSpectrum?.drivers.length ?? 0;

  return (
    <div className="space-y-2.5" data-testid="soul-spectrums-panel">
      <div className="soul-spectrum-strip">
        {spectrums.map((s) => {
          const isPace = s.id === "somatic_pacing";
          const fillPct = clampPct(Number(s.position) || 0);
          const thumbPct = Math.max(4, Math.min(96, fillPct));
          const leansHigh = fillPct >= 50;
          const isOpen = openId === s.id;
          const label = sc(s.label_part, s.label);
          const low = sc(s.low_label_part, s.low_label);
          const high = sc(s.high_label_part, s.high_label);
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
                position: fillPct,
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
              <div className="flex items-baseline justify-between gap-1">
                <span className="truncate text-xs font-medium text-fg">{label}</span>
                <span className="soul-spectrum-pct shrink-0 text-xs font-semibold tabular-nums">
                  {fillPct}%
                </span>
              </div>
              <div className="soul-spectrum-track mt-2">
                <div
                  className="soul-spectrum-fill"
                  style={{ width: `${fillPct}%` }}
                  data-testid={`soul-spectrum-fill-${s.id}`}
                />
                <span
                  className="soul-spectrum-thumb"
                  style={{ left: `${thumbPct}%` }}
                  aria-hidden
                />
              </div>
              <div className="mt-1.5 flex items-start justify-between gap-1 text-[11px] leading-tight text-fg-muted">
                <span
                  className={
                    leansHigh
                      ? "sr-only sm:not-sr-only sm:min-w-0 sm:truncate"
                      : "min-w-0 truncate"
                  }
                  data-testid={`soul-spectrum-low-${s.id}`}
                >
                  {low}
                </span>
                <span
                  className={
                    leansHigh
                      ? "min-w-0 truncate sm:text-right"
                      : "sr-only sm:not-sr-only sm:min-w-0 sm:truncate sm:text-right"
                  }
                  data-testid={`soul-spectrum-high-${s.id}`}
                >
                  {high}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {openSpectrum ? (
        <div
          id="soul-spectrum-detail"
          className={`soul-spectrum-detail-card soul-p1-enter space-y-3${openIsPace ? " is-pace" : ""}`}
          data-testid="soul-spectrum-detail"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="display-serif text-xl font-medium leading-tight text-fg">
                  {openLabel}
                </h3>
                <span className="soul-spectrum-band">
                  {soulUpgradeText(locale, bandLabelKey(openBand))}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span
                className={`text-lg font-semibold tabular-nums leading-none ${
                  openIsPace ? "text-energy-ink" : "soul-spectrum-pct"
                }`}
              >
                {openPct}%
              </span>
              <button
                type="button"
                aria-label={soulUpgradeText(locale, "soul.upgrade.spectrum.closeAria")}
                onClick={() => {
                  void triggerHaptic("light");
                  setUserChose(true);
                  setOpenId(null);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-fg-muted hover:bg-sunken hover:text-fg focus-visible:ring-2 focus-visible:ring-focus"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-fg-secondary">
              <span>{openLow}</span>
              <span className="text-right">{openHigh}</span>
            </div>
            <div className="soul-spectrum-ruler" aria-hidden>
              <div className="soul-spectrum-ruler-fill" style={{ width: `${openPct}%` }} />
              <span className="soul-spectrum-midpoint" />
              <span
                className="soul-spectrum-ruler-thumb"
                style={{ left: `${Math.max(3, Math.min(97, openPct))}%` }}
              />
            </div>
          </div>

          <p className="max-w-prose text-sm leading-relaxed text-fg">
            {sc(openSpectrum.summary_part, openSpectrum.summary)}
          </p>

          <div className="border-t border-border pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
                {soulUpgradeText(locale, "soul.upgrade.spectrum.whatDrives")}
              </p>
              {openDriverCount > 0 ? (
                <span className="type-caption tabular-nums text-fg-muted">
                  {openDriverCount === 1
                    ? soulUpgradeText(locale, "soul.upgrade.spectrum.driversCountOne")
                    : soulUpgradeText(locale, "soul.upgrade.spectrum.driversCount", {
                        count: openDriverCount,
                      })}
                </span>
              ) : null}
            </div>
            {openDriverCount === 0 ? (
              <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
                {soulUpgradeText(locale, "soul.upgrade.spectrum.noDrivers")}
              </p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {openSpectrum.drivers.map((driver, index) => {
                  const nickname = resolveSoulChannelNickname(
                    locale,
                    driver.gates ?? null,
                    driver.channel || "",
                  );
                  const label = formatSpectrumDriver(driver, locale, {
                    channelName: nickname || driver.channel,
                  });
                  const points = formatSpectrumDriverPoints(driver, locale);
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

                  if (target.kind === "none" || !isNavigable) {
                    return (
                      <li key={`${openSpectrum.id}-${driver.kind}-${index}`}>
                        <span
                          data-testid={testId}
                          data-target-kind="none"
                          className={`soul-driver-chip is-static tone-${tone}`}
                        >
                          <span className="soul-driver-dot" aria-hidden />
                          <span>{label}</span>
                          {points ? <span className="soul-driver-pts">{points}</span> : null}
                        </span>
                      </li>
                    );
                  }

                  const activeTarget: Exclude<SoulDriverTarget, { kind: "none" }> = target;

                  return (
                    <li key={`${openSpectrum.id}-${driver.kind}-${index}`}>
                      <button
                        type="button"
                        data-testid={testId}
                        data-channel-id={
                          activeTarget.kind === "channel"
                            ? (activeTarget.jump.channelId ?? undefined)
                            : undefined
                        }
                        data-target-kind={activeTarget.kind}
                        aria-label={soulUpgradeText(locale, destinationAriaKey(activeTarget), {
                          label,
                        })}
                        onClick={() => handleDriverJump(activeTarget)}
                        className={`soul-driver-chip is-interactive tone-${tone} focus-visible:ring-2 focus-visible:ring-focus`}
                      >
                        <span className="soul-driver-dot" aria-hidden />
                        <span>{label}</span>
                        {points ? <span className="soul-driver-pts">{points}</span> : null}
                        <span className="soul-driver-dest">
                          <span>{soulUpgradeText(locale, destinationLabelKey(activeTarget))}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
