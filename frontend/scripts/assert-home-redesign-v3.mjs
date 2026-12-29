/**
 * Source-level regression assertions for the Home v3 minimalist destination hub.
 * Ensures Home directs actions into the right tabs with minimalist artwork,
 * stretched-link accessibility, valid Linen/Basalt tokens, and EN/NL parity.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const page = read("src/app/page.tsx");
const cards = read("src/components/home/HomeLiveCards.tsx");
const art = read("src/components/home/HomeCardArtwork.tsx");
const modal = read("src/components/home/HomeAppMapModal.tsx");
const css = read("src/app/home-pro.css");
const hook = read("src/lib/useHomeLive.ts");
const helper = read("src/lib/homeLive.ts");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

// 1. Required testids and i18n contract on page.tsx
for (const id of [
  "home-date",
  "home-chart-chip",
  "home-how-you-decide",
  "home-how-you-decide-line",
  "home-open-chart",
  "home-primary-today",
  "home-how-it-works",
  "home-calculate-chart",
  "home-calculate-chart-skeleton",
  "home-secondary-sky",
  "home-card-today",
  "home-view-protocols",
  "home-card-chart",
  "home-card-soul",
]) {
  assert.match(page + "\n" + cards, new RegExp(`data-testid="${id}"`), `Missing data-testid="${id}"`);
}
assert.match(page, /t\("home\.outcome\.chart\.title"\)/, "Home must keep t('home.outcome.chart.title')");
assert.match(page, /import "\.\/home-pro\.css"/, "home-pro.css must stay imported at page level");
assert.doesNotMatch(
  page + "\n" + cards + "\n" + modal,
  /\b(?:bg-growth|border-growth|text-fg-secondary)\/\d+/,
  "Avoid invalid slash-opacity modifiers on raw CSS-var color tokens",
);

// 2. Home-as-router invariants on HomeLiveCards.tsx
assert.match(cards, /md:grid-cols-2/, "Live Home cards must use 2x2 desktop grid");
assert.doesNotMatch(cards, /<button\b/, "HomeLiveCards must not render inline mutation buttons");
assert.doesNotMatch(cards, /todayDoneToggle|expandChannelsBtn/, "No inline check-off or channel toggle on Home");
assert.match(cards, /home-card-stretch/, "Chart card must use stretched link instead of nested <a>");
assert.match(cards, /href="\/profile#mind-style"/, "Mind Style pill must route to /profile#mind-style");
assert.match(cards, /href="\/profile\?guide=story"/, "Story link must route to /profile?guide=story");
assert.match(cards, /chart\.channels\.slice\(0, 3\)/, "Channels row must cap at 3 pills");
assert.match(cards, /soul\.isPartner/, "Soul card must distinguish Partner and Person");
assert.match(cards, /soulEmpty/, "Soul card must handle empty saved-people state");
assert.match(cards, /formatResetsIn\(/, "Protocols card must show live reset countdown");
assert.match(cards, /useEffect\(/, "Resets countdown must run client-side to prevent hydration mismatch");

// 3. Minimalist artwork invariants
assert.match(art, /useId\(\)/, "HomeCardArtwork must use useId() for unique SVG gradient IDs");
assert.doesNotMatch(art, /\.css['"]/, "HomeCardArtwork must not import CSS");
const smallSvgFont = [...art.matchAll(/fontSize=\{(\d+(?:\.\d+)?)\}|font-size="(\d+(?:\.\d+)?)"/g)]
  .map((m) => Number(m[1] || m[2]))
  .filter((n) => n < 12);
assert.equal(smallSvgFont.length, 0, `SVG text below 12px found: ${smallSvgFont.join(", ")}`);
for (const fn of [
  "HomeTodayHorizonArt",
  "HomeProtocolsCurveArt",
  "HomeBodygraphMini",
  "HomeFourArrowsStrip",
  "HomeSoulOrbsArt",
  "HomeBeginnerEmblem",
  "HomeAppMapArt",
]) {
  assert.match(art, new RegExp(`export function ${fn}\\b`), `Missing ${fn}`);
}

// 4. CSS invariants
assert.doesNotMatch(css, /border-left/, "home-pro.css must not use border-left accent bars");
const smallCssPx = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)]
  .map((m) => Number(m[1]))
  .filter((n) => n < 12);
assert.equal(smallCssPx.length, 0, `CSS font-size below 12px found: ${smallCssPx.join(", ")}`);
assert.match(css, /html\.dark \.home-card-soul\.is-partner/, "Dark mode Partner gradient missing");
assert.match(css, /--home-ms-soft/, "Mind Style indigo token missing");

// 5. Data helper & modal invariants
assert.match(helper, /export function todaySummaryFromResponse\b/, "Missing todaySummaryFromResponse");
assert.match(helper, /variableArrowsFromChart/, "Home chart details must read variableArrowsFromChart");
assert.match(hook, /\bapi\s*\.\s*getMindStyle\(\)/, "useHomeLive must load active Mind Style");
assert.match(modal, /useDialogFocusReturn\(open\)/, "HomeAppMapModal must restore focus on close");

// 6. EN & NL home.* key parity and zero em/en dashes
function homeEntries(src) {
  const map = new Map();
  const re = /^\s*['"](home\.[^'"]+)['"]\s*:\s*(['"])([\s\S]*?)\2\s*,/gm;
  let m;
  while ((m = re.exec(src))) map.set(m[1], m[3]);
  return map;
}
const enHome = homeEntries(en);
const nlHome = homeEntries(nl);
for (const [key, val] of enHome) {
  assert.ok(nlHome.has(key), `NL missing ${key}`);
  assert.doesNotMatch(val, /[—–]/, `EN ${key} contains em/en dash`);
}
for (const [key, val] of nlHome) {
  assert.ok(enHome.has(key), `EN missing ${key}`);
  assert.doesNotMatch(val, /[—–]/, `NL ${key} contains em/en dash`);
}

console.log(`assert-home-redesign-v3 PASS · home keys=${enHome.size} · invariants ok`);
