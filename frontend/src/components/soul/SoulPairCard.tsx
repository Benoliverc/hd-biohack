"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { SavedChartRow } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import {
  partnerFirstNameFromLabel,
  quietTypeProfile,
  soulPersonDisplayName,
} from "@/lib/soulPairNames";
import SoulConnectSheet from "@/components/soul/SoulConnectSheet";
import "./soul-pair.css";

type SoulPairCardProps = {
  meRow: SavedChartRow | null;
  personOptions: SavedChartRow[];
  selectedFriend: SavedChartRow | null;
  isPartnerSelected: boolean;
  markingPartner: boolean;
  removingPartner: boolean;
  markPartnerError: string | null;
  removePartnerError: string | null;
  onSelectPerson: (id: number) => void;
  onMarkAsPartner: () => void;
  onRemoveAsPartner: () => void;
};

function FitName({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      const start = parseFloat(getComputedStyle(el).fontSize) || 26;
      let size = start;
      while (
        (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) &&
        size > 14
      ) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [text]);

  return (
    <span ref={ref} className={className} title={text}>
      {text}
    </span>
  );
}

export default function SoulPairCard({
  meRow,
  personOptions,
  selectedFriend,
  isPartnerSelected,
  markingPartner,
  removingPartner,
  markPartnerError,
  removePartnerError,
  onSelectPerson,
  onMarkAsPartner,
  onRemoveAsPartner,
}: SoulPairCardProps) {
  const { t } = useI18n();
  const [sheetOpen, setSheetOpen] = useState(false);
  const switchRef = useRef<HTMLButtonElement>(null);
  const fallback = t("chart.people.personFallback");
  const personName = soulPersonDisplayName(selectedFriend?.label, fallback);
  const meMeta = quietTypeProfile(meRow?.type, meRow?.profile);
  const personMeta = quietTypeProfile(selectedFriend?.type, selectedFriend?.profile);
  const loveName = partnerFirstNameFromLabel(selectedFriend?.label) || t("soul.chrome.them");
  const busy = markingPartner || removingPartner || !selectedFriend;

  const closeSheet = () => {
    setSheetOpen(false);
    requestAnimationFrame(() => switchRef.current?.focus());
  };

  return (
    <>
      <div
        className={`soul-pair-card${isPartnerSelected ? " is-partner" : ""}`}
        id="soul-pickers"
        data-testid="soul-pickers"
      >
        <div className="soul-pair-field">
          <div className="soul-pair-halo" aria-hidden />
          <div
            className="soul-pair-orb you"
            aria-label={t("soul.chrome.youLocked")}
          >
            <div className="soul-pair-inlabel l">
              <FitName text={t("soul.pair.you")} className="soul-pair-who" />
              {meMeta ? <div className="soul-pair-ty">{meMeta}</div> : null}
            </div>
          </div>
          <button
            ref={switchRef}
            type="button"
            className="soul-pair-orb them"
            aria-label={t("soul.pair.switchA11y", { name: personName })}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            data-testid="soul-switch-person"
            onClick={() => setSheetOpen(true)}
          >
            <span className="soul-pair-inlabel r">
              <FitName text={personName} className="soul-pair-who" />
              {personMeta ? <span className="soul-pair-ty" style={{ display: "block" }}>{personMeta}</span> : null}
            </span>
            <span className="soul-pair-chev" aria-hidden>
              <ChevronDown className="h-4 w-4" />
            </span>
          </button>
          <div className="soul-pair-lens" aria-hidden />
          <div className="soul-pair-between" aria-hidden>
            {isPartnerSelected ? "♡" : t("soul.pair.us")}
          </div>
        </div>

        <div className="soul-pair-headline">
          <span className="soul-pair-headline-text">
            {t("soul.pair.headline", { name: personName })}
          </span>
          {isPartnerSelected ? (
            <span className="soul-pair-chip">{t("chart.people.partnerRole")}</span>
          ) : null}
        </div>

        {isPartnerSelected ? (
          <div data-testid="soul-partner-reason-row">
            <p
              className="soul-pair-subline"
              data-testid="soul-love-guidance-reason"
            >
              {t("soul.chrome.loveGuidanceOnNeutral", { name: loveName })}
            </p>
          </div>
        ) : (
          <p className="soul-pair-subline">{t("soul.pair.meet")}</p>
        )}

        <div
          className="soul-pair-row"
          data-testid="soul-mark-partner-row"
        >
          <div
            className="soul-pair-pill"
            data-testid="person-role-control"
            title={t("chart.people.relationshipLabel")}
          >
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (isPartnerSelected) onRemoveAsPartner();
              }}
              className={!isPartnerSelected ? "is-on" : undefined}
              data-testid="person-role-person"
            >
              {t("chart.people.personFallback")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!isPartnerSelected) onMarkAsPartner();
              }}
              className={isPartnerSelected ? "is-on" : undefined}
              data-testid="person-role-partner"
            >
              {isPartnerSelected && removingPartner
                ? t("soul.chrome.removing")
                : !isPartnerSelected && markingPartner
                  ? t("soul.chrome.marking")
                  : t("chart.people.partnerRole")}
            </button>
          </div>
          <Link
            href={selectedFriend ? `/profile?person=${selectedFriend.id}` : "/profile"}
            className="soul-pair-open"
            data-testid="soul-open-chart"
          >
            {t("soul.pair.openChartNamed", { name: personName })}
          </Link>
        </div>

        {isPartnerSelected ? (
          <div className="soul-pair-foot">
            <button
              type="button"
              disabled={removingPartner || !selectedFriend}
              onClick={() => onRemoveAsPartner()}
              className="inline-flex min-h-11 items-center text-sm font-medium text-fg-secondary underline underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
              data-testid="soul-remove-as-partner"
            >
              {removingPartner ? t("soul.chrome.removing") : t("soul.chrome.removePartner")}
            </button>
          </div>
        ) : null}
      </div>

      {markPartnerError ? (
        <p className="mt-2 text-sm text-danger" data-testid="soul-mark-partner-error">
          {markPartnerError}
        </p>
      ) : null}
      {removePartnerError ? (
        <p className="mt-2 text-sm text-danger" data-testid="soul-remove-partner-error">
          {removePartnerError}
        </p>
      ) : null}

      <SoulConnectSheet
        open={sheetOpen}
        personOptions={personOptions}
        selectedId={selectedFriend?.id ?? null}
        onSelect={onSelectPerson}
        onClose={closeSheet}
      />
    </>
  );
}
