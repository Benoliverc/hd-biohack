/**
 * Today v2 redesign static + unit assertions.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-today-v2-redesign.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as moduleApi from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// 1. i18n EN/NL parity, placeholders, zero em/en dashes, informal Dutch only
function extractKeys(src) {
  const map = new Map();
  const re = /"(today\.v2\.[^"]+)"\s*:\s*("(?:[^"\\]|\\.)*")/g;
  let m;
  while ((m = re.exec(src))) map.set(m[1], JSON.parse(m[2]));
  return map;
}
function placeholders(str) {
  const set = new Set();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m;
  while ((m = re.exec(str))) set.add(m[1]);
  return [...set].sort().join(",");
}

const enSrc = read("src/lib/i18n/messages/en.ts");
const nlSrc = read("src/lib/i18n/messages/nl.ts");
const enV2 = extractKeys(enSrc);
const nlV2 = extractKeys(nlSrc);

assert.equal(enV2.size, 45, `expected 45 today.v2.* EN keys, got ${enV2.size}`);
assert.equal(enV2.size, nlV2.size, `EN/NL count mismatch: EN=${enV2.size} NL=${nlV2.size}`);
for (const [k, enVal] of enV2) {
  assert.ok(nlV2.has(k), `missing NL key: ${k}`);
  const nlVal = nlV2.get(k);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `placeholder mismatch for ${k}: EN={${placeholders(enVal)}} NL={${placeholders(nlVal)}}`,
  );
  assert.doesNotMatch(enVal, /\u2013|\u2014/, `em/en dash in EN ${k}`);
  assert.doesNotMatch(nlVal, /\u2013|\u2014/, `em/en dash in NL ${k}`);
  assert.doesNotMatch(nlVal, /\b(u|uw)\b/, `formal Dutch u/uw in NL ${k}: ${nlVal}`);
}
for (const k of nlV2.keys()) assert.ok(enV2.has(k), `extra NL key: ${k}`);

// 2. Unit-test todayV2Helpers.ts via Node 22 stripTypeScriptTypes
assert.equal(typeof moduleApi.stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");

const helperRaw = read("src/lib/todayV2Helpers.ts");
const stubbed = helperRaw
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.nl";/,
    `const NL_SOUL_CHANNEL_NAMES = { "9-52": "Concentratie", "29-46": "Ontdekking" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/i18n\/soulChannelNames\.es";/,
    `const ES_SOUL_CHANNEL_NAMES = { "9-52": "Concentración", "29-46": "Descubrimiento" };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/bridgedChannels";/,
    `const bridgeMeaningText = (ch) => ch.gates?.join("-") === "9-52"
      ? "While this is on, you may find it easier to sit with pressure and stay focused until the work is done. Use that focus for now."
      : ch.gates?.join("-") === "29-46"
        ? "Zolang deze brug aanstaat, kun je een sterker ja voelen tegen een ervaring, en leren door het te leven. Gebruik het voor nu."
        : "While this is on, you may feel a stronger drive to improve things. Stop after one.";
    const parseIsoDate = (iso) => {
      if (!iso || !/^\\d{4}-\\d{2}-\\d{2}$/.test(iso)) return null;
      const [y, m, d] = iso.split("-").map(Number);
      return new Date(y, m - 1, d);
    };
    const formatBridgeDate = (iso, locale) => {
      const d = parseIsoDate(iso);
      return d ? new Intl.DateTimeFormat(locale === "nl" ? "nl" : "en-GB", { day: "numeric", month: "short" }).format(d) : iso;
    };`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/todayCopy";/,
    `const isMessageKey = (k) => k === "today.gateCue.64" || k === "today.gateCue.38";
     const localizeTomorrow = () => "Tomorrow fallback";`,
  )
  .replace(
    /import\s*\{[^}]*\}\s*from\s*"@\/lib\/upcomingSky";/,
    `const RANK = { sun_theme_turns: 0, bridge_on: 1, bridge_clears: 2, moon_leaves: 3 };
     const significantChanges = (day) => (day.changes || []).filter((c) => c.kind in RANK).sort((a, b) => RANK[a.kind] - RANK[b.kind]);`,
  );

const helperJs = moduleApi.stripTypeScriptTypes(stubbed, { mode: "strip" });
const mod = await import(`data:text/javascript;base64,${Buffer.from(helperJs, "utf8").toString("base64")}`);

function makeT(dict, extras = {}) {
  return (key, vars) => {
    let tpl = extras[key] ?? dict.get(key) ?? key;
    if (vars) {
      for (const [vk, vv] of Object.entries(vars)) {
        tpl = tpl.replaceAll(`{${vk}}`, String(vv));
      }
    }
    return tpl;
  };
}

const tEn = makeT(enV2, {
  "today.gateCue.64": "A mental fog may hang before the picture comes together.",
  "today.gateCue.38": "Standing up for what matters stands out this week.",
});
const tNl = makeT(nlV2, {
  "today.gateCue.64": "Een mentale nevel kan hangen voordat het beeld rond is.",
  "today.gateCue.38": "Opkomen voor wat telt valt deze week op.",
});

// shortBridgeSummary
assert.equal(
  mod.shortBridgeSummary({ gates: [9, 52], name: "Concentration" }, tEn),
  "Sit with pressure and stay focused until the work is done",
);
assert.equal(
  mod.shortBridgeSummary({ gates: [29, 46], name: "Discovery" }, tNl),
  "Een sterker ja voelen tegen een ervaring, en leren door het te leven",
);

// shortBridgeDuration
assert.equal(mod.shortBridgeDuration({ window_start: "2026-12-28", window_end: "2026-12-28" }, "2026-12-28", "en", tEn), "today only");
assert.equal(mod.shortBridgeDuration({ window_start: "2026-12-25", window_end: "2026-12-28" }, "2026-12-28", "nl", tNl), "laatste dag");
assert.match(mod.shortBridgeDuration({ window_start: "2026-12-26", window_end: "2026-12-31" }, "2026-12-28", "en", tEn), /^until 31 Dec$/);
assert.equal(mod.shortBridgeDuration({ window_start: null, window_end: null }, "2026-12-28", "en", tEn), "active now");

// humanGateCue
assert.equal(mod.humanGateCue(64, tEn), "A mental fog may hang before the picture comes together.");
assert.equal(mod.humanGateCue(99, tEn), "");
assert.equal(mod.humanGateCue(null, tEn), "");

// tomorrowForecast
const tmrw = mod.tomorrowForecast(
  {
    sky_story: {
      tomorrow: { kind: "moon_leaves", moon_gate_tomorrow: 64 },
    },
  },
  {
    day: "2026-12-29",
    changes: [
      { kind: "bridge_clears", channel: "Discovery", gates: [29, 46] },
    ],
  },
  tEn,
);
assert.ok(tmrw, "tomorrowForecast returns forecast");
assert.equal(tmrw.headline, "A mental fog may hang before the picture comes together.");
assert.equal(tmrw.tags.length, 2);
assert.equal(tmrw.tags[0].text, "Moon enters Gate 64");
assert.equal(tmrw.tags[1].text, "Discovery (29-46) clears");
assert.equal(tmrw.tip, enV2.get("today.v2.tmrwTipShift"));
assert.equal(mod.tomorrowForecast({}, null, tEn), null);

// buildHumanAheadRows (skips day 0 when Tomorrow shown, prioritizes sun_theme_turns, groups quiet holds)
const days = [
  { day: "2026-12-29", changes: [{ kind: "moon_leaves", moon_gate: 64 }] },
  { day: "2026-12-30", changes: [{ kind: "bridge_clears", channel: "Charisma", gates: [20, 34] }] },
  { day: "2026-12-31", changes: [{ kind: "bridge_on", channel: "Concentration", gates: [9, 52] }] },
  { day: "2027-01-01", changes: [{ kind: "sun_theme_turns", sun_gate: 38 }, { kind: "moon_leaves", moon_gate: 64 }] },
  { day: "2027-01-02", changes: [] },
  { day: "2027-01-03", changes: [] },
];
const rowsEn = mod.buildHumanAheadRows(days, "en", tEn, true);
assert.equal(rowsEn.length, 4, "expected Wed, Thu, Fri, Sat-Sun hold");
assert.equal(rowsEn[0].dayLabel, "Wed");
assert.match(rowsEn[0].human, /Charisma \(20-34\)/);
assert.equal(rowsEn[1].dayLabel, "Thu");
assert.match(rowsEn[1].human, /Concentration \(9-52\) switches on/);
assert.equal(rowsEn[2].dayLabel, "Fri");
assert.match(rowsEn[2].human, /New weekly backdrop: Standing up for what matters/);
assert.equal(rowsEn[2].tags.length, 2);
assert.equal(rowsEn[3].steady, true);
assert.equal(rowsEn[3].dayLabel, "Sat-Sun");
assert.match(rowsEn[3].human, /Steady skies through Sun/);
assert.deepEqual(mod.buildHumanAheadRows([], "en", tEn, true), []);

// 3. Component & CSS invariants
const todayInd = read("src/components/TodayIndication.tsx");
const todayCss = read("src/components/today-editorial.css");
const transits = read("src/app/transits/page.tsx");
const todaySky = read("src/components/TodaySkyAhead.tsx");

// Same-height 3D flip Move card & 54px top-right check
assert.match(todayCss, /\.today-flip-inner\s*\{[\s\S]*display:\s*grid;/);
assert.match(todayCss, /\.today-flip-face\s*\{[\s\S]*grid-area:\s*1\s*\/\s*1;/);
assert.match(todayCss, /\.today-hero-check-btn\s*\{[\s\S]*width:\s*54px;[\s\S]*height:\s*54px;/);
assert.match(todayCss, /prefers-reduced-motion:\s*reduce/);
assert.match(todayInd, /today-hero-check-btn today-move-done-btn today-done-pill/);
assert.match(todayInd, /data-testid="today-move-flip-open"/);
assert.match(todayInd, /data-testid="today-move-flip-close"/);
assert.match(todayInd, /data-testid="today-move-chart-terms-toggle"/);
assert.match(todayInd, /data-testid="main-action-why-details"/);
assert.doesNotMatch(todayInd, /\{\s*!moveDone \?\s*\(/, "must not regress assert-dark-theme-contrast");
assert.doesNotMatch(todayInd, /today\.moveComplete|reflectionMicroEchoKey|reflectionPostEchoKey|today-move-reflection-echo/);

// Sky (4) overview comes before detailed bridged channels
const ovIdx = transits.indexOf('data-testid="today-sky-overview"');
const detIdx = transits.indexOf('id="today-bridged-channels"');
assert.ok(ovIdx > 0 && detIdx > ovIdx, "today-sky-overview must render before today-bridged-channels");
assert.match(transits, /data-testid=\{`today-sky-highlight-\$\{slug\}`\}/);
assert.match(transits, /openWhySignal=\{openWhySignal\}/);

// Ahead deadlock fix
assert.match(todaySky, /const prevContextRef = useRef\(contextKey\);/);
assert.match(todaySky, /if \(prevContextRef\.current === contextKey\) return;/);
assert.match(todaySky, /tomorrowForecast\(/);
assert.match(todaySky, /buildHumanAheadRows\(/);

// Hygiene: zero border-left, zero invalid CSS-var opacity modifiers, zero em/en dashes
const badOpacity = /\b(?:bg|border|ring)-(?:elevated|canvas|sunken|border|growth|energy|danger)\/\d+/;
for (const [name, src] of [
  ["todayV2Helpers.ts", helperRaw],
  ["TodayIndication.tsx", todayInd],
  ["today-editorial.css", todayCss],
  ["transits/page.tsx", transits],
  ["TodaySkyAhead.tsx", todaySky],
]) {
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `border-left forbidden in ${name}`);
  assert.doesNotMatch(src, badOpacity, `invalid CSS-var slash opacity in ${name}`);
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /\u2013|\u2014/, `em/en dash forbidden in ${name}`);
}
assert.match(todayCss, /\.today-hero-check-btn\s*\{[\s\S]*padding:\s*0;/);

console.log(`PASS assert-today-v2-redesign (${enV2.size} EN/NL keys + unit/static checks verified)`);
