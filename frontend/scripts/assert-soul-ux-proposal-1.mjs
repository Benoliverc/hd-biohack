/**
 * Soul UX Proposal 1 regression assertions:
 * - Sticky Utility Bar (3-recent partitioning, overflow +N menu, Reading | Compass toggle)
 * - Per-account recent Soul people helpers
 * - Compact Pair Ribbon (quadrant pill, single Partner toggle, no duplicate remove link)
 * - Distinct inline SVG graphics per quadrant
 * - Flat section tabs (Love gated on Partner, zero role="tablist", glanceable spectrum strip)
 * - Synced EnergyCompass initialSelectedId & header + Add pill
 * - Expanded EN/NL soul.pairCard.*.p1 copy (>= 28 words, informal Dutch, zero em/en dashes)
 * Run: npx tsx scripts/assert-soul-ux-proposal-1.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SOUL_RECENT_PEOPLE_KEY_PREFIX,
  readSoulRecentPersonIds,
  recordSoulRecentPersonId,
  soulRecentPeopleKey,
  writeSoulRecentPersonIds,
} from "../src/lib/soulLastSelected.ts";
import { partitionChartQuickSwitchRows } from "../src/lib/chartRecentPeople.ts";
import { messages as en } from "../src/lib/i18n/messages/en.ts";
import { messages as nl } from "../src/lib/i18n/messages/nl.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const page = read("src/app/soul/page.tsx");
const pair = read("src/components/soul/SoulPairCard.tsx");
const utility = read("src/components/soul/SoulUtilityBar.tsx");
const quadSvg = read("src/components/soul/SoulQuadrantGraphic.tsx");
const compass = read("src/components/soul/EnergyCompass.tsx");
const sheet = read("src/components/soul/EnergyCompassSheet.tsx");
const hero = read("src/components/soul/SoulHeroCard.tsx");
const navCss = read("src/components/soul/soul-nav.css");
const pkg = read("package.json");

// --- 1. Per-account Soul recent people storage & partitioning ---
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  get length() {
    return mem.size;
  },
};
assert.equal(soulRecentPeopleKey(42), `${SOUL_RECENT_PEOPLE_KEY_PREFIX}42`);
writeSoulRecentPersonIds(42, [7, 2, 7, 9]);
assert.deepEqual(readSoulRecentPersonIds(42), [7, 2, 9]);
assert.deepEqual(recordSoulRecentPersonId([7, 2, 9], 9), [9, 7, 2]);

const rows = [1, 2, 3, 4, 5, 6].map((id) => ({ id }));
const { visible, overflow } = partitionChartQuickSwitchRows({
  rows,
  recentIds: [5, 2],
  activeId: 4,
  maxVisible: 3,
});
assert.deepEqual(
  visible.map((r) => r.id),
  [2, 4, 5],
  "Keeps active + 2 recent visible (max 3)",
);
assert.deepEqual(
  overflow.map((r) => r.id),
  [1, 3, 6],
  "Puts remaining rows in overflow menu",
);

// --- 2. Utility Bar structure ---
assert.ok(utility.includes('data-testid="soul-utility-bar"'));
assert.ok(utility.includes("partitionChartQuickSwitchRows"));
assert.ok(utility.includes("MAX_RECENT_SWITCHER_PEOPLE"));
assert.ok(utility.includes('data-testid="soul-more-people"'));
assert.ok(utility.includes('data-testid="soul-more-people-menu"'));
assert.ok(utility.includes('data-testid="soul-view-toggle"'));
assert.ok(utility.includes('data-testid="soul-tab-connections"'));
assert.ok(utility.includes('data-testid="soul-tab-compass"'));
assert.ok(utility.includes('href="/profile?new=person#people-form"'));

// --- 3. Compact Pair Ribbon (single Partner toggle, no duplicate remove link) ---
assert.ok(pair.includes('id="soul-pickers"'));
assert.ok(pair.includes('data-testid="soul-switch-person"'));
assert.ok(pair.includes('data-testid="soul-ribbon-quadrant"'));
assert.ok(pair.includes('data-testid="person-role-control"'));
assert.ok(pair.includes('data-testid="person-role-partner"'));
assert.ok(pair.includes('data-testid="soul-open-chart"'));
assert.ok(!pair.includes('data-testid="soul-remove-as-partner"'), "Duplicate remove link removed");
assert.ok(!pair.includes("soul-pair-orb"), "Tall Venn orbs replaced by compact ribbon");
assert.ok(pair.includes("onRemoveAsPartner()") && pair.includes("onMarkAsPartner()"));

// --- 4. Distinct SVG graphics per quadrant ---
for (const q of ["magnetic_allies", "safe_harbors", "wildcards", "mirrors"]) {
  assert.ok(quadSvg.includes(`quadrant === "${q}"`) || quadSvg.includes("compass-quadrant-graphic-"), `Quadrant ${q} rendered`);
}
assert.ok(quadSvg.includes("<polygon"), "Wildcards uses diamond spark markers");
assert.ok(quadSvg.includes("A108,42"), "Safe Harbors uses concentric sanctuary arcs");
assert.ok(quadSvg.includes("strokeDasharray=\"4 3\""), "Mirrors uses reflected dashed curve");
assert.ok(sheet.includes("<SoulQuadrantGraphic"), "Compass sheet displays quadrant graphic");
assert.ok(hero.includes("SoulQuadrantGraphic"), "SoulHeroCard supports quadrant graphic fallback");
assert.ok(
  hero.includes("closed.artworkSrc ?") &&
    hero.indexOf("closed.artworkSrc ?") < hero.indexOf(": compassQuadrant ?"),
  "SoulHeroCard renders signature artwork first with compassQuadrant fallback",
);

// --- 5. Soul page Proposal 1 wiring & invariants ---
assert.ok(page.includes("<SoulUtilityBar"));
assert.ok(page.includes("computeCompassCoordinates"));
assert.ok(page.includes("initialSelectedId={friendId}"));
assert.ok(page.includes('data-testid="soul-spectrums"'));
assert.ok(page.includes("<SoulSpectrumsPanel"), "Soul page renders SoulSpectrumsPanel");
assert.ok(
  read("src/components/soul/SoulSpectrumsPanel.tsx").includes('data-testid="soul-spectrum-detail"'),
  "SoulSpectrumsPanel owns the spectrum detail test id",
);
assert.ok(page.includes('data-testid="soul-chapter-map"'));
assert.ok(page.includes("soul-tab-${tab.id}"));
assert.ok(page.includes('id: "love"'));
assert.ok(page.includes('id: "playbook"'));
assert.ok(page.includes('id: "channels"'));
assert.ok(page.includes('id: "centers"'));
assert.ok(page.includes('id="soul-chapter-love"'));
assert.ok(page.includes("<SoulPlaybookPanel"), "Soul page renders SoulPlaybookPanel");
assert.ok(
  read("src/components/soul/SoulPlaybookPanel.tsx").includes('id="soul-chapter-playbook"'),
  "SoulPlaybookPanel owns the playbook chapter id",
);
assert.ok(page.includes('id="soul-chapter-channels"'));
assert.ok(page.includes('id="soul-chapter-centers"'));
assert.ok(page.includes('result.friend?.role === "partner" && Boolean(result.partner_overview)'));
assert.ok(!page.includes('role="tablist"'), "Uses role=group + aria-pressed, never role=tablist");
assert.ok(!page.includes("SoulChapterCard"), "Stacked chapter accordions replaced by flat tabs");
assert.ok(compass.includes('data-testid="compass-header-add"'));
assert.ok(compass.includes("mobileSheetOpen"));
assert.ok(pkg.includes('"assert:soul-ux-proposal-1"'));

// --- 6. Expanded Hero copy (~50% longer) & EN/NL checks ---
const P1_KEYS = [
  "soul.pairCard.partner.magnetic_alchemy.p1",
  "soul.pairCard.partner.integrated_flow.p1",
  "soul.pairCard.partner.harmonic_sanctuary.p1",
  "soul.pairCard.partner.catalytic_growth.p1",
  "soul.pairCard.partner.spacious_explorers.p1",
  "soul.pairCard.person.magnetic_alchemy.p1",
  "soul.pairCard.person.integrated_flow.p1",
  "soul.pairCard.person.harmonic_sanctuary.p1",
  "soul.pairCard.person.catalytic_growth.p1",
  "soul.pairCard.person.spacious_explorers.p1",
];
for (const key of P1_KEYS) {
  const enWords = String(en[key]).trim().split(/\s+/).length;
  const nlWords = String(nl[key]).trim().split(/\s+/).length;
  assert.ok(enWords >= 35, `${key} EN expanded (${enWords} words)`);
  assert.ok(nlWords >= 32, `${key} NL expanded (${nlWords} words)`);
  assert.doesNotMatch(en[key], /[\u2013\u2014]/, `${key} EN no en/em dash`);
  assert.doesNotMatch(nl[key], /[\u2013\u2014]/, `${key} NL no en/em dash`);
}

const NEW_NAV_KEYS = [
  "soul.view.readShort",
  "soul.view.mapShort",
  "soul.nav.morePeopleAria",
  "soul.nav.morePeopleTitle",
  "soul.nav.addShort",
  "soul.nav.markPartner",
  "soul.nav.jumpToCompassAria",
  "soul.nav.sectionsAria",
  "soul.nav.tabLove",
  "soul.nav.tabPlaybook",
  "soul.nav.tabChannels",
  "soul.nav.tabCenters",
];
for (const key of NEW_NAV_KEYS) {
  assert.ok(typeof en[key] === "string" && en[key].length > 0, `en missing ${key}`);
  assert.ok(typeof nl[key] === "string" && nl[key].length > 0, `nl missing ${key}`);
  assert.doesNotMatch(en[key], /[\u2013\u2014]/, `en ${key} no en/em dash`);
  assert.doesNotMatch(nl[key], /[\u2013\u2014]/, `nl ${key} no en/em dash`);
  assert.doesNotMatch(nl[key], /(^|[^A-Za-zÀ-ÿ])[uU](?![A-Za-zÀ-ÿw])/, `nl ${key} avoids formal u`);
  assert.doesNotMatch(nl[key], /(^|[^A-Za-zÀ-ÿ])[uU]w\b/, `nl ${key} avoids formal uw`);
}

// --- 7. Dash & CSS-var opacity token guards ---
for (const [label, src] of [
  ["soul/page.tsx", page],
  ["SoulPairCard.tsx", pair],
  ["SoulUtilityBar.tsx", utility],
  ["SoulQuadrantGraphic.tsx", quadSvg],
  ["soul-nav.css", navCss],
  ["EnergyCompass.tsx", compass],
  ["EnergyCompassSheet.tsx", sheet],
  ["SoulHeroCard.tsx", hero],
]) {
  assert.doesNotMatch(src, /[\u2013\u2014]/, `${label} has no en/em dashes`);
}
for (const [label, src] of [
  ["soul/page.tsx", page],
  ["SoulPairCard.tsx", pair],
  ["SoulUtilityBar.tsx", utility],
  ["SoulQuadrantGraphic.tsx", quadSvg],
  ["SoulHeroCard.tsx", hero],
  ["SoulChapterCard.tsx", read("src/components/soul/SoulChapterCard.tsx")],
  ["PartnerNuanceBlock.tsx", read("src/components/soul/PartnerNuanceBlock.tsx")],
]) {
  assert.doesNotMatch(
    src,
    /(bg|border|text|ring)-(canvas|surface|elevated|sunken|fg|growth|energy|recovery|danger|border)\/[0-9]/,
    `${label} avoids Tailwind /opacity on CSS-variable tokens`,
  );
}

// --- 8. QA polish regression guards ---
assert.ok(utility.includes("--soul-utility-bar-h"), "SoulUtilityBar publishes --soul-utility-bar-h");
assert.ok(navCss.includes("var(--soul-utility-bar-h"), "soul-nav.css uses --soul-utility-bar-h");
assert.ok(page.includes("onSelectNode={handleSelectPerson}"), "EnergyCompass syncs node taps with SoulUtilityBar");
assert.ok(page.includes('if (viewMode !== "connections") return;'), "soul/sync skips wasted fetches on Compass view");
assert.ok(page.includes("lg:grid lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)]"), "Soul switches to 2-column grid at lg");
assert.ok(navCss.includes("@media (min-width: 1024px)"), "soul-nav.css switches section tabs at 1024px");

console.log("PASS assert-soul-ux-proposal-1");
