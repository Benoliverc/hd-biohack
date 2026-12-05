/**
 * Today's sky on the Chart (item 10).
 * Run: npx tsx scripts/assert-chart-today-sky.mjs
 *
 * Default is off (TODAY_SKY_DEFAULT_ON). The toggle is a normal-flow row in the
 * chart card: at 390 it sits under the authority line and the Today link, above
 * the figure, and on the desktop grid it stays in the left chart column.
 * Marks come only from an injected /transits/today overlay.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

globalThis.React = React;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const geom = await import("../src/lib/bodygraphGeometryV2.ts");
const skyLib = await import("../src/lib/chartTodaySky.ts");
const { ChartBodygraph } = await import("../src/components/ChartBodygraph.tsx");
const { I18nLocaleRoot } = await import("../src/lib/i18n/index.ts");

const render = (locale, props) =>
  renderToStaticMarkup(
    React.createElement(
      I18nLocaleRoot,
      { locale },
      React.createElement(ChartBodygraph, props),
    ),
  );

const NATAL = {
  definedCenters: ["Ajna", "Throat"],
  channels: [
    { gates: [17, 62], name: "Acceptance", centers: ["Ajna", "Throat"] },
    { gates: [1, 8], name: "Inspiration", centers: ["G", "Throat"] },
  ],
  activatedGates: [17, 62, 1],
  hangingGates: [{ held: 1, missing: 8, channel: "Inspiration" }],
  personalityGates: [17, 62],
  designGates: [1],
  typeName: "Projector",
  profile: "2/4",
  authority: "Emotional",
  definition: "Single",
};

const OVERLAY = {
  transit_gates: [8, 17, 64],
  bridged_channels: [{ gates: [1, 8], name: "Inspiration", centers: ["G", "Throat"] }],
  newly_defined_centers: ["Head"],
};

const TRANSIT_ONLY = {
  transit_gates: [47, 64],
  bridged_channels: [{ gates: [64, 47], name: "Abstraction" }],
  newly_defined_centers: ["Head"],
};

function pathTags(html) {
  return html.match(/<path\b[^>]*>/g) || [];
}

function curveCount(html, key) {
  return html.split(geom.CURVE_BY_KEY[key].d).length - 1;
}

assert.equal(skyLib.TODAY_SKY_DEFAULT_ON, false, "documented default is off");

const marks = skyLib.skyMarks(OVERLAY);
assert.deepEqual(marks.transitGates, [8, 17, 64]);
assert.deepEqual(
  marks.bridges.map((row) => row.key),
  ["1-8"],
);
assert.deepEqual(
  skyLib.skyMarks({ transit_gates: [8, 17, 64], bridged_channels: [] }).bridges,
  [],
  "a transit gate does not invent a bridge",
);
assert.deepEqual(
  skyLib.skyMarks({
    transit_gates: [1, 2],
    bridged_channels: [{ gates: [1, 2], name: "Not a channel" }],
  }).bridges,
  [],
  "a pair that is not a channel is not drawn",
);
assert.deepEqual(skyLib.skyMarks({ transit_gates: [99], bridged_channels: [] }).transitGates, []);
assert.deepEqual(skyLib.skyMarks(null), { transitGates: [], bridges: [] });
assert.deepEqual(
  skyLib.skyMarks(TRANSIT_ONLY).bridges.map((row) => row.key),
  ["47-64"],
);

const off = render("en", { ...NATAL, todaySky: OVERLAY });
assert.match(off, /data-today-sky="off"/);
assert.match(off, /data-today-sky-default="off"/);
assert.match(off, /data-testid="chart-today-sky-toggle"/);
assert.match(off, /role="switch"/);
assert.match(off, /aria-checked="false"/);
assert.match(off, /min-h-11/);
assert.doesNotMatch(off, /chart-today-sky-bridge/);
assert.doesNotMatch(off, /chart-today-sky-gate/);
assert.doesNotMatch(off, /always-on channel/);
assert.ok(off.includes(">17<") && off.includes(">62<") && off.includes(">1<"));
assert.ok(!/>8</.test(off), "transit gate 8 is hidden while Today's sky is off");
assert.ok(!/>64</.test(off), "transit gate 64 is hidden while Today's sky is off");
const offBridge = pathTags(off).filter((tag) => tag.includes(geom.CURVE_BY_KEY["17-62"].d));
assert.equal(offBridge.length, 1, "natal 17-62 stays one solid bridge with the layer off");
assert.match(offBridge[0], /class="chart-v9-bridge chart-v9-bridge-p"/);
assert.match(offBridge[0], /stroke-width="7\.5"/);
assert.match(off, /Open Head/, "Head stays an open natal center");
assert.doesNotMatch(off, /Sky bridge/);
assert.match(off, /Hanging gate/);
assert.match(off, /href="\/transits"/);

const on = render("en", { ...NATAL, todaySky: OVERLAY, todaySkyOn: true });
assert.match(on, /data-today-sky="on"/);
assert.match(on, /aria-checked="true"/);
assert.match(on, /data-testid="chart-today-sky-bridge-1-8"/);
assert.match(on, /data-testid="chart-today-sky-gate-8"/);
assert.match(on, /data-testid="chart-today-sky-gate-17"/);
assert.match(on, /data-testid="chart-today-sky-gate-64"/);
assert.doesNotMatch(on, /chart-today-sky-bridge-47-64/, "64 is a sky gate, not a bridge, unless the overlay says so");
assert.equal(curveCount(on, "47-64"), curveCount(off, "47-64"), "47-64 is not added when the overlay does not bridge it");
assert.equal(curveCount(on, "1-8"), curveCount(off, "1-8") + 1, "the sky bridge adds one full 1-8 path");
const skyPath = pathTags(on).find((tag) => tag.includes("chart-today-sky-bridge-1-8"));
assert.ok(skyPath, "sky bridge path exists");
assert.match(skyPath, /class="chart-v9-sky-channel"/);
assert.match(skyPath, new RegExp(`stroke-width="${skyLib.SKY_BRIDGE_WIDTH}"`));
assert.match(skyPath, new RegExp(`stroke-dasharray="${skyLib.SKY_BRIDGE_DASH}"`));
assert.match(skyPath, /stroke="var\(--v9-sage-stroke\)"/);
assert.doesNotMatch(skyPath, /chart-v9-bridge/);
assert.doesNotMatch(skyPath, /stroke-width="7\.5"/);
assert.doesNotMatch(skyPath, /stroke-dasharray="4 4"/);
assert.match(on, /Not an always-on channel in this chart/);
assert.match(on, /It is not an always-on channel in your chart/);
assert.match(on, /Sky bridge/);
assert.match(on, /Sky gate/);
assert.ok(on.includes(">8<") && on.includes(">64<"));
const natalOn = pathTags(on).filter((tag) => tag.includes(geom.CURVE_BY_KEY["17-62"].d));
assert.equal(natalOn.length, 1, "natal 17-62 is still one path with the layer on");
assert.match(natalOn[0], /class="chart-v9-bridge chart-v9-bridge-p"/);
assert.match(on, /Open Head/, "a newly defined center in the payload does not paint Head as natal definition");
const gate17 = [...on.matchAll(/>17</g)];
assert.equal(gate17.length, 1, "a natal gate that is also in the sky keeps one chip number");

const noBridge = render("en", {
  ...NATAL,
  todaySky: { transit_gates: [8], bridged_channels: [] },
  todaySkyOn: true,
});
assert.match(noBridge, /data-testid="chart-today-sky-gate-8"/);
assert.doesNotMatch(noBridge, /chart-today-sky-bridge/);
assert.equal(curveCount(noBridge, "1-8"), curveCount(off, "1-8"));

const otherBridge = render("en", { ...NATAL, todaySky: TRANSIT_ONLY, todaySkyOn: true });
assert.match(otherBridge, /data-testid="chart-today-sky-bridge-47-64"/);
assert.doesNotMatch(otherBridge, /chart-today-sky-bridge-1-8/);
assert.doesNotMatch(otherBridge, /chart-today-sky-gate-8/);
assert.match(otherBridge, /Not an always-on channel in this chart/);

const named = render("en", {
  ...NATAL,
  ownerName: "Kenji",
  todaySky: OVERLAY,
  todaySkyOn: true,
});
assert.match(named, /It is not an always-on channel in the chart of Kenji/);
assert.match(named, /Not a gate in the chart of Kenji unless a Personality or Design chip is already there/);

const nl = render("nl", { ...NATAL, todaySky: OVERLAY, todaySkyOn: true });
assert.match(nl, /Sky bridge/);
assert.match(nl, /Sky gate/);
assert.match(nl, /Today(?:'|&#x27;)s sky/);
assert.match(nl, /Het is geen kanaal dat altijd aanstaat in je chart/);
assert.match(nl, /Geen kanaal dat altijd aanstaat in deze chart/);
const nlCopy = skyLib.todaySkyCopy("nl");
const nlBlob = Object.values(nlCopy)
  .map((value) => (typeof value === "function" ? value(8) + value({ a: 1, b: 8, key: "1-8", name: "Inspiration" }) : value))
  .join("\n");
assert.match(nlBlob, /je chart/);
assert.doesNotMatch(nlBlob, /(^|[^A-Za-zÀ-ÿ])(u|uw)([^A-Za-zÀ-ÿ]|$)/);
assert.doesNotMatch(nlBlob, /\u2013|\u2014/);

const empty = render("en", { ...NATAL, todaySky: { transit_gates: [], bridged_channels: [] }, todaySkyOn: true, todaySkyStatus: "ready" });
assert.match(empty, /data-testid="chart-today-sky-note"/);
assert.match(empty, /No sky gates or sky bridges on this chart right now/);
assert.doesNotMatch(empty, /chart-today-sky-bridge|chart-today-sky-gate/);
assert.doesNotMatch(empty, /Sky bridge/);

const needsSaved = render("en", { ...NATAL, todaySky: OVERLAY, todaySkyOn: true, todaySkyStatus: "unavailable" });
assert.match(needsSaved, /Today(?:'|&#x27;)s sky needs a saved chart/);
assert.doesNotMatch(needsSaved, /chart-today-sky-bridge|chart-today-sky-gate/);

const loading = render("en", { ...NATAL, todaySky: OVERLAY, todaySkyOn: true, todaySkyStatus: "loading" });
assert.match(loading, /Loading today(?:'|&#x27;)s sky/);
assert.doesNotMatch(loading, /chart-today-sky-bridge/);

const failed = render("en", { ...NATAL, todaySky: null, todaySkyOn: true, todaySkyStatus: "error" });
assert.match(failed, /Today(?:'|&#x27;)s sky did not load\. This chart is still the natal chart/);
assert.doesNotMatch(failed, /chart-today-sky-gate/);

const body = read("src/components/ChartBodygraph.tsx");
const between = body.slice(body.indexOf("styles.sub"), body.indexOf("styles.figure"));
assert.match(between, /chart-today-sky-toggle/);
assert.match(between, /min-h-11/);
assert.match(between, /className="mt-2 flex max-w-full"/, "the toggle row is normal flow, not a floating layer");
const subOnly = between.slice(0, between.indexOf("</p>"));
assert.match(subOnly, /href="\/transits"/);
assert.doesNotMatch(subOnly, /chart-today-sky-toggle/, "the toggle is not inside the nowrap authority row");
assert.match(body, /TODAY_SKY_DEFAULT_ON/);
assert.doesNotMatch(body, /animation:/);
assert.doesNotMatch(body.slice(body.indexOf("chart-v9-sky-channel")), /chart-v9-bridge/);

const profile = read("src/app/profile/page.tsx");
const card = profile.slice(profile.indexOf('id="bodygraph"'), profile.indexOf('id="snapshot"'));
assert.match(card, /todaySky=\{skyOverlayForChart\}/);
assert.match(card, /todaySkyStatus=\{skyStatusForChart\}/);
assert.match(card, /todaySkyChartKey=\{chartNavKey\}/);
assert.match(profile, /lg:grid-cols-\[minmax\(0,640px\)_minmax\(0,1fr\)\]/);
assert.doesNotMatch(profile.slice(0, profile.indexOf('id="bodygraph"')), /todaySky=\{skyOverlayForChart\}/);
assert.match(profile, /api\s*\n\s*\.transitsToday\(todaySkyChartId\)/);
assert.doesNotMatch(profile, /transitsToday\([^)]*userId/);
assert.match(profile, /viewMode === "saved" && editingChartId != null/);

const pkg = read("package.json");
assert.equal(pkg.split('"assert:chart-today-sky"').length - 1, 1);
const ids = [...pkg.matchAll(/"(assert:[^"]+)"/g)].map((match) => match[1]);
assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), []);

const css = read("src/app/profile/chart-field-notes.css");
assert.equal(sha(css), "f0b11079ff6cb566cafa6f77ed90e31fc310e45f9904208d274e78fff0d5d23c");
assert.equal(sha(read("src/components/BodyGraph.tsx")), "8f9380005b90a2b6e34190650a599c248d79e84e13c99e15ea9086d5b3dd2da8");
assert.equal(sha(read("src/lib/bodygraphGeometry.ts")), "cc8c5433776ee2e8758f95f868597a5821f8077eec8a92ec7bcb6cad15f1b743");
assert.equal(sha(read("src/lib/bodygraphGeometryV2.ts")), "2e21789f16656487f39876bddcf5ad6ca0fea372e1e9aa9e03f1a1f795725d02");
assert.equal(sha(read("src/lib/bodygraphSilhouetteV2.ts")), "e27e9339e69eff86caffa085f206323973dcdc18efc5f14c4a88ef8dd94106bf");
assert.doesNotMatch(css, /chart-v9-sky-channel/);

const fresh = [
  "src/lib/chartTodaySky.ts",
  "scripts/assert-chart-today-sky.mjs",
];
for (const rel of fresh) {
  assert.doesNotMatch(read(rel), /\u2013|\u2014/, `${rel} has no typographic dash`);
}

console.log("PASS assert-chart-today-sky: default off, natal marks hold, sky marks follow the overlay only.");
