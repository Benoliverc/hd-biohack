/**
 * Human Design Nederlands consistency guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-nl-hd-consistency.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. Zero "Zonnevlecht" across all Dutch catalogs, bilingual libs, and essays
const nlFilesToScan = [
  "src/lib/i18n/messages/nl.ts",
  "src/lib/i18n/messages/todaySoul.nl.ts",
  "src/lib/i18n/soulReadings/nl.ts",
  "src/lib/i18n/soulReadings/nlBadgeDescriptions.ts",
  "src/lib/protocolNl.ts",
  "src/lib/protocolsBlueprint.ts",
  "src/lib/soulWhyExplainer.ts",
  "src/lib/soulBottomTabs.ts",
  "src/lib/soulEditorialCopy.ts",
  "src/lib/welcomeStoryCopy.ts",
  "src/lib/tryChartCopy.ts",
  "src/lib/mindStyleCard.ts",
  "src/lib/chartCircleBridge.ts",
  "src/app/login/hdGuideCopy.ts",
  "src/lib/essays/hdCopy.nl.ts",
  "src/lib/essays/hdProfileCombos.nl.ts",
  "src/lib/essays/hdChannelCopy.nl.ts",
  "src/lib/essays/chartVoiceCenters.nl.ts",
  "src/lib/essays/chartVoiceDefinedCenters.nl.ts",
  "src/lib/essays/chartVoiceDefinition.nl.ts",
  "src/lib/essays/chartVoiceProfile.nl.ts",
  "src/lib/essays/chartVoiceChannels.nl.ts",
  "src/lib/essays/deepDiveStrategyAuthority.nl.ts",
  "src/lib/essays/deepDiveType.nl.json",
  "src/lib/essays/joiningGateDeepDive.ts",
  "src/lib/essays/snapshotShortCopy.ts",
  "src/lib/essays/snapshotOtherPersonCopy.ts",
  "src/lib/essays/snapshotEnvironmentCopy.ts",
];
for (const rel of nlFilesToScan) {
  const src = read(rel);
  assert.doesNotMatch(src, /zonnevlecht/i, `Forbidden "Zonnevlecht" in ${rel}; use "Solar Plexus"`);
}

// 2. Zero formal u/uw pronouns and zero em/en dashes in core NL message catalogs
const coreCatalogs = [
  "src/lib/i18n/messages/nl.ts",
  "src/lib/i18n/messages/todaySoul.nl.ts",
  "src/lib/protocolNl.ts",
];
for (const rel of coreCatalogs) {
  const src = read(rel);
  assert.doesNotMatch(src, /[\u2013\u2014]/, `Em/en dash found in ${rel}`);
  // Check quoted string values only to avoid matching JS code identifiers
  for (const [idx, line] of src.split(/\r?\n/).entries()) {
    const m = line.match(/:\s*(['"])(.*)\1/);
    if (!m) continue;
    assert.doesNotMatch(m[2], /\b(u|uw|U|Uw)\b/, `Formal pronoun in ${rel}:${idx + 1}: ${m[2]}`);
  }
}

// 3. Banned English HD / literal MT leaks in NL messages & key copy files
const bannedLeaks = [
  "Kanaal de lading",
  "kop-chemie",
  "antwoordt allebei",
  "een ander persoon",
  "Check-in vraag",
  "Kijkrichting",
  "Root-weer",
  "open centers",
  "Sacral-antwoord",
  "How to read Today",
  "Sky deep dive",
  "Gate {gate}",
  "G-center",
];
const leakFiles = [
  "src/lib/i18n/messages/nl.ts",
  "src/lib/i18n/messages/todaySoul.nl.ts",
  "src/lib/protocolNl.ts",
  "src/lib/i18n/soulReadings/nl.ts",
];
for (const rel of leakFiles) {
  let src = read(rel);
  if (rel === "src/lib/protocolNl.ts") {
    // Only scan Dutch target values (after colon) and template literal returns, not EN lookup keys/regexes
    src = src
      .split(/\r?\n/)
      .filter((line) => !/\.match\(|^\s*"[^"]+":\s*$/.test(line))
      .map((line) => {
        const kv = line.match(/:\s*(".*"|'.*'),?\s*$/);
        if (kv) return kv[1];
        if (line.includes("return `")) return line;
        return "";
      })
      .join("\n");
  }
  for (const phrase of bannedLeaks) {
    assert.ok(!src.includes(phrase), `Banned NL leak "${phrase}" found in ${rel}`);
  }
}
// mindStyleCard.ts SAMPLE_COPY.nl must not leak raw English HD terms
const msSrc = read("src/lib/mindStyleCard.ts");
const nlSampleMatch = msSrc.match(/nl:\s*\{[\s\S]*?letters:\s*\{([\s\S]*?)\},\s*\}/);
assert.ok(nlSampleMatch, "mindStyleCard.ts NL sample letters block found");
for (const leaked of ["Split Definition", "Emotional Authority", "open Head"]) {
  assert.ok(!nlSampleMatch[1].includes(leaked), `mindStyleCard.ts NL sample leaked "${leaked}"`);
}

// 4. Runtime verification of canonical hdCore.ts Human Design Nederlands helpers
const tmp = mkdtempSync(join(tmpdir(), "hd-nl-core-"));
try {
  const channelNamesSrc = stripTypeScriptTypes(read("src/lib/i18n/soulChannelNames.nl.ts"), {
    mode: "strip",
  });
  const channelNamesPath = join(tmp, "soulChannelNames.nl.mjs");
  writeFileSync(channelNamesPath, channelNamesSrc, "utf8");

  const channelNamesEsSrc = stripTypeScriptTypes(read("src/lib/i18n/soulChannelNames.es.ts"), {
    mode: "strip",
  });
  const channelNamesEsPath = join(tmp, "soulChannelNames.es.mjs");
  writeFileSync(channelNamesEsPath, channelNamesEsSrc, "utf8");

  let hdCoreSrc = read("src/lib/hdCore.ts")
    .replace('"@/lib/i18n/soulChannelNames.nl"', JSON.stringify(pathToFileURL(channelNamesPath).href))
    .replace('"@/lib/i18n/soulChannelNames.es"', JSON.stringify(pathToFileURL(channelNamesEsPath).href));
  hdCoreSrc = stripTypeScriptTypes(hdCoreSrc, { mode: "strip" });
  const hdCorePath = join(tmp, "hdCore.mjs");
  writeFileSync(hdCorePath, hdCoreSrc, "utf8");

  const hd = await import(pathToFileURL(hdCorePath).href);

  // 9 centers
  const expectedCenters = {
    Head: "Hoofd",
    Ajna: "Ajna",
    Throat: "Keel",
    G: "G-centrum",
    Heart: "Hart",
    Solar_Plexus: "Solar Plexus",
    Sacral: "Sacraal",
    Spleen: "Milt",
    Root: "Wortel",
  };
  for (const [k, v] of Object.entries(expectedCenters)) {
    assert.equal(hd.displayCenter(k, "nl"), v, `displayCenter(${k}, nl)`);
  }
  assert.equal(hd.displayCenter("Zonnevlecht", "nl"), "Solar Plexus", "normalizes legacy Zonnevlecht");

  // 7 authorities
  const expectedAuths = {
    "Emotional (Solar Plexus)": "Emotionele autoriteit (Solar Plexus)",
    "Sacral Authority": "Sacrale autoriteit",
    "Splenic Authority": "Milt-autoriteit",
    "Ego / Heart": "Ego-autoriteit (Hart)",
    "Self-Projected Authority": "Zelf-geprojecteerde autoriteit",
    "Mental Authority": "Mentale autoriteit (Omgeving)",
    "None (Lunar Cycle)": "Maan-autoriteit (Maancyclus)",
  };
  for (const [k, v] of Object.entries(expectedAuths)) {
    assert.equal(hd.displayAuthority(k, "nl"), v, `displayAuthority(${k}, nl)`);
  }

  // 5 strategies
  const expectedStrats = {
    "To Respond": "Wachten om te reageren",
    "To Respond (then inform)": "Reageren en informeren",
    "To Inform": "Informeren",
    "Wait for the Invitation": "Wachten op de uitnodiging",
    "Wait a Lunar Cycle": "Wachten op een maancyclus",
  };
  for (const [k, v] of Object.entries(expectedStrats)) {
    assert.equal(hd.displayStrategy(k, "nl"), v, `displayStrategy(${k}, nl)`);
  }

  // 5 definitions
  const expectedDefs = {
    "None (Reflector)": "Geen definitie (Reflector)",
    Single: "Enkelvoudige definitie",
    Split: "Gespleten definitie",
    "Triple Split": "Drievoudig gespleten definitie",
    "Quadruple Split": "Viervoudig gespleten definitie",
  };
  for (const [k, v] of Object.entries(expectedDefs)) {
    assert.equal(hd.displayDefinition(k, "nl"), v, `displayDefinition(${k}, nl)`);
  }

  // 13 planets
  const expectedPlanets = {
    Sun: "Zon",
    Earth: "Aarde",
    Moon: "Maan",
    North_Node: "Noordknoop",
    South_Node: "Zuidknoop",
    Mercury: "Mercurius",
    Venus: "Venus",
    Mars: "Mars",
    Jupiter: "Jupiter",
    Saturn: "Saturnus",
    Uranus: "Uranus",
    Neptune: "Neptunus",
    Pluto: "Pluto",
  };
  for (const [k, v] of Object.entries(expectedPlanets)) {
    assert.equal(hd.displayPlanet(k, "nl"), v, `displayPlanet(${k}, nl)`);
  }

  // 24 variable values
  const expectedVars = [
    ["digestion", "Appetite", "Eetlust"],
    ["digestion", "Taste", "Smaak"],
    ["digestion", "Thirst", "Dorst"],
    ["digestion", "Touch", "Aanraking"],
    ["digestion", "Sound", "Geluid"],
    ["digestion", "Light", "Licht"],
    ["environment", "Caves", "Grotten"],
    ["environment", "Markets", "Markten"],
    ["environment", "Workshops", "Werkplaatsen"],
    ["environment", "Mountains", "Bergen"],
    ["environment", "Valleys", "Valleien"],
    ["environment", "Shores", "Kusten"],
    ["perspective", "Personal", "Persoonlijk"],
    ["perspective", "Possibility", "Mogelijkheid"],
    ["perspective", "Power", "Kracht"],
    ["perspective", "Wanting", "Verlangen"],
    ["perspective", "Probability", "Waarschijnlijkheid"],
    ["perspective", "Communion", "Verbinding"],
    ["motivation", "Fear", "Angst"],
    ["motivation", "Hope", "Hoop"],
    ["motivation", "Desire", "Verlangen"],
    ["motivation", "Need", "Behoefte"],
    ["motivation", "Guilt", "Schuldgevoel"],
    ["motivation", "Innocence", "Onschuld"],
  ];
  for (const [kind, raw, expected] of expectedVars) {
    assert.equal(hd.displayVariableValue(kind, raw, "nl"), expected, `displayVariableValue(${kind}, ${raw})`);
  }

  // 6 profile line names
  assert.deepEqual(hd.PROFILE_LINE_NAMES_NL, {
    1: "Onderzoeker",
    2: "Kluizenaar",
    3: "Martelaar",
    4: "Opportunist",
    5: "Ketter",
    6: "Rolmodel",
  });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log("PASS assert-nl-hd-consistency (9 centers, 7 auths, 5 strats, 5 defs, 13 planets, 24 vars, 0 leaks)");
