/**
 * Digestion, Perspective, and Motivation. English value names in every locale.
 * Lockstep with backend/app/hd/variable_names.json. Environment names stay in
 * snapshotEnvironmentCopy and are not redefined here.
 */
import { isEnvironmentName } from "@/lib/essays/snapshotEnvironmentCopy";

export const DIGESTION_NAMES = ["Appetite", "Taste", "Thirst", "Touch", "Sound", "Light"] as const;
export const PERSPECTIVE_NAMES = ["Personal", "Possibility", "Power", "Wanting", "Probability", "Communion"] as const;
export const MOTIVATION_NAMES = ["Fear", "Hope", "Desire", "Need", "Guilt", "Innocence"] as const;

export type DigestionName = (typeof DIGESTION_NAMES)[number];
export type PerspectiveName = (typeof PERSPECTIVE_NAMES)[number];
export type MotivationName = (typeof MOTIVATION_NAMES)[number];
export type ArrowDirection = "left" | "right";

export type VariableArrows = {
  digestion: ArrowDirection | null;
  environment: ArrowDirection | null;
  perspective: ArrowDirection | null;
  motivation: ArrowDirection | null;
};

function isListed(list: readonly string[], value: unknown): value is string {
  return typeof value === "string" && list.includes(value);
}

export function isDigestionName(value: unknown): value is DigestionName {
  return isListed(DIGESTION_NAMES, value);
}

export function isPerspectiveName(value: unknown): value is PerspectiveName {
  return isListed(PERSPECTIVE_NAMES, value);
}

export function isMotivationName(value: unknown): value is MotivationName {
  return isListed(MOTIVATION_NAMES, value);
}

export function arrowDirection(value: unknown): ArrowDirection | null {
  return value === "left" || value === "right" ? value : null;
}

export function variableArrowsFromChart(chart: Record<string, unknown> | null | undefined): VariableArrows {
  if (!chart) {
    return { digestion: null, environment: null, perspective: null, motivation: null };
  }
  return {
    digestion: isDigestionName(chart.digestion) ? arrowDirection(chart.digestion_orientation) : null,
    environment: isEnvironmentName(chart.environment) ? arrowDirection(chart.environment_orientation) : null,
    perspective: isPerspectiveName(chart.perspective) ? arrowDirection(chart.perspective_orientation) : null,
    motivation: isMotivationName(chart.motivation) ? arrowDirection(chart.motivation_orientation) : null,
  };
}
