/**
 * Soul pair picker, deeper "us". Source ACs for the pair card and Connect with sheet.
 * Run: npx tsx scripts/assert-soul-pair-picker.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const page = read("src/app/soul/page.tsx");
const pair = read("src/components/soul/SoulPairCard.tsx");
const sheet = read("src/components/soul/SoulConnectSheet.tsx");
const css = read("src/components/soul/soul-pair.css");
const names = read("src/lib/soulPairNames.ts");
const helper = read("src/lib/soulLastSelected.ts");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const pkg = read("package.json");

const COPY = {
  "soul.pair.you": { en: "you", nl: "jij" },
  "soul.pair.us": { en: "us", nl: "samen" },
  "soul.pair.headline": { en: "You and {name}", nl: "You en {name}" },
  "soul.pair.meet": { en: "Where your two charts meet.", nl: "Waar jullie twee charts elkaar ontmoeten." },
  "soul.pair.openChartNamed": { en: "Open {name}'s chart", nl: "Chart van {name} openen" },
  "soul.pair.switchA11y": { en: "Switch person, currently {name}", nl: "Wissel van persoon, nu {name}" },
  "soul.sheet.title": { en: "Connect with", nl: "Verbind met" },
  "soul.sheet.lead": {
    en: "Choose someone whose chart you've saved.",
    nl: "Kies iemand wiens chart je hebt opgeslagen.",
  },
  "soul.sheet.withYou": {
    en: "Each reading is you and the person you pick.",
    nl: "Elke reading is you en de persoon die je kiest.",
  },
  "soul.sheet.addHint": {
    en: "Opens a blank new person form on Chart",
    nl: "Opent een leeg formulier voor een nieuwe persoon op Chart",
  },
};

function catalogValue(src, key) {
  const start = src.indexOf(`'${key}': '`);
  if (start < 0) return null;
  let i = start + `'${key}': '`.length;
  let out = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      out += src[i + 1] ?? "";
      i += 2;
      continue;
    }
    if (ch === "'") break;
    out += ch;
    i += 1;
  }
  return out;
}

for (const [key, vals] of Object.entries(COPY)) {
  assert.equal(catalogValue(en, key), vals.en, `en ${key}`);
  assert.equal(catalogValue(nl, key), vals.nl, `nl ${key}`);
}

assert.equal(catalogValue(en, "soul.chrome.addPerson"), "Add person");
assert.equal(catalogValue(nl, "soul.chrome.addPerson"), "Persoon toevoegen");
assert.equal(catalogValue(en, "chart.people.personFallback"), "Person");
assert.equal(catalogValue(nl, "chart.people.personFallback"), "Persoon");
assert.equal(catalogValue(en, "soul.chrome.loveGuidanceOnNeutral"), "Love guidance is on because {name} is marked as Partner.");
assert.equal(catalogValue(nl, "soul.chrome.loveGuidanceOnNeutral"), "Love guidance staat aan omdat {name} als Partner is gemarkeerd.");
assert.equal(catalogValue(en, "soul.chrome.removePartner"), "Remove as Partner");
assert.equal(catalogValue(nl, "soul.chrome.removePartner"), "Verwijderen als Partner");
assert.equal(catalogValue(en, "soul.chrome.youLocked"), "You is locked to your Me chart");
assert.equal(catalogValue(nl, "soul.chrome.youLocked"), "You is vastgezet op je Me-chart");

const owned = [
  pair,
  sheet,
  css,
  names,
  page,
  ...Object.values(COPY).flatMap((v) => [v.en, v.nl]),
].join("\n");
assert.equal(owned.includes("\u2013"), false, "no en dash in pair picker sources");
assert.equal(owned.includes("\u2014"), false, "no em dash in pair picker sources");

function noFormalU(label, src) {
  assert.doesNotMatch(src, /(^|[^A-Za-zÀ-ÿ\\])[uU](?![A-Za-zÀ-ÿw])/, `${label} must not use formal u`);
  assert.doesNotMatch(src, /(^|[^A-Za-zÀ-ÿ\\])[uU]w\b/, `${label} must not use formal uw`);
}
for (const [key, vals] of Object.entries(COPY)) {
  noFormalU(`nl ${key}`, vals.nl);
}
assert.match(catalogValue(nl, "soul.sheet.lead"), /\bje\b/);
assert.match(catalogValue(nl, "soul.pair.meet"), /\bjullie\b/);

assert.ok(pair.includes('id="soul-pickers"'), "soul-pickers id kept");
assert.ok(pair.includes('data-testid="soul-pickers"'), "soul-pickers testid kept");
assert.ok(page.includes("<SoulPairCard"), "page mounts the pair card");
assert.ok(!page.includes("soul-self-select"), "old You field is gone");
assert.ok(!page.includes("<select"), "old Person dropdown is gone");

assert.ok(pair.includes('t("soul.chrome.youLocked")'), "You stays locked to Me");
assert.ok(pair.includes('className="soul-pair-orb you"'), "left circle is present");
assert.ok(!/soul-pair-orb you[\s\S]{0,80}<button/.test(pair), "left circle is not a button");
assert.ok(pair.includes('data-testid="soul-switch-person"'), "right circle opens the sheet");
assert.ok(pair.includes('t("soul.pair.switchA11y"'), "right circle accessible name");
assert.ok(pair.includes('t("soul.pair.us")'), "overlap us mark");
assert.ok(pair.includes("♡") || pair.includes("heart"), "Partner overlap heart");

assert.ok(pair.includes('data-testid="person-role-control"'));
assert.ok(pair.includes('data-testid="person-role-person"'));
assert.ok(pair.includes('data-testid="person-role-partner"'));
assert.ok(pair.includes("if (isPartnerSelected) return;"), "Person while Partner does nothing");
assert.ok(pair.includes("if (!isPartnerSelected) onMarkAsPartner();"), "Partner marks the person");
assert.ok(pair.includes('data-testid="soul-open-chart"'));
assert.ok(pair.includes("/profile?person=${selectedFriend.id}"));
assert.ok(pair.includes('data-testid="soul-remove-as-partner"'));
assert.ok(pair.includes('data-testid="soul-love-guidance-reason"'));
assert.ok(pair.includes('t("soul.chrome.loveGuidanceOnNeutral"'));

assert.ok(sheet.includes('data-testid="soul-friend-select"'), "sheet list keeps soul-friend-select");
assert.ok(sheet.includes("personOptions.map((row) =>"), "sheet order equals personOptions");
assert.ok(sheet.includes('data-testid="soul-add-person"'));
assert.ok(sheet.includes('href="/profile?new=person#people-form"'));
assert.ok(sheet.includes('t("soul.sheet.withYou")'), "sheet keeps the each-reading line");
assert.ok(page.includes('href="/profile?new=person#people-form"'), "empty state Add person stays");

assert.ok(page.includes("pickSoulOpenPerson"), "default person helper stays");
assert.ok(page.includes("writeSoulLastPersonId(user.id, next)"), "picking still writes last selected");
assert.ok(page.includes('renameChart(selectedFriend.id, selectedFriend.label || "", "partner")'));
assert.ok(page.includes('renameChart(selectedFriend.id, selectedFriend.label || "", "person")'));
assert.ok(page.includes("onMarkAsPartner"), "page wires mark handler");
assert.ok(page.includes("onRemoveAsPartner"), "page wires remove handler");
assert.ok(!helper.includes("soul-pair"), "soulLastSelected.ts stays unchanged");

assert.ok(css.includes("width: 150px"), "pill is about 150 px wide");
assert.ok(css.includes("height: 36px"), "pill looks about 36 px tall");
assert.ok(css.includes("height: 44px"), "pill halves keep a 44 px tap area");
assert.ok(css.includes("html.dark"), "dark mode tokens are scoped");
assert.ok(css.includes("var(--growth-soft)"), "dark left circle uses growth-soft");
assert.ok(css.includes("var(--energy-soft)"), "dark Partner card uses energy-soft");

assert.ok(names.includes("n/a"), "quiet type line skips n/a");
assert.ok(pkg.includes('"assert:soul-pair-picker"'), "package.json wires the new assert");

console.log("assert-soul-pair-picker: ok");
