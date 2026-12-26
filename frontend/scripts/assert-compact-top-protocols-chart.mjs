/**
 * Compact top bars on Protocols (/biohack) and Chart (/profile), plus
 * distinct Protocols stack sheet and 1-tap Chart person switcher.
 * Run: npx tsx scripts/assert-compact-top-protocols-chart.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_RECENT_SWITCHER_PEOPLE,
  partitionChartQuickSwitchRows,
  recordChartRecentPersonId,
} from "../src/lib/chartRecentPeople.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const biohack = read("src/app/biohack/page.tsx");
const moveCard = read("src/components/protocols/TodaysMoveCard.tsx");
const profile = read("src/app/profile/page.tsx");
const soul = read("src/app/soul/page.tsx");
const recentHelper = read("src/lib/chartRecentPeople.ts");
const skeletons = read("src/components/PageSkeleton.tsx");

// --- Protocols compact header ---
assert.ok(
  biohack.includes('className="-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5"'),
  "Protocols wrapper uses tightened top margin and spacing",
);
const protoStart = biohack.indexOf("function ProtocolsHeader(");
const protoEnd = biohack.indexOf("function WeekSkyCard(", protoStart);
assert.ok(protoStart >= 0 && protoEnd > protoStart, "ProtocolsHeader slice found");
const protoHeader = biohack.slice(protoStart, protoEnd);
assert.ok(
  protoHeader.includes('<header data-testid="protocols-compact-bar">'),
  "Protocols header removes space-y so sr-only H1 adds no top gap",
);
assert.ok(
  protoHeader.includes('<h1 className="sr-only">{t("page.protocols.h1")}</h1>'),
  "Protocols H1 is visually hidden",
);
assert.ok(
  protoHeader.includes('data-testid="protocols-resets-in"'),
  "Protocols renders reset countdown testid",
);
assert.ok(
  protoHeader.includes('data-testid="protocols-you-chip"'),
  "Protocols keeps You chip",
);
assert.ok(
  protoHeader.includes('data-testid="protocols-you-empty"'),
  "Protocols keeps empty You state",
);
assert.ok(
  !protoHeader.includes("page.protocols.subtitle"),
  "Protocols compact header removes redundant subtitle",
);
assert.ok(
  !protoHeader.includes("type-title"),
  "Protocols compact header removes display serif H1 styling",
);
assert.ok(
  protoHeader.includes('t("page.protocols.proUnlocks")'),
  "Protocols keeps Free tier caption",
);

// --- Protocols distinct 2-zone stack sheet ---
assert.ok(
  moveCard.includes('data-testid="protocol-stack-header"'),
  "TodaysMoveCard renders distinct stack header band",
);
assert.ok(moveCard.includes("FlaskConical"), "TodaysMoveCard renders FlaskConical badge");
assert.ok(
  moveCard.includes('t("page.protocols.h1")') && moveCard.includes('t("protocols.moveTitle")'),
  "TodaysMoveCard heading includes Protocols and Today's Move",
);
assert.ok(
  moveCard.includes("h-1 w-full bg-growth"),
  "TodaysMoveCard renders top sage accent bar",
);
for (const badToken of ["ring-growth/", "border-growth/", "bg-growth-soft/", "bg-sunken/"]) {
  assert.ok(
    !moveCard.includes(badToken),
    `TodaysMoveCard avoids CSS-var opacity modifier ${badToken}`,
  );
}

// --- Chart recent-people partitioning unit checks ---
assert.equal(MAX_RECENT_SWITCHER_PEOPLE, 3, "Chart switcher caps direct pills at 3");
const sixPeople = [
  { id: 1, name: "You" },
  { id: 2, name: "Nicole" },
  { id: 3, name: "A" },
  { id: 4, name: "Albert" },
  { id: 5, name: "Rez" },
  { id: 6, name: "Test" },
];
const threePeople = sixPeople.slice(0, 3);
assert.deepEqual(
  partitionChartQuickSwitchRows({ rows: threePeople, recentIds: [3, 2], activeId: 1 }),
  { visible: threePeople, overflow: [] },
  "<= 3 people shows all directly with no overflow",
);
assert.deepEqual(
  partitionChartQuickSwitchRows({ rows: sixPeople, recentIds: [], activeId: 1 }),
  { visible: sixPeople.slice(0, 3), overflow: sixPeople.slice(3) },
  "No recency history falls back to first 3 in canonical order",
);
const promoted = recordChartRecentPersonId([3, 2, 1], 4);
assert.deepEqual(promoted, [4, 3, 2, 1], "recordChartRecentPersonId prepends active id");
assert.deepEqual(
  recordChartRecentPersonId([4, 3, 2, 4], 4),
  [4, 3, 2],
  "recordChartRecentPersonId deduplicates ids",
);
const activeFromOverflow = partitionChartQuickSwitchRows({
  rows: sixPeople,
  recentIds: [999, 2, 1],
  activeId: 4,
});
assert.deepEqual(
  activeFromOverflow.visible.map((r) => r.id),
  [1, 2, 4],
  "Active chart stays visible and skips deleted recent ids",
);
assert.deepEqual(
  activeFromOverflow.overflow.map((r) => r.id),
  [3, 5, 6],
  "Overflow contains exact remaining rows in canonical order",
);
const afterSwitchingToAlbert = partitionChartQuickSwitchRows({
  rows: sixPeople,
  recentIds: recordChartRecentPersonId([1, 2, 3], 4),
  activeId: 4,
});
assert.deepEqual(
  afterSwitchingToAlbert.visible.map((r) => r.id),
  [1, 2, 4],
  "Picking Albert promotes Albert and moves A to overflow",
);
assert.deepEqual(
  afterSwitchingToAlbert.overflow.map((r) => r.id),
  [3, 5, 6],
  "Overflow updates cleanly after promotion",
);

// --- Chart compact header and 3-recent + expandable menu switcher ---
assert.ok(
  profile.includes('className={chart ? "-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5" : "space-y-6"}'),
  "Chart wrapper tightens spacing when a chart is loaded",
);
const chartSectionNavStart = profile.indexOf("function ChartSectionNav(");
const chartSectionNavEnd = profile.indexOf("function ProfilePage(", chartSectionNavStart);
assert.ok(chartSectionNavStart >= 0 && chartSectionNavEnd > chartSectionNavStart);
const chartSectionNav = profile.slice(chartSectionNavStart, chartSectionNavEnd);
assert.ok(
  !chartSectionNav.includes("-mx-1"),
  "ChartSectionNav aligns flush without -mx-1 overhang",
);

const chartReturnStart = profile.indexOf("const quickSwitchRows = [");
const sectionNavCall = profile.indexOf("<ChartSectionNav onJump={jumpToSection} />", chartReturnStart);
assert.ok(chartReturnStart >= 0 && sectionNavCall > chartReturnStart, "Chart top slice found");
const chartTop = profile.slice(chartReturnStart, sectionNavCall);

const srH1Idx = chartTop.indexOf('<h1 className="sr-only">');
const wrapperIdx = chartTop.indexOf('<div className={chart ? "-mt-5 space-y-2');
assert.ok(
  srH1Idx >= 0 && wrapperIdx > srH1Idx,
  "Chart sr-only H1 sits outside the space-y-2 wrapper",
);
assert.ok(
  chartTop.includes('data-testid="chart-person-bar"'),
  "Chart renders compact person bar summary",
);
const quickSwitcherStart = chartTop.indexOf("const quickSwitcher = (");
const moreMenuStart = chartTop.indexOf("const morePeopleMenu =");
const returnStart = chartTop.indexOf("\n  return (", moreMenuStart);
assert.ok(quickSwitcherStart >= 0 && moreMenuStart > quickSwitcherStart && returnStart > moreMenuStart);
const quickSwitcherSlice = chartTop.slice(quickSwitcherStart, moreMenuStart);
const moreMenuSlice = chartTop.slice(moreMenuStart, returnStart);

assert.ok(
  quickSwitcherSlice.includes('data-testid="chart-quick-switcher"'),
  "Chart renders direct quick switcher group",
);
assert.ok(
  !quickSwitcherSlice.includes("overflow-x-auto"),
  "Chart quick switcher drops overflow-x-auto so no scrollbar appears",
);
assert.ok(
  quickSwitcherSlice.includes("visibleSwitchRows.map((row) =>"),
  "Chart quick switcher renders only visibleSwitchRows (max 3)",
);
assert.ok(
  quickSwitcherSlice.includes('data-testid="chart-more-people-toggle"'),
  "Chart quick switcher renders +N expandable menu toggle",
);
assert.ok(
  moreMenuSlice.includes('data-testid="chart-more-people-menu"') &&
    moreMenuSlice.includes("chart-more-switch-") &&
    moreMenuSlice.includes('role="menu"') &&
    moreMenuSlice.includes('role="menuitem"'),
  "Chart renders accessible expandable menu for overflow people",
);
assert.ok(
  profile.includes('e.key === "Escape"') && profile.includes("pointerdown"),
  "Chart expandable menu closes on Escape and outside click",
);
for (const badToken of ["border-growth/", "border-energy/", "bg-growth-soft/", "bg-energy-soft/", "bg-sunken/", "ring-growth/"]) {
  assert.ok(
    !quickSwitcherSlice.includes(badToken) && !moreMenuSlice.includes(badToken),
    `Chart switcher/menu avoids CSS-var opacity modifier ${badToken}`,
  );
}
assert.ok(
  chartTop.includes("chart-quick-switch-"),
  "Chart renders per-person quick switch buttons",
);
assert.ok(
  chartTop.includes("selectPerson(row)"),
  "Quick switch buttons reuse selectPerson(row)",
);
assert.ok(
  chartTop.includes("Pencil") && chartTop.includes("Plus") && chartTop.includes("ChevronDown"),
  "Chart person bar renders Pencil, Plus, and ChevronDown icons",
);
assert.ok(
  chartTop.includes('t("chart.firstRun.editDetails")') &&
    chartTop.includes('t("chart.people.editSwitchPerson")'),
  "Chart person bar aria-label preserves edit/switch titles",
);
assert.ok(
  chartTop.includes('data-testid="chart-edit-birth-details"'),
  "Chart keeps Edit birth details control",
);
assert.ok(
  chartTop.includes('data-testid="add-new-person"'),
  "Chart keeps Add new person button in summary bar",
);
assert.ok(
  chartTop.includes('t("chart.people.show")') && chartTop.includes('t("chart.people.hide")'),
  "Chart keeps Show/Hide labels",
);
assert.ok(
  chartTop.includes("scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]"),
  "people-form includes sticky-header scroll margin",
);
const leadMatches = chartTop.match(/chart\.people\.pageLead/g) || [];
assert.ok(
  leadMatches.length >= 4,
  `Chart keeps pageLead (self and other) for !chart and inside expanded drawer, found ${leadMatches.length}`,
);

const detailsBodyStart = chartTop.indexOf("</summary>");
const detailsBody = chartTop.slice(detailsBodyStart);
assert.ok(
  detailsBody.includes('t("chart.people.pageLead", { max: MAX_PEOPLE })') &&
    detailsBody.includes('t("chart.people.pageLead.other", { max: MAX_PEOPLE, name: chartPersonName })'),
  "Expanded people-form drawer displays pageLead",
);

// --- Soul compact top layout ---
const soulPageStart = soul.indexOf("export default function SoulPage()");
assert.ok(soulPageStart >= 0, "SoulPage found");
const soulPageBlock = soul.slice(soulPageStart);
assert.ok(
  soulPageBlock.includes('className="-mt-5 sm:-mt-3" data-testid="soul-page"'),
  "SoulPage uses compact top margin without space-y so sr-only H1 adds no gap",
);
assert.ok(
  soulPageBlock.includes('<h1 className="sr-only">{t("page.soul.h1")}</h1>'),
  "SoulPage H1 is visually hidden",
);
assert.ok(
  !soulPageBlock.includes("type-title"),
  "SoulPage removes visible display serif H1",
);
assert.ok(
  !soulPageBlock.includes("page.soul.subtitle"),
  "SoulPage removes redundant subtitle above pair card",
);
assert.ok(
  soul.includes('className="space-y-3 sm:space-y-4" data-testid="soul-unlocked"') ||
    soul.includes('className="space-y-4 sm:space-y-5" data-testid="soul-unlocked"'),
  "SoulUnlockedContent uses tightened section rhythm",
);
assert.ok(
  soul.includes('data-testid="soul-playbook" className="space-y-3"') ||
    soul.includes('data-testid="soul-playbook" className="space-y-4 sm:space-y-5"'),
  "soul-playbook uses tightened section rhythm",
);
assert.ok(
  !/[\u2013\u2014]/.test(soul),
  "soul/page.tsx contains no en or em dashes",
);
assert.ok(
  !/[\u2013\u2014]/.test(recentHelper),
  "chartRecentPeople.ts contains no en or em dashes",
);

// --- Skeleton alignment ---
const protoSkelStart = skeletons.indexOf("export function ProtocolsSkeleton");
const chartSkelStart = skeletons.indexOf("export function ChartSkeleton");
const chartFormSkelStart = skeletons.indexOf("export function ChartFormSkeleton");
const soulSkelStart = skeletons.indexOf("export function SoulSkeleton");
const settingsSkelStart = skeletons.indexOf("export function SettingsSkeleton");
const routeSkelStart = skeletons.indexOf("export function RouteSkeleton");
assert.ok(
  protoSkelStart >= 0 &&
    chartSkelStart > protoSkelStart &&
    chartFormSkelStart > chartSkelStart &&
    soulSkelStart > chartFormSkelStart &&
    settingsSkelStart > soulSkelStart &&
    routeSkelStart > settingsSkelStart,
);
const protoSkel = skeletons.slice(protoSkelStart, chartSkelStart);
const chartSkel = skeletons.slice(chartSkelStart, chartFormSkelStart);
const soulSkel = skeletons.slice(soulSkelStart, settingsSkelStart);
const routeSkel = skeletons.slice(routeSkelStart);
assert.ok(protoSkel.includes("-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5"), "ProtocolsSkeleton matches compact spacing");
assert.ok(chartSkel.includes("-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5"), "ChartSkeleton matches compact spacing");
assert.ok(soulSkel.includes("compactTop = false"), "SoulSkeleton defaults compactTop to false");
assert.ok(soulSkel.includes("-mt-5 space-y-4 sm:-mt-3 sm:space-y-5"), "SoulSkeleton matches Soul compact top offset");
assert.ok(routeSkel.includes("<SoulSkeleton label={label} compactTop />"), "RouteSkeleton passes compactTop for /soul");
assert.doesNotMatch(protoSkel, /(^|[^:\w-])animate-pulse/, "ProtocolsSkeleton has no bare animate-pulse");
assert.doesNotMatch(chartSkel, /(^|[^:\w-])animate-pulse/, "ChartSkeleton has no bare animate-pulse");
assert.doesNotMatch(soulSkel, /(^|[^:\w-])animate-pulse/, "SoulSkeleton has no bare animate-pulse");

console.log("PASS assert-compact-top-protocols-chart");
