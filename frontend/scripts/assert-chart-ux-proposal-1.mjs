/**
 * Chart UX Proposal 1 assertions:
 * - Pure interactive geometry & cross-highlight engine unit checks
 * - EN/NL SSR renders of ChartBodygraph (all 5 lenses) and ChartUtilityBar + compact Share button
 * - chart.p1.* i18n parity, zero em/en dashes, zero CSS-var opacity modifiers on new/compact chrome
 * Run: npx tsx scripts/assert-chart-ux-proposal-1.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

globalThis.React = React;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const {
  CENTER_LABEL_LAYOUT,
  CHANNEL_CIRCUIT,
  LINE_META,
  PLANET_META,
  UPGRADED_VIEWBOX,
  channelBadgeOffset,
  computeBodygraphHighlight,
  curveMidpoint,
  definitionShortLabel,
  insetPoly,
  normalizeActiveChannels,
  strategyShortLabel,
  typeSignatureInfo,
} = await import("../src/lib/chartBodygraphInteractive.ts");
const {
  CENTER_READING_ORDER,
  CHANNELS,
  HD_PLANET_ORDER,
  SILHOUETTE_D,
  channelKey,
} = await import("../src/lib/bodygraphGeometryV2.ts");
const { ChartBodygraph } = await import("../src/components/ChartBodygraph.tsx");
const { ChartUtilityBar } = await import("../src/components/ChartUtilityBar.tsx");
const { ShareBaselineButton } = await import("../src/components/share/ShareBaselineButton.tsx");
const { I18nLocaleRoot, ensureLocaleCatalog } = await import("../src/lib/i18n/I18nProvider.tsx");

await ensureLocaleCatalog("nl");

// --- 1. Pure helper & metadata unit checks ---
assert.equal(UPGRADED_VIEWBOX, "-64 -4 548 784", "Upgraded viewBox leaves room for 13-planet columns");

for (const center of CENTER_READING_ORDER) {
  const spec = CENTER_LABEL_LAYOUT[center];
  assert.ok(spec, `CENTER_LABEL_LAYOUT has ${center}`);
  assert.ok(spec.short.length > 0 && spec.size > 0, `CENTER_LABEL_LAYOUT.${center} has label and size`);
}

assert.equal(HD_PLANET_ORDER.length, 13, "HD_PLANET_ORDER has 13 planets");
for (const planet of HD_PLANET_ORDER) {
  const meta = PLANET_META[planet];
  assert.ok(meta, `PLANET_META includes ${planet}`);
  assert.ok(meta.name.en && meta.name.nl, `PLANET_META.${planet} has EN/NL names`);
  assert.ok(meta.weight.en && meta.weight.nl, `PLANET_META.${planet} has EN/NL weights`);
  assert.ok(meta.desc.en && meta.desc.nl, `PLANET_META.${planet} has EN/NL descriptions`);
}

for (const line of [1, 2, 3, 4, 5, 6]) {
  assert.ok(LINE_META[line]?.en && LINE_META[line]?.nl, `LINE_META[${line}] has EN/NL copy`);
}

assert.equal(CHANNELS.length, 36, "bodygraphGeometryV2 defines 36 channels");
for (const [a, b] of CHANNELS) {
  const key = channelKey(a, b);
  assert.ok(CHANNEL_CIRCUIT[key], `CHANNEL_CIRCUIT includes ${key}`);
}

const poly = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];
const shrunk = insetPoly(poly, 0.5);
assert.deepEqual(
  shrunk,
  [
    [2.5, 2.5],
    [7.5, 2.5],
    [7.5, 7.5],
    [2.5, 7.5],
  ],
  "insetPoly shrinks polygon toward centroid",
);

const mid = curveMidpoint([
  [0, 0],
  [10, 10],
  [20, 0],
]);
assert.equal(mid.length, 2, "curveMidpoint returns [x, y]");
assert.deepEqual(channelBadgeOffset("11-56"), [44, 0], "channelBadgeOffset nudges vertical upper channels");
assert.deepEqual(channelBadgeOffset("17-62"), [-44, 0], "channelBadgeOffset nudges 17-62 left");
assert.deepEqual(channelBadgeOffset("20-34"), [0, 0], "channelBadgeOffset defaults to [0, 0]");

const normalized = normalizeActiveChannels(
  [
    { gates: [55, 39], name: "Emoting" },
    { gates: [39, 55], name: "Duplicate" },
  ],
  {},
);
assert.equal(normalized.length, 1, "normalizeActiveChannels deduplicates reversed gates");
assert.equal(normalized[0].key, "39-55");

const samplePersonality = [
  { planet: "Sun", gate: 55, line: 6, label: "55.6" },
  { planet: "Earth", gate: 59, line: 6, label: "59.6" },
];
const sampleDesign = [
  { planet: "Sun", gate: 39, line: 2, label: "39.2" },
  { planet: "Moon", gate: 48, line: 4, label: "48.4" },
];
const activatedSet = new Set([55, 59, 39, 48]);
const activeChList = normalizeActiveChannels([{ gates: [39, 55], name: "Emoting" }], {});
const hangingList = [{ held: 48, missing: 16, channel: "The Wavelength" }];

const hlEmpty = computeBodygraphHighlight({
  selection: null,
  activated: activatedSet,
  activeChannels: activeChList,
  hangingGates: hangingList,
  personality: samplePersonality,
  design: sampleDesign,
});
assert.equal(hlEmpty.hasFocus, false);

const hlCenter = computeBodygraphHighlight({
  selection: { kind: "center", center: "Solar_Plexus" },
  activated: activatedSet,
  activeChannels: activeChList,
  hangingGates: hangingList,
  personality: samplePersonality,
  design: sampleDesign,
});
assert.ok(hlCenter.hasFocus && hlCenter.centers.has("Solar_Plexus"));
assert.ok(hlCenter.gates.has(55));
assert.ok(hlCenter.channels.has("39-55"));
assert.ok(hlCenter.planets.has("personality:Sun"));

const hlChannel = computeBodygraphHighlight({
  selection: { kind: "channel", key: "39-55", a: 39, b: 55 },
  activated: activatedSet,
  activeChannels: activeChList,
  hangingGates: hangingList,
  personality: samplePersonality,
  design: sampleDesign,
});
assert.ok(hlChannel.centers.has("Root") && hlChannel.centers.has("Solar_Plexus"));
assert.ok(hlChannel.gates.has(39) && hlChannel.gates.has(55));
assert.ok(hlChannel.planets.has("design:Sun") && hlChannel.planets.has("personality:Sun"));

const hlGate = computeBodygraphHighlight({
  selection: { kind: "gate", gate: 48 },
  activated: activatedSet,
  activeChannels: activeChList,
  hangingGates: hangingList,
  personality: samplePersonality,
  design: sampleDesign,
});
assert.ok(hlGate.centers.has("Spleen"));
assert.ok(hlGate.channels.has("16-48"));
assert.ok(hlGate.planets.has("design:Moon"));

const hlPlanet = computeBodygraphHighlight({
  selection: { kind: "planet", side: "personality", planet: "Sun" },
  activated: activatedSet,
  activeChannels: activeChList,
  hangingGates: hangingList,
  personality: samplePersonality,
  design: sampleDesign,
});
assert.ok(hlPlanet.planets.has("personality:Sun"));
assert.ok(hlPlanet.channels.has("39-55"));
assert.ok(hlPlanet.gates.has(39) && hlPlanet.gates.has(55));

assert.equal(strategyShortLabel("Wait for the invitation", "en"), "Wait · Invite");
assert.equal(strategyShortLabel("Wait for the invitation", "nl"), "Wacht · Uitnodiging");
assert.equal(typeSignatureInfo("Projector", "en").short, "Success");
assert.equal(typeSignatureInfo("Projector", "nl").short, "Succes");
assert.equal(definitionShortLabel("Single", "nl"), "Enkel");
assert.equal(definitionShortLabel("Split", "en"), "Split");

// --- 2. SSR render checks: ChartBodygraph across all 5 lenses (EN & NL) ---
const makeFullActivations = (offset) =>
  HD_PLANET_ORDER.map((planet, idx) => {
    const gate = ((idx + offset) % 64) + 1;
    const line = (idx % 6) + 1;
    return { planet, gate, line, label: `${gate}.${line}` };
  });

const graphProps = {
  definedCenters: ["Spleen", "Root", "Solar_Plexus"],
  channels: [
    { gates: [39, 55], name: "Emoting" },
    { gates: [18, 58], name: "Judgement" },
  ],
  activatedGates: [16, 18, 28, 38, 39, 48, 55, 58],
  hangingGates: [
    { held: 48, missing: 16, channel: "The Wavelength" },
    { held: 28, missing: 38, channel: "Struggle" },
  ],
  personalityGates: [55, 18, 48],
  designGates: [39, 58, 28],
  personality: makeFullActivations(0),
  design: makeFullActivations(13),
  typeName: "Projector",
  profile: "6/2",
  authority: "Emotional Authority",
  strategy: "Wait for the invitation",
  definition: "Split",
  crossLabel: "Right Angle Cross of the Vessel of Love",
  variableArrows: {
    digestion: "left",
    environment: "right",
    perspective: "right",
    motivation: "left",
  },
  todaySky: {
    transit_gates: [16, 38, 41],
    bridged_channels: [{ gates: [16, 48], name: "The Wavelength" }],
  },
  todaySkyStatus: "ready",
  showSignalStrip: true,
};

function renderWithLocale(locale, el) {
  return renderToStaticMarkup(React.createElement(I18nLocaleRoot, { locale }, el));
}

const basicsEn = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, { ...graphProps, initialLens: "basics" }),
);
assert.ok(basicsEn.includes(`viewBox="${UPGRADED_VIEWBOX}"`), "ChartBodygraph uses upgraded viewBox");
assert.ok(basicsEn.includes(SILHOUETTE_D), "ChartBodygraph uses locked SILHOUETTE_D");
assert.ok(basicsEn.includes('data-today-sky="off"'), "Today's Sky defaults OFF in basics lens");
assert.ok(basicsEn.includes("HEAD") && basicsEn.includes("SACRAL") && basicsEn.includes("SOLAR"), "Engraved center labels render");
assert.equal(
  [...basicsEn.matchAll(/data-testid="chart-planet-personality-/g)].length,
  13,
  "13 Personality planet rows render",
);
assert.equal(
  [...basicsEn.matchAll(/data-testid="chart-planet-design-/g)].length,
  13,
  "13 Design planet rows render",
);
assert.ok(basicsEn.includes('data-testid="chart-signal-strip"'), "3-pill signal strip renders");

const basicsNl = renderWithLocale(
  "nl",
  React.createElement(ChartBodygraph, { ...graphProps, initialLens: "basics" }),
);
assert.ok(basicsNl.includes("Succes"), "Dutch signal strip uses localized signature");
assert.ok(basicsNl.includes("Wacht · Uitnodiging"), "Dutch signal strip uses localized strategy");
assert.ok(basicsNl.includes("Kaart"), "Dutch 3-layer map label renders");

const opennessEn = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, { ...graphProps, initialLens: "openness" }),
);
assert.ok(opennessEn.includes('aria-selected="true"'), "Openness lens marks active tab");

const channelsEn = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, { ...graphProps, initialLens: "channels" }),
);
assert.ok(channelsEn.includes("chart-v9-ch-pill"), "Channels lens renders floating channel pills");

const skyEn = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, { ...graphProps, initialLens: "sky" }),
);
assert.ok(skyEn.includes('data-today-sky="on"'), "Sky lens turns Today's Sky ON");
assert.ok(skyEn.includes("chart-today-sky-bridge-16-48"), "Sky lens renders amber bridged channel");

const arrowsEn = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, { ...graphProps, initialLens: "arrows" }),
);
assert.ok(arrowsEn.includes('data-testid="chart-variable-arrows"'), "Arrows lens renders variable arrows group");
for (const v of ["digestion", "environment", "perspective", "motivation"]) {
  assert.ok(arrowsEn.includes(`data-testid="chart-arrow-${v}"`), `Arrows lens renders ${v} badge`);
}

// --- 3. SSR render checks: ChartUtilityBar + compact ShareBaselineButton ---
const sampleRows = [
  { id: 1, slot_kind: "self", role: "self", label: "Ben", type: "Projector", profile: "6/2" },
  { id: 2, slot_kind: "friend", role: "partner", label: "Maya", type: "Manifesting Generator", profile: "3/5" },
  { id: 3, slot_kind: "friend", role: "person", label: "Nadia", type: "Generator", profile: "2/4" },
];
const overflowRows = [
  { id: 4, slot_kind: "friend", role: "person", label: "Albert", type: "Manifestor", profile: "5/1" },
];

for (const loc of ["en", "nl"]) {
  const shareEl = React.createElement(ShareBaselineButton, {
    appearance: "compact",
    variant: "natal",
    typeLabel: "Projector",
    profileLabel: "6/2",
    strategyLabel: "Wait for the invitation",
    firstName: "Ben",
    graph: { definedCenters: ["Spleen", "Root"], channels: [{ gates: [39, 55], name: "Emoting" }] },
  });
  const barHtml = renderWithLocale(
    loc,
    React.createElement(ChartUtilityBar, {
      hasMultiplePeople: true,
      visibleRows: sampleRows,
      overflowRows,
      activeChartId: 1,
      activePersonLabel: "Ben",
      isPreview: false,
      moreOpen: false,
      onToggleMore: () => {},
      onCloseMore: () => {},
      onSelectPerson: () => {},
      editorOpen: false,
      onToggleEditor: () => {},
      onOpenEditorAndFocus: () => {},
      canCreatePeople: true,
      busy: false,
      onAddPerson: () => {},
      shareSlot: shareEl,
      barAriaLabel: "Edit or switch person",
      getChipName: (row) => row.label,
      isSelfRow: (row) => row.slot_kind === "self",
    }),
  );
  assert.ok(barHtml.includes('data-testid="chart-person-bar"'), `${loc} utility bar testid`);
  assert.ok(barHtml.includes('data-testid="chart-quick-switcher"'), `${loc} quick switcher testid`);
  assert.ok(barHtml.includes('data-testid="chart-more-people-toggle"'), `${loc} +N toggle testid`);
  assert.ok(barHtml.includes('data-testid="share-baseline-primary"'), `${loc} compact share primary`);
  assert.ok(barHtml.includes('data-testid="share-baseline-menu"'), `${loc} compact share caret`);
  assert.ok(
    barHtml.includes(loc === "nl" ? ">Deel<" : ">Share<"),
    `${loc} compact share short label`,
  );
}

// --- 4. EN/NL chart.p1.* key parity, zero em/en dashes, zero CSS-var opacity modifiers ---
function p1Entries(src) {
  const map = new Map();
  const re = /^\s*["'](chart\.p1\.[^"']+)["']\s*:\s*(["'])([\s\S]*?)\2\s*,/gm;
  let m;
  while ((m = re.exec(src))) map.set(m[1], m[3]);
  return map;
}
const enP1 = p1Entries(read("src/lib/i18n/messages/en.ts"));
const nlP1 = p1Entries(read("src/lib/i18n/messages/nl.ts"));
assert.ok(enP1.size >= 80, `Expected >= 80 chart.p1.* EN keys, got ${enP1.size}`);
assert.deepEqual(
  [...enP1.keys()].sort(),
  [...nlP1.keys()].sort(),
  "EN and NL chart.p1.* keys must have exact parity",
);
for (const [key, val] of [...enP1.entries(), ...nlP1.entries()]) {
  assert.ok(!/[\u2013\u2014]/.test(val), `i18n key ${key} contains en/em dash`);
}

const proposalFiles = [
  "src/lib/chartBodygraphInteractive.ts",
  "src/lib/chartCircleBridge.ts",
  "src/components/ChartUtilityBar.tsx",
  "src/components/ChartInspectorPanel.tsx",
  "src/components/ChartProposalTabs.tsx",
  "src/components/ChartBodygraph.tsx",
  "src/components/ChartRelationalBridgeCard.tsx",
  "src/components/MindStylePointCard.tsx",
  "src/app/profile/chart-field-notes.css",
];
const badCssOp = /(?:border|bg|ring|text)-(?:growth|energy|growth-soft|energy-soft|sunken|elevated|canvas|fg|border|danger)\/\d+/;
for (const rel of proposalFiles) {
  const src = read(rel);
  assert.ok(!/[\u2013\u2014]/.test(src), `${rel} contains en/em dash`);
  assert.ok(!badCssOp.test(src), `${rel} contains CSS-var opacity modifier`);
}
for (const rel of [
  "src/app/profile/page.tsx",
  "src/components/LiteracyCoach.tsx",
  "src/components/Header.tsx",
]) {
  assert.ok(!badCssOp.test(read(rel)), `${rel} contains CSS-var opacity modifier`);
}

// --- 5. QA polish regression guards ---
assert.equal(strategyShortLabel("To Respond", "en"), "Respond");
assert.equal(strategyShortLabel("To Respond", "nl"), "Reageer");
assert.equal(strategyShortLabel("To Respond (then inform)", "en"), "Respond + Inform");
assert.equal(strategyShortLabel("To Respond (then inform)", "nl"), "Reageer + Informeer");
assert.equal(strategyShortLabel("To Inform", "en"), "Inform first");
assert.equal(strategyShortLabel("To Inform", "nl"), "Informeer eerst");
assert.equal(definitionShortLabel("None (Reflector)", "en"), "None");
assert.equal(definitionShortLabel("None (Reflector)", "nl"), "Open");

const profileSrc = read("src/app/profile/page.tsx");
assert.ok(profileSrc.includes('data-testid="chart-time-unknown-caveat"'), "profile keeps unknown-birth-time caveat");
assert.ok(profileSrc.includes("defEssayExpandToken"), "profile wires defEssayExpandToken");
assert.ok(read("src/components/ChartBodygraph.tsx").includes('t("chart.v9.splitNoJoin")'), "ChartBodygraph restores splitNoJoin");
assert.ok(read("src/components/ChartInspectorPanel.tsx").includes('data-testid="chart-inspector-sky-active"'), "Inspector shows activeInTodaySky badge on natal+sky gates");

const shareBtnSrc = read("src/components/share/ShareBaselineButton.tsx");
assert.ok(!/[\u2013\u2014]/.test(shareBtnSrc), "ShareBaselineButton.tsx contains en/em dash");
const compactLines = shareBtnSrc.match(/compact\s*\?\s*["'][^"']+["']/g) || [];
assert.ok(compactLines.length >= 2, "ShareBaselineButton compact branch present");
for (const line of compactLines) {
  assert.ok(!badCssOp.test(line), `ShareBaselineButton compact branch uses CSS-var opacity modifier: ${line}`);
}

// --- 6. Chart next-level synthesis, open-center check-ins, and hanging-gate/sky-bridge checks ---
const {
  buildChartSynthesis,
  pickKeyOpenCenter,
  typeCompassInfo,
} = await import("../src/lib/chartSynthesisCopy.ts");
const {
  openCenterQuestionKey,
  openCenterQuestionOtherKey,
} = await import("../src/lib/openCenterQuestions.ts");
const { ChartProposalTabs } = await import("../src/components/ChartProposalTabs.tsx");
const { ChartInspectorPanel } = await import("../src/components/ChartInspectorPanel.tsx");
const { messages: enMessages } = await import("../src/lib/i18n/messages/en.ts");
const { messages: nlMessages } = await import("../src/lib/i18n/messages/nl.ts");

assert.equal(pickKeyOpenCenter(["Spleen", "Root", "Solar_Plexus"]), "Heart");
assert.equal(pickKeyOpenCenter(["Heart", "Solar_Plexus", "Sacral"]), "G");
assert.equal(
  pickKeyOpenCenter(["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root"]),
  null,
);

const enSecondPerson = /\b(you|your|yours)\b/i;
const nlSecondPerson = /\b(je|jij|jouw|jou)\b/i;
const allTypes = ["Projector", "Manifesting Generator", "Generator", "Manifestor", "Reflector"];
const allAuthorities = [
  "Emotional (Solar Plexus)",
  "Sacral",
  "Splenic",
  "Ego / Heart",
  "Self-Projected",
  "Lunar",
  "Mental / Environmental (Outer Authority)",
];
const allDefinitions = ["Single", "Split", "Triple Split", "Quadruple Split", "None (Reflector)"];

for (const loc of ["en", "nl"]) {
  const secondRe = loc === "nl" ? nlSecondPerson : enSecondPerson;
  for (const tName of allTypes) {
    for (const auth of allAuthorities) {
      for (const def of allDefinitions) {
        const selfSynth = buildChartSynthesis({
          typeKey: tName,
          profileStr: "6/2",
          authorityStr: auth,
          definitionStr: def,
          definedCenters: ["Spleen", "Root"],
          joiningCount: def === "Split" ? 1 : 0,
          locale: loc,
        });
        assert.ok(selfSynth.headline && selfSynth.body && selfSynth.kicker);
        assert.ok(!/[\u2013\u2014]/.test(selfSynth.headline + selfSynth.body + selfSynth.kicker));

        const otherSynth = buildChartSynthesis({
          typeKey: tName,
          profileStr: "6/2",
          authorityStr: auth,
          definitionStr: def,
          definedCenters: ["Spleen", "Root"],
          joiningCount: def === "Split" ? 2 : 0,
          locale: loc,
          personName: "Juno $&",
        });
        const joined = [
          otherSynth.kicker,
          otherSynth.headline,
          otherSynth.body,
          otherSynth.compass.inFlowDesc,
          otherSynth.compass.offTrackDesc,
          otherSynth.compass.summary,
        ].join(" ");
        assert.ok(!joined.includes("{name}"), `${loc} ${tName} ${auth} ${def} leaked {name}`);
        assert.ok(joined.includes("Juno $&"), `${loc} ${tName} ${auth} ${def} handles $& safely`);
        assert.ok(!secondRe.test(joined), `${loc} ${tName} ${auth} ${def} leaked 2nd person: ${joined}`);
        assert.ok(!/[\u2013\u2014]/.test(joined), `${loc} synthesis has en/em dash`);
      }
    }
    const otherCompass = typeCompassInfo(tName, loc, "Maya");
    const cText = `${otherCompass.inFlowDesc} ${otherCompass.offTrackDesc} ${otherCompass.summary}`;
    assert.ok(!secondRe.test(cText), `${loc} compass ${tName} leaked 2nd person: ${cText}`);
  }
}

for (const center of CENTER_READING_ORDER) {
  const selfKey = openCenterQuestionKey(center);
  const otherKey = openCenterQuestionOtherKey(center);
  assert.ok(selfKey && enMessages[selfKey] && nlMessages[selfKey], `self openCenter key ${center}`);
  assert.ok(otherKey && enMessages[otherKey] && nlMessages[otherKey], `other openCenter key ${center}`);
  assert.ok(enMessages[otherKey].includes("{name}"), `EN other key ${center} has {name}`);
  assert.ok(nlMessages[otherKey].includes("{name}"), `NL other key ${center} has {name}`);
  assert.ok(!enSecondPerson.test(enMessages[otherKey]), `EN other key ${center} avoids 2nd person`);
  assert.ok(!nlSecondPerson.test(nlMessages[otherKey]), `NL other key ${center} avoids 2nd person`);
  assert.ok(!/[\u2013\u2014]/.test(enMessages[otherKey] + nlMessages[otherKey]), `openCenter other dash ${center}`);
}

const tabsBaseProps = {
  tab: "essentials",
  onTabChange: () => {},
  selection: null,
  onSelect: () => {},
  chart: {},
  personality: samplePersonality,
  design: sampleDesign,
  definedCenters: ["Spleen", "Root", "Solar_Plexus"],
  activeChannels: activeChList,
  hangingGates: hangingList,
  activatedGates: activatedSet,
  personalityGates: new Set([55, 59]),
  designGates: new Set([39, 48]),
  typeKey: "Projector",
  profileStr: "6/2",
  strategyStr: "Wait for the Invitation",
  authorityStr: "Emotional (Solar Plexus)",
  definitionStr: "Split",
  timeUnknown: false,
  mindStyleEnabled: false,
  mindStyleChartId: null,
  onCoachJump: () => {},
};

const tabsSelfEn = renderWithLocale(
  "en",
  React.createElement(ChartProposalTabs, {
    ...tabsBaseProps,
    liveSkyGateSet: new Set([16]),
    liveSkyBridgeCount: 1,
  }),
);
assert.ok(tabsSelfEn.includes('data-testid="chart-essentials-synthesis"'), "Essentials renders synthesis card");
assert.ok(tabsSelfEn.includes('data-testid="chart-essentials-compass"'), "Essentials renders Inner Compass");
assert.ok(tabsSelfEn.includes('data-testid="chart-synthesis-open-antenna"'), "Essentials renders Key Open Antenna");
assert.ok(tabsSelfEn.includes("+1 sky today"), "Essentials shows live sky bridge pill");
assert.ok(tabsSelfEn.includes("chart-synth-title display-serif"), "Synthesis headline uses display-serif");

const tabsOtherNl = renderWithLocale(
  "nl",
  React.createElement(ChartProposalTabs, {
    ...tabsBaseProps,
    personName: "Maya",
    tab: "centers",
  }),
);
assert.ok(tabsOtherNl.includes("Let op bij Maya"), "Centers NL third-person check-in kicker");
assert.ok(tabsOtherNl.includes("Belooft Maya te veel om eigen waarde te bewijzen?"), "Centers NL third-person Heart question");

const tabsChannelsSky = renderWithLocale(
  "en",
  React.createElement(ChartProposalTabs, {
    ...tabsBaseProps,
    tab: "channels",
    liveSkyGateSet: new Set([16]),
  }),
);
assert.ok(tabsChannelsSky.includes('data-sky-bridged="true"'), "Hanging gate marks sky-bridged chip");
assert.ok(tabsChannelsSky.includes("border-dashed"), "Hanging gate chip uses dashed border");

const inspectorBaseProps = {
  variant: "desktop",
  onSelect: () => {},
  onOpenVisualKey: () => {},
  chart: {},
  definedCenters: ["Spleen", "Root", "Solar_Plexus"],
  activeChannels: activeChList,
  activatedGates: activatedSet,
  joiningGateSet: new Set(),
  transitGateSet: new Set(),
  personality: samplePersonality,
  design: sampleDesign,
  personalityGates: new Set([55, 59]),
  designGates: new Set([39, 48]),
  typeName: "Projector",
  strategy: "Wait for the Invitation",
  authority: "Emotional (Solar Plexus)",
};

const inspOpenSelf = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    selection: { kind: "center", center: "Heart" },
  }),
);
assert.ok(inspOpenSelf.includes('data-testid="chart-inspector-open-checkin"'), "Open Center inspector renders check-in");
assert.ok(inspOpenSelf.includes("Am I trying to prove my worth?"), "Open Center self question renders");

const inspOpenOther = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    personName: "Maya",
    selection: { kind: "center", center: "Heart" },
  }),
);
assert.ok(inspOpenOther.includes("Is Maya overcommitting just to prove their worth?"), "Open Center other question renders");

const inspGateHangingSky = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    selection: { kind: "gate", gate: 48 },
    liveSkyGateSet: new Set([16]),
    skyLayerOn: false,
    onShowSkyLayer: () => {},
  }),
);
assert.ok(inspGateHangingSky.includes('data-channel-state="sky-bridge"'), "Gate 48 bridged by sky shows sky-bridge pill");
assert.ok(inspGateHangingSky.includes('data-testid="chart-inspector-show-sky"'), "Gate 48 bridged offers Show on Sky lens");

const inspGateHanging = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    selection: { kind: "gate", gate: 48 },
    liveSkyGateSet: new Set(),
  }),
);
assert.ok(inspGateHanging.includes('data-channel-state="hanging"'), "Gate 48 unbridged shows hanging pill");
assert.ok(inspGateHanging.includes("Needs Gate 16"), "Gate 48 unbridged names missing gate 16");

const inspGateComplete = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    selection: { kind: "gate", gate: 55 },
  }),
);
assert.ok(inspGateComplete.includes('data-channel-state="complete"'), "Gate 55 complete shows complete pill");
assert.ok(inspGateComplete.includes("Active channel"), "Gate 55 complete shows Active channel label");

const inspPlanetMoon = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    selection: { kind: "planet", side: "design", planet: "Moon" },
    liveSkyGateSet: new Set(),
  }),
);
assert.ok(inspPlanetMoon.includes('data-channel-state="hanging"'), "Planet Moon shows hanging reach pill");
assert.ok(inspPlanetMoon.includes("Inspect Gate 48"), "Planet Moon links to Gate 48 inspector");

const inspSignalOther = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    personName: "Maya",
    selection: { kind: "signal", signal: "signature" },
  }),
);
assert.ok(inspSignalOther.includes("Maya") && !enSecondPerson.test(inspSignalOther), "Signal inspector uses third-person");

for (const rel of [
  "src/lib/chartSynthesisCopy.ts",
  "src/lib/openCenterQuestions.ts",
  "src/components/MindStyleSection.tsx",
]) {
  const src = read(rel);
  assert.ok(!/[\u2013\u2014]/.test(src), `${rel} contains en/em dash`);
  assert.ok(!badCssOp.test(src), `${rel} contains CSS-var opacity modifier`);
}

// --- 7. Chart Round 2: circle bridge helpers, 3-layer map sync, relational bridge card ---
const {
  openCenterContrast,
  findCircleGateBridges,
  findCircleCenterDefiners,
  buildRelationalBridgeSummary,
} = await import("../src/lib/chartCircleBridge.ts");
const { ChartRelationalBridgeCard } = await import("../src/components/ChartRelationalBridgeCard.tsx");

const formalNlRe = /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/;
for (const center of CENTER_READING_ORDER) {
  for (const loc of ["en", "nl"]) {
    const c = openCenterContrast(center, loc);
    assert.ok(c.grounded && c.amplified, `openCenterContrast ${center} ${loc}`);
    assert.ok(!/[\u2013\u2014]/.test(c.grounded + c.amplified), `openCenterContrast dash ${center} ${loc}`);
    if (loc === "nl") {
      assert.ok(!formalNlRe.test(c.grounded) && !formalNlRe.test(c.amplified), `openCenterContrast NL informal ${center}`);
    }
  }
}

const makeSaved = (id, slot_kind, role, label, gates, definedCenters, channels = []) => ({
  id,
  slot_kind,
  role,
  label,
  birth_city: "Amsterdam",
  type: definedCenters.length === 0 ? "Reflector" : "Projector",
  profile: "6/2",
  chart: {
    defined_centers: definedCenters,
    activated_gates: gates,
    channels,
    type: definedCenters.length === 0 ? "Reflector" : "Projector",
    profile: "6/2",
  },
});

const selfSaved = makeSaved(
  1,
  "self",
  "self",
  "Ben",
  [18, 58, 39, 55, 48],
  ["Spleen", "Root", "Solar_Plexus"],
  [
    { gates: [18, 58], name: "Judgement" },
    { gates: [39, 55], name: "Emoting" },
  ],
);
const mayaPartner = makeSaved(
  2,
  "friend",
  "partner",
  "Maya",
  [16, 20, 34, 57, 10, 18, 58],
  ["Throat", "Sacral", "G", "Spleen"],
  [
    { gates: [20, 34], name: "Charisma" },
    { gates: [18, 58], name: "Judgement" },
  ],
);
const nadiaFriend = makeSaved(
  3,
  "friend",
  "person",
  "Nadia",
  [21, 45, 16, 48],
  ["Heart", "Throat"],
  [{ gates: [21, 45], name: "Money" }],
);
const junoDollar = makeSaved(
  4,
  "friend",
  "person",
  "Juno$&",
  [48, 39, 55],
  ["Root", "Solar_Plexus"],
  [{ gates: [39, 55], name: "Emoting" }],
);
const reflectorFriend = makeSaved(5, "friend", "person", "Rene", [11, 22], [], []);
const savedCircle = [selfSaved, nadiaFriend, mayaPartner];

const gateHitsSelf = findCircleGateBridges({
  targetMissingGate: 16,
  channelKey: "16-48",
  channelName: "The Wavelength",
  isSplitBridge: true,
  currentChartId: 1,
  savedPeople: savedCircle,
  personFallback: "Person",
  youLabel: "You",
});
assert.equal(gateHitsSelf.length, 2, "findCircleGateBridges finds Maya and Nadia");
assert.equal(gateHitsSelf[0].name, "Maya", "partner sorts before non-partner friend");

const gateHitsOther = findCircleGateBridges({
  targetMissingGate: 48,
  channelKey: "16-48",
  channelName: "The Wavelength",
  isSplitBridge: false,
  currentChartId: 2,
  savedPeople: savedCircle,
  personFallback: "Person",
  youLabel: "You",
});
assert.equal(gateHitsOther[0].isSelf, true, "self sorts first when viewing another person");
assert.equal(gateHitsOther[0].name, "You");

const heartDefiners = findCircleCenterDefiners({
  center: "Heart",
  currentChartId: 1,
  savedPeople: savedCircle,
  personFallback: "Person",
  youLabel: "You",
});
assert.deepEqual(
  heartDefiners.map((h) => h.name),
  ["Nadia"],
  "findCircleCenterDefiners finds Nadia for open Heart",
);

const splitPairSelf = makeSaved(
  10,
  "self",
  "self",
  "Ben",
  [18, 58, 39, 55, 48, 21, 45],
  ["Spleen", "Root", "Solar_Plexus", "Heart", "Throat"],
  [
    { gates: [18, 58], name: "Judgement" },
    { gates: [39, 55], name: "Emoting" },
    { gates: [21, 45], name: "Money" },
  ],
);
const splitPairMaya = makeSaved(
  11,
  "friend",
  "partner",
  "Maya",
  [16, 18, 58],
  ["Spleen", "Root"],
  [{ gates: [18, 58], name: "Judgement" }],
);
for (const loc of ["en", "nl"]) {
  const splitSum = buildRelationalBridgeSummary({
    selfRow: splitPairSelf,
    otherRow: splitPairMaya,
    locale: loc,
    personFallback: "Person",
  });
  assert.ok(splitSum.headline.includes("16") || splitSum.headline.includes("Maya"), `split summary ${loc}`);
  assert.ok(splitSum.chips.length > 0 && splitSum.highlightGates.includes(16));
  assert.ok(!/[\u2013\u2014]/.test(splitSum.headline), `split headline dash ${loc}`);

  const emSum = buildRelationalBridgeSummary({
    selfRow: selfSaved,
    otherRow: mayaPartner,
    locale: loc,
    personFallback: "Person",
  });
  assert.ok(emSum.highlightChannels.includes("16-48"), `em spark channel ${loc}`);
  assert.ok(!/[\u2013\u2014]/.test(emSum.headline), `em headline dash ${loc}`);

  const compSum = buildRelationalBridgeSummary({
    selfRow: selfSaved,
    otherRow: junoDollar,
    locale: loc,
    personFallback: "Person",
  });
  assert.ok(compSum.headline.includes("Juno$&"), `comp safe $& replacement ${loc}: ${compSum.headline}`);

  const reflSum = buildRelationalBridgeSummary({
    selfRow: selfSaved,
    otherRow: reflectorFriend,
    locale: loc,
    personFallback: "Person",
  });
  assert.ok(reflSum.headline.toLowerCase().includes("reflector"), `reflector summary ${loc}`);
  assert.ok(reflSum.chips.some((c) => c.id === "mirror-open"));
}

const bridgeCardEn = renderWithLocale(
  "en",
  React.createElement(ChartRelationalBridgeCard, {
    summary: buildRelationalBridgeSummary({
      selfRow: selfSaved,
      otherRow: mayaPartner,
      locale: "en",
      personFallback: "Person",
    }),
    soulHref: "/soul",
    activeChipId: null,
    showAllOnMap: false,
    onSelectChip: () => {},
    onToggleShowAll: () => {},
  }),
);
assert.ok(bridgeCardEn.includes('data-testid="chart-relational-bridge"'));
assert.ok(bridgeCardEn.includes('data-testid="chart-open-in-soul"'));
assert.ok(bridgeCardEn.includes('data-testid="chart-bridge-show-map"'));
assert.ok(bridgeCardEn.includes("With your chart"));

const bridgeCardNl = renderWithLocale(
  "nl",
  React.createElement(ChartRelationalBridgeCard, {
    summary: buildRelationalBridgeSummary({
      selfRow: selfSaved,
      otherRow: mayaPartner,
      locale: "nl",
      personFallback: "Persoon",
    }),
    soulHref: "/soul",
    activeChipId: null,
    showAllOnMap: true,
    onSelectChip: () => {},
    onToggleShowAll: () => {},
  }),
);
assert.ok(bridgeCardNl.includes("Met jouw chart"));

const r2LayersHtml = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, {
    ...graphProps,
    mapLayer: "chart",
    syncedTab: "centers",
    syncedCenterFilter: "open",
    liveSkyBridgeCount: 1,
    relationalHighlight: {
      active: true,
      gates: new Set([16, 48]),
      channels: new Set(["16-48"]),
    },
    relationalBridgeSlot: React.createElement("div", { "data-testid": "bridge-slot-marker" }, "Bridge"),
  }),
);
assert.ok(r2LayersHtml.includes('data-testid="chart-map-layers"'), "3-layer segmented bar renders");
assert.ok(r2LayersHtml.includes('data-testid="chart-layer-chart"'), "Chart layer pill renders");
assert.ok(r2LayersHtml.includes('data-testid="chart-today-sky-toggle"'), "Sky layer pill renders");
assert.ok(!r2LayersHtml.includes('data-testid="chart-layer-variables"'), "Variables layer pill is removed from top map bar");
assert.ok(!r2LayersHtml.includes('data-testid="chart-toggle-center-labels"'), "Aa label toggle is removed from top map bar");
assert.ok(r2LayersHtml.includes('data-testid="bridge-slot-marker"'), "Relational bridge slot renders");

const r2ChannelsSyncHtml = renderWithLocale(
  "en",
  React.createElement(ChartBodygraph, {
    ...graphProps,
    mapLayer: "chart",
    syncedTab: "channels",
  }),
);
assert.ok(r2ChannelsSyncHtml.includes("chart-v9-ch-pill"), "Channels lower tab passively syncs channel pills");

const inspOpenCircle = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    savedPeople: savedCircle,
    currentChartId: 1,
    selection: { kind: "center", center: "Heart" },
  }),
);
assert.ok(inspOpenCircle.includes('data-testid="chart-inspector-open-contrast"'), "Open Heart shows Grounded vs Amplified contrast");
assert.ok(inspOpenCircle.includes('data-testid="chart-inspector-circle-cond"'), "Open Heart shows circle conditioning");
assert.ok(inspOpenCircle.includes("Nadia"), "Open Heart names Nadia");

const inspGateCircleSelf = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    savedPeople: savedCircle,
    currentChartId: 1,
    selection: { kind: "gate", gate: 48 },
    liveSkyGateSet: new Set(),
  }),
);
assert.ok(inspGateCircleSelf.includes('data-testid="chart-inspector-circle-bridge"'), "Gate 48 shows circle bridge hits");
assert.ok(inspGateCircleSelf.includes("Maya"), "Gate 48 names Maya");

const inspGateCircleOther = renderWithLocale(
  "en",
  React.createElement(ChartInspectorPanel, {
    ...inspectorBaseProps,
    personName: "Maya",
    savedPeople: savedCircle,
    currentChartId: 2,
    activatedGates: new Set([16, 20, 34, 57, 10, 18, 58]),
    activeChannels: normalizeActiveChannels([{ gates: [18, 58], name: "Judgement" }], {}),
    selection: { kind: "gate", gate: 16 },
    liveSkyGateSet: new Set(),
  }),
);
assert.ok(inspGateCircleOther.includes('data-testid="chart-inspector-circle-bridge"'), "Other Gate 16 shows self bridge");
assert.ok(inspGateCircleOther.includes("You complete this for Maya"), "Other Gate 16 flips perspective to You");

console.log(`PASS assert-chart-ux-proposal-1 (${enP1.size} EN/NL chart.p1.* keys verified)`);
