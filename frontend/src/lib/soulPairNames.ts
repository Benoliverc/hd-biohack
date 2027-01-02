/** First token of chart label for Soul pair copy. Never dump the full name. */
export function partnerFirstNameFromLabel(label: string | null | undefined): string | null {
  const raw = (label || "").trim();
  if (!raw) return null;
  const lowered = raw.toLowerCase();
  if (lowered === "friend" || lowered === "partner" || lowered === "person" || lowered === "me") {
    return null;
  }
  const first = raw.split(/\s+/)[0] || "";
  return first || null;
}

/** Circle, headline, links, and sheet rows. Falls back to Person / Persoon. */
export function soulPersonDisplayName(
  label: string | null | undefined,
  fallback: string,
): string {
  return partnerFirstNameFromLabel(label) || fallback;
}

const ES_TYPE_LABELS: Record<string, string> = {
  generator: "Generador",
  "manifesting generator": "Generador Manifestante",
  manifestor: "Manifestador",
  projector: "Proyector",
  reflector: "Reflector",
};

/** Quiet type and profile. Omits missing parts. Never shows n/a. */
export function quietTypeProfile(
  type: string | null | undefined,
  profile: string | null | undefined,
  locale = "en",
): string | null {
  const rawType = (type || "").trim();
  const displayTypeLabel =
    rawType && rawType.toLowerCase() !== "n/a"
      ? locale === "es"
        ? ES_TYPE_LABELS[rawType.toLowerCase()] || rawType
        : rawType
      : "";
  const parts = [displayTypeLabel, profile]
    .map((part) => (part || "").trim())
    .filter((part) => part && part.toLowerCase() !== "n/a");
  return parts.length ? parts.join(" · ") : null;
}
