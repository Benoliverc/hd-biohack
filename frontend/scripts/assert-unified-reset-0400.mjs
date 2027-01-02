/**
 * Unit + static wiring guards for the unified 04:00 AM Baseline day reset,
 * rolling Last 7 days in Protocols, and Admin Overview 7d label alignment.
 * Pure Node 22 ESM, zero external deps.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(frontendRoot, "..");
const readFrontend = (rel) => readFileSync(resolve(frontendRoot, rel), "utf8");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

const tzMod = await import("../src/lib/timezone.ts");
const pcMod = await import("../src/lib/protocolCompletions.ts");

const {
  NOVELTY_BUCKET_HOUR,
  msUntilNextRollover,
  nextNoveltyReset,
  noveltyDayKey,
  zonedWallTime,
} = tzMod;
const {
  BASELINE_RESET_HOUR,
  baselineDayKeyInZone,
  rollingDayKeysEndingAt,
  rollingLast7DayKeysInZone,
  weekdayLetterForDayKey,
} = pcMod;

// 1. Unified reset hour constants
assert.equal(NOVELTY_BUCKET_HOUR, 4, "NOVELTY_BUCKET_HOUR must be 4");
assert.equal(BASELINE_RESET_HOUR, 4, "BASELINE_RESET_HOUR must be 4");

// 2. noveltyDayKey and baselineDayKeyInZone agree across key wall-clock instants & DST
const cases = [
  // Asia/Hong_Kong (UTC+8, no DST)
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 0, mi: 0, expected: "2026-12-31" },
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 1, mi: 30, expected: "2026-12-31" },
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 3, mi: 59, expected: "2026-12-31" },
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 4, mi: 0, expected: "2027-01-01" },
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 6, mi: 30, expected: "2027-01-01" },
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 7, mi: 0, expected: "2027-01-01" },
  { zone: "Asia/Hong_Kong", y: 2027, m: 1, d: 1, h: 23, mi: 59, expected: "2027-01-01" },

  // Europe/Amsterdam (EU spring forward 2026-03-29 02:00 -> 03:00)
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 0, mi: 0, expected: "2026-03-28" },
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 1, mi: 30, expected: "2026-03-28" },
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 3, mi: 59, expected: "2026-03-28" },
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 4, mi: 0, expected: "2026-03-29" },
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 6, mi: 30, expected: "2026-03-29" },
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 7, mi: 0, expected: "2026-03-29" },
  { zone: "Europe/Amsterdam", y: 2026, m: 3, d: 29, h: 23, mi: 59, expected: "2026-03-29" },

  // America/New_York (US spring forward 2026-03-08 02:00 -> 03:00)
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 0, mi: 0, expected: "2026-03-07" },
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 1, mi: 30, expected: "2026-03-07" },
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 3, mi: 59, expected: "2026-03-07" },
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 4, mi: 0, expected: "2026-03-08" },
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 6, mi: 30, expected: "2026-03-08" },
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 7, mi: 0, expected: "2026-03-08" },
  { zone: "America/New_York", y: 2026, m: 3, d: 8, h: 23, mi: 59, expected: "2026-03-08" },

  // America/New_York (US fall back 2026-11-01 02:00 -> 01:00)
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 0, mi: 0, expected: "2026-10-31" },
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 1, mi: 30, expected: "2026-10-31" },
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 3, mi: 59, expected: "2026-10-31" },
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 4, mi: 0, expected: "2026-11-01" },
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 6, mi: 30, expected: "2026-11-01" },
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 7, mi: 0, expected: "2026-11-01" },
  { zone: "America/New_York", y: 2026, m: 11, d: 1, h: 23, mi: 59, expected: "2026-11-01" },
];

for (const c of cases) {
  const instant = zonedWallTime(c.zone, c.y, c.m, c.d, c.h, c.mi);
  const label = `${c.zone} ${c.y}-${c.m}-${c.d} ${String(c.h).padStart(2, "0")}:${String(c.mi).padStart(2, "0")}`;
  assert.equal(noveltyDayKey(c.zone, instant), c.expected, `noveltyDayKey mismatch at ${label}`);
  assert.equal(
    baselineDayKeyInZone(c.zone, instant),
    c.expected,
    `baselineDayKeyInZone mismatch at ${label}`,
  );
}

// 3. nextNoveltyReset and msUntilNextRollover target 04:00 local time
const before04 = zonedWallTime("Asia/Hong_Kong", 2027, 1, 1, 3, 45);
const resetSameMorning = nextNoveltyReset("Asia/Hong_Kong", before04);
assert.equal(resetSameMorning.toISOString(), zonedWallTime("Asia/Hong_Kong", 2027, 1, 1, 4, 0).toISOString());
assert.equal(msUntilNextRollover("Asia/Hong_Kong", before04), 15 * 60_000 + 1_500);

const at04 = zonedWallTime("Asia/Hong_Kong", 2027, 1, 1, 4, 0);
const resetNextMorning = nextNoveltyReset("Asia/Hong_Kong", at04);
assert.equal(resetNextMorning.toISOString(), zonedWallTime("Asia/Hong_Kong", 2027, 1, 2, 4, 0).toISOString());
assert.equal(msUntilNextRollover("Asia/Hong_Kong", at04), 24 * 60 * 60_000 + 1_500);

const euSpringBefore = zonedWallTime("Europe/Amsterdam", 2026, 3, 29, 1, 30);
assert.equal(
  nextNoveltyReset("Europe/Amsterdam", euSpringBefore).toISOString(),
  zonedWallTime("Europe/Amsterdam", 2026, 3, 29, 4, 0).toISOString(),
);
// 01:30 CET -> 04:00 CEST is only 1.5 real hours because 02:00 jumps to 03:00
assert.equal(msUntilNextRollover("Europe/Amsterdam", euSpringBefore), 90 * 60_000 + 1_500);

// 4. Rolling Last 7 days helpers + weekday letters
assert.deepEqual(rollingDayKeysEndingAt("2027-01-04", 7), [
  "2026-12-29",
  "2026-12-30",
  "2026-12-31",
  "2027-01-01",
  "2027-01-02",
  "2027-01-03",
  "2027-01-04",
]);

const mon0200 = zonedWallTime("Asia/Hong_Kong", 2027, 1, 4, 2, 0);
const mon0400 = zonedWallTime("Asia/Hong_Kong", 2027, 1, 4, 4, 0);
assert.equal(rollingLast7DayKeysInZone("Asia/Hong_Kong", mon0200)[6], "2027-01-03");
assert.equal(rollingLast7DayKeysInZone("Asia/Hong_Kong", mon0400)[6], "2027-01-04");

// 2027-01-03 is Sunday, 2027-01-04 is Monday, 2027-01-08 is Friday
assert.equal(weekdayLetterForDayKey("2027-01-03", "en"), "S");
assert.equal(weekdayLetterForDayKey("2027-01-03", "nl"), "Z");
assert.equal(weekdayLetterForDayKey("2027-01-04", "en"), "M");
assert.equal(weekdayLetterForDayKey("2027-01-04", "nl"), "M");
assert.equal(weekdayLetterForDayKey("2027-01-08", "en"), "F");
assert.equal(weekdayLetterForDayKey("2027-01-08", "nl"), "V");
assert.equal(weekdayLetterForDayKey("2027-01-09", "nl"), "Z");

// 5. Static wiring checks across backend & frontend
const noveltyPy = readRepo("backend/app/checkin/novelty.py");
assert.match(noveltyPy, /BUCKET_HOUR\s*=\s*4\b/, "backend BUCKET_HOUR must be 4");

const routesPy = readRepo("backend/app/api/routes.py");
assert.match(
  routesPy,
  /def _account_today\([^)]*\)\s*->\s*date:\s*\n(?:\s*"""[\s\S]*?"""\s*\n)?\s*return hkt_today\(_account_tz_name\(user\)\)/,
  "routes._account_today must delegate to hkt_today(_account_tz_name(user))",
);

for (const page of [
  "src/app/transits/page.tsx",
  "src/app/biohack/page.tsx",
  "src/app/page.tsx",
  "src/app/profile/page.tsx",
]) {
  assert.match(readFrontend(page), /useBaselineDayClock\(/, `${page} must wire useBaselineDayClock`);
}

const apiTs = readFrontend("src/lib/api.ts");
assert.match(apiTs, /export function invalidateDayRolloverCaches\(/, "api.ts must export invalidateDayRolloverCaches");
assert.match(apiTs, /transitsToday:\$\{opts\?\.dayKey \?\? ""\}:\$\{qs\}/, "transitsToday cache key must include dayKey");
assert.match(apiTs, /transitsUpcoming:\$\{opts\?\.dayKey \?\? ""\}:\$\{qs\}/, "transitsUpcoming cache key must include dayKey");
assert.match(apiTs, /protocol:\$\{opts\?\.dayKey \?\? ""\}:\$\{userId\}:/, "protocol cache key must include dayKey");

const skyAhead = readFrontend("src/components/TodaySkyAhead.tsx");
assert.match(skyAhead, /contextKey[\s\S]*noveltyDay/, "TodaySkyAhead contextKey must include noveltyDay");

const biohackPage = readFrontend("src/app/biohack/page.tsx");
assert.match(biohackPage, /rollingDayKeysEndingAt\(/, "biohack/page.tsx must use rollingDayKeysEndingAt");
assert.match(biohackPage, /weekdayLetterForDayKey\(/, "biohack/page.tsx must use weekdayLetterForDayKey");
assert.doesNotMatch(biohackPage, /weekDayKeysInZone/, "biohack/page.tsx must not use weekDayKeysInZone");

const adminPage = readFrontend("src/app/admin/page.tsx");
assert.match(adminPage, /last 7d/, "admin/page.tsx must label Overview window as last 7d");
assert.match(adminPage, /vs prior 7d/, "admin/page.tsx must label Overview delta as vs prior 7d");

const enTs = readFrontend("src/lib/i18n/messages/en.ts");
const nlTs = readFrontend("src/lib/i18n/messages/nl.ts");
const esTs = readFrontend("src/lib/i18n/messages/es.ts");
assert.match(enTs, /'settings\.timezoneHelp':[^\n]*04:00/, "en.ts timezoneHelp must mention 04:00");
assert.match(nlTs, /'settings\.timezoneHelp':[^\n]*04:00/, "nl.ts timezoneHelp must mention 04:00");
assert.match(enTs, /'page\.protocols\.thisWeek':\s*'Last 7 days'/, "en.ts page.protocols.thisWeek must be Last 7 days");
assert.match(nlTs, /'page\.protocols\.thisWeek':\s*'Laatste 7 dagen'/, "nl.ts page.protocols.thisWeek must be Laatste 7 dagen");

// 6. Group 1, 2, and 3 unit checks (pure Node 22)
const { resetsInParts } = tzMod;
const { toggleCompletion } = pcMod;
const utc0210 = zonedWallTime("UTC", 2027, 1, 1, 2, 10);
assert.deepEqual(resetsInParts(utc0210, "UTC"), { kind: "hours", n: 2 }, "resetsInParts at 110m must report ~2 hours");
const utc0245 = zonedWallTime("UTC", 2027, 1, 1, 2, 45);
assert.deepEqual(resetsInParts(utc0245, "UTC"), { kind: "aboutAnHour" }, "resetsInParts at 75m must report about an hour");

// toggleCompletion unchecks timed lead in one tap when stored label is in altLabels (EN -> NL)
const toggledOff = toggleCompletion(
  { "lead:morning": { done: true, label: "Morning: Magnesium", kind: "baseline" } },
  "lead:morning",
  { label: "Ochtend: Magnesium", kind: "baseline", altLabels: ["Morning: Magnesium", "Ochtend: Magnesium"] },
);
assert.equal(toggledOff["lead:morning"].done, false, "EN->NL toggleCompletion must uncheck on first tap");

// 7. Group 1, 2, and 3 static wiring checks
const homePage = readFrontend("src/app/page.tsx");
assert.match(homePage, /if \(hour < 4\) return "evening"/, "Home daypartInZone must stay evening before 04:00");
assert.match(homePage, /formatHomeDate\(locale,\s*zone,\s*new Date\(\),\s*baselineDayKey\)/, "Home must format date from baselineDayKey");

const useHomeLive = readFrontend("src/lib/useHomeLive.ts");
assert.match(useHomeLive, /yesterdayLeadFingerprint:\s*yFp/, "useHomeLive must pass yesterdayLeadFingerprint");

assert.match(apiTs, /"patterns:"/, "invalidateDayRolloverCaches must invalidate patterns:");
assert.doesNotMatch(apiTs, /"experimentPatterns:"/, "api.ts must not use typo experimentPatterns:");
assert.match(apiTs, /clearProtocolStackCaches\(\)/, "api.ts mutations must clear protocolStackCache");

const storeTs = readFrontend("src/lib/store.tsx");
assert.match(storeTs, /hd-biohack:protocol-done:v1:/, "purgeUserLocalCaches must clear protocol-done v1");
assert.match(storeTs, /hd-biohack:protocol-done:v2:/, "purgeUserLocalCaches must clear protocol-done v2");
assert.match(storeTs, /hd-biohack:protocol-dial:/, "purgeUserLocalCaches must clear protocol-dial");

const tzSync = readFrontend("src/lib/useDeviceTimezoneSync.ts");
assert.match(tzSync, /appStateChange/, "useDeviceTimezoneSync must listen to Capacitor appStateChange");

const settingsPage = readFrontend("src/app/settings/page.tsx");
assert.match(
  settingsPage,
  /user\?\.preferred_timezone\?\.trim\(\)\s*\|\|\s*deviceTz/,
  "settings displayTz must prefer saved preferred_timezone",
);

const profilePage = readFrontend("src/app/profile/page.tsx");
assert.match(profilePage, /setSkyRefreshNonce/, "profile page must bump skyRefreshNonce on in-place update");

assert.match(skyAhead, /tomorrowForecast\([^)]*,\s*locale\)/, "TodaySkyAhead must pass locale to tomorrowForecast");
assert.match(enTs, /"today\.ahead\.next7Days":\s*"Next 6 days"/, "en.ts next7Days card heading must say Next 6 days");
assert.match(nlTs, /"today\.ahead\.next7Days":\s*"Komende 6 dagen"/, "nl.ts next7Days card heading must say Komende 6 dagen");
assert.match(enTs, /'gate\.weekTweaks':\s*"Daily transit tweaks/, "en.ts gate.weekTweaks must say daily");
assert.match(nlTs, /'gate\.weekTweaks':\s*'Dagelijkse aanpassingen/, "nl.ts gate.weekTweaks must say daily");
assert.doesNotMatch(esTs, /page\.protocols\.[^']*'[^']*esta semana/, "es.ts page.protocols must not say esta semana");

const cupboard = readFrontend("src/components/protocols/ProtocolsCupboardTab.tsx");
assert.match(cupboard, /it\.is_usual === true/, "Cupboard Schedule must separate usual items from occasional");
assert.match(cupboard, /usual\.notUsual/, "Cupboard Schedule must render occasional items under notUsual");

const mainPy = readRepo("backend/app/main.py");
assert.match(mainPy, /"\/transits\/"/, "backend main.py must include /transits/ in _NO_STORE_PREFIXES");
assert.doesNotMatch(routesPy, /\bdate\.today\(\)/, "routes.py must not call server UTC date.today()");

const rxPy = readRepo("backend/app/checkin/prescription.py");
assert.match(rxPy, /row_day >= day_key/, "prescription._history_rates must exclude day >= day_key");

const authPy = readRepo("backend/app/session_auth.py");
assert.match(authPy, /_rate_windows/, "session_auth.py must track per-key rate limit windows");

const usagePy = readRepo("backend/app/usage.py");
assert.match(usagePy, /d7_eligible/, "usage.py must gate Return D7 on mature cohort eligibility");
assert.match(usagePy, /"active_users":\s*len\(active_users_set\)/, "usage.py _aggregate_rows must return unified active_users");
assert.match(usagePy, /if uid is not None and uid in seed_ids:\s*\n\s*continue/, "usage.py _aggregate_rows must exclude seed_ids from all counts");

console.log("OK: unified 04:00 reset, rolling Last 7 days, Group 1/2/3 fixes, and Admin metrics verified.");
