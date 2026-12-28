/**
 * Protocols PR 1, A1: a timed lead counts as done only when the stored
 * completion label equals the label now shown. Stale ticks are written
 * done=false with the old label. Baseline kit ids and kit pick ids stay.
 *
 * Also locks the A4 Shelf caption strings (no em or en dash).
 * Run: npx tsx scripts/assert-protocols-tick-follows-item.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const {
  clearStaleTimedLeads,
  doneMapForProtocolRows,
  timedLeadCountsAsDone,
  toggleCompletion,
} = await import("../src/lib/protocolCompletions.ts");

const pkg = read("package.json");
const biohack = read("src/app/biohack/page.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

assert.match(
  pkg,
  /"assert:protocols-tick-follows-item": "npx tsx scripts\/assert-protocols-tick-follows-item\.mjs"/,
);

const vitamin = {
  done: true,
  label: "Morning: Vitamin C with breakfast",
  kind: "move",
  note: "bright",
};
const protein = "Morning: Protein + short alone walk";

assert.equal(timedLeadCountsAsDone(vitamin, vitamin.label), true);
assert.equal(timedLeadCountsAsDone(vitamin, protein), false);
assert.equal(timedLeadCountsAsDone({ ...vitamin, done: false }, vitamin.label), false);

const cleared = clearStaleTimedLeads(
  { morning: vitamin, midday: { done: true, label: "Midday: stay", kind: "move" } },
  [
    { id: "morning", label: protein },
    { id: "midday", label: "Midday: stay" },
  ],
);
assert.equal(cleared.cleared.length, 1);
assert.equal(cleared.cleared[0].id, "morning");
assert.equal(cleared.next.morning.done, false);
assert.equal(cleared.next.morning.label, vitamin.label);
assert.equal(cleared.next.morning.note, undefined);
assert.equal(cleared.next.midday.done, true);

// Same label later the same day stays cleared.
const returned = doneMapForProtocolRows(cleared.next, [
  { id: "morning", label: vitamin.label },
]);
assert.equal(returned.morning, undefined);

const same = clearStaleTimedLeads({ morning: vitamin }, [
  { id: "morning", label: vitamin.label },
]);
assert.equal(same.cleared.length, 0);
assert.equal(same.next.morning.done, true);

const alreadyOff = clearStaleTimedLeads(
  { morning: { done: false, label: vitamin.label, kind: "move" } },
  [{ id: "morning", label: protein }],
);
assert.equal(alreadyOff.cleared.length, 0);
assert.equal(alreadyOff.next.morning.label, vitamin.label);

// Baseline kit ids and kit pick ids are not cleared and still count.
const mixed = {
  morning: vitamin,
  "baseline:0": { done: true, label: "Daylight + short walk", kind: "baseline" },
  "today-kit:vitamin_c": { done: true, label: "Vitamin C", kind: "kit" },
};
const ignored = clearStaleTimedLeads(mixed, [
  { id: "baseline:0", label: "Daylight changed" },
  { id: "today-kit:vitamin_c", label: "Vitamin C changed" },
]);
assert.equal(ignored.cleared.length, 0);
const hidden = doneMapForProtocolRows(mixed, [{ id: "morning", label: protein }]);
assert.equal(hidden.morning, undefined);
assert.equal(hidden["baseline:0"], true);
assert.equal(hidden["today-kit:vitamin_c"], true);
const shown = doneMapForProtocolRows(mixed, [{ id: "morning", label: vitamin.label }]);
assert.equal(shown.morning, true);

let toggled = toggleCompletion(
  { morning: vitamin },
  "morning",
  { label: protein, kind: "move" },
);
assert.equal(toggled.morning.done, true);
assert.equal(toggled.morning.label, protein);
toggled = toggleCompletion(toggled, "morning", { label: protein, kind: "move" });
assert.equal(toggled.morning.done, false);

let hero = toggleCompletion({}, "hero", { label: "Main move", kind: "move" });
assert.equal(hero.hero.done, true);
hero = toggleCompletion(hero, "hero", { label: "Main move renamed", kind: "move" });
assert.equal(hero.hero.done, false);

const cupboard = read("src/components/protocols/ProtocolsCupboardTab.tsx");
assert.match(biohack, /clearStaleTimedLeads\(completions, checkItems\)/);
assert.match(biohack, /syncCompletionToServer\(row\.id, row\.item\)/);
assert.match(biohack, /doneMapForProtocolRows\(completions, checkItems\)/);
assert.match(biohack, /id: `baseline:\$\{i\}`/);
assert.match(biohack, /today-kit:/);
assert.match(biohack, /id: slot/);
assert.match(cupboard, /aria-pressed=\{it\.usual_when === slot\}/);
assert.match(cupboard, /data-testid=\{`shelf-usual-plan-note-\$\{it\.id\}`\}/);
assert.match(cupboard, /protocols\.usualTimeDiffers/);
assert.match(cupboard, /planSlot !== usualWhen/);

function valueOf(src, key) {
  const re = new RegExp(
    `['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`,
  );
  const match = src.match(re);
  assert.ok(match, `missing ${key}`);
  return match[2];
}

const enCaption = valueOf(en, "protocols.usualTimeDiffers");
const nlCaption = valueOf(nl, "protocols.usualTimeDiffers");
assert.equal(
  enCaption,
  "Usual time: {when}. Today the plan uses it in the {slot}.",
);
assert.equal(
  nlCaption,
  "Usual moment: {when}. Vandaag gebruikt het plan het in de {slot}.",
);
assert.doesNotMatch(enCaption, /\u2014|\u2013/);
assert.doesNotMatch(nlCaption, /\u2014|\u2013/);

console.log("PASS assert-protocols-tick-follows-item");
