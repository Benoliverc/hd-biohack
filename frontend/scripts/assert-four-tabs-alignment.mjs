/**
 * Four-tab alignment (Pass 1 + Pass 2) static assertions.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-four-tabs-alignment.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const tailwind = read("tailwind.config.ts");
const globals = read("src/app/globals.css");
const biohack = read("src/app/biohack/page.tsx");
const rhythm = read("src/components/protocols/ProtocolsRhythmTab.tsx");
const design = read("src/components/protocols/ProtocolsDesignTab.tsx");
const protoCss = read("src/components/protocols/protocols-blueprint.css");
const chartCss = read("src/app/profile/chart-field-notes.css");
const chartTabs = read("src/components/ChartProposalTabs.tsx");
const transits = read("src/app/transits/page.tsx");
const todayInd = read("src/components/TodayIndication.tsx");
const todayCss = read("src/components/today-editorial.css");
const soulCss = read("src/components/soul/soul-nav.css");
const soulPairCss = read("src/components/soul/soul-pair.css");
const soulPage = read("src/app/soul/page.tsx");
const pkg = read("package.json");

// 1. Package wiring and brand serif (Newsreader via --font-display)
assert.ok(
  pkg.includes('"assert:four-tabs-alignment": "node scripts/assert-four-tabs-alignment.mjs"'),
  "package.json wires assert:four-tabs-alignment",
);
assert.match(tailwind, /fontFamily:\s*\{[\s\S]*serif:\s*\[\s*"var\(--font-display\)"/);
assert.match(globals, /\.baseline-tabs\s*\{/);
assert.match(globals, /\.baseline-tab\.is-active::after\s*\{[\s\S]*background:\s*var\(--growth-text\)/);

// 2. Protocols compact 2-row header, desktop 2-col grid, flat cards, Newsreader headings
assert.match(biohack, /import\s*\{\s*authorityShortLabel\s*\}\s*from\s*"@\/lib\/chartBodygraphInteractive"/);
assert.match(biohack, /<header data-testid="protocols-compact-bar">/);
assert.match(biohack, /data-testid="protocols-you-chip"/);
assert.match(biohack, /data-testid="protocols-resets-in"/);
assert.match(biohack, /data-testid="protocol-move-complete"/);
assert.match(biohack, /authorityShortLabel\(authority,\s*locale\)/);
assert.doesNotMatch(biohack, /proto-hero|heroTypeLine/);
assert.doesNotMatch(biohack, /bg-sunken\/40|bg-elevated\/80/);

assert.match(rhythm, /className="proto-rhythm-grid"/);
assert.match(rhythm, /className="proto-rhythm-dial"/);
assert.match(rhythm, /className="proto-rhythm-moments"/);
assert.match(rhythm, /className="proto-rhythm-support"/);
assert.match(rhythm, /className="proto-rhythm-week"/);
assert.match(rhythm, /className="display-serif font-serif text-\[20px\] font-medium leading-tight text-fg"/);
assert.match(design, /className="display-serif mt-1 font-serif text-\[22px\] font-medium leading-\[1\.2\] text-fg"/);

assert.match(protoCss, /\.proto-rhythm-grid\s*\{/);
assert.match(protoCss, /@media \(min-width:\s*1024px\)\s*\{[\s\S]*\.proto-rhythm-grid\s*\{[\s\S]*minmax\(0,\s*360px\)\s+minmax\(0,\s*1fr\)/);
assert.match(protoCss, /\.proto-card\s*\{[\s\S]*border-radius:\s*18px;/);
assert.doesNotMatch(protoCss, /\.proto-card\s*\{[^}]*box-shadow:/);
assert.doesNotMatch(protoCss, /\.proto-hero(?![-\w])|\.proto-type-pill\b|\.proto-hero-title\b|\.proto-hero-lede\b/);
assert.doesNotMatch(protoCss, /font-family:\s*Georgia\b/);
assert.match(protoCss, /\.proto-reading-title\s*\{[\s\S]*font-family:\s*var\(--font-display,/);
assert.match(protoCss, /\.proto-tab\.is-active::after\s*\{[\s\S]*bottom:\s*0;/);

// 3. Unified 26px / 28px primary serif scale across Today, Chart, and Soul
assert.match(transits, /-mt-5 sm:-mt-3 mx-auto/);
assert.match(todayInd, /className="display-serif text-\[26px\] sm:text-\[28px\] leading-\[1\.16\] text-fg"/);
assert.match(chartCss, /\.chart-v9-title\.display-serif[\s\S]*font-size:\s*1\.625rem;[\s\S]*color:\s*var\(--fg\);/);
assert.match(chartCss, /@media \(min-width:\s*640px\)\s*\{[\s\S]*\.chart-v9-title\.display-serif[\s\S]*font-size:\s*1\.75rem;/);
assert.match(chartCss, /\.chart-v9-title\.display-serif \.chart-v9-title-profile\s*\{[\s\S]*font-family:\s*var\(--font-display,/);
assert.match(soulPairCss, /\.soul-hero-title\s*\{[\s\S]*font-size:\s*26px;[\s\S]*color:\s*var\(--fg\);/);
assert.match(soulPairCss, /@media \(min-width:\s*640px\)\s*\{[\s\S]*\.soul-hero-title[\s\S]*font-size:\s*28px;/);

// 4. Chart active chip, 44px sub-tabs, role=group + aria-pressed
assert.match(
  chartCss,
  /\.chart-recent-chip\.is-active\s*\{[\s\S]*background:\s*var\(--growth-soft\);[\s\S]*border-color:\s*var\(--growth\);[\s\S]*color:\s*var\(--growth-ink\);/,
);
assert.match(chartCss, /\.chart-p1-tab-btn\s*\{[\s\S]*min-height:\s*44px;/);
assert.match(chartCss, /\.chart-p1-tab-btn\.is-active::after\s*\{[\s\S]*background:\s*var\(--growth-text\);/);
assert.match(chartCss, /\.chart-v9\s*\{[\s\S]*border-radius:\s*18px;/);
assert.match(chartCss, /\.chart-synth-card\s*\{[\s\S]*border-radius:\s*18px;/);
assert.match(chartTabs, /role="group" aria-label=\{t\("chart\.deepDive\.domains"\)\}/);
assert.match(chartTabs, /aria-pressed=\{active\}/);
assert.doesNotMatch(chartTabs, /role="tablist"|role="tab"|role="tabpanel"/);

// 5. Today dark Done pill token alignment & card radius
assert.match(
  todayCss,
  /html\.dark \.today-move-done-btn\.today-done-pill\[aria-pressed="true"\][\s\S]*background-color:\s*var\(--growth\);[\s\S]*color:\s*var\(--fg-inverse\);/,
);
assert.match(todayCss, /\.today-center-card\s*\{[\s\S]*border-radius:\s*18px;/);

// 6. Soul card radii & 44px ribbon tap targets
assert.match(soulPairCss, /\.soul-pair-card\s*\{[\s\S]*border-radius:\s*18px;/);
assert.match(soulCss, /\.soul-spectrum-detail-card\s*\{[\s\S]*border-radius:\s*18px;/);
assert.match(soulCss, /\.soul-accordion-toggle\s*\{[\s\S]*border-radius:\s*18px;/);
assert.match(soulCss, /\.soul-channel-tile\s*\{[\s\S]*border-radius:\s*18px;/);
assert.match(soulCss, /\.soul-ribbon-switch\s*\{[\s\S]*min-height:\s*44px;/);
assert.match(soulCss, /\.soul-quad-pill::before\s*\{/);

// 7. Zero border-left / border-l-2 bars across all 4 tabs
for (const [name, src] of [
  ["TodayIndication.tsx", todayInd],
  ["today-editorial.css", todayCss],
  ["protocols-blueprint.css", protoCss],
  ["soul-nav.css", soulCss],
  ["soul-pair.css", soulPairCss],
  ["chart-field-notes.css", chartCss],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left bar forbidden in ${name}`);
}

// 8. Zero sub-12px font sizes in all touched CSS/TSX files
const sub12Re = /font-size:\s*1[01](?:\.\d+)?px\b|\btext-\[1[01]px\]/;
for (const [name, src] of [
  ["chart-field-notes.css", chartCss],
  ["soul-nav.css", soulCss],
  ["soul-pair.css", soulPairCss],
  ["soul/page.tsx", soulPage],
  ["protocols-blueprint.css", protoCss],
  ["today-editorial.css", todayCss],
]) {
  assert.doesNotMatch(src, sub12Re, `sub-12px font forbidden in ${name}`);
}

// 9. Zero em/en dashes in newly added/modified Protocols, Today CSS, and this assert script
const thisScript = read("scripts/assert-four-tabs-alignment.mjs");
for (const [name, src] of [
  ["assert-four-tabs-alignment.mjs", thisScript],
  ["protocols-blueprint.css", protoCss],
  ["today-editorial.css", todayCss],
  ["ProtocolsRhythmTab.tsx", rhythm],
  ["ProtocolsDesignTab.tsx", design],
]) {
  assert.doesNotMatch(src, /\u2014|\u2013/, `em/en dash forbidden in ${name}`);
}

console.log("PASS assert-four-tabs-alignment");
