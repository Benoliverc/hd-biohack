/**
 * Soul Spectrums & Channels v2 upgrade regression assertions:
 * - EN/NL soul.upgrade.* parity, placeholders, zero unused/unresolved keys, informal Dutch, zero em/en dashes
 * - All 14 backend spectrum driver kinds from soul_sync.py handled & routed accurately
 * - Visual gate split resolution (EN/NL, exact gates + fallback)
 * - Compromise dynamicIntro + tryThis extraction (EN "What to do:" + NL "Wat te doen:")
 * - soul/page.tsx wiring (cards, bridges, gates, friendName, multi-destination callbacks, center highlight)
 * - Component & CSS invariants (preserved testids, conditional aria-controls, unique driver testids, zero role="tablist", zero Tailwind /opacity)
 * Run: npx tsx scripts/assert-soul-spectrums-channels-upgrade.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { todaySoulMessages as en } from "../src/lib/i18n/messages/todaySoul.en.ts";
import { todaySoulMessages as nl } from "../src/lib/i18n/messages/todaySoul.nl.ts";
import {
  SOUL_CHANNEL_ROLES,
  SPECTRUM_DRIVER_KINDS,
  channelConnectedCenters,
  dedupeSpectrumDrivers,
  driverTone,
  extractCompromiseTuningByChannel,
  extractDynamicIntro,
  extractTryThis,
  resolveChannelGateSplit,
  resolveDriverChannelJump,
  resolveDriverTarget,
  spectrumBand,
  spectrumDriverTestId,
  spectrumPolarityLabel,
} from "../src/lib/soulMechanicsUpgrade.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(root, "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const page = read("src/app/soul/page.tsx");
const panel = read("src/components/soul/SoulSpectrumsPanel.tsx");
const explorer = read("src/components/soul/SoulChannelsExplorer.tsx");
const partnerCard = read("src/components/soul/PartnerOverviewCard.tsx");
const helper = read("src/lib/soulMechanicsUpgrade.ts");
const navCss = read("src/components/soul/soul-nav.css");
const globalsCss = read("src/app/globals.css");
const enRaw = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlRaw = read("src/lib/i18n/messages/todaySoul.nl.ts");
const soulSyncPy = readFileSync(resolve(repoRoot, "backend/app/hd/soul_sync.py"), "utf8");

// --- 1. EN/NL soul.upgrade.* parity, placeholders, dashes, informal Dutch ---
const enKeys = Object.keys(en).filter((k) => k.startsWith("soul.upgrade.")).sort();
const nlKeys = Object.keys(nl).filter((k) => k.startsWith("soul.upgrade.")).sort();
assert.deepEqual(enKeys, nlKeys, "EN and NL soul.upgrade.* key sets must match");
assert.ok(enKeys.length >= 100, `Expected expanded soul.upgrade.* catalog, got ${enKeys.length}`);

function placeholders(str) {
  return [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

for (const key of enKeys) {
  const eVal = String(en[key]);
  const nVal = String(nl[key]);
  assert.ok(eVal.length > 0, `EN empty value for ${key}`);
  assert.ok(nVal.length > 0, `NL empty value for ${key}`);
  assert.deepEqual(placeholders(eVal), placeholders(nVal), `Placeholder mismatch for ${key}`);
  assert.doesNotMatch(eVal, /[\u2013\u2014]/, `EN dash in ${key}`);
  assert.doesNotMatch(nVal, /[\u2013\u2014]/, `NL dash in ${key}`);
  assert.doesNotMatch(nVal, /(^|[^A-Za-zÀ-ÿ])[uU](?![A-Za-zÀ-ÿ])/, `NL formal u in ${key}`);
  assert.doesNotMatch(nVal, /(^|[^A-Za-zÀ-ÿ])[uU]w\b/, `NL formal uw in ${key}`);
}

// Check em/en dashes outside line 1 comment of catalogs and in all code/CSS files
for (const [label, raw] of [
  ["todaySoul.en.ts (after line 1)", enRaw.split("\n").slice(1).join("\n")],
  ["todaySoul.nl.ts (after line 1)", nlRaw.split("\n").slice(1).join("\n")],
  ["soulMechanicsUpgrade.ts", helper],
  ["SoulSpectrumsPanel.tsx", panel],
  ["SoulChannelsExplorer.tsx", explorer],
  ["soul/page.tsx", page],
  ["soul-nav.css", navCss],
]) {
  assert.doesNotMatch(raw, /[\u2013\u2014]/, `${label} must have zero en/em dashes`);
}

// Check all soul.upgrade.* keys are referenced (directly or via dynamic template prefixes)
const codeBlob = `${helper}\n${panel}\n${explorer}\n${page}`;
const dynamicCovered = (key) => {
  if (key.startsWith("soul.upgrade.driver.")) {
    const suffix = key.slice("soul.upgrade.driver.".length);
    return suffix === "unknown" || SPECTRUM_DRIVER_KINDS.includes(suffix);
  }
  if (key.startsWith("soul.upgrade.center.")) {
    return helper.includes("soul.upgrade.center.${key}");
  }
  if (key.startsWith("soul.upgrade.channels.role.")) {
    const suffix = key.slice("soul.upgrade.channels.role.".length);
    return SOUL_CHANNEL_ROLES.includes(suffix) && explorer.includes("soul.upgrade.channels.role.${role}");
  }
  if (key.startsWith("soul.upgrade.channels.roleHelp.")) {
    const suffix = key.slice("soul.upgrade.channels.roleHelp.".length);
    return SOUL_CHANNEL_ROLES.includes(suffix) && explorer.includes("soul.upgrade.channels.roleHelp.${role}");
  }
  return false;
};

const unusedKeys = enKeys.filter((k) => !codeBlob.includes(k) && !dynamicCovered(k));
assert.deepEqual(unusedKeys, [], `Unused soul.upgrade.* keys: ${unusedKeys.join(", ")}`);

// Check every literal soul.upgrade.* string in code resolves in both EN and NL
const literalRefs = [...new Set([...codeBlob.matchAll(/"(soul\.upgrade\.[A-Za-z0-9_.]+)"/g)].map((m) => m[1]))];
const unresolvedKeys = literalRefs.filter((k) => !(k in en) || !(k in nl));
assert.deepEqual(unresolvedKeys, [], `Unresolved soul.upgrade.* refs: ${unresolvedKeys.join(", ")}`);

// --- 2. All 14 backend driver kinds covered and accurately routed ---
const pyBuildStart = soulSyncPy.indexOf("def build_spectrums(");
const pyBuildEnd = soulSyncPy.indexOf("def _holder_label(", pyBuildStart);
assert.ok(pyBuildStart > 0 && pyBuildEnd > pyBuildStart, "Locate build_spectrums in soul_sync.py");
const pyKinds = [...new Set([...soulSyncPy.slice(pyBuildStart, pyBuildEnd).matchAll(/"kind":\s*"([a-z_]+)"/g)].map((m) => m[1]))].sort();
assert.equal(pyKinds.length, 14, `Expected 14 backend driver kinds, found ${pyKinds.length}`);
assert.deepEqual([...SPECTRUM_DRIVER_KINDS].sort(), pyKinds, "SPECTRUM_DRIVER_KINDS matches soul_sync.py");

const mockRoles = {
  electromagnetic: [{ channel: "Intimacy", gates: [6, 59] }],
  companionship: [{ channel: "Awakening", gates: [10, 20] }],
  compromise: [{ channel: "Concentration", gates: [9, 52], full: "self" }],
  dominance: [{ channel: "Charisma", gates: [20, 34], holder: "friend" }],
};
const mockBridges = [{ gate: 6, channel: "Intimacy" }];

assert.deepEqual(resolveDriverTarget({ kind: "electromagnetic", pts: 18, channel: "Intimacy", gates: [6, 59] }, mockRoles).kind, "channel");
assert.equal(resolveDriverTarget({ kind: "intimacy_lock", pts: 12 }, mockRoles).kind, "channel");
const triadTarget = resolveDriverTarget({ kind: "integration_triad", pts: 10 }, mockRoles);
assert.equal(triadTarget.kind, "channel");
assert.equal(triadTarget.jump.channelId, "10-20");

const bridgeHit = resolveDriverTarget({ kind: "hanging_bridge", pts: 15, gate: 6 }, {}, mockBridges);
assert.equal(bridgeHit.kind, "playbook");
assert.equal(bridgeHit.cardId, "circuit_bridge");

const bridgeMatch = resolveDriverTarget({ kind: "hanging_bridge", pts: 15, gate: 6 }, mockRoles, mockBridges);
assert.equal(bridgeMatch.kind, "channel");
assert.equal(bridgeMatch.jump.elementId, "soul-channel-em-6-59");

assert.deepEqual(resolveDriverTarget({ kind: "new_motor", pts: 8, center: "Solar_Plexus" }, mockRoles), {
  kind: "center",
  center: "Solar_Plexus",
});
assert.deepEqual(resolveDriverTarget({ kind: "shared_compass", pts: 15 }, mockRoles), {
  kind: "center",
  center: "G",
});
assert.deepEqual(resolveDriverTarget({ kind: "mutual_or_single_flow", pts: 40 }, mockRoles), {
  kind: "playbook",
  cardId: "circuit_bridge",
});
for (const k of ["sacral_asymmetry", "double_emotional", "authority_speed_gap"]) {
  assert.deepEqual(resolveDriverTarget({ kind: k, pts: 10 }, mockRoles), {
    kind: "playbook",
    cardId: "somatic_playbook",
  });
}
assert.deepEqual(resolveDriverTarget({ kind: "shared_authority", pts: 20 }, mockRoles, null, { isPartner: true }), {
  kind: "love",
  elementId: "soul-love-decide",
});
assert.deepEqual(resolveDriverTarget({ kind: "shared_authority", pts: 20 }, mockRoles, null, { isPartner: false }), {
  kind: "none",
});
assert.deepEqual(resolveDriverTarget({ kind: "unknown_future_kind", pts: 1 }, mockRoles), {
  kind: "none",
});

assert.equal(driverTone({ kind: "intimacy_lock", pts: 12 }, { kind: "none" }), "spark");
assert.equal(driverTone({ kind: "shared_compass", pts: 15 }, { kind: "center", center: "G" }), "shared");
assert.equal(driverTone({ kind: "compromise", pts: 12 }, { kind: "none" }), "growth");
assert.equal(driverTone({ kind: "dominance", pts: 8 }, { kind: "none" }), "solo");
assert.equal(driverTone({ kind: "unknown", pts: 1 }, { kind: "none" }), "neutral");

// Spectrum helpers
assert.equal(spectrumBand(15), "low");
assert.equal(spectrumBand(30), "mid");
assert.equal(spectrumBand(59), "mid");
assert.equal(spectrumBand(60), "high");
assert.notEqual(
  spectrumDriverTestId("auric_charge", { kind: "electromagnetic" }, 0),
  spectrumDriverTestId("auric_charge", { kind: "electromagnetic" }, 1),
);
assert.deepEqual(channelConnectedCenters([6, 59], "en"), ["Solar Plexus", "Sacral"]);
assert.deepEqual(channelConnectedCenters([6, 59], "nl"), ["Solar Plexus", "Sacraal"]);

// --- 3. Visual gate split resolution (EN/NL, exact + fallback) ---
const emSplitEn = resolveChannelGateSplit(
  { role: "electromagnetic", gates: [6, 59], holder: null, full: null },
  "en",
  { friendName: "Liam", selfGates: new Set([6]), friendGates: new Set([59]) },
);
assert.equal(emSplitEn.selfLabel, "Gate 6");
assert.equal(emSplitEn.friendLabel, "Gate 59");
assert.equal(emSplitEn.summary, "You hold Gate 6, Liam holds Gate 59");

const emSplitNl = resolveChannelGateSplit(
  { role: "electromagnetic", gates: [6, 59], holder: null, full: null },
  "nl",
  { friendName: "Liam", selfGates: new Set([6]), friendGates: new Set([59]) },
);
assert.equal(emSplitNl.summary, "Jij houdt gate 6 vast, Liam houdt gate 59 vast");

const emFallback = resolveChannelGateSplit(
  { role: "electromagnetic", gates: [6, 59], holder: null, full: null },
  "en",
);
assert.equal(emFallback.selfLabel, "One gate");
assert.equal(emFallback.friendLabel, "One gate");

const compSplit = resolveChannelGateSplit(
  { role: "companionship", gates: [10, 20], holder: null, full: null },
  "en",
  { friendName: "Maya" },
);
assert.equal(compSplit.selfTone, "full");
assert.equal(compSplit.friendTone, "full");
assert.equal(compSplit.summary, "You and Maya both hold the full channel (10-20)");

const growthSplit = resolveChannelGateSplit(
  { role: "compromise", gates: [9, 52], holder: null, full: "self" },
  "en",
  { friendName: "Kenji", selfGates: new Set([9, 52]), friendGates: new Set([52]) },
);
assert.equal(growthSplit.selfLabel, "Full 9-52");
assert.equal(growthSplit.friendLabel, "Gate 52 only");
assert.equal(growthSplit.summary, "You hold full 9-52, Kenji holds Gate 52");

const growthFallback = resolveChannelGateSplit(
  { role: "compromise", gates: [9, 52], holder: null, full: "friend" },
  "nl",
  { friendName: "Kenji" },
);
assert.equal(growthFallback.selfLabel, "Eén gate");
assert.equal(growthFallback.summary, "Kenji houdt het volledige kanaal 9-52 vast, jij houdt één gate vast");

const domSplit = resolveChannelGateSplit(
  { role: "dominance", gates: [20, 34], holder: "friend", full: null },
  "en",
  { friendName: "Sam" },
);
assert.equal(domSplit.selfTone, "open");
assert.equal(domSplit.friendTone, "full");
assert.equal(domSplit.summary, "Sam brings full 20-34; you experience it cleanly");

// --- 4. Compromise dynamicIntro + tryThis extraction (EN + NL) ---
const enSample = "You hold the full channel.\n\nWhat to do: agree on a pause window.";
assert.equal(extractDynamicIntro(enSample), "You hold the full channel.");
assert.equal(extractTryThis(enSample), "agree on a pause window.");

const nlSample = "Jij houdt het volledige kanaal vast.\n\nWat te doen: spreek een pauze af.";
assert.equal(extractDynamicIntro(nlSample), "Jij houdt het volledige kanaal vast.");
assert.equal(extractTryThis(nlSample), "spreek een pauze af.");

assert.equal(extractDynamicIntro("What to do: start small."), "");
const tuningMap = extractCompromiseTuningByChannel([
  {
    id: "power_dynamics",
    title: "Power Dynamics",
    body_blocks: [
      {
        headline: "Concentration Tuning",
        body: enSample,
        body_part: { key: "soul.read.block.concentrationTuning.body.self", params: { channel_id: "9-52" } },
      },
    ],
  },
]);
assert.equal(tuningMap["9-52"].dynamicIntro, "You hold the full channel.");
assert.equal(tuningMap["9-52"].tryThis, "agree on a pause window.");

// --- 5. Page wiring invariants ---
for (const token of [
  "cards={result.cards}",
  "bridges={allBridges}",
  "selfGates={selfGates}",
  "friendGates={friendGates}",
  "friendName={friendFirstName}",
  "onJumpToChannel={",
  "onJumpToCenter={",
  "onJumpToPlaybookCard={",
  "onJumpToLove={",
  "onClearHighlight={",
  "onOpenCenters={",
]) {
  assert.ok(page.includes(token), `soul/page.tsx missing ${token}`);
}
const centersPanel = read("src/components/soul/SoulCentersPanel.tsx");
assert.ok(centersPanel.includes("id={`soul-center-${item.center}`}"), "SoulCentersPanel missing soul-center id");
assert.ok(centersPanel.includes("is-highlighted"), "SoulCentersPanel missing is-highlighted");

// --- 6. Component & CSS invariants ---
assert.ok(!("soul.upgrade.spectrum.points" in en), "EN must omit removed points key");
assert.ok(!("soul.upgrade.spectrum.points" in nl), "NL must omit removed points key");

assert.ok(
  spectrumPolarityLabel({ id: "auric_charge", position: 10 }, { low: "Calmer", high: "High intensity" }, "en") === "Calmer",
);
assert.ok(
  spectrumPolarityLabel({ id: "auric_charge", position: 48 }, { low: "Calmer", high: "High intensity" }, "en") === "Steady spark",
);
assert.ok(
  spectrumPolarityLabel({ id: "auric_charge", position: 82 }, { low: "Calmer", high: "High intensity" }, "en") === "High intensity",
);
assert.ok(
  spectrumPolarityLabel({ id: "auric_charge", position: 10 }, { low: "Kalmer", high: "Hoge intensiteit" }, "nl") === "Kalmer",
);
assert.ok(
  spectrumPolarityLabel({ id: "auric_charge", position: 48 }, { low: "Kalmer", high: "Hoge intensiteit" }, "nl") === "Merkbare vonk",
);
assert.ok(
  spectrumPolarityLabel({ id: "auric_charge", position: 82 }, { low: "Kalmer", high: "Hoge intensiteit" }, "nl") === "Hoge intensiteit",
);
assert.equal(
  spectrumPolarityLabel({ id: "circuit_continuity", position: 46 }, { low: "More separate", high: "One loop" }, "en"),
  "Mixed loop",
);
assert.equal(
  spectrumPolarityLabel({ id: "circuit_continuity", position: 46 }, { low: "Meer apart", high: "Eén lus" }, "nl"),
  "Gemengde lus",
);
assert.equal(
  spectrumPolarityLabel({ id: "somatic_pacing", position: 42 }, { low: "Easy pace", high: "Needs pacing" }, "en"),
  "Shared pace",
);
assert.equal(
  spectrumPolarityLabel({ id: "somatic_pacing", position: 42 }, { low: "Makkelijk tempo", high: "Vraagt pacing" }, "nl"),
  "Bewust tempo",
);
assert.equal(
  spectrumPolarityLabel({ id: "somatic_pacing", position: 81 }, { low: "Makkelijk tempo", high: "Vraagt pacing" }, "nl"),
  "Vraagt pacing",
);

const dedupedWithChannel = dedupeSpectrumDrivers([
  { kind: "electromagnetic", channel: "The Beat", gates: [2, 14], pts: 18 },
  { kind: "hanging_bridge", gate: 2, pts: 15 },
  { kind: "hanging_bridge", gate: 14, pts: 15 },
  { kind: "hanging_bridge", gate: 19, pts: 15 },
  { kind: "hanging_bridge", gate: 19, pts: 15 },
  { kind: "intimacy_lock", pts: 12 },
]);
assert.equal(dedupedWithChannel.length, 3, "dedupeSpectrumDrivers collapses covered and duplicate bridge gates");
assert.equal(dedupedWithChannel[1].gate, 19, "distinct bridge gate preserved");

const dedupedBridgesOnly = dedupeSpectrumDrivers([
  { kind: "hanging_bridge", gate: 19, pts: 15 },
  { kind: "hanging_bridge", gate: 41, pts: 15 },
]);
assert.equal(dedupedBridgesOnly.length, 2, "preserves all bridges when no channel covers them");

const compJump = resolveDriverChannelJump(
  { kind: "compromise", channel: "Concentration", gates: [9, 52], pts: 12 },
  mockRoles,
);
assert.equal(compJump.expandGrowth, true, "compromise jump sets expandGrowth");

assert.ok(panel.includes('data-testid="soul-spectrum-detail"'));
assert.ok(panel.includes('aria-controls={isOpen ? "soul-spectrum-detail" : undefined}'));
assert.ok(panel.includes("spectrumDriverTestId("));
assert.ok(panel.includes("soul-spectrum-ruler"));
assert.ok(panel.includes("dedupeSpectrumDrivers"));
assert.ok(panel.includes("spectrumPolarityLabel"));
assert.ok(panel.includes("soul-spectrum-drivers-more"));
assert.ok(panel.includes('"auric_charge"'));
assert.doesNotMatch(panel, /(?<!\$)\{fillPct\}%/, "SoulSpectrumsPanel must not render {fillPct}%");
assert.doesNotMatch(panel, /(?<!\$)\{openPct\}%/, "SoulSpectrumsPanel must not render {openPct}%");
assert.ok(!panel.includes("formatSpectrumDriverPoints"), "SoulSpectrumsPanel must not use formatSpectrumDriverPoints");
assert.ok(!panel.includes('role="tablist"'));

assert.ok(explorer.includes('id="soul-completed-channels"'));
assert.ok(explorer.includes('data-testid="soul-completed-channels"'));
assert.ok(explorer.includes('data-testid="soul-growth-edge-toggle"'));
assert.ok(explorer.includes('aria-controls={growthExpanded ? "soul-growth-edge" : undefined}'));
assert.ok(explorer.includes("soul.upgrade.channels.growthExplainer"));
assert.ok(explorer.includes('data-testid="soul-solo-strengths-toggle"'));
assert.ok(explorer.includes('aria-controls={soloExpanded ? "soul-solo-strengths" : undefined}'));
assert.ok(explorer.includes("soul.upgrade.channels.soloExplainer"));
assert.ok(explorer.includes('role="group"'));
assert.ok(explorer.includes("aria-pressed={pressed}"));
assert.ok(explorer.includes("soul-aligned-filter"));
assert.ok(!explorer.includes("soul-ch-dist-bar"));
assert.ok(explorer.includes("soul-gate-split"));
assert.ok(explorer.includes("DeepDiveEssayBody"));
assert.ok(!explorer.includes("extractLocalizedTry"));
assert.ok(!explorer.includes('role="tablist"'));

assert.ok(helper.includes("soul-channel-em-"));
assert.ok(helper.includes("soul-channel-comp-"));

assert.ok(partnerCard.includes('id="soul-love-decide"'));
assert.ok(globalsCss.includes("#soul-completed-channels"));
assert.ok(globalsCss.includes("#soul-love-decide"));
assert.ok(globalsCss.includes('[id^="soul-channel-"]'));
assert.ok(globalsCss.includes('[id^="soul-center-"]'));
assert.ok(navCss.includes("soul-highlight-pulse"));
assert.ok(navCss.includes("prefers-reduced-motion: reduce"));

for (const [label, src] of [
  ["soul/page.tsx", page],
  ["SoulSpectrumsPanel.tsx", panel],
  ["SoulChannelsExplorer.tsx", explorer],
]) {
  assert.doesNotMatch(
    src,
    /(bg|border|text|ring)-(canvas|surface|elevated|sunken|fg|growth|energy|recovery|danger|border)\/[0-9]/,
    `${label} avoids Tailwind /opacity on CSS-variable tokens`,
  );
}

console.log("PASS assert-soul-spectrums-channels-upgrade");
