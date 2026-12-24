/**
 * Regression guard: ensure no beta references remain anywhere in frontend/src/.
 * Run: npx tsx scripts/assert-no-beta-references.mjs
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "src");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(abs);
  }
  return out;
}

const FORBIDDEN_PATTERNS = [
  ["word beta/bèta/bêta", /\bb[eèê]ta\b/i],
  ["beta_full_access", /beta_full_access/],
  ["beta-chrome-note", /beta-chrome-note/],
  ["login-beta-note", /login-beta-note/],
  ["showBetaChrome", /showBetaChrome/],
  ["login.betaNote", /login\.betaNote/],
  ["login.betaCreateHint", /login\.betaCreateHint/],
  ["beta.chromeNote", /beta\.chromeNote/],
];

const hits = [];
for (const abs of walk(srcDir)) {
  const rel = relative(root, abs).split("\\").join("/");
  const content = readFileSync(abs, "utf8");
  for (const [label, re] of FORBIDDEN_PATTERNS) {
    const m = content.match(re);
    if (m) hits.push(`${rel}: matched ${label} (${JSON.stringify(m[0])})`);
  }
}

assert.deepEqual(hits, [], `Unexpected beta references in frontend/src:\n${hits.join("\n")}`);

const REMOVED_KEYS = ["login.betaNote", "login.betaCreateHint", "beta.chromeNote"];
for (const locale of ["en", "nl", "es", "de", "fr"]) {
  const src = readFileSync(join(root, `src/lib/i18n/messages/${locale}.ts`), "utf8");
  for (const key of REMOVED_KEYS) {
    assert.equal(src.includes(`'${key}'`) || src.includes(`"${key}"`), false, `${locale}.ts must omit ${key}`);
  }
  const introMatch = src.match(/['"]privacy\.intro['"]\s*:\s*(['"])([\s\S]*?)\1/);
  assert.ok(introMatch && introMatch[2].trim(), `${locale}.ts has privacy.intro`);
  assert.equal(/\bb[eèê]ta\b/i.test(introMatch[2]), false, `${locale}.ts privacy.intro must not mention beta`);
}

console.log("PASS assert-no-beta-references");
