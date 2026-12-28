/**
 * Protocols Proposal 1B (V2 Body Blueprint) static + unit assertions.
 * Runs in pure Node 22 without tsx/node_modules.
 * Run: node scripts/assert-protocols-1b-blueprint.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. i18n EN/NL parity and placeholder matching for all protocols.v2.* keys
function extractV2Keys(src) {
  const map = new Map();
  const re = /"((?:protocols\.v2)\.[^"]+)"\s*:\s*("(?:[^"\\]|\\.)*")/g;
  let m;
  while ((m = re.exec(src))) {
    map.set(m[1], JSON.parse(m[2]));
  }
  return map;
}

function placeholders(str) {
  const set = new Set();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m;
  while ((m = re.exec(str))) set.add(m[1]);
  return [...set].sort().join(",");
}

const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const enV2 = extractV2Keys(enSrc);
const nlV2 = extractV2Keys(nlSrc);

assert.ok(enV2.size >= 70, `expected >= 70 protocols.v2.* EN keys, got ${enV2.size}`);
assert.equal(enV2.size, nlV2.size, `EN/NL count mismatch: EN=${enV2.size}, NL=${nlV2.size}`);
for (const [k, enVal] of enV2) {
  assert.ok(nlV2.has(k), `missing NL key: ${k}`);
  const nlVal = nlV2.get(k);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `placeholder mismatch for ${k}: EN={${placeholders(enVal)}} NL={${placeholders(nlVal)}}`,
  );
  assert.doesNotMatch(enVal, /\u2014|\u2013/, `em/en dash in EN ${k}`);
  assert.doesNotMatch(nlVal, /\u2014|\u2013/, `em/en dash in NL ${k}`);
  assert.doesNotMatch(nlVal, /\b(u|uw)\b/, `formal Dutch u/uw in NL ${k}: ${nlVal}`);
}
for (const k of nlV2.keys()) {
  assert.ok(enV2.has(k), `extra NL key missing from EN: ${k}`);
}

// 2. Unit test protocolsBlueprint.ts via Node 22 stripTypeScriptTypes
assert.equal(
  typeof moduleApi.stripTypeScriptTypes,
  "function",
  "Node 22 module.stripTypeScriptTypes is required to evaluate protocolsBlueprint.ts",
);

const bpRaw = read("src/lib/protocolsBlueprint.ts");
const bpStubbed = bpRaw.replace(
  /import\s*\{\s*channelKey,\s*normCenter\s*\}\s*from\s*"\.\/bodygraphGeometryV2";/,
  `const normCenter = (v) => {
    const s = String(v || "").trim().toLowerCase().replace(/[\\s-]+/g, "_");
    const m = { head: "Head", ajna: "Ajna", throat: "Throat", g: "G", g_center: "G", heart: "Heart", ego: "Heart", will: "Heart", solar_plexus: "Solar_Plexus", emotional: "Solar_Plexus", sacral: "Sacral", spleen: "Spleen", splenic: "Spleen", root: "Root" };
    return m[s] ?? null;
  };
  const channelKey = (a, b) => {
    const x = Number(a); const y = Number(b);
    return x < y ? x + "-" + y : y + "-" + x;
  };`,
);
const bpJs = moduleApi.stripTypeScriptTypes(bpStubbed, { mode: "strip" });
const bpUrl = `data:text/javascript;base64,${Buffer.from(bpJs, "utf8").toString("base64")}`;
const bp = await import(bpUrl);

// Verify CENTER_PROFILE_SLUG matches CENTER_BY_SLUG in profile/page.tsx
const profileSrc = read("src/app/profile/page.tsx");
const slugBlock = profileSrc.match(/const CENTER_BY_SLUG = \{([\s\S]*?)\}/);
assert.ok(slugBlock, "CENTER_BY_SLUG missing from profile/page.tsx");
const profileSlugs = [...slugBlock[1].matchAll(/^\s*([a-z_]+)\s*:\s*"([^"]+)"/gm)].map((m) => [
  m[2],
  m[1],
]);
assert.equal(profileSlugs.length, 9, "expected 9 centers in CENTER_BY_SLUG");
for (const [center, slug] of profileSlugs) {
  assert.equal(
    bp.centerProfileHref(center),
    `/profile?center=${slug}`,
    `centerProfileHref mismatch for ${center}`,
  );
}

// Verify pickTop3FocusAreas for Ben, Maya, Manifestor, Mental Projector, Reflector
const ben = bp.pickTop3FocusAreas({
  definedCenters: ["Sacral", "Solar_Plexus", "Throat", "G", "Ajna", "Head"],
  hdType: "Generator",
  authority: "Emotional",
  locale: "en",
});
assert.deepEqual(
  ben.top3.map((x) => x.key),
  ["Root", "Sacral", "Solar_Plexus"],
  "Ben top 3 centers mismatch",
);
assert.equal(ben.additional.length, 6);
assert.equal(new Set([...ben.top3.map((x) => x.key), ...ben.additional]).size, 9);

const maya = bp.pickTop3FocusAreas({
  definedCenters: ["Spleen", "G", "Heart", "Root", "Throat"],
  hdType: "Projector",
  authority: "Splenic",
  locale: "en",
});
assert.deepEqual(
  maya.top3.map((x) => x.key),
  ["Sacral", "Solar_Plexus", "Spleen"],
  "Maya top 3 centers mismatch",
);
assert.equal(maya.additional.length, 6);
assert.equal(new Set([...maya.top3.map((x) => x.key), ...maya.additional]).size, 9);

for (const fixture of [
  {
    name: "Manifestor",
    definedCenters: ["Heart", "Throat", "Root"],
    hdType: "Manifestor",
    authority: "Ego",
  },
  {
    name: "Mental Projector",
    definedCenters: ["Head", "Ajna"],
    hdType: "Projector",
    authority: "Mental",
  },
  {
    name: "Reflector",
    definedCenters: [],
    hdType: "Reflector",
    authority: "Lunar",
  },
]) {
  const res = bp.pickTop3FocusAreas({ ...fixture, locale: "nl" });
  assert.equal(res.top3.length, 3, `${fixture.name} top3 length`);
  assert.equal(res.additional.length, 6, `${fixture.name} additional length`);
  assert.equal(
    new Set([...res.top3.map((x) => x.key), ...res.additional]).size,
    9,
    `${fixture.name} must cover all 9 unique centers`,
  );
}

// Verify resolveDialGuidance for dial levels 0, 1, 2 on Sacral & Non-Sacral
for (const level of [0, 1, 2]) {
  for (const [label, definedCenters, hdType] of [
    ["Sacral", ["Sacral", "Root"], "Generator"],
    ["Non-Sacral", ["Spleen", "Throat"], "Projector"],
  ]) {
    const enG = bp.resolveDialGuidance({ level, definedCenters, hdType, locale: "en" });
    const nlG = bp.resolveDialGuidance({ level, definedCenters, hdType, locale: "nl" });
    assert.ok(enG.center && enG.spotlightSlot && enG.message && enG.slotOrder.length === 3, `EN dial ${level} ${label}`);
    assert.ok(nlG.center && nlG.spotlightSlot && nlG.message && nlG.slotOrder.length === 3, `NL dial ${level} ${label}`);
    assert.doesNotMatch(`${enG.message} ${nlG.message}`, /\u2014|\u2013/);
  }
}

// 3. Hygiene checks across new/modified Protocols files
const css = read("src/components/protocols/protocols-blueprint.css");
const svg = read("src/components/protocols/ProtocolsBlueprintSvg.tsx");
const rhythm = read("src/components/protocols/ProtocolsRhythmTab.tsx");
const design = read("src/components/protocols/ProtocolsDesignTab.tsx");
const cupboard = read("src/components/protocols/ProtocolsCupboardTab.tsx");
const biohack = read("src/app/biohack/page.tsx");

// No "Why for my chart" on habit front in ProtocolsRhythmTab
assert.doesNotMatch(rhythm, /Why for my chart|Waarom voor mijn chart/i);

// No In flow / Off-track signals in Design tab or blueprint helper
assert.doesNotMatch(design, /In flow|Off-track|Off track|Uit balans/i);
assert.doesNotMatch(bpRaw, /In flow|Off-track|Off track|Uit balans/i);

// Zero border-left in stylesheet
assert.doesNotMatch(css, /border-left/i);

// Zero role="tablist" in new Protocols components or biohack/page.tsx
for (const [name, src] of [
  ["ProtocolsRhythmTab.tsx", rhythm],
  ["ProtocolsDesignTab.tsx", design],
  ["ProtocolsCupboardTab.tsx", cupboard],
  ["biohack/page.tsx", biohack],
]) {
  assert.doesNotMatch(src, /role="tablist"/, `role="tablist" forbidden in ${name}`);
}

// Zero em/en dashes in all new Protocols files
for (const [name, src] of [
  ["protocolsBlueprint.ts", bpRaw],
  ["protocols-blueprint.css", css],
  ["ProtocolsBlueprintSvg.tsx", svg],
  ["ProtocolsRhythmTab.tsx", rhythm],
  ["ProtocolsDesignTab.tsx", design],
  ["ProtocolsCupboardTab.tsx", cupboard],
]) {
  assert.doesNotMatch(src, /\u2014|\u2013/, `em/en dash forbidden in ${name}`);
}

// Zero invalid Tailwind CSS-variable slash-opacity modifiers in new Protocols TSX files
const invalidOpacityRe = /\b(?:bg-elevated|bg-growth-soft|bg-energy-soft|border-growth|border-energy|ring-growth)\/\d+/;
for (const [name, src] of [
  ["ProtocolsBlueprintSvg.tsx", svg],
  ["ProtocolsRhythmTab.tsx", rhythm],
  ["ProtocolsDesignTab.tsx", design],
  ["ProtocolsCupboardTab.tsx", cupboard],
]) {
  assert.doesNotMatch(src, invalidOpacityRe, `invalid CSS-var slash opacity in ${name}`);
}

// Formal Dutch check inside protocolsBlueprint.ts NL string literals & diacritic coverage
const nlCorpus = [...nlV2.values()].join("\n") + "\n" + bpRaw;
for (const diacritic of ["één", "ideeën", "Intuïtie", "cafeïne", "cafeïnestop"]) {
  assert.ok(nlCorpus.includes(diacritic), `expected Dutch diacritic "${diacritic}" in NL copy`);
}

// Check NL literals inside protocolsBlueprint.ts for formal u/uw
const nlFieldMatches = [...bpRaw.matchAll(/\bnl:\s*"((?:[^"\\]|\\.)*)"/g)];
assert.ok(nlFieldMatches.length > 0, "expected nl: literals in protocolsBlueprint.ts");
for (const m of nlFieldMatches) {
  const val = JSON.parse(`"${m[1]}"`);
  assert.doesNotMatch(val, /\b(u|uw)\b/, `formal Dutch u/uw in protocolsBlueprint.ts: ${val}`);
}

// Confirm no raw % readouts in protocols.v2.* copy
for (const [k, v] of [...enV2, ...nlV2]) {
  assert.doesNotMatch(v, /\d+%/, `unexpected percentage readout in ${k}: ${v}`);
}

console.log(`PASS assert-protocols-1b-blueprint (${enV2.size} EN/NL keys verified)`);
