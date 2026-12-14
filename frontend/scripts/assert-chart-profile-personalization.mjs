/**
 * Chart profile personalization (brief 17353706…).
 * Scope change 27 Nov 2026 10:06 PM Bangkok: new copy is English and Dutch only.
 * de/es/fr catalogs and Profile behavior stay as on main 87bd4665.
 * Run: npx tsx scripts/assert-chart-profile-personalization.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

globalThis.React = React;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;

const pkg = read("package.json");
assert.match(
  pkg,
  /"assert:chart-profile-personalization": "npx tsx scripts\/assert-chart-profile-personalization\.mjs"/,
  "package.json wires the assert",
);

const { chartVoiceName } = await import("../src/lib/chartVoice.ts");
const { PROFILE_LEAD_SELF, PROFILE_LEAD_OTHER, snapshotProfileLine } = await import(
  "../src/lib/essays/snapshotProfileVoice.ts"
);
const { resolveHdCopy } = await import("../src/lib/essays/resolveHdCopy.ts");
const { SNAPSHOT_PROFILE_LINES_OTHER } = await import(
  "../src/lib/essays/snapshotOtherPersonCopy.ts"
);
const { profilePresentation } = await import("../src/lib/profilePresentation.ts");
const { SnapshotProfileBody } = await import("../src/components/SnapshotProfileBody.tsx");
const { readChartTypeOpen, writeChartTypeOpen, writeChartTypeOpenIfNull } = await import(
  "../src/lib/chartTypeOpen.ts"
);
const { ChartTypeBox } = await import("../src/components/ChartTypeBox.tsx");
const { I18nProvider } = await import("../src/lib/i18n/index.ts");

const PROFILES = ["1/3", "1/4", "2/4", "2/5", "3/5", "3/6", "4/6", "4/1", "5/1", "5/2", "6/2", "6/3"];
const LEAD_LOCALES = ["en", "nl"];
const LINES = [1, 2, 3, 4, 5, 6];
const NAME = "Juno $&";
const insert = (template) => template.replaceAll("{name}", () => NAME);

// --- 2. Voice ---
const self = { slot_kind: "self", label: "Me" };
const friend = { slot_kind: "friend", label: "Kenji" };
const base = {
  viewMode: "saved",
  isNewPersonUi: false,
  saveAs: "self",
  hasSelfSaved: true,
  friendName: "",
  personFallback: "Person",
};
assert.equal(chartVoiceName({ ...base, selectedRow: self }), undefined, "self row is you");
assert.equal(
  chartVoiceName({ ...base, selectedRow: self, viewMode: null, isNewPersonUi: true, hasSelfSaved: false }),
  undefined,
  "first-run path is you",
);
assert.equal(
  chartVoiceName({ ...base, selectedRow: self, viewMode: "preview" }),
  undefined,
  "preview with a self row selected is you",
);
assert.equal(
  chartVoiceName({
    ...base,
    selectedRow: null,
    viewMode: "preview",
    isNewPersonUi: true,
    saveAs: "self",
    hasSelfSaved: false,
    friendName: "Mia",
  }),
  undefined,
  "preview in self mode with no self saved is you",
);
assert.equal(chartVoiceName({ ...base, selectedRow: friend }), "Kenji", "friend row uses the label");
assert.equal(
  chartVoiceName({ ...base, selectedRow: { slot_kind: "friend", label: "  " } }),
  "Person",
  "empty friend label uses the fallback",
);
assert.equal(
  chartVoiceName({ ...base, selectedRow: { slot_kind: "friend", label: "me" } }),
  "Person",
  "me friend label uses the fallback",
);
assert.equal(
  chartVoiceName({
    ...base,
    selectedRow: null,
    viewMode: "preview",
    isNewPersonUi: true,
    saveAs: "friend",
    hasSelfSaved: false,
    friendName: "Mia",
  }),
  "Mia",
  "new-person preview saveAs friend",
);
assert.equal(
  chartVoiceName({
    ...base,
    selectedRow: null,
    viewMode: "preview",
    isNewPersonUi: true,
    saveAs: "self",
    hasSelfSaved: true,
    friendName: "  Mia  ",
  }),
  "Mia",
  "new-person preview when a self chart is already saved",
);
assert.equal(
  chartVoiceName({
    ...base,
    selectedRow: null,
    viewMode: "preview",
    isNewPersonUi: true,
    saveAs: "friend",
    friendName: "  ",
  }),
  "Person",
  "empty preview name uses the fallback",
);
assert.equal(
  chartVoiceName({
    ...base,
    selectedRow: null,
    viewMode: "preview",
    isNewPersonUi: true,
    saveAs: "friend",
    friendName: "Me",
  }),
  "Person",
  "me preview name uses the fallback",
);

const page = read("src/app/profile/page.tsx");
const ownerAt = page.indexOf("ownerName=");
const ownerExpr = page.slice(ownerAt, page.indexOf("\n", ownerAt));
assert.match(ownerExpr, /ownerName=\{chartPersonName\}/);
assert.doesNotMatch(ownerExpr, /first_name/, "no first_name reaches ownerName");
assert.match(page, /personName=\{chartPersonName\}/);
assert.match(page, /const snapshotPersonName = chartPersonName;/);
assert.match(page, /<ChartDeepDive\s+personName=\{snapshotPersonName\}/);

// --- 3. Profile leads (en/nl only) ---
for (const locale of LEAD_LOCALES) {
  assert.equal(Object.keys(PROFILE_LEAD_SELF[locale]).length, 6, `${locale} self leads`);
  assert.equal(Object.keys(PROFILE_LEAD_OTHER[locale]).length, 6, `${locale} other leads`);
  for (const line of LINES) {
    const selfLead = PROFILE_LEAD_SELF[locale][line];
    const otherLead = PROFILE_LEAD_OTHER[locale][line];
    assert.equal(SNAPSHOT_PROFILE_LINES_OTHER[locale][line], otherLead, `${locale} line ${line} other brief`);
    assert.ok(words(selfLead) <= 30 && words(otherLead) <= 30, `${locale} line ${line} ≤ 30 words`);
    assert.ok(Math.abs(words(selfLead) - words(otherLead)) <= 6, `${locale} line ${line} length`);
    if (locale === "en") {
      assert.doesNotMatch(otherLead, /\b(you|your|yours|yourself)\b/i);
    }
    assert.doesNotMatch(selfLead + otherLead, /\b(Sie|Ihr|Ihnen|Ihre)\b/);
    assert.doesNotMatch(selfLead + otherLead, /\b(vous|votre|vos)\b/);
    assert.doesNotMatch(selfLead + otherLead, /\b(usted|ustedes)\b/);
    assert.doesNotMatch(selfLead + otherLead, /\b(u|uw)\b/);
    assert.doesNotMatch(otherLead, /\{name\}s|\{name\}'|\{name\}’/);
  }
}
const LOCKED_SELF = {
  en: {
    1: "You like a solid base: you research, study, and feel sure before you trust the ground.",
    4: "Doors open through people you already know. Your influence travels through friends and colleagues, not cold outreach.",
    6: "You grow in chapters: try, step back, then live what you have learned, and become an example over time.",
  },
  nl: {
    1: "Je houdt van een stevige basis: je onderzoekt, studeert, en voelt je zeker voordat je de grond vertrouwt.",
    4: "Deuren gaan open via mensen die je al kent. Je invloed reist via vrienden en collega’s, niet via koud benaderen.",
  },
};
for (const [locale, lines] of Object.entries(LOCKED_SELF)) {
  for (const [line, text] of Object.entries(lines)) {
    assert.equal(PROFILE_LEAD_SELF[locale][Number(line)], text, `${locale} locked self ${line}`);
  }
}
assert.equal(
  PROFILE_LEAD_OTHER.en[4],
  "Doors open for {name} through people they already know. Influence travels through friends and colleagues, not cold outreach.",
);
assert.equal(
  PROFILE_LEAD_OTHER.nl[6],
  "{name} groeit in hoofdstukken: proberen, een stap terug, en dan leven wat is geleerd, en wordt met de tijd een voorbeeld.",
);
assert.match(resolveHdCopy("en").PROFILE_LINES[1].brief, /Line 1 digs for the base/, "PROFILE_LINES.brief stays the long Deep Dive fallback");
assert.equal(
  resolveHdCopy("en").CENTER_COPY.Head.defined,
  "Always-on mental pressure and inspiration: questions arise from within on a reliable theme.",
  "CENTER_COPY stays the Body inspector copy",
);

for (const profile of PROFILES) {
  const [a, b] = profile.split("/").map(Number);
  for (const locale of LEAD_LOCALES) {
    const selfCopy = snapshotProfileLine(profile, locale);
    const selfSections = profilePresentation(profile, selfCopy).sections;
    assert.equal(selfSections.length, 2, `${locale} ${profile} self sections`);
    const selfLeads = [PROFILE_LEAD_SELF[locale][a], PROFILE_LEAD_SELF[locale][b]];
    selfSections.forEach((section, i) => {
      assert.equal(section.brief, selfLeads[i], `${locale} ${profile} self brief ${i} is the short takeaway`);
    });
    assert.deepEqual(
      selfSections.map((s) => s.name),
      profilePresentation(profile).value.split(": ")[1].split(" / "),
    );

    const otherCopy = snapshotProfileLine(profile, locale, NAME);
    assert.ok(otherCopy.includes(NAME), `${locale} ${profile} renders $& literally`);
    assert.doesNotMatch(otherCopy, /\{name\}/);
    const otherSections = profilePresentation(profile, otherCopy).sections;
    const otherLeads = [insert(PROFILE_LEAD_OTHER[locale][a]), insert(PROFILE_LEAD_OTHER[locale][b])];
    otherSections.forEach((section, i) => {
      assert.equal(section.brief, otherLeads[i], `${locale} ${profile} other brief ${i} is the short takeaway`);
    });

    const html = renderToStaticMarkup(
      React.createElement(SnapshotProfileBody, { profile, copy: selfCopy }),
    );
    assert.equal((html.match(/<h3/g) ?? []).length, 2, `${locale} ${profile} two headings`);
    for (const feature of ["Investigator", "Hermit", "Martyr", "Opportunist", "Heretic", "Role Model"]) {
      if (selfSections.some((s) => s.name === feature)) assert.ok(html.includes(feature));
    }
  }
  for (const locale of ["de", "es", "fr"]) {
    assert.equal(
      snapshotProfileLine(profile, locale),
      snapshotProfileLine(profile, "en"),
      `${locale} ${profile} falls back to the English line`,
    );
    assert.equal(
      snapshotProfileLine(profile, locale, "Kenji"),
      snapshotProfileLine(profile, "en", "Kenji"),
      `${locale} ${profile} other falls back to the English line`,
    );
  }
}

// --- 4. Frozen copy, pinned to main 87bd4665 ---
const FROZEN = {
  "src/lib/essays/hdCopy.es.ts": "6a3ef4a98a66e5a12349814c5a217675bd864281eb4ac7d63d09379d5fee1e9b",
  "src/lib/essays/snapshotShortCopy.ts": "d5faadc076ba6c8567b7c3e5843a2d31931c47b31163c0c4f74508296a4f9ca9",
  "src/lib/i18n/messages/de.ts": "ccc13ba7e87381b66580ba20dd26a84ba7d255c2dbf6d6483fc7c2c3b192703b",
  "src/lib/i18n/messages/es.ts": "5aa67622e8577f4e1425ca6a3aa847a474864bbd98b3d500fee8e23b69b96160",
  "src/lib/i18n/messages/fr.ts": "ecd437456c90388fb61550c9c900d816012530b5fb664f8bd826ceed0a7f807d",
};
for (const [rel, digest] of Object.entries(FROZEN)) {
  assert.equal(sha(read(rel)), digest, `${rel} unchanged from main 87bd4665`);
}

// --- 5. Type open ---
function memoryStorage(seed = {}) {
  const data = { ...seed };
  const writes = [];
  return {
    writes,
    getItem: (key) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
      writes.push([key, String(value)]);
    },
  };
}
function installWindow(storage) {
  globalThis.window = {
    localStorage: storage,
    location: { hash: "", href: "http://localhost/profile" },
    addEventListener() {},
    removeEventListener() {},
  };
}
const renderBox = (props) =>
  renderToStaticMarkup(
    React.createElement(I18nProvider, { accountLocale: "en" }, React.createElement(ChartTypeBox, props)),
  );
const detailsOpen = (html) => {
  const tag = html.slice(html.indexOf("<details"), html.indexOf(">", html.indexOf("<details")) + 1);
  return /\sopen(?:=|\s|>|\/)/.test(tag);
};

installWindow(memoryStorage());
assert.equal(detailsOpen(renderBox({ actualType: "Projector" })), false, "bare render stays closed");
assert.equal(detailsOpen(renderBox({ actualType: "Projector", initialOpen: true })), true, "initialOpen opens");

installWindow(memoryStorage({ "hd-biohack:chart-type-open:3:9": "0" }));
assert.equal(
  detailsOpen(renderBox({ actualType: "Projector", initialOpen: true, openStorageKey: { userId: 3, chartId: 9 } })),
  false,
  "stored 0 stays closed even when initialOpen",
);
installWindow(memoryStorage({ "hd-biohack:chart-type-open:3:9": "1" }));
assert.equal(
  detailsOpen(renderBox({ actualType: "Projector", openStorageKey: { userId: 3, chartId: 9 } })),
  true,
  "stored 1 opens",
);

const store = memoryStorage();
installWindow(store);
assert.equal(readChartTypeOpen(4, 8), null);
writeChartTypeOpen(4, 8, true);
assert.equal(store.getItem("hd-biohack:chart-type-open:4:8"), "1");
assert.equal(readChartTypeOpen(4, 8), true);
writeChartTypeOpen(4, 8, false);
assert.equal(store.getItem("hd-biohack:chart-type-open:4:8"), "0");
assert.equal(readChartTypeOpen(4, 8), false);
const held = globalThis.window;
delete globalThis.window;
assert.equal(readChartTypeOpen(4, 8), null, "read no-ops without window");
writeChartTypeOpen(4, 8, true);
writeChartTypeOpenIfNull(4, 8);
globalThis.window = held;
assert.equal(store.getItem("hd-biohack:chart-type-open:4:8"), "0", "writes no-op without window");
writeChartTypeOpenIfNull(4, 8);
assert.equal(store.getItem("hd-biohack:chart-type-open:4:8"), "0", "if-null does not overwrite");
delete store.writes;
const fresh = memoryStorage();
installWindow(fresh);
writeChartTypeOpenIfNull(1, 2);
assert.equal(fresh.getItem("hd-biohack:chart-type-open:1:2"), "1");

const typeBox = read("src/components/ChartTypeBox.tsx");
assert.match(
  typeBox,
  /onClick=\{\(\) => \{[\s\S]*?writeChartTypeOpen\(\s*openStorageKey\.userId,\s*openStorageKey\.chartId,\s*!typeDetailsOpen,/,
  "summary click writes the inverted open state",
);
assert.doesNotMatch(
  typeBox.slice(typeBox.indexOf("observeChartNavigation(() =>"), typeBox.indexOf("const actual")),
  /setTypeDetailsOpen\(false\)|writeChartTypeOpen/,
  "navigation clears preview only",
);
const chip = typeBox.slice(typeBox.indexOf("TYPES.filter"), typeBox.indexOf("))}\n"));
assert.match(chip, /setTypeThemePreview\(name\);\s*setTypeDetailsOpen\(true\);/);
assert.doesNotMatch(chip, /writeChartTypeOpen/, "Preview chip writes nothing");

const createIdx = page.indexOf("create-friend / create-self");
const createBlock = page.slice(createIdx, page.indexOf("applyRow(createdOrUpdated", createIdx));
assert.match(createBlock, /writeChartTypeOpenIfNull\(activeUser\.id, newId\)/);
const updateBlock = page.slice(page.lastIndexOf('if (saveIntent === "update")', createIdx), createIdx);
assert.doesNotMatch(updateBlock, /writeChartTypeOpenIfNull/, "update is not a first generation");
const firstRun = page.slice(page.indexOf("const submitFirstRun"), page.indexOf("const patchFirstRunBirth"));
assert.match(firstRun, /writeChartTypeOpenIfNull\(activeUser\.id, newId\)/);
assert.match(page, /setPreviewJustGenerated\(true\)/);
assert.match(page, /initialOpen=\{viewMode === "preview" && previewJustGenerated\}/);
assert.match(
  page,
  /openStorageKey=\{\s*user && viewMode === "saved" && selectedSavedRow\s*\? \{ userId: user\.id, chartId: selectedSavedRow\.id \}/,
);

// --- 6. Profile → Deep dive link ---
const snapshot = page.slice(page.indexOf('id="snapshot"'), page.indexOf("<ChartDeepDive"));
const profileBox = snapshot.slice(
  snapshot.indexOf('testId="snapshot-profile"'),
  snapshot.indexOf('testId="snapshot-how-you-decide"'),
);
assert.match(profileBox, /testId="snapshot-profile-deep-dive-pointer"/);
assert.match(profileBox, /rowId="deep-dive-profile"/);
const deepDive = read("src/components/ChartDeepDive.tsx");
assert.match(deepDive, /id="deep-dive-profile"/);

// --- 7. Untouched v9, classic graph, and #158 files ---
// Rebase onto febe34f (#158 merge): these pins are the post-#158 bytes. This branch does not edit them.
// ChartBodygraph and chart-field-notes.css are re-pinned for the #176 bridge glow plus the Share eyebrow row.
assert.equal(sha(read("src/components/BodyGraph.tsx")), "1757ed4ea021ab269686d057241403b59a5c6c3240b11536f729f3c083fe1184");
assert.equal(sha(read("src/lib/bodygraphGeometry.ts")), "cc8c5433776ee2e8758f95f868597a5821f8077eec8a92ec7bcb6cad15f1b743");
// ChartBodygraph pin moved for the merge of official #205 Incarnation Cross / Variable arrows with Today's sky marks.
assert.equal(sha(read("src/components/ChartBodygraph.tsx")), "03b79f23686034485208a3b99abcf990b90c94845143bae8d59554749d5eafa1");
assert.equal(sha(read("src/app/profile/chart-field-notes.css")), "f0b11079ff6cb566cafa6f77ed90e31fc310e45f9904208d274e78fff0d5d23c");
// Today page pin moved: Share my Baseline button removed from the Today header only.
assert.equal(sha(read("src/app/transits/page.tsx")), "7725a282c56f920fd5c7becd4307a6c0ea1a563e60e9da92aa09d339e2de8aaf");
assert.equal(sha(read("src/lib/i18n/messages/todaySoul.en.ts")), "ab4adcf114b6530b8cf46d3d5593b9699d59b1d66ec9c4b92f17da3d1658849e");
assert.equal(sha(read("src/lib/i18n/messages/todaySoul.de.ts")), "c2f8322e3b41edf717ffeef82f7f313dd02fc0736a8db73391ce078bc0b6f0e1");
assert.equal(sha(read("src/lib/i18n/messages/todaySoul.es.ts")), "901e42b9a8325c6243c565c476e78c093d5770fdc7037bf30f3c100dfdcd6dff");
assert.equal(sha(read("src/lib/i18n/messages/todaySoul.fr.ts")), "ac343f7cdda05e63b3b93db079640d4ab93d8a54178854c51d360f57cd38cfdc");
assert.equal(sha(read("src/lib/i18n/messages/todaySoul.nl.ts")), "439f338eba7d30625dfd6acb99442218b7037f5677da20798c28ad39c3435687");
assert.equal(
  sha(read("src/components/TodayIndication.tsx")),
  "dc90d49266d7a508e1bfc1f79f2a2fb921e55e29d73ed7fa432242fe5a3c8253",
  "TodayIndication pin lifted: fact row is outside More sky",
);
assert.equal(sha(read("src/lib/bridgedChannels.ts")), "47f910725bbd36f203d635757ca6d129bf49e39abe881cdd2bd834ef8f88202f");
assert.equal(sha(read("src/lib/todayYourWay.ts")), "26977fb88989466a0496a1c59f55f1f20764721de134c40f16e666bc0e9c4c34");
// Fact spacing lifts TodayIndication.tsx and assert-today-calm-pass.mjs.
assert.equal(sha(read("scripts/assert-today-calm-pass.mjs")), "8ef4743f72679b8c7f1ac033ee869a6ad995bc0e8cb80653fb2460dd4e7214d0");

console.log("PASS assert-chart-profile-personalization");
