/**
 * Login homepage Human Design guide (mockup v5).
 * Run: npx tsx scripts/assert-login-hd-guide.mjs
 *
 * The live hero file stays byte-identical. The guide is English only.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const sha = (rel) => createHash("sha256").update(readFileSync(resolve(root, rel))).digest("hex");

const PAGE_SHA = "854d24bc9e2161de26bbc7b667166c46034f3c9fd41e5b2adab2273ba16c0576";
const EDITORIAL_CSS_SHA = "83f3a5d00d175a56e3a4b63c1de9befef5c00ddebd2d50b6d4cb41b358640c99";

const ASSETS = {
  "public/login/hd-intro-bodygraph.png": "48ae49b378f1d54d3ae4e2c85bf1c73b425a40d21296fad6e9379e0e4dfd6547",
  "public/login/state-defined.png": "0e78e80e8e9b2dc5572886daf755212b817d10b4815967ae0cb6337b90b6aed3",
  "public/login/state-hanging.png": "a974a96de9d7f70693120f3789322e799dde164034032cd7721449c0fa2c0fae",
  "public/login/state-bridge.png": "6a4669c11f70ac1382dff61dc6e8faed82f6203450e2c2d485733d91b5cb9a0f",
  "public/login/day-rhythm-crop.png": "d85865e5a11ed63908911e0b8ea5a281685e651face06855f1ee7bcc7937ca52",
};

const guide = read("src/app/login/HumanDesignGuide.tsx");
const css = read("src/app/login/login-hd-guide.css");
const layout = read("src/app/login/layout.tsx");
const page = read("src/app/login/page.tsx");
const pkg = read("package.json");
const copy = guide + "\n" + css;

assert.equal(sha("src/app/login/page.tsx"), PAGE_SHA, "login hero page.tsx stays byte-identical");
assert.equal(
  sha("src/app/login/login-editorial-paper.css"),
  EDITORIAL_CSS_SHA,
  "login editorial paper CSS stays byte-identical",
);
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
assert.doesNotMatch(guide, /Draft v5|not live|for review/i, "review banner is not product copy");
assert.doesNotMatch(guide, /Back to sign in/, "the retired bar above the title stays out");
assert.doesNotMatch(guide, /useI18n|messages\/nl|from \"@\/lib\/i18n\"/, "this section does not invent a Dutch catalog");
assert.doesNotMatch(guide, /<input|type="checkbox"|type='checkbox'/, "protocol marks are not working checkboxes");
assert.doesNotMatch(guide, /hd-profile-pair\.png|profile-pair circle/, "chapter 03 does not use the profile-pair image");
assert.match(guide, /data-testid="login-hd-profile-pair"/);
assert.match(guide, /aria-hidden="true">\s*1\s*</);
assert.match(guide, /aria-hidden="true">\s*3\s*</);
assert.match(guide, /Personality/);
assert.match(guide, /Design/);
assert.match(guide, /today\\u2019s sky/, "temporary bridge keeps the HTML sky label");
assert.match(css, /\.sky-tag/);
assert.match(guide, />Morning</);
assert.match(guide, />Midday</);
assert.match(guide, />Evening</);
assert.match(guide, /login-tab-create/, "Create account uses the existing tab");
assert.match(guide, /What is Human Design\?/);
assert.match(guide, /Illustrative bodygraph\. Your own will look different\./);
assert.match(guide, /Informational only, not medical advice\./);
assert.match(guide, /What happens after you create an account/);
assert.match(guide, /Type, Strategy, Authority/);
assert.match(guide, /The five types/);
assert.match(guide, /Profile and Incarnation Cross/);
assert.match(guide, /Gates, channels, and day weather/);
assert.match(guide, /From day weather to Protocols/);
assert.match(guide, /lang="en"/);

const locked = [
  "Human Design offers a map for questions like these.",
  "Defined centers (filled):",
  "Open centers (outline):",
  "Gates (gold dots):",
  "Three questions every chart answers",
  "When the three drift apart",
  "Where Baseline starts",
  "Strategy: To Respond",
  "Strategy: Wait a Lunar Cycle",
  "Profile: two numbers, six lines",
  "Incarnation Cross: your life theme",
  "Defined channel:",
  "Hanging gate:",
  "Temporary bridge:",
  "How day weather works",
  "Anchor to your Strategy and Authority:",
  "Pace around active themes:",
  "Protocols start with small, timed supports already in your home.",
  "Read how two charts connect:",
  "Enter your birth details",
  "Read your Snapshot",
  "Open Today and Protocols",
  "New to Human Design? ",
  "Start with the five ideas below.",
];
for (const line of locked) {
  assert.ok(guide.includes(line), `missing locked copy: ${line}`);
}

console.log("assert-login-hd-guide PASS");
