"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import {
  resetWindowScrollToTop,
  shouldResetScrollOnPrimaryTabChange,
  shouldResetScrollOnRouteChange,
} from "@/lib/primaryTabScroll";
import { normalizePathname } from "@/lib/pathname";

/** Full-bleed on /login, /try, /meet, and /reset-password; gated content elsewhere. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = normalizePathname(usePathname());
  const isFullBleed =
    pathname === "/login" ||
    pathname === "/try" ||
    pathname === "/meet" ||
    pathname === "/reset-password";
  const previousPathnameRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (typeof window === "undefined" || !("scrollRestoration" in history)) return;
    const prev = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = prev;
    };
  }, []);

  // Route change: open at the top unless the URL has a hash to honor.
  useLayoutEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = pathname;
    if (
      !shouldResetScrollOnPrimaryTabChange(
        pathname,
        previousPathname,
        window.location.hash
      ) &&
      !shouldResetScrollOnRouteChange(
        pathname,
        previousPathname,
        window.location.hash
      )
    ) {
      return;
    }
    resetWindowScrollToTop();
  }, [pathname]);

  if (isFullBleed) {
    return (
      <main className="safe-area-top safe-area-bottom min-h-screen">
        <AuthGate>{children}</AuthGate>
      </main>
    );
  }

  return (
    <main className="app-bottom-safe app-main-pad-x mx-auto max-w-6xl pt-8">
      <AuthGate>{children}</AuthGate>
    </main>
  );
}
