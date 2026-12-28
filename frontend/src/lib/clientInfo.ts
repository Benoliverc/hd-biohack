import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

export type ClientPlatformKey =
  | "ios_app"
  | "android_app"
  | "web_mobile"
  | "web_desktop";

export const LIVE_WEB_BUILD = (
  process.env.NEXT_PUBLIC_APP_BUILD || "dev"
).trim();

export const LIVE_WEB_BUILD_DATE = (
  process.env.NEXT_PUBLIC_APP_BUILD_DATE || ""
).trim();

let cachedNativeVersion: string | null = null;
let primePromise: Promise<void> | null = null;

function detectPlatformSync(): ClientPlatformKey | null {
  if (typeof window === "undefined") return null;
  try {
    if (Capacitor.isNativePlatform()) {
      const p = Capacitor.getPlatform();
      if (p === "ios") return "ios_app";
      if (p === "android") return "android_app";
    }
  } catch {
    /* ignore in web/SSR */
  }
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return "web_mobile";
  return "web_desktop";
}

/** Resolve native binary version (e.g. "1.3.2 (6)") once on native Capacitor builds. */
export function primeClientInfo(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (primePromise) return primePromise;
  primePromise = (async () => {
    try {
      if (!Capacitor.isNativePlatform()) return;
      const info = await App.getInfo();
      const ver = (info.version || "").trim();
      const build = (info.build || "").trim();
      if (ver && build) {
        cachedNativeVersion = `${ver} (${build})`;
      } else if (ver) {
        cachedNativeVersion = ver;
      } else if (build) {
        cachedNativeVersion = build;
      }
    } catch {
      /* ignore */
    }
  })();
  return primePromise;
}

/** Lightweight client telemetry headers attached to API calls. */
export function getClientHeaders(): Record<string, string> {
  const platform = detectPlatformSync();
  if (!platform) return {};
  const headers: Record<string, string> = {
    "X-Client-Platform": platform,
  };
  if (platform === "ios_app" || platform === "android_app") {
    if (cachedNativeVersion) {
      headers["X-Client-App-Version"] = cachedNativeVersion;
    }
  } else {
    headers["X-Client-App-Version"] = "Browser";
  }
  if (LIVE_WEB_BUILD) {
    headers["X-Client-Web-Version"] = LIVE_WEB_BUILD;
  }
  return headers;
}
