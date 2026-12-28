"use client";

import type { SoulPartnerNuance } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSoulCopy } from "@/lib/soulCopy";

type Props = {
  nuance: SoulPartnerNuance;
  testId?: string;
};

/** Unified warm hairline Love footer under a completed channel card. */
export default function PartnerNuanceBlock({
  nuance,
  testId = "soul-partner-nuance",
}: Props) {
  const { t } = useI18n();
  const sc = useSoulCopy();
  const gift = sc(
    nuance.gift_in_love_part || nuance.romantic_synergy_part,
    nuance.gift_in_love?.trim() || nuance.romantic_synergy || "",
  );
  const tender = sc(
    nuance.tender_spot_part || nuance.romantic_friction_part,
    nuance.tender_spot?.trim() || nuance.romantic_friction || "",
  );

  return (
    <div className="soul-aligned-footer is-warm" data-testid={testId}>
      <div className="soul-aligned-footer-row">
        <span className="soul-cue-pill is-warm">{t("soul.nuance.giftInLove")}</span>
        <p className="max-w-prose text-[13px] leading-relaxed text-fg" data-testid={`${testId}-gift`}>
          {gift}
        </p>
      </div>
      <div className="soul-aligned-footer-row">
        <span className="soul-cue-pill is-neutral">{t("soul.nuance.tenderSpot")}</span>
        <p
          className="max-w-prose text-[13px] leading-relaxed text-fg-secondary"
          data-testid={`${testId}-tender`}
        >
          {tender}
        </p>
      </div>
    </div>
  );
}
