export const THEME_STORAGE_KEY = "hd-biohack:theme";

export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

export function isThemePreference(value: string | null | undefined): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function normalizeThemePreference(value: string | null | undefined): ThemePreference {
  if (isThemePreference(value)) return value;
  return DEFAULT_THEME_PREFERENCE;
}

export function isLoginPathname(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const trimmed = pathname !== "/" && pathname.endsWith("/") ? pathname.replace(/\/+$/, "") : pathname;
  return trimmed === "/login";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
  pathname?: string | null
): ResolvedTheme {
  if (isLoginPathname(pathname)) return "light";
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

export function readStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") return DEFAULT_THEME_PREFERENCE;
  try {
    return normalizeThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function writeStoredThemePreference(preference: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* ignore storage errors */
  }
}

export function readSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyResolvedThemeToDocument(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", resolved === "dark");
}

/**
 * Inline beforeInteractive script body to avoid flash of wrong theme before React mounts.
 * Keeps /login on Editorial Paper (Linen).
 */
export const THEME_BOOT_SCRIPT =
  `try{var p=location.pathname.replace(/\\/+$/,"")||"/";if(p==="/login"){document.documentElement.classList.remove("dark")}else{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var d=s==="dark"||(s!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",!!d)}}catch(e){}`;
