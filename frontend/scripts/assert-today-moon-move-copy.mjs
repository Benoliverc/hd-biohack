/**
 * Moon gate Move copy: gates 1 to 64, English and Dutch, locked sample pairs.
 * Run: npx tsx scripts/assert-today-moon-move-copy.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { moonMoveCopy, moonMoveTables } from "../src/lib/todayMoonMoveCopy.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const todayInd = readFileSync(resolve(root, "src/components/TodayIndication.tsx"), "utf8");
const skyAhead = readFileSync(resolve(root, "src/components/TodaySkyAhead.tsx"), "utf8");
const en = readFileSync(resolve(root, "src/lib/i18n/messages/en.ts"), "utf8");

const LOCKED_EN = {
  3: {
    headline: "Give the uneven start a simple order.",
    support:
      "Write down the two or three pieces already in front of you, and finish the easiest one before you touch the others. If a new piece shows up, add it to the bottom instead of starting over.",
  },
  2: {
    headline: "Take the next step in the direction that already feels yours.",
    support:
      "Choose one small action you can finish today, like sending the message or booking the time. If you feel pulled to compare every option first, stop after that one action.",
  },
  20: {
    headline: "Do what this moment asks, not what the plan around it says.",
    support:
      "When someone needs an answer, or something breaks, handle that before you open the planned task. Come back to the plan only after that is settled.",
  },
  35: {
    headline: "Try one new experience, and stop before it becomes a list.",
    support:
      "Pick one new thing, such as a class, a route, or a meal, and do only that. If you start collecting more ideas for later, write them down and leave them for another day.",
  },
  15: {
    headline: "Pick one pace and stay with it, even if the day swings.",
    support:
      "Set a normal speed in the morning, with breaks where you planned them. If the afternoon suddenly feels urgent, keep the same speed until the task is done.",
  },
  53: {
    headline: "Take the first step, and don't treat it as the whole path.",
    support:
      "Do the opening action only, such as the first call or the first page. Then stop and note what you learned, instead of pushing through the whole thing today.",
  },
  56: {
    headline: "Say the thing once, and don't let the story run the day.",
    support:
      "Tell the person the point in one or two sentences, then let them respond. If you feel the urge to explain it again, leave it unless they ask.",
  },
  7: {
    headline: "Answer the question about your role, and leave the rest.",
    support:
      "If someone asks who is handling something, say yes or no to that one ask. Don't volunteer for the follow-up work unless they ask for that too.",
  },
  59: {
    headline: "Let one person a little closer, if that feels right.",
    support:
      "Share one real detail with one person you trust, and see how that feels. If it feels like too much, you can stop there.",
  },
  64: {
    headline: "Leave the fog alone until the picture clicks.",
    support:
      "If a decision still feels unclear, park it and do a simple task instead. Decide later today, or tomorrow, once you can say the choice in one sentence.",
  },
};

const PLACE = /\b(people|quiet window|quiet corner|errands|with people)\b|bij mensen|rustig raam|rustige hoek|boodschappen/i;
const DASH = /[\u2013\u2014]/;

function sentences(text) {
  return text.split(/(?<=\.)\s+/).filter(Boolean);
}

const tables = moonMoveTables();
for (const locale of ["en", "nl"]) {
  const table = tables[locale];
  const headlines = new Set();
  for (let gate = 1; gate <= 64; gate += 1) {
    const pair = table[gate];
    assert.ok(pair, `${locale} gate ${gate} missing`);
    assert.ok(pair.headline.trim().length > 0, `${locale} gate ${gate} headline empty`);
    assert.ok(pair.support.trim().length > 0, `${locale} gate ${gate} support empty`);
    assert.equal(DASH.test(pair.headline) || DASH.test(pair.support), false, `${locale} gate ${gate} has a dash`);
    assert.equal(sentences(pair.support).length, 2, `${locale} gate ${gate} support is not two sentences`);
    assert.notEqual(pair.support.trim(), pair.headline.trim(), `${locale} gate ${gate} support repeats the headline`);
    assert.doesNotMatch(pair.headline, /Same weather as yesterday/i);
    assert.doesNotMatch(pair.support, /Same weather as yesterday/i);
    assert.doesNotMatch(`${pair.headline} ${pair.support}`, PLACE, `${locale} gate ${gate} names a place`);
    headlines.add(pair.headline);
    const resolved = moonMoveCopy(gate, locale);
    assert.equal(resolved?.headline, pair.headline);
    assert.equal(resolved?.support, pair.support);
  }
  assert.equal(headlines.size, 64, `${locale} headlines must be unique`);
  assert.equal(Object.keys(table).length, 64, `${locale} must have exactly 64 gates`);
}

for (const [gate, pair] of Object.entries(LOCKED_EN)) {
  const got = moonMoveCopy(Number(gate), "en");
  assert.equal(got?.headline, pair.headline, `locked English headline gate ${gate}`);
  assert.equal(got?.support, pair.support, `locked English support gate ${gate}`);
}

assert.equal(moonMoveCopy(null, "en"), null);
assert.equal(moonMoveCopy(undefined, "nl"), null);
assert.equal(moonMoveCopy(0, "en"), null);
assert.equal(moonMoveCopy(65, "en"), null);

const sampleGates = [3, 2, 20, 35, 15, 53, 56, 7, 59, 64];
const sampleHeadlines = sampleGates.map((gate) => moonMoveCopy(gate, "en").headline);
assert.equal(new Set(sampleHeadlines).size, 10, "20 to 29 Dec headlines stay different");

assert.match(todayInd, /moonMoveCopy\(moonGate, locale\)/);
assert.match(todayInd, /moonMove\?\.headline \|\| localizeMove\(indication, t\)/);
assert.match(todayInd, /humanGateCue\(moonGate, t\) \|\| moonMove\?\.support \|\| ""/);
assert.match(todayInd, /persistToggle\(moveId, moveText \|\| t\("today\.move"\)\)/);
assert.doesNotMatch(todayInd, /today\.weatherSame/);
assert.doesNotMatch(todayInd, /Same weather as yesterday/);
assert.match(en, /'page\.today\.skyAhead': 'Today and the days ahead'/);
assert.match(skyAhead, /t\("page\.today\.skyAhead"\)/);
assert.doesNotMatch(todayInd, /today-change-line/);

console.log("assert-today-moon-move-copy: ok");
