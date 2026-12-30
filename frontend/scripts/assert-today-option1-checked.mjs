/**
 * Static and catalog checks for Today Move Option 1 (Sky Setup + Your Type)
 * and the Clear Checked State (without any daily-pull widgets).
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-today-option1-checked.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractKey(src, key) {
  const escaped = key.replace(/\./g, "\\.");
  const re = new RegExp(`"${escaped}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`);
  const m = re.exec(src);
  return m ? JSON.parse(`"${m[1]}"`) : null;
}

const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const todayInd = read("src/components/TodayIndication.tsx");
const todayCss = read("src/components/today-editorial.css");
const thisScript = read("scripts/assert-today-option1-checked.mjs");

// 1. i18n parity for today.move.logged (outside today.v2.* and today.lower.*)
const enLogged = extractKey(enSrc, "today.move.logged");
const nlLogged = extractKey(nlSrc, "today.move.logged");
assert.equal(enLogged, "Move logged", "EN today.move.logged matches approved label");
assert.equal(nlLogged, "Move gedaan", "NL today.move.logged matches approved label");
for (const [label, val] of [["EN", enLogged], ["NL", nlLogged]]) {
  assert.doesNotMatch(val, /DONE FOR TODAY|KLAAR VOOR VANDAAG/i, `${label} forbidden completion text`);
  assert.doesNotMatch(val, /\u2013|\u2014/, `${label} em/en dash forbidden`);
}
assert.doesNotMatch(nlLogged, /\b(u|uw)\b/i, "NL formal pronoun forbidden");

// 2. TodayIndication Option 1 structure: Display Serif Type Move above Sky Setup
assert.match(todayInd, /import\s*\{\s*moonMoveTypeLine\s*\}\s*from\s*"@\/lib\/todayMoonMoveTypeCopy";/);
assert.doesNotMatch(todayInd, /moonMoveTypeLabel/);
assert.match(todayInd, /humanGateCue\(moonGate, t\)/);
assert.match(todayInd, /moonMoveTypeLine\(moonGate, locale, natalType\)/);
assert.match(todayInd, /moonMoveCopy\(moonGate, locale\)/);
assert.match(todayInd, /const skySetupText = \(humanGateCue\(moonGate, t\) \|\| moonMove\?\.support \|\| ""\)\.trim\(\);/);
assert.match(todayInd, /const moveText = typeLine \|\| moonMove\?\.headline \|\| localizeMove\(indication, t\);/);

const skySetupIdx = todayInd.indexOf('data-testid="main-action-weather-meaning"');
const headlineIdx = todayInd.indexOf('data-testid="main-action-text"');
const backIdx = todayInd.indexOf('data-testid="main-action-why-details"');
assert.ok(headlineIdx > 0, "main-action-text preserved on front face");
assert.ok(skySetupIdx > headlineIdx, "Sky Setup renders below main-action-text");
assert.ok(backIdx > skySetupIdx, "Sky Setup stays on the front face");
assert.match(todayInd, /className="today-sky-setup-row"/);
assert.match(todayInd, /className="today-sky-setup-dot is-warm"/);
assert.match(todayInd, /data-move-personalized=\{typeLine \? "true" : "false"\}/);
assert.match(todayInd, /className="display-serif text-\[26px\] sm:text-\[28px\] leading-\[1\.16\] text-fg"/);
assert.doesNotMatch(todayInd, /today-move-type-block|today-move-nudge|today-nudge-dot/);

// 3. Clear Checked State markup with fixed-height kicker slot and positive ternary
assert.match(todayInd, /className="today-move-kicker-slot"/);
assert.match(todayInd, /\{moveDone \? \(\s*<span className="today-move-logged-pill" data-testid="today-move-logged-pill">/);
assert.doesNotMatch(todayInd, /\{\s*!moveDone \?\s*\(/);
assert.match(todayInd, /t\("today\.move\.logged"\)/);
assert.match(todayInd, /className="today-footer-caption text-xs font-medium text-fg-muted"/);
assert.doesNotMatch(todayInd, /DONE FOR TODAY|KLAAR VOOR VANDAAG/);

// Explicitly ensure no daily-pull widgets crept in
assert.doesNotMatch(todayInd, /weekly-stone|pattern-unlock|tried-it|triedIt/i);
assert.doesNotMatch(todayCss, /weekly-stone|pattern-unlock|tried-it|triedIt/i);

// 4. CSS tokens, binary hollow-to-solid 54px circle, lifted washes, dark ripple, warm dot lock
assert.match(todayCss, /\.today-flip-face\.is-front\.today-move-achieved\s*\{[\s\S]*#d6e4d9[\s\S]*box-shadow:/);
assert.match(todayCss, /html\.dark \.today-flip-face\.is-front\.today-move-achieved[\s\S]*#283c2f[\s\S]*#233329/);
assert.match(todayCss, /\.today-move-kicker-slot\s*\{[\s\S]*min-height:\s*24px;/);
assert.match(todayCss, /\.today-move-logged-pill\s*\{[\s\S]*height:\s*24px;[\s\S]*background:\s*#4a6b53;/);
assert.match(todayCss, /html\.dark \.today-move-logged-pill[\s\S]*background:\s*#7fa088;[\s\S]*color:\s*#121513;/);

// Legacy assertion selector on lines 86-93 preserved
assert.match(todayCss, /html\.dark \.today-move-done-btn\.today-done-pill\[aria-pressed="true"\][\s\S]*background-color:\s*var\(--growth\);/);

// Higher-specificity hollow-to-solid 54px circle with outer halo
assert.match(todayCss, /\.today-move-done-btn\.today-hero-check-btn\.today-done-pill:not\(\[aria-pressed="true"\]\)[\s\S]*#9fa7a0[\s\S]*background-color:\s*var\(--canvas\);/);
assert.match(todayCss, /\.today-move-done-btn\.today-hero-check-btn\.today-done-pill\[aria-pressed="true"\][\s\S]*#4a6b53[\s\S]*0 0 0 4px rgba\(74, 107, 83, 0\.18\)/);
assert.match(todayCss, /html\.dark \.today-move-done-btn\.today-hero-check-btn\.today-done-pill\[aria-pressed="true"\][\s\S]*#7fa088[\s\S]*#121513[\s\S]*0 0 0 4px rgba\(143, 179, 152, 0\.22\)/);
assert.match(todayCss, /html\.dark \.today-move-done-btn\.today-hero-check-btn\[data-just-checked="true"\]::after[\s\S]*border-color:\s*#8fb398;/);

// Warm dot remains --energy in dark and checked states
assert.match(todayCss, /\.today-sky-setup-dot\.is-warm,[\s\S]*html\.dark \.today-move-achieved \.today-sky-setup-dot\.is-warm[\s\S]*background:\s*var\(--energy\);/);

// Scoped amber flip pill for Daily HD Note (does not clobber Move card sage pill)
assert.match(todayCss, /\.today-note-flip-stage \.today-flip-pill-btn\s*\{/);
assert.match(todayCss, /\.today-note-flip-stage \.today-flip-pill-btn:hover\s*\{/);
assert.equal((todayCss.match(/^\.today-flip-pill-btn\s*\{/gm) || []).length, 1, "only one unscoped .today-flip-pill-btn block");

// Reduced motion guards
assert.match(todayCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\.today-flip-face,[\s\S]*\.today-sky-setup-text,[\s\S]*animation:\s*none;/);

// Hygiene: zero border-left, zero invalid slash opacity, zero sub-12px font, zero em/en dash
const BAD_OPACITY = /\b(?:bg|border|ring)-(?:elevated|canvas|sunken|border|growth|energy|danger)\/\d+/;
const SUB_12 = /font-size:\s*1[01](?:\.\d+)?px\b|\btext-\[1[01]px\]/;
for (const [name, src] of [
  ["TodayIndication.tsx", todayInd],
  ["today-editorial.css", todayCss],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left forbidden in ${name}`);
  assert.doesNotMatch(src, BAD_OPACITY, `invalid CSS-var slash opacity in ${name}`);
  assert.doesNotMatch(src, SUB_12, `sub-12px font forbidden in ${name}`);
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /\u2013|\u2014/, `em/en dash forbidden in ${name}`);
}
assert.doesNotMatch(thisScript, /\u2013|\u2014/, "em/en dash forbidden in assert-today-option1-checked.mjs");

// 5. Balanced Front stage, tightened Back face, and one-time first-move cue
const enFirstCue = extractKey(enSrc, "today.move.firstCue");
const nlFirstCue = extractKey(nlSrc, "today.move.firstCue");
assert.equal(enFirstCue, "Tap the circle once you try this today.");
assert.equal(nlFirstCue, "Tik op het rondje zodra je dit vandaag probeert.");
for (const [label, val] of [["EN", enFirstCue], ["NL", nlFirstCue]]) {
  assert.doesNotMatch(val, /\u2013|\u2014/, `${label} firstCue em/en dash forbidden`);
  assert.doesNotMatch(val, /\b(free|gratis|kosteloos)\b/i, `${label} firstCue must not promise free`);
}
assert.doesNotMatch(nlFirstCue, /\b(u|uw|uzelf)\b/i, "NL firstCue uses informal je");

assert.match(todayInd, /className="today-move-stage"/);
assert.match(
  todayInd,
  /const showFirstMoveCue =\s*!moveDone && moveHistoryLoaded && !hasPriorMoveLogged && !recallCopy;/,
);
assert.match(todayInd, /data-testid="today-first-move-cue"/);
assert.match(todayInd, /t\("today\.move\.firstCue"\)/);
assert.match(todayInd, /className="today-why-lead text-\[13px\] leading-\[1\.45\] text-fg-secondary"/);
assert.match(todayInd, /className="today-bridge-summary text-\[12px\] leading-\[1\.4\] text-fg-secondary"/);

assert.match(todayCss, /\.today-move-stage\s*\{[\s\S]*justify-content:\s*center;/);
assert.match(todayCss, /\.today-flip-face\.is-back \.today-move-body\s*\{/);
assert.match(todayCss, /\.today-why-lead\s*\{[\s\S]*-webkit-line-clamp:\s*3;/);
assert.match(todayCss, /\.today-bridge-summary\s*\{[\s\S]*-webkit-line-clamp:\s*2;/);
assert.match(todayCss, /\.today-first-move-cue\s*\{/);

console.log("PASS assert-today-option1-checked");
