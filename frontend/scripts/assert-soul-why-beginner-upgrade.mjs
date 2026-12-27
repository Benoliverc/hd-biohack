/**
 * Regression assertions for upgraded Soul "Why it feels this way" (V2 Human & Simple):
 * - Pure TS soulWhyExplainer.ts covers all 5 signatures, 5 undertones, and 8 badge IDs (EN + NL)
 * - Everyday trigger pill, 1-sentence mentalModel, human-first center labels, zero electrical jargon
 * - Zero untranslated English inside Dutch copy, informal Dutch only, zero em/en dashes, zero %
 * - Exact 9-center mini schematic states (switched_on, steady, open) + valid jump targets
 * - Preserved disclosure pattern, SoulHeroCard invariants, Card Footer (zero border-left bars)
 * Run: npx tsx scripts/assert-soul-why-beginner-upgrade.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildSoulWhyModel } from "../src/lib/soulWhyExplainer.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const explainerSrc = read("src/lib/soulWhyExplainer.ts");
const miniSrc = read("src/components/soul/SoulWhyMiniChart.tsx");
const heroSrc = read("src/components/soul/SoulHeroCard.tsx");
const cssSrc = read("src/components/soul/soul-nav.css");
const pageSrc = read("src/app/soul/page.tsx");

function wc(s) {
  return String(s || "").trim().split(/\s+/).filter(Boolean).length;
}

const SIGNATURES = [
  "magnetic_alchemy",
  "integrated_flow",
  "harmonic_sanctuary",
  "catalytic_growth",
  "spacious_explorers",
];

const BADGES = [
  { id: "mutual_split_bridge", label: "Split", description: "d", detail: "Split + Split, Single together" },
  { id: "shared_compass", label: "G", description: "d", detail: "Open G + Open G" },
  { id: "intimacy_lock", label: "Intimacy", description: "d", detail: "59-6" },
  { id: "integration_triad", label: "Triad cross", description: "d", detail: "Gate 10 meets 20-34" },
  { id: "integration_triad", label: "Triad comp", description: "d", detail: "Composite triad" },
  { id: "tribal_bond", label: "Care", description: "d", detail: "19-49" },
  { id: "mirror_gates", label: "Mirror", description: "d", detail: "Shared Gate 24" },
  { id: "composite_8_1", label: "8-1", description: "d", detail: "8 defined / 1 open" },
  { id: "composite_9_0", label: "9-0", description: "d", detail: "9 defined / 0 open" },
  { id: "future_custom_badge", label: "Future Signal", description: "Something new from backend.", detail: "Gate 42" },
];

const STRIP_8_1 = [
  { center: "Head", self: "open", friend: "open", direction: "both_open", hint: "" },
  { center: "Ajna", self: "defined", friend: "open", direction: "self_to_friend", hint: "" },
  { center: "Throat", self: "open", friend: "defined", direction: "friend_to_self", hint: "" },
  { center: "G", self: "open", friend: "open", direction: "both_open", hint: "" },
  { center: "Heart", self: "defined", friend: "open", direction: "self_to_friend", hint: "" },
  { center: "Solar_Plexus", self: "defined", friend: "defined", direction: "both_defined", hint: "" },
  { center: "Sacral", self: "defined", friend: "open", direction: "self_to_friend", hint: "" },
  { center: "Spleen", self: "open", friend: "defined", direction: "friend_to_self", hint: "" },
  { center: "Root", self: "defined", friend: "open", direction: "self_to_friend", hint: "" },
];

const COMPOSITE_8_1 = {
  defined_count: 8,
  open_count: 1,
  definition: "Single",
  defined_centers: ["Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root"],
};

function makeResult({ signatureId, secondaryId, badges, role = "partner" }) {
  return {
    self: { label: "Ben", type: "Generator" },
    friend: { label: role === "partner" ? "Maya Lee" : "Sam Lee", type: "Projector", role },
    context: "life",
    playbook: { id: "life", label: "Life", card_order: [] },
    signature: { id: signatureId, label: signatureId, subtext: "sub" },
    secondary_signature: secondaryId ? { id: secondaryId, label: secondaryId, subtext: "sub2" } : null,
    badges,
    spectrums: [],
    cards: [],
    channel_roles: {
      electromagnetic: [{ gates: [59, 6], channel: "Intimacy" }, { gates: [9, 52], channel: "Concentration" }],
      companionship: [{ gates: [49, 19], channel: "Synthesis" }],
      compromise: [{ gates: [10, 34], channel: "Exploration", full: "friend" }],
      dominance: [{ gates: [37, 40], channel: "Community", holder: "self" }],
    },
    split_bridges: [],
    conditioning_strip: STRIP_8_1,
    composite: COMPOSITE_8_1,
    disclaimer: "Educational",
  };
}

const FORBIDDEN = /[\u2013\u2014]|\bplain language\b|\bmostly open\b|\bgrotendeels open\b|\bburnout\b|\bexhaustion\b|8 defined, 1 open|\d+\s*%/i;
const JARGON = /\bwiring\b|\bcircuit\b|\bsnaps on\b|\banchored\b/i;
const NL_ENGLISH_LEAK = /Split \+ Split|Single together/i;
const FORMAL_NL = /(^|[^A-Za-zÀ-ÿ\\])[uU][wW]?(?![A-Za-zÀ-ÿ])/;

// 1. Validate all 5 signatures + 5 secondary undertones + all badges in EN and NL
for (let i = 0; i < SIGNATURES.length; i += 1) {
  const sig = SIGNATURES[i];
  const sec = SIGNATURES[(i + 1) % SIGNATURES.length];
  for (const locale of ["en", "nl"]) {
    const model = buildSoulWhyModel({
      locale,
      result: makeResult({ signatureId: sig, secondaryId: sec, badges: BADGES, role: "partner" }),
      isPartner: true,
      friendLabel: "Maya Lee",
    });

    assert.equal(model.centers.length, 9, `9 centers required for ${sig}/${locale}`);
    assert.equal(model.centers.find((c) => c.key === "G")?.state, "switched_on");
    assert.equal(model.centers.find((c) => c.key === "G")?.label, locale === "nl" ? "Richting (G-center)" : "Direction (G Center)");
    assert.equal(model.centers.find((c) => c.key === "Head")?.state, "open");
    assert.equal(model.centers.find((c) => c.key === "Solar_Plexus")?.state, "steady");
    assert.equal(model.defaultCenterKey, "G");
    assert.equal(model.selfDefinedCount, 5);
    assert.equal(model.friendDefinedCount, 3);
    assert.equal(model.compositeDefined, 8);
    assert.equal(model.compositeOpen, 1);

    // V2 mental model & readable pill
    assert.ok(model.mentalModel.includes("Maya"), "mentalModel speaks directly about friendName");
    assert.ok(wc(model.mentalModel) <= 38, `mentalModel concise (${wc(model.mentalModel)}w)`);
    assert.equal(model.summaryPill, locale === "nl" ? "2 vonken · 8 van 9 actief" : "2 sparks · 8 of 9 active");

    // Open-typography 3 summary rows
    assert.equal(model.summaryRows.length, 3, "3 summary rows expected");
    for (const r of model.summaryRows) {
      assert.doesNotMatch(`${r.title} ${r.body}`, FORBIDDEN);
      assert.doesNotMatch(`${r.title} ${r.body}`, JARGON);
      if (locale === "nl") {
        assert.doesNotMatch(`${r.title} ${r.body}`, FORMAL_NL);
      }
    }

    // Center captions free of jargon
    for (const c of model.centers) {
      assert.doesNotMatch(c.detailLine, FORBIDDEN);
      assert.doesNotMatch(c.detailLine, JARGON);
      if (locale === "nl") {
        assert.doesNotMatch(c.detailLine, FORMAL_NL);
      }
    }

    // Main pattern + undertone
    assert.ok(model.mainPattern?.explanation && model.mainPattern.undertone);
    assert.ok(wc(model.mainPattern.explanation) <= 30);
    assert.ok(wc(model.mainPattern.undertone) <= 24);
    assert.doesNotMatch(`${model.mainPattern.explanation} ${model.mainPattern.undertone}`, FORBIDDEN);
    assert.doesNotMatch(`${model.mainPattern.explanation} ${model.mainPattern.undertone}`, JARGON);

    // All 10 badge variants (8 known + composite triad + unknown)
    assert.equal(model.signals.length, BADGES.length);
    for (const s of model.signals) {
      assert.ok(s.title.trim().length > 0, `Empty title for ${s.id}`);
      assert.ok(s.whatItFeelsLike.trim().length > 0, `Empty copy for ${s.id}`);
      assert.ok(s.footnote.trim().length > 0, `Empty footnote for ${s.id}`);
      assert.ok(s.takeaway.trim().length > 0, `Empty takeaway for ${s.id}`);
      assert.ok(s.ctaLabel.trim().length > 0, `Empty ctaLabel for ${s.id}`);
      assert.ok(wc(s.whatItFeelsLike) <= 34, `whatItFeelsLike too long (${wc(s.whatItFeelsLike)}w) for ${s.id} (${locale})`);
      assert.ok(wc(s.takeaway) <= 20, `takeaway too long (${wc(s.takeaway)}w) for ${s.id} (${locale})`);
      assert.ok(s.target && s.target.kind, `Missing jump target for ${s.id}`);
      const all = `${s.title} ${s.whatItFeelsLike} ${s.footnote} ${s.takeaway} ${s.ctaLabel}`;
      assert.doesNotMatch(all, FORBIDDEN, `Forbidden token in ${s.id} (${locale})`);
      assert.doesNotMatch(all, JARGON, `Electrical jargon in ${s.id} (${locale}): ${all}`);
      if (locale === "nl") {
        assert.doesNotMatch(all, FORMAL_NL, `Formal Dutch in ${s.id}`);
        assert.doesNotMatch(all, NL_ENGLISH_LEAK, `Untranslated English in Dutch ${s.id}: ${all}`);
      }
    }

    const byId = new Map(model.signals.map((s) => [s.id, s]));
    assert.equal(byId.get("mutual_split_bridge").target.kind, "playbook");
    assert.equal(byId.get("mutual_split_bridge").target.cardId, "circuit_bridge");
    assert.equal(byId.get("shared_compass").target.kind, "center");
    assert.equal(byId.get("shared_compass").target.center, "G");
    assert.equal(byId.get("intimacy_lock").target.elementId, "soul-channel-em-6-59");
    assert.equal(byId.get("tribal_bond").target.elementId, "soul-channel-comp-19-49");

    assert.deepEqual(
      model.bridgePills.map((p) => p.id),
      ["bridge-love", "bridge-channels", "bridge-centers"],
    );
  }
}

// 2. Non-partner bridge pills replace Love with Playbook + fallback summaryPill with 0 sparks
const friendModel = buildSoulWhyModel({
  locale: "en",
  result: {
    ...makeResult({ signatureId: "harmonic_sanctuary", secondaryId: null, badges: [], role: "friend" }),
    channel_roles: { companionship: [{ gates: [1, 8], channel: "Inspiration" }] },
  },
  isPartner: false,
  friendLabel: "Sam Lee",
});
assert.deepEqual(
  friendModel.bridgePills.map((p) => p.id),
  ["bridge-playbook", "bridge-channels", "bridge-centers"],
);
assert.equal(friendModel.summaryPill, "1 shared · 8 of 9 active");

// 3. Static hygiene, Card Footer (zero border-left), disclosure & wiring invariants
for (const [name, src] of [
  ["soulWhyExplainer.ts", explainerSrc],
  ["SoulWhyMiniChart.tsx", miniSrc],
  ["SoulHeroCard.tsx", heroSrc],
  ["soul-nav.css", cssSrc],
  ["soul/page.tsx", pageSrc],
]) {
  assert.doesNotMatch(src, /[\u2013\u2014]/, `Em/en dash found in ${name}`);
  assert.doesNotMatch(src, /role="tablist"/, `role="tablist" forbidden in ${name}`);
  assert.doesNotMatch(
    src,
    /(bg|text|border)-(canvas|elevated|sunken|border|fg|growth|energy|focus)\/\d+/,
    `Invalid Tailwind CSS-var /opacity modifier in ${name}`,
  );
}
for (const [name, src] of [
  ["soulWhyExplainer.ts", explainerSrc],
  ["SoulWhyMiniChart.tsx", miniSrc],
  ["SoulHeroCard.tsx", heroSrc],
]) {
  assert.doesNotMatch(src, /dot meter|center-bar|soul-hero-dots|8 defined, 1 open|plain language/i, `Forbidden token in ${name}`);
}

const whyCssStart = cssSrc.indexOf('/* Upgraded Soul "Why it feels this way"');
const whyCssEnd = cssSrc.indexOf("@media (prefers-reduced-motion: reduce)");
assert.ok(whyCssStart > 0 && whyCssEnd > whyCssStart, "Found .soul-why-* CSS block");
assert.doesNotMatch(cssSrc.slice(whyCssStart, whyCssEnd), /border-left/i, ".soul-why-* CSS must not use border-left accent bars");

assert.ok(heroSrc.includes('className="disclosure group soul-hero-why"'), "SoulHeroCard uses shared disclosure pattern");
assert.ok(heroSrc.includes("data-disclosure-chevron"), "SoulHeroCard has data-disclosure-chevron");
assert.ok(heroSrc.includes("soul-why-summary-pill"), "SoulHeroCard shows summary preview pill");
assert.ok(heroSrc.includes("<SoulWhyMiniChart"), "SoulHeroCard renders SoulWhyMiniChart");
assert.ok(heroSrc.includes("soul-why-bridge-pill"), "SoulHeroCard renders compact bridge pills");
assert.ok(pageSrc.includes("onJumpToChannel={handleJumpToChannel}"));
assert.ok(pageSrc.includes("onJumpToCenter={handleJumpToCenter}"));
assert.ok(pageSrc.includes("onJumpToPlaybookCard={handleJumpToPlaybookCard}"));
assert.ok(pageSrc.includes("onJumpToLove={handleJumpToLove}"));
assert.ok(pageSrc.includes("onJumpSection={handleSoulJump}"));

console.log("PASS assert-soul-why-beginner-upgrade (V2 Human & Simple)");
