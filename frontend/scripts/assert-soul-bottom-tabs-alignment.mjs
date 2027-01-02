/**
 * Soul bottom tabs alignment + partner love chemistry assertions.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-soul-bottom-tabs-alignment.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. EN/NL soul.aligned.* key parity, placeholders, zero dashes, informal Dutch only
function extractKeys(src) {
  const map = new Map();
  const re = /"(soul\.aligned\.[^"]+)"\s*:\s*("(?:[^"\\]|\\.)*")/g;
  let m;
  while ((m = re.exec(src))) map.set(m[1], JSON.parse(m[2]));
  return map;
}
function placeholders(str) {
  const set = new Set();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m;
  while ((m = re.exec(str))) set.add(m[1]);
  return [...set].sort().join(",");
}

const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const enKeys = extractKeys(enSrc);
const nlKeys = extractKeys(nlSrc);

assert.equal(enKeys.size, 44, `expected 44 soul.aligned.* EN keys, got ${enKeys.size}`);
assert.equal(enKeys.size, nlKeys.size, `EN/NL count mismatch: EN=${enKeys.size} NL=${nlKeys.size}`);
for (const [k, enVal] of enKeys) {
  assert.ok(nlKeys.has(k), `missing NL key: ${k}`);
  const nlVal = nlKeys.get(k);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `placeholder mismatch for ${k}: EN={${placeholders(enVal)}} NL={${placeholders(nlVal)}}`,
  );
  assert.doesNotMatch(enVal, /\u2013|\u2014/, `em/en dash in EN ${k}`);
  assert.doesNotMatch(nlVal, /\u2013|\u2014/, `em/en dash in NL ${k}`);
  assert.doesNotMatch(nlVal, /\b(u|uw)\b/i, `formal Dutch u/uw in NL ${k}: ${nlVal}`);
}
for (const k of nlKeys.keys()) assert.ok(enKeys.has(k), `extra NL key: ${k}`);

// 2. Unit-test soulBottomTabs.ts via Node 22 stripTypeScriptTypes
assert.equal(typeof moduleApi.stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const helperRaw = read("src/lib/soulBottomTabs.ts");
const stubbed = helperRaw
  .replace(/import\s+type\s*\{[^}]*\}\s*from\s*"@\/lib\/api";/, "")
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/bodygraphGeometryV2";/,
    `const CHANNEL_NAMES = { "6-59": "Intimacy", "17-62": "Acceptance", "23-43": "Structuring", "19-49": "Sensitivity" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/hdCore";/,
    `const displayCenter = (c) => ({ G: "G / Identity", Heart: "Ego / Heart", Solar_Plexus: "Solar Plexus" }[c] || c.replace(/_/g, " "));`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.nl";/,
    `const NL_SOUL_CHANNEL_NAMES = { "6-59": "Intimiteit", "17-62": "Acceptatie", "23-43": "Structuur", "19-49": "Gevoeligheid" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.es";/,
    `const ES_SOUL_CHANNEL_NAMES = { "6-59": "Intimidad", "17-62": "Aceptación", "23-43": "Estructuración", "19-49": "Síntesis" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/soulCenterCounts";/,
    `const bothOpenDefinedTogether = (dir, center, defined) => Boolean(defined && dir === "both_open" && defined.includes(center));`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/soulMechanicsUpgrade";/,
    `const readChannelEntries = (roles, role) => (roles?.[role] || []).map((row, index) => {
       const gates = Array.isArray(row.gates) ? row.gates.map(Number) : [];
       const channelId = [...gates].sort((a, b) => a - b).join("-");
       return { role, channel: row.channel || "", gates, channelId, holder: row.holder || null, full: row.full || null, partnerNuance: null, index };
     });
     const soulChannelElementId = (e) => e.role === "electromagnetic" ? "soul-channel-em-" + e.gates.join("-") : "soul-channel-comp-" + e.gates.join("-");`,
  );

const helperJs = moduleApi.stripTypeScriptTypes(stubbed, { mode: "strip" });
const mod = await import(`data:text/javascript;base64,${Buffer.from(helperJs, "utf8").toString("base64")}`);

const strip = [
  { center: "Head", self: "open", friend: "defined", direction: "friend_to_self", hint: "" },
  { center: "Ajna", self: "defined", friend: "defined", direction: "both_defined", hint: "" },
  { center: "Throat", self: "defined", friend: "defined", direction: "both_defined", hint: "" },
  { center: "G", self: "open", friend: "open", direction: "both_open", hint: "" },
  { center: "Heart", self: "open", friend: "open", direction: "both_open", hint: "" },
  { center: "Solar_Plexus", self: "defined", friend: "defined", direction: "both_defined", hint: "" },
  { center: "Sacral", self: "open", friend: "defined", direction: "friend_to_self", hint: "" },
  { center: "Spleen", self: "defined", friend: "defined", direction: "both_defined", hint: "" },
  { center: "Root", self: "defined", friend: "open", direction: "self_to_friend", hint: "" },
];
const composite = ["Ajna", "Throat", "G", "Solar_Plexus", "Spleen", "Sacral", "Root", "Head"];
const roles = {
  electromagnetic: [{ channel: "Intimacy", gates: [6, 59] }],
  companionship: [{ channel: "Structuring", gates: [23, 43] }],
  compromise: [{ channel: "Acceptance", gates: [17, 62], full: "friend" }],
  dominance: [],
};

// Love chemistry EN + NL
const chemEn = mod.buildPartnerLoveChemistry({
  locale: "en",
  partnerName: "K",
  yourType: "Projector",
  theirType: "Manifesting Generator",
  yourProfile: "6/2",
  theirProfile: "5/1",
  channelRoles: roles,
  conditioningStrip: strip,
  compositeDefinedCenters: composite,
});
assert.equal(chemEn.chips.length, 3);
assert.equal(chemEn.chips[0].kind, "spark");
assert.equal(chemEn.chips[0].channelName, "Intimacy");
assert.equal(chemEn.chips[1].kind, "center");
assert.equal(chemEn.chips[2].kind, "profile");
assert.equal(chemEn.insights.length, 3);
assert.match(chemEn.insights[0].title, /Intimacy/);
assert.match(chemEn.insights[1].body, /Sacral/);
assert.match(chemEn.insights[2].title, /6\/2 and 5\/1 see past projections/);
assert.ok(chemEn.tryLine.length > 10);

const chemNl = mod.buildPartnerLoveChemistry({
  locale: "nl",
  partnerName: "K",
  yourProfile: "6/2",
  theirProfile: "5/1",
  channelRoles: roles,
  conditioningStrip: strip,
  compositeDefinedCenters: composite,
});
assert.equal(chemNl.chips[0].channelName, "Intimiteit");
assert.match(chemNl.insights[2].body, /6\/2/);
assert.doesNotMatch(JSON.stringify(chemNl), /\b(u|uw)\b/i);
assert.doesNotMatch(JSON.stringify(chemNl), /\u2013|\u2014/);

// Fallback stretch insight when profiles are missing
const chemNoProfile = mod.buildPartnerLoveChemistry({
  locale: "en",
  partnerName: "K",
  channelRoles: roles,
  conditioningStrip: strip,
  compositeDefinedCenters: composite,
});
assert.equal(chemNoProfile.insights[2].id, "stretch");
assert.equal(chemNoProfile.insights[2].jumpChannel.expandGrowth, true);

// Center grouping EN + NL (zero Person/Persoon)
const grpEn = mod.buildSoulCenterGroups({
  strip,
  compositeDefinedCenters: composite,
  locale: "en",
  friendName: "K",
});
assert.equal(grpEn.definedCount, 8);
assert.equal(grpEn.openCount, 1);
assert.deepEqual(grpEn.counts, { all: 9, together: 1, flows: 3, shared: 4, open: 1 });
assert.equal(grpEn.together[0].center, "G");
assert.match(grpEn.lead, /G \/ Identity turns on/);
assert.match(grpEn.lead, /1 center stays open/);
assert.doesNotMatch(JSON.stringify(grpEn), /\b(Person|Persoon)\b/);

const grpNl = mod.buildSoulCenterGroups({
  strip,
  compositeDefinedCenters: composite,
  locale: "nl",
  friendName: "K",
});
assert.equal(grpNl.counts.all, 9);
assert.match(grpNl.lead, /1 centrum blijft open/);
assert.doesNotMatch(JSON.stringify(grpNl), /\b(Person|Persoon)\b/);
assert.doesNotMatch(JSON.stringify(grpNl), /\b(u|uw)\b/i);
assert.doesNotMatch(JSON.stringify(grpNl), /\u2013|\u2014/);

// Playbook collapsed summary
assert.equal(mod.playbookCollapsedSummary([{ headline: "Short", summary: "Full calm summary." }]), "Full calm summary.");
assert.equal(mod.playbookCollapsedSummary([{ headline: "Fallback only", summary: "" }]), "Fallback only");
assert.equal(mod.playbookCollapsedSummary([]), null);

// 3. Component & CSS invariants
const page = read("src/app/soul/page.tsx");
const love = read("src/components/soul/PartnerOverviewCard.tsx");
const playbook = read("src/components/soul/SoulPlaybookPanel.tsx");
const channels = read("src/components/soul/SoulChannelsExplorer.tsx");
const centers = read("src/components/soul/SoulCentersPanel.tsx");
const nuance = read("src/components/soul/PartnerNuanceBlock.tsx");
const navCss = read("src/components/soul/soul-nav.css");

// Locked user decisions
assert.ok(love.includes("soul-love-intro-card"), "Love keeps warmer intro gradient");
assert.ok(!page.includes("soul-love-guidance-chapter"), "Soul page removes heavy Love outer wrapper");
assert.ok(love.includes('data-testid="soul-love-chemistry"'), "Love adds partner-only chemistry insights");
assert.ok(!love.includes('data-testid="soul-love-together-count"'), "Love removes repeated center count");
assert.ok(channels.includes("const [growthOpen, setGrowthOpen] = useState(false);"), "Growth Edge stays collapsed");
assert.ok(channels.includes("const [soloOpen, setSoloOpen] = useState(false);"), "Solo Strengths stays collapsed");
assert.ok(!channels.includes("soul-ch-dist-bar"), "Channels removes rainbow distribution bar");
assert.ok(!centers.includes("spectrumNote"), "Centers removes misplaced spectrumNote disclaimer");
assert.ok(!page.includes("spectrumNote"), "soul/page.tsx removes spectrumNote disclaimer");
assert.doesNotMatch(centers, /\b(Person|Persoon)\b/, "Centers removes Person/Persoon labels");
assert.ok(playbook.includes("playbookCollapsedSummary("), "Playbook uses readable collapsed summary");
assert.ok(nuance.includes("soul-aligned-footer is-warm"), "PartnerNuanceBlock renders as flush card footer");

// CSS brace balance & hygiene
const opens = (navCss.match(/{/g) || []).length;
const closes = (navCss.match(/}/g) || []).length;
assert.equal(opens, closes, `soul-nav.css braces unbalanced: ${opens} vs ${closes}`);

const badOpacity = /\b(?:bg|border|text|ring)-(?:canvas|surface|elevated|sunken|fg|growth|energy|recovery|danger|border)\/\d+/;
for (const [name, src] of [
  ["soulBottomTabs.ts", helperRaw],
  ["soul/page.tsx", page],
  ["PartnerOverviewCard.tsx", love],
  ["SoulPlaybookPanel.tsx", playbook],
  ["SoulChannelsExplorer.tsx", channels],
  ["SoulCentersPanel.tsx", centers],
  ["PartnerNuanceBlock.tsx", nuance],
  ["soul-nav.css", navCss],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left forbidden in ${name}`);
  assert.doesNotMatch(src, badOpacity, `invalid CSS-var slash opacity in ${name}`);
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /\u2013|\u2014/, `em/en dash forbidden in ${name}`);
}

console.log(`PASS assert-soul-bottom-tabs-alignment (${enKeys.size} EN/NL keys + unit/static checks verified)`);
