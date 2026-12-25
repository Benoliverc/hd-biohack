/**
 * Mind style Proposal 1: one warm point first card on the own saved chart.
 * Run: npx tsx scripts/assert-mind-style-proposal-1.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildMindStyleCard, mindStyleCardHasSixLineOnce } from "../src/lib/mindStyleCard.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

const section = read("src/components/MindStyleSection.tsx");
const card = read("src/components/MindStylePointCard.tsx");
const helper = read("src/lib/mindStyleCard.ts");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const profile = read("src/app/profile/page.tsx");

assert.match(profile, /isSelfRow\(selectedSavedRow\)/, "Mind style stays on the own saved chart");
assert.match(section, /MindStylePointCard/, "active Mind style renders the point first card");
assert.doesNotMatch(section, /mind-style-row/, "the old Mind style row is gone when active");
assert.doesNotMatch(section, /function CombinedView/, "the always open combined view is gone");
assert.match(section, /mind-style-invite/, "empty and paused states stay");
assert.match(section, /mind-style-hide/, "hidden control stays on the empty state");
assert.match(section, /status === "hidden"/, "hidden Mind style still renders nothing");

assert.match(card, /bg-energy-soft/, "card uses energy-soft fill");
assert.match(card, /--fact-border/, "card uses fact-border");
assert.match(card, /border-l-energy/, "card has an energy left rail");
assert.match(card, /text-energy-ink/, "labels and links use energy-ink");
assert.doesNotMatch(card, /text-fg-muted/, "card does not use fg-muted for small text");
assert.doesNotMatch(card, /text-growth/, "card does not use green text");
assert.match(card, /aria-expanded=\{open\}/, "toggle exposes aria-expanded");
assert.match(card, /mind-style-combined-heading/, "card keeps the fit heading");
assert.doesNotMatch(card, /mind-style-combined-heading[\s\S]{0,180}type-display/, "heading does not use type-display");
assert.match(card, /text-\[16px\]/, "heading renders at 16 px");
assert.match(section, /id="mind-style"/, "Settings Chart anchor stays on the Mind style block");
assert.match(section, /export function MindStyleSheet/, "Settings can open the Mind style sheet");
assert.match(card, /min-h-11/, "toggle is at least 44 px tall");
assert.match(card, /prefers-reduced-motion/, "card respects reduced motion");
assert.match(card, /EXPAND_MS = 220/, "card uses the snapshot motion duration");
assert.match(card, /mindStyle.change/, "Change letters sits in the opened card");
assert.match(card, /mindStyle.turnOff/, "Turn off Mind style sits in the opened card");
assert.doesNotMatch(card, /chart_brief/, "repeated chart list is dropped");
assert.doesNotMatch(card, /portrait/, "portrait is dropped");

assert.match(en, /"mindStyle.cardSource": "Mind style \{letters\} · Chosen by you"/);
assert.match(en, /"mindStyle.seeEachLetter": "See each letter"/);
assert.match(en, /"mindStyle.hideLetters": "Hide the letters"/);
assert.match(en, /"mindStyle.eachLetter": "Each letter, next to your chart"/);
assert.match(
  en,
  /"mindStyle.cardNote": "Your chart describes your energy. Your Mind style is how you describe the way you think."/,
);
assert.match(nl, /"mindStyle.cardSource": "Denkstijl \{letters\} · Zelf gekozen"/);
assert.match(nl, /"mindStyle.seeEachLetter": "Bekijk elke letter"/);
assert.match(nl, /"mindStyle.hideLetters": "Verberg de letters"/);
assert.match(nl, /"mindStyle.eachLetter": "Elke letter, naast je chart"/);

const dash = /[\u2013\u2014]/;
for (const [name, src] of [
  ["card", card],
  ["helper", helper],
  ["section", section],
]) {
  assert.doesNotMatch(src, dash, `${name} has an em or en dash`);
  assert.doesNotMatch(src, /plain language/i, `${name} uses the banned phrase`);
}

function sampleView(locale) {
  const enSample = locale !== "nl";
  return {
    locale,
    letters: "ENFP",
    source: "",
    heading: enSample
      ? "How your chart and Mind style fit together"
      : "Hoe je chart en je Denkstijl samenkomen",
    chart_brief: [],
    chart_brief_label: "",
    mind_style_brief: "",
    mind_style_brief_label: "",
    portrait_label: "",
    portrait: [],
    letters_label: "",
    letters_blocks: [
      {
        letter: "E",
        name: enSample ? "With people" : "Met mensen",
        chart_parts: [],
        chart_line: enSample ? "Your chart: Split" : "Je chart: Split",
        text: enSample
          ? "You tend to recharge with people. Your 2 line needs unscheduled time alone. As a Projector, your energy comes back through rest. With Split Definition, other people can help link what feels separate in you, which can sit beside recharging with people."
          : "Je laadt meestal op met mensen. Je 2e lijn heeft ongeplande tijd voor jezelf nodig. Als Projector komt je energie terug door rust. Met Split Definition kunnen andere mensen helpen verbinden wat in jou gescheiden voelt, en dat kan naast opladen met mensen staan.",
      },
      {
        letter: "N",
        name: enSample ? "What something could become" : "Wat iets kan worden",
        chart_parts: [],
        chart_line: "Open Head",
        text: enSample
          ? "You look at what something could become. Your 6 line grows in chapters. Power, your Perspective. Your open Head can soak up other people's questions."
          : "Je kijkt naar wat iets kan worden. Je 6e lijn groeit in hoofdstukken. Power, je perspectief. Je open Head.",
      },
      {
        letter: "F",
        name: enSample ? "People and values" : "Mensen en waarden",
        chart_parts: [],
        chart_line: "",
        text: enSample
          ? "You weigh choices by people and values. With Emotional Authority, how you feel about the people involved settles over time."
          : "Je weegt keuzes af op mensen en waarden. Met Emotional Authority komt hoe je je voelt over de betrokkenen met de tijd tot rust.",
      },
      {
        letter: "P",
        name: enSample ? "Options open" : "Opties open",
        chart_parts: [],
        chart_line: "",
        text: enSample
          ? "You like to keep options open. With Emotional Authority, keeping options open gives your feelings time to settle."
          : "Je houdt graag opties open. Met Emotional Authority geeft opties openhouden je gevoel de tijd om tot rust te komen.",
      },
    ],
    reinforce_label: "",
    reinforce: [
      {
        id: "looking_ahead",
        lead: enSample ? "Looking ahead" : "Vooruitkijken",
        text: enSample
          ? "Your 6 line grows in chapters toward what it will later embody, and looking at what something could become keeps that direction in view."
          : "Je 6e lijn groeit in hoofdstukken naar wat die later belichaamt, en kijken naar wat iets kan worden houdt die richting in beeld.",
      },
      {
        id: "learning_by_trying",
        lead: enSample ? "Learning by trying" : "Leren door te proberen",
        text: enSample
          ? "Emotional Authority waits for feelings to settle."
          : "Emotional Authority wacht tot je gevoel tot rust komt.",
      },
    ],
    pull_label: "",
    pull_apart: [
      {
        id: "people_and_rest",
        lead: enSample ? "People and rest" : "Mensen en rust",
        text: enSample
          ? "You tend to recharge with people, while your 2 line needs unscheduled time alone and your Projector energy comes back through rest."
          : "Je laadt meestal op met mensen, terwijl je 2e lijn ongeplande tijd voor jezelf nodig heeft en je energie als Projector terugkomt door rust.",
      },
    ],
    preview_label: "",
    preview: "",
    note: "",
    letter_lines: [],
  };
}

const enCard = buildMindStyleCard(sampleView("en"), "en");
assert.equal(
  enCard.meetLine,
  "Where they meet: looking ahead. Your 6 line grows in chapters, and you look at what something could become. You tend to see where a person or a plan is heading before it gets there.",
);
assert.equal(
  enCard.differLine,
  "Where they differ: people and rest. You tend to recharge with people, while your 2 line and your Projector energy need quiet and rest. Time with people gives you energy, and time alone is what lets that energy come back.",
);
assert.equal(
  enCard.letters[0].text,
  "With Split Definition, other people can help link what feels separate in you. Talking something through with someone can make the separate parts feel connected.",
);
assert.equal(
  enCard.letters[1].text,
  "Power, your Perspective, gives the future you picture a practical edge. Your open Head can soak up other people's questions, so notice which future is yours.",
);
assert.equal(
  enCard.letters[2].text,
  "With Emotional Authority, how you feel about the people involved settles over time. The people who stay with you show you a lot about what you value.",
);
assert.equal(
  enCard.letters[3].text,
  "With Emotional Authority, keeping options open gives your feelings time to settle. The open option that comes to you as a real invitation is worth a closer look.",
);
assert.equal(enCard.letters.length, 4);
assert.ok(mindStyleCardHasSixLineOnce(enCard), "English sample says the 6 line chapter line once");
assert.doesNotMatch(JSON.stringify(enCard), /Learning by trying/);
assert.doesNotMatch(enCard.letters[0].text, /2 line|Projector/);

const nlCard = buildMindStyleCard(sampleView("nl"), "nl");
assert.equal(
  nlCard.meetLine,
  "Waar ze samenkomen: vooruitkijken. Je 6e lijn groeit in hoofdstukken, en je kijkt naar wat iets kan worden. Je ziet vaak waar een persoon of een plan naartoe gaat voordat het daar is.",
);
assert.equal(
  nlCard.differLine,
  "Waar ze schuren: mensen en rust. Je laadt meestal op met mensen, terwijl je 2e lijn en je energie als Projector rust en stilte nodig hebben. Tijd met mensen geeft je energie, en tijd alleen is wat die energie laat terugkomen.",
);
assert.equal(
  nlCard.letters[0].text,
  "Met Split Definition kunnen andere mensen helpen verbinden wat in jou gescheiden voelt. Iets met iemand doorspreken kan de gescheiden delen verbonden laten voelen.",
);
assert.ok(mindStyleCardHasSixLineOnce(nlCard), "Dutch sample says the 6 line chapter line once");
assert.doesNotMatch(nlCard.letters[0].text, /2e lijn|Projector/);

const fallback = buildMindStyleCard(
  {
    ...sampleView("en"),
    letters: "INTJ",
    reinforce: [
      {
        id: "none",
        lead: "",
        text: "Your chart and your Mind style describe different parts of you, and the letter blocks above show how they sit together.",
      },
    ],
    pull_apart: [
      {
        id: "none",
        lead: "",
        text: "No clear pull stands out between your chart and your Mind style. The letter blocks above show how they sit together.",
      },
    ],
    letters_blocks: [
      {
        letter: "I",
        name: "On your own",
        chart_parts: [],
        chart_line: "",
        text: "You tend to recharge on your own.",
      },
    ],
  },
  "en",
);
assert.equal(
  fallback.meetLine,
  "Your chart and your Mind style describe different parts of you, and the letter blocks above show how they sit together.",
);
assert.equal(
  fallback.differLine,
  "No clear pull stands out between your chart and your Mind style. The letter blocks above show how they sit together.",
);

const other = buildMindStyleCard(
  {
    ...sampleView("en"),
    letters: "INFJ",
    reinforce: [
      {
        id: "quiet_time",
        lead: "Quiet time",
        text: "Your 2 line needs time alone, and recharging on your own fits that.",
      },
      {
        id: "learning_by_trying",
        lead: "Learning by trying",
        text: "Emotional Authority waits for feelings to settle.",
      },
    ],
    pull_apart: [
      {
        id: "plans_and_speaking",
        lead: "Plans and speaking",
        text: "You like a clear plan, while Self-Projected Authority finds your direction when you hear yourself say it.",
      },
    ],
    letters_blocks: [
      {
        letter: "I",
        name: "On your own",
        chart_parts: [],
        chart_line: "",
        text: "You tend to recharge on your own. Your 2 line needs time alone.",
      },
    ],
  },
  "en",
);
assert.equal(
  other.meetLine,
  "Where they meet: quiet time. Your 2 line needs time alone, and recharging on your own fits that.",
);
assert.equal(
  other.differLine,
  "Where they differ: plans and speaking. You like a clear plan, while Self-Projected Authority finds your direction when you hear yourself say it.",
);
assert.doesNotMatch(JSON.stringify(other), /Learning by trying/);

console.log("assert-mind-style-proposal-1: ok");
