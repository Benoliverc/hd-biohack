import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(frontendDir, rel), "utf8");

function extractMessagesBlock(src) {
  const map = new Map();
  const re = /^\s*"([^"]+)":\s*"((?:\\.|[^"\\])*)"/gm;
  let match;
  while ((match = re.exec(src)) !== null) {
    map.set(match[1], match[2]);
  }
  return map;
}

function placeholders(str) {
  return [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();
}

function checkBalancedBraces(css, label) {
  let depth = 0;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    assert.ok(depth >= 0, `${label}: negative brace depth at index ${i}`);
  }
  assert.equal(depth, 0, `${label}: unbalanced braces (final depth ${depth})`);
}

const en = extractMessagesBlock(read("src/lib/i18n/messages/en.ts"));
const nl = extractMessagesBlock(read("src/lib/i18n/messages/nl.ts"));
const tsEn = extractMessagesBlock(read("src/lib/i18n/messages/todaySoul.en.ts"));
const tsNl = extractMessagesBlock(read("src/lib/i18n/messages/todaySoul.nl.ts"));

const coreKeys = [
  "chart.p1.arrowsTapHint",
  "chart.p1.coreBlueprintTitle",
  "chart.p1.readMoreSections",
  "chart.p1.closeGuide",
  "chart.p1.deeperLayersTitle",
  "chart.p1.deeperLayersCount",
  "chart.p1.deeperPlanetsShort",
  "chart.p1.expandAllPrompt",
  "chart.p1.expandAllBtn",
  "chart.p1.collapseAllBtn",
  "chart.p1.inspectOnMap",
  "protocols.v2.kitPickPill",
  "protocols.v2.kitPickDone",
  "protocols.v2.guardBadge",
  "protocols.v2.guardAria",
  "protocols.v2.basicsAria",
  "protocols.v2.weekDaysPill",
];

for (const key of coreKeys) {
  assert.ok(en.has(key), `missing EN key: ${key}`);
  assert.ok(nl.has(key), `missing NL key: ${key}`);
  const enVal = en.get(key);
  const nlVal = nl.get(key);
  assert.deepEqual(
    placeholders(enVal),
    placeholders(nlVal),
    `placeholder mismatch for ${key}: EN=${enVal} vs NL=${nlVal}`,
  );
  assert.ok(!/[—–]/.test(enVal), `EN key ${key} contains em/en-dash: ${enVal}`);
  assert.ok(!/[—–]/.test(nlVal), `NL key ${key} contains em/en-dash: ${nlVal}`);
  assert.ok(!/\bu\b|\buw\b/i.test(nlVal), `NL key ${key} uses formal u/uw: ${nlVal}`);
  assert.ok(!/zonnevlecht/i.test(nlVal), `NL key ${key} uses Zonnevlecht: ${nlVal}`);
  assert.ok(!/,\s+en\s+/i.test(nlVal), `NL key ${key} contains ", en ": ${nlVal}`);
  if (key.startsWith("protocols.v2.")) {
    assert.ok(!/%/.test(enVal), `EN key ${key} contains %: ${enVal}`);
    assert.ok(!/%/.test(nlVal), `NL key ${key} contains %: ${nlVal}`);
  }
}

const soulHintKey = "soul.upgrade.spectrum.tapBarHint";
assert.ok(tsEn.has(soulHintKey), `missing todaySoul EN key: ${soulHintKey}`);
assert.ok(tsNl.has(soulHintKey), `missing todaySoul NL key: ${soulHintKey}`);
assert.deepEqual(placeholders(tsEn.get(soulHintKey)), placeholders(tsNl.get(soulHintKey)));
assert.ok(!/[—–]/.test(tsEn.get(soulHintKey)), `EN ${soulHintKey} contains em/en-dash`);
assert.ok(!/[—–]/.test(tsNl.get(soulHintKey)), `NL ${soulHintKey} contains em/en-dash`);
assert.ok(!/\bu\b|\buw\b/i.test(tsNl.get(soulHintKey)), `NL ${soulHintKey} uses formal u/uw`);
assert.ok(!/zonnevlecht/i.test(tsNl.get(soulHintKey)), `NL ${soulHintKey} uses Zonnevlecht`);

// Chart Essentials invariants
const chartTabs = read("src/components/ChartProposalTabs.tsx");
const chartArrows = read("src/components/ChartFourArrowsCard.tsx");
const profilePage = read("src/app/profile/page.tsx");
const chartCss = read("src/app/profile/chart-field-notes.css");

const synthIdMatch = chartTabs.match(/<span[\s\S]{0,200}data-testid="chart-synth-identity"[\s\S]{0,120}>/);
assert.ok(synthIdMatch, "chart-synth-identity span missing in ChartProposalTabs.tsx");
assert.ok(!/bg-growth-soft|border-growth/.test(synthIdMatch[0]), "chart-synth-identity must stay plain (no green pill highlight)");
assert.ok(chartTabs.includes('data-testid="chart-synthesis-open-antenna-drawer"'), "antenna drawer testid missing");
assert.ok(chartTabs.includes('data-testid="chart-core-blueprint"'), "core blueprint sheet missing");
assert.ok(chartTabs.includes('t("chart.p1.readMoreSections"'), "readMoreSections label missing");
assert.ok(chartTabs.includes('t("chart.p1.closeGuide")'), "closeGuide button missing");
assert.ok(chartTabs.includes('data-testid="chart-deeper-layers"'), "deeper layers card missing");
assert.ok(chartTabs.includes("const [deeperOpen, setDeeperOpen] = useState(false);"), "deeperOpen must default false");
assert.ok(chartTabs.includes("const [planetsOpen, setPlanetsOpen] = useState(false);"), "planetsOpen must default false");
assert.ok(chartTabs.includes("crossExpandToken"), "crossExpandToken prop missing in ChartProposalTabs.tsx");
assert.ok(chartTabs.includes('data-testid="chart-expand-all-bar"'), "expand-all bar missing");
assert.ok(chartTabs.includes('data-testid="chart-expand-all-btn"'), "expand-all button missing");
assert.ok(chartTabs.includes('id="deep-dive-incarnation-cross"'), "incarnation cross anchor missing");
assert.ok(chartTabs.includes('id="deep-dive-planets"'), "planets anchor missing");

assert.ok(profilePage.includes("const [crossExpandToken, setCrossExpandToken] = useState(0);"), "crossExpandToken state missing in profile/page.tsx");
assert.ok(profilePage.includes("crossExpandToken={crossExpandToken}"), "crossExpandToken not passed to ChartProposalTabs");

assert.ok(
  chartArrows.includes("const [selectedKey, setSelectedKey] = useState<VariableKey | null>(null);"),
  "ChartFourArrowsCard must start unselected (null)",
);
assert.ok(chartArrows.includes('data-testid="chart-arrows-tap-hint"'), "arrows tap hint missing");

checkBalancedBraces(chartCss, "chart-field-notes.css");
assert.ok(chartCss.includes(".chart-synth-antenna-footer"), "antenna footer CSS missing");
assert.ok(chartCss.includes(".chart-synth-antenna-drawer"), "antenna drawer CSS missing");

// Protocols Rhythm invariants
const protoRhythm = read("src/components/protocols/ProtocolsRhythmTab.tsx");
const protoCss = read("src/components/protocols/protocols-blueprint.css");
const biohackPage = read("src/app/biohack/page.tsx");

assert.ok(protoRhythm.includes("proto-kit-ribbon"), "proto-kit-ribbon missing in ProtocolsRhythmTab.tsx");
assert.ok(protoRhythm.includes("proto-support-sheet"), "proto-support-sheet missing in ProtocolsRhythmTab.tsx");
assert.ok(protoRhythm.includes("const [guardrailsOpen, setGuardrailsOpen] = useState(false);"), "guardrailsOpen must default false");
assert.ok(protoRhythm.includes("const [basicsOpen, setBasicsOpen] = useState(false);"), "basicsOpen must default false");
assert.ok(protoRhythm.includes('data-testid="protocols-guardrails-toggle"'), "guardrails toggle missing");
assert.ok(protoRhythm.includes('data-testid="protocols-basics-toggle"'), "basics toggle missing");
assert.ok(protoRhythm.includes("proto-dot"), "ambient proto-dot strip missing");
assert.ok(biohackPage.includes('data-testid="week-day-dots"'), "week-day-dots missing in WeekSkyCard");

checkBalancedBraces(protoCss, "protocols-blueprint.css");
assert.ok(!/font-family:\s*Georgia/i.test(protoCss), "protocols-blueprint.css must not use Georgia");
const protoCardBlock = protoCss.match(/\.proto-card\s*\{[^}]*\}/);
assert.ok(protoCardBlock && !/box-shadow\s*:/.test(protoCardBlock[0]), ".proto-card base rule must not declare box-shadow");

// Soul Connection invariants
const soulSpectrums = read("src/components/soul/SoulSpectrumsPanel.tsx");
const soulHero = read("src/components/soul/SoulHeroCard.tsx");

assert.ok(
  soulSpectrums.includes("const [openId, setOpenId] = useState<string | null>(null);"),
  "SoulSpectrumsPanel must start collapsed (null)",
);
assert.ok(soulSpectrums.includes('data-testid="soul-spectrum-hint"'), "soul-spectrum-hint missing");
assert.ok(
  soulHero.includes("{!showWhy && closed.paragraph2 ?"),
  "SoulHeroCard must hide paragraph2 on closed face when showWhy is true",
);
const whyBodyIdx = soulHero.indexOf('className="soul-hero-why-body');
const para2InsideWhyIdx = soulHero.indexOf('data-testid="soul-hero-paragraph-2"', whyBodyIdx);
assert.ok(whyBodyIdx > 0 && para2InsideWhyIdx > whyBodyIdx, "paragraph2 must render inside soul-hero-why-body");

// Hygiene checks across modified Option 1 UI files
const touchedUiFiles = [
  "src/components/ChartProposalTabs.tsx",
  "src/components/ChartFourArrowsCard.tsx",
  "src/components/protocols/ProtocolsRhythmTab.tsx",
  "src/components/protocols/protocols-blueprint.css",
  "src/components/soul/SoulSpectrumsPanel.tsx",
  "src/components/soul/SoulHeroCard.tsx",
  "src/app/profile/chart-field-notes.css",
];

for (const rel of touchedUiFiles) {
  const content = read(rel);
  assert.ok(!/\bborder-left\b/.test(content), `${rel}: must not use border-left`);
  assert.ok(!/\bborder-l-[234]\b/.test(content), `${rel}: must not use border-l-[234]`);
  assert.ok(!/role="tablist"/.test(content), `${rel}: must not use role="tablist"`);
  assert.ok(!/text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/.test(content), `${rel}: sub-12px Tailwind font detected`);
  assert.ok(!/font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/.test(content), `${rel}: sub-12px CSS font-size detected`);
  assert.ok(
    !/(?:bg|text|border)-(?:canvas|elevated|sunken|fg|fg-secondary|fg-muted|growth|growth-soft|growth-ink|energy|energy-soft|energy-ink|border)\/\d+/.test(
      content,
    ),
    `${rel}: CSS-var Tailwind slash opacity modifier detected`,
  );
}

console.log("Option 1 calm default assertions passed.");
