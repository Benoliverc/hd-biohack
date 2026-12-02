/**
 * Evening Signature Close — natal-authority-first felt-sense tap at day's end.
 * Falls back to Type-keyed questions when authority is missing/unrecognized.
 * Deterministic copy keys only; no scores, no LLM.
 */

import { resolveProtocolsTz, DEFAULT_PROTOCOLS_TZ } from "@/lib/protocolCompletions";

export const EVENING_CLOSE_ITEM_ID = "today-evening-close";

/**
 * One-tick close. Not a Type|answer pair, so history does not invent Yes or Recognized.
 * Old Type|answer rows still parse through parseEveningCloseLabel.
 */
export const EVENING_CLOSE_TICK_LABEL = "tick";

export function eveningCloseTickLabel(): string {
  return EVENING_CLOSE_TICK_LABEL;
}

export type HdTypeKey =
  | "Generator"
  | "Manifesting Generator"
  | "Projector"
  | "Manifestor"
  | "Reflector";

export type EveningAnswerKey = "yes" | "no" | "recognized" | "rest";

export type EveningClosePayload = {
  typeKey: HdTypeKey;
  answer: EveningAnswerKey;
};

export type EveningQuestionKey =
  | "today.eveningClose.q.generator"
  | "today.eveningClose.q.manifestor"
  | "today.eveningClose.q.projector"
  | "today.eveningClose.q.reflector"
  | "today.eveningClose.q.emotional"
  | "today.eveningClose.q.splenic"
  | "today.eveningClose.q.ego"
  | "today.eveningClose.q.selfProjected"
  | "today.eveningClose.q.mental"
  | "today.eveningClose.q.lunar";

/** Stable completion item id for today evening close. */
export function eveningCloseItemId(): string {
  return EVENING_CLOSE_ITEM_ID;
}

export function normalizeHdType(raw: string | null | undefined): HdTypeKey | null {
  const t = String(raw || "").trim();
  if (!t) return null;
  const lower = t.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  if (lower === "generator") return "Generator";
  if (
    lower === "manifesting generator" ||
    lower === "manifestinggenerator" ||
    lower === "mg"
  ) {
    return "Manifesting Generator";
  }
  if (lower === "projector") return "Projector";
  if (lower === "manifestor") return "Manifestor";
  if (lower === "reflector") return "Reflector";
  return null;
}

/** Normalize natal authority strings already in use. */
export function normalizeAuthorityClass(
  raw: string | null | undefined
):
  | "sacral"
  | "emotional"
  | "splenic"
  | "ego"
  | "selfProjected"
  | "mental"
  | "lunar"
  | null {
  const a = String(raw || "").trim().toLowerCase();
  if (!a) return null;
  if (a.startsWith("sacral")) return "sacral";
  if (a.includes("emotional") || a.includes("solar plexus")) return "emotional";
  if (a.includes("splenic") || a === "spleen") return "splenic";
  if (a.includes("ego") || a.includes("heart") || a.includes("will")) return "ego";
  if (
    a.includes("self-projected") ||
    a.includes("self projected") ||
    a.includes("self_projected")
  ) {
    return "selfProjected";
  }
  if (a.includes("mental") || a.includes("environmental") || a.includes("environment")) {
    return "mental";
  }
  if (a.includes("lunar") || a.includes("moon")) return "lunar";
  return null;
}

/**
 * Question i18n key — natal authority first, then Type.
 * Sacral Generator/MG keep the generator question. Emotional uses the Emotional key
 * (MG+Emotional included). Missing/unrecognized authority keeps Type-keyed questions.
 */
export function eveningQuestionKey(
  typeKey: HdTypeKey,
  authority?: string | null
): EveningQuestionKey {
  const auth = normalizeAuthorityClass(authority);
  if (auth === "emotional") return "today.eveningClose.q.emotional";
  if (auth === "splenic") return "today.eveningClose.q.splenic";
  if (auth === "ego") return "today.eveningClose.q.ego";
  if (auth === "selfProjected") return "today.eveningClose.q.selfProjected";
  if (auth === "mental") return "today.eveningClose.q.mental";
  if (auth === "lunar") return "today.eveningClose.q.lunar";
  // Sacral or missing/unrecognized → Type-keyed (Generator+MG share Sacral satisfaction).
  if (typeKey === "Generator" || typeKey === "Manifesting Generator") {
    return "today.eveningClose.q.generator";
  }
  if (typeKey === "Manifestor") return "today.eveningClose.q.manifestor";
  if (typeKey === "Projector") return "today.eveningClose.q.projector";
  return "today.eveningClose.q.reflector";
}

/** Calm answer choices for the Type question. */
export function eveningAnswerOptions(
  typeKey: HdTypeKey
): Array<{
  answer: EveningAnswerKey;
  labelKey:
    | "today.eveningClose.yes"
    | "today.eveningClose.no"
    | "today.eveningClose.recognized"
    | "today.eveningClose.rest";
}> {
  if (typeKey === "Projector") {
    return [
      { answer: "recognized", labelKey: "today.eveningClose.recognized" },
      { answer: "rest", labelKey: "today.eveningClose.rest" },
    ];
  }
  return [
    { answer: "yes", labelKey: "today.eveningClose.yes" },
    { answer: "no", labelKey: "today.eveningClose.no" },
  ];
}

/** Encode Type + answer into completion label for Pro history. */
export function encodeEveningCloseLabel(payload: EveningClosePayload): string {
  return `${payload.typeKey}|${payload.answer}`;
}

export function parseEveningCloseLabel(
  label: string | null | undefined
): EveningClosePayload | null {
  const raw = String(label || "").trim();
  if (!raw) return null;
  const pipe = raw.indexOf("|");
  if (pipe <= 0) return null;
  const typeKey = normalizeHdType(raw.slice(0, pipe));
  const answer = raw.slice(pipe + 1).trim() as EveningAnswerKey;
  if (!typeKey) return null;
  if (
    answer !== "yes" &&
    answer !== "no" &&
    answer !== "recognized" &&
    answer !== "rest"
  ) {
    return null;
  }
  const opts = eveningAnswerOptions(typeKey).map((o) => o.answer);
  if (!opts.includes(answer)) return null;
  return { typeKey, answer };
}

export type EveningAnswerMessageKey =
  | "today.eveningClose.yes"
  | "today.eveningClose.no"
  | "today.eveningClose.recognized"
  | "today.eveningClose.rest";

/** i18n key for a parsed evening-close answer (shared by history + Completed this week). */
export function eveningAnswerKey(answer: EveningAnswerKey): EveningAnswerMessageKey {
  if (answer === "yes") return "today.eveningClose.yes";
  if (answer === "no") return "today.eveningClose.no";
  if (answer === "recognized") return "today.eveningClose.recognized";
  return "today.eveningClose.rest";
}

export type EveningCloseDisplay = {
  titleKey: "today.eveningClose.label";
  answerKey: EveningAnswerMessageKey | null;
};

/**
 * Human display for an evening-close completion row.
 * Never returns the raw Type|answer encoding — fall back to the evening-close
 * title alone when the label does not parse.
 */
export function eveningCloseDisplay(
  label: string | null | undefined
): EveningCloseDisplay {
  const parsed = parseEveningCloseLabel(label);
  return {
    titleKey: "today.eveningClose.label",
    answerKey: parsed ? eveningAnswerKey(parsed.answer) : null,
  };
}

/** True when a completion row is the evening Signature Close. */
export function isEveningCloseCompletion(args: {
  itemId?: string | null;
  kind?: string | null;
}): boolean {
  const id = String(args.itemId || "");
  if (id === EVENING_CLOSE_ITEM_ID) return true;
  return args.kind === "evening";
}



export function hourInZone(timeZone: string, now = new Date()): number | null {
  const zone = resolveProtocolsTz(timeZone);
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(now);
    const raw = parts.find((p) => p.type === "hour")?.value;
    const hour = raw == null ? NaN : Number(raw);
    return Number.isFinite(hour) ? hour : null;
  } catch {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: DEFAULT_PROTOCOLS_TZ,
        hour: "numeric",
        hourCycle: "h23",
      }).formatToParts(now);
      const raw = parts.find((p) => p.type === "hour")?.value;
      const hour = raw == null ? NaN : Number(raw);
      return Number.isFinite(hour) ? hour : null;
    } catch {
      return null;
    }
  }
}

/** Mid-afternoon onward in the device / protocols timezone (14:00 local). */
export const EVENING_CLOSE_START_HOUR = 14;

/**
 * Show the evening close from mid-afternoon (14:00) in the local timezone.
 * Visibility keys off clock time only — not kit / indication when_slot, and
 * not Type or Authority. Keep visible if already answered today.
 * `whenSlot` is accepted for call-site compatibility and ignored.
 */
export function isEveningCloseVisible(args: {
  timeZone?: string | null;
  whenSlot?: string | null;
  now?: Date;
  alreadyDone?: boolean;
}): boolean {
  if (args.alreadyDone) return true;
  const hour = hourInZone(args.timeZone || DEFAULT_PROTOCOLS_TZ, args.now);
  return hour != null && hour >= EVENING_CLOSE_START_HOUR;
}
