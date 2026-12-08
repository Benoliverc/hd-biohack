/**
 * Upcoming sky (item 11) — source ACs.
 * Run: npx tsx scripts/assert-upcoming-sky.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildUpcomingRows, officialLabel } from "../src/lib/upcomingSky.ts";
import { translate } from "../src/lib/i18n/I18nProvider.tsx";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const todayInd = read("src/components/TodayIndication.tsx");
const transits = read("src/app/transits/page.tsx");
const api = read("src/lib/api.ts");
const lib = read("src/lib/upcomingSky.ts");
const biohack = read("src/app/biohack/page.tsx");
const pkg = read("package.json");
const skyAssert = read("scripts/assert-sky-story.mjs");
const locales = ["en", "nl", "de", "fr", "es"].map((id) => ({
  id,
  src: read(`src/lib/i18n/messages/${id}.ts`),
}));

// Language first-pass: leftover today.upcoming.* keys are translated; pin each locale's strings.
const UPCOMING_PINS = {
  en: {
    toggle: "Next 7 days",
    empty: "No sky changes in the next 7 days.",
    error: "Couldn\u2019t load the next 7 days.",
    sunThemeTurns: "{weekday}: Sun theme turns.",
    bridgeOn: "{weekday}: a bridge comes on.",
    bridgeClears: "{weekday}: a bridge clears.",
    moonLeaves: "{weekday}: the Moon moves into Gate {gate}.",
    sunThemeHoldsThrough: "Sun theme holds through {weekday}.",
  },
  de: {
    toggle: "N\u00e4chste 7 Tage",
    empty: "Keine Himmels\u00e4nderungen in den n\u00e4chsten 7 Tagen.",
    error: "Die n\u00e4chsten 7 Tage konnten nicht geladen werden.",
    sunThemeTurns: "{weekday}: das Sonnen-Thema wechselt.",
    bridgeOn: "{weekday}: eine Br\u00fccke geht an.",
    bridgeClears: "{weekday}: eine Br\u00fccke l\u00f6st sich.",
    moonLeaves: "{weekday}: der Mond verl\u00e4sst dieses Gate.",
    sunThemeHoldsThrough: "Das Sonnen-Thema bleibt bis {weekday}.",
  },
  es: {
    toggle: "Pr\u00f3ximos 7 d\u00edas",
    empty: "Sin cambios en el cielo en los pr\u00f3ximos 7 d\u00edas.",
    error: "No se pudieron cargar los pr\u00f3ximos 7 d\u00edas.",
    sunThemeTurns: "{weekday}: el tema del Sol cambia.",
    bridgeOn: "{weekday}: se enciende un puente.",
    bridgeClears: "{weekday}: se despeja un puente.",
    moonLeaves: "{weekday}: la Luna deja este gate.",
    sunThemeHoldsThrough: "El tema del Sol se mantiene hasta {weekday}.",
  },
  fr: {
    toggle: "7 prochains jours",
    empty: "Pas de changements dans le ciel pour les 7 prochains jours.",
    error: "Impossible de charger les 7 prochains jours.",
    sunThemeTurns: "{weekday} : le th\u00e8me du Soleil tourne.",
    bridgeOn: "{weekday} : un pont s\u2019allume.",
    bridgeClears: "{weekday} : un pont se dissipe.",
    moonLeaves: "{weekday} : la Lune quitte cette porte.",
    sunThemeHoldsThrough: "Le th\u00e8me du Soleil tient jusqu\u2019\u00e0 {weekday}.",
  },
  nl: {
    toggle: "Next 7 days",
    empty: "Geen hemelveranderingen in de komende 7 dagen.",
    error: "Kon de komende 7 dagen niet laden.",
    sunThemeTurns: "{weekday}: het Zon-thema keert.",
    bridgeOn: "{weekday}: er komt een brug bij.",
    bridgeClears: "{weekday}: een brug verdwijnt.",
    moonLeaves: "{weekday}: de Maan trekt naar poort {gate}.",
    sunThemeHoldsThrough: "Het Zon-thema houdt aan tot {weekday}.",
  },
};

assert.ok(
  pkg.includes('"assert:upcoming-sky": "npx tsx scripts/assert-upcoming-sky.mjs"'),
  "package.json wires assert:upcoming-sky",
);

// Dedicated range endpoint — not stuffed into GET /transits/today
assert.match(api, /transitsUpcoming:/);
assert.match(api, /\/transits\/upcoming/);
assert.match(api, /export type UpcomingSkyPayload/);
assert.doesNotMatch(api, /forecast\?:/);
assert.ok(
  !/transits\/today[\s\S]{0,400}forecast/.test(api),
  "do not add a forecast array to GET /transits/today",
);

// Fetch on fold open, not on Today's first paint
assert.match(todayInd, /api\.transitsUpcoming/);
assert.match(todayInd, /upcomingOpen && upcomingStatus === "idle"/);
assert.doesNotMatch(transits, /transitsUpcoming/);
assert.ok(
  /const todayPromise = api\.transitsToday/.test(transits),
  "Today first paint stays on /transits/today",
);

// Placement: sky block, under the tomorrow tease
assert.match(todayInd, /data-testid="today-upcoming-toggle"/);
assert.match(todayInd, /data-testid="today-upcoming"/);
assert.match(todayInd, /data-testid="sky-story-tomorrow"/);

const skyIdx = todayInd.indexOf('data-testid="today-sky-block"');
const teaseIdx = todayInd.indexOf('data-testid="sky-story-tomorrow"');
const toggleIdx = todayInd.indexOf('data-testid="today-upcoming-toggle"');
const panelIdx = todayInd.indexOf('data-testid="today-upcoming"');
const moveIdx = todayInd.indexOf('data-testid="main-action"');
const signalIdx = todayInd.indexOf('data-testid="daily-signal"');
const vsIdx = todayInd.indexOf('data-testid="vs-yesterday"');
const factIdx = todayInd.indexOf('data-testid="hd-fact-of-the-day"');

assert.ok(skyIdx >= 0 && teaseIdx > skyIdx, "tease stays in the sky block");
assert.ok(toggleIdx > teaseIdx, "toggle is under the tomorrow tease");
assert.ok(panelIdx > toggleIdx, "list sits with the toggle under the tease");
assert.ok(moveIdx >= 0 && moveIdx < skyIdx, "fold is not in the Move hero");
assert.ok(signalIdx > moveIdx && toggleIdx > signalIdx, "fold is after the signal");
assert.ok(vsIdx > toggleIdx, "Vs yesterday follows Next 7 days");
assert.ok(factIdx > panelIdx, "fold is before the lower literacy / tables stack");

// Tease stays mounted while the fold is open. The list itself still opens on demand.
assert.doesNotMatch(todayInd, /tomorrowText && !upcomingOpen/);
const teaseGateAt = todayInd.lastIndexOf("tomorrowText", teaseIdx);
assert.ok(teaseGateAt >= 0, "tomorrow tease is gated on tomorrowText");
const teaseGate = todayInd.slice(teaseGateAt, teaseGateAt + 24);
assert.match(teaseGate, /^tomorrowText \? \(/, "tease render gate is tomorrowText only");
assert.doesNotMatch(teaseGate, /upcomingOpen/, "opening the fold does not unmount the tease");
assert.ok(
  todayInd.indexOf("{upcomingOpen ? (", teaseIdx) > teaseIdx,
  "fold opens after the tease, so the tease node stays present",
);
assert.match(todayInd, /\{upcomingOpen \? \(/);
assert.doesNotMatch(todayInd, /week-ahead|weekAhead|WeatherStrip/);

// No future Move in the tease or the list
const foldChunk = todayInd.slice(teaseIdx, factIdx);
assert.doesNotMatch(foldChunk, /move_item_id|main_action_text|today\.move[^A-Za-z]/);
assert.match(lib, /buildUpcomingRows/);
assert.doesNotMatch(lib, /move_item_id|main_action/);

// Moon rows name the destination gate. The gate being left is not the visible label.
const labelFn = lib.slice(
  lib.indexOf("export function officialLabel"),
  lib.indexOf("export function significantChanges"),
);
assert.match(labelFn, /kind === "moon_leaves"/);
assert.match(labelFn, /change\.moon_gate/);
assert.doesNotMatch(labelFn, /from_moon_gate/);
assert.equal(
  officialLabel({ kind: "moon_leaves", moon_gate: 34, from_moon_gate: 43, moon_line: 4 }),
  "Gate 34",
);
assert.equal(officialLabel({ kind: "moon_leaves", moon_gate: 34 }), "Gate 34");
assert.equal(officialLabel({ kind: "moon_leaves", from_moon_gate: 43 }), null);
assert.equal(
  officialLabel({ kind: "sun_theme_turns", sun_gate: 1, sun_line: 2 }),
  "Gate 1.2",
);

const moonRows = buildUpcomingRows(
  [
    {
      day: "2026-12-08",
      changes: [{ kind: "moon_leaves", moon_gate: 34, from_moon_gate: 43 }],
    },
  ],
  () => "Tuesday",
);
assert.equal(moonRows.length, 1);
assert.equal(moonRows[0].type, "changes");
if (moonRows[0].type === "changes") {
  assert.equal(moonRows[0].leads[0].gate, 34);
  assert.equal(moonRows[0].leads[0].label, "Gate 34");
  assert.equal(moonRows[0].leads[0].weekday, "Tuesday");
}

assert.equal(
  translate("en", "today.upcoming.moonLeaves", { weekday: "Tuesday", gate: 34 }),
  "Tuesday: the Moon moves into Gate 34.",
);
assert.equal(
  translate("nl", "today.upcoming.moonLeaves", { weekday: "dinsdag", gate: 34 }),
  "dinsdag: de Maan trekt naar poort 34.",
);

// When the lead already names the destination gate, the row does not paint a second label.
assert.match(todayInd, /upcomingLeadSentence\(\s*lead\.kind,\s*lead\.weekday,\s*t,\s*lead\.gate,\s*\)/);
assert.match(todayInd, /sentence\.includes\(String\(lead\.gate\)\)/);
assert.match(todayInd, /showOfficialLabel/);

// Keyed wait / error / retry, no raw API text in the fold
assert.match(todayInd, /data-testid="today-upcoming-loading"/);
assert.match(todayInd, /data-testid="today-upcoming-error"/);
assert.match(todayInd, /data-testid="today-upcoming-retry"/);
assert.match(todayInd, /today\.upcoming\.error/);
assert.doesNotMatch(foldChunk, /\.message|String\(err|error\.toString/);

// i18n: per-locale pins (do not require leftover English in de/es/fr/nl)
for (const { id, src } of locales) {
  const pins = UPCOMING_PINS[id];
  assert.ok(pins, `${id} has upcoming pins`);
  assert.ok(src.includes(`'today.upcoming.toggle': '${pins.toggle}'`), `${id} toggle`);
  assert.ok(src.includes(`'today.upcoming.empty': '${pins.empty}'`), `${id} empty`);
  assert.ok(src.includes(`'today.upcoming.error': '${pins.error}'`), `${id} error typographic apostrophe`);
  assert.ok(src.includes(`'today.upcoming.sunThemeTurns': '${pins.sunThemeTurns}'`), `${id} sun turns`);
  assert.ok(src.includes(`'today.upcoming.bridgeOn': '${pins.bridgeOn}'`), `${id} bridge on`);
  assert.ok(src.includes(`'today.upcoming.bridgeClears': '${pins.bridgeClears}'`), `${id} bridge clears`);
  assert.ok(src.includes(`'today.upcoming.moonLeaves': '${pins.moonLeaves}'`), `${id} moon leaves`);
  assert.ok(src.includes(`'today.upcoming.sunThemeHoldsThrough': '${pins.sunThemeHoldsThrough}'`), `${id} hold`);
  assert.ok(
    !/today\.upcoming\.error.*Couldn't load/.test(src) || src.includes("Couldn\u2019t"),
    `${id} typographic apostrophe`,
  );
}

// Protocols has no WeatherStrip and no forecast module
assert.doesNotMatch(biohack, /WeatherStrip/);
assert.doesNotMatch(biohack, /protocols-weather/);
assert.doesNotMatch(biohack, /weather-full-sky-link/);
assert.doesNotMatch(biohack, /today-upcoming|transitsUpcoming/);

// sky-story assert still exists and allows this fold
assert.match(skyAssert, /today-upcoming-toggle/);
assert.match(skyAssert, /today-upcoming/);
assert.match(pkg, /"assert:sky-story"/);

console.log("assert-upcoming-sky PASS");
