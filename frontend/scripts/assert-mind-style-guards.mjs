/**
 * Mind style guards: Today stays unchanged, letters stay out of the BodyGraph and Type box,
 * the combined view stays off saved people's charts and Soul, and Mind style copy has no em or en dashes.
 * Run: npx tsx scripts/assert-mind-style-guards.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

const todayPage = read("src/app/transits/page.tsx");
const indication = read("src/components/TodayIndication.tsx");
const bodygraph = read("src/components/ChartBodygraph.tsx");
const typeBox = read("src/components/ChartTypeBox.tsx");
const soul = read("src/app/soul/page.tsx");
const profile = read("src/app/profile/page.tsx");
const section = read("src/components/MindStyleSection.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

for (const [name, src] of [
  ["Today page", todayPage],
  ["Today indication", indication],
]) {
  assert.doesNotMatch(src, /mindStyle|Mind style|Denkstijl|mind-style/, `${name} stays free of Mind style`);
}

assert.doesNotMatch(bodygraph, /mindStyle|Mind style|Denkstijl|INTJ|ENFP/, "BodyGraph has no Mind style letters");
assert.doesNotMatch(typeBox, /mindStyle|Mind style|Denkstijl/, "Type box has no Mind style");
assert.doesNotMatch(soul, /MindStyleSection|mind-style-combined|mindStyle/, "Soul has no Mind style");

assert.match(profile, /MindStyleSection/, "Chart mounts Mind style");
assert.match(profile, /isSelfRow\(selectedSavedRow\)/, "Mind style is limited to the own saved chart");
assert.match(section, /MindStylePointCard/, "active Mind style uses the point first card");
assert.match(section, /id="mind-style"/, "Chart keeps the Settings Mind style anchor");
assert.match(section, /export function MindStyleSheet/, "Mind style sheet stays exported for Settings");
assert.match(section, /mind-style-invite/, "empty and paused Mind style stay on the invite row");
assert.match(section, /enabled/, "Mind style section can be turned off for other charts");
const card = read("src/components/MindStylePointCard.tsx");
assert.match(card, /mind-style-combined/, "combined view has its section id");
assert.match(card, /aria-expanded/, "letter toggle exposes aria-expanded");
assert.match(card, /min-h-11/, "letter toggle is at least 44 px tall");

const dash = /[\u2013\u2014]/;
const mindLines = [...en.split("\n"), ...nl.split("\n")].filter((line) => line.includes("mindStyle.") || line.includes("settings.mindStyle"));
assert.ok(mindLines.length > 20, "Mind style copy keys exist in English and Dutch");
for (const line of mindLines) {
  assert.doesNotMatch(line, dash, `Mind style copy has an em or en dash: ${line}`);
  assert.doesNotMatch(line, /plain language/i, `Mind style copy uses the banned phrase: ${line}`);
  assert.doesNotMatch(line, /16 personalities/i, `Mind style copy uses a banned name: ${line}`);
  assert.doesNotMatch(line, /Myers|MBTI/i, `Mind style copy uses a trademarked name: ${line}`);
}
assert.match(en, /"mindStyle.row": "Mind style"/);
assert.match(nl, /"mindStyle.row": "Denkstijl"/);

console.log("assert-mind-style-guards: ok");
