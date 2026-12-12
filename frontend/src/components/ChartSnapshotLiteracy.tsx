"use client";

/**
 * Snapshot rows for Incarnation Cross, Digestion, Perspective, and Motivation.
 * Same disclosure as Environment: English value, short literacy, other-person voice.
 * Rendered from the Chart page so the existing Environment row stays last.
 */
import { ChartDisclosure } from "@/components/ChartDisclosure";
import {
  digestionLiteracy,
  incarnationCrossLiteracy,
  motivationLiteracy,
  perspectiveLiteracy,
  snapshotVariableCaveat,
  snapshotVariableValue,
} from "@/lib/chartLiteracyCopy";
import {
  isDigestionName,
  isMotivationName,
  isPerspectiveName,
} from "@/lib/chartVariables";
import { crossGateLabel, readIncarnationCross } from "@/lib/incarnationCross";
import type { Locale } from "@/lib/i18n/types";

const CROSS_LABEL = "Incarnation Cross";

function variableLabel(
  locale: Locale,
  feature: "Digestion" | "Perspective" | "Motivation"
): string {
  if (locale !== "nl") return feature;
  if (feature === "Digestion") return "Spijsvertering";
  if (feature === "Perspective") return "Perspectief";
  return "Motivatie";
}

export function ChartSnapshotLiteracy({
  chart,
  locale,
  personName,
  timeUnknown,
}: {
  chart: { incarnation_cross?: unknown } & Record<string, unknown>;
  locale: Locale;
  personName?: string;
  timeUnknown: boolean;
}) {
  const cross = readIncarnationCross(chart);
  const digestion = isDigestionName(chart.digestion) ? chart.digestion : null;
  const perspective = isPerspectiveName(chart.perspective) ? chart.perspective : null;
  const motivation = isMotivationName(chart.motivation) ? chart.motivation : null;
  const name = personName || undefined;

  return (
    <>
      {cross ? (
        <ChartDisclosure
          id="snapshot-incarnation-cross"
          testId="snapshot-incarnation-cross"
          openOnHash
          value={
            <span className="min-w-0 break-words">
              {cross.name} · {cross.shorthand}
            </span>
          }
          label={CROSS_LABEL}
        >
          <p className="type-body text-fg-secondary" data-testid="snapshot-incarnation-cross-angle">
            Angle: {cross.angle}
          </p>
          <p className="mt-1 type-body text-fg-secondary" data-testid="snapshot-incarnation-cross-gates">
            Personality Sun {crossGateLabel(cross.personality_sun)}, Personality Earth{" "}
            {crossGateLabel(cross.personality_earth)}, Design Sun {crossGateLabel(cross.design_sun)}, Design Earth{" "}
            {crossGateLabel(cross.design_earth)}
          </p>
          <p className="mt-2 type-body text-fg-secondary" data-testid="snapshot-incarnation-cross-copy">
            {incarnationCrossLiteracy(cross.angle, locale, name)}
          </p>
        </ChartDisclosure>
      ) : null}
      {digestion ? (
        <VariableRow
          id="snapshot-digestion"
          testId="snapshot-digestion"
          openOnHash
          feature="Digestion"
          label={variableLabel(locale, "Digestion")}
          locale={locale}
          value={snapshotVariableValue(digestion, locale, timeUnknown)}
          timeUnknown={timeUnknown}
          copy={digestionLiteracy(digestion, locale, name)}
        />
      ) : null}
      {perspective ? (
        <VariableRow
          testId="snapshot-perspective"
          feature="Perspective"
          label={variableLabel(locale, "Perspective")}
          locale={locale}
          value={snapshotVariableValue(perspective, locale, timeUnknown)}
          timeUnknown={timeUnknown}
          copy={perspectiveLiteracy(perspective, locale, name)}
        />
      ) : null}
      {motivation ? (
        <VariableRow
          testId="snapshot-motivation"
          feature="Motivation"
          label={variableLabel(locale, "Motivation")}
          locale={locale}
          value={snapshotVariableValue(motivation, locale, timeUnknown)}
          timeUnknown={timeUnknown}
          copy={motivationLiteracy(motivation, locale, name)}
        />
      ) : null}
    </>
  );
}

function VariableRow({
  id,
  testId,
  openOnHash = false,
  feature,
  label,
  locale,
  value,
  timeUnknown,
  copy,
}: {
  id?: string;
  testId: string;
  openOnHash?: boolean;
  feature: "Digestion" | "Perspective" | "Motivation";
  label: string;
  locale: Locale;
  value: string;
  timeUnknown: boolean;
  copy: string;
}) {
  return (
    <ChartDisclosure id={id} testId={testId} openOnHash={openOnHash} value={value} label={label}>
      {timeUnknown ? (
        <p className="mb-2 type-body text-fg-secondary" data-testid={`${testId}-approx-caveat`}>
          {snapshotVariableCaveat(feature, locale)}
        </p>
      ) : null}
      <p className="type-body text-fg-secondary" data-testid={`${testId}-copy`}>
        {copy}
      </p>
    </ChartDisclosure>
  );
}
