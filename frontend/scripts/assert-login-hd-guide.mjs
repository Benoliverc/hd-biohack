/**
 * Login homepage Human Design guide.
 * Run: npx tsx scripts/assert-login-hd-guide.mjs
 *
 * English section stays the v5 structure. Dutch and Spanish use the locked
 * additions copy. The hero still, headline keys, and sign-in behavior stay.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const sha = (rel) => createHash("sha256").update(readFileSync(resolve(root, rel))).digest("hex");

const EDITORIAL_CSS_SHA = "83f3a5d00d175a56e3a4b63c1de9befef5c00ddebd2d50b6d4cb41b358640c99";

const ASSETS = {
  "public/login/hd-intro-bodygraph.png": "48ae49b378f1d54d3ae4e2c85bf1c73b425a40d21296fad6e9379e0e4dfd6547",
  "public/login/state-defined.png": "0e78e80e8e9b2dc5572886daf755212b817d10b4815967ae0cb6337b90b6aed3",
  "public/login/state-hanging.png": "a974a96de9d7f70693120f3789322e799dde164034032cd7721449c0fa2c0fae",
  "public/login/state-bridge.png": "6a4669c11f70ac1382dff61dc6e8faed82f6203450e2c2d485733d91b5cb9a0f",
  "public/login/day-rhythm-crop.png": "d85865e5a11ed63908911e0b8ea5a281685e651face06855f1ee7bcc7937ca52",
};

const guide = read("src/app/login/HumanDesignGuide.tsx");
const guideCopy = read("src/app/login/hdGuideCopy.ts");
const css = read("src/app/login/login-hd-guide.css");
const layout = read("src/app/login/layout.tsx");
const page = read("src/app/login/page.tsx");
const pkg = read("package.json");
const copy = guide + "\n" + guideCopy + "\n" + css;

assert.equal(
  sha("src/app/login/login-editorial-paper.css"),
  EDITORIAL_CSS_SHA,
  "login editorial paper CSS stays byte-identical",
);
assert.match(page, /\/login\/today-after-chart\.png/);
assert.match(page, /useLoginLocale\(\)/);
assert.match(page, /className="order-1 /);
assert.match(page, /className="order-2 /);
assert.match(page, /t\("login\.headline"\)/);
assert.match(page, /t\("login\.subhead"\)/);
assert.match(page, /useState<Mode>\("signin"\)/);
assert.doesNotMatch(page, /HumanDesignGuide|what-is-hd|login-hd/);

assert.match(layout, /<HumanDesignGuide \/>/);
assert.match(
  pkg,
  /"assert:login-hd-guide": "npx tsx scripts\/assert-login-hd-guide\.mjs"/,
);

for (const [rel, digest] of Object.entries(ASSETS)) {
  assert.equal(sha(rel), digest, `${rel} matches the locked PNG`);
  const file = rel.slice("public/login/".length);
  assert.ok(guide.includes(`/login/${file}`), `guide uses ${file}`);
}

assert.doesNotMatch(copy, /\u2014|\u2013/, "new guide copy has no em dash or en dash");
assert.doesNotMatch(copy, /Draft v5|not live|for review|Review note|stillNote|draftBanner/i, "review banner is not product copy");
assert.doesNotMatch(guide, /Back to sign in/, "the retired bar above the title stays out");
assert.doesNotMatch(guide, /from \"@\/lib\/i18n\"/, "the guide reads the login locale, not a new app catalog");
assert.doesNotMatch(guide, /<input|type="checkbox"|type='checkbox'/, "protocol marks are not working checkboxes");
assert.doesNotMatch(guide, /hd-profile-pair\.png|profile-pair circle/, "chapter 03 does not use the profile-pair image");
assert.match(guide, /data-testid="login-hd-profile-pair"/);
assert.match(guide, /aria-hidden="true">\s*1\s*</);
assert.match(guide, /aria-hidden="true">\s*3\s*</);
assert.match(guide, /Personality/);
assert.match(guide, /Design/);
assert.match(guideCopy, /today\\u2019s sky/, "English sky label keeps the v5 apostrophe");
assert.match(css, /\.sky-tag/);
assert.match(css, /\.trust-line/);
assert.match(guide, /copy\.morning/);
assert.match(guide, /copy\.midday/);
assert.match(guide, /copy\.evening/);
assert.match(guide, /login-tab-create/, "Create account uses the existing tab");
assert.match(guide, /data-testid="login-hd-trust"/);
assert.match(guide, /data-testid="login-hd-footer"/);
assert.match(guide, /lang=\{locale\}/);

const { HD_GUIDE_COPY } = await import("../src/app/login/hdGuideCopy.ts");

const lockedEn = {
  lede1b: "Human Design offers a map for questions like these.",
  keyDefined: "Defined centers (filled):",
  keyOpen: "Open centers (outline):",
  keyGates: "Gates (gold dots):",
  p1h: "Three questions every chart answers",
  driftH: "When the three drift apart",
  whereH: "Where Baseline starts",
  genStrat: "Strategy: To Respond",
  refStrat: "Strategy: Wait a Lunar Cycle",
  profileSub: "Profile: two numbers, six lines",
  crossSub: "Incarnation Cross: your life theme",
  definedH: "Defined channel:",
  hangingH: "Hanging gate:",
  bridgeH: "Temporary bridge:",
  weatherH: "How day weather works",
  proto1a: "Anchor to your Strategy and Authority:",
  proto2a: "Pace around active themes:",
  proto3: "Protocols start with small, timed supports already in your home.",
  proto4a: "Read how two charts connect:",
  cta1a: "Enter your birth details",
  cta2a: "Read your Snapshot",
  cta3a: "Open Today and Protocols",
  scrollCueBefore: "New to Human Design?",
  scrollCueLink: "Start with the five ideas below.",
  title: "What is Human Design?",
  caption: "Illustrative bodygraph. Your own will look different.",
  tab1: "Type, Strategy, Authority",
  tab2: "The five types",
  tab3: "Profile and Incarnation Cross",
  tab4: "Gates, channels, and day weather",
  tab5: "From day weather to Protocols",
  morning: "Morning",
  midday: "Midday",
  evening: "Evening",
  trust: "Chart calculation runs on our own Swiss Ephemeris engine. Your birth data stays yours, under your account.",
  disclaimer: "Informational only, not medical advice.",
  skyLabel: "today\u2019s sky",
  todaySkyH: "Today\u2019s sky",
};
for (const [key, line] of Object.entries(lockedEn)) {
  assert.equal(HD_GUIDE_COPY.en[key], line, `missing locked English copy: ${key}`);
}

assert.equal(HD_GUIDE_COPY.nl.title, "Wat is Human Design?");
assert.equal(HD_GUIDE_COPY.nl.morning, "Ochtend");
assert.equal(
  HD_GUIDE_COPY.nl.trust,
  "De chartberekening draait op onze eigen Swiss Ephemeris-engine. Je geboortegegevens blijven van jou, onder jouw account.",
);
assert.equal(HD_GUIDE_COPY.nl.disclaimer, "Alleen informatief, geen medisch advies.");
assert.equal(HD_GUIDE_COPY.es.title, "¿Qué es Human Design?");
assert.equal(HD_GUIDE_COPY.es.morning, "Mañana");
assert.equal(HD_GUIDE_COPY.es.hangingH, "Puerta colgante:");
assert.equal(
  HD_GUIDE_COPY.es.trust,
  "El cálculo del chart corre en nuestro propio motor Swiss Ephemeris. Tus datos de nacimiento se quedan tuyos, bajo tu cuenta.",
);
assert.equal(HD_GUIDE_COPY.es.disclaimer, "Solo informativo, no es consejo médico.");

for (const locale of ["en", "nl", "es"]) {
  for (const [key, value] of Object.entries(HD_GUIDE_COPY[locale])) {
    assert.equal(typeof value, "string", `${locale}.${key}`);
    assert.doesNotMatch(value, /\u2014|\u2013/, `${locale}.${key} has no em dash or en dash`);
  }
}

console.log("assert-login-hd-guide PASS");
