/**
 * Tiny sessionStorage bridge for preserving a Soul invite code across /login.
 */

const PENDING_INVITE_KEY = "hd-biohack:pending-soul-invite";
const INVITE_CODE_RE = /^[A-Za-z0-9_-]{8,32}$/;

export function isValidSoulInviteCode(code: string | null | undefined): code is string {
  return typeof code === "string" && INVITE_CODE_RE.test(code.trim());
}

export function savePendingSoulInvite(code: string): void {
  if (typeof window === "undefined") return;
  const clean = code.trim();
  if (!isValidSoulInviteCode(clean)) return;
  try {
    window.sessionStorage.setItem(PENDING_INVITE_KEY, clean);
  } catch {
    /* ignore storage errors */
  }
}

export function readPendingSoulInvite(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_INVITE_KEY);
    return isValidSoulInviteCode(raw) ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function clearPendingSoulInvite(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PENDING_INVITE_KEY);
  } catch {
    /* ignore storage errors */
  }
}
