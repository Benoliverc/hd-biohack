/**
 * Layout-shaped skeletons (brief layout-shaped-skeletons, 28 Nov 2026).
 * Source checks plus renderToStaticMarkup inside the real I18nProvider.
 *
 * I18nProvider applies accountLocale in useEffect, so a static render of the
 * provider alone stays on the default locale. I18nLocaleRoot (same module,
 * synchronous locale, the off-screen tree the app already uses for rasters)
 * sits inside that provider so the en and nl strings are actually in the markup.
 *
 * Run: npx tsx scripts/assert-layout-shaped-skeletons.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

globalThis.React = React;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const {
  ChartAccountSkeleton,
  ChartFormSkeleton,
  ChartSkeleton,
  GenericPageSkeleton,
  HomeSkeleton,
  ProtocolsSkeleton,
  RouteSkeleton,
  SettingsSkeleton,
  SoulSkeleton,
  TodaySkeleton,
} = await import("../src/components/PageSkeleton.tsx");
const { I18nProvider, I18nLocaleRoot, translate } = await import("../src/lib/i18n/index.ts");

function render(node, locale) {
  return renderToStaticMarkup(
    React.createElement(
      I18nProvider,
      { accountLocale: locale },
      React.createElement(I18nLocaleRoot, { locale }, node),
    ),
  );
}

function visibleText(html) {
  const withoutSr = html.replace(/<span class="sr-only">[\s\S]*?<\/span>/g, "");
  return withoutSr
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function assertSkeleton(html, { testId, label }) {
  const rootMatch = html.match(/^<([a-z0-9]+)([^>]*)>/);
  assert.ok(rootMatch, "skeleton has a root element");
  const attrs = rootMatch[2];
  assert.match(attrs, /role="status"/, `${testId} role=status`);
  assert.match(attrs, /aria-busy="true"/, `${testId} aria-busy`);
  assert.match(attrs, /aria-live="polite"/, `${testId} aria-live`);
  assert.match(attrs, new RegExp(`data-testid="${testId}"`), `${testId} testid on root`);
  const sr = html.match(/<span class="sr-only">([^<]*)<\/span>/);
  assert.ok(sr, `${testId} has an sr-only label`);
  assert.equal(sr[1], label, `${testId} sr-only label`);
  assert.equal(visibleText(html), "", `${testId} has no visible text`);
  assert.equal((html.match(/<span class="sr-only">/g) || []).length, 1, `${testId} one sr-only label`);

  const tags = [...html.matchAll(/<([a-z0-9]+)([^>]*)>/g)];
  let blocks = 0;
  for (const tag of tags) {
    const classMatch = tag[2].match(/class="([^"]*)"/);
    if (!classMatch) continue;
    const tokens = classMatch[1].split(/\s+/).filter(Boolean);
    assert.equal(tokens.includes("animate-pulse"), false, `${testId} has no bare animate-pulse`);
    if (tokens.includes("bg-sunken")) {
      assert.ok(
        tokens.includes("motion-safe:animate-pulse"),
        `${testId} sunken block uses motion-safe:animate-pulse`,
      );
      blocks += 1;
    }
  }
  assert.ok(blocks > 0, `${testId} has at least one skeleton block`);
}

// --- 1 + 2. Route picks and rendered a11y, en and nl ---
const routes = [
  ["/", "skeleton-home"],
  ["/transits", "skeleton-today"],
  ["/biohack", "skeleton-protocols"],
  ["/profile", "skeleton-chart"],
  ["/soul", "soul-loading"],
  ["/settings", "skeleton-settings"],
  ["/settings/password", "skeleton-settings"],
  ["/settings/delete-account", "skeleton-settings"],
  ["/something", "skeleton-page"],
];

const standalones = [
  [ChartSkeleton, "skeleton-chart", "chart.people.loadingSavedChart"],
  [ChartFormSkeleton, "skeleton-chart-form", "chart.people.loadingSavedChart"],
  [ChartAccountSkeleton, "skeleton-chart-account", "chart.people.loadingAccount"],
  [SoulSkeleton, "soul-loading", "soul.chrome.loadingCharts"],
  [SettingsSkeleton, "skeleton-settings", "common.loading"],
  [HomeSkeleton, "skeleton-home", "auth.loading"],
  [TodaySkeleton, "skeleton-today", "auth.loading"],
  [ProtocolsSkeleton, "skeleton-protocols", "auth.loading"],
  [GenericPageSkeleton, "skeleton-page", "auth.loading"],
];

for (const locale of ["en", "nl"]) {
  const authLabel = translate(locale, "auth.loading");
  for (const [pathname, testId] of routes) {
    const html = render(
      React.createElement(RouteSkeleton, { pathname, label: authLabel }),
      locale,
    );
    assertSkeleton(html, { testId, label: authLabel });
  }
  for (const [Component, testId, key] of standalones) {
    const html = render(React.createElement(Component, null), locale);
    assertSkeleton(html, { testId, label: translate(locale, key) });
  }
}

// --- 3. Chart page: no visible loading strings, amber banner kept for real errors ---
const profile = read("src/app/profile/page.tsx");
assert.doesNotMatch(profile, /loadingSavedChart|loadingAccount/);
assert.doesNotMatch(profile, /fallback=\{null\}/);
assert.match(profile, /\{user && !formReady && <ChartFormSkeleton \/>\}/);
assert.match(profile, /\{usersLoading && !usersError \? <ChartAccountSkeleton \/> : null\}/);
assert.match(profile, /<Suspense fallback=\{<ChartSkeleton \/>\}>/);
const amber = `          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-energy bg-energy-soft px-4 py-3 text-sm text-energy-ink">
            {usersError && <span>{t("chart.people.accountLoadIssue", { error: usersError })}</span>}
            {!usersLoading && !user && <span>{t("chart.people.noDevUser")}</span>}
            {(usersError || (!usersLoading && !user)) && (
              <button
                type="button"
                className="min-h-10 rounded-lg border border-energy-ink px-3 py-2.5 text-sm hover:bg-energy-soft"
                onClick={() => refreshUsers()}
              >
                {t("chart.people.retryUser")}
              </button>
            )}
          </div>`;
assert.ok(profile.includes(amber), "amber banner text and button stay byte-identical");
assert.ok(
  profile.includes("{(usersError || (!usersLoading && !user)) && ("),
  "amber banner still gates on usersError or !usersLoading && !user",
);

// --- 4. Soul keeps its testid; Settings loading text and the "…" fallback are gone ---
const soul = read("src/app/soul/page.tsx");
assert.match(soul, /<SoulSkeleton data-testid="soul-loading" \/>/);
assert.doesNotMatch(soul, /soul\.chrome\.loadingCharts/);

for (const rel of [
  "src/app/settings/page.tsx",
  "src/app/settings/password/page.tsx",
  "src/app/settings/delete-account/page.tsx",
]) {
  const src = read(rel);
  assert.doesNotMatch(src, /\{t\("common\.loading"\)\}/, `${rel} does not render common.loading`);
  assert.match(src, /<SettingsSkeleton \/>/, `${rel} uses SettingsSkeleton`);
}
const settings = read("src/app/settings/page.tsx");
assert.match(settings, /<Suspense fallback=\{<SettingsSkeleton \/>\}>/);
assert.doesNotMatch(settings, /fallback=\{<p[^>]*>…<\/p>\}/);

// --- 5. AuthGate: redirecting and login-cover branches byte-identical to 6085a38 ---
const gate = read("src/components/AuthGate.tsx");
const redirectingBranch = `  if (!isPublic && (!readSessionUserId() || !readSessionToken()) && !user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-fg-muted">
        {t("auth.redirecting")}
      </div>
    );
  }`;
const loginCoverBranch = `  if (signedInOnLogin || storedSessionHydrating) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-fg-muted">
        {t("auth.loading")}
      </div>
    );
  }`;
assert.equal(gate.split(redirectingBranch).length, 2, "auth.redirecting branch once, byte-identical");
assert.equal(gate.split(loginCoverBranch).length, 2, "login cover branch once, byte-identical");
assert.match(
  gate,
  /if \(!sessionReady && !isPublic\) \{\s*return <RouteSkeleton pathname=\{pathname\} label=\{t\("auth\.loading"\)\} \/>;/,
);
assert.doesNotMatch(
  gate.slice(0, gate.indexOf(redirectingBranch)),
  /min-h-\[40vh\]/,
  "session-pending branch is no longer the centered Loading line",
);

// --- 6. Files this skeleton pass does not edit stay pinned. Message catalogs
// were updated on main (ccdb757). biohack/page.tsx and globals.css are
// re-pinned to the disclosure-pattern bytes on the merged tree.
// en/nl pins moved again for chart.firstRun.writing only.
// Chart How to read re-pins en/nl for Incarnation Cross, Variables, and the Deep dive body.
// biohack/page.tsx re-pinned for protocols stack snappiness.
// Protocols PR 1 re-pins biohack/page.tsx plus en/nl for the Shelf usual-time caption.
// Baseline Settings re-pins en/nl for the settings page copy only.
// Public delete account re-pins en/nl for the public deletion page copy only.
// Settings polish & Appearance re-pins en/nl for Appearance/error copy and layout.tsx for ThemeProvider + theme boot script.
// Sky deep dive bridge ends re-pins en/nl for the two tiles and joins line.
// Mind style re-pins en/nl for the Chart row, sheet, and Settings copy.
// Beta removal re-pins en/nl and login/page.tsx (from abd0d67 + beta key cleanup).
// Compact top bar v2 re-pins biohack/page.tsx. ---
const FROZEN = {
  "src/lib/i18n/messages/en.ts": "dddcd2b125c66486b8bc1b2812391d401c399ee0cf023530cb20d73ba6ea1916",
  "src/lib/i18n/messages/nl.ts": "aacb275921d6980a848449332463bf79cbfdaced045cb4cc4594993a51dd1180",
  "src/lib/i18n/messages/todaySoul.en.ts": "b2c27bc97a1762f595b9fbb48fce43864f90212a35fece88a048bcd90b790544",
  "src/lib/i18n/messages/todaySoul.nl.ts": "172fac490356de63041fb25d371ae44f99508f3a7625ae4af271e08633283249",
  "src/app/page.tsx": "0c7a55d673a1d960b8c8064c7731b0ab4cf2d27108b0b7c1fe40ce048bb52d4f",
  "src/app/biohack/page.tsx": "a2a2a7daa23e09fa822df53f41ccd8d7bf28a08c702246b0c2504fdb07c131bb",
  "src/app/globals.css": "dc5144154859857e5d39d3e704a61d92e0227eabc4085f33f504a8acf2ba0230",
  "src/app/login/page.tsx": "7dc24722620f76d10f8c00f6e14fb2c3a1505d91efa4291de265a6ddb674417d",
  "src/app/layout.tsx": "1c8b71e1d58e4f5bb641b0573c00b39e4f4392119b203959c69db63e0e8b1e56",
};
for (const [rel, digest] of Object.entries(FROZEN)) {
  assert.equal(sha(read(rel)), digest, `${rel} pin`);
}

const skeletonSrc = read("src/components/PageSkeleton.tsx");
assert.match(skeletonSrc, /motion-safe:animate-pulse bg-sunken/);
assert.doesNotMatch(skeletonSrc, /(^|[^:\w-])animate-pulse/);

console.log("PASS assert-layout-shaped-skeletons");
