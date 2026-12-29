/**
 * Pure Node 22 assertions for the Chart Channels sheet, beginner-first 4 Variable Arrows,
 * and 3-tab Chart layout (Advanced tab removed).
 * Zero tsx or node_modules dependency.
 * Run: node scripts/assert-chart-channels-arrows.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const {
  CHANNEL_CARD_GUIDANCE,
  channelCardGuidance,
  extractChannelPreview,
} = await import("../src/lib/chartChannelCards.ts");
const {
  DIGESTION_ARROW_COPY,
  ENVIRONMENT_ARROW_COPY,
  MOTIVATION_ARROW_COPY,
  PERSPECTIVE_ARROW_COPY,
  stripVariableLeadPrefix,
} = await import("../src/lib/chartArrowsCopy.ts");

const CANONICAL_CHANNELS = [
  "1-8", "2-14", "3-60", "4-63", "5-15", "6-59", "7-31", "9-52",
  "10-20", "10-34", "10-57", "11-56", "12-22", "13-33", "16-48", "17-62",
  "18-58", "19-49", "20-34", "20-57", "21-45", "23-43", "24-61", "25-51",
  "26-44", "27-50", "28-38", "29-46", "30-41", "32-54", "34-57", "35-36",
  "37-40", "39-55", "42-53", "47-64",
];

const formalNlRe = /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/;
const enSecondPersonRe = /\b(you|your|yours)\b/i;
const nlSecondPersonRe = /\b(je|jij|jouw|jou)\b/i;

// 1. All 36 channels have bespoke, neutral EN & NL In balance / Watch for / In practice copy
assert.deepEqual(
  Object.keys(CHANNEL_CARD_GUIDANCE).sort(),
  [...CANONICAL_CHANNELS].sort(),
  "CHANNEL_CARD_GUIDANCE must cover all 36 canonical channels",
);

const seenEnBalance = new Set();
const seenNlBalance = new Set();
for (const key of CANONICAL_CHANNELS) {
  for (const loc of ["en", "nl"]) {
    const g = channelCardGuidance(key, loc);
    assert.ok(g.inBalance.length > 18, `${key} ${loc} inBalance too short`);
    assert.ok(g.watchFor.length > 18, `${key} ${loc} watchFor too short`);
    assert.ok(g.inPractice.length > 18, `${key} ${loc} inPractice too short`);
    const joined = `${g.inBalance} ${g.watchFor} ${g.inPractice}`;
    assert.ok(!/[\u2013\u2014]/.test(joined), `${key} ${loc} contains em/en dash`);
    if (loc === "en") {
      assert.ok(!enSecondPersonRe.test(joined), `${key} EN uses 2nd person: ${joined}`);
      assert.ok(!seenEnBalance.has(g.inBalance), `${key} EN duplicates inBalance`);
      seenEnBalance.add(g.inBalance);
    } else {
      assert.ok(!formalNlRe.test(joined), `${key} NL uses formal u/uw: ${joined}`);
      assert.ok(!nlSecondPersonRe.test(joined), `${key} NL uses 2nd person: ${joined}`);
      assert.ok(!seenNlBalance.has(g.inBalance), `${key} NL duplicates inBalance`);
      seenNlBalance.add(g.inBalance);
    }
  }
}

// 2. Parse all 36 EN + 36 NL self & other-person channel essays via extractChannelPreview
const nlNamesSrc = read("src/lib/i18n/soulChannelNames.nl.ts");
const nlNameMap = {};
for (const m of nlNamesSrc.matchAll(/"(\d+-\d+)":\s*"([^"]+)"/g)) {
  nlNameMap[m[1]] = m[2];
}
const enNamesSrc = read("src/lib/bodygraphGeometryV2.ts");
const enNameMap = {};
for (const m of enNamesSrc.matchAll(/"(\d+-\d+)":\s*"([^"]+)"/g)) {
  enNameMap[m[1]] = m[2];
}

function parseEssays(rel, backtick) {
  const src = read(rel);
  const re = backtick
    ? /"(\d+-\d+)":\s*`([^`]+)`/g
    : /"(\d+-\d+)":\s*"((?:[^"\\]|\\.)*)"/g;
  const out = {};
  for (const m of src.matchAll(re)) {
    out[m[1]] = backtick ? m[2] : JSON.parse(`"${m[2]}"`);
  }
  return out;
}

for (const [label, essays] of [
  ["en-self", parseEssays("src/lib/hdChannelCopy.ts", true)],
  ["nl-self", parseEssays("src/lib/essays/hdChannelCopy.nl.ts", true)],
  ["en-other", parseEssays("src/lib/essays/chartVoiceChannels.en.ts", false)],
  ["nl-other", parseEssays("src/lib/essays/chartVoiceChannels.nl.ts", false)],
]) {
  assert.equal(Object.keys(essays).length, 36, `${label} must have 36 essays`);
  for (const key of CANONICAL_CHANNELS) {
    const names = [enNameMap[key], nlNameMap[key]].filter(Boolean);
    const { oneLiner, whatItIs } = extractChannelPreview(essays[key], names);
    assert.ok(oneLiner.length >= 25, `${label} ${key} oneLiner too short: ${oneLiner}`);
    assert.ok(whatItIs.length >= 40, `${label} ${key} whatItIs too short: ${whatItIs}`);
    assert.ok(!/^(?:What it is|Wat het is)\b/i.test(whatItIs), `${label} ${key} leaked heading into whatItIs`);
  }
}

const sampleStrip = extractChannelPreview(
  "Synthesis feels needs and principles together.\n\nWhat it is\nDeep emotional sensitivity.\n\nIn practice\nName one need.",
  ["Synthesis", "Synthese"],
);
assert.equal(sampleStrip.oneLiner, "Feels needs and principles together.");
assert.equal(sampleStrip.whatItIs, "Deep emotional sensitivity.");

// 3. All 24 Variable Arrow values exist in EN and NL
const expectedArrows = [
  ["Digestion", DIGESTION_ARROW_COPY, ["Appetite", "Taste", "Thirst", "Touch", "Sound", "Light"]],
  ["Environment", ENVIRONMENT_ARROW_COPY, ["Caves", "Markets", "Workshops", "Mountains", "Valleys", "Shores"]],
  ["Perspective", PERSPECTIVE_ARROW_COPY, ["Personal", "Possibility", "Power", "Wanting", "Probability", "Communion"]],
  ["Motivation", MOTIVATION_ARROW_COPY, ["Fear", "Hope", "Desire", "Need", "Guilt", "Innocence"]],
];
for (const [groupName, map, keys] of expectedArrows) {
  assert.deepEqual(Object.keys(map).sort(), [...keys].sort(), `${groupName} keys mismatch`);
  for (const k of keys) {
    for (const loc of ["en", "nl"]) {
      const item = map[k][loc];
      assert.ok(item.cue.length >= 8, `${groupName}.${k}.${loc} cue too short`);
      assert.ok(item.tryThis.length >= 20, `${groupName}.${k}.${loc} tryThis too short`);
      const text = `${item.cue} ${item.tryThis}`;
      assert.ok(!/[\u2013\u2014]/.test(text), `${groupName}.${k}.${loc} contains em/en dash`);
      if (loc === "nl") {
        assert.ok(!formalNlRe.test(text), `${groupName}.${k}.nl uses formal u/uw: ${text}`);
      }
    }
  }
}
assert.equal(
  stripVariableLeadPrefix("Thirst: you take the day in when warm.", "Thirst"),
  "You take the day in when warm.",
);
assert.equal(
  stripVariableLeadPrefix("Caves: je denkt het best op een rustige plek.", "Caves"),
  "Je denkt het best op een rustige plek.",
);

// 4. Static architecture & hygiene invariants
const interactiveTs = read("src/lib/chartBodygraphInteractive.ts");
const tabsTsx = read("src/components/ChartProposalTabs.tsx");
const channelsTsx = read("src/components/ChartChannelsSheet.tsx");
const arrowsTsx = read("src/components/ChartFourArrowsCard.tsx");
const bodygraphTsx = read("src/components/ChartBodygraph.tsx");
const inspectorTsx = read("src/components/ChartInspectorPanel.tsx");
const profileTsx = read("src/app/profile/page.tsx");
const chartCss = read("src/app/profile/chart-field-notes.css");
const enTs = read("src/lib/i18n/messages/en.ts");
const nlTs = read("src/lib/i18n/messages/nl.ts");

// 3-tab Chart (Advanced removed)
assert.match(interactiveTs, /export type ChartTab = "essentials" \| "centers" \| "channels";/);
assert.doesNotMatch(tabsTsx, /tabAdvanced|tab === "advanced"|onActivateVariablesLayer/);
assert.doesNotMatch(bodygraphTsx, /syncedTab === "advanced"|bannerSyncedAdvanced|lens === "advanced"/);
assert.doesNotMatch(inspectorTsx, /"essentials" \| "centers" \| "channels" \| "advanced"/);
assert.match(chartCss, /\.chart-p1-tabs\s*\{[\s\S]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);/);

// Map bar remains clean (no Variables / Aa)
assert.doesNotMatch(bodygraphTsx, /chart-layer-variables|chart-toggle-center-labels/);

// Own-chart-only 4 Arrows in Essentials, no More in Advanced link
assert.match(tabsTsx, /\{!name \? \(\s*<ChartFourArrowsCard/);
assert.doesNotMatch(arrowsTsx, /More in Advanced|Meer in Verdieping|data-open-advanced/i);
assert.match(arrowsTsx, /id="snapshot-digestion"/);
assert.match(arrowsTsx, /data-testid="chart-four-arrows-card"/);

// Incarnation Cross + collapsed Planetary activations disclosure live in Essentials
assert.match(tabsTsx, /id="deep-dive-incarnation-cross"/);
assert.match(tabsTsx, /id="deep-dive-planets" data-testid="chart-planets-disclosure"/);
assert.match(tabsTsx, /const \[planetsOpen, setPlanetsOpen\] = useState\(false\);/);
assert.match(profileTsx, /planetsExpandToken=\{planetsExpandToken\}/);
assert.match(profileTsx, /onHighlightChannelOnMap=\{\(next\) =>/);
assert.doesNotMatch(profileTsx, /handleTabChange\("advanced"\)|setP1Tab\([^)]*"advanced"/);

// Scannable Channels sheet invariants
assert.match(channelsTsx, /activeChannels\.length >= 4 && presentCircuits\.length >= 2/);
assert.match(channelsTsx, /data-testid="chart-channels-sheet"/);
assert.match(channelsTsx, /data-channel-drawer=/);
assert.match(channelsTsx, /data-highlight-ch=/);
assert.match(channelsTsx, /channelExpandRequest/);
// Highlight on map button lives inside the expanded drawer block
const drawerIdx = channelsTsx.indexOf("data-channel-drawer={ch.key}");
const highlightIdx = channelsTsx.indexOf("data-highlight-ch={ch.key}");
assert.ok(drawerIdx > 0 && highlightIdx > drawerIdx, "Highlight on map must live inside expanded drawer");

// EN/NL chart.p1.* exact key parity
function p1Entries(src) {
  const map = new Map();
  const re = /^\s*["'](chart\.p1\.[^"']+)["']\s*:\s*(["'])([\s\S]*?)\2\s*,/gm;
  for (const m of src.matchAll(re)) map.set(m[1], m[3]);
  return map;
}
const enP1 = p1Entries(enTs);
const nlP1 = p1Entries(nlTs);
assert.ok(enP1.size >= 100, `Expected >= 100 chart.p1.* keys, got ${enP1.size}`);
assert.deepEqual([...enP1.keys()].sort(), [...nlP1.keys()].sort(), "chart.p1.* EN/NL parity");
for (const [k, v] of [...enP1.entries(), ...nlP1.entries()]) {
  assert.ok(!/[\u2013\u2014]/.test(v), `i18n key ${k} contains em/en dash`);
}

// Design hygiene on all new/modified files
const badCssOp = /(?:border|bg|ring|text)-(?:growth|energy|growth-soft|energy-soft|sunken|elevated|canvas|fg|border|danger)\/\d+/;
const sub12Re = /font-size:\s*1[01](?:\.\d+)?px\b|\btext-\[1[01]px\]/;
for (const [name, src] of [
  ["chartChannelCards.ts", read("src/lib/chartChannelCards.ts")],
  ["chartArrowsCopy.ts", read("src/lib/chartArrowsCopy.ts")],
  ["ChartChannelsSheet.tsx", channelsTsx],
  ["ChartFourArrowsCard.tsx", arrowsTsx],
  ["ChartProposalTabs.tsx", tabsTsx],
  ["chart-field-notes.css", chartCss],
]) {
  assert.ok(!/[\u2013\u2014]/.test(src), `${name} contains em/en dash`);
  assert.ok(!/border-left|border-l-[234]/i.test(src), `${name} contains border-left bar`);
  assert.ok(!badCssOp.test(src), `${name} contains CSS-var opacity modifier`);
  assert.ok(!sub12Re.test(src), `${name} contains sub-12px font`);
}

console.log(`PASS assert-chart-channels-arrows (36 channels, 24 arrow values, ${enP1.size} EN/NL chart.p1.* keys)`);
