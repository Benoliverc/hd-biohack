/**
 * Combined top bar: rounded frosted capsule.
 * Run: node scripts/assert-top-bar-frosted-capsule.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

const header = read("src/components/Header.tsx");
const css = read("src/app/globals.css");
const profile = read("src/app/profile/page.tsx");
const pkg = read("package.json");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

assert.ok(
  pkg.includes('"assert:top-bar-frosted-capsule": "node scripts/assert-top-bar-frosted-capsule.mjs"'),
  "package.json wires assert:top-bar-frosted-capsule",
);

const headerFnStart = header.indexOf("export function Header()");
assert.ok(headerFnStart >= 0, "Header() is exported");
const headerFn = header.slice(headerFnStart);

assert.ok(headerFn.includes("header-scroll-sentinel"), "1px sentinel test id is present");
assert.ok(headerFn.includes("h-px"), "sentinel is 1px tall");
assert.ok(headerFn.includes("IntersectionObserver"), "scroll state uses IntersectionObserver");
assert.ok(headerFn.includes("scrollSentinelRef"), "sentinel ref is observed");
assert.ok(
  /data-scrolled=\{scrolled \? "true" : undefined\}/.test(headerFn),
  "header sets data-scrolled=true and removes it at rest",
);
assert.ok(headerFn.includes('className="app-header-capsule min-w-0"'), "tabs row is the capsule wrapper");
assert.ok(headerFn.includes("app-header-tab-active"), "active tab uses the rounded pill class");
assert.ok(!headerFn.includes("border-b border-border"), "header has no resting bottom border");
assert.ok(!headerFn.includes("md:backdrop-blur"), "desktop-only blur rule is gone");
assert.ok(headerFn.includes("ResizeObserver"), "ResizeObserver still publishes --app-header-h");
assert.ok(headerFn.includes('if (pathname === "/login" || pathname === "/reset-password") return null;'));
assert.ok(headerFn.includes('data-testid="nav-how-to-read"'));
assert.ok(headerFn.includes('data-testid="nav-settings"'));
assert.ok(headerFn.includes('data-testid="nav-admin"'));
assert.ok(headerFn.includes('data-testid="header-sign-in"'));
assert.ok(headerFn.includes('data-testid="header-session-pending"'));
assert.ok(headerFn.includes('data-testid="sign-out"'));
assert.ok(headerFn.includes("triggerHaptic"));
assert.ok(
  /\.app-header button:focus-visible[\s\S]*?outline:\s*2px solid var\(--focus\)/.test(css),
  "utility buttons keep a visible focus ring",
);
assert.ok(/min-h-11/.test(headerFn) && /min-w-11/.test(headerFn), "utility targets stay 44px");

const howAt = headerFn.indexOf('data-testid="nav-how-to-read"');
const howBtn = headerFn.slice(howAt, howAt + 700);
assert.ok(!/border-border/.test(howBtn), "How to read is borderless");
assert.ok(/min-h-11/.test(howBtn) && /min-w-11/.test(howBtn), "How to read stays a 44px target");
assert.ok(
  /\.app-header button:focus-visible/.test(css),
  "How to read keeps a visible focus ring",
);

assert.ok(css.includes("--topbar-frost-fill: rgba(247, 246, 242, 0.72)"));
assert.ok(css.includes("--topbar-frost-solid: rgba(247, 246, 242, 0.96)"));
assert.ok(css.includes("--topbar-frost-edge: rgba(28, 32, 29, 0.10)"));
assert.ok(css.includes("--topbar-frost-shadow: 0 6px 20px rgba(28, 32, 29, 0.08)"));
assert.ok(css.includes("--topbar-frost-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.45)"));
assert.ok(css.includes("--topbar-inactive: #454b45"));
assert.ok(css.includes("--topbar-active-underline: #4a6b53"));
assert.ok(css.includes("--topbar-active-pill: var(--growth-soft)"));
assert.ok(css.includes("--topbar-frost-fill: rgba(18, 21, 19, 0.66)"));
assert.ok(css.includes("--topbar-frost-solid: rgba(18, 21, 19, 0.96)"));
assert.ok(css.includes("--topbar-frost-edge: rgba(247, 246, 242, 0.12)"));
assert.ok(css.includes("--topbar-frost-shadow: 0 6px 20px rgba(0, 0, 0, 0.35)"));
assert.ok(css.includes("--topbar-frost-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.06)"));
assert.ok(css.includes("--topbar-inactive: #c9cec5"));
assert.ok(css.includes("--topbar-active-underline: #8fb398"));
assert.ok(css.includes("--topbar-active-pill: #2b3a30"));

assert.ok(css.includes("blur(20px) saturate(160%)"), "frost filter is blur(20px) saturate(160%)");
assert.ok(css.includes("-webkit-backdrop-filter: blur(20px) saturate(160%)"), "webkit frost filter prefix is present");
assert.ok(css.includes("mask-image: linear-gradient(to bottom, #000 0%, #000 60%, transparent 74%)"));
assert.ok(css.includes("-webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 60%, transparent 74%)"));
assert.ok(/\.app-header::before \{[\s\S]*?inset:\s*0 0 -8px 0/.test(css), "scrim covers the header and 8px below");
assert.ok(/\.app-header::before \{[\s\S]*?z-index:\s*-1/.test(css), "scrim sits behind header content");
assert.ok(css.includes("rgba(247, 246, 242, 0.72) 58%"), "light scrim holds fill through the account row");
assert.ok(css.includes("rgba(247, 246, 242, 0) 72%"), "light scrim fades out before the capsule");
assert.ok(css.includes("rgba(18, 21, 19, 0.72) 58%"), "dark scrim holds fill through the account row");
assert.ok(css.includes("rgba(18, 21, 19, 0) 72%"), "dark scrim fades out before the capsule");

assert.ok(/\.app-header-capsule \{[\s\S]*?margin:\s*8px -4px 0/.test(css));
assert.ok(/\.app-header-capsule \{[\s\S]*?padding:\s*0 3px/.test(css));
assert.ok(/\.app-header-capsule \{[\s\S]*?border-radius:\s*999px/.test(css));
assert.ok(/\.app-header-capsule \{[\s\S]*?border:\s*1px solid transparent/.test(css), "rest capsule keeps a transparent 1px border");
assert.ok(
  /\.app-header\[data-scrolled="true"\] \.app-header-capsule \{[\s\S]*?background-color:\s*var\(--topbar-frost-fill\)/.test(css),
);
assert.ok(
  /\.app-header\[data-scrolled="true"\] \{[\s\S]*?background-color:\s*transparent/.test(css),
  "scrolled header background is transparent",
);
assert.ok(/\.app-header \{[\s\S]*?background-color:\s*var\(--canvas\)/.test(css), "rest header uses canvas");

assert.ok(css.includes("width: 16px"), "active underline is 16px wide");
assert.ok(css.includes("height: 2px"), "active underline is 2px tall");
assert.ok(css.includes("bottom: 5px"), "active underline sits 5px from the bottom");
assert.ok(/\.app-header-tab-active::after \{[\s\S]*?left:\s*50%/.test(css), "active underline is centered");

assert.ok(
  css.includes("@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))"),
  "@supports not fallback is present",
);
assert.ok(css.includes("background-color: var(--topbar-frost-solid)"), "fallback capsule and Chart nav use frost solid");
assert.ok(css.includes("rgba(247, 246, 242, 0.96)"), "fallback light scrim uses 0.96");
assert.ok(css.includes("rgba(18, 21, 19, 0.96)"), "fallback dark scrim uses 0.96");

assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"), "reduced motion block exists");
assert.ok(
  /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.app-header,[\s\S]*?transition:\s*none/.test(css),
  "reduced motion disables top bar transitions",
);

const transitionBlocks = [...css.matchAll(/transition:\s*([^;]+);/g)].map((m) => m[1]);
for (const block of transitionBlocks) {
  if (!/background-color|border-color|box-shadow|opacity|color/.test(block) && block.trim() !== "none") {
    continue;
  }
  assert.ok(!/backdrop-filter/.test(block), "backdrop-filter is never transitioned");
}
assert.ok(!/transition:[^;]*backdrop-filter/.test(css), "no rule transitions backdrop-filter");
assert.ok(css.includes("180ms ease-out"), "top bar transitions are 180ms ease-out");

assert.ok(css.includes("@media (min-width: 640px)"), "desktop capsule hug starts at 640px");
assert.ok(/@media \(min-width: 640px\) \{[\s\S]*?\.app-header-capsule \{[\s\S]*?width:\s*max-content/.test(css));

assert.ok(
  css.includes('html:has(.app-header[data-scrolled="true"]) .chart-section-nav'),
  "Chart section nav frost is driven by header scroll state",
);
assert.ok(profile.includes("chart-section-nav"), "ChartSectionNav has the chart-section-nav class");
assert.ok(profile.includes('style={{ top: "var(--app-header-h)" }}'), "ChartSectionNav sticky offset is unchanged");
assert.ok(profile.includes("rounded-xl"), "ChartSectionNav keeps rounded-xl");
assert.ok(profile.includes('"--chart-section-nav-h"'), "ChartSectionNav still publishes --chart-section-nav-h");

assert.ok(css.includes("padding-top: env(safe-area-inset-top, 0px);"));
assert.ok(/padding-left:\s*max\(1rem,\s*env\(safe-area-inset-left, 0px\)\);/.test(css));
assert.ok(/padding-right:\s*max\(1rem,\s*env\(safe-area-inset-right, 0px\)\);/.test(css));
assert.ok(headerFn.includes("app-header-pad-x mx-auto max-w-6xl py-2"));

for (const [key, value] of Object.entries({
  "nav.today": "Today",
  "nav.protocols": "Protocols",
  "nav.chart": "Chart",
  "nav.soul": "Soul",
})) {
  const re = new RegExp(`['"]${key}['"]\\s*:\\s*['"]${value}['"]`);
  assert.ok(re.test(en), `en ${key} stays ${value}`);
  assert.ok(re.test(nl), `nl ${key} stays ${value}`);
}

console.log("assert:top-bar-frosted-capsule ok");
