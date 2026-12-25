/**
 * Compact top bars on Protocols (/biohack) and Chart (/profile), plus
 * distinct Protocols stack sheet and 1-tap Chart person switcher.
 * Run: npx tsx scripts/assert-compact-top-protocols-chart.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const biohack = read("src/app/biohack/page.tsx");
const moveCard = read("src/components/protocols/TodaysMoveCard.tsx");
const profile = read("src/app/profile/page.tsx");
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

// --- Chart compact header and 1-tap person switcher bar ---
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
assert.ok(
  chartTop.includes('data-testid="chart-quick-switcher"'),
  "Chart renders direct quick switcher group",
);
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

// --- Skeleton alignment ---
const protoSkelStart = skeletons.indexOf("export function ProtocolsSkeleton");
const chartSkelStart = skeletons.indexOf("export function ChartSkeleton");
const chartFormSkelStart = skeletons.indexOf("export function ChartFormSkeleton");
assert.ok(protoSkelStart >= 0 && chartSkelStart > protoSkelStart && chartFormSkelStart > chartSkelStart);
const protoSkel = skeletons.slice(protoSkelStart, chartSkelStart);
const chartSkel = skeletons.slice(chartSkelStart, chartFormSkelStart);
assert.ok(protoSkel.includes("-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5"), "ProtocolsSkeleton matches compact spacing");
assert.ok(chartSkel.includes("-mt-5 space-y-2 sm:-mt-3 sm:space-y-2.5"), "ChartSkeleton matches compact spacing");
assert.doesNotMatch(protoSkel, /(^|[^:\w-])animate-pulse/, "ProtocolsSkeleton has no bare animate-pulse");
assert.doesNotMatch(chartSkel, /(^|[^:\w-])animate-pulse/, "ChartSkeleton has no bare animate-pulse");

console.log("PASS assert-compact-top-protocols-chart");
