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
const gateMeanings = await import("../src/lib/incarnationCrossGateMeanings.ts");
const env = await import("../src/lib/essays/snapshotEnvironmentCopy.ts");
assert.deepEqual([...variables.DIGESTION_NAMES], backendNames.digestion);
assert.deepEqual([...variables.PERSPECTIVE_NAMES], backendNames.perspective);
assert.deepEqual([...variables.MOTIVATION_NAMES], backendNames.motivation);
assert.deepEqual([...env.ENVIRONMENT_NAMES], ["Caves", "Markets", "Workshops", "Mountains", "Valleys", "Shores"]);
assert.equal(
  sha(JSON.stringify([env.SNAPSHOT_ENVIRONMENT_COPY, env.SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT, env.SNAPSHOT_ENVIRONMENT_APPROX_MARKER])),
  "e89374ef1dc7d5c59317600e9390dc1cb0b97ac5af7c25edf94fc23e5d323e03",
  "Environment copy stays IDENT",
);
assert.equal(
  sha(JSON.stringify(env.SNAPSHOT_ENVIRONMENT_OTHER_COPY)),
  "391a8cda7b450d296d867c1a14bc689983b9a9cdf00a5888497228749744266c",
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
  "src/lib/incarnationCrossGateMeanings.ts",
  "src/components/ChartSnapshotLiteracy.tsx",
  "src/lib/essays/deepDiveIncarnationCrossPack.ts",
  "src/lib/essays/deepDiveCrossEssays/left-55-59_9-16.json",
  "src/lib/essays/deepDiveCrossEssays/left-59-55_16-9.json",
  "src/lib/essays/deepDiveQuarterEssays.ts",
  "src/lib/essays/deepDiveQuarterEssays/initiation.json",
  "src/lib/essays/deepDiveQuarterEssays/civilization.json",
  "src/lib/essays/deepDiveQuarterEssays/duality.json",
  "src/lib/essays/deepDiveQuarterEssays/mutation.json",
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

const byGate = new Map(gateMeanings.CROSS_GATE_MEANINGS.map((row) => [row.gate, row]));
assert.equal(byGate.size, 64);
assert.deepEqual([...byGate.keys()].sort((a, b) => a - b), Array.from({ length: 64 }, (_, i) => i + 1));
assert.equal(
  byGate.get(7).nl.startsWith("Deze gate gaat over het goede voorbeeld geven"),
  true,
  "gate 7 Dutch meaning",
);
for (const [gate, sentence] of [
  [9, "This gate is about focus: staying with one small thing long enough for it to matter."],
  [16, "This gate is about skills: the enthusiasm to practice, and to bring what you know out into the world."],
  [55, "This gate is about spirit: the changing mood that tells you when life feels full, and when it does not."],
  [59, "This gate is about closeness: the life force that wants to meet another person and take the wall down between you."],
]) {
  assert.equal(byGate.get(gate).en, sentence, `specimen meaning ${gate}`);
}
assert.doesNotMatch(read("src/lib/chartLiteracyCopy.ts"), /gateCue|todaySoul/);
assert.doesNotMatch(read("src/lib/incarnationCrossGateMeanings.ts"), /gateCue|todaySoul|transpersonal|Poort|Sphinx/);
assert.doesNotMatch(read("src/lib/chartLiteracyCopy.ts"), /Sphinx/);

const ANGLE_YOU = {
  "Right Angle": {
    en: "Because this is a Right Angle Cross, the theme plays out mostly on your own path. Other people matter, but they are not the main way it unfolds.",
    nl: "Omdat dit een Right Angle Cross is, speelt het thema zich vooral af op je eigen pad. Andere mensen doen ertoe, maar zij zijn niet de hoofdweg waarop het zich ontvouwt.",
  },
  Juxtaposition: {
    en: "Because this is a Juxtaposition Cross, the theme stays steady. You tend to hold it in the same way, and that consistency is part of the point.",
    nl: "Omdat dit een Juxtaposition Cross is, blijft het thema stabiel. Je houdt het meestal op dezelfde manier vast, en die consistentie is deel van het punt.",
  },
  "Left Angle": {
    en: "Because this is a Left Angle Cross, this theme comes alive with other people. You meet it in relationship, not only on your own.",
    nl: "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen. Je ontmoet het in relatie, niet alleen op jezelf.",
  },
};
const ANGLE_OTHER = {
  "Right Angle": {
    en: "Because this is a Right Angle Cross, the theme plays out mostly on Juno's own path. Other people matter, but they are not the main way it unfolds for Juno.",
    nl: "Omdat dit een Right Angle Cross is, speelt het thema zich vooral af op het eigen pad van Juno. Andere mensen doen ertoe, maar zij zijn niet de hoofdweg waarop het zich voor Juno ontvouwt.",
  },
  Juxtaposition: {
    en: "Because this is a Juxtaposition Cross, the theme stays steady. Juno tends to hold it in the same way, and that consistency is part of the point.",
    nl: "Omdat dit een Juxtaposition Cross is, blijft het thema stabiel. Juno houdt het meestal op dezelfde manier vast, en die consistentie is deel van het punt.",
  },
  "Left Angle": {
    en: "Because this is a Left Angle Cross, this theme comes alive with other people. Juno meets it in relationship, not only alone.",
    nl: "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen. Juno ontmoet het in relatie, niet alleen op zichzelf.",
  },
};
const APOSTROPHE = /[\u2018\u2019\u201C\u201D]/;

function deepGates(row) {
  return {
    personalitySun: row.personality_sun,
    personalityEarth: row.personality_earth,
    designSun: row.design_sun,
    designEarth: row.design_earth,
  };
}

function deepResidue(paragraphs, locale, crossName, gateNumbers, personName) {
  const pieces = [crossName];
  if (personName) pieces.push(personName);
  for (const gate of gateNumbers) {
    const row = byGate.get(gate);
    pieces.push(row.shortName, row[locale]);
  }
  pieces.sort((a, b) => b.length - a.length);
  let text = paragraphs.join("\n");
  for (const piece of pieces) text = text.split(piece).join("");
  const numbers = [...gateNumbers].map(String).sort((a, b) => b.length - a.length);
  for (const n of numbers) text = text.split(`Gate ${n}`).join("Gate");
  return text.replace(/\s+/g, " ").trim();
}

const residues = new Map();
for (const row of backendCatalog) {
  const gates = deepGates(row);
  const gateNumbers = [row.personality_sun, row.personality_earth, row.design_sun, row.design_earth];
  for (const locale of ["en", "nl"]) {
    for (const personName of [undefined, "Juno"]) {
      const paragraphs = copy.incarnationCrossDeepDiveParagraphs(row.name, row.angle, gates, locale, personName);
      assert.ok(Array.isArray(paragraphs) && paragraphs.length === 6, `${row.key} ${locale}`);
      const joined = paragraphs.join(" ");
      assert.ok(
        words(joined) <= 280 && joined.length <= 1800,
        `${row.name} ${locale} ${personName ?? "you"} words=${words(joined)} chars=${joined.length}`,
      );
      assert.doesNotMatch(joined, DASH);
      assert.doesNotMatch(joined, APOSTROPHE);
      assert.doesNotMatch(joined, /transpersonal/i);
      assert.doesNotMatch(joined, /\b(today|transit|transits|sky)\b/i);
      assert.ok(joined.includes(row.name), row.name);
      assert.ok(joined.includes(row.angle), row.angle);
      assert.equal(paragraphs[5], (personName ? ANGLE_OTHER : ANGLE_YOU)[row.angle][locale]);
      const corners = [
        [1, row.personality_sun, "Personality Sun"],
        [2, row.personality_earth, "Personality Earth"],
        [3, row.design_sun, "Design Sun"],
        [4, row.design_earth, "Design Earth"],
      ];
      for (const [index, gate, label] of corners) {
        const meaning = byGate.get(gate);
        assert.ok(paragraphs[0].includes(`Gate ${gate} (${meaning.shortName})`), `${row.key} intro ${gate}`);
        assert.ok(paragraphs[index].startsWith(`${label}, Gate ${gate},`), `${row.key} ${label}`);
        assert.ok(paragraphs[index].endsWith(meaning[locale]), `${row.key} ${label} meaning`);
      }
      if (locale === "nl") {
        // You-voice frames always use je. Other-person frames use the name, and a
        // meaning sentence stays in je/jij only when that locked sentence has it.
        if (!personName) assert.match(joined, /\b(je|jij)\b/);
        assert.doesNotMatch(joined, /\b(u|uw)\b/i);
        assert.doesNotMatch(joined, /Poort|poort/);
      }
      if (personName) assert.ok(joined.includes(personName));
      const key = `${row.angle}|${locale}|${personName ? "other" : "you"}`;
      const residue = deepResidue(paragraphs, locale, row.name, gateNumbers, personName);
      const prior = residues.get(key);
      if (prior === undefined) residues.set(key, residue);
      else assert.equal(residue, prior, `${row.key} adds no unique per-Cross sentence`);
    }
  }
}

const spirit = backendCatalog.find((row) => row.key === "left:55/59|9/16");
assert.equal(spirit.name, "Left Angle Cross of Spirit");
assert.deepEqual(
  copy.incarnationCrossDeepDiveParagraphs(spirit.name, spirit.angle, deepGates(spirit), "en"),
  [
    "This is your Incarnation Cross, the Left Angle Cross of Spirit. It is the through-line of your life, written in four gates: Gate 55 (Spirit), Gate 59 (Sexuality), Gate 9 (Focus), and Gate 16 (Skills).",
    "Personality Sun, Gate 55, is the part of that story you can usually name and talk about. This gate is about spirit: the changing mood that tells you when life feels full, and when it does not.",
    "Personality Earth, Gate 59, is what keeps you steady when that story gets loud. This gate is about closeness: the life force that wants to meet another person and take the wall down between you.",
    "Design Sun, Gate 9, is the same story in your body, often before you have words for it. This gate is about focus: staying with one small thing long enough for it to matter.",
    "Design Earth, Gate 16, is the quiet support underneath. This gate is about skills: the enthusiasm to practice, and to bring what you know out into the world.",
    "Because this is a Left Angle Cross, this theme comes alive with other people. You meet it in relationship, not only on your own.",
  ],
);
assert.deepEqual(
  copy.incarnationCrossDeepDiveParagraphs(spirit.name, spirit.angle, deepGates(spirit), "nl"),
  [
    "Dit is je Incarnation Cross, de Left Angle Cross of Spirit. Het is de rode draad van je leven, geschreven in vier gates: Gate 55 (Spirit), Gate 59 (Sexuality), Gate 9 (Focus) en Gate 16 (Skills).",
    "Personality Sun, Gate 55, is het deel van dat verhaal dat je meestal kunt benoemen en bespreken. Deze gate gaat over spirit: de wisselende stemming die je vertelt wanneer het leven vol voelt, en wanneer niet.",
    "Personality Earth, Gate 59, is wat je stabiel houdt wanneer dat verhaal hard wordt. Deze gate gaat over nabijheid: de levenskracht die een ander mens wil ontmoeten en de muur tussen jullie wil laten zakken.",
    "Design Sun, Gate 9, is hetzelfde verhaal in je lichaam, vaak voordat je er woorden voor hebt. Deze gate gaat over focus: lang genoeg bij een klein ding blijven zodat het ertoe doet.",
    "Design Earth, Gate 16, is de stille steun eronder. Deze gate gaat over skills: het enthousiasme om te oefenen, en om wat je weet de wereld in te brengen.",
    "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen. Je ontmoet het in relatie, niet alleen op jezelf.",
  ],
);
assert.deepEqual(
  copy.incarnationCrossDeepDiveParagraphs(spirit.name, spirit.angle, deepGates(spirit), "en", "Juno"),
  [
    "This is Juno's Incarnation Cross, the Left Angle Cross of Spirit. It is the through-line of Juno's life, written in four gates: Gate 55 (Spirit), Gate 59 (Sexuality), Gate 9 (Focus), and Gate 16 (Skills).",
    "Personality Sun, Gate 55, is the part of that story Juno can usually name and talk about. This gate is about spirit: the changing mood that tells you when life feels full, and when it does not.",
    "Personality Earth, Gate 59, is what keeps Juno steady when that story gets loud. This gate is about closeness: the life force that wants to meet another person and take the wall down between you.",
    "Design Sun, Gate 9, is the same story in Juno's body, often before Juno has words for it. This gate is about focus: staying with one small thing long enough for it to matter.",
    "Design Earth, Gate 16, is the quiet support underneath for Juno. This gate is about skills: the enthusiasm to practice, and to bring what you know out into the world.",
    "Because this is a Left Angle Cross, this theme comes alive with other people. Juno meets it in relationship, not only alone.",
  ],
);
assert.deepEqual(
  copy.incarnationCrossDeepDiveParagraphs(spirit.name, spirit.angle, deepGates(spirit), "nl", "Juno"),
  [
    "Dit is het Incarnation Cross van Juno, de Left Angle Cross of Spirit. Het is de rode draad van het leven van Juno, geschreven in vier gates: Gate 55 (Spirit), Gate 59 (Sexuality), Gate 9 (Focus) en Gate 16 (Skills).",
    "Personality Sun, Gate 55, is het deel van dat verhaal dat Juno meestal kan benoemen en bespreken. Deze gate gaat over spirit: de wisselende stemming die je vertelt wanneer het leven vol voelt, en wanneer niet.",
    "Personality Earth, Gate 59, is wat Juno stabiel houdt wanneer dat verhaal hard wordt. Deze gate gaat over nabijheid: de levenskracht die een ander mens wil ontmoeten en de muur tussen jullie wil laten zakken.",
    "Design Sun, Gate 9, is hetzelfde verhaal in het lichaam van Juno, vaak voordat Juno er woorden voor heeft. Deze gate gaat over focus: lang genoeg bij een klein ding blijven zodat het ertoe doet.",
    "Design Earth, Gate 16, is de stille steun eronder voor Juno. Deze gate gaat over skills: het enthousiasme om te oefenen, en om wat je weet de wereld in te brengen.",
    "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen. Juno ontmoet het in relatie, niet alleen op zichzelf.",
  ],
);
for (const key of ["right:1/2|7/13", "juxtaposition:1/2|4/49", "left:55/59|9/16"]) {
  const row = backendCatalog.find((item) => item.key === key);
  for (const personName of [undefined, "Juno"]) {
    const joined = copy.incarnationCrossDeepDiveParagraphs(row.name, row.angle, deepGates(row), "nl", personName).join(" ");
    assert.match(joined, /\b(je|jij)\b/, `${key} ${personName ?? "you"} uses je/jij`);
    if (personName) assert.ok(joined.includes(personName));
  }
}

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
const { I18nProvider, I18nLocaleRoot } = await import("../src/lib/i18n/index.ts");
const essays = await import("../src/lib/essays/deepDiveIncarnationCrossPack.ts");
const quarters = await import("../src/lib/essays/deepDiveQuarterEssays.ts");
const { displayCenter } = await import("../src/lib/hdCopy.ts");
const { GATE_TO_CENTER } = await import("../src/lib/bodygraphGeometryV2.ts");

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
    const digestionLabel = locale === "nl" ? "Spijsvertering" : "Digestion";
    assert.ok(html.includes(`${digestionLabel}:`));
    assert.ok(html.includes(`>${digestionLabel}:</span>`));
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
assert.ok(approxNl.includes("deze motivatie is ongeveer"));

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

function sliceTestId(html, testId) {
  const marker = `data-testid="${testId}"`;
  const at = html.indexOf(marker);
  assert.ok(at >= 0, testId);
  assert.equal(html.lastIndexOf(marker), at, `${testId} is on the wrapper only`);
  const start = html.lastIndexOf("<", at);
  const tag = /^<([A-Za-z0-9]+)/.exec(html.slice(start))[1];
  assert.notEqual(tag, "p", `${testId} is not a single paragraph`);
  const re = new RegExp(`<${tag}\\b|</${tag}>`, "g");
  re.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = re.exec(html))) {
    depth += match[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(start, match.index + match[0].length);
  }
  assert.fail(`unclosed ${testId}`);
}

const gatesHtml = sliceTestId(deep, "deep-dive-incarnation-cross-gates");
const gateRows = [...gatesHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => match[1]);
assert.deepEqual(gateRows, [
  "Personality Sun 12.5",
  "Personality Earth 11.5",
  "Design Sun 25.1",
  "Design Earth 46.1",
]);
assert.equal((gatesHtml.match(/<p\b/g) ?? []).length, 4);
assert.doesNotMatch(gatesHtml, /This gate is about|Deze gate gaat over|Caution|Ideas/);
const copyHtml = sliceTestId(deep, "deep-dive-incarnation-cross-copy");
const copyParas = [...copyHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => match[1]);
const educationGates = {
  personalitySun: 12,
  personalityEarth: 11,
  designSun: 25,
  designEarth: 46,
};
const educationQuarter = quarters.deepDiveQuarterEssay(12, "Left Angle", "Left Angle Cross of Education", "en");
const educationGateParagraphs = copy.incarnationCrossDeepDiveParagraphs(
  "Left Angle Cross of Education",
  "Left Angle",
  educationGates,
  "en",
).slice(1, 5);
assert.equal(educationQuarter.quarter, "civilization");
assert.equal(educationGateParagraphs.length, 4);
assert.equal(copyParas.length, educationQuarter.paragraphs.length + 1 + 4);
assert.match(copyHtml, /class="mt-3"/);
assert.deepEqual(copyParas, [...educationQuarter.paragraphs, educationQuarter.angleClose, ...educationGateParagraphs]);
assert.doesNotMatch(copyHtml, /deep-dive-incarnation-cross-essay-title/);
assert.match(copyHtml, /data-testid="deep-dive-quarter-essay-title"/);
assert.doesNotMatch(copyHtml, /through-line/);
const deepOther = renderToStaticMarkup(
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
      personName: "Juno",
      personality: [],
      design: [],
    }),
  ),
);
const otherCopy = sliceTestId(deepOther, "deep-dive-incarnation-cross-copy");
const otherQuarter = quarters.deepDiveQuarterEssay(12, "Left Angle", "Left Angle Cross of Education", "en", "Juno");
const otherGateParagraphs = copy.incarnationCrossDeepDiveParagraphs(
  "Left Angle Cross of Education",
  "Left Angle",
  educationGates,
  "en",
  "Juno",
).slice(1, 5);
assert.ok(otherCopy.includes("Juno"));
assert.equal((otherCopy.match(/<p\b/g) ?? []).length, otherQuarter.paragraphs.length + 1 + 4);
assert.deepEqual(
  [...otherCopy.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => htmlText(match[1])),
  [...otherQuarter.paragraphs, otherQuarter.angleClose, ...otherGateParagraphs],
);
assert.deepEqual(
  [...sliceTestId(deepOther, "deep-dive-incarnation-cross-gates").matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => match[1]),
  gateRows,
);
assert.doesNotMatch(otherCopy, /deep-dive-incarnation-cross-essay-title/);
assert.match(otherCopy, /data-testid="deep-dive-quarter-essay-title"/);

const SLICE_FILES = {
  "left:55/59|9/16": {
    rel: "src/lib/essays/deepDiveCrossEssays/left-55-59_9-16.json",
    sha256: "8ec6eb55e0ed01f0ce0051457687655150bcf952382b1a08f547211023838c5e",
  },
  "left:59/55|16/9": {
    rel: "src/lib/essays/deepDiveCrossEssays/left-59-55_16-9.json",
    sha256: "50f4a6c1948590099621d280bfa0e2e28eb22c036b6a08759b39867634086d14",
  },
};
assert.deepEqual(
  [...essays.DEEP_DIVE_INCARNATION_CROSS_ESSAY_KEYS],
  Object.keys(SLICE_FILES),
);
const packSrc = read("src/lib/essays/deepDiveIncarnationCrossPack.ts");
assert.match(packSrc, /left-55-59_9-16\.json/);
assert.match(packSrc, /left-59-55_16-9\.json/);
assert.doesNotMatch(packSrc, /i18n\/messages\/(?:en|nl)/);
assert.doesNotMatch(packSrc, /transpersonal/i);

function essayCount(voice) {
  return [voice.title, ...voice.paragraphs].join("\n\n");
}

function htmlText(value) {
  return value
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

for (const [key, spec] of Object.entries(SLICE_FILES)) {
  const fileText = read(spec.rel);
  assert.equal(sha(fileText), spec.sha256, `${key} essay file hash`);
  const file = JSON.parse(fileText);
  const row = backendCatalog.find((item) => item.key === key);
  assert.equal(file.key, key);
  assert.equal(file.name, row.name);
  assert.equal(file.angle, row.angle);
  assert.equal(file.personality_sun, row.personality_sun);
  assert.equal(file.personality_earth, row.personality_earth);
  assert.equal(file.design_sun, row.design_sun);
  assert.equal(file.design_earth, row.design_earth);
  assert.deepEqual(Object.keys(file.voices).sort(), ["en_other", "en_you", "nl_other", "nl_you"]);
  for (const locale of ["en", "nl"]) {
    for (const personName of [undefined, "Juno"]) {
      const voiceKey = `${locale}_${personName ? "other" : "you"}`;
      const stored = file.voices[voiceKey];
      assert.equal(typeof stored.title, "string");
      assert.ok(stored.paragraphs.length > 1, `${key} ${voiceKey} paragraphs`);
      const counted = essayCount(stored);
      assert.ok(
        words(counted) <= 450 && counted.length <= 2800,
        `${key} ${voiceKey} words=${words(counted)} chars=${counted.length}`,
      );
      assert.doesNotMatch(counted, DASH);
      assert.doesNotMatch(counted, APOSTROPHE);
      assert.doesNotMatch(counted, /transpersonal/i);
      assert.ok(counted.includes(row.name), `${key} names the Cross`);
      assert.ok(counted.includes(row.angle), `${key} names the angle`);
      for (const [label, gate] of [
        ["Personality Sun", row.personality_sun],
        ["Personality Earth", row.personality_earth],
        ["Design Sun", row.design_sun],
        ["Design Earth", row.design_earth],
      ]) {
        const meaning = byGate.get(gate);
        const center = displayCenter(GATE_TO_CENTER[gate]);
        assert.ok(counted.includes(label), `${key} ${label}`);
        assert.ok(counted.includes(`Gate ${gate}`), `${key} Gate ${gate}`);
        assert.ok(counted.includes(`(${meaning.shortName})`), `${key} ${meaning.shortName}`);
        assert.ok(counted.includes(center), `${key} ${center}`);
      }
      if (locale === "nl" && !personName) {
        // You voice addresses the reader with je or jij. Other-person Dutch names
        // the person, so the locked specimen has no second-person pronoun.
        assert.match(counted, /\b(je|jij)\b/, `${key} dutch you uses je or jij`);
      }
      if (locale === "nl") assert.doesNotMatch(counted, /\b(u|uw)\b/i, `${key} ${voiceKey} formal`);
      const filled = essays.deepDiveIncarnationCrossEssay(key, locale, personName);
      const expectTitle = personName ? stored.title.replaceAll("{name}", "Juno") : stored.title;
      const expectParagraphs = stored.paragraphs.map((paragraph) =>
        personName ? paragraph.replaceAll("{name}", "Juno") : paragraph,
      );
      assert.deepEqual(filled, { title: expectTitle, paragraphs: expectParagraphs });
      if (personName) assert.ok([filled.title, ...filled.paragraphs].join(" ").includes("Juno"));
    }
  }
}
const spiritYou = JSON.parse(read(SLICE_FILES["left:55/59|9/16"].rel)).voices.en_you;
const spiritCounted = essayCount(spiritYou);
assert.equal(words(spiritCounted), 384, "locked Spirit you essay word count");
assert.equal(spiritCounted.length, 2044, "locked Spirit you essay character count");

for (const row of backendCatalog) {
  const hit = essays.deepDiveIncarnationCrossEssay(row.key, "en");
  if (SLICE_FILES[row.key]) assert.ok(hit, `${row.key} uses the unique pack`);
  else assert.equal(hit, null, `${row.key} stays on composed copy`);
}

function renderDeep(row, lines, locale, personName) {
  return renderToStaticMarkup(
    React.createElement(I18nLocaleRoot, { locale },
      React.createElement(ChartDeepDive, {
        chart: {
          incarnation_cross: crossPayload(row, lines),
          type: "Generator",
          profile: "5/1",
          strategy: "To Respond",
          authority: "Sacral",
          definition: "Single",
          defined_centers: [],
          channels: [],
          activated_gates: [],
        },
        personName,
        personality: [],
        design: [],
      }),
    ),
  );
}

const spiritLines = renderDeep(spirit, [2, 4, 6, 1], "en");
assert.deepEqual(
  [...sliceTestId(spiritLines, "deep-dive-incarnation-cross-gates").matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => match[1]),
  ["Personality Sun 55.2", "Personality Earth 59.4", "Design Sun 9.6", "Design Earth 16.1"],
);
const spiritSnapshot = renderSnapshot(crossPayload(spirit, [2, 4, 6, 1]), "en");
assert.ok(spiritSnapshot.includes(copy.incarnationCrossLiteracy("Left Angle", "en")));
assert.equal(spiritSnapshot.includes("A spirit meant to be shared"), false);
assert.doesNotMatch(spiritSnapshot, /deep-dive-incarnation-cross-essay-title/);

for (const row of backendCatalog) {
  for (const locale of ["en", "nl"]) {
    for (const personName of [undefined, "Juno"]) {
      const html = renderDeep(row, [1, 1, 1, 1], locale, personName);
      const gatesHtml = sliceTestId(html, "deep-dive-incarnation-cross-gates");
      const rows = [...gatesHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => match[1]);
      assert.deepEqual(rows, [
        `Personality Sun ${row.personality_sun}.1`,
        `Personality Earth ${row.personality_earth}.1`,
        `Design Sun ${row.design_sun}.1`,
        `Design Earth ${row.design_earth}.1`,
      ]);
      assert.equal((gatesHtml.match(/<p\b/g) ?? []).length, 4);
      assert.equal((gatesHtml.match(/deep-dive-incarnation-cross-gates/g) ?? []).length, 1);
      assert.doesNotMatch(gatesHtml, /This gate is about|Deze gate gaat over/);
      const shown = sliceTestId(html, "deep-dive-incarnation-cross-copy");
      const paras = [...shown.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => htmlText(match[1]));
      const unique = essays.deepDiveIncarnationCrossEssay(row.key, locale, personName);
      if (unique) {
        assert.equal((html.match(/deep-dive-incarnation-cross-essay-title/g) ?? []).length, 1);
        assert.equal((html.match(/deep-dive-quarter-essay-title/g) ?? []).length, 0);
        const titleMatch = /data-testid="deep-dive-incarnation-cross-essay-title"[^>]*>([\s\S]*?)<\//.exec(shown);
        assert.ok(titleMatch, `${row.key} title test id`);
        assert.equal(htmlText(titleMatch[1]), unique.title);
        assert.ok(paras.length > 1, `${row.key} multiple paragraphs`);
        assert.deepEqual(paras, unique.paragraphs);
        assert.match(shown, /class="mt-3"/);
        assert.doesNotMatch(shown, /Quarter of (Initiation|Civilization|Duality|Mutation)/);
        assert.doesNotMatch(shown, /deep-dive-quarter-essay-title/);
      } else {
        assert.equal((html.match(/deep-dive-incarnation-cross-essay-title/g) ?? []).length, 0);
        assert.equal((html.match(/deep-dive-quarter-essay-title/g) ?? []).length, 1);
        assert.doesNotMatch(shown, /deep-dive-incarnation-cross-essay-title/);
        const quarter = quarters.deepDiveQuarterEssay(row.personality_sun, row.angle, row.name, locale, personName);
        assert.equal(quarter.quarter, quarters.quarterIdForPersonalitySun(row.personality_sun));
        const composed = copy.incarnationCrossDeepDiveParagraphs(row.name, row.angle, deepGates(row), locale, personName);
        const gateParagraphs = composed.slice(1, 5);
        assert.equal(gateParagraphs.length, 4);
        const titleMatch = /data-testid="deep-dive-quarter-essay-title"[^>]*>([\s\S]*?)<\//.exec(shown);
        assert.ok(titleMatch, `${row.key} quarter title`);
        assert.equal(htmlText(titleMatch[1]), quarter.title);
        assert.deepEqual(paras, [...quarter.paragraphs, quarter.angleClose, ...gateParagraphs]);
        assert.equal(paras.includes(composed[0]), false, `${row.key} does not fall back to the composed intro`);
        assert.equal(paras.includes(composed[5]), false, `${row.key} uses the quarter angle close`);
        assert.match(shown, /class="mt-3"/);
      }
    }
  }
}

const deepDiveSrc = read("src/components/ChartDeepDive.tsx");
assert.match(deepDiveSrc, /id="deep-dive-incarnation-cross"/);
assert.match(deepDiveSrc, /incarnationCrossDeepDiveParagraphs\(/);
assert.match(deepDiveSrc, /deepDiveQuarterEssay\(\s*cross\.personality_sun\.gate,/);
assert.doesNotMatch(deepDiveSrc, /deepDiveQuarterEssay\(\s*cross\.name/);
const incarnationCopy = deepDiveSrc.slice(
  deepDiveSrc.indexOf("function IncarnationCrossDeepDiveCopy"),
  deepDiveSrc.indexOf("function ActivationTable"),
);
assert.ok(incarnationCopy.indexOf("deepDiveIncarnationCrossEssay") < incarnationCopy.indexOf("deepDiveQuarterEssay"));
assert.ok(incarnationCopy.indexOf("if (essay)") < incarnationCopy.indexOf("deepDiveQuarterEssay"));
assert.match(incarnationCopy, /\.slice\(1,\s*5\)/);
assert.doesNotMatch(incarnationCopy, /catch\s*\(/);
assert.match(deepDiveSrc, /data-testid="deep-dive-incarnation-cross-angle"/);
assert.match(deepDiveSrc, /crossGateLabel\(/);
assert.doesNotMatch(deepDiveSrc, /incarnationCrossLiteracy/);
assert.doesNotMatch(deepDiveSrc, /<p[^>]*data-testid="deep-dive-incarnation-cross-gates"/);
assert.doesNotMatch(deepDiveSrc, /<p[^>]*data-testid="deep-dive-incarnation-cross-copy"/);
const snapshotLiteracy = read("src/components/ChartSnapshotLiteracy.tsx");
assert.match(snapshotLiteracy, /id="snapshot-incarnation-cross"/);
assert.match(snapshotLiteracy, /id="snapshot-digestion"/);
assert.match(snapshotLiteracy, /incarnationCrossLiteracy\(cross\.angle, locale, name\)/);
assert.doesNotMatch(snapshotLiteracy, /incarnationCrossDeepDiveParagraphs/);
assert.match(
  snapshotLiteracy,
  /<p className="mt-1 type-body text-fg-secondary" data-testid="snapshot-incarnation-cross-gates">/,
);
assert.doesNotMatch(deepDiveSrc, /environment/i);
assert.doesNotMatch(deepDiveSrc, /snapshotPersonName|OTHER_COPY/);
const profile = read("src/app/profile/page.tsx");
const snapshot = profile.slice(profile.indexOf('id="snapshot"'), profile.indexOf("<ChartDeepDive"));
assert.equal((snapshot.match(/<ChartDisclosure/g) ?? []).length, 5, "page still has the five original disclosures");
assert.ok(snapshot.includes("<ChartSnapshotLiteracy"));
assert.ok(snapshot.indexOf("<ChartSnapshotLiteracy") < snapshot.indexOf('testId="snapshot-environment"'));
assert.match(profile, /crossLabel=\{chartHeaderCross\(chart\)/);
assert.match(profile, /variableArrows=\{variableArrowsFromChart\(chart\)/);

assert.equal(
  sha(read("src/components/ChartDeepDive.tsx")),
  "5170e251aa0fd04679a82e36e26f8b170ba5979000bb1e20a4cd3c835195dc0a",
  "ChartDeepDive.tsx re-pinned",
);
assert.equal(
  sha(read("src/lib/chartLiteracyCopy.ts")),
  "da6386015054b70d4c581ec3a1b214c7575f3fb4ac8841d4d4ac62a8dbd48a5f",
  "chartLiteracyCopy.ts re-pinned",
);
assert.equal(
  sha(read("src/lib/essays/deepDiveIncarnationCrossPack.ts")),
  "7785c48b4ebe39e2950f1f110edb9a4ea90730a1be02a7b13690b035640792fa",
  "deepDiveIncarnationCrossPack.ts re-pinned",
);

const QUARTER_FILES = {
  initiation: {
    rel: "src/lib/essays/deepDiveQuarterEssays/initiation.json",
    sha256: "30c2c088a3b8b6ff4edf22e291fcfbde1eaf653a6768b9912bce500bd4493dda",
    en: "A life that begins in the mind",
    nl: "Een leven dat in de mind begint",
  },
  civilization: {
    rel: "src/lib/essays/deepDiveQuarterEssays/civilization.json",
    sha256: "48cfc64b9a731070bb962d662d346e0de360eecc462c476398881c1f2ce2e2ba",
    en: "A life that wants to take shape",
    nl: "Een leven dat Form wil aannemen",
  },
  duality: {
    rel: "src/lib/essays/deepDiveQuarterEssays/duality.json",
    sha256: "7f642cf3e6fd35fbced3b213dbfe66631f8366a925b172e09d2fdb14b37c1b4d",
    en: "A life lived through Bonding",
    nl: "Een leven dat loopt via Bonding",
  },
  mutation: {
    rel: "src/lib/essays/deepDiveQuarterEssays/mutation.json",
    sha256: "4a10a595eb59becc88a9d283b3d6c699563a9fa5b120ee6f543d1ccb856d900d",
    en: "A life that keeps becoming",
    nl: "Een leven dat blijft veranderen",
  },
};
const quarterSrc = read("src/lib/essays/deepDiveQuarterEssays.ts");
assert.doesNotMatch(quarterSrc, /i18n\/messages\/(?:en|nl)/);
assert.doesNotMatch(quarterSrc, /chartLiteracyCopy/);
assert.doesNotMatch(quarterSrc, /transpersonal/i);
assert.match(quarterSrc, /replaceAll\(token, \(\) => value\)/);
assert.match(quarterSrc, /"\{crossName\}"/);
assert.match(quarterSrc, /"\{name\}"/);
assert.match(quarterSrc, /throw new Error\(`Missing Deep dive quarter essay voice/);
assert.doesNotMatch(quarterSrc, /incarnationCrossDeepDiveParagraphs/);

const mandalaPy = readFileSync(join(repo, "backend/app/hd/mandala.py"), "utf8");
const mandalaListed = [...mandalaPy.matchAll(/^\s+(\d+(?:, \d+){15}),?$/gm)].flatMap((match) =>
  match[1].split(", ").map(Number),
);
assert.deepEqual(mandalaListed, [...quarters.MANDALA_GATE_ORDER]);
assert.equal(mandalaListed[0], 41);
const mandalaStart = mandalaListed.indexOf(13);
const mandalaRotated = [...mandalaListed.slice(mandalaStart), ...mandalaListed.slice(0, mandalaStart)];
for (const [index, id] of quarters.QUARTER_IDS.entries()) {
  assert.deepEqual(mandalaRotated.slice(index * 16, index * 16 + 16), [...quarters.QUARTER_GATES[id]], id);
}

function fillQuarterCount(voice, crossName, name) {
  const fill = (text) => text.replaceAll("{crossName}", () => crossName).replaceAll("{name}", () => name);
  return [fill(voice.title), ...voice.paragraphs.map(fill), fill(voice.angle_closes.juxtaposition)].join("\n\n");
}

for (const [id, spec] of Object.entries(QUARTER_FILES)) {
  const fileText = read(spec.rel);
  assert.equal(sha(fileText), spec.sha256, `${id} quarter essay file hash`);
  const file = JSON.parse(fileText);
  assert.equal(file.locked, true);
  assert.equal(file.status, undefined);
  assert.equal(file.quarter, id);
  assert.deepEqual(file.personality_sun_gates, [...quarters.QUARTER_GATES[id]]);
  assert.deepEqual(Object.keys(file.voices).sort(), ["en_other", "en_you", "nl_other", "nl_you"]);
  for (const voiceKey of ["en_you", "en_other", "nl_you", "nl_other"]) {
    const stored = file.voices[voiceKey];
    assert.equal(stored.title, spec[voiceKey.startsWith("nl") ? "nl" : "en"]);
    assert.deepEqual(Object.keys(stored.angle_closes).sort(), ["juxtaposition", "left", "right"]);
    const counted = fillQuarterCount(stored, "Right Angle Cross of the Sleeping Phoenix", "Maya");
    assert.ok(words(counted) <= 450 && counted.length <= 2800, `${id} ${voiceKey} words=${words(counted)} chars=${counted.length}`);
    assert.doesNotMatch(counted, DASH);
    assert.doesNotMatch(counted, APOSTROPHE);
    assert.doesNotMatch(counted, /transpersonal/i);
    assert.equal(counted.includes("{crossName}"), false);
    assert.ok(counted.includes("Right Angle Cross of the Sleeping Phoenix"));
    if (voiceKey.endsWith("other")) assert.ok(counted.includes("Maya"));
    if (voiceKey === "en_you") assert.match(stored.paragraphs[0], /^This is your Incarnation Cross, the \{crossName\}\./);
    if (voiceKey === "en_other") assert.match(stored.paragraphs[0], /^This is \{name\}'s Incarnation Cross, the \{crossName\}\./);
    if (voiceKey === "nl_you") {
      assert.match(stored.paragraphs[0], /^Dit is je Incarnation Cross, de \{crossName\}\./);
      assert.match(counted, /\b(je|jij)\b/);
    }
    if (voiceKey === "nl_other") assert.match(stored.paragraphs[0], /^Dit is het Incarnation Cross van \{name\}, de \{crossName\}\./);
    if (voiceKey.startsWith("nl")) assert.doesNotMatch(counted, /\b(u|uw)\b/i);
    assert.equal(stored.angle_closes.left, voiceKey.startsWith("nl")
      ? "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen."
      : "Because this is a Left Angle Cross, this theme comes alive with other people.");
  }
}

const quarterCounts = { initiation: 0, civilization: 0, duality: 0, mutation: 0 };
const suns = new Set();
for (const row of backendCatalog) {
  const quarter = quarters.quarterIdForPersonalitySun(row.personality_sun);
  quarterCounts[quarter] += 1;
  suns.add(row.personality_sun);
  const renamed = quarters.deepDiveQuarterEssay(row.personality_sun, row.angle, "Not A Real Cross Name", "en");
  assert.equal(renamed.quarter, quarter, `${row.key} lookup uses Personality Sun`);
  assert.ok(renamed.paragraphs[0].includes("Not A Real Cross Name"));
  assert.equal(renamed.paragraphs[0].includes(row.name), false);
}
assert.deepEqual(quarterCounts, { initiation: 48, civilization: 48, duality: 48, mutation: 48 });
assert.equal(suns.size, 64);

const sphinxKeys = [
  ["right:1/2|7/13", "mutation", "A life that keeps becoming"],
  ["right:2/1|13/7", "civilization", "A life that wants to take shape"],
  ["right:13/7|1/2", "initiation", "A life that begins in the mind"],
  ["right:7/13|2/1", "duality", "A life lived through Bonding"],
];
for (const [key, quarter, title] of sphinxKeys) {
  const row = backendCatalog.find((item) => item.key === key);
  assert.equal(row.name, "Right Angle Cross of the Sphinx");
  assert.equal(quarters.quarterIdForPersonalitySun(row.personality_sun), quarter);
  assert.notEqual(
    quarters.quarterIdForPersonalitySun(row.design_sun),
    quarter,
    `${key} Design Sun is a different quarter`,
  );
  const html = renderDeep(row, [1, 1, 1, 1], "en");
  const shown = sliceTestId(html, "deep-dive-incarnation-cross-copy");
  assert.match(shown, new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal((html.match(/deep-dive-incarnation-cross-essay-title/g) ?? []).length, 0);
  assert.equal((html.match(/deep-dive-quarter-essay-title/g) ?? []).length, 1);
}

const sun13 = backendCatalog.filter((row) => row.personality_sun === 13);
assert.equal(sun13.length, 3);
const sun13Essays = sun13.map((row) => quarters.deepDiveQuarterEssay(13, row.angle, "SHARED", "en"));
assert.deepEqual(sun13Essays[0].paragraphs, sun13Essays[1].paragraphs);
assert.deepEqual(sun13Essays[1].paragraphs, sun13Essays[2].paragraphs);
assert.equal(new Set(sun13Essays.map((item) => item.angleClose)).size, 3);
assert.ok(sun13Essays.every((item) => item.quarter === "initiation"));

for (const key of ["juxtaposition:55/59|9/16", "juxtaposition:59/55|16/9"]) {
  assert.equal(essays.deepDiveIncarnationCrossEssay(key, "en"), null, `${key} is not a unique Spirit essay`);
  const row = backendCatalog.find((item) => item.key === key);
  const quarter = quarters.deepDiveQuarterEssay(row.personality_sun, row.angle, row.name, "en");
  assert.equal(quarter.quarter, key.includes("55/59") ? "initiation" : "duality");
  assert.notEqual(quarter.title, "A spirit meant to be shared");
}

for (const key of Object.keys(SLICE_FILES)) {
  const row = backendCatalog.find((item) => item.key === key);
  const html = renderDeep(row, [2, 4, 6, 1], "nl", "Juno");
  assert.equal((html.match(/deep-dive-incarnation-cross-essay-title/g) ?? []).length, 1);
  assert.equal((html.match(/deep-dive-quarter-essay-title/g) ?? []).length, 0);
  const shown = sliceTestId(html, "deep-dive-incarnation-cross-copy");
  const unique = essays.deepDiveIncarnationCrossEssay(key, "nl", "Juno");
  const paras = [...shown.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => htmlText(match[1]));
  assert.deepEqual(paras, unique.paragraphs);
  assert.doesNotMatch(shown, /Quarter of /);
}

assert.throws(
  () => quarters.deepDiveQuarterEssay(13, "Right Angle", "Right Angle Cross of the Sphinx", "de"),
  /Missing Deep dive quarter essay voice de_you for initiation/,
);
assert.throws(
  () => quarters.quarterIdForPersonalitySun(0),
  /No Incarnation Cross quarter for Personality Sun 0/,
);
assert.throws(
  () => quarters.deepDiveQuarterEssay(13, "Sideways", "Right Angle Cross of the Sphinx", "en"),
  /Missing Deep dive quarter essay voice en_you for initiation/,
);
assert.equal(
  sha(read("src/lib/incarnationCrossGateMeanings.ts")),
  "179df9a7f8b14d454e0b6a3150a238d5c59ff8101b2e5f0ee92a3345d4ddf709",
  "incarnationCrossGateMeanings.ts re-pinned",
);

console.log("PASS assert-chart-incarnation-cross-variables");
