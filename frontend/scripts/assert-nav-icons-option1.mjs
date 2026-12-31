/**
 * Option 1 (Baseline Signature — Editorial Duotone) navigation icons assertion.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-nav-icons-option1.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const icons = read("src/components/NavIcons.tsx");
const header = read("src/components/Header.tsx");
const globals = read("src/app/globals.css");
const pkg = read("package.json");

const expectedIcons = [
  { name: "NavTodayIcon", testId: "nav-today" },
  { name: "NavProtocolsIcon", testId: "nav-protocols" },
  { name: "NavChartIcon", testId: "nav-chart" },
  { name: "NavSoulIcon", testId: "nav-soul" },
];

for (const { name } of expectedIcons) {
  const fnStart = icons.indexOf(`export function ${name}(`);
  assert.ok(fnStart >= 0, `NavIcons.tsx exports ${name}`);
  const nextFn = icons.indexOf("export function ", fnStart + 1);
  const block = nextFn >= 0 ? icons.slice(fnStart, nextFn) : icons.slice(fnStart);
  assert.match(block, /viewBox="0 0 20 20"/, `${name} uses 20x20 viewBox`);
  assert.match(block, /aria-hidden="true"/, `${name} sets aria-hidden="true"`);
  assert.match(block, /className="nav-icon-duo"/, `${name} includes nav-icon-duo layer`);
}

assert.match(
  header,
  /import\s*\{[^}]*NavTodayIcon[^}]*\}\s*from\s*"@\/components\/NavIcons"/,
  "Header.tsx imports NavTodayIcon from @/components/NavIcons",
);
for (const { name, testId } of expectedIcons) {
  assert.match(
    header,
    new RegExp(`import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*"@\\/components\\/NavIcons"`),
    `Header.tsx imports ${name}`,
  );
  assert.match(
    header,
    new RegExp(`icon:\\s*${name},\\s*testId:\\s*"${testId}"`),
    `Header.tsx wires ${name} to ${testId}`,
  );
}

const lucideImport = header.match(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/);
assert.ok(lucideImport, "Header.tsx retains needed lucide-react icons");
for (const removed of ["Activity", "FlaskConical", "Sparkles", "UserRound"]) {
  assert.doesNotMatch(
    lucideImport[1],
    new RegExp(`\\b${removed}\\b`),
    `Header.tsx no longer imports ${removed} from lucide-react`,
  );
}

assert.match(globals, /\.nav-icon-duo\s*\{[\s\S]*?fill-opacity:\s*0;/, "globals.css defines .nav-icon-duo rest state");
assert.match(
  globals,
  /\.app-header-tab-active\s+\.nav-icon-duo\s*\{[\s\S]*?fill-opacity:\s*0\.22;/,
  "globals.css defines light active duotone opacity",
);
assert.match(
  globals,
  /html\.dark\s+\.app-header-tab-active\s+\.nav-icon-duo[\s\S]*?fill-opacity:\s*0\.3;/,
  "globals.css defines dark active duotone opacity",
);
assert.match(
  globals,
  /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.nav-icon-duo[\s\S]*?transition:\s*none;/,
  "globals.css disables .nav-icon-duo transition for reduced motion",
);

assert.ok(
  pkg.includes('"assert:nav-icons-option1": "node scripts/assert-nav-icons-option1.mjs"'),
  "package.json wires assert:nav-icons-option1",
);

console.log("assert:nav-icons-option1 ok");
