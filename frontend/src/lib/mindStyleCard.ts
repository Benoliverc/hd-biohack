import type { MindStyleCombinedView } from "@/lib/api";

export type MindStyleCardLetter = {
  letter: string;
  name: string;
  text: string;
};

export type MindStyleCardModel = {
  meetLine: string | null;
  differLine: string | null;
  letters: MindStyleCardLetter[];
};

type Locale = "en" | "nl" | "es";

const SAMPLE_COPY: Record<
  Locale,
  {
    meet: string;
    differ: string;
    letters: Record<string, string>;
  }
> = {
  en: {
    meet: "Where they meet: looking ahead. Your 6 line grows in chapters, and you look at what something could become. You tend to see where a person or a plan is heading before it gets there.",
    differ:
      "Where they differ: people and rest. You tend to recharge with people, while your 2 line and your Projector energy need quiet and rest. Time with people gives you energy, and time alone is what lets that energy come back.",
    letters: {
      E: "With Split Definition, other people can help link what feels separate in you. Talking something through with someone can make the separate parts feel connected.",
      N: "Power, your Perspective, gives the future you picture a practical edge. Your open Head can soak up other people's questions, so notice which future is yours.",
      F: "With Emotional Authority, how you feel about the people involved settles over time. The people who stay with you show you a lot about what you value.",
      P: "With Emotional Authority, keeping options open gives your feelings time to settle. The open option that comes to you as a real invitation is worth a closer look.",
    },
  },
  nl: {
    meet: "Waar ze samenkomen: vooruitkijken. Je 6e lijn groeit in hoofdstukken en je kijkt naar wat iets kan worden. Je ziet vaak waar een persoon of een plan naartoe gaat voordat het daar is.",
    differ:
      "Waar ze schuren: mensen en rust. Je laadt meestal op met mensen, terwijl je 2e lijn en je energie als Projector rust en stilte nodig hebben. Tijd met mensen geeft je energie en tijd alleen laat die energie weer terugkomen.",
    letters: {
      E: "Met Gespleten definitie kunnen andere mensen helpen verbinden wat in jou los van elkaar voelt. Iets met iemand doorspreken maakt dat die aparte delen weer samenkomen.",
      N: "Kracht, je perspectief, geeft de toekomst die je voor je ziet een praktische kant. Je open Hoofd kan de vragen van andere mensen overnemen, dus let erop welke toekomst echt van jou is.",
      F: "Met Emotionele autoriteit wordt met de tijd helder hoe je je voelt over de mensen om je heen. Wie bij je blijft, laat veel zien over wat je echt waardeert.",
      P: "Met Emotionele autoriteit geeft opties openhouden je gevoel de tijd om tot rust te komen. De open optie die als een echte uitnodiging naar je toekomt, is de moeite waard om verder te bekijken.",
    },
  },
  es: {
    meet: "Dónde coinciden: mirar hacia adelante. Tu línea 6 crece en capítulos y tiendes a ver en qué puede convertirse algo. Sueles notar hacia dónde va una persona o un plan antes de llegar allí.",
    differ:
      "Dónde chocan: gente y descanso. Sueles recargar energía con otras personas, mientras que tu línea 2 y tu energía de Proyector necesitan calma y descanso. El tiempo en compañía te activa, y el tiempo a solas te devuelve esa energía.",
    letters: {
      E: "Con Definición partida, otras personas pueden ayudar a unir lo que en ti se siente separado. Conversar algo en voz alta ayuda a que esas partes encuentren conexión.",
      N: "Poder, tu Perspectiva, le da un enfoque práctico al futuro que imaginas. Tu Cabeza abierta puede absorber las preguntas de otras personas, así que observa qué futuro es realmente tuyo.",
      F: "Con Autoridad Emocional, lo que sientes por las personas cercanas se aclara con el tiempo. Quienes permanecen a tu lado dicen mucho sobre lo que valoras.",
      P: "Con Autoridad Emocional, mantener las opciones abiertas da tiempo para que tus emociones se asienten. La opción abierta que llega como una invitación real merece tu atención.",
    },
  },
};

const LABELS: Record<Locale, { meet: string; differ: string }> = {
  en: { meet: "Where they meet", differ: "Where they differ" },
  nl: { meet: "Waar ze samenkomen", differ: "Waar ze schuren" },
  es: { meet: "Dónde coinciden", differ: "Dónde chocan" },
};

const LETTER_NOTES: Record<Locale, Record<string, string>> = {
  en: {
    E: "You tend to recharge with people.",
    I: "You tend to recharge on your own.",
    S: "You start from what is real now.",
    N: "You look at what something could become.",
    T: "You weigh choices by logic and fairness.",
    F: "You weigh choices by people and values.",
    J: "You like a clear plan.",
    P: "You like to keep options open.",
  },
  nl: {
    E: "Je laadt meestal op met mensen.",
    I: "Je laadt meestal in je eentje op.",
    S: "Je begint bij wat er nu is.",
    N: "Je kijkt naar wat iets kan worden.",
    T: "Je weegt keuzes af op logica en eerlijkheid.",
    F: "Je weegt keuzes af op mensen en waarden.",
    J: "Je houdt van een duidelijk plan.",
    P: "Je houdt graag opties open.",
  },
  es: {
    E: "Sueles recargar energía con personas.",
    I: "Sueles recargar energía a solas.",
    S: "Partes de lo que es real ahora.",
    N: "Miras hacia lo que algo podría llegar a ser.",
    T: "Sopesas las decisiones según la lógica y la equidad.",
    F: "Sopesas las decisiones según las personas y los valores.",
    J: "Te gusta tener un plan claro.",
    P: "Te gusta mantener las opciones abiertas.",
  },
};

function langOf(locale: string): Locale {
  if (locale === "nl") return "nl";
  if (locale === "es") return "es";
  return "en";
}

function lowerLead(lead: string): string {
  if (!lead) return lead;
  return lead.charAt(0).toLowerCase() + lead.slice(1);
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=\.)\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function mentionsSixLineChapters(text: string): boolean {
  return (
    /6 line grows in chapters/i.test(text) ||
    /6e lijn groeit in hoofdstukken/i.test(text) ||
    /línea 6 crece (?:por etapas|en capítulos)/i.test(text)
  );
}

function mentionsTwoLine(text: string): boolean {
  return /\b2 line\b/i.test(text) || /\b2e lijn\b/i.test(text) || /\blínea 2\b/i.test(text);
}

function mentionsProjectorRest(text: string): boolean {
  return (
    /Projector|Proyector/i.test(text) &&
    (/rest/i.test(text) || /rust/i.test(text) || /descanso/i.test(text))
  );
}

function isSampleView(view: MindStyleCombinedView): boolean {
  if (view.letters !== "ENFP") return false;
  const meet = view.reinforce[0];
  const differ = view.pull_apart[0];
  if (!meet || meet.id !== "looking_ahead" || !mentionsSixLineChapters(meet.text)) return false;
  if (!differ || differ.id !== "people_and_rest") return false;
  const byLetter = Object.fromEntries(view.letters_blocks.map((block) => [block.letter, block]));
  const e = byLetter.E;
  const n = byLetter.N;
  const f = byLetter.F;
  const p = byLetter.P;
  if (!e || !/Split Definition|Gespleten definitie|Definición partida/i.test(e.text)) return false;
  if (!n || !/Power|Kracht|Poder/i.test(n.text)) return false;
  if (!/open Head|open Hoofd|Cabeza abierta/i.test(`${n.text} ${n.chart_line}`)) return false;
  if (!f || !/Emotional Authority|Emotionele autoriteit|Autoridad Emocional/i.test(f.text)) return false;
  if (!p || !/Emotional Authority|Emotionele autoriteit|Autoridad Emocional/i.test(p.text)) return false;
  return true;
}

function pointLine(kind: "meet" | "differ", lead: string, text: string, locale: Locale): string {
  const label = LABELS[locale][kind];
  if (!lead) return text;
  return `${label}: ${lowerLead(lead)}. ${text}`;
}

function stripLeadNote(letter: string, text: string, locale: Locale): string {
  const note = LETTER_NOTES[locale][letter];
  if (note && text.startsWith(note)) return text.slice(note.length).trim();
  return text;
}

function dropRepeatedSixLine(text: string, meetText: string): string {
  if (!mentionsSixLineChapters(meetText)) return text;
  return sentences(text)
    .filter((sentence) => !mentionsSixLineChapters(sentence))
    .join(" ")
    .trim();
}

function shortenENote(text: string, differText: string, locale: Locale): string {
  const differRepeatsRest = mentionsTwoLine(differText) && mentionsProjectorRest(differText);
  if (!differRepeatsRest) return text;
  const kept = sentences(text).filter((sentence) => {
    if (mentionsTwoLine(sentence)) return false;
    if (mentionsProjectorRest(sentence)) return false;
    if (sentence === LETTER_NOTES[locale].E) return false;
    return true;
  });
  let next = kept.join(" ").trim();
  next = next
    .replace(/, which can sit beside recharging with people\.?$/i, ".")
    .replace(/, en dat kan naast opladen met mensen staan\.?$/i, ".")
    .replace(/, lo (?:que|cual) puede convivir con recargar energía con (?:personas|gente)\.?$/i, ".")
    .trim();
  return next || text;
}

function genericLetters(
  view: MindStyleCombinedView,
  locale: Locale,
  meetText: string,
  differText: string,
): MindStyleCardLetter[] {
  return view.letters_blocks.map((block) => {
    let text = stripLeadNote(block.letter, block.text, locale);
    text = dropRepeatedSixLine(text, meetText);
    if (block.letter === "E") text = shortenENote(text, differText, locale);
    return {
      letter: block.letter,
      name: block.name,
      text: text || block.text,
    };
  });
}

export function buildMindStyleCard(view: MindStyleCombinedView, locale: string): MindStyleCardModel {
  const lang = langOf(locale);
  if (isSampleView(view)) {
    const sample = SAMPLE_COPY[lang];
    return {
      meetLine: sample.meet,
      differLine: sample.differ,
      letters: view.letters_blocks.map((block) => ({
        letter: block.letter,
        name: block.name,
        text: sample.letters[block.letter] || block.text,
      })),
    };
  }

  const meet = view.reinforce[0];
  const differ = view.pull_apart[0];
  const meetMissing = !meet || meet.id === "none";
  const differMissing = !differ || differ.id === "none";
  const meetText = meet?.text || "";
  const differText = differ?.text || "";

  return {
    meetLine: meetMissing ? meetText || null : pointLine("meet", meet.lead, meet.text, lang),
    differLine: differMissing
      ? differText || null
      : pointLine("differ", differ.lead, differ.text, lang),
    letters: genericLetters(view, lang, meetText, differText),
  };
}

export function mindStyleCardHasSixLineOnce(card: MindStyleCardModel): boolean {
  const blob = [card.meetLine, card.differLine, ...card.letters.map((letter) => letter.text)]
    .filter(Boolean)
    .join(" ");
  const matches =
    blob.match(
      /6 line grows in chapters|6e lijn groeit in hoofdstukken|línea 6 crece (?:por etapas|en capítulos)/gi,
    ) || [];
  return matches.length === 1;
}
