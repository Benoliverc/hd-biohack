/**
 * Pure Node 22 regression guard for Deep Test Audit P1 & P2 frontend fixes.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(frontendRoot, rel), "utf8");

const { weekDayKeysInZone, baselineDayKeyInZone } = await import("../src/lib/protocolCompletions.ts");
const {
  CHUNK_RECOVERY_COOLDOWN_MS,
  attemptStaleChunkRecovery,
  isStaleChunkError,
} = await import("../src/lib/chunkLoadRecovery.ts");

// 1. DST fall-back Sunday in Europe/Amsterdam (Sun 2026-11-01 23:30 CET = 22:30Z)
// Fixed 86400s math skipped Monday; pure UTC calendar math must yield exact Mon-Sun.
const dstSun = new Date("2026-11-01T22:30:00Z");
assert.equal(baselineDayKeyInZone("Europe/Amsterdam", dstSun), "2026-11-01");
assert.deepEqual(weekDayKeysInZone("Europe/Amsterdam", dstSun), [
  "2026-10-26",
  "2026-10-27",
  "2026-10-28",
  "2026-10-29",
  "2026-10-30",
  "2026-10-31",
  "2026-11-01",
]);

// 2. Unified 04:00 reset on Monday 02:30 local time keeps Sunday's week active.
const monEarly = new Date("2027-01-04T01:30:00Z"); // 02:30 CET Mon in Europe/Amsterdam
assert.equal(baselineDayKeyInZone("Europe/Amsterdam", monEarly), "2027-01-03");
assert.deepEqual(weekDayKeysInZone("Europe/Amsterdam", monEarly), [
  "2026-12-28",
  "2026-12-29",
  "2026-12-30",
  "2026-12-31",
  "2027-01-01",
  "2027-01-02",
  "2027-01-03",
]);

// Verify earlierWeeksHistory uses UTC calendar math anchored on weekDayKeysInZone (no raw now-ms shift).
const earlierSrc = read("src/lib/earlierWeeksHistory.ts");
assert.match(earlierSrc, /const currentWeek = weekDayKeysInZone\(zone, now\)/);
assert.doesNotMatch(earlierSrc, /now\.getTime\(\)\s*-\s*w\s*\*/);

// 3. chunkLoadRecovery handles dotted webpack expressions, static asset URLs, and backwards clock skew.
assert.equal(
  isStaleChunkError("undefined is not an object (evaluating 'r.m[e].call')"),
  true,
);
assert.equal(
  isStaleChunkError("https://hdbaseline.com/_next/static/chunks/app-123.js"),
  true,
);
const store = new Map();
const mockStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
let reloads = 0;
assert.equal(
  attemptStaleChunkRecovery("ChunkLoadError: 42", {
    isNative: false,
    online: true,
    now: 50_000,
    storage: mockStorage,
    reload: () => {
      reloads += 1;
    },
  }),
  true,
);
// Clock jumps backwards by 5s — must still honor cooldown.
assert.equal(
  attemptStaleChunkRecovery("ChunkLoadError: 42", {
    isNative: false,
    online: true,
    now: 45_000,
    storage: mockStorage,
    reload: () => {
      reloads += 1;
    },
  }),
  false,
);
assert.equal(reloads, 1);
assert.equal(
  attemptStaleChunkRecovery("ChunkLoadError: 42", {
    isNative: false,
    online: true,
    now: 50_000 + CHUNK_RECOVERY_COOLDOWN_MS,
    storage: mockStorage,
    reload: () => {
      reloads += 1;
    },
  }),
  true,
);
assert.equal(reloads, 2);

// 4. EN / NL / ES catalog parity for newly added soulLink.pendingTotal key.
for (const lang of ["en", "nl", "es"]) {
  const src = read(`src/lib/i18n/messages/${lang}.ts`);
  assert.match(src, /"soulLink\.pendingTotal":\s*"[^"]*\{count\}[^"]*"/, `${lang} missing soulLink.pendingTotal`);
}

// 5. Critical P1/P2 wiring assertions.
const apiSrc = read("src/lib/api.ts");
assert.match(
  apiSrc,
  /setSoulConnectionRole[\s\S]*?invalidateCachePrefix\("soulConnections:",\s*"soulSync:"\)/,
  "setSoulConnectionRole must invalidate soulSync:",
);
assert.match(
  apiSrc,
  /deleteSoulConnection[\s\S]*?invalidateCachePrefix\("soulConnections:",\s*"soulSync:"\)/,
  "deleteSoulConnection must invalidate soulSync:",
);
assert.match(
  apiSrc,
  /patchUserSettings[\s\S]*?invalidateCachePrefix\("soulInvite:"\)/,
  "patchUserSettings must invalidate soulInvite:",
);

const loginSrc = read("src/app/login/page.tsx");
assert.match(loginSrc, /readPendingSoulInvite\(\)/, "login applySession must consume pendingSoulInvite");
assert.match(loginSrc, /clearPendingSoulInvite\(\)/);

const literacySrc = read("src/components/LiteracyCoach.tsx");
assert.match(literacySrc, /initKeyRef/, "LiteracyReaderOverlay must guard focus/scroll reset with initKeyRef");
assert.match(literacySrc, /const steps: LiteracyStep\[\] = useMemo\(/, "LiteracyCoach steps must be memoized");

const centersSrc = read("src/components/soul/SoulCentersPanel.tsx");
const toggleBtnMatch = centersSrc.match(/<button[\s\S]*?aria-expanded=\{isOpen\}[\s\S]*?<\/button>/);
assert.ok(toggleBtnMatch, "SoulCentersPanel toggle button must exist");
assert.doesNotMatch(
  toggleBtnMatch[0],
  /renderHighlightPill/,
  "renderHighlightPill must be a sibling outside the accordion toggle button",
);
assert.doesNotMatch(
  centersSrc,
  /setOpenCenters\(\(prev\)\s*=>\s*\{[\s\S]*?setSelectedSvgCenter/,
  "setSelectedSvgCenter must not be called inside setOpenCenters updater",
);

for (const rel of [
  "src/app/meet/page.tsx",
  "src/app/try/page.tsx",
  "src/components/try/TryChartMirror.tsx",
]) {
  assert.match(read(rel), /\["en",\s*"nl",\s*"es"\]/, `${rel} switcher must include es`);
}

assert.match(
  read("src/components/ChartChannelsSheet.tsx"),
  /locale === "es" && ES_SOUL_CHANNEL_NAMES\[key\]/,
);
assert.match(read("src/components/TodayIndication.tsx"), /displayType\(natalType,\s*locale\)/);
assert.match(read("src/components/TodayIndication.tsx"), /\.inert\s*=\s*whyFlipped/);
assert.match(read("src/app/transits/page.tsx"), /displayPlanet\("Sun",\s*locale\)/);
assert.match(read("src/app/transits/page.tsx"), /displayPlanet\("Earth",\s*locale\)/);
assert.match(read("src/components/soul/SoulPendingPopup.tsx"), /const unsnoozed = pending\.filter/);
assert.match(read("src/components/soul/SoulPendingBanner.tsx"), /soulLink\.pendingTotal/);
assert.match(read("src/components/soul/SoulInviteSheet.tsx"), /Share\.share\(\{[\s\S]*?shareShortText/);
assert.match(read("src/lib/share/shareCardImage.ts"), /new DOMException\("Share canceled",\s*"AbortError"\)/);
assert.match(read("src/components/share/SharePreviewSheet.tsx"), /aria-labelledby="share-toggle-name-label"/);
assert.match(read("src/components/MobileBridge.tsx"), /addEventListener\("error",\s*onError,\s*\{\s*capture:\s*true\s*\}\)/);
assert.match(read("src/app/biohack/page.tsx"), /inventory\.length > 0 \? "schedule" : "manage"/);
assert.match(read("src/lib/i18n/I18nProvider.tsx"), /useEffect\(\(\) => \{\s*const request = \+\+localeRequest\.current/);
assert.match(read("src/components/ChartBodygraph.tsx"), /"DISEÑO"/);
assert.match(read("src/components/share/ShareBodygraphV2.tsx"), /"DISEÑO"/);
assert.match(read("src/app/meet/page.tsx"), /setNatalChart\(/);
assert.match(read("src/app/meet/page.tsx"), /savePendingSoulInvite\(code\)/);

console.log("PASS: assert-audit-p1-p2-fixes");
