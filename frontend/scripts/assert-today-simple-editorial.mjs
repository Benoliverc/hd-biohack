/**
 * Today Simple Editorial upgrade assertions:
 * - display-serif Move headline, explicit Mark done / Done pill, Strategy hint
 * - zero date strip, zero Energy/Space meters on default Move card
 * - flat Today | Sky | Ahead tabs (role="group" + aria-pressed)
 * - /profile?layer=sky link on Today and hydration-safe ?layer=sky handling in Chart
 * - collapsed Planetary positions by default
 * - zero Tailwind /opacity modifiers on CSS-variable tokens in Today files
 * - EN/NL key parity, zero em/en dashes, informal Dutch only
 *
 * Run: npx tsx scripts/assert-today-simple-editorial.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { messages as en } from "../src/lib/i18n/messages/en.ts";
import { messages as nl } from "../src/lib/i18n/messages/nl.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const transits = read("src/app/transits/page.tsx");
const todayInd = read("src/components/TodayIndication.tsx");
const todaySky = read("src/components/TodaySkyAhead.tsx");
const todaySoul = read("src/components/TodaySoulHighlight.tsx");
const todayCss = read("src/components/today-editorial.css");
const profile = read("src/app/profile/page.tsx");
const pkg = read("package.json");

assert.ok(
  pkg.includes('"assert:today-simple-editorial": "npx tsx scripts/assert-today-simple-editorial.mjs"'),
  "package.json wires assert:today-simple-editorial",
);

// 1. Editorial Move card, top-right 54px check button & flip back face
assert.match(todayInd, /className="display-serif text-\[26px\] sm:text-\[28px\] leading-\[1\.16\] text-fg"/);
assert.match(todayInd, /today-hero-check-btn today-move-done-btn today-done-pill/);
assert.match(todayInd, /today-flip-inner/);
assert.match(todayInd, /natalStrategy = null/);

// Why this lives on the back face of the flip card (front stays simple)
const whyIdx = todayInd.indexOf('data-testid="main-action-why-details"');
const recallIdx = todayInd.indexOf('data-testid="today-reflection-recall"');
const leadBridgeIdx = todayInd.indexOf('data-testid="today-sky-completes"');
assert.ok(whyIdx > 0 && recallIdx > whyIdx, "today-reflection-recall lives inside Why this back face");
assert.ok(leadBridgeIdx > whyIdx, "today-sky-completes lives inside Why this back face");

// No energy/space measurement strip or date utility bar in Today
assert.doesNotMatch(todayInd, /today-weather-strip|today-utility-bar/);
assert.doesNotMatch(transits, /today-weather-strip|today-utility-bar/);

// 2. Flat Today | Sky | Ahead tabs
assert.match(transits, /role="group"/);
assert.match(transits, /data-testid="today-section-tabs"/);
assert.match(transits, /data-testid="today-tab-today"/);
assert.match(transits, /data-testid="today-tab-sky"/);
assert.match(transits, /data-testid="today-tab-ahead"/);
assert.match(transits, /aria-pressed=\{activeTab === "sky"\}/);
assert.match(transits, /useState<TodayTabId>\("today"\)/);

// 3. Collapsed Planetary positions & auto-loaded Ahead timeline
assert.match(transits, /data-testid="today-planetary-gates-toggle"/);
assert.match(transits, /const \[planetsOpen, setPlanetsOpen\] = useState\(false\)/);
assert.match(todaySky, /mode\?: "all" \| "sky" \| "ahead"/);
assert.match(todaySky, /if \(\(upcomingOpen \|\| mode === "ahead"\) && upcomingStatus === "idle"\)/);
assert.match(todaySky, /prevContextRef\.current === contextKey/);
assert.match(todayCss, /\.today-shell-grid/);
assert.match(todayCss, /prefers-reduced-motion: reduce/);

// 4. /profile?layer=sky deep link wired end-to-end
assert.match(transits, /href="\/profile\?layer=sky"/);
assert.match(transits, /data-testid="today-open-chart-sky"/);
assert.match(profile, /const layerQuery = searchParams\.get\("layer"\)/);
assert.match(profile, /appliedLayerSearchRef/);
assert.match(profile, /if \(layerQuery === "sky"\)/);

// 5. Zero broken Tailwind v3 slash-opacity modifiers on CSS-variable tokens
const BAD_OPACITY = /\b(?:bg|border|ring)-(?:elevated|canvas|sunken|border|growth|energy|danger)\/\d+/;
for (const [name, src] of [
  ["transits/page.tsx", transits],
  ["TodayIndication.tsx", todayInd],
  ["TodaySoulHighlight.tsx", todaySoul],
]) {
  assert.doesNotMatch(src, BAD_OPACITY, `${name} still contains Tailwind slash-opacity modifier on CSS variable`);
}

// 6. EN & NL copy parity, zero em/en dashes, informal Dutch only
const NEW_KEYS = [
  "today.tabs.aria",
  "today.tabs.today",
  "today.tabs.sky",
  "today.tabs.ahead",
  "today.move.markDone",
  "today.move.done",
  "today.sky.openOnChart",
  "today.sky.tempBadge",
  "today.sky.spotlightLabel",
  "today.sky.clearSpotlight",
  "today.ahead.tomorrow",
  "today.ahead.next7Days",
];

for (const key of NEW_KEYS) {
  assert.ok(typeof en[key] === "string" && en[key].trim().length > 0, `EN missing ${key}`);
  assert.ok(typeof nl[key] === "string" && nl[key].trim().length > 0, `NL missing ${key}`);
  assert.doesNotMatch(en[key], /[\u2013\u2014]/, `EN ${key} contains em/en dash`);
  assert.doesNotMatch(nl[key], /[\u2013\u2014]/, `NL ${key} contains em/en dash`);
  assert.doesNotMatch(nl[key], /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/, `NL ${key} uses formal u/uw`);
}

console.log("PASS assert-today-simple-editorial");
