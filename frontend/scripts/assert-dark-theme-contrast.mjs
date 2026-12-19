/**
 * Dark theme contrast and Today check done state.
 * Run: npx tsx scripts/assert-dark-theme-contrast.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const css = read("src/app/globals.css");
const todayInd = read("src/components/TodayIndication.tsx");
const typeBox = read("src/components/ChartTypeBox.tsx");
const chapterCard = read("src/components/soul/SoulChapterCard.tsx");
const moveCard = read("src/components/protocols/TodaysMoveCard.tsx");
const theme = read("src/lib/theme.ts");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const pkg = read("package.json");

assert.ok(
  pkg.includes('"assert:dark-theme-contrast": "npx tsx scripts/assert-dark-theme-contrast.mjs"'),
  "package.json wires assert:dark-theme-contrast",
);

function hexToRgb(hex) {
  const h = hex.replace("#", "").trim();
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function ch(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function mix(a, b, aPct) {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const t = aPct / 100;
  const toHex = (n) => Math.round(n).toString(16).padStart(2, "0");
  return `#${toHex(ar * t + br * (1 - t))}${toHex(ag * t + bg * (1 - t))}${toHex(ab * t + bb * (1 - t))}`;
}
function grabTokens(marker) {
  const i = css.indexOf(marker);
  assert.ok(i >= 0, `missing ${marker}`);
  const block = css.slice(i, css.indexOf("}", i));
  const get = (name) => {
    const m = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
    assert.ok(m, `missing --${name} in ${marker}`);
    return m[1].toLowerCase();
  };
  return {
    canvas: get("canvas"),
    elevated: get("elevated"),
    sunken: get("sunken"),
    border: get("border"),
    fg: get("fg"),
    secondary: get("fg-secondary"),
    muted: get("fg-muted"),
    growth: get("growth"),
    growthText: get("growth-text"),
    growthSoft: get("growth-soft"),
    energy: get("energy"),
    energySoft: get("energy-soft"),
  };
}

const light = grabTokens(":root {");
const dark = grabTokens("html.dark,");

assert.equal(light.secondary, "#5e645c", "light secondary stays");
assert.equal(light.muted, "#82877e", "light muted stays");
assert.equal(light.growth, "#4a6b53", "light growth fill stays");
assert.equal(light.growthText, "#4a6b53", "light growth text stays the fill sage");
assert.equal(light.growthSoft, "#dce5de", "light achieved wash stays");
assert.equal(light.energySoft, "#f2ece3", "light energy-soft stays cream");

assert.equal(dark.secondary, "#a3a99f", "dark secondary token");
assert.equal(dark.muted, "#959a91", "dark muted token");
assert.equal(dark.growth, "#4a6b53", "dark growth stays the fill sage");
assert.equal(dark.growthText, "#8fb398", "dark growth text is the lighter sage");
assert.equal(dark.energySoft, "#2c241c", "dark energy-soft stays");

assert.ok(ratio(dark.secondary, dark.elevated) >= 4.5, "dark secondary on cards AA");
assert.ok(ratio(dark.secondary, dark.canvas) >= 4.5, "dark secondary on canvas AA");
assert.ok(ratio(dark.muted, dark.elevated) >= 4.5, "dark muted on cards AA");
assert.ok(ratio(dark.muted, dark.sunken) >= 4.5, "dark muted placeholders on sunken AA");
assert.ok(ratio(dark.muted, dark.canvas) >= 4.5, "dark muted on canvas AA");
assert.ok(ratio(dark.growthText, dark.elevated) >= 4.5, "dark growth text on cards AA");
assert.ok(ratio(dark.growthText, dark.canvas) >= 4.5, "dark growth text on canvas AA");
assert.ok(ratio(dark.fg, "#333e36") >= 4.5, "main text on dark done wash AA");
assert.ok(ratio("#121513", "#7fa088") >= 4.5, "dark done check mark on sage fill AA");
assert.ok(ratio("#f7f6f2", "#4a6b53") >= 4.5, "light done check mark on sage fill AA");

assert.match(css, /html\.dark \.text-growth/);
assert.match(css, /color:\s*var\(--growth-text\)/);
assert.match(css, /html\.dark \.today-move-achieved/);
assert.match(css, /background-color:\s*#333e36/);
assert.match(css, /\.today-move-done-btn\[aria-pressed="true"\]/);
assert.match(css, /background-color:\s*#4a6b53/);
assert.match(css, /html\.dark \.today-move-done-btn\[aria-pressed="true"\]/);
assert.match(css, /background-color:\s*#7fa088/);
assert.match(css, /color:\s*#121513/);
assert.match(css, /:active:not\(:disabled\):not\(\[aria-pressed="true"\]\)/);
assert.match(css, /border-color:\s*#7a847c/);
assert.match(css, /\.type-meta\.soul-love-guidance-title/);

assert.match(todayInd, /data-testid="today-move-done"/);
assert.match(todayInd, /aria-pressed=\{moveDone\}/);
assert.match(todayInd, /today-move-done-btn/);
assert.doesNotMatch(todayInd, /\{\s*!moveDone \?\s*\(/);
assert.match(todayInd, /today-move-achieved/);
assert.match(todayInd, /today\.reflection\.prompt/);
assert.match(moveCard, /today-move-achieved/);

assert.match(typeBox, /var\(--energy-soft\)/);
assert.match(typeBox, /var\(--growth-soft\)/);
assert.doesNotMatch(typeBox, /#f2ece3|#dce5de|#efece4|#e8e4da/);
assert.match(typeBox, /font-medium text-growth/);

const typeBoxDarkCream = mix(dark.energySoft, dark.elevated, 35);
const typeBoxDarkSage = mix(dark.growthSoft, dark.elevated, 35);
assert.ok(ratio(dark.growthText, typeBoxDarkCream) >= 4.5, "dark Type name on cream Type mix AA");
assert.ok(ratio(dark.growthText, typeBoxDarkSage) >= 4.5, "dark Type name on sage Type mix AA");
assert.notEqual(typeBoxDarkCream, mix("#f2ece3", dark.elevated, 35), "dark Type box no longer mixes light cream");
assert.notEqual(typeBoxDarkSage, mix("#dce5de", dark.elevated, 35), "dark Type box no longer mixes light sage");

assert.match(chapterCard, /soul-love-guidance-title/);
const loveSurface = mix(dark.energySoft, dark.energy, 68);
assert.ok(ratio(dark.fg, loveSurface) >= 4.5, "Love guidance title on copper wash AA");
assert.ok(ratio("#c9cec5", "#5d4830") >= 4.5, "Love guidance title fallback on reviewed brown AA");

assert.match(theme, /if \(isLoginPathname\(pathname\)\) return "light"/);
assert.match(en, /'today\.reflection\.aligned': 'Landed well'/);
assert.match(en, /'today\.reflection\.stretched': 'Missed a bit'/);
assert.match(nl, /'today\.reflection\.aligned': 'Voelde goed'/);
assert.match(nl, /'today\.reflection\.stretched': 'Voelde niet goed'/);
assert.match(en, /"today\.iDidIt": "I did it"/);
assert.match(nl, /"today\.iDidIt": "Gedaan"/);

const added = read("scripts/assert-dark-theme-contrast.mjs");
assert.equal(added.includes("\u2014"), false, "new comments must not contain em dash");
assert.equal(added.includes("\u2013"), false, "new comments must not contain en dash");

console.log("PASS assert-dark-theme-contrast");
