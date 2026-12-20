/**
 * Sky Story source ACs — chapter under signal, vs pills collapsed, no Move in tomorrow.
 * Run: npx tsx scripts/assert-sky-story.mjs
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
const skyAhead = read("src/components/TodaySkyAhead.tsx");
const transitsPage = read("src/app/transits/page.tsx");
const api = read("src/lib/api.ts");
const biohack = read("src/app/biohack/page.tsx");

assert.match(skyAhead, /data-testid="sky-story"/);
assert.match(skyAhead, /data-testid="sky-story-tomorrow"/);
assert.match(skyAhead, /data-testid="vs-yesterday"/);
assert.match(skyAhead, /data-testid="daily-signal"/);
assert.match(todayInd, /data-testid="main-action"/);
assert.match(skyAhead, /data-testid="today-sky-block"/);
assert.doesNotMatch(todayInd, /data-testid="today-more-sky"/);
assert.doesNotMatch(todayInd, /today-sky-block/);

const moveIdx = todayInd.indexOf('data-testid="main-action"');
const signalIdx = skyAhead.indexOf('data-testid="daily-signal"');
const storyIdx = skyAhead.indexOf('data-testid="sky-story"');
const vsIdx = skyAhead.indexOf('data-testid="vs-yesterday"');
assert.ok(moveIdx >= 0 && signalIdx >= 0, "signal lives in Sky deep dive");
assert.ok(storyIdx > signalIdx, "chapter under signal");
assert.ok(vsIdx > storyIdx || vsIdx > signalIdx, "vs near sky block");

// vs stays in <details> (collapsed by default)
const vsBlock = skyAhead.slice(Math.max(0, vsIdx - 180), vsIdx + 200);
assert.match(vsBlock, /<details/);

// No always-visible week-ahead strip in the Move hero; this fold lives in Sky deep dive.
assert.doesNotMatch(todayInd, /week-ahead|WeatherStrip|weekAhead/i);
assert.doesNotMatch(biohack, /WeatherStrip|protocols-weather|weather-full-sky-link/);
assert.match(skyAhead, /data-testid="today-upcoming-toggle"/);
assert.match(skyAhead, /data-testid="today-upcoming"/);
const skyBlockIdx = skyAhead.indexOf('data-testid="today-sky-block"');
const toggleIdx = skyAhead.indexOf('data-testid="today-upcoming-toggle"');
const panelIdx = skyAhead.indexOf('data-testid="today-upcoming"');
const teaseIdx2 = skyAhead.indexOf('data-testid="sky-story-tomorrow"');
assert.ok(skyBlockIdx >= 0 && teaseIdx2 > skyBlockIdx, "tease in sky block");
assert.ok(toggleIdx > teaseIdx2, "upcoming toggle under tomorrow tease");
assert.ok(panelIdx > toggleIdx, "fold in sky block, not lower tables");
assert.match(transitsPage, /TodaySkyAhead/);
assert.match(skyAhead, /\{upcomingOpen \? \(/);
assert.doesNotMatch(skyAhead, /tomorrowText && !upcomingOpen/);
const teaseGateAt = skyAhead.lastIndexOf("tomorrowText", teaseIdx2);
assert.ok(teaseGateAt >= 0, "tomorrow tease is gated on tomorrowText");
assert.match(skyAhead, /showComing \? \(/, "tease render gate is tomorrowText only");
assert.doesNotMatch(skyAhead.slice(skyAhead.indexOf("showComing ?"), skyAhead.indexOf("showComing ?") + 24), /upcomingOpen/, "opening the fold does not unmount the tease");
assert.ok(
  skyAhead.indexOf("{upcomingOpen ? (", teaseIdx2) > teaseIdx2,
  "fold opens after the tease, so the tease node stays present",
);

// Tease and upcoming list must not invent a future Move
const forwardChunk = skyAhead.slice(teaseIdx2);
assert.doesNotMatch(forwardChunk, /move_item_id|main_action_text/);

// API types present
assert.match(api, /export type SkyStory/);
assert.match(api, /export type TomorrowTease/);
assert.match(api, /sky_story\?:/);

console.log("assert-sky-story PASS");
