/**
 * Regression guard for Play Store pre-launch polish features:
 * #2 Settings support/feedback link + copy email
 * #3 One-time native Morning Reminder nudge after first Move
 * #4 Anonymous client error/crash telemetry -> /admin console
 *
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-prelaunch-polish.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(root, "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

async function loadTs(rel) {
  const tmp = mkdtempSync(join(tmpdir(), "hd-prelaunch-"));
  try {
    const src = stripTypeScriptTypes(read(rel), { mode: "strip" });
    const modPath = join(tmp, "mod.mjs");
    writeFileSync(modPath, src, "utf8");
    return await import(pathToFileURL(modPath).href);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// 1. Unit test supportFeedback.ts
const supportMod = await loadTs("src/lib/supportFeedback.ts");
assert.equal(supportMod.SUPPORT_EMAIL, "baselineapp@proton.me");
const enMailto = supportMod.buildSupportMailtoHref({
  platform: "android_app",
  appVersion: "1.1.0 (2)",
  webBuild: "093a08e",
  locale: "en",
});
assert.ok(enMailto.startsWith("mailto:baselineapp@proton.me?"));
assert.ok(decodeURIComponent(enMailto).includes("Platform: android_app"));
assert.ok(decodeURIComponent(enMailto).includes("App version: 1.1.0 (2)"));
assert.ok(decodeURIComponent(enMailto).includes("Web build: 093a08e"));

const nlMailto = supportMod.buildSupportMailtoHref({
  platform: "ios_app",
  appVersion: "1.1.0 (3)",
  locale: "nl",
});
assert.ok(decodeURIComponent(nlMailto).includes("App-versie: 1.1.0 (3)"));
assert.ok(decodeURIComponent(nlMailto).includes("Taal: nl"));

// 2. Unit test morningReminderNudge.ts
const nudgeMod = await loadTs("src/lib/morningReminderNudge.ts");
assert.equal(
  nudgeMod.shouldShowMorningReminderNudge({
    native: true,
    moveDone: true,
    reminderOn: false,
    permission: "prompt",
    dismissed: false,
  }),
  true,
);
assert.equal(
  nudgeMod.shouldShowMorningReminderNudge({
    native: false,
    moveDone: true,
    reminderOn: false,
    permission: "prompt",
    dismissed: false,
  }),
  false,
);
assert.equal(
  nudgeMod.shouldShowMorningReminderNudge({
    native: true,
    moveDone: false,
    reminderOn: false,
    permission: "prompt",
    dismissed: false,
  }),
  false,
);
assert.equal(
  nudgeMod.shouldShowMorningReminderNudge({
    native: true,
    moveDone: true,
    reminderOn: true,
    permission: "granted",
    dismissed: false,
  }),
  false,
);
assert.equal(
  nudgeMod.shouldShowMorningReminderNudge({
    native: true,
    moveDone: true,
    reminderOn: false,
    permission: "denied",
    dismissed: false,
  }),
  false,
);
assert.equal(
  nudgeMod.shouldShowMorningReminderNudge({
    native: true,
    moveDone: true,
    reminderOn: false,
    permission: "prompt",
    dismissed: true,
  }),
  false,
);

// 3. Unit test clientErrorSanitize.ts
const sanMod = await loadTs("src/lib/clientErrorSanitize.ts");
const sanitized = sanMod.sanitizeClientErrorMessage(
  "Boom for test@example.com with Bearer tok.en_123 at https://hdbaseline.com/transits?secret=abc",
);
assert.ok(!sanitized.includes("test@example.com"));
assert.ok(!sanitized.includes("tok.en_123"));
assert.ok(!sanitized.includes("secret=abc"));
assert.ok(sanitized.includes("[redacted-email]"));
assert.ok(sanitized.includes("Bearer [redacted]"));
assert.equal(sanMod.sanitizeClientErrorMessage("a".repeat(300)).length, 160);
assert.equal(sanMod.sanitizeErrorRoute("https://hdbaseline.com/soul?id=9#love"), "/soul");
assert.equal(sanMod.sanitizeErrorRoute(""), "/");
assert.equal(sanMod.shouldIgnoreClientError("ResizeObserver loop limit exceeded"), true);
assert.equal(sanMod.shouldIgnoreClientError("Script error."), true);
assert.equal(sanMod.shouldIgnoreClientError("TypeError: undefined"), false);

// 4. Wiring checks
const settings = read("src/app/settings/page.tsx");
assert.match(settings, /data-testid="settings-support-link"/);
assert.match(settings, /data-testid="settings-support-copy"/);
assert.match(settings, /buildSupportMailtoHref\(/);

const todayInd = read("src/components/TodayIndication.tsx");
assert.match(todayInd, /data-testid="today-morning-reminder-nudge"/);
assert.match(todayInd, /data-testid="today-morning-reminder-enable"/);
assert.match(todayInd, /data-testid="today-morning-reminder-dismiss"/);
assert.match(todayInd, /readMorningReminderUi\(\)/);
assert.match(todayInd, /enableMorningReminder\(locale\)/);

const errorBoundary = read("src/app/error.tsx");
const globalError = read("src/app/global-error.tsx");
const mobileBridge = read("src/components/MobileBridge.tsx");
const adminPage = read("src/app/admin/page.tsx");
const reporter = read("src/lib/clientErrorReporter.ts");

assert.match(errorBoundary, /reportClientError\(/);
assert.match(globalError, /reportClientError\(/);
assert.match(mobileBridge, /reportClientError\(/);
assert.match(mobileBridge, /addEventListener\("error"/);
assert.match(mobileBridge, /addEventListener\("unhandledrejection"/);
assert.match(adminPage, /data-testid="admin-client-errors"/);
assert.match(reporter, /\/usage\/client-error/);

const usagePy = readRepo("backend/app/usage.py");
const routesPy = readRepo("backend/app/api/routes.py");
const schemasPy = readRepo("backend/app/schemas.py");
assert.match(usagePy, /def compute_client_error_health/);
assert.match(usagePy, /def record_client_error/);
assert.match(usagePy, /"client_errors": compute_client_error_health\(db\)/);
assert.match(routesPy, /@router\.post\("\/usage\/client-error", status_code=204\)/);
assert.match(schemasPy, /class UsageClientErrorIn/);
assert.match(schemasPy, /class AdminClientErrorHealthOut/);

// 5. EN/NL i18n parity and copy hygiene
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

function extractMap(src) {
  const m = new Map();
  const re = /^\s*["']([^"']+)["']:\s*(?:"((?:\\"|[^"])*)"|'((?:\\'|[^'])*)'),?\s*$/gm;
  let hit;
  while ((hit = re.exec(src))) m.set(hit[1], hit[2] ?? hit[3] ?? "");
  return m;
}
const enMap = extractMap(en);
const nlMap = extractMap(nl);

const keys = [
  "settings.supportTitle",
  "settings.supportSub",
  "settings.supportCopy",
  "settings.supportCopied",
  "today.reminderNudge.title",
  "today.reminderNudge.body",
  "today.reminderNudge.enable",
  "today.reminderNudge.notNow",
  "today.reminderNudge.enabled",
  "today.reminderNudge.denied",
];
for (const k of keys) {
  assert.ok(enMap.has(k), `EN missing ${k}`);
  assert.ok(nlMap.has(k), `NL missing ${k}`);
  assert.doesNotMatch(enMap.get(k), /\b(free|gratis|kosteloos)\b/i);
  assert.doesNotMatch(nlMap.get(k), /\b(free|gratis|kosteloos)\b/i);
  assert.doesNotMatch(enMap.get(k), /[\u2013\u2014]/);
  assert.doesNotMatch(nlMap.get(k), /[\u2013\u2014]/);
  assert.doesNotMatch(nlMap.get(k), /\b(u|uw|uzelf)\b/i);
  assert.doesNotMatch(nlMap.get(k), /zonnevlecht/i);
}

// Avoid Set spread & bad Tailwind slash opacity in new/edited files
const BAD_OPACITY = /\b(?:bg|border|ring)-(?:elevated|canvas|sunken|border|growth|energy|danger)\/\d+/;
for (const [name, src] of [
  ["supportFeedback.ts", read("src/lib/supportFeedback.ts")],
  ["morningReminderNudge.ts", read("src/lib/morningReminderNudge.ts")],
  ["clientErrorSanitize.ts", read("src/lib/clientErrorSanitize.ts")],
  ["clientErrorReporter.ts", reporter],
  ["admin/page.tsx", adminPage],
]) {
  assert.doesNotMatch(src, BAD_OPACITY, `${name} avoids slash-opacity CSS-var utilities`);
  assert.doesNotMatch(src, /[\u2013\u2014]/, `${name} avoids em/en dashes`);
}

const keySet = (src) => new Set([...src.matchAll(/^\s*["']([^"']+)["']\s*:/gm)].map((m) => m[1]));
assert.equal(keySet(en).size, keySet(nl).size, "EN/NL key count parity");

console.log(`PASS assert-prelaunch-polish (${keys.length} keys, EN/NL parity=${keySet(en).size})`);
