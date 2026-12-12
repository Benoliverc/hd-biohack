/**
 * Strip trailing slashes from Next.js usePathname() values (except root "/")
 * so route checks work identically on web builds and trailingSlash mobile exports.
 */
export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "";
  if (pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}
