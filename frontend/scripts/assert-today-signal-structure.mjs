/**
 * Today signal structure: hero headline, chart-completes heading, Also today leftovers.
 * Run: npx tsx scripts/assert-today-signal-structure.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const { alsoTodayLines, termSecondCaption } = await import("../src/lib/todayCopy.ts");
const { vsYesterdayHasSkyChange } = await import("../src/lib/vsYesterdayDisplay.ts");
const { skyCompletesParts, skyCompletesText } = await import("../src/lib/bridgedChannels.ts");
const { displayCenter } = await import("../src/lib/hdCopy.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");

const tEn = (key, vars) => translate("en", key, vars);
const tNl = (key, vars) => translate("nl", key, vars);

const FULL = "{planet} \u00b7 {gateLabel} {gate}, {lineLabel} {line}";
const PLANET_GATE = "{planet} \u00b7 {gateLabel} {gate}";
const GATE_LINE = "{gateLabel} {gate}, {lineLabel} {line}";
const OLD_FULL = "{planet}, {gateLabel} {gate} \u00b7 {lineLabel} {line}";
function daily(partial) {
  return {
    key: "today.signal",
    headline: "",
    body: "",
    source: "moon_gate",
    ...partial,
  };
}

function indication({ signal = null, parts = [], lines = [] } = {}) {
  return {
    daily_signal: signal,
    sky_story: { lines, line_parts: parts },
  };
}

function channel(partial) {
  return {
    gates: [1, 8],
    name: "Inspiration",
    centers: ["G", "Throat"],
    natal_gates: [8],
    transit_gates: [1],
    kind: "hanging",
    window_start: "2026-11-28",
    ...partial,
  };
}

const todayInd = read("src/components/TodayIndication.tsx");
const skyAhead = read("src/components/TodaySkyAhead.tsx");
const todayCopy = read("src/lib/todayCopy.ts");
const bridged = read("src/lib/bridgedChannels.ts");
const transits = read("src/app/transits/page.tsx");
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");

function openingTag(src, marker) {
  const at = src.indexOf(marker);
  assert.ok(at > 0, `missing ${marker}`);
  const open = src.lastIndexOf("<", at);
  let i = open + 1;
  let brace = 0;
  let quote = null;
  while (i < src.length) {
    const ch = src[i];
    if (quote) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === "{") {
      brace += 1;
      i += 1;
      continue;
    }
    if (ch === "}") {
      brace = Math.max(0, brace - 1);
      i += 1;
      continue;
    }
    if (ch === ">" && brace === 0) return src.slice(open, i + 1);
    i += 1;
  }
  assert.fail(`unterminated tag around ${marker}`);
}

function classTokens(tag) {
  const match = tag.match(/className="([^"]*)"/);
  assert.ok(match, `className missing in ${tag}`);
  return match[1].split(/\s+/);
}

// --- 1. Headline templates ---
assert.equal(translate("en", "today.termCaption.full"), FULL);
assert.equal(translate("nl", "today.termCaption.full"), FULL);
assert.equal(translate("en", "today.termCaption.planetGate"), PLANET_GATE);
assert.equal(translate("nl", "today.termCaption.planetGate"), PLANET_GATE);
assert.equal(translate("en", "today.termCaption.gateLine"), GATE_LINE);
assert.equal(translate("nl", "today.termCaption.gateLine"), GATE_LINE);
assert.equal(translate("en", "today.termCaption.gate"), "{gateLabel} {gate}");
assert.equal(translate("nl", "today.termCaption.gate"), "{gateLabel} {gate}");
assert.match(todayCopy, /t\("today\.termCaption\.full"/);
assert.match(todayCopy, /t\("today\.termCaption\.planetGate"/);
assert.match(todayCopy, /t\("today\.termCaption\.gateLine"/);
assert.match(todayCopy, /t\("today\.termCaption\.gate"/);
assert.equal(
  termSecondCaption(daily({ planet: "Moon", gate: 62, line: 3 }), tEn),
  "Moon \u00b7 Gate 62, line 3"
);
assert.equal(
  termSecondCaption(daily({ planet: "Moon", gate: 62, line: 3 }), tNl),
  "Maan \u00b7 Gate 62, lijn 3"
);
assert.equal(translate("nl", "today.term.gate"), "Gate");
assert.equal(translate("en", "today.term.line"), "line");
assert.equal(translate("nl", "today.term.line"), "lijn");
assert.equal(enSoul.includes(OLD_FULL), false, "EN dropped the old full caption");
assert.equal(nlSoul.includes(OLD_FULL), false, "NL dropped the old full caption");
assert.equal(read("src/lib/i18n/messages/todaySoul.de.ts").includes(OLD_FULL), true);

// --- 2. Completes block and everyday centers ---
const pickAt = todayInd.indexOf("{skyPick && skyParts ? (");
const chartAt = todayInd.indexOf('data-testid="main-action-why-chart-terms"');
assert.ok(pickAt > 0 && chartAt > pickAt, "completes block is gated on skyPick before In chart terms");
const completesBlock = todayInd.slice(pickAt, chartAt);
assert.match(completesBlock, /data-testid="today-sky-completes"/);
assert.match(completesBlock, /data-testid="today-in-your-chart"/);
assert.match(completesBlock, /skyParts\.heading/);
assert.match(completesBlock, /data-testid="today-sky-completes-caption"/);
assert.match(completesBlock, /skyParts\.caption/);
assert.doesNotMatch(completesBlock, /t\("today\.inYourChart"\)/);
assert.doesNotMatch(completesBlock, /In your chart today/);
assert.match(
  todayInd,
  /skyCompletesParts\(skyPick\.lead, t, noveltyDay, locale, noveltyYear\)/
);
assert.match(completesBlock, /data-testid="today-sky-completes-open"/);
assert.match(completesBlock, /: null\}/);
assert.match(
  completesBlock,
  /mb-1 text-xs font-semibold tracking-wide text-fg-muted/
);
assert.doesNotMatch(completesBlock, /uppercase/);
const completesFn = bridged.slice(bridged.indexOf("export function skyCompletesText"));
assert.doesNotMatch(completesFn, /displayCenter/);
assert.doesNotMatch(bridged, /from "@\/lib\/hdCopy"/);
const gThroat = skyCompletesText(
  channel({ centers: ["G", "Throat"], transit_gates: [1] }),
  tEn,
  "2026-12-01",
  "en",
  2026
);
assert.match(gThroat, /joining Identity and Throat/);
assert.equal(gThroat.includes("G / Identity"), false);
assert.equal(
  gThroat,
  "Sky Gate 1 has been completing your hanging Gate 8 (Bridge 1-8): Inspiration, joining Identity and Throat."
);
assert.doesNotMatch(gThroat, /your Channel|Today/);
const heart = skyCompletesText(
  channel({ centers: ["Heart", "Throat"], gates: [21, 45], name: "Money", transit_gates: [21] }),
  tEn,
  "2026-12-01",
  "en",
  2026
);
assert.match(heart, /joining Heart and Throat/);
assert.equal(heart.includes("Ego / Heart"), false);
const plexus = skyCompletesText(
  channel({
    centers: ["Solar_Plexus", "Root"],
    gates: [39, 55],
    name: "Emoting",
    transit_gates: [39],
  }),
  tEn,
  "2026-12-01",
  "en",
  2026
);
assert.match(plexus, /joining Solar Plexus and Root/);
const startedWave = channel({
  gates: [48, 16],
  name: "The Wavelength",
  centers: ["Spleen", "Throat"],
  natal_gates: [16],
  transit_gates: [48],
  window_start: "2026-11-28",
  window_end: "2026-12-12",
});
assert.equal(
  skyCompletesText(startedWave, tEn, "2026-11-28", "en", 2026),
  "Today, sky Gate 48 completes your hanging Gate 16 (Bridge 16-48): The Wavelength, joining Spleen and Throat."
);
assert.equal(
  skyCompletesParts(startedWave, tEn, "2026-11-28", "en", 2026).windowLine,
  "On through 12 Dec 2026."
);
const oneDay = channel({
  gates: [47, 64],
  name: "Abstraction",
  centers: ["Ajna", "Head"],
  natal_gates: [64],
  transit_gates: [47],
  transit_planets: [{ name: "Moon", gate: 47, line: 2 }],
  window_start: "2026-12-02",
  window_end: "2026-12-02",
});
const oneDayParts = skyCompletesParts(oneDay, tEn, "2026-12-02", "en", 2026);
assert.equal(oneDayParts.windowLine, "Just for today.");
assert.equal(oneDayParts.lastDay, null);
assert.doesNotMatch(`${oneDayParts.line} ${oneDayParts.windowLine}`, /On since|Last day/);
const ongoing1020 = channel({
  gates: [10, 20],
  name: "Awakening",
  centers: ["G", "Throat"],
  natal_gates: [10],
  transit_gates: [20],
  transit_planets: [{ name: "Uranus", gate: 20, line: 4 }],
  window_start: "2026-04-25",
  window_end: "2027-05-27",
});
const ongoingEn = skyCompletesParts(ongoing1020, tEn, "2026-12-01", "en", 2026);
assert.equal(
  ongoingEn.line,
  "Sky Gate 20 (Uranus) has been completing your hanging Gate 10 (Bridge 10-20): Awakening, joining Identity and Throat."
);
assert.equal(ongoingEn.windowLine, "On since 25 Apr 2026 \u00b7 through 27 May 2027.");
assert.doesNotMatch(ongoingEn.line, /Today|your Channel/);
const ongoingNl = skyCompletesParts(ongoing1020, tNl, "2026-12-01", "nl", 2026);
assert.equal(
  ongoingNl.line,
  "De Gate 20 (Uranus) van de hemel maakt je hangende Gate 10 al compleet (Bridge 10-20): Awakening, en verbindt Identity en Throat."
);
assert.equal(ongoingNl.windowLine, "Aan sinds 25 apr 2026 \u00b7 tot en met 27 mei 2027.");
assert.doesNotMatch(ongoingNl.line, /je Channel|Vandaag/);
const nlOne = skyCompletesParts(oneDay, tNl, "2026-12-02", "nl", 2026);
assert.equal(nlOne.windowLine, "Alleen voor vandaag.");
assert.match(nlOne.line, /Vandaag maakt de Gate 47 \(Moon\)/);
for (const [label, partial, day] of [
  ["both-null", { window_start: null, window_end: null }, "2026-12-01"],
  ["start-only", { window_start: "2026-11-01", window_end: null }, "2026-12-01"],
  ["end-only", { window_start: null, window_end: "2027-05-27" }, "2026-12-01"],
  ["missing-day", { window_start: "2026-12-01", window_end: "2026-12-12" }, null],
]) {
  const parts = skyCompletesParts(channel(partial), tEn, day, "en", 2026);
  assert.doesNotMatch(parts.line, /Today|your Channel/, `${label} EN does not say today`);
  const nlParts = skyCompletesParts(channel(partial), tNl, day, "nl", 2026);
  assert.doesNotMatch(nlParts.line, /Vandaag|je Channel/, `${label} NL does not say today`);
}
assert.equal(
  skyCompletesParts(channel({ window_start: null, window_end: null }), tEn, "2026-12-01", "en", 2026).windowLine,
  "On for a long stretch"
);
assert.equal(
  skyCompletesParts(channel({ window_start: "2026-11-01", window_end: null }), tEn, "2026-12-01", "en", 2026).windowLine,
  "On since 1 Nov \u00b7 no clear end in sight"
);
assert.equal(
  skyCompletesParts(channel({ window_start: null, window_end: "2027-05-27" }), tEn, "2026-12-01", "en", 2026).windowLine,
  "On for a long stretch \u00b7 through 27 May 2027."
);

// --- 3. CTA ---
assert.equal(translate("en", "today.skyCompletes.more"), "See {k} more in Sky deep dive");
assert.equal(translate("nl", "today.skyCompletes.more"), "Zie {k} meer in Sky deep dive");
assert.equal(translate("en", "today.skyCompletes.open"), "See it in Sky deep dive");
assert.equal(translate("nl", "today.skyCompletes.open"), "Zie het in Sky deep dive");
assert.equal(translate("en", "today.skyCompletes.more", { k: 2 }), "See 2 more in Sky deep dive");
assert.equal(translate("nl", "today.skyCompletes.more", { k: 2 }), "Zie 2 meer in Sky deep dive");
assert.match(completesBlock, /onOpenSkyDetails\("today-bridged-channels"\)/);
assert.match(completesBlock, /min-h-11/);
assert.match(completesBlock, /skyPick\.more > 0/);

// --- 4. alsoTodayLines de-dupe ---
const ch18 = channel({ gates: [1, 8], window_start: "2026-11-28" });
const moon62 = { key: "today.skyStory.moonMoved", params: { gate: 62 } };
const sun9 = { key: "today.skyStory.sunTurned", params: { gate: 9 } };
const centers = { key: "today.skyStory.tempCenters", params: { centers: "G, Heart" } };
const bridgeOn = { key: "today.skyStory.bridgeOn" };

assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: daily({ planet: "Moon", gate: 62, line: 3 }),
      parts: [moon62, sun9, bridgeOn, centers],
    }),
    tEn,
    { hasCompletes: true, bridgedChannels: [ch18], noveltyDay: "2026-11-28" }
  ),
  ["Sun and Earth turned to Gate 9.", "G and Heart are lit for today only."]
);

const moonKeys = [
  ["today.skyStory.moonMoved", { gate: 62 }],
  ["today.skyStory.moonInGateLine", { gate: 62, line: 3 }],
  ["today.skyStory.moonInGate", { gate: 62 }],
  ["today.skyStory.moonNewLine", { gate: 62, line: 3 }],
  ["today.skyStory.moonHolds", { label: "62.3" }],
  ["today.skyStory.moonInLabel", { label: "62" }],
];
for (const [key, params] of moonKeys) {
  assert.deepEqual(
    alsoTodayLines(
      indication({
        signal: daily({ planet: "Moon", gate: 62, line: 3 }),
        parts: [{ key, params }, sun9],
      }),
      tEn,
      { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
    ),
    ["Sun and Earth turned to Gate 9."],
    `drops ${key} when the Moon headline names that gate`
  );
}

assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: daily({ planet: "Sun", gate: 9, line: 1, source: "sun_gate" }),
      parts: [moon62, sun9],
    }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  )[0],
  "Moon moved to Gate 62.",
  "keeps the Moon line when the daily is Sun"
);
assert.equal(
  alsoTodayLines(
    indication({ signal: null, parts: [moon62] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  )[0],
  "Moon moved to Gate 62.",
  "keeps the Moon line when there is no daily"
);
assert.equal(
  alsoTodayLines(
    indication({
      signal: daily({ planet: "Moon", source: "moon_gate" }),
      parts: [moon62],
    }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  )[0],
  "Moon moved to Gate 62.",
  "keeps the Moon line when the headline is empty"
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: daily({ planet: "Moon", gate: 62, line: 3 }),
      parts: [{ key: "today.skyStory.moonMoved", params: { gate: 9 } }, sun9],
    }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ),
  ["Moon moved to Gate 9.", "Sun and Earth turned to Gate 9."],
  "keeps a Moon line about a different gate"
);

const withCleared = alsoTodayLines(
  indication({
    signal: daily({ planet: "Moon", gate: 62, line: 3 }),
    parts: [bridgeOn, { key: "today.skyStory.bridgeActive" }, { key: "today.skyStory.bridgeDay", params: { day: 3 } }, { key: "today.skyStory.bridgeCleared" }, sun9],
  }),
  tEn,
  { hasCompletes: true, bridgedChannels: [ch18], noveltyDay: "2026-11-28" }
);
assert.deepEqual(withCleared, ["Yesterday's bridge cleared.", "Sun and Earth turned to Gate 9."]);
assert.equal(withCleared.some((line) => /bridge/i.test(line) && !line.startsWith("Yesterday")), false);

assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: daily({ planet: "Sun", gate: 9, line: 1, source: "sun_gate" }),
      parts: [bridgeOn],
    }),
    tEn,
    { hasCompletes: false, bridgedChannels: [ch18], noveltyDay: "2026-11-28" }
  ),
  [`Channel 1-8 is on as a temporary bridge.`]
);
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [bridgeOn, sun9] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: "2026-11-28" }
  ),
  ["Sun and Earth turned to Gate 9."],
  "omits an unnamed bridge when gates cannot be resolved"
);
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [bridgeOn] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [channel({ gates: [8] })], noveltyDay: null }
  ),
  [],
  "omits an unnamed bridge when the channel has fewer than two gates"
);

const later = channel({ gates: [2, 14], name: "The Beat", window_start: "2026-11-01" });
const todayAnyKind = channel({
  gates: [1, 8],
  kind: "transit_transit",
  window_start: "2026-11-28",
});
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [{ key: "today.skyStory.bridgeDay", params: { day: 2 } }, { key: "today.skyStory.bridgeActive" }] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [later, todayAnyKind], noveltyDay: "2026-11-28" }
  ),
  [`Channel 1-8 is on as a temporary bridge.`],
  "one named line, preferring the channel that starts today, any kind"
);
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [bridgeOn] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [later, todayAnyKind], noveltyDay: "2026-11-01" }
  ),
  [`Channel 2-14 is on as a temporary bridge.`]
);

// --- 5. Catalog voice and retired sentences ---
assert.equal(translate("en", "today.skyStory.sunTurned", { gate: 9 }), "Sun and Earth turned to Gate 9.");
assert.equal(translate("nl", "today.skyStory.sunTurned", { gate: 9 }), "Zon en Aarde zijn naar Gate 9 gedraaid.");
assert.equal(
  translate("en", "today.skyStory.sunStill", { day: 4 }),
  "Sun and Earth are still in this theme: day 4."
);
assert.equal(translate("en", "today.skyStory.sunInGate", { gate: 9 }), "Sun and Earth in Gate 9.");
assert.equal(
  translate("en", "today.skyStory.day1SunTheme", { gate: 9 }),
  "Day 1 of this Sun and Earth theme (Gate 9)."
);
assert.equal(
  translate("en", "today.skyStory.holdSunTheme", { gate: 9 }),
  "Hold the same Sun and Earth Gate 9 theme."
);
assert.equal(translate("en", "today.skyStory.tempCenters", { centers: "G and Heart" }), "G and Heart are lit for today only.");
assert.equal(translate("nl", "today.skyStory.tempCenters", { centers: "G en Heart" }), "G en Heart zijn alleen vandaag belicht.");
assert.equal(translate("en", "today.skyStory.tempCentersOne", { center: "G" }), "G is lit for today only.");
assert.equal(translate("nl", "today.skyStory.tempCentersOne", { center: "G" }), "G is alleen vandaag belicht.");
assert.equal(translate("en", "today.inYourChart"), "In your chart today");
assert.equal(translate("nl", "today.inYourChart"), "In jouw chart vandaag");
assert.equal(translate("en", "today.alsoToday"), "Also today");
assert.equal(translate("nl", "today.alsoToday"), "Also today");
assert.equal(translate("en", "today.comingUp"), "Coming up");
assert.equal(translate("nl", "today.comingUp"), "Coming up");
assert.equal(
  translate("nl", "today.skyCompletes.line", { m: 1, a: 1, b: 8, name: "Inspiration", centerA: "Identity", centerB: "Throat" }),
  `De Gate 1 van vandaag maakt je Channel 1-8, Inspiration, compleet en verbindt Identity en Throat.`
);
assert.equal(translate("nl", "today.skyStory.moonInGateLine", { gate: 62, line: 3 }), "Maan in Gate 62 \u00b7 lijn 3.");
assert.equal(translate("nl", "today.skyStory.moonMoved", { gate: 62 }), "De Maan is naar Gate 62 getrokken.");
assert.equal(translate("nl", "today.skyStory.hangingPeek", { gate: 62, center: "Throat" }), "Hangende druk kijkt even mee bij Gate 62 (Throat).");
assert.equal(translate("nl", "today.skyStory.colouredByGate", { gate: 9 }), "Vandaag is gekleurd door Gate 9.");
assert.equal(
  translate("en", "today.skyStory.bridgeNamed", { a: 1, b: 8 }),
  `Channel 1-8 is on as a temporary bridge.`
);
assert.equal(
  translate("nl", "today.skyStory.bridgeNamed", { a: 1, b: 8 }),
  `Channel 1-8 staat vandaag aan als tijdelijke brug.`
);

assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [{ key: "today.skyStory.tempCenters", params: { centers: "Spleen" } }] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ),
  ["Spleen is lit for today only."]
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: null,
      parts: [{ key: "today.skyStory.tempCenters", params: { centers: "G, Heart, Spleen" } }],
    }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ),
  ["G and Heart and Spleen are lit for today only."]
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: null,
      parts: [{ key: "today.skyStory.tempCenters", params: { centers: "G, Heart" } }],
    }),
    tNl,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ),
  ["G en Heart zijn alleen vandaag belicht."]
);

const OLD_STRINGS = [
  "Sun/Earth theme turned to Gate",
  "Temporary center peeks",
  "A bridge flipped on today",
  "+{k} more in Sky details",
];
for (const file of ["todaySoul.en.ts", "todaySoul.nl.ts", "en.ts", "nl.ts"]) {
  const src = read(`src/lib/i18n/messages/${file}`);
  for (const old of OLD_STRINGS) {
    assert.equal(src.includes(old), false, `${file} still contains ${old}`);
  }
}
const keepers = [
  sun9,
  { key: "today.skyStory.colouredByGate", params: { gate: 9 } },
  { key: "today.skyStory.hangingPeek", params: { gate: 62, center: "Throat" } },
  { key: "today.skyStory.opens" },
  { key: "today.skyStory.day1Chapter" },
];
const capped = alsoTodayLines(
  indication({ signal: null, parts: keepers }),
  tEn,
  { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
);
assert.equal(capped.length, 4);
assert.equal(capped.includes("Day 1 of this sky chapter."), false, "does not pad or pull a fifth line");
assert.equal(
  alsoTodayLines(
    indication({ signal: null, parts: [sun9] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ).length,
  1
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: daily({ planet: "Moon", gate: 62, line: 3 }),
      parts: [moon62, bridgeOn],
    }),
    tEn,
    { hasCompletes: true, bridgedChannels: [ch18], noveltyDay: "2026-11-28" }
  ),
  []
);

const hangingLead = { key: "today.skyStory.hangingPeek", params: { gate: 1, center: "Throat" } };
const hangingOther = { key: "today.skyStory.hangingPeek", params: { gate: 62, center: "Throat" } };
const leadCtx = {
  hasCompletes: true,
  bridgedChannels: [ch18],
  noveltyDay: "2026-11-28",
  completesLeadGate: 1,
};
assert.deepEqual(
  alsoTodayLines(indication({ signal: null, parts: [hangingLead, sun9] }), tEn, leadCtx),
  ["Sun and Earth turned to Gate 9."],
  "drops hanging peek that names the completes lead gate and keeps Sun/Earth"
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: null,
      parts: [hangingLead, { key: "today.skyStory.tempCenters", params: { centers: "Spleen" } }],
    }),
    tEn,
    leadCtx
  ),
  ["Spleen is lit for today only."],
  "keeps other leftovers when hanging peek names the completes lead"
);
assert.deepEqual(
  alsoTodayLines(indication({ signal: null, parts: [hangingLead] }), tEn, leadCtx),
  [],
  "returns [] when hanging peek was the only leftover"
);
assert.deepEqual(
  alsoTodayLines(indication({ signal: null, parts: [hangingOther, sun9] }), tEn, leadCtx),
  ["Hanging pressure peeks at Gate 62 (Throat).", "Sun and Earth turned to Gate 9."],
  "keeps hanging peek when the gate differs"
);
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [hangingLead] }),
    tEn,
    { hasCompletes: true, bridgedChannels: [ch18], noveltyDay: "2026-11-28" }
  ),
  ["Hanging pressure peeks at Gate 1 (Throat)."],
  "keeps hanging peek when completesLeadGate is absent"
);
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [hangingLead] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null, completesLeadGate: null }
  ),
  ["Hanging pressure peeks at Gate 1 (Throat)."],
  "keeps hanging peek when there is no completes lead"
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: null,
      parts: [{ key: "today.skyStory.hangingPeek", params: { center: "Throat" } }],
    }),
    tEn,
    leadCtx
  ),
  ["Hanging pressure peeks at Gate {gate} (Throat)."],
  "keeps hanging peek when the gate param is missing"
);

// --- 6. Block order and untouched wiring ---
const moveOrder = [
  'data-testid="main-action"',
  'data-testid="today-sky-completes"',
  'data-testid="hd-fact-of-the-day"',
  'data-testid="hd-fact-text"',
  'data-testid="indication-disclaimer"',
];
let cursor = -1;
for (const id of moveOrder) {
  const at = todayInd.indexOf(id);
  assert.ok(at > cursor, `${id} stays in order`);
  cursor = at;
}
const skyOrder = [
  'data-testid="today-sky-block"',
  'data-testid="daily-signal"',
  'data-testid="sky-story"',
  'data-testid="today-coming-up"',
  'data-testid="sky-story-tomorrow"',
  'data-testid="today-upcoming-toggle"',
  'data-testid="vs-yesterday"',
];
cursor = -1;
for (const id of skyOrder) {
  const at = skyAhead.indexOf(id);
  assert.ok(at > cursor, `${id} stays in Sky deep dive order`);
  cursor = at;
}
assert.doesNotMatch(todayInd, /today-more-sky|today-show-up|today-when/);
assert.equal(todayInd.includes('data-testid="today-evening-close"'), false);
const comingAt = skyAhead.indexOf('data-testid="today-coming-up"');
const tomorrowAt = skyAhead.indexOf('data-testid="sky-story-tomorrow"');
assert.equal(
  (skyAhead.slice(comingAt, tomorrowAt).match(/data-testid=/g) || []).length,
  1,
  "today-coming-up is immediately before sky-story-tomorrow"
);
const comingTag = openingTag(skyAhead, 'data-testid="today-coming-up"');
const comingTokens = classTokens(comingTag);
assert.deepEqual(
  comingTokens.filter((token) => token !== "mb-1"),
  ["text-xs", "font-semibold", "tracking-wide", "text-fg-muted"]
);
assert.equal(comingTokens.includes("uppercase"), false);
assert.equal(comingTokens.includes("mb-1"), true);
assert.match(skyAhead, /t\("today\.comingUp"\)/);
assert.equal(todayInd.includes('data-testid="conditioning-caption"'), false);
assert.equal(todayInd.includes("conditioningCaptionFallback"), false);
assert.equal(todayInd.includes("conditioning_caption"), false);
assert.match(
  todayInd,
  /completesLeadGate: skyPick\?\.lead\.transit_gates\?\.\[0\] \?\? null/
);
assert.match(
  skyAhead,
  /completesLeadGate: skyPick\?\.lead\.transit_gates\?\.\[0\] \?\? null/
);

const ctaTokens = classTokens(openingTag(todayInd, 'data-testid="today-sky-completes-open"'));
for (const token of ["underline", "underline-offset-2", "min-h-11", "type-caption", "text-fg", "hover:underline"]) {
  assert.ok(ctaTokens.includes(token), `completes CTA opening tag includes ${token}`);
}

const detailsAt = transits.indexOf('data-testid="today-sky-details"');
const bodyAt = transits.indexOf('className="mt-4 space-y-4"', detailsAt);
const captionAt = transits.indexOf('data-testid="conditioning-caption"', bodyAt);
const sunAt = transits.indexOf('id="today-sun-earth"', bodyAt);
assert.ok(
  detailsAt > 0 && bodyAt > detailsAt && captionAt > bodyAt && sunAt > captionAt,
  "conditioning-caption stays inside today-sky-details, before Sun / Earth"
);
assert.ok(
  transits.indexOf("<TodaySkyAhead") > captionAt && transits.indexOf("<TodaySkyAhead") < sunAt,
  "today and the days ahead card sits after the update note and before Sun / Earth"
);
const quiet = transits.slice(Math.max(0, captionAt - 120), captionAt + 160);
assert.match(quiet, /type-caption text-fg-secondary/);
assert.match(quiet, /t\("today\.conditioningCaptionFallback"\)/);

let vsFrom = 0;
const vsSummaries = [];
while (true) {
  const at = skyAhead.indexOf('data-testid="vs-yesterday"', vsFrom);
  if (at < 0) break;
  const summaryAt = skyAhead.indexOf("<summary", at);
  assert.ok(summaryAt > at, "Vs yesterday summary follows its details");
  vsSummaries.push(classTokens(skyAhead.slice(summaryAt, skyAhead.indexOf(">", summaryAt) + 1)));
  vsFrom = at + 1;
}
assert.equal(vsSummaries.length, 1, "one Vs yesterday summary in Sky deep dive");
for (const tokens of vsSummaries) {
  assert.equal(tokens.includes("uppercase"), false, "Vs yesterday summary has no uppercase");
  for (const token of ["text-xs", "font-semibold", "tracking-wide", "text-fg-muted"]) {
    assert.ok(tokens.includes(token), `Vs yesterday summary keeps ${token}`);
  }
}
const toggleTokens = classTokens(openingTag(skyAhead, 'data-testid="today-upcoming-toggle"'));
assert.equal(toggleTokens.includes("uppercase"), false, "Next 7 days toggle has no uppercase");
for (const token of ["text-xs", "font-semibold", "tracking-wide", "text-fg-muted"]) {
  assert.ok(toggleTokens.includes(token), `Next 7 days toggle keeps ${token}`);
}
const factCall = todayInd.indexOf('{t("today.hdFactLabel")}');
const factOpen = todayInd.lastIndexOf("<p", factCall);
const factTokens = classTokens(todayInd.slice(factOpen, todayInd.indexOf(">", factCall) + 1));
assert.equal(factTokens.includes("uppercase"), false, "fact label has no uppercase");
assert.ok(factTokens.includes("type-chip"));
assert.ok(factTokens.includes("text-fg-secondary"));
const factTextAt = todayInd.indexOf('data-testid="hd-fact-text"');
const factTextOpen = todayInd.lastIndexOf("<p", factTextAt);
const factTextTag = todayInd.slice(factTextOpen, todayInd.indexOf(">", factTextAt) + 1);
assert.ok(
  factTextTag.includes('className="type-body text-fg display-serif"'),
  "fact sentence is type-body text-fg display-serif",
);
const factAsideTag = openingTag(todayInd, 'data-testid="hd-fact-of-the-day"');
const factAsideClass = factAsideTag.match(/className="([^"]*)"/);
assert.ok(factAsideClass, "fact aside has a className");
const factAsideTokens = factAsideClass[1].split(/\s+/);
for (const token of ["today-hd-fact", "rounded-2xl", "border", "bg-elevated"]) {
  assert.ok(factAsideTokens.includes(token), `fact aside includes ${token}`);
}
assert.equal(
  factAsideClass[1].includes("border-t border-border"),
  false,
  "fact aside is not a hairline section",
);
for (const banned of ["bg-sunken", "bg-growth", "today-move-achieved", "danger"]) {
  assert.equal(factAsideClass[1].includes(banned), false, `fact aside has no ${banned}`);
}
function detailsCloseFrom(src, markerAt) {
  const openAt = src.lastIndexOf("<details", markerAt);
  let depth = 0;
  const re = /<details\b|<\/details>/g;
  re.lastIndex = openAt;
  let match;
  while ((match = re.exec(src))) {
    if (match[0] === "</details>") {
      depth -= 1;
      if (depth === 0) return match.index;
    } else {
      depth += 1;
    }
  }
  return -1;
}
const factAt = todayInd.indexOf('data-testid="hd-fact-of-the-day"');
const whyAtFact = todayInd.indexOf('data-testid="main-action-why-details"');
assert.ok(whyAtFact > 0 && factAt > whyAtFact, "fact row sits below Why this");
assert.equal(todayInd.includes('data-testid="today-more-sky"'), false, "More sky is gone");
assert.equal(todayInd.includes('data-testid="today-show-up"'), false, "Show-up is gone from Today");
assert.equal(
  (todayInd.match(/data-testid="hd-fact-of-the-day"/g) || []).length,
  1,
  "fact is shown once"
);
assert.match(
  todayInd.slice(todayInd.lastIndexOf("<aside", factAt), factAt),
  /px-5/,
  "fact row uses the card horizontal padding"
);
assert.equal(todayInd.includes("createPortal"), false, "fact is not portaled into More sky");
assert.equal(todayInd.includes("factSlot"), false, "fact slot is gone from More sky");
const transitsPage = read("src/app/transits/page.tsx");
assert.equal(
  transitsPage.includes('"hd-fact-of-the-day"'),
  false,
  "a How to read jump to the fact does not open More sky"
);
assert.equal(todayInd.includes("today-more-sky"), false, "More sky branch is gone");
assert.equal(todayInd.includes(": vs.length > 0 ?"), false, "Vs yesterday fallback branch is gone");
assert.equal(todayInd.includes('data-testid="hd-fact-how-to-read"'), false, "bottom How to read is gone");
assert.equal(todayInd.includes("today.howToReadJump"), false, "today.howToReadJump is not rendered");
assert.equal(todayInd.includes("today-literacy-coach"), false, "Today in-page literacy chip is not painted");
assert.match(todayInd, /data-testid="today-first-filled-invite"/);
assert.match(read("src/components/Header.tsx"), /data-testid="nav-how-to-read"/);
const disclaimerAt = todayInd.indexOf('data-testid="indication-disclaimer"');
assert.ok(disclaimerAt > factTextAt, "disclaimer stays after the fact");
assert.equal(
  todayInd.lastIndexOf("data-testid="),
  disclaimerAt,
  "disclaimer is the last test id in TodayIndication",
);
const disclaimerOpen = todayInd.lastIndexOf("<p", disclaimerAt);
const disclaimerTokens = classTokens(
  todayInd.slice(disclaimerOpen, todayInd.indexOf(">", disclaimerAt) + 1),
);
for (const token of ["mt-6", "border-t", "border-border/40", "pt-4", "type-caption", "leading-relaxed", "text-fg-secondary"]) {
  assert.ok(disclaimerTokens.includes(token), `disclaimer keeps ${token}`);
}
const moveCall = todayInd.indexOf('{t("today.move")}');
const moveOpen = todayInd.lastIndexOf("<h3", moveCall);
assert.match(todayInd.slice(moveOpen, todayInd.indexOf(">", moveCall) + 1), /\buppercase\b/);
assert.equal(todayInd.includes('{t("today.newSignal")}'), false, "today.newSignal is not rendered");
assert.equal(todayInd.includes('data-testid="daily-signal-headline"'), false, "no repeated change-terms headline");
assert.equal(todayInd.includes("<Zap"), false, "no Zap beside a mid-page new-signal heading");
const signalAt = skyAhead.indexOf('id="today-new-signal"');
assert.ok(signalAt > 0, "cue wrapper keeps id=today-new-signal");
const signalTag = skyAhead.slice(skyAhead.lastIndexOf("<div", signalAt), skyAhead.indexOf(">", signalAt) + 1);
assert.match(signalTag, /data-testid="daily-signal"/, "cue wrapper keeps data-testid=daily-signal");
const bodyTag = openingTag(skyAhead, 'data-testid="daily-signal-body"');
assert.match(bodyTag, /\btext-sm\b/, "cue stays text-sm");
assert.match(bodyTag, /\btext-fg\b/, "cue stays text-fg");
assert.doesNotMatch(bodyTag, /type-statement|type-title|type-display/, "cue is not a Move-sentence style");
assert.match(skyAhead, /data-testid="daily-signal-body"[\s\S]{0,40}\{cueBody\}/, "daily-signal-body carries the cue");
assert.match(skyAhead, /alsoTodayLines\(/);
assert.match(skyAhead, /aria-labelledby="today-also-today"/);
assert.match(skyAhead, /data-testid="today-also-today"/);
assert.match(skyAhead, /t\("today\.alsoToday"\)/);
assert.doesNotMatch(todayInd, /aria-label=\{t\("today\.skyStory"\)\}/);
assert.match(read("src/lib/i18n/messages/en.ts"), /'today\.skyStory': 'Sky story'/);
assert.match(todayInd, /onHowToRead/);
assert.match(todayInd, /energy_space_slot/);
assert.match(todayInd, /localizeMove\(/);
assert.match(skyAhead, /localizeTomorrow\(/);
assert.equal(
  todayInd.split('className="text-2xl sm:text-[26px] leading-snug text-fg"').length - 1,
  1,
  "Move sentence uses the locked classes once"
);
assert.equal(todayInd.split('className="type-statement text-fg"').length - 1, 0);
assert.equal(todayInd.split("uppercase").length > 1, true);

// --- 6b. Gate-turn only when the Sun gate number changes; Earth is a sky pill ---
const novelty = read("../backend/app/checkin/novelty.py");
const storyStart = novelty.indexOf("def compute_sky_story");
const storyEnd = novelty.indexOf("def sky_notice_sun_moon");
const storyFn = novelty.slice(storyStart, storyEnd);
assert.match(storyFn, /sun_gate_changed = today\["sun_gate"\] != yest\["sun_gate"\]/);
assert.match(storyFn, /sun_line_changed = today\["sun_line"\] != yest\["sun_line"\]/);
const gateAt = storyFn.indexOf("if sun_gate_changed and sg is not None:");
const lineAt = storyFn.indexOf("elif sun_line_changed and sg is not None:");
const stillAt = storyFn.indexOf("elif sg is not None:");
assert.ok(gateAt > 0 && lineAt > gateAt && stillAt > lineAt, "Sun gate turn, line change, then still-theme");
const gateBranch = storyFn.slice(gateAt, lineAt);
const lineBranch = storyFn.slice(lineAt, stillAt);
assert.match(gateBranch, /"today\.skyStory\.sunTurned"/);
assert.doesNotMatch(gateBranch, /sunNewLine/);
assert.match(lineBranch, /"today\.skyStory\.sunNewLine"/);
assert.doesNotMatch(lineBranch, /sunTurned/);
assert.doesNotMatch(lineBranch, /turned/);
assert.equal(storyFn.split("today.skyStory.sunTurned").length - 1, 1);
assert.equal(
  translate("en", "today.skyStory.sunNewLine", { gate: 9, line: 3 }),
  "Sun still Gate 9, now line 3."
);
assert.equal(
  translate("nl", "today.skyStory.sunNewLine", { gate: 9, line: 3 }),
  "Zon blijft Gate 9, nu lijn 3."
);
assert.equal(
  translate("en", "today.skyStory.sunNewLine", { gate: 9, line: 3 }).toLowerCase().includes("turned"),
  false
);
assert.deepEqual(
  alsoTodayLines(
    indication({
      signal: null,
      parts: [{ key: "today.skyStory.sunNewLine", params: { gate: 9, line: 3 } }],
    }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ),
  ["Sun still Gate 9, now line 3."],
  "a Sun line-only part does not render sunTurned"
);
assert.deepEqual(
  alsoTodayLines(
    indication({ signal: null, parts: [sun9] }),
    tEn,
    { hasCompletes: false, bridgedChannels: [], noveltyDay: null }
  ),
  ["Sun and Earth turned to Gate 9."],
  "a true Sun gate turn still renders sunTurned"
);
assert.match(novelty, /"field": "earth"/);
assert.match(skyAhead, /d\.field === "earth"/);
assert.match(read("src/lib/vsYesterdayDisplay.ts"), /"earth"/);
assert.equal(translate("en", "vs.earth", { from: "16.2", to: "16.3" }), "Earth 16.2 → 16.3");
assert.equal(translate("nl", "vs.earth", { from: "16.2", to: "16.3" }), "Aarde 16.2 → 16.3");
assert.equal(vsYesterdayHasSkyChange([{ field: "earth", from: "16.2", to: "16.3" }]), true);
assert.equal(vsYesterdayHasSkyChange([{ field: "energy", from: "3", to: "4" }]), false);

// --- 7. displayCenter, frozen graph files, and novelty. ChartBodygraph is re-pinned for the bridge glow plus the Share header slot. ---
assert.equal(displayCenter("G"), "G / Identity");
assert.equal(displayCenter("Heart"), "Ego / Heart");
assert.equal(
  sha(read("src/components/BodyGraph.tsx")),
  "1757ed4ea021ab269686d057241403b59a5c6c3240b11536f729f3c083fe1184"
);
assert.equal(
  sha(read("src/lib/bodygraphGeometry.ts")),
  "cc8c5433776ee2e8758f95f868597a5821f8077eec8a92ec7bcb6cad15f1b743"
);
// ChartBodygraph pin moved for the merge of official #205 Incarnation Cross / Variable arrows with Today's sky marks.
assert.equal(
  sha(read("src/components/ChartBodygraph.tsx")),
  "03b79f23686034485208a3b99abcf990b90c94845143bae8d59554749d5eafa1"
);
// Pin lifted for completion_counts_for_novelty (midnight–07:00 uniqueness). Sky copy is unchanged.
assert.equal(
  sha(read("../backend/app/checkin/novelty.py")),
  "b95b93cfa2b69a2c89cfc6c47092255995f634aaf0015741eda279949ebccd7b"
);

const pkg = read("package.json");
const script = '"assert:today-signal-structure": "npx tsx scripts/assert-today-signal-structure.mjs"';
assert.equal(pkg.split(script).length - 1, 1, "one assert:today-signal-structure script");
const ids = [...pkg.matchAll(/"(assert:[^"]+)"/g)].map((match) => match[1]);
const dupes = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual(dupes, []);

console.log("PASS assert-today-signal-structure");
