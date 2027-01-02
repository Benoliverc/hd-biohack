/**
 * Audit Batch C guards (pure Node 22 ESM, zero external deps):
 * - Zero broken Tailwind slash-opacity modifiers on CSS-var tokens in TS/TSX files
 * - Zero undefined CSS custom properties referenced in CSS files (runtime allowlist: --font-display)
 * - ChartBodygraph toggle uses role="group" + role="switch" (no illegal role="tablist")
 * - Every role="tablist" has aria-label/aria-labelledby and onKeyDown keyboard navigation
 * - Every JSX role="dialog" has aria-modal="true" and aria-label/aria-labelledby
 * - ChartDeepDive localizes its Type accordion title via t("today.natalType")
 * - home-pro.css respects prefers-reduced-motion: reduce
 * - Full EN/NL i18n key + {placeholder} parity (including todaySoul.{en,nl}.ts)
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = resolve(frontendRoot, "src");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

const allSrcFiles = walk(srcRoot);
const tsFiles = allSrcFiles.filter((f) => {
  const ext = extname(f);
  return ext === ".ts" || ext === ".tsx";
});
const cssFiles = allSrcFiles.filter((f) => extname(f) === ".css");

function readRel(rel) {
  return readFileSync(resolve(frontendRoot, rel), "utf8");
}

// 1. Zero broken Tailwind slash-opacity modifiers on CSS-var tokens.
const SLASH_OPACITY_RE =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline)-(?:canvas|elevated|sunken|border|fg|growth|energy|recovery|danger|focus)(?:-[a-z0-9-]+)?\/\d+/g;
const slashHits = [];
for (const file of tsFiles) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const matches = lines[i].match(SLASH_OPACITY_RE);
    if (matches) {
      slashHits.push(`${relative(frontendRoot, file)}:${i + 1}: ${matches.join(", ")}`);
    }
  }
}
assert.equal(
  slashHits.length,
  0,
  `Broken Tailwind slash-opacity modifiers on CSS-var tokens found:\n  ${slashHits.join("\n  ")}`
);

// 2. Zero undefined CSS custom properties in src/**/*.css.
const RUNTIME_CSS_VARS = new Set(["--font-display"]);
const definedCssVars = new Set();
const cssDefRe = /(--[a-zA-Z0-9_-]+)\s*:/g;
const inlineCssDefRe = /["'](--[a-zA-Z0-9_-]+)["']\s*:/g;
const setPropCssDefRe = /setProperty\(\s*["'](--[a-zA-Z0-9_-]+)["']/g;

for (const file of cssFiles) {
  const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  let m;
  while ((m = cssDefRe.exec(text))) {
    definedCssVars.add(m[1]);
  }
}
for (const file of tsFiles) {
  const text = readFileSync(file, "utf8");
  let m;
  while ((m = inlineCssDefRe.exec(text))) {
    definedCssVars.add(m[1]);
  }
  while ((m = setPropCssDefRe.exec(text))) {
    definedCssVars.add(m[1]);
  }
}

const cssVarRefRe = /var\(\s*(--[a-zA-Z0-9_-]+)/g;
const undefinedVars = [];
for (const file of cssFiles) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    let m;
    while ((m = cssVarRefRe.exec(lines[i]))) {
      const name = m[1];
      if (!definedCssVars.has(name) && !RUNTIME_CSS_VARS.has(name)) {
        undefinedVars.push(`${relative(frontendRoot, file)}:${i + 1}: ${name}`);
      }
    }
  }
}
assert.equal(
  undefinedVars.length,
  0,
  `Undefined CSS custom properties found:\n  ${undefinedVars.join("\n  ")}`
);

// 3. ChartBodygraph toggle semantics.
const bodygraph = readRel("src/components/ChartBodygraph.tsx");
assert.match(bodygraph, /role="group"[\s\S]{0,400}chart-layer-chart/, "ChartBodygraph layer toggle must use role=\"group\"");
assert.match(bodygraph, /role="switch"[\s\S]{0,120}chart-today-sky-toggle/, "ChartBodygraph sky toggle must keep role=\"switch\"");
assert.doesNotMatch(bodygraph, /role="tablist"/, "ChartBodygraph must not wrap a switch in role=\"tablist\"");

// 4. Every role="tablist" has aria-label or aria-labelledby on its tag and onKeyDown in the file.
function extractJsxOpeningTag(text, idx) {
  let start = text.lastIndexOf("<", idx);
  if (start === -1) return "";
  let i = start + 1;
  let braceDepth = 0;
  let quote = null;
  while (i < text.length) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\" && quote !== "`") {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "{") {
      braceDepth++;
    } else if (ch === "}") {
      if (braceDepth > 0) braceDepth--;
    } else if (ch === ">" && braceDepth === 0) {
      return text.slice(start, i + 1);
    }
    i++;
  }
  return text.slice(start);
}

const tablistFiles = [];
for (const file of tsFiles) {
  const text = readFileSync(file, "utf8");
  const rel = relative(frontendRoot, file);
  let searchFrom = 0;
  while (true) {
    const idx = text.indexOf('role="tablist"', searchFrom);
    if (idx === -1) break;
    searchFrom = idx + 1;
    const tag = extractJsxOpeningTag(text, idx);
    assert.match(
      tag,
      /\baria-(?:label|labelledby)=/,
      `${rel}: role="tablist" element must have aria-label or aria-labelledby`
    );
    assert.match(
      text,
      /\bonKeyDown\b/,
      `${rel}: file with role="tablist" must implement onKeyDown keyboard navigation`
    );
    tablistFiles.push(rel);
  }
}
assert.ok(tablistFiles.length >= 3, `Expected at least 3 role="tablist" instances, found ${tablistFiles.length}`);

// 5. Every JSX role="dialog" has aria-modal="true" and aria-label/aria-labelledby.
const dialogCount = { value: 0 };
for (const file of tsFiles) {
  const text = readFileSync(file, "utf8");
  const rel = relative(frontendRoot, file);
  let searchFrom = 0;
  while (true) {
    const idx = text.indexOf('role="dialog"', searchFrom);
    if (idx === -1) break;
    searchFrom = idx + 1;
    const lineStart = text.lastIndexOf("\n", idx) + 1;
    const lineEnd = text.indexOf("\n", idx);
    const line = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd);
    if (line.includes("querySelector")) continue;
    const tag = extractJsxOpeningTag(text, idx);
    assert.match(
      tag,
      /\baria-modal=(?:"true"|\{true\})/,
      `${rel}: JSX role="dialog" must include aria-modal="true"`
    );
    assert.match(
      tag,
      /\baria-(?:label|labelledby)=/,
      `${rel}: JSX role="dialog" must include aria-label or aria-labelledby`
    );
    dialogCount.value++;
  }
}
assert.ok(dialogCount.value >= 10, `Expected at least 10 JSX role="dialog" instances, found ${dialogCount.value}`);

// 6. ChartDeepDive localized Type accordion title.
const deepDive = readRel("src/components/ChartDeepDive.tsx");
assert.match(deepDive, /title=\{t\("today\.natalType"\)\}/, "ChartDeepDive must localize Type title via t(\"today.natalType\")");
assert.doesNotMatch(deepDive, /title="Type"/, "ChartDeepDive must not hardcode title=\"Type\"");

// 7. home-pro.css reduced-motion support.
const homeProCss = readRel("src/app/home-pro.css");
assert.match(
  homeProCss,
  /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/,
  "home-pro.css must include @media (prefers-reduced-motion: reduce)"
);

// 8. Full EN/NL i18n key + {placeholder} parity (including todaySoul.{en,nl}.ts).
function readQuotedString(src, start) {
  const quote = src[start];
  let i = start + 1;
  let value = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      const next = src[i + 1];
      if (next === "n") value += "\n";
      else if (next === "r") value += "\r";
      else if (next === "t") value += "\t";
      else value += next ?? "";
      i += 2;
      continue;
    }
    if (ch === quote) {
      return { value, end: i + 1 };
    }
    value += ch;
    i++;
  }
  throw new Error(`Unterminated string literal at offset ${start}`);
}

function skipWhitespaceAndComments(src, i) {
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      const nl = src.indexOf("\n", i + 2);
      i = nl === -1 ? src.length : nl + 1;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      i = end === -1 ? src.length : end + 2;
      continue;
    }
    break;
  }
  return i;
}

function parseMessageObject(src, relLabel) {
  const startMatch = src.match(/export\s+const\s+(?:messages|todaySoulMessages)\s*(?::[^=]+)?=\s*\{/);
  assert.ok(startMatch, `${relLabel}: could not find exported messages object`);
  let i = startMatch.index + startMatch[0].length;
  const entries = new Map();

  while (i < src.length) {
    i = skipWhitespaceAndComments(src, i);
    if (i >= src.length) break;
    if (src[i] === "}") break;

    if (src[i] === "." && src.slice(i, i + 3) === "...") {
      // Spread reference (e.g. ...todaySoulMessages); skip until comma or closing brace.
      while (i < src.length && src[i] !== "," && src[i] !== "}") i++;
      if (src[i] === ",") i++;
      continue;
    }

    let key;
    if (src[i] === '"' || src[i] === "'") {
      const parsed = readQuotedString(src, i);
      key = parsed.value;
      i = parsed.end;
    } else {
      const ident = src.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$.-]*/);
      assert.ok(ident, `${relLabel}: unexpected token near offset ${i}: ${src.slice(i, i + 30)}`);
      key = ident[0];
      i += ident[0].length;
    }

    i = skipWhitespaceAndComments(src, i);
    assert.equal(src[i], ":", `${relLabel}: expected ":" after key "${key}"`);
    i = skipWhitespaceAndComments(src, i + 1);

    let val = "";
    if (src[i] === '"' || src[i] === "'" || src[i] === "`") {
      const parsed = readQuotedString(src, i);
      val = parsed.value;
      i = parsed.end;
    } else {
      throw new Error(`${relLabel}: expected string literal value for key "${key}" near offset ${i}`);
    }

    entries.set(key, val);

    i = skipWhitespaceAndComments(src, i);
    if (src[i] === ",") {
      i++;
    }
  }
  return entries;
}

function loadLocaleCatalog(mainRel, extraRel) {
  const map = new Map();
  for (const [k, v] of parseMessageObject(readRel(extraRel), extraRel)) {
    map.set(k, v);
  }
  for (const [k, v] of parseMessageObject(readRel(mainRel), mainRel)) {
    map.set(k, v);
  }
  return map;
}

function extractPlaceholders(str) {
  const found = new Set();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m;
  while ((m = re.exec(str))) found.add(m[1]);
  return [...found].sort().join(",");
}

const enMap = loadLocaleCatalog("src/lib/i18n/messages/en.ts", "src/lib/i18n/messages/todaySoul.en.ts");
const nlMap = loadLocaleCatalog("src/lib/i18n/messages/nl.ts", "src/lib/i18n/messages/todaySoul.nl.ts");
const esMap = loadLocaleCatalog("src/lib/i18n/messages/es.ts", "src/lib/i18n/messages/todaySoul.es.ts");

const onlyEn = [...enMap.keys()].filter((k) => !nlMap.has(k));
const onlyNl = [...nlMap.keys()].filter((k) => !enMap.has(k));
assert.equal(onlyEn.length, 0, `Keys only in EN: ${onlyEn.join(", ")}`);
assert.equal(onlyNl.length, 0, `Keys only in NL: ${onlyNl.join(", ")}`);

const onlyEnVsEs = [...enMap.keys()].filter((k) => !esMap.has(k));
const onlyEs = [...esMap.keys()].filter((k) => !enMap.has(k));
assert.equal(onlyEnVsEs.length, 0, `Keys in EN missing from ES: ${onlyEnVsEs.join(", ")}`);
assert.equal(onlyEs.length, 0, `Keys only in ES: ${onlyEs.join(", ")}`);

// soulCenterCounts.ts intentionally passes distinct English/Dutch verb-agreement tokens.
const LOCALE_SPECIFIC_PLACEHOLDER_KEYS = new Set(["soul.partner.togetherCount.split"]);

const placeholderMismatches = [];
for (const [key, enVal] of enMap) {
  if (LOCALE_SPECIFIC_PLACEHOLDER_KEYS.has(key)) continue;
  const nlVal = nlMap.get(key);
  const esVal = esMap.get(key);
  const enPh = extractPlaceholders(enVal);
  const nlPh = extractPlaceholders(nlVal);
  const esPh = extractPlaceholders(esVal);
  if (enPh !== nlPh) {
    placeholderMismatches.push(`${key}: EN={${enPh}} vs NL={${nlPh}}`);
  }
  if (enPh !== esPh) {
    placeholderMismatches.push(`${key}: EN={${enPh}} vs ES={${esPh}}`);
  }
}
assert.equal(
  placeholderMismatches.length,
  0,
  `i18n {placeholder} mismatches between EN, NL, and ES:\n  ${placeholderMismatches.join("\n  ")}`
);

// 9. Dynamic copyright {year} guard.
for (const [label, map] of [
  ["EN", enMap],
  ["NL", nlMap],
  ["ES", esMap],
]) {
  assert.ok(
    map.get("privacy.copyright")?.includes("© {year} Baseline"),
    `${label} privacy.copyright must use dynamic © {year} Baseline`
  );
  assert.equal(
    map.get("privacy.copyrightShort"),
    "© {year} Baseline",
    `${label} privacy.copyrightShort must equal © {year} Baseline`
  );
}
const i18nProvider = readRel("src/lib/i18n/I18nProvider.tsx");
assert.match(
  i18nProvider,
  /privacy\.copyright[\s\S]{0,160}new Date\(\)\.getFullYear\(\)/,
  "I18nProvider.tsx must default {year} to new Date().getFullYear() for copyright keys"
);

console.log(
  `OK: audit batch C guards passed (0 slash-opacity bugs, 0 undefined CSS vars, ` +
    `${tablistFiles.length} tablists, ${dialogCount.value} dialogs, ${enMap.size} EN/NL/ES keys with placeholder parity).`
);
