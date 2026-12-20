/**
 * Soul Partner CTA and literacy pass: source ACs (FE).
 * Run: npx tsx scripts/assert-soul-partner-cta-literacy.mjs
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pageFile = readFileSync(resolve(root, "src/app/soul/page.tsx"), "utf8");
const pair = readFileSync(resolve(root, "src/components/soul/SoulPairCard.tsx"), "utf8");
const sheet = readFileSync(resolve(root, "src/components/soul/SoulConnectSheet.tsx"), "utf8");
const page = `${pair}\n${sheet}\n${pageFile}`;
const hdCopy = readFileSync(resolve(root, "src/lib/hdCopy.ts"), "utf8");
const coach = readFileSync(resolve(root, "src/components/LiteracyCoach.tsx"), "utf8");
const pkg = readFileSync(resolve(root, "package.json"), "utf8");

const NAMED =
  "Partner is for a romantic bond with {name}. It opens Love guidance, and it doesn’t score the bond.";
const NAMELESS =
  "Partner is for a romantic bond. It opens Love guidance, and it doesn’t score the bond.";

const SIGNATURE_BODY =
  "The big label at the top describes how your two charts tend to lock together: the shape of the bond. It is not a grade, not a dating score, and not 'how good' you are for each other. Secondary badges only appear when something rare lights up; start with the Signature as the shape of the relationship, not a rating.";
const WIRE_BODY =
  "The playbook starts with the body: simple ways to settle together for this pair. How You Wire Together names where a half-wire meets its other side. The centers strip shows who brings which always-on theme. Use these when you want something to try, not just a label. There is one playbook, not a work, life, or play switch.";
const LOVE_BODY =
  "Signature, the playbook, and the chapters below are how your two charts meet, for any person whose chart you’ve saved. Love guidance is a separate chapter. It only appears when you mark this person as Partner, and it doesn’t score the bond.";

const SPECTRUMS_BODY =
  "The three bars map relative intensity (how much you stir in each other), steadiness (how continuous the shared field feels), and pace (how fast or slow you prefer to move together). High intensity can mean high energy that needs clear protocols: it is not a bad match. Read them as rhythm dials, never as a fit percentage.";
const POWER_BODY =
  "Sometimes one of you holds the full theme; the other holds only half. That can feel like fighting over the thermostat: same room, different set points. Each card below names who holds the fuller set point for that theme and gives a plain what-to-do. These are high-awareness zones to tune together; they are not a verdict that one person is 'in charge.'";
const SPARK_BODY =
  "In Spark & Glue, three everyday patterns show up. Spark is ignition when you meet: each of you holds one half of a wire. Bedrock is shared themes you both already hold: a baseline you can lean on without drama. Dominance is when one person fully holds a theme the other doesn’t: a steady gift to borrow from, not a power trip. Role names live in Learn more.";

function openingTagWithTestId(src, testid) {
  const needle = `data-testid="${testid}"`;
  const i = src.indexOf(needle);
  assert.ok(i > 0, `missing testid ${testid}`);
  const start = src.lastIndexOf("<", i);
  const end = src.indexOf(">", i);
  assert.ok(start >= 0 && end > start, `locate opening tag for ${testid}`);
  return src.slice(start, end + 1);
}

function blockWithTestId(src, testid, endNeedle) {
  const needle = `data-testid="${testid}"`;
  const i = src.indexOf(needle);
  assert.ok(i > 0, `missing testid ${testid}`);
  const start = src.lastIndexOf("<", i);
  const end = src.indexOf(endNeedle, i);
  assert.ok(end > start, `locate end of ${testid} block`);
  return src.slice(start, end);
}

function catalogOf(locale) {
  return readFileSync(
    resolve(root, `src/lib/i18n/messages/${locale}.ts`),
    "utf8",
  );
}

function soulLiteracyRegion() {
  const start = hdCopy.indexOf("export const SOUL_LITERACY_I18N");
  const end = hdCopy.indexOf("export const PROTOCOLS_LITERACY_I18N");
  assert.ok(start > 0 && end > start, "locate SOUL_LITERACY_I18N");
  return hdCopy.slice(start, end);
}

function catalogValue(src, key) {
  const needle = `"${key}": "`;
  const start = src.indexOf(needle);
  assert.ok(start >= 0, `missing catalog key ${key}`);
  let i = start + needle.length;
  let out = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      const next = src[i + 1];
      if (next === "n") out += "\n";
      else out += next;
      i += 2;
      continue;
    }
    if (ch === '"') break;
    out += ch;
    i += 1;
  }
  return out;
}

function stepIds(region) {
  return [...region.matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
}

function stepBlock(region, id) {
  const start = region.indexOf(`id: "${id}"`);
  assert.ok(start > 0, `missing literacy step ${id}`);
  const next = region.indexOf("id: \"", start + 5);
  return region.slice(start, next > start ? next : region.length);
}

// --- Item 6: quieter Person/Partner toggle like Chart (no leading romance pitch) ---
assert.ok(page.includes('data-testid="person-role-control"'), "quieter Person/Partner toggle");
assert.ok(page.includes('data-testid="person-role-person"'), "Person role button");
assert.ok(page.includes('data-testid="person-role-partner"'), "Partner role button");
assert.ok(page.includes('t("chart.people.partnerRole")'), "Partner role label from Chart");
assert.ok(page.includes('t("soul.chrome.marking")'), "Marking busy label");
assert.ok(page.includes('data-testid="soul-mark-partner-row"'), "quiet row testid");
assert.ok(
  !page.includes('data-testid="soul-mark-as-partner"'),
  "leading Mark as Partner testid is gone",
);
assert.ok(
  !page.includes('data-testid="soul-mark-partner-reason"'),
  "romance-pitch reason testid is gone",
);
assert.ok(
  !page.includes('data-testid="soul-mark-partner-prompt"'),
  "featured invitation card testid is gone",
);
assert.ok(!page.includes("Want Love guidance with"), "old invitation question is gone");
assert.ok(!page.includes('t("soul.chrome.markPartner")'), "no leading Mark as Partner label");
assert.ok(
  !page.includes('t("page.soul.markPartnerReasonNamed"'),
  "no leading romance-pitch named caption",
);
assert.ok(
  !page.includes('t("page.soul.markPartnerReason")'),
  "no leading romance-pitch nameless caption",
);

assert.ok(
  page.includes('renameChart(selectedFriend.id, selectedFriend.label || "", "partner")'),
  "Mark still uses renameChart partner",
);
assert.ok(
  page.includes("partnerFirstNameFromLabel"),
  "first-name helper remains",
);

const markRow = blockWithTestId(page, "soul-mark-partner-row", "data-testid=\"soul-remove-as-partner\"");
assert.ok(
  !/className="rounded-2xl border border-border bg-elevated p-4"/.test(markRow),
  "Person row has no featured card chrome",
);
assert.ok(
  markRow.includes('t("soul.pair.openChartNamed"'),
  "Open chart stays on the pair control row",
);
assert.ok(
  !/bg-growth\/20/.test(markRow) && !/hover:bg-growth\/30/.test(markRow),
  "Partner control is not a growth primary",
);

const roleControl = blockWithTestId(page, "person-role-control", "data-testid=\"soul-open-chart\"");
assert.ok(roleControl.includes('data-testid="person-role-partner"'), "toggle includes Partner");
const removeBtn = openingTagWithTestId(page, "soul-remove-as-partner");
const quietChrome =
  "inline-flex min-h-11 items-center text-sm font-medium text-fg-secondary underline underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-60";
assert.ok(removeBtn.includes(quietChrome), "Remove chrome is the locked quiet text button");

const pickersAt = page.indexOf('data-testid="soul-pickers"');
const markAt = page.indexOf('data-testid="soul-mark-partner-row"');
const reasonRowAt = page.indexOf('data-testid="soul-partner-reason-row"');
assert.ok(
  pickersAt > 0 && reasonRowAt > pickersAt && markAt > reasonRowAt,
  "control row sits under the pair card, with the Partner reason above it",
);
assert.ok(page.includes('id="soul-pickers"'), "soul-pickers is a jump target id");

// Empty states stay unpitched
const emptyStart = page.indexOf('data-testid="soul-empty"');
const emptyEnd = page.indexOf(") : (", emptyStart);
assert.ok(emptyStart > 0 && emptyEnd > emptyStart, "locate soul-empty block");
const emptyBlock = page.slice(emptyStart, emptyEnd);
assert.ok(!/Mark as Partner/i.test(emptyBlock), "no Mark as Partner in empty");
assert.ok(!/Love guidance/i.test(emptyBlock), "no Love guidance pitch in empty");
assert.ok(page.includes('data-testid="soul-empty-me"'));
const meStart = page.indexOf('data-testid="soul-empty-me"');
const meEnd = page.indexOf(") : (", meStart);
const meBlock = page.slice(meStart, meEnd > meStart ? meEnd : meStart + 800);
assert.ok(!/Mark as Partner/i.test(meBlock), "no Mark as Partner in empty-me");
assert.ok(!/Love guidance/i.test(meBlock), "no Love guidance pitch in empty-me");

// Partner-on row is attribution-neutral
assert.ok(
  page.includes('t("soul.chrome.loveGuidanceOnNeutral"'),
  "partner-on reason is attribution-neutral",
);
assert.doesNotMatch(
  page,
  /t\("soul\.chrome\.loveGuidanceOn"/,
  "page does not use the 'because you marked' key",
);
assert.ok(page.includes('t("soul.chrome.removePartner")'), "Remove as Partner remains");
assert.ok(page.includes('t("chart.people.partnerRole")'), "Partner chip remains");
assert.ok(page.includes("soul-pair-chip"), "Partner chip sits beside the pair headline");
assert.ok(
  page.includes('result.friend?.role === "partner"') &&
    page.includes("result.partner_overview"),
  "Love still gated on partner + partner_overview",
);
assert.ok(
  page.includes("isPartner && result.partner_overview"),
  "Love chapter mount still partner-gated",
);

// i18n: EN is source; other locales may match EN
const locales = ["en", "nl", "de", "fr", "es"];
const enSrc = catalogOf("en");
assert.ok(
  enSrc.includes(NAMED),
  "en has locked named caption",
);
assert.ok(
  enSrc.includes(NAMELESS),
  "en has locked nameless caption",
);
for (const loc of locales) {
  const src = catalogOf(loc);
  assert.ok(src.includes("page.soul.markPartnerReasonNamed"), `${loc} has named caption key`);
  assert.ok(src.includes("page.soul.markPartnerReason"), `${loc} has nameless caption key`);
  if (loc === "en") continue;
  assert.ok(!src.includes(NAMED), `${loc} named caption is translated`);
  assert.ok(!src.includes(NAMELESS), `${loc} nameless caption is translated`);
}
const localeDir = resolve(root, "src/lib/i18n/messages");
const localeFiles = readdirSync(localeDir)
  .filter((f) => f.endsWith(".ts") && f !== "index.ts")
  .sort();
assert.deepEqual(
  localeFiles.filter((f) => !/^todaySoul\.(en|de|es|fr|nl)\.ts$/.test(f)),
  ["de.ts", "en.ts", "es.ts", "fr.ts", "nl.ts"],
  "five locale files plus index",
);
for (const loc of ["en", "de", "es", "fr", "nl"]) {
  assert.ok(
    localeFiles.includes(`todaySoul.${loc}.ts`),
    `todaySoul catalog for ${loc}`,
  );
}

// --- Item 7: Soul literacy ---
const enCatalog = catalogOf("en");
assert.ok(coach.includes("soul.literacy.howToReadTitle"), "coach title is i18n How to read Soul");
assert.ok(coach.includes("SOUL_LITERACY_I18N"), "coach still reads SOUL_LITERACY_I18N");

const soulSteps = soulLiteracyRegion();
assert.deepEqual(
  stepIds(soulSteps),
  [
    "signature-not-score",
    "love-is-partner-only",
    "spectrums-not-fit",
    "wire-somatic",
    "power-dynamics",
    "spark-bedrock-dominance",
  ],
  "literacy order: new love step immediately after Aura Signature first",
);

const signature = stepBlock(soulSteps, "signature-not-score");
assert.ok(signature.includes('titleKey: "soul.literacy.signature.title"'), "signature title key");
assert.equal(catalogValue(enCatalog, "soul.literacy.signature.title"), "Aura Signature first", "signature title");
assert.equal(catalogValue(enCatalog, "soul.literacy.signature.body"), SIGNATURE_BODY, "signature body locked");
assert.ok(!catalogValue(enCatalog, "soul.literacy.signature.body").includes("architecture of the bond across work, life, and play"));
assert.ok(!catalogValue(enCatalog, "soul.literacy.signature.body").includes("work, life, and play"));

const love = stepBlock(soulSteps, "love-is-partner-only");
assert.ok(love.includes('titleKey: "soul.literacy.love.title"'), "love step title key");
assert.equal(catalogValue(enCatalog, "soul.literacy.love.title"), "Love guidance", "love rail title is shortened");
assert.equal(catalogValue(enCatalog, "soul.literacy.love.jump"), "Partner", "love jump label");
assert.ok(love.includes('targetId: "soul-pickers"'), "love bank target stays soul-pickers as the fallback");
assert.equal(catalogValue(enCatalog, "soul.literacy.love.body"), LOVE_BODY, "love step body locked");
assert.ok(page.includes('targetId === "soul-chapter-love"'), "planSoulJump has a Love-chapter case");
assert.ok(page.includes('result.friend?.role === "partner"'), "Love jump is Partner-aware at click time");
assert.ok(page.includes('result.partner_overview'), "Love jump checks partner_overview");

const wire = stepBlock(soulSteps, "wire-somatic");
assert.ok(wire.includes('titleKey: "soul.literacy.playbook.title"'), "wire title key");
assert.equal(catalogValue(enCatalog, "soul.literacy.playbook.title"), "The playbook", "wire rail title is shortened");
assert.equal(catalogValue(enCatalog, "soul.literacy.playbook.body"), WIRE_BODY, "wire body locked");
assert.ok(!catalogValue(enCatalog, "soul.literacy.playbook.body").includes("context you picked"));
assert.ok(!catalogValue(enCatalog, "soul.literacy.playbook.body").includes("(work, life, or play)"));

const spectrums = stepBlock(soulSteps, "spectrums-not-fit");
assert.equal(catalogValue(enCatalog, "soul.literacy.spectrums.title"), "Pace · steadiness · intensity");
assert.equal(catalogValue(enCatalog, "soul.literacy.spectrums.body"), SPECTRUMS_BODY, "Spectrums step unchanged");
assert.equal(catalogValue(enCatalog, "soul.literacy.spectrums.jump"), "Spectrums");
assert.ok(spectrums.includes('targetId: "soul-spectrums"'));

const power = stepBlock(soulSteps, "power-dynamics");
assert.equal(catalogValue(enCatalog, "soul.literacy.power.title"), "Power dynamics");
assert.equal(catalogValue(enCatalog, "soul.literacy.power.body"), POWER_BODY, "Power Dynamics step unchanged");
assert.equal(catalogValue(enCatalog, "soul.literacy.power.jump"), "Power Dynamics");
assert.ok(power.includes('targetId: "soul-card-power_dynamics"'));

const spark = stepBlock(soulSteps, "spark-bedrock-dominance");
assert.equal(catalogValue(enCatalog, "soul.literacy.spark.title"), "Spark, Bedrock, Dominance");
assert.equal(catalogValue(enCatalog, "soul.literacy.spark.body"), SPARK_BODY, "Spark & Glue step unchanged");
assert.equal(catalogValue(enCatalog, "soul.literacy.spark.jump"), "Spark & Glue");
assert.ok(spark.includes('targetId: "soul-card-spark_glue"'));

assert.ok(!hdCopy.includes("the context you picked"), "no stale context-you-picked");
assert.ok(
  !soulSteps.includes("architecture of the bond across work, life, and play"),
  "no stale work/life/play architecture line",
);

assert.ok(
  pkg.includes('"assert:soul-partner-cta-literacy"'),
  "package.json wires the new assert",
);

console.log("assert-soul-partner-cta-literacy: ok");
