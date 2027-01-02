/**
 * Soul Essentials regression & exhaustive pair verification.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-soul-essentials.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractKeys(file, prefix) {
  const src = read(file);
  const re = new RegExp(
    `"(?:${prefix.replace(/\./g, "\\.")}[^"]+)":\\s*("([^"\\\\]|\\\\.)*"|\`[^\`]*\`)`,
    "g",
  );
  const out = new Map();
  let m;
  while ((m = re.exec(src)) !== null) {
    const keyMatch = /^"([^"]+)"/.exec(m[0]);
    if (keyMatch) out.set(keyMatch[1], m[1].slice(1, -1));
  }
  return out;
}

function placeholders(str) {
  return [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(",");
}

function assertCleanCopy(text, locale, label) {
  assert.ok(!/[—–]/.test(text), `Em/en dash found in ${label} (${locale}): ${text}`);
  assert.ok(!/[“”‘’«»]/.test(text), `Curly/guillemet quote found in ${label} (${locale}): ${text}`);
  assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(text), `Unreplaced placeholder in ${label} (${locale}): ${text}`);
  if (locale === "en") {
    assert.ok(!/\byou's\b/i.test(text), `Broken possessive "you's" in ${label}: ${text}`);
    assert.ok(
      !/(?<!\bof\s)\byou(?:\s+happily|\s+still)?\s+(?:enjoys|thrives|brings|spots|sparks|moves|asks|benefits|clears|feels|finds|focuses|gets|has|holds|keeps|knows|launches|loses|loves|needs|notices|reacts|recharges|runs|wants|is)\b/i.test(text),
      `Broken EN 3rd-person verb with "you" in ${label}: ${text}`,
    );
    assert.ok(!/\.\s+you\b/.test(text), `Uncapitalized sentence start ". you" in ${label}: ${text}`);
  }
  if (locale === "nl") {
    assert.ok(!/\b(u|uw|uzelf)\b/i.test(text), `Formal Dutch pronoun in ${label}: ${text}`);
    assert.ok(!/Zonnevlecht/i.test(text), `Zonnevlecht forbidden in ${label}: ${text}`);
    assert.ok(!/, en /.test(text), `Literal ', en ' comma in ${label}: ${text}`);
    assert.ok(!/\bjij's\b/i.test(text), `Broken possessive "jij's" in ${label}: ${text}`);
    assert.ok(!/\b(van|voor|met|bij|naast|op|naar|aan|laat|geef|geeft|houdt|helpt|zet|bied|vraag|gun|informeer|stel|scheelt|over|rond|tegenover|door)\s+jij\b/i.test(text), `Object "jij" should be "jou" in ${label}: ${text}`);
    assert.ok(!/\bjij\s+heeft\b/i.test(text), `"jij heeft" should be "jij hebt" in ${label}: ${text}`);
    assert.ok(!/\.\s+(?:jij|jou)\b/.test(text), `Uncapitalized sentence start in NL ${label}: ${text}`);
  }
  if (locale === "es") {
    assert.ok(!/\b(usted|ustedes|vosotros|vosotras|vuestro|vuestra|vuestros|vuestras)\b/i.test(text), `Formal/vosotros Spanish pronoun in ${label}: ${text}`);
    assert.ok(!/\bHuman Design\b/i.test(text), `Untranslated 'Human Design' in ${label}: ${text}`);
    assert.ok(!/\b(aparcar|ordenador|móvil|coger)\b/i.test(text), `Peninsular-only word in ${label}: ${text}`);
    assert.ok(!/\b(a|de|para|con|en)\s+tú\b/i.test(text), `Prepositional "tú" should be "ti"/"contigo" in ${label}: ${text}`);
    assert.ok(!/\btú\s+(?:se\s+mueve|lo\s+siente|abra|abre|acelere|aclara|afina|aporta|asimile|avance|avanza|brilla|canalice|comparte|cuida|decide|descansa|descanse|detecta|disfruta|ejecute|elija|encienda|enciende|florece|gire|inicie|lleva|necesita|percibe|pida|pide|piense|pierde|pruebe|pula|quiere|reacciona|recarga|rinde|sabe|siente|sigue|sostiene|trae|ve)\b/i.test(text), `Broken ES 3rd-person verb with "tú" in ${label}: ${text}`);
    assert.ok(!/\.\s+tú\b/.test(text), `Uncapitalized sentence start ". tú" in ${label}: ${text}`);
  }
}

// 1. i18n: exact 53 soul.ess.* key parity across EN / NL / ES
const enEss = extractKeys("src/lib/i18n/messages/en.ts", "soul.ess.");
const nlEss = extractKeys("src/lib/i18n/messages/nl.ts", "soul.ess.");
const esEss = extractKeys("src/lib/i18n/messages/es.ts", "soul.ess.");

assert.equal(enEss.size, 53, `Expected 53 EN soul.ess.* keys, got ${enEss.size}`);
assert.equal(nlEss.size, 53, `Expected 53 NL soul.ess.* keys, got ${nlEss.size}`);
assert.equal(esEss.size, 53, `Expected 53 ES soul.ess.* keys, got ${esEss.size}`);

for (const [key, enVal] of enEss.entries()) {
  assert.ok(nlEss.has(key), `Missing NL key: ${key}`);
  assert.ok(esEss.has(key), `Missing ES key: ${key}`);
  const nlVal = nlEss.get(key);
  const esVal = esEss.get(key);
  assert.equal(placeholders(enVal), placeholders(nlVal), `EN/NL placeholder mismatch for ${key}`);
  assert.equal(placeholders(enVal), placeholders(esVal), `EN/ES placeholder mismatch for ${key}`);
  for (const [loc, val] of [["en", enVal], ["nl", nlVal], ["es", esVal]]) {
    assert.ok(val.trim().length > 0, `Empty ${loc} value for ${key}`);
    assert.ok(!/[—–]/.test(val), `Dash in ${loc} ${key}: ${val}`);
    assert.ok(!/[“”‘’«»]/.test(val), `Curly/guillemet quote in ${loc} ${key}: ${val}`);
  }
  assert.ok(!/\b(u|uw|uzelf)\b/i.test(nlVal), `Formal Dutch pronoun in ${key}: ${nlVal}`);
  assert.ok(!/Zonnevlecht/i.test(nlVal), `Zonnevlecht forbidden in ${key}: ${nlVal}`);
  assert.ok(!/, en /.test(nlVal), `Literal ', en ' comma in ${key}: ${nlVal}`);
  assert.ok(!/\b(usted|ustedes|vosotros|vosotras|vuestro|vuestra|vuestros|vuestras)\b/i.test(esVal), `Formal/vosotros Spanish in ${key}: ${esVal}`);
  assert.ok(!/\bHuman Design\b/i.test(esVal), `Untranslated 'Human Design' in ${key}: ${esVal}`);
  assert.ok(!/\b(aparcar|ordenador|móvil|coger)\b/i.test(esVal), `Peninsular-only word in ${key}: ${esVal}`);
}

// 2. Recursive pure-TS loader using Node 22 stripTypeScriptTypes
assert.equal(typeof stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const moduleCache = new Map();

function resolveTsPath(spec, fromAbs) {
  let base;
  if (spec.startsWith("@/")) {
    base = resolve(root, "src", spec.slice(2));
  } else if (spec.startsWith("./") || spec.startsWith("../")) {
    base = resolve(dirname(fromAbs), spec);
  } else {
    throw new Error(`Unexpected external import "${spec}" from ${fromAbs}`);
  }
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")]) {
    if (existsSync(candidate) && /\.[tj]sx?$/.test(candidate)) return candidate;
  }
  throw new Error(`Could not resolve import "${spec}" from ${fromAbs}`);
}

function bundleToDataUrl(absPath) {
  if (moduleCache.has(absPath)) return moduleCache.get(absPath);
  const tsSrc = readFileSync(absPath, "utf8");
  let js = stripTypeScriptTypes(tsSrc, { mode: "strip" });
  const specs = new Set();
  for (const m of js.matchAll(/\bfrom\s+["']([^"']+)["']/g)) specs.add(m[1]);
  for (const m of js.matchAll(/\bimport\s+["']([^"']+)["']/g)) specs.add(m[1]);
  for (const spec of specs) {
    const targetAbs = resolveTsPath(spec, absPath);
    const targetUrl = bundleToDataUrl(targetAbs);
    js = js.replaceAll(`"${spec}"`, `"${targetUrl}"`).replaceAll(`'${spec}'`, `"${targetUrl}"`);
  }
  const url = `data:text/javascript;base64,${Buffer.from(js, "utf8").toString("base64")}`;
  moduleCache.set(absPath, url);
  return url;
}

const essMod = await import(bundleToDataUrl(resolve(root, "src/lib/soulEssentials.ts")));
const { buildSoulEssentialsModel } = essMod;
assert.equal(typeof buildSoulEssentialsModel, "function", "buildSoulEssentialsModel must be exported");

// 3. Exhaustive unit tests across all 25 Type pairs x 3 locales & 49 Authority pairs x 3 locales
const TYPES = [
  "Generator",
  "Manifesting Generator",
  "Projector",
  "Manifestor",
  "Reflector",
];

const AUTHS = [
  "Emotional",
  "Sacral",
  "Splenic",
  "Ego",
  "Self-Projected",
  "Mental",
  "Lunar",
];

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

const LOCALES = ["en", "nl", "es"];

function makeResult({
  selfType = "Projector",
  friendType = "Generator",
  selfAuth = "Splenic",
  friendAuth = "Emotional",
  selfDefined = ["Spleen", "G", "Throat"],
  friendDefined = ["Sacral", "Solar_Plexus", "Root"],
  compositeDefined = ["Spleen", "G", "Throat", "Sacral", "Solar_Plexus", "Root", "Heart"],
  channelRoles = {
    electromagnetic: [
      { channel: "Synthesis", gates: [19, 49] },
    ],
    companionship: [],
    compromise: [],
    dominance: [],
  },
} = {}) {
  const selfSet = new Set(selfDefined);
  const friendSet = new Set(friendDefined);
  return {
    self: {
      id: 1,
      type: selfType,
      profile: "6/2",
      authority: selfAuth,
    },
    friend: {
      id: 2,
      label: "Alex Test",
      role: "person",
      type: friendType,
      profile: "3/5",
      authority: friendAuth,
    },
    channel_roles: channelRoles,
    composite: {
      defined_count: compositeDefined.length,
      open_count: 9 - compositeDefined.length,
      definition: "Single Definition",
      defined_centers: compositeDefined,
    },
    conditioning_strip: ALL_CENTERS.map((center) => {
      const sDef = selfSet.has(center);
      const fDef = friendSet.has(center);
      return {
        center,
        self: sDef ? "defined" : "open",
        friend: fDef ? "defined" : "open",
        direction:
          sDef && fDef
            ? "both_defined"
            : !sDef && !fDef
              ? "both_open"
              : sDef
                ? "self_to_friend"
                : "friend_to_self",
        hint: "",
      };
    }),
  };
}

function assertModelClean(model, locale, ctx) {
  assert.equal(model.beads.length, 9, `Expected 9 beads for ${ctx}`);
  assert.equal(
    model.steadyCount + model.sparkedCount + model.openCount,
    9,
    `Bead counts must sum to 9 for ${ctx}`,
  );
  assert.equal(model.moments.length, 3, `Expected 3 moments for ${ctx}`);
  const strings = [
    model.friendName,
    model.pairMeta,
    model.headline,
    model.flowsLabel,
    model.flowsDesc,
    model.rubsLabel,
    model.rubsDesc,
    model.channelsStatLabel,
    model.centersStatLabel,
    model.watchTopic,
    model.watchQuestion,
    model.oneMoveAction,
    model.oneMoveWhy,
    ...model.beads.flatMap((b) => [b.name, b.desc]),
    ...model.quickCompare.flatMap((r) => [r.you, r.them, r.bridge]),
    ...model.moments.flatMap((m) => [m.meta, m.title, m.body, m.script]),
  ];
  for (const s of strings) {
    assert.ok(typeof s === "string" && s.trim().length > 0, `Empty string in ${ctx} (${locale})`);
    assertCleanCopy(s, locale, ctx);
  }
}

const origWarn = console.warn;
const warnings = [];
console.warn = (...args) => {
  warnings.push(args.map((a) => String(a)).join(" "));
};

try {
  // 25 Type pairs x 3 locales = 75 combinations
  let typeCombos = 0;
  for (const selfType of TYPES) {
    for (const friendType of TYPES) {
      for (const locale of LOCALES) {
        const model = buildSoulEssentialsModel({
          result: makeResult({ selfType, friendType }),
          friendLabel: "Alex Test",
          isPartner: false,
          locale,
        });
        assert.equal(model.quickCompare.length, 4, `Expected 4 QC rows when Partner OFF`);
        assertModelClean(model, locale, `type ${selfType}+${friendType}`);
        typeCombos += 1;
      }
    }
  }
  assert.equal(typeCombos, 75, "Tested all 75 directional Type pairs across 3 locales");

  // Explicit bead, channelId & open Solar_Plexus behavioral assertions
  const defaultEn = buildSoulEssentialsModel({
    result: makeResult(),
    friendLabel: "Alex Test",
    isPartner: false,
    locale: "en",
  });
  assert.equal(defaultEn.steadyCount, 6, "Expected 6 steady beads in default fixture");
  assert.equal(defaultEn.sparkedCount, 1, "Expected 1 sparked bead (Heart) in default fixture");
  assert.equal(defaultEn.openCount, 2, "Expected 2 open beads (Head, Ajna) in default fixture");
  assert.equal(defaultEn.beads.find((b) => b.key === "Heart")?.state, "sparked", "Heart must be sparked");
  assert.equal(defaultEn.beads.find((b) => b.key === "Head")?.state, "open", "Head must be open");
  assert.equal(defaultEn.moments[2].jumpChannel?.channelId, "19-49", "EM jumpChannel must have channelId 19-49");

  const openEmotionsExpected = { en: /Emotions/, nl: /Gevoel/, es: /Emociones/ };
  for (const locale of LOCALES) {
    const openSp = buildSoulEssentialsModel({
      result: makeResult({
        selfDefined: ["Spleen", "G"],
        friendDefined: ["Sacral", "Root"],
        compositeDefined: ["Spleen", "G", "Sacral", "Root"],
      }),
      friendLabel: "Alex Test",
      isPartner: false,
      locale,
    });
    assert.match(openSp.watchTopic, openEmotionsExpected[locale], `Open Solar_Plexus watchTopic mismatch for ${locale}`);
    assertModelClean(openSp, locale, `open Solar_Plexus ${locale}`);
  }

  // 49 Authority pairs x 3 locales = 147 combinations
  let authCombos = 0;
  for (const selfAuth of AUTHS) {
    for (const friendAuth of AUTHS) {
      for (const locale of LOCALES) {
        const model = buildSoulEssentialsModel({
          result: makeResult({ selfAuth, friendAuth }),
          friendLabel: "Alex Test",
          isPartner: true,
          locale,
        });
        assert.equal(model.quickCompare.length, 5, `Expected 5 QC rows when Partner ON`);
        assert.equal(model.quickCompare[4].key, "loved");
        assert.equal(model.quickCompare[4].isLove, true);
        assert.equal(model.quickCompare[4].align, "love");
        assertModelClean(model, locale, `auth ${selfAuth}+${friendAuth}`);
        authCombos += 1;
      }
    }
  }
  assert.equal(authCombos, 147, "Tested all 147 directional Authority pairs across 3 locales");

  // All 4 channel states + 9/9 defined centers fallback
  const channelModes = [
    {
      name: "electromagnetic",
      roles: {
        electromagnetic: [{ channel: "Synthesis", gates: [19, 49] }],
        companionship: [],
        compromise: [],
        dominance: [],
      },
      expectJump: true,
      expectChannelId: "19-49",
    },
    {
      name: "companionship",
      roles: {
        electromagnetic: [],
        companionship: [{ channel: "Inspiration", gates: [1, 8] }],
        compromise: [],
        dominance: [],
      },
      expectJump: true,
      expectChannelId: "1-8",
    },
    {
      name: "compromise_dominance",
      roles: {
        electromagnetic: [],
        companionship: [],
        compromise: [{ channel: "Community", gates: [37, 40] }],
        dominance: [{ channel: "The Beat", gates: [2, 14] }],
      },
      expectJump: true,
      expectChannelId: "37-40",
    },
    {
      name: "open_mirror",
      roles: {
        electromagnetic: [],
        companionship: [],
        compromise: [],
        dominance: [],
      },
      expectJump: false,
      expectChannelId: null,
    },
  ];

  for (const mode of channelModes) {
    for (const locale of LOCALES) {
      const model = buildSoulEssentialsModel({
        result: makeResult({
          channelRoles: mode.roles,
          selfDefined: ALL_CENTERS,
          friendDefined: ALL_CENTERS,
          compositeDefined: ALL_CENTERS,
        }),
        friendLabel: "Alex Test",
        isPartner: false,
        locale,
      });
      assert.equal(model.steadyCount, 9, "All-defined chart has 9 steady centers");
      assert.equal(model.sparkedCount, 0, "All-defined chart has 0 sparked centers");
      assert.equal(model.openCount, 0, "All-defined chart has 0 open centers");
      assert.equal(Boolean(model.moments[2].jumpChannel), mode.expectJump, `jumpChannel mismatch in ${mode.name}`);
      if (mode.expectChannelId) {
        assert.equal(model.moments[2].jumpChannel?.channelId, mode.expectChannelId, `channelId mismatch in ${mode.name}`);
      }
      assertModelClean(model, locale, `mode ${mode.name}`);
    }
  }
} finally {
  console.warn = origWarn;
}
assert.equal(warnings.length, 0, `Expected 0 console.warn calls, got ${warnings.length}: ${warnings.slice(0, 2).join(" | ")}`);

// 4. Static wiring & CSS hygiene checks
const soulEssLib = read("src/lib/soulEssentials.ts");
assert.ok(!/[—–]/.test(soulEssLib), "No em/en dashes in soulEssentials.ts");
assert.ok(!/[“”‘’«»]/.test(soulEssLib), "No curly quotes in soulEssentials.ts");
assert.ok(!/\b(aparcar|ordenador|móvil|coger)\b/i.test(soulEssLib), "No Peninsular-only words in soulEssentials.ts");

const panel = read("src/components/soul/SoulEssentialsPanel.tsx");
for (const testid of [
  "soul-essentials",
  "soul-essentials-compass",
  "soul-essentials-beads",
  "soul-essentials-watch",
  "soul-essentials-copy-q",
  "soul-essentials-compare",
  "soul-essentials-moments",
  "soul-essentials-move",
  "soul-essentials-love-teaser",
  "soul-essentials-deeper",
]) {
  assert.ok(panel.includes(`data-testid="${testid}"`), `SoulEssentialsPanel must include data-testid="${testid}"`);
}

const page = read("src/app/soul/page.tsx");
assert.ok(page.includes('useState<SoulSectionId>("essentials")'), "Soul page must default activeSection to essentials");
assert.ok(page.includes('id: "essentials"'), "Soul page sectionTabs must include essentials");
assert.ok(page.includes("<SoulEssentialsPanel"), "Soul page must render SoulEssentialsPanel");
assert.ok(
  page.indexOf('id: "essentials"') < page.indexOf('id: "love"'),
  "Essentials tab must precede Love tab",
);
assert.ok(
  page.indexOf("<SoulSpectrumsPanel") < page.indexOf('data-testid="soul-chapter-map"'),
  "Rhythm bars (SoulSpectrumsPanel) must stay above section tabs",
);

const css = read("src/components/soul/soul-nav.css");
for (const [label, src] of [
  ["SoulEssentialsPanel.tsx", panel],
  ["soul-nav.css", css],
]) {
  assert.ok(!/\bborder-left\b|border-l-\d|border-l-\[/.test(src), `border-left forbidden in ${label}`);
  assert.ok(!/text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/.test(src), `Sub-12px font class found in ${label}`);
  assert.ok(!/font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/i.test(src), `Sub-12px font-size found in ${label}`);
  assert.ok(
    !/(bg|text|border|ring)-(canvas|elevated|sunken|border|fg|growth|energy|danger|focus)\/\d/.test(src),
    `CSS-var slash opacity modifier forbidden in ${label}`,
  );
  assert.ok(!/[—–]/.test(src), `Em/en-dash forbidden in ${label}`);
  assert.ok(!/[“”‘’«»]/.test(src), `Curly/guillemet quote forbidden in ${label}`);
}
const opens = (css.match(/\{/g) || []).length;
const closes = (css.match(/\}/g) || []).length;
assert.equal(opens, closes, `Unbalanced CSS braces in soul-nav.css: {=${opens} }=${closes}`);

console.log(
  `PASS: assert-soul-essentials.mjs (53 keys x3, 75 type combos, 147 auth combos, 4 channel modes, 9/9 defined fallback, wiring & hygiene)`,
);
