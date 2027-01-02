/**
 * Authentic Spanish copywriting & runtime grammar guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-es-authentic-copy.mjs
 */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(frontendRoot, "..");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

// Spanish source files across Frontend and Backend
const ES_FILES = [
  "frontend/src/lib/i18n/messages/es.ts",
  "frontend/src/lib/i18n/messages/todaySoul.es.ts",
  "frontend/src/lib/i18n/soulChannelNames.es.ts",
  "frontend/src/lib/i18n/soulReadings/es.ts",
  "frontend/src/lib/i18n/soulReadings/esBadgeDescriptions.ts",
  "frontend/src/lib/protocolEs.ts",
  "frontend/src/lib/protocolsBlueprint.ts",
  "frontend/src/lib/soulCopy.ts",
  "frontend/src/lib/soulEditorialCopy.ts",
  "frontend/src/lib/soulBottomTabs.ts",
  "frontend/src/lib/soulCenterCounts.ts",
  "frontend/src/lib/soulWhyExplainer.ts",
  "frontend/src/lib/mindStyleCard.ts",
  "frontend/src/lib/chartSynthesisCopy.ts",
  "frontend/src/lib/chartCircleBridge.ts",
  "frontend/src/lib/chartChannelCards.ts",
  "frontend/src/lib/chartCenterCards.ts",
  "frontend/src/lib/chartArrowsCopy.ts",
  "frontend/src/lib/chartBodygraphInteractive.ts",
  "frontend/src/lib/chartLiteracyCopy.ts",
  "frontend/src/lib/chartTodaySky.ts",
  "frontend/src/lib/todayCopy.ts",
  "frontend/src/lib/todayMoonMoveCopy.ts",
  "frontend/src/lib/todayMoonMoveTypeCopy.ts",
  "frontend/src/lib/todaySoulHighlightCopy.ts",
  "frontend/src/lib/todayV2Helpers.ts",
  "frontend/src/lib/vsYesterdayDisplay.ts",
  "frontend/src/lib/welcomeStoryCopy.ts",
  "frontend/src/lib/tryChartCopy.ts",
  "frontend/src/lib/supportFeedback.ts",
  "frontend/src/lib/essays/hdCopy.es.ts",
  "frontend/src/lib/essays/hdProfileCombos.es.ts",
  "frontend/src/lib/essays/hdChannelCopy.es.ts",
  "frontend/src/lib/essays/chartVoiceCenters.es.ts",
  "frontend/src/lib/essays/chartVoiceDefinedCenters.es.ts",
  "frontend/src/lib/essays/chartVoiceDefinition.es.ts",
  "frontend/src/lib/essays/chartVoiceProfile.es.ts",
  "frontend/src/lib/essays/chartVoiceChannels.es.ts",
  "frontend/src/lib/essays/chartVoiceDeep.es.ts",
  "frontend/src/lib/essays/deepDiveStrategyAuthority.es.ts",
  "frontend/src/lib/essays/deepDiveType.es.json",
  "frontend/src/lib/essays/joiningGateDeepDive.ts",
  "frontend/src/lib/essays/snapshotShortCopy.ts",
  "frontend/src/lib/essays/snapshotOtherPersonCopy.ts",
  "frontend/src/lib/essays/snapshotEnvironmentCopy.ts",
  "frontend/src/lib/essays/snapshotProfileVoice.ts",
  "backend/app/mind_style/content.py",
  "backend/app/mind_style/spectrum.py",
  "backend/app/mail.py",
];

const filesToScan = ES_FILES.filter((rel) => existsSync(resolve(repoRoot, rel)));

const KEY_VALUE_ONLY_FILES = new Set([
  "frontend/src/lib/i18n/messages/es.ts",
  "frontend/src/lib/i18n/messages/todaySoul.es.ts",
  "frontend/src/lib/i18n/soulReadings/es.ts",
  "frontend/src/lib/i18n/soulReadings/esBadgeDescriptions.ts",
  "frontend/src/lib/protocolEs.ts",
]);

function scannableLines(rel, raw) {
  const lines = raw.split(/\r?\n/);
  const isKvOnly = KEY_VALUE_ONLY_FILES.has(rel);
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("#")) continue;
    if (isKvOnly) {
      if (rel.endsWith("protocolEs.ts") && /\.match\(|^\s*"[^"]+":\s*$/.test(line)) continue;
      const kv = line.match(/:\s*(".*"|'.*'),?\s*$/);
      if (kv) out.push({ lineNo: i + 1, text: kv[1] });
      else if (rel.endsWith("protocolEs.ts") && line.includes("return `")) {
        out.push({ lineNo: i + 1, text: line });
      }
      continue;
    }
    out.push({ lineNo: i + 1, text: line });
  }
  return out;
}

const ES_ONLY_FILES = new Set([
  "frontend/src/lib/i18n/messages/es.ts",
  "frontend/src/lib/i18n/messages/todaySoul.es.ts",
  "frontend/src/lib/i18n/soulChannelNames.es.ts",
  "frontend/src/lib/i18n/soulReadings/es.ts",
  "frontend/src/lib/i18n/soulReadings/esBadgeDescriptions.ts",
  "frontend/src/lib/protocolEs.ts",
  "frontend/src/lib/essays/hdCopy.es.ts",
  "frontend/src/lib/essays/hdProfileCombos.es.ts",
  "frontend/src/lib/essays/hdChannelCopy.es.ts",
  "frontend/src/lib/essays/chartVoiceCenters.es.ts",
  "frontend/src/lib/essays/chartVoiceDefinedCenters.es.ts",
  "frontend/src/lib/essays/chartVoiceDefinition.es.ts",
  "frontend/src/lib/essays/chartVoiceProfile.es.ts",
  "frontend/src/lib/essays/chartVoiceChannels.es.ts",
  "frontend/src/lib/essays/chartVoiceDeep.es.ts",
  "frontend/src/lib/essays/deepDiveStrategyAuthority.es.ts",
  "frontend/src/lib/essays/deepDiveType.es.json",
]);

const BANNED_ES_TERMS = [
  /merkbarder/i,
  /\bcoger\b/i,
  /\bordenador\b/i,
  /\bm[oó]vil\b/i,
  /\baparcar\b/i,
  /\baparca\b/i,
  /\bchido\b/i,
  /\bplaticar\b/i,
  /\bahorita\b/i,
  /\bresetear\b/i,
  /\bchequear\b/i,
];

const BANNED_ES_ONLY_LOANS = [
  /\bdeadline\b/i,
  /\bfeedback\b/i,
];

for (const rel of filesToScan) {
  const raw = readRepo(rel);
  const checkLoans = ES_ONLY_FILES.has(rel);
  for (const { lineNo, text } of scannableLines(rel, raw)) {
    for (const re of BANNED_ES_TERMS) {
      assert.doesNotMatch(text, re, `Banned ES term ${re} found in ${rel}:${lineNo}: ${text}`);
    }
    if (checkLoans) {
      for (const re of BANNED_ES_ONLY_LOANS) {
        assert.doesNotMatch(text, re, `Banned ES loanword ${re} found in ${rel}:${lineNo}: ${text}`);
      }
    }
  }
}

// Runtime unit checks via Node 22 stripTypeScriptTypes into a temp dir
const tempDir = mkdtempSync(join(tmpdir(), "es-authentic-copy-"));
const writeStub = (name, code) => {
  const full = join(tempDir, name);
  writeFileSync(full, code, "utf8");
  return pathToFileURL(full).href;
};
const transpile = (rel, rewriteImports = (s) => s) => {
  const raw = readRepo(rel);
  const stripped = stripTypeScriptTypes(raw, { mode: "transform" });
  const name = rel.replace(/[\\/]/g, "_") + ".mjs";
  const full = join(tempDir, name);
  writeFileSync(full, rewriteImports(stripped), "utf8");
  return pathToFileURL(full).href;
};

function countWords(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

try {
  const hdCoreStub = writeStub(
    "hdCoreStub.mjs",
    `
    export const PROFILE_LINE_NAMES_NL = { 1: "Onderzoeker", 2: "Kluizenaar", 3: "Martelaar", 4: "Opportunist", 5: "Ketter", 6: "Rolmodel" };
    export const PROFILE_LINE_NAMES_ES = { 1: "Investigador", 2: "Ermitaño", 3: "Mártir", 4: "Oportunista", 5: "Hereje", 6: "Modelo de Rol" };
    export const displayCenter = (c, loc) => {
      const es = { Head: "Cabeza", Ajna: "Ajna", Throat: "Garganta", G: "Centro G", Heart: "Corazón", Solar_Plexus: "Plexo Solar", Sacral: "Sacral", Spleen: "Bazo", Root: "Raíz" };
      const nl = { Head: "Hoofd", Ajna: "Ajna", Throat: "Keel", G: "G-centrum", Heart: "Hart", Solar_Plexus: "Solar Plexus", Sacral: "Sacraal", Spleen: "Milt", Root: "Wortel" };
      return loc === "es" ? (es[c] || c) : loc === "nl" ? (nl[c] || c) : c;
    };
    export const displayStrategy = (s, loc) => loc === "es" ? ({ "To Respond": "Esperar para responder", "Wait for the Invitation": "Esperar la invitación" }[s] || s) : s;
    export const displayAuthority = (a, loc) => loc === "es" ? ({ "Sacral Authority": "Autoridad Sacral", "Emotional (Solar Plexus)": "Autoridad Emocional (Plexo Solar)" }[a] || a) : a;
    export const displayChannelName = (c) => c;
    export const displayDefinition = (d) => d;
    export const displayType = (t, loc) => loc === "es" ? ({ Generator: "Generador", Projector: "Proyector", Manifestor: "Manifestador", Reflector: "Reflector", "Manifesting Generator": "Generador Manifestante" }[t] || t) : t;
    export const displayVariableValue = (v) => v;
    `,
  );
  const reactStub = writeStub(
    "reactStub.mjs",
    `export const useCallback = (fn) => fn; export const useEffect = () => {}; export const useState = (v) => [v, () => {}];`,
  );
  const i18nStub = writeStub(
    "i18nStub.mjs",
    `export const useI18n = () => ({ locale: "es", t: (k) => k }); export const translate = (_l, k) => k; export const translateFallback = (_l, k) => k;`,
  );
  const geomStub = writeStub(
    "geomStub.mjs",
    `
    export const channelKey = (a, b) => [a, b].sort((x, y) => x - y).join("-");
    export const normCenter = (c) => String(c || "").trim().replace(/\\s+/g, "_");
    `,
  );
  const emptyStub = writeStub(
    "emptyStub.mjs",
    `export default {}; export const channelName = (_l, id) => id; export const resolveHdCopy = () => ({});`,
  );

  // 1. soulCopy.ts: possessChannel + personalizeSpanishTypes
  const soulCopyUrl = transpile("frontend/src/lib/soulCopy.ts", (s) =>
    s
      .replaceAll('"react"', JSON.stringify(reactStub))
      .replaceAll('"@/lib/i18n"', JSON.stringify(i18nStub))
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"@/lib/api"', JSON.stringify(emptyStub))
      .replaceAll('"@/lib/i18n/soulChannelNames"', JSON.stringify(emptyStub))
      .replace(/from\s+"[^"]+"/g, (m) => (m.includes("file://") ? m : `from ${JSON.stringify(emptyStub)}`)),
  );
  const { personalizeSpanishTypes, possessChannel } = await import(soulCopyUrl);

  assert.equal(possessChannel("Tu", "La línea del dinero"), "Tu línea del dinero");
  assert.equal(possessChannel("Tu", "El pulso"), "Tu pulso");
  assert.equal(
    personalizeSpanishTypes(
      "Para el Proyector eso es claro. Con el Proyector cerca, el Generador encuentra ritmo.",
      "Maya",
      "Projector",
      "Generator",
    ),
    "Para ti eso es claro. Contigo cerca, Maya encuentra ritmo.",
  );
  assert.equal(
    personalizeSpanishTypes(
      "El otro Generador aporta ritmo al otro Generador.",
      "Alex",
      "Generator",
      "Generator",
    ),
    "Alex aporta ritmo a Alex.",
  );

  // 2. protocolNl.ts + protocolEs.ts: localizeProtocolText("es", ...)
  const protocolEsUrl = transpile("frontend/src/lib/protocolEs.ts", (s) =>
    s.replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub)),
  );
  const protocolNlUrl = transpile("frontend/src/lib/protocolNl.ts", (s) =>
    s
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"@/lib/protocolEs"', JSON.stringify(protocolEsUrl)),
  );
  const { localizeProtocolText } = await import(protocolNlUrl);

  const labelOut = localizeProtocolText("es", "Per label / clinician guidance");
  assert.ok(labelOut && !/clinician/i.test(labelOut), `Expected Spanish label guidance, got: ${labelOut}`);
  const omegaOut = localizeProtocolText("es", "Omega-3 with food");
  assert.ok(omegaOut && !/\bwith food\b/i.test(omegaOut), `Expected Spanish meal note, got: ${omegaOut}`);
  const weatherOut = localizeProtocolText("es", "Matches today's Charged / Root weather.");
  assert.ok(weatherOut && !/Matches today/i.test(weatherOut), `Expected Spanish weather note, got: ${weatherOut}`);
  const parkOut = localizeProtocolText("es", "Journal or park the rest");
  assert.ok(parkOut && !/aparca/i.test(parkOut) && !/Journal or park/i.test(parkOut), `Unexpected parkOut: ${parkOut}`);

  // 3. protocolsBlueprint.ts: starterFactForName + inferMomentFlipDetails
  const bpUrl = transpile("frontend/src/lib/protocolsBlueprint.ts", (s) =>
    s
      .replaceAll('"./bodygraphGeometryV2"', JSON.stringify(geomStub))
      .replaceAll('"./i18n/types"', JSON.stringify(emptyStub))
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub)),
  );
  const { inferMomentFlipDetails, starterFactForName } = await import(bpUrl);

  const d3Fact = starterFactForName("Vitamin D3", "es");
  assert.ok(d3Fact && d3Fact.length > 10, "starterFactForName('Vitamin D3', 'es') should return Spanish fact");
  assert.doesNotMatch(d3Fact, /\b(the|with|your)\b/i);

  const flip = inferMomentFlipDetails({
    slot: "morning",
    title: "Inicio tranquilo",
    why: "Open Head focus",
    definedCenters: ["Sacral"],
    authority: "Sacral",
    locale: "es",
  });
  assert.ok(flip.shortLink && flip.shortLink.length > 0, "ES inferMomentFlipDetails shortLink missing");
  assert.doesNotMatch(flip.shortLink, /\b(the|with|your)\b/i);

  // 4. soulCenterCounts.ts: joinCenterNames + togetherCountMessage in Spanish
  const sccUrl = transpile("frontend/src/lib/soulCenterCounts.ts", (s) =>
    s
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"@/lib/i18n"', JSON.stringify(i18nStub)),
  );
  const { joinCenterNames, togetherCountMessage } = await import(sccUrl);

  assert.equal(joinCenterNames(["Cabeza", "Garganta", "Bazo"], "es"), "Cabeza, Garganta y Bazo");
  assert.doesNotMatch(joinCenterNames(["A", "B", "C"], "es"), /, y /);

  const zeroOpen = togetherCountMessage(
    {
      unionDefined: 8,
      bothOpen: 1,
      compositeDefined: 9,
      compositeOpen: 0,
      emCenters: ["Sacral"],
      stillOpenCenters: [],
      emCenterKeys: ["Sacral"],
      stillOpenCenterKeys: [],
    },
    "es",
  );
  assert.equal(zeroOpen.params.compositeOpen, "ninguno");
  assert.equal(zeroOpen.params.openVerb, "permanece abierto");

  const oneEmOneOpen = togetherCountMessage(
    {
      unionDefined: 7,
      bothOpen: 2,
      compositeDefined: 8,
      compositeOpen: 1,
      emCenters: ["Sacral"],
      stillOpenCenters: ["Cabeza"],
      emCenterKeys: ["Sacral"],
      stillOpenCenterKeys: ["Head"],
    },
    "es",
  );
  assert.equal(oneEmOneOpen.key, "soul.partner.togetherCount.splitOneEmOneOpen");

  const twoEmTwoOpen = togetherCountMessage(
    {
      unionDefined: 5,
      bothOpen: 4,
      compositeDefined: 7,
      compositeOpen: 2,
      emCenters: ["Sacral", "Corazón"],
      stillOpenCenters: ["Cabeza", "Ajna"],
      emCenterKeys: ["Sacral", "Heart"],
      stillOpenCenterKeys: ["Head", "Ajna"],
    },
    "es",
  );
  assert.equal(twoEmTwoOpen.params.emVerb, "se definen");
  assert.equal(twoEmTwoOpen.params.openVerb, "permanecen abiertos");

  // 5. mindStyleCard.ts: strips backend LETTER_NOTES.es and keeps 6-line once
  const msUrl = transpile("frontend/src/lib/mindStyleCard.ts");
  const { buildMindStyleCard, mindStyleCardHasSixLineOnce } = await import(msUrl);

  const sampleView = {
    letters: "ENFP",
    reinforce: [
      { id: "looking_ahead", lead: "Mirar hacia adelante", text: "Tu línea 6 crece en capítulos." },
    ],
    pull_apart: [
      {
        id: "people_and_rest",
        lead: "Gente y descanso",
        text: "Sueles recargar energía con personas, mientras que tu línea 2 y tu energía de Proyector necesitan calma y descanso.",
      },
    ],
    letters_blocks: [
      {
        letter: "E",
        name: "Con personas",
        chart_line: "Definición partida",
        text: "Sueles recargar energía con personas. Con Definición partida, otras personas pueden ayudar a enlazar lo que sientes por separado en ti, lo que puede convivir con recargar energía con personas.",
      },
      {
        letter: "N",
        name: "Lo que puede ser",
        chart_line: "Cabeza abierta",
        text: "Miras hacia lo que algo podría llegar a ser. Poder, tu Perspectiva, acompaña tu Cabeza abierta.",
      },
      {
        letter: "F",
        name: "Personas y valores",
        chart_line: "Autoridad Emocional",
        text: "Sopesas las decisiones según las personas y los valores. Con Autoridad Emocional, todo se aclara.",
      },
      {
        letter: "P",
        name: "Opciones abiertas",
        chart_line: "Autoridad Emocional",
        text: "Te gusta mantener las opciones abiertas. Con Autoridad Emocional, la espera ayuda.",
      },
    ],
  };
  const esCard = buildMindStyleCard(sampleView, "es");
  assert.equal(mindStyleCardHasSixLineOnce(esCard), true, "ES sample card mentions 6-line chapters once");

  const genericView = { ...sampleView, letters: "ENTP" };
  const genericCard = buildMindStyleCard(genericView, "es");
  assert.equal(
    genericCard.letters[0].text.startsWith("Sueles recargar energía con personas."),
    false,
    "Generic ES Mind Style card must strip backend LETTER_NOTES.es lead sentence",
  );

  // 6. soulReadings/es.ts exact key parity (747 keys) with soulReadings/nl.ts
  const nlSrUrl = transpile("frontend/src/lib/i18n/soulReadings/nl.ts");
  const esSrUrl = transpile("frontend/src/lib/i18n/soulReadings/es.ts");
  const { nlSoulReadings } = await import(nlSrUrl);
  const { esSoulReadings } = await import(esSrUrl);
  const nlSrKeys = Object.keys(nlSoulReadings).sort();
  const esSrKeys = Object.keys(esSoulReadings).sort();
  assert.deepEqual(esSrKeys, nlSrKeys, "soulReadings/es.ts keys must match soulReadings/nl.ts");
  assert.equal(esSrKeys.length, 747, `Expected 747 soulReadings/es.ts keys, got ${esSrKeys.length}`);

  // 7. 36 hdChannelCopy.es.ts + 36 chartVoiceChannels.es.ts essays (72 total)
  const hdChUrl = transpile("frontend/src/lib/essays/hdChannelCopy.es.ts");
  const cvChUrl = transpile("frontend/src/lib/essays/chartVoiceChannels.es.ts");
  const { CHANNEL_COPY_ES } = await import(hdChUrl);
  const { CHANNEL_VOICE_ES } = await import(cvChUrl);
  assert.equal(Object.keys(CHANNEL_COPY_ES).length, 36, "Expected 36 CHANNEL_COPY_ES essays");
  assert.equal(Object.keys(CHANNEL_VOICE_ES).length, 36, "Expected 36 CHANNEL_VOICE_ES essays");
  for (const [key, entry] of Object.entries(CHANNEL_COPY_ES)) {
    const serialized = JSON.stringify(entry);
    assert.ok(serialized.length > 40, `CHANNEL_COPY_ES[${key}] looks too short`);
  }
  for (const [key, entry] of Object.entries(CHANNEL_VOICE_ES)) {
    const serialized = JSON.stringify(entry);
    assert.ok(serialized.length > 40, `CHANNEL_VOICE_ES[${key}] looks too short`);
  }

  // 8. Snapshot ES word/char budgets (<= 80 words, <= 500 chars)
  const snapShortUrl = transpile("frontend/src/lib/essays/snapshotShortCopy.ts");
  const snapEnvUrl = transpile("frontend/src/lib/essays/snapshotEnvironmentCopy.ts", (s) =>
    s.replaceAll('"./snapshotShortCopy"', JSON.stringify(snapShortUrl)),
  );
  const snapOtherUrl = transpile("frontend/src/lib/essays/snapshotOtherPersonCopy.ts", (s) =>
    s
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"./snapshotShortCopy"', JSON.stringify(snapShortUrl)),
  );
  const snapVoiceUrl = transpile("frontend/src/lib/essays/snapshotProfileVoice.ts", (s) =>
    s
      .replaceAll('"@/lib/essays/resolveHdCopy"', JSON.stringify(emptyStub))
      .replaceAll('"@/lib/essays/snapshotOtherPersonCopy"', JSON.stringify(snapOtherUrl)),
  );

  const snapShort = await import(snapShortUrl);
  const snapEnv = await import(snapEnvUrl);
  const snapOther = await import(snapOtherUrl);
  const snapVoice = await import(snapVoiceUrl);

  const snapStrings = [];
  const collectEs = (obj, label) => {
    if (!obj || typeof obj !== "object") return;
    if (typeof obj.es === "string") {
      snapStrings.push([label, obj.es]);
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === "object") collectEs(v, `${label}.${k}`);
    }
  };
  collectEs(snapShort.SNAPSHOT_STRATEGY_COPY, "STRATEGY");
  collectEs(snapShort.SNAPSHOT_DEFINITION_COPY, "DEFINITION");
  collectEs(snapShort.SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR, "EM_CONNECTOR");
  collectEs(snapShort.SNAPSHOT_STRATEGY_OTHER_COPY, "STRATEGY_OTHER");
  collectEs(snapShort.SNAPSHOT_DEFINITION_OTHER_COPY, "DEFINITION_OTHER");
  collectEs(snapShort.SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR_OTHER, "EM_CONNECTOR_OTHER");
  collectEs(snapEnv.SNAPSHOT_ENVIRONMENT_COPY, "ENV");
  collectEs(snapEnv.SNAPSHOT_ENVIRONMENT_OTHER_COPY, "ENV_OTHER");
  collectEs(snapEnv.SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT, "ENV_CAVEAT");
  collectEs(snapOther.SNAPSHOT_AUTHORITY_PLAIN_OTHER, "AUTH_OTHER");
  collectEs(snapOther.SNAPSHOT_OPEN_CENTER_WATCH_OTHER, "OPEN_CENTER_OTHER");
  collectEs(snapOther.SNAPSHOT_CENTERS_HELP_OTHER, "CENTERS_HELP_OTHER");
  if (snapVoice.PROFILE_LEAD_SELF?.es) {
    for (const [k, v] of Object.entries(snapVoice.PROFILE_LEAD_SELF.es)) {
      snapStrings.push([`PROFILE_SELF.${k}`, v]);
    }
  }
  if (snapVoice.PROFILE_LEAD_OTHER?.es) {
    for (const [k, v] of Object.entries(snapVoice.PROFILE_LEAD_OTHER.es)) {
      snapStrings.push([`PROFILE_OTHER.${k}`, v]);
    }
  }

  assert.ok(snapStrings.length >= 32, `Expected >=32 Snapshot ES strings, got ${snapStrings.length}`);
  for (const [label, str] of snapStrings) {
    const words = countWords(str);
    assert.ok(str.trim().length > 0, `Empty Snapshot ES string: ${label}`);
    assert.ok(words <= 80, `Snapshot ES ${label} exceeded 80 words (${words}): ${str}`);
    assert.ok(str.length <= 500, `Snapshot ES ${label} exceeded 500 chars (${str.length}): ${str}`);
  }

  console.log(
    `PASS assert-es-authentic-copy (${filesToScan.length} files scanned + ${esSrKeys.length} soulReadings + 72 channel essays + ${snapStrings.length} Snapshot ES strings)`,
  );
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
