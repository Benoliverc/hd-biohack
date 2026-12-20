/**
 * Soul Dual prompt: source ACs (FE-only CTA/presentation).
 * Run: npx tsx scripts/assert-soul-dual-prompt.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pageFile = readFileSync(resolve(root, "src/app/soul/page.tsx"), "utf8");
const pair = readFileSync(resolve(root, "src/components/soul/SoulPairCard.tsx"), "utf8");
const sheet = readFileSync(resolve(root, "src/components/soul/SoulConnectSheet.tsx"), "utf8");
const page = `${pair}\n${sheet}\n${pageFile}`;
const en = readFileSync(resolve(root, "src/lib/i18n/messages/en.ts"), "utf8");

// 1) soul-empty copy + Add a person on Chart
assert.ok(page.includes('data-testid="soul-empty"'));
assert.ok(page.includes('t("soul.chrome.emptyAddLead")'), "empty lead key");
assert.ok(page.includes('t("soul.chrome.emptyAddBody")'), "empty body key");
assert.ok(page.includes('t("soul.chrome.addPersonOnChart")'), "empty CTA key");
assert.ok(
  en.includes(
    "'soul.chrome.emptyAddLead': 'Add someone to explore how the charts meet.'",
  ),
  "locked English empty lead",
);
assert.ok(
  en.includes(
    "'soul.chrome.emptyAddBody': 'Save their chart on Chart. Soul uses it as the other half of the pair.'",
  ),
  "empty one-liner remains in English catalog",
);
assert.ok(
  en.includes("'soul.chrome.addPersonOnChart': 'Add a person on Chart'"),
  "empty CTA label remains in English catalog",
);
assert.ok(!page.includes("Add someone to explore the aura between both of you."), "old aura sentence is gone");
assert.ok(page.includes('data-testid="soul-cta-chart"'), "keep soul-cta-chart");

// Empty must not pitch Partner / Love guidance
const emptyStart = page.indexOf('data-testid="soul-empty"');
const emptyEnd = page.indexOf(") : (", emptyStart);
assert.ok(emptyStart > 0 && emptyEnd > emptyStart, "locate soul-empty block");
const emptyBlock = page.slice(emptyStart, emptyEnd);
assert.ok(!/Mark as Partner/i.test(emptyBlock), "no Mark as Partner in empty");
assert.ok(
  !/Love guidance/i.test(emptyBlock),
  "no Love guidance pitch in empty",
);

// soul-empty-me left as shipped (no Partner/Love pitch)
assert.ok(page.includes('data-testid="soul-empty-me"'));
assert.ok(page.includes('t("soul.chrome.openChartSaveMe")'), "Open Chart to save Me");

// 2) Person-not-partner discovery: quieter Person/Partner toggle like Chart, no Love content in that branch
assert.ok(page.includes('data-testid="person-role-control"'), "quieter Person/Partner toggle like Chart");
assert.ok(page.includes('data-testid="person-role-person"'), "Person role button");
assert.ok(page.includes('data-testid="person-role-partner"'), "Partner role button");
assert.ok(page.includes('t("chart.people.partnerRole")'), "Partner role label from Chart");
assert.ok(!page.includes('data-testid="soul-mark-as-partner"'), "no leading Mark as Partner testid");
assert.ok(!page.includes('t("soul.chrome.markPartner")'), "no leading Mark as Partner label");
assert.ok(page.includes("api.renameChart"));
assert.ok(page.includes('"partner"'));

// Mark row must not itself mount Love chrome
const markStart = page.indexOf('data-testid="soul-mark-partner-row"');
assert.ok(markStart > 0, "mark row present");
const markEnd = page.indexOf(")}", markStart + 50);
const markBlock = page.slice(markStart, markEnd > markStart ? markEnd : markStart + 1200);
assert.ok(
  !markBlock.includes("data-love-guidance"),
  "mark prompt has no data-love-guidance",
);
assert.ok(
  !markBlock.includes("soul-partner-overview"),
  "mark prompt has no soul-partner-overview",
);
assert.ok(!/bg-energy|energy-soft|sand-amber/i.test(markBlock), "no energy wash on discovery");

// Love content still gated on partner + partner_overview
assert.ok(
  page.includes('result.friend?.role === "partner"') &&
    page.includes("result.partner_overview"),
  "Love still gated on partner + partner_overview",
);
assert.ok(
  page.includes("isPartner && result.partner_overview"),
  "Love chapter mount still partner-gated",
);

// Quiet Add person near Person select
assert.ok(page.includes('data-testid="soul-add-person"'));
assert.ok(page.includes('t("soul.chrome.addPerson")'), "Add person");

// 3) Partner-on reason line no longer requires "on Chart"
assert.ok(page.includes('data-testid="soul-love-guidance-reason"'));
assert.ok(
  page.includes('t("soul.chrome.loveGuidanceOnNeutral"'),
  "partner-on reason is attribution-neutral",
);
assert.doesNotMatch(
  page,
  /t\("soul\.chrome\.loveGuidanceOn"/,
  "page does not use the 'because you marked' key",
);
assert.ok(
  en.includes(
    "'soul.chrome.loveGuidanceOnNeutral': 'Love guidance is on because {name} is marked as Partner.'",
  ),
  "partner-on is attribution-neutral (Open Chart is a separate link)",
);
const reasonStart = page.indexOf('data-testid="soul-love-guidance-reason"');
const reasonEnd = page.indexOf("</p>", reasonStart);
const reasonBlock = page.slice(reasonStart, reasonEnd);
assert.ok(
  !reasonBlock.includes("on Chart"),
  "partner-on reason must not say on Chart",
);
assert.ok(
  !reasonBlock.includes("soul-open-chart"),
  "Open chart is no longer inline in the Partner reason sentence",
);
assert.ok(
  page.includes('t("soul.pair.openChartNamed"'),
  "named Open chart link stays on the pair card",
);
assert.ok(page.includes('data-testid="soul-open-chart"'), "Open chart testid remains");

// No Valentine / soulmate language in page
for (const bad of ["soulmate", "twin flame", "twin-flame", "destiny", "Valentine"]) {
  assert.ok(
    !page.toLowerCase().includes(bad.toLowerCase()),
    `forbidden language: ${bad}`,
  );
}

console.log("assert-soul-dual-prompt: ok");
