/**
 * Source-level ACs for Settings language + i18n P0 chrome/shell.
 * Run: npx tsx frontend/scripts/assert-i18n-settings-5-locales.mjs
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exit(1);
}

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

function keysOf(src) {
  const keys = [];
  const re = /^\s*['"]([^'"]+)['"]\s*:/gm;
  let m;
  while ((m = re.exec(src))) keys.push(m[1]);
  return keys;
}

const settings = read("src/app/settings/page.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const types = read("src/lib/i18n/types.ts");
const api = read("src/lib/api.ts");
const header = read("src/components/Header.tsx");
const move = read("src/components/protocols/TodaysMoveCard.tsx");
const home = read("src/app/page.tsx");
const todayPage = read("src/app/transits/page.tsx");
const biohack = read("src/app/biohack/page.tsx");
const kit = read("src/components/protocols/KitStrip.tsx");
const indication = read("src/components/TodayIndication.tsx");
const provider = read("src/lib/i18n/I18nProvider.tsx");

if (!/data-testid="settings-language"/.test(settings)) fail("settings-language missing");
if (!/data-testid="settings-lang-select"/.test(settings)) fail("settings-lang-select missing");
if (/settings-lang-save|saveLanguage/.test(settings)) fail("language card must not keep a Save language button");
if (/gloss\.hdTerms/.test(settings)) fail("language card must not repeat gloss.hdTerms");
if (!/setLocale\(previous\)/.test(settings)) fail("failed language save must restore the previous locale");
if (!/setLangSelect\(previous\)/.test(settings)) fail("failed language save must restore the select");
if (!/preferred_locale/.test(api)) fail("api User missing preferred_locale");
if (!/LOCALES = \["en", "nl"\] as const/.test(types)) fail('LOCALES must be exactly ["en", "nl"]');

const enKeys = keysOf(en);
const nlKeys = keysOf(nl);

if (enKeys.length < 150) fail(`EN catalog too thin (${enKeys.length}); expected P0 expansion`);

for (const key of [
  "chart.people.editBirth",
  "chart.people.editBirthAria",
  "chart.deepDive.noDefinedCenters",
]) {
  if (!enKeys.includes(key)) fail(`en missing ${key}`);
  if (!nlKeys.includes(key)) fail(`nl missing ${key}`);
}
if (valueFor(en, "chart.people.editBirth") !== "Edit") fail("en editBirth");
if (valueFor(nl, "chart.people.editBirth") !== "Bewerken") fail("nl editBirth");

// Scope change 27 Nov 2026 10:06 PM Bangkok (brief 17353706…): these four Read more
// aria-labels exist in en and nl only. de/es/fr fall back to English at lookup time.
const EN_NL_ONLY = new Set([
  "chart.people.readMoreAboutTypeInDeepDive",
  "chart.people.readMoreAboutProfileInDeepDive",
  "chart.people.readMoreAboutStrategyInDeepDive",
  "chart.people.readMoreAboutDefinitionInDeepDive",
]);
for (const [name, keys] of [
  ["nl", nlKeys],
]) {
  const missing = enKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !enKeys.includes(k));
  const allowedMissing = name === "nl" ? [] : [...EN_NL_ONLY];
  const unexpected = missing.filter((k) => !EN_NL_ONLY.has(k) || name === "nl");
  const notOmitted = allowedMissing.filter((k) => !missing.includes(k));
  if (unexpected.length) fail(`${name} missing keys: ${unexpected.slice(0, 8).join(", ")}`);
  if (notOmitted.length) fail(`${name} should omit en/nl-only keys: ${notOmitted.join(", ")}`);
  if (extra.length) fail(`${name} extra keys: ${extra.slice(0, 8).join(", ")}`);
  const expectedCount = enKeys.length - allowedMissing.length;
  if (keys.length !== expectedCount) fail(`${name} key count ${keys.length} != ${expectedCount}`);
}

for (const [name, src] of [
  ["en", en],
  ["nl", nl],
]) {
  if (!/nav\.home/.test(src)) fail(`${name} missing nav.home`);
  if (!/settings\.languageTitle/.test(src)) fail(`${name} missing settings.languageTitle`);
  if (!/protocols\.moveTitle/.test(src)) fail(`${name} missing protocols.moveTitle`);
  if (!/home\.outcome\.chart\.title/.test(src)) fail(`${name} missing home.outcome.chart.title`);
  if (!/page\.today\.h1/.test(src)) fail(`${name} missing page.today.h1`);
  if (!/page\.protocols\.h1/.test(src)) fail(`${name} missing page.protocols.h1`);
  if (!/protocols\.yourKit/.test(src)) fail(`${name} missing protocols.yourKit`);
  if (!/energy\.drained/.test(src)) fail(`${name} missing energy.drained`);
}

if (!/Today.?s Move/.test(en)) fail("EN catalog must keep Today's Move naming");
if (!/useI18n/.test(header)) fail("Header must use i18n");
if (!/useI18n/.test(move)) fail("TodaysMoveCard must use i18n");
if (!/t\("protocols\.moveTitle"\)/.test(move)) fail("TodaysMoveCard must t(protocols.moveTitle)");
if (!/t\("protocols\.fromKit"\)/.test(move)) fail("TodaysMoveCard must t(protocols.fromKit)");

// P0 wiring
if (!/t\("home\.outcome\.chart\.title"\)/.test(home)) fail("Home must wire outcome chart title");
if (!/t\("page\.today\.h1"\)/.test(todayPage)) fail("Today page must wire H1");
if (!/t\("page\.protocols\.h1"\)/.test(biohack)) fail("Protocols page must wire H1");
// Shelf naming pass: catalogs keep protocols.yourKit, but KitStrip no longer
// titles the inventory list with it. The Shelf fold is the only inventory title.
if (/t\("protocols\.yourKit"\)/.test(kit)) fail("KitStrip must not retitle inventory as yourKit");
if (!/t\("today\.vsYesterday"\)/.test(read("src/components/TodaySkyAhead.tsx"))) fail("Sky deep dive must wire vsYesterday");
if (!/moonMoveCopy\(moonGate, locale\)/.test(indication)) fail("TodayIndication must use the Moon gate Move copy");

// Settings toast + feedback placement
if (!/translate\(/.test(settings)) fail("Settings must use translate() for language toast");
if (!/settings-feedback-banner/.test(settings)) fail("Settings feedback must be in shared banner");
if (!/export function translate/.test(provider)) fail("I18nProvider must export translate()");

// NL smoke: key strings differ from EN
function valueFor(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const m = src.match(re);
  return m ? m[2] : null;
}
const smoke = [
  "home.outcome.chart.title",
  "page.today.h1",
  "page.protocols.h1",
  "protocols.yourKit",
];
// Feature names stay English in Dutch chrome. The smoke still requires a real
// translation on protocols.yourKit, and pins the English name on the others.
const englishFeatureSmoke = new Set([
  "home.outcome.chart.title",
  "page.today.h1",
  "page.protocols.h1",
]);
for (const key of smoke) {
  const e = valueFor(en, key);
  const n = valueFor(nl, key);
  if (!e || !n) fail(`smoke missing value for ${key}`);
  if (englishFeatureSmoke.has(key)) {
    if (e !== n) fail(`nl smoke: ${key} must keep the English feature name (${e})`);
    continue;
  }
  if (e === n) fail(`nl smoke: ${key} still equals EN (${e})`);
}

console.log(
  `assert-i18n-settings-5-locales PASS · keys=${enKeys.length} · parity ok · P0 smoke ok`
);
