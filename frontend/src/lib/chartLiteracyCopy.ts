/**
 * Short EN/NL literacy for Incarnation Cross and the three Variables.
 * Deep dive Incarnation Cross paragraphs are composed from the shared 64-gate table.
 * Feature names and value names stay English. Dutch uses je/jij.
 */
import type { DisplayLocale } from "@/lib/hdCore";
import type { CrossAngle } from "@/lib/incarnationCross";
import type { DigestionName, MotivationName, PerspectiveName } from "@/lib/chartVariables";
import { crossGateMeaning } from "@/lib/incarnationCrossGateMeanings";

type Voice = { en: string; nl: string; es: string };

const CROSS_YOU: Record<CrossAngle, Voice> = {
  "Right Angle": {
    en: "An Incarnation Cross is the life theme of your Personality Sun, Personality Earth, Design Sun, and Design Earth. A Right Angle cross is personal: this theme is mostly about your own path.",
    nl: "Een Incarnation Cross is het levensthema van je Personality Sun, Personality Earth, Design Sun en Design Earth. Een Right Angle cross is persoonlijk: dit thema gaat vooral over je eigen pad.",
    es: "Una Cruz de Encarnación es el tema de vida de tu Sol de Personalidad, tu Tierra de Personalidad, tu Sol de Diseño y tu Tierra de Diseño. Una cruz de Ángulo Derecho es personal: este tema trata principalmente sobre tu propio camino.",
  },
  Juxtaposition: {
    en: "An Incarnation Cross is the life theme of your Personality Sun, Personality Earth, Design Sun, and Design Earth. A Juxtaposition cross is a fixed bridge: one steady theme, held the same way.",
    nl: "Een Incarnation Cross is het levensthema van je Personality Sun, Personality Earth, Design Sun en Design Earth. Een Juxtaposition cross is een vaste brug: een stabiel thema, op dezelfde manier vastgehouden.",
    es: "Una Cruz de Encarnación es el tema de vida de tu Sol de Personalidad, tu Tierra de Personalidad, tu Sol de Diseño y tu Tierra de Diseño. Una cruz de Yuxtaposición es un puente fijo: un tema constante, sostenido siempre de la misma manera.",
  },
  "Left Angle": {
    en: "An Incarnation Cross is the life theme of your Personality Sun, Personality Earth, Design Sun, and Design Earth. A Left Angle cross is transpersonal: this theme works itself out through other people.",
    nl: "Een Incarnation Cross is het levensthema van je Personality Sun, Personality Earth, Design Sun en Design Earth. Een Left Angle cross is transpersoonlijk: dit thema werkt zich uit via andere mensen.",
    es: "Una Cruz de Encarnación es el tema de vida de tu Sol de Personalidad, tu Tierra de Personalidad, tu Sol de Diseño y tu Tierra de Diseño. Una cruz de Ángulo Izquierdo es transpersonal: este tema se despliega a través de otras personas.",
  },
};

const CROSS_OTHER: Record<CrossAngle, Voice> = {
  "Right Angle": {
    en: "An Incarnation Cross is the life theme of the Personality Sun, Personality Earth, Design Sun, and Design Earth of {name}. A Right Angle cross is personal: this theme is mostly about the own path of {name}.",
    nl: "Een Incarnation Cross is het levensthema van de Personality Sun, Personality Earth, Design Sun en Design Earth van {name}. Een Right Angle cross is persoonlijk: dit thema gaat vooral over het eigen pad van {name}.",
    es: "Una Cruz de Encarnación es el tema de vida del Sol de Personalidad, la Tierra de Personalidad, el Sol de Diseño y la Tierra de Diseño de {name}. Una cruz de Ángulo Derecho es personal: este tema trata principalmente sobre el propio camino de {name}.",
  },
  Juxtaposition: {
    en: "An Incarnation Cross is the life theme of the Personality Sun, Personality Earth, Design Sun, and Design Earth of {name}. A Juxtaposition cross is a fixed bridge: one steady theme, held the same way for {name}.",
    nl: "Een Incarnation Cross is het levensthema van de Personality Sun, Personality Earth, Design Sun en Design Earth van {name}. Een Juxtaposition cross is een vaste brug: een stabiel thema, op dezelfde manier vastgehouden voor {name}.",
    es: "Una Cruz de Encarnación es el tema de vida del Sol de Personalidad, la Tierra de Personalidad, el Sol de Diseño y la Tierra de Diseño de {name}. Una cruz de Yuxtaposición es un puente fijo: un tema constante, sostenido de la misma manera para {name}.",
  },
  "Left Angle": {
    en: "An Incarnation Cross is the life theme of the Personality Sun, Personality Earth, Design Sun, and Design Earth of {name}. A Left Angle cross is transpersonal: this theme works itself out through other people around {name}.",
    nl: "Een Incarnation Cross is het levensthema van de Personality Sun, Personality Earth, Design Sun en Design Earth van {name}. Een Left Angle cross is transpersoonlijk: dit thema werkt zich uit via andere mensen rond {name}.",
    es: "Una Cruz de Encarnación es el tema de vida del Sol de Personalidad, la Tierra de Personalidad, el Sol de Diseño y la Tierra de Diseño de {name}. Una cruz de Ángulo Izquierdo es transpersonal: este tema se despliega a través de otras personas en torno a {name}.",
  },
};

export function incarnationCrossLiteracy(angle: CrossAngle, locale: DisplayLocale, personName?: string): string {
  const voice = personName ? CROSS_OTHER[angle] : CROSS_YOU[angle];
  const text = voice[locale];
  return personName ? text.replaceAll("{name}", personName) : text;
}

export type IncarnationCrossCornerGates = {
  personalitySun: number;
  personalityEarth: number;
  designSun: number;
  designEarth: number;
};

const DEEP_INTRO_YOU: Voice = {
  en: "This is your Incarnation Cross, the {crossName}. It is the through-line of your life, written in four gates: Gate {ps} ({psName}), Gate {pe} ({peName}), Gate {ds} ({dsName}), and Gate {de} ({deName}).",
  nl: "Dit is je Incarnation Cross: {crossName}. Het is de rode draad van je leven, geschreven in vier poorten: Poort {ps} ({psName}), Poort {pe} ({peName}), Poort {ds} ({dsName}) en Poort {de} ({deName}).",
  es: "Esta es tu Cruz de Encarnación: {crossName}. Es el hilo conductor de tu vida, escrito en cuatro puertas: Puerta {ps} ({psName}), Puerta {pe} ({peName}), Puerta {ds} ({dsName}) y Puerta {de} ({deName}).",
};

const DEEP_INTRO_OTHER: Voice = {
  en: "This is {name}'s Incarnation Cross, the {crossName}. It is the through-line of {name}'s life, written in four gates: Gate {ps} ({psName}), Gate {pe} ({peName}), Gate {ds} ({dsName}), and Gate {de} ({deName}).",
  nl: "Dit is het Incarnation Cross van {name}: {crossName}. Het is de rode draad van het leven van {name}, geschreven in vier poorten: Poort {ps} ({psName}), Poort {pe} ({peName}), Poort {ds} ({dsName}) en Poort {de} ({deName}).",
  es: "Esta es la Cruz de Encarnación de {name}: {crossName}. Es el hilo conductor de la vida de {name}, escrito en cuatro puertas: Puerta {ps} ({psName}), Puerta {pe} ({peName}), Puerta {ds} ({dsName}) y Puerta {de} ({deName}).",
};

const DEEP_CORNER_YOU: Record<"ps" | "pe" | "ds" | "de", Voice> = {
  ps: {
    en: "Personality Sun, Gate {ps}, is the part of that story you can usually name and talk about. {psMeaning}",
    nl: "Personality Sun, Poort {ps}, is het deel van dat verhaal dat je meestal kunt benoemen en bespreken. {psMeaning}",
    es: "El Sol de Personalidad, Puerta {ps}, es la parte de esa historia que normalmente puedes nombrar y contar. {psMeaning}",
  },
  pe: {
    en: "Personality Earth, Gate {pe}, is what keeps you steady when that story gets loud. {peMeaning}",
    nl: "Personality Earth, Poort {pe}, is wat je stabiel houdt wanneer dat verhaal intens wordt. {peMeaning}",
    es: "La Tierra de Personalidad, Puerta {pe}, es lo que te mantiene firme cuando esa historia se vuelve intensa. {peMeaning}",
  },
  ds: {
    en: "Design Sun, Gate {ds}, is the same story in your body, often before you have words for it. {dsMeaning}",
    nl: "Design Sun, Poort {ds}, is hetzelfde verhaal in je lichaam, vaak voordat je er woorden voor hebt. {dsMeaning}",
    es: "El Sol de Diseño, Puerta {ds}, es la misma historia en tu cuerpo, a menudo antes de que encuentres palabras para ella. {dsMeaning}",
  },
  de: {
    en: "Design Earth, Gate {de}, is the quiet support underneath. {deMeaning}",
    nl: "Design Earth, Poort {de}, is de stille steun eronder. {deMeaning}",
    es: "La Tierra de Diseño, Puerta {de}, es el sostén silencioso que hay debajo. {deMeaning}",
  },
};

const DEEP_CORNER_OTHER: Record<"ps" | "pe" | "ds" | "de", Voice> = {
  ps: {
    en: "Personality Sun, Gate {ps}, is the part of that story {name} can usually name and talk about. {psMeaning}",
    nl: "Personality Sun, Poort {ps}, is het deel van dat verhaal dat {name} meestal kan benoemen en bespreken. {psMeaning}",
    es: "El Sol de Personalidad, Puerta {ps}, es la parte de esa historia que {name} normalmente puede nombrar y contar. {psMeaning}",
  },
  pe: {
    en: "Personality Earth, Gate {pe}, is what keeps {name} steady when that story gets loud. {peMeaning}",
    nl: "Personality Earth, Poort {pe}, is wat {name} stabiel houdt wanneer dat verhaal intens wordt. {peMeaning}",
    es: "La Tierra de Personalidad, Puerta {pe}, es lo que mantiene firme a {name} cuando esa historia se vuelve intensa. {peMeaning}",
  },
  ds: {
    en: "Design Sun, Gate {ds}, is the same story in {name}'s body, often before {name} has words for it. {dsMeaning}",
    nl: "Design Sun, Poort {ds}, is hetzelfde verhaal in het lichaam van {name}, vaak voordat {name} er woorden voor heeft. {dsMeaning}",
    es: "El Sol de Diseño, Puerta {ds}, es la misma historia en el cuerpo de {name}, a menudo antes de que {name} encuentre palabras para ella. {dsMeaning}",
  },
  de: {
    en: "Design Earth, Gate {de}, is the quiet support underneath for {name}. {deMeaning}",
    nl: "Design Earth, Poort {de}, is de stille steun eronder voor {name}. {deMeaning}",
    es: "La Tierra de Diseño, Puerta {de}, es el sostén silencioso que hay debajo para {name}. {deMeaning}",
  },
};

const DEEP_ANGLE_YOU: Record<CrossAngle, Voice> = {
  "Right Angle": {
    en: "Because this is a Right Angle Cross, the theme plays out mostly on your own path. Other people matter, but they are not the main way it unfolds.",
    nl: "Omdat dit een Right Angle Cross is, speelt het thema zich vooral af op je eigen pad. Andere mensen doen ertoe, maar zij zijn niet de hoofdweg waarop het zich ontvouwt.",
    es: "Como esta es una cruz de Ángulo Derecho, el tema se despliega principalmente en tu propio camino. Otras personas importan, pero no son la vía principal por la que se desarrolla.",
  },
  Juxtaposition: {
    en: "Because this is a Juxtaposition Cross, the theme stays steady. You tend to hold it in the same way, and that consistency is part of the point.",
    nl: "Omdat dit een Juxtaposition Cross is, blijft het thema stabiel. Je houdt het meestal op dezelfde manier vast en die vastheid hoort erbij.",
    es: "Como esta es una cruz de Yuxtaposición, el tema se mantiene constante. Sueles sostenerlo de la misma manera, y esa constancia forma parte de su sentido.",
  },
  "Left Angle": {
    en: "Because this is a Left Angle Cross, this theme comes alive with other people. You meet it in relationship, not only on your own.",
    nl: "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen. Je ontmoet het in contact, niet alleen op jezelf.",
    es: "Como esta es una cruz de Ángulo Izquierdo, este tema cobra vida junto a otras personas. Lo encuentras en el vínculo, no únicamente por tu cuenta.",
  },
};

const DEEP_ANGLE_OTHER: Record<CrossAngle, Voice> = {
  "Right Angle": {
    en: "Because this is a Right Angle Cross, the theme plays out mostly on {name}'s own path. Other people matter, but they are not the main way it unfolds for {name}.",
    nl: "Omdat dit een Right Angle Cross is, speelt het thema zich vooral af op het eigen pad van {name}. Andere mensen doen ertoe, maar zij zijn niet de hoofdweg waarop het zich voor {name} ontvouwt.",
    es: "Como esta es una cruz de Ángulo Derecho, el tema se despliega principalmente en el propio camino de {name}. Otras personas importan, pero no son la vía principal por la que se desarrolla para {name}.",
  },
  Juxtaposition: {
    en: "Because this is a Juxtaposition Cross, the theme stays steady. {name} tends to hold it in the same way, and that consistency is part of the point.",
    nl: "Omdat dit een Juxtaposition Cross is, blijft het thema stabiel. {name} houdt het meestal op dezelfde manier vast en die vastheid hoort erbij.",
    es: "Como esta es una cruz de Yuxtaposición, el tema se mantiene constante. {name} suele sostenerlo de la misma manera, y esa constancia forma parte de su sentido.",
  },
  "Left Angle": {
    en: "Because this is a Left Angle Cross, this theme comes alive with other people. {name} meets it in relationship, not only alone.",
    nl: "Omdat dit een Left Angle Cross is, komt dit thema tot leven met andere mensen. {name} ontmoet het in contact, niet alleen op zichzelf.",
    es: "Como esta es una cruz de Ángulo Izquierdo, este tema cobra vida junto a otras personas. {name} lo encuentra en el vínculo, no únicamente por su cuenta.",
  },
};

function fillDeepDive(template: string, values: Record<string, string>): string {
  return template.replace(/\{([A-Za-z]+)\}/g, (_match, key: string) => values[key] ?? "");
}

/** Deep dive only. Snapshot stays on incarnationCrossLiteracy. Paragraphs, not one collapsed string. */
export function incarnationCrossDeepDiveParagraphs(
  crossName: string,
  angle: CrossAngle,
  gates: IncarnationCrossCornerGates,
  locale: DisplayLocale,
  personName?: string,
): string[] {
  const sun = crossGateMeaning(gates.personalitySun);
  const earth = crossGateMeaning(gates.personalityEarth);
  const designSun = crossGateMeaning(gates.designSun);
  const designEarth = crossGateMeaning(gates.designEarth);
  const values: Record<string, string> = {
    crossName,
    name: personName ?? "",
    ps: String(gates.personalitySun),
    pe: String(gates.personalityEarth),
    ds: String(gates.designSun),
    de: String(gates.designEarth),
    psName: sun.shortName,
    peName: earth.shortName,
    dsName: designSun.shortName,
    deName: designEarth.shortName,
    psMeaning: sun[locale],
    peMeaning: earth[locale],
    dsMeaning: designSun[locale],
    deMeaning: designEarth[locale],
  };
  const other = Boolean(personName);
  const corners = other ? DEEP_CORNER_OTHER : DEEP_CORNER_YOU;
  const angleLine = (other ? DEEP_ANGLE_OTHER : DEEP_ANGLE_YOU)[angle][locale];
  return [
    fillDeepDive((other ? DEEP_INTRO_OTHER : DEEP_INTRO_YOU)[locale], values),
    fillDeepDive(corners.ps[locale], values),
    fillDeepDive(corners.pe[locale], values),
    fillDeepDive(corners.ds[locale], values),
    fillDeepDive(corners.de[locale], values),
    fillDeepDive(angleLine, values),
  ];
}

const DIGESTION_YOU: Record<DigestionName, Voice> = {
  Appetite: {
    en: "Appetite: you take the day in as a sequence. One thing, then the next, lands more clearly than taking in everything at once.",
    nl: "Appetite: je neemt de dag op als een reeks. Eerst het ene, dan het volgende, landt helderder dan alles tegelijk.",
    es: "Apetito: asimilas el día en secuencia. Una cosa, y luego la siguiente, te llega con más claridad que absorberlo todo a la vez.",
  },
  Taste: {
    en: "Taste: you take the day in by sampling. A little of this and a little of that keeps you clearer than one fixed menu.",
    nl: "Taste: je neemt de dag op door te proeven. Een beetje van dit en een beetje van dat houdt je helderder dan een vast menu.",
    es: "Gusto: asimilas el día probando de a poco. Un poco de esto y un poco de aquello te mantiene con mayor claridad que un único menú fijo.",
  },
  Thirst: {
    en: "Thirst: you take the day in when things are warm and moving. A cold, flat setting makes the day harder to absorb.",
    nl: "Thirst: je neemt de dag op als het warm en in beweging is. Een koude, vlakke setting maakt de dag moeilijker om op te nemen.",
    es: "Sed: asimilas el día cuando el ambiente es cálido y está en movimiento. Un entorno frío y plano dificulta asimilar el día.",
  },
  Touch: {
    en: "Touch: you take the day in through calm contact. Rush and noise make it harder for the day to land.",
    nl: "Touch: je neemt de dag op via kalm contact. Haast en lawaai maken het moeilijker om de dag te laten landen.",
    es: "Tacto: asimilas el día a través del contacto sereno. La prisa y el ruido dificultan que el día termine de asentarse.",
  },
  Sound: {
    en: "Sound: you take the day in through sound and rhythm. A harsh noise, or a dead silence, can throw off how you process the day.",
    nl: "Sound: je neemt de dag op via geluid en ritme. Hard lawaai of juist een doodse stilte kan verstoren hoe je de dag verwerkt.",
    es: "Sonido: asimilas el día a través del sonido y el ritmo. Un ruido estridente, o un silencio absoluto, puede alterar cómo procesas el día.",
  },
  Light: {
    en: "Light: you take the day in through light. A bright, direct setting helps the day register.",
    nl: "Light: je neemt de dag op via licht. Een heldere, directe setting helpt de dag binnen te laten komen.",
    es: "Luz: asimilas el día a través de la luz. Un entorno luminoso y directo ayuda a que percibas el día con claridad.",
  },
};

const DIGESTION_OTHER: Record<DigestionName, Voice> = {
  Appetite: {
    en: "Appetite: {name} takes the day in as a sequence. One thing, then the next, lands more clearly for {name} than taking in everything at once.",
    nl: "Appetite: {name} neemt de dag op als een reeks. Eerst het ene, dan het volgende, landt helderder voor {name} dan alles tegelijk.",
    es: "Apetito: {name} asimila el día en secuencia. Una cosa, y luego la siguiente, le llega a {name} con más claridad que absorberlo todo a la vez.",
  },
  Taste: {
    en: "Taste: {name} takes the day in by sampling. A little of this and a little of that keeps {name} clearer than one fixed menu.",
    nl: "Taste: {name} neemt de dag op door te proeven. Een beetje van dit en een beetje van dat houdt {name} helderder dan een vast menu.",
    es: "Gusto: {name} asimila el día probando de a poco. Un poco de esto y un poco de aquello mantiene a {name} con mayor claridad que un único menú fijo.",
  },
  Thirst: {
    en: "Thirst: {name} takes the day in when things are warm and moving. A cold, flat setting makes the day harder for {name} to absorb.",
    nl: "Thirst: {name} neemt de dag op als het warm en in beweging is. Een koude, vlakke setting maakt de dag moeilijker op te nemen voor {name}.",
    es: "Sed: {name} asimila el día cuando el ambiente es cálido y está en movimiento. Un entorno frío y plano dificulta que {name} asimile el día.",
  },
  Touch: {
    en: "Touch: {name} takes the day in through calm contact. Rush and noise make it harder for the day to land for {name}.",
    nl: "Touch: {name} neemt de dag op via kalm contact. Haast en lawaai maken het moeilijker om de dag te laten landen voor {name}.",
    es: "Tacto: {name} asimila el día a través del contacto sereno. La prisa y el ruido dificultan que el día termine de asentarse para {name}.",
  },
  Sound: {
    en: "Sound: {name} takes the day in through sound and rhythm. A harsh noise, or a dead silence, can throw off how {name} processes the day.",
    nl: "Sound: {name} neemt de dag op via geluid en ritme. Hard lawaai of juist een doodse stilte kan verstoren hoe {name} de dag verwerkt.",
    es: "Sonido: {name} asimila el día a través del sonido y el ritmo. Un ruido estridente, o un silencio absoluto, puede alterar cómo {name} procesa el día.",
  },
  Light: {
    en: "Light: {name} takes the day in through light. A bright, direct setting helps the day register for {name}.",
    nl: "Light: {name} neemt de dag op via licht. Een heldere, directe setting helpt de dag binnen te laten komen voor {name}.",
    es: "Luz: {name} asimila el día a través de la luz. Un entorno luminoso y directo ayuda a que {name} perciba el día con claridad.",
  },
};

const PERSPECTIVE_YOU: Record<PerspectiveName, Voice> = {
  Personal: {
    en: "Personal: you see from your own experience first. Another person's frame is useful later, not as the starting point.",
    nl: "Personal: je kijkt eerst vanuit je eigen ervaring. Het kader van een ander is later nuttig, niet als startpunt.",
    es: "Personal: miras primero desde tu propia experiencia. El marco de otra persona resulta útil después, no como punto de partida.",
  },
  Possibility: {
    en: "Possibility: you see what could be. A closed, already decided picture can feel too small.",
    nl: "Possibility: je ziet wat mogelijk is. Een dicht, al besloten beeld kan te klein voelen.",
    es: "Posibilidad: ves lo que podría ser. Un panorama cerrado y ya decidido puede sentirse demasiado pequeño.",
  },
  Power: {
    en: "Power: you notice who holds influence and how it moves. Ignoring the power in a room blurs the picture.",
    nl: "Power: je ziet wie invloed heeft en hoe die beweegt. De macht in een kamer negeren maakt het beeld wazig.",
    es: "Poder: notas quién tiene influencia y cómo se mueve. Ignorar el poder presente en una sala vuelve borroso el panorama.",
  },
  Wanting: {
    en: "Wanting: you see what people want, including what you want. Pretending there is no want leaves the view incomplete.",
    nl: "Wanting: je ziet wat mensen willen, ook wat jij wilt. Doen alsof er geen verlangen is, laat het beeld onaf.",
    es: "Deseo: ves lo que las personas quieren, incluyendo lo que tú quieres. Fingir que no hay deseo deja la mirada incompleta.",
  },
  Probability: {
    en: "Probability: you see what is likely. A pure hunch, with no sense of the odds, is a weaker view for you.",
    nl: "Probability: je ziet wat waarschijnlijk is. Een puur gevoel, zonder gevoel voor de kans, is een zwakker beeld voor je.",
    es: "Probabilidad: ves lo que es probable. Una pura corazonada, sin noción de las probabilidades, te ofrece una visión más débil.",
  },
  Communion: {
    en: "Communion: you see through shared connection. A purely separate stance can miss what only shows up between people.",
    nl: "Communion: je kijkt via gedeelde verbinding. Een puur afgezonderde houding mist wat alleen tussen mensen zichtbaar wordt.",
    es: "Comunión: miras a través de la conexión compartida. Una postura puramente separada puede perderse lo que únicamente aparece entre las personas.",
  },
};

const PERSPECTIVE_OTHER: Record<PerspectiveName, Voice> = {
  Personal: {
    en: "Personal: {name} sees from personal experience first. Another person's frame is useful later, not as the starting point.",
    nl: "Personal: {name} kijkt eerst vanuit eigen ervaring. Het kader van een ander is later nuttig, niet als startpunt.",
    es: "Personal: {name} mira primero desde su propia experiencia. El marco de otra persona resulta útil después, no como punto de partida.",
  },
  Possibility: {
    en: "Possibility: {name} sees what could be. A closed, already decided picture can feel too small for {name}.",
    nl: "Possibility: {name} ziet wat mogelijk is. Een dicht, al besloten beeld kan te klein voelen voor {name}.",
    es: "Posibilidad: {name} ve lo que podría ser. Un panorama cerrado y ya decidido puede sentirse demasiado pequeño para {name}.",
  },
  Power: {
    en: "Power: {name} notices who holds influence and how it moves. Ignoring the power in a room blurs the picture for {name}.",
    nl: "Power: {name} ziet wie invloed heeft en hoe die beweegt. De macht in een kamer negeren maakt het beeld wazig voor {name}.",
    es: "Poder: {name} nota quién tiene influencia y cómo se mueve. Ignorar el poder presente en una sala vuelve borroso el panorama para {name}.",
  },
  Wanting: {
    en: "Wanting: {name} sees what people want. Pretending there is no want leaves the view incomplete for {name}.",
    nl: "Wanting: {name} ziet wat mensen willen. Doen alsof er geen verlangen is, laat het beeld onaf voor {name}.",
    es: "Deseo: {name} ve lo que las personas quieren. Fingir que no hay deseo deja la mirada incompleta para {name}.",
  },
  Probability: {
    en: "Probability: {name} sees what is likely. A pure hunch, with no sense of the odds, is a weaker view for {name}.",
    nl: "Probability: {name} ziet wat waarschijnlijk is. Een puur gevoel, zonder gevoel voor de kans, is een zwakker beeld voor {name}.",
    es: "Probabilidad: {name} ve lo que es probable. Una pura corazonada, sin noción de las probabilidades, le ofrece a {name} una visión más débil.",
  },
  Communion: {
    en: "Communion: {name} sees through shared connection. A purely separate stance can miss what only shows up between people.",
    nl: "Communion: {name} kijkt via gedeelde verbinding. Een puur afgezonderde houding mist wat alleen tussen mensen zichtbaar wordt.",
    es: "Comunión: {name} mira a través de la conexión compartida. Una postura puramente separada puede perderse lo que únicamente aparece entre las personas.",
  },
};

const MOTIVATION_YOU: Record<MotivationName, Voice> = {
  Fear: {
    en: "Fear: you move by naming what could go wrong. The fear is information, not a command to freeze.",
    nl: "Fear: je beweegt door te benoemen wat mis kan gaan. De angst is informatie, niet een bevel om te bevriezen.",
    es: "Miedo: te mueves al nombrar lo que podría salir mal. El miedo es información, no una orden para paralizarte.",
  },
  Hope: {
    en: "Hope: you move toward what could get better. A story with no future in it drains the drive.",
    nl: "Hope: je beweegt naar wat beter kan worden. Een verhaal zonder toekomst erin put de drive uit.",
    es: "Esperanza: te mueves hacia lo que podría mejorar. Una historia sin futuro agota el impulso.",
  },
  Desire: {
    en: "Desire: you move toward what you want. A purely dutiful reason, with no want in it, goes flat.",
    nl: "Desire: je beweegt naar wat je wilt. Een puur plichtmatige reden, zonder verlangen erin, wordt vlak.",
    es: "Deseo: te mueves hacia lo que quieres. Una razón guiada únicamente por el deber, sin deseo, se vuelve plana.",
  },
  Need: {
    en: "Need: you move because something is required. Optional extras matter less than the thing that is actually needed.",
    nl: "Need: je beweegt omdat iets nodig is. Extra's die optioneel zijn, wegen minder dan wat echt nodig is.",
    es: "Necesidad: te mueves porque algo hace falta. Lo opcional pesa menos que aquello que realmente se necesita.",
  },
  Guilt: {
    en: "Guilt: you move by sensing what is owed or unfinished. The useful part is the correction, not the spiral.",
    nl: "Guilt: je beweegt door te voelen wat verschuldigd of onaf is. Het nuttige deel is de correctie, niet de spiraal.",
    es: "Culpa: te mueves al percibir lo que queda pendiente o por saldar. Lo útil está en la corrección, no en la espiral.",
  },
  Innocence: {
    en: "Innocence: you move from a clean, uncomplicated motive. A layered justification can muddy the drive.",
    nl: "Innocence: je beweegt vanuit een zuiver, ongecompliceerd motief. Een gelaagde rechtvaardiging kan de drijfveer vertroebelen.",
    es: "Inocencia: te mueves desde un motivo limpio y sencillo. Una justificación enrevesada puede enturbiar el impulso.",
  },
};

const MOTIVATION_OTHER: Record<MotivationName, Voice> = {
  Fear: {
    en: "Fear: {name} moves by naming what could go wrong. The fear is information, not a command to freeze.",
    nl: "Fear: {name} beweegt door te benoemen wat mis kan gaan. De angst is informatie, niet een bevel om te bevriezen.",
    es: "Miedo: {name} se mueve al nombrar lo que podría salir mal. El miedo es información, no una orden para paralizarse.",
  },
  Hope: {
    en: "Hope: {name} moves toward what could get better. A story with no future in it drains the drive.",
    nl: "Hope: {name} beweegt naar wat beter kan worden. Een verhaal zonder toekomst erin put de drijfveer uit.",
    es: "Esperanza: {name} se mueve hacia lo que podría mejorar. Una historia sin futuro agota el impulso.",
  },
  Desire: {
    en: "Desire: {name} moves toward what is wanted. A purely dutiful reason, with no want in it, goes flat.",
    nl: "Desire: {name} beweegt naar wat echt wordt verlangd. Een puur plichtmatige reden, zonder verlangen erin, wordt vlak.",
    es: "Deseo: {name} se mueve hacia lo que desea. Una razón guiada únicamente por el deber, sin deseo, se vuelve plana.",
  },
  Need: {
    en: "Need: {name} moves because something is required. Optional extras matter less than the thing that is actually needed.",
    nl: "Need: {name} beweegt omdat iets nodig is. Extra's die optioneel zijn, wegen minder dan wat echt nodig is.",
    es: "Necesidad: {name} se mueve porque algo hace falta. Lo opcional pesa menos que aquello que realmente se necesita.",
  },
  Guilt: {
    en: "Guilt: {name} moves by sensing what is owed or unfinished. The useful part is the correction, not the spiral.",
    nl: "Guilt: {name} beweegt door te voelen wat verschuldigd of onaf is. Het nuttige deel is de correctie, niet de spiraal.",
    es: "Culpa: {name} se mueve al percibir lo que queda pendiente o por saldar. Lo útil está en la corrección, no en la espiral.",
  },
  Innocence: {
    en: "Innocence: {name} moves from a clean, uncomplicated motive. A layered justification can muddy the drive.",
    nl: "Innocence: {name} beweegt vanuit een zuiver, ongecompliceerd motief. Een gelaagde rechtvaardiging kan de drijfveer vertroebelen.",
    es: "Inocencia: {name} se mueve desde un motivo limpio y sencillo. Una justificación enrevesada puede enturbiar el impulso.",
  },
};

export const VARIABLE_APPROX_MARKER: Record<DisplayLocale, string> = {
  en: "approximate",
  nl: "bij benadering",
  es: "aproximado",
};

export function snapshotVariableValue(name: string, locale: DisplayLocale, timeUnknown: boolean): string {
  return timeUnknown ? `${name} (${VARIABLE_APPROX_MARKER[locale]})` : name;
}

export function snapshotVariableCaveat(
  feature: "Digestion" | "Perspective" | "Motivation",
  locale: DisplayLocale,
): string {
  if (locale === "es") {
    const phrase =
      feature === "Digestion"
        ? "esta digestión"
        : feature === "Perspective"
          ? "esta perspectiva"
          : "esta motivación";
    return `Como no se conoce la hora de nacimiento, ${phrase} es aproximada. Si la hora real está lejos del mediodía, podría corresponder al valor adyacente.`;
  }
  if (locale === "nl") {
    const phrase =
      feature === "Digestion"
        ? "deze spijsvertering"
        : feature === "Perspective"
          ? "dit perspectief"
          : "deze motivatie";
    return `De geboortetijd is onbekend, dus ${phrase} is bij benadering. Als de echte tijd ver van 12:00 ligt, kan het de naastgelegen waarde zijn.`;
  }
  return `Birth time is unknown, so this ${feature} is approximate. If the true time is far from noon, it may be the adjacent value.`;
}

function fill(voice: Voice, locale: DisplayLocale, personName?: string): string {
  const text = voice[locale];
  return personName ? text.replaceAll("{name}", personName) : text;
}

export function digestionLiteracy(name: DigestionName, locale: DisplayLocale, personName?: string): string {
  return fill(personName ? DIGESTION_OTHER[name] : DIGESTION_YOU[name], locale, personName);
}

export function perspectiveLiteracy(name: PerspectiveName, locale: DisplayLocale, personName?: string): string {
  return fill(personName ? PERSPECTIVE_OTHER[name] : PERSPECTIVE_YOU[name], locale, personName);
}

export function motivationLiteracy(name: MotivationName, locale: DisplayLocale, personName?: string): string {
  return fill(personName ? MOTIVATION_OTHER[name] : MOTIVATION_YOU[name], locale, personName);
}
