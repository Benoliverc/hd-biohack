/**
 * Source-level ACs for the Today Sky details bridged-channels expansion.
 * Run: npx tsx scripts/assert-today-bridged-channels-sky-details.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { messages as enMessages } from "../src/lib/i18n/messages/en.ts";
import { messages as nlMessages } from "../src/lib/i18n/messages/nl.ts";
import {
  BRIDGE_MEANING_KEYS,
  bridgeChannelSlug,
  bridgeDateYearFlags,
  bridgeEndsGateLine,
  bridgeEndsJoinsLine,
  bridgeEndsPanel,
  bridgeMeaningText,
  bridgeOwnershipText,
  bridgeWindowCaption,
  bridgeWindowText,
  formatBridgeDate,
  skyDetailsSummaryKey,
} from "../src/lib/bridgedChannels.ts";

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

const transits = read("src/app/transits/page.tsx");
const api = read("src/lib/api.ts");
const helpers = read("src/lib/bridgedChannels.ts");
const chart = read("../backend/app/hd/chart.py");
const windows = read("../backend/app/hd/bridged_windows.py");
const routes = read("../backend/app/api/routes.py");
const pkg = read("package.json");
const en = read("src/lib/i18n/messages/en.ts");
const de = read("src/lib/i18n/messages/de.ts");
const es = read("src/lib/i18n/messages/es.ts");
const fr = read("src/lib/i18n/messages/fr.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const catalogs = { en, de, es, fr, nl };
const soul = {
  en: read("src/lib/i18n/messages/todaySoul.en.ts"),
  de: read("src/lib/i18n/messages/todaySoul.de.ts"),
  es: read("src/lib/i18n/messages/todaySoul.es.ts"),
  fr: read("src/lib/i18n/messages/todaySoul.fr.ts"),
  nl: read("src/lib/i18n/messages/todaySoul.nl.ts"),
};
const meanings = soul;

assert.ok(
  pkg.includes(
    '"assert:today-bridged-channels-sky-details": "npx tsx scripts/assert-today-bridged-channels-sky-details.mjs"'
  ),
  "package.json wires assert:today-bridged-channels-sky-details"
);

// --- Flat Sky tab replaces mega-accordion; Planetary positions starts collapsed ---
assert.match(transits, /data-testid="today-tab-sky"/);
assert.match(transits, /data-testid="today-panel-sky"/);
assert.match(transits, /useState<TodayTabId>\("today"\)/, "Today tab opens by default");
assert.match(transits, /useState\(false\)/, "Planetary positions starts collapsed");
assert.match(transits, /data-testid="today-planetary-gates-toggle"/, "Planetary positions toggle stays wired");
assert.equal(skyDetailsSummaryKey(0), "page.today.skyDetails");
assert.equal(skyDetailsSummaryKey(1), "page.today.skyDetailsBorrowedOne");
assert.equal(skyDetailsSummaryKey(2), "page.today.skyDetailsBorrowedMany");
assert.equal(valueOf(en, "page.today.skyDetails"), "Sky deep dive");
assert.equal(valueOf(en, "page.today.skyDetailsBorrowedOne"), "Sky deep dive · 1 temporary bridge");
assert.equal(valueOf(en, "page.today.skyDetailsBorrowedMany"), "Sky deep dive · {n} temporary bridges");

// --- Row stack replaces jargon title ---
const listIdx = transits.indexOf('id="today-bridged-channels"');
assert.ok(listIdx > 0, "today-bridged-channels present");
const listBlock = transits.slice(listIdx, transits.indexOf('id="today-newly-defined"', listIdx));
assert.match(listBlock, /font-semibold text-fg/, "name is font-semibold text-fg");
assert.match(
  listBlock,
  /<p className="font-semibold text-fg">\s*\{c\.name\} \(Bridge \{bridgeChannelSlug\(c\.gates\)\}\)\s*<\/p>/,
  "Sky details title is {name} (Bridge a-b)"
);
assert.equal(bridgeChannelSlug([20, 10]), "10-20");
assert.match(listBlock, /bridgeMeaningText/, "meaning line is wired");
assert.match(listBlock, /bridgeOwnershipText/, "ownership line is wired");
assert.match(listBlock, /bridgeWindowText/, "window line is wired");
assert.match(listBlock, /TodayBridgeEndsPanel/, "each bridge card can show the ends panel");
assert.match(transits, /import TodayBridgeEndsPanel from "@\/components\/TodayBridgeEndsPanel"/);
assert.match(listBlock, /text-sm text-fg-secondary/, "ownership/window use quiet secondary color");
assert.match(
  listBlock,
  /const rowId = bridgeChannelTestId\(c\.gates\);[\s\S]{0,200}data-testid=\{rowId\}/,
  "stable row test id"
);
assert.match(
  listBlock,
  /id=\{rowId\}/,
  "row id reuses the test id helper for the highlight scroll target"
);
assert.doesNotMatch(listBlock, /join\(["'`][–-]["'`]\)/, "rows do not lead with gate numbers");
assert.doesNotMatch(listBlock, /displayCenter/, "centers are not in the bridged title line");
assert.doesNotMatch(
  listBlock,
  /\(c\.gates[\s\S]{0,80}—[\s\S]{0,80}c\.name/,
  "old 10-20: Name (centers) title pattern is gone"
);

// --- Locked English lead + empty state unchanged ---
assert.equal(
  valueOf(en, "page.today.bridgesLead"),
  "For a while, the sky connects a gate you already have with the gate that completes it. While that connection is on, you may feel that theme more strongly. It ends when the sky moves on. It is not a channel that is always on in your chart, and it does not change your Type."
);
assert.equal(
  valueOf(nl, "page.today.bridgesLead"),
  "Een tijdlang verbindt de hemel een poort die je al hebt met de poort die hem compleet maakt. Zolang die verbinding aanstaat, kun je dat thema sterker voelen. Het stopt wanneer de hemel verdergaat. Het is geen kanaal dat altijd aanstaat in je chart, en het verandert je Type niet."
);
assert.equal(
  valueOf(en, "page.today.bridgeMeaningFallback"),
  "While this is on, you may feel this theme more strongly. It ends when the sky moves on."
);
assert.equal(
  valueOf(nl, "page.today.bridgeMeaningFallback"),
  "Zolang deze brug aanstaat, kun je dit thema sterker voelen. Het stopt wanneer de hemel verdergaat."
);
assert.equal(valueOf(en, "page.today.bridgesNone"), "None right now.");
assert.match(listBlock, /t\("page\.today\.bridgesLead"\)/);
assert.match(listBlock, /t\("page\.today\.bridgesNone"\)/);
const leadChunk = sliceAround(transits, 't("page.today.bridgesLead")', 80, 10);
assert.match(leadChunk, /text-xs text-fg-secondary/, "lead is smaller secondary text");

// --- Runtime copy for hanging / transit-transit / windows ---
function t(key, vars) {
  const raw = enMessages[key];
  assert.ok(typeof raw === "string", `missing en message ${key}`);
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] != null ? String(vars[name]) : `{${name}}`
  );
}

const hanging = {
  gates: [10, 20],
  name: "Awakening",
  centers: ["G", "Throat"],
  natal_gates: [10],
  transit_gates: [20],
  transit_planets: [{ name: "North Node", gate: 20, line: 3 }],
  kind: "hanging",
  window_start: "2026-11-01",
  window_end: "2026-11-27",
};
assert.equal(
  `${hanging.name} (Bridge ${bridgeChannelSlug(hanging.gates)})`,
  "Awakening (Bridge 10-20)"
);
assert.equal(
  bridgeMeaningText(hanging, t),
  "While this is on, you may feel a stronger pull to be yourself out loud, in the moment. Let that show for now. It does not change who you are."
);
assert.equal(
  bridgeOwnershipText(hanging, t),
  "You hold Gate 10; the sky brings Gate 20 (North Node)."
);
assert.equal(
  bridgeWindowText(hanging, t, "en", 2026),
  "On since 1 Nov · through 27 Nov 2026."
);
assert.doesNotMatch(
  `${hanging.name} ${bridgeMeaningText(hanging, t)} ${bridgeOwnershipText(hanging, t)} ${bridgeWindowText(hanging, t, "en", 2026)}`,
  /10–20 — Awakening \(G/
);

const transitTransit = {
  gates: [23, 43],
  name: "Structuring",
  centers: ["Ajna", "Throat"],
  natal_gates: [],
  transit_gates: [23, 43],
  transit_planets: [
    { name: "Sun", gate: 23, line: 1 },
    { name: "Moon", gate: 43, line: 2 },
  ],
  kind: "transit_transit",
  window_start: "2026-11-10",
  window_end: "2026-11-12",
};
assert.equal(bridgeOwnershipText(transitTransit, t), "The sky holds both ends today.");

function tNl(key, vars) {
  const raw = nlMessages[key];
  assert.ok(typeof raw === "string", `missing nl message ${key}`);
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] != null ? String(vars[name]) : `{${name}}`
  );
}

const reversedCenters = {
  ...hanging,
  centers: ["Throat", "G"],
  transit_planets: [{ name: "Uranus", gate: 20, line: 3 }],
};
const personalPanel = bridgeEndsPanel(reversedCenters);
assert.ok(personalPanel, "personal bridge with gates and centers gets a panel");
assert.equal(personalPanel.skyHoldsBoth, false);
assert.equal(personalPanel.left.side, "you");
assert.equal(personalPanel.right.side, "sky");
assert.equal(personalPanel.left.gate, 10, "your gate comes from natal_gates");
assert.equal(personalPanel.right.gate, 20, "sky gate comes from transit_gates");
assert.equal(personalPanel.left.centerKey, "G", "your center comes from GATE_TO_CENTER, not centers order");
assert.equal(personalPanel.right.centerKey, "Throat", "sky center comes from GATE_TO_CENTER, not centers order");
assert.equal(personalPanel.left.tileCenter, "Identity");
assert.equal(personalPanel.right.tileCenter, "Throat");
assert.equal(personalPanel.left.sentenceCenter, "Identity center");
assert.equal(
  bridgeEndsJoinsLine(personalPanel, t),
  "This bridge joins your Identity center and the Throat for a while.",
);
assert.equal(
  bridgeEndsJoinsLine(personalPanel, tNl),
  "Deze Bridge verbindt een tijdje jouw Identity center en de Throat.",
);
assert.equal(bridgeEndsGateLine(personalPanel.left, t), "Gate 10");
assert.equal(bridgeEndsGateLine(personalPanel.right, t), "Gate 20 · Uranus");
assert.equal(t("page.today.bridgeEndsYou"), "YOU");
assert.equal(t("page.today.bridgeEndsSky"), "SKY");
assert.equal(tNl("page.today.bridgeEndsYou"), "JIJ");
assert.equal(tNl("page.today.bridgeEndsSky"), "HEMEL");

const sacralSpleen = {
  gates: [34, 57],
  name: "Power",
  centers: ["Spleen", "Sacral"],
  natal_gates: [34],
  transit_gates: [57],
  transit_planets: [{ name: "Mars", gate: 57, line: 1 }],
  kind: "hanging",
};
const sacralPanel = bridgeEndsPanel(sacralSpleen);
assert.equal(sacralPanel?.left.tileCenter, "Sacral");
assert.equal(sacralPanel?.right.tileCenter, "Spleen");
assert.equal(
  bridgeEndsJoinsLine(sacralPanel, t),
  "This bridge joins your Sacral and the Spleen for a while.",
);
assert.equal(
  bridgeEndsJoinsLine(sacralPanel, tNl),
  "Deze Bridge verbindt een tijdje jouw Sacral en de Spleen.",
);

const skyBothPanel = bridgeEndsPanel(transitTransit);
assert.ok(skyBothPanel, "sky holds both ends gets a panel when both gates have centers");
assert.equal(skyBothPanel.skyHoldsBoth, true);
assert.equal(skyBothPanel.left.side, "sky");
assert.equal(skyBothPanel.right.side, "sky");
assert.equal(skyBothPanel.left.gate, 23);
assert.equal(skyBothPanel.right.gate, 43);
assert.equal(
  bridgeEndsJoinsLine(skyBothPanel, t),
  "This bridge joins the Throat and the Ajna for a while.",
);
assert.doesNotMatch(bridgeEndsJoinsLine(skyBothPanel, t), /\byour\b/);
assert.equal(
  bridgeEndsJoinsLine(skyBothPanel, tNl),
  "Deze Bridge verbindt een tijdje de Throat en de Ajna.",
);
assert.doesNotMatch(bridgeEndsJoinsLine(skyBothPanel, tNl), /\bjouw\b/);
assert.equal(bridgeEndsGateLine(skyBothPanel.left, t), "Gate 23 · Sun");
assert.equal(bridgeEndsGateLine(skyBothPanel.right, t), "Gate 43 · Moon");

assert.equal(
  bridgeEndsPanel({
    ...hanging,
    natal_gates: [],
    transit_gates: [20],
  }),
  null,
  "missing natal gate leaves the card without a panel",
);
assert.equal(
  bridgeEndsPanel({
    ...hanging,
    natal_gates: [10],
    transit_gates: [],
  }),
  null,
  "missing sky gate leaves the card without a panel",
);
assert.equal(
  bridgeEndsPanel({
    ...hanging,
    natal_gates: [99],
    transit_gates: [20],
  }),
  null,
  "missing center leaves the card without a panel",
);
assert.equal(
  bridgeEndsPanel({
    ...transitTransit,
    transit_gates: [23],
  }),
  null,
  "sky holds both ends with one gate leaves the card without a panel",
);

const noPlanet = bridgeEndsPanel({
  ...hanging,
  transit_planets: [],
});
assert.equal(bridgeEndsGateLine(noPlanet.right, t), "Gate 20");

const panelSrc = read("src/components/TodayBridgeEndsPanel.tsx");
const panelCss = read("src/components/today-bridge-ends.css");
const helpersSrc = read("src/lib/bridgedChannels.ts");
assert.match(helpersSrc, /GATE_TO_CENTER/, "centers are assigned from GATE_TO_CENTER");
const endsStart = helpersSrc.indexOf("export function bridgeEndsPanel");
const endsEnd = helpersSrc.indexOf("export function bridgeEndsGateLine");
assert.ok(endsStart >= 0 && endsEnd > endsStart, "bridgeEndsPanel helper is present");
assert.doesNotMatch(
  helpersSrc.slice(endsStart, endsEnd),
  /channel\.centers/,
  "bridge ends do not read the centers array",
);
assert.match(panelSrc, /today-bridge-ends/);
assert.match(panelSrc, /today-bridge-joins/);
for (const src of [
  panelSrc,
  panelCss,
  valueOf(en, "page.today.bridgeEndsYou"),
  valueOf(en, "page.today.bridgeEndsSky"),
  valueOf(en, "page.today.bridgeEndsGate"),
  valueOf(en, "page.today.bridgeEndsGatePlanet"),
  valueOf(en, "page.today.bridgeJoinsYour"),
  valueOf(en, "page.today.bridgeJoinsSky"),
  valueOf(nl, "page.today.bridgeEndsYou"),
  valueOf(nl, "page.today.bridgeEndsSky"),
  valueOf(nl, "page.today.bridgeJoinsYour"),
  valueOf(nl, "page.today.bridgeJoinsSky"),
]) {
  assert.doesNotMatch(src, /[—–]/, "new bridge strings have no em dash or en dash");
}
assert.match(valueOf(nl, "page.today.bridgeJoinsYour"), /Bridge/, "Dutch keeps Bridge in English");

assert.equal(
  bridgeWindowText({ window_start: null, window_end: "2026-11-27" }, t, "en", 2026),
  "On for a long stretch · through 27 Nov 2026."
);
assert.equal(
  bridgeWindowText({ window_start: "2026-11-01", window_end: null }, t, "en", 2026),
  "On since 1 Nov · no clear end in sight"
);
assert.equal(
  bridgeWindowText({ window_start: null, window_end: null }, t, "en", 2026),
  "On for a long stretch"
);
assert.equal(
  bridgeWindowText(
    { window_start: "2026-04-25", window_end: "2027-05-27" },
    t,
    "en",
    2026
  ),
  "On since 25 Apr 2026 · through 27 May 2027."
);

assert.equal(
  bridgeWindowCaption({ window_start: "2026-11-14", window_end: "2026-11-27" }, "2026-11-14", t),
  "This bridge starts today."
);
assert.equal(
  bridgeWindowCaption({ window_start: "2026-11-01", window_end: "2026-11-14" }, "2026-11-14", t),
  "Last day of this bridge."
);

const flags = bridgeDateYearFlags("2026-11-01", "2026-11-27", 2026);
assert.deepEqual(flags, { startYear: false, endYear: true });
assert.equal(formatBridgeDate("2026-11-01", "en", false), "1 Nov");
assert.equal(formatBridgeDate("2026-11-27", "en", true), "27 Nov 2026");

// --- No day N of M ---
const dayNofM = /\bday\s+\d+\s+of\s+\d+\b/i;
for (const [name, src] of [
  ["page", transits],
  ["helpers", helpers],
  ["en", en],
  ["meanings.en", meanings.en],
  ["todaySoul.en", soul.en],
]) {
  assert.doesNotMatch(src, dayNofM, `${name} must not say day N of M`);
}
assert.doesNotMatch(en + meanings.en + soul.en, /day 204 of 398/i, "no day 204 of 398-style string");

// --- Locked meaning library ---
const LOCKED_MEANINGS = {
  "1-8": "While this is on, you may feel a stronger creative voice, and want to offer what only you see. Share that for now. It does not make you a new kind of artist.",
  "2-14": "While this is on, you may feel clearer about where your energy wants to go. Follow that direction for now. It does not become your permanent path.",
  "3-60": "While this is on, you may feel pressure to change an old pattern, especially when the timing feels right. Notice that restlessness for now. It does not become a new temperament.",
  "4-63": "While this is on, you may feel a stronger need to test a pattern until the answer can be trusted. Take the time to check it for now. It does not become your permanent way of thinking.",
  "5-15": "While this is on, you may feel your natural tempo more clearly, meaning how the day wants to move. Follow that pace for now. It does not become your permanent pace.",
  "6-59": "While this is on, you may feel closeness more strongly. Let your body say yes or no for now. It does not change how you relate for good.",
  "7-31": "While this is on, you may feel pulled to lead, in a way that works when others choose you. Use that influence for now. It does not become a new role.",
  "9-52": "While this is on, you may find it easier to sit with pressure and stay focused until the work is done. Use that focus for now. It does not become a new work style.",
  "10-20": "While this is on, you may feel a stronger pull to be yourself out loud, in the moment. Let that show for now. It does not change who you are.",
  "10-34": "While this is on, you may feel a stronger conviction to follow your own way of doing things. Act on that for now. It does not become a new personality.",
  "10-57": "While this is on, you may feel a clearer body sense of what keeps you yourself. Trust that quiet sense for now. It does not become a new instinct.",
  "11-56": "While this is on, you may feel a stronger urge to turn ideas into stories, and to tell what you found. Share it for now. It does not become a new calling.",
  "12-22": "While this is on, you may feel more able to express a mood, once the feeling is ready. Wait for that timing for now. It does not become a new social nature.",
  "13-33": "While this is on, you may feel pulled to step away, learn something, and bring the story back. Let that happen for now. It does not become a lasting pattern of leaving.",
  "16-48": "While this is on, you may feel your skill and your depth meet more easily, so what you express feels grounded. Use that for now. It does not become a new gift.",
  "17-62": "While this is on, you may feel a stronger urge to organize what you see into details others can use. Name the pattern for now. It does not become a new mental identity.",
  "18-58": "While this is on, you may feel a stronger drive to correct and improve things. Make one thing better for now. It does not make you a permanent critic.",
  "19-49": "While this is on, you may feel more sensitive to needs, belonging, and whether a deal is fair. Notice that for now. It does not become a new set of values.",
  "20-34": "While this is on, you may feel a busy kind of power in the moment, able to speak and act while the energy is there. Use it while it lasts. It does not become a new kind of force.",
  "20-57": "While this is on, you may get a quiet intuitive knowing that wants to be said in the moment. Say it if it feels right. It does not become a new way of being.",
  "21-45": "While this is on, you may feel a stronger will to handle resources and say how they should move. Use that for now. It does not become a new relationship with money.",
  "23-43": "While this is on, you may get an insight that lands well only with the right timing and words. Wait for that timing for now. It does not become a new mind.",
  "24-61": "While this is on, you may feel pressure to understand something that cannot be forced. Listen for now. It does not become your permanent way of thinking.",
  "25-51": "While this is on, you may feel a jolt of courage to start something you have not tried. Use it once, for now. It does not become permanent willpower.",
  "26-44": "While this is on, you may sense more clearly what to offer and when to let go. Follow that instinct for now. It does not become a new persona.",
  "27-50": "While this is on, you may feel a stronger pull to care for and protect what matters now. Do that for now. It does not make you the person who holds everything.",
  "28-38": "While this is on, you may look harder for meaning in a challenge, and notice which fight is worth it. Choose carefully for now. It does not become a life of struggle.",
  "29-46": "While this is on, you may feel a stronger yes to an experience, and learn by living it. Let your body find out for now. It does not become a yes to everything.",
  "30-41": "While this is on, you may feel a wave of feeling, and a hunger for a new experience. Let the wave move for now. It is not a verdict on your life.",
  "32-54": "While this is on, you may feel a stronger drive to rise, checked by a gut sense of what will last. Follow that timing for now. It does not become a new career identity.",
  "34-57": "While this is on, you may feel vital strength, and a clearer sense of when to act and when to hold. Use that timing for now. It does not change your Type.",
  "35-36": "While this is on, you may feel a stronger craving to live an experience and tell it. Treat it as one chapter for now. It does not become a restless identity.",
  "37-40": "While this is on, you may feel the give and take of loyalty and deals more clearly. Make those deals plain for now. It does not become a new tribal nature.",
  "39-55": "While this is on, you may feel a mood more strongly, as pressure that tests your spirit. Let the mood move for now. It does not become your permanent emotional baseline.",
  "42-53": "While this is on, you may sense more clearly when to start a cycle, stay with it, or finish it. Use that timing for now. It does not become a new life rhythm.",
  "47-64": "While this is on, you may feel mental pressure to make sense of confusion, with the meaning arriving after the fog. Give it time for now. It does not become a new mind.",
};

assert.equal(Object.keys(BRIDGE_MEANING_KEYS).length, 36, "36 meaning keys");
for (const [slug, expected] of Object.entries(LOCKED_MEANINGS)) {
  const key = `page.today.bridgeMeaning.${slug}`;
  assert.equal(valueOf(meanings.en, key), expected, `locked English meaning for ${slug}`);
  assert.equal(enMessages[key], expected, `en catalog meaning for ${slug}`);
}

assert.equal(
  bridgeMeaningText({ gates: [99, 100], name: "Unknown Channel" }, t),
  "Unknown Channel. While this is on, you may feel this theme more strongly. It ends when the sky moves on."
);

// Translations exist and are not English copies
const CHROME_KEYS = [
  "page.today.skyDetailsBorrowedOne",
  "page.today.skyDetailsBorrowedMany",
  "page.today.bridgeYouHold",
  "page.today.bridgeSkyHoldsBoth",
  "page.today.bridgeOnSinceThrough",
  "page.today.bridgeOnLongStretchThrough",
  "page.today.bridgeOnSinceNoEnd",
  "page.today.bridgeOnLongStretch",
  "page.today.bridgeCompletesToday",
  "page.today.bridgeLastDay",
  "page.today.bridgeMeaningFallback",
];
for (const loc of ["de", "es", "fr", "nl"]) {
  for (const key of CHROME_KEYS) {
    const translated = valueOf(catalogs[loc], key);
    assert.ok(translated.trim().length > 0, `${loc} ${key} empty`);
    assert.notEqual(translated, valueOf(en, key), `${loc} ${key} must not be an English copy`);
  }
  for (const slug of Object.keys(LOCKED_MEANINGS)) {
    const key = `page.today.bridgeMeaning.${slug}`;
    const translated = valueOf(meanings[loc], key);
    assert.ok(translated.trim().length > 0, `${loc} ${key} empty`);
    assert.notEqual(translated, valueOf(meanings.en, key), `${loc} ${key} must not be an English copy`);
  }
}

// --- How to read Today: Sky details step (Move-first rewrite) ---
const SKY_DETAILS_TITLES = {
  en: "Sky deep dive",
  de: "Himmelsdetails",
  es: "Detalles del cielo",
  fr: "Détails du ciel",
  nl: "Sky deep dive",
};
for (const loc of ["en", "de", "es", "fr", "nl"]) {
  const src = soul[loc];
  assert.match(src, /"today\.literacy\.skyDetails\.title"/, `${loc} has Sky details title`);
  assert.match(src, /"today\.literacy\.skyDetails\.jump"/, `${loc} has Sky details jump`);
  assert.match(src, /"today\.literacy\.skyDetails\.body"/, `${loc} has Sky details body`);
  assert.ok(src.includes(SKY_DETAILS_TITLES[loc]), `${loc} Sky details title is translated`);
  if (loc === "en") {
    assert.ok(src.includes("temporary bridges (for a while, the sky connects a gate you already have with the gate that completes it)"), "English Sky details body still teaches bridges");
    assert.ok(src.includes("It is not a second protocol."), "English Sky details body stays locked");
  }
}

// --- Backend contract ---
assert.match(api, /export type TransitResponse/, "frontend TransitResponse type exists");
assert.match(api, /natal_gates\?:/, "frontend types natal_gates");
assert.match(api, /window_start\?:/, "frontend types window_start");
assert.match(chart, /def _annotate_bridged_channel/, "overlay_transits annotates rows");
assert.match(chart, /"kind": kind/, "kind is attached in overlay_transits");
assert.match(windows, /BRIDGE_WINDOW_CAP = 900/, "window cap is at least 900");
assert.match(windows, /hkt_bucket_instant/, "window walk uses the 07:00 bucket helper");
assert.match(routes, /annotate_bridged_channel_windows\(/, "GET /transits/today attaches windows");
assert.match(transits, /<TodayIndication/, "TodayIndication remains on the page");
const skyContentIdx = transits.indexOf("const skyTabContent");
const aheadContentIdx = transits.indexOf("const aheadTabContent");
const returnIdx = transits.indexOf("return (", aheadContentIdx);
assert.ok(skyContentIdx > 0 && aheadContentIdx > skyContentIdx && returnIdx > aheadContentIdx, "tab panels precede render return");
assert.match(transits.slice(skyContentIdx, aheadContentIdx), /data-testid="today-panel-sky"/, "Sky panel holds bridged list");
assert.doesNotMatch(
  transits.slice(returnIdx),
  /bridgeMeaningText|bridgeOwnershipText|today-bridged-channel-/,
  "bridged list is not rendered directly in the default Today Move view"
);

console.log("assert-today-bridged-channels-sky-details: ok");
