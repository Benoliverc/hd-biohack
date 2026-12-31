import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  personalizeDutchTypes,
  personalizeEnglishTypes,
  resolveLoveEditorialText,
  resolvePlaybookBlock,
  resolvePlaybookCardTitle,
  resolvePlaybookLede,
  splitFallbackPlaybookBody,
  stripDuplicateLead,
} from "../src/lib/soulEditorialCopy.ts";
import { messages as en } from "../src/lib/i18n/messages/en.ts";
import { messages as nl } from "../src/lib/i18n/messages/nl.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const editorialSrc = fs.readFileSync(path.join(root, "src/lib/soulEditorialCopy.ts"), "utf8");
const playbookSrc = fs.readFileSync(
  path.join(root, "src/components/soul/SoulPlaybookPanel.tsx"),
  "utf8",
);
const loveSrc = fs.readFileSync(
  path.join(root, "src/components/soul/PartnerOverviewCard.tsx"),
  "utf8",
);
const cssSrc = fs.readFileSync(path.join(root, "src/components/soul/soul-nav.css"), "utf8");
const pageSrc = fs.readFileSync(path.join(root, "src/app/soul/page.tsx"), "utf8");

function words(s) {
  return String(s || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

const SAMPLE_PARAMS = {
  channel: "9-52",
  channel_id: "9-52",
  channel_ids: "9-52, 1-8",
  holders: "Ben & Maya",
  name: "Maya",
  other_name: "Maya",
  self_name: "Ben",
  friend_name: "Maya",
  extras: "concentration and exploration",
  listed: "Focus, Inspiration",
  a: "Emotional",
  b: "Sacral",
  profile_a: "6/2",
  profile_b: "5/1",
  profile: "6/2",
  self_type: "Generator",
  friend_type: "Projector",
  you_type: "Generator",
  they_type: "Projector",
  center: "Solar Plexus",
  centers: "Solar Plexus, Sacral",
  count: 2,
  n: 2,
};

// 1. All 7 new UI chrome keys in EN and NL
const CHROME_KEYS = [
  "soul.playbook.tryLabel",
  "soul.playbook.habitLabel",
  "soul.playbook.notesOne",
  "soul.playbook.notesMany",
  "soul.playbook.bridgesLabel",
  "soul.playbook.viewInChannels",
  "soul.partner.clickScrapeAria",
  "soul.partner.voiceNote",
];
for (const key of CHROME_KEYS) {
  assert.ok(typeof en[key] === "string" && en[key].trim().length > 0, `Missing EN key ${key}`);
  assert.ok(typeof nl[key] === "string" && nl[key].trim().length > 0, `Missing NL key ${key}`);
  assert.ok(!/[\u2014\u2013]/.test(en[key]), `Dash in EN key ${key}`);
  assert.ok(!/[\u2014\u2013]/.test(nl[key]), `Dash in NL key ${key}`);
  assert.ok(!/\b(u|uw)\b/i.test(nl[key]), `Formal Dutch in NL key ${key}: ${nl[key]}`);
}

// 2. Discover and validate all 37 Playbook block keys
const blockKeys = [...new Set([...editorialSrc.matchAll(/"(soul\.read\.block\.[^"]+)"/g)].map((m) => m[1]))];
assert.equal(blockKeys.length, 37, `Expected 37 Playbook block keys, got ${blockKeys.length}`);

const playbookStats = { enMaxSummary: 0, enMaxAction: 0, enMaxTotal: 0, nlMaxSummary: 0, nlMaxAction: 0, nlMaxTotal: 0, enSumTotal: 0, nlSumTotal: 0 };
for (const key of blockKeys) {
  for (const locale of ["en", "nl"]) {
    const view = resolvePlaybookBlock(
      locale,
      {
        headline: "Fallback headline",
        body: "Fallback body",
        headline_part: { key: key.replace(/\.body/, ".headline"), params: SAMPLE_PARAMS },
        body_part: { key, params: SAMPLE_PARAMS },
      },
      "Fallback headline",
      "Fallback body",
    );
    assert.ok(view.headline.trim().length > 0, `Empty headline for ${key} (${locale})`);
    assert.ok(view.summary.trim().length > 0, `Empty summary for ${key} (${locale})`);
    assert.ok(!/\{[a-z_]+\}/i.test(view.headline), `Unresolved placeholder in headline ${key} (${locale}): ${view.headline}`);
    assert.ok(!/\{[a-z_]+\}/i.test(view.summary), `Unresolved placeholder in summary ${key} (${locale}): ${view.summary}`);
    assert.ok(!/[\u2014\u2013]/.test(view.headline + " " + view.summary), `Dash in ${key} (${locale})`);
    const sw = words(view.summary);
    const aw = words(view.action || "");
    const tw = sw + aw;
    assert.ok(sw <= 42, `Summary too long (${sw}w > 42w) for ${key} (${locale}): ${view.summary}`);
    if (view.action) {
      assert.ok(!/\{[a-z_]+\}/i.test(view.action), `Unresolved placeholder in action ${key} (${locale}): ${view.action}`);
      assert.ok(!/[\u2014\u2013]/.test(view.action), `Dash in action ${key} (${locale})`);
      assert.ok(aw <= 24, `Action too long (${aw}w > 24w) for ${key} (${locale}): ${view.action}`);
    }
    assert.ok(tw <= 52, `Total too long (${tw}w > 52w) for ${key} (${locale})`);
    if (locale === "en") {
      playbookStats.enMaxSummary = Math.max(playbookStats.enMaxSummary, sw);
      playbookStats.enMaxAction = Math.max(playbookStats.enMaxAction, aw);
      playbookStats.enMaxTotal = Math.max(playbookStats.enMaxTotal, tw);
      playbookStats.enSumTotal += tw;
    } else {
      playbookStats.nlMaxSummary = Math.max(playbookStats.nlMaxSummary, sw);
      playbookStats.nlMaxAction = Math.max(playbookStats.nlMaxAction, aw);
      playbookStats.nlMaxTotal = Math.max(playbookStats.nlMaxTotal, tw);
      playbookStats.nlSumTotal += tw;
    }
  }
}

// 3. Playbook titles, 5 life ledes, focusHint.life
const CARD_IDS = ["somatic_playbook", "power_dynamics", "circuit_bridge", "spark_glue"];
for (const id of CARD_IDS) {
  for (const locale of ["en", "nl"]) {
    const title = resolvePlaybookCardTitle(locale, id, { key: `soul.read.card.${id}.title` }, "Fallback");
    assert.ok(title && title !== "Fallback", `Card title missing for ${id} (${locale})`);
    assert.ok(!/[\u2014\u2013]/.test(title), `Dash in card title ${id} (${locale})`);
  }
}
const LEDE_KEYS = [
  "soul.read.lede.magnetic_alchemy.life",
  "soul.read.lede.integrated_flow.life",
  "soul.read.lede.harmonic_sanctuary.life",
  "soul.read.lede.catalytic_growth.life",
  "soul.read.lede.spacious_explorers.life",
  "soul.read.focusHint.life",
];
for (const key of LEDE_KEYS) {
  for (const locale of ["en", "nl"]) {
    const text = resolvePlaybookLede(locale, { key }, "FALLBACK_LEDE");
    assert.ok(text && text !== "FALLBACK_LEDE", `Missing lede ${key} (${locale})`);
    assert.ok(!/[\u2014\u2013]/.test(text), `Dash in lede ${key} (${locale})`);
    assert.ok(words(text) <= 28, `Lede too long for ${key} (${locale}): ${text}`);
  }
}

// 4. splitFallbackPlaybookBody edge cases
const fb1 = splitFallbackPlaybookBody(
  "Heading",
  "First paragraph.\n\nSecond paragraph.\n\nHabit: Take a breath first.\n\nChannels: 9-52, 1-8.",
);
assert.equal(fb1.summary, "First paragraph. Second paragraph.");
assert.equal(fb1.actionKind, "habit");
assert.equal(fb1.action, "Take a breath first.");
assert.deepEqual(fb1.tags, ["9-52", "1-8"]);

const fb2 = splitFallbackPlaybookBody(
  "Heading",
  "Core point.\n\nWhat to do: Slow down.\n\nOn this pair: 20-34",
);
assert.equal(fb2.summary, "Core point.");
assert.equal(fb2.actionKind, "try");
assert.equal(fb2.action, "Slow down.");
assert.deepEqual(fb2.tags, ["20-34"]);

const fb3 = splitFallbackPlaybookBody(
  "Titel",
  "Kernpunt.\n\nWat te doen: Spreek een pauze af.",
);
assert.equal(fb3.summary, "Kernpunt.");
assert.equal(fb3.actionKind, "try");
assert.equal(fb3.action, "Spreek een pauze af.");

// 5. Love editorial bank: howYouLove, howTheyLove, throat, communicate, clash, authority, decide, harmony, centers
const TYPES = ["generator", "manifesting_generator", "manifestor", "projector", "reflector"];
const TYPE_LABELS = {
  generator: "Generator",
  manifesting_generator: "Manifesting Generator",
  manifestor: "Manifestor",
  projector: "Projector",
  reflector: "Reflector",
};
const LOVE_EN_BAD_VERBS = /\bYou\s+(is|has|gets|needs|wants|feels|moves|starts|sees|waits)\b/;
const LOVE_NL_BAD_VERBS = /\bJij\s+(is|heeft)\b/;

let loveItemWords = { en: [], nl: [] };

for (const t of TYPES) {
  for (const variant of ["named", "nameless"]) {
    for (const prefix of ["howYouLove", "howTheyLove"]) {
      const key = `soul.read.${prefix}.${t}.${variant}`;
      for (const locale of ["en", "nl"]) {
        const res = resolveLoveEditorialText(
          locale,
          { key, params: { name: "Maya" } },
          "FALLBACK",
          { name: "Maya" },
        );
        assert.ok(res && res !== "FALLBACK", `Missing ${key} (${locale})`);
        assert.ok(words(res) <= 28, `${key} (${locale}) too long (${words(res)}w): ${res}`);
        assert.ok(!/\{[a-z_]+\}/i.test(res), `Unresolved param in ${key} (${locale}): ${res}`);
        assert.ok(!/[\u2014\u2013]/.test(res), `Dash in ${key} (${locale})`);
        loveItemWords[locale].push(words(res));
      }
    }
  }
}

for (const key of [
  "soul.read.communicate.throat.you_open_they_defined.body",
  "soul.read.communicate.throat.you_defined_they_open.body",
  "soul.read.communicate.throat.both_defined.body",
  "soul.read.communicate.throat.both_open.body",
]) {
  for (const locale of ["en", "nl"]) {
    const res = resolveLoveEditorialText(
      locale,
      { key, params: { name: "Maya" } },
      "FALLBACK",
      { name: "Maya" },
    );
    assert.ok(res && res !== "FALLBACK", `Missing ${key} (${locale})`);
    assert.ok(!/\{[a-z_]+\}/i.test(res), `Unresolved param in ${key} (${locale})`);
    assert.ok(words(res) <= 28, `${key} (${locale}) too long (${words(res)}w): ${res}`);
  }
}

// Check all 25 ordered typeA x typeB pairs for communicate.pair and clash (+ withTempo)
const PAIR_ORDER = (a, b) => {
  const sorted = [a, b].sort();
  return `${sorted[0]}_${sorted[1]}`;
};
for (const a of TYPES) {
  for (const b of TYPES) {
    const pairKey = PAIR_ORDER(a, b);
    const youType = TYPE_LABELS[a];
    const theyType = TYPE_LABELS[b];
    const checkKeys = [
      `soul.read.communicate.pair.${pairKey}.body`,
      `soul.read.communicate.pair.${pairKey}.try`,
      `soul.read.clash.${pairKey}.body`,
      `soul.read.clash.${pairKey}.body.withTempo`,
      `soul.read.clash.${pairKey}.try`,
    ];
    for (const key of checkKeys) {
      for (const locale of ["en", "nl"]) {
        const res = resolveLoveEditorialText(
          locale,
          { key, params: { name: "Maya", you_type: youType, they_type: theyType } },
          "FALLBACK",
          { name: "Maya", youType, theyType },
        );
        assert.ok(res && res !== "FALLBACK", `Missing ${key} (${locale}) for ${a}x${b}`);
        assert.ok(!/\{name\}/i.test(res), `Leftover {name} in ${key} (${locale})`);
        assert.ok(!/\{[a-z_]+\}/i.test(res), `Unresolved param in ${key} (${locale}): ${res}`);
        assert.ok(!/\bthe other\b/i.test(res), `Leftover "the other" in ${key} (${locale}): ${res}`);
        assert.ok(!/[\u2014\u2013]/.test(res), `Dash in ${key} (${locale})`);
        if (locale === "en") {
          assert.ok(!LOVE_EN_BAD_VERBS.test(res), `Bad EN verb in ${key} (${a}x${b}): ${res}`);
        } else {
          assert.ok(!LOVE_NL_BAD_VERBS.test(res), `Bad NL verb in ${key} (${a}x${b}): ${res}`);
        }
        assert.ok(words(res) <= 36, `Love pair text too long (${words(res)}w) in ${key} (${locale}): ${res}`);
      }
    }
  }
}

// Sanity check personalize helpers directly (signature: text, name, youType, theyType)
assert.ok(
  personalizeEnglishTypes("The Generator pulls ahead and the Projector sees it.", "Maya", "Generator", "Projector")
    .includes("You pull ahead"),
);
assert.ok(
  personalizeDutchTypes("De Generator beweegt snel en de Projector ziet het.", "Maya", "Generator", "Projector")
    .includes("Jij"),
);

// Channel tag formatting (EN + NL, with and without holders, unknown ID non-duplicated)
const enSparkView = resolvePlaybookBlock(
  "en",
  {
    headline: "Spark",
    body: "Body",
    body_part: { key: "soul.read.block.spark.body", params: { channel_ids: "9-52" } },
  },
  "Spark",
  "Body",
);
assert.deepEqual(enSparkView.tags, ["Concentration (9-52)"]);
const nlSparkView = resolvePlaybookBlock(
  "nl",
  {
    headline: "Vonk",
    body: "Body",
    body_part: { key: "soul.read.block.spark.body", params: { channel_ids: "9-52" } },
  },
  "Vonk",
  "Body",
);
assert.deepEqual(nlSparkView.tags, ["Concentratie (9-52)"]);
const enDomView = resolvePlaybookBlock(
  "en",
  {
    headline: "Solo",
    body: "Body",
    body_part: { key: "soul.read.block.dominance.body", params: { channel_ids: "9-52", holders: "self" } },
  },
  "Solo",
  "Body",
);
assert.deepEqual(enDomView.tags, ["You: Concentration (9-52)"]);
const nlDomView = resolvePlaybookBlock(
  "nl",
  {
    headline: "Solo",
    body: "Body",
    body_part: { key: "soul.read.block.dominance.body", params: { channel_ids: "9-52", holders: "self" } },
  },
  "Solo",
  "Body",
);
assert.deepEqual(nlDomView.tags, ["Jij: Concentratie (9-52)"]);
const unknownTagView = resolvePlaybookBlock(
  "en",
  {
    headline: "Other",
    body: "Body",
    body_part: { key: "soul.read.block.spark.body", params: { channel_ids: "99-100" } },
  },
  "Other",
  "Body",
);
assert.deepEqual(unknownTagView.tags, ["99-100"]);

// Authority sides + decide.composed
const AUTH_KEYS = [
  "emotional",
  "sacral",
  "splenic",
  "ego",
  "self_projected",
  "lunar",
  "mental",
];
for (const auth of AUTH_KEYS) {
  for (const side of ["you", "they", "named"]) {
    const key = `soul.read.authority.side.${auth}.${side}`;
    for (const locale of ["en", "nl"]) {
      const res = resolveLoveEditorialText(locale, { key, params: { name: "Maya" } }, "FALLBACK", { name: "Maya" });
      assert.ok(res && res !== "FALLBACK", `Missing ${key} (${locale})`);
      assert.ok(!/\{[a-z_]+\}/i.test(res), `Unresolved param in ${key} (${locale})`);
      assert.ok(words(res) <= 22, `${key} (${locale}) too long (${words(res)}w): ${res}`);
    }
  }
}
for (const locale of ["en", "nl"]) {
  const composed = resolveLoveEditorialText(
    locale,
    {
      key: "soul.read.decide.composed",
      params: {
        you_key: "soul.read.authority.side.emotional.you",
        they_key: "soul.read.authority.side.sacral.named",
        name: "Maya",
      },
    },
    "FALLBACK",
    { name: "Maya" },
  );
  assert.ok(composed && composed !== "FALLBACK", `decide.composed failed (${locale})`);
  assert.ok(composed.includes("Maya"), `decide.composed missing Maya (${locale}): ${composed}`);
}

// Harmony keys (including Dutch channel_ids localization)
for (const locale of ["en", "nl"]) {
  const sh = resolveLoveEditorialText(
    locale,
    { key: "soul.read.harmony.sharedAuthority.body", params: { name: "Maya" } },
    "FALLBACK",
    { name: "Maya" },
  );
  assert.ok(sh && sh !== "FALLBACK", `Missing sharedAuthority (${locale})`);
  assert.ok(words(sh) >= 22 && words(sh) <= 46, `sharedAuthority (${locale}) expected 22..46w, got ${words(sh)}w: ${sh}`);
  const comp = resolveLoveEditorialText(
    locale,
    {
      key: "soul.read.harmony.companionship.body",
      params: { name: "Maya", listed: "Focus, Inspiration", channel_ids: "9-52, 1-8" },
    },
    "FALLBACK",
    { name: "Maya" },
  );
  assert.ok(comp && comp !== "FALLBACK", `Missing companionship (${locale})`);
  assert.ok(words(comp) >= 22 && words(comp) <= 46, `companionship (${locale}) expected 22..46w, got ${words(comp)}w: ${comp}`);
  assert.ok(!/\{[a-z_]+\}/i.test(comp), `Unresolved param in companionship (${locale}): ${comp}`);
  if (locale === "nl") {
    assert.ok(comp.includes(" en "), `Dutch companionship should join channels with 'en': ${comp}`);
  }
}

// All 36 center.* keys
const CENTERS = ["solar_plexus", "sacral", "throat", "g", "heart", "root", "spleen", "ajna", "head"];
const CENTER_STATES = ["you_open_they_defined", "you_defined_they_open", "both_defined", "both_open"];
for (const c of CENTERS) {
  for (const st of CENTER_STATES) {
    const key = `soul.read.center.${c}.${st}.body`;
    for (const locale of ["en", "nl"]) {
      const res = resolveLoveEditorialText(locale, { key, params: { name: "Maya" } }, "FALLBACK", { name: "Maya" });
      assert.ok(res && res !== "FALLBACK", `Missing ${key} (${locale})`);
      assert.ok(words(res) >= 22 && words(res) <= 46, `${key} (${locale}) expected 22..46w, got ${words(res)}w: ${res}`);
      assert.ok(!/\{[a-z_]+\}/i.test(res), `Unresolved param in ${key} (${locale})`);
      assert.ok(!/[\u2014\u2013]/.test(res), `Dash in ${key} (${locale})`);
    }
  }
}

// stripDuplicateLead
assert.equal(
  stripDuplicateLead("Wait a beat, then decide.", "Wait a beat, then decide. You take the night; Maya answers live."),
  "You take the night; Maya answers live.",
);
assert.equal(
  stripDuplicateLead("Wait a beat", "Keep both clocks visible."),
  "Keep both clocks visible.",
);

// 6. Hygiene across all touched files (no em/en dashes, no role="tablist", no informal-Dutch breach, no Tailwind var /opacity)
for (const [name, src] of [
  ["soulEditorialCopy.ts", editorialSrc],
  ["SoulPlaybookPanel.tsx", playbookSrc],
  ["PartnerOverviewCard.tsx", loveSrc],
  ["soul-nav.css", cssSrc],
  ["soul/page.tsx", pageSrc],
]) {
  assert.ok(!/[\u2014\u2013]/.test(src), `Em/en dash found in ${name}`);
  assert.ok(!/role="tablist"/.test(src), `role="tablist" forbidden in ${name}`);
  assert.ok(
    !/(bg|text|border)-(canvas|elevated|sunken|border|fg|growth|energy|focus)\/\d+/.test(src),
    `Invalid Tailwind CSS-var /opacity modifier in ${name}`,
  );
}

// Informal Dutch check on all nl: "..." lines inside soulEditorialCopy.ts
for (const match of editorialSrc.matchAll(/nl:\s*"([^"]+)"/g)) {
  const nlText = match[1];
  assert.ok(!/\b(u|uw)\b/i.test(nlText), `Formal Dutch found in soulEditorialCopy.ts: ${nlText}`);
  assert.ok(!/\d+\s*%/.test(nlText), `Percentage score found in NL copy: ${nlText}`);
}
for (const match of editorialSrc.matchAll(/en:\s*"([^"]+)"/g)) {
  const enText = match[1];
  assert.ok(!/\d+\s*%/.test(enText), `Percentage score found in EN copy: ${enText}`);
}

// 7. Wiring invariants
assert.ok(pageSrc.includes("<SoulPlaybookPanel"), "soul/page.tsx must mount SoulPlaybookPanel");
assert.ok(pageSrc.includes("openCardId={openPlaybookCard}"), "soul/page.tsx must pass openCardId");
assert.ok(pageSrc.includes("key={`love-${friendId ?? \"none\"}`}"), "soul/page.tsx must key PartnerOverviewCard by friendId");
assert.ok(playbookSrc.includes('id="soul-chapter-playbook"'), "SoulPlaybookPanel must keep soul-chapter-playbook id");
assert.ok(playbookSrc.includes('id="soul-cards"'), "SoulPlaybookPanel must keep soul-cards id");
assert.ok(playbookSrc.includes("openCardId === undefined ? (cards[0]?.id ?? null) : openCardId"), "SoulPlaybookPanel must auto-open lead card");
assert.ok(playbookSrc.includes('t("soul.playbook.bridgesLabel")'), "SoulPlaybookPanel must keep bridgesLabel");
assert.ok(playbookSrc.includes("resolveDriverChannelJump"), "SoulPlaybookPanel must resolve bridge channel jumps");
assert.ok(playbookSrc.includes('t("soul.playbook.viewInChannels")'), "SoulPlaybookPanel must render viewInChannels label");
assert.ok(!playbookSrc.includes("PartnerNuanceBlock"), "SoulPlaybookPanel must not duplicate PartnerNuanceBlock inside bridges");
assert.ok(
  pageSrc.includes("onJumpToChannel={handleJumpToChannel}") &&
    pageSrc.indexOf("onJumpToChannel={handleJumpToChannel}", pageSrc.indexOf("<SoulPlaybookPanel")) > pageSrc.indexOf("<SoulPlaybookPanel"),
  "soul/page.tsx must pass onJumpToChannel={handleJumpToChannel} to SoulPlaybookPanel",
);
assert.ok(loveSrc.includes('role="group"'), "PartnerOverviewCard must use role=group for Click/Scrape toggle");
assert.ok(loveSrc.includes("aria-pressed="), "PartnerOverviewCard must use aria-pressed");

// Card Footer invariants (zero left-accent bars) and expanded 6/2 + 5/1 summary
for (const locale of ["en", "nl"]) {
  const prView = resolvePlaybookBlock(
    locale,
    {
      headline: "Profile match",
      body: "Body",
      body_part: {
        key: "soul.read.block.profileResonance.body.6_2_5_1",
        params: { profile_a: "6/2", profile_b: "5/1" },
      },
    },
    "Profile match",
    "Body",
  );
  assert.ok(
    words(prView.summary) >= 28,
    `profileResonance 6_2_5_1 (${locale}) should be expanded (>= 28w), got ${words(prView.summary)}w`,
  );
}
const rewriteCssStart = cssSrc.indexOf("/* Rewritten Soul Playbook cards */");
const rewriteCssEnd = cssSrc.indexOf("@media (prefers-reduced-motion: reduce)");
assert.ok(rewriteCssStart > 0 && rewriteCssEnd > rewriteCssStart, "Found rewritten Playbook/Love CSS section");
const rewriteCss = cssSrc.slice(rewriteCssStart, rewriteCssEnd);
assert.ok(!/border-left/i.test(rewriteCss), "Rewritten Playbook/Love CSS must not use border-left accent bars");
assert.ok(!/border-l-/i.test(loveSrc), "PartnerOverviewCard must not use Tailwind border-l- bars");
assert.ok(cssSrc.includes(".soul-cue-pill"), "soul-nav.css must define .soul-cue-pill");
assert.ok(playbookSrc.includes("soul-cue-pill"), "SoulPlaybookPanel must render soul-cue-pill");
assert.ok(loveSrc.includes("soul-cue-pill"), "PartnerOverviewCard must render soul-cue-pill");

const avgEnPb = (playbookStats.enSumTotal / blockKeys.length).toFixed(1);
const avgNlPb = (playbookStats.nlSumTotal / blockKeys.length).toFixed(1);
const avgEnLove = (loveItemWords.en.reduce((a, b) => a + b, 0) / loveItemWords.en.length).toFixed(1);
const avgNlLove = (loveItemWords.nl.reduce((a, b) => a + b, 0) / loveItemWords.nl.length).toFixed(1);
console.log(
  `PASS assert-soul-love-playbook-rewrite (playbook avg EN ${avgEnPb}w / max ${playbookStats.enMaxTotal}w, NL ${avgNlPb}w / max ${playbookStats.nlMaxTotal}w; love style avg EN ${avgEnLove}w, NL ${avgNlLove}w)`,
);
