/**
 * Pure sanitizer helpers for anonymous client error telemetry.
 * Zero runtime imports so pure Node 22 guards can unit-test it directly.
 */

export type ClientErrorSource =
  | "route_boundary"
  | "global_boundary"
  | "window_error"
  | "unhandled_rejection";

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const BEARER_RE = /bearer\s+[A-Za-z0-9._\-+/=]+/gi;
const QUERY_IN_URL_RE = /(https?:\/\/[^\s?#]+)\?[^\s#]*/gi;

export function sanitizeClientErrorMessage(raw: unknown): string {
  const base =
    typeof raw === "string"
      ? raw
      : raw instanceof Error
        ? raw.message
        : raw == null
          ? ""
          : String(raw);
  const redacted = base
    .replace(EMAIL_RE, "[redacted-email]")
    .replace(BEARER_RE, "Bearer [redacted]")
    .replace(QUERY_IN_URL_RE, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return redacted.slice(0, 160);
}

export function sanitizeErrorRoute(raw: string | null | undefined): string {
  const value = String(raw || "").trim();
  if (!value) return "/";
  let path = value;
  try {
    if (/^https?:\/\//i.test(value)) {
      path = new URL(value).pathname;
    } else {
      path = value.split(/[?#]/, 1)[0] || "/";
    }
  } catch {
    path = value.split(/[?#]/, 1)[0] || "/";
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized.slice(0, 80) || "/";
}

export function shouldIgnoreClientError(message: string): boolean {
  const cleaned = message.trim();
  if (!cleaned) return true;
  const lower = cleaned.toLowerCase();
  if (lower === "script error." || lower === "script error") return true;
  if (lower.includes("resizeobserver loop")) return true;
  if (lower === "aborterror" || lower.includes("the operation was aborted")) return true;
  return false;
}
