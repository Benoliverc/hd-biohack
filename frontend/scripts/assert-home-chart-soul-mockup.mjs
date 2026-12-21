/**
 * Logged-in Home mockup: Pro hero, live Today / Protocols / Chart / Soul cards.
 * Run: npx tsx scripts/assert-home-chart-soul-mockup.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const home = read("src/app/page.tsx");
const cards = read("src/components/home/HomeLiveCards.tsx");
const live = read("src/lib/homeLive.ts");
const hook = read("src/lib/useHomeLive.ts");
const css = read("src/app/home-pro.css");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const pkg = read("package.json");

const { firstSentence, howYouDecideLine, chartDetailsFromRow, quietPairLabel } = await import(
  "../src/lib/homeLive.ts"
);
const { snapshotStrategyCopy } = await import("../src/lib/essays/snapshotShortCopy.ts");

assert.ok(pkg.includes('"assert:home-chart-soul-mockup"'), "package.json wires the Home mockup assert");

assert.match(home, /data-testid="home-date"/);
assert.match(home, /data-testid="home-chart-chip"/);
assert.match(home, /ChevronDown/);
assert.match(home, /data-testid="home-how-you-decide"/);
assert.match(home, /data-testid="home-how-you-decide-line"/);
assert.match(home, /data-testid="home-open-chart"/);
assert.match(home, /data-testid="home-primary-today"/);
assert.match(home, /home-pro-hero/);
assert.doesNotMatch(home, /home-secondary-protocols/);
assert.match(home, /t\("home\.title\.hasChart"\)/);
assert.match(home, /t\("home\.blurb\.free"\)/);
assert.match(home, /t\("home\.blurb\.noChart"\)/);
assert.match(home, /t\("home\.morning\.free"\)/);
assert.match(css, /font-size:\s*1\.75rem/);
assert.match(css, /home-pro-hero \[data-testid="home-greeting"\]/);

assert.match(cards, /home\.today\.focusMove/);
assert.match(cards, /home\.today\.spotTomorrow/);
assert.match(cards, /home\.protocols\.progress/);
assert.match(cards, /home\.soul\.person/);
assert.match(cards, /home\.soul\.headline/);
assert.match(cards, /ShareBodygraphV2/);
assert.match(cards, /home-soul-circles/);
assert.doesNotMatch(cards, /soulPersonDisplayName|partnerFirstNameFromLabel/);
assert.doesNotMatch(cards, /friend\.label|person\.label|selectedFriend/);

assert.match(hook, /api\.charts/);
assert.match(hook, /\.transitsToday/);
assert.match(hook, /api\.protocol/);
assert.match(hook, /api\.soulSync/);
assert.match(hook, /cancelled = true/);
assert.match(live, /snapshotStrategyCopy/);
assert.match(live, /firstSentence/);

const strategies = [
  "To Respond",
  "To Respond (then inform)",
  "To Inform",
  "Wait for the Invitation",
  "Wait a Lunar Cycle",
];
const expected = {
  en: [
    "Wait for something real to answer (a person, a question, or an opportunity) before you start.",
    "Wait for a gut yes before you move.",
    "You are designed to start, but tell the people it will touch before you act.",
    "Share your guidance where you are recognized and asked in.",
    "For big choices, sample across about a month so clarity can settle.",
  ],
  nl: [
    "Wacht op iets echts om op te antwoorden (een persoon, een vraag of een kans) voordat je begint.",
    "Wacht op een ja vanuit je buik voordat je beweegt.",
    "Je bent gemaakt om te beginnen, maar vertel het de mensen die het raakt voordat je handelt.",
    "Deel je begeleiding waar je wordt herkend en naar binnen wordt gevraagd.",
    "Proef grote keuzes ongeveer een maand, zodat helderheid kan landen.",
  ],
};
for (const locale of ["en", "nl"]) {
  strategies.forEach((strategy, i) => {
    const copy = snapshotStrategyCopy(strategy, locale);
    assert.equal(firstSentence(copy), expected[locale][i], `${locale} ${strategy} first sentence`);
    assert.equal(
      howYouDecideLine({ strategy, chart: {} }, locale),
      expected[locale][i],
      `${locale} ${strategy} Home line`,
    );
  });
}

assert.equal(
  firstSentence("Share your guidance where you are recognized and asked in. You are not here to chase."),
  "Share your guidance where you are recognized and asked in.",
);

const details = chartDetailsFromRow({
  id: 1,
  birth_city: "Wetteren",
  type: "Projector",
  profile: "2/4",
  authority: "Self-Projected",
  strategy: "Wait for the Invitation",
  chart: {
    type: "Projector",
    profile: "2/4",
    authority: "Self-Projected",
    strategy: "Wait for the Invitation",
    defined_centers: ["G"],
    channels: [{ gates: [4, 63], name: "Logic" }],
  },
});
assert.ok(details);
assert.equal(details.type, "Projector");
assert.equal(details.profile, "2/4: Hermit / Opportunist");
assert.deepEqual(details.channels, ["4-63: Logic"]);
assert.equal(quietPairLabel("Projector", "2/4"), "Projector · 2/4");

function catalogValue(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const m = src.match(re);
  return m ? m[2] : null;
}

const lockedCopy = {
  "home.today.focusMove": ["Focus on your primary Move: {headline}", "Focus op je primaire Move: {headline}"],
  "home.today.spotTomorrow": [
    "Spot pressure and openings before planning tomorrow",
    "Zie druk en openingen voordat je morgen plant",
  ],
  "home.protocols.bodyLive": [
    "A checkable morning, midday, and evening stack shaped by your chart & today’s sky.",
    "Een afvinkbare stack voor ochtend, middag en avond, gevormd door je chart & de hemel van vandaag.",
  ],
  "home.protocols.progress": ["{done} of {total} Completed", "{done} van {total} afgevinkt"],
  "home.soul.person": ["person", "person"],
  "home.soul.headline": ["You and person", "You en person"],
  "home.soul.meet": ["Where your two charts meet.", "Waar jullie twee charts elkaar ontmoeten."],
  "home.soul.us": ["us", "samen"],
  "home.chart.profileLabel": ["Profile", "Profiel"],
  "home.chart.authorityStrategy": ["Authority · Strategy", "Authority · Strategy"],
};
for (const [key, [enVal, nlVal]] of Object.entries(lockedCopy)) {
  assert.equal(catalogValue(en, key), enVal, `en ${key}`);
  assert.equal(catalogValue(nl, key), nlVal, `nl ${key}`);
}

assert.equal(catalogValue(en, "home.title.hasChart"), "Start with Today’s Move.");
assert.equal(catalogValue(en, "home.blurb.pro"), "One clear Move for today's sky, plus a short stack you can check off. Start on Today, or jump straight to your tools below.");
assert.equal(catalogValue(en, "home.morning.pro"), "Active chart. All Today and Protocols guidance reads from this profile.");

const added = [
  home,
  cards,
  live,
  hook,
  css,
  catalogValue(en, "home.today.focusMove"),
  catalogValue(nl, "home.today.focusMove"),
  catalogValue(en, "home.protocols.bodyLive"),
  catalogValue(nl, "home.protocols.bodyLive"),
  catalogValue(nl, "home.soul.meet"),
].join("\n");
assert.doesNotMatch(added, /[\u2013\u2014]/);
assert.doesNotMatch(nl, /Hoe u besluit/);
assert.doesNotMatch(catalogValue(nl, "home.soul.meet") || "", /\bu\b/);
assert.doesNotMatch(added, /Offer your guidance where you are recognized and invited/);

assert.match(cards, /\{t\("home\.soul\.person"\)\}/);
assert.doesNotMatch(cards, /home\.soul\.personName|saved person's real name/);

console.log("PASS assert-home-chart-soul-mockup");
