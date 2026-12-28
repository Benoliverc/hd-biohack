/**
 * Today Soul highlight box.
 * Run: npx tsx scripts/assert-today-soul-highlight.mjs
 *
 * Placement above the Human Design fact, hide rules, sky lit wording,
 * fallback without a today claim, quiet wording, two day rotation,
 * and English plus Dutch strings.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildSoulHighlightView,
  pickRotatedPerson,
  pickRotatedTheme,
  sharedThemesFromPair,
  shouldShowSoulHighlight,
  skyTouchesTheme,
  stableOtherPeople,
  twoDayBucket,
} from "../src/lib/todaySoulHighlight.ts";
import {
  CHANNEL_HIGHLIGHT_COPY,
  HIGHLIGHT_UI,
} from "../src/lib/todaySoulHighlightCopy.ts";
import { CHANNEL_NAMES } from "../src/lib/bodygraphGeometryV2.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const todayInd = read("src/components/TodayIndication.tsx");
const highlightUi = read("src/components/TodaySoulHighlight.tsx");
const highlightCss = read("src/components/today-soul-highlight.css");
const pairMark = read("src/components/soul/SoulPairMark.tsx");
const pairCss = read("src/components/soul/soul-pair.css");
const soulPage = read("src/app/soul/page.tsx");
const copySrc = read("src/lib/todaySoulHighlightCopy.ts");
const logicSrc = read("src/lib/todaySoulHighlight.ts");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const pkg = read("package.json");

assert.ok(
  pkg.includes('"assert:today-soul-highlight": "npx tsx scripts/assert-today-soul-highlight.mjs"'),
  "package.json wires assert:today-soul-highlight",
);

const coachIdx = todayInd.indexOf("<div>{literacyCoach}</div>");
const boxIdx = todayInd.indexOf("<TodaySoulHighlight");
const factIdx = todayInd.indexOf('id="hd-fact-of-the-day"');
assert.ok(coachIdx >= 0, "literacy coach slot stays on Today");
assert.ok(boxIdx > coachIdx, "Soul highlight sits after the literacy coach slot");
assert.ok(factIdx > boxIdx, "Soul highlight sits directly above the Human Design fact");
assert.match(todayInd, /today\.moveForToday/, "Move label stays Your Move for today");
assert.match(todayInd, /data-testid="main-action-why-details"/, "Why this stays on the Move");
assert.equal(
  todayInd.includes("Awakening (Bridge 10-20)"),
  false,
  "old mockup Move chip is not copied onto Today",
);

assert.match(highlightUi, /data-testid="today-soul-highlight"/);
assert.match(highlightUi, /soulSync/);
assert.match(highlightUi, /transitGates/);
assert.match(highlightUi, /writeSoulLastPersonId/);
assert.match(logicSrc, /electromagnetic/);
assert.match(logicSrc, /companionship/);
assert.match(logicSrc, /split_bridges/);
assert.doesNotMatch(logicSrc, /dominance/);
assert.doesNotMatch(copySrc, /[—–]/, "highlight copy has no em dash or en dash");
assert.doesNotMatch(highlightUi, /[—–]/, "highlight UI has no em dash or en dash");
assert.doesNotMatch(highlightCss, /[—–]/, "highlight CSS has no em dash or en dash");

assert.doesNotMatch(
  highlightUi,
  /h-1\.5 w-1\.5 rounded-full bg-growth/,
  "the small green dot is gone from the Soul highlight",
);
assert.match(highlightUi, /FlatPairMark/, "Today uses flat pair mark");
assert.match(highlightUi, /is-partner/, "Today supports partner tint");
assert.match(highlightUi, /is-friend/, "Today supports friend tint");
assert.match(highlightUi, /today-aligned-footer/, "Today uses Option A Card Footer");
assert.match(highlightUi, /data-testid="today-soul-highlight-header"/, "label row stays tagged");
assert.match(highlightUi, /data-testid="today-soul-highlight-channel"/, "channel chip stays rendered");
assert.match(highlightUi, /today-soul-highlight-line today-aligned-headline display-serif/, "lights line uses Newsreader");
assert.match(highlightCss, /\.today-soul-flat-mark/, "flat pair mark class present");
assert.match(en, /'soul\.pair\.us': 'us'/);
assert.match(nl, /'soul\.pair\.us': 'samen'/);
assert.match(pairMark, /aria-hidden/, "SoulPairMark stays decorative");
assert.match(pairMark, /isPartner \? "♡" : usLabel/, "SoulPairMark still supports the Partner heart");
assert.match(pairCss, /width:\s*87px/, "Soul pair mark stays 87 px wide");
assert.match(pairCss, /height:\s*54px/, "Soul pair mark stays 54 px tall");
assert.doesNotMatch(soulPage, /<SoulPairMark /, "Soul pair card no longer mounts the overlapping pair mark");
assert.doesNotMatch(soulPage, /today-soul-highlight/, "Soul page is unchanged by the Today header");

const FORBIDDEN = /\b(sky|battery|wave|charge|borrowed energy|plain language|friends?)\b/i;
for (const [key, row] of Object.entries(CHANNEL_HIGHLIGHT_COPY)) {
  assert.ok(CHANNEL_NAMES[key], `copy exists for channel ${key}`);
  for (const loc of ["en", "nl"]) {
    assert.ok(row.theme[loc], `${key} ${loc} theme`);
    assert.ok(row.action[loc], `${key} ${loc} action`);
    assert.doesNotMatch(row.theme[loc], FORBIDDEN, `${key} ${loc} theme stays everyday`);
    assert.doesNotMatch(row.action[loc], /[—–]/, `${key} ${loc} action has no dash`);
    assert.doesNotMatch(row.theme[loc], /[—–]/, `${key} ${loc} theme has no dash`);
    assert.match(row.action[loc], /\{name\}/, `${key} ${loc} action names the person`);
  }
}
assert.equal(Object.keys(CHANNEL_HIGHLIGHT_COPY).length, 36, "one phrase per channel");

assert.equal(HIGHLIGHT_UI.en.skyLabel, "WITH {name} · TODAY");
assert.equal(HIGHLIGHT_UI.nl.skyLabel, "MET {name} · VANDAAG");
assert.equal(
  HIGHLIGHT_UI.en.skyLine,
  "Today lights a theme you share with {name}: {theme}.",
);
assert.equal(
  HIGHLIGHT_UI.nl.skyLine,
  "Vandaag licht een thema op dat jij met {name} deelt: {theme}.",
);
assert.equal(HIGHLIGHT_UI.en.tryThis, "Try this:");
assert.equal(HIGHLIGHT_UI.nl.tryThis, "Probeer dit:");
assert.equal(HIGHLIGHT_UI.en.sharedToday, "Shared today");
assert.equal(HIGHLIGHT_UI.nl.sharedToday, "Vandaag gedeeld");
assert.equal(HIGHLIGHT_UI.en.openSoul, "Open Soul");
assert.equal(HIGHLIGHT_UI.nl.openSoul, "Open Soul");
assert.equal(HIGHLIGHT_UI.en.fallbackLabel, "BETWEEN YOU · {name}");
assert.equal(HIGHLIGHT_UI.nl.fallbackLabel, "TUSSEN JULLIE · {name}");
assert.equal(
  HIGHLIGHT_UI.en.quietLine,
  "With {name}, closeness works best when you choose it.",
);
assert.equal(
  HIGHLIGHT_UI.en.quietAction,
  "plan one short check in with {name}, not a long talk.",
);
assert.equal(
  HIGHLIGHT_UI.nl.quietAction,
  "plan één kort check-in met {name}, geen lang gesprek.",
);
assert.match(HIGHLIGHT_UI.nl.quietLine, /\{name\}/);

assert.equal(
  shouldShowSoulHighlight({
    proUnlocked: false,
    hasNatal: true,
    otherPeopleCount: 1,
    pairLoaded: true,
    pairFailed: false,
  }),
  false,
  "hidden for free users",
);
assert.equal(
  shouldShowSoulHighlight({
    proUnlocked: true,
    hasNatal: true,
    otherPeopleCount: 0,
    pairLoaded: true,
    pairFailed: false,
  }),
  false,
  "hidden with no other person",
);
assert.equal(
  shouldShowSoulHighlight({
    proUnlocked: true,
    hasNatal: false,
    otherPeopleCount: 1,
    pairLoaded: true,
    pairFailed: false,
  }),
  false,
  "hidden with no natal chart",
);
assert.equal(
  shouldShowSoulHighlight({
    proUnlocked: true,
    hasNatal: true,
    otherPeopleCount: 1,
    pairLoaded: false,
    pairFailed: true,
  }),
  false,
  "hidden when pair data fails",
);
assert.equal(
  shouldShowSoulHighlight({
    proUnlocked: true,
    hasNatal: true,
    otherPeopleCount: 1,
    pairLoaded: true,
    pairFailed: false,
  }),
  true,
  "shown for Pro with another person and loaded pair",
);

const people = stableOtherPeople(
  [
    { id: 1, label: "Me", slot_kind: "self" },
    { id: 9, label: "Bea", slot_kind: "friend" },
    { id: 4, label: "A", slot_kind: "friend" },
  ],
  1,
);
assert.deepEqual(
  people.map((row) => row.id),
  [4, 9],
  "people list stays in stable id order",
);

const dayA = "2026-12-21";
const dayB = "2026-12-22";
const dayC = "2026-12-23";
assert.equal(twoDayBucket(dayA), twoDayBucket(dayB) === twoDayBucket(dayA) ? twoDayBucket(dayA) : twoDayBucket(dayA));
const bucketA = twoDayBucket(dayA);
const sameBucketDay = bucketA === twoDayBucket(dayB) ? dayB : dayC;
const nextBucketDay = bucketA === twoDayBucket(dayB) ? dayC : dayB;
assert.equal(twoDayBucket(dayA), twoDayBucket(sameBucketDay), "two local days share a bucket");
assert.notEqual(twoDayBucket(dayA), twoDayBucket(nextBucketDay), "the next two day slot is a new bucket");
assert.equal(pickRotatedPerson(people, dayA)?.id, pickRotatedPerson(people, sameBucketDay)?.id);
assert.notEqual(pickRotatedPerson(people, dayA)?.id, pickRotatedPerson(people, nextBucketDay)?.id);

const pairShared = {
  channel_roles: {
    electromagnetic: [{ channel: "Awakening", gates: [10, 20] }],
    companionship: [{ channel: "Rhythm", gates: [5, 15] }],
    dominance: [{ channel: "Logic", gates: [4, 63] }],
    compromise: [{ channel: "Curiosity", gates: [11, 56] }],
  },
  split_bridges: [{ gate: 8, channel: "Inspiration" }],
  friend_split_bridges: [],
};
const themes = sharedThemesFromPair(pairShared);
assert.deepEqual(
  themes.map((row) => row.key),
  ["1-8", "10-20", "5-15"],
  "shared themes keep electromagnetic, companionship, and split, not dominance or compromise",
);
assert.equal(skyTouchesTheme(themes.find((row) => row.key === "10-20"), [20]), true);
assert.equal(skyTouchesTheme(themes.find((row) => row.key === "10-20"), [3]), false);

const person = { id: 4, label: "A", slot_kind: "friend" };
const skyEn = buildSoulHighlightView({
  locale: "en",
  dayKey: dayA,
  person,
  pair: {
    channel_roles: { electromagnetic: [{ channel: "Awakening", gates: [10, 20] }] },
    split_bridges: [],
  },
  transitGates: [20, 41],
});
assert.equal(skyEn?.state, "sky");
assert.equal(skyEn?.label, "WITH A · TODAY");
assert.equal(skyEn?.line, "Today lights a theme you share with A: being yourself out loud.");
assert.equal(skyEn?.actionLead, "Try this:");
assert.equal(
  skyEn?.actionBody,
  "text A one thing you meant to say, then put the phone down.",
);
assert.equal(skyEn?.pill, "Shared today");
assert.equal(skyEn?.openSoul, "Open Soul");

const skyNl = buildSoulHighlightView({
  locale: "nl",
  dayKey: dayA,
  person,
  pair: {
    channel_roles: { electromagnetic: [{ channel: "Awakening", gates: [10, 20] }] },
    split_bridges: [],
  },
  transitGates: [10],
});
assert.equal(skyNl?.label, "MET A · VANDAAG");
assert.equal(skyNl?.line, "Vandaag licht een thema op dat jij met A deelt: jezelf hardop zijn.");
assert.equal(skyNl?.actionLead, "Probeer dit:");
assert.equal(
  skyNl?.actionBody,
  "stuur A één ding dat je wilde zeggen, en leg dan je telefoon weg.",
);
assert.equal(skyNl?.pill, "Vandaag gedeeld");

const fallbackEn = buildSoulHighlightView({
  locale: "en",
  dayKey: dayA,
  person,
  pair: {
    channel_roles: { electromagnetic: [{ channel: "Awakening", gates: [10, 20] }] },
    split_bridges: [],
  },
  transitGates: [3, 41],
});
assert.equal(fallbackEn?.state, "fallback");
assert.equal(fallbackEn?.label, "BETWEEN YOU · A");
assert.equal(
  fallbackEn?.line,
  "Together you share Awakening: being yourself out loud lands easier next to them.",
);
assert.doesNotMatch(fallbackEn?.label || "", /today/i);
assert.doesNotMatch(fallbackEn?.line || "", /today/i);
assert.notEqual(fallbackEn?.pill, "Shared today");
assert.equal(fallbackEn?.pill, "Awakening");

const fallbackNl = buildSoulHighlightView({
  locale: "nl",
  dayKey: dayA,
  person,
  pair: {
    channel_roles: { electromagnetic: [{ channel: "Awakening", gates: [10, 20] }] },
    split_bridges: [],
  },
  transitGates: [3],
});
assert.equal(fallbackNl?.label, "TUSSEN JULLIE · A");
assert.equal(
  fallbackNl?.line,
  "Samen delen jullie Ontwaken: jezelf hardop zijn landt makkelijker naast hen.",
);
assert.doesNotMatch(fallbackNl?.line || "", /vandaag/i);
assert.equal(fallbackNl?.pill, "Ontwaken");

const quietEn = buildSoulHighlightView({
  locale: "en",
  dayKey: dayA,
  person,
  pair: {
    channel_roles: {
      dominance: [{ channel: "Logic", gates: [4, 63] }],
      compromise: [],
      electromagnetic: [],
      companionship: [],
    },
    split_bridges: [],
  },
  transitGates: [4, 63],
});
assert.equal(quietEn?.state, "quiet");
assert.equal(quietEn?.line, "With A, closeness works best when you choose it.");
assert.equal(quietEn?.actionBody, "plan one short check in with A, not a long talk.");
assert.equal(quietEn?.pill, null);
assert.doesNotMatch(`${quietEn?.label} ${quietEn?.line} ${quietEn?.pill}`, /today/i);

const quietNl = buildSoulHighlightView({
  locale: "nl",
  dayKey: dayA,
  person,
  pair: { channel_roles: {}, split_bridges: [] },
  transitGates: [10],
});
assert.equal(quietNl?.state, "quiet");
assert.match(quietNl?.line || "", /Met A/);
assert.equal(quietNl?.actionBody, "plan één kort check-in met A, geen lang gesprek.");
assert.doesNotMatch(`${quietNl?.line} ${quietNl?.actionBody}`, /vandaag/i);

const onePersonThemes = sharedThemesFromPair(pairShared);
const themeDayA = pickRotatedTheme(onePersonThemes, dayA)?.key;
const themeSameReload = pickRotatedTheme(onePersonThemes, dayA)?.key;
const themeNextDay = pickRotatedTheme(onePersonThemes, dayB)?.key;
assert.equal(themeDayA, themeSameReload, "one person keeps the same theme on same-day reload");
assert.notEqual(themeDayA, themeNextDay, "one person rotates the shared theme daily");

const withPartner = [
  { id: 2, label: "Priya", slot_kind: "friend", role: "person" },
  { id: 9, label: "Ren", slot_kind: "friend", role: "partner" },
];
assert.equal(pickRotatedPerson(withPartner, dayA)?.id, 9, "partner takes priority over lower-id non-partner");
assert.equal(pickRotatedPerson(withPartner, nextBucketDay)?.id, 9, "partner remains prioritized across buckets");

const skyReload = buildSoulHighlightView({
  locale: "en",
  dayKey: dayA,
  person,
  pair: pairShared,
  transitGates: [8, 10, 15],
});
const skySameDay = buildSoulHighlightView({
  locale: "en",
  dayKey: dayA,
  person,
  pair: pairShared,
  transitGates: [8, 10, 15],
});
assert.equal(skyReload?.channelKey, skySameDay?.channelKey, "reload on the same day keeps the theme");

console.log("PASS assert-today-soul-highlight");
