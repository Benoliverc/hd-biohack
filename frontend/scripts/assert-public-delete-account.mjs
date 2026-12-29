/**
 * Public /delete-account page. Signed-out visitors can open it.
 * Run: npx tsx scripts/assert-public-delete-account.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

function valueFor(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const match = src.match(re);
  return match ? match[2] : null;
}

const page = read("src/app/delete-account/page.tsx");
const privacy = read("src/app/privacy/page.tsx");
const gate = read("src/components/AuthGate.tsx");
const middleware = read("src/middleware.ts");
const settingsDelete = read("src/app/settings/delete-account/page.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const pkg = JSON.parse(read("package.json"));

assert.match(page, /data-testid="public-delete-account-page"/);
assert.match(page, /max-w-prose space-y-6/);
assert.match(page, /type-title text-fg/);
assert.match(page, /t\("deleteAccount\.public\.title"\)/);
assert.match(page, /t\("deleteAccount\.public\.intro"\)/);
assert.match(page, /t\("settings\.deleteAccountHelp"\)/);
assert.match(page, /href="\/privacy"/);
assert.match(page, /href="\/settings\/delete-account"/);
assert.match(page, /mailto:\$\{SUPPORT_EMAIL\}/);
assert.match(page, /baselineapp@proton\.me/);
assert.doesNotMatch(page, /plain language/i);
assert.doesNotMatch(page, /[\u2013\u2014]/);

assert.match(
  gate,
  /PUBLIC_PATHS = new Set\(\["\/login", "\/reset-password", "\/privacy", "\/delete-account"\]\)/
);
assert.match(middleware, /matcher:\s*"\/"/);
assert.doesNotMatch(middleware, /delete-account/);

const choicesAt = privacy.indexOf("privacy.choicesTitle");
const linkAt = privacy.indexOf('href="/delete-account"');
const nextSectionAt = privacy.indexOf("privacy.hdNote");
assert.ok(choicesAt >= 0 && linkAt > choicesAt && linkAt < nextSectionAt);
assert.match(privacy, /privacy\.choicesBody/);
assert.match(privacy, /t\("privacy\.deleteAccountLink"\)/);
assert.equal(privacy.split('href="/delete-account"').length - 1, 1);

assert.match(settingsDelete, /t\("settings\.deleteAccountHelp"\)/);
assert.doesNotMatch(settingsDelete, /href="\/delete-account"/);

const keys = [
  "privacy.deleteAccountLink",
  "deleteAccount.public.title",
  "deleteAccount.public.intro",
  "deleteAccount.public.signInTitle",
  "deleteAccount.public.signInBody",
  "deleteAccount.public.openScreen",
  "deleteAccount.public.emailTitle",
  "deleteAccount.public.emailBody",
  "deleteAccount.public.removesTitle",
];

for (const key of keys) {
  const enValue = valueFor(en, key);
  const nlValue = valueFor(nl, key);
  assert.ok(enValue && enValue.trim(), `en missing ${key}`);
  assert.ok(nlValue && nlValue.trim(), `nl missing ${key}`);
  assert.doesNotMatch(enValue, /[\u2013\u2014]/, `en dash in ${key}`);
  assert.doesNotMatch(nlValue, /[\u2013\u2014]/, `nl dash in ${key}`);
  assert.doesNotMatch(enValue, /plain language/i);
  assert.doesNotMatch(nlValue, /plain language/i);
  assert.doesNotMatch(nlValue, /\b(u|uw|U)\b/);
}

assert.match(valueFor(en, "deleteAccount.public.intro"), /Baseline/);
assert.match(valueFor(en, "deleteAccount.public.intro"), /HD Baseline/);
assert.match(valueFor(nl, "deleteAccount.public.intro"), /Baseline/);
assert.match(valueFor(nl, "deleteAccount.public.intro"), /HD Baseline/);
assert.match(valueFor(en, "deleteAccount.public.signInBody"), /Settings/);
assert.match(valueFor(en, "deleteAccount.public.signInBody"), /Delete account/);
assert.match(valueFor(nl, "deleteAccount.public.signInBody"), /Instellingen/);
assert.match(valueFor(nl, "deleteAccount.public.signInBody"), /Account verwijderen/);
assert.match(valueFor(en, "deleteAccount.public.emailBody"), /baselineapp@proton\.me/);
assert.match(valueFor(nl, "deleteAccount.public.emailBody"), /baselineapp@proton\.me/);
assert.match(valueFor(nl, "deleteAccount.public.emailBody"), /\bje\b/);
assert.match(
  valueFor(en, "settings.deleteAccountHelp"),
  /charts, kit, protocols, completions, sessions, and history/
);
assert.match(valueFor(en, "settings.deleteAccountHelp"), /cannot be undone/);
assert.equal(
  valueFor(en, "privacy.choicesBody"),
  "You can sign out anytime. You can change your password or permanently delete your account in Settings. For other help, email baselineapp@proton.me."
);

assert.equal(
  pkg.scripts["assert:public-delete-account"],
  "npx tsx scripts/assert-public-delete-account.mjs"
);

console.log("assert-public-delete-account PASS");
