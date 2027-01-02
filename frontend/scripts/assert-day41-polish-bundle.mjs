/**
 * Day 41 polish bundle assertions (pure Node 22, zero tsx or node_modules).
 * Verifies:
 *  - futureGateCue across all 64 EN and 64 NL today.gateCue.* strings
 *  - aheadBridgeSummary across all 36 EN and 36 NL page.today.bridgeMeaning.* strings
 *  - Soul desktop sticky left column spaced calc() CSS
 *  - Protocols quiet x/3 completion counter EN/NL parity, markup, and CSS tokens
 *  - Hygiene across all modified frontend files
 * Run: node scripts/assert-day41-polish-bundle.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractEntries(src, prefix) {
  const map = new Map();
  for (const line of src.split(/\r?\n/)) {
    const re = new RegExp(`^\\s*['"](${prefix.replace(/\./g, "\\.")}[^'"]+)['"]\\s*:\\s*(['"])(.*)\\2,?\\s*$`);
    const m = re.exec(line);
    if (!m) continue;
    const [, key, quote, raw] = m;
    const val = quote === '"' ? JSON.parse(`"${raw}"`) : raw.replace(/\\'/g, "'").replace(/\\\\/g, "\\");
    map.set(key, val);
  }
  return map;
}

const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");
const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const helperRaw = read("src/lib/todayV2Helpers.ts");
const soulCss = read("src/components/soul/soul-nav.css");
const soulPage = read("src/app/soul/page.tsx");
const protoRhythm = read("src/components/protocols/ProtocolsRhythmTab.tsx");
const protoCss = read("src/components/protocols/protocols-blueprint.css");
const thisScript = read("scripts/assert-day41-polish-bundle.mjs");

const enCues = extractEntries(enSoul, "today.gateCue.");
const nlCues = extractEntries(nlSoul, "today.gateCue.");
const enBridges = extractEntries(enSoul, "page.today.bridgeMeaning.");
const nlBridges = extractEntries(nlSoul, "page.today.bridgeMeaning.");

// Keep only numeric gate cues (1..64)
const numericGateKeys = Array.from({ length: 64 }, (_, i) => `today.gateCue.${i + 1}`);
for (const key of numericGateKeys) {
  assert.ok(enCues.has(key), `missing EN ${key}`);
  assert.ok(nlCues.has(key), `missing NL ${key}`);
}
assert.equal(enBridges.size, 36, `expected 36 EN bridgeMeaning keys, got ${enBridges.size}`);
assert.equal(nlBridges.size, 36, `expected 36 NL bridgeMeaning keys, got ${nlBridges.size}`);

// 1. Evaluate todayV2Helpers.ts via Node 22 stripTypeScriptTypes
assert.equal(typeof moduleApi.stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const stubbed = helperRaw
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.nl";/,
    `const NL_SOUL_CHANNEL_NAMES = {};`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.es";/,
    `const ES_SOUL_CHANNEL_NAMES = {};`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/bridgedChannels";/,
    `const bridgeMeaningText = (ch, t) => {
       const slug = (ch.gates || []).join("-");
       return t("page.today.bridgeMeaning." + slug);
     };
     const parseIsoDate = (iso) => {
       if (!iso || !/^\\d{4}-\\d{2}-\\d{2}$/.test(iso)) return null;
       const [y, m, d] = iso.split("-").map(Number);
       return new Date(y, m - 1, d);
     };
     const formatBridgeDate = (iso) => iso;`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/todayCopy";/,
    `const isMessageKey = (k) => /^today\\.gateCue\\.([1-9]|[1-5]\\d|6[0-4])$/.test(k);
     const localizeTomorrow = () => "Tomorrow fallback";`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/upcomingSky";/,
    `const significantChanges = (day) => day.changes || [];`,
  );

const js = moduleApi.stripTypeScriptTypes(stubbed, { mode: "strip" });
const mod = await import(`data:text/javascript;base64,${Buffer.from(js, "utf8").toString("base64")}`);

function makeT(cues, bridges) {
  return (key) => cues.get(key) ?? bridges.get(key) ?? key;
}
const tEn = makeT(enCues, enBridges);
const tNl = makeT(nlCues, nlBridges);

// Verify futureGateCue across all 64 EN and 64 NL cues
for (let gate = 1; gate <= 64; gate += 1) {
  const enOut = mod.futureGateCue(gate, tEn);
  const nlOut = mod.futureGateCue(gate, tNl);
  assert.ok(enOut.length > 0, `empty EN futureGateCue for gate ${gate}`);
  assert.ok(nlOut.length > 0, `empty NL futureGateCue for gate ${gate}`);
  assert.doesNotMatch(enOut, /\btoday\b/i, `EN gate ${gate} still contains "today": ${enOut}`);
  assert.doesNotMatch(nlOut, /\bvandaag\b/i, `NL gate ${gate} still contains "vandaag": ${nlOut}`);
  assert.doesNotMatch(enOut, /\s{2,}|\s[.,;:!?]/, `EN gate ${gate} spacing glitch: ${enOut}`);
  assert.doesNotMatch(nlOut, /\s{2,}|\s[.,;:!?]/, `NL gate ${gate} spacing glitch: ${nlOut}`);
}
assert.equal(mod.futureGateCue(null, tEn), "");
assert.equal(mod.futureGateCue(99, tNl), "");

// Verify aheadBridgeSummary across all 36 EN and 36 NL bridges
for (const [key] of enBridges) {
  const slug = key.replace("page.today.bridgeMeaning.", "");
  const gates = slug.split("-").map(Number);
  const enOut = mod.aheadBridgeSummary({ gates, name: slug }, tEn);
  const nlOut = mod.aheadBridgeSummary({ gates, name: slug }, tNl);
  assert.ok(enOut.length > 0, `empty EN aheadBridgeSummary for ${slug}`);
  assert.ok(nlOut.length > 0, `empty NL aheadBridgeSummary for ${slug}`);
  assert.doesNotMatch(enOut, /^(?:While this is on|Feel )/i, `awkward EN ${slug}: ${enOut}`);
  assert.doesNotMatch(
    nlOut,
    /^(?:Zolang deze brug|Kun je |Kan het |Kunnen )/i,
    `inverted/awkward NL ${slug}: ${nlOut}`,
  );
}
assert.match(
  mod.aheadBridgeSummary({ gates: [1, 8], name: "Inspiration" }, tEn),
  /^You may feel a stronger creative voice/,
  "1-8 EN Ahead uses natural full clause",
);
assert.match(
  mod.shortBridgeSummary({ gates: [1, 8], name: "Inspiration" }, tEn),
  /creative voice and a pull to offer/,
  "1-8 EN Sky smooths ', and want to' clause",
);

// Ensure tomorrowForecast and primaryHumanChangeLine use futureGateCue and aheadBridgeSummary
assert.match(helperRaw, /const cue = futureGateCue\(targetGate, t\);/);
assert.match(helperRaw, /const cue = futureGateCue\(top\.sun_gate, t\);/);
assert.match(helperRaw, /const cue = futureGateCue\(top\.moon_gate, t\);/);
assert.match(helperRaw, /const summary = aheadBridgeSummary\(/);

// 2. Verify Soul desktop sticky left column fix
assert.match(soulPage, /className="soul-pair-sticky-col"/);
assert.doesNotMatch(soulPage, /lg:top-\[calc\(/);
assert.match(
  soulCss,
  /\.soul-pair-sticky-col\s*\{[\s\S]*top:\s*calc\(var\(--app-header-h,\s*5\.5rem\)\s+\+\s+var\(--soul-utility-bar-h,\s*52px\)\s+\+\s+0\.5rem\);/,
);
assert.match(
  soulCss,
  /max-height:\s*calc\(100vh\s+-\s+var\(--app-header-h,\s*5\.5rem\)\s+-\s+var\(--soul-utility-bar-h,\s*52px\)\s+-\s+1rem\);/,
);

// 3. Verify Protocols quiet x/3 counter EN/NL parity, markup, and CSS
const enProto = extractEntries(enSrc, "protocols.v2.");
const nlProto = extractEntries(nlSrc, "protocols.v2.");
for (const key of ["protocols.v2.momentsHeading", "protocols.v2.momentsCountAria"]) {
  assert.ok(enProto.get(key), `missing EN ${key}`);
  assert.ok(nlProto.get(key), `missing NL ${key}`);
  assert.doesNotMatch(enProto.get(key), /\u2013|\u2014/);
  assert.doesNotMatch(nlProto.get(key), /\u2013|\u2014/);
  assert.doesNotMatch(nlProto.get(key), /\b(u|uw)\b/);
}
assert.match(protoRhythm, /data-testid="protocols-moment-count"/);
assert.match(protoRhythm, /protocols\.v2\.momentsHeading/);
assert.match(protoRhythm, /protocols\.v2\.momentsCountAria/);
assert.match(protoCss, /\.proto-moments-head\s*\{/);
assert.match(protoCss, /\.proto-kicker\.is-quiet\s*\{/);
assert.match(protoCss, /\.proto-count-pill\s*\{[\s\S]*tabular-nums;/);
assert.match(protoCss, /\.proto-count-pill\.is-active\s*\{/);
assert.match(protoCss, /\.proto-count-pill\.is-complete\s*\{/);

// 4. Hygiene checks across modified frontend files
const BAD_OPACITY = /\b(?:bg|border|ring)-(?:elevated|canvas|sunken|border|growth|energy|danger)\/\d+/;
const SUB_12 = /font-size:\s*1[01](?:\.\d+)?px\b|\btext-\[1[01]px\]/;
for (const [name, src] of [
  ["todayV2Helpers.ts", helperRaw],
  ["soul-nav.css", soulCss],
  ["ProtocolsRhythmTab.tsx", protoRhythm],
  ["protocols-blueprint.css", protoCss],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left forbidden in ${name}`);
  assert.doesNotMatch(src, BAD_OPACITY, `invalid CSS-var slash opacity in ${name}`);
  assert.doesNotMatch(src, SUB_12, `sub-12px font forbidden in ${name}`);
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /\u2013|\u2014/, `em/en dash forbidden in ${name}`);
}
assert.doesNotMatch(thisScript, /\u2013|\u2014/, "em/en dash forbidden in assert-day41-polish-bundle.mjs");

console.log("PASS assert-day41-polish-bundle (64x2 futureGateCue + 36x2 aheadBridgeSummary + Soul sticky + Protocols x/3)");
