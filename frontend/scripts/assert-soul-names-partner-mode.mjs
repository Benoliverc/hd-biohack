/**
 * Soul names and partner-mode pass: source ACs (FE).
 * Run: npx tsx scripts/assert-soul-names-partner-mode.mjs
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
const overview = readFileSync(
  resolve(root, "src/components/soul/PartnerOverviewCard.tsx"),
  "utf8",
);
const chapterCard = readFileSync(
  resolve(root, "src/components/soul/SoulChapterCard.tsx"),
  "utf8",
);
const css = readFileSync(resolve(root, "src/app/globals.css"), "utf8");

// 1) Remove as Partner uses existing renameChart(..., "person") and only shows
//    when the selected person is already Partner (same branch as the reason line).
assert.ok(page.includes("handleRemoveAsPartner"), "remove handler");
assert.ok(page.includes('data-testid="soul-remove-as-partner"'), "remove control testid");
assert.ok(page.includes('t("soul.chrome.removePartner")'), "remove label");
assert.ok(
  page.includes('renameChart(selectedFriend.id, selectedFriend.label || "", "person")'),
  "renameChart id, label, person: clears tag only",
);
// Must not introduce a new unmark API.
assert.ok(!page.includes("unmarkPartner"), "no new unmark API");
assert.ok(!page.includes("removePartner("), "no new removePartner API");

const removeStart = pageFile.indexOf("const handleRemoveAsPartner");
assert.ok(removeStart > 0, "locate remove handler");
const removeEnd = pageFile.indexOf("}, [selectedFriend, removingPartner, user?.id]);", removeStart);
assert.ok(removeEnd > removeStart, "locate remove handler end");
const removeHandler = pageFile.slice(removeStart, removeEnd);
assert.ok(!removeHandler.includes("deleteChart"), "remove does not delete the person");
assert.ok(
  !removeHandler.includes("setFriendId"),
  "remove does not change the selected person",
);
assert.ok(
  !removeHandler.includes("writeSoulLastPersonId"),
  "remove leaves last-selected storage alone",
);
assert.ok(removeHandler.includes("setRemovePartnerError"), "inline error on failure");
assert.ok(removeHandler.includes("setRemovingPartner(false)"), "control re-enabled");

function openingTagForTestId(src, testid) {
  const needle = `data-testid="${testid}"`;
  const i = src.indexOf(needle);
  assert.ok(i > 0, `missing testid ${testid}`);
  const start = src.lastIndexOf("<", i);
  const end = src.indexOf(">", i);
  assert.ok(start >= 0 && end > start, `locate opening tag for ${testid}`);
  return src.slice(start, end + 1);
}

const personRoleTag = openingTagForTestId(page, "person-role-person");
const personOnClickAt = personRoleTag.indexOf("onClick=");
assert.ok(personOnClickAt >= 0, "Person segment has an onClick");
assert.ok(
  !personRoleTag.slice(personOnClickAt).includes("handleRemoveAsPartner"),
  "Person segment onClick does not call handleRemoveAsPartner",
);

// Shown only in the already-Partner branch (alongside the reason line),
// not in the Person control row.
const reasonStart = page.indexOf('data-testid="soul-love-guidance-reason"');
const markStart = page.indexOf('data-testid="soul-mark-partner-row"');
const removeAt = page.indexOf('data-testid="soul-remove-as-partner"');
assert.ok(reasonStart > 0 && markStart > reasonStart, "reason before control row");
assert.ok(removeAt > markStart, "Remove sits under the control row");
const partnerBranch = page.slice(reasonStart, removeAt + 80);
assert.ok(
  partnerBranch.includes('data-testid="soul-remove-as-partner"'),
  "Remove lives in the Partner reason area",
);
const markBlock = page.slice(markStart, markStart + 1600);
assert.ok(
  markBlock.includes('data-testid="soul-remove-as-partner"') === false ||
    page.slice(markStart, removeAt).includes('data-testid="soul-remove-as-partner"') === false,
  "Remove is not inside the Person/Partner control row",
);
assert.ok(
  page.includes("isPartnerSelected ? ("),
  "Remove stays gated on the Partner branch",
);

// 2) Chapter title lives on the closed chapter row only (not in the open card)
assert.ok(
  page.includes('title={t("soul.chrome.partnerMode")}'),
  "chapter title",
);
assert.ok(
  page.includes("hideTitleWhenOpen"),
  "Love chapter hides the row title when open",
);
assert.ok(
  chapterCard.includes("hideTitleWhenOpen"),
  "chapter card can hide the title while open",
);
assert.ok(
  !overview.includes("Partner mode · Love guidance"),
  "open card does not repeat or sr-only the chapter title",
);

// 3) Deeper copper-amber wash on Love guidance only, not a whole-page re-wash
assert.ok(
  chapterCard.includes("soul-love-guidance-chapter"),
  "closed/open chapter shell uses partner wash class",
);
assert.ok(
  chapterCard.includes('accent === "energy"'),
  "wash still gated on energy accent",
);
assert.ok(
  !overview.includes("soul-love-guidance-wash"),
  "open inner card does not stack a second wash",
);
assert.ok(css.includes(".soul-love-guidance-chapter"), "chapter wash CSS");
assert.ok(css.includes(".soul-love-guidance-wash"), "wash class remains in CSS");
// Deeper than the previous 82/18 sand mix; stay in energy/copper-amber family
assert.ok(
  /var\(--energy\) 4[0-9]%/.test(css) || /var\(--energy\) 3[2-9]%/.test(css),
  "deeper energy mix than today's quiet 18%",
);
const washStart = css.indexOf(".soul-love-guidance-chapter");
const asideStart = css.indexOf(".soul-love-guidance-aside");
assert.ok(washStart > 0 && asideStart > washStart, "wash blocks located");
const washBlock = css.slice(washStart, asideStart);
assert.ok(!/pink|valentine|#e11|#be12|#f43f|#dc2626|#ef4444|#f87171/i.test(washBlock), "wash not pink or red");
assert.ok(washBlock.includes("var(--energy)"), "wash stays in energy/copper-amber family");
assert.ok(!washBlock.includes("var(--recovery)"), "open wash no longer leans on recovery tint");

// Page itself does not apply the wash to the whole Soul surface
assert.ok(!page.includes("soul-love-guidance-chapter"), "page does not re-wash the whole Soul page");
assert.ok(
  page.includes('accent="energy"'),
  "Love chapter is the energy-accented shell",
);
// Friend-mode chapters stay default (no energy accent)
const spectrumAt = page.indexOf('testId="soul-chapter-spectrums"');
const spectrumSlice = page.slice(spectrumAt, spectrumAt + 400);
assert.ok(
  !spectrumSlice.includes('accent="energy"'),
  "Spectrums is not energy-washed",
);

// 4) Last-selected / Dual / quieter Person/Partner toggle paths not broken
assert.ok(page.includes("writeSoulLastPersonId"), "last-selected write remains");
assert.ok(page.includes("writeSoulLastPersonId(user.id, next)"), "write keyed by user.id");
assert.ok(page.includes('data-testid="person-role-control"'), "quieter Person/Partner toggle remains");
assert.ok(page.includes('data-testid="person-role-partner"'), "Partner role button remains");
assert.ok(
  page.includes('renameChart(selectedFriend.id, selectedFriend.label || "", "partner")'),
  "Mark still uses renameChart partner",
);
assert.ok(
  page.includes('t("soul.chrome.loveGuidanceOnNeutral"'),
  "partner reason line is attribution-neutral",
);
assert.doesNotMatch(
  page,
  /t\("soul\.chrome\.loveGuidanceOn"/,
  "page does not use the 'because you marked' key",
);
assert.ok(
  page.includes('result.friend?.role === "partner"') &&
    page.includes("result.partner_overview"),
  "Love still gated on partner + partner_overview",
);
assert.ok(page.includes('data-testid="soul-empty"'), "dual-prompt empty remains");
assert.ok(
  page.includes('t("soul.chrome.emptyAddLead")'),
  "empty copy remains keyed",
);

// No soulmate / valentine language
for (const file of [page, overview, chapterCard]) {
  const lower = file.toLowerCase();
  assert.ok(!lower.includes("soulmate"), "no soulmate");
  assert.ok(!lower.includes("twin flame"), "no twin flame");
  assert.ok(!lower.includes("valentine"), "no valentine");
}

console.log("assert-soul-names-partner-mode: ok");
