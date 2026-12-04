/**
 * 390 px primary nav labels.
 * The four destinations stay in the tab scroller. How to read stays a
 * readable header control on the literacy routes, on its own row below sm,
 * so it is not a same-row sibling that covers Soul.
 * Run: npx tsx scripts/assert-primary-nav-390-labels.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

function catalogValue(src, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = src.match(
    new RegExp(`['"]${escaped}['"]\\s*:\\s*['"]([^'"]*)['"]`),
  );
  assert.ok(match, `missing catalog key ${key}`);
  return match[1];
}

const pkg = read("package.json");
const header = read("src/components/Header.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

const scriptLine =
  '"assert:primary-nav-390-labels": "npx tsx scripts/assert-primary-nav-390-labels.mjs"';
assert.equal(pkg.split(scriptLine).length - 1, 1, "assert:primary-nav-390-labels is wired once");

const headerFnStart = header.indexOf("export function Header()");
assert.ok(headerFnStart >= 0, "Header() is exported");
const headerFn = header.slice(headerFnStart);

const navBlock = header.slice(header.indexOf("const nav = ["), header.indexOf("];") + 2);
const navHrefs = [...navBlock.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
assert.deepEqual(navHrefs, ["/transits", "/biohack", "/profile", "/soul"]);
assert.match(navBlock, /testId: "nav-today"/);
assert.match(navBlock, /testId: "nav-protocols"/);
assert.match(navBlock, /testId: "nav-chart"/);
assert.match(navBlock, /testId: "nav-soul"/);
assert.match(navBlock, /labelKey: "nav.today"/);
assert.match(navBlock, /labelKey: "nav.protocols"/);
assert.match(navBlock, /labelKey: "nav.chart"/);
assert.match(navBlock, /labelKey: "nav.soul"/);

const labels = {
  "nav.today": "Today",
  "nav.protocols": "Protocols",
  "nav.chart": "Chart",
  "nav.soul": "Soul",
  "nav.howToRead": "How to read",
  "nav.howToUse": "How to use",
};
for (const [key, value] of Object.entries(labels)) {
  assert.equal(catalogValue(en, key), value, `en ${key}`);
  assert.equal(catalogValue(nl, key), value, `nl ${key}`);
}

assert.ok(
  headerFn.includes(
    'className="mt-2 flex flex-col gap-1 sm:flex-row sm:flex-nowrap sm:items-center"',
  ),
  "below sm the nav stacks How to read under the four tabs",
);
assert.ok(
  !headerFn.includes('className="mt-2 flex flex-nowrap items-center gap-1"'),
  "the nowrap row that reserved How to read beside the tabs is gone",
);

const scrollStart = headerFn.indexOf("overflow-x-auto");
assert.ok(scrollStart >= 0, "tab scroller remains for widths narrower than the four labels");
const scrollEnd = headerFn.indexOf("</div>", scrollStart);
assert.ok(scrollEnd > scrollStart, "tab scroller closes");
const scroller = headerFn.slice(scrollStart, scrollEnd);
assert.ok(!scroller.includes("nav-how-to-read"), "How to read is outside the overflow scroller");
assert.ok(!scroller.includes("nav.howToRead"), "How to read label is outside the overflow scroller");
assert.match(scroller, /snap-x/);
assert.match(scroller, /snap-mandatory/);
assert.match(headerFn, /snap-start/);

const howAt = headerFn.indexOf('data-testid="nav-how-to-read"');
assert.ok(howAt > scrollEnd, "How to read comes after the tab scroller");
const howBtn = headerFn.slice(howAt, howAt + 700);
assert.match(howBtn, /min-h-11/);
assert.match(howBtn, /text-xs font-medium/);
assert.match(howBtn, /sm:text-sm/);
assert.match(howBtn, /text-fg hover:bg-sunken hover:text-growth-ink/);
assert.doesNotMatch(howBtn, /<Icon|lucide/);
assert.match(headerFn, /flex shrink-0 justify-end/);

assert.match(headerFn, /min-h-11 shrink-0 snap-start/);
assert.match(headerFn, /max-sm:grow/);
assert.doesNotMatch(headerFn, /min-h-10/);

assert.match(headerFn, /pathname === "\/profile"/);
assert.match(headerFn, /pathname === "\/soul"/);
assert.match(headerFn, /pathname === "\/transits"/);
assert.match(headerFn, /pathname === "\/biohack"/);
assert.match(headerFn, /"nav\.howToRead"/);
assert.match(headerFn, /"nav\.howToUse"/);
assert.match(headerFn, /protocolsHowToUse/);
assert.doesNotMatch(headerFn, /literacyRoute[\s\S]{0,200}\/settings/);

const navMapStart = headerFn.indexOf("{nav.map");
assert.ok(navMapStart >= 0);
const navMap = headerFn.slice(navMapStart, headerFn.indexOf("})}", navMapStart) + 3);
assert.match(navMap, /scroll=\{false\}/);
assert.equal([...navMap.matchAll(/<Link/g)].length, 1);

console.log("assert:primary-nav-390-labels ok");
