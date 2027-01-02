"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Heart, Share2 } from "lucide-react";
import type { SavedChartRow } from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import type { CompassQuadrant } from "@/lib/soulEnergyCompass";
import { quietTypeProfile, soulPersonDisplayName } from "@/lib/soulPairNames";
import SoulConnectSheet from "@/components/soul/SoulConnectSheet";
import "./soul-pair.css";
import "./soul-nav.css";

type SoulPairCardProps = {
  meRow: SavedChartRow | null;
  personOptions: SavedChartRow[];
  selectedFriend: SavedChartRow | null;
  isPartnerSelected: boolean;
  markingPartner: boolean;
  removingPartner: boolean;
  markPartnerError: string | null;
  removePartnerError: string | null;
  compassQuadrant?: CompassQuadrant | null;
  onJumpToCompass?: () => void;
  onSelectPerson: (id: number) => void;
  onMarkAsPartner: () => void;
  onRemoveAsPartner: () => void;
  onAddPerson?: () => void;
  onInvite?: () => void;
  onDisconnect?: (connectionId: number, name: string) => void;
  onSharePair?: () => void;
  hideQuadrant?: boolean;
};

function quadrantLabelKey(q: CompassQuadrant): MessageKey {
  return `soul.compass.quadrant.${q}` as MessageKey;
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
  compassQuadrant = null,
  onJumpToCompass,
  onSelectPerson,
  onMarkAsPartner,
  onRemoveAsPartner,
  onAddPerson,
  onInvite,
  onDisconnect,
  onSharePair,
  hideQuadrant = false,
}: SoulPairCardProps) {
  const { t, locale } = useI18n();
  const [sheetOpen, setSheetOpen] = useState(false);
  const switchRef = useRef<HTMLButtonElement>(null);
  const fallback = t("chart.people.personFallback");
  const personName = soulPersonDisplayName(selectedFriend?.label, fallback);
  const meInitial = (t("soul.pair.you").trim()[0] || "Y").toUpperCase();
  const meMeta = quietTypeProfile(meRow?.type, meRow?.profile, locale);
  const personMeta = quietTypeProfile(selectedFriend?.type, selectedFriend?.profile, locale);
  const busy = markingPartner || removingPartner || !selectedFriend;

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    requestAnimationFrame(() => switchRef.current?.focus());
  }, []);

  return (
    <>
      <div
        className={`soul-ribbon is-slim${isPartnerSelected ? " is-partner" : ""}`}
        id="soul-pickers"
        data-testid="soul-pickers"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className="soul-ribbon-you"
              aria-label={meMeta ? `${t("soul.chrome.youLocked")} (${meMeta})` : t("soul.chrome.youLocked")}
              title={meMeta ? `${t("soul.pair.you")} ${meMeta}` : t("soul.pair.you")}
            >
              {meInitial}
            </span>
            <span
              className="shrink-0 text-xs font-medium text-fg-muted"
              aria-hidden
            >
              {isPartnerSelected ? "♡" : "&"}
            </span>
            <button
              ref={switchRef}
              type="button"
              className="soul-ribbon-switch"
              aria-label={t("soul.pair.switchA11y", { name: personName })}
              aria-haspopup="dialog"
              aria-expanded={sheetOpen}
              data-testid="soul-switch-person"
              onClick={() => setSheetOpen(true)}
            >
              <span className="truncate soul-ribbon-name">{personName}</span>
              <ChevronDown
                aria-hidden
                className="h-4 w-4 shrink-0 text-fg-muted"
              />
            </button>
            {personMeta ? (
              <span className="hidden truncate text-xs text-fg-muted sm:inline" data-testid="soul-ribbon-meta">
                · {personMeta}
              </span>
            ) : null}
          </div>

          <div
            className="flex shrink-0 items-center gap-2"
            data-testid="soul-mark-partner-row"
          >
            {!hideQuadrant && compassQuadrant && onJumpToCompass ? (
              <button
                type="button"
                data-testid="soul-ribbon-quadrant"
                onClick={onJumpToCompass}
                className={`soul-quad-pill q-${compassQuadrant} shrink-0`}
                title={t("soul.nav.jumpToCompassAria", { name: personName })}
              >
                <span>{t(quadrantLabelKey(compassQuadrant))}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </button>
            ) : null}
            <div data-testid="person-role-control">
              <button
                type="button"
                disabled={busy}
                aria-pressed={isPartnerSelected}
                onClick={() => {
                  if (isPartnerSelected) onRemoveAsPartner();
                  else onMarkAsPartner();
                }}
                className={`soul-partner-toggle${isPartnerSelected ? " is-on" : ""}`}
                data-testid="person-role-partner"
              >
                <Heart
                  aria-hidden
                  className="h-3.5 w-3.5 shrink-0"
                  fill={isPartnerSelected ? "currentColor" : "none"}
                />
                <span>
                  {isPartnerSelected && removingPartner
                    ? t("soul.chrome.removing")
                    : !isPartnerSelected && markingPartner
                      ? t("soul.chrome.marking")
                      : isPartnerSelected
                        ? t("chart.people.partnerRole")
                        : t("soul.nav.markPartner")}
                </span>
              </button>
            </div>
            {onSharePair ? (
              <button
                type="button"
                data-testid="soul-share-pair-btn"
                aria-label={t("soulLink.sharePairBtn")}
                title={t("soulLink.sharePairBtn")}
                onClick={onSharePair}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-canvas text-fg-secondary transition hover:bg-sunken hover:text-fg"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
            {selectedFriend?.source === "linked" ? (
              <span
                className="soul-pair-chip whitespace-nowrap"
                data-testid="soul-ribbon-linked"
              >
                {t("soulLink.linkedBadge")}
              </span>
            ) : (
              <Link
                href={selectedFriend ? `/profile?person=${selectedFriend.id}` : "/profile"}
                className="soul-pair-open inline-flex items-center gap-0.5 whitespace-nowrap"
                data-testid="soul-open-chart"
              >
                <span className="sm:hidden">{t("chart.p1.layerChart")}</span>
                <span className="hidden sm:inline">{t("soul.pair.openChartNamed", { name: personName })}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </Link>
            )}
          </div>
        </div>
        {personMeta ? (
          <p className="mt-0.5 pl-9 text-xs text-fg-muted sm:hidden">
            {personMeta}
          </p>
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
        onAddPerson={onAddPerson}
        onInvite={onInvite}
        onDisconnect={onDisconnect}
      />
    </>
  );
}
