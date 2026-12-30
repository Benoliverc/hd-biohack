/**
 * Best-effort anonymous client error/crash reporter feeding the /admin console.
 * Never sends user IDs, emails, auth tokens, query strings, or full stack traces.
 */
import { getClientHeaders } from "./clientInfo";
import {
  sanitizeClientErrorMessage,
  sanitizeErrorRoute,
  shouldIgnoreClientError,
  type ClientErrorSource,
} from "./clientErrorSanitize";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "/api/backend").replace(/\/+$/, "");
const DEDUPE_WINDOW_MS = 60_000;
const MAX_EVENTS_PER_SESSION = 10;

const recentKeys = new Map<string, number>();
let sessionCount = 0;

export function reportClientError(input: {
  source: ClientErrorSource;
  message: unknown;
  route?: string | null;
  digest?: string | null;
}): void {
  if (typeof window === "undefined" || typeof fetch !== "function") return;
  try {
    const message = sanitizeClientErrorMessage(input.message);
    if (shouldIgnoreClientError(message)) return;
    if (sessionCount >= MAX_EVENTS_PER_SESSION) return;

    const route = sanitizeErrorRoute(input.route ?? window.location.pathname);
    const dedupeKey = `${input.source}|${route}|${message.slice(0, 60)}`;
    const now = Date.now();
    const prev = recentKeys.get(dedupeKey);
    if (prev != null && now - prev < DEDUPE_WINDOW_MS) return;
    recentKeys.set(dedupeKey, now);
    sessionCount += 1;

    const payload: Record<string, string> = {
      source: input.source,
      message,
      route,
    };
    const digest = String(input.digest || "").trim().slice(0, 64);
    if (digest) payload.digest = digest;

    void fetch(`${API_BASE}/usage/client-error`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getClientHeaders(),
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      /* telemetry must never throw or interrupt UX */
    });
  } catch {
    /* ignore */
  }
}
