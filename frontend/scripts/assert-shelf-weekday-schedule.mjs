/**
 * Shelf visibility and weekday schedule.
 * Run: npx tsx scripts/assert-shelf-weekday-schedule.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SHELF_NAME_CHIP_CLASS,
  WEEKDAY_TOKENS,
  customUsualDays,
  groupShelfByWhen,
  groupShelfForWeekday,
  splitShelfUsual,
  toggleUsualDay,
  usualDayLabel,
  usualWhenSlot,
} from "../src/components/protocols/shelfDay.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(root, "..");

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}
function readRepo(rel) {
  return readFileSync(resolve(repo, rel), "utf8");
}
function valueOf(src, key) {
  const re = new RegExp(`['"]${key.replace(/\./g, "\\.")}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
  const match = src.match(re);
  assert.ok(match, `missing ${key}`);
  return match[2];
}

const pkg = read("package.json");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const biohack = read("src/app/biohack/page.tsx");
const dayView = read("src/components/protocols/ShelfDayView.tsx");
const api = read("src/lib/api.ts");
const routes = readRepo("backend/app/api/routes.py");
const models = readRepo("backend/app/models.py");
const database = readRepo("backend/app/database.py");
const schemas = readRepo("backend/app/schemas.py");

assert.equal(pkg.split('"assert:shelf-weekday-schedule"').length - 1, 1);
assert.match(
  pkg,
  /"assert:shelf-weekday-schedule": "npx tsx scripts\/assert-shelf-weekday-schedule\.mjs"/,
);

assert.match(SHELF_NAME_CHIP_CLASS, /\btext-fg\b/);
assert.match(SHELF_NAME_CHIP_CLASS, /bg-canvas/);
assert.match(SHELF_NAME_CHIP_CLASS, /border-border/);
assert.doesNotMatch(SHELF_NAME_CHIP_CLASS, /text-fg-secondary/);
assert.doesNotMatch(SHELF_NAME_CHIP_CLASS, /bg-sunken/);
assert.match(dayView, /SHELF_NAME_CHIP_CLASS/);
assert.match(dayView, /usualDayLabel\(/);
assert.match(dayView, /data-testid=\{`shelf-chip-days-\$\{item\.id\}`\}/);
assert.match(dayView, /protocols\.shelfDaySlotEmpty/);
assert.match(dayView, /text-fg-muted/);
assert.match(dayView, /data-testid="shelf-week-view"/);
assert.match(dayView, /data-testid="shelf-supplement-view"/);
assert.match(dayView, /data-testid="shelf-supplement-caption"/);
assert.match(dayView, /shelf-supplement-row-/);
assert.match(dayView, /shelf-supplement-when-/);
assert.match(dayView, /shelf-supplement-days-/);
assert.match(dayView, /protocols\.shelfSupplementCaption/);
assert.match(dayView, /usual\.days\.every/);
assert.match(dayView, /usual\.when\.clear/);
assert.match(dayView, /splitShelfUsual/);
assert.match(dayView, /usualWhenSlot/);
assert.match(dayView, /onEditItem\(item\.id\)/);
assert.doesNotMatch(dayView, /onClick=\{\(\) => void patchUsual/);
assert.match(dayView, /protocols\.shelfWeekCaption/);
for (const token of WEEKDAY_TOKENS) {
  assert.match(dayView, new RegExp(`shelf-week-day-\\$\\{token\\}`));
  assert.match(dayView, new RegExp(`shelf-week-\\$\\{token\\}-\\$\\{slot\\.id\\}`));
}
assert.match(dayView, /shelf-week-\$\{token\}-unset/);
assert.match(dayView, /usual\.when\.clear/);
assert.doesNotMatch(dayView, /spreadsheet|drag grid|calendar/i);

const shelfAt = biohack.indexOf('data-testid="shelf-disclosure"');
const summary = biohack.slice(biohack.indexOf("<summary", shelfAt), biohack.indexOf("</summary>", shelfAt));
assert.match(summary, /text-base font-semibold text-fg/);
assert.match(summary, /min-h-11/);
assert.match(summary, /Package /);
assert.match(summary, /data-disclosure-chevron/);
assert.match(summary, /data-testid="shelf-caption"/);
assert.doesNotMatch(summary, /text-sm font-semibold/);
const addBtn = biohack.slice(biohack.indexOf('data-testid="shelf-add-header"'), biohack.indexOf('data-testid="shelf-add-header"') + 700);
assert.match(addBtn, /min-h-11/);
assert.match(addBtn, /protocols\.shelfAdd/);
assert.match(biohack, /data-testid="shelf-view-week"/);
assert.match(biohack, /protocols\.shelfViewWeek/);
assert.match(biohack, /aria-pressed=\{shelfView === "day"\}/);
assert.match(biohack, /aria-pressed=\{shelfView === "week"\}/);
assert.match(biohack, /aria-pressed=\{shelfView === "supplement"\}/);
assert.match(biohack, /aria-pressed=\{shelfView === "edit"\}/);
assert.match(biohack, /data-testid="shelf-view-supplement"/);
assert.match(biohack, /protocols\.shelfViewSupplement/);
assert.match(biohack, /<ShelfSupplementView/);
assert.match(biohack, /onEditItem=\{editShelfItem\}/);
assert.match(biohack, /setFocusInvId\(id\)/);
assert.match(biohack, /setShelfView\(!deep && list\.length > 0 && hasUsual \? "day" : "edit"\)/);
assert.doesNotMatch(biohack, /hasUsual \? "supplement"/);
assert.match(biohack, /min-h-11 flex-1/);
assert.match(biohack, /<ShelfWeekView/);
assert.match(biohack, /usual-days-\$\{it\.id\}/);
assert.match(biohack, /usual-day-every-\$\{it\.id\}/);
assert.match(biohack, /min-h-11 shrink-0/);
assert.match(biohack, /usual\.days\.hint/);
assert.match(biohack, /usual\.days\.every/);
assert.match(biohack, /flex flex-wrap gap-1\.5/);
assert.doesNotMatch(biohack, /Protocol sub-tab|protocols\.subTab/);

assert.equal(valueOf(en, "protocols.shelfDayCaption"), "What you take on your usual days, by time of day.");
assert.equal(valueOf(nl, "protocols.shelfDayCaption"), "Wat je op je usual dagen neemt, per moment van de dag.");
assert.equal(valueOf(en, "protocols.shelfViewWeek"), "By day of week");
assert.equal(valueOf(nl, "protocols.shelfViewWeek"), "Per dag van de week");
assert.equal(valueOf(en, "protocols.shelfViewSupplement"), "By supplement");
assert.equal(valueOf(nl, "protocols.shelfViewSupplement"), "Per supplement");
assert.equal(valueOf(en, "protocols.shelfSupplementCaption"), "Each item on Shelf, and when you take it.");
assert.equal(valueOf(nl, "protocols.shelfSupplementCaption"), "Elk item op Shelf, en wanneer je het neemt.");
assert.equal(valueOf(en, "protocols.shelfWeekCaption"), "What you take on each day of the week.");
assert.equal(valueOf(nl, "protocols.shelfWeekCaption"), "Wat je op elke dag van de week neemt.");
assert.equal(valueOf(en, "usual.days.hint"), "No days picked means every day.");
assert.equal(valueOf(nl, "usual.days.hint"), "Geen dagen gekozen betekent elke dag.");
assert.equal(valueOf(en, "usual.days.every"), "Every day");
assert.equal(valueOf(nl, "usual.days.every"), "Elke dag");
assert.equal(valueOf(en, "page.protocols.shelf"), "Shelf");
assert.equal(valueOf(nl, "page.protocols.shelf"), "Shelf");
assert.equal(valueOf(en, "usual.title"), "Your usual");
const shortEn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const shortNl = ["ma", "di", "wo", "do", "vr", "za", "zo"];
const fullEn = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const fullNl = ["Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag", "Zondag"];
WEEKDAY_TOKENS.forEach((token, index) => {
  assert.equal(valueOf(en, `usual.day.short.${token}`), shortEn[index]);
  assert.equal(valueOf(nl, `usual.day.short.${token}`), shortNl[index]);
  assert.equal(valueOf(en, `usual.day.full.${token}`), fullEn[index]);
  assert.equal(valueOf(nl, `usual.day.full.${token}`), fullNl[index]);
});
for (const src of [en, nl]) {
  const fresh = [
    "protocols.shelfViewWeek",
    "protocols.shelfViewSupplement",
    "protocols.shelfSupplementCaption",
    "protocols.shelfWeekCaption",
    "protocols.shelfDayCaption",
    "usual.days.hint",
    "usual.days.every",
    "usual.day.short.tue",
    "usual.day.full.thu",
  ].map((key) => valueOf(src, key)).join("\n");
  assert.doesNotMatch(fresh, /\u2014|\u2013/);
}
assert.doesNotMatch(valueOf(nl, "protocols.shelfWeekCaption"), /\bu\b|\buw\b/);
assert.doesNotMatch(valueOf(nl, "protocols.shelfSupplementCaption"), /\bu\b|\buw\b/);
assert.doesNotMatch(valueOf(nl, "usual.days.hint"), /\bu\b|\buw\b/);
for (const loc of ["de", "es", "fr"]) {
  const src = read(`src/lib/i18n/messages/${loc}.ts`);
  assert.doesNotMatch(src, /protocols\.shelfViewSupplement/);
  assert.doesNotMatch(src, /protocols\.shelfSupplementCaption/);
}

const labels = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};
const lumen = {
  id: 1,
  name: "Lumen braid",
  is_usual: true,
  usual_when: "morning",
  usual_days: ["thu", "tue"],
};
const north = {
  id: 2,
  name: "Northglass tonic",
  is_usual: true,
  usual_when: "evening",
  usual_days: null,
};
const moss = {
  id: 3,
  name: "Quiet moss",
  is_usual: true,
  usual_when: null,
  usual_days: [],
};
const paper = { id: 4, name: "Paper mint", is_usual: false, usual_when: "morning" };
assert.equal(usualDayLabel(lumen, labels), "Tue, Thu");
assert.equal(usualDayLabel(north, labels), null);
assert.equal(usualDayLabel(moss, labels), null);
assert.equal(customUsualDays({ usual_days: [...WEEKDAY_TOKENS] }), null);
assert.deepEqual(toggleUsualDay(null, "tue"), ["tue"]);
assert.equal(toggleUsualDay(["tue"], "tue"), null);

const byTime = groupShelfByWhen([lumen, north, moss, paper]);
assert.deepEqual(byTime.morning.map((item) => item.name), ["Lumen braid"]);
assert.deepEqual(byTime.evening.map((item) => item.name), ["Northglass tonic"]);
assert.deepEqual(byTime.unset.map((item) => item.name), ["Quiet moss"]);
assert.deepEqual(byTime.notUsual.map((item) => item.name), ["Paper mint"]);

const tuesday = groupShelfForWeekday([lumen, north, moss, paper], "tue");
assert.deepEqual(tuesday.morning.map((item) => item.name), ["Lumen braid"]);
assert.deepEqual(tuesday.evening.map((item) => item.name), ["Northglass tonic"]);
assert.deepEqual(tuesday.unset.map((item) => item.name), ["Quiet moss"]);
const wednesday = groupShelfForWeekday([lumen, north, moss, paper], "wed");
assert.deepEqual(wednesday.morning.map((item) => item.name), []);
assert.deepEqual(wednesday.evening.map((item) => item.name), ["Northglass tonic"]);
assert.deepEqual(wednesday.unset.map((item) => item.name), ["Quiet moss"]);
const monday = groupShelfForWeekday([lumen, north, moss, paper], "mon");
assert.deepEqual(monday.unset.map((item) => item.name), ["Quiet moss"]);

const supplement = splitShelfUsual([lumen, north, moss, paper]);
assert.deepEqual(supplement.usual.map((item) => item.name), ["Lumen braid", "Northglass tonic", "Quiet moss"]);
assert.deepEqual(supplement.notUsual.map((item) => item.name), ["Paper mint"]);
assert.equal(usualWhenSlot(lumen), "morning");
assert.equal(usualDayLabel(lumen, labels), "Tue, Thu");
assert.equal(usualWhenSlot(north), "evening");
assert.equal(usualDayLabel(north, labels), null);
assert.equal(usualWhenSlot(moss), null);
assert.equal(usualDayLabel(moss, labels), null);
assert.equal(usualDayLabel({ usual_days: [...WEEKDAY_TOKENS] }, labels), null);

assert.match(api, /usual_days\?: UsualDayToken\[\] \| null/);
assert.match(models, /usual_days: Mapped\[list \| None\]/);
assert.match(database, /ADD COLUMN usual_days JSON/);
assert.match(database, /ADD COLUMN is_usual/);
assert.match(database, /ADD COLUMN usual_when/);
assert.match(schemas, /usual_days: list\[str\] \| None = None/);
assert.match(routes, /usual_kit_facts\(inv_rows, day\)/);
assert.match(routes, /USUAL_DAYS_NOT_USUAL/);
assert.match(routes, /item\.usual_days = None/);
assert.equal(routes.split("usual_kit_facts(inv_rows, day)").length - 1, 2);

console.log("PASS: assert-shelf-weekday-schedule");
