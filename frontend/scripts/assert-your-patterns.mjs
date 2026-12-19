/**
 * Your patterns in Earlier weeks: copy, placement, empty silence, and locale locks.
 * Run: npx tsx scripts/assert-your-patterns.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const patterns = await import("../src/lib/yourPatterns.ts");
const reflect = await import("../src/lib/moveReflection.ts");
const { displayCenter } = await import("../src/lib/hdCopy.ts");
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

const NEW_KEYS = [
  "history.patterns.title",
  "history.patterns.notesTitle",
  "history.patterns.moment.quietSky",
  "history.patterns.moment.emotionalWave",
  "history.patterns.moment.borrowedFuel",
  "history.patterns.moment.mentalPressure",
  "history.patterns.moment.surplus",
  "history.patterns.moment.recover",
  "history.patterns.momentAligned",
  "history.patterns.momentStretched",
  "history.patterns.centerStretched",
  "history.patterns.centerAligned",
  "history.patterns.noteMeta",
];

const LOCKED = {
  en: {
    "history.patterns.title": "Your patterns",
    "history.patterns.notesTitle": "Notes to your future self",
    "history.patterns.moment.quietSky": "Quiet-sky days",
    "history.patterns.moment.emotionalWave": "Emotional-wave days",
    "history.patterns.moment.borrowedFuel": "Borrowed-fuel days",
    "history.patterns.moment.mentalPressure": "Mental-pressure days",
    "history.patterns.moment.surplus": "High-energy days",
    "history.patterns.moment.recover": "Recovery days",
    "history.patterns.momentAligned":
      "{sky} have tended to land well for you, more than your other days.",
    "history.patterns.momentStretched":
      "{sky} have tended to miss a bit more than your other days. Worth keeping those a little lighter.",
    "history.patterns.centerStretched":
      "When your open {center} was temporarily lit up, days tended to feel more stretched than usual.",
    "history.patterns.centerAligned":
      "When your open {center} was temporarily lit up, days tended to land well for you.",
    "history.patterns.noteMeta": "{day} · {sky}",
  },
  nl: {
    "history.patterns.title": "Je patronen",
    "history.patterns.notesTitle": "Notities voor je toekomstige zelf",
    "history.patterns.moment.quietSky": "Dagen met een rustige hemel",
    "history.patterns.moment.emotionalWave": "Dagen met een emotionele golf",
    "history.patterns.moment.borrowedFuel": "Dagen met geleende energie",
    "history.patterns.moment.mentalPressure": "Dagen met mentale druk",
    "history.patterns.moment.surplus": "Dagen met hoge energie",
    "history.patterns.moment.recover": "Hersteldagen",
    "history.patterns.momentAligned": "{sky} voelden voor jou vaker goed dan je andere dagen.",
    "history.patterns.momentStretched":
      "{sky} voelden voor jou vaker niet goed dan je andere dagen. Houd die gerust wat lichter.",
    "history.patterns.centerStretched":
      "Als je open {center} tijdelijk aanstond, voelden dagen vaak stroever dan normaal.",
    "history.patterns.centerAligned":
      "Als je open {center} tijdelijk aanstond, voelden dagen meestal goed voor je.",
    "history.patterns.noteMeta": "{day} · {sky}",
  },
};

for (const key of NEW_KEYS) {
  assert.equal(en[key], LOCKED.en[key], `en ${key}`);
  assert.equal(nl[key], LOCKED.nl[key], `nl ${key}`);
  assert.ok(en[key] && en[key].trim().length > 0, `en missing ${key}`);
  assert.ok(nl[key] && nl[key].trim().length > 0, `nl missing ${key}`);
  assert.doesNotMatch(en[key], /[\u2013\u2014]/, `en ${key} has em/en dash`);
  assert.doesNotMatch(nl[key], /[\u2013\u2014]/, `nl ${key} has em/en dash`);
  assert.doesNotMatch(nl[key], /\b(u|uw)\b/, `nl ${key} uses formal u`);
  assert.doesNotMatch(en[key], /\d+\s*%|\d+\s*\/\s*\d+|streak/i, `en ${key} has a score`);
  assert.doesNotMatch(nl[key], /\d+\s*%|\d+\s*\/\s*\d+|streak/i, `nl ${key} has a score`);
}

const cases = [
  {
    pattern: { kind: "moment_stretched", moment: "borrowed_fuel", center: null },
    en: "Borrowed-fuel days have tended to miss a bit more than your other days. Worth keeping those a little lighter.",
    nl: "Dagen met geleende energie voelden voor jou vaker niet goed dan je andere dagen. Houd die gerust wat lichter.",
  },
  {
    pattern: { kind: "moment_aligned", moment: "quiet_sky", center: null },
    en: "Quiet-sky days have tended to land well for you, more than your other days.",
    nl: "Dagen met een rustige hemel voelden voor jou vaker goed dan je andere dagen.",
  },
  {
    pattern: { kind: "center_stretched", moment: null, center: "Solar_Plexus" },
    en: "When your open Solar Plexus was temporarily lit up, days tended to feel more stretched than usual.",
    nl: "Als je open Solar Plexus tijdelijk aanstond, voelden dagen vaak stroever dan normaal.",
  },
  {
    pattern: { kind: "center_aligned", moment: null, center: "Solar_Plexus" },
    en: "When your open Solar Plexus was temporarily lit up, days tended to land well for you.",
    nl: "Als je open Solar Plexus tijdelijk aanstond, voelden dagen meestal goed voor je.",
  },
];

for (const cse of cases) {
  assert.equal(
    patterns.buildPatternLine(cse.pattern, tEn, displayCenter),
    cse.en,
    `en ${cse.pattern.kind}`,
  );
  assert.equal(
    patterns.buildPatternLine(cse.pattern, tNl, displayCenter),
    cse.nl,
    `nl ${cse.pattern.kind}`,
  );
}

assert.equal(
  patterns.buildPatternLine(
    { kind: "moment_aligned", moment: "not_a_moment", center: null },
    tEn,
    displayCenter,
  ),
  null,
);
assert.equal(
  patterns.buildPatternLine(
    { kind: "moment_stretched", moment: null, center: null },
    tEn,
    displayCenter,
  ),
  null,
);
assert.equal(
  patterns.buildPatternLine(
    { kind: "center_aligned", moment: null, center: null },
    tEn,
    displayCenter,
  ),
  null,
);

const noteWithMoment = {
  day: "2026-12-12",
  note: "Walk before replying helped.",
  moment: "emotional_wave",
  centers: ["Solar_Plexus"],
};
assert.equal(
  patterns.buildPatternNoteMeta(noteWithMoment, "en", tEn, displayCenter),
  `${reflect.formatRecallDay("2026-12-12", "en")} · emotional-wave`,
);
assert.equal(
  patterns.buildPatternNoteMeta(noteWithMoment, "nl", tNl, displayCenter),
  `${reflect.formatRecallDay("2026-12-12", "nl")} · emotionele-golf`,
);
const noteCenterOnly = {
  day: "2026-12-12",
  note: "Kept the room quieter.",
  moment: null,
  centers: ["Solar_Plexus"],
};
assert.equal(
  patterns.buildPatternNoteMeta(noteCenterOnly, "en", tEn, displayCenter),
  `${reflect.formatRecallDay("2026-12-12", "en")} · Solar Plexus`,
);

const earlier = read("src/components/EarlierWeeksHistory.tsx");
const apiSrc = read("src/lib/api.ts");
const helper = read("src/lib/yourPatterns.ts");
const todayInd = read("src/components/TodayIndication.tsx");
const biohack = read("src/app/biohack/page.tsx");

assert.match(apiSrc, /getExperimentPatterns/);
assert.match(apiSrc, /experiment-patterns/);
assert.match(helper, /export function buildPatternLine/);
assert.match(earlier, /scope === "today"/);
assert.match(earlier, /api\.getExperimentPatterns/);
assert.match(earlier, /data-testid="today-history-patterns"/);
assert.match(earlier, /today-history-pattern-line/);
assert.match(earlier, /today-history-pattern-note/);
assert.match(earlier, /history\.patterns\.title/);
assert.match(earlier, /history\.patterns\.notesTitle/);

const patternsAt = earlier.indexOf('data-testid="today-history-patterns"');
const progressAt = earlier.indexOf("reflection-progress");
assert.ok(patternsAt > 0 && progressAt > patternsAt, "patterns block sits above the progress line");

assert.match(earlier, /patternsStatus === "ready"/);
assert.match(earlier, /patternLines.length > 0 \|\| patternNotes.length > 0/);
assert.doesNotMatch(todayInd, /today-history-patterns/);
assert.doesNotMatch(todayInd, /getExperimentPatterns/);
assert.match(biohack, /scope="protocols"/);
assert.doesNotMatch(biohack, /getExperimentPatterns/);
assert.doesNotMatch(biohack, /today-history-patterns/);

assert.match(earlier, /scope === "today"[\s\S]*getExperimentPatterns/);
assert.equal(
  [...earlier.matchAll(/getExperimentPatterns\(/g)].length,
  1,
  "patterns fetch stays in one Today-only call",
);
assert.match(earlier, /scope === "today"\s*\n\s*\? api\.getExperimentPatterns/);

assert.match(earlier, /type-caption font-medium text-fg-secondary/);
assert.match(earlier, /type-body text-fg/);
assert.match(earlier, /type-caption text-fg-muted/);
assert.match(earlier, /type-caption italic text-fg-secondary/);
assert.match(earlier, /mb-3/);
assert.match(earlier, /mt-2.5/);
assert.match(earlier, /mt-1 space-y-1/);
assert.doesNotMatch(earlier, /border-(?:energy|growth)\/\d+/);

for (const src of [earlier, helper, apiSrc, read("src/lib/i18n/messages/en.ts"), read("src/lib/i18n/messages/nl.ts")]) {
  const added = src;
  assert.doesNotMatch(added, /history\.patterns[\s\S]{0,80}[\u2013\u2014]/);
}

console.log("PASS assert-your-patterns");
