/**
 * Standalone clarity & copy-hygiene guard for all 64 Moon gate Move Type lines (EN + NL)
 * and all 64 Sky Setup gate cues (today.gateCue.1..64, EN + NL).
 * Pure Node 22 check: zero tsx or node_modules dependency.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

async function loadMoveTypeModule() {
  let src = read("src/lib/todayMoonMoveTypeCopy.ts");
  src = src.replace(
    /import\s*\{\s*normalizeHdType\s*\}\s*from\s*["']@\/lib\/eveningSignatureClose["'];?/,
    "const normalizeHdType = (s) => s;",
  );
  const js =
    typeof moduleApi.stripTypeScriptTypes === "function"
      ? moduleApi.stripTypeScriptTypes(src, { mode: "strip" })
      : src;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(js, "utf8").toString("base64")}`;
  return import(dataUrl);
}

function parseGateCues(src) {
  const map = new Map();
  const re = /"(today\.gateCue\.(\d+))"\s*:\s*("(?:[^"\\]|\\.)*")/g;
  let m;
  while ((m = re.exec(src))) {
    map.set(Number(m[2]), JSON.parse(m[3]));
  }
  return map;
}

const TYPES = [
  "Generator",
  "Manifesting Generator",
  "Projector",
  "Manifestor",
  "Reflector",
];

const EN_ORPHAN_PATTERNS = [
  /^(Sketch|Make|Share|Offer|Put|Say|Write|Tell|Bring|Hold|Give|Keep)\s+it\b/i,
  /\bput one clear thought into it\b/i,
  /\bpitch in quickly with it\b/i,
  /\bjudgment on the risk\b/i,
  /\bskip the dare\b/i,
  /\bpure dare\b/i,
  /\btake a dare\b/i,
  /\bthe risk in what is at stake\b/i,
  /\bthe flaw\b/i,
  /\bthe role\b/i,
  /\bthe jolt\b/i,
  /\bthe stake\b/i,
];

const DASH_RE = /[\u2013\u2014]/;
const NL_FORMAL_RE = /\b(u|uw)\b/i;

const moveMod = await loadMoveTypeModule();
assert.equal(typeof moveMod.moonMoveTypeLine, "function", "moonMoveTypeLine must be exported");
assert.equal(typeof moveMod.moonMoveTypeTables, "function", "moonMoveTypeTables must be exported");
assert.equal(typeof moveMod.moonMoveTypeKey, "function", "moonMoveTypeKey must be exported");
assert.equal(typeof moveMod.moonMoveTypeLabel, "function", "moonMoveTypeLabel must be exported");

const tables = moveMod.moonMoveTypeTables();
assert.ok(tables.en && tables.nl, "moonMoveTypeTables must expose en and nl");

const errors = [];

for (const locale of ["en", "nl"]) {
  const table = tables[locale];
  for (let gate = 1; gate <= 64; gate++) {
    assert.ok(table[gate], `Missing ${locale.toUpperCase()} Move Type entry for Gate ${gate}`);
    const seen = new Set();
    for (const typeName of TYPES) {
      const line = moveMod.moonMoveTypeLine(gate, locale, typeName);
      const tag = `${locale.toUpperCase()} Gate ${gate} (${typeName})`;

      if (typeof line !== "string" || line.trim().length === 0) {
        errors.push(`${tag}: empty line`);
        continue;
      }
      if (!line.endsWith(".")) {
        errors.push(`${tag}: must end with a period: ${JSON.stringify(line)}`);
      }
      if (line.length > 135) {
        errors.push(`${tag}: length ${line.length} > 135: ${JSON.stringify(line)}`);
      }
      if (DASH_RE.test(line)) {
        errors.push(`${tag}: contains em/en dash: ${JSON.stringify(line)}`);
      }
      if (seen.has(line)) {
        errors.push(`${tag}: duplicate line within gate: ${JSON.stringify(line)}`);
      }
      seen.add(line);

      if (locale === "en") {
        for (const pat of EN_ORPHAN_PATTERNS) {
          if (pat.test(line)) {
            errors.push(`${tag}: matched orphan/cryptic pattern ${pat}: ${JSON.stringify(line)}`);
          }
        }
      } else {
        if (NL_FORMAL_RE.test(line)) {
          errors.push(`${tag}: contains formal Dutch u/uw: ${JSON.stringify(line)}`);
        }
        if (/krachtproef/i.test(line)) {
          errors.push(`${tag}: contains 'krachtproef': ${JSON.stringify(line)}`);
        }
      }
    }
  }
}

// Gate 28 Projector exact approved copy
assert.equal(
  moveMod.moonMoveTypeLine(28, "en", "Projector"),
  "Only step into a tough problem if it genuinely matters to you, not to prove what you can handle.",
  "EN Gate 28 Projector Move mismatch",
);
assert.equal(
  moveMod.moonMoveTypeLine(28, "nl", "Projector"),
  "Stap alleen in een lastig probleem als het er voor jou echt toe doet, niet om te bewijzen wat je aankan.",
  "NL Gate 28 Projector Move mismatch",
);

// Sky Setup gate cues (today.gateCue.1..64)
const enCues = parseGateCues(read("src/lib/i18n/messages/todaySoul.en.ts"));
const nlCues = parseGateCues(read("src/lib/i18n/messages/todaySoul.nl.ts"));

for (let gate = 1; gate <= 64; gate++) {
  for (const [locale, map] of [
    ["en", enCues],
    ["nl", nlCues],
  ]) {
    const cue = map.get(gate);
    const tag = `${locale.toUpperCase()} today.gateCue.${gate}`;
    if (typeof cue !== "string" || cue.trim().length === 0) {
      errors.push(`${tag}: missing or empty`);
      continue;
    }
    if (cue.length > 145) {
      errors.push(`${tag}: length ${cue.length} > 145: ${JSON.stringify(cue)}`);
    }
    if (DASH_RE.test(cue)) {
      errors.push(`${tag}: contains em/en dash: ${JSON.stringify(cue)}`);
    }
    if (/^(today|today's|vandaag)\b/i.test(cue)) {
      errors.push(`${tag}: must not start with Today/Vandaag (breaks futureGateCue): ${JSON.stringify(cue)}`);
    }
    if (locale === "nl" && NL_FORMAL_RE.test(cue)) {
      errors.push(`${tag}: contains formal Dutch u/uw: ${JSON.stringify(cue)}`);
    }
  }
}

assert.equal(
  enCues.get(28),
  "It is easier today to sense which challenge is truly worth your effort and which one is just stress.",
  "EN today.gateCue.28 mismatch",
);
assert.equal(
  nlCues.get(28),
  "Je voelt vandaag makkelijker welke uitdaging echt je moeite waard is en welke vooral onrust geeft.",
  "NL today.gateCue.28 mismatch",
);

if (errors.length > 0) {
  console.error(`assert-today-move-clarity failed with ${errors.length} issue(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  "assert-today-move-clarity passed (640 Move Type lines + 128 Sky Setup cues checked, EN + NL).",
);
