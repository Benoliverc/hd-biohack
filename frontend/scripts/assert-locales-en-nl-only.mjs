/**
 * App locales stay English and Nederlands. de and fr stay retired and resolve to English.
 * es still resolves to English for Settings, Today, Chart, Protocols, and Soul.
 * The login page adds Español on its own and may load messages/es.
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

const LOCKED_EN =
  "This language covers navigation, Settings, login, labels, Today, and the Chart, Soul, and Protocols page text. In Dutch, Chart Deep Dive essays, Chart short blurbs, and Soul readings are translated too. HD Type, Authority, and Center names, and feature names such as Today, Protocols, Chart, Soul, Move, Today\u2019s Move, How to read, and Shelf, stay in English.";
const LOCKED_NL =
  "Deze taal dekt navigatie, Instellingen, login, labels, Today, en de Chart-, Soul- en Protocols-paginatekst. In het Nederlands zijn ook de Chart Deep Dive-essays, korte Chart-teksten en Soul-readings vertaald. HD-namen voor Type, Authority en Centers, en featurenamen zoals Today, Protocols, Chart, Soul, Move, Today\u2019s Move, How to read en Shelf, blijven in het Engels.";

// de/fr/es re-pinned after removing beta strings and "during beta" from privacy.intro.
const RETIRED_FILES = {
  "src/lib/i18n/messages/de.ts": "bea02becb767738eb89c8ca93570ae4cfb0bc764f8f2f7567d08a658e1108923",
  "src/lib/i18n/messages/fr.ts": "005a47a174d89f6adad19f47a268ba175de17438b8da6a629de3121e226a83e2",
  "src/lib/i18n/messages/es.ts": "fa0e19085807e8826a55eadbbf263e16156eb359adbe4fd5b674f96b32d3358e",
  "src/lib/i18n/messages/todaySoul.de.ts": "c2f8322e3b41edf717ffeef82f7f313dd02fc0736a8db73391ce078bc0b6f0e1",
  "src/lib/i18n/messages/todaySoul.fr.ts": "ac343f7cdda05e63b3b93db079640d4ab93d8a54178854c51d360f57cd38cfdc",
  "src/lib/i18n/messages/todaySoul.es.ts": "901e42b9a8325c6243c565c476e78c093d5770fdc7037bf30f3c100dfdcd6dff",
  "src/lib/essays/deepDiveType.de.json": "f50079b187b81e3b63948e062368014c2ca00697a90cd56cf5f3c3fb547ff768",
  "src/lib/essays/deepDiveType.es.json": "698a6db7d41f0e25820835bfba4e45581e35e5b901390aa878bfcdba3489d8a1",
  "src/lib/essays/deepDiveType.fr.json": "42a981c27b7724b30e28038f112639af44ae6392915923f6050a8d0572d05ba3",
  "src/lib/essays/hdCopy.es.ts": "6a3ef4a98a66e5a12349814c5a217675bd864281eb4ac7d63d09379d5fee1e9b",
  "src/lib/essays/hdChannelCopy.es.ts": "fff1552a62bb74ba2c746a38b80a8fc7f8906530c7132a833a5aa27c85e83e8a",
  "src/lib/essays/hdProfileCombos.es.ts": "ce6620e9b919611bfa4490f491defb5df907f11ad5faf9a620f83be57daddf01",
  "src/lib/i18n/soulReadings/es.ts": "9ac2ff99099c35545f550efc18cf5f29c4e6dc076df49639dcf5539033580597",
  "src/lib/essays/strategySummaryOverlay.ts": "9e00df4d78a5c5db6ea972e8a312ada9da5a70c35cdd936c9a802317180ab7ca",
};

const types = read("src/lib/i18n/types.ts");
assert.match(types, /export const LOCALES = \["en", "nl"\] as const;/);
assert.match(types, /export const RETIRED_LOCALES = \["de", "fr", "es"\] as const;/);
assert.match(types, /export type RetiredLocale/);
assert.match(types, /export type LocaleCopy/);

const { LOCALES, LOCALE_NATIVE_LABELS, RETIRED_LOCALES, resolveLocale } = await import(
  "../src/lib/i18n/types.ts"
);
assert.deepEqual([...LOCALES], ["en", "nl"]);
assert.deepEqual(Object.keys(LOCALE_NATIVE_LABELS), ["en", "nl"]);
assert.equal(LOCALE_NATIVE_LABELS.en, "English");
assert.equal(LOCALE_NATIVE_LABELS.nl, "Nederlands");
assert.deepEqual([...RETIRED_LOCALES], ["de", "fr", "es"]);

for (const value of ["fr", "de", "es", "de-DE", "es_419", "FR", "pt", null]) {
  assert.equal(resolveLocale(value), "en", `${String(value)} resolves to en`);
}
assert.equal(resolveLocale("nl"), "nl");
assert.equal(resolveLocale("nl-BE"), "nl");
assert.equal(resolveLocale("en-GB"), "en");

const { catalogs } = await import("../src/lib/i18n/messages/index.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");
assert.deepEqual(Object.keys(catalogs).sort(), ["en", "nl"]);
assert.ok(translate("en", "nav.today"), "translate(en, nav.today) is non-empty");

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
    /(?:^|\/)messages\/(?:de|fr|es)(?:\.ts)?$/.test(spec) ||
    /(?:^|\/)(?:de|fr|es)(?:\.ts)?$/.test(spec) ||
    /todaySoul\.(?:de|fr|es)(?:\.ts)?$/.test(spec) ||
    /deepDiveType\.(?:de|es|fr)\.json$/.test(spec) ||
    /hdCopy\.es(?:\.ts)?$/.test(spec) ||
    /hdChannelCopy\.es(?:\.ts)?$/.test(spec) ||
    /hdProfileCombos\.es(?:\.ts)?$/.test(spec) ||
    /soulReadings\/es(?:\.ts)?$/.test(spec) ||
    /strategySummaryOverlay(?:\.ts)?$/.test(spec)
  );
}

const LOGIN_ES_LOADER = "src/app/login/loginLocale.tsx";
const retiredSrc = new Set(Object.keys(RETIRED_FILES).filter((rel) => rel.endsWith(".ts")));
for (const abs of walk(join(root, "src"))) {
  const rel = relative(root, abs).split("\\").join("/");
  if (retiredSrc.has(rel)) continue;
  const src = readFileSync(abs, "utf8");
  if (rel === LOGIN_ES_LOADER) {
    for (const spec of importSpecifiers(src)) {
      assert.ok(
        !/(?:^|\/)messages\/(?:de|fr)(?:\.ts)?$/.test(spec) && !/todaySoul\.(?:de|fr)/.test(spec),
        `${rel} imports retired de/fr content: ${spec}`,
      );
    }
    assert.doesNotMatch(src, /locale\s*===\s*["'](?:de|fr)["']/, `${rel} compares de or fr`);
    continue;
  }
  for (const spec of importSpecifiers(src)) {
    assert.ok(!isRetiredImport(spec), `${rel} imports retired content: ${spec}`);
  }
  assert.doesNotMatch(src, /locale\s*===\s*["'](?:de|fr|es)["']/, `${rel} compares a retired locale`);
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
assert.match(loginLocale, /messages\/es/);
assert.doesNotMatch(login, /Deutsch|Français/);
assert.doesNotMatch(loginLocale, /Deutsch|Français/);
assert.doesNotMatch(settings, /Deutsch|Français|Español/, "settings has no retired language names");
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
  "backend/app/main.py",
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
