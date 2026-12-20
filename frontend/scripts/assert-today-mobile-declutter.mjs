/**
 * Today mobile declutter: stacked done block, note toggle, Settings Plan and Sign out.
 * Run: npx tsx scripts/assert-today-mobile-declutter.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function catalogValue(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const m = src.match(re);
  assert.ok(m, `missing catalog key ${key}`);
  return m[2];
}

const todayInd = read("src/components/TodayIndication.tsx");
const header = read("src/components/Header.tsx");
const settings = read("src/app/settings/page.tsx");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const pkg = read("package.json");

assert.equal(
  pkg.split('"assert:today-mobile-declutter"').length - 1,
  1,
  "assert:today-mobile-declutter is wired once",
);

assert.doesNotMatch(todayInd, /order-1 min-w-0 flex-1/);
assert.doesNotMatch(todayInd, /order-2 min-w-\[12rem\]/);
assert.doesNotMatch(
  todayInd,
  /flex flex-wrap items-start justify-between gap-3 border-t border-border pt-4 mt-5/,
);
assert.match(
  todayInd,
  /col-span-2 flex flex-col gap-3 border-t border-border pt-4 mt-5/,
  "done block and Why this stack vertically",
);

const closureAt = todayInd.indexOf('data-testid="today-move-closure"');
const whyAt = todayInd.indexOf('data-testid="main-action-why-details"');
assert.ok(closureAt > 0 && whyAt > closureAt, "Why this sits below the done block");
assert.match(todayInd, /className="w-full"\s+data-testid="today-move-closure"/);
assert.match(todayInd.slice(whyAt - 420, whyAt), /className="w-full"/);

const detailsOpen = todayInd.slice(
  todayInd.lastIndexOf("<details", whyAt),
  todayInd.indexOf(">", whyAt) + 1,
);
assert.doesNotMatch(detailsOpen, /\sopen[\s>=]/, "Why this stays collapsed by default");
assert.match(todayInd, /data-testid="main-action-why"/);
assert.match(todayInd, /data-testid="indication-drivers"/);
assert.match(todayInd, /data-testid="today-first-filled-invite"/);
assert.match(todayInd, /today\.whyHint/);

const skyAhead = read("src/components/TodaySkyAhead.tsx");
assert.match(skyAhead, /data-testid="today-change-line"/);
assert.match(skyAhead, /data-testid="daily-signal"/);
assert.match(skyAhead, /className="text-sm text-fg" data-testid="daily-signal-body"/);
assert.doesNotMatch(todayInd, /data-testid="today-change-line"/);

assert.match(todayInd, /flex flex-nowrap gap-2/);
assert.match(todayInd, /data-testid="today-move-reflect-aligned"/);
assert.match(todayInd, /data-testid="today-move-reflect-stretched"/);
assert.match(todayInd, /min-h-11 flex-1/);
assert.match(todayInd, /data-testid="today-move-receipt"/);
assert.match(todayInd, /today\.moveComplete/);
assert.match(todayInd, /today\.reflection\.prompt/);

assert.match(todayInd, /data-testid="today-move-note-add"/);
assert.match(todayInd, /today\.moveNoteAdd/);
assert.match(todayInd, /showMoveNoteField/);
assert.match(todayInd, /savedMoveNote/);
assert.match(todayInd, /noteFieldRef\.current\?\.focus\(\)/);
assert.match(todayInd, /data-testid="today-move-note"/);
assert.match(todayInd, /maxLength=\{120\}/);
assert.match(todayInd, /today\.moveNotePlaceholder/);
assert.match(todayInd, /onBlur=\{\(e\) =>/);
assert.match(todayInd, /e\.key === "Enter"/);

assert.match(todayInd, /hideBottomAside/);
assert.match(todayInd, /text-sm text-fg-secondary/);
assert.doesNotMatch(todayInd, /text-sm font-normal text-fg/);
assert.match(todayInd, /today-move-done-btn/);
assert.match(todayInd, /today-move-achieved/);
assert.match(todayInd, /data-testid="today-move-done"/);

assert.equal(catalogValue(en, "today.moveNoteAdd"), "+ Add note");
assert.equal(catalogValue(nl, "today.moveNoteAdd"), "+ Notitie toevoegen");
assert.equal(catalogValue(en, "settings.plan"), "Plan");
assert.equal(catalogValue(nl, "settings.plan"), "Plan");
for (const [name, src] of [
  ["en today.moveNoteAdd", catalogValue(en, "today.moveNoteAdd")],
  ["nl today.moveNoteAdd", catalogValue(nl, "today.moveNoteAdd")],
  ["en settings.plan", catalogValue(en, "settings.plan")],
  ["nl settings.plan", catalogValue(nl, "settings.plan")],
]) {
  assert.doesNotMatch(src, /[\u2013\u2014]/, `${name} has an em or en dash`);
}
assert.match(catalogValue(nl, "today.moveNoteAdd"), /Notitie/);
assert.doesNotMatch(catalogValue(nl, "today.moveNoteAdd"), /\bu\b/);

assert.match(header, /data-testid="nav-how-to-read"/);
assert.match(header, /aria-label=\{user \? howToReadLabel/);
assert.match(header, /min-w-11 sm:min-w-0/);
assert.match(header, /howToRead\?\.open\(\{ returnFocus: e\.currentTarget \}\)/);
assert.match(header, /hidden min-h-11 items-center justify-center gap-1[\s\S]{0,160}sm:inline-flex/);
assert.match(header, /hidden min-h-11 items-center sm:inline-flex/);
assert.match(header, /\{t\("nav\.admin"\)\}/);
assert.doesNotMatch(settings, /nav-how-to-read/);

assert.match(settings, /data-testid="settings-plan"/);
assert.match(settings, /data-testid="settings-plan-badge"/);
assert.match(settings, /data-testid="settings-sign-out"/);
assert.match(settings, /previewAsFree/);
assert.match(settings, /biohacking_unlocked === true/);
assert.match(settings, /biohacking_enabled/);
assert.match(settings, /subscription_tier === "biohacker_pro"/);
assert.match(settings, /signOut\(\)/);
assert.match(settings, /router\.replace\("\/login"\)/);
const accountAt = settings.indexOf('data-testid="settings-account"');
const account = settings.slice(accountAt, settings.indexOf("</section>", accountAt));
assert.ok(
  account.indexOf('data-testid="settings-plan"') <
    account.indexOf('data-testid="settings-change-password-link"'),
  "Plan is the first Account row",
);
assert.ok(
  account.indexOf('data-testid="settings-sign-out"') >
    account.indexOf('data-testid="settings-delete-account-link"'),
  "Sign out sits below delete account",
);
assert.match(account, /settings-plan[\s\S]{0,280}rounded-full px-2 py-1/);
assert.doesNotMatch(account, /<button[^>]*data-testid="settings-plan"/);

console.log("assert-today-mobile-declutter PASS");
