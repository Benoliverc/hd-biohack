/**
 * Client session: opaque bearer token + cached user id (localStorage).
 * On native Capacitor platforms, mirrors values to @capacitor/preferences so
 * sessions survive WebView storage eviction and cold restarts.
 */
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

export const SESSION_USER_KEY = "hd-biohack:session-user-id";
export const SESSION_TOKEN_KEY = "hd-biohack:session-token";

/** Host-only presence flag for middleware. Value is always "1", never a token copy. */
export const SESSION_PRESENCE_COOKIE = "baseline_signed_in";
const SESSION_PRESENCE_MAX_AGE_SEC = 400 * 24 * 60 * 60;

let nativeHydrationPromise: Promise<void> | null = null;
let sessionMutationEpoch = 0;
let prefQueue: Promise<void> = Promise.resolve();

function enqueuePreferenceOp(op: () => Promise<void>): Promise<void> {
  const next = prefQueue.then(op, op).catch(() => undefined);
  prefQueue = next;
  return next;
}

function mirrorPreference(key: string, value: string | null) {
  if (!Capacitor.isNativePlatform()) return;
  if (value == null || value === "") {
    void enqueuePreferenceOp(() => Preferences.remove({ key }));
  } else {
    void enqueuePreferenceOp(() => Preferences.set({ key, value }));
  }
}

/**
 * Restore session token / user id from @capacitor/preferences into localStorage
 * on native startup. No-op on web.
 */
export function hydrateNativeSession(): Promise<void> {
  if (!Capacitor.isNativePlatform() || typeof window === "undefined") {
    return Promise.resolve();
  }
  if (!nativeHydrationPromise) {
    const epoch = sessionMutationEpoch;
    nativeHydrationPromise = (async () => {
      try {
        const [{ value: prefToken }, { value: prefUserId }] = await Promise.all([
          Preferences.get({ key: SESSION_TOKEN_KEY }),
          Preferences.get({ key: SESSION_USER_KEY }),
        ]);

        if (epoch !== sessionMutationEpoch) {
          return;
        }

        const localToken = readSessionToken();
        if (!localToken && prefToken) {
          localStorage.setItem(SESSION_TOKEN_KEY, prefToken);
          writePresenceCookie(true);
        } else if (localToken && !prefToken) {
          await enqueuePreferenceOp(async () => {
            if (epoch !== sessionMutationEpoch) return;
            await Preferences.set({ key: SESSION_TOKEN_KEY, value: localToken });
          });
        }

        if (epoch !== sessionMutationEpoch) {
          return;
        }

        const localUserId = readSessionUserId();
        if (localUserId == null && prefUserId) {
          const parsed = Number(prefUserId);
          if (Number.isFinite(parsed)) {
            localStorage.setItem(SESSION_USER_KEY, String(parsed));
          }
        } else if (localUserId != null && !prefUserId) {
          await enqueuePreferenceOp(async () => {
            if (epoch !== sessionMutationEpoch) return;
            await Preferences.set({
              key: SESSION_USER_KEY,
              value: String(localUserId),
            });
          });
        }
      } catch {
        /* ignore native storage errors */
      }
    })();
  }
  return nativeHydrationPromise;
}

function writePresenceCookie(present: boolean) {
  if (typeof document === "undefined") return;
  try {
    const parts = [
      present ? "baseline_signed_in=1" : "baseline_signed_in=",
      "Path=/",
      "SameSite=Lax",
      `Max-Age=${present ? SESSION_PRESENCE_MAX_AGE_SEC : 0}`,
    ];
    if (typeof window !== "undefined" && window.location.protocol === "https:") {
      parts.push("Secure");
    }
    document.cookie = parts.join("; ");
  } catch {
    /* ignore */
  }
}

/** Align the presence cookie with whatever token is already in localStorage. */
export function syncSessionPresenceCookie() {
  writePresenceCookie(Boolean(readSessionToken()));
}

export function readSessionUserId(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function writeSessionUserId(id: number | null) {
  if (typeof window === "undefined") return;
  sessionMutationEpoch += 1;
  try {
    if (id == null) localStorage.removeItem(SESSION_USER_KEY);
    else localStorage.setItem(SESSION_USER_KEY, String(id));
  } catch {
    /* ignore */
  }
  mirrorPreference(SESSION_USER_KEY, id == null ? null : String(id));
}

export function readSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeSessionToken(token: string | null) {
  if (typeof window === "undefined") return;
  sessionMutationEpoch += 1;
  try {
    if (token == null || token === "") {
      localStorage.removeItem(SESSION_TOKEN_KEY);
      writePresenceCookie(false);
    } else {
      localStorage.setItem(SESSION_TOKEN_KEY, token);
      writePresenceCookie(true);
    }
  } catch {
    /* ignore */
  }
  mirrorPreference(SESSION_TOKEN_KEY, token);
}

export function clearSession() {
  sessionMutationEpoch += 1;
  writeSessionUserId(null);
  writeSessionToken(null);
  writePresenceCookie(false);
}
