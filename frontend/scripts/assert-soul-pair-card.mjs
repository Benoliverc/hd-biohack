/**
 * Soul pair card Option A: framed artwork, closed copy, and Why drawer.
 * Run: npx tsx scripts/assert-soul-pair-card.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { translate } from "../src/lib/i18n/I18nProvider.tsx";
import {
  closedCardBadgeThemes,
  composeSoulClosedCard,
  composeSoulWhySections,
  soulPairDisplayName,
  soulSignatureArtworkSrc,
  soulSignatureDarkArtworkSrc,
} from "../src/lib/soulPairCardCopy.ts";
import { partnerFirstNameFromLabel } from "../src/lib/soulPairNames.ts";
import { enSoulBadgeCopy } from "../src/lib/i18n/soulReadings/enBadgeDescriptions.ts";
import { nlSoulBadgeCopy } from "../src/lib/i18n/soulReadings/nlBadgeDescriptions.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const page = read("src/app/soul/page.tsx");
const card = read("src/components/soul/SoulHeroCard.tsx");
const css = read("src/components/soul/soul-pair.css");
const copy = read("src/lib/soulPairCardCopy.ts");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const enBadges = read("src/lib/i18n/soulReadings/enBadgeDescriptions.ts");
const nlBadges = read("src/lib/i18n/soulReadings/nlBadgeDescriptions.ts");
const nlCatalog = read("src/lib/i18n/soulReadings/nl.ts");
const pkg = read("package.json");

const DASH = /[\u2013\u2014]/;
const PLAIN = /plain language/i;

assert.ok(
  pkg.includes('"assert:soul-pair-card": "npx tsx scripts/assert-soul-pair-card.mjs"'),
  "package.json wires assert:soul-pair-card",
);

for (const [label, src] of [
  ["page", page],
  ["card", card],
  ["css", css],
  ["copy", copy],
  ["enBadges", enBadges],
  ["nlBadges", nlBadges],
]) {
  assert.doesNotMatch(src, DASH, `${label} has no em dash or en dash`);
  assert.doesNotMatch(src, PLAIN, `${label} never says plain language`);
}

const pairCopyLines = [...en.split("\n"), ...nl.split("\n")].filter((line) =>
  /soul\.(sig|pairCard|chrome\.(whyItFeels|whyHint|yourPartner|theOtherPerson|secondSignature))/.test(
    line,
  ),
);
assert.ok(pairCopyLines.length > 20, "pair card copy keys are present");
for (const line of pairCopyLines) {
  assert.doesNotMatch(line, DASH, "pair card copy has no em dash or en dash");
  assert.doesNotMatch(line, PLAIN, "pair card copy never says plain language");
}

assert.match(page, /<SoulHeroCard/);
assert.match(page, /id="soul-hero"/);
assert.doesNotMatch(page, /SoulPairMark/);
assert.doesNotMatch(card, /SoulPairMark/);
assert.doesNotMatch(card, /soul-hero-quote/);
assert.doesNotMatch(card, /soul-pair-mark/);
assert.match(card, /soul-hero-art/);
assert.match(card, /soul-hero-art-img-dark/);
assert.match(card, /darkArtworkSrc/);
assert.match(card, /soul.chrome.betweenYou/);
assert.match(card, /soul.chrome.auraSignature/);
assert.match(card, /min-h|soul-hero-why-summary/);
assert.match(css, /border-radius:\s*12px/);
assert.match(css, /border:\s*1px solid #ddd8ce/);
assert.match(css, /min-height:\s*48px/);
assert.match(css, /width:\s*100%/);
assert.match(css, /#5e645c/);
assert.match(css, /html\.dark \.soul-hero-art/);
assert.match(css, /soul-hero-art-img-dark/);
assert.match(css, /soul-hero-art-img-light/);
assert.match(css, /#b7b1a4/);
assert.doesNotMatch(card, /8 defined, 1 open/);
assert.doesNotMatch(css, /dot meter|center-bar|soul-hero-dots/);

const signatures = [
  "integrated_flow",
  "harmonic_sanctuary",
  "catalytic_growth",
  "magnetic_alchemy",
  "spacious_explorers",
];
for (const id of signatures) {
  const file = resolve(root, `public/soul/signatures/${id}.webp`);
  const darkFile = resolve(root, `public/soul/signatures/${id}_dark.webp`);
  assert.ok(existsSync(file), `artwork exists for ${id}`);
  assert.ok(existsSync(darkFile), `dark artwork exists for ${id}`);
  assert.equal(soulSignatureArtworkSrc(id), `/soul/signatures/${id}.webp`);
  assert.equal(soulSignatureDarkArtworkSrc(id), `/soul/signatures/${id}_dark.webp`);
}

assert.equal(translate("en", "soul.sig.integrated_flow.title"), "Together, you link up and feel switched on");
assert.equal(translate("nl", "soul.sig.integrated_flow.title"), "Samen sluiten jullie op elkaar aan");
assert.equal(translate("en", "soul.sig.harmonic_sanctuary.title"), "Together, things feel quietly familiar");
assert.equal(translate("nl", "soul.chrome.whyItFeels"), "Waarom dit zo voelt");
assert.equal(translate("en", "soul.chrome.whyHint"), "The chart reasons behind this");
assert.equal(translate("nl", "soul.chrome.whyHint"), "De chartredenen hierachter");
assert.equal(translate("en", "soul.sig.magnetic_alchemy.chip"), "Strong pull");

assert.equal(partnerFirstNameFromLabel("Friend"), null);
assert.equal(partnerFirstNameFromLabel("Partner"), null);
assert.equal(partnerFirstNameFromLabel("Person"), null);
assert.equal(partnerFirstNameFromLabel("Me"), null);
assert.equal(soulPairDisplayName("en", "partner", "Friend"), "your partner");
assert.equal(soulPairDisplayName("en", "person", "Person"), "the other person");
assert.equal(soulPairDisplayName("nl", "partner", "Me"), "je partner");
assert.equal(soulPairDisplayName("en", "partner", "Achi Lee"), "Achi");

const achiBadges = [
  { id: "shared_compass", label: "G", description: "", detail: "" },
  { id: "integration_triad", label: "triad", description: "", detail: "Gate 10 meets 20-34 across the pair" },
  { id: "composite_8_1", label: "8-1", description: "", detail: "8 defined / 1 open" },
];
assert.deepEqual(closedCardBadgeThemes("integrated_flow", achiBadges), [
  "shared_compass",
  "composite_8_1",
]);

const partnerAchi = composeSoulClosedCard({
  locale: "en",
  mode: "partner",
  signatureId: "integrated_flow",
  fallbackHeading: "x",
  fallbackBody: "y",
  badges: achiBadges,
  friendLabel: "Achi",
});
assert.equal(partnerAchi.heading, "Together, you link up and feel switched on");
assert.match(partnerAchi.paragraph1, /When you and Achi are apart/);
assert.match(partnerAchi.paragraph1, /the drive to act/);
assert.doesNotMatch(partnerAchi.paragraph1, /building a life together/);
assert.doesNotMatch(partnerAchi.heading, /Achi/);
assert.match(partnerAchi.paragraph2, /holds steadily alone/);
assert.match(partnerAchi.paragraph2, /keep some space and time apart/);
assert.doesNotMatch(partnerAchi.paragraph2, /mostly open/);

const personSam = composeSoulClosedCard({
  locale: "en",
  mode: "person",
  signatureId: "harmonic_sanctuary",
  fallbackHeading: "x",
  fallbackBody: "y",
  badges: [{ id: "tribal_bond", label: "care", description: "", detail: "" }],
  friendLabel: "Sam",
});
assert.equal(personSam.heading, "Together, things feel quietly familiar");
assert.match(personSam.paragraph1, /When you and Sam spend time together/);
assert.match(personSam.paragraph1, /working or being side by side feels easy/);
assert.doesNotMatch(personSam.paragraph1, /\bpartner\b/i);
assert.match(personSam.paragraph2, /look after each other's needs/);

const spaciousOpenClaim = composeSoulClosedCard({
  locale: "en",
  mode: "partner",
  signatureId: "spacious_explorers",
  fallbackHeading: "x",
  fallbackBody: "y",
  badges: [{ id: "composite_8_1", label: "8-1", description: "", detail: "" }],
  friendLabel: "Achi",
});
assert.doesNotMatch(spaciousOpenClaim.paragraph1, /mostly open/);
assert.doesNotMatch(spaciousOpenClaim.paragraph2, /mostly open/);
assert.match(spaciousOpenClaim.paragraph2, /Almost everything switches on/);

const spaciousNl = composeSoulClosedCard({
  locale: "nl",
  mode: "person",
  signatureId: "spacious_explorers",
  fallbackHeading: "x",
  fallbackBody: "y",
  badges: [{ id: "composite_9_0", label: "9-0", description: "", detail: "" }],
  friendLabel: "Sam",
});
assert.doesNotMatch(`${spaciousNl.paragraph1} ${spaciousNl.paragraph2}`, /mostly open|grotendeels open/i);
assert.match(spaciousNl.heading, /Samen is er ruimte om te ontdekken/);

const emptyWhy = composeSoulWhySections({
  locale: "en",
  signatureId: "harmonic_sanctuary",
  secondaryId: null,
  secondaryFallbackLabel: "",
  secondaryFallbackBody: "",
  badges: [],
});
assert.equal(emptyWhy.length, 1);
assert.equal(emptyWhy[0].kind, "why");
assert.match(emptyWhy[0].body, /familiar pattern/);

const achiWhy = composeSoulWhySections({
  locale: "en",
  signatureId: "integrated_flow",
  secondaryId: "catalytic_growth",
  secondaryFallbackLabel: "",
  secondaryFallbackBody: "",
  badges: achiBadges,
});
assert.equal(achiWhy[0].kind, "why");
assert.equal(achiWhy[1].kind, "secondary");
assert.equal(achiWhy[1].heading, "Growth through friction");
assert.doesNotMatch(achiWhy[1].heading, /Heat that grows you/);
assert.doesNotMatch(achiWhy[1].body, /\bpace\b/);
assert.match(achiWhy[1].footer, /Second signature/);
assert.equal(achiWhy[2].heading, "A shared direction");
assert.match(achiWhy[3].body, /one of you brings Gate 10/);
assert.match(achiWhy[3].body, /Individual energy for empowerment/);
assert.doesNotMatch(achiWhy[3].body, /Often one person's/);
assert.equal(achiWhy[4].heading, "Almost everything is on");
assert.match(achiWhy[4].body, /do not treat the bond as your whole identity/);
assert.equal((achiWhy[4].body.match(/rest/gi) || []).length >= 1, true);
assert.doesNotMatch(achiWhy.map((s) => s.body).join(" "), /burnout|exhaustion/i);

const compositeTriad = enSoulBadgeCopy("integration_triad", "Composite triad");
assert.match(compositeTriad.description, /Gates 10, 20, and 34 come together/);
const nlTriad = nlSoulBadgeCopy("integration_triad", "Gate 10 ontmoet 20-34 over het paar");
assert.match(nlTriad.description, /Gate 10/);

const unknown = composeSoulClosedCard({
  locale: "en",
  mode: "person",
  signatureId: "not_a_real_signature",
  fallbackHeading: "Backend label",
  fallbackBody: "Backend subtext",
  badges: achiBadges,
  friendLabel: "Sam",
});
assert.equal(unknown.heading, "Backend label");
assert.equal(unknown.artworkSrc, null);
assert.equal(unknown.darkArtworkSrc, null);
const unknownWhy = composeSoulWhySections({
  locale: "en",
  signatureId: "not_a_real_signature",
  secondaryId: "catalytic_growth",
  secondaryFallbackLabel: "",
  secondaryFallbackBody: "",
  badges: achiBadges,
});
assert.ok(unknownWhy.length >= 2, "unknown signature still shows secondary and badges");
assert.equal(unknownWhy[0].kind, "secondary");
assert.doesNotMatch(unknownWhy.map((s) => s.body).join(" "), /Backend subtext/);

const headings = [
  "soul.sig.magnetic_alchemy.title",
  "soul.sig.integrated_flow.title",
  "soul.sig.harmonic_sanctuary.title",
  "soul.sig.catalytic_growth.title",
  "soul.sig.spacious_explorers.title",
];
for (const key of headings) {
  assert.ok(translate("en", key).length > 0);
  assert.ok(translate("nl", key).length > 0);
  assert.doesNotMatch(translate("en", key), DASH);
  assert.doesNotMatch(translate("nl", key), DASH);
}

assert.equal(translate("nl", "settings.languageHelp"), "Kies de taal van de app.");
assert.equal(translate("nl", "nav.today"), "Today");
assert.equal(translate("nl", "nav.protocols"), "Protocols");
assert.equal(translate("nl", "nav.chart"), "Chart");
assert.equal(translate("nl", "nav.soul"), "Soul");
assert.match(nlCatalog, /stabiel vasthoudt/);
assert.doesNotMatch(en, /mostly open/);
assert.doesNotMatch(nl, /mostly open|grotendeels open/);

console.log("assert-soul-pair-card: ok");
