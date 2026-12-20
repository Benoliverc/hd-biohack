/**
 * Settled Day — Evening Close relocate, sage achieved wash, quieter Show-up.
 * Run: npx tsx scripts/assert-settled-day.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const todayInd = read("src/components/TodayIndication.tsx");
const globals = read("src/app/globals.css");

const moveIdx = todayInd.indexOf('data-testid="main-action"');
const moveDoneIdx = todayInd.indexOf('data-testid="today-move-done"');
const kitPlaceholderIdx = todayInd.indexOf('data-testid="today-kit-placeholder"');
const kitLineIdx = todayInd.indexOf('data-testid="today-kit-line"');
const skyIdx = read("src/components/TodaySkyAhead.tsx").indexOf('data-testid="today-sky-block"');
const transits = read("src/app/transits/page.tsx");

assert.ok(moveIdx > 0, "main-action present");
assert.doesNotMatch(todayInd, /data-testid="today-evening-close"/);
assert.ok(skyIdx > 0, "today-sky-block present");
assert.ok(kitPlaceholderIdx > 0, "kit placeholder present");
assert.ok(kitLineIdx > 0, "kit line present");

// Placement: sky deep dive stays after TodayIndication. Empty starter stays after the filled kit line.
assert.ok(transits.indexOf("<TodaySkyAhead") > transits.indexOf("<TodayIndication"), "sky sits under the Move");
assert.ok(moveDoneIdx > moveIdx, "move tick stays on the Move");
assert.ok(kitPlaceholderIdx > kitLineIdx, "empty kit placeholder stays after the filled kit line");

// Achieved wash on main-action driven by moveDone
assert.match(todayInd, /data-achieved=\{moveDone \? "true" : "false"\}/);
assert.match(todayInd, /today-move-achieved/);
assert.match(todayInd, /moveDone \? "today-move-achieved"/);
assert.match(globals, /\.today-move-achieved/);
assert.match(globals, /--growth-soft/);
assert.match(globals, /var\(--growth\)/);

// Do not reuse Soul love / energy wash for completion
assert.doesNotMatch(todayInd, /soul-love-guidance-wash/);
assert.doesNotMatch(
  todayInd,
  /today-move-achieved[\s\S]{0,80}energy|energy-soft.*today-move-achieved/
);
const washBlock = globals.slice(globals.indexOf(".today-move-achieved"));
assert.doesNotMatch(washBlock, /--energy|soul-love-guidance-wash|sand-amber/i);

assert.doesNotMatch(todayInd, /isEveningCloseVisible/);

// No gamification in new chrome (hero wash)
assert.doesNotMatch(todayInd, /confetti|animate-confetti/i);
const heroSlice = todayInd.slice(moveIdx, moveIdx + 2500);
assert.doesNotMatch(
  heroSlice,
  /\bpoints\b|\bbadge\b|broke your streak|freeze-out|progressbar/i
);

assert.equal(todayInd.includes('data-testid="today-show-up"'), false, "Show-up leaves Today");
assert.ok(kitPlaceholderIdx > moveIdx, "kit stays after the Move");

console.log("assert-settled-day PASS");
