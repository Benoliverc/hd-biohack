/**
 * Always-on channels vs sky completions.
 * Run: npx tsx scripts/assert-always-on-vs-sky-channels.mjs
 *
 * Today says a bridge started today only when window_start is a known
 * YYYY-MM-DD equal to the novelty day. Chart names natal channels as always on
 * and hanging gates as not a full channel. Sky details no longer claims every
 * wire is completed "today".
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(root, "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
// Fact-of-the-day colour edits globals.css. Scope diff is against live main, not 2c646243.
const PIN = "856c7a8e7b0e566134df78d92bb56031206af364";

const {
  bridgeStartedOnNoveltyDay,
  bridgeWindowText,
  formatBridgeDate,
  skyCompletesParts,
  skyCompletesText,
} = await import("../src/lib/bridgedChannels.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");

const todayInd = read("src/components/TodayIndication.tsx");
const deepDive = read("src/components/ChartDeepDive.tsx");
const bridged = read("src/lib/bridgedChannels.ts");
const pkg = read("package.json");
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");

function t(locale) {
  return (key, vars) => translate(locale, key, vars);
}
const tEn = t("en");
const tNl = t("nl");

assert.equal(pkg.split('"assert:always-on-vs-sky-channels"').length - 1, 1);
assert.match(
  pkg,
  /"assert:always-on-vs-sky-channels": "npx tsx scripts\/assert-always-on-vs-sky-channels\.mjs"/
);

const LOCKED = {
  en: {
    "today.skyCompletes.heading": "Completed by the sky",
    "today.skyCompletes.notAlwaysOn": "This is not a channel that is always on in your chart.",
    "today.skyCompletes.startedToday":
      "Today, sky Gate {m}{planetPhrase} completes your hanging Gate {n} (Bridge {a}-{b}): {name}, joining {centerA} and {centerB}.",
    "today.skyCompletes.ongoing":
      "Sky Gate {m}{planetPhrase} has been completing your hanging Gate {n} (Bridge {a}-{b}): {name}, joining {centerA} and {centerB}.",
    "today.skyCompletes.justForToday": "Just for today.",
    "today.skyCompletes.onThrough": "On through {end}.",
    "today.skyCompletes.open": "See it in Sky deep dive",
    "today.skyCompletes.more": "See {k} more in Sky deep dive",
    "page.today.bridgesLead":
      "For a while, the sky connects a gate you already have with the gate that completes it. While that connection is on, you may feel that theme more strongly. It ends when the sky moves on. It is not a channel that is always on in your chart, and it does not change your Type.",
    "page.today.bridgeMeaningFallback": "While this is on, you may feel this theme more strongly. It ends when the sky moves on.",
    "chart.deepDive.activeChannels": "Always on in your chart \u00b7 {n} defined. Tap each to expand.",
    "chart.deepDive.alwaysOnHelp":
      "These are full channels in your design. They do not come and go with the sky. If the sky is completing a hanging gate for a while, that is on Today and in Sky deep dive, not in this list.",
    "chart.deepDive.noFullChannels": "No always-on channels (Reflector or hanging-only activations).",
    "chart.deepDive.hangingHelp":
      "You hold one end of a channel. That is not a full channel in your chart. The sky or another person can complete it for a while. If the sky is completing one now, Today and Sky deep dive will say so, including how long it has been on.",
    "chart.deepDive.hangingRow":
      "You hold Gate {held}, waiting for Gate {missing}. Channel {a}-{b}, {name}. This is not a full channel in your chart.",
    "chart.v9.hangingHint": "You hold one end; the sky or another person completes it.",
  },
  nl: {
    "today.skyCompletes.heading": "De hemel maakt dit compleet",
    "today.skyCompletes.notAlwaysOn": "Dit is geen kanaal dat altijd aanstaat in je chart.",
    "today.skyCompletes.startedToday":
      "Vandaag maakt de Gate {m}{planetPhrase} van de hemel je hangende Gate {n} compleet (Bridge {a}-{b}): {name}, en verbindt {centerA} en {centerB}.",
    "today.skyCompletes.ongoing":
      "De Gate {m}{planetPhrase} van de hemel maakt je hangende Gate {n} al compleet (Bridge {a}-{b}): {name}, en verbindt {centerA} en {centerB}.",
    "today.skyCompletes.justForToday": "Alleen voor vandaag.",
    "today.skyCompletes.onThrough": "Tot en met {end}.",
    "today.skyCompletes.open": "Zie het in Sky deep dive",
    "today.skyCompletes.more": "Zie {k} meer in Sky deep dive",
    "page.today.bridgesLead":
      "Een tijdlang verbindt de hemel een poort die je al hebt met de poort die hem compleet maakt. Zolang die verbinding aanstaat, kun je dat thema sterker voelen. Het stopt wanneer de hemel verdergaat. Het is geen kanaal dat altijd aanstaat in je chart, en het verandert je Type niet.",
    "page.today.bridgeMeaningFallback": "Zolang deze brug aanstaat, kun je dit thema sterker voelen. Het stopt wanneer de hemel verdergaat.",
    "chart.deepDive.activeChannels": "Altijd aan in je chart \u00b7 {n} gedefinieerd. Tik er een open.",
    "chart.deepDive.alwaysOnHelp":
      "Dit zijn volle kanalen in je design. Ze komen en gaan niet met de hemel. Als de hemel een hangende Gate een tijdje compleet maakt, staat dat op Today en in Sky deep dive, niet in deze lijst.",
    "chart.deepDive.noFullChannels": "Geen kanalen die altijd aanstaan (Reflector, of alleen hangende Gates).",
    "chart.deepDive.hangingHelp":
      "Je houdt \u00e9\u00e9n uiteinde van een kanaal vast. Dat is geen vol kanaal in je chart. De hemel of een ander persoon kan het een tijdje compleet maken. Als de hemel er nu een compleet maakt, zeggen Today en Sky deep dive dat, inclusief hoe lang het al aanstaat.",
    "chart.deepDive.hangingRow":
      "Je houdt Gate {held} vast, en wacht op Gate {missing}. Channel {a}-{b}, {name}. Dit is geen vol kanaal in je chart.",
    "chart.v9.hangingHint": "Je houdt \u00e9\u00e9n uiteinde vast; de hemel of een ander persoon maakt het af.",
  },
};

for (const locale of ["en", "nl"]) {
  for (const [key, expected] of Object.entries(LOCKED[locale])) {
    assert.equal(translate(locale, key), expected, `${locale} ${key}`);
  }
  const help = translate(locale, "settings.languageHelp");
  assert.doesNotMatch(help, /(^|[^A-Za-zÀ-ÿ])(u|uw)([^A-Za-zÀ-ÿ]|$)/i);
}
assert.equal(translate("en", "settings.languageHelp"), "Choose the language for the app.");
assert.equal(translate("en", "settings.languageHelp").length, 32);
assert.equal(
  sha256(translate("en", "settings.languageHelp")),
  "06d399c7faea2e57662fde998bfac4fd5fe48f2141c85c855806b7221c350174"
);
assert.equal(translate("nl", "settings.languageHelp"), "Kies de taal van de app.");
assert.equal(translate("nl", "settings.languageHelp").length, 24);
assert.equal(
  sha256(translate("nl", "settings.languageHelp")),
  "1400eec00e46dbd3a31eca36c132b540df3d51f5cbeda3e1c93c0cc209e0f420"
);
assert.notEqual(
  translate("en", "chart.bodygraph.activeChannelsHeading"),
  translate("en", "chart.deepDive.activeChannels")
);

for (const key of [
  "today.skyCompletes.startedToday",
  "today.skyCompletes.ongoing",
]) {
  assert.doesNotMatch(translate("en", key), /your Channel/);
  assert.doesNotMatch(translate("nl", key), /je Channel/);
  assert.doesNotMatch(translate("en", key), /\(\)/);
  assert.doesNotMatch(translate("nl", key), /\(\)/);
  assert.match(translate("en", key), /\(Bridge \{a\}-\{b\}\): \{name\}/);
  assert.match(translate("nl", key), /\(Bridge \{a\}-\{b\}\): \{name\}/);
  assert.doesNotMatch(translate("en", key), /[<>]|strong|font-semibold|\u2013|\u2014|\u2018|\u2019/);
  assert.doesNotMatch(translate("nl", key), /[<>]|strong|font-semibold|\u2013|\u2014|\u2018|\u2019|\bPoort\b/);
}
assert.doesNotMatch(enSoul, /chart\.deepDive\.alwaysOnHelp[\s\S]*\bu\b/);
assert.doesNotMatch(translate("nl", "chart.deepDive.hangingRow"), /(^|\s)(u|uw)(\s|$)/i);
assert.doesNotMatch(translate("nl", "today.skyCompletes.notAlwaysOn"), /(^|\s)(u|uw)(\s|$)/i);

function channel(partial) {
  return {
    gates: [10, 20],
    name: "Awakening",
    centers: ["G", "Throat"],
    natal_gates: [10],
    transit_gates: [20],
    kind: "hanging",
    window_start: "2026-04-25",
    window_end: "2027-05-27",
    ...partial,
  };
}

assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-12-01" }), "2026-12-01"), true);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-04-25" }), "2026-12-01"), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: null }), "2026-12-01"), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-12-01" }), null), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-12-01" }), ""), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "not-a-date" }), "not-a-date"), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-02-00" }), "2026-02-00"), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-2-01" }), "2026-2-01"), false);
assert.equal(bridgeStartedOnNoveltyDay(channel({ window_start: "2026-12-01" }), "2026-12-1"), false);
assert.equal(
  bridgeStartedOnNoveltyDay(channel({ window_start: "2026-12-01T00:00:00" }), "2026-12-01T00:00:00"),
  false
);

function parts(partial, day, locale, year = 2026) {
  return skyCompletesParts(channel(partial), locale === "nl" ? tNl : tEn, day, locale, year);
}

const awakening = {
  transit_planets: [{ name: "Uranus", gate: 20, line: 4 }],
};
const enOngoing = parts(awakening, "2026-12-01", "en");
assert.equal(enOngoing.heading, LOCKED.en["today.skyCompletes.heading"]);
assert.equal(enOngoing.caption, LOCKED.en["today.skyCompletes.notAlwaysOn"]);
assert.equal(
  enOngoing.line,
  "Sky Gate 20 (Uranus) has been completing your hanging Gate 10 (Bridge 10-20): Awakening, joining Identity and Throat."
);
assert.equal(enOngoing.emphasis, "(Bridge 10-20): Awakening");
assert.equal(enOngoing.lead + enOngoing.emphasis + enOngoing.trail, enOngoing.line);
assert.equal(enOngoing.trail, ", joining Identity and Throat.");
assert.doesNotMatch(enOngoing.emphasis, /,|joining|verbindt/);
assert.equal(enOngoing.windowLine, "On since 25 Apr 2026 \u00b7 through 27 May 2027.");
assert.equal(enOngoing.lastDay, null);
assert.equal(enOngoing.windowLine, bridgeWindowText(channel(awakening), tEn, "en", 2026));
assert.doesNotMatch(enOngoing.line, /Today|your Channel/);

const nlOngoing = parts(awakening, "2026-12-01", "nl");
assert.equal(nlOngoing.heading, LOCKED.nl["today.skyCompletes.heading"]);
assert.equal(nlOngoing.caption, LOCKED.nl["today.skyCompletes.notAlwaysOn"]);
assert.equal(
  nlOngoing.line,
  "De Gate 20 (Uranus) van de hemel maakt je hangende Gate 10 al compleet (Bridge 10-20): Awakening, en verbindt Identity en Throat."
);
assert.equal(nlOngoing.emphasis, "(Bridge 10-20): Awakening");
assert.equal(nlOngoing.lead + nlOngoing.emphasis + nlOngoing.trail, nlOngoing.line);
assert.equal(nlOngoing.trail, ", en verbindt Identity en Throat.");
assert.doesNotMatch(nlOngoing.emphasis, /,|joining|verbindt/);
assert.equal(nlOngoing.windowLine, "Aan sinds 25 apr 2026 \u00b7 tot en met 27 mei 2027.");
assert.doesNotMatch(nlOngoing.line, /Vandaag|je Channel/);

const intimacy = {
  gates: [6, 59],
  name: "Intimacy",
  centers: ["Sacral", "Solar_Plexus"],
  natal_gates: [6],
  transit_gates: [59],
  transit_planets: [{ name: "Mars", gate: 59, line: 1 }],
  window_start: "2026-11-27",
  window_end: "2026-12-12",
};
const enStart = parts(intimacy, "2026-11-27", "en");
assert.equal(
  enStart.line,
  "Today, sky Gate 59 (Mars) completes your hanging Gate 6 (Bridge 6-59): Intimacy, joining Sacral and Solar Plexus."
);
assert.equal(enStart.emphasis, "(Bridge 6-59): Intimacy");
assert.equal(enStart.lead + enStart.emphasis + enStart.trail, enStart.line);
assert.equal(enStart.trail, ", joining Sacral and Solar Plexus.");
assert.equal(enStart.windowLine, "On through 12 Dec 2026.");
assert.equal(
  enStart.windowLine,
  tEn("today.skyCompletes.onThrough", { end: formatBridgeDate("2026-12-12", "en", true) })
);
assert.equal(enStart.lastDay, null);
assert.doesNotMatch(enStart.windowLine, /On since/);
const nlStart = parts(intimacy, "2026-11-27", "nl");
assert.equal(
  nlStart.line,
  "Vandaag maakt de Gate 59 (Mars) van de hemel je hangende Gate 6 compleet (Bridge 6-59): Intimacy, en verbindt Sacral en Solar Plexus."
);
assert.equal(nlStart.emphasis, "(Bridge 6-59): Intimacy");
assert.equal(nlStart.trail, ", en verbindt Sacral en Solar Plexus.");
assert.equal(nlStart.windowLine, "Tot en met 12 dec 2026.");

const moonDay = {
  gates: [47, 64],
  name: "Abstraction",
  centers: ["Ajna", "Head"],
  natal_gates: [64],
  transit_gates: [47],
  transit_planets: [{ name: "Moon", gate: 47, line: 2 }],
  window_start: "2026-12-02",
  window_end: "2026-12-02",
};
const enMoon = parts(moonDay, "2026-12-02", "en");
assert.equal(
  enMoon.line,
  "Today, sky Gate 47 (Moon) completes your hanging Gate 64 (Bridge 47-64): Abstraction, joining Ajna and Head."
);
assert.equal(enMoon.emphasis, "(Bridge 47-64): Abstraction");
assert.equal(enMoon.windowLine, "Just for today.");
assert.equal(enMoon.lastDay, null);
assert.doesNotMatch(`${enMoon.windowLine}`, /On since|through/);
const nlMoon = parts(moonDay, "2026-12-02", "nl");
assert.equal(
  nlMoon.line,
  "Vandaag maakt de Gate 47 (Moon) van de hemel je hangende Gate 64 compleet (Bridge 47-64): Abstraction, en verbindt Ajna en Head."
);
assert.equal(nlMoon.emphasis, "(Bridge 47-64): Abstraction");
assert.equal(nlMoon.windowLine, "Alleen voor vandaag.");

const bothPlanets = parts(
  {
    ...intimacy,
    window_start: "2026-11-27",
    window_end: "2026-12-12",
    transit_planets: [
      { name: "Moon", gate: 59, line: 1 },
      { name: "Mars", gate: 59, line: 1 },
    ],
  },
  "2026-12-01",
  "en"
);
assert.match(bothPlanets.line, /Sky Gate 59 \(Moon, Mars\) has been completing/);
assert.equal(bothPlanets.windowLine, "On since 27 Nov \u00b7 through 12 Dec 2026.");
assert.doesNotMatch(bothPlanets.line, /Today,|your Channel/);

const noPlanet = parts({ transit_planets: [] }, "2026-12-01", "en");
assert.match(noPlanet.line, /^Sky Gate 20 has been completing your hanging Gate 10 \(Bridge 10-20\): Awakening,/);
assert.equal(noPlanet.emphasis, "(Bridge 10-20): Awakening");
assert.doesNotMatch(noPlanet.line, /\(\)/);

const missingDay = parts(intimacy, null, "en");
assert.doesNotMatch(missingDay.line, /Today/);
assert.match(missingDay.line, /has been completing/);
assert.equal(missingDay.windowLine, bridgeWindowText(channel(intimacy), tEn, "en", 2026));

const bothNull = parts({ window_start: null, window_end: null, transit_planets: [] }, "2026-12-01", "en");
assert.equal(bothNull.windowLine, "On for a long stretch");
assert.equal(bothNull.lastDay, null);
assert.doesNotMatch(bothNull.line, /Today|\d{4}|Apr|May/);
assert.doesNotMatch(bothNull.windowLine, /\d/);

const startOnly = parts({ window_start: "2026-11-01", window_end: null }, "2026-12-01", "en");
assert.equal(startOnly.windowLine, "On since 1 Nov \u00b7 no clear end in sight");
assert.doesNotMatch(startOnly.windowLine, /2026|2027/);
assert.doesNotMatch(startOnly.line, /Today/);

const endOnly = parts({ window_start: null, window_end: "2027-05-27" }, "2026-12-01", "en");
assert.equal(endOnly.windowLine, "On for a long stretch \u00b7 through 27 May 2027.");
assert.doesNotMatch(endOnly.line, /Today|25 Apr|2026-04/);
assert.equal(endOnly.lastDay, null);

const nlNull = parts({ window_start: null, window_end: null }, "2026-12-01", "nl");
assert.equal(nlNull.windowLine, "Al lange tijd aan");
assert.doesNotMatch(nlNull.line, /Vandaag/);
const nlStartOnly = parts({ window_start: "2026-11-01", window_end: null }, "2026-12-01", "nl");
assert.equal(nlStartOnly.windowLine, "Aan sinds 1 nov \u00b7 geen duidelijk einde in zicht");
const nlEndOnly = parts({ window_start: null, window_end: "2027-05-27" }, "2026-12-01", "nl");
assert.equal(nlEndOnly.windowLine, "Al lange tijd aan \u00b7 tot en met 27 mei 2027.");

const lastDay = parts(
  { window_start: "2026-11-01", window_end: "2026-12-01" },
  "2026-12-01",
  "en"
);
assert.doesNotMatch(lastDay.line, /Today/);
assert.equal(lastDay.windowLine, "On since 1 Nov \u00b7 through 1 Dec 2026.");
assert.equal(lastDay.lastDay, "Last day of this bridge.");
const nlLast = parts(
  { window_start: "2026-11-01", window_end: "2026-12-01" },
  "2026-12-01",
  "nl"
);
assert.equal(nlLast.lastDay, "Laatste dag van deze brug.");
assert.equal(parts(moonDay, "2026-12-02", "en").lastDay, null);

assert.equal(
  skyCompletesText(channel(awakening), tEn, "2026-12-01", "en", 2026),
  enOngoing.line
);
assert.match(
  bridged,
  /export function skyCompletesText\(\s*channel: BridgedChannel,\s*t: TFn,\s*noveltyDay: string \| null \| undefined,\s*locale: Locale,\s*noveltyYear: number/
);

const blockStart = todayInd.indexOf('data-testid="today-sky-completes"');
const blockEnd = todayInd.indexOf('data-testid="sky-story"', blockStart);
const block = todayInd.slice(blockStart, blockEnd);
assert.match(block, /data-testid="today-in-your-chart"/);
assert.match(block, /skyParts\.heading/);
assert.match(block, /data-testid="today-sky-completes-caption"/);
assert.match(block, /skyParts\.caption/);
assert.match(
  block,
  /data-testid="today-sky-completes-line"[\s\S]*\{skyParts\.lead\}[\s\S]*<strong className="font-semibold">\{skyParts\.emphasis\}<\/strong>[\s\S]*\{skyParts\.trail\}/
);
assert.doesNotMatch(block, /skyParts\.line/);
assert.match(
  block,
  /<strong className="font-semibold">\{skyParts\.emphasis\}<\/strong>\s*\{skyParts\.trail\}/
);
assert.match(block, /skyParts\.windowLine/);
assert.match(block, /skyParts\.lastDay/);
assert.match(block, /data-testid="today-sky-completes-open"/);
assert.match(block, /min-h-11/);
assert.match(block, /today\.skyCompletes\.open/);
assert.match(block, /today\.skyCompletes\.more/);
assert.match(block, /mb-1 text-xs font-semibold tracking-wide text-fg-muted/);
assert.match(block, /type-caption text-fg-muted/);
assert.doesNotMatch(block, /t\("today\.inYourChart"\)/);
assert.doesNotMatch(block, /In your chart today/);
assert.doesNotMatch(block, /today\.skyCompletes\.line/);
assert.match(
  todayInd,
  /skyCompletesParts\(skyPick\.lead, t, noveltyDay, locale, noveltyYear\)/
);

assert.match(deepDive, /chart\.channels/);
assert.doesNotMatch(deepDive, /bridged_channels|overlay_transits|transit overlay/);
assert.equal(deepDive.split('t("chart.deepDive.alwaysOnHelp")').length - 1, 2);
assert.equal(deepDive.split('t("chart.deepDive.alwaysOnHelp.other"').length - 1, 2);
assert.match(deepDive, /personName\s*\?\s*t\("chart\.deepDive\.activeChannels\.other"/);
assert.match(deepDive, /personName\s*\?\s*t\("chart\.deepDive\.hangingHelp\.other"/);
assert.match(deepDive, /t\("chart\.deepDive\.hangingRow\.other"/);
assert.equal(
  translate("en", "chart.deepDive.alwaysOnHelp.other", { name: "Kenji" }),
  "These are full channels in Kenji\u2019s design. They do not come and go with the sky. If the sky is completing a hanging gate for a while, that is on Today and in Sky deep dive, not in this list.",
);
assert.equal(
  translate("nl", "chart.deepDive.hangingRow.other", {
    name: "Ren",
    held: 10,
    missing: 20,
    a: 10,
    b: 20,
    channel: "Awakening",
  }),
  `Ren houdt Gate 10 vast, en wacht op Gate 20. Channel 10-20, Awakening. Dit is geen vol kanaal in de chart van Ren.`,
);
assert.equal(translate("en", "today.skyCompletes.notAlwaysOn"), LOCKED.en["today.skyCompletes.notAlwaysOn"]);
assert.match(deepDive, /t\("chart\.deepDive\.activeChannels"/);
assert.match(deepDive, /t\("chart\.deepDive\.noFullChannels"\)/);
assert.match(deepDive, /t\("chart\.deepDive\.hangingHelp"\)/);
assert.match(deepDive, /t\("chart\.deepDive\.hangingRow"/);
assert.match(deepDive, /t\("chart\.deepDive\.hangingGates"\)/);
assert.match(deepDive, /t\("chart\.deepDive\.openHalves"/);
assert.doesNotMatch(deepDive, /t\("chart\.deepDive\.gateHeld"/);
assert.doesNotMatch(deepDive, /t\("chart\.deepDive\.waitingFor"\)/);
const channelsTab = deepDive.slice(deepDive.indexOf('active === "channels"'), deepDive.indexOf('active === "planets"'));
assert.match(channelsTab, /text-xs text-fg-muted/);
assert.equal(
  translate("en", "chart.deepDive.hangingRow", {
    held: 10,
    missing: 20,
    a: 10,
    b: 20,
    name: "Awakening",
  }),
  `You hold Gate 10, waiting for Gate 20. Channel 10-20, Awakening. This is not a full channel in your chart.`
);

const diffNames = execSync(`git diff --name-only ${PIN}`, { cwd: repo, encoding: "utf8" })
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);
const untracked = execSync("git ls-files --others --exclude-standard", {
  cwd: repo,
  encoding: "utf8",
})
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);
const touched = new Set([...diffNames, ...untracked]);
const forbidden = [
  /^backend\//,
  /^frontend\/src\/components\/BodyGraph\.tsx$/,
  /^frontend\/src\/lib\/bodygraphGeometry/,
  /^frontend\/src\/lib\/bodygraphSilhouette/,
  /^frontend\/tailwind\.config\.ts$/,
  /^frontend\/package-lock\.json$/,
  /^frontend\/src\/lib\/todayCopy\.ts$/,
  /^frontend\/src\/lib\/i18n\/messages\/(?:de|fr|es)\.ts$/,
  /^frontend\/src\/lib\/i18n\/messages\/todaySoul\.(?:de|fr|es)\.ts$/,
];
for (const path of touched) {
  if (path === "backend/app/checkin/novelty.py") continue;
  if (path === "backend/tests/test_checkin.py") continue;
  assert.equal(
    forbidden.some((re) => re.test(path)),
    false,
    `out of scope: ${path}`
  );
}
const patch = execSync(`git diff -U0 ${PIN} -- frontend/src`, { cwd: repo, encoding: "utf8" });
const added = patch.split("\n").filter((line) => line.startsWith("+") && !line.startsWith("+++"));
assert.equal(
  added.some((line) => /bodygraphGeometry|bodygraphSilhouette|from ["']@\/components\/BodyGraph/.test(line)),
  false,
  "diff adds no BodyGraph or geometry import"
);
assert.equal(
  execSync(`git diff --name-only ${PIN} -- backend/app/checkin/prescription.py`, {
    cwd: repo,
    encoding: "utf8",
  }).trim(),
  ""
);

assert.equal(nlSoul.includes("today.skyCompletes.heading"), true);
assert.equal(enSoul.includes("today.skyCompletes.line"), true);
assert.doesNotMatch(translate("nl", "chart.deepDive.hangingHelp"), /\bPoort\b/);
assert.doesNotMatch(translate("nl", "chart.deepDive.hangingRow"), /\bPoort\b/);
assert.doesNotMatch(translate("nl", "today.skyCompletes.startedToday"), /\bPoort\b/);

console.log("assert-always-on-vs-sky-channels: ok");
