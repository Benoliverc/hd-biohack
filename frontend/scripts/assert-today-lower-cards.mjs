/**
 * Static and catalog checks for the aligned Today lower 3 cards redesign.
 * Run: node scripts/assert-today-lower-cards.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractLowerKeys(src) {
  const map = new Map();
  const re = /^\s*"(today\.lower\.[^"]+)":\s*"((?:[^"\\]|\\.)*)"/gm;
  let m;
  while ((m = re.exec(src))) {
    map.set(m[1], m[2]);
  }
  return map;
}

const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const plainHelper = read("src/lib/hdFactPlain.ts");
const soulHighlight = read("src/components/TodaySoulHighlight.tsx");
const soulHighlightCss = read("src/components/today-soul-highlight.css");
const soulHighlightLogic = read("src/lib/todaySoulHighlight.ts");
const todayInd = read("src/components/TodayIndication.tsx");
const todayCss = read("src/components/today-editorial.css");

const enLower = extractLowerKeys(enSrc);
const nlLower = extractLowerKeys(nlSrc);

const EXPECTED_KEYS = [
  "today.lower.partnerPill",
  "today.lower.soulQuietKicker",
  "today.lower.noteKicker",
  "today.lower.noteBackKicker",
  "today.lower.noteFrontHint",
  "today.lower.plainWords",
  "today.lower.back",
  "today.lower.seeOnChart",
  "today.lower.openSoul",
  "today.lower.kitOptional",
  "today.lower.kitActiveCupboard",
  "today.lower.kitFooterLeft",
  "today.lower.kitCtaShort",
  "today.lower.noteCaption.type",
  "today.lower.noteCaption.authority",
  "today.lower.noteCaption.centers",
  "today.lower.noteCaption.channels",
  "today.lower.noteCaption.profile",
  "today.lower.noteCaption.sky",
  "today.lower.noteCaption.soul",
  ...Array.from({ length: 12 }, (_, i) => `today.lower.plain.fact.${i}`),
  "today.lower.plain.sky.moon",
  "today.lower.plain.sky.sun",
  "today.lower.plain.sky.hanging_pressure",
  "today.lower.plain.sky.bridge",
  "today.lower.plain.sky.newly_defined",
];

assert.equal(EXPECTED_KEYS.length, 37, "expected 37 today.lower.* keys");
assert.equal(enLower.size, 37, `EN today.lower.* count expected 37, got ${enLower.size}`);
assert.equal(nlLower.size, 37, `NL today.lower.* count expected 37, got ${nlLower.size}`);

for (const key of EXPECTED_KEYS) {
  const enVal = enLower.get(key);
  const nlVal = nlLower.get(key);
  assert.ok(enVal && enVal.trim().length > 0, `EN missing or empty: ${key}`);
  assert.ok(nlVal && nlVal.trim().length > 0, `NL missing or empty: ${key}`);
  assert.doesNotMatch(enVal, /[\u2013\u2014]/, `EN dash in ${key}`);
  assert.doesNotMatch(nlVal, /[\u2013\u2014]/, `NL dash in ${key}`);
  assert.doesNotMatch(nlVal, /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/, `NL formal u/uw in ${key}: ${nlVal}`);
}

// Verify hdFactPlain.ts maps all 17 daily facts & sky literacy keys
const FACT_KEYS = [
  ...Array.from({ length: 12 }, (_, i) => `today.fact.${i}`),
  "today.skyFact.moon",
  "today.skyFact.sun",
  "today.skyFact.hanging_pressure",
  "today.skyFact.bridge",
  "today.skyFact.newly_defined",
];
for (const key of FACT_KEYS) {
  assert.ok(plainHelper.includes(`"${key}"`), `hdFactPlain.ts missing mapping for ${key}`);
}
assert.match(plainHelper, /"today\.fact\.10": FALLBACK_META/);
assert.match(plainHelper, /href:\s*"\/profile\?layer=sky"/);
assert.match(plainHelper, /href:\s*"\/soul"/);

// Verify TodaySoulHighlight aligned card grammar
assert.match(soulHighlight, /FlatPairMark/);
assert.match(soulHighlight, /is-partner/);
assert.match(soulHighlight, /is-friend/);
assert.match(soulHighlight, /today-aligned-footer/);
assert.match(soulHighlight, /data-testid="today-soul-highlight-channel"/);
assert.match(soulHighlight, /data-testid="today-soul-highlight-open"/);
assert.match(soulHighlightLogic, /const isPartner = args\.person\.role === "partner"/);

// Verify Daily HD Note same-height 3D flip and Kit Pick Option A Card Footer
assert.match(todayInd, /today-note-flip-stage today-hd-fact/);
assert.match(todayInd, /today-note-flip-inner/);
assert.match(todayInd, /data-testid="hd-fact-flip-open"/);
assert.match(todayInd, /data-testid="hd-fact-flip-close"/);
assert.match(todayInd, /data-testid="hd-fact-plain-body"/);
assert.match(todayInd, /data-testid="hd-fact-chart-link"/);
assert.match(todayInd, /today-aligned-footer is-row/);
assert.match(todayInd, /today\.lower\.kitCtaShort/);
assert.match(todayInd, /today\.lower\.kitFooterLeft/);

// Verify kit chunks keep forbidden-class invariants
const kitLineStart = todayInd.indexOf('data-testid="today-kit-line"');
const kitLineChunk = todayInd.slice(kitLineStart, todayInd.indexOf("</Link>", kitLineStart) + 7);
assert.doesNotMatch(kitLineChunk, /text-fg-secondary|text-fg-muted|text-growth/);
assert.match(kitLineChunk, /min-h-11/);

// Verify CSS Grid flip, dark warm guards, reduced-motion, and hygiene
assert.match(todayCss, /\.today-note-flip-inner\s*\{[\s\S]*display:\s*grid;/);
assert.match(todayCss, /\.today-note-flip-face\s*\{[\s\S]*grid-area:\s*1\s*\/\s*1;/);
assert.match(todayCss, /html\.dark \.today-aligned-dot:not\(\.is-warm\)/);
assert.match(todayCss, /html\.dark \.today-aligned-footer-try:not\(\.is-warm\) strong/);
assert.match(todayCss, /html\.dark \.today-aligned-footer-link:not\(\.is-warm\)/);
assert.match(todayCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\.today-note-flip-inner/);

const BAD_OPACITY = /\b(?:bg|border|ring)-(?:elevated|canvas|sunken|border|growth|energy|danger)\/\d+/;
for (const [name, src] of [
  ["hdFactPlain.ts", plainHelper],
  ["TodaySoulHighlight.tsx", soulHighlight],
  ["today-soul-highlight.css", soulHighlightCss],
  ["todaySoulHighlight.ts", soulHighlightLogic],
  ["TodayIndication.tsx", todayInd],
  ["today-editorial.css", todayCss],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left forbidden in ${name}`);
  assert.doesNotMatch(src, BAD_OPACITY, `invalid CSS-var slash opacity in ${name}`);
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /[\u2013\u2014]/, `em/en dash forbidden in ${name}`);
}

console.log(`PASS assert-today-lower-cards (${EXPECTED_KEYS.length} EN/NL keys + component/CSS checks verified)`);
