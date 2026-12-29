/**
 * Client admin gate — mirrors backend User.is_admin.
 * Explicit boolean `is_admin` from the API is authoritative; env allowlist is
 * only consulted when talking to a legacy API response that omits `is_admin`.
 */

export const DEFAULT_ADMIN_EMAILS = [] as const;

function allowlistFromEnv(): string[] {
  const raw = process.env.NEXT_PUBLIC_ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Emails from optional env override when legacy API omits is_admin. */
export function adminEmailAllowlist(): string[] {
  const fromEnv = allowlistFromEnv();
  if (fromEnv.length) return fromEnv;
  return DEFAULT_ADMIN_EMAILS.map((e) => String(e).toLowerCase());
}

export function isAdminUser(
  user: { email?: string | null; is_admin?: boolean } | null | undefined
): boolean {
  if (!user) return false;
  if (typeof user.is_admin === "boolean") return user.is_admin;
  const email = (user.email || "").trim().toLowerCase();
  if (!email) return false;
  return adminEmailAllowlist().includes(email);
}
