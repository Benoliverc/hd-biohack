/**
 * Evening Signature Close — Type copy, visibility, placement, no-score ACs.
 * Run: npx tsx scripts/assert-evening-signature-close.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const mod = await import("../src/lib/eveningSignatureClose.ts");
const {
  normalizeHdType,
  normalizeAuthorityClass,
  eveningQuestionKey,
  eveningAnswerOptions,
  encodeEveningCloseLabel,
  parseEveningCloseLabel,
  isEveningCloseVisible,
  hourInZone,
  eveningCloseTickLabel,
  EVENING_CLOSE_ITEM_ID,
  EVENING_CLOSE_START_HOUR,
} = mod;

assert.equal(normalizeHdType("Generator"), "Generator");
assert.equal(normalizeHdType("Manifesting Generator"), "Manifesting Generator");
assert.equal(normalizeHdType("mg"), "Manifesting Generator");
assert.equal(normalizeHdType("Projector"), "Projector");
assert.equal(normalizeHdType("Manifestor"), "Manifestor");
assert.equal(normalizeHdType("Reflector"), "Reflector");
assert.equal(normalizeHdType(""), null);
assert.equal(normalizeHdType("Unknown"), null);

assert.equal(eveningQuestionKey("Generator"), "today.eveningClose.q.generator");
assert.equal(
  eveningQuestionKey("Manifesting Generator"),
  "today.eveningClose.q.generator"
);
assert.equal(eveningQuestionKey("Manifestor"), "today.eveningClose.q.manifestor");
assert.equal(eveningQuestionKey("Projector"), "today.eveningClose.q.projector");
assert.equal(eveningQuestionKey("Reflector"), "today.eveningClose.q.reflector");

// Sacral Generator / MG still use the generator (satisfaction) question
assert.equal(
  eveningQuestionKey("Generator", "Sacral"),
  "today.eveningClose.q.generator"
);
assert.equal(
  eveningQuestionKey("Manifesting Generator", "Sacral"),
  "today.eveningClose.q.generator"
);
// Emotional MG uses Emotional question — not "Did anything satisfy?"
assert.equal(normalizeAuthorityClass("Emotional (Solar Plexus)"), "emotional");
assert.equal(normalizeAuthorityClass("Emotional"), "emotional");
assert.equal(
  eveningQuestionKey("Manifesting Generator", "Emotional (Solar Plexus)"),
  "today.eveningClose.q.emotional"
);
assert.equal(
  eveningQuestionKey("Generator", "Emotional"),
  "today.eveningClose.q.emotional"
);
assert.equal(
  eveningQuestionKey("Manifesting Generator", "Splenic"),
  "today.eveningClose.q.splenic"
);

assert.deepEqual(
  eveningAnswerOptions("Generator").map((o) => o.answer),
  ["yes", "no"]
);
assert.deepEqual(
  eveningAnswerOptions("Manifesting Generator").map((o) => o.answer),
  ["yes", "no"]
);
assert.deepEqual(
  eveningAnswerOptions("Manifestor").map((o) => o.answer),
  ["yes", "no"]
);
assert.deepEqual(
  eveningAnswerOptions("Reflector").map((o) => o.answer),
  ["yes", "no"]
);
assert.deepEqual(
  eveningAnswerOptions("Projector").map((o) => o.answer),
  ["recognized", "rest"]
);

const enc = encodeEveningCloseLabel({ typeKey: "Projector", answer: "rest" });
assert.equal(enc, "Projector|rest");
assert.deepEqual(parseEveningCloseLabel(enc), {
  typeKey: "Projector",
  answer: "rest",
});
assert.equal(parseEveningCloseLabel("Generator|maybe"), null);
assert.equal(eveningCloseTickLabel(), "tick");
assert.equal(parseEveningCloseLabel(eveningCloseTickLabel()), null, "one-tick label is not a Type|answer");
assert.deepEqual(parseEveningCloseLabel("Projector|recognized"), {
  typeKey: "Projector",
  answer: "recognized",
});
assert.deepEqual(parseEveningCloseLabel("Generator|yes"), {
  typeKey: "Generator",
  answer: "yes",
});

// Visibility: mid-afternoon onward (14:00 local). Clock only — not kit when_slot.
assert.equal(EVENING_CLOSE_START_HOUR, 14);
const at14 = new Date("2026-11-20T06:00:00.000Z"); // 14:00 HKT
assert.equal(hourInZone("Asia/Hong_Kong", at14), 14);
assert.equal(
  isEveningCloseVisible({ timeZone: "Asia/Hong_Kong", now: at14 }),
  true
);
const at1423 = new Date("2026-11-20T06:23:00.000Z"); // 14:23 HKT mid-afternoon
assert.equal(
  isEveningCloseVisible({
    timeZone: "Asia/Hong_Kong",
    now: at1423,
    whenSlot: "morning",
  }),
  true,
  "empty / morning kit still offered Evening close mid-afternoon"
);
assert.equal(
  isEveningCloseVisible({
    timeZone: "Asia/Hong_Kong",
    now: at1423,
    whenSlot: undefined,
  }),
  true
);
const at13 = new Date("2026-11-20T05:59:00.000Z"); // 13:59 HKT
assert.equal(hourInZone("Asia/Hong_Kong", at13), 13);
assert.equal(
  isEveningCloseVisible({ timeZone: "Asia/Hong_Kong", now: at13 }),
  false
);
assert.equal(
  isEveningCloseVisible({
    timeZone: "Asia/Hong_Kong",
    now: at13,
    whenSlot: "evening",
  }),
  false,
  "evening-timed kit must not unlock Evening close before the clock window"
);
const at16 = new Date("2026-11-06T08:00:00.000Z"); // 16:00 HKT
assert.equal(
  isEveningCloseVisible({ timeZone: "Asia/Hong_Kong", now: at16 }),
  true
);
assert.equal(
  isEveningCloseVisible({
    timeZone: "Asia/Hong_Kong",
    now: at13,
    alreadyDone: true,
  }),
  true
);

const todayInd = read("src/components/TodayIndication.tsx");
const briefCopy = read("src/lib/todayMorningBriefCopy.ts");
assert.doesNotMatch(todayInd, /data-testid="today-evening-close"/);
assert.doesNotMatch(todayInd, /eveningCloseTickPrompt|eveningCloseTickAria|persistEveningClose/);
assert.doesNotMatch(todayInd, /today\.eveningClose\./);
assert.doesNotMatch(todayInd, /isEveningCloseVisible|eveningCloseItemId|eveningCloseTickLabel|parseEveningCloseLabel/);
assert.doesNotMatch(todayInd, /kind: "evening"/);
assert.doesNotMatch(briefCopy, /Tick when you are ready to close the day\./);
assert.doesNotMatch(briefCopy, /Vink af wanneer je de dag wilt sluiten\./);
assert.doesNotMatch(briefCopy, /Close the day|Sluit de dag/);
assert.doesNotMatch(briefCopy, /\u2014|\u2013/);
assert.match(briefCopy, /More sky|Meer hemel/);
assert.match(briefCopy, /Type compass/);

const moveIdx = todayInd.indexOf('data-testid="main-action"');
const kitIdx = todayInd.indexOf('data-testid="today-kit-placeholder"');
const kitLineIdx = todayInd.indexOf('data-testid="today-kit-line"');
const emptyKitIdx = todayInd.indexOf('data-testid="today-empty-kit-slot"');
const skyIdx = read("src/components/TodaySkyAhead.tsx").indexOf('data-testid="today-sky-block"');
const moveDoneIdx = todayInd.indexOf('data-testid="today-move-done"');
assert.ok(skyIdx > 0 && moveDoneIdx > moveIdx, "sky sits under the Move");
assert.ok(kitLineIdx > 0 && emptyKitIdx > kitLineIdx, "empty starter stays after the filled kit line");
assert.ok(kitIdx > kitLineIdx, "empty kit placeholder stays after the filled kit line");
assert.doesNotMatch(todayInd, /animate-confetti|loot/i);
assert.match(todayInd, /putProtocolCompletion/);
assert.doesNotMatch(todayInd, /encodeEveningCloseLabel/);
assert.equal(EVENING_CLOSE_ITEM_ID, "today-evening-close");

const completions = read("src/lib/protocolCompletions.ts");
assert.match(completions, /"evening"/);
assert.match(completions, /normalizeCompletionKind/);

const api = read("src/lib/api.ts");
assert.match(api, /"evening"/);

const schemas = read("../backend/app/schemas.py");
assert.match(schemas, /"evening"/);

const routes = read("../backend/app/api/routes.py");
assert.match(routes, /\("move", "baseline", "evening", "kit"\)/);

const en = read("src/lib/i18n/messages/en.ts");
assert.match(en, /Did anything satisfy\?/);
assert.match(en, /Did anything feel clear after the feelings moved\?/);
assert.match(en, /Did you have peace to start/);
assert.match(en, /Were you recognized, or did you rest\?/);
assert.match(en, /Did the place feel right\?/);
assert.doesNotMatch(en, /alignment score|broke your streak/i);

const transits = read("src/app/transits/page.tsx");
assert.match(transits, /natalType=\{typeFromChart\(youChartPayload\)\}/);
assert.match(transits, /natalAuthority=\{authorityFromChart\(youChartPayload\)\}/);
assert.match(transits, /authorityFromChart/);

const todayIndAuth = read("src/components/TodayIndication.tsx");
assert.match(todayIndAuth, /natalAuthority/);
assert.doesNotMatch(todayIndAuth, /eveningQuestionKey\(/);
assert.doesNotMatch(todayIndAuth, /EarlierWeeksHistory/);
assert.match(read("src/app/biohack/page.tsx"), /includeEveningClose=\{false\}/);

console.log("assert-evening-signature-close PASS");
