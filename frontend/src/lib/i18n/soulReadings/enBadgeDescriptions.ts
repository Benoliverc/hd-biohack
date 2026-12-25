/**
 * English badge copy overrides for the Soul pair card.
 * Labels, descriptions, and chart-term footers stay on the frontend.
 */

export type SoulBadgeCopy = {
  label: string;
  description: string;
  detail: string;
};

const EN_BADGE_COPY: Record<string, SoulBadgeCopy> = {
  mutual_split_bridge: {
    label: "You close each other's gaps",
    description:
      "Apart, each of you runs Split definition: islands of energy that do not fully connect on your own. Together, hanging gates complete across the pair and the composite becomes Single definition. Time in the same aura can feel clarifying because the circuit closes. Leave the room or the call now and then, so each of you still remembers your solo chart.",
    detail: "Split + Split, Single together",
  },
  shared_compass: {
    label: "A shared direction",
    description:
      'Neither of you has a defined G Center on your own, so your sense of who you are and where you are going can feel open, or shaped by the people and places around you. Together, the G Center becomes defined, and you share a direction and a sense of place that neither of you holds steadily alone. It gets risky if "who I am" starts to depend on the pair.',
    detail: "Open G + Open G, defined G together",
  },
  intimacy_lock: {
    label: "Closeness runs strong",
    description:
      "Each of you holds one half of Channel 59-6, so together the intimacy channel closes. That can bring heat, creative charge, and thin skin around rejection. Name consent and recovery out loud, and do not treat the lock as permanent permission.",
    detail: "Electromagnetic intimacy, Channel 59-6",
  },
  integration_triad: {
    label: "Identity, voice, and drive link up",
    description:
      "Who you are, how you express it, and the drive to act link up across the two of you. This is Individual energy for empowerment and capability, not a measure of closeness. Together you can feel very capable and switched on.",
    detail: "Gate 10 meets 20-34 across the pair",
  },
  tribal_bond: {
    label: "You look after each other's needs",
    description:
      'You both already carry the full companionship channel, Channel 19-49. Comfort, food, and checking that things are okay between you can feel natural. Lean on practical care when moods dip, and do not turn every need into a long discussion.',
    detail: "Channel 19-49, companionship",
  },
  mirror_gates: {
    label: "You share the same open themes",
    description:
      "You share hanging gates in centers that are open for both of you. That can feel like instant recognition, and it can also amplify the same conditioning themes. Use the listed gates as mirrors: ask whose story is running before you both spiral.",
    detail: "Shared hanging gates",
  },
  composite_8_1: {
    label: "Almost everything is on",
    description:
      "When you are together, eight of the nine centers are defined in the pair, so only one stays open. A center can be open in each of your own charts and still become defined when you meet. That one open center is where pressure can release, so do not treat the bond as your whole identity. This is the one place to plan rest: keep some time apart, so that open space stays open.",
    detail: "8 defined, 1 open",
  },
  composite_9_0: {
    label: "Everything is on",
    description:
      "When you are together, all nine centers are defined in the pair. A center that stays open in both of your own charts can still define when you meet. Do not treat the bond as your whole identity. This is the one place to plan rest: keep some time apart, so each of you still has a solo rhythm.",
    detail: "9 defined, 0 open",
  },
};

const EN_TRIAD_CROSS =
  "In this pair, one of you brings Gate 10 and the other brings Gates 20 and 34. Who you are, how you express it, and the drive to act link up across the two of you. This is Individual energy for empowerment and capability, not a measure of closeness. Together you can feel very capable and switched on.";

const EN_TRIAD_COMPOSITE =
  "In this pair, Gates 10, 20, and 34 come together across the two of you, even though neither of you holds all three alone. Who you are, how you express it, and the drive to act link up across the two of you. This is Individual energy for empowerment and capability, not a measure of closeness. Together you can feel very capable and switched on.";

function triadVariant(detail: string | null | undefined): "cross" | "composite" {
  const raw = (detail || "").toLowerCase();
  if (raw.includes("composite")) return "composite";
  return "cross";
}

export function enSoulBadgeCopy(
  id: string,
  detail?: string | null,
): SoulBadgeCopy | undefined {
  const base = EN_BADGE_COPY[id];
  if (!base) return undefined;
  if (id === "integration_triad") {
    const variant = triadVariant(detail);
    return {
      label: base.label,
      description: variant === "composite" ? EN_TRIAD_COMPOSITE : EN_TRIAD_CROSS,
      detail:
        variant === "composite"
          ? "Composite triad"
          : "Gate 10 meets 20-34 across the pair",
    };
  }
  if (id === "mirror_gates" && detail && detail.trim()) {
    return { ...base, detail: detail.trim() };
  }
  if (id === "mutual_split_bridge" && detail && detail.trim()) {
    return { ...base, detail: detail.trim() };
  }
  return base;
}

export function enSoulBadgeDescription(
  id: string,
  detail?: string | null,
): string | undefined {
  return enSoulBadgeCopy(id, detail)?.description;
}
