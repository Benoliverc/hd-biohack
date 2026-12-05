/**
 * Incarnation Cross and complete Variables (Digestion, Perspective, Motivation, arrows).
 * Run: npx tsx scripts/assert-chart-incarnation-cross-variables.mjs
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
const repo = join(root, "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const backendCatalog = JSON.parse(readFileSync(join(repo, "backend/app/hd/incarnation_cross_catalog.json"), "utf8"));
const frontendCatalog = JSON.parse(read("src/lib/incarnationCrossCatalog.json"));
const backendNames = JSON.parse(readFileSync(join(repo, "backend/app/hd/variable_names.json"), "utf8"));
const frontendNames = JSON.parse(read("src/lib/variableNames.json"));
assert.deepEqual(frontendCatalog, backendCatalog, "cross catalog lockstep");
assert.deepEqual(frontendNames, backendNames, "variable name lockstep");
assert.equal(backendCatalog.length, 192);
assert.deepEqual(
  [...new Set(backendCatalog.map((row) => row.angle))].sort(),
  ["Juxtaposition", "Left Angle", "Right Angle"],
);
assert.deepEqual(backendNames.digestion, ["Appetite", "Taste", "Thirst", "Touch", "Sound", "Light"]);
assert.deepEqual(backendNames.perspective, ["Personal", "Possibility", "Power", "Wanting", "Probability", "Communion"]);
assert.deepEqual(backendNames.motivation, ["Fear", "Hope", "Desire", "Need", "Guilt", "Innocence"]);
assert.equal(backendCatalog.filter((row) => row.angle === "Right Angle").length, 64);
assert.equal(backendCatalog.filter((row) => row.angle === "Juxtaposition").length, 64);
assert.equal(backendCatalog.filter((row) => row.angle === "Left Angle").length, 64);

const crosses = await import("../src/lib/incarnationCross.ts");
const variables = await import("../src/lib/chartVariables.ts");
const copy = await import("../src/lib/chartLiteracyCopy.ts");
const env = await import("../src/lib/essays/snapshotEnvironmentCopy.ts");
assert.deepEqual([...variables.DIGESTION_NAMES], backendNames.digestion);
assert.deepEqual([...variables.PERSPECTIVE_NAMES], backendNames.perspective);
assert.deepEqual([...variables.MOTIVATION_NAMES], backendNames.motivation);
assert.deepEqual([...env.ENVIRONMENT_NAMES], ["Caves", "Markets", "Workshops", "Mountains", "Valleys", "Shores"]);
assert.equal(
  sha(JSON.stringify([env.SNAPSHOT_ENVIRONMENT_COPY, env.SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT, env.SNAPSHOT_ENVIRONMENT_APPROX_MARKER])),
  "26ac33e2b672cf7c192fa8fd221db963ee2c4744585957286a3104eb56270a7a",
  "Environment copy stays IDENT",
);
assert.equal(
  sha(JSON.stringify(env.SNAPSHOT_ENVIRONMENT_OTHER_COPY)),
  "f7940aac236226554deca3eea164bdec9598298ba780d8051839ac0804b56e32",
);

const words = (s) => s.trim().split(/\s+/).length;
const DASH = /[\u2013\u2014]/;
const { execSync } = await import("node:child_process");
const newFiles = [
  "src/lib/incarnationCross.ts",
  "src/lib/incarnationCrossCatalog.json",
  "src/lib/chartVariables.ts",
  "src/lib/variableNames.json",
  "src/lib/chartLiteracyCopy.ts",
  "src/components/ChartSnapshotLiteracy.tsx",
];
for (const rel of newFiles) {
  const text = read(rel);
  assert.doesNotMatch(text, DASH, `${rel} has a typographic dash`);
  assert.doesNotMatch(text, /\b(Inner Vision|Cognition|inner_vision|cognition)\b/i, `${rel} adds no fifth variable`);
}
const diff = execSync(
  "git diff -U0 -- frontend/src/components/ChartBodygraph.tsx frontend/src/components/ChartDeepDive.tsx frontend/src/app/profile/page.tsx",
  { cwd: repo, encoding: "utf8" },
);
const added = diff.split("\n").filter((line) => line.startsWith("+") && !line.startsWith("+++")).join("\n");
assert.doesNotMatch(added, DASH, "added lines have a typographic dash");
assert.doesNotMatch(added, /\b(Inner Vision|Cognition|inner_vision|cognition)\b/i, "added lines add no fifth variable");

const nlYou = [];
const nlOther = [];
const enOther = [];
for (const angle of ["Right Angle", "Juxtaposition", "Left Angle"]) {
  for (const locale of ["en", "nl"]) {
    const you = copy.incarnationCrossLiteracy(angle, locale);
    const other = copy.incarnationCrossLiteracy(angle, locale, "Juno");
    assert.ok(words(you) <= 80 && you.length <= 500, `${angle} ${locale}`);
    assert.ok(you.includes(angle), `${locale} names the angle`);
    assert.ok(other.includes("Juno") && other.includes(angle));
    assert.doesNotMatch(you, DASH);
    assert.doesNotMatch(other, DASH);
    if (locale === "nl") {
      nlYou.push(you);
      nlOther.push(other);
      assert.notEqual(you, copy.incarnationCrossLiteracy(angle, "en"));
    } else {
      enOther.push(other);
    }
  }
}
for (const [kind, names, fn] of [
  ["digestion", variables.DIGESTION_NAMES, copy.digestionLiteracy],
  ["perspective", variables.PERSPECTIVE_NAMES, copy.perspectiveLiteracy],
  ["motivation", variables.MOTIVATION_NAMES, copy.motivationLiteracy],
]) {
  for (const name of names) {
    for (const locale of ["en", "nl"]) {
      const you = fn(name, locale);
      const other = fn(name, locale, "Juno");
      assert.ok(words(you) <= 80 && you.length <= 500, `${kind} ${name} ${locale}`);
      assert.ok(you.startsWith(`${name}:`), `${kind} keeps the English value`);
      assert.ok(other.includes("Juno") && other.startsWith(`${name}:`));
      if (locale === "nl") {
        nlYou.push(you);
        nlOther.push(other);
        assert.notEqual(you, fn(name, "en"));
      } else enOther.push(other);
    }
  }
}
for (const text of nlYou) assert.match(text, /\b(je|jij)\b/, `nl je: ${text}`);
for (const text of [...nlYou, ...nlOther]) assert.doesNotMatch(text, /\b(u|uw)\b/i, `nl formal: ${text}`);
for (const text of nlOther) assert.doesNotMatch(text, /\b(je|jij|jou|jouw)\b/i, `nl other: ${text}`);
for (const text of enOther) assert.doesNotMatch(text, /\b(you|your|you're)\b/i, `en other: ${text}`);

function crossPayload(row, lines) {
  const [pLine, eLine, dSunLine, dEarthLine] = lines;
  return {
    key: row.key,
    name: row.name,
    angle: row.angle,
    personality_sun: { gate: row.personality_sun, line: pLine },
    personality_earth: { gate: row.personality_earth, line: eLine },
    design_sun: { gate: row.design_sun, line: dSunLine },
    design_earth: { gate: row.design_earth, line: dEarthLine },
    shorthand: `${row.personality_sun}/${row.personality_earth} | ${row.design_sun}/${row.design_earth}`,
  };
}
const right = backendCatalog.find((row) => row.key === "right:1/2|7/13");
const fixed = backendCatalog.find((row) => row.key === "juxtaposition:1/2|4/49");
const left = backendCatalog.find((row) => row.key === "left:12/11|25/46");
assert.equal(right.name, "Right Angle Cross of the Sphinx");
assert.equal(fixed.name, "Juxtaposition Cross of Self-Expression");
assert.equal(left.name, "Left Angle Cross of Education");

const { ChartSnapshotLiteracy } = await import("../src/components/ChartSnapshotLiteracy.tsx");
const { ChartBodygraph } = await import("../src/components/ChartBodygraph.tsx");
const { ChartDeepDive } = await import("../src/components/ChartDeepDive.tsx");
const { I18nProvider } = await import("../src/lib/i18n/index.ts");

function renderSnapshot(cross, locale, personName, timeUnknown = false) {
  const chart = {
    incarnation_cross: cross,
    digestion: "Appetite",
    digestion_orientation: "left",
    perspective: "Communion",
    perspective_orientation: "right",
    motivation: "Hope",
    motivation_orientation: "left",
    environment: "Workshops",
    environment_orientation: "right",
  };
  return renderToStaticMarkup(
    React.createElement(ChartSnapshotLiteracy, { chart, locale, personName, timeUnknown }),
  );
}

for (const [row, lines, shorthand] of [
  [right, [1, 1, 3, 3], "1/2 | 7/13"],
  [fixed, [4, 4, 1, 1], "1/2 | 4/49"],
  [left, [5, 5, 1, 1], "12/11 | 25/46"],
]) {
  const payload = crossPayload(row, lines);
  for (const locale of ["en", "nl"]) {
    const html = renderSnapshot(payload, locale);
    assert.match(html, /data-testid="snapshot-incarnation-cross"/);
    assert.ok(html.includes(row.name), row.name);
    assert.ok(html.includes(shorthand));
    assert.ok(html.includes(`Angle: ${row.angle}`));
    assert.match(html, /data-testid="snapshot-digestion"/);
    assert.match(html, /data-testid="snapshot-perspective"/);
    assert.match(html, /data-testid="snapshot-motivation"/);
    assert.ok(html.includes(`Digestion: ${locale === "nl" ? "" : ""}`) || html.includes("Digestion:"));
    assert.ok(html.includes(">Digestion:</span>"));
    assert.ok(html.includes("Appetite"));
    assert.ok(html.includes("Communion"));
    assert.ok(html.includes("Hope"));
    assert.equal(html.includes("Workshops"), false, "Environment value stays on its own row");
    assert.doesNotMatch(html, /Read more in Deep dive|Lees meer in Deep dive/);
  }
  const other = renderSnapshot(payload, "nl", "Juno");
  assert.ok(other.includes("Juno"));
  assert.doesNotMatch(other, /\b(je|jij|u|uw)\b/i);
}

const approx = renderSnapshot(crossPayload(right, [1, 1, 3, 3]), "en", undefined, true);
assert.match(approx, /data-testid="snapshot-digestion-approx-caveat"/);
assert.ok(approx.includes("Appetite (approximate)"));
assert.ok(approx.indexOf("snapshot-digestion-approx-caveat") < approx.indexOf("snapshot-digestion-copy"));
const approxNl = renderSnapshot(crossPayload(right, [1, 1, 3, 3]), "nl", undefined, true);
assert.ok(approxNl.includes("Hope (ongeveer)"));
assert.ok(approxNl.includes("dit Motivation is ongeveer"));

const arrows = renderToStaticMarkup(
  React.createElement(I18nProvider, { accountLocale: "en" },
    React.createElement(ChartBodygraph, {
      definedCenters: ["Sacral"],
      channels: [],
      typeName: "Generator",
      profile: "1/3",
      authority: "Sacral",
      definition: "Single",
      crossLabel: "Right Angle Cross of the Sphinx · 1/2 | 7/13",
      variableArrows: { digestion: "left", environment: "right", perspective: "left", motivation: "right" },
    }),
  ),
);
assert.match(arrows, /data-testid="chart-header-cross"/);
assert.ok(arrows.includes("Right Angle Cross of the Sphinx · 1/2 | 7/13"));
assert.match(arrows, /data-testid="chart-variable-arrows"/);
assert.match(arrows, /aria-label="Design Digestion, pointing left"/);
assert.match(arrows, /aria-label="Design Environment, pointing right"/);
assert.match(arrows, /aria-label="Personality Perspective, pointing left"/);
assert.match(arrows, /aria-label="Personality Motivation, pointing right"/);
assert.ok(arrows.includes("Generator"));
assert.ok(arrows.includes("1/3"));
const quiet = renderToStaticMarkup(
  React.createElement(I18nProvider, { accountLocale: "en" },
    React.createElement(ChartBodygraph, {
      definedCenters: [],
      channels: [],
      typeName: "Generator",
      profile: "2/4",
    }),
  ),
);
assert.doesNotMatch(quiet, /chart-header-cross|chart-variable-arrows/);

const deep = renderToStaticMarkup(
  React.createElement(I18nProvider, { accountLocale: "en" },
    React.createElement(ChartDeepDive, {
      chart: {
        incarnation_cross: crossPayload(left, [5, 5, 1, 1]),
        type: "Generator",
        profile: "5/1",
        strategy: "To Respond",
        authority: "Sacral",
        definition: "Single",
        defined_centers: [],
        channels: [],
        activated_gates: [],
      },
      personality: [],
      design: [],
    }),
  ),
);
assert.match(deep, /data-testid="deep-dive-incarnation-cross"/);
assert.ok(deep.includes("Left Angle Cross of Education"));
assert.ok(deep.includes("12/11 | 25/46"));
assert.ok(deep.includes("Angle: Left Angle"));
assert.ok(deep.includes("Personality Sun 12.5"));

const deepDiveSrc = read("src/components/ChartDeepDive.tsx");
assert.match(deepDiveSrc, /id="deep-dive-incarnation-cross"/);
assert.doesNotMatch(deepDiveSrc, /environment/i);
assert.doesNotMatch(deepDiveSrc, /snapshotPersonName|OTHER_COPY/);
const profile = read("src/app/profile/page.tsx");
const snapshot = profile.slice(profile.indexOf('id="snapshot"'), profile.indexOf("<ChartDeepDive"));
assert.equal((snapshot.match(/<ChartDisclosure/g) ?? []).length, 5, "page still has the five original disclosures");
assert.ok(snapshot.includes("<ChartSnapshotLiteracy"));
assert.ok(snapshot.indexOf("<ChartSnapshotLiteracy") < snapshot.indexOf('testId="snapshot-environment"'));
assert.match(profile, /crossLabel=\{chartHeaderCross\(chart\)/);
assert.match(profile, /variableArrows=\{variableArrowsFromChart\(chart\)/);

console.log("PASS assert-chart-incarnation-cross-variables");
