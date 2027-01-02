/**
 * Source-level and unit checks for Atelier Print A1 Share Chart image
 * and the 3-paper SharePreviewSheet (Linen, Forest, Basalt).
 * Run: node frontend/scripts/assert-share-atelier-a1.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

async function loadTsModule(rel, replacements = []) {
  let src = read(rel);
  for (const [from, to] of replacements) {
    src = src.replaceAll(from, to);
  }
  const js = stripTypeScriptTypes(src, { mode: "transform" });
  const encoded = Buffer.from(js, "utf8").toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

const paletteSrc = read("src/lib/share/palette.ts");
const copySrc = read("src/lib/share/shareNatalCopy.ts");
const bodySrc = read("src/components/share/ShareBodygraphV2.tsx");
const cardSrc = read("src/components/share/ShareBaselineCard.tsx");
const rasterSrc = read("src/lib/share/rasterizeCard.ts");
const captureSrc = read("src/lib/share/captureShareCard.ts");
const sheetSrc = read("src/components/share/SharePreviewSheet.tsx");
const btnSrc = read("src/components/share/ShareBaselineButton.tsx");
const profileSrc = read("src/app/profile/page.tsx");
const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");

// 1. No em/en dashes or forbidden free/gratis copy across new/edited share files.
for (const [name, src] of [
  ["palette.ts", paletteSrc],
  ["shareNatalCopy.ts", copySrc],
  ["ShareBodygraphV2.tsx", bodySrc],
  ["ShareBaselineCard.tsx", cardSrc],
  ["rasterizeCard.ts", rasterSrc],
  ["captureShareCard.ts", captureSrc],
  ["SharePreviewSheet.tsx", sheetSrc],
  ["ShareBaselineButton.tsx", btnSrc],
]) {
  assert.ok(!/[\u2013\u2014]/.test(src), `${name} must not contain en/em dashes`);
}
for (const [name, src] of [
  ["shareNatalCopy.ts", copySrc],
  ["ShareBaselineCard.tsx", cardSrc],
  ["SharePreviewSheet.tsx", sheetSrc],
]) {
  assert.ok(!/\b(free|gratis|kosteloos)\b/i.test(src), `${name} must not say free/gratis`);
}

// 2. palette.ts exposes 3 collector papers with exact tokens and preserves existing helpers.
for (const token of [
  'export type SharePaper = "linen" | "forest" | "basalt";',
  "export const SHARE_PAPERS",
  "export const SHARE_PAPER_TOKENS",
  '"#F6F3EC"',
  '"#1B2E22"',
  '"#141715"',
  "export const SHARE_SIZES",
  "export function shareLayoutPad",
  "export function shareGraphHeightFrac",
  "export const SHARE_GRAPH_ASPECT",
]) {
  assert.ok(paletteSrc.includes(token), `palette.ts missing ${token}`);
}

// 3. ShareBodygraphV2.tsx supports all 3 papers, preserves v2 figure marker, and keeps aspect ratio.
for (const token of [
  "paper?: SharePaper",
  "PAPER_V2",
  "linen:",
  "forest:",
  "basalt:",
  'data-share-figure="v2"',
  "data-share-paper={paper}",
  'preserveAspectRatio="xMidYMid meet"',
  "V2.pGateText",
  "V2.halo",
]) {
  assert.ok(bodySrc.includes(token), `ShareBodygraphV2.tsx missing ${token}`);
}

// 4. Live unit tests on shareNatalCopy.ts across all 5 HD Types in EN and NL.
const hdCoreSrc = stripTypeScriptTypes(
  read("src/lib/hdCore.ts").replaceAll('from "./i18n/types"', 'from "./types"'),
  { mode: "transform" },
);
const hdCoreUrl = `data:text/javascript;base64,${Buffer.from(
  hdCoreSrc.replace(/^import .*$/gm, ""),
  "utf8",
).toString("base64")}`;
const tryCopyJs = stripTypeScriptTypes(read("src/lib/tryChartCopy.ts"), {
  mode: "transform",
});
const tryCopyUrl = `data:text/javascript;base64,${Buffer.from(tryCopyJs, "utf8").toString("base64")}`;
const { buildNatalShareCopy, resolveShareLocale } = await loadTsModule(
  "src/lib/share/shareNatalCopy.ts",
  [
    ['from "@/lib/hdCore"', `from "${hdCoreUrl}"`],
    ['from "@/lib/tryChartCopy"', `from "${tryCopyUrl}"`],
  ],
);

assert.equal(resolveShareLocale("nl"), "nl");
assert.equal(resolveShareLocale("en"), "en");
assert.equal(resolveShareLocale(null), "en");

const projEn = buildNatalShareCopy({
  typeLabel: "Projector",
  profileLabel: "6/2",
  strategyLabel: "Wait for the invitation",
  authorityLabel: "Splenic Authority",
  locale: "en",
});
assert.equal(projEn.isLongType, false);
assert.equal(projEn.subtitle, "The Focused Guide · Role Model · Hermit");
assert.equal(projEn.strategyDisplay, "Wait for invitation");
assert.equal(projEn.authorityDisplay, "Splenic");
assert.equal(projEn.signatureDisplay, "Success");
assert.equal(projEn.domain, "hdbaseline.com");

const projNl = buildNatalShareCopy({
  typeLabel: "Projector",
  profileLabel: "6/2",
  strategyLabel: "Wait for the invitation",
  authorityLabel: "Splenic Authority",
  locale: "nl",
});
assert.equal(projNl.subtitle, "De gerichte gids · Rolmodel · Kluizenaar");
assert.equal(projNl.strategyDisplay, "Wachten op uitnodiging");
assert.equal(projNl.authorityDisplay, "Milt");
assert.equal(projNl.signatureDisplay, "Succes");
assert.equal(projNl.natalPlateLabel, "GEBOORTECHART");

const mgNl = buildNatalShareCopy({
  typeLabel: "Manifesting Generator",
  profileLabel: "3/5",
  strategyLabel: "Wait to respond",
  authorityLabel: "Emotional (Solar Plexus)",
  locale: "nl",
});
assert.equal(mgNl.isLongType, true);
assert.equal(mgNl.strategyDisplay, "Reageren + informeren");
assert.equal(mgNl.authorityDisplay, "Emotioneel");
assert.equal(mgNl.signatureDisplay, "Voldoening");

for (const typeLabel of [
  "Projector",
  "Generator",
  "Manifesting Generator",
  "Manifestor",
  "Reflector",
]) {
  for (const locale of ["en", "nl"]) {
    const out = buildNatalShareCopy({
      typeLabel,
      profileLabel: "2/4",
      authorityLabel: "Sacral Authority",
      locale,
    });
    assert.ok(out.subtitle.length > 5, `${typeLabel} ${locale} subtitle populated`);
    assert.ok(out.strategyDisplay.length > 3, `${typeLabel} ${locale} strategy populated`);
    assert.ok(out.signatureDisplay.length > 3, `${typeLabel} ${locale} signature populated`);
    assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(out)), `${typeLabel} ${locale} no dash`);
    assert.ok(!/\b(free|gratis|kosteloos)\b/i.test(JSON.stringify(out)), `${typeLabel} ${locale} no free`);
  }
}

// 5. ShareBaselineCard.tsx Atelier Print A1 contract.
for (const token of [
  "function NatalAtelierCard",
  "function CompassHalo",
  "function BrandMark",
  "var(--font-display",
  "buildNatalShareCopy",
  "SHARE_PAPER_TOKENS",
  "insetTop = isFeed ? 42 : 186",
  "insetBottom = isFeed ? 42 : 384",
  "data-share-paper={paper}",
  "useI18n()",
]) {
  assert.ok(cardSrc.includes(token), `ShareBaselineCard.tsx missing ${token}`);
}
assert.ok(!/marginTop:\s*["']auto["']/.test(cardSrc), "ShareBaselineCard must not use marginTop: auto");
assert.ok(!/Profile\s+\{/.test(cardSrc), "ShareBaselineCard must not hardcode English Profile label");
assert.ok(!/birth_date|birth_time|birth_city|email/i.test(cardSrc), "ShareBaselineCard must not reference birth details or email");

// 6. rasterizeCard.ts propagates --font-display and uses dynamic backgroundColor.
assert.ok(rasterSrc.includes(".display-serif-scope"), "rasterizeCard must copy --font-display from .display-serif-scope");
assert.ok(rasterSrc.includes("const bg = el.style.backgroundColor"), "rasterizeCard must derive backgroundColor from card");
assert.ok(!rasterSrc.includes('"#F7F6F2"'), "rasterizeCard must not hardcode #F7F6F2");

// 7. captureShareCard.ts includes non-linen paper in filename.
assert.ok(captureSrc.includes("props.paper && props.paper !== \"linen\""), "captureShareCard includes paper edition in filename");

// 8. SharePreviewSheet.tsx and ShareBaselineButton.tsx invariants.
const badCssOp = /\b(?:bg|border|text|ring|divide|from|via|to)-(?:elevated|canvas|sunken|border|fg|fg-secondary|fg-muted|fg-inverse|growth|growth-soft|growth-deep|growth-ink|growth-text|accent|danger|danger-soft|warn|warn-soft)\/\d+/;
for (const [name, src] of [
  ["SharePreviewSheet.tsx", sheetSrc],
  ["ShareBaselineButton.tsx", btnSrc],
]) {
  assert.ok(!/next\/font\/local/.test(src), `${name} must not import next/font/local`);
  assert.ok(!badCssOp.test(src), `${name} must not use CSS-var opacity modifiers`);
}
for (const id of [
  'data-testid="share-preview-sheet"',
  "data-testid={`share-paper-${p}`}",
  "data-testid={`share-aspect-${a}`}",
  'data-testid="share-toggle-name"',
  'data-testid="share-sheet-confirm"',
  ".display-serif-scope",
]) {
  assert.ok(sheetSrc.includes(id), `SharePreviewSheet.tsx missing ${id}`);
}
assert.ok(btnSrc.includes("<SharePreviewSheet"), "ShareBaselineButton must mount SharePreviewSheet for natal");
assert.ok(btnSrc.includes("authorityLabel"), "ShareBaselineButton must accept authorityLabel");
assert.ok(btnSrc.includes("share.baselineToday"), "ShareBaselineButton keeps Today share kicker");
assert.ok(profileSrc.includes("authorityLabel={authorityStr}"), "profile/page.tsx must pass authorityLabel");

// 9. Exact EN/NL i18n parity for the 12 new share.* keys.
const newShareKeys = [
  "share.sheetTitle",
  "share.sheetSubtitle",
  "share.paperLabel",
  "share.paper.linen",
  "share.paper.forest",
  "share.paper.basalt",
  "share.formatLabel",
  "share.showFirstName",
  "share.shareImage",
  "share.savedImage",
  "share.privacyNote",
  "share.close",
];
for (const key of newShareKeys) {
  const esc = key.replace(/\./g, "\\.");
  const re = new RegExp(`"${esc}"\\s*:\\s*"([^"]+)"`);
  const enMatch = enSrc.match(re);
  const nlMatch = nlSrc.match(re);
  assert.ok(enMatch, `en.ts missing ${key}`);
  assert.ok(nlMatch, `nl.ts missing ${key}`);
  assert.ok(!/[\u2013\u2014]/.test(enMatch[1]), `en.ts ${key} has en/em dash`);
  assert.ok(!/[\u2013\u2014]/.test(nlMatch[1]), `nl.ts ${key} has en/em dash`);
  assert.ok(!/\b(free|gratis|kosteloos)\b/i.test(enMatch[1]), `en.ts ${key} mentions free`);
  assert.ok(!/\b(free|gratis|kosteloos)\b/i.test(nlMatch[1]), `nl.ts ${key} mentions free/gratis`);
}

console.log("PASS: assert-share-atelier-a1 (palette, Bodygraph 3 papers, copy unit tests, A1 card, rasterizer, preview sheet, EN/NL parity)");
