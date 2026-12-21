/**
 * Today card sky-bridge highlight.
 * Run: npx tsx scripts/assert-today-sky-bridge-highlight.mjs
 *
 * Pins placement, visible string shape, the just-for-today qualifier,
 * and the tap that opens Sky details on the bridge row.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  skyBridgeHighlightChannels,
  skyBridgeHighlightGroupedChip,
  skyBridgeHighlightGroupedLabel,
  skyBridgeHighlightJustForToday,
  skyBridgeHighlightLabel,
  skyCompletesParts,
} from "../src/lib/bridgedChannels.ts";
import { translate } from "../src/lib/i18n/I18nProvider.tsx";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

function valueOf(src, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const startRe = new RegExp(`['"]${escaped}['"]\\s*:\\s*`);
  const m = startRe.exec(src);
  assert.ok(m, `missing value for ${key}`);
  const q = src[m.index + m[0].length];
  assert.ok(q === "'" || q === '"', `bad quote for ${key}`);
  let i = m.index + m[0].length + 1;
  let out = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      out += src[i + 1] ?? "";
      i += 2;
      continue;
    }
    if (ch === q) break;
    out += ch;
    i += 1;
  }
  return out;
}

function sliceAround(src, needle, before = 0, after = 800) {
  const idx = src.indexOf(needle);
  assert.ok(idx >= 0, `missing ${needle}`);
  return src.slice(Math.max(0, idx - before), idx + after);
}

const todayInd = read("src/components/TodayIndication.tsx");
const transitsPage = read("src/app/transits/page.tsx");
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");
const deSoul = read("src/lib/i18n/messages/todaySoul.de.ts");
const esSoul = read("src/lib/i18n/messages/todaySoul.es.ts");
const frSoul = read("src/lib/i18n/messages/todaySoul.fr.ts");

const highlightIdx = todayInd.indexOf('data-testid="today-sky-bridge-highlights"');
const weatherIdx = todayInd.indexOf('data-testid="main-action-weather-meaning"');
const whyIdx = todayInd.indexOf('data-testid="main-action-why-details"');
const statusIdx = todayInd.indexOf('data-testid="main-action-status"');
const moveIdx = todayInd.indexOf('data-testid="main-action-text"');
assert.ok(moveIdx > 0 && highlightIdx > moveIdx, "bridge highlight stays on the Move");
assert.equal(todayInd.includes('data-testid="today-change-line"'), false, "change line leaves the Move face");
assert.ok(highlightIdx > statusIdx, "highlight is after the supporting line");
assert.ok(highlightIdx > weatherIdx, "highlight is after the standing weather line");
assert.ok(highlightIdx < whyIdx, "highlight is before Why this");
assert.match(
  todayInd,
  /skyBridgeHighlights\.length === 1/,
  "one chip keeps the current Move highlight"
);
assert.match(
  todayInd,
  /skyBridgeHighlights\.length > 1/,
  "two or more chips use the grouped Move highlight"
);
assert.match(todayInd, /text-sm text-fg-secondary/, "standing weather line stays smaller secondary text");
assert.match(todayInd, /skyBridgeHighlightChannels\(/, "highlight uses the start-today Completes set");
const highlightBlock = sliceAround(todayInd, 'data-testid="today-sky-bridge-highlights"', 0, 4200);
assert.match(highlightBlock, /min-h-11/, "highlight hit target is min-h-11");
assert.match(highlightBlock, /bg-growth-soft/, "highlight is a sage wash");
assert.match(highlightBlock, /rounded-lg/, "highlight is a compact chip");
assert.match(highlightBlock, /skyBridgeHighlightLabel\(/, "one chip text comes from the chip label");
assert.match(
  highlightBlock,
  /onOpenSkyDetails\(bridgeChannelTestId\(channel\.gates\)\)/,
  "tap opens Sky details on that bridge row"
);
const highlightButton = highlightBlock.slice(
  highlightBlock.indexOf("<button"),
  highlightBlock.indexOf("</button>")
);
assert.doesNotMatch(highlightButton, /aria-label/, "accessible name is the visible text");
assert.match(highlightButton, /\{label\}/, "one chip button children are the visible label");
assert.doesNotMatch(highlightBlock, /today\.skyCompletes\.justForToday/, "chip does not reuse the Completes sentence");
assert.doesNotMatch(highlightBlock, /today\.skyCompletes\.line/, "chip does not reuse the Completes line");
assert.match(highlightBlock, /<button/, "highlight is a button");
assert.match(highlightBlock, /data-grouped="true"/, "two or more chips sit in one grouped panel");
assert.match(highlightBlock, /skyBridgeHighlightGroupedLabel\(/, "grouped chips say the phrase once");
assert.match(highlightBlock, /uppercase/, "grouped label is uppercase by style");
assert.match(highlightBlock, /flex flex-wrap/, "grouped chips sit side by side and wrap");
assert.match(highlightBlock, /skyBridgeHighlightGroupedChip\(/, "grouped chips show the theme name");
assert.match(highlightBlock, /\{chip\.name\}/, "grouped chip visible text starts with the theme name");
assert.match(highlightBlock, /\{chip\.suffix\}/, "grouped just for today suffix stays on its chip");
assert.match(highlightBlock, /text-fg-muted/, "grouped just for today suffix is muted");
const groupedButtons = highlightBlock.split("<button").slice(2);
assert.ok(groupedButtons.length >= 1, "grouped chips stay buttons");
for (const groupedButton of groupedButtons) {
  const body = groupedButton.slice(0, groupedButton.indexOf("</button>"));
  assert.match(
    body,
    /onOpenSkyDetails\(bridgeChannelTestId\(channel\.gates\)\)/,
    "each grouped chip still opens its own bridge"
  );
  assert.doesNotMatch(body, /skyBridgeHighlightLabel\(/, "grouped chips do not repeat the full phrase");
}

assert.equal(valueOf(enSoul, "today.skyBridgeHighlight.line"), "In your chart today: {name}");
assert.equal(valueOf(enSoul, "today.skyBridgeHighlight.justForToday"), "[just for today]");
assert.equal(valueOf(enSoul, "today.skyBridgeHighlight.groupedLabel"), "In your chart today");
assert.equal(valueOf(enSoul, "today.skyBridgeHighlight.groupedJustForToday"), "just for today");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.line"), "Vandaag in je chart: {name}");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.justForToday"), "[Alleen voor vandaag]");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.groupedLabel"), "Vandaag in je chart");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.groupedJustForToday"), "alleen voor vandaag");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.groupedLabel").includes("chart"), true);
assert.equal(valueOf(enSoul, "today.skyCompletes.justForToday"), "Just for today.");
assert.equal(valueOf(nlSoul, "today.skyCompletes.justForToday"), "Alleen voor vandaag.");
assert.equal(valueOf(enSoul, "today.skyCompletes.startedToday").includes("Today, sky Gate"), true);
assert.equal(deSoul.includes("today.skyBridgeHighlight."), false, "de catalog stays unchanged");
assert.equal(esSoul.includes("today.skyBridgeHighlight."), false, "es catalog stays unchanged");
assert.equal(frSoul.includes("today.skyBridgeHighlight."), false, "fr catalog stays unchanged");
for (const key of [
  "today.skyBridgeHighlight.line",
  "today.skyBridgeHighlight.justForToday",
  "today.skyBridgeHighlight.groupedLabel",
  "today.skyBridgeHighlight.groupedJustForToday",
]) {
  for (const [loc, src] of [["en", enSoul], ["nl", nlSoul]]) {
    const text = valueOf(src, key);
    assert.doesNotMatch(text, /[\u2010-\u2015\u2212\u2018\u2019]/, `${loc} ${key} has no typographic dash or apostrophe`);
    assert.doesNotMatch(text, /\[[^\]]*\./, `${loc} ${key} has no period inside brackets`);
  }
}

function highlightChannel(partial) {
  return {
    gates: [44, 26],
    name: "Surrender",
    centers: ["Heart", "Spleen"],
    natal_gates: [26],
    transit_gates: [44],
    transit_planets: [{ name: "Moon", gate: 44, line: 3 }],
    kind: "hanging",
    window_start: "2026-12-06",
    window_end: "2026-12-06",
    ...partial,
  };
}

const day = "2026-12-06";
const justToday = highlightChannel({});
const continues = highlightChannel({
  gates: [1, 8],
  name: "Inspiration",
  centers: ["G", "Throat"],
  natal_gates: [1],
  transit_gates: [8],
  window_end: "2026-12-12",
});
const startedEarlier = highlightChannel({
  gates: [10, 20],
  name: "Awakening",
  centers: ["G", "Throat"],
  natal_gates: [10],
  transit_gates: [20],
  window_start: "2026-12-01",
  window_end: "2026-12-06",
});
const noEnd = highlightChannel({
  gates: [13, 33],
  name: "The Prodigal",
  centers: ["G", "Throat"],
  natal_gates: [13],
  transit_gates: [33],
  window_end: null,
});
const skyBoth = highlightChannel({
  gates: [23, 43],
  name: "Structuring",
  kind: "transit_transit",
  natal_gates: [],
  transit_gates: [23],
  centers: ["Ajna", "Throat"],
});
const thinCenters = highlightChannel({
  gates: [2, 14],
  name: "The Beat",
  centers: ["Sacral"],
  natal_gates: [2],
  transit_gates: [14],
});

assert.equal(skyBridgeHighlightJustForToday(justToday, day), true);
assert.equal(skyBridgeHighlightJustForToday(continues, day), false);
assert.equal(skyBridgeHighlightJustForToday(startedEarlier, day), false);
assert.equal(skyBridgeHighlightJustForToday(noEnd, day), false);
assert.equal(skyBridgeHighlightJustForToday(justToday, "not-a-day"), false);
assert.deepEqual(
  skyBridgeHighlightChannels(
    [startedEarlier, justToday, continues, skyBoth, noEnd, thinCenters],
    day
  ).map((channel) => channel.name),
  ["Surrender", "Inspiration", "The Prodigal"],
  "one chip per start-today personal completion, Completes payload order"
);
assert.deepEqual(skyBridgeHighlightChannels([startedEarlier], day), []);
assert.deepEqual(skyBridgeHighlightChannels([justToday], null), []);
assert.deepEqual(skyBridgeHighlightChannels([], day), []);

const tEn = (key, vars) => translate("en", key, vars);
const tNl = (key, vars) => translate("nl", key, vars);
assert.equal(
  skyBridgeHighlightLabel(justToday, day, tEn),
  "In your chart today: Surrender [just for today]"
);
assert.equal(
  skyBridgeHighlightLabel(justToday, day, tNl),
  "Vandaag in je chart: Surrender [Alleen voor vandaag]"
);
assert.equal(skyBridgeHighlightLabel(continues, day, tEn), "In your chart today: Inspiration");
assert.equal(skyBridgeHighlightLabel(continues, day, tNl), "Vandaag in je chart: Inspiration");
assert.equal(skyBridgeHighlightLabel(noEnd, day, tNl), "Vandaag in je chart: The Prodigal");
assert.equal(skyCompletesParts(justToday, tEn, day, "en", 2026).windowLine, "Just for today.");
assert.equal(
  skyCompletesParts(justToday, tNl, day, "nl", 2026).windowLine,
  "Alleen voor vandaag."
);
assert.equal(
  skyCompletesParts(continues, tEn, day, "en", 2026).windowLine.startsWith("On through "),
  true
);
assert.notEqual(
  skyCompletesParts(justToday, tEn, day, "en", 2026).windowLine,
  skyBridgeHighlightLabel(justToday, day, tEn)
);
assert.doesNotMatch(skyBridgeHighlightLabel(justToday, day, tEn), /always on/i);
assert.doesNotMatch(skyBridgeHighlightLabel(justToday, day, tNl), /altijd aan/i);
assert.doesNotMatch(skyBridgeHighlightLabel(justToday, day, tEn), /[\u2010-\u2015\u2212]/);

assert.equal(skyBridgeHighlightGroupedLabel(tEn), "In your chart today");
assert.equal(skyBridgeHighlightGroupedLabel(tNl), "Vandaag in je chart");
assert.deepEqual(skyBridgeHighlightGroupedChip(justToday, day, tEn), {
  name: "Surrender",
  suffix: "· just for today",
});
assert.deepEqual(skyBridgeHighlightGroupedChip(justToday, day, tNl), {
  name: "Surrender",
  suffix: "· alleen voor vandaag",
});
assert.deepEqual(skyBridgeHighlightGroupedChip(continues, day, tEn), {
  name: "Inspiration",
  suffix: null,
});
assert.deepEqual(skyBridgeHighlightGroupedChip(continues, day, tNl), {
  name: "Inspiration",
  suffix: null,
});
assert.equal(skyBridgeHighlightGroupedChip(justToday, day, tEn).name.includes("In your chart today"), false);
assert.equal(skyBridgeHighlightGroupedChip(justToday, day, tNl).name.includes("Vandaag in je chart"), false);
assert.doesNotMatch(skyBridgeHighlightGroupedChip(justToday, day, tEn).suffix, /\[|\]/);
assert.doesNotMatch(skyBridgeHighlightGroupedChip(justToday, day, tNl).suffix, /\[|\]/);
assert.doesNotMatch(skyBridgeHighlightGroupedLabel(tEn), /[\u2010-\u2015\u2212]/);
assert.doesNotMatch(skyBridgeHighlightGroupedLabel(tNl), /[\u2010-\u2015\u2212]/);
assert.doesNotMatch(skyBridgeHighlightGroupedChip(justToday, day, tEn).suffix, /[\u2010-\u2015\u2212]/);
assert.doesNotMatch(skyBridgeHighlightGroupedChip(justToday, day, tNl).suffix, /[\u2010-\u2015\u2212]/);

assert.match(
  transitsPage,
  /SKY_DETAILS_JUMP_IDS\.has\(targetId\) \|\| isBridgedChannelRowTarget\(targetId\)/,
  "row target opens Sky deep dive"
);
assert.match(transitsPage, /persistSkyDetailsOpen\(true\)/, "open state persists the same way");
assert.match(transitsPage, /hd-biohack:today-sky-details-open:/, "same open-state storage key");
assert.match(
  transitsPage,
  /if \(isBridgedChannelRowTarget\(targetId\)\) \{\s*scrollToTodaySection\("today-bridged-channels"\);/,
  "missing row falls back to the bridged list"
);
assert.match(transitsPage, /id=\{bridgeChannelTestId\(c\.gates\)\}/, "row id reuses the test id helper");
assert.match(
  transitsPage,
  /return \/\^today-bridged-channel-\\d\+\(\?:-\\d\+\)\+\$\//,
  "row target matches the bridge slug id"
);
const listIdx = transitsPage.indexOf('id="today-bridged-channels"');
const listBlock = transitsPage.slice(listIdx, transitsPage.indexOf('id="today-newly-defined"', listIdx));
assert.match(listBlock, /\{c\.name\}/, "Sky details row title stays the channel name");
assert.doesNotMatch(listBlock, /just for today|Alleen voor vandaag/i, "Sky details row copy is unchanged");

console.log("assert-today-sky-bridge-highlight: ok");
