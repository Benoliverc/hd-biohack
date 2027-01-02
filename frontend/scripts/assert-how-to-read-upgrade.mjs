/**
 * Upgraded How to read / How to use editorial card reader assertions.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-how-to-read-upgrade.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractGuideKeys(src) {
  const map = new Map();
  const re = /^\s*"(guide\.[^"]+)"\s*:\s*("(?:[^"\\]|\\.)*")/gm;
  let m;
  while ((m = re.exec(src))) map.set(m[1], JSON.parse(m[2]));
  return map;
}

function placeholders(str) {
  const set = new Set();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m;
  while ((m = re.exec(str))) set.add(m[1]);
  return [...set].sort().join(",");
}

// 1. Strict EN/NL parity, placeholders, zero dashes, informal Dutch, no double Ga naar prefix
const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const enGuide = extractGuideKeys(enSrc);
const nlGuide = extractGuideKeys(nlSrc);

assert.ok(enGuide.size >= 160, `expected >= 160 guide.* EN keys, got ${enGuide.size}`);
assert.equal(enGuide.size, nlGuide.size, `EN/NL guide.* mismatch: EN=${enGuide.size} NL=${nlGuide.size}`);

for (const [key, enVal] of enGuide) {
  assert.ok(nlGuide.has(key), `missing NL key: ${key}`);
  const nlVal = nlGuide.get(key);
  assert.ok(enVal.trim().length > 0, `empty EN key: ${key}`);
  assert.ok(nlVal.trim().length > 0, `empty NL key: ${key}`);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `placeholder mismatch for ${key}: EN={${placeholders(enVal)}} NL={${placeholders(nlVal)}}`,
  );
  assert.doesNotMatch(enVal, /[\u2013\u2014]/, `em/en dash in EN ${key}`);
  assert.doesNotMatch(nlVal, /[\u2013\u2014]/, `em/en dash in NL ${key}`);
  assert.doesNotMatch(nlVal, /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/, `formal Dutch u/uw in NL ${key}: ${nlVal}`);
}
for (const key of nlGuide.keys()) {
  assert.ok(enGuide.has(key), `extra NL key: ${key}`);
}

assert.doesNotMatch(nlSrc, /"protocols\.literacy\.natalWeek\.jump":\s*"Ga naar\s*·/, "no duplicate Ga naar prefix in protocols.literacy.natalWeek.jump");
assert.match(nlSrc, /"chart\.literacy\.incarnationCross\.body":\s*"Incarnation Cross is het levensthema/, "legacy NL Incarnation Cross restored");
assert.match(nlSrc, /"soul\.literacy\.spectrums\.body":\s*"De drie balken laten zien/, "legacy NL Spectrums restored");

// 2. CSS hygiene: zero border-left and zero em/en dashes
const readerCss = read("src/components/literacy-reader.css");
assert.doesNotMatch(readerCss, /border-left\s*:/, "no border-left accent stripes in literacy-reader.css");
assert.doesNotMatch(readerCss, /[\u2013\u2014]/, "no em/en dashes in literacy-reader.css");

// 3. Upgraded LiteracyCoach structure and footer chip on all 4 pages
const coach = read("src/components/LiteracyCoach.tsx");
assert.match(coach, /literacy-reader\.css/, "imports literacy-reader.css");
assert.match(coach, /data-testid=\{`\$\{testId\}-start-here`\}/, "renders Start here strip");
assert.match(coach, /t\("guide\.chrome\.howLabel"\)/, "renders How to use label");
assert.match(coach, /t\("guide\.chrome\.whyLabel"\)/, "renders Why it helps label");
assert.match(coach, /className="literacy-rail/, "renders single-row scrolling rail");
assert.match(coach, /literacy-footer-chip/, "renders quiet footer chip");
assert.doesNotMatch(coach, /if \(variant === "today"\)\s*\{\s*return reader;/, "Today also renders the quiet footer chip");
assert.match(coach, /includeMindStyle/, "supports optional Mind style guide card");
assert.match(coach, /fireLiteracyEvent\("open"/, "preserves open analytics");
assert.match(coach, /fireLiteracyEvent\("got_it"\)/, "preserves got_it analytics");
assert.match(coach, /fireLiteracyEvent\("jump", step\.id\)/, "preserves jump analytics");

// 4. All 4 pages mount LiteracyCoach outside sub-tab branches
const biohackPage = read("src/app/biohack/page.tsx");
const biohackRhythm = read("src/components/protocols/ProtocolsRhythmTab.tsx");
const biohackDesign = read("src/components/protocols/ProtocolsDesignTab.tsx");
const biohackCupboard = read("src/components/protocols/ProtocolsCupboardTab.tsx");
const transitsPage = read("src/app/transits/page.tsx");
const todayInd = read("src/components/TodayIndication.tsx");
const todaySkyAhead = read("src/components/TodaySkyAhead.tsx");
const chartTabs = read("src/components/ChartProposalTabs.tsx");
const profilePage = read("src/app/profile/page.tsx");
const mindStyle = read("src/components/MindStyleSection.tsx");
const soulPage = read("src/app/soul/page.tsx");
const soulPlaybook = read("src/components/soul/SoulPlaybookPanel.tsx");

assert.match(biohackPage, /<LiteracyCoach variant="protocols"/, "Protocols mounts LiteracyCoach");
assert.match(biohackPage, /id="week-plan"/, "Protocols WeekSkyCard has #week-plan anchor");
assert.match(biohackRhythm, /id="protocols-energy-dial"/, "Protocols Rhythm tab has #protocols-energy-dial anchor");
assert.match(biohackPage, /handleProtocolsCoachJump/, "Protocols routes coach jumps across tabs");

const chartCoachIdx = chartTabs.indexOf('<LiteracyCoach');
const chartMindBranchEnd = chartTabs.indexOf('data-testid="chart-mindstyle-tab-panel"');
assert.ok(chartCoachIdx > chartMindBranchEnd && chartMindBranchEnd >= 0, "Chart LiteracyCoach sits outside all tab branches");
assert.match(chartTabs, /includeMindStyle=\{mindStyleEnabled\}/, "Chart passes includeMindStyle to LiteracyCoach");

const soulCoachIdx = soulPage.indexOf('<LiteracyCoach');
const soulCompassIdx = soulPage.indexOf('id="soul-compass"');
assert.ok(soulCompassIdx >= 0 && soulCoachIdx > soulCompassIdx, "Soul wraps Compass in #soul-compass and mounts LiteracyCoach outside compass/connections branch");
assert.match(soulPage, /if \(targetId === "soul-compass"\)/, "Soul routes soul-compass jump to compass viewMode");

const todayFooterIdx = todayInd.indexOf("const footerBlock =");
const todayTabsIdx = todayInd.indexOf("if (tabsBar)");
assert.ok(todayFooterIdx >= 0 && todayTabsIdx > todayFooterIdx, "Today renders footerBlock outside activeTab branches");
assert.match(todayInd.slice(todayFooterIdx, todayTabsIdx), /\{literacyCoach/, "Today footerBlock contains literacyCoach");
assert.match(transitsPage, /"today-why-card"/, "Today routes today-why-card jump");
assert.match(transitsPage, /if \(targetId === "main-action"\)/, "Today switches to Today tab on main-action jump");

// 5. Verify every targetId in all 4 banks exists in source or is routed
const hdCore = read("src/lib/hdCore.ts");
const todayCopy = read("src/lib/todayCopy.ts");
const hdCopy = read("src/lib/hdCopy.ts");
assert.match(hdCopy, /from "\.\/hdCore"/, "hdCopy re-exports deduplicated literacy banks from hdCore");
assert.doesNotMatch(hdCopy, /export const CHART_LITERACY_I18N:/, "hdCopy no longer duplicates CHART_LITERACY_I18N");

const allSources = [
  biohackPage,
  biohackRhythm,
  biohackDesign,
  biohackCupboard,
  transitsPage,
  todayInd,
  todaySkyAhead,
  chartTabs,
  profilePage,
  mindStyle,
  soulPage,
  soulPlaybook,
].join("\n");

function extractTargets(src, bankName) {
  const start = src.indexOf(`export const ${bankName}`);
  assert.ok(start >= 0, `missing bank ${bankName}`);
  const end = src.indexOf("];", start);
  const block = src.slice(start, end);
  return [...block.matchAll(/targetId:\s*"([^"]+)"/g)].map((m) => m[1]);
}

const targets = [
  ...extractTargets(hdCore, "CHART_LITERACY_I18N"),
  ...extractTargets(hdCore, "SOUL_LITERACY_I18N"),
  ...extractTargets(hdCore, "PROTOCOLS_LITERACY_I18N"),
  ...extractTargets(todayCopy, "TODAY_LITERACY_I18N"),
];
assert.equal(targets.length, 20, `expected 20 total guide steps (6+5+5+4), got ${targets.length}`);

const ROUTED_TARGETS = new Set(["today-why-card", "soul-chapter-love"]);
for (const tid of targets) {
  const inDom = allSources.includes(`id="${tid}"`) || allSources.includes(`id={'${tid}'}`);
  const routed = ROUTED_TARGETS.has(tid) && allSources.includes(`"${tid}"`);
  assert.ok(inDom || routed, `dead literacy targetId: ${tid}`);
}

console.log(`PASS assert-how-to-read-upgrade (${enGuide.size} EN/NL guide.* keys, ${targets.length} verified steps across 4 pages)`);
