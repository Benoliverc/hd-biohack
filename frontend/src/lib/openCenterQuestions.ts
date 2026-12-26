import type { MessageKey } from "@/lib/i18n/messages";
import type { BridgedChannel } from "@/lib/api";

/** First-person check under an open-center tip. Same wording on another person's chart. */
const QUESTION_KEY: Record<string, MessageKey> = {
  Head: "chart.openCenter.question.Head",
  Ajna: "chart.openCenter.question.Ajna",
  Throat: "chart.openCenter.question.Throat",
  G: "chart.openCenter.question.G",
  Heart: "chart.openCenter.question.Heart",
  Solar_Plexus: "chart.openCenter.question.Solar_Plexus",
  Sacral: "chart.openCenter.question.Sacral",
  Spleen: "chart.openCenter.question.Spleen",
  Root: "chart.openCenter.question.Root",
};

export function openCenterQuestionKey(center: string): MessageKey | null {
  const key = center.trim().replace(/[\s-]+/g, "_");
  return QUESTION_KEY[key] ?? null;
}

const QUESTION_OTHER_KEY: Record<string, MessageKey> = {
  Head: "chart.openCenter.questionOther.Head",
  Ajna: "chart.openCenter.questionOther.Ajna",
  Throat: "chart.openCenter.questionOther.Throat",
  G: "chart.openCenter.questionOther.G",
  Heart: "chart.openCenter.questionOther.Heart",
  Solar_Plexus: "chart.openCenter.questionOther.Solar_Plexus",
  Sacral: "chart.openCenter.questionOther.Sacral",
  Spleen: "chart.openCenter.questionOther.Spleen",
  Root: "chart.openCenter.questionOther.Root",
};

/** Third-person Not-Self check-in cue when reading another saved person's chart. */
export function openCenterQuestionOtherKey(center: string): MessageKey | null {
  const key = center.trim().replace(/[\s-]+/g, "_");
  return QUESTION_OTHER_KEY[key] ?? null;
}

/** True when this bridge uses a joining gate the chart has already identified. */
export function bridgeUsesJoiningGate(channel: BridgedChannel, joiningGates: ReadonlySet<number>): boolean {
  if (joiningGates.size === 0) return false;
  const gates = [...(channel.gates || []), ...(channel.transit_gates || [])];
  return gates.some((gate) => joiningGates.has(Number(gate)));
}
