/**
 * Source-level ACs for the Today Energy and Space pass.
 * Run: npx tsx scripts/assert-today-energy-space.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { messages as enMessages } from "../src/lib/i18n/messages/en.ts";
import { messages as nlMessages } from "../src/lib/i18n/messages/nl.ts";
import { energySpaceAsideLine, noveltyDayOrdinal } from "../src/lib/energySpaceRotation.ts";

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
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*['"]([\\s\\S]*?)['"]\\s*,`);
  const m = src.match(re);
  assert.ok(m, `missing value for ${key}`);
  return m[1].replace(/\\'/g, "'").replace(/\\"/g, '"');
}

const todayInd = read("src/components/TodayIndication.tsx");
const biohack = read("src/app/biohack/page.tsx");
const localize = read("src/lib/i18n/localizeEnums.ts");
const rotation = read("src/lib/energySpaceRotation.ts");
const transits = read("src/app/transits/page.tsx");
const api = read("src/lib/api.ts");
const css = read("src/app/globals.css");
const en = read("src/lib/i18n/messages/en.ts");
const de = read("src/lib/i18n/messages/de.ts");
const es = read("src/lib/i18n/messages/es.ts");
const fr = read("src/lib/i18n/messages/fr.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const catalogs = { en, de, es, fr, nl };

const WEATHER_KEYS = [
  "today.weatherSame",
  "today.weatherStance.hyper",
  "today.weatherStance.charged",
  "today.weatherStance.steady",
  "today.weatherStance.low",
  "today.weatherStance.drained",
  "today.weatherSpace.nature",
  "today.weatherSpace.people",
  "today.weatherSpace.alone",
  "today.weatherSpace.focus",
  "today.weatherSpace.out",
];

const EN_LOCKED = {
  "today.weatherSame": "Same weather as yesterday.",
  "today.weatherStance.hyper": "High charge: one clear yes, then stop",
  "today.weatherStance.charged": "Extra fuel today: spend it on a clear yes",
  "today.weatherStance.steady": "Steady day",
  "today.weatherStance.low": "Lower fuel today: go gentle",
  "today.weatherStance.drained": "Run light today: recover first",
  "today.weatherSpace.nature": "and get some air.",
  "today.weatherSpace.people": "and be with people.",
  "today.weatherSpace.alone": "and protect a quiet window.",
  "today.weatherSpace.focus": "and work in a quiet corner.",
  "today.weatherSpace.out": "and batch the out-and-about errands.",
};

// --- Aside still present in the Move hero ---
assert.match(todayInd, /data-testid="main-action-status"/);
const heroStart = todayInd.indexOf('data-testid="main-action"');
const statusAt = todayInd.indexOf('data-testid="main-action-status"');
assert.ok(heroStart >= 0 && statusAt > heroStart, "aside stays inside the Move hero");

const asideStart = todayInd.lastIndexOf("<aside", statusAt);
const asideEnd = todayInd.indexOf("</aside>", statusAt);
assert.ok(asideStart >= 0 && asideEnd > asideStart, "aside block found");
const aside = todayInd.slice(asideStart, asideEnd + "</aside>".length);

// --- Highlight: badges + meaning line; do not drop badges in favor of a sentence ---
assert.match(aside, /energy_space_slot !== "quiet"|energySpaceHighlight/);
assert.match(aside, /data-testid="main-action-weather-meaning"/);
assert.match(todayInd, /localizeEnergyLabel/);
assert.match(todayInd, /localizeSpaceLabel/);
assert.match(aside, /\{energyLabel\}/);
assert.match(aside, /\{spaceLabel\}/);
assert.match(aside, /BatteryMedium/);
assert.match(aside, /MapPin/);
const meaningAt = aside.indexOf('data-testid="main-action-weather-meaning"');
const batteryAt = aside.indexOf("BatteryMedium");
const pinAt = aside.indexOf("MapPin");
assert.ok(batteryAt > 0 && pinAt > 0 && meaningAt > batteryAt && meaningAt > pinAt, "meaning line sits under the badges");

// --- Quiet: no Energy/Space badges; same-weather line; aria uses quiet string ---
assert.match(aside, /data-testid="main-action-weather-same"/);
assert.match(aside, /today\.weatherSame/);
assert.match(aside, /aria-label=\{/);
assert.match(aside, /t\("today\.weatherSame"\)/);
const quietStart = aside.indexOf('data-testid="main-action-weather-same"');
assert.ok(quietStart > 0, "quiet/same-weather line present in source");
// badges are in the highlight branch only, not alongside the same-weather line
const sameWeatherBranchAt = aside.lastIndexOf("showSameWeather ?", quietStart);
assert.ok(sameWeatherBranchAt > 0, "same-weather gated by showSameWeather");
const quietBranch = aside.slice(sameWeatherBranchAt, asideEnd);
assert.doesNotMatch(quietBranch, /BatteryMedium/);
assert.doesNotMatch(quietBranch, /MapPin/);
assert.doesNotMatch(quietBranch, /localizeEnergyLabel/);
assert.doesNotMatch(quietBranch, /energyLabel/);

// --- Quiet + sky change: omit same-weather (do not claim same when Moon/bridges moved) ---
assert.match(todayInd, /showSameWeather/);
assert.match(todayInd, /skyWeatherChanged/);
assert.match(todayInd, /vsYesterdayHasSkyChange/);
assert.match(todayInd, /changeLineIsSkyChange/);
assert.match(aside, /showSameWeather \?/);
assert.match(aside, /skyWeatherChanged/);

// --- Meaning line composed from i18n keys, not Move / SPACE_MICRO / main_action_micro ---
assert.match(localize, /export function weatherMeaningLine/);
assert.match(localize, /today\.weatherStance\.(drained|low|steady|charged|hyper)/);
assert.match(localize, /today\.weatherSpace\.(nature|people|alone|focus|out)/);
assert.match(rotation, /weatherMeaningLine\(t, energy, space, natalType\)/);
assert.match(todayInd, /energySpaceAsideLine\(/);
assert.doesNotMatch(todayInd, /SPACE_MICRO/);
assert.doesNotMatch(todayInd, /TYPE_SURPLUS_TEXT|TYPE_RECOVER_TEXT/);
const meaningChunk = aside.slice(meaningAt - 200, meaningAt + 180);
assert.doesNotMatch(meaningChunk, /main_action_text/);
assert.doesNotMatch(meaningChunk, /main_action_micro/);
assert.match(localize, /\$\{t\(stanceKey\)\}, \$\{t\(spaceKey\)\}/);

// --- Chips remain non-tappable ---
assert.doesNotMatch(aside, /<button/);
assert.doesNotMatch(aside, /<Link/);
assert.doesNotMatch(aside, /\bonClick\b/);
assert.doesNotMatch(aside, /role="button"/);
assert.match(aside, /id="main-action-status"/);
assert.match(aside, /rounded-full border border-border bg-growth-soft/);
assert.match(aside, /rounded-full border border-border bg-energy-soft/);
assert.match(aside, /text-xs text-fg/);

// --- Pills wrap in a row inside the Move card ---
assert.match(aside, /flex-row flex-wrap/);

// --- Protocols has no WeatherStrip; Energy/Space stay on Today ---
assert.doesNotMatch(biohack, /WeatherStrip/);
assert.doesNotMatch(biohack, /protocols-weather/);
assert.doesNotMatch(biohack, /weather-full-sky-link/);
assert.doesNotMatch(biohack, /<WeatherStrip/);

// --- Payload field present on the frontend type ---
assert.match(api, /energy_space_slot\??:\s*"highlight"\s*\|\s*"quiet"/);

// --- 14px regular on elevated uses text-fg (AA on Linen and Basalt) ---
function hexToRgb(hex) {
  const h = hex.replace("#", "").trim();
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function channel(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function contrastRatio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}
function themeTokens(src, marker) {
  const i = src.indexOf(marker);
  assert.ok(i >= 0, `globals.css has ${marker}`);
  const block = src.slice(i, src.indexOf("}", i));
  const grab = (name) => {
    const m = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
    assert.ok(m, `${marker} defines --${name}`);
    return m[1];
  };
  return { elevated: grab("elevated"), fg: grab("fg"), fgSecondary: grab("fg-secondary") };
}
const linen = themeTokens(css, ":root {");
const basalt = themeTokens(css, "html.dark,");
const linenFg = contrastRatio(linen.fg, linen.elevated);
const basaltFg = contrastRatio(basalt.fg, basalt.elevated);
const linenSec = contrastRatio(linen.fgSecondary, linen.elevated);
const basaltSec = contrastRatio(basalt.fgSecondary, basalt.elevated);
assert.ok(linenFg >= 4.5, `text-fg on elevated must be AA in Linen (got ${linenFg.toFixed(2)}:1)`);
assert.ok(basaltFg >= 4.5, `text-fg on elevated must be AA in Basalt (got ${basaltFg.toFixed(2)}:1)`);
assert.ok(
  linenSec >= 4.5,
  `text-fg-secondary on elevated must be AA in Linen (${linenSec.toFixed(2)}:1)`,
);
assert.ok(
  basaltSec >= 4.5,
  `text-fg-secondary on elevated must be AA in Basalt (${basaltSec.toFixed(2)}:1)`,
);

const meaningClassChunk = aside.slice(meaningAt - 220, meaningAt);
const sameAt = aside.indexOf('data-testid="main-action-weather-same"');
const sameClassChunk = aside.slice(sameAt - 220, sameAt);
for (const [name, chunk] of [
  ["meaning", meaningClassChunk],
  ["quiet", sameClassChunk],
]) {
  assert.match(chunk, /text-sm/, `${name} line is 14px (text-sm)`);
  assert.match(chunk, /text-fg-secondary/, `${name} line uses quieter text-fg-secondary`);
  assert.doesNotMatch(chunk, /font-normal text-fg(?!-)/, `${name} line is no longer text-sm font-normal text-fg`);
  assert.doesNotMatch(chunk, /type-caption/, `${name} line is not type-caption (12px)`);
}
assert.match(todayInd, /hideBottomAside/);
assert.match(todayInd, /bottomAsideText\.trim\(\) === moveText\.trim\(\)/);

// --- i18n: all five locales, locked English, real translations ---
for (const [locale, src] of Object.entries(catalogs)) {
  const keys = new Set(keysOf(src));
  for (const key of WEATHER_KEYS) {
    assert.ok(keys.has(key), `${locale} missing ${key}`);
  }
}

for (const [key, expected] of Object.entries(EN_LOCKED)) {
  assert.equal(valueOf(en, key), expected, `en ${key} must match locked brief copy`);
}
assert.equal(valueOf(nl, "today.weatherSpace.people"), "en wees bij mensen.");
assert.doesNotMatch(valueOf(en, "today.weatherSpace.people"), /conversation|earlier/i);
assert.doesNotMatch(valueOf(nl, "today.weatherSpace.people"), /gesprek|eerder/i);

// --- Odd quiet day may show the meaning line without badges, and must not use weatherSame ---
const meaningHits = [...aside.matchAll(/data-testid="main-action-weather-meaning"/g)];
assert.ok(meaningHits.length >= 2, "meaning testid on the chip path and the odd quiet path");
const oddQuiet = aside.slice(meaningHits[1].index, meaningHits[1].index + 280);
assert.match(oddQuiet, /asideMeaning\.text/);
assert.doesNotMatch(oddQuiet, /today\.weatherSame/);
assert.doesNotMatch(oddQuiet, /BatteryMedium/);
assert.doesNotMatch(oddQuiet, /MapPin/);
assert.match(aside, /asideMeaning\.kind === "same"/);
assert.match(transits, /definedCenters=\{\(\(youChartPayload\?\.defined_centers/);
assert.match(transits, /newlyDefinedCenters=\{\(\(overlay\?\.newly_defined_centers/);
assert.doesNotMatch(rotation, /Date\.now\(/);
assert.doesNotMatch(rotation, /Math\.random\(/);
assert.doesNotMatch(rotation, /localStorage/);
assert.doesNotMatch(rotation, /natalStrategy|natalAuthority/);

const ROTATION_EN = {
  "today.weatherAlt": "{energy} energy. {space} space.",
  "today.weatherContrast.tempCenter":
    "A temporary {center} is defined by today's sky: borrowed, not a Type change.",
  "today.weatherContrast.centerLit": "Today's sky is lighting your defined {center}.",
  "today.weatherContrast.hangingCompleted":
    "Your hanging Gate {gate} is completed by the sky in Channel {a}-{b}.",
  "today.weatherContrast.typeQuietSky": "A quiet personal sky for a {type}: energy stays {energy}.",
  "today.weatherContrast.typeDefaultSpace":
    "{type} baseline: {space} space, with no distinctive sky cue.",
  "today.weatherContrast.mildOverlay": "A mild sky tone on a {energy} day, no energy spike.",
};
const ROTATION_NL = {
  "today.weatherAlt": "Energie: {energy}. Ruimte: {space}.",
  "today.weatherContrast.tempCenter":
    "Een tijdelijk {center} is door de hemel van vandaag gedefinieerd: geleend, geen Typeverandering.",
  "today.weatherContrast.centerLit": "De hemel van vandaag verlicht je gedefinieerde {center}.",
  "today.weatherContrast.hangingCompleted":
    "Je hangende Gate {gate} wordt door de hemel compleet gemaakt in Channel {a}-{b}.",
  "today.weatherContrast.typeQuietSky":
    "Een stille persoonlijke hemel voor een {type}: de energie blijft {energy}.",
  "today.weatherContrast.typeDefaultSpace":
    "{type}-baseline: {space}-ruimte, zonder een kenmerkende hemelcue.",
  "today.weatherContrast.mildOverlay": "Een milde hemeltoon op een {energy} dag, geen energiestoot.",
};
for (const key of Object.keys(ROTATION_EN)) {
  assert.equal(enMessages[key], ROTATION_EN[key], `en ${key}`);
  assert.equal(nlMessages[key], ROTATION_NL[key], `nl ${key}`);
  for (const locale of ["de", "es", "fr"]) {
    assert.equal(keysOf(catalogs[locale]).includes(key), false, `${locale} must not add ${key}`);
  }
}

function tFrom(catalog) {
  return (key, vars) => {
    const raw = catalog[key] ?? enMessages[key] ?? String(key);
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, name) =>
      vars[name] != null ? String(vars[name]) : `{${name}}`
    );
  };
}

function line(locale, input) {
  return energySpaceAsideLine({ t: tFrom(locale === "nl" ? nlMessages : enMessages), ...input });
}

function hangingChannel({ natal, transit, centers, windowStart, kind }) {
  const channel = {
    gates: [natal, transit],
    name: "Hanging",
    centers,
    natal_gates: [natal],
    transit_gates: [transit],
  };
  if (kind !== undefined) channel.kind = kind;
  if (windowStart !== undefined) channel.window_start = windowStart;
  return channel;
}

const EVEN_DAY = "2026-12-01";
const ODD_DAY = "2026-12-02";
assert.equal(noveltyDayOrdinal(EVEN_DAY) % 2, 0, "2026-12-01 is an even novelty ordinal");
assert.equal(noveltyDayOrdinal(ODD_DAY) % 2, 1, "2026-12-02 is an odd novelty ordinal");
assert.equal(noveltyDayOrdinal("2026-02-31"), null);
assert.equal(noveltyDayOrdinal("2026-12-02T00:00:00Z"), null);
assert.equal(noveltyDayOrdinal(null), null);

// Lumen braid: invented Generator, sticky Steady / Focus, type-default driver.
const lumen = {
  energy: 3,
  space: "focus",
  natalType: "Generator",
  hasNatal: true,
  chipsShown: true,
  definedCenters: ["Sacral", "Throat"],
  newlyDefinedCenters: [],
  bridgedChannels: [],
  driverParts: [{ key: "today.driver.typeDefaultFocus" }],
  moveHeadline: "Wait for something real to answer.",
};
const lumenEven = line("en", { ...lumen, noveltyDay: EVEN_DAY });
const lumenOdd = line("en", { ...lumen, noveltyDay: ODD_DAY });
assert.equal(lumenEven.text, "Steady day, and work in a quiet corner.");
assert.equal(lumenEven.kind, "standing");
assert.equal(
  lumenOdd.text,
  "Generator baseline: Focus corner space, with no distinctive sky cue."
);
assert.equal(lumenOdd.key, "today.weatherContrast.typeDefaultSpace");
assert.notEqual(lumenEven.text, lumenOdd.text);
assert.deepEqual(line("en", { ...lumen, noveltyDay: ODD_DAY }), lumenOdd);
assert.equal(
  line("nl", { ...lumen, noveltyDay: ODD_DAY }).text,
  "Generator-baseline: Focushoek-ruimte, zonder een kenmerkende hemelcue."
);
assert.equal(
  line("en", { ...lumen, noveltyDay: "not-a-day" }).text,
  lumenEven.text
);

// Northglass tonic: invented Manifesting Generator, mild overlay, not a type-default driver.
const northglass = {
  ...lumen,
  natalType: "Manifesting Generator",
  driverParts: [{ key: "today.driver.noSpike" }],
};
assert.equal(line("en", { ...northglass, noveltyDay: EVEN_DAY }).text, lumenEven.text);
assert.equal(
  line("en", { ...northglass, noveltyDay: ODD_DAY }).text,
  "A mild sky tone on a Steady day, no energy spike."
);
assert.equal(
  line("en", {
    ...northglass,
    driverParts: [{ key: "today.driver.mildOverlay" }],
    noveltyDay: ODD_DAY,
  }).kind,
  "mildOverlay"
);
assert.notEqual(
  line("en", { ...northglass, noveltyDay: ODD_DAY }).text,
  "Charged day"
);

// Quiet moss: invented Projector. Quiet sky, then a temporary Sacral.
const quietMoss = {
  energy: 2,
  space: "alone",
  natalType: "Projector",
  hasNatal: true,
  chipsShown: true,
  definedCenters: ["Ajna", "Throat"],
  newlyDefinedCenters: [],
  bridgedChannels: [],
  driverParts: [{ key: "today.driver.typeQuietSky" }],
  moveHeadline: "Wait for the invitation.",
};
assert.equal(
  line("en", { ...quietMoss, noveltyDay: ODD_DAY }).text,
  "A quiet personal sky for a Projector: energy stays Low."
);
assert.equal(
  line("nl", { ...quietMoss, noveltyDay: ODD_DAY }).text,
  "Een stille persoonlijke hemel voor een Projector: de energie blijft Laag."
);
assert.equal(
  line("en", {
    ...quietMoss,
    driverParts: [{ key: "today.driver.projectorAlone" }],
    noveltyDay: ODD_DAY,
  }).kind,
  "typeQuietSky"
);
const quietSacral = line("en", {
  ...quietMoss,
  energy: 4,
  space: "out",
  newlyDefinedCenters: ["Sacral"],
  driverParts: [{ key: "today.driver.tempSacralBorrowed" }],
  noveltyDay: ODD_DAY,
});
assert.equal(quietSacral.kind, "tempCenter");
assert.equal(
  quietSacral.text,
  "A temporary Sacral is defined by today's sky: borrowed, not a Type change."
);
assert.match(quietSacral.text, /not a Type change/);

// Paper mint: invented Manifestor and Reflector type defaults, then a borrowed G.
assert.equal(
  line("en", {
    energy: 3,
    space: "alone",
    natalType: "Manifestor",
    hasNatal: true,
    chipsShown: true,
    definedCenters: ["Throat"],
    newlyDefinedCenters: [],
    bridgedChannels: [],
    driverParts: [{ key: "today.driver.manifestorAlone" }],
    noveltyDay: ODD_DAY,
  }).text,
  "Manifestor baseline: Alone space, with no distinctive sky cue."
);
assert.equal(
  line("en", {
    energy: 3,
    space: "out",
    natalType: "Reflector",
    hasNatal: true,
    chipsShown: true,
    definedCenters: [],
    newlyDefinedCenters: [],
    bridgedChannels: [],
    driverParts: [{ key: "today.driver.reflectorOut" }],
    noveltyDay: ODD_DAY,
  }).text,
  "Reflector baseline: Out & about space, with no distinctive sky cue."
);
const paperMintG = line("en", {
  energy: 4,
  space: "nature",
  natalType: "Reflector",
  hasNatal: true,
  chipsShown: true,
  definedCenters: [],
  newlyDefinedCenters: ["G"],
  bridgedChannels: [],
  driverParts: [{ key: "today.driver.reflectorOut" }, { key: "today.driver.gCenterNature" }],
  noveltyDay: ODD_DAY,
});
assert.equal(paperMintG.kind, "tempCenter");
assert.match(paperMintG.text, /temporary Identity/);
assert.notEqual(paperMintG.key, "today.weatherContrast.typeDefaultSpace");

// Hanging baseline. Throat natal-defined prefers center-lit. Open Throat may use hanging Gate 10-20.
const throatBridge = hangingChannel({
  natal: 10,
  transit: 20,
  centers: ["G", "Throat"],
  windowStart: "2026-11-01",
  kind: "hanging",
});
assert.equal(
  line("en", {
    ...lumen,
    definedCenters: ["Throat", "Sacral"],
    bridgedChannels: [throatBridge],
    driverParts: [],
    noveltyDay: ODD_DAY,
  }).text,
  "Today's sky is lighting your defined Throat."
);
assert.equal(
  line("en", {
    ...lumen,
    definedCenters: ["Sacral"],
    bridgedChannels: [throatBridge],
    driverParts: [],
    noveltyDay: ODD_DAY,
  }).text,
  "Your hanging Gate 10 is completed by the sky in Channel 10-20."
);
assert.equal(
  line("en", {
    ...lumen,
    definedCenters: ["Sacral"],
    bridgedChannels: [
      hangingChannel({ natal: 10, transit: 20, centers: ["G", "Throat"] }),
    ],
    driverParts: [],
    noveltyDay: ODD_DAY,
  }).kind,
  "hangingCompleted"
);
assert.equal(
  line("en", {
    ...lumen,
    definedCenters: [],
    newlyDefinedCenters: ["Sacral", "Head"],
    bridgedChannels: [],
    driverParts: [],
    noveltyDay: ODD_DAY,
  }).text,
  "A temporary Head is defined by today's sky: borrowed, not a Type change."
);
assert.equal(
  line("en", {
    ...lumen,
    definedCenters: ["Throat"],
    bridgedChannels: [
      hangingChannel({
        natal: 10,
        transit: 20,
        centers: ["G", "Throat"],
        kind: "transit_transit",
      }),
    ],
    driverParts: [],
    noveltyDay: ODD_DAY,
  }).key,
  "today.weatherAlt"
);

const earlier = hangingChannel({
  natal: 10,
  transit: 20,
  centers: ["G", "Throat"],
  windowStart: "2026-11-01",
  kind: "hanging",
});
const startsToday = hangingChannel({
  natal: 57,
  transit: 10,
  centers: ["Spleen", "G"],
  windowStart: ODD_DAY,
  kind: "hanging",
});
const lead = line("en", {
  energy: 3,
  space: "focus",
  natalType: "Generator",
  hasNatal: true,
  chipsShown: true,
  definedCenters: [],
  newlyDefinedCenters: [],
  bridgedChannels: [earlier, startsToday],
  driverParts: [],
  noveltyDay: ODD_DAY,
});
assert.match(lead.text, /Gate 57/);
assert.doesNotMatch(lead.text, /completes today|Today's Gate/);

const hangingOnly = line("en", {
  ...lumen,
  definedCenters: [],
  bridgedChannels: [throatBridge],
  driverParts: [],
  noveltyDay: ODD_DAY,
});
assert.equal(hangingOnly.kind, "hangingCompleted");
assert.equal(
  line("en", {
    ...lumen,
    definedCenters: [],
    bridgedChannels: [throatBridge],
    driverParts: [],
    noveltyDay: ODD_DAY,
    visibleSkyLines: [hangingOnly.text],
  }).key,
  "today.weatherAlt"
);

// Quiet same-weather does not repeat on the next novelty day, and chips stay a separate flag.
const quietEven = line("en", { ...lumen, chipsShown: false, noveltyDay: EVEN_DAY });
const quietOdd = line("en", { ...lumen, chipsShown: false, noveltyDay: ODD_DAY });
assert.equal(quietEven.text, "Same weather as yesterday.");
assert.equal(quietEven.key, "today.weatherSame");
assert.notEqual(quietOdd.key, "today.weatherSame");
assert.equal(quietOdd.kind, "typeDefaultSpace");
assert.notEqual(quietEven.text, quietOdd.text);

// No natal chart: odd lane is only the alt wording.
assert.equal(
  line("en", {
    ...lumen,
    hasNatal: false,
    newlyDefinedCenters: ["Sacral"],
    bridgedChannels: [throatBridge],
    noveltyDay: ODD_DAY,
  }).text,
  "Steady energy. Focus corner space."
);
assert.equal(
  line("nl", {
    energy: 3,
    space: "people",
    natalType: null,
    hasNatal: false,
    chipsShown: true,
    noveltyDay: ODD_DAY,
  }).text,
  "Energie: Stabiel. Ruimte: Mensen."
);

// Overlay driver already won: do not emit the type-default line.
assert.equal(
  line("en", {
    ...lumen,
    driverParts: [
      { key: "today.driver.typeDefaultFocus" },
      { key: "today.driver.throatPeople" },
    ],
    noveltyDay: ODD_DAY,
  }).key,
  "today.weatherAlt"
);

// A contrast equal to today's Move is skipped.
assert.equal(
  line("en", {
    ...lumen,
    moveHeadline: "Generator baseline: Focus corner space, with no distinctive sky cue.",
    noveltyDay: ODD_DAY,
  }).key,
  "today.weatherAlt"
);

// People standing line stays the locked clause on an even chip day.
assert.equal(
  line("en", { ...lumen, space: "people", noveltyDay: EVEN_DAY }).text,
  "Steady day, and be with people."
);
assert.equal(
  line("nl", { ...lumen, space: "people", noveltyDay: EVEN_DAY }).text,
  "Stabiele dag, en wees bij mensen."
);

for (const locale of ["de", "es", "fr", "nl"]) {
  const src = catalogs[locale];
  for (const key of WEATHER_KEYS) {
    const val = valueOf(src, key);
    const english = EN_LOCKED[key];
    assert.ok(val && val.trim(), `${locale} ${key} is empty`);
    assert.notEqual(val, english, `${locale} ${key} must be a real translation, not English`);
  }
}

console.log(
  `assert-today-energy-space PASS (text-fg on elevated Linen ${linenFg.toFixed(2)}:1, Basalt ${basaltFg.toFixed(2)}:1; fg-secondary on elevated Linen ${linenSec.toFixed(2)}:1, Basalt ${basaltSec.toFixed(2)}:1)`,
);
