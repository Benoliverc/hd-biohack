import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

function extractKeys(file, prefix) {
  const src = read(file);
  const re = new RegExp(`"(${prefix.replace(/\./g, "\\.")}[^"]+)":\\s*("([^"\\\\]|\\\\.)*"|\`[^\`]*\`)`, "g");
  const out = new Map();
  let m;
  while ((m = re.exec(src)) !== null) {
    out.set(m[1], m[2].slice(1, -1));
  }
  return out;
}

function placeholders(str) {
  return [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort().join(",");
}

// 1. i18n: 14 soul.calm.* keys in EN & NL with parity, placeholders, authentic Dutch, zero dashes
const enCalm = extractKeys("src/lib/i18n/messages/en.ts", "soul.calm.");
const nlCalm = extractKeys("src/lib/i18n/messages/nl.ts", "soul.calm.");
assert.equal(enCalm.size, 14, `Expected 14 EN soul.calm.* keys, got ${enCalm.size}`);
assert.equal(nlCalm.size, 14, `Expected 14 NL soul.calm.* keys, got ${nlCalm.size}`);
for (const [key, enVal] of enCalm.entries()) {
  assert.ok(nlCalm.has(key), `Missing NL key: ${key}`);
  const nlVal = nlCalm.get(key);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `Placeholder mismatch for ${key}: EN(${placeholders(enVal)}) vs NL(${placeholders(nlVal)})`,
  );
  assert.ok(!/[—–]/.test(enVal), `EN dash found in ${key}: ${enVal}`);
  assert.ok(!/[—–]/.test(nlVal), `NL dash found in ${key}: ${nlVal}`);
  assert.ok(!/\b(u|uw|uzelf)\b/i.test(nlVal), `Formal Dutch pronoun in ${key}: ${nlVal}`);
  assert.ok(!/Zonnevlecht/i.test(nlVal), `Zonnevlecht forbidden in ${key}: ${nlVal}`);
  assert.ok(!/, en /.test(nlVal), `Literal ', en ' comma in ${key}: ${nlVal}`);
}

// Verify soul.aligned.* stays untouched at 44 keys
const enAligned = extractKeys("src/lib/i18n/messages/en.ts", "soul.aligned.");
const nlAligned = extractKeys("src/lib/i18n/messages/nl.ts", "soul.aligned.");
assert.equal(enAligned.size, 44, `soul.aligned.* EN keys must stay 44, got ${enAligned.size}`);
assert.equal(nlAligned.size, 44, `soul.aligned.* NL keys must stay 44, got ${nlAligned.size}`);

// 2. Soul top stack & page shell
const pairCard = read("src/components/soul/SoulPairCard.tsx");
assert.ok(pairCard.includes("hideQuadrant"), "SoulPairCard must accept hideQuadrant");
assert.ok(pairCard.includes("soul-ribbon is-slim"), "SoulPairCard must render slim ribbon");
assert.ok(pairCard.includes('data-testid="soul-ribbon-meta"'), "SoulPairCard must keep plain ribbon meta");
assert.ok(pairCard.includes("soul-ribbon-switch"), "SoulPairCard must keep person switcher button");

const heroCard = read("src/components/soul/SoulHeroCard.tsx");
assert.ok(heroCard.includes("soul-hero-calm"), "SoulHeroCard must use soul-hero-calm");
assert.ok(heroCard.includes("soul-hero-why is-flush"), "SoulHeroCard must use flush Why footer");
assert.ok(heroCard.includes('import "./soul-nav.css";'), "SoulHeroCard must import soul-nav.css after soul-pair.css");
assert.ok(!heroCard.includes('className="soul-hero-why-body space-y-4 px-'), "SoulHeroCard must not rely on overridden Tailwind px- on soul-hero-why-body");
assert.ok(heroCard.includes("hideDisclaimer"), "SoulHeroCard must support hideDisclaimer");
assert.ok(heroCard.includes('data-testid="soul-ribbon-quadrant"'), "SoulHeroCard must render quadrant pill in kicker row");
assert.ok(heroCard.includes("{!showWhy && closed.paragraph2 ?"), "SoulHeroCard must hide paragraph2 on closed face when Why exists");

const soulNavCss = read("src/components/soul/soul-nav.css");
assert.ok(
  /\.soul-hero-why\.is-flush > \.soul-hero-why-body\s*\{\s*padding:\s*0\.25rem 1rem 1\.125rem;/.test(soulNavCss),
  "soul-nav.css must set explicit mobile horizontal padding on .soul-hero-why.is-flush > .soul-hero-why-body",
);
assert.ok(
  /\.soul-hero-why\.is-flush > \.soul-hero-why-body\s*\{\s*padding:\s*0\.25rem 1\.25rem 1\.25rem;/.test(soulNavCss),
  "soul-nav.css must set explicit sm+ horizontal padding on .soul-hero-why.is-flush > .soul-hero-why-body",
);
assert.ok(
  soulNavCss.includes(".soul-hero-calm > .soul-hero-disclaimer"),
  "soul-nav.css must set explicit padding on .soul-hero-calm > .soul-hero-disclaimer",
);

const soulPage = read("src/app/soul/page.tsx");
assert.ok(!soulPage.includes("soul-explore-bond"), "soul/page.tsx must remove soul-explore-bond filler");
assert.ok(
  soulPage.includes("useState<string | null>(null);"),
  "soul/page.tsx must default openPlaybookCard to null",
);
assert.ok(soulPage.includes('data-testid="soul-expand-all-bar"'), "soul/page.tsx must render expand-all bar");
assert.ok(soulPage.includes('data-testid="soul-expand-all-btn"'), "soul/page.tsx must render expand-all button");
assert.ok(soulPage.includes("hideQuadrant"), "soul/page.tsx must pass hideQuadrant to SoulPairCard");
assert.ok(soulPage.includes("hideDisclaimer"), "soul/page.tsx must pass hideDisclaimer to SoulHeroCard");
assert.ok(soulPage.includes("handleSelectSection"), "soul/page.tsx must reset expand-all state on section switch");

// 3. Soul bottom tabs: collapsed by default & unified expandable sheets
const loveCard = read("src/components/soul/PartnerOverviewCard.tsx");
assert.ok(loveCard.includes('data-testid="soul-love-guide-sheet"'), "PartnerOverviewCard must render unified love guide sheet");
assert.ok(loveCard.includes("useState<Record<string, boolean>>({});"), "PartnerOverviewCard must collapse rows by default");
assert.ok(loveCard.includes("soul-calm-row-btn"), "PartnerOverviewCard must use soul-calm-row-btn");
assert.ok(loveCard.includes("expandAllSignal"), "PartnerOverviewCard must wire expandAllSignal");
assert.ok(loveCard.includes("focusElementId"), "PartnerOverviewCard must wire focusElementId");
assert.ok(loveCard.includes("soul-love-intro-card"), "PartnerOverviewCard must keep warm intro card");
assert.ok(loveCard.includes('data-testid="soul-love-chemistry"'), "PartnerOverviewCard must keep chemistry testid");
const guidanceStart = loveCard.indexOf("function GuidanceBlock");
const guidanceEnd = loveCard.indexOf("export default function PartnerOverviewCard");
assert.ok(guidanceStart >= 0 && guidanceEnd > guidanceStart, "GuidanceBlock must exist in PartnerOverviewCard");
assert.ok(
  !loveCard.slice(guidanceStart, guidanceEnd).includes("firstLinePreview("),
  "GuidanceBlock must not repeat body sentence 1 via firstLinePreview when collapsed",
);

const playbook = read("src/components/soul/SoulPlaybookPanel.tsx");
assert.ok(playbook.includes("soul-calm-row-btn"), "SoulPlaybookPanel must use soul-calm-row-btn");
assert.ok(playbook.includes("soul-calm-row-body"), "SoulPlaybookPanel must use soul-calm-row-body");
assert.ok(playbook.includes("playbookCollapsedSummary("), "SoulPlaybookPanel must keep playbookCollapsedSummary");
assert.ok(playbook.includes("expandAllSignal"), "SoulPlaybookPanel must wire expandAllSignal");
assert.ok(playbook.includes("openMap"), "SoulPlaybookPanel must support multi-open openMap");

const channels = read("src/components/soul/SoulChannelsExplorer.tsx");
assert.ok(channels.includes("channelCardGuidance"), "SoulChannelsExplorer must import channelCardGuidance");
assert.ok(channels.includes("const [growthOpen, setGrowthOpen] = useState(false);"), "SoulChannelsExplorer must keep growthOpen false default");
assert.ok(channels.includes("const [soloOpen, setSoloOpen] = useState(false);"), "SoulChannelsExplorer must keep soloOpen false default");
assert.ok(channels.includes("soul-calm-row-btn"), "SoulChannelsExplorer must use soul-calm-row-btn");
assert.ok(channels.includes("expandAllSignal"), "SoulChannelsExplorer must wire expandAllSignal");
assert.ok(channels.includes("soul-aligned-card divide-y divide-border"), "SoulChannelsExplorer must render unified sheet per group");

const centers = read("src/components/soul/SoulCentersPanel.tsx");
assert.ok(centers.includes("SoulCompositeMiniSvg"), "SoulCentersPanel must render SoulCompositeMiniSvg");
assert.ok(centers.includes("soul-calm-row-btn"), "SoulCentersPanel must use soul-calm-row-btn");
assert.ok(centers.includes("soul-centers-filter"), "SoulCentersPanel must render filter pills");
assert.ok(centers.includes("expandAllSignal"), "SoulCentersPanel must wire expandAllSignal");
assert.ok(!/\b(Person|Persoon)\b/.test(centers), "SoulCentersPanel must not mention Person/Persoon");

const miniSvg = read("src/components/soul/SoulCompositeMiniSvg.tsx");
assert.ok(miniSvg.includes("soul-comp-flow-grad"), "SoulCompositeMiniSvg must define flow gradient");
assert.ok(miniSvg.includes("soul-comp-node-"), "SoulCompositeMiniSvg must expose testids for each node");
assert.ok(!/\b(Person|Persoon)\b/.test(miniSvg), "SoulCompositeMiniSvg must not mention Person/Persoon");

// 4. Protocols cleaner & lighter polish
const rhythm = read("src/components/protocols/ProtocolsRhythmTab.tsx");
assert.ok(rhythm.includes("cleanGuardrailLine"), "ProtocolsRhythmTab must smooth nested parens with cleanGuardrailLine");
assert.ok(rhythm.includes("proto-guard-list"), "ProtocolsRhythmTab must use proto-guard-list");
assert.ok(rhythm.includes("proto-guard-item"), "ProtocolsRhythmTab must use proto-guard-item");
assert.ok(rhythm.includes("proto-support-title"), "ProtocolsRhythmTab must use proto-support-title");
assert.ok(rhythm.includes("tickableBasics.map"), "ProtocolsRhythmTab must render single-line basics summary");

const biohack = read("src/app/biohack/page.tsx");
assert.ok(biohack.includes("proto-card"), "biohack/page.tsx WeekSkyCard must use flat proto-card");
assert.ok(biohack.includes("recentGroupedDays"), "biohack/page.tsx must order days newest-first");
assert.ok(biohack.includes("cleanWeekLabel"), "biohack/page.tsx must strip raw IANA timezone suffix");
assert.ok(biohack.includes("formatProtocolNoteKey(r.note)"), "biohack/page.tsx must keep formatProtocolNoteKey(r.note)");
assert.ok(biohack.includes("proto-week-day-row"), "biohack/page.tsx must use hairline week-day rows");
assert.ok(!/: \{t\(formatProtocolNoteKey\(r\.note\)\)\}/.test(biohack), "biohack/page.tsx must not render italic ': Note' break");
assert.ok(!biohack.includes("EarlierWeeksHistory"), "biohack/page.tsx must not import or render EarlierWeeksHistory");
assert.ok(!biohack.includes('testId="week-history"'), "biohack/page.tsx must not render week-history");

const history = read("src/components/EarlierWeeksHistory.tsx");
assert.ok(history.includes("formatProtocolNoteKey(item.note)"), "EarlierWeeksHistory must keep formatProtocolNoteKey(item.note)");
assert.ok(!/: \{t\(formatProtocolNoteKey\(item\.note\)\)\}/.test(history), "EarlierWeeksHistory must not render italic ': Note' break");
assert.ok(history.includes("bg-growth-soft") && history.includes("bg-energy-soft"), "EarlierWeeksHistory must render note as inline pill");

// 5. Hygiene across all touched UI/CSS files
const touchedFiles = [
  "src/app/soul/page.tsx",
  "src/components/soul/SoulPairCard.tsx",
  "src/components/soul/SoulHeroCard.tsx",
  "src/components/soul/SoulCompositeMiniSvg.tsx",
  "src/components/soul/SoulPlaybookPanel.tsx",
  "src/components/soul/SoulCentersPanel.tsx",
  "src/components/soul/PartnerOverviewCard.tsx",
  "src/components/soul/SoulChannelsExplorer.tsx",
  "src/components/soul/soul-nav.css",
  "src/components/protocols/ProtocolsRhythmTab.tsx",
  "src/components/protocols/protocols-blueprint.css",
  "src/components/EarlierWeeksHistory.tsx",
];

for (const rel of touchedFiles) {
  const src = read(rel);
  assert.ok(!/\bborder-left\b|border-l-\d|border-l-\[/.test(src), `border-left forbidden in ${rel}`);
  assert.ok(!/text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/.test(src), `Sub-12px font class found in ${rel}`);
  assert.ok(!/font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/i.test(src), `Sub-12px font-size found in ${rel}`);
  assert.ok(!/\/(?:[0-9]{1,3})\b/.test("") && !/(bg|text|border|ring)-(canvas|elevated|sunken|border|fg|growth|energy|danger|focus)\/\d/.test(src), `CSS-var slash opacity modifier forbidden in ${rel}`);
  assert.ok(!/[—–]/.test(src), `Em/en-dash forbidden in ${rel}`);
  if (rel.endsWith(".css")) {
    const opens = (src.match(/\{/g) || []).length;
    const closes = (src.match(/\}/g) || []).length;
    assert.equal(opens, closes, `Unbalanced CSS braces in ${rel}: {=${opens} }=${closes}`);
  }
}

console.log("PASS: assert-soul-calm-default.mjs (Soul calm default + Protocols polish + hygiene)");
