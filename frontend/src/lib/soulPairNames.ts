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

/** Quiet type and profile. Omits missing parts. Never shows n/a. */
export function quietTypeProfile(
  type: string | null | undefined,
  profile: string | null | undefined,
): string | null {
  const parts = [type, profile]
    .map((part) => (part || "").trim())
    .filter((part) => part && part.toLowerCase() !== "n/a");
  return parts.length ? parts.join(" · ") : null;
}
