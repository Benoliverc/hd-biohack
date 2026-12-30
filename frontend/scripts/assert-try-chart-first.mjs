/**
 * Public /try Chart Mirror V3 regression guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-try-chart-first.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. Unit test pure helpers in src/lib/tryChartCopy.ts
const tmp = mkdtempSync(join(tmpdir(), "hd-try-chart-"));
let copyMod;
try {
  const src = stripTypeScriptTypes(read("src/lib/tryChartCopy.ts"), { mode: "strip" });
  const modPath = join(tmp, "tryChartCopy.mjs");
  writeFileSync(modPath, src, "utf8");
  copyMod = await import(pathToFileURL(modPath).href);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

assert.equal(copyMod.normalizeTryType("Projector"), "projector");
assert.equal(copyMod.normalizeTryType("Generator"), "generator");
assert.equal(copyMod.normalizeTryType("Manifesting Generator"), "manifesting_generator");
assert.equal(copyMod.normalizeTryType("Manifestor"), "manifestor");
assert.equal(copyMod.normalizeTryType("Reflector"), "reflector");
assert.equal(copyMod.normalizeTryType(""), "projector");

assert.equal(copyMod.normalizeTryAuthorityKind("Emotional (Solar Plexus)"), "emotional");
assert.equal(copyMod.normalizeTryAuthorityKind("Sacral Authority"), "sacral");
assert.equal(copyMod.normalizeTryAuthorityKind("Splenic Authority"), "splenic");
assert.equal(copyMod.normalizeTryAuthorityKind("Ego / Heart"), "ego");
assert.equal(copyMod.normalizeTryAuthorityKind("Self-Projected Authority"), "self_projected");
assert.equal(copyMod.normalizeTryAuthorityKind("Mental (Environment)"), "mental");
assert.equal(copyMod.normalizeTryAuthorityKind("None (Lunar Cycle)"), "lunar");

assert.equal(copyMod.profileLineNames("4/6", "en"), "Opportunist · Role Model");
assert.equal(copyMod.profileLineNames("4/6", "nl"), "Opportunist · Rolmodel");
assert.equal(copyMod.profileLineNames("invalid", "en"), "");

const sky = copyMod.computeLiveSkyPreview(
  {
    activated_gates: [11, 56, 30],
    channels: [{ gates: [11, 56] }],
  },
  {
    activations: [{ planet: "Moon", gate: 64, line: 2 }],
    activated_gates: [41, 64, 47],
  },
);
assert.equal(sky.moonGate, 64);
assert.equal(sky.moonLine, 2);
// 30-41 (hanging bridge) + 47-64 (transit-transit) = 2 bridges; 11-56 is already natal
assert.equal(sky.bridgeCount, 2);

assert.equal(
  copyMod.crossPreviewHint({ incarnation_cross: { angle: "Right Angle" } }, "en"),
  "Right Angle Cross of …",
);
assert.equal(
  copyMod.crossPreviewHint({ incarnation_cross: { name: "Left Angle Cross of Masks" } }, "nl"),
  "Left Angle Cross of …",
);
assert.equal(copyMod.crossPreviewHint(null, "nl"), "Incarnation Cross van …");

// Verify HD_CHANNEL_PAIRS matches bodygraphGeometryV2.ts CHANNELS exactly
const geomSrc = read("src/lib/bodygraphGeometryV2.ts");
const chBlock = geomSrc.match(/export const CHANNELS:[^=]*=\s*\[([\s\S]*?)\];/);
assert.ok(chBlock, "Found CHANNELS in bodygraphGeometryV2.ts");
const geomPairs = [...chBlock[1].matchAll(/\[(\d+),\s*(\d+)\]/g)].map((m) => `${m[1]}-${m[2]}`);
const copyPairs = copyMod.HD_CHANNEL_PAIRS.map(([a, b]) => `${a}-${b}`);
assert.deepEqual(copyPairs, geomPairs, "HD_CHANNEL_PAIRS stays in lockstep with bodygraphGeometryV2.ts");

// 2. Copy hygiene on tryChartCopy.ts (positive-only, no free/gratis, no dashes, no Zonnevlecht, no formal NL u/uw)
const allCopyJson = JSON.stringify({
  types: copyMod.TRY_TYPE_COPY,
  authorities: copyMod.TRY_AUTHORITY_COPY,
  soul: copyMod.TRY_SOUL_PARTNERS,
});
assert.doesNotMatch(allCopyJson, /\b(free|gratis|kosteloos)\b/i, "No free/gratis claims in tryChartCopy.ts");
assert.doesNotMatch(
  allCopyJson,
  /bitterness|frustration|anger|disappointment|bitterheid|frustratie|boosheid|teleurstelling|early warning|vroeg signaal|zonnevlecht|high voltage|hoge spanning|clashes|exhausting|vermoeiend|\bunlocks?\b|\bfreedom\b|\bvrijheid\b/i,
  "No negative/warning copy or Zonnevlecht in tryChartCopy.ts",
);
assert.doesNotMatch(allCopyJson, /[\u2013\u2014]/, "No em/en dashes in tryChartCopy.ts");

for (const tk of ["projector", "generator", "manifesting_generator", "manifestor", "reflector"]) {
  assert.equal(copyMod.TRY_TYPE_COPY[tk].en.shine.length, 3, `${tk} EN has 3 strengths`);
  assert.equal(copyMod.TRY_TYPE_COPY[tk].nl.shine.length, 3, `${tk} NL has 3 strengths`);
  const nlStr = JSON.stringify(copyMod.TRY_TYPE_COPY[tk].nl);
  assert.doesNotMatch(nlStr, /\b(u|uw|uzelf)\b/i, `NL ${tk} uses informal je/jouw`);
}
for (const ak of ["emotional", "sacral", "splenic", "ego", "self_projected", "mental", "lunar"]) {
  assert.ok(copyMod.TRY_AUTHORITY_COPY[ak].en.explain, `${ak} EN authority copy present`);
  const nlStr = JSON.stringify(copyMod.TRY_AUTHORITY_COPY[ak].nl);
  assert.doesNotMatch(nlStr, /\b(u|uw|uzelf)\b/i, `NL ${ak} authority uses informal je/jouw`);
}
for (const pk of ["generator", "manifestor", "friend"]) {
  const nlStr = JSON.stringify(copyMod.TRY_SOUL_PARTNERS[pk].nl);
  assert.doesNotMatch(nlStr, /\b(u|uw|uzelf)\b/i, `NL ${pk} soul partner uses informal je/jouw`);
}

// 3. Strictly non-clickable BodyGraph & component checks
const figure = read("src/components/try/TryBodygraphFigure.tsx");
assert.match(figure, /pointerEvents:\s*"none"/, "TryBodygraphFigure disables pointer events");
assert.match(figure, /CURVE_BY_KEY/, "TryBodygraphFigure reuses CURVE_BY_KEY");
assert.match(figure, /SILHOUETTE_D/, "TryBodygraphFigure reuses SILHOUETTE_D");
assert.doesNotMatch(figure, /onClick|role="button"|tabIndex|data-center|cursor-pointer/i, "TryBodygraphFigure is strictly non-clickable");

const mirror = read("src/components/try/TryChartMirror.tsx");
const saveSheet = read("src/components/try/TrySaveSheet.tsx");
const tryPage = read("src/app/try/page.tsx");
const artwork = read("src/components/try/TryChartArtwork.tsx");
const tryCss = read("src/app/try/try-chart.css");

assert.match(mirror, /<TryBodygraphFigure chart=\{chart\} locale=\{locale\}/, "Mirror renders TryBodygraphFigure");
assert.match(mirror, /variableArrowsFromChart\(chart\)/, "Mirror reads real variable arrows");
assert.match(mirror, /try-soul-card/, "Mirror uses softened Soul styles");
assert.doesNotMatch(mirror, /free|gratis|kosteloos/i, "Mirror has zero free/gratis mentions");

assert.match(saveSheet, /api\.register\(/, "Save sheet calls api.register");
assert.match(saveSheet, /writeSessionToken\(session\.access_token\)/, "Save sheet persists session token before saving chart");
assert.match(saveSheet, /api\.calculateChart\(\{[\s\S]*save:\s*true/, "Save sheet persists previewed chart");
assert.match(saveSheet, /setSessionUser\(session\.user\)/, "Save sheet hydrates session user");
assert.match(saveSheet, /router\.replace\("\/soul\?add=person"\)/, "Soul intent routes to /soul?add=person");
assert.match(saveSheet, /router\.replace\("\/transits"\)/, "General intent routes to /transits");
assert.match(saveSheet, /router\.replace\("\/profile"\)/, "Fallback routes to /profile");

assert.match(tryPage, /save:\s*false/, "Entry calculation runs with save: false");
assert.match(tryPage, /api\.transitsToday\(\)\.catch\(\(\) => null\)/, "Entry fetches public live sky gracefully");
assert.match(tryPage, /prefers-reduced-motion:\s*reduce/, "Drawing reveal honors reduced motion");
assert.match(tryCss, /prefers-reduced-motion:\s*reduce/, "try-chart.css honors reduced motion");

// Avoid Tailwind slash-opacity modifiers on CSS-var tokens
for (const [name, content] of [
  ["TryBodygraphFigure.tsx", figure],
  ["TryChartArtwork.tsx", artwork],
  ["TryChartMirror.tsx", mirror],
  ["TrySaveSheet.tsx", saveSheet],
  ["try/page.tsx", tryPage],
]) {
  assert.doesNotMatch(
    content,
    /\b(?:bg-growth|border-growth|ring-growth|bg-energy|border-energy|bg-sunken|text-fg-secondary)\/\d+/,
    `${name} avoids slash-opacity modifiers on CSS-var tokens`,
  );
}

// 4. Route & /login wiring
const gate = read("src/components/AuthGate.tsx");
const shell = read("src/components/AppShell.tsx");
const header = read("src/components/Header.tsx");
const loginPage = read("src/app/login/page.tsx");

assert.match(gate, /const TRY_CHART_PATH = "\/try"/, "AuthGate declares TRY_CHART_PATH");
assert.match(gate, /isPublic = PUBLIC_PATHS\.has\(pathname\) \|\| pathname === TRY_CHART_PATH/, "AuthGate allows /try publicly");
assert.match(gate, /if \(isPublic && pathname !== TRY_CHART_PATH\) return <>\{children\}<\/>;/, "AuthGate wraps /try with displaySerif");
assert.match(shell, /pathname === "\/try"/, "AppShell treats /try as full-bleed");
assert.match(header, /pathname === "\/try"/, "Header hides on /try");
assert.match(loginPage, /href="\/try"/, "/login links to /try");
assert.match(loginPage, /login-try-chart-cta/, "/login renders story Try-First CTA");
assert.match(loginPage, /login-create-try-link/, "/login Create tab renders Try-First link");

// 5. EN / NL / ES i18n checks for new keys
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const es = read("src/lib/i18n/messages/es.ts");

function extractMap(src) {
  const m = new Map();
  const re = /^\s*["']([^"']+)["']:\s*(?:"((?:\\"|[^"])*)"|'((?:\\'|[^'])*)'),?\s*$/gm;
  let hit;
  while ((hit = re.exec(src))) m.set(hit[1], hit[2] ?? hit[3] ?? "");
  return m;
}
const enMap = extractMap(en);
const nlMap = extractMap(nl);
const esMap = extractMap(es);

const tryKeys = [...enMap.keys()].filter((k) => k.startsWith("try.") || k.startsWith("login.tryChart"));
assert.ok(tryKeys.length >= 60, `Expected >= 60 try/login.tryChart keys, got ${tryKeys.length}`);
for (const k of tryKeys) {
  assert.ok(enMap.has(k), `EN missing ${k}`);
  assert.ok(nlMap.has(k), `NL missing ${k}`);
  assert.doesNotMatch(enMap.get(k), /\b(free|gratis|kosteloos)\b/i, `EN ${k} must not promise free`);
  assert.doesNotMatch(nlMap.get(k), /\b(free|gratis|kosteloos)\b/i, `NL ${k} must not promise free`);
  assert.doesNotMatch(nlMap.get(k), /[\u2013\u2014]/, `NL ${k} has em/en dash`);
  assert.doesNotMatch(nlMap.get(k), /\b(u|uw|uzelf)\b/i, `NL ${k} has formal pronoun`);
  assert.doesNotMatch(nlMap.get(k), /zonnevlecht/i, `NL ${k} must use Solar Plexus`);
}
for (const k of ["login.tryChartCta", "login.tryChartCreateLead", "login.tryChartCreateLink"]) {
  assert.ok(esMap.has(k), `ES missing ${k}`);
  assert.doesNotMatch(esMap.get(k), /\b(free|gratis)\b/i, `ES ${k} must not promise free`);
}

// Verify total EN/NL key count parity
const keySet = (src) => new Set([...src.matchAll(/^\s*["']([^"']+)["']\s*:/gm)].map((m) => m[1]));
const enAll = keySet(en);
const nlAll = keySet(nl);
assert.equal(enAll.size, nlAll.size, `EN (${enAll.size}) and NL (${nlAll.size}) key counts match`);

console.log(`PASS assert-try-chart-first (${tryKeys.length} keys, EN/NL parity=${enAll.size})`);
