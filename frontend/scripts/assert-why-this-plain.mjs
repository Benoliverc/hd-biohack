/**
 * Today Why this: plain sentences first, chart terms closed until tapped.
 * Run: npx tsx scripts/assert-why-this-plain.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { messages as enMessages } from "../src/lib/i18n/messages/en.ts";
import { messages as nlMessages } from "../src/lib/i18n/messages/nl.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const { localizeWhy, whyPlainLayers } = await import("../src/lib/todayCopy.ts");
const { translate } = await import("../src/lib/i18n/I18nProvider.tsx");

const tEn = (key, vars) => translate("en", key, vars);
const tNl = (key, vars) => translate("nl", key, vars);

const todayInd = read("src/components/TodayIndication.tsx");
const todayCopy = read("src/lib/todayCopy.ts");
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");
const pkg = read("package.json");

assert.equal(
  pkg.split('"assert:why-this-plain"').length - 1,
  1,
  "assert:why-this-plain is wired once",
);

assert.match(todayInd, /data-testid="main-action-why-details"/);
assert.match(todayInd, /data-testid="main-action-why"/);
assert.match(todayInd, /data-testid="indication-drivers"/);
assert.match(todayInd, /today\.whyHint/);
assert.match(todayInd, /whyPlainLayers\(/);
assert.match(todayInd, /localizeWhy\(/);
assert.match(todayCopy, /export function localizeWhy/);
assert.match(todayCopy, /export function whyPlainLayers/);

const whyAt = todayInd.indexOf('data-testid="main-action-why-details"');
const outerOpen = todayInd.slice(todayInd.lastIndexOf("<details", whyAt), todayInd.indexOf(">", whyAt) + 1);
assert.doesNotMatch(outerOpen, /\sopen[\s>=]/, "Why this stays collapsed by default");
assert.match(todayInd.slice(whyAt - 280, whyAt), /className="w-full"/);

const chartAt = todayInd.indexOf('data-testid="main-action-why-chart-terms"');
assert.ok(chartAt > whyAt, "inner chart terms disclosure exists");
const innerOpen = todayInd.slice(todayInd.lastIndexOf("<details", chartAt), todayInd.indexOf(">", chartAt) + 1);
assert.doesNotMatch(innerOpen, /\sopen[\s>=]/, "In chart terms stays closed by default");
assert.match(todayInd, /today\.whyChartTerms/);
assert.match(todayInd, /whyChartTermsRef\.current\.open = false/);
assert.match(todayInd, /\[dayKey, chartId, userId\]/);
assert.match(todayInd, /event\.target !== event\.currentTarget/);
assert.doesNotMatch(todayInd, /today\.chartNotes/);
assert.doesNotMatch(todayInd, /Your strategy/);
assert.doesNotMatch(todayInd, /Chart details/);
assert.match(todayInd, /className="mt-2 text-sm text-fg" data-testid="main-action-why"/);
assert.doesNotMatch(
  todayInd.slice(todayInd.indexOf('data-testid="main-action-why"') - 80, todayInd.indexOf('data-testid="main-action-why"') + 40),
  /font-bold|font-semibold/,
);

const APPROVED = {
  leadEn:
    "You have extra energy today, so use it with care. It goes best where someone has asked for your guidance, and it comes back when you feel seen and when you rest.",
  leadNl:
    "Je hebt vandaag extra energie, dus ga er zorgvuldig mee om. Die komt het best tot zijn recht waar iemand om je inzicht vraagt, en komt terug als je je gezien voelt en als je rust.",
  skyEn: "Let today's sky colour the day, without forcing anything.",
  skyNl: "Laat de hemel van vandaag de dag kleuren, zonder iets te forceren.",
  innerEn: "In chart terms",
  innerNl: "In charttermen",
};

assert.equal(enMessages["today.whyChartTerms"], APPROVED.innerEn);
assert.equal(nlMessages["today.whyChartTerms"], APPROVED.innerNl);
assert.equal(enMessages["today.whyPlain.charged.Projector"], APPROVED.leadEn);
assert.equal(nlMessages["today.whyPlain.charged.Projector"], APPROVED.leadNl);
assert.equal(enMessages["today.whyPlain.sky.colour"], APPROVED.skyEn);
assert.equal(nlMessages["today.whyPlain.sky.colour"], APPROVED.skyNl);

const EXISTING = {
  "today.why.surplusBattery": {
    en: "Use surplus carefully, Strategy-aligned. {battery}",
    nl: "Gebruik het overschot voorzichtig, in lijn met de Strategie. {battery}",
  },
  "today.why.hyperBattery": {
    en: "Use surplus carefully; avoid more stimulation. {battery}",
    nl: "Gebruik het overschot voorzichtig; vermijd meer stimulatie. {battery}",
  },
  "today.why.protectRecover": {
    en: "Protect and recover. {battery}",
    nl: "Beschermen en herstellen. {battery}",
  },
  "today.battery.Projector": {
    en: "Your battery is recognition + rest, not Sacral stamina.",
    nl: "Je batterij is herkenning plus rust, geen Sacrale uithouding.",
  },
  "today.why.surplus.Projector": {
    en: "Offer guidance only where you're invited: let recognition, not volume, lead.",
    nl: "Bied begeleiding alleen waar je uitgenodigd bent: laat herkenning leiden, niet volume.",
  },
  "today.why.strategy": { en: "Strategy: {strategy}.", nl: "Strategie: {strategy}." },
  "today.why.noticeSunMoon": {
    en: "Notice {sunMoon}: colour the day without forcing it.",
    nl: "Merk {sunMoon} op: kleur de dag zonder te forceren.",
  },
  "today.why.runTypeStrategy": {
    en: "Run your {type} operating system. Strategy: {strategy}.",
    nl: "Draai je {type}-besturingssysteem. Strategie: {strategy}.",
  },
  "today.driver.tempHeartBorrowed": {
    en: "temporary Heart (Ego) via overlay: borrowed willpower",
    nl: "tijdelijk Heart (Ego) via de tijdelijke laag: geleende wilskracht",
  },
  "today.driver.gCenterNature": {
    en: "G center conditioning → nature / direction reset",
    nl: "G-centrum conditionering → natuur / richtingsreset",
  },
};

for (const [key, vals] of Object.entries(EXISTING)) {
  assert.equal(enMessages[key], vals.en, `existing EN ${key} unchanged`);
  assert.equal(nlMessages[key], vals.nl, `existing NL ${key} unchanged`);
}

const PLAIN_KEYS = Object.keys(enMessages).filter(
  (key) => key === "today.whyChartTerms" || key.startsWith("today.whyPlain."),
);
assert.ok(PLAIN_KEYS.length >= 40, `expected the plain Why keys, got ${PLAIN_KEYS.length}`);
for (const key of PLAIN_KEYS) {
  assert.equal(typeof nlMessages[key], "string", `NL missing ${key}`);
  assert.ok(String(nlMessages[key]).trim(), `NL empty ${key}`);
}

const FORBIDDEN_PLAIN =
  /\b(battery|batterij|charge|charged|lading|opgeladen|borrowed|geleend|surplus|overschot|Sacral|Sacraal)\b/i;
const ENERGY_SPACE_LABELS = [
  "Drained",
  "Low",
  "Steady",
  "Charged",
  "Hyper",
  "Uitgeput",
  "Laag",
  "Stabiel",
  "Opgeladen",
  "People",
  "Alone",
  "Nature",
  "Focus corner",
  "Out & about",
  "Mensen",
  "Alleen",
  "Natuur",
  "Focushoek",
  "Eruit & onderweg",
];

function payload(parts, extra = {}) {
  return {
    energy_level: extra.energy_level ?? 4,
    energy_label: extra.energy_label ?? "Charged",
    preferred_space: "focus",
    preferred_space_label: "Focus corner",
    main_action_text: "Move stays.",
    main_action_why: extra.main_action_why ?? "English fallback.",
    main_action_micro: "",
    main_action_why_parts: parts,
    has_natal: extra.has_natal ?? true,
    save_chart_cta: false,
    disclaimer: "",
    drivers: extra.drivers ?? [],
    driver_parts: extra.driver_parts ?? [],
  };
}

const projectorCharged = payload(
  [
    { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Projector" } },
    {
      key: "today.why.noticeSunMoon",
      params: { sun_gate: 11, sun_line: 6, moon_gate: 3, moon_line: 6 },
    },
    { key: "today.why.surplus.Projector" },
    { key: "today.why.strategy", params: { strategy: "Wait for the Invitation" } },
  ],
  {
    driver_parts: [
      { key: "today.driver.tempHeartBorrowed" },
      { key: "today.driver.gCenterNature" },
    ],
  },
);

const enLayers = whyPlainLayers(projectorCharged, tEn);
const nlLayers = whyPlainLayers(projectorCharged, tNl);
assert.equal(enLayers.lead, APPROVED.leadEn);
assert.equal(nlLayers.lead, APPROVED.leadNl);
assert.equal(enLayers.sky, APPROVED.skyEn);
assert.equal(nlLayers.sky, APPROVED.skyNl);
assert.equal(enLayers.strategyLine, "");
assert.equal(nlLayers.strategyLine, "");
assert.deepEqual(enLayers.chartLines, [
  "Use surplus carefully, Strategy-aligned.",
  "Your battery is recognition + rest, not Sacral stamina.",
  "Notice Sun 11.6 / Moon 3.6: colour the day without forcing it.",
  "Offer guidance only where you're invited: let recognition, not volume, lead.",
  "Strategy: Wait for the Invitation.",
]);
assert.deepEqual(nlLayers.chartLines, [
  "Gebruik het overschot voorzichtig, in lijn met de Strategie.",
  "Je batterij is herkenning plus rust, geen Sacrale uithouding.",
  "Merk Zon 11.6 / Maan 3.6 op: kleur de dag zonder te forceren.",
  "Bied begeleiding alleen waar je uitgenodigd bent: laat herkenning leiden, niet volume.",
  "Strategie: Wait for the Invitation.",
]);
assert.equal(
  localizeWhy(projectorCharged, tEn),
  "Use surplus carefully, Strategy-aligned. Your battery is recognition + rest, not Sacral stamina. Notice Sun 11.6 / Moon 3.6: colour the day without forcing it. Offer guidance only where you're invited: let recognition, not volume, lead. Strategy: Wait for the Invitation.",
);

const SIBLINGS = [
  {
    name: "charged Generator sacral",
    parts: [
      { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Generator" } },
      { key: "today.why.surplus.Generator" },
    ],
    leadKey: "today.whyPlain.charged.Generator",
  },
  {
    name: "charged Generator emotional",
    parts: [
      { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Generator.emotional" } },
      { key: "today.why.surplus.Generator.emotional" },
    ],
    leadKey: "today.whyPlain.charged.Generator.emotional",
  },
  {
    name: "charged Generator otherAuth",
    parts: [
      { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Generator.otherAuth" } },
      { key: "today.why.surplus.Generator.otherAuth" },
    ],
    leadKey: "today.whyPlain.charged.Generator.otherAuth",
  },
  {
    name: "charged MG sacral",
    parts: [
      { key: "today.why.surplusBattery", params: { battery_key: "today.battery.ManifestingGenerator" } },
      { key: "today.why.surplus.ManifestingGenerator" },
    ],
    leadKey: "today.whyPlain.charged.ManifestingGenerator",
  },
  {
    name: "charged MG emotional",
    parts: [
      {
        key: "today.why.surplusBattery",
        params: { battery_key: "today.battery.ManifestingGenerator.emotional" },
      },
      { key: "today.why.surplus.ManifestingGenerator.emotional" },
    ],
    leadKey: "today.whyPlain.charged.ManifestingGenerator.emotional",
  },
  {
    name: "charged MG otherAuth",
    parts: [
      {
        key: "today.why.surplusBattery",
        params: { battery_key: "today.battery.ManifestingGenerator.otherAuth" },
      },
      { key: "today.why.surplus.ManifestingGenerator.otherAuth" },
    ],
    leadKey: "today.whyPlain.charged.ManifestingGenerator.otherAuth",
  },
  {
    name: "charged Manifestor",
    parts: [
      { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Manifestor" } },
      { key: "today.why.surplus.Manifestor" },
    ],
    leadKey: "today.whyPlain.charged.Manifestor",
  },
  {
    name: "charged Reflector",
    parts: [
      { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Reflector" } },
      { key: "today.why.surplus.Reflector" },
    ],
    leadKey: "today.whyPlain.charged.Reflector",
  },
  {
    name: "charged generic",
    parts: [{ key: "today.why.surplusBattery", params: { battery_key: "today.battery.generic" } }],
    leadKey: "today.whyPlain.charged.generic",
  },
  {
    name: "recover Generator sacral",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.Generator" } },
      { key: "today.why.recover.Generator" },
    ],
    leadKey: "today.whyPlain.recover.Generator",
  },
  {
    name: "recover Generator emotional",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.Generator.emotional" } },
      { key: "today.why.recover.Generator.emotional" },
    ],
    leadKey: "today.whyPlain.recover.Generator.emotional",
  },
  {
    name: "recover Generator otherAuth",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.Generator.otherAuth" } },
      { key: "today.why.recover.Generator.otherAuth" },
    ],
    leadKey: "today.whyPlain.recover.Generator.otherAuth",
  },
  {
    name: "recover MG sacral",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.ManifestingGenerator" } },
      { key: "today.why.recover.ManifestingGenerator" },
    ],
    leadKey: "today.whyPlain.recover.ManifestingGenerator",
  },
  {
    name: "recover MG emotional",
    parts: [
      {
        key: "today.why.protectRecover",
        params: { battery_key: "today.battery.ManifestingGenerator.emotional" },
      },
      { key: "today.why.recover.ManifestingGenerator.emotional" },
    ],
    leadKey: "today.whyPlain.recover.ManifestingGenerator.emotional",
  },
  {
    name: "recover MG otherAuth",
    parts: [
      {
        key: "today.why.protectRecover",
        params: { battery_key: "today.battery.ManifestingGenerator.otherAuth" },
      },
      { key: "today.why.recover.ManifestingGenerator.otherAuth" },
    ],
    leadKey: "today.whyPlain.recover.ManifestingGenerator.otherAuth",
  },
  {
    name: "recover Manifestor",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.Manifestor" } },
      { key: "today.why.recover.Manifestor" },
    ],
    leadKey: "today.whyPlain.recover.Manifestor",
  },
  {
    name: "recover Projector",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.Projector" } },
      { key: "today.why.recover.Projector" },
    ],
    leadKey: "today.whyPlain.recover.Projector",
  },
  {
    name: "recover Reflector",
    parts: [
      { key: "today.why.protectRecover", params: { battery_key: "today.battery.Reflector" } },
      { key: "today.why.recover.Reflector" },
    ],
    leadKey: "today.whyPlain.recover.Reflector",
  },
  {
    name: "recover generic",
    parts: [{ key: "today.why.protectRecover", params: { battery_key: "today.battery.generic" } }],
    leadKey: "today.whyPlain.recover.generic",
  },
];

for (const row of SIBLINGS) {
  const indication = payload(row.parts);
  assert.equal(whyPlainLayers(indication, tEn).lead, enMessages[row.leadKey], `EN ${row.name}`);
  assert.equal(whyPlainLayers(indication, tNl).lead, nlMessages[row.leadKey], `NL ${row.name}`);
}

const hyperProjector = payload(
  [
    { key: "today.why.hyperBattery", params: { battery_key: "today.battery.Projector" } },
    { key: "today.why.hyperNote" },
    { key: "today.why.surplus.Projector" },
    { key: "today.why.strategy", params: { strategy: "Wait for the Invitation" } },
    { key: "today.why.borrowedSacral" },
  ],
  { energy_level: 5, energy_label: "Hyper" },
);
assert.equal(
  whyPlainLayers(hyperProjector, tEn).lead,
  "You have a lot of extra energy today, so use it with care and avoid extra stimulation. It goes best where someone has asked for your guidance, and it comes back when you feel seen and when you rest. Skip extra stimulants and too many commitments, so you don't overload yourself.",
);
assert.equal(
  whyPlainLayers(hyperProjector, tNl).lead,
  "Je hebt vandaag heel veel extra energie, dus ga er zorgvuldig mee om en vermijd extra stimulatie. Die komt het best tot zijn recht waar iemand om je inzicht vraagt, en komt terug als je je gezien voelt en als je rust. Sla extra stimulerende middelen en te veel verplichtingen over, zodat je jezelf niet overbelast.",
);
assert.deepEqual(whyPlainLayers(hyperProjector, tEn).extras, [
  "Any extra energy for doing things today is temporary. It doesn't change your Type.",
]);
assert.equal(whyPlainLayers(hyperProjector, tEn).strategyLine, "");
assert.ok(
  whyPlainLayers(hyperProjector, tEn).chartLines.includes("Strategy: Wait for the Invitation."),
);

for (const variant of [
  "Generator",
  "Generator.emotional",
  "Generator.otherAuth",
  "ManifestingGenerator",
  "ManifestingGenerator.emotional",
  "ManifestingGenerator.otherAuth",
  "Manifestor",
  "Reflector",
  "generic",
]) {
  const indication = payload(
    [{ key: "today.why.hyperBattery", params: { battery_key: `today.battery.${variant}` } }],
    { energy_level: 5 },
  );
  assert.equal(
    whyPlainLayers(indication, tEn).lead,
    enMessages[`today.whyPlain.hyper.${variant}`],
    `EN hyper ${variant}`,
  );
  assert.equal(
    whyPlainLayers(indication, tNl).lead,
    nlMessages[`today.whyPlain.hyper.${variant}`],
    `NL hyper ${variant}`,
  );
}

const steady = payload(
  [
    {
      key: "today.why.runTypeStrategy",
      params: { type: "Generator", strategy: "To Respond (then inform)" },
    },
    {
      key: "today.why.noticeSunMoon",
      params: { sun_gate: 11, sun_line: 6, moon_gate: 3, moon_line: 6 },
    },
  ],
  { energy_level: 3, energy_label: "Steady" },
);
assert.equal(whyPlainLayers(steady, tEn).lead, "Today suits your usual way of working as a Generator.");
assert.equal(whyPlainLayers(steady, tNl).lead, "Vandaag past bij jouw gebruikelijke manier van werken als Generator.");
assert.equal(whyPlainLayers(steady, tEn).strategyLine, "Strategy: To Respond (then inform)");
assert.equal(whyPlainLayers(steady, tNl).strategyLine, "Strategie: To Respond (then inform)");
assert.deepEqual(whyPlainLayers(steady, tEn).chartLines, [
  "Run your Generator operating system.",
  "Strategy: To Respond (then inform).",
  "Notice Sun 11.6 / Moon 3.6: colour the day without forcing it.",
]);

const steadyUnknown = payload(
  [{ key: "today.why.runTypeStrategy", params: { type: "chart", strategy: "To Respond" } }],
  { energy_level: 3 },
);
assert.equal(whyPlainLayers(steadyUnknown, tEn).lead, "Today suits your usual way of working.");
assert.equal(whyPlainLayers(steadyUnknown, tNl).lead, "Vandaag past bij jouw gebruikelijke manier van werken.");

const noNatalSteady = payload([{ key: "today.why.simpleNoNatal" }], {
  energy_level: 3,
  has_natal: false,
});
assert.equal(
  whyPlainLayers(noNatalSteady, tEn).lead,
  "Keep the day simple. Your own chart isn't saved yet, so this doesn't use it.",
);
assert.equal(
  whyPlainLayers(noNatalSteady, tNl).lead,
  "Houd de dag eenvoudig. Je eigen chart is nog niet opgeslagen, dus dit gebruikt die nog niet.",
);

const skyCases = [
  {
    parts: [{ key: "today.why.sunTheme", params: { label: "11.6" } }],
    en: APPROVED.skyEn,
    nl: APPROVED.skyNl,
  },
  {
    parts: [{ key: "today.why.tempEnergy", params: { centers: "G" } }],
    en: enMessages["today.whyPlain.sky.tempEnergy"],
    nl: nlMessages["today.whyPlain.sky.tempEnergy"],
  },
  {
    parts: [
      { key: "today.why.bridgeActive", params: { name: "Channel 1-8" } },
      { key: "today.why.decideWithAuthority" },
    ],
    en: `${enMessages["today.whyPlain.sky.bridgeActive"]} ${enMessages["today.whyPlain.sky.decideWithAuthority"]}`,
    nl: `${nlMessages["today.whyPlain.sky.bridgeActive"]} ${nlMessages["today.whyPlain.sky.decideWithAuthority"]}`,
  },
];
for (const row of skyCases) {
  const indication = payload([
    { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Projector" } },
    ...row.parts,
  ]);
  assert.equal(whyPlainLayers(indication, tEn).sky, row.en);
  assert.equal(whyPlainLayers(indication, tNl).sky, row.nl);
}

const noSky = payload([
  { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Projector" } },
  { key: "today.why.surplus.Projector" },
]);
assert.equal(whyPlainLayers(noSky, tEn).sky, "");

const weatherOnly = payload(
  [
    { key: "today.why.simpleNoNatal" },
    { key: "today.why.chartWeatherOnly" },
  ],
  { has_natal: false, energy_level: 3 },
);
assert.deepEqual(whyPlainLayers(weatherOnly, tEn).extras, [
  "This is based only on today's sky, because your own chart isn't saved yet. It isn't about your body and isn't medical advice.",
]);
assert.deepEqual(whyPlainLayers(weatherOnly, tNl).extras, [
  "Dit is alleen gebaseerd op de hemel van vandaag, omdat je eigen chart nog niet is opgeslagen. Het gaat niet over je lichaam en is geen medisch advies.",
]);

const fallback = payload([], { main_action_why: "Cached English why text." });
assert.equal(whyPlainLayers(fallback, tEn).lead, "Cached English why text.");
assert.deepEqual(whyPlainLayers(fallback, tEn).chartLines, []);

const unknown = payload([
  { key: "today.why.surplusBattery", params: { battery_key: "today.battery.Projector" } },
  { key: "today.why.notARealKey" },
]);
assert.equal(whyPlainLayers(unknown, tEn).lead, APPROVED.leadEn);
assert.equal(whyPlainLayers(unknown, tEn).chartLines.includes(""), false);

function visiblePlain(layers) {
  return [layers.lead, layers.sky, ...layers.extras, layers.strategyLine].filter(Boolean).join(" ");
}

const visibleCases = [
  projectorCharged,
  hyperProjector,
  steady,
  noNatalSteady,
  weatherOnly,
  ...SIBLINGS.map((row) => payload(row.parts)),
];
for (const indication of visibleCases) {
  for (const [locale, t] of [
    ["en", tEn],
    ["nl", tNl],
  ]) {
    const text = visiblePlain(whyPlainLayers(indication, t));
    assert.doesNotMatch(text, FORBIDDEN_PLAIN, `${locale} visible plain has a forbidden word: ${text}`);
    for (const label of ENERGY_SPACE_LABELS) {
      assert.equal(text.includes(label), false, `${locale} visible plain repeats label ${label}: ${text}`);
    }
    assert.doesNotMatch(text, /[\u2013\u2014]/, `${locale} visible plain has an em or en dash`);
    assert.doesNotMatch(text, /plain language/i, `${locale} visible plain uses the banned phrase`);
  }
  const nlText = visiblePlain(whyPlainLayers(indication, tNl));
  assert.doesNotMatch(nlText, /\bu\b/, `NL visible plain uses formal u: ${nlText}`);
}

for (const key of PLAIN_KEYS) {
  for (const [locale, value] of [
    ["en", enMessages[key]],
    ["nl", nlMessages[key]],
  ]) {
    assert.doesNotMatch(String(value), /[\u2013\u2014]/, `${locale} ${key} has an em or en dash`);
    assert.doesNotMatch(String(value), /plain language/i, `${locale} ${key} uses the banned phrase`);
  }
  assert.doesNotMatch(String(nlMessages[key]), /\bu\b/, `NL ${key} uses formal u`);
}

const newCopyBlocks = [
  todayInd.slice(todayInd.indexOf("whyPlainLayers")),
  todayCopy.slice(todayCopy.indexOf("const WHY_PLAIN_VARIANTS"), todayCopy.indexOf("export function localizeMicro")),
  enSoul.slice(enSoul.indexOf("today.whyChartTerms")),
  nlSoul.slice(nlSoul.indexOf("today.whyChartTerms")),
  read("scripts/assert-why-this-plain.mjs"),
];
for (const src of newCopyBlocks) {
  assert.doesNotMatch(src, /[\u2013\u2014]/, "new copy, comments, or tests have an em or en dash");
}

assert.equal(enSoul.includes("today.whyPlain.charged.Projector"), true);
assert.equal(nlSoul.includes("today.whyPlain.charged.Projector"), true);

console.log("assert-why-this-plain PASS");
