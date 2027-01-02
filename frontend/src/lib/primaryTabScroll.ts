import { normalizePathname } from "@/lib/pathname";

/** Primary app tabs: Today, Protocols, Chart, Soul. */
export const PRIMARY_TAB_PATHS = ["/transits", "/biohack", "/profile", "/soul"] as const;

export type PrimaryTabPath = (typeof PRIMARY_TAB_PATHS)[number];

export function isPrimaryTabPath(
  pathname: string | null | undefined
): pathname is PrimaryTabPath {
  return (PRIMARY_TAB_PATHS as readonly string[]).includes(
    normalizePathname(pathname)
  );
}

/**
 * Reset window scroll when arriving at a primary tab, unless the URL has a
 * hash (in-page deep links, /profile?new=person#people-form, /biohack#stack).
 * Open Chart ?person=<id> has no hash and should open at the top.
 */
export function shouldResetScrollOnPrimaryTabChange(
  pathname: string,
  previousPathname: string | null,
  hash: string
): boolean {
  const normalized = normalizePathname(pathname);
  const normalizedPrev =
    previousPathname == null ? null : normalizePathname(previousPathname);
  if (!isPrimaryTabPath(normalized)) return false;
  if (normalizedPrev === normalized) return false;
  if (hash.replace(/^#/, "").length > 0) return false;
  return true;
}

export const NAV_RESET_EVENT = "baseline:nav-reset";

export function dispatchNavReset(path: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ path: string }>(NAV_RESET_EVENT, {
      detail: { path: normalizePathname(path) },
    })
  );
}

/**
 * Reset window scroll when moving to a different route (including /, /settings,
 * /admin, /privacy, etc.) unless the destination URL carries a hash to honor.
 */
export function shouldResetScrollOnRouteChange(
  pathname: string,
  previousPathname: string | null,
  hash: string
): boolean {
  if (previousPathname == null) return false;
  const normalized = normalizePathname(pathname);
  const normalizedPrev = normalizePathname(previousPathname);
  if (normalizedPrev === normalized) return false;
  if (hash.replace(/^#/, "").length > 0) return false;
  return true;
}

export function resetWindowScrollToTop(): void {
  if (typeof window === "undefined") return;
  window.scrollTo(0, 0);
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => {
      if (!window.location.hash.replace(/^#/, "") && window.scrollY > 0) {
        window.scrollTo(0, 0);
      }
    });
  }
}

/**
 * After switching in-page section tabs, wait one frame for collapsed content
 * above the tab bar to shrink, then bring the tab bar cleanly below sticky
 * chrome only when it had scrolled past the top.
 */
export function scheduleTabAreaScrollToTop(
  anchorEl: HTMLElement | null,
  stickyOffsetCssVars: readonly string[]
): void {
  if (typeof window === "undefined") return;
  const run = () => {
    if (!anchorEl) {
      if (window.scrollY > 0) {
        window.scrollTo(0, 0);
      }
      return;
    }
    const rootStyle = window.getComputedStyle(document.documentElement);
    let stickyOffset = 0;
    for (const varName of stickyOffsetCssVars) {
      const parsed = parseFloat(rootStyle.getPropertyValue(varName));
      if (Number.isFinite(parsed) && parsed > 0) {
        stickyOffset += parsed;
      }
    }
    const rect = anchorEl.getBoundingClientRect();
    if (rect.top < stickyOffset - 2) {
      const targetTop = Math.max(
        0,
        Math.round(window.scrollY + rect.top - stickyOffset)
      );
      window.scrollTo({ top: targetTop, behavior: "auto" });
    }
  };
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(run);
  } else {
    run();
  }
}
