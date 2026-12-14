/**
 * Strip ownership restatements from Protocols why lines when a "From your kit"
 * badge already says the same thing. Clause-only strip — never [^.]* across
 * semicolons / missing periods (that left "Baseline kit —" husks).
 */
export function sanitizeProtocolWhy(
  why: string | undefined,
  inInventory: boolean | undefined
): string | undefined {
  if (!why) return undefined;
  const cleaned = why
    // Whole ownership clause, including the ": prioritize it." tail and a
    // leading middle dot. The same English clause can sit on a Dutch note.
    .replace(
      /(?:\s*·\s*)?You already own something like this(?:\s*:\s*prioritize it)?\.?/gi,
      " "
    )
    .replace(/\s*·\s*:\s*prioritize it\.?/gi, " ")
    .replace(/^\s*:\s*prioritize it\.?\s*/i, "")
    .replace(/\s*[Pp]refer what you already own\.?/gi, " ")
    .replace(/\s*From your kit\.?/gi, " ")
    // Orphan punctuation left beside an em/en dash after stripping a clause.
    .replace(/\s*[—–\-]\s*[;,]+\s*/g, ", ")
    .replace(/\s*[;,]+\s*[—–\-]\s*/g, ", ")
    .replace(/\s*[;,]+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
    // Cached why lines can still carry an em dash or en dash. Numeric ranges
    // stay hyphenated. Any other dash becomes a comma.
    .replace(/(\d)\s*[—–]\s*(\d)/g, "$1-$2")
    .replace(/\s*[—–]\s*/g, ", ")
    // Trailing husk punctuation (dash / semicolon) with no remainder.
    .replace(/\s*[—–;,\-]+\s*$/g, "")
    // No why line may keep an empty "· :" slot or open with a colon.
    .replace(/\s*·\s*:/g, " ")
    .replace(/^\s*:\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!cleaned || /^Baseline kit\s*[:—–\-]?\s*$/i.test(cleaned)) return undefined;
  if (!inInventory) return cleaned;
  return cleaned;
}
