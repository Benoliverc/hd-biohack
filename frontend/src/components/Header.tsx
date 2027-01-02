"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Settings, Shield } from "lucide-react";
import { NavChartIcon, NavProtocolsIcon, NavSoulIcon, NavTodayIcon } from "@/components/NavIcons";
import { useApp } from "@/lib/store";
import { readSessionToken } from "@/lib/session";
import { isAdminUser } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";
import { useLiteracyHowToReadOptional } from "@/components/LiteracyHowToReadContext";
import { normalizePathname } from "@/lib/pathname";
import { triggerHaptic } from "@/lib/haptics";
import { dispatchNavReset, resetWindowScrollToTop } from "@/lib/primaryTabScroll";
import { SOUL_PENDING_COUNT_EVENT } from "@/lib/soulPendingEvents";
import "@/components/soul/soul-pending.css";

const nav = [
  { href: "/transits", labelKey: "nav.today" as const, icon: NavTodayIcon, testId: "nav-today" },
  { href: "/biohack", labelKey: "nav.protocols" as const, icon: NavProtocolsIcon, testId: "nav-protocols" },
  { href: "/profile", labelKey: "nav.chart" as const, icon: NavChartIcon, testId: "nav-chart" },
  { href: "/soul", labelKey: "nav.soul" as const, icon: NavSoulIcon, testId: "nav-soul" },
];

const showDevControls =
  process.env.NODE_ENV === "development" ||
  process.env.NEXT_PUBLIC_SHOW_DEV_CONTROLS === "true";

function DevChrome() {
  const {
    users,
    user,
    setUserId,
    enforcePaywall,
    setEnforcePaywall,
    previewAsFree,
    setPreviewAsFree,
  } = useApp();

  return (
    <div className="flex flex-col gap-2 text-xs text-fg-secondary">
      <label className="flex min-h-10 items-center gap-2">
        <span className="shrink-0 text-fg-muted">Dev user</span>
        <select
          className="min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-elevated px-2 py-2 text-fg"
          value={user?.id ?? ""}
          onChange={(e) => setUserId(Number(e.target.value))}
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.display_name} ({u.subscription_tier})
            </option>
          ))}
        </select>
      </label>

      <label className="flex min-h-10 items-center gap-1.5">
        <input
          type="checkbox"
          checked={enforcePaywall}
          onChange={(e) => setEnforcePaywall(e.target.checked)}
        />
        Enforce paywall (legacy flag)
      </label>
      <p className="type-caption leading-snug text-fg-secondary">
        UI Free/Pro gating follows subscription_tier even when this is off.
      </p>
      <label className="flex min-h-10 items-center gap-1.5">
        <input
          type="checkbox"
          checked={previewAsFree}
          onChange={(e) => setPreviewAsFree(e.target.checked)}
        />
        Preview as Free
      </label>
    </div>
  );
}

export function Header() {
  const pathname = normalizePathname(usePathname());
  const router = useRouter();
  const { user, previewAsFree, signOut } = useApp();
  const { t } = useI18n();
  const headerRef = useRef<HTMLElement>(null);
  const scrollSentinelRef = useRef<HTMLDivElement>(null);
  const lastHeaderHeightRef = useRef<number>(-1);
  const [scrolled, setScrolled] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [soulPendingCount, setSoulPendingCount] = useState(0);
  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!user) {
      setSoulPendingCount(0);
      return;
    }
    const onCount = (ev: Event) => {
      const count = (ev as CustomEvent<{ count?: unknown }>).detail?.count;
      setSoulPendingCount(typeof count === "number" && count > 0 ? Math.floor(count) : 0);
    };
    window.addEventListener(SOUL_PENDING_COUNT_EVENT, onCount);
    return () => {
      window.removeEventListener(SOUL_PENDING_COUNT_EVENT, onCount);
    };
  }, [user]);
  const howToRead = useLiteracyHowToReadOptional();
  const protocolsHowToUse = pathname === "/biohack";
  const literacyRoute =
    pathname === "/profile" ||
    pathname === "/soul" ||
    pathname === "/transits" ||
    protocolsHowToUse;
  const showHowToRead = Boolean(literacyRoute && howToRead?.available);
  const howToReadLabel = t("nav.howToRead");
  const howToReadControl = showHowToRead ? (
    <button
      type="button"
      data-testid="nav-how-to-read"
      aria-label={user ? howToReadLabel : undefined}
      onClick={(e) => howToRead?.open({ returnFocus: e.currentTarget })}
      className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg bg-transparent px-2 py-2 text-xs font-medium text-fg hover:bg-sunken hover:text-growth-ink sm:text-sm${
        user ? " min-w-11 sm:min-w-0" : ""
      }`}
    >
      {user ? (
        <>
          <span className="sm:hidden" aria-hidden>
            ?
          </span>
          <span className="hidden sm:inline">{howToReadLabel}</span>
        </>
      ) : (
        howToReadLabel
      )}
    </button>
  ) : null;

  // Badge follows effective entitlement and Preview as Free.
  const tierIsPro =
    !previewAsFree &&
    Boolean(
      user?.biohacking_unlocked === true ||
        user?.biohacking_enabled ||
        user?.subscription_tier === "biohacker_pro"
    );
  const tierBadge = tierIsPro ? t("tier.pro") : t("tier.free");
  const sessionPending = Boolean(
    hydrated &&
      !user &&
      (readSessionToken() ||
        (typeof document !== "undefined" &&
          document.documentElement.getAttribute("data-baseline-session-pending") === "1"))
  );

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const publish = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h === lastHeaderHeightRef.current) return;
      lastHeaderHeightRef.current = h;
      document.documentElement.style.setProperty("--app-header-h", `${h}px`);
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, [pathname, user?.id, tierBadge]);

  useEffect(() => {
    const sentinel = scrollSentinelRef.current;
    if (!sentinel) {
      setScrolled(false);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      let frame = 0;
      const readScroll = () => {
        frame = 0;
        const y = window.scrollY;
        setScrolled((prev) => {
          if (!prev && y > 8) return true;
          if (prev && y < 4) return false;
          return prev;
        });
      };
      const onScroll = () => {
        if (frame) return;
        frame = window.requestAnimationFrame(readScroll);
      };
      readScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", onScroll);
        if (frame) window.cancelAnimationFrame(frame);
      };
    }

    const observer = new IntersectionObserver(([entry]) => {
      setScrolled(!entry.isIntersecting);
    });
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [pathname]);

  if (
    pathname === "/login" ||
    pathname === "/reset-password" ||
    pathname === "/try" ||
    pathname === "/meet"
  ) {
    return null;
  }

  return (
    <>
      <div
        ref={scrollSentinelRef}
        aria-hidden="true"
        data-testid="header-scroll-sentinel"
        className="pointer-events-none h-px w-full"
        style={{ marginBottom: "-1px" }}
      />
      <header
        ref={headerRef}
        className="app-header sticky top-0 z-40 overflow-x-clip"
        data-scrolled={scrolled ? "true" : undefined}
      >
        <div className="app-header-pad-x mx-auto max-w-6xl py-2">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              title={t("nav.home")}
              aria-label={t("nav.home")}
              aria-current={pathname === "/" ? "page" : undefined}
              data-testid="nav-wordmark"
              onClick={() => {
                if (pathname === "/") {
                  dispatchNavReset("/");
                  resetWindowScrollToTop();
                }
              }}
              className="inline-flex min-h-11 min-w-0 shrink items-center truncate text-base font-semibold tracking-tight text-growth-ink sm:text-lg"
            >
              {t("brand.name")}
            </Link>
            <div className="flex shrink-0 items-center gap-1 text-xs text-fg-secondary">
              {showDevControls && (
                <details className="relative">
                  <summary
                    className="flex min-h-11 cursor-pointer list-none items-center rounded-lg bg-transparent px-2.5 text-fg-secondary hover:text-fg [&::-webkit-details-marker]:hidden"
                  >
                    Dev
                  </summary>
                  <div className="absolute right-0 top-full z-50 mt-1 w-[min(18rem,calc(100vw-2rem))] rounded-lg border border-border bg-elevated p-3 shadow-soft">
                    <DevChrome />
                  </div>
                </details>
              )}
              {user ? (
                <>
                  <span className="hidden max-w-[7rem] truncate text-fg-secondary sm:inline" title={user.display_name}>
                    {user.display_name}
                  </span>
                  {howToReadControl}
                  {isAdminUser(user) && (
                    <Link
                      href="/admin"
                      data-testid="nav-admin"
                      title={t("nav.admin")}
                      className={`inline-flex min-h-11 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 ${
                        pathname === "/admin"
                          ? "bg-growth-soft text-growth-ink"
                          : "bg-transparent text-fg-secondary hover:text-fg"
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5" aria-hidden />
                      <span>{t("nav.admin")}</span>
                    </Link>
                  )}
                  <Link
                    href="/settings"
                    data-testid="nav-settings"
                    title={t("nav.settings")}
                    aria-label={t("nav.settings")}
                    className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 ${
                      pathname === "/settings" || pathname.startsWith("/settings/")
                        ? "bg-growth-soft text-growth-ink"
                        : "bg-transparent text-fg-secondary hover:text-fg"
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5" aria-hidden />
                    <span className="hidden sm:inline">{t("nav.settings")}</span>
                  </Link>
                  <button
                    type="button"
                    data-testid="sign-out"
                    className="hidden min-h-11 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-transparent px-2 py-2 text-fg-secondary hover:text-fg sm:inline-flex"
                    onClick={() => {
                      signOut();
                      router.replace("/login");
                    }}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden />
                    <span>{t("nav.signOut")}</span>
                  </button>
                </>
              ) : sessionPending ? (
                <>
                  {howToReadControl}
                  <span
                    className="inline-flex min-h-11 min-w-11 items-center px-2.5"
                    data-testid="header-session-pending"
                    aria-hidden
                  />
                </>
              ) : (
                <>
                  {howToReadControl}
                  <Link
                    href="/login"
                    data-testid="header-sign-in"
                    className="inline-flex min-h-11 items-center rounded-lg bg-transparent px-2.5 py-2.5 text-fg-secondary hover:text-fg sm:px-3"
                  >
                    {t("nav.signIn")}
                  </Link>
                </>
              )}
              {user && (
                <span className="hidden min-h-11 items-center sm:inline-flex">
                  <span
                    data-testid="tier-badge"
                    className={`rounded-full px-2 py-1 ${
                      tierIsPro
                        ? "bg-growth-soft text-growth-ink"
                        : "bg-energy-soft text-energy-ink"
                    }`}
                  >
                    {tierBadge}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* How to read stays in the account row, so this nav is only the four tabs. */}
          <nav className="app-header-capsule min-w-0" aria-label={t("nav.primary")}>
            <div className="flex min-w-0 w-full flex-nowrap gap-1 overflow-x-auto snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-auto">
            {nav.map(({ href, labelKey, icon: Icon, testId }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  scroll={false}
                  data-testid={testId}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    void triggerHaptic("light");
                    if (active) {
                      if (typeof window !== "undefined" && window.location.hash) {
                        window.history.replaceState(
                          null,
                          "",
                          `${window.location.pathname}${window.location.search}`,
                        );
                      }
                      dispatchNavReset(href);
                      resetWindowScrollToTop();
                    }
                  }}
                  className={`inline-flex min-h-11 shrink-0 snap-start items-center justify-center gap-1 app-header-tab px-1 py-2 text-xs max-sm:grow sm:gap-1.5 sm:px-3 sm:text-sm ${
                    active
                      ? "app-header-tab-active font-medium text-growth-ink"
                      : "hover:bg-sunken hover:text-fg"
                  }`}
                >
                  <span className="relative inline-flex shrink-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    {href === "/soul" && soulPendingCount > 0 ? (
                      <span
                        data-testid="nav-soul-pending-dot"
                        aria-label={t("soulLink.pendingBadge", { count: soulPendingCount })}
                        className="soul-pending-nav-dot"
                      />
                    ) : null}
                  </span>
                  <span className="whitespace-nowrap">{t(labelKey)}</span>
                </Link>
              );
            })}
            </div>
          </nav>
        </div>
      </header>
    </>
  );
}
