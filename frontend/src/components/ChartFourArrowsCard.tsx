"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { displayVariableValue } from "@/lib/hdCore";
import {
  DIGESTION_ARROW_COPY,
  ENVIRONMENT_ARROW_COPY,
  MOTIVATION_ARROW_COPY,
  PERSPECTIVE_ARROW_COPY,
  fillArrowPersonName,
  stripVariableLeadPrefix,
} from "@/lib/chartArrowsCopy";
import {
  digestionLiteracy,
  motivationLiteracy,
  perspectiveLiteracy,
  snapshotVariableCaveat,
} from "@/lib/chartLiteracyCopy";
import {
  SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT,
  snapshotEnvironmentCopy,
  type EnvironmentName,
} from "@/lib/essays/snapshotEnvironmentCopy";
import type {
  ArrowDirection,
  DigestionName,
  MotivationName,
  PerspectiveName,
  VariableArrows,
} from "@/lib/chartVariables";
import type { VariableKey } from "@/lib/chartBodygraphInteractive";

export type ChartFourArrowsCardProps = {
  digestion: DigestionName | null;
  environment: EnvironmentName | null;
  perspective: PerspectiveName | null;
  motivation: MotivationName | null;
  variableArrows?: VariableArrows;
  timeUnknown: boolean;
  personName?: string;
};

type ArrowTile = {
  key: VariableKey;
  question: string;
  featureLabel: string;
  valueName: string;
  dir: ArrowDirection | null;
  cue: string;
  body: string;
  actionLine: string;
  caveat: string;
};

function arrowColor(dir: ArrowDirection | null): string {
  if (dir === "left") return "var(--growth-text)";
  if (dir === "right") return "var(--energy)";
  return "var(--fg-muted)";
}

function MiniArrowsDiagram({
  directions,
  selectedKey,
}: {
  directions: Record<VariableKey, ArrowDirection | null>;
  selectedKey: VariableKey | null;
}) {
  const drawArrow = (
    key: VariableKey,
    x: number,
    y: number,
    dir: ArrowDirection | null,
  ) => {
    const color = arrowColor(dir);
    const active = selectedKey === null || selectedKey === key;
    const opacity = active ? 1 : 0.42;
    const sw = selectedKey === key ? 2.2 : selectedKey === null ? 1.8 : 1.7;
    if (dir === "left") {
      return (
        <g key={key} opacity={opacity}>
          <line x1={x + 15} y1={y} x2={x + 2} y2={y} stroke={color} strokeWidth={sw} strokeLinecap="round" />
          <path d={`M ${x + 7} ${y - 4.5} L ${x + 2} ${y} L ${x + 7} ${y + 4.5}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    }
    if (dir === "right") {
      return (
        <g key={key} opacity={opacity}>
          <line x1={x + 2} y1={y} x2={x + 15} y2={y} stroke={color} strokeWidth={sw} strokeLinecap="round" />
          <path d={`M ${x + 10} ${y - 4.5} L ${x + 15} ${y} L ${x + 10} ${y + 4.5}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    }
    return (
      <g key={key} opacity={0.35}>
        <line x1={x + 3} y1={y} x2={x + 14} y2={y} stroke={color} strokeWidth={1.4} strokeDasharray="2 2" strokeLinecap="round" />
      </g>
    );
  };

  return (
    <div className="chart-arrows-mini-wrap" aria-hidden="true">
      <svg width="66" height="44" viewBox="0 0 66 44">
        <circle cx="33" cy="14" r="5" fill="none" stroke="var(--fg-muted)" strokeWidth="1.2" opacity="0.55" />
        <path d="M 24 35 C 24 27 42 27 42 35" fill="none" stroke="var(--fg-muted)" strokeWidth="1.2" opacity="0.55" />
        {drawArrow("digestion", 3, 13, directions.digestion)}
        {drawArrow("perspective", 46, 13, directions.perspective)}
        {drawArrow("environment", 3, 29, directions.environment)}
        {drawArrow("motivation", 46, 29, directions.motivation)}
      </svg>
    </div>
  );
}

export function ChartFourArrowsCard({
  digestion,
  environment,
  perspective,
  motivation,
  variableArrows,
  timeUnknown,
  personName = "",
}: ChartFourArrowsCardProps) {
  const { t, locale } = useI18n();
  const [selectedKey, setSelectedKey] = useState<VariableKey | null>(null);
  const otherName = personName.trim();
  const nameArg = otherName || undefined;

  const kicker = otherName
    ? t("chart.p1.arrowsKickerOther", { name: otherName })
    : t("chart.p1.arrowsKicker");
  const subtitle = otherName
    ? t("chart.p1.arrowsSubtitleOther", { name: otherName })
    : t("chart.p1.arrowsSubtitle");
  const actionLabel = otherName
    ? t("chart.p1.arrowsWithThem", { name: otherName })
    : t("chart.p1.arrowsTryThis");

  const loc: string = locale;
  const tiles: ArrowTile[] = [];
  if (digestion) {
    const meta = DIGESTION_ARROW_COPY[digestion][locale];
    const valueName = displayVariableValue("digestion", digestion, locale);
    tiles.push({
      key: "digestion",
      question: otherName ? t("chart.p1.arrowsQDigestionOther") : t("chart.p1.arrowsQDigestion"),
      featureLabel: loc === "es" ? "Digestión" : loc === "nl" ? "Spijsvertering" : "Digestion",
      valueName,
      dir: variableArrows?.digestion ?? null,
      cue: meta.cue,
      body: stripVariableLeadPrefix(digestionLiteracy(digestion, locale, nameArg), digestion, valueName),
      actionLine: otherName ? fillArrowPersonName(meta.withThem, otherName) : meta.tryThis,
      caveat: timeUnknown ? snapshotVariableCaveat("Digestion", locale) : "",
    });
  }
  if (environment) {
    const meta = ENVIRONMENT_ARROW_COPY[environment][locale];
    const valueName = displayVariableValue("environment", environment, locale);
    tiles.push({
      key: "environment",
      question: otherName ? t("chart.p1.arrowsQEnvironmentOther") : t("chart.p1.arrowsQEnvironment"),
      featureLabel: loc === "es" ? "Entorno" : loc === "nl" ? "Omgeving" : "Environment",
      valueName,
      dir: variableArrows?.environment ?? null,
      cue: meta.cue,
      body: stripVariableLeadPrefix(snapshotEnvironmentCopy(environment, locale, nameArg), environment, valueName),
      actionLine: otherName ? fillArrowPersonName(meta.withThem, otherName) : meta.tryThis,
      caveat: timeUnknown ? SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT[locale] : "",
    });
  }
  if (perspective) {
    const meta = PERSPECTIVE_ARROW_COPY[perspective][locale];
    const valueName = displayVariableValue("perspective", perspective, locale);
    tiles.push({
      key: "perspective",
      question: otherName ? t("chart.p1.arrowsQPerspectiveOther") : t("chart.p1.arrowsQPerspective"),
      featureLabel: loc === "es" ? "Perspectiva" : loc === "nl" ? "Perspectief" : "Perspective",
      valueName,
      dir: variableArrows?.perspective ?? null,
      cue: meta.cue,
      body: stripVariableLeadPrefix(perspectiveLiteracy(perspective, locale, nameArg), perspective, valueName),
      actionLine: otherName ? fillArrowPersonName(meta.withThem, otherName) : meta.tryThis,
      caveat: timeUnknown ? snapshotVariableCaveat("Perspective", locale) : "",
    });
  }
  if (motivation) {
    const meta = MOTIVATION_ARROW_COPY[motivation][locale];
    const valueName = displayVariableValue("motivation", motivation, locale);
    tiles.push({
      key: "motivation",
      question: otherName ? t("chart.p1.arrowsQMotivationOther") : t("chart.p1.arrowsQMotivation"),
      featureLabel: loc === "es" ? "Motivación" : loc === "nl" ? "Motivatie" : "Motivation",
      valueName,
      dir: variableArrows?.motivation ?? null,
      cue: meta.cue,
      body: stripVariableLeadPrefix(motivationLiteracy(motivation, locale, nameArg), motivation, valueName),
      actionLine: otherName ? fillArrowPersonName(meta.withThem, otherName) : meta.tryThis,
      caveat: timeUnknown ? snapshotVariableCaveat("Motivation", locale) : "",
    });
  }

  if (tiles.length === 0) return null;

  const selected = selectedKey ? tiles.find((tile) => tile.key === selectedKey) ?? null : null;
  const directions: Record<VariableKey, ArrowDirection | null> = {
    digestion: variableArrows?.digestion ?? null,
    environment: variableArrows?.environment ?? null,
    perspective: variableArrows?.perspective ?? null,
    motivation: variableArrows?.motivation ?? null,
  };

  return (
    <div
      id="snapshot-digestion"
      data-testid="chart-four-arrows-card"
      className="chart-arrows-card"
    >
      <div className="chart-arrows-body">
        <div className="chart-arrows-head">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-growth">
              {kicker}
            </p>
            <p className="mt-1 text-sm leading-snug text-fg-secondary">
              {subtitle}
            </p>
          </div>
          <MiniArrowsDiagram directions={directions} selectedKey={selected?.key ?? null} />
        </div>

        <div className="chart-arrows-legend">
          <span className="inline-flex items-center gap-1">
            <span className="font-bold text-growth" aria-hidden="true">&larr;</span>
            <span>{t("chart.p1.arrowsLegendLeft")}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="font-bold text-energy-ink" aria-hidden="true">&rarr;</span>
            <span>{t("chart.p1.arrowsLegendRight")}</span>
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-2"
          role="group"
          aria-label={kicker}
        >
          {tiles.map((tile) => {
            const isSel = selected?.key === tile.key;
            const dirCls = tile.dir === "left" ? "is-left" : tile.dir === "right" ? "is-right" : "";
            return (
              <button
                key={tile.key}
                type="button"
                data-arrow-key={tile.key}
                aria-pressed={isSel}
                onClick={() => setSelectedKey((prev) => (prev === tile.key ? null : tile.key))}
                className={`chart-arrow-tile ${dirCls}${isSel ? " is-selected" : ""}`}
              >
                <span className="text-xs text-fg-muted">{tile.question}</span>
                <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-fg">
                  {tile.dir ? (
                    <span
                      className={`chart-arrow-badge ${dirCls}`}
                      aria-hidden="true"
                    >
                      {tile.dir === "left" ? "←" : "→"}
                    </span>
                  ) : null}
                  <span>{tile.valueName}</span>
                </span>
              </button>
            );
          })}
        </div>

        {!selected ? (
          <p className="mt-2.5 text-center text-xs text-fg-muted" data-testid="chart-arrows-tap-hint">
            {t("chart.p1.arrowsTapHint")}
          </p>
        ) : null}
      </div>

      {selected ? (
        <div
          className="chart-arrows-footer"
          data-arrows-footer={selected.key}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-fg">
              {selected.featureLabel} · {selected.valueName}
            </p>
            {selected.dir ? (
              <span
                className={`chart-arrow-dir-pill ${selected.dir === "left" ? "is-left" : "is-right"}`}
              >
                {selected.dir === "left"
                  ? `← ${t("chart.p1.arrowsActiveBadge")}`
                  : `→ ${t("chart.p1.arrowsReceptiveBadge")}`}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
            {selected.body}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-fg">
            <strong className="font-semibold">{actionLabel}</strong>{" "}
            {selected.actionLine}
          </p>
          {selected.caveat ? (
            <p className="mt-2 text-xs leading-snug text-fg-muted">
              {selected.caveat}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
