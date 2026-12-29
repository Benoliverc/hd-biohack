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

const msCss = read("src/components/mind-style.css");
const globals = read("src/app/globals.css");

function hexToRgb(hex) {
  const h = hex.replace("#", "").trim();
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function grabVars(src, marker) {
  const i = src.indexOf(marker);
  assert.ok(i >= 0, `missing ${marker}`);
  const block = src.slice(i, src.indexOf("}", i));
  const out = {};
  for (const m of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    out[m[1]] = m[2].toLowerCase();
  }
  return out;
}

// Mineral Indigo tokens exist in both light and dark scopes and meet WCAG AA >= 4.5:1
const lightMs = grabVars(msCss, ":root {");
const darkMs = grabVars(msCss, "html.dark,");
const lightBase = grabVars(globals, ":root {");
const darkBase = grabVars(globals, "html.dark,");
for (const [label, fg, bg] of [
  ["light hero fg on from", lightMs["ms-hero-fg"], lightMs["ms-hero-from"]],
  ["light hero fg on mid", lightMs["ms-hero-fg"], lightMs["ms-hero-mid"]],
  ["light hero fg on to", lightMs["ms-hero-fg"], lightMs["ms-hero-to"]],
  ["light hero muted on to", lightMs["ms-hero-muted"], lightMs["ms-hero-to"]],
  ["light accent on canvas", lightMs["ms-accent"], lightBase.canvas],
  ["light ink on soft", lightMs["ms-ink"], lightMs["ms-soft"]],
  ["light ink on soft-strong", lightMs["ms-ink"], lightMs["ms-soft-strong"]],
  ["light fg on soft", lightBase.fg, lightMs["ms-soft"]],
  ["light fg-secondary on soft", lightBase["fg-secondary"], lightMs["ms-soft"]],
  ["light btn fg on bg", lightMs["ms-btn-fg"], lightMs["ms-btn-bg"]],
  ["light meet ink on bg", lightMs["ms-meet-ink"], lightMs["ms-meet-bg"]],
  ["light differ ink on bg", lightMs["ms-differ-ink"], lightMs["ms-differ-bg"]],
  ["dark hero fg on from", darkMs["ms-hero-fg"], darkMs["ms-hero-from"]],
  ["dark hero fg on mid", darkMs["ms-hero-fg"], darkMs["ms-hero-mid"]],
  ["dark hero fg on to", darkMs["ms-hero-fg"], darkMs["ms-hero-to"]],
  ["dark hero muted on to", darkMs["ms-hero-muted"], darkMs["ms-hero-to"]],
  ["dark accent on canvas", darkMs["ms-accent"], darkBase.canvas],
  ["dark accent on soft", darkMs["ms-accent"], darkMs["ms-soft"]],
  ["dark ink on soft", darkMs["ms-ink"], darkMs["ms-soft"]],
  ["dark ink on soft-strong", darkMs["ms-ink"], darkMs["ms-soft-strong"]],
  ["dark fg on soft", darkBase.fg, darkMs["ms-soft"]],
  ["dark fg-secondary on soft", darkBase["fg-secondary"], darkMs["ms-soft"]],
  ["dark btn fg on bg", darkMs["ms-btn-fg"], darkMs["ms-btn-bg"]],
  ["dark meet ink on bg", darkMs["ms-meet-ink"], darkMs["ms-meet-bg"]],
  ["dark differ ink on bg", darkMs["ms-differ-ink"], darkMs["ms-differ-bg"]],
]) {
  assert.ok(fg && bg, `missing color token for ${label}`);
  assert.ok(contrast(fg, bg) >= 4.5, `${label} failed AA (${contrast(fg, bg).toFixed(2)}:1)`);
}

// Prominent 4-letter type code, inline Change button inside hero, and interactive hero tiles
assert.match(card, /className="ms-card scroll-mt-\[var\(--chart-scroll-mt\)\]"/, "card uses ms-card indigo surface");
assert.match(card, /className="ms-hero"/, "card renders the deep indigo hero");
assert.match(card, /data-testid="mind-style-type-code"/, "card displays prominent type code");
assert.match(card, /data-testid=\{`mind-style-hero-letter-\$\{ch\}`\}/, "hero renders interactive letter tiles");
const heroChangeIdx = card.indexOf('data-testid="mind-style-change"');
const drawerIdx = card.indexOf('data-testid="mind-style-letters"');
assert.ok(heroChangeIdx > 0 && drawerIdx > heroChangeIdx, "Change letters sits directly in hero above the drawer");
assert.match(card, /aria-expanded=\{open\}/, "toggle exposes aria-expanded");
assert.match(card, /mind-style-combined-heading/, "card keeps the fit heading");
assert.doesNotMatch(card, /mind-style-combined-heading[\s\S]{0,180}type-display/, "heading does not use type-display");
assert.match(section, /id="mind-style"/, "Settings Chart anchor stays on the Mind style block");
assert.match(section, /export function MindStyleSheet/, "Settings can open the Mind style sheet");
assert.match(card, /min-h-11|min-height:\s*44px/, "toggle is at least 44 px tall");
assert.match(msCss, /\.ms-hero-change-btn[\s\S]*min-height:\s*44px/, "hero Change button is at least 44 px tall");
assert.match(msCss, /\.ms-toggle-btn[\s\S]*min-height:\s*44px/, "drawer toggle is at least 44 px tall");
assert.match(card, /prefers-reduced-motion/, "card respects reduced motion");
assert.match(card, /EXPAND_MS = 220/, "card uses the snapshot motion duration");
assert.match(card, /mindStyle.change/, "Change letters is on the card");
assert.match(card, /mindStyle.turnOff/, "Turn off Mind style stays in the card footer");
assert.doesNotMatch(card, /chart_brief/, "repeated chart list is dropped");
assert.doesNotMatch(card, /portrait/, "portrait is dropped");

// Mind style files stay page-level CSS imported (no CSS import inside TSX), bar-free, >=12px, and non-green
assert.doesNotMatch(card, /\.css["']/, "MindStylePointCard must not import CSS directly");
assert.doesNotMatch(section, /\.css["']/, "MindStyleSection must not import CSS directly");
assert.doesNotMatch(card, /text-fg-muted/, "card does not use fg-muted for small text");
assert.doesNotMatch(card, /text-growth|bg-growth/, "card does not use green text or fill");
assert.doesNotMatch(section, /text-growth|bg-growth/, "MindStyleSection does not use green text or fill");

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
const sub12Re = /font-size:\s*1[01](?:\.\d+)?px\b|\btext-\[1[01]px\]/;
for (const [name, src] of [
  ["card", card],
  ["helper", helper],
  ["section", section],
  ["mind-style.css", msCss],
]) {
  assert.doesNotMatch(src, dash, `${name} has an em or en dash`);
  assert.doesNotMatch(src, /plain language/i, `${name} uses the banned phrase`);
  assert.doesNotMatch(src, /border-left|border-l-[234]/i, `${name} contains a left rail bar`);
  assert.doesNotMatch(src, sub12Re, `${name} contains sub-12px font`);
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
  "Met Gespleten definitie kunnen andere mensen helpen verbinden wat in jou gescheiden voelt. Iets met iemand doorspreken kan de gescheiden delen verbonden laten voelen.",
);
assert.match(nlCard.letters[1].text, /Kracht.*open Hoofd/);
assert.match(nlCard.letters[2].text, /Emotionele autoriteit/);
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
