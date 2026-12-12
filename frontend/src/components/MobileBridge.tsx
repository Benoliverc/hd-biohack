"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Network } from "@capacitor/network";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { RefreshCw, WifiOff } from "lucide-react";
import { normalizePathname } from "@/lib/pathname";
import { triggerHaptic } from "@/lib/haptics";

const CANVAS_LIGHT = "#f7f6f2";
const CANVAS_DARK = "#121513";

/** Root/home routes where Android hardware back minimizes/exits rather than popping history. */
const ROOT_EXIT_PATHS = new Set(["/", "/transits", "/login"]);

async function syncStatusBarWithTheme(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const isDark =
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setBackgroundColor({
      color: isDark ? CANVAS_DARK : CANVAS_LIGHT,
    });
    // Style.Dark renders light icons (for dark backgrounds); Style.Light renders dark icons.
    await StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    });
  } catch {
    /* ignore unsupported platforms */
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
 */
export function MobileBridge() {
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);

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
      // Dismiss any open modal/dialog/inspector first via Escape
      const openDialog = document.querySelector<HTMLElement>(
        '[role="dialog"][aria-modal="true"], dialog[open]'
      );
      if (openDialog) {
        window.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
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

  const onRetryConnection = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) return;
    void triggerHaptic("light");
    setRetrying(true);
    try {
      const status = await Network.getStatus();
      setOffline(!status.connected);
      if (status.connected) {
        window.dispatchEvent(new Event("online"));
        router.refresh();
      }
    } catch {
      /* keep banner visible if still offline */
    } finally {
      setRetrying(false);
    }
  }, [router]);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="mobile-offline-banner"
      className="safe-area-top safe-area-x sticky top-0 z-50 border-b border-border bg-elevated/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 text-xs text-fg sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <WifiOff className="h-4 w-4 shrink-0 text-energy-ink" aria-hidden />
          <p className="min-w-0 leading-snug text-fg">
            You&apos;re offline. Saved protocol ticks stay on this device — reconnect to sync.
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
          <span>{retrying ? "Checking…" : "Retry"}</span>
        </button>
      </div>
    </div>
  );
}
