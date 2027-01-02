"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { clearSession, readSessionToken, readSessionUserId } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { RouteSkeleton } from "@/components/PageSkeleton";
import { displaySerif } from "@/lib/fonts/displaySerif";
import { normalizePathname } from "@/lib/pathname";
import { clearPendingSoulInvite, readPendingSoulInvite } from "@/lib/soulInvitePending";

const PUBLIC_PATHS = new Set(["/login", "/reset-password", "/privacy", "/delete-account"]);
const TRY_CHART_PATH = "/try";
const MEET_PATH = "/meet";

/**
 * Soft client gate: no session -> /login.
 * /login is always allowed. Waits for sessionReady so we don't bounce while hydrating.
 * A signed-in visit to /login goes to /profile until a You natal is confirmed, then Today.
 * After sessionReady with no user (e.g. /auth/me 401), /login shows the public form.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = normalizePathname(usePathname());
  const router = useRouter();
  const { sessionReady, user, usersError, natalChart, natalBindingLoading, refreshUsers, signOut } = useApp();
  const { t, locale } = useI18n();
  const [hydrated, setHydrated] = useState(false);
  const [retryingSession, setRetryingSession] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  const isPublic = PUBLIC_PATHS.has(pathname) || pathname === TRY_CHART_PATH || pathname === MEET_PATH;
  const signedInOnLogin = Boolean(
    sessionReady && user && pathname === "/login" && readSessionUserId() && readSessionToken()
  );
  // Cover the form only while hydrating a stored token; once sessionReady && !user, show Sign in.
  const storedSessionHydrating =
    hydrated && pathname === "/login" && Boolean(readSessionToken()) && !sessionReady;

  useLayoutEffect(() => {
    if (typeof document === "undefined") return;
    if (user || sessionReady) {
      document.documentElement.removeAttribute("data-baseline-session-pending");
    }
  }, [pathname, user, sessionReady]);

  useEffect(() => {
    if (!sessionReady) return;
    const sessionId = readSessionUserId();
    const token = readSessionToken();
    if ((!sessionId || !token) && !isPublic) {
      router.replace("/login");
      return;
    }
    // Already signed in visiting /login -> Chart if no You natal, Today if there is one.
    // Wait until the You-chart bind is known so returners do not flash Chart, and
    // first-run accounts never flash Today or Home. Password-reset stays reachable.
    if (sessionId && user && pathname === "/login") {
      if (natalBindingLoading) return;
      const pendingInvite = readPendingSoulInvite();
      if (pendingInvite) {
        clearPendingSoulInvite();
        router.replace(`/meet?c=${encodeURIComponent(pendingInvite)}`);
        return;
      }
      router.replace(natalChart ? "/transits" : "/profile");
    }
  }, [sessionReady, user, pathname, isPublic, router, natalChart, natalBindingLoading]);

  // Dead leftover token after a resolved 401 / sign-out: drop it so /login shows the form.
  // Never wipe a valid stored token on transient offline / 5xx errors.
  useEffect(() => {
    if (!sessionReady || user || usersError) return;
    if (pathname !== "/login") return;
    if (readSessionToken() || readSessionUserId() != null) {
      clearSession();
    }
  }, [sessionReady, user, usersError, pathname]);

  // Avoid flashing protected UI before we know session state
  if (!sessionReady && !isPublic) {
    return <RouteSkeleton pathname={pathname} label={t("auth.loading")} />;
  }

  // Degraded session: token exists but /auth/me failed due to network/5xx/timeout.
  // Never render protected children without a loaded User (avoids Free paywall flash & hangs).
  if (!isPublic && sessionReady && !user && usersError && readSessionToken()) {
    return (
      <div
        className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 text-center"
        data-testid="auth-degraded-recovery"
      >
        <div className="w-full rounded-2xl border border-border bg-elevated p-6 shadow-soft">
          <h1 className="text-lg font-semibold text-fg">
            {locale === "nl"
              ? "We kunnen Baseline even niet bereiken"
              : (locale as string) === "es"
                ? "No pudimos conectar con Baseline ahora mismo"
                : "We couldn't reach Baseline right now"}
          </h1>
          <p className="mt-2 text-sm text-fg-secondary">{usersError}</p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              disabled={retryingSession}
              onClick={async () => {
                setRetryingSession(true);
                try {
                  await refreshUsers();
                } finally {
                  setRetryingSession(false);
                }
              }}
              data-testid="auth-retry-button"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-5 py-2.5 text-sm font-semibold text-fg-inverse hover:bg-growth-deep disabled:opacity-60"
            >
              {retryingSession
                ? locale === "nl"
                  ? "Bezig…"
                  : (locale as string) === "es"
                    ? "Reintentando…"
                    : "Retrying…"
                : locale === "nl"
                  ? "Opnieuw proberen"
                  : (locale as string) === "es"
                    ? "Reintentar"
                    : "Retry"}
            </button>
            <button
              type="button"
              onClick={() => {
                signOut();
                router.replace("/login");
              }}
              data-testid="auth-signout-button"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-canvas px-5 py-2.5 text-sm font-medium text-fg hover:bg-sunken"
            >
              {locale === "nl"
                ? "Uitloggen"
                : (locale as string) === "es"
                  ? "Cerrar sesión"
                  : "Sign out"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isPublic && (!readSessionUserId() || !readSessionToken()) && !user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-fg-muted">
        {t("auth.redirecting")}
      </div>
    );
  }

  if (signedInOnLogin || storedSessionHydrating) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-fg-muted">
        {t("auth.loading")}
      </div>
    );
  }

  if (pathname === MEET_PATH) {
    return <div className={`${displaySerif.variable} display-serif-scope contents`}>{children}</div>;
  }
  if (isPublic && pathname !== TRY_CHART_PATH) return <>{children}</>;
  return <div className={`${displaySerif.variable} display-serif-scope contents`}>{children}</div>;
}
