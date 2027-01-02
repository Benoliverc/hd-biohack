/**
 * Morning Move local notification: native Settings opt-in, 08:00 daily on schedule,
 * English and Dutch copy, no exact alarm permission.
 * Run: npx tsx scripts/assert-morning-move-notification.mjs
 */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

function valueFor(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const m = src.match(re);
  return m ? m[2] : null;
}

function fnBody(src, name) {
  const start = src.indexOf(`export async function ${name}`);
  assert.ok(start >= 0, `${name} exists`);
  const next = src.indexOf("\nexport ", start + 1);
  return src.slice(start, next === -1 ? src.length : next);
}

const EM = "\u2014";
const EN_DASH = "\u2013";

const COPY = {
  en: {
    "settings.morningReminderTitle": "Morning reminder",
    "settings.morningReminderToggle": "Remind me at 08:00",
    "settings.morningReminderHelp":
      "One notification each morning in your device timezone, when today's Move is ready. Only in the Baseline app.",
    "settings.morningReminderDenied":
      "Notifications are off for Baseline. Allow them in your phone's settings to get the morning reminder.",
    "settings.morningReminderNotificationTitle": "Your Move is ready",
    "settings.morningReminderNotificationBody": "Open Today to see today's Move.",
  },
  nl: {
    "settings.morningReminderTitle": "Ochtendherinnering",
    "settings.morningReminderToggle": "Herinner me om 08:00",
    "settings.morningReminderHelp":
      "Eén melding per ochtend in de tijdzone van je apparaat, wanneer je Move van vandaag klaarstaat. Alleen in de Baseline-app.",
    "settings.morningReminderDenied":
      "Meldingen staan uit voor Baseline. Sta ze toe in de instellingen van je telefoon om de ochtendherinnering te krijgen.",
    "settings.morningReminderNotificationTitle": "Je Move staat klaar",
    "settings.morningReminderNotificationBody": "Open Today om je Move van vandaag te zien.",
  },
};

const pkg = read("package.json");
assert.match(
  pkg,
  /"assert:morning-move-notification": "npx tsx scripts\/assert-morning-move-notification\.mjs"/,
);
assert.match(pkg, /"@capacitor\/local-notifications": "8\.2\.1"/);
assert.doesNotMatch(pkg, /"@capacitor\/local-notifications":\s*"[^"]*9/);
assert.doesNotMatch(pkg, /@capacitor\/push-notifications/);

const lock = read("package-lock.json");
assert.match(lock, /"node_modules\/@capacitor\/local-notifications"/);
assert.match(lock, /"version": "8\.2\.1"/);
assert.doesNotMatch(
  lock.slice(lock.indexOf('"node_modules/@capacitor/local-notifications"'), lock.indexOf('"node_modules/@capacitor/local-notifications"') + 400),
  /"version": "9\./,
);

const {
  MORNING_REMINDER_ID,
  MORNING_REMINDER_HOUR,
  MORNING_REMINDER_MINUTE,
  MORNING_REMINDER_ROUTE,
  morningReminderSchedule,
  morningReminderToggleOn,
  morningReminderShowsDenied,
  planMorningReminderSync,
  planMorningReminderEnable,
  shouldOpenTodayFromReminderAction,
  normalizeMorningReminderPermission,
} = await import("../src/lib/morningReminder.ts");

assert.equal(MORNING_REMINDER_ID, 800);
assert.equal(MORNING_REMINDER_HOUR, 8);
assert.equal(MORNING_REMINDER_MINUTE, 0);
assert.equal(MORNING_REMINDER_ROUTE, "/transits");

const schedule = morningReminderSchedule();
assert.deepEqual(schedule, {
  on: { hour: 8, minute: 0 },
  allowWhileIdle: true,
});
assert.equal(Object.hasOwn(schedule, "at"), false);
assert.equal(Object.hasOwn(schedule, "repeats"), false);
assert.equal(Object.hasOwn(schedule, "every"), false);

assert.equal(normalizeMorningReminderPermission("granted"), "granted");
assert.equal(normalizeMorningReminderPermission("denied"), "denied");
assert.equal(normalizeMorningReminderPermission("prompt"), "prompt");
assert.equal(normalizeMorningReminderPermission("prompt-with-rationale"), "prompt");

assert.equal(morningReminderToggleOn(true, "granted"), true);
assert.equal(morningReminderToggleOn(true, "denied"), false);
assert.equal(morningReminderToggleOn(true, "prompt"), false);
assert.equal(morningReminderToggleOn(false, "granted"), false);
assert.equal(morningReminderShowsDenied("denied"), true);
assert.equal(morningReminderShowsDenied("granted"), false);
assert.equal(morningReminderShowsDenied("prompt"), false);

const base = { native: true, preferenceOn: true, signedIn: true, permission: "granted" };
assert.equal(planMorningReminderSync(base), "schedule");
assert.equal(planMorningReminderSync({ ...base, native: false }), "skip");
assert.equal(planMorningReminderSync({ ...base, preferenceOn: false }), "cancel");
assert.equal(planMorningReminderSync({ ...base, signedIn: false }), "cancel");
assert.equal(planMorningReminderSync({ ...base, permission: "denied" }), "cancel");
assert.equal(planMorningReminderSync({ ...base, permission: "prompt" }), "cancel");
assert.deepEqual(planMorningReminderEnable("granted"), { preferenceOn: true, schedule: true });
assert.deepEqual(planMorningReminderEnable("denied"), { preferenceOn: false, schedule: false });
assert.deepEqual(planMorningReminderEnable("prompt"), { preferenceOn: false, schedule: false });

assert.equal(shouldOpenTodayFromReminderAction({ actionId: "tap", notificationId: 800 }), true);
assert.equal(shouldOpenTodayFromReminderAction({ actionId: undefined, notificationId: 800 }), true);
assert.equal(shouldOpenTodayFromReminderAction({ actionId: "dismiss", notificationId: 800 }), false);
assert.equal(shouldOpenTodayFromReminderAction({ actionId: "tap", notificationId: 1 }), false);

const reminder = read("src/lib/morningReminder.ts");
const settings = read("src/app/settings/page.tsx");
const bridge = read("src/components/MobileBridge.tsx");
const store = read("src/lib/store.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");

for (const [locale, table] of Object.entries(COPY)) {
  const src = locale === "en" ? en : nl;
  for (const [key, value] of Object.entries(table)) {
    assert.equal(valueFor(src, key), value, `${locale} ${key}`);
    assert.equal(value.includes(EM), false, `${key} em dash`);
    assert.equal(value.includes(EN_DASH), false, `${key} en dash`);
  }
}
assert.match(COPY.nl["settings.morningReminderHelp"], /\bje\b/);
assert.match(COPY.nl["settings.morningReminderNotificationBody"], /\bje\b/);
assert.match(COPY.nl["settings.morningReminderNotificationTitle"], /Move/);
assert.match(COPY.nl["settings.morningReminderNotificationBody"], /Today/);
assert.match(COPY.nl["settings.morningReminderNotificationBody"], /Move/);
assert.doesNotMatch(COPY.nl["settings.morningReminderNotificationTitle"], /Zet|beweging|Vandaag/i);
assert.doesNotMatch(COPY.nl["settings.morningReminderNotificationBody"], /\bVandaag\b/);

for (const rel of ["de.ts", "fr.ts"]) {
  const src = read(`src/lib/i18n/messages/${rel}`);
  assert.equal(src.includes("morningReminder"), false, `${rel} stays free of morning reminder copy`);
}
const esMsg = read("src/lib/i18n/messages/es.ts");
for (const key of ["settings.morningReminderTitle", "settings.morningReminderNotificationBody"]) {
  const esVal = valueFor(esMsg, key);
  assert.ok(esVal && esVal.length > 0, `es ${key} must be present`);
  assert.equal(esVal.includes(EM), false, `es ${key} em dash`);
  assert.equal(esVal.includes(EN_DASH), false, `es ${key} en dash`);
}

for (const [name, src] of [
  ["morningReminder.ts", reminder],
  ["settings/page.tsx", settings],
  ["MobileBridge.tsx", bridge],
]) {
  assert.equal(src.includes(EM), false, `${name} has an em dash`);
  assert.equal(src.includes(EN_DASH), false, `${name} has an en dash`);
}

assert.match(reminder, /Capacitor\.isNativePlatform\(\)/);
assert.match(reminder, /schedule:\s*morningReminderSchedule\(\)/);
assert.doesNotMatch(reminder, /changeExactNotificationSetting/);
assert.doesNotMatch(reminder, /SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM/);
assert.doesNotMatch(fnBody(reminder, "syncMorningReminder"), /requestPermissions/);
assert.doesNotMatch(fnBody(reminder, "readMorningReminderUi"), /requestPermissions/);
assert.doesNotMatch(fnBody(reminder, "cancelMorningReminderForSignOut"), /requestPermissions|writePreference|Preferences\.set/);
assert.match(fnBody(reminder, "enableMorningReminder"), /requestPermissions/);
assert.match(fnBody(reminder, "enableMorningReminder"), /checkPermissions/);
assert.match(fnBody(reminder, "disableMorningReminder"), /writePreference\(false\)/);
assert.match(fnBody(reminder, "syncMorningReminder"), /checkPermissions/);
assert.match(reminder, /MORNING_REMINDER_ROUTE/);
assert.doesNotMatch(reminder, /repeats\s*:/);
assert.doesNotMatch(reminder, /\bevery\s*:/);

const tz = settings.indexOf('data-testid="settings-timezone"');
const card = settings.indexOf('data-testid="settings-morning-reminder"');
const account = settings.indexOf('data-testid="settings-account"');
assert.ok(tz >= 0 && card > tz && account > card, "Morning reminder sits after Timezone and before Account");
assert.match(settings, /\{showMorningReminder && \(/);
assert.match(settings, /if \(!Capacitor\.isNativePlatform\(\)\) return;/);
assert.match(settings, /useState\(false\)/);
assert.match(settings, /enableMorningReminder\(locale\)/);
assert.match(settings, /disableMorningReminder\(\)/);
assert.match(settings, /syncMorningReminder\(\{ locale: next, signedIn: true \}\)/);
assert.match(settings, /syncMorningReminder\(\{ locale: previous, signedIn: true \}\)/);
assert.match(settings, /data-testid="settings-morning-reminder-toggle"/);
assert.match(settings, /role="switch"/);
assert.match(settings, /data-testid="settings-morning-reminder-denied"/);
assert.match(settings, /t\("settings\.morningReminderDenied"\)/);
assert.match(settings, /min-h-11/);
assert.doesNotMatch(settings, /requestPermissions/);

assert.match(bridge, /if \(!Capacitor\.isNativePlatform\(\)\) return;/);
assert.match(bridge, /syncMorningReminder/);
assert.match(bridge, /listenForMorningReminderTap/);
assert.match(bridge, /appStateChange/);
assert.match(bridge, /visibilitychange/);
assert.match(bridge, /router\.push\("\/transits"\)/);
assert.match(bridge, /if \(!sessionReady\) return;/);
assert.doesNotMatch(bridge, /requestPermissions/);

assert.match(store, /cancelMorningReminderForSignOut/);
assert.doesNotMatch(store, /requestPermissions|enableMorningReminder/);

assert.doesNotMatch(read("src/app/transits/page.tsx"), /morningReminder|local-notifications/);
assert.doesNotMatch(read("src/lib/deviceTimezone.ts"), /morningReminder|local-notifications/);
assert.doesNotMatch(read("src/lib/useDeviceTimezoneSync.ts"), /morningReminder|local-notifications/);
assert.equal(
  valueFor(en, "settings.timezoneHelp"),
  "Used for Today\u2019s Move, Protocols, and your daily progress: resets at 04:00 in your device timezone.",
);
assert.equal(
  valueFor(en, "settings.subtitle"),
  "Your name, language, Mind style, appearance, and account.",
);

const config = read("capacitor.config.ts");
assert.match(config, /smallIcon:\s*"ic_stat_baseline"/);
assert.doesNotMatch(config, /PushNotifications|exactAlarm|SCHEDULE_EXACT_ALARM/);

const gradle = read("android/app/capacitor.build.gradle");
const settingsGradle = read("android/capacitor.settings.gradle");
const packageSwift = read("ios/App/CapApp-SPM/Package.swift");
assert.match(gradle, /capacitor-local-notifications/);
assert.match(settingsGradle, /capacitor-local-notifications/);
assert.match(settingsGradle, /@capacitor\/local-notifications\/android/);
assert.match(packageSwift, /CapacitorLocalNotifications/);
assert.match(packageSwift, /@capacitor\/local-notifications/);

const appManifest = read("android/app/src/main/AndroidManifest.xml");
assert.doesNotMatch(appManifest, /SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM/);
const plist = read("ios/App/App/Info.plist");
assert.doesNotMatch(plist, /remote-notification|UIBackgroundModes|NSUserNotifications/);
assert.doesNotMatch(read("ios/App/App/AppDelegate.swift"), /UNUserNotificationCenter|registerForRemoteNotifications/);

const icon = read("android/app/src/main/res/drawable/ic_stat_baseline.xml");
assert.match(icon, /#FFFFFFFF|#FFFFFF/);
assert.doesNotMatch(icon, /SCHEDULE_EXACT_ALARM/);
assert.equal(icon.includes(EM) || icon.includes(EN_DASH), false);

const pluginManifestPath = "node_modules/@capacitor/local-notifications/android/src/main/AndroidManifest.xml";
assert.ok(existsSync(resolve(root, pluginManifestPath)), "plugin manifest installed");
const pluginManifest = read(pluginManifestPath);
assert.match(pluginManifest, /POST_NOTIFICATIONS/);
assert.match(pluginManifest, /RECEIVE_BOOT_COMPLETED/);
assert.match(pluginManifest, /WAKE_LOCK/);
assert.match(pluginManifest, /LocalNotificationRestoreReceiver/);
assert.match(pluginManifest, /BOOT_COMPLETED/);
assert.doesNotMatch(pluginManifest, /SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM/);

const pluginPkg = read("node_modules/@capacitor/local-notifications/package.json");
assert.match(pluginPkg, /"version": "8\.2\.1"/);
assert.doesNotMatch(pluginPkg, /"version": "9\./);

console.log("PASS assert-morning-move-notification");
