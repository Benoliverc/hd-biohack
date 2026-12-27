/**
 * Regression assertions for Soul P0 and P1 fixes:
 * - P0 #1: SoulHeroCard renders bespoke signature WebP artwork first (data-signature-id),
 *          keeping SoulQuadrantGraphic strictly as fallback when artworkSrc is absent.
 * - P0 #2: Energy Compass repulsion + NODE_PLOT_RADIUS=130 yields 0 circular 44px overlaps
 *          at N=8 and N=12; pickNearestCompassNode resolves overlapping taps cleanly.
 * - P1 #3: SoulChannelsExplorer allows collapsing/expanding Growth Edge and Solo even when filtered.
 * - P1 #4: SoulUtilityBar switches to Reading when tapping active person chip in Map view.
 * - P1 #5: Sheet close handlers are memoized; sheet effects depend only on open/isSheetOpen.
 * - P1 #6: soul/page.tsx caches api.soulSync in syncCacheRef, invalidates on mutations/user switch,
 *          and memoizes SoulSpectrumsPanel/SoulChannelsExplorer callbacks.
 * Run: npx tsx scripts/assert-soul-p0-p1-fixes.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  pickNearestCompassNode,
  resolveCompassCollisions,
} from "../src/lib/soulEnergyCompass.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const hero = read("src/components/soul/SoulHeroCard.tsx");
const compassLib = read("src/lib/soulEnergyCompass.ts");
const compass = read("src/components/soul/EnergyCompass.tsx");
const compassCss = read("src/components/soul/energy-compass.css");
const compassSheet = read("src/components/soul/EnergyCompassSheet.tsx");
const explorer = read("src/components/soul/SoulChannelsExplorer.tsx");
const utility = read("src/components/soul/SoulUtilityBar.tsx");
const pairCard = read("src/components/soul/SoulPairCard.tsx");
const connectSheet = read("src/components/soul/SoulConnectSheet.tsx");
const page = read("src/app/soul/page.tsx");
const pkg = read("package.json");

// --- 1. package.json wiring ---
assert.ok(
  pkg.includes('"assert:soul-p0-p1-fixes": "npx tsx scripts/assert-soul-p0-p1-fixes.mjs"'),
  "package.json wires assert:soul-p0-p1-fixes",
);

// --- 2. P0 #1: SoulHeroCard artwork matches backend signature ---
const artworkIdx = hero.indexOf("closed.artworkSrc ?");
const fallbackIdx = hero.indexOf(": compassQuadrant ?");
assert.ok(artworkIdx > 0 && fallbackIdx > artworkIdx, "closed.artworkSrc renders before compassQuadrant fallback");
assert.ok(hero.includes('data-signature-id={result.signature?.id ?? ""}'), "soul-hero-art exposes data-signature-id");
assert.ok(hero.includes("SoulQuadrantGraphic"), "SoulQuadrantGraphic kept as fallback");
const imageTags = hero.match(/<Image[\s\S]*?\/>/g) || [];
assert.equal(imageTags.length, 2, "Light and dark Image tags present");
for (const tag of imageTags) {
  assert.ok(tag.includes("unoptimized"), "Both light and dark WebP Images use unoptimized");
}

// --- 3. P0 #2: Energy Compass hitbox clearance & nearest-node tap resolution ---
assert.ok(compass.includes("const NODE_PLOT_RADIUS = 130;"), "NODE_PLOT_RADIUS bumped to 130");
assert.ok(compassCss.includes("width: 44px;") && compassCss.includes("height: 44px;") && compassCss.includes("border-radius: 50%;"), "Compass hitboxes are circular 44px targets");
assert.ok(compass.includes("pickNearestCompassNode"), "EnergyCompass uses pickNearestCompassNode");
assert.ok(compass.includes("e.detail > 0 && stageRef.current"), "Keyboard activation bypasses pointer tap lookup");

const R = 130;
for (const N of [8, 12]) {
  const pts = Array.from({ length: N }, (_, i) => ({
    id: 10 + i,
    x: Math.cos(i * 1.9) * 0.55,
    y: Math.sin(i * 2.3) * 0.55,
  }));
  const placed = resolveCompassCollisions(pts);
  let overlaps = 0;
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) {
      const dist = Math.hypot(
        (placed[i].displayX - placed[j].displayX) * R,
        (placed[i].displayY - placed[j].displayY) * R,
      );
      if (dist < 44) overlaps += 1;
    }
  }
  assert.equal(overlaps, 0, `Expected 0 circular 44px overlaps for N=${N} at R=${R}, got ${overlaps}`);
}

const sampleNodes = [
  { id: 1, displayX: 0.2, displayY: 0.2, quadrant: "magnetic_allies" },
  { id: 2, displayX: 0.26, displayY: 0.2, quadrant: "wildcards" },
];
const ratio = 130 / 360;
const cx1 = 0.5 + 0.2 * ratio;
const cy1 = 0.5 - 0.2 * ratio;
const cx2 = 0.5 + 0.26 * ratio;
assert.equal(
  pickNearestCompassNode({
    nodes: sampleNodes,
    tapNormX: cx1 + (cx2 - cx1) * 0.25,
    tapNormY: cy1,
    nodePlotRatio: ratio,
  })?.id,
  1,
  "pickNearestCompassNode chooses strictly closer node 1",
);
assert.equal(
  pickNearestCompassNode({
    nodes: sampleNodes,
    tapNormX: cx2 - 0.005,
    tapNormY: cy1,
    nodePlotRatio: ratio,
    activeQuadrant: "magnetic_allies",
  })?.id,
  1,
  "pickNearestCompassNode prefers activeQuadrant node within reach",
);
assert.equal(
  pickNearestCompassNode({
    nodes: sampleNodes,
    tapNormX: 0.05,
    tapNormY: 0.95,
    nodePlotRatio: ratio,
  }),
  null,
  "pickNearestCompassNode returns null outside maxRadiusNorm",
);

// --- 4. P1 #3: SoulChannelsExplorer accordion toggles work under role filters ---
assert.ok(!explorer.includes('filter === "growth" || growthOpen'), "No forced-open growth override");
assert.ok(!explorer.includes('filter === "solo" || soloOpen'), "No forced-open solo override");
assert.ok(explorer.includes("const growthExpanded = growthOpen;"), "growthExpanded tracks growthOpen");
assert.ok(explorer.includes("const soloExpanded = soloOpen;"), "soloExpanded tracks soloOpen");
assert.ok(explorer.includes('if (item.id === "growth") setGrowthOpen(true);'), "Filter click still expands growth");
assert.ok(explorer.includes('if (item.id === "solo") setSoloOpen(true);'), "Filter click still expands solo");

// --- 5. P1 #4: SoulUtilityBar handles active chip tap in Map view ---
assert.ok(
  utility.includes('} else if (viewMode === "compass") {') &&
    utility.includes('onChangeViewMode("connections");'),
  "Active chip click in compass view switches to connections",
);
assert.equal(
  (utility.match(/else if \(viewMode === "compass"\)/g) || []).length,
  2,
  "Both visible chips and overflow menu rows handle active click in compass view",
);

// --- 6. P1 #5: Memoized closeSheet & ref-stabilized sheet effects ---
assert.ok(pairCard.includes("const closeSheet = useCallback("), "SoulPairCard memoizes closeSheet");
assert.ok(compass.includes("const handleCloseDocked = useCallback("), "EnergyCompass memoizes handleCloseDocked");
assert.ok(compass.includes("const handleCloseMobileSheet = useCallback("), "EnergyCompass memoizes handleCloseMobileSheet");
assert.ok(connectSheet.includes("onCloseRef.current()") && connectSheet.includes("}, [open]);"), "SoulConnectSheet stabilizes effect on [open]");
assert.ok(compassSheet.includes("onCloseRef.current()") && compassSheet.includes("}, [isSheetOpen]);"), "EnergyCompassSheet stabilizes effect on [isSheetOpen]");

// --- 7. P1 #6: soul/page.tsx syncCacheRef & memoized jump callbacks ---
assert.ok(page.includes("function soulSyncCacheKey("), "soulSyncCacheKey defined");
assert.ok(page.includes("const syncCacheRef = useRef<Map<string, SoulSyncResult>>"), "syncCacheRef defined");
assert.equal((page.match(/syncCacheRef\.current\.clear\(\)/g) || []).length >= 3, true, "Cache clears on user change and both partner mutations");
assert.ok(page.includes("syncCacheRef.current.set(cacheKey, res)"), "Successful sync populates cache");
assert.ok(page.includes('if (viewMode !== "connections") return;'), "Preserves compass fetch guard");
assert.ok(page.includes("handleJumpToChannel = useCallback("), "handleJumpToChannel memoized");
assert.ok(page.includes("handleJumpToCenter = useCallback("), "handleJumpToCenter memoized");
assert.ok(page.includes("handleJumpToPlaybookCard = useCallback("), "handleJumpToPlaybookCard memoized");
assert.ok(page.includes("handleJumpToLove = useCallback("), "handleJumpToLove memoized");
assert.ok(page.includes("handleClearChannelJump = useCallback("), "handleClearChannelJump memoized");
assert.ok(page.includes("handleOpenCentersFromChannels = useCallback("), "handleOpenCentersFromChannels memoized");

// --- 8. Hygiene: zero em/en dashes and zero Tailwind /opacity on CSS-var tokens ---
for (const [label, src] of [
  ["SoulHeroCard.tsx", hero],
  ["soulEnergyCompass.ts", compassLib],
  ["EnergyCompass.tsx", compass],
  ["energy-compass.css", compassCss],
  ["EnergyCompassSheet.tsx", compassSheet],
  ["SoulChannelsExplorer.tsx", explorer],
  ["SoulUtilityBar.tsx", utility],
  ["SoulPairCard.tsx", pairCard],
  ["SoulConnectSheet.tsx", connectSheet],
  ["soul/page.tsx", page],
]) {
  assert.doesNotMatch(src, /[\u2013\u2014]/, `${label} has no em/en dashes`);
  if (label.endsWith(".tsx")) {
    assert.doesNotMatch(
      src,
      /(bg|border|text|ring)-(canvas|surface|elevated|sunken|fg|growth|energy|recovery|danger|border)\/[0-9]/,
      `${label} avoids Tailwind /opacity on CSS-variable tokens`,
    );
  }
}

console.log("PASS assert-soul-p0-p1-fixes");
