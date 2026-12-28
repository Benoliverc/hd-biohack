/**
 * Today Move Type block for gates 1 to 64, plus the adjusted completion copy.
 * Run: npx tsx scripts/assert-today-move-type-block.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { moonMoveCopy } from "../src/lib/todayMoonMoveCopy.ts";
import {
  moonMoveTypeLine,
  moonMoveTypeLabel,
  moonMoveTypeTables,
} from "../src/lib/todayMoonMoveTypeCopy.ts";
import { messages as en } from "../src/lib/i18n/messages/en.ts";
import { messages as nl } from "../src/lib/i18n/messages/nl.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function parseCsv(text) {
  const rows = [];
  let i = 0;
  let field = "";
  let row = [];
  let inQuotes = false;
  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    if (row.length) rows.push(row);
    row = [];
  };
  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += c;
      i += 1;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (c === ",") {
      pushField();
      i += 1;
      continue;
    }
    if (c === "\n") {
      pushField();
      pushRow();
      i += 1;
      continue;
    }
    if (c === "\r") {
      i += 1;
      continue;
    }
    field += c;
    i += 1;
  }
  if (field.length || row.length) {
    pushField();
    pushRow();
  }
  return rows;
}

const csvPath = "scripts/fixtures/type-lines-1-64-polished.csv";
const csvText = read(csvPath);
assert.equal(
  createHash("sha256").update(csvText).digest("hex"),
  "696d00e994fc218c53a295406c5822c190afe6b423b141bfe771b80d74690658",
  "Type line CSV matches the locked polished file",
);

const parsed = parseCsv(csvText);
const header = parsed[0];
assert.deepEqual(header, [
  "gate",
  "locale",
  "headline",
  "generator",
  "manifesting_generator",
  "projector",
  "manifestor",
  "reflector",
]);
const records = parsed.slice(1).map((row) =>
  Object.fromEntries(header.map((key, idx) => [key, row[idx]])),
);
assert.equal(records.length, 128, "CSV has 128 Type line rows");

const TYPE_COLUMNS = [
  ["Generator", "generator"],
  ["Manifesting Generator", "manifesting_generator"],
  ["Projector", "projector"],
  ["Manifestor", "manifestor"],
  ["Reflector", "reflector"],
];

const tables = moonMoveTypeTables();
for (const rec of records) {
  const gate = Number(rec.gate);
  const locale = rec.locale;
  const move = moonMoveCopy(gate, locale);
  assert.equal(move?.headline, rec.headline, `headline stays locked for gate ${gate} ${locale}`);
  for (const [typeName, column] of TYPE_COLUMNS) {
    const got = moonMoveTypeLine(gate, locale, typeName);
    assert.equal(got, rec[column], `gate ${gate} ${locale} ${typeName} matches the CSV`);
    assert.equal(tables[locale][gate][column], rec[column], `table gate ${gate} ${locale} ${column}`);
  }
}

const GATE35 = {
  en: {
    headline: "Try one new experience, and stop before it becomes a list.",
    generator: "Go with what genuinely pulls you in when it comes up, not what you feel you should try.",
    manifesting_generator:
      "Follow what catches your interest, give a quick heads-up, and stop once you feel done.",
    projector: "Try something someone recommends, or join a friend, and leave quiet time afterward.",
    manifestor: "Start the new idea yourself, and give a quick heads-up to anyone it affects first.",
    reflector: "Enjoy how it unfolds, notice how it feels, and wait before deciding if it is a keeper.",
  },
  nl: {
    headline: "Probeer een nieuwe ervaring, en stop voordat het een lijst wordt.",
    generator:
      "Ga mee met wat je echt aantrekt wanneer het langskomt, niet met wat je vindt dat je zou moeten proberen.",
    manifesting_generator:
      "Volg wat je interesse wekt, geef even een seintje, en stop zodra je merkt dat je klaar bent.",
    projector: "Probeer iets wat iemand je aanraadt, of ga mee met een vriend, en neem daarna even rust.",
    manifestor: "Begin zelf aan het nieuwe idee, en geef eerst even een seintje aan wie het raakt.",
    reflector:
      "Geniet van hoe het zich ontvouwt, let op hoe het voelt, en wacht nog even met beslissen of je het wilt houden.",
  },
};
for (const locale of ["en", "nl"]) {
  assert.equal(moonMoveCopy(35, locale)?.headline, GATE35[locale].headline, `gate 35 ${locale} headline`);
  for (const [typeName, column] of TYPE_COLUMNS) {
    assert.equal(
      moonMoveTypeLine(35, locale, typeName),
      GATE35[locale][column],
      `gate 35 ${locale} ${typeName} stays the approved line`,
    );
  }
}

assert.equal(moonMoveTypeLine(null, "en", "Generator"), null);
assert.equal(moonMoveTypeLine(35, "en", null), null);
assert.equal(moonMoveTypeLine(35, "en", "Unknown"), null);
assert.equal(moonMoveTypeLine(0, "nl", "Reflector"), null);
assert.equal(moonMoveTypeLabel("Manifesting Generator"), "MANIFESTING GENERATOR");
assert.equal(moonMoveTypeLabel("reflector"), "REFLECTOR");

assert.equal(en["today.moveTypeAs"], "AS A {type}");
assert.equal(nl["today.moveTypeAs"], "ALS EEN {type}");
assert.equal(en["today.moveForToday"], "Your Move for today");
assert.equal(nl["today.moveForToday"], "Jouw Move voor vandaag");
assert.equal(nl["today.moveComplete"], "Goed gedaan. Genoeg voor vandaag.");
assert.equal(nl["today.moveNoteAdd"], "+ Notitie");
assert.equal(nl["today.moveNoteAfter"], "Notitie");
assert.equal(nl["today.reflection.stretched"], "Miste iets");
assert.equal(nl["today.reflection.prompt"], "Hoe voelde dat?");
assert.equal(nl["today.reflection.aligned"], "Voelde goed");
assert.equal(en["today.moveNoteAfter"], "Add note");
assert.equal(en["today.reflection.stretched"], "Missed a bit");
assert.equal(en["today.moveComplete"], "Nice work. That's enough for today.");

const todayInd = read("src/components/TodayIndication.tsx");
const supportIdx = todayInd.indexOf('data-testid="main-action-weather-meaning"');
const typeIdx = todayInd.indexOf('data-testid="today-move-type-block"');
const bridgeIdx = todayInd.indexOf('data-testid="today-sky-bridge-highlights"');
assert.ok(supportIdx > 0 && typeIdx > supportIdx, "Type block sits after the supporting line");
assert.ok(bridgeIdx > typeIdx, "Type block sits before the bridge chip");
assert.match(todayInd, /moonMoveTypeLine\(moonGate, locale, natalType\)/);
assert.match(todayInd, /today\.moveTypeAs/);
assert.match(todayInd, /today\.moveForToday/);
assert.doesNotMatch(todayInd, /DONE FOR TODAY|KLAAR VOOR VANDAAG/);
assert.match(todayInd, /moveDone \? "opacity-\[0\.85\]"/);
assert.match(todayInd, /today-move-type-block/);
assert.match(todayInd, /rounded-xl border border-border bg-canvas px-3 py-2\.5/);
assert.doesNotMatch(todayInd, /border-l-2/);
assert.match(todayInd, /today\.moveNoteAfter/);
assert.match(todayInd, /text-\[13px\] leading-relaxed text-fg-secondary/);
assert.doesNotMatch(
  todayInd.slice(
    todayInd.indexOf('data-testid="today-move-reflection-echo"'),
    todayInd.indexOf('data-testid="today-move-reflection-echo"') + 220,
  ),
  /border-l-2/,
);
assert.match(todayInd, /h-\[29px\]/);
assert.match(todayInd, /min-h-11/);
assert.match(todayInd, /pendingMoveRevealRef/);
assert.match(todayInd, /700/);

const css = read("src/app/globals.css");
assert.match(css, /rgba\(220, 229, 222, 0\.07\)/);
assert.match(css, /rgba\(220, 229, 222, 0\.14\)/);
assert.match(css, /rgba\(220, 229, 222, 0\.18\)/);
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(css, /today-move-check-spring/);
assert.match(css, /today-move-closure-fade/);

const added = read("scripts/assert-today-move-type-block.mjs");
assert.equal(added.includes("\u2014"), false, "new comments must not contain em dash");
assert.equal(added.includes("\u2013"), false, "new comments must not contain en dash");

console.log("assert-today-move-type-block: ok");
