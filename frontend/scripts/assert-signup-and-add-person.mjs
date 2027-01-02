/**
 * Signup polish (Fix #4) + smooth AddPersonSheet regression guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-signup-and-add-person.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. Unit tests for pure birthDateParts.ts helper
const tmp = mkdtempSync(join(tmpdir(), "hd-birth-date-"));
try {
  const partsSrc = stripTypeScriptTypes(read("src/lib/birthDateParts.ts"), { mode: "strip" });
  const modPath = join(tmp, "birthDateParts.mjs");
  writeFileSync(modPath, partsSrc, "utf8");
  const bp = await import(pathToFileURL(modPath).href);

  assert.equal(bp.daysInMonth(2000, 2), 29, "2000 is leap year");
  assert.equal(bp.daysInMonth(1900, 2), 28, "1900 is not leap year");
  assert.equal(bp.daysInMonth(2024, 2), 29, "2024 is leap year");
  assert.equal(bp.daysInMonth(2023, 4), 30, "April has 30 days");
  assert.equal(bp.daysInMonth(2023, 13), 0, "Invalid month returns 0");

  assert.equal(bp.buildIsoBirthDate("5", "3", "1988"), "1988-03-05", "pads single digits");
  assert.equal(bp.buildIsoBirthDate("29", "02", "2000"), "2000-02-29", "leap day valid");
  assert.equal(bp.buildIsoBirthDate("29", "02", "1900"), "", "non-leap 1900 invalid");
  assert.equal(bp.buildIsoBirthDate("31", "02", "1990"), "", "Feb 31 invalid");
  assert.equal(bp.buildIsoBirthDate("14", "05", "1799"), "", "year below 1800 invalid");
  assert.equal(bp.buildIsoBirthDate("14", "05", "90"), "", "incomplete year returns empty");

  assert.equal(bp.isInvalidCompleteBirthDate("31", "02", "1990"), true, "Feb 31 flagged invalid");
  assert.equal(bp.isInvalidCompleteBirthDate("14", "05", "1700"), true, "1700 flagged invalid");
  assert.equal(bp.isInvalidCompleteBirthDate("31", "02", "19"), false, "partial year not flagged");
  assert.equal(bp.isInvalidCompleteBirthDate("14", "", "1990"), false, "missing month not flagged");
  assert.equal(bp.isInvalidCompleteBirthDate("14", "05", "1990"), false, "valid date not flagged");

  assert.deepEqual(bp.parseIsoBirthDate("1988-03-05"), { day: "05", month: "03", year: "1988" });
  assert.deepEqual(bp.parseIsoBirthDate(""), { day: "", month: "", year: "" });
  assert.deepEqual(bp.parseIsoBirthDate("1990-02-31"), { day: "", month: "", year: "" });

  assert.equal(bp.MONTH_OPTIONS_EN.length, 12);
  assert.equal(bp.MONTH_OPTIONS_NL.length, 12);
  assert.equal(bp.MONTH_OPTIONS_NL[2].label, "maart");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 2. Login Create Account polish
const login = read("src/app/login/page.tsx");
assert.doesNotMatch(login, /create-first-name/, "Create account drops optional First name input");
assert.doesNotMatch(login, /firstName/, "Unused firstName state removed from login page");
assert.match(
  login,
  /preferred_locale:\s*locale === "nl" \? "nl" : \(locale as string\) === "es" \? "es" : "en"/,
  "register sends preferred_locale",
);
assert.match(login, /status === 400/, "onCreate handles 400 validation separately");
assert.match(login, /setShowSignInHint\(true\)/, "401/403 on create offers sign-in hint");
assert.match(login, /create-password-ready/, "Create account shows password readiness hint");
assert.match(login, /login\.invalidEmail/, "Create account shows explicit email error");
assert.match(login, /login\.passwordTooLong/, "Create account checks 72-byte password cap");
assert.match(login, /setIdentifier\(email\.trim\(\)\)/, "Carries email create -> signin");
assert.match(login, /setEmail\(identifier\.trim\(\)\)/, "Carries email signin -> create");

const apiTs = read("src/lib/api.ts");
assert.match(apiTs, /register:[\s\S]{0,160}preferred_locale\?:\s*string/, "api.register accepts preferred_locale");

// 3. FirstRunChartForm + submitFirstRun auto-geocode
const firstRun = read("src/components/FirstRunChartForm.tsx");
assert.match(firstRun, /<BirthDateInput/, "FirstRunChartForm uses BirthDateInput");
assert.doesNotMatch(firstRun, /type="date"/, "FirstRunChartForm replaces native date input");
assert.match(firstRun, /cityReady\s*=\s*cityPinned \|\| birth\.birthCity\.trim\(\)\.length >= 2/, "Allows typed city submit");

const cityPicker = read("src/components/CityPicker.tsx");
assert.match(cityPicker, /dropdownMode\?:\s*"overlay" \| "inline"/, "CityPicker supports inline dropdown");
assert.match(cityPicker, /e\.key === "Enter"/, "CityPicker supports Enter-to-pick");
assert.match(cityPicker, /chart\.firstRun\.cityClear/, "CityPicker has clear button");
assert.match(cityPicker, /chart\.firstRun\.resolvingCity/, "CityPicker shows resolving state");

const profile = read("src/app/profile/page.tsx");
const submitFirstStart = profile.indexOf("const submitFirstRun = async");
const submitFirstEnd = profile.indexOf("const patchFirstRunBirth", submitFirstStart);
const submitFirstBody = profile.slice(submitFirstStart, submitFirstEnd);
assert.ok(
  submitFirstBody.indexOf("await api.geocode(useCity)") > 0 &&
    submitFirstBody.indexOf("await api.geocode(useCity)") < submitFirstBody.indexOf("setFirstChartDrawing(true)"),
  "submitFirstRun auto-geocodes typed city BEFORE starting FirstChartDrawing",
);
assert.match(profile, /<BirthDateInput[\s\S]{0,220}testId="chart-birth-date"/, "Inline Chart editor uses BirthDateInput");
assert.match(profile, /<AddPersonSheet/, "ProfilePage mounts AddPersonSheet");
assert.match(profile, /onAddPerson=\{openAddPerson\}/, "ChartUtilityBar uses openAddPerson");

// 4. AddPersonSheet invariants & Soul/Home integration
const sheet = read("src/components/AddPersonSheet.tsx");
assert.match(sheet, /createPortal\(/, "AddPersonSheet uses createPortal");
assert.match(sheet, /useDialogFocusReturn\(open\)/, "AddPersonSheet restores focus on close");
assert.match(sheet, /<BirthDateInput/, "AddPersonSheet uses BirthDateInput");
assert.match(sheet, /dropdownMode="inline"/, "AddPersonSheet uses inline CityPicker dropdown");
assert.match(sheet, /await api\.geocode\(resolvedCity\)/, "AddPersonSheet auto-geocodes typed city");
assert.match(sheet, /add-person-role-person/, "AddPersonSheet has Person role toggle");
assert.match(sheet, /add-person-role-partner/, "AddPersonSheet has Partner role toggle");
assert.doesNotMatch(
  sheet,
  /\b(?:bg-growth|border-growth|ring-growth|bg-energy|border-energy|bg-sunken|text-fg-secondary)\/\d+/,
  "AddPersonSheet avoids slash-opacity modifiers on CSS-var tokens",
);

const soulUtil = read("src/components/soul/SoulUtilityBar.tsx");
const soulConnect = read("src/components/soul/SoulConnectSheet.tsx");
const soulPair = read("src/components/soul/SoulPairCard.tsx");
const compass = read("src/components/soul/EnergyCompass.tsx");
const soulPage = read("src/app/soul/page.tsx");
const homeCards = read("src/components/home/HomeLiveCards.tsx");

assert.match(soulUtil, /onAddPerson\?:/, "SoulUtilityBar supports in-place onAddPerson");
assert.match(soulConnect, /onAddPerson\?:/, "SoulConnectSheet supports in-place onAddPerson");
assert.match(soulPair, /onAddPerson=\{onAddPerson\}/, "SoulPairCard forwards onAddPerson");
assert.match(compass, /onAddPerson\?:/, "EnergyCompass supports in-place onAddPerson");
assert.match(soulPage, /params\.get\("add"\) !== "person"/, "Soul supports ?add=person deep link");
assert.match(soulPage, /<AddPersonSheet/, "Soul page mounts AddPersonSheet");
assert.match(homeCards, /href="\/soul\?add=person"/, "Home empty Soul card links to /soul?add=person");

// 5. EN/NL i18n parity & hygiene for new keys
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const es = read("src/lib/i18n/messages/es.ts");
const requiredKeys = [
  "login.invalidEmail",
  "login.passwordTooLong",
  "login.passwordReady",
  "login.switchToSignInHint",
  "chart.birthDate.day",
  "chart.birthDate.month",
  "chart.birthDate.year",
  "chart.birthDate.dayPlaceholder",
  "chart.birthDate.yearPlaceholder",
  "chart.birthDate.invalid",
  "chart.firstRun.cityNotFound",
  "chart.firstRun.cityClear",
  "chart.firstRun.resolvingCity",
  "addPerson.title",
  "addPerson.subtitleChart",
  "addPerson.subtitleSoul",
  "addPerson.nameLabel",
  "addPerson.namePlaceholder",
  "addPerson.roleLabel",
  "addPerson.timeUnknownShort",
  "addPerson.timeUnknownNote",
  "addPerson.saveChart",
  "addPerson.saveSoul",
  "addPerson.saving",
  "addPerson.cancel",
  "addPerson.closeAria",
  "addPerson.errorName",
  "addPerson.errorNameMe",
  "addPerson.errorCity",
  "addPerson.errorSave",
  "addPerson.limitReached",
];
function extractKeySet(src) {
  const keys = new Set();
  const re = /^\s*['"]([^'"]+)['"]\s*:/gm;
  let hit;
  while ((hit = re.exec(src))) keys.add(hit[1]);
  return keys;
}
function extractMap(src) {
  const m = new Map();
  const re = /^\s*'([^']+)':\s*('(?:\\'|[^'])*'|"(?:\\"|[^"])*"),?\s*$/gm;
  let hit;
  while ((hit = re.exec(src))) m.set(hit[1], hit[2]);
  return m;
}
const enKeys = extractKeySet(en);
const nlKeys = extractKeySet(nl);
const enMap = extractMap(en);
const nlMap = extractMap(nl);
const esMap = extractMap(es);
for (const k of requiredKeys) {
  assert.ok(enMap.has(k), `EN missing ${k}`);
  assert.ok(nlMap.has(k), `NL missing ${k}`);
  assert.doesNotMatch(nlMap.get(k), /[—–]/, `NL ${k} has em/en dash`);
  assert.doesNotMatch(nlMap.get(k), /\b(u|uw|U|Uw)\b/, `NL ${k} has formal pronoun`);
}
for (const k of [
  "login.invalidEmail",
  "login.passwordTooLong",
  "login.passwordReady",
  "login.switchToSignInHint",
]) {
  assert.ok(esMap.has(k), `ES missing ${k}`);
}
assert.equal(enKeys.size, nlKeys.size, `EN (${enKeys.size}) and NL (${nlKeys.size}) total key counts match`);
for (const k of enKeys) assert.ok(nlKeys.has(k), `NL missing ${k}`);
for (const k of nlKeys) assert.ok(enKeys.has(k), `EN missing ${k}`);

console.log(`PASS assert-signup-and-add-person (${requiredKeys.length} keys, EN/NL parity=${enKeys.size})`);
