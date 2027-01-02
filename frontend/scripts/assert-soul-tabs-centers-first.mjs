/**
 * Soul tabs sequence (Centers before Channels) and Essentials alignment assertions.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-soul-tabs-centers-first.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractKeys(file, prefix) {
  const src = read(file);
  const re = new RegExp(
    `"(?:${prefix.replace(/\./g, "\\.")}[^"]+)":\\s*("(?:[^"\\\\]|\\\\.)*")`,
    "g",
  );
  const map = new Map();
  let m;
  while ((m = re.exec(src))) {
    const keyMatch = /^"([^"]+)"/.exec(m[0]);
    if (keyMatch) map.set(keyMatch[1], JSON.parse(m[1]));
  }
  return map;
}

function placeholders(str) {
  return [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(",");
}

function assertCleanLocalized(locale, key, val) {
  assert.ok(val.trim().length > 0, `Empty ${locale} value for ${key}`);
  assert.doesNotMatch(val, /[\u2013\u2014]/, `Em/en dash in ${locale} ${key}: ${val}`);
  assert.doesNotMatch(val, /[\u201C\u201D\u2018\u2019\u00AB\u00BB]/, `Curly/guillemet quote in ${locale} ${key}: ${val}`);
  if (locale === "nl") {
    assert.doesNotMatch(val, /\b(u|uw|uzelf)\b/i, `Formal Dutch pronoun in ${key}: ${val}`);
    assert.doesNotMatch(val, /Zonnevlecht/i, `Zonnevlecht forbidden in ${key}: ${val}`);
    assert.doesNotMatch(val, /, en /, `Literal ', en ' comma in ${key}: ${val}`);
  }
  if (locale === "es") {
    assert.doesNotMatch(
      val,
      /\b(usted|ustedes|vosotros|vosotras|vuestro|vuestra|vuestros|vuestras)\b/i,
      `Formal/vosotros Spanish in ${key}: ${val}`,
    );
    assert.doesNotMatch(val, /\bHuman Design\b/i, `Untranslated 'Human Design' in ${key}: ${val}`);
    assert.doesNotMatch(val, /\b(aparcar|ordenador|móvil|coger)\b/i, `Peninsular-only word in ${key}: ${val}`);
  }
}

// 1. Exact 15 soul.tab.* keys across EN, NL, ES + existing count locks
const enTab = extractKeys("src/lib/i18n/messages/en.ts", "soul.tab.");
const nlTab = extractKeys("src/lib/i18n/messages/nl.ts", "soul.tab.");
const esTab = extractKeys("src/lib/i18n/messages/es.ts", "soul.tab.");

assert.equal(enTab.size, 15, `Expected 15 EN soul.tab.* keys, got ${enTab.size}`);
assert.equal(nlTab.size, 15, `Expected 15 NL soul.tab.* keys, got ${nlTab.size}`);
assert.equal(esTab.size, 15, `Expected 15 ES soul.tab.* keys, got ${esTab.size}`);

for (const [k, enVal] of enTab) {
  assert.ok(nlTab.has(k), `Missing NL key: ${k}`);
  assert.ok(esTab.has(k), `Missing ES key: ${k}`);
  const nlVal = nlTab.get(k);
  const esVal = esTab.get(k);
  assert.equal(placeholders(enVal), placeholders(nlVal), `EN/NL placeholder mismatch for ${k}`);
  assert.equal(placeholders(enVal), placeholders(esVal), `EN/ES placeholder mismatch for ${k}`);
  assertCleanLocalized("en", k, enVal);
  assertCleanLocalized("nl", k, nlVal);
  assertCleanLocalized("es", k, esVal);
}

// Existing prefix counts remain strictly locked
assert.equal(extractKeys("src/lib/i18n/messages/en.ts", "soul.calm.").size, 14);
assert.equal(extractKeys("src/lib/i18n/messages/en.ts", "soul.aligned.").size, 44);
assert.equal(extractKeys("src/lib/i18n/messages/en.ts", "soul.ess.").size, 53);

// 2. Centers-before-Channels copy & native Playbook labels
const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const esSrc = read("src/lib/i18n/messages/es.ts");

assert.ok(enSrc.includes('"soul.ess.deeperSubtitle": "Playbook · 9 Centers · Channels"'));
assert.ok(nlSrc.includes('"soul.ess.deeperSubtitle": "Draaiboek · 9 Centra · Kanalen"'));
assert.ok(esSrc.includes('"soul.ess.deeperSubtitle": "Guía · 9 Centros · Canales"'));

assert.ok(nlSrc.includes('"soul.ess.openInPlaybook": "Open in Draaiboek"'));
assert.ok(nlSrc.includes('"soul.ess.allTipsPlaybook": "Alle tips in Draaiboek"'));
assert.ok(esSrc.includes('"soul.ess.openInPlaybook": "Abrir en Guía"'));
assert.ok(esSrc.includes('"soul.ess.allTipsPlaybook": "Todos los consejos en Guía"'));

assert.ok(enSrc.includes('"guide.soul.play.title": "Playbook, Centers & Channels"'));
assert.ok(nlSrc.includes('"guide.soul.play.title": "Draaiboek, Centra & Kanalen"'));
assert.ok(esSrc.includes('"guide.soul.play.title": "Guía práctica, Centros y Canales"'));

assert.ok(enSrc.includes('"soul.aligned.channels.titleOne": "1 way you and {name} connect"'));
assert.ok(enSrc.includes('"soul.aligned.channels.titleMany": "{count} ways you and {name} connect"'));

// 3. Unit-test buildSoulCenterGroups sharedTip coverage across all 9 centers x 3 locales
assert.equal(typeof stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const helperRaw = read("src/lib/soulBottomTabs.ts");
const stubbed = helperRaw
  .replace(/import\s+type\s*\{[^}]*\}\s*from\s*"@\/lib\/api";/, "")
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/bodygraphGeometryV2";/,
    `const CHANNEL_NAMES = { "6-59": "Intimacy" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/hdCore";/,
    `const displayCenter = (c) => ({ G: "G / Identity", Heart: "Ego / Heart", Solar_Plexus: "Solar Plexus" }[c] || c.replace(/_/g, " "));`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.nl";/,
    `const NL_SOUL_CHANNEL_NAMES = { "6-59": "Intimiteit" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.es";/,
    `const ES_SOUL_CHANNEL_NAMES = { "6-59": "Intimidad" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/soulCenterCounts";/,
    `const bothOpenDefinedTogether = (dir, center, defined) => Boolean(defined && dir === "both_open" && defined.includes(center));`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/soulMechanicsUpgrade";/,
    `const readChannelEntries = () => []; const soulChannelElementId = () => "el";`,
  );

const helperJs = stripTypeScriptTypes(stubbed, { mode: "strip" });
const mod = await import(
  `data:text/javascript;base64,${Buffer.from(helperJs, "utf8").toString("base64")}`
);

const ALL_CENTERS = [
  "Head",
  "Ajna",
  "Throat",
  "G",
  "Heart",
  "Solar_Plexus",
  "Sacral",
  "Spleen",
  "Root",
];
const allDefinedStrip = ALL_CENTERS.map((center) => ({
  center,
  self: "defined",
  friend: "defined",
  direction: "both_defined",
  hint: "",
}));

for (const locale of ["en", "nl", "es"]) {
  const grp = mod.buildSoulCenterGroups({
    strip: allDefinedStrip,
    compositeDefinedCenters: ALL_CENTERS,
    locale,
    friendName: "Alex",
  });
  assert.equal(grp.shared.length, 9, `Expected 9 shared centers in ${locale}`);
  for (const row of grp.shared) {
    assert.ok(row.tip && row.tip.trim().length > 10, `Missing sharedTip for ${row.center} (${locale})`);
    assert.notEqual(row.tip, row.cue, `sharedTip must add insight beyond cue for ${row.center} (${locale})`);
    assert.ok(row.humanName && row.humanName.trim().length > 0, `Missing humanName for ${row.center} (${locale})`);
    assertCleanLocalized(locale, `sharedTip.${row.center}`, row.tip);
    assertCleanLocalized(locale, `humanName.${row.center}`, row.humanName);
  }
  const byKey = new Map(grp.shared.map((r) => [r.key, r.humanName]));
  if (locale === "en") {
    assert.equal(byKey.get("G"), "Direction · G Center");
    assert.equal(byKey.get("Solar_Plexus"), "Emotions · Solar Plexus");
    assert.equal(byKey.get("Sacral"), "Energy · Sacral");
  } else if (locale === "nl") {
    assert.equal(byKey.get("G"), "Richting · G-centrum");
    assert.equal(byKey.get("Solar_Plexus"), "Gevoel · Solar Plexus");
    assert.equal(byKey.get("Sacral"), "Energie · Sacraal");
  } else {
    assert.equal(byKey.get("G"), "Dirección · Centro G");
    assert.equal(byKey.get("Solar_Plexus"), "Emociones · Plexo Solar");
    assert.equal(byKey.get("Sacral"), "Energía · Sacral");
  }
}

// 4. Static ordering: Centers before Channels across page, Essentials drawer, Why pills
const page = read("src/app/soul/page.tsx");
const ess = read("src/components/soul/SoulEssentialsPanel.tsx");
const why = read("src/lib/soulWhyExplainer.ts");
const editorial = read("src/lib/soulEditorialCopy.ts");
const love = read("src/components/soul/PartnerOverviewCard.tsx");
const playbook = read("src/components/soul/SoulPlaybookPanel.tsx");
const centers = read("src/components/soul/SoulCentersPanel.tsx");
const channels = read("src/components/soul/SoulChannelsExplorer.tsx");
const css = read("src/components/soul/soul-nav.css");

const tabsIdxStart = page.indexOf("const sectionTabs");
const tabCentersIdx = page.indexOf('id: "centers"', tabsIdxStart);
const tabChannelsIdx = page.indexOf('id: "channels"', tabsIdxStart);
assert.ok(tabCentersIdx > 0 && tabChannelsIdx > tabCentersIdx, "sectionTabs must place Centers before Channels");

const jsxCentersIdx = page.indexOf('currentSection === "centers"');
const jsxChannelsIdx = page.indexOf('currentSection === "channels"');
assert.ok(jsxCentersIdx > 0 && jsxChannelsIdx > jsxCentersIdx, "JSX branches must render Centers before Channels");

assert.ok(
  ess.indexOf('id: "centers" as const') < ess.indexOf('id: "channels" as const'),
  "SoulEssentialsPanel Beat 5 must list Centers before Channels",
);

const firstBridgeCenters = why.indexOf('id: "bridge-centers"');
const firstBridgeChannels = why.indexOf('id: "bridge-channels"');
assert.ok(firstBridgeCenters > 0 && firstBridgeChannels > firstBridgeCenters, "Partner bridgePills must list Centers before Channels");
const secondBridgeCenters = why.indexOf('id: "bridge-centers"', firstBridgeCenters + 1);
const secondBridgeChannels = why.indexOf('id: "bridge-channels"', firstBridgeChannels + 1);
assert.ok(secondBridgeCenters > 0 && secondBridgeChannels > secondBridgeCenters, "Non-partner bridgePills must list Centers before Channels");

assert.ok(editorial.includes('circuit_bridge: { en: "How you connect"'), "Playbook circuit_bridge EN uses 'How you connect'");

// 5. Alignment invariants across all 4 deeper tabs + CSS
assert.ok(love.includes("quietTypeProfile(") && love.includes("displayType("), "Love localizes pairMeta");
assert.ok(!love.includes('t("soul.partner.typesAnd"'), "Love removes unlocalized typesAnd pill");
assert.ok(love.includes("soul-ess-compass-grid"), "Love How you both love uses Essentials compass grid");
assert.ok(love.includes('data-testid="soul-love-next-playbook"'), "Love includes next-tab bridge to Playbook");
assert.ok(love.includes('t("soul.tab.loveClickTitle")'), "Love Card 3 includes aligned header bar");

const guidanceBlock = love.slice(love.indexOf("function GuidanceBlock"), love.indexOf("export default function PartnerOverviewCard"));
assert.ok(guidanceBlock.includes("<TryFooter"), "GuidanceBlock renders definedTogether try line via TryFooter");
assert.ok(!guidanceBlock.includes("firstLinePreview("), "GuidanceBlock does not use firstLinePreview");

assert.ok(playbook.includes("soul-aligned-action-box"), "Playbook renders tinted action boxes");
assert.ok(playbook.includes('t("soul.tab.playbookSheetTitle")'), "Playbook renders sheet header bar");
assert.ok(playbook.includes("display-serif text-[22px]"), "Playbook renders editorial serif intro card");
assert.ok(playbook.includes('data-testid="soul-playbook-next-centers"'), "Playbook includes next-tab bridge to Centers");
assert.ok(!playbook.includes('<span className="sr-only">{kicker}</span>'), "Playbook kicker is visible, not sr-only");

assert.ok(centers.includes('data-testid="soul-centers-next-channels"'), "Centers includes next-tab bridge to Channels");
assert.ok(centers.includes('grp === "shared" ?'), "Centers shows two-person chips for shared centers");
assert.ok(centers.includes('grp === "open" ?'), "Centers shows two-person chips for open centers");
assert.ok(centers.includes('t("soul.tab.centersStatPill"'), "Centers Glance card shows right-side stat pill");
assert.ok(centers.includes("{item.humanName}"), "Centers renders plain-first humanName");
assert.doesNotMatch(centers, /\b(Person|Persoon)\b/, "Centers stays free of Person/Persoon");

assert.ok(channels.includes('data-testid="soul-channels-back-centers"'), "Channels includes back-to-Centers bridge");
assert.ok(channels.includes('t("soul.tab.channelsStatPill"'), "Channels intro card shows right-side stat pill");
assert.ok(channels.includes("text-[15px] font-semibold leading-snug text-fg"), "Channels aligns accordion headings to 15px");

// Guard against regressions of eliminated mechanical/harsh copy across Soul copy files
const bannedCopyPatterns = [
  /Open \+ Open/i,
  /Abierto \+ Abierto/i,
  /complete the wire/i,
  /where it scrapes/i,
  /experienced cleanly/i,
  /experiences it cleanly/i,
  /the channel closes/i,
  /lock ideas into clearer frameworks/i,
  /unmistakably yours/i,
];
for (const [label, src] of [
  ["en.ts", enSrc],
  ["nl.ts", nlSrc],
  ["es.ts", esSrc],
  ["todaySoul.en.ts", read("src/lib/i18n/messages/todaySoul.en.ts")],
  ["todaySoul.nl.ts", read("src/lib/i18n/messages/todaySoul.nl.ts")],
  ["todaySoul.es.ts", read("src/lib/i18n/messages/todaySoul.es.ts")],
  ["soulBottomTabs.ts", helperRaw],
  ["soulEditorialCopy.ts", editorial],
]) {
  for (const re of bannedCopyPatterns) {
    assert.doesNotMatch(src, re, `Eliminated phrase ${re} reappeared in ${label}`);
  }
}

// Bead color harmony + .soul-aligned-action-box in CSS
const sparkedRule = css.slice(css.indexOf(".soul-ess-bead.is-sparked"), css.indexOf(".soul-ess-bead.is-open"));
assert.ok(sparkedRule.includes("background: var(--energy);"), "Essentials sparked bead matches solid amber Together dot");
const openBeadRule = css.slice(css.indexOf(".soul-ess-bead.is-open"), css.indexOf(".soul-ess-legend-dot {"));
assert.ok(openBeadRule.includes("1.5px dashed var(--fg-muted)"), "Essentials open bead matches dashed muted Open dot");
assert.ok(css.includes(".soul-aligned-action-box"), "soul-nav.css defines .soul-aligned-action-box");

// Hygiene across touched files
const opens = (css.match(/\{/g) || []).length;
const closes = (css.match(/\}/g) || []).length;
assert.equal(opens, closes, `Unbalanced CSS braces in soul-nav.css: {=${opens} }=${closes}`);

for (const [name, src] of [
  ["soulBottomTabs.ts", helperRaw],
  ["soulWhyExplainer.ts", why],
  ["soulEditorialCopy.ts", editorial],
  ["PartnerOverviewCard.tsx", love],
  ["SoulPlaybookPanel.tsx", playbook],
  ["SoulCentersPanel.tsx", centers],
  ["SoulChannelsExplorer.tsx", channels],
  ["SoulEssentialsPanel.tsx", ess],
  ["soul/page.tsx", page],
  ["soul-nav.css", css],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left forbidden in ${name}`);
  assert.doesNotMatch(src, /text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/, `Sub-12px font class in ${name}`);
  assert.doesNotMatch(src, /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/i, `Sub-12px font-size in ${name}`);
  assert.doesNotMatch(
    src,
    /(?:bg|border|text|ring)-(?:canvas|surface|elevated|sunken|fg|growth|energy|recovery|danger|border)\/\d+/,
    `CSS-var slash opacity modifier forbidden in ${name}`,
  );
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /[\u2013\u2014]/, `Em/en dash forbidden in ${name}`);
}

console.log(
  "PASS: assert-soul-tabs-centers-first.mjs (15 soul.tab.* keys x3, 9 sharedTip x3, Centers-before-Channels, alignment & hygiene)",
);
