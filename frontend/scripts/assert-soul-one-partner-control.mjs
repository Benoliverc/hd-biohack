/**
 * Soul: one partner control.
 * Mark stays on the Partner segment. Unmark stays on the quiet Remove control.
 * Run: npx tsx scripts/assert-soul-one-partner-control.mjs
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
const profile = readFileSync(resolve(root, "src/app/profile/page.tsx"), "utf8");

const QUIET_CLASS =
  "inline-flex min-h-11 items-center text-sm font-medium text-fg-secondary underline underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-60";

function openingTagForTestId(src, testid) {
  const needle = `data-testid="${testid}"`;
  const i = src.indexOf(needle);
  assert.ok(i > 0, `missing testid ${testid}`);
  const start = src.lastIndexOf("<", i);
  const end = src.indexOf(">", i);
  assert.ok(start >= 0 && end > start, `locate opening tag for ${testid}`);
  return src.slice(start, end + 1);
}

function onClickSource(src, testid) {
  const tag = openingTagForTestId(src, testid);
  const onClickAt = tag.indexOf("onClick=");
  assert.ok(onClickAt >= 0, `${testid} has an onClick`);
  return tag.slice(onClickAt);
}

// 1) Unmark still renames to "person" and does not delete, switch, or remember.
const removeStart = pageFile.indexOf("const handleRemoveAsPartner");
assert.ok(removeStart > 0, "locate remove handler");
const removeEnd = pageFile.indexOf("}, [selectedFriend, removingPartner, user?.id]);", removeStart);
assert.ok(removeEnd > removeStart, "locate remove handler end");
const removeHandler = pageFile.slice(removeStart, removeEnd);
assert.ok(
  removeHandler.includes('renameChart(selectedFriend.id, selectedFriend.label || "", "person")'),
  "renameChart to person",
);
assert.ok(!removeHandler.includes("deleteChart"), "remove does not deleteChart");
assert.ok(!removeHandler.includes("setFriendId"), "remove does not setFriendId");
assert.ok(
  !removeHandler.includes("writeSoulLastPersonId"),
  "remove does not writeSoulLastPersonId",
);

// 2) Person segment does not unmark. Partner segment still marks.
const personClick = onClickSource(page, "person-role-person");
assert.ok(
  !personClick.includes("handleRemoveAsPartner"),
  "Person onClick does not call handleRemoveAsPartner",
);
assert.ok(
  !personClick.includes("renameChart"),
  "Person onClick does not call renameChart",
);
const partnerClick = onClickSource(page, "person-role-partner");
assert.ok(
  partnerClick.includes("onMarkAsPartner"),
  "Partner onClick calls onMarkAsPartner",
);
assert.ok(
  partnerClick.includes("!isPartnerSelected"),
  "Partner onClick marks only when not already Partner",
);
assert.ok(
  pageFile.includes("handleMarkAsPartner") && pageFile.includes("onMarkAsPartner"),
  "page still wires handleMarkAsPartner",
);

// 3) The only unmark control stays in the Partner reason area.
const reasonAt = page.indexOf('data-testid="soul-love-guidance-reason"');
const removeAt = page.indexOf('data-testid="soul-remove-as-partner"');
const markAt = page.indexOf('data-testid="soul-mark-partner-row"');
assert.ok(
  reasonAt > 0 && markAt > reasonAt && removeAt > markAt,
  "Remove lives under the control row after the reason line",
);
const partnerArea = page.slice(reasonAt, removeAt + 400);
assert.ok(
  partnerArea.includes("onRemoveAsPartner"),
  "Remove control calls onRemoveAsPartner",
);
assert.ok(
  partnerArea.includes('t("soul.chrome.removePartner")'),
  "Remove control uses soul.chrome.removePartner",
);
assert.ok(
  partnerArea.includes('t("soul.chrome.removing")'),
  "Remove control uses soul.chrome.removing",
);
assert.ok(
  onClickSource(page, "soul-remove-as-partner").includes("onRemoveAsPartner"),
  "Remove onClick calls onRemoveAsPartner",
);
assert.ok(
  pageFile.includes("handleRemoveAsPartner") && pageFile.includes("onRemoveAsPartner"),
  "page still wires handleRemoveAsPartner",
);

// 4) Quiet text button: locked class, no border, no elevated fill, no danger.
const removeTag = openingTagForTestId(page, "soul-remove-as-partner");
assert.ok(removeTag.includes(QUIET_CLASS), "Remove uses the locked quiet className");
assert.ok(!removeTag.includes("border-border"), "Remove has no border-border");
assert.ok(!removeTag.includes("bg-elevated"), "Remove has no bg-elevated");
assert.ok(!removeTag.includes("text-danger"), "Remove has no text-danger");

// 5) Role control, reason line, and both Open Chart links remain.
assert.ok(page.includes('data-testid="person-role-control"'), "person-role-control remains");
assert.ok(page.includes('data-testid="person-role-person"'), "person-role-person remains");
assert.ok(page.includes('data-testid="person-role-partner"'), "person-role-partner remains");
assert.ok(
  page.includes('t("soul.chrome.loveGuidanceOnNeutral"'),
  "reason line key remains",
);
const openChart = page.match(/data-testid="soul-open-chart"/g);
assert.equal(openChart?.length, 1, "one Open chart link remains on the pair card");

// 6) Chart's people form keeps its own toggle and does not gain the Soul remove control.
assert.ok(
  profile.includes('data-testid="person-role-control"'),
  "Chart form person-role-control remains",
);
assert.ok(
  !profile.includes("soul-remove-as-partner"),
  "Chart form does not gain soul-remove-as-partner",
);

console.log("assert-soul-one-partner-control: ok");
