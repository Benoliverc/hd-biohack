import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(frontendRoot, "..");
const readFe = (rel) => readFileSync(resolve(frontendRoot, rel), "utf8");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

function balancedBlock(src, name, opener, closer) {
  const idx = src.indexOf(name);
  assert.ok(idx >= 0, `Missing symbol ${name}`);
  const eq = src.indexOf("=", idx);
  const start = src.indexOf(opener, eq);
  assert.ok(start >= 0, `Missing ${opener} for ${name}`);
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    if (src[i] === opener) depth += 1;
    else if (src[i] === closer) {
      depth -= 1;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`Unbalanced block for ${name}`);
}

function quoted(block) {
  return [...block.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}

function extractEntries(src, prefix) {
  const out = new Map();
  const re = new RegExp(`^\\s*"(${prefix.replace(/\./g, "\\.")}[^"]+)":\\s*"((?:[^"\\\\]|\\\\.)*)"`, "gm");
  let m;
  while ((m = re.exec(src)) !== null) {
    out.set(m[1], m[2]);
  }
  return out;
}

const pySrc = readRepo("backend/app/checkin/hd_fact.py");
const tsSrc = readFe("src/lib/hdFactOfTheDay.ts");
const plainSrc = readFe("src/lib/hdFactPlain.ts");
const todayInd = readFe("src/components/TodayIndication.tsx");
const todaySoulEn = readFe("src/lib/i18n/messages/todaySoul.en.ts");
const todaySoulNl = readFe("src/lib/i18n/messages/todaySoul.nl.ts");
const enSrc = readFe("src/lib/i18n/messages/en.ts");
const nlSrc = readFe("src/lib/i18n/messages/nl.ts");

// 1. Thresholds and Python <-> TS catalog lockstep (42 core + 5 sky = 47)
assert.match(pySrc, /STAGE_1_MIN_LOGINS\s*=\s*10\b/);
assert.match(tsSrc, /STAGE_1_MIN_LOGINS\s*=\s*10\b/);
assert.match(pySrc, /STAGE_2_MIN_LOGINS\s*=\s*24\b/);
assert.match(tsSrc, /STAGE_2_MIN_LOGINS\s*=\s*24\b/);

const pyKeys = quoted(balancedBlock(pySrc, "HD_FACT_KEYS", "(", ")"));
const tsKeys = quoted(balancedBlock(tsSrc, "HD_FACT_KEYS", "[", "]"));
assert.equal(pyKeys.length, 42, `Expected 42 Python HD_FACT_KEYS, got ${pyKeys.length}`);
assert.deepEqual(tsKeys, pyKeys, "TS and Python HD_FACT_KEYS must match");

const pyFacts = quoted(balancedBlock(pySrc, "HD_FACTS_OF_THE_DAY", "(", ")"));
const tsFacts = quoted(balancedBlock(tsSrc, "HD_FACTS_OF_THE_DAY", "[", "]"));
assert.equal(pyFacts.length, 42, `Expected 42 Python HD_FACTS_OF_THE_DAY, got ${pyFacts.length}`);
assert.deepEqual(tsFacts, pyFacts, "TS and Python HD_FACTS_OF_THE_DAY must match");

const pyS1 = quoted(balancedBlock(pySrc, "STAGE_1_FACT_KEYS", "(", ")"));
const pyS2 = quoted(balancedBlock(pySrc, "STAGE_2_FACT_KEYS", "(", ")"));
const pyS3 = quoted(balancedBlock(pySrc, "STAGE_3_FACT_KEYS", "(", ")"));
const tsS1 = quoted(balancedBlock(tsSrc, "STAGE_1_FACT_KEYS", "[", "]"));
const tsS2 = quoted(balancedBlock(tsSrc, "STAGE_2_FACT_KEYS", "[", "]"));
const tsS3 = quoted(balancedBlock(tsSrc, "STAGE_3_FACT_KEYS", "[", "]"));

assert.equal(pyS1.length, 14);
assert.equal(pyS2.length, 14);
assert.equal(pyS3.length, 14);
assert.deepEqual(tsS1, pyS1);
assert.deepEqual(tsS2, pyS2);
assert.deepEqual(tsS3, pyS3);

const union = [...pyS1, ...pyS2, ...pyS3];
assert.equal(new Set(union).size, 42, "Stages must be disjoint and cover all 42 keys");
assert.deepEqual([...union].sort(), [...pyKeys].sort(), "Stages must cover exact HD_FACT_KEYS set");

const pySkyKeys = quoted(balancedBlock(pySrc, "SKY_FACT_KEYS", "{", "}")).filter((v) => v.startsWith("today.skyFact."));
const tsSkyKeys = quoted(balancedBlock(tsSrc, "SKY_FACT_KEYS", "{", "}")).filter((v) => v.startsWith("today.skyFact."));
assert.equal(pySkyKeys.length, 5);
assert.deepEqual(tsSkyKeys, pySkyKeys);

// 2. EN/NL parity and authentic Dutch rules across all 42 facts + 30 plain flips + 5 captions
const enFactEntries = extractEntries(todaySoulEn, "today.fact.");
const nlFactEntries = extractEntries(todaySoulNl, "today.fact.");
assert.equal(enFactEntries.size, 42, `Expected 42 EN today.fact.* keys, got ${enFactEntries.size}`);
assert.equal(nlFactEntries.size, 42, `Expected 42 NL today.fact.* keys, got ${nlFactEntries.size}`);

for (let i = 0; i < 42; i += 1) {
  const key = `today.fact.${i}`;
  assert.equal(enFactEntries.get(key), pyFacts[i], `EN catalog mismatch for ${key}`);
  const nlVal = nlFactEntries.get(key) || "";
  assert.ok(nlVal.trim().length > 0, `Missing NL value for ${key}`);
  assert.doesNotMatch(pyFacts[i], /[\u2013\u2014]/, `Dash in EN ${key}`);
  assert.doesNotMatch(nlVal, /[\u2013\u2014]/, `Dash in NL ${key}`);
  assert.doesNotMatch(nlVal, /\b(u|uw|uzelf)\b/i, `Formal Dutch pronoun in ${key}: ${nlVal}`);
  assert.doesNotMatch(nlVal, /zonnevlecht/i, `Zonnevlecht forbidden in ${key}: ${nlVal}`);
  assert.doesNotMatch(nlVal, /, en /, `Literal ', en ' comma in ${key}: ${nlVal}`);
}

const enNoteEntries = extractEntries(enSrc, "today.note.");
const nlNoteEntries = extractEntries(nlSrc, "today.note.");
assert.equal(enNoteEntries.size, 35, `Expected 35 EN today.note.* keys (5 captions + 30 plain flips), got ${enNoteEntries.size}`);
assert.equal(nlNoteEntries.size, 35, `Expected 35 NL today.note.* keys, got ${nlNoteEntries.size}`);

for (const [key, enVal] of enNoteEntries.entries()) {
  const nlVal = nlNoteEntries.get(key) || "";
  assert.ok(nlVal.trim().length > 0, `Missing NL value for ${key}`);
  assert.doesNotMatch(enVal, /[\u2013\u2014]/, `Dash in EN ${key}`);
  assert.doesNotMatch(nlVal, /[\u2013\u2014]/, `Dash in NL ${key}`);
  assert.doesNotMatch(nlVal, /\b(u|uw|uzelf)\b/i, `Formal Dutch pronoun in ${key}: ${nlVal}`);
  assert.doesNotMatch(nlVal, /zonnevlecht/i, `Zonnevlecht forbidden in ${key}: ${nlVal}`);
  assert.doesNotMatch(nlVal, /, en /, `Literal ', en ' comma in ${key}: ${nlVal}`);
}

// 3. All 47 keys mapped in hdFactPlain.ts
for (const key of [...pyKeys, ...pySkyKeys]) {
  assert.ok(plainSrc.includes(`"${key}"`), `hdFactPlain.ts missing mapping for ${key}`);
}

// 4. Card remains visually identical (no stage badge or kicker change)
assert.ok(todayInd.includes('t("today.lower.noteKicker")'), "Daily HD Note kicker must remain unchanged");
assert.ok(todayInd.includes('t("today.lower.noteFrontHint")'), "Daily HD Note front hint must remain unchanged");
assert.doesNotMatch(todayInd, /STAGE_1_MIN_LOGINS|stageLabel|noteStage/i, "Card must stay visually identical without stage badges");

console.log("PASS assert-daily-hd-note-curriculum (42+5 notes, 3 stages, Stage 1 >= 10 logins, EN/NL parity, visual unchanged)");
