/**
 * Post-Move 1-tap reflection & V1 playback ACs (pure logic + source + i18n).
 * Run: node scripts/assert-move-reflection.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const completions = await import("../src/lib/protocolCompletions.ts");
const history = await import("../src/lib/earlierWeeksHistory.ts");
const reflect = await import("../src/lib/moveReflection.ts");
const { messages: en } = await import("../src/lib/i18n/messages/en.ts");
const { messages: nl } = await import("../src/lib/i18n/messages/nl.ts");

function makeT(table) {
  return (key, vars) => {
    const raw = table[key];
    assert.equal(typeof raw, "string", `missing key ${key}`);
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`));
  };
}

const tEn = makeT(en);
const tNl = makeT(nl);

// 1. Storage helpers preserve reflection + context alongside note
let dayMap = completions.toggleCompletion({}, "today-move:quiet_sky", {
  label: "Keep today simple.",
  kind: "move",
});
dayMap = completions.setCompletionReflection(
  dayMap,
  "today-move:quiet_sky",
  "aligned",
  { moment: "quiet_sky", energy_level: 3, preferred_space: "alone" }
);
dayMap = completions.setCompletionNote(dayMap, "today-move:quiet_sky", "calm walk");
assert.equal(dayMap["today-move:quiet_sky"].reflection, "aligned");
assert.equal(dayMap["today-move:quiet_sky"].note, "calm walk");
assert.equal(dayMap["today-move:quiet_sky"].context?.moment, "quiet_sky");

const parsed = completions.parseDayCompletions(JSON.stringify({ items: dayMap }));
assert.equal(parsed["today-move:quiet_sky"].reflection, "aligned");
assert.equal(parsed["today-move:quiet_sky"].note, "calm walk");
assert.equal(parsed["today-move:quiet_sky"].context?.energy_level, 3);

// Clearing reflection preserves note
const cleared = completions.setCompletionReflection(dayMap, "today-move:quiet_sky", null);
assert.equal(cleared["today-move:quiet_sky"].reflection, undefined);
assert.equal(cleared["today-move:quiet_sky"].note, "calm walk");

// Server merge reads reflection + context_json
const merged = completions.mergeServerCompletions({}, [
  {
    item_id: "today-move:borrowed_fuel",
    kind: "move",
    label: "Use it once.",
    done: true,
    note: "paced myself",
    reflection: "stretched",
    context_json: { moment: "borrowed_fuel", newly_defined_centers: ["Root"] },
  },
]);
assert.equal(merged["today-move:borrowed_fuel"].reflection, "stretched");
assert.deepEqual(merged["today-move:borrowed_fuel"].context?.newly_defined_centers, ["Root"]);

// 2. Show-up day memory includes reflection + note
const memory = completions.readShowUpDayMemory(dayMap);
assert.equal(memory.moveLabel, "Keep today simple.");
assert.equal(memory.reflection, "aligned");
assert.equal(memory.note, "calm walk");

// 3. Authority/Type micro-echoes
assert.equal(
  reflect.reflectionMicroEchoKey({
    reflection: "aligned",
    natalType: "Generator",
    natalAuthority: "Sacral",
  }),
  "today.reflection.echo.aligned.sacral"
);
assert.equal(
  reflect.reflectionMicroEchoKey({
    reflection: "aligned",
    natalType: "Generator",
    natalAuthority: "Emotional (Solar Plexus)",
  }),
  "today.reflection.echo.aligned.emotional"
);
assert.equal(
  reflect.reflectionMicroEchoKey({
    reflection: "stretched",
    natalType: "Projector",
    natalAuthority: "Splenic",
    moment: "borrowed_fuel",
  }),
  "today.reflection.echo.stretched.borrowedFuel"
);
assert.equal(
  reflect.reflectionMicroEchoKey({
    reflection: "stretched",
    natalType: "Projector",
    natalAuthority: "Splenic",
    moment: "quiet_sky",
  }),
  "today.reflection.echo.stretched.projector"
);

// 4. Weather recall copy (1-2 matches + 3+ pattern + center fallback)
const singleMoment = reflect.buildRecallLine({
  recall: {
    total_reflections: 2,
    match_kind: "moment",
    match_moment: "emotional_wave",
    last_day: "2026-11-12",
    last_reflection: "stretched",
    last_note: "heated call",
    matched_total: 1,
    matched_aligned: 0,
    matched_stretched: 1,
  },
  locale: "en",
  t: tEn,
  displayCenter: (c) => c,
});
assert.ok(singleMoment);
assert.match(singleMoment.headline, /emotional-wave/);
assert.match(singleMoment.headline, /Missed a bit/);
assert.equal(singleMoment.quote, '"heated call"');

const patternRecall = reflect.buildRecallLine({
  recall: {
    total_reflections: 5,
    match_kind: "moment",
    match_moment: "quiet_sky",
    last_day: "2026-11-18",
    last_reflection: "aligned",
    last_note: "no extra calls",
    matched_total: 4,
    matched_aligned: 3,
    matched_stretched: 1,
  },
  locale: "en",
  t: tEn,
  displayCenter: (c) => c,
});
assert.ok(patternRecall);
assert.equal(
  patternRecall.headline,
  "On your last 4 quiet-sky days, it landed well 3 of 4 times."
);
assert.match(patternRecall.quote || "", /no extra calls/);

const centerRecall = reflect.buildRecallLine({
  recall: {
    total_reflections: 2,
    match_kind: "center",
    match_center: "Solar Plexus",
    last_day: "2026-11-12",
    last_reflection: "stretched",
    last_note: null,
    matched_total: 1,
    matched_aligned: 0,
    matched_stretched: 1,
  },
  locale: "nl",
  t: tNl,
  displayCenter: (c) => c,
});
assert.ok(centerRecall);
assert.match(centerRecall.headline, /Solar Plexus/);
assert.match(centerRecall.headline, /Voelde niet goed/);
assert.equal(centerRecall.quote, null);

// 5. Earlier weeks history passes reflection & summarizes weekly tally
const filtered = history.filterHistoryRows(
  [
    {
      item_id: "today-move:quiet_sky",
      day: "2026-11-03",
      kind: "move",
      label: "Keep today simple.",
      done: true,
      reflection: "aligned",
      note: "good pace",
    },
    {
      item_id: "today-move:borrowed_fuel",
      day: "2026-11-04",
      kind: "move",
      label: "Use it once.",
      done: true,
      reflection: "stretched",
    },
  ],
  { scope: "today", from: "2026-10-19", to: "2026-11-08" }
);
assert.equal(filtered.length, 2);
assert.equal(filtered[0].reflection, "aligned");
assert.equal(filtered[1].reflection, "stretched");
const weeks = history.groupHistoryByWeek(filtered);
const summary = history.summarizeWeekReflections(weeks[0]);
assert.deepEqual(summary, { moves: 2, aligned: 1, stretched: 1 });
assert.equal(
  reflect.formatReflectionCounts(summary.aligned, summary.stretched, tEn),
  "1 landed well, 1 missed a bit"
);

// 6. All new EN + NL keys exist, non-empty, no em/en dashes, informal NL
const newKeys = Object.keys(en).filter(
  (k) => k.startsWith("today.reflection.") || k.startsWith("history.reflection")
);
assert.ok(newKeys.length >= 30, `expected >= 30 new reflection keys, got ${newKeys.length}`);
for (const key of newKeys) {
  assert.ok(en[key] && en[key].trim().length > 0, `en missing ${key}`);
  assert.ok(nl[key] && nl[key].trim().length > 0, `nl missing ${key}`);
  assert.doesNotMatch(en[key], /[\u2013\u2014]/, `en ${key} has em/en dash`);
  assert.doesNotMatch(nl[key], /[\u2013\u2014]/, `nl ${key} has em/en dash`);
  assert.doesNotMatch(nl[key], /\bu\b/, `nl ${key} uses formal u`);
}

// 7. UI source wiring ACs
const todayInd = read("src/components/TodayIndication.tsx");
const earlier = read("src/components/EarlierWeeksHistory.tsx");
const biohack = read("src/app/biohack/page.tsx");
const transits = read("src/app/transits/page.tsx");

assert.match(todayInd, /data-testid="today-move-reflection"/);
assert.match(todayInd, /data-testid="today-move-reflect-aligned"/);
assert.match(todayInd, /data-testid="today-move-reflect-stretched"/);
assert.match(todayInd, /flex flex-nowrap gap-2/);
assert.match(todayInd, /min-h-11 flex-1 items-center justify-center/);
assert.match(todayInd, /data-testid="today-move-reflection-echo"/);
assert.match(todayInd, /data-testid="today-reflection-recall"/);
assert.match(todayInd, /data-testid="today-show-up-rhythm"/);
assert.match(todayInd, /data-testid="today-show-up-memory-reflection"/);
assert.match(todayInd, /data-testid="today-show-up-memory-note"/);
assert.match(todayInd, /border-growth bg-growth text-fg-inverse/);
assert.match(todayInd, /border-energy bg-energy text-\[#1c201d\]/);
assert.match(todayInd, /dirtyItemsRef/);
// Guardrail: Tailwind v3 cannot apply /40 or /50 alpha modifiers to raw var(--energy/--growth)
for (const [name, src] of [
  ["TodayIndication reflection", todayInd.slice(todayInd.indexOf('data-testid="today-move-reflection"'), todayInd.indexOf('data-testid="today-move-note"'))],
  ["EarlierWeeksHistory", earlier],
  ["biohack reflection", biohack.slice(biohack.indexOf('data-testid="week-completed-reflection"') - 20, biohack.indexOf('data-testid="week-completed-reflection"') + 320)],
]) {
  assert.doesNotMatch(src, /border-(?:energy|growth)\/\d+/, `${name} must not use Tailwind v3 alpha modifier on var() border color`);
}
assert.match(earlier, /reflection-progress/);
assert.match(earlier, /week-reflections/);
assert.match(earlier, /summarizeWeekReflections/);
assert.match(biohack, /data-testid="week-completed-reflection"/);
assert.match(transits, /sunGate=\{sunGate\}/);
assert.match(transits, /moonGate=\{moonGate\}/);

console.log("PASS assert-move-reflection");
