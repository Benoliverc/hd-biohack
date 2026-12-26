/**
 * First-chart opening: The drawing.
 * Source wiring, 4000ms hold, no skip, reduced motion, status line, catalog, frozen hashes.
 * Run: npx tsx scripts/assert-first-chart-drawing-opening.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const profile = read("src/app/profile/page.tsx");
const drawing = read("src/components/FirstChartDrawing.tsx");
const css = read("src/components/FirstChartDrawing.css");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const form = read("src/components/FirstRunChartForm.tsx");
const pkg = JSON.parse(read("package.json"));

function valueFor(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const match = src.match(re);
  return match ? match[2] : null;
}

// --- 1. Mounted only from the first-run You-save path ---
assert.equal(
  profile.split("<FirstChartDrawing").length - 1,
  1,
  "FirstChartDrawing is mounted once",
);
assert.match(
  profile,
  /const \[firstChartDrawing, setFirstChartDrawing\] = useState\(false\)/,
  "ritual flag starts false and is not restored from storage",
);
assert.equal(
  [...profile.matchAll(/setFirstChartDrawing\(true\)/g)].length,
  1,
  "ritual starts once",
);

const firstRunStart = profile.indexOf("const submitFirstRun = async () => {");
const firstRunEnd = profile.indexOf("const patchFirstRunBirth");
assert.ok(firstRunStart >= 0 && firstRunEnd > firstRunStart, "submitFirstRun is present");
const firstRunFn = profile.slice(firstRunStart, firstRunEnd);
const startCall = firstRunFn.indexOf("setFirstChartDrawing(true)");
assert.ok(startCall >= 0, "ritual starts inside submitFirstRun");
assert.equal(
  profile.indexOf("setFirstChartDrawing(true)"),
  firstRunStart + startCall,
  "the only start call is the one inside submitFirstRun",
);

const guard = firstRunFn.indexOf(
  "if (!birthDate || (!timeUnknown && !birthTime) || lat == null || lon == null)",
);
const calc = firstRunFn.indexOf("api.calculateChart");
assert.ok(guard >= 0 && guard < startCall && startCall < calc, "ritual starts after the valid-save guard and before calculateChart");

const ordinaryStart = profile.indexOf("const submit = async (");
assert.ok(ordinaryStart >= 0 && ordinaryStart < firstRunStart, "ordinary save path is present");
const ordinary = profile.slice(ordinaryStart, firstRunStart);
assert.doesNotMatch(
  ordinary,
  /setFirstChartDrawing\(true\)|<FirstChartDrawing/,
  "add-person / preview / update path must not start the ritual",
);

const waitStart = profile.indexOf("if (showFirstRunWait)");
const accountStart = profile.indexOf("if (showFirstRunAccountError)");
const drawingGate = profile.indexOf("if (firstChartDrawing)");
const firstRunView = profile.indexOf("if (isFirstRun)");
assert.ok(
  waitStart >= 0 && accountStart > waitStart && drawingGate > accountStart && firstRunView > drawingGate,
  "first-run wait, account error, ritual, then the form",
);
assert.doesNotMatch(
  profile.slice(waitStart, drawingGate),
  /FirstChartDrawing|setFirstChartDrawing\(true\)/,
  "pre-form wait and account-error state do not mount the ritual",
);
const mountAt = profile.indexOf("<FirstChartDrawing");
assert.ok(
  mountAt > drawingGate && mountAt < firstRunView,
  "ritual replaces the first-run form, not the wait and not the saved chart",
);
assert.match(
  profile.slice(drawingGate, firstRunView),
  /if \(firstChartDrawing\) \{[\s\S]*?<FirstChartDrawing/,
  "the single mount is gated by the session flag",
);
assert.doesNotMatch(
  profile,
  /if \(\s*(storeHasYou|hasSelfSaved)[^)]*\)[\s\S]{0,240}<FirstChartDrawing/,
  "an already-saved self chart does not mount the ritual on load",
);
assert.doesNotMatch(
  profile,
  /useEffect\(\(\) => \{[\s\S]{0,500}setFirstChartDrawing\(true\)/,
  "no load effect starts the ritual",
);
assert.doesNotMatch(
  firstRunFn + drawing,
  /localStorage|sessionStorage|document\.cookie/,
  "ritual persistence is session state only",
);

const revealAt = firstRunFn.indexOf("setFirstRunYouReveal(true)");
const catchAt = firstRunFn.indexOf("} catch {", revealAt);
assert.ok(revealAt > startCall && catchAt > revealAt, "success still sets the existing reveal");
assert.doesNotMatch(
  firstRunFn.slice(revealAt, catchAt),
  /setFirstChartDrawing\(false\)/,
  "a successful save does not dismiss the ritual before the hold",
);
assert.match(
  firstRunFn,
  /if \(!activeUser\?\.id\) \{[\s\S]*?setFirstChartDrawing\(false\)/,
  "missing account dismisses the ritual",
);
assert.match(
  firstRunFn,
  /if \(!res\.natal_chart_id\) \{[\s\S]*?setFirstChartDrawing\(false\)/,
  "save without a natal id dismisses the ritual",
);
assert.match(
  firstRunFn.slice(catchAt),
  /setFirstChartDrawing\(false\)[\s\S]*chart\.firstRun\.saveFailed/,
  "a failed calculate / save dismisses the ritual and keeps the existing error",
);
assert.match(profile, /onComplete=\{finishFirstChartDrawing\}/, "reveal is handed back through onComplete");
assert.match(
  profile,
  /drawingRevealFocusRef\.current = true;\s*setFirstChartDrawing\(false\)/,
  "ending the ritual returns to the chart only from the hold callback",
);
const landStart = profile.indexOf("drawingRevealFocusRef.current = false");
const landEnd = profile.indexOf("if (showFirstRunWait)");
assert.ok(landStart >= 0 && landEnd > landStart, "post-ritual landing effect exists");
const land = profile.slice(landStart, landEnd);
assert.match(land, /#bodygraph/, "post-ritual hash is #bodygraph");
assert.match(
  land,
  /history\.replaceState\(null, "", url\)/,
  "Body landing sets the hash the same way the section jump does",
);
assert.match(
  land,
  /scrollChartSectionIntoView\(\s*"bodygraph",\s*"auto"/,
  "post-ritual landing uses the section-scroll helper with auto, not a smooth sweep",
);
assert.match(land, /correctAfterSettle:\s*true/, "landing waits for the sticky stack the way a hash jump does");
assert.match(
  land,
  /getElementById\("bodygraph"\)\?\.focus\(\{ preventScroll: true \}\)/,
  "after the ritual, focus moves to the Body section without undoing the scroll",
);
assert.doesNotMatch(land, /first-run-natal-line/, "post-ritual focus does not target the natal line");
assert.match(
  profile,
  /id="bodygraph"[\s\S]{0,180}tabIndex=\{-1\}/,
  "Body section can take focus",
);
assert.doesNotMatch(
  firstRunFn.slice(catchAt),
  /scrollChartSectionIntoView|#bodygraph/,
  "a failed save does not jump to Body",
);
assert.match(
  profile,
  /data-testid="first-run-natal-line"[\s\S]{0,120}tabIndex=\{-1\}|tabIndex=\{-1\}[\s\S]{0,120}data-testid="first-run-natal-line"/,
  "natal line remains in the snapshot reveal",
);

// --- 2. 4000ms minimum hold; reveal only when the natal is also in hand ---
assert.match(drawing, /export const FIRST_CHART_DRAWING_HOLD_MS = 4000/);
assert.match(drawing, /export const FIRST_CHART_DRAWING_STROKE_MS = 3200/);
assert.match(
  drawing,
  /if \(!natalReady\) return;[\s\S]*Math\.max\(0, FIRST_CHART_DRAWING_HOLD_MS - elapsed\)[\s\S]*setTimeout/,
  "hold runs out the remainder of 4000ms, then waits on the last frame until natalReady",
);
assert.match(drawing, /definedCenters == null/, "no defined / open pattern before the natal is in hand");
assert.match(drawing, /CENTER_READING_ORDER\.map/, "centers follow reading order");
assert.match(
  read("src/lib/bodygraphGeometryV2.ts"),
  /"Head", "Ajna", "Throat", "G", "Heart", "Spleen", "Sacral", "Solar_Plexus", "Root"/,
  "reading order is the existing Head-to-Root order",
);

// --- 3. No skip / continue / close control ---
assert.doesNotMatch(drawing, /<button/);
assert.doesNotMatch(drawing + css, /\bSkip\b|\bContinue\b|first-chart-drawing-skip|aria-label="Close"/);

// --- 4. Reduced motion: completed figure, no stroke-dash animation, hold stays in JS ---
const reduceAt = css.indexOf("@media (prefers-reduced-motion: reduce)");
assert.ok(reduceAt >= 0, "reduced-motion block exists");
const reduceBlock = css.slice(reduceAt);
assert.match(reduceBlock, /\.first-chart-drawing-stroke \{[^}]*animation:\s*none/);
assert.match(reduceBlock, /stroke-dashoffset:\s*0/);
assert.match(reduceBlock, /\.first-chart-drawing-center \{[^}]*animation:\s*none/);
assert.doesNotMatch(reduceBlock, /stroke-dashoffset:\s*1|first-chart-ink/);
assert.doesNotMatch(drawing, /matchMedia\(\s*["']\(prefers-reduced-motion/);
assert.match(css, /animation:\s*first-chart-ink var\(--first-chart-stroke-ms, 3200ms\)/);
assert.match(css, /height:\s*1px/);

// --- 5. Status line and decorative figure ---
assert.match(drawing, /aria-hidden="true"/);
assert.match(drawing, /data-testid="first-chart-drawing-line"/);
assert.match(drawing, /t\("chart\.firstRun\.writing"\)/);
assert.match(drawing, /role="status"/);
assert.match(drawing, /aria-live="polite"/);
assert.match(drawing, /tabIndex=\{-1\}/);
assert.match(drawing, /className="type-body text-fg first-chart-drawing-line"/);
assert.doesNotMatch(drawing, /type-statement|type-display|type-title/);
assert.doesNotMatch(css, /text-transform:\s*uppercase/);
assert.doesNotMatch(drawing, /from ["']@\/components\/(ChartBodygraph|BodyGraph)["']|<ChartBodygraph|<BodyGraph/);
assert.match(drawing, /from ["']@\/lib\/bodygraphGeometryV2["']/);
assert.match(drawing, /SILHOUETTE_D/);
assert.match(drawing, /CENTER_SHAPES/);
assert.match(drawing, /FIGURE_VIEWBOX/);
assert.doesNotMatch(drawing + css, /lottie|framer-motion|confetti/i);

// --- 6. Locked catalog wording; absent from de/es/fr ---
assert.equal(valueFor(en, "chart.firstRun.writing"), "Your chart is being written.");
assert.equal(valueFor(nl, "chart.firstRun.writing"), "Je chart wordt geschreven.");
const nlLine = valueFor(nl, "chart.firstRun.writing");
assert.match(nlLine, /chart/);
assert.doesNotMatch(nlLine, /grafiek|kaart/i);
assert.doesNotMatch(nlLine, /(^|\s)(u|uw)(\s|$)/i);
for (const loc of ["de", "es", "fr"]) {
  assert.equal(valueFor(read(`src/lib/i18n/messages/${loc}.ts`), "chart.firstRun.writing"), null, `${loc} has no writing key`);
}
assert.match(form, /t\("chart\.firstRun\.saving"\)/, "chart.firstRun.saving stays in the first-run form");

// --- 7. The existing first-run reward is still on the page ---
assert.match(profile, /setFirstRunYouReveal\(true\)/);
assert.match(profile, /t\("chart\.firstRun\.natalLine"\)/);
assert.match(profile, /t\("chart\.firstRun\.seeTodaysMove"\)/);
assert.match(profile, /data-testid="first-run-see-todays-move"/);
execSync("node scripts/assert-first-run-chart-path.mjs", { cwd: root, stdio: "pipe" });

// --- 8. Frozen bytes on this live main (TodayIndication is the sky-follows-the-Move file) ---
// The typography and channel-bridge script pins moved with the public /delete-account allowlist.
const frozen = {
  "src/components/BodyGraph.tsx": "1757ed4ea021ab269686d057241403b59a5c6c3240b11536f729f3c083fe1184",
  "src/lib/bodygraphGeometry.ts": "cc8c5433776ee2e8758f95f868597a5821f8077eec8a92ec7bcb6cad15f1b743",
  "src/lib/bodygraphGeometryV2.ts": "2e21789f16656487f39876bddcf5ad6ca0fea372e1e9aa9e03f1a1f795725d02",
  "src/lib/bodygraphSilhouetteV2.ts": "e27e9339e69eff86caffa085f206323973dcdc18efc5f14c4a88ef8dd94106bf",
  // ChartBodygraph, chart-field-notes.css, and ShareBaselineButton pins moved for Chart UX Proposal 1 and compact top-bar Share button.
  "src/components/ChartBodygraph.tsx": "4778da7a2fb3e6144a64fd9bd248af3a8d851783043f466802d737b9fc4632e2",
  "src/app/profile/chart-field-notes.css": "6ed71f6bf5dabd73480458b8706e2863ec61b5dbae78738ad6acf82e9b86eb5b",
  // ChartDeepDive pin moved for the quarter essays.
  "src/components/ChartDeepDive.tsx": "5170e251aa0fd04679a82e36e26f8b170ba5979000bb1e20a4cd3c835195dc0a",
  "src/components/TodayIndication.tsx": "1cc5a208c38a8c2f29ae34c665528b3852ae939c1fabe5cfb62f97361d49f197",
  "src/components/share/ShareBaselineButton.tsx": "42276f226f5edbf86c36c4f722803586e5861c8d660592706f6d5793ac1134e3",
  "package-lock.json": "5213ab41dfe51e66aed18c2eeecbc3c9a245f259e21deae2086daa6e3cd8025b",
  "src/app/globals.css": "dc5144154859857e5d39d3e704a61d92e0227eabc4085f33f504a8acf2ba0230",
  "scripts/assert-scoped-display-serif.mjs": "927725f94538831ddd719b9855dec8a79b2d0d7ec1ba6f36b869b97b818f9676",
  "src/lib/i18n/messages/de.ts": "ccc13ba7e87381b66580ba20dd26a84ba7d255c2dbf6d6483fc7c2c3b192703b",
  "src/lib/i18n/messages/es.ts": "5aa67622e8577f4e1425ca6a3aa847a474864bbd98b3d500fee8e23b69b96160",
  "src/lib/i18n/messages/fr.ts": "ecd437456c90388fb61550c9c900d816012530b5fb664f8bd826ceed0a7f807d",
  "src/components/FirstRunChartForm.tsx": "4720036a24f55d725a37c21da7aa1b7a61ec66000fa040c0e00cd5394729156b",
  // Soul page pin moved for Soul UX Proposal 1 (sticky utility bar, compact ribbon, flat section tabs).
  "src/app/soul/page.tsx": "6be50e72f0033f2e52776c67169fc997119b6984ac5c521e1efaf2f95ee1f552",
  // Share assert pin moved: Today no longer mounts ShareBaselineButton. Chart mount stays.
  "scripts/assert-share-baseline.mjs": "e261e777d26a7dcfc251fd35c596fccb58d27701703a2de74779e8583d3c66c7",
  "scripts/assert-chart-channel-bridge-glow.mjs": "059d9e92d88f5d14254b847b7873d9bbb597d3c3de723c4c60b88b9abd749a44",
  "scripts/assert-partner-love-guidance-center-counts.mjs": "523cd1108a2951ea23b5735923e2ea38dedcbb6bcc1c8f497a653fd26781ad33",
};
for (const [rel, digest] of Object.entries(frozen)) {
  assert.equal(sha(read(rel)), digest, `${rel} frozen`);
}
assert.doesNotMatch(read("src/app/globals.css"), /first-chart-drawing/);
assert.doesNotMatch(read("src/app/profile/chart-field-notes.css"), /first-chart-drawing/);

// --- 9. Full screen and star-ink (addendum). Existing checks above stay. ---
assert.match(
  css,
  /html\[data-first-chart-drawing\]\s+\.app-header\s*\{[^}]*display:\s*none/,
  "ritual hides the app header, so wordmark, sign-out, and primary tabs are not presented",
);
assert.match(
  css,
  /html\[data-first-chart-drawing\]\s+main\s*\{[^}]*max-width:\s*none[^}]*padding:\s*0/,
  "ritual drops the padded max-w-6xl Chart column",
);
assert.match(css, /min-height:\s*100dvh/, "ritual root fills the viewport");
assert.match(css, /background:\s*var\(--canvas\)/, "ritual ground is the paper canvas");
assert.doesNotMatch(css, /width:\s*min\(100%,\s*22rem\)/, "the 22rem card frame is gone");
assert.doesNotMatch(css, /15\.5rem/, "the figure is no longer the small card size");
assert.match(drawing, /setAttribute\(\s*"data-first-chart-drawing"/, "ritual marks the document while mounted");
assert.match(drawing, /removeAttribute\(\s*"data-first-chart-drawing"/, "unmount restores chrome");
assert.match(drawing, /useLayoutEffect\(/, "chrome hides before paint");
assert.doesNotMatch(profile, /data-first-chart-drawing/, "the page does not hide chrome except by mounting the ritual");
assert.doesNotMatch(ordinary, /data-first-chart-drawing|first-chart-drawing-dot/, "add-person path does not hide chrome or draw ritual dots");

const header = read("src/components/Header.tsx");
for (const id of ["nav-wordmark", "nav-settings", "sign-out", "nav-today", "nav-protocols", "nav-chart", "nav-soul"]) {
  assert.match(header, new RegExp(`data-testid="${id}"|testId: "${id}"`), `${id} stays in Header for non-ritual states`);
}
assert.doesNotMatch(header, /data-first-chart-drawing/, "Header is not restyled for the ritual");
assert.doesNotMatch(read("src/components/AppShell.tsx"), /data-first-chart-drawing/, "login full-bleed and other Chart padding stay in AppShell");
assert.doesNotMatch(read("src/app/layout.tsx"), /data-first-chart-drawing/, "layout chrome is unchanged except while the ritual attribute is set");

assert.match(drawing, /data-testid="first-chart-drawing-dots"/);
assert.match(drawing, /className="first-chart-drawing-dot"/);
assert.match(drawing, /const STAR_INK/);
assert.doesNotMatch(drawing, /Math\.random/);
assert.doesNotMatch(drawing + css, /<canvas|particle|twinkle/i);
const dotCount = [...drawing.matchAll(/\bcx:\s*-?\d/g)].length;
assert.ok(dotCount >= 16 && dotCount <= 32, `modest dot count, got ${dotCount}`);
assert.match(css, /\.first-chart-drawing-dot \{[^}]*animation-fill-mode:\s*forwards/);
assert.match(css, /@keyframes first-chart-dot \{[^}]*opacity:\s*var\(--ink/);
assert.doesNotMatch(css, /infinite/);
assert.match(reduceBlock, /\.first-chart-drawing-dot \{[^}]*animation:\s*none/);
assert.match(reduceBlock, /\.first-chart-drawing-dot \{[^}]*opacity:\s*var\(--ink/);
assert.match(reduceBlock, /\.first-chart-drawing-dot \{[^}]*transform:\s*none/);

// --- scripts: 116 total, 108 assert keys, each once ---
const scriptKeys = Object.keys(pkg.scripts);
const assertKeys = scriptKeys.filter((key) => key.startsWith("assert:"));
assert.equal(scriptKeys.length, 116, "package.json scripts");
assert.equal(assertKeys.length, 108, "assert:* keys");
assert.equal(new Set(assertKeys).size, assertKeys.length, "each assert:* key once");
assert.equal(
  pkg.scripts["assert:first-chart-drawing-opening"],
  "npx tsx scripts/assert-first-chart-drawing-opening.mjs",
);
for (const key of [
  "assert:first-run-chart-path",
  "assert:login-marketing-first-pass",
  "assert:locales-en-nl-only",
  "assert:partner-love-guidance-center-counts",
  "assert:chart-channel-bridge-glow",
  "assert:share-baseline",
  "assert:other-person-chart-third-person",
  "assert:joining-gate-deep-dive",
  "assert:scoped-display-serif",
  "assert:today-move-vs-yesterday",
  "assert:today-protocols-ia",
  "assert:primary-nav-390-labels",
  "assert:remove-how-to-read-today",
]) {
  assert.equal(assertKeys.filter((item) => item === key).length, 1, key);
}

const allowlist = read("scripts/assert-login-marketing-first-pass.mjs");
assert.match(allowlist, /const EN_NL_ONLY_LOVE_GUIDANCE = \[/);
assert.match(allowlist, /const EN_NL_ONLY_FIRST_CHART_DRAWING = \[\s*"chart\.firstRun\.writing",\s*\]/);
assert.match(
  allowlist,
  /id === "nl" \? \[\] : \[[^\]]*\.\.\.EN_NL_ONLY_LOVE_GUIDANCE, \.\.\.EN_NL_ONLY_FIRST_CHART_DRAWING\]/,
);

console.log("PASS assert-first-chart-drawing-opening");
