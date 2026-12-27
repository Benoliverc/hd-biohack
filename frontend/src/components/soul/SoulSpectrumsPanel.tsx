"use client";

import { useEffect, useMemo, useState } from "react";
import type { SoulDriver, SoulSpectrum } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { resolveSoulChannelNickname, useSoulCopy } from "@/lib/soulCopy";
import { triggerHaptic } from "@/lib/haptics";
import {
  SOUL_CHANNEL_JUMP_EVENT,
  formatSpectrumDriver,
  formatSpectrumDriverPoints,
  resolveDriverChannelJump,
  soulUpgradeText,
  type ChannelRolesInput,
  type SoulBridgeRef,
  type SoulChannelJump,
} from "@/lib/soulMechanicsUpgrade";

export type SoulSpectrumsPanelProps = {
  spectrums: readonly SoulSpectrum[];
  channelRoles?: ChannelRolesInput;
  bridges?: readonly SoulBridgeRef[] | null;
  /**
   * Called when a driver chip is activated. The page should switch to the
   * Channels section, then pass the jump to SoulChannelsExplorer.
   * When omitted, a window event named SOUL_CHANNEL_JUMP_EVENT is dispatched.
   */
  onJumpToChannel?: (jump: SoulChannelJump) => void;
};

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function defaultOpenId(spectrums: readonly SoulSpectrum[]): string | null {
  if (spectrums.some((s) => s.id === "auric_charge")) return "auric_charge";
  return spectrums[0]?.id ?? null;
}

export default function SoulSpectrumsPanel({
  spectrums,
  channelRoles,
  bridges,
  onJumpToChannel,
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

  function jumpFromDriver(driver: SoulDriver) {
    const jump = resolveDriverChannelJump(driver, channelRoles, bridges);
    void triggerHaptic("light");
    if (onJumpToChannel) {
      onJumpToChannel(jump);
      return;
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent<SoulChannelJump>(SOUL_CHANNEL_JUMP_EVENT, { detail: jump }));
    }
  }

  return (
    <div className="space-y-2" data-testid="soul-spectrums-panel">
      <div className="soul-spectrum-strip">
        {spectrums.map((s) => {
          const isPace = s.id === "somatic_pacing";
          const fillPct = clampPct(Number(s.position) || 0);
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
              aria-controls="soul-spectrum-detail"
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
                <span
                  className={`shrink-0 text-xs font-semibold tabular-nums ${
                    isPace ? "text-energy-ink" : "text-growth"
                  }`}
                >
                  {fillPct}%
                </span>
              </div>
              <div className="soul-spectrum-track mt-2">
                <div
                  className="soul-spectrum-fill"
                  style={{ width: `${fillPct}%` }}
                  data-testid={`soul-spectrum-fill-${s.id}`}
                />
              </div>
              <div className="mt-1 flex items-start justify-between gap-1 text-[11px] leading-tight text-fg-muted">
                <span className="min-w-0 truncate" data-testid={`soul-spectrum-low-${s.id}`}>
                  {low}
                </span>
                <span
                  className="min-w-0 truncate text-right"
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
          className="soul-panel-card px-3.5 py-2.5 text-xs leading-relaxed text-fg-secondary soul-p1-enter"
          data-testid="soul-spectrum-detail"
        >
          <p>
            <span className="font-semibold text-fg">
              {sc(openSpectrum.label_part, openSpectrum.label)}:
            </span>{" "}
            {sc(openSpectrum.summary_part, openSpectrum.summary)}
          </p>
          <div className="mt-2">
            <p className="font-semibold text-fg">
              {soulUpgradeText(locale, "soul.upgrade.spectrum.whatDrives")}
            </p>
            {openSpectrum.drivers.length === 0 ? (
              <p className="mt-1">{soulUpgradeText(locale, "soul.upgrade.spectrum.noDrivers")}</p>
            ) : (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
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
                  const jump = resolveDriverChannelJump(driver, channelRoles, bridges);
                  return (
                    <li key={`${openSpectrum.id}-${driver.kind}-${index}`}>
                      <button
                        type="button"
                        data-testid={`soul-spectrum-driver-${openSpectrum.id}-${driver.kind}`}
                        data-channel-id={jump.channelId ?? undefined}
                        aria-label={soulUpgradeText(locale, "soul.upgrade.spectrum.jumpAria", {
                          label,
                        })}
                        onClick={() => jumpFromDriver(driver)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-sunken px-2.5 py-1 text-left text-xs font-medium text-fg hover:border-growth focus-visible:ring-2 focus-visible:ring-focus"
                      >
                        <span>{label}</span>
                        {points ? (
                          <span className="tabular-nums text-fg-muted">{points}</span>
                        ) : null}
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
