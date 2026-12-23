/**
 * Chart person switch after Soul Open Chart (?person=).
 * Switching You or another saved person must stick, rewrite the query with
 * replace semantics, and keep other query params plus the hash.
 * Run: npx tsx scripts/assert-chart-person-switch.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  chartUrlAfterPersonSwitch,
  personIdForChartSwitch,
} from "../src/lib/chartPersonQuery.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const profile = read("src/app/profile/page.tsx");
const soul = read("src/components/soul/SoulPairCard.tsx");
const pkg = read("package.json");

// --- URL rewrite: saved person sets ?person=, You removes it ---
assert.equal(
  chartUrlAfterPersonSwitch("/profile", "?person=4", "", null),
  "/profile",
  "You removes ?person=",
);
assert.equal(
  chartUrlAfterPersonSwitch("/profile", "?person=4", "", 2),
  "/profile?person=2",
  "another saved person sets ?person= to their id",
);
assert.equal(
  chartUrlAfterPersonSwitch("/profile", "", "", 2),
  "/profile?person=2",
  "plain /profile switch to a saved person writes ?person=",
);
assert.equal(
  chartUrlAfterPersonSwitch("/profile", "", "", null),
  "/profile",
  "plain /profile switch to You stays plain /profile",
);

// Keep other query parameters and the hash.
assert.equal(
  chartUrlAfterPersonSwitch("/profile", "?person=4&center=sacral", "#bodygraph", null),
  "/profile?center=sacral#bodygraph",
  "You keeps center and hash",
);
assert.equal(
  chartUrlAfterPersonSwitch(
    "/profile",
    "?center=sacral&person=4&edit=me",
    "#snapshot",
    3,
  ),
  "/profile?center=sacral&person=3&edit=me#snapshot",
  "saved person keeps other params and hash",
);
assert.equal(
  chartUrlAfterPersonSwitch("/profile", "?new=person", "#people-form", 2),
  "/profile?new=person&person=2#people-form",
  "switch keeps ?new=person and the hash",
);

assert.equal(personIdForChartSwitch({ id: 1, slot_kind: "self" }), null);
assert.equal(personIdForChartSwitch({ id: 4, slot_kind: "friend" }), 4);

// --- Soul still opens /profile?person={id} ---
assert.match(soul, /\/profile\?person=\$\{selectedFriend\.id\}/);
assert.match(profile, /requestedPersonId/);
assert.match(
  profile,
  /if \(preferred && requestedPersonId != null && preferred\.id === requestedPersonId\)/,
  "hydrate still opens the person named in ?person=",
);

// --- Switcher writes the query with replaceState, not a new history entry ---
assert.match(profile, /function replacePersonParam\(personId: number \| null\)/);
assert.match(profile, /chartUrlAfterPersonSwitch\(/);
assert.match(profile, /window\.history\.replaceState\(null, "", next\)/);
assert.doesNotMatch(
  profile.slice(
    profile.indexOf("function replacePersonParam"),
    profile.indexOf("function ProfilePage"),
  ),
  /pushState/,
  "person switch must replace, not push",
);

const selectStart = profile.indexOf("const selectPerson = ");
const selectFn = profile.slice(selectStart, profile.indexOf("const deletePerson", selectStart));
assert.match(selectFn, /chartPersonPickRef\.current = true/);
assert.match(selectFn, /replacePersonParam\(personIdForChartSwitch\(row\)\)/);
assert.match(selectFn, /applyRow\(row, \{ bindStore \}\)/);
assert.match(selectFn, /setPersonEditorOpen\(false\)/);

// --- Stale ?person= cannot re-apply after a switcher pick ---
assert.match(profile, /const chartPersonPickRef = useRef\(false\)/);
assert.match(profile, /if \(chartPersonPickRef\.current\) return;/);
assert.match(
  profile,
  /if \(lastPersonQueryRef\.current !== requestedPersonId\)/,
  "a changed ?person= is honored again",
);
const queryEffect = profile.slice(
  profile.indexOf("if (chartPersonPickRef.current) return;"),
  profile.indexOf("const hasNatalInList"),
);
assert.match(queryEffect, /applyRow\(row, \{ bindStore \}\)/);
assert.match(
  queryEffect,
  /\[requestedPersonId, savedPeople, editingChartId, viewMode, natalChartId, applyRow\]/,
);

// Unchanged handoffs and Mind style gate.
assert.match(profile, /searchParams\.get\("new"\) === "person"/);
assert.match(profile, /searchParams\.get\("edit"\) === "me"/);
assert.match(profile, /isSelfRow\(selectedSavedRow\)/);
assert.match(pkg, /"assert:chart-person-switch"/);

console.log("PASS: assert-chart-person-switch");
