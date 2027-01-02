/**
 * App locales are English, Nederlands, and Español. de and fr stay retired and resolve to English.
 * Run: npx tsx scripts/assert-locales-en-nl-only.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(root, "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

const LOCKED_EN = "Choose the language for the app.";
const LOCKED_NL = "Kies de taal van de app.";

// de/fr stay retired and SHA-pinned.
const RETIRED_FILES = {
  "src/lib/i18n/messages/de.ts": "bea02becb767738eb89c8ca93570ae4cfb0bc764f8f2f7567d08a658e1108923",
  "src/lib/i18n/messages/fr.ts": "005a47a174d89f6adad19f47a268ba175de17438b8da6a629de3121e226a83e2",
  "src/lib/i18n/messages/todaySoul.de.ts": "c2f8322e3b41edf717ffeef82f7f313dd02fc0736a8db73391ce078bc0b6f0e1",
  "src/lib/i18n/messages/todaySoul.fr.ts": "ac343f7cdda05e63b3b93db079640d4ab93d8a54178854c51d360f57cd38cfdc",
  "src/lib/essays/strategySummaryOverlay.ts": "9e00df4d78a5c5db6ea972e8a312ada9da5a70c35cdd936c9a802317180ab7ca",
};

const types = read("src/lib/i18n/types.ts");
assert.match(types, /export const LOCALES = \["en", "nl", "es"\] as const;/);
assert.match(types, /export const RETIRED_LOCALES = \["de", "fr"\] as const;/);
assert.match(types, /export type RetiredLocale/);
assert.match(types, /export type LocaleCopy/);

const { LOCALES, LOCALE_NATIVE_LABELS, RETIRED_LOCALES, resolveLocale } = await import(
  "../src/lib/i18n/types.ts"
);
assert.deepEqual([...LOCALES], ["en", "nl", "es"]);
assert.deepEqual(Object.keys(LOCALE_NATIVE_LABELS), ["en", "nl", "es"]);
assert.equal(LOCALE_NATIVE_LABELS.en, "English");
assert.equal(LOCALE_NATIVE_LABELS.nl, "Nederlands");
assert.equal(LOCALE_NATIVE_LABELS.es, "Español");
assert.deepEqual([...RETIRED_LOCALES], ["de", "fr"]);

for (const value of ["fr", "de", "de-DE", "FR", "pt", null]) {
  assert.equal(resolveLocale(value), "en", `${String(value)} resolves to en`);
}
assert.equal(resolveLocale("es"), "es");
assert.equal(resolveLocale("es_419"), "es");
assert.equal(resolveLocale("nl"), "nl");
assert.equal(resolveLocale("nl-BE"), "nl");
assert.equal(resolveLocale("en-GB"), "en");

const { catalogs } = await import("../src/lib/i18n/messages/index.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");
assert.deepEqual(Object.keys(catalogs).sort(), ["en", "es", "nl"]);
assert.ok(translate("en", "nav.today"), "translate(en, nav.today) is non-empty");
assert.ok(translate("es", "nav.today"), "translate(es, nav.today) is non-empty");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, out);
    else if (/\.tsx?$/.test(name)) out.push(abs);
  }
  return out;
}

function importSpecifiers(src) {
  const specs = [];
  const fromRe = /from\s+["']([^"']+)["']/g;
  const dynRe = /import\(\s*["']([^"']+)["']\s*\)/g;
  let m;
  while ((m = fromRe.exec(src))) specs.push(m[1]);
  while ((m = dynRe.exec(src))) specs.push(m[1]);
  return specs;
}

function isRetiredImport(spec) {
  return (
    /(?:^|\/)messages\/(?:de|fr)(?:\.ts)?$/.test(spec) ||
    /(?:^|\/)(?:de|fr)(?:\.ts)?$/.test(spec) ||
    /todaySoul\.(?:de|fr)(?:\.ts)?$/.test(spec) ||
    /deepDiveType\.(?:de|fr)\.json$/.test(spec) ||
    /strategySummaryOverlay(?:\.ts)?$/.test(spec)
  );
}

const retiredSrc = new Set(Object.keys(RETIRED_FILES).filter((rel) => rel.endsWith(".ts")));
for (const abs of walk(join(root, "src"))) {
  const rel = relative(root, abs).split("\\").join("/");
  if (retiredSrc.has(rel)) continue;
  const src = readFileSync(abs, "utf8");
  for (const spec of importSpecifiers(src)) {
    assert.ok(!isRetiredImport(spec), `${rel} imports retired content: ${spec}`);
  }
  assert.doesNotMatch(src, /locale\s*===\s*["'](?:de|fr)["']/, `${rel} compares a retired locale`);
}

const login = read("src/app/login/page.tsx");
const loginLocale = read("src/app/login/loginLocale.tsx");
const settings = read("src/app/settings/page.tsx");
assert.match(login, /locales\.map/);
assert.match(login, /useLoginLocale\(\)/);
assert.match(settings, /locales\.map/);
assert.match(settings, /useI18n\(\)/);
assert.match(loginLocale, /export const LOGIN_LOCALES = \["en", "nl", "es"\] as const;/);
assert.match(loginLocale, /es: "Español"/);
assert.doesNotMatch(login, /Deutsch|Français/);
assert.doesNotMatch(loginLocale, /Deutsch|Français/);
assert.doesNotMatch(settings, /Deutsch|Français/, "settings has no retired language names");
assert.doesNotMatch(settings, /useLoginLocale/, "settings does not use the login locale list");

const provider = read("src/lib/i18n/I18nProvider.tsx");
assert.match(provider, /resolveLocale\(accountLocale\)/);
assert.match(provider, /resolveLocale\(raw\)/);

for (const [rel, digest] of Object.entries(RETIRED_FILES)) {
  assert.equal(sha256(readFileSync(join(root, rel))), digest, `${rel} frozen`);
}

const { messages: en } = await import("../src/lib/i18n/messages/en.ts");
const { messages: nl } = await import("../src/lib/i18n/messages/nl.ts");
assert.equal(en["settings.languageHelp"], LOCKED_EN);
assert.equal(nl["settings.languageHelp"], LOCKED_NL);
assert.doesNotMatch(en["settings.languageHelp"], /Spanish|Spaans|Deutsch|Français|Español/);
assert.doesNotMatch(nl["settings.languageHelp"], /Spanish|Spaans|Deutsch|Français|Español/);

const routes = readFileSync(join(repo, "backend/app/api/routes.py"), "utf8");
assert.match(routes, /SUPPORTED_LOCALES = frozenset\(\{"en", "nl", "de", "fr", "es"\}\)/);
const base = execSync("git merge-base HEAD origin/main", { cwd: repo, encoding: "utf8" }).trim();
// Language lock still rejects any other backend path. Move selection files may
// differ from merge-base. Today leftover copy also changes the sky signature,
// vs-yesterday Earth field, and the Sun gate-turn line.
const allowedBackend = new Set([
  "backend/app/checkin/prescription.py",
  "backend/tests/test_day7_five_fixes.py",
  "backend/app/checkin/rules.py",
  "backend/tests/test_checkin.py",
  "backend/app/checkin/novelty.py",
  "backend/app/schemas.py",
  // Strategy-first Move headlines. today.move.moment.* keys stay in place.
  // This Go replaces the note that MOMENT_MOVES stays untouched.
  "backend/app/api/routes.py",
  "backend/app/checkin/derive.py",
  "backend/tests/test_strategy_first_move_headlines.py",
  "backend/tests/test_today_prescription.py",
  "backend/tests/test_day5_top5_fixes.py",
  "backend/app/checkin/hd_fact.py",
  "backend/app/usage.py",
  "backend/tests/test_seven_day_uniqueness.py",
  // Shelf weekday schedule: usual_days column, migration, and kit-day filter.
  "backend/app/models.py",
  "backend/app/database.py",
  "backend/app/biohack/usual_days.py",
  "backend/tests/test_usual_days.py",
  // Incarnation Cross and Variables: chart payload plus the name tables.
  "backend/app/hd/chart.py",
  "backend/app/hd/incarnation_cross.py",
  "backend/app/hd/incarnation_cross_catalog.json",
  "backend/app/hd/variables.py",
  "backend/app/hd/variable_names.json",
  "backend/tests/test_incarnation_cross.py",
  "backend/tests/test_variables.py",
  // Protocol rationale copy: evening why, bank why and line fields, Charged selection, and the matching test.
  "backend/app/biohack/rules.py",
  "backend/app/biohack/data/supplement_actions.json",
  "backend/app/biohack/kit_variety.py",
  "backend/tests/test_protocols_redesign.py",
  // Em dash and en dash removal in user-facing copy.
  "backend/app/biohack/data/supplement_facts.json",
  "backend/app/biohack/sky_rotation.py",
  "backend/app/hd/partner_insights.py",
  "backend/app/hd/partner_love_dynamics.py",
  "backend/app/hd/partner_names.py",
  "backend/app/hd/soul_sync.py",
  "backend/app/mail.py",
  "backend/app/main.py",
  "backend/tests/test_mail_and_auth_hardening.py",
  "backend/tests/test_new_users_pro_admin_switch.py",
  "backend/tests/test_partner_names.py",
  "backend/tests/test_sky_rotation.py",
  "backend/tests/test_move_reflection.py",
  // Experiment recall redesign: deterministic recall builder and exclusions.
  "backend/app/checkin/__init__.py",
  "backend/app/checkin/recall.py",
  "backend/tests/test_reflection_recall.py",
  // Your patterns V1: read-only experiment review from existing completions.
  "backend/app/checkin/patterns.py",
  "backend/tests/test_experiment_patterns.py",
  // Mind style: own Chart storage, combined view, and its tests.
  "backend/app/api/mind_style.py",
  "backend/app/mind_style/__init__.py",
  "backend/app/mind_style/content.py",
  "backend/app/mind_style/engine.py",
  "backend/app/mind_style/spectrum.py",
  "backend/app/mind_style/written_strings.json",
  "backend/tests/test_mind_style.py",
]);
const backendPaths = execSync(`git diff --name-only ${base} -- backend`, {
  cwd: repo,
  encoding: "utf8",
})
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);
const unexpectedBackend = backendPaths.filter((path) => !allowedBackend.has(path));
assert.deepEqual(
  unexpectedBackend,
  [],
  `backend diff outside Move selection: ${unexpectedBackend.join(", ")}`,
);

assert.match(
  read("package.json"),
  /"assert:locales-en-nl-only": "npx tsx scripts\/assert-locales-en-nl-only\.mjs"/,
);

console.log("PASS assert-locales-en-nl-only");
