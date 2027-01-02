"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Network } from "@capacitor/network";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { RefreshCw, WifiOff } from "lucide-react";
import { normalizePathname } from "@/lib/pathname";
import { triggerHaptic } from "@/lib/haptics";
import { useApp } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { readSessionToken } from "@/lib/session";
import { listenForMorningReminderTap, syncMorningReminder } from "@/lib/morningReminder";
import { api, clearAllApiCaches } from "@/lib/api";
import { flushPendingCompletions } from "@/lib/protocolCompletions";
import { reportClientError } from "@/lib/clientErrorReporter";
import { attemptStaleChunkRecovery } from "@/lib/chunkLoadRecovery";

const CANVAS_LIGHT = "#f7f6f2";
const CANVAS_DARK = "#121513";

/** Root/home routes where Android hardware back minimizes/exits rather than popping history. */
const ROOT_EXIT_PATHS = new Set(["/", "/transits", "/login"]);

async function syncStatusBarWithTheme(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");
  try {
    // Style.Dark renders light icons (for dark backgrounds); Style.Light renders dark icons.
    await StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    });
  } catch {
    /* ignore unsupported platforms */
  }
  if (Capacitor.getPlatform() === "android") {
    try {
      await StatusBar.setOverlaysWebView({ overlay: true });
      await StatusBar.setBackgroundColor({
        color: isDark ? CANVAS_DARK : CANVAS_LIGHT,
      });
    } catch {
      /* ignore unsupported platforms */
    }
  }
}

/**
 * Native Capacitor bridge mounted once in RootLayout.
 * 100% no-op on web (all native calls guarded by Capacitor.isNativePlatform()).
 *
 * Handles:
 * - Edge-to-edge StatusBar color/style matching Baseline's Linen/Basalt theme
 * - Android hardware back button (dismiss open dialog -> history back -> minimize/exit on home)
 * - Native Network offline detection with a branded retry banner
 * - Morning Move reminder: reschedule on open and foreground, and open Today on tap
 */
export function MobileBridge() {
  const router = useRouter();
  const { user, usersError, sessionReady, refreshUsers } = useApp();
  const { locale } = useI18n();
  const [offline, setOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const effectivelySignedIn = Boolean(user) || Boolean(usersError && readSessionToken());
  const sessionReadyRef = useRef(sessionReady);
  const signedInRef = useRef(Boolean(user));
  const effectivelySignedInRef = useRef(effectivelySignedIn);
  const userIdRef = useRef<number | null>(user?.id ?? null);
  const localeRef = useRef(locale);
  sessionReadyRef.current = sessionReady;
  signedInRef.current = Boolean(user);
  effectivelySignedInRef.current = effectivelySignedIn;
  userIdRef.current = user?.id ?? null;
  localeRef.current = locale;

  // Flush queued offline completion ticks on reconnect (web + native) and sign-in.
  useEffect(() => {
    const flushNow = () => {
      const uid = userIdRef.current;
      if (uid == null || !readSessionToken()) return;
      void flushPendingCompletions(uid, (id, payload) =>
        api.putProtocolCompletion(id, payload)
      );
    };
    if (user?.id != null) flushNow();
    window.addEventListener("online", flushNow);
    return () => window.removeEventListener("online", flushNow);
  }, [user?.id]);

  // Anonymous global crash/error listener (web + native).
  useEffect(() => {
    let reloadPending = false;
    const isNative = () => Capacitor.isNativePlatform();
    const tryRecover = (err: unknown): boolean => {
      if (reloadPending) return true;
      if (attemptStaleChunkRecovery(err, { isNative: isNative() })) {
        reloadPending = true;
        return true;
      }
      return false;
    };
    const onError = (event: Event) => {
      const target = event.target;
      if (
        (typeof HTMLScriptElement !== "undefined" && target instanceof HTMLScriptElement && target.src.includes("/_next/static/")) ||
        (typeof HTMLLinkElement !== "undefined" && target instanceof HTMLLinkElement && target.href.includes("/_next/static/"))
      ) {
        const assetUrl =
          target instanceof HTMLScriptElement ? target.src : target.href;
        if (tryRecover(assetUrl)) return;
        if (reloadPending) return;
        reportClientError({
          source: "window_error",
          message: `Failed to load static asset: ${assetUrl}`,
        });
        return;
      }
      const errEvent = event as ErrorEvent;
      if (tryRecover(errEvent.error) || tryRecover(errEvent.message)) {
        return;
      }
      if (reloadPending) return;
      reportClientError({
        source: "window_error",
        message: errEvent.error?.message || errEvent.message || "Window error",
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (tryRecover(reason)) {
        return;
      }
      if (reloadPending) return;
      const msg =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
            ? reason
            : "Unhandled promise rejection";
      reportClientError({
        source: "unhandled_rejection",
        message: msg,
      });
    };
    window.addEventListener("error", onError, { capture: true });
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError, { capture: true });
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  // 1. Status bar theme sync + splash screen dismiss
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void syncStatusBarWithTheme();
    void SplashScreen.hide().catch(() => undefined);

    if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
      return;
    }
    const observer = new MutationObserver(() => {
      void syncStatusBarWithTheme();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  // 2. Android hardware back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let handle: PluginListenerHandle | null = null;

    void App.addListener("backButton", ({ canGoBack }) => {
      // Dismiss any open visible modal/dialog/inspector first via Escape
      const openDialogs = Array.from(
        document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"], dialog[open]')
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
      const openDialog = openDialogs[openDialogs.length - 1];
      if (openDialog) {
        openDialog.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
        );
        return;
      }

      const currentPath = normalizePathname(window.location.pathname);
      const isRootRoute = ROOT_EXIT_PATHS.has(currentPath);

      if (!isRootRoute && (canGoBack || window.history.length > 1)) {
        window.history.back();
        return;
      }

      void App.minimizeApp().catch(() => {
        void App.exitApp().catch(() => undefined);
      });
    }).then((listener) => {
      if (!active) {
        void listener.remove();
      } else {
        handle = listener;
      }
    });

    return () => {
      active = false;
      if (handle) void handle.remove();
    };
  }, []);

  // 3. Offline guard via @capacitor/network
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let handle: PluginListenerHandle | null = null;

    void Network.getStatus()
      .then((status) => {
        if (active) setOffline(!status.connected);
      })
      .catch(() => undefined);

    void Network.addListener("networkStatusChange", (status) => {
      if (!active) return;
      setOffline(!status.connected);
      if (status.connected) {
        window.dispatchEvent(new Event("online"));
      }
    }).then((listener) => {
      if (!active) {
        void listener.remove();
      } else {
        handle = listener;
      }
    });

    return () => {
      active = false;
      if (handle) void handle.remove();
    };
  }, []);

  // Morning Move reminder: reschedule on open and when the app returns to the foreground.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (!sessionReady) return;
    void syncMorningReminder({
      locale,
      signedIn: effectivelySignedIn && Boolean(readSessionToken()),
    });
  }, [sessionReady, effectivelySignedIn, locale]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let stateHandle: PluginListenerHandle | null = null;
    let tapHandle: PluginListenerHandle | null = null;

    const reschedule = () => {
      if (!sessionReadyRef.current) return;
      void syncMorningReminder({
        locale: localeRef.current,
        signedIn: effectivelySignedInRef.current && Boolean(readSessionToken()),
      });
      const uid = userIdRef.current;
      if (uid != null && readSessionToken()) {
        void flushPendingCompletions(uid, (id, payload) =>
          api.putProtocolCompletion(id, payload)
        );
      }
    };

    void App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) reschedule();
    }).then((listener) => {
      if (!active) {
        void listener.remove();
      } else {
        stateHandle = listener;
      }
    });

    void listenForMorningReminderTap(() => {
      router.push("/transits");
    }).then((listener) => {
      if (!listener) return;
      if (!active) {
        void listener.remove();
      } else {
        tapHandle = listener;
      }
    });

    const onVisibility = () => {
      if (document.visibilityState === "visible") reschedule();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      if (stateHandle) void stateHandle.remove();
      if (tapHandle) void tapHandle.remove();
    };
  }, [router]);

  const onRetryConnection = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) return;
    void triggerHaptic("light");
    setRetrying(true);
    try {
      const status = await Network.getStatus();
      setOffline(!status.connected);
      if (status.connected) {
        clearAllApiCaches();
        window.dispatchEvent(new Event("online"));
        window.dispatchEvent(new Event("baseline:reconnect"));
        if (!signedInRef.current && readSessionToken()) {
          await refreshUsers().catch(() => undefined);
        }
        router.refresh();
      }
    } catch {
      /* keep banner visible if still offline */
    } finally {
      setRetrying(false);
    }
  }, [router, refreshUsers]);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="mobile-offline-banner"
      className="safe-area-top safe-area-x sticky top-0 z-40 border-b border-border bg-elevated"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 text-xs text-fg sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <WifiOff className="h-4 w-4 shrink-0 text-energy-ink" aria-hidden />
          <p className="min-w-0 leading-snug text-fg">
            {locale === "nl"
              ? "Je bent offline. Opgeslagen vinkjes blijven op dit apparaat. Maak opnieuw verbinding om te synchroniseren."
              : (locale as string) === "es"
                ? "Sin conexión. Tus avances guardados siguen en este dispositivo. Vuelve a conectarte para sincronizar."
                : "You're offline. Saved protocol ticks stay on this device. Reconnect to sync."}
          </p>
        </div>
        <button
          type="button"
          disabled={retrying}
          onClick={() => void onRetryConnection()}
          data-testid="mobile-offline-retry"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-canvas px-3 py-2 text-xs font-semibold text-growth-ink hover:border-growth disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`}
            aria-hidden
          />
          <span>
            {retrying
              ? locale === "nl"
                ? "Controleren…"
                : (locale as string) === "es"
                  ? "Comprobando…"
                  : "Checking…"
              : locale === "nl"
                ? "Opnieuw"
                : (locale as string) === "es"
                  ? "Reintentar"
                  : "Retry"}
          </span>
        </button>
      </div>
    </div>
  );
}
