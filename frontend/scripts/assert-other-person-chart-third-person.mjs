/**
 * Other-person Chart leftover second person.
 * Run: npx tsx scripts/assert-other-person-chart-third-person.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const DATA = {
  "OTHER": {
    "en": {
      "page.chart.h1.other": "Chart: {name}’s energy map",
      "chart.literacy.howToReadTitle.other": "How to read {name}’s chart",
      "chart.literacy.definedOpen.body.other": "Colored shapes are Defined: always-on for {name}. Pale shapes are Open. {name} picks up the room there and can tire if they stay plugged in too long.",
      "chart.literacy.channelsHanging.body.other": "A channel is a full wire: both ends of a path between two centers are lit, so that theme runs reliably in {name}. A hanging gate means {name} holds one end of a wire. Certain people (or certain days) can feel magnetic because they bring the other end.",
      "chart.literacy.legend.body.other": "The legend under {name}’s Bodygraph splits how each activation shows up. Darker chips are Conscious: what the mind notices and can talk about (Personality). Warmer chips are Somatic: what the body knows before words (Design). A ringed or dual mark means Integrated: both stories light the same place. You don’t need to memorize jargon; just match the colors to the legend.",
      "chart.literacy.typeStrategy.body.other": "These three work together. Type is how {name}'s energy moves through a day. Strategy is how {name}'s Type meets the day. Snapshot names theirs: To Respond, To Respond (then inform), To Inform, Wait for the Invitation, or Wait a Lunar Cycle. Following it usually means less pushing and less resistance. Authority is how {name} knows a decision is right for them, before their mind starts listing pros and cons. Snapshot puts all three in one place.",
      "chart.literacy.centersWatch.body.other": "Open centers are where other people and places can pull {name}’s baseline off-center first. Snapshot lists the ones that matter most for {name} so the pull can be noticed early instead of fighting symptoms later. Treat them as early-warning dials, not flaws.",
      "chart.literacy.incarnationCross.body.other": "Incarnation Cross is the life theme of the Personality Sun, Personality Earth, Design Sun, and Design Earth of {name}. Snapshot shows the Cross name, the angle (Right Angle, Juxtaposition, or Left Angle), and those four gates. Open it there for the short reading. The longer reading is in Deep dive, under Core.",
      "chart.literacy.variables.body.other": "Digestion, Perspective, Motivation, and Environment are the four Variables. Digestion is how {name} takes the day in. Perspective is how {name} sees. Motivation is what moves {name}. Environment is the kind of place that suits {name}. Snapshot lists them under Incarnation Cross. If birth time is unknown, a Variable can be marked approximate.",
      "chart.literacy.deepDive.body.other": "When the summary isn’t enough, Deep dive opens the same map in finer grain: Core, Centers, Channels, and Planets. Core includes Incarnation Cross. For most Crosses, that reading is the quarter of the Cross, then the four gates. Same language as above, just the exact gates and lines under {name}’s Snapshot. Open it when you’re curious; skip it when you only need the headline."
    },
    "nl": {
      "page.chart.h1.other": "Chart: de energiekaart van {name}",
      "chart.literacy.howToReadTitle.other": "How to read {name}’s Chart",
      "chart.literacy.definedOpen.body.other": "Gekleurde vormen zijn Defined: bij {name} altijd aan. Bleke vormen zijn Open: daar neemt {name} de ruimte op en kan moe worden als deze persoon te lang in andermans veld blijft.",
      "chart.literacy.channelsHanging.body.other": "Een kanaal is een volle draad: beide einden van een pad tussen twee centra branden, dus dat thema loopt betrouwbaar in {name}. Een hanging gate betekent dat {name} één eind van een draad vasthoudt. Bepaalde mensen (of bepaalde dagen) kunnen magnetisch aanvoelen omdat zij het andere eind meebrengen.",
      "chart.literacy.legend.body.other": "De legenda onder de Bodygraph van {name} splitst hoe elke activatie verschijnt. Donkerder chips zijn Conscious: wat de geest opmerkt en kan benoemen (Personality). Warmere chips zijn Somatic: wat het lichaam weet vóór woorden (Design). Een omringd of dubbel merkteken betekent Integrated: beide verhalen verlichten dezelfde plek. Je hoeft geen jargon te stampen; match gewoon de kleuren met de legenda.",
      "chart.literacy.typeStrategy.body.other": "Deze drie horen bij elkaar. Type is hoe de energie van {name} door een dag beweegt. Strategy is hoe het Type van {name} de dag aangaat. Snapshot noemt die van {name}: To Respond, To Respond (then inform), To Inform, Wait for the Invitation, of Wait a Lunar Cycle. Die volgen betekent meestal minder duwen en minder weerstand. Authority is hoe {name} merkt dat een beslissing bij {name} klopt, voordat het hoofd van {name} voor- en nadelen gaat opsommen. Snapshot zet alle drie op één plek.",
      "chart.literacy.centersWatch.body.other": "Open centra zijn waar andere mensen en plekken de baseline van {name} het eerst uit het midden kunnen trekken. Snapshot somt de belangrijkste voor {name} op, zodat de trek vroeg zichtbaar is in plaats van later tegen symptomen te vechten. Behandel ze als vroegtijdige waarschuwingsmeters, niet als gebreken.",
      "chart.literacy.incarnationCross.body.other": "Incarnation Cross is het levensthema van de Personality Sun, Personality Earth, Design Sun en Design Earth van {name}. Snapshot toont de naam van de Cross, de angle (Right Angle, Juxtaposition of Left Angle) en die vier gates. Open het daar voor de korte uitleg. De langere uitleg staat in Deep dive, onder Core.",
      "chart.literacy.variables.body.other": "Digestion, Perspective, Motivation en Environment zijn de vier Variables. Digestion is hoe {name} de dag opneemt. Perspective is hoe {name} kijkt. Motivation is wat {name} beweegt. Environment is het soort plek dat bij {name} past. Snapshot somt ze op onder Incarnation Cross. Als de geboortetijd onbekend is, kan een Variable als approximate gemarkeerd zijn.",
      "chart.literacy.deepDive.body.other": "Als de samenvatting niet volstaat, opent Deep dive dezelfde kaart fijner: Core, Centers, Channels en Planets. Core bevat Incarnation Cross. Voor de meeste Crosses is die uitleg het quarter van de Cross, en daarna de vier gates. Dezelfde taal als hierboven, alleen de exacte gates en lines onder de Snapshot van {name}. Open het als je nieuwsgierig bent; sla het over als je alleen de kop nodig hebt."
    }
  },
  "OPENINGS": {
    "en": {
      "strategy": {
        "To Inform": "{name} is designed to start from an inner urge, not to wait for the world to ask first.",
        "Wait a Lunar Cycle": "For major decisions, {name}’s strategy is to sample across a full lunar cycle (about twenty-eight days) instead of locking in on one charged day.",
        "To Respond (then inform)": "{name} still waits to respond before moving."
      },
      "authority": {
        "Emotional (Solar Plexus)": "{name}’s clear answers arrive after feelings move, not at the high or the low.",
        "Lunar": "{name}’s authority is lunar, which goes with being a Reflector: major choices need a full lunar cycle of sampling before they are locked in."
      }
    },
    "nl": {
      "strategy": {
        "To Inform": "{name} is ontworpen om te beginnen vanuit een innerlijke aandrang, niet om te wachten tot de wereld het eerst vraagt.",
        "Wait a Lunar Cycle": "Voor grote beslissingen is de strategy van {name} om een volle maancyclus te proeven (ongeveer achtentwintig dagen) in plaats van vast te zetten op één geladen dag.",
        "To Respond (then inform)": "{name} wacht nog steeds om te antwoorden voordat deze persoon beweegt."
      },
      "authority": {
        "Emotional (Solar Plexus)": "De heldere antwoorden van {name} komen nadat gevoelens zijn bewogen, niet op het hoogtepunt of het dieptepunt.",
        "Lunar": "De authority van {name} is lunar, wat hoort bij een Reflector zijn: grote keuzes hebben een volle maancyclus van proeven nodig voordat ze worden vastgezet."
      }
    }
  },
  "SELF": {
    "en": {
      "page.chart.h1": "Chart: your energy map",
      "chart.literacy.howToReadTitle": "How to read your chart",
      "chart.literacy.definedOpen.body": "Colored shapes are Defined: always-on for you. Pale shapes are Open: you pick up the room there and can tire if you stay plugged in too long.",
      "chart.literacy.channelsHanging.body": "A channel is a full wire: both ends of a path between two centers are lit, so that theme runs reliably in you. A hanging gate means you hold one end of a wire. Certain people (or certain days) can feel magnetic because they bring the other end.",
      "chart.literacy.legend.body": "The legend under your Bodygraph splits how each activation shows up. Darker chips are Conscious: what your mind notices and can talk about (Personality). Warmer chips are Somatic: what your body knows before words (Design). A ringed or dual mark means Integrated: both stories light the same place. You don’t need to memorize jargon; just match the colors to the legend.",
      "chart.literacy.typeStrategy.body": "These three work together. Type is how your energy moves through a day. Strategy is how your Type meets the day. Snapshot names yours: To Respond, To Respond (then inform), To Inform, Wait for the Invitation, or Wait a Lunar Cycle. Following it usually means less pushing and less resistance. Authority is how you know a decision is right for you, before your mind starts listing pros and cons. Snapshot puts all three in one place.",
      "chart.literacy.centersWatch.body": "Open centers are where other people and places can pull your baseline off-center first. Snapshot lists the ones that matter most for you so you can notice the pull early instead of fighting symptoms later. Treat them as early-warning dials, not flaws.",
      "chart.literacy.incarnationCross.body": "Incarnation Cross is the life theme of your Personality Sun, Personality Earth, Design Sun, and Design Earth. Snapshot shows the Cross name, the angle (Right Angle, Juxtaposition, or Left Angle), and those four gates. Open it there for the short reading. The longer reading is in Deep dive, under Core.",
      "chart.literacy.variables.body": "Digestion, Perspective, Motivation, and Environment are the four Variables. Digestion is how you take the day in. Perspective is how you see. Motivation is what moves you. Environment is the kind of place that suits you. Snapshot lists them under Incarnation Cross. If birth time is unknown, a Variable can be marked approximate.",
      "chart.literacy.deepDive.body": "When the summary isn’t enough, Deep dive opens the same map in finer grain: Core, Centers, Channels, and Planets. Core includes Incarnation Cross. For most Crosses, that reading is the quarter of the Cross, then the four gates. Same language as above, just the exact gates and lines under your Snapshot. Open it when you’re curious; skip it when you only need the headline.",
      "chart.deepDive.otherPersonNote": "You’re reading {name}’s chart. Where these notes say “you”, they mean {name}."
    },
    "nl": {
      "page.chart.h1": "Chart: jouw energiekaart",
      "chart.literacy.howToReadTitle": "How to read your Chart",
      "chart.literacy.definedOpen.body": "Gekleurde vormen zijn Defined: bij jou altijd aan. Bleke vormen zijn Open: daar neem je de ruimte op en je kunt moe worden als je te lang in andermans veld blijft.",
      "chart.literacy.channelsHanging.body": "Een kanaal is een volle draad: beide einden van een pad tussen twee centra branden, dus dat thema loopt betrouwbaar in jou. Een hanging gate betekent dat jij één eind van een draad vasthoudt. Bepaalde mensen (of bepaalde dagen) kunnen magnetisch aanvoelen omdat zij het andere eind meebrengen.",
      "chart.literacy.legend.body": "De legenda onder je Bodygraph splitst hoe elke activatie verschijnt. Donkerder chips zijn Conscious: wat je geest opmerkt en kan benoemen (Personality). Warmere chips zijn Somatic: wat je lichaam weet vóór woorden (Design). Een omringd of dubbel merkteken betekent Integrated: beide verhalen verlichten dezelfde plek. Je hoeft geen jargon te stampen; match gewoon de kleuren met de legenda.",
      "chart.literacy.typeStrategy.body": "Deze drie horen bij elkaar. Type is hoe je energie door een dag beweegt. Strategy is hoe je Type de dag aangaat. Snapshot noemt de jouwe: To Respond, To Respond (then inform), To Inform, Wait for the Invitation, of Wait a Lunar Cycle. Die volgen betekent meestal minder duwen en minder weerstand. Authority is hoe je merkt dat een beslissing bij jou klopt, voordat je hoofd voor- en nadelen gaat opsommen. Snapshot zet alle drie op één plek.",
      "chart.literacy.centersWatch.body": "Open centra zijn waar andere mensen en plekken je baseline het eerst uit het midden kunnen trekken. Snapshot somt de belangrijkste voor jou op, zodat je de trek vroeg merkt in plaats van later tegen symptomen te vechten. Behandel ze als vroegtijdige waarschuwingsmeters, niet als gebreken.",
      "chart.literacy.incarnationCross.body": "Incarnation Cross is het levensthema van je Personality Sun, Personality Earth, Design Sun en Design Earth. Snapshot toont de naam van de Cross, de angle (Right Angle, Juxtaposition of Left Angle) en die vier gates. Open het daar voor de korte uitleg. De langere uitleg staat in Deep dive, onder Core.",
      "chart.literacy.variables.body": "Digestion, Perspective, Motivation en Environment zijn de vier Variables. Digestion is hoe je de dag opneemt. Perspective is hoe je kijkt. Motivation is wat je beweegt. Environment is het soort plek dat bij je past. Snapshot somt ze op onder Incarnation Cross. Als de geboortetijd onbekend is, kan een Variable als approximate gemarkeerd zijn.",
      "chart.literacy.deepDive.body": "Als de samenvatting niet volstaat, opent Deep dive dezelfde kaart fijner: Core, Centers, Channels en Planets. Core bevat Incarnation Cross. Voor de meeste Crosses is die uitleg het quarter van de Cross, en daarna de vier gates. Dezelfde taal als hierboven, alleen de exacte gates en lines onder je Snapshot. Open het als je nieuwsgierig bent; sla het over als je alleen de kop nodig hebt.",
      "chart.deepDive.otherPersonNote": "Je leest de chart van {name}. Waar hier “je” staat, wordt {name} bedoeld."
    }
  }
};

const { messages: en } = await import("../src/lib/i18n/messages/en.ts");
const { messages: nl } = await import("../src/lib/i18n/messages/nl.ts");
const { resolveHdCopy } = await import("../src/lib/essays/resolveHdCopy.ts");
const { deepDiveStrategyCopy, deepDiveAuthorityCopy } = await import(
  "../src/lib/essays/deepDiveStrategyAuthorityCopy.ts"
);
const {
  deepDiveProfileLearnMore,
  deepDiveDefinitionCopy,
  deepDiveDefinedCenterCopy,
  centerInspectorCopy,
  channelEssayForPerson,
} = await import("../src/lib/essays/chartVoiceCopy.ts");
const { STRATEGY_OTHER_EN, AUTHORITY_OTHER_EN } = await import(
  "../src/lib/essays/deepDiveStrategyAuthority.en.ts"
);
const { STRATEGY_OTHER_NL, AUTHORITY_OTHER_NL } = await import(
  "../src/lib/essays/deepDiveStrategyAuthority.nl.ts"
);

const catalogs = { en, nl };
const strategyOther = { en: STRATEGY_OTHER_EN, nl: STRATEGY_OTHER_NL };
const authorityOther = { en: AUTHORITY_OTHER_EN, nl: AUTHORITY_OTHER_NL };

for (const locale of ["en", "nl"]) {
  for (const [key, expected] of Object.entries(DATA.SELF[locale])) {
    assert.equal(catalogs[locale][key], expected, `${locale} self ${key} unchanged`);
  }
  for (const [key, expected] of Object.entries(DATA.OTHER[locale])) {
    assert.equal(catalogs[locale][key], expected, `${locale} locked ${key}`);
    assert.ok(expected.includes("{name}"), `${locale} ${key} has a name slot`);
  }
}

const page = read("src/app/profile/page.tsx");
assert.match(
  page,
  /chartPersonName\s*\?\s*t\("page\.chart\.h1\.other",\s*\{\s*name:\s*chartPersonName\s*\}\)\s*:\s*t\("page\.chart\.h1"\)/,
  "header uses the other key only when chartPersonName is set",
);
assert.match(page, /<LiteracyCoach[\s\S]*?personName=\{chartPersonName\}/, "Chart coach receives chartPersonName");
assert.match(page, /snapshotStrategyOtherCopy\(strategyStr, locale, snapshotPersonName\)/);
assert.match(page, /snapshotAuthorityOtherPlain\(authorityStr, locale, snapshotPersonName\)/);

const coach = read("src/components/LiteracyCoach.tsx");
assert.match(coach, /variant === "chart" && Boolean\(personName\)/);
assert.match(coach, /chartOther && personName/);
assert.match(coach, /t\("chart\.literacy\.howToReadTitle\.other", \{ name: personName \}\)/);
assert.match(coach, /t\(chartOtherBodyKey\(step\.bodyKey\), \{ name: personName \}\)/);
assert.match(coach, /soul: "soul\.literacy\.howToReadTitle"/);
assert.match(coach, /today: "today\.literacy\.howToReadTitle"/);
assert.match(coach, /protocols: "protocols\.literacy\.howToUseTitle"/);
assert.doesNotMatch(coach, /soul\.literacy\.[A-Za-z.]+\.other/);
assert.doesNotMatch(coach, /today\.literacy\.[A-Za-z.]+\.other/);
assert.doesNotMatch(coach, /protocols\.literacy\.[A-Za-z.]+\.other/);
for (const key of [
  "chart.literacy.definedOpen.body.other",
  "chart.literacy.channelsHanging.body.other",
  "chart.literacy.definition.body.other",
  "chart.literacy.legend.body.other",
  "chart.literacy.typeStrategy.body.other",
  "chart.literacy.centersWatch.body.other",
  "chart.literacy.incarnationCross.body.other",
  "chart.literacy.variables.body.other",
  "chart.literacy.deepDive.body.other",
]) {
  assert.ok(coach.includes(`"${key}"`), `coach lists ${key}`);
}
assert.ok(coach.includes('t("literacy.chrome.gotIt")'), "Got it stays the viewer control");
assert.match(coach, /title: t\(step\.titleKey\)/, "step titles stay on the self keys");

const copySrc = read("src/lib/essays/deepDiveStrategyAuthorityCopy.ts");
assert.match(copySrc, /replaceAll\("\{name\}", \(\) => name\)/, "{name} uses a function replacer");
assert.match(copySrc, /resolveHdCopy/);

const helpers = {
  strategy: deepDiveStrategyCopy,
  authority: deepDiveAuthorityCopy,
};
const bundles = {
  strategy: (locale) => resolveHdCopy(locale).STRATEGY_COPY,
  authority: (locale) => resolveHdCopy(locale).AUTHORITY_COPY,
};
const others = { strategy: strategyOther, authority: authorityOther };
const dutch = /\b(je|jij|jouw|jou)\b/i;
const englishLead = /(?:^|\n\n)(You |Your )/;
const englishYou = /\b(you|your)\b/i;

for (const kind of ["strategy", "authority"]) {
  const selfEn = bundles[kind]("en");
  const selfNl = bundles[kind]("nl");
  assert.deepEqual(Object.keys(others[kind].en).sort(), Object.keys(selfEn).sort(), `${kind} EN keys`);
  assert.deepEqual(Object.keys(others[kind].nl).sort(), Object.keys(selfNl).sort(), `${kind} NL keys`);
  for (const locale of ["en", "nl"]) {
    for (const key of Object.keys(selfEn)) {
      const self = helpers[kind](key, locale);
      assert.deepEqual(self, bundles[kind](locale)[key], `${locale} ${kind} ${key} self`);
      assert.equal(helpers[kind](key, locale, ""), self, "empty name stays self");
      for (const name of ["Jules", "Ren", "Kenji", "Juno $&"]) {
        const other = helpers[kind](key, locale, name);
        assert.ok(other, `${locale} ${kind} ${key} other`);
        assert.ok(other.summary.includes(name) && other.learnMore.includes(name), `${name} is in ${key}`);
        assert.equal((other.summary + other.learnMore).includes("{name}"), false);
        assert.doesNotMatch(other.summary + "\n\n" + other.learnMore, englishLead);
        if (locale === "en") assert.doesNotMatch(other.summary + " " + other.learnMore, englishYou);
        if (locale === "nl") assert.doesNotMatch(other.summary + " " + other.learnMore, dutch);
      }
      const raw = others[kind][locale][key];
      if (locale === "en") assert.doesNotMatch(raw.summary + "\n\n" + raw.learnMore, englishYou);
      if (locale === "nl") assert.doesNotMatch(raw.summary + "\n\n" + raw.learnMore, dutch);
    }
  }
  assert.deepEqual(helpers[kind](Object.keys(selfEn)[0], "de"), helpers[kind](Object.keys(selfEn)[0], "en"));
  assert.equal(
    helpers[kind](Object.keys(selfEn)[0], "fr", "Jules").learnMore,
    helpers[kind](Object.keys(selfEn)[0], "en", "Jules").learnMore,
  );
}

for (const locale of ["en", "nl"]) {
  for (const [kind, map] of Object.entries(DATA.OPENINGS[locale])) {
    for (const [key, opening] of Object.entries(map)) {
      for (const name of ["Jules", "Ren", "Kenji"]) {
        const filled = opening.replaceAll("{name}", () => name);
        const essay = helpers[kind](key, locale, name);
        assert.ok(essay.learnMore.startsWith(filled), `${locale} ${kind} ${key} ${name} opening`);
      }
    }
  }
}

const dd = read("src/components/ChartDeepDive.tsx");
assert.match(dd, /deepDiveStrategyCopy\(strategy, locale, personName\)/);
assert.match(dd, /deepDiveAuthorityCopy\(authority, locale, personName\)/);
assert.match(dd, /deepDiveTypeSections\(hdType, locale, personName\)/);
assert.match(dd, /data-testid="deep-dive-other-person-note"/);
assert.match(dd, /t\("chart\.deepDive\.otherPersonNote", \{ name: personName \}\)/);
assert.doesNotMatch(dd, /STRATEGY_COPY\[strategy\]/);
assert.doesNotMatch(dd, /AUTHORITY_COPY\[authority\]/);

assert.equal(
  sha(read("src/lib/hdCopy.ts")),
  "abab6b572167e8303441063004455cb4ed62c217b320f7c165627f66507af3aa",
  "hdCopy re-pinned: MG Strategy gut-check line, no Generator comparison",
);
assert.equal(
  sha(read("src/lib/essays/hdCopy.nl.ts")),
  "5e7ce45c57ce0768cf7ba8a600a4b3c6135618fd49af36386947e5d52e8dd9d8",
  "self NL hdCopy re-pinned: MG Strategy gut-check line, no Generator comparison",
);
assert.ok(
  resolveHdCopy("en").STRATEGY_COPY["To Respond (then inform)"].learnMore.includes(
    "That gut check still has to come first",
  ),
  "Maya own-chart MG gut-check line remains without a Generator comparison",
);

const LABEL_OTHER = {
  en: {
    "chart.people.howYouDecide.other": "How {name} decides",
    "chart.v9.yourGates.other": "Kenji\u2019s gates",
    "chart.v9.hangingHint.other": "{name} holds one end; the sky or another person completes it.",
    "chart.v9.joiningHint.other": "Would join {name}\u2019s split",
    "chart.people.pageLead.other":
      "Calculate a chart, see the bodygraph, and save up to {max} people (you + others). Plain language: how {name}\u2019s battery and decisions work.",
    "chart.deepDive.activeChannels.other": "Always on in {name}\u2019s chart · {n} defined. Tap each to expand.",
    "chart.deepDive.hangingHelp.other":
      "{name} holds one end of a channel. That is not a full channel in {name}\u2019s chart. The sky or another person can complete it for a while. If the sky is completing one now, Today and Sky deep dive will say so, including how long it has been on.",
    "chart.deepDive.definedOpenHelp.other":
      "These are the centers that stay consistent in this chart: what they reliably power in {name}\u2019s energy, thinking, or behavior. Tap a center to read more.",
    "chart.deepDive.noDefinedCenters.other":
      "This chart has no centers that stay consistent on their own. Energy and mood shift with the people and places around {name}, so this breakdown stays empty on purpose.",
    "chart.deepDive.definitionBlurb.other": "How {name}\u2019s defined centers connect into one or more circuits.",
    "chart.deepDive.strategyBlurb.other": "How {name} correctly engages opportunities so resistance drops.",
    "chart.deepDive.authorityBlurb.other": "{name}\u2019s body\u2019s decision-making process: this comes before mental urgency.",
    "chart.deepDive.footer.other": "Human Design here is for understanding {name}, not medical advice.",
    "chart.timeUnknownDisclosure.other": "We\u2019ll use noon in {name}\u2019s birth city. How {name} decides may be a little less precise.",
    "chart.timeUnknownCaveat.other": "Birth time is unknown, so how {name} decides may be a little less precise.",
  },
  nl: {
    "chart.people.howYouDecide.other": "Hoe {name} besluit",
    "chart.v9.yourGates.other": "Gates van {name}",
    "chart.v9.hangingHint.other": "{name} houdt één uiteinde vast; de hemel of een ander persoon maakt het af.",
    "chart.v9.joiningHint.other": "Zou de splitsing van {name} verbinden",
    "chart.people.pageLead.other":
      "Bereken een chart, bekijk de bodygraph, en sla tot {max} mensen op (jij + anderen). Heldere taal: hoe de batterij en beslissingen van {name} werken.",
    "chart.deepDive.activeChannels.other": "Altijd aan in de chart van {name} · {n} gedefinieerd. Tik er een open.",
    "chart.deepDive.hangingHelp.other":
      "{name} houdt één uiteinde van een kanaal vast. Dat is geen vol kanaal in de chart van {name}. De hemel of een ander persoon kan het een tijdje compleet maken. Als de hemel er nu een compleet maakt, zeggen Today en Sky deep dive dat, inclusief hoe lang het al aanstaat.",
    "chart.deepDive.definedOpenHelp.other":
      "Dit zijn de centra die in deze chart consistent aanwezig zijn: wat ze betrouwbaar voeden in de energie, het denken of het gedrag van {name}. Tik op een centrum om meer te lezen.",
    "chart.deepDive.noDefinedCenters.other":
      "Deze chart heeft geen centra die uit zichzelf consistent blijven. Energie en stemming schuiven mee met de mensen en plekken om {name} heen, daarom blijft dit overzicht expres leeg.",
    "chart.deepDive.definitionBlurb.other": "Hoe de gedefinieerde centra van {name} verbinden tot een of meer circuits.",
    "chart.deepDive.strategyBlurb.other": "Hoe {name} kansen op de juiste manier aangaat, zodat weerstand afneemt.",
    "chart.deepDive.authorityBlurb.other": "Het besluitvormingsproces van het lichaam van {name}: dit gaat vóór mentale haast.",
    "chart.deepDive.footer.other": "Human Design is hier bedoeld om {name} beter te begrijpen, niet als medisch advies.",
    "chart.timeUnknownDisclosure.other": "We gebruiken 12:00 in de geboortestad van {name}. Hoe {name} besluit kan iets minder precies zijn.",
    "chart.timeUnknownCaveat.other": "De geboortetijd is onbekend, dus hoe {name} besluit kan iets minder precies zijn.",
  },
};
const SELF_STILL = {
  en: {
    "chart.people.howYouDecide": "How you decide",
    "chart.people.pageLead":
      "Calculate a chart, see the bodygraph, and save up to {max} people (you + others). Plain language: how your battery and decisions work.",
    "chart.v9.yourGates": "Your gates",
    "chart.v9.hangingHint": "You hold one end; the sky or another person completes it.",
    "chart.v9.joiningHint": "Would join your split",
    "chart.deepDive.activeChannels": "Always on in your chart · {n} defined. Tap each to expand.",
    "chart.deepDive.definedOpenHelp":
      "These are the centers that stay consistent in this chart: what they reliably power in your energy, thinking, or behavior. Tap a center to read more.",
    "chart.deepDive.noDefinedCenters":
      "This chart has no centers that stay consistent on their own. Energy and mood shift with the people and places around you, so this breakdown stays empty on purpose.",
    "chart.deepDive.footer": "Human Design here is for self-understanding, not medical advice.",
    "chart.timeUnknownDisclosure": "We\u2019ll use noon in your birth city. How you decide may be a little less precise.",
    "chart.timeUnknownCaveat": "Birth time is unknown, so how you decide may be a little less precise.",
  },
  nl: {
    "chart.people.howYouDecide": "Hoe je besluit",
    "chart.people.pageLead":
      "Bereken een chart, bekijk de bodygraph, en sla tot {max} mensen op (jij + anderen). Heldere taal: hoe je batterij en beslissingen werken.",
    "chart.v9.yourGates": "Je gates",
    "chart.v9.hangingHint": "Je houdt één uiteinde vast; de hemel of een ander persoon maakt het af.",
    "chart.v9.joiningHint": "Zou je splitsing verbinden",
    "chart.deepDive.footer": "Human Design is hier bedoeld om jezelf beter te begrijpen, niet als medisch advies.",
  },
};
for (const locale of ["en", "nl"]) {
  for (const [key, expected] of Object.entries(LABEL_OTHER[locale])) {
    const filled = expected.includes("Kenji") ? expected : expected.replaceAll("{name}", () => "Kenji");
    const raw = catalogs[locale][key];
    assert.equal(raw.replaceAll("{name}", () => "Kenji"), filled, `${locale} ${key}`);
    if (!expected.includes("Kenji")) assert.ok(raw.includes("{name}"), `${key} has a name slot`);
  }
  for (const [key, expected] of Object.entries(SELF_STILL[locale])) {
    assert.equal(catalogs[locale][key], expected, `${locale} self ${key} unchanged`);
  }
}
assert.match(catalogs.en["chart.people.pageLead.other"], /\(you \+ others\)/);
assert.match(catalogs.nl["chart.people.pageLead.other"], /\(jij \+ anderen\)/);
assert.match(catalogs.en["chart.literacy.legend.body.other"], /You don\u2019t need to memorize jargon/);
assert.match(catalogs.nl["chart.literacy.legend.body.other"], /Je hoeft geen jargon te stampen/);
assert.equal(catalogs.en["chart.deepDive.otherPersonNote"], DATA.SELF.en["chart.deepDive.otherPersonNote"]);

assert.match(page, /chart\.people\.pageLead\.other/);
assert.match(page, /chart\.people\.howYouDecide\.other/);
assert.match(page, /chart\.timeUnknownDisclosure\.other/);
assert.match(page, /chart\.timeUnknownCaveat\.other/);
assert.match(page, /t\("chart\.people\.pageLead", \{ max: MAX_PEOPLE \}\)/);
assert.match(page, /t\("chart\.people\.howYouDecide"\)/);

const bodygraph = read("src/components/ChartBodygraph.tsx");
assert.match(bodygraph, /chart\.v9\.yourGates\.other/);
assert.match(bodygraph, /chart\.v9\.hangingHint\.other/);
assert.match(bodygraph, /chart\.v9\.joiningHint\.other/);
assert.match(bodygraph, /t\("chart\.v9\.yourGates"\)/);
assert.match(bodygraph, /centerInspectorCopy\(centerKey, locale, personName\)/);
assert.match(bodygraph, /CENTER_COPY/);
assert.doesNotMatch(bodygraph, /DEEP_DIVE_DEFINED_CENTER_COPY/);

assert.match(dd, /deepDiveProfileLearnMore\(profile, locale, personName\)/);
assert.match(dd, /profileLearnMore\(profile\)/);
assert.match(dd, /deepDiveDefinitionCopy\(definition, locale, personName\)/);
assert.match(dd, /DEFINITION_COPY\[definition\]/);
assert.match(dd, /deepDiveDefinedCenterCopy\(expanded, locale, personName\)/);
assert.match(dd, /channelEssayForPerson\(g, name, locale, personName\)/);
assert.match(dd, /chart\.deepDive\.footer\.other/);
assert.doesNotMatch(dd, /OTHER_COPY|snapshotPersonName|\bCENTER_COPY\b/);

const profileOpen = {
  en: {
    "1/3": "{name} researches first, then learns by trying things out. A bump in the road is information, not a verdict.",
    "6/2": "{name} grows through chapters toward becoming a living example, with a natural gift that other people call out, and {name} still needs time alone.",
  },
  nl: {
    "1/3": "{name} onderzoekt eerst, en leert daarna door dingen uit te proberen. Een hobbel op de weg is informatie, geen vonnis.",
    "6/2": "{name} groeit via hoofdstukken richting een levend voorbeeld, met een natuurlijke gave die anderen aanwijzen, en {name} heeft nog steeds tijd alleen nodig.",
  },
};
for (const locale of ["en", "nl"]) {
  assert.equal(deepDiveProfileLearnMore("1/3", locale), resolveHdCopy(locale).profileLearnMore("1/3"));
  for (const name of ["Jules", "Ren", "Kenji", "Juno $&"]) {
    for (const combo of ["1/3", "6/2"]) {
      const essay = deepDiveProfileLearnMore(combo, locale, name);
      const opening = profileOpen[locale][combo].replaceAll("{name}", () => name);
      assert.ok(essay.startsWith(opening), `${locale} ${combo} ${name} opening`);
      assert.equal(essay.includes("{name}"), false);
      assert.equal(essay.includes("Juno $&") || name !== "Juno $&", true);
      if (locale === "en") assert.doesNotMatch(essay, englishYou);
      if (locale === "nl") assert.doesNotMatch(essay, dutch);
    }
    const definition = deepDiveDefinitionCopy("None (Reflector)", locale, name);
    assert.ok(definition.learnMore.startsWith(name + " has") || definition.learnMore.startsWith(name + " heeft"), name);
    assert.doesNotMatch(definition.summary + " " + definition.learnMore, locale === "nl" ? dutch : englishYou);
    const head = deepDiveDefinedCenterCopy("Head", locale, name);
    assert.ok(head.includes(name));
    assert.doesNotMatch(head, locale === "nl" ? dutch : englishYou);
    const inspector = centerInspectorCopy("Head", locale, name);
    assert.equal(inspector.open.includes(name), true);
    assert.doesNotMatch(inspector.defined + " " + inspector.open + " " + inspector.bodyHint, locale === "nl" ? dutch : englishYou);
    const sacral = centerInspectorCopy("Sacral", locale, name);
    assert.match(sacral.open, /rest and real invitations matter more|rust en echte uitnodigingen doen er meer toe/);
    const channel = channelEssayForPerson([1, 8], "Inspiration", locale, name);
    assert.ok(channel.startsWith(locale === "nl" ? "Inspiratie is de gestage creatieve stem van " + name : "Inspiration is " + name));
    assert.doesNotMatch(channel, locale === "nl" ? dutch : englishYou);
  }
  assert.equal(
    deepDiveProfileLearnMore("1/3", "de", "Jules"),
    deepDiveProfileLearnMore("1/3", "en", "Jules"),
  );
  assert.equal(deepDiveDefinedCenterCopy("Sacral", locale), resolveHdCopy(locale).DEEP_DIVE_DEFINED_CENTER_COPY.Sacral);
}

const pkg = read("package.json");
assert.equal(
  pkg.split('"assert:other-person-chart-third-person"').length - 1,
  1,
  "one assert:other-person-chart-third-person script line",
);
assert.match(
  pkg,
  /"assert:other-person-chart-third-person": "npx tsx scripts\/assert-other-person-chart-third-person\.mjs"/,
);

console.log("assert-other-person-chart-third-person: ok");
