/**
 * Soul Energy Compass: unit tests for composite mechanics, coordinate normalization,
 * bounds, anti-collision repulsion, initials disambiguation, EN/NL i18n, and source checks.
 * Run: npx tsx scripts/assert-soul-energy-compass.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildCompassInitials,
  buildCompassNodes,
  computeCompassCoordinates,
  extractChartMechanics,
  quadrantForCoordinates,
  resolveCompassCollisions,
} from "../src/lib/soulEnergyCompass.ts";
import { messages as en } from "../src/lib/i18n/messages/en.ts";
import { messages as nl } from "../src/lib/i18n/messages/nl.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function makeRow({
  id,
  label,
  role = "person",
  type = "Generator",
  profile = "4/6",
  authority = "Sacral",
  gates = [],
  definedCenters = [],
}) {
  return {
    id,
    label,
    slot_kind: role === "self" ? "self" : "friend",
    role,
    birth_city: "Amsterdam, NL",
    type,
    profile,
    authority,
    strategy: "Wait to Respond",
    chart: {
      activated_gates: gates,
      defined_centers: definedCenters,
      type,
      profile,
      authority,
    },
  };
}

// --- 1. Synthetic base self chart (Projector: Ajna, G, Spleen; open Sacral/Solar Plexus/Heart/Root) ---
// Channels: 17-62 (Ajna-Throat? wait: 18-58 Root-Spleen, 10-57 G-Spleen, 4-63 Head-Ajna).
// Let's keep Sacral, Solar Plexus, Heart, Root OPEN on self:
// Self holds full channels 4-63 (Head-Ajna) and 10-57 (G-Spleen), plus hanging gates 20 (Throat), 59 (Sacral), 37 (Solar Plexus).
const selfRow = makeRow({
  id: 1,
  label: "Me",
  role: "self",
  type: "Projector",
  profile: "6/2",
  authority: "Splenic",
  gates: [4, 63, 10, 57, 20, 59, 37],
  definedCenters: ["Head", "Ajna", "G", "Spleen"],
});

// Quadrant 1: Magnetic Allies (High Flow + High Electric)
// Companionship 10-57 + 4-63, Electromagnetic 20-34 (Charisma) + 6-59 (Intimacy) + 37-40 (Community) -> activates open Sacral, Solar Plexus, Heart!
const allyRow = makeRow({
  id: 2,
  label: "Maya",
  role: "partner",
  type: "Manifesting Generator",
  profile: "3/5",
  authority: "Splenic",
  gates: [4, 63, 10, 57, 34, 6, 40],
  definedCenters: ["Head", "Ajna", "G", "Spleen", "Sacral"],
});

// Quadrant 2: Safe Harbors (High Flow + Grounding)
// Companionship 10-57 + 4-63, shared G & Spleen, zero EM channels, zero open motors lit.
const harborRow = makeRow({
  id: 3,
  label: "Nadia",
  type: "Projector",
  profile: "2/4",
  authority: "Splenic",
  gates: [4, 63, 10, 57],
  definedCenters: ["Head", "Ajna", "G", "Spleen"],
});

// Quadrant 3: Wildcards (Edge + Electric)
// Multiple compromise channels (friend holds full 20-34? no: self has 20, so 20-34 is compromise if friend has both 20 & 34; self has 59, friend has 6 & 59 -> compromise; self has 37, friend has 37 & 40 -> compromise!)
// PLUS Electromagnetic: let self also have 12? Actually friend defines Sacral, Solar Plexus, Heart, Root (4 open motors lit!) + 3 compromises -> strong Edge + strong Electric!
const selfWithExtraHang = makeRow({
  id: 1,
  label: "Me",
  role: "self",
  type: "Projector",
  profile: "6/2",
  authority: "Splenic",
  gates: [4, 63, 10, 57, 20, 59, 37, 12],
  definedCenters: ["Head", "Ajna", "G", "Spleen"],
});
const wildcardRow = makeRow({
  id: 4,
  label: "Kiran",
  type: "Manifestor",
  profile: "5/1",
  authority: "Emotional",
  // Compromises: 20-34 (friend full, self has 20), 6-59 (friend full, self has 59), 37-40 (friend full, self has 37).
  // EM: 12-22 (self has 12, friend has 22).
  // Dominance: 3-60 (friend full, self 0).
  gates: [20, 34, 6, 59, 37, 40, 22, 3, 60],
  definedCenters: ["Throat", "Sacral", "Solar_Plexus", "Heart", "Root"],
});

// Quadrant 4: Mirrors (Edge + Grounding)
// Compromises on non-motor channels (17-62, 11-56? self has 4-63 & 10-57: if friend holds 4 only -> compromise; 10 only -> compromise; plus friend holds full 17-62 & 11-56 dominance, no EM, no open motors!)
const mirrorRow = makeRow({
  id: 5,
  label: "Soren",
  type: "Projector",
  profile: "1/3",
  authority: "Mental",
  gates: [4, 10, 17, 62, 11, 56, 23, 43],
  definedCenters: ["Ajna", "Throat"],
});

// --- 2. Determinism & strict bounds ---
const allyA = computeCompassCoordinates(selfRow, allyRow);
const allyB = computeCompassCoordinates(selfRow, allyRow);
assert.deepEqual(allyA, allyB, "computeCompassCoordinates is deterministic");

for (const [label, res] of [
  ["ally", computeCompassCoordinates(selfWithExtraHang, allyRow)],
  ["harbor", computeCompassCoordinates(selfWithExtraHang, harborRow)],
  ["wildcard", computeCompassCoordinates(selfWithExtraHang, wildcardRow)],
  ["mirror", computeCompassCoordinates(selfWithExtraHang, mirrorRow)],
]) {
  assert.ok(Number.isFinite(res.x) && res.x > -1 && res.x < 1, `${label} x in (-1, 1)`);
  assert.ok(Number.isFinite(res.y) && res.y > -1 && res.y < 1, `${label} y in (-1, 1)`);
}

// --- 3. All 4 quadrants verified with authentic HD mechanics ---
const cAlly = computeCompassCoordinates(selfWithExtraHang, allyRow);
const cHarbor = computeCompassCoordinates(selfWithExtraHang, harborRow);
const cWildcard = computeCompassCoordinates(selfWithExtraHang, wildcardRow);
const cMirror = computeCompassCoordinates(selfWithExtraHang, mirrorRow);

assert.equal(cAlly.quadrant, "magnetic_allies", `expected magnetic_allies, got ${cAlly.quadrant} (${cAlly.x}, ${cAlly.y})`);
assert.equal(cHarbor.quadrant, "safe_harbors", `expected safe_harbors, got ${cHarbor.quadrant} (${cHarbor.x}, ${cHarbor.y})`);
assert.equal(cWildcard.quadrant, "wildcards", `expected wildcards, got ${cWildcard.quadrant} (${cWildcard.x}, ${cWildcard.y})`);
assert.equal(cMirror.quadrant, "mirrors", `expected mirrors, got ${cMirror.quadrant} (${cMirror.x}, ${cMirror.y})`);

// --- 4. Directional sensitivity checks ---
assert.ok(cHarbor.x > cMirror.x, "Companionship + shared centers shifts X right toward Flow");
assert.ok(cWildcard.x < cAlly.x, "Compromises + dominance asymmetry shifts X left toward Edge");
assert.ok(cAlly.y > cHarbor.y, "Electromagnetic channels + open motors shifts Y up toward Electric");
assert.ok(cHarbor.y < 0, "Shared Spleen/G with zero EM settles in Grounding (Y < 0)");

// --- 5. Quadrant helper boundaries ---
assert.equal(quadrantForCoordinates(0.2, 0.3), "magnetic_allies");
assert.equal(quadrantForCoordinates(0.2, -0.3), "safe_harbors");
assert.equal(quadrantForCoordinates(-0.2, 0.3), "wildcards");
assert.equal(quadrantForCoordinates(-0.2, -0.3), "mirrors");

// --- 6. Fallback gate extraction when activated_gates is absent ---
const fallbackMech = extractChartMechanics({
  type: "Generator",
  authority: "Sacral",
  chart: {
    personality: [{ planet: "Sun", gate: 20 }],
    design: [{ planet: "Sun", gate: 34 }],
    defined_centers: ["Solar Plexus"],
  },
});
assert.ok(fallbackMech.gates.has(20) && fallbackMech.gates.has(34), "Extracts gates from personality/design fallback");
assert.ok(fallbackMech.definedCenters.has("Throat") && fallbackMech.definedCenters.has("Sacral"), "Derives defined centers from 20-34");
assert.ok(fallbackMech.definedCenters.has("Solar_Plexus"), "Normalizes Solar Plexus alias");

// --- 7. Origin clearance & anti-collision for 16 clustered people ---
const sixteenClustered = Array.from({ length: 16 }, (_, idx) => ({
  id: 200 + idx,
  x: 0,
  y: 0,
}));
const placed16 = resolveCompassCollisions(sixteenClustered);
assert.equal(placed16.length, 16, "All 16 nodes returned");
for (const p of placed16) {
  const r = Math.hypot(p.displayX, p.displayY);
  assert.ok(r >= 0.20, `Node ${p.id} clears center baseline reticle (r=${r.toFixed(3)})`);
  assert.ok(r <= 0.88, `Node ${p.id} stays inside outer compass ring (r=${r.toFixed(3)})`);
}
for (let i = 0; i < placed16.length; i += 1) {
  for (let j = i + 1; j < placed16.length; j += 1) {
    const d = Math.hypot(
      placed16[i].displayX - placed16[j].displayX,
      placed16[i].displayY - placed16[j].displayY,
    );
    assert.ok(d >= 0.14, `Dense nodes ${placed16[i].id} and ${placed16[j].id} remain distinct (d=${d.toFixed(3)})`);
  }
}

// --- 8. Initials disambiguation ---
const initials = buildCompassInitials([
  { id: 1, name: "Nicole" },
  { id: 2, name: "Alex" },
  { id: 3, name: "Albert" },
  { id: 4, name: "Rez" },
]);
assert.equal(initials.get(1), "N", "Unique initial stays single letter");
assert.equal(initials.get(4), "R", "Unique initial stays single letter");
assert.notEqual(initials.get(2), initials.get(3), "Colliding first initials disambiguate cleanly");

// --- 9. Full buildCompassNodes pipeline ---
const nodes = buildCompassNodes({
  meRow: selfWithExtraHang,
  personOptions: [allyRow, harborRow, wildcardRow, mirrorRow],
  personFallback: "Person",
});
assert.equal(nodes.length, 4);
assert.equal(nodes.find((n) => n.id === 2)?.isPartner, true, "Partner flag preserved");
assert.ok(nodes.find((n) => n.id === 2)?.highlightChannels.length > 0, "Highlight channels populated");

// --- 10. i18n EN & NL completeness and informal Dutch check ---
const REQUIRED_KEYS = [
  "soul.view.connections",
  "soul.view.compass",
  "soul.view.toggleAria",
  "soul.compass.title",
  "soul.compass.origin",
  "soul.compass.axis.edge",
  "soul.compass.axis.flow",
  "soul.compass.axis.grounding",
  "soul.compass.axis.electric",
  "soul.compass.quadrant.magnetic_allies",
  "soul.compass.quadrant.magnetic_allies.tag",
  "soul.compass.quadrant.safe_harbors",
  "soul.compass.quadrant.safe_harbors.tag",
  "soul.compass.quadrant.wildcards",
  "soul.compass.quadrant.wildcards.tag",
  "soul.compass.quadrant.mirrors",
  "soul.compass.quadrant.mirrors.tag",
  "soul.compass.filter.all",
  "soul.compass.filter.aria",
  "soul.compass.countPeople",
  "soul.compass.fewHint",
  "soul.compass.emptyTitle",
  "soul.compass.emptyBody",
  "soul.compass.tapPrompt",
  "soul.compass.takeaway.magnetic_allies",
  "soul.compass.takeaway.safe_harbors",
  "soul.compass.takeaway.wildcards",
  "soul.compass.takeaway.mirrors",
  "soul.compass.highlightsTitle",
  "soul.compass.highlight.em",
  "soul.compass.highlight.comp",
  "soul.compass.highlight.compromise",
  "soul.compass.highlight.dominance",
  "soul.compass.highlight.sharedCenters",
  "soul.compass.highlight.openMotors",
  "soul.compass.highlight.calmField",
  "soul.compass.role.electromagnetic",
  "soul.compass.role.companionship",
  "soul.compass.role.compromise",
  "soul.compass.role.dominance",
  "soul.compass.openReading",
  "soul.compass.closeSheet",
  "soul.compass.nodeAria",
];

for (const key of REQUIRED_KEYS) {
  assert.ok(typeof en[key] === "string" && en[key].length > 0, `en missing ${key}`);
  assert.ok(typeof nl[key] === "string" && nl[key].length > 0, `nl missing ${key}`);
  assert.doesNotMatch(en[key], /[\u2013\u2014]/, `en ${key} has no en/em dash`);
  assert.doesNotMatch(nl[key], /[\u2013\u2014]/, `nl ${key} has no en/em dash`);
  assert.doesNotMatch(nl[key], /(^|[^A-Za-zÀ-ÿ])[uU](?![A-Za-zÀ-ÿw])/, `nl ${key} avoids formal u`);
  assert.doesNotMatch(nl[key], /(^|[^A-Za-zÀ-ÿ])[uU]w\b/, `nl ${key} avoids formal uw`);
}

// --- 11. Source checks: touch targets, no em/en dashes, no CSS-var /opacity modifiers ---
const compassTs = read("src/lib/soulEnergyCompass.ts");
const compassTsx = read("src/components/soul/EnergyCompass.tsx");
const sheetTsx = read("src/components/soul/EnergyCompassSheet.tsx");
const compassCss = read("src/components/soul/energy-compass.css");
const soulPage = read("src/app/soul/page.tsx");
const pkg = read("package.json");

for (const [name, src] of [
  ["soulEnergyCompass.ts", compassTs],
  ["EnergyCompass.tsx", compassTsx],
  ["EnergyCompassSheet.tsx", sheetTsx],
  ["energy-compass.css", compassCss],
  ["soul/page.tsx", soulPage],
]) {
  assert.doesNotMatch(src, /[\u2013\u2014]/, `${name} contains no en/em dashes`);
}

for (const badToken of ["bg-growth/", "border-growth/", "bg-energy/", "border-energy/", "bg-sunken/", "ring-growth/"]) {
  assert.ok(!compassTsx.includes(badToken), `EnergyCompass.tsx avoids CSS-var opacity modifier ${badToken}`);
  assert.ok(!sheetTsx.includes(badToken), `EnergyCompassSheet.tsx avoids CSS-var opacity modifier ${badToken}`);
}

assert.ok(compassCss.includes("min-width: 44px") && compassCss.includes("min-height: 44px"), "Compass nodes keep >= 44px touch targets");
assert.ok(compassCss.includes("prefers-reduced-motion"), "Compass animations respect reduced motion");
assert.ok(soulPage.includes('data-testid="soul-view-toggle"'), "Soul mounts Connections | Compass toggle");
assert.ok(soulPage.includes("<EnergyCompass"), "Soul mounts EnergyCompass");
assert.ok(pkg.includes('"assert:soul-energy-compass"'), "package.json wires assert:soul-energy-compass");

console.log("PASS assert-soul-energy-compass");
