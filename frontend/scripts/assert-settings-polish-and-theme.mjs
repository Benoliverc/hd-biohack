/**
 * Settings polish (Batch 1) + Appearance dark mode (Batch 2).
 * Unit checks for theme resolution + accountApiMessage + source & contrast ACs.
 * Run: npx tsx scripts/assert-settings-polish-and-theme.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// --- 1. Unit: theme.ts ---
const {
  THEME_STORAGE_KEY,
  THEME_PREFERENCES,
  DEFAULT_THEME_PREFERENCE,
  isThemePreference,
  normalizeThemePreference,
  isLoginPathname,
  resolveTheme,
  THEME_BOOT_SCRIPT,
} = await import("../src/lib/theme.ts");

assert.equal(THEME_STORAGE_KEY, "hd-biohack:theme");
assert.deepEqual([...THEME_PREFERENCES], ["system", "light", "dark"]);
assert.equal(DEFAULT_THEME_PREFERENCE, "system");
assert.equal(isThemePreference("system"), true);
assert.equal(isThemePreference("light"), true);
assert.equal(isThemePreference("dark"), true);
assert.equal(isThemePreference("basalt"), false);
assert.equal(normalizeThemePreference(null), "system");
assert.equal(normalizeThemePreference("bogus"), "system");
assert.equal(normalizeThemePreference("dark"), "dark");

assert.equal(isLoginPathname("/login"), true);
assert.equal(isLoginPathname("/login/"), true);
assert.equal(isLoginPathname("/settings"), false);
assert.equal(isLoginPathname("/"), false);

assert.equal(resolveTheme("system", false, "/settings"), "light");
assert.equal(resolveTheme("system", true, "/settings"), "dark");
assert.equal(resolveTheme("light", true, "/settings"), "light");
assert.equal(resolveTheme("dark", false, "/settings"), "dark");
// /login stays Editorial Paper (Linen) regardless of stored preference or OS dark mode.
assert.equal(resolveTheme("dark", true, "/login"), "light");
assert.equal(resolveTheme("system", true, "/login/"), "light");

// Boot script must be valid JS and reference the storage key + /login guard.
new Function(THEME_BOOT_SCRIPT);
assert.ok(THEME_BOOT_SCRIPT.includes(THEME_STORAGE_KEY));
assert.ok(THEME_BOOT_SCRIPT.includes('"/login"'));

// --- 2. Unit: accountApiMessage.ts ---
const { accountApiMessage } = await import("../src/app/settings/accountApiMessage.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");
const tEn = (k) => translate("en", k);
const tNl = (k) => translate("nl", k);

assert.equal(accountApiMessage("Rate limit exceeded", tEn, 429), tEn("settings.rateLimited"));
assert.equal(accountApiMessage("Too many requests", tNl), tNl("settings.rateLimited"));
assert.equal(
  accountApiMessage("Can't reach the API at https://example.com", tEn),
  tEn("settings.networkError"),
);
assert.equal(accountApiMessage("Failed to fetch", tNl), tNl("settings.networkError"));
assert.equal(
  accountApiMessage("Choose a different password.", tEn, 400),
  tEn("settings.chooseDifferentPassword"),
);
assert.equal(
  accountApiMessage("Type your account email to confirm.", tEn, 400),
  tEn("settings.deleteConfirmMismatch"),
);
assert.equal(
  accountApiMessage("Password must be at least 8 characters", tEn, 400),
  tEn("login.passwordTooShort"),
);
assert.equal(
  accountApiMessage("Email or password didn't work", tEn, 401),
  tEn("login.genericAuthError"),
);
assert.equal(accountApiMessage("Unexpected server error", tEn, 500), tEn("common.errorGeneric"));

// --- 3. Source: Settings page polish + Appearance card + AA labels ---
const settings = read("src/app/settings/page.tsx");
const passwordPage = read("src/app/settings/password/page.tsx");
const deletePage = read("src/app/settings/delete-account/page.tsx");
const layout = read("src/app/layout.tsx");
const skeleton = read("src/components/PageSkeleton.tsx");

// No em/en dash in touched files.
for (const [name, src] of [
  ["settings/page.tsx", settings],
  ["settings/password/page.tsx", passwordPage],
  ["settings/delete-account/page.tsx", deletePage],
  ["theme.ts", read("src/lib/theme.ts")],
  ["ThemeProvider.tsx", read("src/components/ThemeProvider.tsx")],
]) {
  assert.equal(src.includes("\u2014"), false, `${name} must not contain em dash`);
  assert.equal(src.includes("\u2013"), false, `${name} must not contain en dash`);
}

// Labels on bg-elevated cards must not use text-fg-secondary (fails WCAG AA in Basalt).
assert.doesNotMatch(
  settings,
  /<label[^>]*text-fg-secondary/,
  "Settings labels inside elevated cards must not use text-fg-secondary",
);
assert.match(settings, /<label[^>]*text-fg[^>]*htmlFor="first-name"/);
assert.match(settings, /<label[^>]*text-fg[^>]*htmlFor="lang-select"/);

// Your name is a <form> with dirty-state guard.
const nameStart = settings.indexOf('data-testid="settings-first-name"');
const nameSection = settings.slice(nameStart, settings.indexOf("</section>", nameStart));
assert.match(nameSection, /<form[^>]*onSubmit=\{onFirstNameSubmit\}/);
assert.match(nameSection, /type="submit"/);
assert.match(nameSection, /disabled=\{savingName \|\| !isNameDirty\}/);

// Dutch toast awaits ensureLocaleCatalog in parallel with PATCH.
assert.match(settings, /ensureLocaleCatalog\(next\)/);

// Appearance card sits between Language and Timezone with accessible 3-way controls.
const langIdx = settings.indexOf('data-testid="settings-language"');
const appIdx = settings.indexOf('data-testid="settings-appearance"');
const tzIdx = settings.indexOf('data-testid="settings-timezone"');
assert.ok(langIdx >= 0 && appIdx > langIdx && tzIdx > appIdx, "Appearance sits between Language and Timezone");
assert.match(settings, /data-testid="settings-appearance-group"/);
assert.match(settings, /data-testid=\{`settings-theme-\$\{mode\}`\}/);
assert.match(settings, /aria-pressed=\{active\}/);

// Native morning reminder listens to appStateChange and catches toggle errors.
assert.match(settings, /App\.addListener\("appStateChange"/);
assert.match(settings, /motion-safe:transition-transform/);
assert.match(settings, /onMorningReminderToggle[\s\S]{0,600}catch\s*\{/);

// Account card has a clean divider between rows using valid CSS var border token (no invalid /opacity modifier).
const accountStart = settings.indexOf('data-testid="settings-account"');
const accountSection = settings.slice(accountStart, settings.indexOf("</section>", accountStart));
assert.match(accountSection, /divide-y divide-border(?![/])/);
assert.match(accountSection, /data-testid="settings-plan"/);
assert.match(accountSection, /data-testid="settings-sign-out"/);
assert.doesNotMatch(settings, /nav-how-to-read|How to read/, "How to read is not added to Settings");
for (const [name, src] of [
  ["settings/page.tsx", settings],
  ["settings/password/page.tsx", passwordPage],
  ["settings/delete-account/page.tsx", deletePage],
]) {
  assert.doesNotMatch(
    src,
    /(?:divide-border|border-growth|border-danger|bg-sunken|bg-elevated)\/\d+/,
    `${name} must not use Tailwind /opacity modifiers on raw CSS-variable colors`,
  );
}

// Password subpage: client-side empty current + same-password check + focus refs + no unused feedback state.
assert.match(passwordPage, /if \(!currentPassword\)/);
assert.match(passwordPage, /if \(newPassword === currentPassword\)/);
assert.match(passwordPage, /currentRef\.current\?\.focus\(\)/);
assert.match(passwordPage, /newRef\.current\?\.focus\(\)/);
assert.match(passwordPage, /confirmRef\.current\?\.focus\(\)/);
assert.doesNotMatch(passwordPage, /setFeedback/);

// Delete subpage: body scroll lock while confirmOpen + focus refs + no unused feedback state.
assert.match(deletePage, /document\.body\.style\.overflow = "hidden"/);
assert.match(deletePage, /emailRef\.current\?\.focus\(\)/);
assert.match(deletePage, /passwordRef\.current\?\.focus\(\)/);
assert.doesNotMatch(deletePage, /setFeedback/);

// Layout mounts ThemeProvider, theme boot script, and suppressHydrationWarning.
assert.match(layout, /<html lang="en" suppressHydrationWarning>/);
assert.match(layout, /id="baseline-theme-boot"/);
assert.match(layout, /<ThemeProvider>/);

// SettingsSkeleton matches elevated card structure.
const skelStart = skeleton.indexOf("export function SettingsSkeleton");
const skelEnd = skeleton.indexOf("export function GenericPageSkeleton");
const skelChunk = skeleton.slice(skelStart, skelEnd);
assert.ok(
  (skelChunk.match(/rounded-2xl border border-border bg-elevated/g) || []).length >= 3,
  "SettingsSkeleton renders card-shaped elevated blocks",
);

// --- 4. Contrast math for new surfaces in Linen & Basalt ---
function hexToRgb(hex) {
  const h = hex.replace("#", "").trim();
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function ch(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function grabTokens(css, marker) {
  const i = css.indexOf(marker);
  const block = css.slice(i, css.indexOf("}", i));
  const get = (name) => block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))[1];
  return {
    fg: get("fg"),
    sunken: get("sunken"),
    elevated: get("elevated"),
    growth: get("growth"),
    growthInk: get("growth-ink"),
    growthSoft: get("growth-soft"),
    danger: get("danger"),
  };
}
const css = read("src/app/globals.css");
for (const [name, marker] of [
  ["Linen", ":root {"],
  ["Basalt", "html.dark,"],
]) {
  const t = grabTokens(css, marker);
  assert.ok(ratio(t.growthInk, t.growthSoft) >= 4.5, `${name} feedback growth-ink on growth-soft AA`);
  assert.ok(ratio(t.fg, t.sunken) >= 4.5, `${name} inactive theme button fg on sunken AA`);
  assert.ok(ratio("#ffffff", t.growth) >= 4.5, `${name} active theme button white on growth AA`);
  assert.ok(ratio(t.danger, t.elevated) >= 4.5, `${name} error danger on elevated AA`);
}

console.log("PASS assert-settings-polish-and-theme");
