/**
 * Pure Node 22 assertions for the First-60-Seconds Chart Story & How Baseline Works 4-card app map.
 * Zero tsx or node_modules dependency.
 * Run: node scripts/assert-welcome-story.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const {
  buildWelcomeStory,
  pickWelcomeOpenCenter,
  welcomeStoryStorageKey,
} = await import("../src/lib/welcomeStoryCopy.ts");

const TYPES = [
  "Projector",
  "Manifesting Generator",
  "Generator",
  "Manifestor",
  "Reflector",
];
const AUTHORITIES = [
  "Emotional (Solar Plexus)",
  "Sacral",
  "Splenic",
  "Ego",
  "Self-Projected",
  "Lunar",
  "Mental",
];
const CANONICAL_CENTERS = new Set([
  "Head",
  "Ajna",
  "Throat",
  "G",
  "Heart",
  "Sacral",
  "Solar_Plexus",
  "Spleen",
  "Root",
]);
const formalNlRe = /(^|[^A-Za-zÀ-ÿ])[uU]w?\b/;

// 1. All 5 Types x 7 Authorities x EN/NL (70 combinations)
for (const typeKey of TYPES) {
  for (const authorityStr of AUTHORITIES) {
    for (const locale of ["en", "nl"]) {
      const m = buildWelcomeStory({
        typeKey,
        authorityStr,
        definedCenters: ["Solar Plexus", "Root", "Spleen"],
        locale,
      });
      assert.equal(m.defCount, 3, `${typeKey} ${authorityStr} defCount`);
      assert.equal(m.openCount, 6, `${typeKey} ${authorityStr} openCount`);
      assert.ok(CANONICAL_CENTERS.has(m.keyOpenCenter), `valid open center: ${m.keyOpenCenter}`);
      assert.equal(m.keyOpenCenter, "Heart", "Heart should be top open center when Heart is open");
      for (const field of [
        m.auraLine,
        m.strategyAction,
        m.compassTip,
        m.compass.inFlowLabel,
        m.compass.inFlowDesc,
        m.compass.offTrackLabel,
        m.compass.offTrackDesc,
        m.decisionTitle,
        m.decisionBody,
        m.testThisWeek,
      ]) {
        assert.ok(field && field.length >= 4, `empty field for ${typeKey}/${authorityStr}/${locale}`);
        assert.ok(!/[\u2013\u2014]/.test(field), `em/en dash in ${typeKey}/${authorityStr}/${locale}: ${field}`);
        if (locale === "nl") {
          assert.ok(!formalNlRe.test(field), `formal Dutch u/uw in ${typeKey}/${authorityStr}: ${field}`);
        }
      }
    }
  }
}

// 2. Reflector edge case (0 defined centers, 9 open) + all-9-defined fallback
const reflector = buildWelcomeStory({
  typeKey: "Reflector",
  authorityStr: "Lunar",
  definedCenters: [],
  locale: "en",
});
assert.equal(reflector.defCount, 0);
assert.equal(reflector.openCount, 9);
assert.equal(reflector.keyOpenCenter, "Heart");
assert.equal(
  pickWelcomeOpenCenter([
    "Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Solar_Plexus", "Spleen", "Root",
  ]),
  "G",
);
assert.equal(welcomeStoryStorageKey(42, 7), "hd-biohack:welcome-story-seen:v1:42:7");
assert.equal(welcomeStoryStorageKey(null, null), "hd-biohack:welcome-story-seen:v1:anon:self");

// 3. EN/NL welcome.* key parity and copy hygiene
const enTs = read("src/lib/i18n/messages/en.ts");
const nlTs = read("src/lib/i18n/messages/nl.ts");
function welcomeEntries(src) {
  const map = new Map();
  const re = /^\s*"(welcome\.[^"]+)"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,/gm;
  for (const m of src.matchAll(re)) map.set(m[1], m[2]);
  return map;
}
const enW = welcomeEntries(enTs);
const nlW = welcomeEntries(nlTs);
assert.ok(enW.size >= 45, `Expected >= 45 welcome.* keys, got ${enW.size}`);
assert.deepEqual([...enW.keys()].sort(), [...nlW.keys()].sort(), "welcome.* EN/NL parity");
for (const [k, v] of [...enW.entries(), ...nlW.entries()]) {
  assert.ok(!/[\u2013\u2014]/.test(v), `welcome key ${k} contains em/en dash`);
}
for (const [k, v] of nlW.entries()) {
  assert.ok(!formalNlRe.test(v), `welcome NL key ${k} uses formal u/uw: ${v}`);
}

// 4. Static architecture & test-guard invariants
const storyTsx = read("src/components/ChartWelcomeStory.tsx");
const mapTsx = read("src/components/HowBaselineWorksMap.tsx");
const wsCss = read("src/components/welcome-story.css");
const tabsTsx = read("src/components/ChartProposalTabs.tsx");
const profileTsx = read("src/app/profile/page.tsx");
const settingsTsx = read("src/app/settings/page.tsx");

// No CSS imports inside reusable TSX components
assert.doesNotMatch(storyTsx, /\.css["']/, "ChartWelcomeStory must not import CSS");
assert.doesNotMatch(mapTsx, /\.css["']/, "HowBaselineWorksMap must not import CSS");
assert.doesNotMatch(tabsTsx, /\.css["']/, "ChartProposalTabs must not import CSS");

// Page-level CSS imports
assert.match(profileTsx, /import "@\/components\/welcome-story\.css";/);
assert.match(settingsTsx, /import "@\/components\/welcome-story\.css";/);

// First-run test invariants preserved in profile/page.tsx
assert.match(profileTsx, /data-testid="first-run-natal-reveal"/);
assert.match(
  profileTsx,
  /data-testid="first-run-natal-line"[\s\S]{0,120}tabIndex=\{-1\}|tabIndex=\{-1\}[\s\S]{0,120}data-testid="first-run-natal-line"/,
);
assert.match(profileTsx, /data-testid="first-run-see-todays-move"/);
assert.match(profileTsx, /data-testid="first-run-open-story"/);
assert.ok(
  !/firstRunYouReveal[\s\S]{0,400}biohack/.test(profileTsx),
  "firstRunYouReveal must not reference biohack within 400 chars",
);
assert.match(profileTsx, /<ChartWelcomeStory/);
assert.match(profileTsx, /welcomeStorySeen=\{welcomeStorySeen\}/);

// Settings mounts HowBaselineWorksMap without "How to read" or "nav-how-to-read"
assert.match(settingsTsx, /data-testid="settings-app-map"/);
assert.match(settingsTsx, /<HowBaselineWorksMap variant="settings" \/>/);
assert.match(settingsTsx, /data-testid="settings-open-welcome-story"/);
assert.doesNotMatch(settingsTsx, /nav-how-to-read|How to read/);

// Story slides, keyboard support, reopen pill, and Settings 4-card links
assert.match(storyTsx, /data-testid="welcome-story-dialog"/);
assert.match(storyTsx, /data-testid="welcome-story-slide-0"/);
assert.match(storyTsx, /data-testid="welcome-story-slide-1"/);
assert.match(storyTsx, /data-testid="welcome-story-slide-2"/);
assert.match(storyTsx, /Escape/);
assert.match(storyTsx, /ArrowRight/);
assert.match(storyTsx, /ArrowLeft/);
assert.match(storyTsx, /prefers-reduced-motion|ws-dialog/);
assert.match(wsCss, /prefers-reduced-motion:\s*reduce/);
assert.match(tabsTsx, /data-testid="chart-welcome-starter-banner"/);
assert.match(tabsTsx, /data-testid="chart-reopen-welcome-story"/);
for (const route of ["/transits", "/biohack", "/profile", "/soul"]) {
  assert.ok(mapTsx.includes(`href: "${route}"`), `HowBaselineWorksMap links to ${route}`);
}

// Design hygiene on all new files
const badCssOp = /(?:border|bg|ring|text)-(?:growth|energy|growth-soft|energy-soft|sunken|elevated|canvas|fg|border|danger)\/\d+/;
const sub12Re = /font-size:\s*1[01](?:\.\d+)?px\b|\btext-\[1[01]px\]/;
for (const [name, src] of [
  ["welcomeStoryCopy.ts", read("src/lib/welcomeStoryCopy.ts")],
  ["ChartWelcomeStory.tsx", storyTsx],
  ["HowBaselineWorksMap.tsx", mapTsx],
  ["welcome-story.css", wsCss],
]) {
  assert.ok(!/[\u2013\u2014]/.test(src), `${name} contains em/en dash`);
  assert.ok(!/border-left|border-l-[234]/i.test(src), `${name} contains border-left bar`);
  assert.ok(!badCssOp.test(src), `${name} contains CSS-var opacity modifier`);
  assert.ok(!sub12Re.test(src), `${name} contains sub-12px font`);
}

console.log(`PASS assert-welcome-story (70 type/authority/locale combos, ${enW.size} EN/NL welcome.* keys)`);
