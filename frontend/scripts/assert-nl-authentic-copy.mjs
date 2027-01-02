/**
 * Authentic Dutch copywriting & runtime grammar guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-nl-authentic-copy.mjs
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

// Dutch source files across Frontend and Backend
const NL_FILES = [
  "frontend/src/lib/i18n/messages/nl.ts",
  "frontend/src/lib/i18n/messages/todaySoul.nl.ts",
  "frontend/src/lib/i18n/soulChannelNames.nl.ts",
  "frontend/src/lib/i18n/soulReadings/nl.ts",
  "frontend/src/lib/i18n/soulReadings/nlBadgeDescriptions.ts",
  "frontend/src/lib/protocolNl.ts",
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
  "frontend/src/app/login/hdGuideCopy.ts",
  "frontend/src/lib/essays/hdCopy.nl.ts",
  "frontend/src/lib/essays/hdProfileCombos.nl.ts",
  "frontend/src/lib/essays/hdChannelCopy.nl.ts",
  "frontend/src/lib/essays/chartVoiceChannels.nl.ts",
  "frontend/src/lib/essays/chartVoiceDefinedCenters.nl.ts",
  "frontend/src/lib/essays/chartVoiceDefinition.nl.ts",
  "frontend/src/lib/essays/chartVoiceProfile.nl.ts",
  "frontend/src/lib/essays/deepDiveStrategyAuthority.nl.ts",
  "frontend/src/lib/essays/deepDiveType.nl.json",
  "frontend/src/lib/essays/joiningGateDeepDive.ts",
  "frontend/src/lib/essays/snapshotShortCopy.ts",
  "frontend/src/lib/essays/snapshotOtherPersonCopy.ts",
  "frontend/src/lib/essays/snapshotEnvironmentCopy.ts",
  "backend/app/mind_style/content.py",
  "backend/app/mind_style/spectrum.py",
  "backend/app/mind_style/written_strings.json",
  "backend/app/mail.py",
];

const filesToScan = NL_FILES.filter((rel) => existsSync(resolve(repoRoot, rel)));

const BANNED_TYPOS = [
  /merkbarder/i,
  /zorgtak/i,
  /gestaagder/i,
  /gestagiger/i,
  /\bpoorts\b/i,
  /Aansteeklijk/i,
  /overrulet/i,
  /vein je/i,
  /\bveint\b/i,
  /terugliefhebben/i,
  /deze perspectief/i,
  /een Caves/i,
  /een Shores/i,
  /„/,
  /Gesynced/i,
  /structureringshelp/i,
  /willading/i,
  /reactieen/i,
  /twee echte noordens/i,
  /stimulanten/i,
  /Stabiel Energie/,
  /Stabiel Stem/,
  /Stabiel Drijfveer/,
];

const BANNED_CALQUES = [
  /rij de lading/i,
  /Rijd een duidelijk/i,
  /Rijd het duidelijke/i,
  /houdt van door/i,
  /De rek is/i,
  /de ander's/i,
  /Je De /,
  /Hun De /,
  /voor jij\b/i,
  /Jij voelt zich/i,
  /kan je optillen/i,
  /gestage brand/i,
  /stille drift/i,
  /stom te blijven/i,
  /voelt zich overreden/i,
  /gezondheidsschrik-konijnenholen/i,
  /stamnatuur/i,
  /tweede wind/i,
  /Zorgladder/i,
  /Standaardzorg/i,
  /zin te maken van verwarring/i,
];

const MIXED_CURLY_QUOTES = /“[^”\n]*’/;

for (const rel of filesToScan) {
  const src = readRepo(rel);
  for (const re of BANNED_TYPOS) {
    assert.doesNotMatch(src, re, `Banned Dutch typo ${re} found in ${rel}`);
  }
  for (const re of BANNED_CALQUES) {
    assert.doesNotMatch(src, re, `Banned Dutch calque ${re} found in ${rel}`);
  }
  assert.doesNotMatch(src, MIXED_CURLY_QUOTES, `Mixed curly quotes (“...’) found in ${rel}`);
}

// Runtime unit checks via Node 22 stripTypeScriptTypes into a temp dir
const tempDir = mkdtempSync(join(tmpdir(), "nl-authentic-copy-"));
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

try {
  const hdCoreStub = writeStub(
    "hdCoreStub.mjs",
    `
    export const displayCenter = (c, loc) => {
      const m = { Head: "Hoofd", Ajna: "Ajna", Throat: "Keel", G: "G", Heart: "Hart", Solar_Plexus: "Solar Plexus", Sacral: "Sacraal", Spleen: "Milt", Root: "Root" };
      return loc === "nl" ? (m[c] || c) : c;
    };
    export const displayStrategy = (s) => s;
    export const displayAuthority = (a) => a;
    export const displayChannelName = (c) => c;
    export const displayDefinition = (d) => d;
    export const displayType = (t) => t;
    export const displayVariableValue = (v) => v;
    `,
  );
  const reactStub = writeStub(
    "reactStub.mjs",
    `export const useCallback = (fn) => fn; export const useEffect = () => {}; export const useState = (v) => [v, () => {}];`,
  );
  const i18nStub = writeStub(
    "i18nStub.mjs",
    `export const useI18n = () => ({ locale: "nl", t: (k) => k }); export const translate = (_l, k) => k; export const translateFallback = (_l, k) => k;`,
  );
  const geomStub = writeStub(
    "geomStub.mjs",
    `
    export const channelKey = (a, b) => [a, b].sort((x, y) => x - y).join("-");
    export const normCenter = (c) => String(c || "").trim().replace(/\\s+/g, "_");
    `,
  );
  const emptyStub = writeStub("emptyStub.mjs", `export default {}; export const channelName = (_l, id) => id;`);

  // soulCopy.ts: personalizeDutchTypes + possessChannel
  const soulCopyUrl = transpile("frontend/src/lib/soulCopy.ts", (s) =>
    s
      .replaceAll('"react"', JSON.stringify(reactStub))
      .replaceAll('"@/lib/i18n"', JSON.stringify(i18nStub))
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"@/lib/api"', JSON.stringify(emptyStub))
      .replaceAll('"@/lib/i18n/soulChannelNames"', JSON.stringify(emptyStub))
      .replace(/from\s+"[^"]+"/g, (m) => (m.includes("file://") ? m : `from ${JSON.stringify(emptyStub)}`)),
  );
  const { personalizeDutchTypes, possessChannel } = await import(soulCopyUrl);

  assert.equal(possessChannel("Jouw", "De geldlijn"), "Jouw geldlijn");
  assert.equal(possessChannel("Jouw", "Het kanaal"), "Jouw kanaal");
  assert.equal(
    personalizeDutchTypes("Voor de Projector is dat helder. De Projector wil rust.", "Alex", "Projector", "Generator"),
    "Voor jou is dat helder. Jij wilt rust.",
  );
  assert.equal(
    personalizeDutchTypes("De Manifestor geeft de Generator ruimte. Is de Generator blij?", "Sam", "Generator", "Manifestor"),
    "Sam geeft jou ruimte. Ben jij blij?",
  );
  assert.equal(
    personalizeDutchTypes("De Projector voelt zich thuis naast de Generator.", "Maya", "Projector", "Generator"),
    "Jij voelt je thuis naast Maya.",
  );

  // protocolNl.ts: localizeProtocolText
  const protocolEsUrl = transpile("frontend/src/lib/protocolEs.ts", (s) =>
    s.replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub)),
  );
  const protocolNlUrl = transpile("frontend/src/lib/protocolNl.ts", (s) =>
    s
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"@/lib/protocolEs"', JSON.stringify(protocolEsUrl)),
  );
  const { localizeProtocolText } = await import(protocolNlUrl);

  assert.equal(localizeProtocolText("nl", "Per label / clinician guidance"), "Volgens het etiket of je behandelaar");
  assert.equal(localizeProtocolText("nl", "Omega-3 with food"), "Omega-3 bij een maaltijd");
  const weatherOut = localizeProtocolText("nl", "Matches today's Charged / Root weather.");
  assert.match(weatherOut, /weer van vandaag/i);
  assert.doesNotMatch(weatherOut, /Matches today/i);

  // protocolsBlueprint.ts: inferMomentFlipDetails shortLink + starterFactForName
  const bpUrl = transpile("frontend/src/lib/protocolsBlueprint.ts", (s) =>
    s
      .replaceAll('"./bodygraphGeometryV2"', JSON.stringify(geomStub))
      .replaceAll('"./i18n/types"', JSON.stringify(emptyStub))
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub)),
  );
  const { inferMomentFlipDetails, starterFactForName } = await import(bpUrl);

  const d3Fact = starterFactForName("Vitamin D3", "nl");
  assert.ok(d3Fact && d3Fact.length > 10, "starterFactForName('Vitamin D3', 'nl') should return Dutch fact");
  assert.doesNotMatch(d3Fact, /\b(the|with|your)\b/i);

  const flip = inferMomentFlipDetails({
    slot: "morning",
    title: "Rustige start",
    why: "Open Head focus",
    definedCenters: ["Sacral"],
    authority: "Sacral",
    locale: "nl",
  });
  assert.match(flip.shortLink, /· (Stabiel|Open)$/);
  assert.doesNotMatch(flip.shortLink, /Stabiel (Energie|Stem|Drijfveer)/);

  // soulCenterCounts.ts: emVerbNl + joinCenterNames
  const sccUrl = transpile("frontend/src/lib/soulCenterCounts.ts", (s) =>
    s
      .replaceAll('"@/lib/hdCore"', JSON.stringify(hdCoreStub))
      .replaceAll('"@/lib/i18n"', JSON.stringify(i18nStub)),
  );
  const { joinCenterNames, togetherCountMessage } = await import(sccUrl);

  assert.equal(joinCenterNames(["Hoofd", "Keel", "Milt"], "nl"), "Hoofd, Keel en Milt");
  assert.equal(joinCenterNames(["Head", "Throat", "Spleen"], "en"), "Head, Throat, and Spleen");
  assert.doesNotMatch(joinCenterNames(["A", "B", "C"], "nl"), /, en /);

  const oneEm = togetherCountMessage(
    {
      unionDefined: 5,
      bothOpen: 3,
      compositeDefined: 6,
      compositeOpen: 3,
      emCenters: ["Sacral"],
      youOnlyCenters: [],
      theyOnlyCenters: [],
      bothDefinedCenters: [],
      bothOpenCenters: [],
    },
    "nl",
  );
  assert.equal(oneEm.params.emVerbNl, "wordt");

  const twoEm = togetherCountMessage(
    {
      unionDefined: 5,
      bothOpen: 2,
      compositeDefined: 7,
      compositeOpen: 2,
      emCenters: ["Sacral", "Heart"],
      youOnlyCenters: [],
      theyOnlyCenters: [],
      bothDefinedCenters: [],
      bothOpenCenters: [],
    },
    "nl",
  );
  assert.equal(twoEm.params.emVerbNl, "worden");

  console.log(`PASS assert-nl-authentic-copy (${filesToScan.length} files scanned + runtime NL grammar checks)`);
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
