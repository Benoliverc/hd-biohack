/**
 * Contextual Literacy Pulse — pure selection + source ACs.
 * Run: npx tsx scripts/assert-literacy-pulse.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mod = await import("../src/lib/hdFactOfTheDay.ts");
const {
  contextualHdFact,
  pickLiteracyField,
  hdFactForDay,
  hdFactByKey,
  SKY_LITERACY_FACTS,
  HD_FACTS_OF_THE_DAY,
  HD_FACT_KEYS,
  SKY_FACT_KEYS,
  LITERACY_JUMP_BY_FIELD,
} = mod;

const fixed = new Date("2026-11-06T04:00:00.000Z"); // 12:00 Asia/Hong_Kong novelty day 2026-11-06

// Sky-keyed when vs_yesterday has a moon/sun/bridge/newly/hanging change
const moonPulse = contextualHdFact({
  vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
  dailySignal: {
    key: "moon:51.4",
    headline: "Moon into Gate 51",
    body: "Notice",
    source: "moon_gate",
  },
  now: fixed,
});
assert.equal(moonPulse.skyKeyed, true);
assert.equal(moonPulse.field, "moon");
assert.equal(moonPulse.fact, SKY_LITERACY_FACTS.moon);
assert.equal(moonPulse.howToReadTargetId, "today-move");
assert.ok(moonPulse.fact.length > 0);

const bridgePulse = contextualHdFact({
  vsYesterday: [{ field: "bridge", from: "none", to: "10-20" }],
  now: fixed,
});
assert.equal(bridgePulse.field, "bridge");
assert.equal(bridgePulse.howToReadTargetId, "today-sky-details");

const newlyPulse = contextualHdFact({
  vsYesterday: [{ field: "newly_defined", from: "none", to: "Sacral" }],
  now: fixed,
});
assert.equal(newlyPulse.field, "newly_defined");
assert.equal(newlyPulse.howToReadTargetId, "today-sky-details");

const hangingPulse = contextualHdFact({
  vsYesterday: [{ field: "hanging_pressure", from: "none", to: "20" }],
  now: fixed,
});
assert.equal(hangingPulse.field, "hanging_pressure");

const sunPulse = contextualHdFact({
  vsYesterday: [{ field: "sun", from: "50.4", to: "50.5" }],
  now: fixed,
});
assert.equal(sunPulse.field, "sun");
assert.equal(sunPulse.howToReadTargetId, "today-sky-details");

// energy/space alone → not literacy key; fall back to bank
const energyOnly = contextualHdFact({
  vsYesterday: [{ field: "energy", from: "3", to: "4" }],
  now: fixed,
});
assert.equal(energyOnly.skyKeyed, false);
assert.equal(energyOnly.field, null);
assert.ok(HD_FACTS_OF_THE_DAY.includes(energyOnly.fact));

// Continuity filler moon pill is not a real Moon move → source continuity → sun theme
const continuityFiller = contextualHdFact({
  vsYesterday: [
    { field: "moon", from: "same conditioning", to: "Day 3 of Sun Gate 50" },
  ],
  dailySignal: {
    key: "continuity:sun50:moon17.1:day3",
    headline: "Day 3",
    body: "Hold",
    source: "continuity",
  },
  now: fixed,
});
assert.equal(continuityFiller.field, "sun");
assert.equal(continuityFiller.skyKeyed, true);

// No overlay / first-day emptiness → bank fallback; never empty
const empty = contextualHdFact({
  vsYesterday: [],
  dailySignal: null,
  now: fixed,
});
assert.equal(empty.skyKeyed, false);
assert.ok(empty.fact.length > 0);
assert.equal(empty.fact, hdFactForDay(fixed).fact);

const noArgs = contextualHdFact({ now: fixed });
assert.ok(noArgs.fact.length > 0);

// Priority: moon beats energy when both present
assert.equal(
  pickLiteracyField({
    vsYesterday: [
      { field: "energy", from: "2", to: "3" },
      { field: "moon", from: "1.1", to: "2.2" },
    ],
  }),
  "moon"
);

// Source-level: aside stays below Move; uses contextualHdFact
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}
const todayInd = read("src/components/TodayIndication.tsx");
const header = read("src/components/Header.tsx");
assert.match(todayInd, /contextualHdFact/);
assert.match(
  todayInd,
  /bankFirst:\s*userId != null/,
  "logged-in missing fact key uses the bank-first fallback"
);
assert.match(todayInd, /data-testid="hd-fact-of-the-day"/);
assert.match(todayInd, /data-testid="hd-fact-text"/);
assert.doesNotMatch(todayInd, /data-testid="hd-fact-how-to-read"/);
assert.doesNotMatch(todayInd, /today\.howToReadJump/);
assert.match(todayInd, /data-testid="today-first-filled-invite"/);
assert.match(header, /data-testid="nav-how-to-read"/);
assert.match(todayInd, /data-testid="main-action"/);
const moveIdx = todayInd.indexOf('data-testid="main-action"');
const factIdx = todayInd.indexOf('data-testid="hd-fact-of-the-day"');
const textIdx = todayInd.indexOf('data-testid="hd-fact-text"');
const disclaimerIdx = todayInd.indexOf('data-testid="indication-disclaimer"');
assert.ok(moveIdx >= 0 && factIdx > moveIdx, "fact aside must stay below Move");
assert.ok(textIdx > factIdx && disclaimerIdx > textIdx, "disclaimer stays after the fact");
assert.ok(
  !/data-testid="hd-fact-of-the-day"[\s\S]*data-testid="main-action"/.test(todayInd) ||
    factIdx > moveIdx,
  "fact must not appear above Move"
);

// Jump targets match How to read Today steps. The helper may still compute a target id.
for (const [field, target] of Object.entries(LITERACY_JUMP_BY_FIELD)) {
  assert.ok(
    ["today-move", "today-energy-space", "today-sky-details"].includes(
      target
    ),
    `${field} → ${target}`
  );
}

// The fact stands in primary ink. Today does not paint a How to read link under it.
const factTextOpen = todayInd.lastIndexOf("<p", textIdx);
const factTextTag = todayInd.slice(factTextOpen, todayInd.indexOf(">", textIdx) + 1);
assert.ok(
  factTextTag.includes('className="type-body text-fg display-serif"'),
  "fact sentence is type-body text-fg display-serif",
);
const factAsideOpen = todayInd.lastIndexOf("<aside", factIdx);
const factAsideTag = todayInd.slice(factAsideOpen, todayInd.indexOf(">", factIdx) + 1);
const factAsideClass = factAsideTag.match(/className="([^"]*)"/);
assert.ok(factAsideClass, "fact aside has a className");
const factAsideTokens = factAsideClass[1].split(/\s+/);
for (const token of ["today-hd-fact", "rounded-lg", "border", "!mt-4", "!mb-4"]) {
  assert.ok(factAsideTokens.includes(token), `fact aside includes ${token}`);
}
assert.equal(factAsideTokens.includes("mt-4"), false, "fact aside has no non-important mt-4");
assert.equal(factAsideTokens.includes("mb-4"), false, "fact aside has no non-important mb-4");
assert.equal(
  factAsideClass[1].includes("border-t border-border"),
  false,
  "fact aside is not a hairline section",
);
for (const banned of ["bg-elevated", "bg-sunken", "bg-growth", "today-move-achieved", "danger"]) {
  assert.equal(factAsideClass[1].includes(banned), false, `fact aside has no ${banned}`);
}
assert.ok(todayInd.includes("onHowToRead"), "first-filled invite still calls onHowToRead");
const factBlock = todayInd.slice(factIdx, todayInd.indexOf("</aside>", factIdx));
assert.doesNotMatch(factBlock, /<button|href=/, "fact block does not paint a How to read link");
assert.ok(disclaimerIdx > factIdx, "disclaimer stays after the fact");

// Sky facts stay shorter than a typical Sky Story chapter (soft length guard)
for (const fact of Object.values(SKY_LITERACY_FACTS)) {
  assert.ok(fact.split(/\s+/).length <= 28, `sky fact too long: ${fact}`);
  assert.ok(!/type change|change your Type/i.test(fact) || /not a .*Type change/i.test(fact));
  assert.ok(!/universe wants|destiny|soulmate|aligned score/i.test(fact));
}

// A first-seen truthful Moon (or other) field is still sky-keyed.
assert.equal(moonPulse.factKey, "today.skyFact.moon");
const firstSun = contextualHdFact({
  vsYesterday: [{ field: "sun", from: "50.4", to: "50.5" }],
  now: fixed,
});
assert.equal(firstSun.skyKeyed, true);
assert.equal(firstSun.factKey, "today.skyFact.sun");

// Logged-in empty history: the monotonic bank fact wins over a truthful sky key.
const loggedInEmpty = contextualHdFact({
  vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
  dailySignal: {
    key: "moon:51.4",
    headline: "Moon into Gate 51",
    body: "Notice",
    source: "moon_gate",
  },
  servedFactKeys: [],
  bankFirst: true,
  now: fixed,
});
assert.equal(loggedInEmpty.skyKeyed, false);
assert.equal(loggedInEmpty.factKey, hdFactForDay(fixed).factKey);
assert.notEqual(loggedInEmpty.factKey, "today.skyFact.moon");

// A served sky key does not promote the next sky field while a bank key is free.
const moonServed = contextualHdFact({
  vsYesterday: [
    { field: "moon", from: "17.1", to: "51.4" },
    { field: "sun", from: "50.4", to: "50.5" },
  ],
  servedFactKeys: ["today.skyFact.moon"],
  bankFirst: true,
  now: fixed,
});
assert.equal(moonServed.skyKeyed, false);
assert.equal(moonServed.factKey, hdFactForDay(fixed).factKey);
assert.notEqual(moonServed.factKey, "today.skyFact.moon");
assert.notEqual(moonServed.factKey, "today.skyFact.sun");

// Only the Moon is true, and that key was already served: still the bank, not the Moon.
const moonOnlyServed = contextualHdFact({
  vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
  dailySignal: { key: "moon:51.4", headline: "Moon", body: "Notice", source: "moon_gate" },
  servedFactKeys: ["today.skyFact.moon"],
  bankFirst: true,
  now: fixed,
});
assert.equal(moonOnlyServed.skyKeyed, false);
assert.equal(moonOnlyServed.factKey, hdFactForDay(fixed).factKey);
assert.notEqual(moonOnlyServed.factKey, "today.skyFact.moon");

// When every bank key is already served, the next unused truthful sky field wins.
const bankUsed = contextualHdFact({
  vsYesterday: [
    { field: "moon", from: "17.1", to: "51.4" },
    { field: "sun", from: "50.4", to: "50.5" },
  ],
  servedFactKeys: [...HD_FACT_KEYS, "today.skyFact.moon"],
  bankFirst: true,
  now: fixed,
});
assert.equal(bankUsed.field, "sun");
assert.equal(bankUsed.skyKeyed, true);
assert.equal(bankUsed.factKey, "today.skyFact.sun");

// Today's seeded key stays, even when the sky would prefer something else.
const seeded = contextualHdFact({
  vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
  seededFactKey: "today.fact.3",
  servedFactKeys: ["today.skyFact.moon"],
  now: fixed,
});
assert.equal(seeded.factKey, "today.fact.3");
assert.equal(hdFactByKey("today.fact.3", seeded.dayKey).factKey, "today.fact.3");

// Monotonic bank: twelve consecutive novelty days do not reuse a bank fact.
const bankKeys = [];
for (let i = 0; i < 12; i += 1) {
  const now = new Date(Date.UTC(2026, 10, 6 + i, 4, 0, 0));
  bankKeys.push(hdFactForDay(now, "Asia/Hong_Kong").factKey);
}
assert.equal(new Set(bankKeys).size, 12, "bank fact does not repeat inside 12 novelty days");
assert.equal(
  hdFactForDay(new Date(Date.UTC(2026, 10, 18, 4, 0, 0)), "Asia/Hong_Kong").factKey,
  bankKeys[0],
  "the bank wraps after 12 novelty days"
);

// Seven novelty days of logged-in bank-first history still skip a served bank key.
let servedBank = [];
for (let i = 0; i < 7; i += 1) {
  const now = new Date(Date.UTC(2026, 10, 6 + i, 4, 0, 0));
  const picked = contextualHdFact({
    vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
    dailySignal: { key: "moon:51.4", headline: "Moon", body: "Notice", source: "moon_gate" },
    servedFactKeys: servedBank,
    bankFirst: true,
    now,
    timeZone: "Asia/Hong_Kong",
  });
  assert.equal(picked.skyKeyed, false);
  assert.ok(!servedBank.includes(picked.factKey), picked.factKey);
  assert.notEqual(picked.factKey, "today.skyFact.moon");
  servedBank = servedBank.concat(picked.factKey);
}
assert.equal(new Set(servedBank).size, 7);

// Invented logged-in path: two novelty days, empty then seeded. Keys differ. Same day holds.
const inventedDays = [
  new Date(Date.UTC(2026, 10, 6, 4, 0, 0)),
  new Date(Date.UTC(2026, 10, 7, 4, 0, 0)),
];
const inventedEmpty = inventedDays.map((now) =>
  contextualHdFact({
    vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
    dailySignal: { key: "moon:51.4", headline: "Moon", body: "Notice", source: "moon_gate" },
    servedFactKeys: [],
    bankFirst: true,
    now,
    timeZone: "Asia/Hong_Kong",
  })
);
assert.equal(inventedEmpty[0].skyKeyed, false);
assert.equal(inventedEmpty[1].skyKeyed, false);
assert.notEqual(inventedEmpty[0].factKey, inventedEmpty[1].factKey);
assert.notEqual(inventedEmpty[0].fact, inventedEmpty[1].fact);
const inventedNext = contextualHdFact({
  vsYesterday: [{ field: "moon", from: "17.1", to: "51.4" }],
  servedFactKeys: [inventedEmpty[0].factKey],
  bankFirst: true,
  now: inventedDays[1],
  timeZone: "Asia/Hong_Kong",
});
assert.notEqual(inventedNext.factKey, inventedEmpty[0].factKey);
assert.equal(inventedNext.skyKeyed, false);
const inventedReload = contextualHdFact({
  vsYesterday: [{ field: "sun", from: "50.4", to: "50.5" }],
  seededFactKey: inventedEmpty[0].factKey,
  servedFactKeys: [inventedEmpty[0].factKey],
  bankFirst: true,
  now: inventedDays[0],
  timeZone: "Asia/Hong_Kong",
});
assert.equal(inventedReload.factKey, inventedEmpty[0].factKey);

// Server key renders; unknown key falls back inside hdFactByKey.
assert.equal(hdFactByKey(SKY_FACT_KEYS.moon, "2026-11-06").skyKeyed, true);
assert.equal(hdFactByKey("today.fact.not-a-key", "2026-11-06"), null);

// Account-TZ novelty day: same UTC instant is still 5 Nov in America/New_York
const nyLate = contextualHdFact({ now: fixed, timeZone: "America/New_York" });
assert.equal(nyLate.dayKey, "2026-11-05");
const hktNoon = contextualHdFact({ now: fixed, timeZone: "Asia/Hong_Kong" });
assert.equal(hktNoon.dayKey, "2026-11-06");

// Catalog lockstep with backend/app/checkin/hd_fact.py and EN/NL message keys.
function balancedBlock(src, name, opener, closer) {
  const body = src.slice(src.indexOf(name));
  const openAt = body.indexOf(opener, body.indexOf("="));
  let depth = 0;
  let inStr = false;
  for (let i = openAt; i < body.length; i += 1) {
    const ch = body[i];
    if (inStr) {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === opener) depth += 1;
    else if (ch === closer) {
      depth -= 1;
      if (depth === 0) return body.slice(openAt, i + 1);
    }
  }
  throw new Error(`unclosed ${name}`);
}
function quoted(block) {
  return [...block.matchAll(/"([^"]*)"/g)].map((match) => match[1]);
}
function dictValues(block) {
  return [...block.matchAll(/:\s*(?:\(\s*)?"([^"]*)"/g)].map((match) => match[1]);
}
const py = read("../backend/app/checkin/hd_fact.py");
assert.deepEqual(quoted(balancedBlock(py, "HD_FACT_KEYS", "(", ")")), [...HD_FACT_KEYS]);
assert.deepEqual(quoted(balancedBlock(py, "HD_FACTS_OF_THE_DAY", "(", ")")), [...HD_FACTS_OF_THE_DAY]);
assert.deepEqual(dictValues(balancedBlock(py, "SKY_FACT_KEYS", "{", "}")), Object.values(SKY_FACT_KEYS));
assert.deepEqual(
  dictValues(balancedBlock(py, "SKY_LITERACY_FACTS", "{", "}")),
  Object.values(SKY_LITERACY_FACTS)
);
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");
for (const key of [...HD_FACT_KEYS, ...Object.values(SKY_FACT_KEYS)]) {
  const needle = `"${key}"`;
  assert.equal(enSoul.split(needle).length - 1, 1, `EN lockstep ${key}`);
  assert.equal(nlSoul.split(needle).length - 1, 1, `NL lockstep ${key}`);
}

console.log("assert-literacy-pulse PASS");

