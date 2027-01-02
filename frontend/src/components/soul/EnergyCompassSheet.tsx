"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, Sparkles, X } from "lucide-react";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";
import { displayCenter } from "@/lib/hdCore";
import type { CompassNode, CompassQuadrant } from "@/lib/soulEnergyCompass";
import SoulQuadrantGraphic from "@/components/soul/SoulQuadrantGraphic";

type Props = {
  node: CompassNode | null;
  mode: "sheet" | "docked";
  onClose: () => void;
  onOpenReading: (friendId: number) => void;
};

function quadrantLabelKey(q: CompassQuadrant): MessageKey {
  return `soul.compass.quadrant.${q}` as MessageKey;
}

function quadrantTagKey(q: CompassQuadrant): MessageKey {
  return `soul.compass.quadrant.${q}.tag` as MessageKey;
}

function quadrantTakeawayKey(q: CompassQuadrant): MessageKey {
  return `soul.compass.takeaway.${q}` as MessageKey;
}

function channelRoleBadgeClass(
  role: CompassNode["highlightChannels"][number]["role"],
): string {
  if (role === "electromagnetic") {
    return "border-energy bg-energy-soft text-energy-ink";
  }
  if (role === "companionship") {
    return "border-growth bg-growth-soft text-growth-ink";
  }
  return "border-border bg-sunken text-fg-secondary";
}

function channelRoleLabelKey(
  role: CompassNode["highlightChannels"][number]["role"],
): MessageKey {
  if (role === "electromagnetic") return "soul.compass.role.electromagnetic";
  if (role === "companionship") return "soul.compass.role.companionship";
  if (role === "compromise") return "soul.compass.role.compromise";
  return "soul.compass.role.dominance";
}

function quadrantPillClass(q: CompassQuadrant): string {
  if (q === "magnetic_allies" || q === "wildcards") {
    return "border-energy bg-energy-soft text-energy-ink";
  }
  if (q === "safe_harbors") {
    return "border-growth bg-growth-soft text-growth-ink";
  }
  return "border-border bg-sunken text-fg-secondary";
}

function meterPercent(v: number): number {
  const clamped = Math.max(-1, Math.min(1, v));
  return Math.round(((clamped + 1) / 2) * 100);
}

function InspectionBody({
  node,
  titleId,
  showCloseButton,
  onClose,
  onOpenReading,
}: {
  node: CompassNode;
  titleId: string;
  showCloseButton: boolean;
  onClose: () => void;
  onOpenReading: (friendId: number) => void;
}) {
  const { t, locale } = useI18n();
  const { analysis } = node;
  const emCount = analysis.roles.electromagnetic.length;
  const compCount = analysis.roles.companionship.length;
  const compromiseCount = analysis.roles.compromise.length;
  const dominanceCount = analysis.roles.dominance.length;
  const sharedCentersCount = analysis.sharedDefinedCenters.length;
  const openMotorsText = analysis.openMotorActivations
    .map((c) => displayCenter(c, locale))
    .join(", ");

  const statPills: string[] = [];
  if (emCount > 0) statPills.push(t("soul.compass.highlight.em", { n: emCount }));
  if (compCount > 0) statPills.push(t("soul.compass.highlight.comp", { n: compCount }));
  if (compromiseCount > 0) {
    statPills.push(t("soul.compass.highlight.compromise", { n: compromiseCount }));
  }
  if (dominanceCount > 0 && statPills.length < 3) {
    statPills.push(t("soul.compass.highlight.dominance", { n: dominanceCount }));
  }
  if (sharedCentersCount > 0 && statPills.length < 4) {
    statPills.push(
      t("soul.compass.highlight.sharedCenters", { n: sharedCentersCount }),
    );
  }

  return (
    <div className="space-y-3">
      {/* Header: avatar + name + quadrant */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="soul-connect-av shrink-0"
            aria-hidden
          >
            {node.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={node.avatarUrl}
                alt=""
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              node.initials
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3
                id={titleId}
                className="display-serif truncate text-xl font-medium leading-tight text-fg"
                data-testid="compass-sheet-name"
              >
                {node.name}
              </h3>
              {node.isPartner ? (
                <span className="inline-flex items-center rounded-full border border-energy bg-energy-soft px-2 py-0.5 text-[11px] font-medium text-energy-ink">
                  ♡ {t("chart.people.partnerRole")}
                </span>
              ) : null}
            </div>
            {node.typeProfile ? (
              <p className="mt-0.5 type-caption text-fg-secondary">
                {node.typeProfile}
              </p>
            ) : null}
          </div>
        </div>
        {showCloseButton ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("soul.compass.closeSheet")}
            data-testid="compass-sheet-close"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-fg-secondary hover:bg-sunken hover:text-fg"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {/* Quadrant badge + 1-line energetic takeaway */}
      <div className="rounded-xl border border-border bg-elevated p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="compass-sheet-quadrant"
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${quadrantPillClass(node.quadrant)}`}
          >
            {t(quadrantLabelKey(node.quadrant))}
          </span>
          <span className="type-caption text-fg-secondary">
            {t(quadrantTagKey(node.quadrant))}
          </span>
        </div>
        <p
          className="mt-1.5 text-sm leading-snug text-fg"
          data-testid="compass-sheet-takeaway"
        >
          {t(quadrantTakeawayKey(node.quadrant))}
        </p>
        <SoulQuadrantGraphic quadrant={node.quadrant} className="mt-2.5" />
      </div>

      {/* Axis telemetry readouts */}
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-elevated px-3 py-2.5">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-fg-secondary">
            <span>{t("soul.compass.axis.edge")}</span>
            <span>{t("soul.compass.axis.flow")}</span>
          </div>
          <div className="compass-meter-track" aria-hidden>
            <span className="compass-meter-center" />
            <span
              className="compass-meter-dot"
              style={{ left: `${meterPercent(node.x)}%` }}
            />
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-fg-secondary">
            <span>{t("soul.compass.axis.grounding")}</span>
            <span>{t("soul.compass.axis.electric")}</span>
          </div>
          <div className="compass-meter-track" aria-hidden>
            <span className="compass-meter-center" />
            <span
              className="compass-meter-dot is-energy"
              style={{ left: `${meterPercent(node.y)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Composite highlights */}
      <div className="space-y-1.5" data-testid="compass-sheet-highlights">
        <p className="type-caption font-semibold uppercase tracking-wide text-fg-secondary">
          {t("soul.compass.highlightsTitle")}
        </p>
        {node.highlightChannels.length > 0 ? (
          <ul className="space-y-1">
            {node.highlightChannels.map((ch) => (
              <li
                key={`${ch.role}-${ch.key}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-elevated px-3 py-1.5 text-xs"
              >
                <span className="min-w-0 truncate font-medium text-fg">
                  {ch.name}{" "}
                  <span className="tabular-nums text-fg-secondary">
                    {ch.key}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${channelRoleBadgeClass(ch.role)}`}
                >
                  {t(channelRoleLabelKey(ch.role))}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {statPills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {statPills.map((label) => (
              <span
                key={label}
                className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-[11px] font-medium text-fg-secondary"
              >
                {label}
              </span>
            ))}
          </div>
        ) : null}

        {openMotorsText ? (
          <p className="type-caption text-fg-secondary">
            {t("soul.compass.highlight.openMotors", { centers: openMotorsText })}
          </p>
        ) : statPills.length === 0 && node.highlightChannels.length === 0 ? (
          <p className="type-caption text-fg-secondary">
            {t("soul.compass.highlight.calmField")}
          </p>
        ) : null}
      </div>

      {/* Navigation actions */}
      <div className="flex flex-col gap-2 pt-0.5">
        <button
          type="button"
          data-testid="compass-open-reading"
          onClick={() => onOpenReading(node.id)}
          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-growth px-4 py-2.5 text-sm font-medium text-fg-inverse hover:bg-growth-deep"
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
          <span>{t("soul.compass.openReading")}</span>
        </button>
        {node.row.source !== "linked" ? (
          <Link
            href={`/profile?person=${node.id}`}
            data-testid="compass-open-chart"
            onClick={onClose}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-sm font-medium text-fg hover:border-growth"
          >
            <span>{t("soul.pair.openChartNamed", { name: node.name })}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-fg-secondary" aria-hidden />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export default function EnergyCompassSheet({
  node,
  mode,
  onClose,
  onOpenReading,
}: Props) {
  const { t } = useI18n();
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const grabStartY = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isSheetOpen = mode === "sheet" && node != null;
  useDialogFocusReturn(isSheetOpen);

  useEffect(() => {
    if (!isSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    sheetRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isSheetOpen]);

  if (mode === "docked") {
    return (
      <aside
        data-testid="compass-inspector-docked"
        className="rounded-2xl border border-border bg-canvas p-5"
      >
        {node ? (
          <InspectionBody
            node={node}
            titleId={titleId}
            showCloseButton
            onClose={onClose}
            onOpenReading={onOpenReading}
          />
        ) : (
          <div className="space-y-2 py-6 text-center">
            <p className="display-serif text-lg font-medium text-fg">
              {t("soul.compass.title")}
            </p>
            <p className="type-meta text-fg-secondary">
              {t("soul.compass.tapPrompt")}
            </p>
          </div>
        )}
      </aside>
    );
  }

  if (!isSheetOpen || !node || typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        className="compass-sheet-dim"
        data-testid="compass-sheet-backdrop"
        onClick={onClose}
      />
      <div
        ref={sheetRef}
        className="compass-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid="compass-sheet"
      >
        <div
          className="soul-connect-grab"
          data-testid="compass-sheet-grab"
          onTouchStart={(event) => {
            grabStartY.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(event) => {
            const start = grabStartY.current;
            grabStartY.current = null;
            const end = event.changedTouches[0]?.clientY;
            if (start != null && end != null && end - start > 48) onClose();
          }}
        />
        <InspectionBody
          node={node}
          titleId={titleId}
          showCloseButton
          onClose={onClose}
          onOpenReading={onOpenReading}
        />
      </div>
    </>,
    document.body,
  );
}
