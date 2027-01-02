/**
 * Navigation reset, Soul Essentials default-open, and scroll-to-top regression checks.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-nav-reset-and-scroll.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. Load primaryTabScroll.ts via Node 22 stripTypeScriptTypes
assert.equal(typeof stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const cache = new Map();
function resolveTs(spec, fromAbs) {
  const base = spec.startsWith("@/")
    ? resolve(root, "src", spec.slice(2))
    : resolve(dirname(fromAbs), spec);
  for (const cand of [base, `${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")]) {
    if (existsSync(cand)) return cand;
  }
  throw new Error(`Cannot resolve ${spec} from ${fromAbs}`);
}
function loadTs(absPath) {
  if (cache.has(absPath)) return cache.get(absPath);
  let js = stripTypeScriptTypes(readFileSync(absPath, "utf8"), { mode: "strip" });
  const specs = new Set();
  for (const m of js.matchAll(/\bfrom\s+["']([^"']+)["']/g)) specs.add(m[1]);
  for (const spec of specs) {
    const depUrl = loadTs(resolveTs(spec, absPath));
    js = js.replaceAll(`"${spec}"`, `"${depUrl}"`).replaceAll(`'${spec}'`, `"${depUrl}"`);
  }
  const url = `data:text/javascript;base64,${Buffer.from(js, "utf8").toString("base64")}`;
  cache.set(absPath, url);
  return url;
}

const scrollMod = await import(loadTs(resolve(root, "src/lib/primaryTabScroll.ts")));
const {
  NAV_RESET_EVENT,
  shouldResetScrollOnPrimaryTabChange,
  shouldResetScrollOnRouteChange,
} = scrollMod;

assert.equal(NAV_RESET_EVENT, "baseline:nav-reset", "NAV_RESET_EVENT must match expected name");

// Existing primary tab semantics preserved
assert.equal(shouldResetScrollOnPrimaryTabChange("/soul", "/profile", ""), true);
assert.equal(shouldResetScrollOnPrimaryTabChange("/profile", "/soul", "#people-form"), false);
assert.equal(shouldResetScrollOnPrimaryTabChange("/transits", "/transits", ""), false);
assert.equal(shouldResetScrollOnPrimaryTabChange("/settings", "/transits", ""), false);

// Route change semantics (covers /, /settings, /admin, /privacy + primary tabs)
for (const [to, from] of [
  ["/", "/soul"],
  ["/settings", "/transits"],
  ["/admin", "/profile"],
  ["/privacy", "/settings"],
  ["/soul", "/profile"],
  ["/profile", "/biohack"],
  ["/transits", "/"],
  ["/biohack", "/transits"],
]) {
  assert.equal(
    shouldResetScrollOnRouteChange(to, from, ""),
    true,
    `Expected route scroll reset ${from} -> ${to}`,
  );
  assert.equal(
    shouldResetScrollOnRouteChange(to, from, "#"),
    true,
    `Expected route scroll reset with empty hash ${from} -> ${to}#`,
  );
  assert.equal(
    shouldResetScrollOnRouteChange(to, from, "#deep-link"),
    false,
    `Must preserve hash deep link ${from} -> ${to}#deep-link`,
  );
}
assert.equal(shouldResetScrollOnRouteChange("/soul", null, ""), false, "Initial mount returns false");
assert.equal(shouldResetScrollOnRouteChange("/soul", "/soul", ""), false, "Same route returns false");

// 2. Shared shell & header wiring
const appShell = read("src/components/AppShell.tsx");
assert.ok(appShell.includes("shouldResetScrollOnRouteChange"), "AppShell must use shouldResetScrollOnRouteChange");
assert.ok(appShell.includes("shouldResetScrollOnPrimaryTabChange"), "AppShell must keep shouldResetScrollOnPrimaryTabChange");

const header = read("src/components/Header.tsx");
assert.ok(header.includes("dispatchNavReset"), "Header must call dispatchNavReset");
assert.ok(header.includes("resetWindowScrollToTop"), "Header must call resetWindowScrollToTop");
assert.ok(header.includes("scroll={false}"), "Header must keep scroll={false} on primary nav Links");

const homePage = read("src/app/page.tsx");
assert.ok(homePage.includes("NAV_RESET_EVENT"), "Home page must listen to NAV_RESET_EVENT");
assert.ok(homePage.includes("setMapOpen(false)"), "Home page must reset mapOpen on nav reset");

// 3. Soul: Essentials always default open + fresh reset + scroll
const soulPage = read("src/app/soul/page.tsx");
assert.ok(
  soulPage.includes('useState<SoulSectionId>("essentials")'),
  "Soul must default activeSection to essentials",
);
assert.ok(
  !soulPage.includes('selectedFriend?.role === "partner" ? "love" : "playbook"'),
  "Soul person-change effect must NOT override Essentials with love/playbook",
);
assert.match(
  soulPage,
  /setActiveSection\("essentials"\);\s*\}, \[friendId\]\);/,
  "Soul [friendId] effect must always set essentials and depend only on [friendId]",
);
assert.ok(soulPage.includes("handleChangeViewMode"), "Soul must route view-mode changes through handleChangeViewMode");
assert.ok(soulPage.includes("NAV_RESET_EVENT"), "Soul must listen to NAV_RESET_EVENT");
assert.ok(soulPage.includes("scheduleTabAreaScrollToTop"), "Soul handleSelectSection must call scheduleTabAreaScrollToTop");
assert.ok(soulPage.includes("key={`${currentSection}-${tabResetSeq}`}"), "Soul active section wrapper must key on tabResetSeq");
assert.ok(soulPage.includes("key={`hero-${friendId ?? \"none\"}-${chromeResetSeq}`}"), "SoulHeroCard must key on chromeResetSeq");
assert.ok(soulPage.includes("key={`spectrums-${friendId ?? \"none\"}-${chromeResetSeq}`}"), "SoulSpectrumsPanel must key on chromeResetSeq");
const selectSectionBlock = soulPage.slice(
  soulPage.indexOf("const handleSelectSection ="),
  soulPage.indexOf("const handleJumpToCompass ="),
);
for (const call of [
  "setOpenPlaybookCard(null)",
  "setLoveFocusElementId(null)",
  "setChannelJump(null)",
  "setHighlightedCenter(null)",
  "setChromeResetSeq",
  "setTabResetSeq",
  "scheduleTabAreaScrollToTop",
]) {
  assert.ok(selectSectionBlock.includes(call), `handleSelectSection must include ${call}`);
}

// 4. Chart: Essentials default on person switch + fresh reset + scroll
const chartTabs = read("src/components/ChartProposalTabs.tsx");
assert.ok(chartTabs.includes("scheduleTabAreaScrollToTop"), "ChartProposalTabs must call scheduleTabAreaScrollToTop");
assert.ok(chartTabs.includes("tabResetSeq"), "ChartProposalTabs must accept tabResetSeq");
const resetIdx = chartTabs.indexOf("if (seenTab !== tab || seenResetSeq !== tabResetSeq)");
const defTokenIdx = chartTabs.indexOf("if (seenDefExpandToken !== defEssayExpandToken)");
assert.ok(resetIdx > 0 && defTokenIdx > resetIdx, "Tab reset must run BEFORE explicit expand tokens");
const resetBlock = chartTabs.slice(resetIdx, defTokenIdx);
for (const setter of [
  "setAntennaOpen(false)",
  "setDeeperOpen(false)",
  "setExpandedEssays({})",
  "setPlanetsOpen(false)",
  "setShowAllPlanets(false)",
]) {
  assert.ok(resetBlock.includes(setter), `Chart tab reset must call ${setter}`);
}

const profilePage = read("src/app/profile/page.tsx");
assert.ok(profilePage.includes("setP1Tab(\"essentials\");"), "seenNavKey must reset p1Tab to essentials");
assert.ok(!profilePage.includes('setP1Tab((prev) => (prev === "mind_style" ? "essentials" : prev))'), "Legacy mind_style-only tab reset must be removed");
assert.ok(profilePage.includes("NAV_RESET_EVENT"), "profile/page.tsx must listen to NAV_RESET_EVENT");
assert.ok(profilePage.includes("onTabChange={handleUserTabChange}"), "profile/page.tsx must pass handleUserTabChange");
assert.ok(profilePage.includes("tabResetSeq={chartTabResetSeq}"), "profile/page.tsx must pass chartTabResetSeq");
const selectPersonBlock = profilePage.slice(
  profilePage.indexOf("const selectPerson = "),
  profilePage.indexOf("const executeDeletePerson = "),
);
assert.ok(selectPersonBlock.includes("resetWindowScrollToTop()"), "selectPerson must call resetWindowScrollToTop()");

// 5. Today: fresh reset + scroll
const transitsPage = read("src/app/transits/page.tsx");
assert.ok(transitsPage.includes("NAV_RESET_EVENT"), "transits/page.tsx must listen to NAV_RESET_EVENT");
assert.ok(transitsPage.includes("scheduleTabAreaScrollToTop"), "transits/page.tsx must call scheduleTabAreaScrollToTop");
assert.ok(transitsPage.includes("resetSeq={todayResetSeq}"), "transits/page.tsx must pass resetSeq to TodayIndication");
assert.ok(transitsPage.includes("key={`ahead-${todayResetSeq}`}"), "Ahead TodaySkyAhead must key on todayResetSeq");
const todayTabBlock = transitsPage.slice(
  transitsPage.indexOf("const handleSelectTab ="),
  transitsPage.indexOf("const jumpToTodaySection ="),
);
for (const call of ["setPlanetsOpen(false)", "setSpotlightBridgeId(null)", "setTodayResetSeq", "scheduleTabAreaScrollToTop"]) {
  assert.ok(todayTabBlock.includes(call), `Today handleSelectTab must include ${call}`);
}

const todayInd = read("src/components/TodayIndication.tsx");
assert.ok(todayInd.includes("resetSeq = 0"), "TodayIndication must accept resetSeq");
for (const setter of ["setWhyFlipped(false)", "setFactFlipped(false)", "setBackChartTerms(false)", "setNoteFieldOpen(false)"]) {
  assert.ok(todayInd.includes(setter), `TodayIndication reset must call ${setter}`);
}

// 6. Protocols: fresh reset + scroll
const biohackPage = read("src/app/biohack/page.tsx");
assert.ok(biohackPage.includes("NAV_RESET_EVENT"), "biohack/page.tsx must listen to NAV_RESET_EVENT");
const protoTabBlock = biohackPage.slice(
  biohackPage.indexOf("const handleSelectTab ="),
  biohackPage.indexOf("const handleJumpToCenter ="),
);
for (const call of [
  "setDesignFlipped(false)",
  "setDesignSelected(null)",
  'setCupView(inventory.length > 0 ? "schedule" : "manage")',
  "setFocusInvId(null)",
  "setHighlightTodayKitPick(false)",
  "setTabResetSeq",
  "resetWindowScrollToTop()",
]) {
  assert.ok(protoTabBlock.includes(call), `Protocols handleSelectTab must include ${call}`);
}
assert.ok(biohackPage.includes("key={`rhythm-${tabResetSeq}`}"), "ProtocolsRhythmTab must key on tabResetSeq");
assert.ok(biohackPage.includes("key={`design-${tabResetSeq}`}"), "ProtocolsDesignTab must key on tabResetSeq");
assert.ok(biohackPage.includes("key={`cupboard-${tabResetSeq}`}"), "ProtocolsCupboardTab must key on tabResetSeq");

// 7. Hygiene across clean touched files (profile/transits/biohack have unrelated pre-existing comment dashes)
const cleanDashFiles = [
  "src/lib/primaryTabScroll.ts",
  "src/components/AppShell.tsx",
  "src/components/Header.tsx",
  "src/app/page.tsx",
  "src/app/soul/page.tsx",
  "src/components/ChartProposalTabs.tsx",
  "src/components/TodayIndication.tsx",
];
for (const rel of cleanDashFiles) {
  const src = read(rel);
  assert.ok(!/[—–]/.test(src), `Em/en dash forbidden in ${rel}`);
}

console.log("PASS: assert-nav-reset-and-scroll.mjs (Soul Essentials default, app-wide fresh reset, scroll-to-top)");
