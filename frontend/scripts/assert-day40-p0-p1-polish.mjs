/**
 * Comprehensive pure-Node unit + static assertions for Day 40 P0 + P1 polish batch.
 * Run: node scripts/assert-day40-p0-p1-polish.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

async function loadStrippedModule(code) {
  const js = moduleApi.stripTypeScriptTypes(code, { mode: "strip" });
  return import(`data:text/javascript;base64,${Buffer.from(js, "utf8").toString("base64")}`);
}

const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const enSoulSrc = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoulSrc = read("src/lib/i18n/messages/todaySoul.nl.ts");
const soulEdSrc = read("src/lib/soulEditorialCopy.ts");
const soulPairCopySrc = read("src/lib/soulPairCardCopy.ts");
const soulHeroSrc = read("src/components/soul/SoulHeroCard.tsx");
const friendSigSrc = read("src/components/soul/friendSignatureCopy.ts");
const playbookSrc = read("src/components/soul/SoulPlaybookPanel.tsx");
const soulPageSrc = read("src/app/soul/page.tsx");
const helpersRaw = read("src/lib/todayV2Helpers.ts");
const highlightRaw = read("src/lib/todaySoulHighlight.ts");

function parseQuotedMap(src) {
  const map = new Map();
  const re = /^\s*["']([^"']+)["']:\s*(["'])((?:\\.|(?!\2).)*)\2/gm;
  let m;
  while ((m = re.exec(src))) {
    map.set(m[1], m[3].replace(/\\'/g, "'").replace(/\\"/g, '"'));
  }
  return map;
}

const enMap = parseQuotedMap(enSrc);
const nlMap = parseQuotedMap(nlSrc);
const enSoulMap = parseQuotedMap(enSoulSrc);
const nlSoulMap = parseQuotedMap(nlSoulSrc);

// --- P0-1: Soul pronoun-rewrite verb agreement across EVERY English string in soulEditorialCopy.ts ---
const stubbedSoulEd = soulEdSrc
  .replace(/import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.nl";/, `const NL_SOUL_CHANNEL_NAMES = {};`)
  .replace(/import\s*\{[^}]*\}\s*from\s*"@\/lib\/bodygraphGeometryV2";/, `const CHANNEL_NAMES = {};`);
const soulEdMod = await loadStrippedModule(stubbedSoulEd);

// Direct sanity checks for reported & sibling bugs
assert.equal(
  soulEdMod.personalizeEnglishTypes(
    "Decisive announcements need space so the Reflector never feels cornered.",
    "Jules",
    "Reflector",
    "Manifestor",
  ),
  "Decisive announcements need space so you never feel cornered.",
);
assert.equal(
  soulEdMod.personalizeEnglishTypes(
    "The Generator seeks steady output. The Generator finds flow when responding.",
    "Sam",
    "Generator",
    "Projector",
  ),
  "You seek steady output. You find flow when responding.",
);
assert.equal(
  soulEdMod.personalizeEnglishTypes(
    "Give space so the Projector knows when to share.",
    "Alex",
    "Projector",
    "Generator",
  ),
  "Give space so you know when to share.",
);

// Sweep every English string literal inside soulEditorialCopy.ts across all 5 Types as "you"
const HD_TYPES = ["Manifesting Generator", "Manifestor", "Projector", "Generator", "Reflector"];
const enLiteralRe = /\ben:\s*"((?:[^"\\]|\\.)*)"/g;
const enStrings = [];
let lm;
while ((lm = enLiteralRe.exec(soulEdSrc))) {
  enStrings.push(lm[1].replace(/\\"/g, '"'));
}
assert.ok(enStrings.length > 50, `expected >50 EN literals in soulEditorialCopy.ts, got ${enStrings.length}`);

// Known third-person verbs ending in s that must never follow "you" / "You" (with or without adverb)
const BAD_YOU_VERB =
  /\b[Yy]ou\s+(?:(?:often|usually|quickly|easily|quietly|already|still|sometimes|never|always|rarely|seldom|naturally|really|genuinely|barely)\s+)?(is|has|gets|needs|wants|feels|moves|starts|sees|waits|processes|pushes|pulls|speaks|talks|answers|turns|switches|keeps|tends|works|likes|stays|runs|leaps|offers|carries|holds|follows|gives|asks|sets|brings|leaves|changes|decides|prefers|checks|goes|trusts|takes|slows|speeds|cools|steps|pauses|reads|drops|names|picks|tells|samples|loves|lands|resets|absorbs|tracks|builds|guides|shuts|seeks|finds|knows)\b/;

for (const text of enStrings) {
  for (const youType of HD_TYPES) {
    const theyType = youType === "Reflector" ? "Manifestor" : "Reflector";
    const out = soulEdMod.personalizeEnglishTypes(text, "Ren", youType, theyType);
    assert.doesNotMatch(out, BAD_YOU_VERB, `verb agreement bug for ${youType}: "${out}" (from "${text}")`);
  }
}

// --- P0-2 & P0-3: shortBridgeDuration & shortBridgeSummary (real formatBridgeDate) ---
const stubbedHelpers = helpersRaw
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/bridgedChannels";/,
    `
    const parseIsoDate = (iso) => {
      if (!iso || !/^\\d{4}-\\d{2}-\\d{2}$/.test(iso)) return null;
      const [y, m, d] = iso.split("-").map(Number);
      return new Date(y, m - 1, d);
    };
    const formatBridgeDate = (iso, locale, withYear) => {
      const d = parseIsoDate(iso);
      if (!d) return iso;
      return new Intl.DateTimeFormat(locale === "nl" ? "nl-NL" : "en-GB", {
        day: "numeric",
        month: "short",
        ...(withYear ? { year: "numeric" } : {}),
      }).format(d).replace(/\\.$/, "").replace(/\\.\\s+/g, " ");
    };
    const bridgeMeaningText = (ch, t) => {
      const key = "page.today.bridgeMeaning." + (ch.gates || []).join("-");
      return t(key);
    };
    `,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/todayCopy";/,
    `const isMessageKey = () => false; const localizeTomorrow = () => "";`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/upcomingSky";/,
    `const significantChanges = () => [];`,
  );

const helpersMod = await loadStrippedModule(stubbedHelpers);

function makeT(maps) {
  return (key, vars) => {
    let out = key;
    for (const m of maps) {
      if (m.has(key)) {
        out = m.get(key);
        break;
      }
    }
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replaceAll(`{${k}}`, String(v));
      }
    }
    return out;
  };
}

const tEn = makeT([enMap, enSoulMap]);
const tNl = makeT([nlMap, nlSoulMap]);

// P0-2 multi-year date display
assert.equal(
  helpersMod.shortBridgeDuration({ window_start: "2026-12-26", window_end: "2026-12-31" }, "2026-12-28", "en", tEn),
  "until 31 Dec",
);
assert.equal(
  helpersMod.shortBridgeDuration({ window_start: "2026-12-28", window_end: "2027-01-03" }, "2026-12-28", "en", tEn),
  "until 3 Jan",
);
assert.equal(
  helpersMod.shortBridgeDuration({ window_start: "2025-12-06", window_end: "2029-01-11" }, "2026-12-28", "en", tEn),
  "until 11 Jan 2029",
);
assert.match(
  helpersMod.shortBridgeDuration({ window_start: "2025-12-06", window_end: "2029-01-11" }, "2026-12-28", "nl", tNl),
  /^t\/m 11 jan\.? 2029$/i,
);

// P0-3 sweep all 36 EN + 36 NL bridgeMeaning entries
const bridgeKeys = [...enSoulMap.keys()]
  .filter((k) => k.startsWith("page.today.bridgeMeaning.") && /^\d+-\d+$/.test(k.slice("page.today.bridgeMeaning.".length)))
  .map((k) => k.slice("page.today.bridgeMeaning.".length));
assert.equal(bridgeKeys.length, 36, `expected 36 bridge meanings, got ${bridgeKeys.length}`);

assert.equal(
  helpersMod.shortBridgeSummary({ gates: [1, 8], name: "Inspiration" }, tEn),
  "Feel a stronger creative voice, and want to offer what only you see",
);
assert.equal(
  helpersMod.shortBridgeSummary({ gates: [29, 46], name: "Discovery" }, tEn),
  "Feel a stronger yes to an experience, and learn by living it",
);
assert.equal(
  helpersMod.shortBridgeSummary({ gates: [9, 52], name: "Concentration" }, tEn),
  "Sit with pressure and stay focused until the work is done",
);

for (const key of bridgeKeys) {
  const gates = key.split("-").map(Number);
  const enSum = helpersMod.shortBridgeSummary({ gates, name: key }, tEn);
  const nlSum = helpersMod.shortBridgeSummary({ gates, name: key }, tNl);
  assert.ok(enSum.length > 0, `empty EN summary for ${key}`);
  assert.ok(nlSum.length > 0, `empty NL summary for ${key}`);
  assert.doesNotMatch(
    enSum,
    /^A stronger\b.*, and (?:want|learn|notice|tell|speak|push|act)\b/i,
    `dangling EN compound clause on ${key}: ${enSum}`,
  );
  assert.doesNotMatch(enSum, /[\u2013\u2014]/, `EN dash in ${key}`);
  assert.doesNotMatch(nlSum, /[\u2013\u2014]/, `NL dash in ${key}`);
}

// --- P1-1: Non-romantic Person-mode magnetic_alchemy copy ---
for (const key of ["soul.sig.person.magnetic_alchemy.title", "soul.sig.person.magnetic_alchemy.chip"]) {
  const enVal = enMap.get(key);
  const nlVal = nlMap.get(key);
  assert.ok(enVal && enVal.trim(), `EN missing ${key}`);
  assert.ok(nlVal && nlVal.trim(), `NL missing ${key}`);
  assert.doesNotMatch(enVal, /pull|chemistry|romantic|intimac/i, `EN ${key} must be non-romantic`);
  assert.doesNotMatch(nlVal, /aantrekking|chemie|romant|intimiteit/i, `NL ${key} must be non-romantic`);
  assert.doesNotMatch(enVal, /[\u2013\u2014]/);
  assert.doesNotMatch(nlVal, /[\u2013\u2014]/);
}
assert.match(soulPairCopySrc, /mode === "person" && signatureId === "magnetic_alchemy"/);
assert.match(soulPairCopySrc, /"soul\.sig\.person\.magnetic_alchemy\.title"/);
assert.match(soulHeroSrc, /soul\.sig\.person\.magnetic_alchemy\.chip/);
assert.match(friendSigSrc, /"soul\.sig\.person\.magnetic_alchemy\.title"/);
assert.match(friendSigSrc, /"soul\.sig\.person\.magnetic_alchemy\.chip"/);
assert.match(playbookSrc, /isPartner = false/);
assert.match(soulPageSrc, /isPartner=\{isPartner\}/);

const ledePart = { key: "soul.read.lede.magnetic_alchemy.life", args: {} };
assert.doesNotMatch(
  soulEdMod.resolvePlaybookLede("en", ledePart, "fallback", false),
  /chemistry/i,
  "Person Playbook lede avoids romantic chemistry phrasing",
);
assert.match(
  soulEdMod.resolvePlaybookLede("en", ledePart, "fallback", true),
  /chemistry/i,
  "Partner Playbook lede keeps chemistry phrasing",
);
assert.doesNotMatch(
  soulEdMod.resolvePlaybookLede("nl", ledePart, "fallback", false),
  /chemie/i,
  "NL Person Playbook lede avoids chemie phrasing",
);

// --- P1-2: Partner priority & daily theme rotation ---
const stubbedHighlight = highlightRaw
  .replace(/import\s*\{[^}]*\}\s*from\s*"@\/lib\/bodygraphGeometryV2";/, `const CHANNEL_NAMES = { "1-8": "Inspiration", "5-15": "Rhythm", "10-20": "Awakening" };`)
  .replace(/import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.nl";/, `const NL_SOUL_CHANNEL_NAMES = {};`)
  .replace(/import\s*\{[^}]*\}\s*from\s*"@\/lib\/soulPairNames";/, `const partnerFirstNameFromLabel = (l) => l;`)
  .replace(/import\s*\{[^}]*\}\s*from\s*"@\/lib\/todaySoulHighlightCopy";/, `const CHANNEL_HIGHLIGHT_COPY = {}; const HIGHLIGHT_UI = { en: { personFallback: "Person" }, nl: { personFallback: "Persoon" } }; const interpolateHighlight = (s) => s;`);

const highlightMod = await loadStrippedModule(stubbedHighlight);

const mixedPeople = [
  { id: 1, label: "Priya", slot_kind: "friend", role: "person" },
  { id: 5, label: "Ren", slot_kind: "friend", role: "partner" },
  { id: 2, label: "Sam", slot_kind: "friend", role: "person" },
];
assert.equal(highlightMod.pickRotatedPerson(mixedPeople, "2026-12-28")?.id, 5);
assert.equal(highlightMod.pickRotatedPerson(mixedPeople, "2026-12-30")?.id, 5);

const onlyFriends = [
  { id: 1, label: "Priya", slot_kind: "friend", role: "person" },
  { id: 2, label: "Sam", slot_kind: "friend", role: "person" },
];
assert.ok(highlightMod.pickRotatedPerson(onlyFriends, "2026-12-28"));

const pairThemes = [
  { key: "1-8", gates: [1, 8], kind: "electromagnetic", nameEn: "Inspiration" },
  { key: "5-15", gates: [5, 15], kind: "companionship", nameEn: "Rhythm" },
  { key: "10-20", gates: [10, 20], kind: "split", nameEn: "Awakening" },
];
const tDay1 = highlightMod.pickRotatedTheme(pairThemes, "2026-12-28")?.key;
const tDay1Reload = highlightMod.pickRotatedTheme(pairThemes, "2026-12-28")?.key;
const tDay2 = highlightMod.pickRotatedTheme(pairThemes, "2026-12-29")?.key;
assert.equal(tDay1, tDay1Reload, "same-day theme stays stable");
assert.notEqual(tDay1, tDay2, "next-day theme rotates");

// --- P1-3 & P1-4: Settings name copy & Mark as Partner casing ---
assert.equal(enMap.get("settings.nameHelp"), "Optional. Used for your personal greeting in Baseline.");
assert.equal(nlMap.get("settings.nameHelp"), "Optioneel. Wordt gebruikt voor je persoonlijke begroeting in Baseline.");
assert.equal(enMap.get("settings.savedName"), "Saved · Baseline will greet you as {name}");
assert.equal(nlMap.get("settings.savedName"), "Opgeslagen · Baseline begroet je als {name}");
assert.equal(enMap.get("settings.savedNameCleared"), "Saved · Personal greeting cleared");
assert.equal(nlMap.get("settings.savedNameCleared"), "Opgeslagen · Persoonlijke begroeting gewist");
assert.equal(enMap.get("soul.nav.markPartner"), "Mark as Partner");
assert.equal(nlMap.get("soul.nav.markPartner"), "Markeer als Partner");

for (const key of ["settings.nameHelp", "settings.savedName", "settings.savedNameCleared", "soul.nav.markPartner"]) {
  assert.doesNotMatch(nlMap.get(key) || "", /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/, `NL formal pronoun in ${key}`);
}

console.log(`PASS assert-day40-p0-p1-polish (${enStrings.length} Soul literals, ${bridgeKeys.length} bridge meanings, P0-1..P1-4 verified)`);
