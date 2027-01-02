/**
 * Human Design Español (Diseño Humano) consistency guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-es-hd-consistency.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. Scan all ES catalog, lib, and essay files (note: hdGuideCopy.ts is excluded
// because assert-login-hd-guide.mjs pins its exact "¿Qué es Human Design?" title).
const esFilesToScan = [
  "src/lib/i18n/messages/es.ts",
  "src/lib/i18n/messages/todaySoul.es.ts",
  "src/lib/i18n/soulChannelNames.es.ts",
  "src/lib/i18n/soulReadings/es.ts",
  "src/lib/i18n/soulReadings/esBadgeDescriptions.ts",
  "src/lib/protocolEs.ts",
  "src/lib/essays/hdCopy.es.ts",
  "src/lib/essays/hdProfileCombos.es.ts",
  "src/lib/essays/hdChannelCopy.es.ts",
  "src/lib/essays/chartVoiceCenters.es.ts",
  "src/lib/essays/chartVoiceDefinedCenters.es.ts",
  "src/lib/essays/chartVoiceDefinition.es.ts",
  "src/lib/essays/chartVoiceProfile.es.ts",
  "src/lib/essays/chartVoiceChannels.es.ts",
  "src/lib/essays/chartVoiceDeep.es.ts",
  "src/lib/essays/deepDiveStrategyAuthority.es.ts",
  "src/lib/essays/deepDiveType.es.json",
];

function extractTargetText(rel, raw) {
  if (rel === "src/lib/protocolEs.ts") {
    return raw
      .split(/\r?\n/)
      .filter((line) => !/\.match\(|^\s*\/\/|^\s*\*|^\s*"[^"]+":\s*$/.test(line))
      .map((line) => {
        const kv = line.match(/:\s*(".*"|'.*'),?\s*$/);
        if (kv) return kv[1];
        if (line.includes("return `")) return line;
        return "";
      })
      .join("\n");
  }
  return raw
    .split(/\r?\n/)
    .filter((line) => !/^\s*\/\/|^\s*\*/.test(line))
    .join("\n");
}

const bannedPronouns = /\b(usted|ustedes|vosotros|vosotras|vuestro|vuestra|vuestros|vuestras)\b/i;
const bannedLeaks = [
  "agujeros de conejo",
  "llamadas importantes",
  "Date una Caves",
  "Date una Shores",
  "este Environment",
  "el descanso es Strategy",
  "El Profile",
  "tu Strategy",
  "la Authority",
  "open centers",
  "Gate {gate}",
];

for (const rel of esFilesToScan) {
  const raw = read(rel);
  const text = extractTargetText(rel, raw);

  assert.doesNotMatch(text, /[\u2013\u2014]/, `Em/en dash found in ${rel}`);
  assert.doesNotMatch(text, /[“”‘’«»]/, `Curly/guillemet quotes found in ${rel}`);
  assert.doesNotMatch(text, /zonnevlecht/i, `Forbidden "Zonnevlecht" in ${rel}`);
  assert.doesNotMatch(
    text,
    /\bHuman Design\b(?!®)/,
    `Forbidden untranslated "Human Design" in ${rel}; use "Diseño Humano"`,
  );

  for (const [idx, line] of text.split(/\r?\n/).entries()) {
    const m = line.match(/:\s*(['"])(.*)\1/);
    const value = m ? m[2] : line;
    assert.doesNotMatch(
      value,
      bannedPronouns,
      `Formal/regional pronoun in ${rel}:${idx + 1}: ${value}`,
    );
  }

  for (const phrase of bannedLeaks) {
    assert.ok(!text.includes(phrase), `Banned ES leak "${phrase}" found in ${rel}`);
  }
}

// 2. Runtime verification of canonical hdCore.ts Diseño Humano helpers
const tmp = mkdtempSync(join(tmpdir(), "hd-es-core-"));
try {
  const channelNamesNlPath = join(tmp, "soulChannelNames.nl.mjs");
  writeFileSync(
    channelNamesNlPath,
    stripTypeScriptTypes(read("src/lib/i18n/soulChannelNames.nl.ts"), { mode: "strip" }),
    "utf8",
  );

  const channelNamesEsPath = join(tmp, "soulChannelNames.es.mjs");
  writeFileSync(
    channelNamesEsPath,
    stripTypeScriptTypes(read("src/lib/i18n/soulChannelNames.es.ts"), { mode: "strip" }),
    "utf8",
  );

  let hdCoreSrc = read("src/lib/hdCore.ts")
    .replace('"@/lib/i18n/soulChannelNames.nl"', JSON.stringify(pathToFileURL(channelNamesNlPath).href))
    .replace('"@/lib/i18n/soulChannelNames.es"', JSON.stringify(pathToFileURL(channelNamesEsPath).href));
  hdCoreSrc = stripTypeScriptTypes(hdCoreSrc, { mode: "strip" });
  const hdCorePath = join(tmp, "hdCore.mjs");
  writeFileSync(hdCorePath, hdCoreSrc, "utf8");

  const hd = await import(pathToFileURL(hdCorePath).href);
  const { ES_SOUL_CHANNEL_NAMES } = await import(pathToFileURL(channelNamesEsPath).href);

  // 5 types
  const expectedTypes = {
    Generator: "Generador",
    "Manifesting Generator": "Generador Manifestante",
    Projector: "Proyector",
    Manifestor: "Manifestador",
    Reflector: "Reflector",
  };
  for (const [k, v] of Object.entries(expectedTypes)) {
    assert.equal(hd.displayType(k, "es"), v, `displayType(${k}, es)`);
  }

  // 9 centers
  const expectedCenters = {
    Head: "Cabeza",
    Ajna: "Ajna",
    Throat: "Garganta",
    G: "Centro G",
    Heart: "Corazón",
    Solar_Plexus: "Plexo Solar",
    Sacral: "Sacral",
    Spleen: "Bazo",
    Root: "Raíz",
  };
  for (const [k, v] of Object.entries(expectedCenters)) {
    assert.equal(hd.displayCenter(k, "es"), v, `displayCenter(${k}, es)`);
  }
  assert.equal(hd.displayCenter("Zonnevlecht", "es"), "Plexo Solar", "normalizes legacy Zonnevlecht");

  // 7 authorities (full + short)
  const expectedAuths = {
    "Emotional (Solar Plexus)": ["Autoridad Emocional (Plexo Solar)", "Emocional"],
    "Sacral Authority": ["Autoridad Sacral", "Sacral"],
    "Splenic Authority": ["Autoridad Esplénica (Bazo)", "Esplénica"],
    "Ego / Heart": ["Autoridad del Ego (Corazón)", "Ego"],
    "Self-Projected Authority": ["Autoridad Autoproyectada", "Autoproyectada"],
    "Mental Authority": ["Autoridad Mental (Entorno)", "Mental"],
    "None (Lunar Cycle)": ["Autoridad Lunar (Ciclo lunar)", "Lunar"],
  };
  for (const [k, [full, short]] of Object.entries(expectedAuths)) {
    assert.equal(hd.displayAuthority(k, "es"), full, `displayAuthority(${k}, es)`);
    assert.equal(hd.displayAuthorityShort(k, "es"), short, `displayAuthorityShort(${k}, es)`);
  }

  // 5 strategies (full + short)
  const expectedStrats = {
    "To Respond": ["Esperar para responder", "Responder"],
    "To Respond (then inform)": ["Responder y luego informar", "Responder e informar"],
    "To Inform": ["Informar antes de actuar", "Informar"],
    "Wait for the Invitation": ["Esperar la invitación", "Esperar invitación"],
    "Wait a Lunar Cycle": ["Esperar un ciclo lunar", "Ciclo lunar"],
  };
  for (const [k, [full, short]] of Object.entries(expectedStrats)) {
    assert.equal(hd.displayStrategy(k, "es"), full, `displayStrategy(${k}, es)`);
    assert.equal(hd.displayStrategyShort(k, "es"), short, `displayStrategyShort(${k}, es)`);
  }

  // 5 definitions (full + short)
  const expectedDefs = {
    "None (Reflector)": ["Sin definición (Reflector)", "Abierta"],
    Single: ["Definición simple", "Simple"],
    Split: ["Definición partida", "Partida"],
    "Triple Split": ["Definición triple partida", "Triple partida"],
    "Quadruple Split": ["Definición cuádruple partida", "Cuádruple partida"],
  };
  for (const [k, [full, short]] of Object.entries(expectedDefs)) {
    assert.equal(hd.displayDefinition(k, "es"), full, `displayDefinition(${k}, es)`);
    assert.equal(hd.displayDefinitionShort(k, "es"), short, `displayDefinitionShort(${k}, es)`);
  }

  // 13 planets
  const expectedPlanets = {
    Sun: "Sol",
    Earth: "Tierra",
    Moon: "Luna",
    North_Node: "Nodo Norte",
    South_Node: "Nodo Sur",
    Mercury: "Mercurio",
    Venus: "Venus",
    Mars: "Marte",
    Jupiter: "Júpiter",
    Saturn: "Saturno",
    Uranus: "Urano",
    Neptune: "Neptuno",
    Pluto: "Plutón",
  };
  for (const [k, v] of Object.entries(expectedPlanets)) {
    assert.equal(hd.displayPlanet(k, "es"), v, `displayPlanet(${k}, es)`);
  }

  // 24 variable values
  const expectedVars = [
    ["digestion", "Appetite", "Apetito"],
    ["digestion", "Taste", "Gusto"],
    ["digestion", "Thirst", "Sed"],
    ["digestion", "Touch", "Tacto"],
    ["digestion", "Sound", "Sonido"],
    ["digestion", "Light", "Luz"],
    ["environment", "Caves", "Cuevas"],
    ["environment", "Markets", "Mercados"],
    ["environment", "Workshops", "Talleres"],
    ["environment", "Mountains", "Montañas"],
    ["environment", "Valleys", "Valles"],
    ["environment", "Shores", "Costas"],
    ["perspective", "Personal", "Personal"],
    ["perspective", "Possibility", "Posibilidad"],
    ["perspective", "Power", "Poder"],
    ["perspective", "Wanting", "Deseo"],
    ["perspective", "Probability", "Probabilidad"],
    ["perspective", "Communion", "Comunión"],
    ["motivation", "Fear", "Miedo"],
    ["motivation", "Hope", "Esperanza"],
    ["motivation", "Desire", "Deseo"],
    ["motivation", "Need", "Necesidad"],
    ["motivation", "Guilt", "Culpa"],
    ["motivation", "Innocence", "Inocencia"],
  ];
  for (const [kind, raw, expected] of expectedVars) {
    assert.equal(
      hd.displayVariableValue(kind, raw, "es"),
      expected,
      `displayVariableValue(${kind}, ${raw}, es)`,
    );
  }

  // 6 profile line names
  assert.deepEqual(hd.PROFILE_LINE_NAMES_ES, {
    1: "Investigador",
    2: "Ermitaño",
    3: "Mártir",
    4: "Oportunista",
    5: "Hereje",
    6: "Modelo de Rol",
  });

  // 36 canonical Spanish channel names
  const channelKeys = Object.keys(ES_SOUL_CHANNEL_NAMES);
  assert.equal(channelKeys.length, 36, `Expected 36 Spanish channel names, got ${channelKeys.length}`);
  for (const key of channelKeys) {
    const val = ES_SOUL_CHANNEL_NAMES[key];
    assert.ok(val && val.trim().length > 0, `Empty ES channel name for ${key}`);
    assert.equal(hd.displayChannelName(key, "", "es"), val, `displayChannelName(${key}, es)`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log(
  "PASS assert-es-hd-consistency (5 types, 9 centers, 7 auths, 5 strats, 5 defs, 13 planets, 24 vars, 36 channels, 0 leaks)",
);
