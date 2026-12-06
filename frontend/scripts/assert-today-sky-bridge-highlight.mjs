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

const changeIdx = todayInd.indexOf('data-testid="today-change-line"');
const highlightIdx = todayInd.indexOf('data-testid="today-sky-bridge-highlights"');
const cueIdx = todayInd.indexOf('data-testid="daily-signal"');
const weatherIdx = todayInd.indexOf('data-testid="main-action-weather-meaning"');
const whyIdx = todayInd.indexOf('data-testid="main-action-why-details"');
const statusIdx = todayInd.indexOf('data-testid="main-action-status"');
const moveIdx = todayInd.indexOf('data-testid="main-action-text"');
assert.ok(moveIdx > 0 && changeIdx > moveIdx, "change line stays after the Move");
assert.ok(highlightIdx > changeIdx, "highlight is after the change-line opener");
assert.ok(highlightIdx > cueIdx, "highlight is after the pattern cue");
assert.ok(highlightIdx < statusIdx, "highlight is before the Energy/Space aside");
assert.ok(highlightIdx < weatherIdx, "highlight is before the temporary-center weather line");
assert.ok(highlightIdx < whyIdx, "highlight is before Why this");
assert.match(
  todayInd,
  /moveText \|\| cueBody \|\| skyBridgeHighlights\.length > 0/,
  "missing change-line content still keeps the slot before the weather line"
);
assert.equal(
  (todayInd.match(/className="col-span-2 row-start-4 w-full text-sm font-normal text-fg"/g) || []).length,
  3,
  "weather line markup stays on row 4"
);
assert.match(todayInd, /skyBridgeHighlightChannels\(/, "highlight uses the start-today Completes set");
const highlightBlock = sliceAround(todayInd, 'data-testid="today-sky-bridge-highlights"', 0, 1600);
assert.match(highlightBlock, /min-h-11/, "highlight hit target is min-h-11");
assert.match(highlightBlock, /bg-growth-soft/, "highlight is a sage wash");
assert.match(highlightBlock, /rounded-lg/, "highlight is a compact chip");
assert.match(highlightBlock, /skyBridgeHighlightLabel\(/, "highlight text comes from the chip label");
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
assert.match(highlightButton, /\{label\}/, "button children are the visible label");
assert.doesNotMatch(highlightBlock, /today\.skyCompletes\.justForToday/, "chip does not reuse the Completes sentence");
assert.doesNotMatch(highlightBlock, /today\.skyCompletes\.line/, "chip does not reuse the Completes line");
assert.match(highlightBlock, /<button/, "highlight is a button");

assert.equal(valueOf(enSoul, "today.skyBridgeHighlight.line"), "{name} (Bridge {a}-{b})");
assert.equal(valueOf(enSoul, "today.skyBridgeHighlight.justForToday"), "[just for today]");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.line"), "{name} (Bridge {a}-{b})");
assert.equal(valueOf(nlSoul, "today.skyBridgeHighlight.justForToday"), "[Alleen voor vandaag]");
assert.equal(valueOf(enSoul, "today.skyCompletes.justForToday"), "Just for today.");
assert.equal(valueOf(nlSoul, "today.skyCompletes.justForToday"), "Alleen voor vandaag.");
assert.equal(valueOf(enSoul, "today.skyCompletes.startedToday").includes("Today, sky Gate"), true);
assert.equal(deSoul.includes("today.skyBridgeHighlight."), false, "de catalog stays unchanged");
assert.equal(esSoul.includes("today.skyBridgeHighlight."), false, "es catalog stays unchanged");
assert.equal(frSoul.includes("today.skyBridgeHighlight."), false, "fr catalog stays unchanged");
for (const key of ["today.skyBridgeHighlight.line", "today.skyBridgeHighlight.justForToday"]) {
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
  "Surrender (Bridge 26-44) [just for today]"
);
assert.equal(
  skyBridgeHighlightLabel(justToday, day, tNl),
  "Surrender (Bridge 26-44) [Alleen voor vandaag]"
);
assert.equal(skyBridgeHighlightLabel(continues, day, tEn), "Inspiration (Bridge 1-8)");
assert.equal(skyBridgeHighlightLabel(continues, day, tNl), "Inspiration (Bridge 1-8)");
assert.equal(skyBridgeHighlightLabel(noEnd, day, tNl), "The Prodigal (Bridge 13-33)");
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

assert.match(
  transitsPage,
  /SKY_DETAILS_JUMP_IDS\.has\(targetId\) \|\| isBridgedChannelRowTarget\(targetId\)/,
  "row target opens Sky details"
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
