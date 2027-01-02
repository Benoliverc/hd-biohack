/**
 * Assertions for Today's Weather (fast planets) vs Background Season (slow planets).
 * Pure Node 22 check: zero tsx or node_modules dependency.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractKeys(src) {
  const map = new Map();
  const re = /"((?:today\.weather\.|today\.driver\.(?:seasonalBackdropOnly|tempSacralHeart|threeMotorBridges))[^"]*)"\s*:\s*("(?:[^"\\]|\\.)*")/g;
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

// 1. EN/NL parity, placeholders, zero em/en dashes, informal Dutch only
const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const enKeys = extractKeys(enSrc);
const nlKeys = extractKeys(nlSrc);

assert.ok(enKeys.size >= 27, `expected >= 27 weather/driver keys, got ${enKeys.size}`);
assert.equal(enKeys.size, nlKeys.size, `EN/NL count mismatch: EN=${enKeys.size} NL=${nlKeys.size}`);
for (const [k, enVal] of enKeys) {
  assert.ok(nlKeys.has(k), `missing NL key: ${k}`);
  const nlVal = nlKeys.get(k);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `placeholder mismatch for ${k}: EN={${placeholders(enVal)}} NL={${placeholders(nlVal)}}`,
  );
  assert.doesNotMatch(enVal, /\u2013|\u2014/, `em/en dash in EN ${k}`);
  assert.doesNotMatch(nlVal, /\u2013|\u2014/, `em/en dash in NL ${k}`);
  assert.doesNotMatch(nlVal, /\b(u|uw)\b/, `formal Dutch u/uw in NL ${k}: ${nlVal}`);
}
for (const k of nlKeys.keys()) assert.ok(enKeys.has(k), `extra NL key: ${k}`);

// 2. Unit-test skyWeather.ts via Node 22 stripTypeScriptTypes
assert.equal(typeof moduleApi.stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const helperSrc = read("src/lib/skyWeather.ts");
assert.doesNotMatch(helperSrc, /\u2013|\u2014/, "em/en dash forbidden in skyWeather.ts");
const helperJs = moduleApi.stripTypeScriptTypes(helperSrc, { mode: "strip" });
const mod = await import(`data:text/javascript;base64,${Buffer.from(helperJs, "utf8").toString("base64")}`);

const slowAwakening = {
  gates: [10, 20],
  name: "Awakening",
  centers: ["G", "Throat"],
  pace: "season",
  window_start: "2026-11-01",
  window_end: "2027-05-27",
  transit_planets: [{ name: "Saturn", gate: 20, line: 2 }],
};
const slowBeat = {
  gates: [2, 14],
  name: "The Beat",
  centers: ["G", "Sacral"],
  pace: "season",
  window_start: "2026-10-15",
  window_end: "2027-04-14",
  transit_planets: [{ name: "Jupiter", gate: 14, line: 1 }],
};
const fastIntimacy = {
  gates: [6, 59],
  name: "Intimacy",
  centers: ["Solar_Plexus", "Sacral"],
  pace: "daily",
  window_start: "2027-01-01",
  window_end: "2027-01-05",
  transit_planets: [{ name: "Mars", gate: 59, line: 3 }],
};
const fastCuriosity = {
  gates: [11, 56],
  name: "Curiosity",
  centers: ["Ajna", "Throat"],
  pace: "daily",
  window_start: "2027-01-02",
  window_end: "2027-01-06",
  transit_planets: [{ name: "Mercury", gate: 56, line: 1 }],
};
const fastStruggle = {
  gates: [28, 38],
  name: "Struggle",
  centers: ["Spleen", "Root"],
  pace: "daily",
  window_start: "2027-01-02",
  window_end: "2027-01-02",
  transit_planets: [{ name: "Moon", gate: 38, line: 4 }],
};
const marsRetro56 = {
  gates: [37, 40],
  name: "Community",
  centers: ["Solar_Plexus", "Heart"],
  pace: "daily",
  window_start: "2026-12-13",
  window_end: "2027-02-06",
  transit_planets: [{ name: "Mars", gate: 40, line: 2 }],
};
const mars21 = {
  gates: [37, 40],
  name: "Community",
  centers: ["Solar_Plexus", "Heart"],
  pace: "daily",
  window_start: "2026-12-23",
  window_end: "2027-01-12",
  transit_planets: [{ name: "Mars", gate: 40, line: 2 }],
};

// Fallback inference when pace is absent + >21d retrograde guard
assert.equal(mod.DAILY_BRIDGE_MAX_DAYS, 21);
assert.equal(mod.isSeasonalBridge({ ...slowAwakening, pace: undefined }), true);
assert.equal(mod.isSeasonalBridge({ ...fastIntimacy, pace: undefined }), false);
assert.equal(mod.isSeasonalBridge(marsRetro56), true);
assert.equal(mod.isSeasonalBridge(mars21), false);
assert.equal(
  mod.isSeasonalBridge({ gates: [34, 57], name: "Power", centers: ["Sacral", "Spleen"], transit_planets: [] }),
  false,
);

// Scenario 1: slow-only -> season_only + steady headline (or protect when energy <= 2)
const s1 = mod.pickFeaturedTodayBridge([slowAwakening, slowBeat], "2027-01-02", 3);
assert.equal(s1.kind, "season_only");
assert.equal(s1.channels.length, 2);
assert.deepEqual(s1.lead.gates, [2, 14]); // soonest window_end first
assert.equal(mod.todayBackTitleMode(3, s1), "steady");
assert.equal(mod.todayBackTitleMode(2, s1), "protect");

// Scenario 2: fast motor surge -> picks Intimacy (6-59) over slow Awakening (10-20) and non-motor Curiosity
const s2 = mod.pickFeaturedTodayBridge([slowAwakening, fastCuriosity, fastIntimacy], "2027-01-02", 4);
assert.equal(s2.kind, "daily");
assert.deepEqual(s2.channel.gates, [6, 59]);
assert.equal(mod.todayBackTitleMode(4, s2), "extra");

// Scenario 3: fast non-motor theme -> picks Curiosity + theme headline
const s3 = mod.pickFeaturedTodayBridge([slowAwakening, slowBeat, fastCuriosity], "2027-01-02", 3);
assert.equal(s3.kind, "daily");
assert.deepEqual(s3.channel.gates, [11, 56]);
assert.equal(mod.todayBackTitleMode(3, s3), "theme");

// Scenario 4: fast Root pressure -> picks Struggle (28-38) + protect headline
const s4 = mod.pickFeaturedTodayBridge([slowBeat, fastCuriosity, fastStruggle], "2027-01-02", 1);
assert.equal(s4.kind, "daily");
assert.deepEqual(s4.channel.gates, [28, 38]);
assert.equal(mod.todayBackTitleMode(1, s4), "protect");

// Empty sky -> null + protect for Projector Low (2), steady for Generator (3)
assert.equal(mod.pickFeaturedTodayBridge([], "2027-01-02", 2), null);
assert.equal(mod.todayBackTitleMode(2, null), "protect");
assert.equal(mod.todayBackTitleMode(3, null), "steady");

// 3. Static checks across TodayIndication, transits page, CSS
const todayInd = read("src/components/TodayIndication.tsx");
const transits = read("src/app/transits/page.tsx");
const css = read("src/components/today-editorial.css");

assert.match(todayInd, /pickFeaturedTodayBridge\(/);
assert.match(todayInd, /todayBackTitleMode\(/);
assert.match(todayInd, /data-testid="today-back-energy-place"/);
assert.match(todayInd, /data-testid="today-back-energy-pill"/);
assert.match(todayInd, /data-testid="today-back-place-pill"/);
assert.match(todayInd, /data-testid="today-mech-energy-place-row"/);
assert.match(todayInd, /data-testid="today-mech-daily-row"/);
assert.match(todayInd, /data-testid="today-mech-season-row"/);
assert.match(todayInd, /data-pace="season"/);
assert.match(todayInd, /data-pace="daily"/);
assert.match(transits, /dailyNewlyDefinedCenters=\{overlay\?\.daily_newly_defined_centers\}/);
assert.match(transits, /data-testid="today-sky-season-group"/);
assert.match(transits, /data-testid="today-sky-daily-quiet"/);
assert.match(css, /\.today-ep-strip/);
assert.match(css, /\.today-ep-pill\.is-charged/);
assert.match(css, /\.today-ep-pill\.is-low/);
assert.match(css, /\.today-ep-pill\.is-steady/);
assert.match(css, /\.today-lead-bridge-tile\.is-season/);
assert.match(css, /\.today-sky-row\.is-season/);
assert.match(css, /\.today-sky-quiet-box/);
assert.match(css, /\.today-sage-pill/);
assert.match(css, /\.today-recover-pill/);

console.log(`PASS assert-today-weather-vs-season (${enKeys.size} EN/NL keys + >21d guard + Option A + 4 scenarios)`);
