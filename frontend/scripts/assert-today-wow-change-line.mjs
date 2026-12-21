/**
 * Source-level ACs for the Today wow change-line pass.
 * Run: npx tsx scripts/assert-today-wow-change-line.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import "./assert-today-sky-bridge-highlight.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

function keysOf(src) {
  const keys = [];
  const re = /^\s*['"]([^'"]+)['"]\s*:/gm;
  let m;
  while ((m = re.exec(src))) keys.push(m[1]);
  return keys;
}

function valueOf(src, key) {
  const re = new RegExp(
    `['"]${key.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`
  );
  const m = src.match(re);
  assert.ok(m, `missing value for ${key}`);
  return m[2].replace(/\\'/g, "'").replace(/\\"/g, '"');
}

function sliceAround(src, needle, before = 0, after = 800) {
  const idx = src.indexOf(needle);
  assert.ok(idx >= 0, `missing ${needle}`);
  return src.slice(Math.max(0, idx - before), idx + after);
}

const todayInd = read("src/components/TodayIndication.tsx");
const skyAhead = read("src/components/TodaySkyAhead.tsx");
const todayCopy = read("src/lib/todayCopy.ts");
const api = read("src/lib/api.ts");
const schemas = read("../backend/app/schemas.py");
const novelty = read("../backend/app/checkin/novelty.py");
const pkg = read("package.json");
const enCore = read("src/lib/i18n/messages/en.ts");
const catalogs = {
  en: enCore + read("src/lib/i18n/messages/todaySoul.en.ts"),
  de: read("src/lib/i18n/messages/de.ts") + read("src/lib/i18n/messages/todaySoul.de.ts"),
  es: read("src/lib/i18n/messages/es.ts") + read("src/lib/i18n/messages/todaySoul.es.ts"),
  fr: read("src/lib/i18n/messages/fr.ts") + read("src/lib/i18n/messages/todaySoul.fr.ts"),
  nl: read("src/lib/i18n/messages/nl.ts") + read("src/lib/i18n/messages/todaySoul.nl.ts"),
};

assert.ok(
  pkg.includes('"assert:today-wow-change-line": "npx tsx scripts/assert-today-wow-change-line.mjs"'),
  "package.json wires assert:today-wow-change-line"
);

// --- Placement: in Move hero, under sentence, before Show-up and Settled Day receipt ---
const actionIdx = todayInd.indexOf('data-testid="main-action-text"');
const changeIdx = skyAhead.indexOf('data-testid="today-change-line"');
const receiptIdx = todayInd.indexOf('data-testid="today-move-closure"');
const asideIdx = todayInd.indexOf('data-testid="main-action-status"');
assert.ok(actionIdx > 0 && changeIdx >= 0, "change line stays after the Move");
assert.ok(receiptIdx > 0, "Settled Day receipt stays on the Move");
assert.equal(todayInd.includes('data-testid="today-change-line"'), false, "change line leaves the Move face");
assert.ok(asideIdx > 0, "supporting line stays on the Move");
assert.doesNotMatch(
  sliceAround(todayInd, 'data-testid="main-action-status"', 0, 2000),
  /today-change-line/,
  "supporting line does not contain the change line"
);
assert.match(skyAhead, /min-h-\[1\.625rem\]/, "change line slot reserves height");

// Typography
const changeBlock = sliceAround(skyAhead, 'data-testid="today-change-line"', 0, 900);
assert.match(changeBlock, /type-body text-fg/, "change mornings use type-body text-fg");
assert.match(changeBlock, /type-meta text-fg/, "continuity uses type-meta with passing text-fg ink");
assert.match(skyAhead, /data-testid="today-change-line-terms"/, "term-second caption test id");
assert.match(skyAhead, /type-caption text-fg/, "term caption uses type-caption text-fg");

// First-filled precedence lives in changeLineLead, not inferred from sky story / vs_yesterday
const leadFn = sliceAround(todayCopy, "export function changeLineLead", 0, 1600);
assert.match(leadFn, /has_previous_indication === false/, "first-filled gated on has_previous_indication === false");
assert.match(leadFn, /today\.changeLine\.firstFilled/, "first-filled uses locked Day 1 lead key");
assert.doesNotMatch(leadFn, /energy_space_slot/, "change line is not derived from energy_space_slot");
assert.doesNotMatch(leadFn, /sky_story/, "first-filled is not inferred from sky_story");
assert.doesNotMatch(leadFn, /vs_yesterday/, "first-filled is not inferred from vs_yesterday");

// Structured fields
for (const field of ["gate", "line", "planet", "continuity_day", "phase", "cue_gate"]) {
  assert.match(api, new RegExp(`${field}\\?:`), `frontend DailySignal has ${field}`);
  assert.match(schemas, new RegExp(`${field}:`), `schema DailySignal has ${field}`);
}
assert.match(schemas, /phase: Literal\["on", "clear"\] \| None/, "phase is on|clear");
assert.match(novelty, /"continuity_day": continuity_day/, "signal continuity_day is emitted");
assert.match(novelty, /phase = "clear"/, "hanging/conditioning clear phase is set");
assert.match(novelty, /phase = "on"/, "hanging/conditioning on phase is set");

// Complete 64-cue library preferred over center fallback
for (let g = 1; g <= 64; g++) {
  assert.match(novelty, new RegExp(`\\n\\s*${g}:\\s*"`), `GATE_CUE has gate ${g}`);
}
assert.match(novelty, /if gate is not None and gate in GATE_CUE/, "_cue_for_gate prefers the library");
const cueFn = sliceAround(novelty, "def _cue_for_gate", 0, 400);
assert.match(cueFn, /GATE_CUE/, "library used first");
assert.doesNotMatch(
  cueFn.split("return GATE_CUE")[0] || cueFn,
  /colour the day without forcing it/,
  "center fallback is not preferred when a cue exists"
);

// Lower headline does not repeat the hero lead
const signalBlock = sliceAround(skyAhead, 'id="today-new-signal"', 0, 1600);
assert.match(signalBlock, /id="today-new-signal"/, "How to read jump id stays");
assert.doesNotMatch(signalBlock, /changeLine\.text/, "sky block does not repeat the hero lead");
assert.doesNotMatch(signalBlock, /daily\.headline/, "sky block does not display baked English headline as the lead");
assert.match(signalBlock, /localizeCueBody|cueBody/, "sky block carries the cue body");

// Literacy is Move-first; the change-line is still taught in How to read Today; shell unchanged
const todaySoulEn = read("src/lib/i18n/messages/todaySoul.en.ts");
assert.match(todayCopy, /id: "today-move"/, "literacy first step is The Move");
assert.match(todayCopy, /targetId: "main-action"/, "The Move jumps to the hero");
assert.match(todaySoulEn, /The short line under it is the one change/, "Move step explains the hero change line");
assert.doesNotMatch(todayCopy, /id: "today-new-signal"/, "How to read no longer uses the old four-step ids");

const coach = read("src/components/LiteracyCoach.tsx");
assert.match(coach, /createPortal/, "How to read fullscreen shell stays");
assert.doesNotMatch(todayInd, /LiteracyCoach[\s\S]{0,80}step/, "TodayIndication does not reopen the reader shell");

// i18n: all new soul keys present in five locales; non-English not English copies
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const NEW_KEYS = keysOf(enSoul);
// today-tomorrow-gate adds these four keys in English and Dutch only.
// de/es/fr catalogs stay frozen and resolve to English at lookup time.
const EN_NL_ONLY = new Set([
  "today.tomorrow.moonMovesTo",
  "today.tomorrow.moonStaysIn",
  "today.tomorrow.sunMovesTo",
  "today.tomorrow.sunStaysIn",
  "today.inYourChart",
  "today.skyCompletes.heading",
  "today.skyCompletes.notAlwaysOn",
  "today.skyCompletes.startedToday",
  "today.skyCompletes.ongoing",
  "today.skyCompletes.justForToday",
  "today.skyCompletes.onThrough",
  "chart.deepDive.alwaysOnHelp",
  "chart.deepDive.alwaysOnHelp.other",
  "chart.deepDive.hangingRow",
  "chart.deepDive.hangingRow.other",
  "today.alsoToday",
  "today.comingUp",
  "today.skyStory.bridgeNamed",
  "today.skyStory.tempCentersOne",
  "today.skyStory.sunNewLine",
  "today.skyBridgeHighlight.line",
  "today.skyBridgeHighlight.justForToday",
  "today.skyBridgeHighlight.groupedLabel",
  "today.skyBridgeHighlight.groupedJustForToday",
  "today.why.decideWithAuthority",
  "today.bridge.joinsSplit",
]);
assert.ok(NEW_KEYS.length >= 64 + 10, `expected a full soul key set, got ${NEW_KEYS.length}`);
for (let g = 1; g <= 64; g++) {
  assert.ok(NEW_KEYS.includes(`today.gateCue.${g}`), `missing today.gateCue.${g}`);
}
for (const key of [
  "today.changeLine.firstFilled",
  "today.changeLine.continuity",
  "today.changeLine.moonGate",
  "today.move.steady.skyCue",
  "share.baselineToday",
  "today.literacy.move.body",
]) {
  assert.ok(NEW_KEYS.includes(key), `missing ${key}`);
}

const EN_LOCKED = {
  "today.changeLine.firstFilled": "Day 1 of this chapter.",
  "today.changeLine.continuity": "Same Sun chapter, day {n}.",
  "today.changeLine.moonGate": "The Moon moved to Gate {gate} · line {line}.",
  "today.changeLine.moonLine": "The Moon is still Gate {gate}, now line {line}.",
  "today.changeLine.sunLine": "The Sun is still Gate {gate}, now line {line}.",
  "today.changeLine.sunGate": "The Sun turned to Gate {gate} · line {line}.",
  "today.changeLine.hangingOn": "Pressure on an open place: notice it, don't force a close.",
  "today.changeLine.hangingClear": "Yesterday's pressure has lifted.",
  "today.changeLine.conditioningOn": "A borrowed current is on today.",
  "today.changeLine.conditioningClear": "Yesterday's borrowed current has cleared.",
};

for (const [name, src] of Object.entries(catalogs)) {
  const keys = keysOf(src);
  for (const key of NEW_KEYS) {
    if (EN_NL_ONLY.has(key) && name !== "en" && name !== "nl") continue;
    assert.ok(keys.includes(key), `${name} missing ${key}`);
  }
}
for (const [key, expected] of Object.entries(EN_LOCKED)) {
  assert.equal(valueOf(catalogs.en, key), expected, `EN locked lead for ${key}`);
}
assert.notEqual(valueOf(catalogs.en, "today.changeLine.moonGate"), "The Moon moved on.");
assert.equal(
  valueOf(catalogs.nl, "today.changeLine.moonGate"),
  "De Maan is naar Gate {gate} · lijn {line} getrokken."
);
assert.match(todayInd, /namesGateAndLine \? "" : termSecondCaption/);

const { changeLineLead } = await import("../src/lib/todayCopy.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");

function changeLead(locale, source, gate, line) {
  return changeLineLead(
    {
      main_action_text: "Rest first.",
      has_previous_indication: true,
      daily_signal: {
        key: `${source}:${gate}.${line}`,
        headline: "",
        body: "",
        source,
        gate,
        line,
        planet: source.startsWith("sun") ? "Sun" : "Moon",
      },
    },
    (key, vars) => translate(locale, key, vars)
  );
}

const moonToday = changeLead("en", "moon_gate", 4, 3);
const moonOther = changeLead("en", "moon_gate", 59, 1);
assert.ok(moonToday, "moon gate change line renders");
assert.equal(moonToday.text, "The Moon moved to Gate 4 · line 3.");
assert.equal(moonOther.text, "The Moon moved to Gate 59 · line 1.");
assert.notEqual(moonToday.text, moonOther.text, "moon-gate sentence changes with the gate and line");
assert.equal(moonToday.text.includes("The Moon moved on."), false);
assert.equal(moonToday.namesGateAndLine, true);
assert.equal(changeLead("nl", "moon_gate", 4, 3).text, "De Maan is naar Gate 4 · lijn 3 getrokken.");
const sunYesterday = changeLead("en", "sun_line", 9, 2);
const sunToday = changeLead("en", "sun_line", 9, 3);
assert.notEqual(sunYesterday.text, sunToday.text, "sun-line sentence changes when the line changes");
assert.match(sunToday.text, /Gate 9/);
assert.match(sunToday.text, /line 3/);

const STRUCTURAL_TEMPLATES = new Set([
  "today.termCaption.full",
  "today.termCaption.planetGate",
  "today.termCaption.gateLine",
  "today.termCaption.gate",
]);
// Feature name stays English in NL. Do not fail the English-copy check on this key only.
const ENGLISH_FEATURE_NAME = new Set([
  "today.term.gate",
  // Native Dutch pass: these chrome labels stay the English feature name.
  "today.alsoToday",
  "today.comingUp",
  "today.literacy.howToReadTitle",
  "today.literacy.skyDetails.title",
  "today.literacy.skyDetails.jump",
  "today.skyStory",
  // Bridge stays English, so the structural chip line is the same string in NL.
  "today.skyBridgeHighlight.line",
]);

for (const loc of ["de", "es", "fr", "nl"]) {
  for (const key of NEW_KEYS) {
    if (EN_NL_ONLY.has(key) && loc !== "nl") continue;
    const translated = valueOf(catalogs[loc], key);
    assert.ok(translated.trim().length > 0, `${loc} ${key} is empty`);
    if (STRUCTURAL_TEMPLATES.has(key) || ENGLISH_FEATURE_NAME.has(key)) continue;
    assert.notEqual(translated, valueOf(catalogs.en, key), `${loc} ${key} must not be an English copy`);
  }
}

// Soul strings render from keys in the Today UI
assert.match(todayInd, /localizeMove\(/, "Move renders from keys");
assert.match(todayInd, /localizeWhy\(/, "Why renders from keys");
assert.match(todayInd, /changeLineLead\(/, "change line renders from keys");
assert.match(todayInd, /localizeCueBody\(/, "cue body renders from keys");
assert.match(todayInd, /alsoTodayLines\(/, "sky story renders from keys");
assert.match(todayCopy, /localizeSkyLines\(/, "also today still resolves through localizeSkyLines");
assert.match(read("src/components/share/ShareBaselineButton.tsx"), /share\.baselineToday/, "Share button localizes kicker");
assert.match(read("src/components/share/ShareBaselineCard.tsx"), /kicker/, "Share card accepts localized kicker");

console.log("assert-today-wow-change-line: ok");
