/**
 * Regression guard for Concept A ("Two Skies -> Living Blueprint") chart-generation animation.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-chart-generation-animation.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(root, "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. Unit test pure helpers in src/lib/chartDrawingTimeline.ts
const tmp = mkdtempSync(join(tmpdir(), "hd-chart-drawing-"));
let timeline;
try {
  const src = stripTypeScriptTypes(read("src/lib/chartDrawingTimeline.ts"), { mode: "strip" });
  const modPath = join(tmp, "chartDrawingTimeline.mjs");
  writeFileSync(modPath, src, "utf8");
  timeline = await import(pathToFileURL(modPath).href);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// Timing constants match approved plan
assert.equal(timeline.FIRST_RUN_DRAWING_DURATION_MS, 3400);
assert.equal(timeline.TRY_REVEAL_DURATION_MS, 2700);
assert.equal(timeline.SLOW_API_IGNITION_MS, 2200);
assert.equal(timeline.POST_SETTLE_AUTO_ADVANCE_MS, 520);
assert.equal(timeline.TWO_SKIES_BEATS.length, 5);

// 64-gate Rave Mandala order matches backend/app/hd/mandala.py exactly
const mandalaPy = readFileSync(resolve(repoRoot, "backend/app/hd/mandala.py"), "utf8");
const mandalaBlock = mandalaPy.match(/MANDALA_GATE_ORDER[^=]*=\s*\[([\s\S]*?)\]/);
assert.ok(mandalaBlock, "Found MANDALA_GATE_ORDER in backend/app/hd/mandala.py");
const pyOrder = [...mandalaBlock[1].matchAll(/\b(\d+)\b/g)].map((m) => Number(m[1]));
assert.equal(timeline.MANDALA_GATE_ORDER.length, 64);
assert.equal(new Set(timeline.MANDALA_GATE_ORDER).size, 64);
assert.deepEqual([...timeline.MANDALA_GATE_ORDER], pyOrder, "MANDALA_GATE_ORDER matches backend mandala.py");

// 36 channel pairs stay in lockstep with bodygraphGeometryV2.ts
const geomSrc = read("src/lib/bodygraphGeometryV2.ts");
const chBlock = geomSrc.match(/export const CHANNELS:[^=]*=\s*\[([\s\S]*?)\];/);
assert.ok(chBlock, "Found CHANNELS in bodygraphGeometryV2.ts");
const geomPairs = [...chBlock[1].matchAll(/\[(\d+),\s*(\d+)\]/g)].map((m) => `${m[1]}-${m[2]}`);
const tsPairs = timeline.CHANNEL_PAIRS_LIST.map(([a, b]) => `${a}-${b}`);
assert.equal(tsPairs.length, 36);
assert.deepEqual(tsPairs, geomPairs, "CHANNEL_PAIRS_LIST matches bodygraphGeometryV2.ts CHANNELS");

// Null chart fallback is deterministic with zero NaN
const nullModel = timeline.deriveChartDrawingModel(null, null);
assert.equal(nullModel.isReflector, false);
assert.equal(nullModel.definedCenters.length, 0);
assert.equal(nullModel.completedChannelKeys.length, 0);
assert.ok(Number.isFinite(nullModel.birthDeg));
assert.ok(Number.isFinite(nullModel.designDeg));
assert.equal(nullModel.arcSweepDeg, -88);

// MG chart derivation with real Sun longitudes
const mgChart = {
  type: "Manifesting Generator",
  profile: "2/4",
  authority: "Emotional (Solar Plexus)",
  strategy: "To Respond (then inform)",
  defined_centers: ["Solar Plexus", "Sacral", "Throat", "G / Identity"],
  channels: [{ gates: [20, 34] }, { gates: [6, 59] }],
  activated_gates: [20, 34, 6, 59, 10, 58],
  personality: [
    { planet: "Sun", gate: 58, longitude: 274.5 },
    { planet: "Throat_test", gate: 20, longitude: 12 },
  ],
  design: [
    { planet: "Sun", gate: 10, longitude: 186.5 },
    { planet: "Test_d", gate: 34, longitude: 20 },
    { planet: "Test_m", gate: 6, longitude: 30 },
  ],
};
const mgModel = timeline.deriveChartDrawingModel(mgChart);
assert.equal(mgModel.isReflector, false);
assert.ok(mgModel.definedCenters.includes("Solar_Plexus"));
assert.ok(mgModel.definedCenters.includes("G"));
assert.ok(mgModel.completedChannelKeys.includes("20-34"));
assert.equal(mgModel.channelOwners["20-34"], "both");
assert.ok(mgModel.completedChannelKeys.includes("6-59"));
assert.equal(mgModel.channelOwners["6-59"], "d");
assert.equal(mgModel.arcSweepDeg, -88);
assert.ok(mgModel.hangingGates.some((h) => h.heldGate === 10));

// Projector & Manifestor non-reflector check
const projModel = timeline.deriveChartDrawingModel({
  type: "Projector",
  profile: "4/6",
  defined_centers: ["Spleen", "Root"],
  channels: [{ gates: [28, 38] }],
  activated_gates: [28, 38],
});
assert.equal(projModel.isReflector, false);
assert.deepEqual(projModel.completedChannelKeys, ["28-38"]);

const manModel = timeline.deriveChartDrawingModel({
  type: "Manifestor",
  profile: "5/1",
  defined_centers: ["Ego / Heart", "Throat"],
  channels: [{ gates: [21, 45] }],
  activated_gates: [21, 45],
});
assert.equal(manModel.isReflector, false);
assert.ok(manModel.definedCenters.includes("Heart"));

// Reflector detection (0 defined centers, 0 channels)
const reflModel = timeline.deriveChartDrawingModel({
  type: "Reflector",
  profile: "6/2",
  defined_centers: [],
  channels: [],
  activated_gates: [64, 1, 29],
});
assert.equal(reflModel.isReflector, true);
assert.equal(reflModel.definedCenters.length, 0);
assert.equal(reflModel.completedChannelKeys.length, 0);

// SVG path helpers return finite coordinates (zero NaN / Infinity)
const arcD = timeline.polarArcPath(mgModel.birthDeg, mgModel.arcSweepDeg, timeline.MANDALA_R);
assert.match(arcD, /^M-?\d+\.\d+,-?\d+\.\d+ A\d+\.\d+,\d+\.\d+ 0 0 0 -?\d+\.\d+,-?\d+\.\d+$/);
assert.doesNotMatch(arcD, /NaN|Infinity/);
assert.equal(timeline.polarArcPath(0, 0, timeline.MANDALA_R), "");

const filD = timeline.filamentPath(timeline.polarPoint(timeline.gateMandalaAngle(58), timeline.MANDALA_R), [174, 689]);
assert.match(filD, /^M-?\d+\.\d+,-?\d+\.\d+ Q-?\d+\.\d+,-?\d+\.\d+ -?\d+\.\d+,-?\d+\.\d+$/);
assert.doesNotMatch(filD, /NaN|Infinity/);

const midPt = timeline.samplePolylineAt([[0, 0], [10, 0], [10, 10]], 0.5);
assert.ok(Math.abs(midPt[0] - 10) < 0.01 && Math.abs(midPt[1]) < 0.01, "samplePolylineAt hits exact arc-length midpoint");

// Timeline state machine: fast API (firstRun 3400ms)
const fastStart = timeline.computeTimelineState({
  elapsedMs: 100,
  durationMs: 3400,
  natalReady: true,
  readyAtElapsedMs: 100,
  reducedMotion: false,
  mode: "firstRun",
});
assert.equal(fastStart.beatIndex, 0);
assert.equal(fastStart.waitingForApi, false);
assert.equal(fastStart.canSkip, false);
assert.equal(fastStart.shouldAutoComplete, false);

const fastBeat4 = timeline.computeTimelineState({
  elapsedMs: 2850,
  durationMs: 3400,
  natalReady: true,
  readyAtElapsedMs: 100,
  reducedMotion: false,
  mode: "firstRun",
});
assert.equal(fastBeat4.beatIndex, 4);
assert.equal(fastBeat4.signatureVisible, true);
assert.equal(fastBeat4.canSkip, true);
assert.equal(fastBeat4.shouldAutoComplete, false);

const fastDone = timeline.computeTimelineState({
  elapsedMs: 3400 + 520,
  durationMs: 3400,
  natalReady: true,
  readyAtElapsedMs: 100,
  reducedMotion: false,
  mode: "firstRun",
});
assert.equal(fastDone.progress, 1);
assert.equal(fastDone.shouldAutoComplete, true);

// Try mode allows skipping as soon as natalReady
const trySkipEarly = timeline.computeTimelineState({
  elapsedMs: 200,
  durationMs: 2700,
  natalReady: true,
  readyAtElapsedMs: 150,
  reducedMotion: false,
  mode: "try",
});
assert.equal(trySkipEarly.canSkip, true);
assert.equal(trySkipEarly.shouldAutoComplete, false);

// Slow API holds in Beat 1 then compresses Beats 2-5 to SLOW_API_IGNITION_MS (2200ms)
const slowWait = timeline.computeTimelineState({
  elapsedMs: 1500,
  durationMs: 3400,
  natalReady: false,
  readyAtElapsedMs: null,
  reducedMotion: false,
  mode: "firstRun",
});
assert.equal(slowWait.waitingForApi, true);
assert.equal(slowWait.beatIndex, 0);
assert.equal(slowWait.progress, 0.185);
assert.ok(slowWait.breatheSeconds > 0);
assert.equal(slowWait.canSkip, false);

const slowHalf = timeline.computeTimelineState({
  elapsedMs: 1500 + 1100,
  durationMs: 3400,
  natalReady: true,
  readyAtElapsedMs: 1500,
  reducedMotion: false,
  mode: "firstRun",
});
assert.ok(slowHalf.progress > 0.58 && slowHalf.progress < 0.61, `Slow API midpoint compressed cleanly: ${slowHalf.progress}`);
assert.equal(slowHalf.shouldAutoComplete, false);

const slowDone = timeline.computeTimelineState({
  elapsedMs: 1500 + 2200 + 520,
  durationMs: 3400,
  natalReady: true,
  readyAtElapsedMs: 1500,
  reducedMotion: false,
  mode: "firstRun",
});
assert.equal(slowDone.progress, 1);
assert.equal(slowDone.shouldAutoComplete, true);

// Reduced motion completes immediately when natalReady
const rmWait = timeline.computeTimelineState({
  elapsedMs: 0,
  durationMs: 3400,
  natalReady: false,
  readyAtElapsedMs: null,
  reducedMotion: true,
  mode: "firstRun",
});
assert.equal(rmWait.shouldAutoComplete, false);

const rmReady = timeline.computeTimelineState({
  elapsedMs: 0,
  durationMs: 3400,
  natalReady: true,
  readyAtElapsedMs: 0,
  reducedMotion: true,
  mode: "firstRun",
});
assert.equal(rmReady.progress, 1);
assert.equal(rmReady.shouldAutoComplete, true);
assert.equal(rmReady.signatureVisible, true);

// Birth stamp formatting
assert.equal(
  timeline.formatBirthStamp({
    birthCity: "Amsterdam, Netherlands",
    birthDate: "1991-05-14",
    birthTime: "08:42:00",
    locale: "en",
  }),
  "Amsterdam · 14 May 1991 · 08:42",
);
assert.equal(
  timeline.formatBirthStamp({
    birthCity: "Utrecht, NL",
    birthDate: "1991-05-14",
    birthTime: "12:00",
    timeUnknown: true,
    locale: "nl",
  }),
  "Utrecht · 14 mei 1991",
);
assert.equal(timeline.formatBirthStamp({}), null);

// 2. Static & integration invariants
const component = read("src/components/FirstChartDrawing.tsx");
const css = read("src/components/FirstChartDrawing.css");
const profilePage = read("src/app/profile/page.tsx");
const tryPage = read("src/app/try/page.tsx");
const timelineSrc = read("src/lib/chartDrawingTimeline.ts");

assert.match(component, /export const FIRST_CHART_DRAWING_HOLD_MS = FIRST_RUN_DRAWING_DURATION_MS;/);
assert.match(component, /chart-field-notes\.css/);
assert.match(component, /SILHOUETTE_D/);
assert.match(component, /CURVE_BY_KEY/);
assert.match(component, /splitRoute/);
assert.match(component, /triggerHaptic/);
assert.match(component, /triggerNotificationHaptic/);
assert.match(component, /displayStrategyShort/);
assert.match(component, /displayAuthorityShort/);
assert.match(component, /if \(mode !== "firstRun"\) return;/, "Only firstRun mode mutates html[data-first-chart-drawing]");
assert.match(component, /t\("chart\.firstRun\.writing"\)/, "Preserves chart.firstRun.writing reference");
assert.doesNotMatch(component, /Math\.random\(/, "Zero Math.random in FirstChartDrawing.tsx");
assert.doesNotMatch(component, /[\u2013\u2014]/, "Zero em/en dashes in FirstChartDrawing.tsx");
assert.doesNotMatch(timelineSrc, /[\u2013\u2014]/, "Zero em/en dashes in chartDrawingTimeline.ts");
assert.doesNotMatch(component, /\b(?:bg-growth|border-growth|ring-growth|bg-energy|border-energy|bg-sunken|text-fg-secondary)\/\d+/, "No Tailwind slash-opacity on CSS-var tokens");

// Avoid Set spread ([...mySet]) under tsconfig without downlevelIteration
assert.doesNotMatch(component, /\[\.\.\.[a-zA-Z0-9_]*[Ss]et/, "No Set spread in FirstChartDrawing.tsx");
assert.doesNotMatch(timelineSrc, /\[\.\.\.[a-zA-Z0-9_]*[Ss]et/, "No Set spread in chartDrawingTimeline.ts");

assert.match(css, /html\[data-first-chart-drawing\] \.app-header/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
assert.match(css, /\.chart-v9\.first-chart-drawing/);

assert.match(profilePage, /<FirstChartDrawing[\s\S]*mode="firstRun"[\s\S]*chart=\{firstRunYouReveal/);
assert.match(profilePage, /birthStamp=\{formatBirthStamp\(/);

assert.match(tryPage, /REVEAL_HOLD_MS = TRY_REVEAL_DURATION_MS/);
assert.match(tryPage, /data-testid="try-drawing-stage"/);
assert.match(tryPage, /skipButtonTestId="try-skip-reveal"/);
assert.match(tryPage, /mode="try"/);
assert.match(tryPage, /prefers-reduced-motion:\s*reduce/);

// 3. EN/NL i18n parity and Human Design Nederlands copy rules
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

function extractMap(src) {
  const m = new Map();
  const re = /^\s*["']([^"']+)["']:\s*(?:"((?:\\"|[^"])*)"|'((?:\\'|[^'])*)'),?\s*$/gm;
  let hit;
  while ((hit = re.exec(src))) m.set(hit[1], hit[2] ?? hit[3] ?? "");
  return m;
}
const enMap = extractMap(en);
const nlMap = extractMap(nl);

const requiredKeys = [
  "chart.firstRun.writing",
  "chart.drawing.beat1Kicker",
  "chart.drawing.beat1Line",
  "chart.drawing.beat2Kicker",
  "chart.drawing.beat2Line",
  "chart.drawing.beat3Kicker",
  "chart.drawing.beat3Line",
  "chart.drawing.beat4Kicker",
  "chart.drawing.beat4Line",
  "chart.drawing.beat4ReflectorLine",
  "chart.drawing.beat5Kicker",
  "chart.drawing.beat5Line",
  "chart.drawing.waitingLine",
  "chart.drawing.continueCta",
  "chart.drawing.legendDesign",
  "chart.drawing.legendPersonality",
];
for (const k of requiredKeys) {
  assert.ok(enMap.has(k), `EN missing ${k}`);
  assert.ok(nlMap.has(k), `NL missing ${k}`);
  assert.doesNotMatch(enMap.get(k), /\b(free|gratis|kosteloos)\b/i, `EN ${k} must not promise free`);
  assert.doesNotMatch(nlMap.get(k), /\b(free|gratis|kosteloos)\b/i, `NL ${k} must not promise free`);
  assert.doesNotMatch(enMap.get(k), /[\u2013\u2014]/, `EN ${k} has em/en dash`);
  assert.doesNotMatch(nlMap.get(k), /[\u2013\u2014]/, `NL ${k} has em/en dash`);
  assert.doesNotMatch(nlMap.get(k), /\b(u|uw|uzelf)\b/i, `NL ${k} uses formal pronoun`);
  assert.doesNotMatch(nlMap.get(k), /zonnevlecht/i, `NL ${k} must use Solar Plexus`);
}

const keySet = (src) => new Set([...src.matchAll(/^\s*["']([^"']+)["']\s*:/gm)].map((m) => m[1]));
assert.equal(keySet(en).size, keySet(nl).size, "EN and NL total key counts stay equal");

console.log(`PASS assert-chart-generation-animation (${requiredKeys.length} keys, 64 mandala gates, 36 channels, EN/NL parity=${keySet(en).size})`);
