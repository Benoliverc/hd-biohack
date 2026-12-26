"use client";

import Link from "next/link";
import type {
  RelationalBridgeChip,
  RelationalBridgeSummary,
} from "@/lib/chartCircleBridge";
import { useI18n } from "@/lib/i18n";
import type { CompassQuadrant } from "@/lib/soulEnergyCompass";

export type ChartRelationalBridgeCardProps = {
  summary: RelationalBridgeSummary;
  soulHref: string;
  onOpenSoul?: () => void;
  activeChipId: string | null;
  showAllOnMap: boolean;
  onSelectChip: (chip: RelationalBridgeChip) => void;
  onToggleShowAll: () => void;
};

function QuadrantMiniMotif({ quadrant }: { quadrant: CompassQuadrant }) {
  if (quadrant === "safe_harbors") {
    return (
      <svg viewBox="0 0 64 26" className="h-6 w-14 shrink-0" aria-hidden="true">
        <line
          x1="2"
          y1="22"
          x2="62"
          y2="22"
          stroke="var(--v9-sage-stroke, var(--growth))"
          strokeWidth="1.3"
          strokeOpacity="0.7"
        />
        <path
          d="M12,22 A20,16 0 0,1 52,22"
          fill="none"
          stroke="var(--v9-sage-stroke, var(--growth))"
          strokeWidth="1.2"
          strokeOpacity="0.55"
        />
        <path
          d="M20,22 A12,10 0 0,1 44,22"
          fill="var(--growth)"
          fillOpacity="0.18"
          stroke="var(--v9-sage-stroke, var(--growth))"
          strokeWidth="1.6"
        />
        <circle cx="32" cy="12" r="2.2" fill="var(--v9-sage-stroke, var(--growth))" />
      </svg>
    );
  }
  if (quadrant === "wildcards") {
    return (
      <svg viewBox="0 0 64 26" className="h-6 w-14 shrink-0" aria-hidden="true">
        <path
          d="M2,18 C12,3 22,23 32,9 C42,0 52,24 62,10"
          fill="none"
          stroke="var(--danger)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M2,8 C14,23 26,3 38,18 C48,25 56,5 62,14"
          fill="none"
          stroke="var(--energy)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <polygon points="32,8 35,12 32,16 29,12" fill="var(--energy)" />
      </svg>
    );
  }
  if (quadrant === "magnetic_allies") {
    return (
      <svg viewBox="0 0 64 26" className="h-6 w-14 shrink-0" aria-hidden="true">
        <path
          d="M2,13 C12,4 22,4 32,13 C42,22 52,22 62,13"
          fill="none"
          stroke="var(--energy)"
          strokeWidth="1.7"
        />
        <path
          d="M2,13 C12,22 22,22 32,13 C42,4 52,4 62,13"
          fill="none"
          stroke="var(--fg-secondary)"
          strokeWidth="1.3"
          strokeOpacity="0.7"
        />
        <circle cx="32" cy="13" r="3" fill="var(--energy)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 26" className="h-6 w-14 shrink-0" aria-hidden="true">
      <line
        x1="2"
        y1="13"
        x2="62"
        y2="13"
        stroke="var(--growth)"
        strokeWidth="1"
        strokeOpacity="0.6"
      />
      <path
        d="M4,13 C18,4 46,4 60,13"
        fill="none"
        stroke="var(--growth)"
        strokeWidth="1.5"
      />
      <path
        d="M4,13 C18,22 46,22 60,13"
        fill="none"
        stroke="var(--fg-secondary)"
        strokeWidth="1.3"
        strokeDasharray="3 2"
      />
      <circle cx="32" cy="7" r="2" fill="var(--growth)" />
      <circle
        cx="32"
        cy="19"
        r="2"
        fill="var(--canvas)"
        stroke="var(--fg-secondary)"
        strokeWidth="1.3"
      />
    </svg>
  );
}

export function ChartRelationalBridgeCard({
  summary,
  soulHref,
  onOpenSoul,
  activeChipId,
  showAllOnMap,
  onSelectChip,
  onToggleShowAll,
}: ChartRelationalBridgeCardProps) {
  const { t } = useI18n();

  return (
    <section
      data-testid="chart-relational-bridge"
      className={`chart-r2-bridge-card q-${summary.quadrant} space-y-2.5`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <QuadrantMiniMotif quadrant={summary.quadrant} />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              {t("chart.p1.withYourChart")}
            </p>
            <p className="truncate text-xs font-semibold text-fg">
              {summary.quadrantLabel}
            </p>
          </div>
        </div>
        <Link
          href={soulHref}
          onClick={onOpenSoul}
          data-testid="chart-open-in-soul"
          className="inline-flex min-h-8 shrink-0 items-center rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink transition hover:opacity-90"
        >
          {t("chart.p1.openInSoul")} ↗
        </Link>
      </div>

      <p
        data-testid="chart-relational-headline"
        className="text-sm font-medium leading-snug text-fg"
      >
        {summary.headline}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        {summary.chips.map((chip) => {
          const isActive = activeChipId === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              data-testid={`chart-bridge-chip-${chip.id}`}
              aria-pressed={isActive}
              onClick={() => onSelectChip(chip)}
              className={`chart-r2-bridge-chip ${chip.isSpark ? "is-spark" : ""} ${
                isActive ? "is-active" : ""
              }`}
            >
              {chip.label}
            </button>
          );
        })}
        <button
          type="button"
          data-testid="chart-bridge-show-map"
          aria-pressed={showAllOnMap}
          onClick={onToggleShowAll}
          className={`chart-r2-bridge-chip ${showAllOnMap ? "is-active" : ""}`}
        >
          {showAllOnMap ? t("chart.p1.hideOnMap") : t("chart.p1.showOnMap")}
        </button>
      </div>
    </section>
  );
}
