import { normCenter } from "@/lib/bodygraphGeometryV2";
import { type CenterKey, type DisplayLocale } from "@/lib/hdCore";

type BundleLocale = "en" | "nl" | "es";
type HdTypeId = "projector" | "manifesting_generator" | "generator" | "manifestor" | "reflector";
type AuthorityId =
  | "emotional"
  | "sacral"
  | "splenic"
  | "ego"
  | "self_projected"
  | "lunar"
  | "mental";
type DefinitionId = "single" | "split" | "triple_split" | "quadruple_split" | "none";

export type TypeCompassInfo = {
  inFlowLabel: string;
  inFlowDesc: string;
  offTrackLabel: string;
  offTrackDesc: string;
  full: string;
  summary: string;
};

export type ChartSynthesisInput = {
  typeKey: string;
  profileStr: string;
  authorityStr: string;
  definitionStr: string;
  definedCenters: string[];
  joiningCount: number;
  locale: DisplayLocale;
  personName?: string;
};

export type ChartSynthesis = {
  kicker: string;
  headline: string;
  body: string;
  compass: TypeCompassInfo;
  keyOpenCenter: CenterKey | null;
};

const KEY_OPEN_CENTER_PRIORITY: CenterKey[] = [
  "Heart",
  "Solar_Plexus",
  "Sacral",
  "G",
  "Spleen",
  "Root",
  "Throat",
  "Ajna",
  "Head",
];

function bundleLocale(locale: DisplayLocale): BundleLocale {
  return locale === "es" ? "es" : locale === "nl" ? "nl" : "en";
}

function subName(text: string, name: string): string {
  return text.replaceAll("{name}", () => name);
}

function normalizeType(typeName: string): HdTypeId {
  const lower = typeName.trim().toLowerCase();
  if (lower.includes("manifesting generator")) return "manifesting_generator";
  if (lower.includes("generator")) return "generator";
  if (lower.includes("manifestor")) return "manifestor";
  if (lower.includes("reflector")) return "reflector";
  return "projector";
}

function normalizeAuthority(authority: string): AuthorityId {
  const lower = authority.trim().toLowerCase();
  if (lower.includes("emotional") || lower.includes("solar plexus")) return "emotional";
  if (lower.includes("sacral")) return "sacral";
  if (lower.includes("splenic") || lower.includes("spleen")) return "splenic";
  if (lower.includes("ego") || lower.includes("heart")) return "ego";
  if (lower.includes("self-projected") || lower.includes("self projected")) return "self_projected";
  if (lower.includes("lunar") || lower === "none") return "lunar";
  if (lower.includes("mental") || lower.includes("environment") || lower.includes("outer")) {
    return "mental";
  }
  return "emotional";
}

function normalizeDefinition(definition: string): DefinitionId {
  const lower = definition.trim().toLowerCase();
  if (lower.includes("quadruple")) return "quadruple_split";
  if (lower.includes("triple")) return "triple_split";
  if (lower.includes("split")) return "split";
  if (lower.includes("none") || lower.includes("no definition") || lower.includes("reflector")) {
    return "none";
  }
  return "single";
}

type CompassEntry = {
  inFlowLabel: string;
  inFlowDesc: string;
  offTrackLabel: string;
  offTrackDesc: string;
  full: string;
  summary: string;
};

const COMPASS_SELF: Record<BundleLocale, Record<HdTypeId, CompassEntry>> = {
  en: {
    projector: {
      inFlowLabel: "Success",
      inFlowDesc: "Deeply seen and energizing without pushing.",
      offTrackLabel: "Bitterness",
      offTrackDesc: "A cue you offered energy uninvited or too fast.",
      full: "Success / Bitterness",
      summary:
        "Success feels like being deeply seen and impactful without depletion. Bitterness flags pushing uninvited.",
    },
    manifesting_generator: {
      inFlowLabel: "Satisfaction & Peace",
      inFlowDesc: "Creative momentum after real gut sparks and informing.",
      offTrackLabel: "Frustration & Anger",
      offTrackDesc: "A cue you rushed past a clear gut check or pivot note.",
      full: "Satisfaction & Peace",
      summary:
        "Satisfaction and peace arrive after responding to real sparks and informing before pivoting.",
    },
    generator: {
      inFlowLabel: "Satisfaction",
      inFlowDesc: "Steady energy spent on work that lights up your gut.",
      offTrackLabel: "Frustration",
      offTrackDesc: "A cue you pushed without a real internal yes.",
      full: "Satisfaction / Frustration",
      summary:
        "Satisfaction arrives when your energy empties into work that lights up your gut. Frustration flags forcing.",
    },
    manifestor: {
      inFlowLabel: "Peace",
      inFlowDesc: "Open space to move cleanly on an inner urge.",
      offTrackLabel: "Anger",
      offTrackDesc: "A cue friction hit because others were not informed.",
      full: "Peace / Anger",
      summary:
        "Peace signals unblocked creative initiative. Anger flags friction from moving without informing.",
    },
    reflector: {
      inFlowLabel: "Surprise",
      inFlowDesc: "Wonder and delight when the room suits your rhythm.",
      offTrackLabel: "Disappointment",
      offTrackDesc: "A cue the environment or pace is draining you.",
      full: "Surprise / Disappointment",
      summary:
        "Surprise and wonder mean you are in the right place. Disappointment signals a draining environment.",
    },
  },
  nl: {
    projector: {
      inFlowLabel: "Succes",
      inFlowDesc: "Echt gezien worden en energie houden zonder duwen.",
      offTrackLabel: "Bitterheid",
      offTrackDesc: "Een signaal dat je ongevraagd of te snel energie gaf.",
      full: "Succes / Bitterheid",
      summary:
        "Succes voelt als echt gezien en gewaardeerd worden zonder uitputting. Bitterheid waarschuwt dat je ongevraagd energie gaf.",
    },
    manifesting_generator: {
      inFlowLabel: "Voldoening & Vrede",
      inFlowDesc: "Creatieve vaart na een echt ja en kort informeren.",
      offTrackLabel: "Frustratie & Boosheid",
      offTrackDesc: "Een signaal dat je een buikcheck of melding oversloeg.",
      full: "Voldoening & Vrede",
      summary:
        "Voldoening en vrede komen na creatief werk op een echt ja. Frustratie en boosheid wijzen op haast zonder signaal.",
    },
    generator: {
      inFlowLabel: "Voldoening",
      inFlowDesc: "Vaste energie in werk dat je buik echt aanzet.",
      offTrackLabel: "Frustratie",
      offTrackDesc: "Een signaal dat je forceerde zonder echt ja.",
      full: "Voldoening / Frustratie",
      summary:
        "Voldoening komt wanneer je energie opgaat aan werk dat je buik echt aanzet. Frustratie wijst op forceren.",
    },
    manifestor: {
      inFlowLabel: "Vrede",
      inFlowDesc: "Vrije ruimte om helder te starten vanuit een innerlijke impuls.",
      offTrackLabel: "Boosheid",
      offTrackDesc: "Een signaal van weerstand omdat anderen niet waren meegenomen.",
      full: "Vrede / Boosheid",
      summary:
        "Vrede betekent vrije ruimte voor je initiatief. Boosheid waarschuwt voor weerstand wanneer anderen niet meegenomen zijn.",
    },
    reflector: {
      inFlowLabel: "Verrassing",
      inFlowDesc: "Verwondering wanneer de omgeving bij je ritme past.",
      offTrackLabel: "Teleurstelling",
      offTrackDesc: "Een signaal dat de omgeving of het tempo je leegtrekt.",
      full: "Verrassing / Teleurstelling",
      summary:
        "Verrassing en verwondering tonen dat je op de juiste plek bent. Teleurstelling wijst op een uitputtende omgeving.",
    },
  },
  es: {
    "projector": {
      "inFlowLabel": "Éxito",
      "inFlowDesc": "Sentir que te ven de verdad y aportar energía sin forzar.",
      "offTrackLabel": "Amargura",
      "offTrackDesc": "Señal de que ofreciste energía sin invitación o demasiado rápido.",
      "full": "Éxito / Amargura",
      "summary": "El éxito se siente como recibir reconocimiento profundo y generar impacto sin agotamiento. La amargura avisa que avanzaste sin invitación."
    },
    "manifesting_generator": {
      "inFlowLabel": "Satisfacción y Paz",
      "inFlowDesc": "Impulso creativo tras chispas viscerales reales y un aviso previo.",
      "offTrackLabel": "Frustración y Rabia",
      "offTrackDesc": "Señal de que pasaste por alto una pausa visceral o un aviso antes de cambiar de rumbo.",
      "full": "Satisfacción y Paz",
      "summary": "La satisfacción y la paz llegan tras responder a chispas reales e informar antes de cambiar de rumbo."
    },
    "generator": {
      "inFlowLabel": "Satisfacción",
      "inFlowDesc": "Energía constante dedicada a un trabajo que enciende tu respuesta visceral.",
      "offTrackLabel": "Frustración",
      "offTrackDesc": "Señal de que avanzaste sin un sí interno real.",
      "full": "Satisfacción / Frustración",
      "summary": "La satisfacción llega cuando tu energía se vuelca en un trabajo que enciende tu respuesta visceral. La frustración avisa que estás forzando."
    },
    "manifestor": {
      "inFlowLabel": "Paz",
      "inFlowDesc": "Espacio abierto para moverte con claridad ante un impulso interior.",
      "offTrackLabel": "Rabia",
      "offTrackDesc": "Señal de fricción porque faltó informar antes a las demás personas.",
      "full": "Paz / Rabia",
      "summary": "La paz señala una iniciativa creativa sin bloqueos. La rabia avisa que hubo fricción por avanzar sin informar."
    },
    "reflector": {
      "inFlowLabel": "Sorpresa",
      "inFlowDesc": "Asombro y alegría cuando el entorno acompaña tu ritmo.",
      "offTrackLabel": "Decepción",
      "offTrackDesc": "Señal de que el entorno o el ritmo te están agotando.",
      "full": "Sorpresa / Decepción",
      "summary": "La sorpresa y el asombro indican que estás en el lugar correcto. La decepción señala un entorno agotador."
    }
  },
};

const COMPASS_OTHER: Record<BundleLocale, Record<HdTypeId, CompassEntry>> = {
  en: {
    projector: {
      inFlowLabel: "Success",
      inFlowDesc: "When {name} is truly seen and asked in without pushing.",
      offTrackLabel: "Bitterness",
      offTrackDesc: "A cue {name} gave guidance uninvited or pushed too fast.",
      full: "Success / Bitterness",
      summary:
        "Success looks like {name} feeling deeply seen without depletion. Bitterness flags offering energy uninvited.",
    },
    manifesting_generator: {
      inFlowLabel: "Satisfaction & Peace",
      inFlowDesc: "When {name} follows a real spark and informs before pivoting.",
      offTrackLabel: "Frustration & Anger",
      offTrackDesc: "A cue {name} rushed past a gut check or hit unannounced pushback.",
      full: "Satisfaction & Peace",
      summary:
        "Satisfaction and peace arrive when {name} responds to real sparks and informs before pivoting.",
    },
    generator: {
      inFlowLabel: "Satisfaction",
      inFlowDesc: "When {name}'s energy goes into work that lights up their gut.",
      offTrackLabel: "Frustration",
      offTrackDesc: "A cue {name} pushed ahead without an honest internal yes.",
      full: "Satisfaction / Frustration",
      summary:
        "Satisfaction arrives when {name} spends energy on work that truly lights them up. Frustration flags forcing.",
    },
    manifestor: {
      inFlowLabel: "Peace",
      inFlowDesc: "When {name} has clear room to move on an inner urge.",
      offTrackLabel: "Anger",
      offTrackDesc: "A cue resistance hit because others were not informed first.",
      full: "Peace / Anger",
      summary:
        "Peace signals unblocked initiative for {name}. Anger flags friction from moving without informing.",
    },
    reflector: {
      inFlowLabel: "Surprise",
      inFlowDesc: "When {name} feels wonder inside a healthy, well-paced room.",
      offTrackLabel: "Disappointment",
      offTrackDesc: "A cue the people or pace around {name} are draining.",
      full: "Surprise / Disappointment",
      summary:
        "Surprise and wonder show {name} is in the right place. Disappointment signals a draining environment.",
    },
  },
  nl: {
    projector: {
      inFlowLabel: "Succes",
      inFlowDesc: "Wanneer {name} echt gezien en uitgenodigd wordt zonder duwen.",
      offTrackLabel: "Bitterheid",
      offTrackDesc: "Een teken dat {name} ongevraagd of te snel energie gaf.",
      full: "Succes / Bitterheid",
      summary:
        "Succes voelt voor {name} als echt gezien worden zonder uitputting. Bitterheid wijst op ongevraagd energie geven.",
    },
    manifesting_generator: {
      inFlowLabel: "Voldoening & Vrede",
      inFlowDesc: "Wanneer {name} een echt ja volgt en vooraf kort informeert.",
      offTrackLabel: "Frustratie & Boosheid",
      offTrackDesc: "Een teken dat {name} te snel ging zonder check of melding.",
      full: "Voldoening & Vrede",
      summary:
        "Voldoening en vrede komen wanneer {name} op een echt ja reageert en vooraf informeert bij een koerswijziging.",
    },
    generator: {
      inFlowLabel: "Voldoening",
      inFlowDesc: "Wanneer de energie van {name} gaat naar werk dat echt klopt.",
      offTrackLabel: "Frustratie",
      offTrackDesc: "Een teken dat {name} forceert zonder echt innerlijk ja.",
      full: "Voldoening / Frustratie",
      summary:
        "Voldoening komt wanneer de energie van {name} opgaat aan werk dat echt aanslaat. Frustratie wijst op forceren.",
    },
    manifestor: {
      inFlowLabel: "Vrede",
      inFlowDesc: "Wanneer {name} vrije ruimte heeft voor een innerlijke impuls.",
      offTrackLabel: "Boosheid",
      offTrackDesc: "Een teken van weerstand omdat anderen niet waren meegenomen.",
      full: "Vrede / Boosheid",
      summary:
        "Vrede betekent vrije ruimte voor het initiatief van {name}. Boosheid wijst op weerstand zonder vooraf informeren.",
    },
    reflector: {
      inFlowLabel: "Verrassing",
      inFlowDesc: "Wanneer {name} verwondering voelt in een passende omgeving.",
      offTrackLabel: "Teleurstelling",
      offTrackDesc: "Een teken dat de omgeving of het tempo {name} leegtrekt.",
      full: "Verrassing / Teleurstelling",
      summary:
        "Verrassing toont dat {name} op de juiste plek zit. Teleurstelling wijst op een omgeving die energie kost.",
    },
  },
  es: {
    "projector": {
      "inFlowLabel": "Éxito",
      "inFlowDesc": "Cuando {name} recibe reconocimiento real y una invitación sincera, sin forzar.",
      "offTrackLabel": "Amargura",
      "offTrackDesc": "Señal de que {name} dio guía sin invitación o avanzó demasiado rápido.",
      "full": "Éxito / Amargura",
      "summary": "El éxito para {name} es sentir reconocimiento profundo sin agotamiento. La amargura avisa que ofreció energía sin invitación."
    },
    "manifesting_generator": {
      "inFlowLabel": "Satisfacción y Paz",
      "inFlowDesc": "Cuando {name} sigue una chispa real e informa antes de cambiar de rumbo.",
      "offTrackLabel": "Frustración y Rabia",
      "offTrackDesc": "Señal de que {name} se adelantó sin escuchar su respuesta visceral o encontró resistencia por no avisar.",
      "full": "Satisfacción y Paz",
      "summary": "La satisfacción y la paz llegan cuando {name} responde a chispas reales e informa antes de cambiar de rumbo."
    },
    "generator": {
      "inFlowLabel": "Satisfacción",
      "inFlowDesc": "Cuando la energía de {name} se vuelca en un trabajo que despierta su respuesta visceral.",
      "offTrackLabel": "Frustración",
      "offTrackDesc": "Señal de que {name} avanzó sin un sí interno honesto.",
      "full": "Satisfacción / Frustración",
      "summary": "La satisfacción llega cuando {name} dedica su energía a un trabajo que realmente enciende su vitalidad. La frustración avisa que está forzando."
    },
    "manifestor": {
      "inFlowLabel": "Paz",
      "inFlowDesc": "Cuando {name} tiene espacio libre para moverse ante un impulso interior.",
      "offTrackLabel": "Rabia",
      "offTrackDesc": "Señal de que apareció resistencia porque no se informó primero a las demás personas.",
      "full": "Paz / Rabia",
      "summary": "La paz señala una iniciativa sin bloqueos para {name}. La rabia avisa que hubo fricción por avanzar sin informar."
    },
    "reflector": {
      "inFlowLabel": "Sorpresa",
      "inFlowDesc": "Cuando {name} siente asombro en un entorno sano y de buen ritmo.",
      "offTrackLabel": "Decepción",
      "offTrackDesc": "Señal de que las personas o el ritmo alrededor de {name} le están agotando.",
      "full": "Sorpresa / Decepción",
      "summary": "La sorpresa y el asombro muestran que {name} está en el lugar correcto. La decepción señala un entorno agotador."
    }
  },
};

export function typeCompassInfo(
  typeName: string,
  locale: DisplayLocale,
  personName?: string,
): TypeCompassInfo {
  const bLoc = bundleLocale(locale);
  const typeId = normalizeType(typeName);
  const name = (personName || "").trim();
  const base = name ? COMPASS_OTHER[bLoc][typeId] : COMPASS_SELF[bLoc][typeId];
  if (!name) return { ...base };
  return {
    inFlowLabel: base.inFlowLabel,
    inFlowDesc: subName(base.inFlowDesc, name),
    offTrackLabel: base.offTrackLabel,
    offTrackDesc: subName(base.offTrackDesc, name),
    full: base.full,
    summary: subName(base.summary, name),
  };
}

export function pickKeyOpenCenter(definedCenters: string[]): CenterKey | null {
  const definedSet = new Set(definedCenters.map(normCenter));
  for (const center of KEY_OPEN_CENTER_PRIORITY) {
    if (!definedSet.has(center)) return center;
  }
  return null;
}

const HEADLINES: Record<BundleLocale, Record<HdTypeId, Record<AuthorityId, string>>> = {
  en: {
    projector: {
      emotional: "A focused guide who waits for clear recognition and emotional calm",
      sacral: "A focused guide attuned to clean timing and invitation",
      splenic: "A perceptive guide led by quiet, instant instinct",
      ego: "A focused guide committed only to what heart and will back up",
      self_projected: "A clear guide who hears truth in trusted conversation",
      lunar: "A discerning guide who reads patterns over time",
      mental: "An insightful guide who finds clarity through healthy rooms",
    },
    manifesting_generator: {
      emotional: "A fast, multi-track builder who lands big choices after feelings settle",
      sacral: "A quick, multi-passionate builder powered by an honest gut yes",
      splenic: "An agile builder steered by gut sparks and sharp timing",
      ego: "A multi-track builder driven by sparks worth promising",
      self_projected: "A responsive builder finding next steps aloud",
      lunar: "A dynamic builder honoring unhurried perspective",
      mental: "A versatile builder sharpening plans with trusted voices",
    },
    generator: {
      emotional: "A steady builder whose best yes settles over an emotional wave",
      sacral: "A steady, life-giving builder steered by an unmistakable gut yes",
      splenic: "A grounded builder guided by calm, present-moment response",
      ego: "A steady builder fueled by devotion and kept promises",
      self_projected: "A patient builder finding direction through honest speech",
      lunar: "A reliable builder honoring steady cycles",
      mental: "A dedicated builder refining focus through clear company",
    },
    manifestor: {
      emotional: "An independent initiator who waits for calm before setting things in motion",
      sacral: "An independent initiator built to move in clean creative surges",
      splenic: "A bold initiator steered by quiet instinct in the moment",
      ego: "A decisive initiator powered by heart-backed willpower",
      self_projected: "A trailblazing initiator discovering momentum out loud",
      lunar: "A catalytic initiator honoring unhurried reflection",
      mental: "A visionary initiator sharpened by trusted sounding boards",
    },
    reflector: {
      emotional: "An open mirror sampling life over a full lunar cycle",
      sacral: "An open mirror tasting rooms slowly across each lunar month",
      splenic: "An open mirror attuned to subtle shifts across the lunar cycle",
      ego: "An open mirror guided by a full month of honest sampling",
      self_projected: "An open mirror hearing clarity unfold across a lunar month",
      lunar: "An open mirror whose clearest wisdom arrives across a full lunar cycle",
      mental: "An open mirror reflecting the health of each room over time",
    },
  },
  nl: {
    projector: {
      emotional: "Een scherpe gids die wacht op echte herkenning en emotionele rust",
      sacral: "Een scherpe gids met gevoel voor zuivere timing en uitnodiging",
      splenic: "Een opmerkzame gids die vaart op stil, direct instinct",
      ego: "Een gerichte gids die alleen kiest wat echt gedragen wordt",
      self_projected: "Een heldere gids die waarheid hoort in het juiste gesprek",
      lunar: "Een scherpe gids die patronen met geduld doorziet",
      mental: "Een heldere gids die richting vindt in gezonde ruimtes",
    },
    manifesting_generator: {
      emotional: "Een snelle bouwer op meerdere sporen die wacht tot gevoelens landen",
      sacral: "Een vlotte bouwer gedreven door een helder ja uit de buik",
      splenic: "Een wendbare bouwer gestuurd door directe vonken en scherpe timing",
      ego: "Een veelzijdige bouwer die alleen toezegt wat echt vuur geeft",
      self_projected: "Een alerte bouwer die volgende stappen hardop ontdekt",
      lunar: "Een levendige bouwer met oog voor rustig perspectief",
      mental: "Een flexibele bouwer die keuzes aanscherpt met vertrouwde stemmen",
    },
    generator: {
      emotional: "Een standvastige bouwer bij wie het beste ja rustig landt na de golf",
      sacral: "Een vaste, krachtige bouwer gestuurd door een onmiskenbaar buikgevoel",
      splenic: "Een gegronde bouwer geleid door kalme, directe reactie",
      ego: "Een betrouwbare bouwer gevoed door echte inzet en beloften",
      self_projected: "Een geduldige bouwer die richting hoort in eerlijk spreken",
      lunar: "Een stabiele bouwer met respect voor rustige cycli",
      mental: "Een toegewijde bouwer die focus verfijnt in goed gezelschap",
    },
    manifestor: {
      emotional: "Een zelfstandige starter die kalmte afwacht voordat iets in gang gaat",
      sacral: "Een onafhankelijke starter gebouwd voor krachtige creatieve golven",
      splenic: "Een daadkrachtige starter geleid door stil instinct in het moment",
      ego: "Een vastberaden starter aangedreven door oprechte wilskracht",
      self_projected: "Een baanbrekende starter die vaart al pratend ontdekt",
      lunar: "Een katalyserende starter die rustige reflectie respecteert",
      mental: "Een visionaire starter aangescherpt door vertrouwde klankborden",
    },
    reflector: {
      emotional: "Een open spiegel die het leven proeft over een volle maancyclus",
      sacral: "Een open spiegel die ruimtes rustig aftast door elke maand heen",
      splenic: "Een open spiegel met fijne antenne voor verschuivingen per maancyclus",
      ego: "Een open spiegel geleid door een volle maand eerlijk ervaren",
      self_projected: "Een open spiegel die helderheid al pratend hoort groeien",
      lunar: "Een open spiegel bij wie de helderste wijsheid komt na een volle maancyclus",
      mental: "Een open spiegel die de gezondheid van elke ruimte laat zien",
    },
  },
  es: {
    "projector": {
      "emotional": "Guía con enfoque que espera reconocimiento claro y calma emocional",
      "sacral": "Guía con enfoque, en sintonía con el momento justo y la invitación",
      "splenic": "Guía de mirada atenta que sigue un instinto sereno e inmediato",
      "ego": "Guía con enfoque que solo se compromete con lo que respaldan el corazón y la voluntad",
      "self_projected": "Guía con claridad que escucha la verdad en conversaciones de confianza",
      "lunar": "Guía con discernimiento que lee patrones a lo largo del tiempo",
      "mental": "Guía con lucidez que encuentra claridad en entornos saludables"
    },
    "manifesting_generator": {
      "emotional": "Quien construye con rapidez en varios frentes y decide cuando las emociones se asientan",
      "sacral": "Quien construye con agilidad y múltiples pasiones, desde un sí visceral honesto",
      "splenic": "Quien construye con agilidad, guiándose por chispas viscerales y sentido del momento",
      "ego": "Quien construye en varios frentes, siguiendo chispas que merecen una promesa",
      "self_projected": "Quien construye desde la respuesta y descubre en voz alta sus próximos pasos",
      "lunar": "Quien construye con dinamismo y respeta una perspectiva sin prisas",
      "mental": "Quien construye con versatilidad y afina sus planes junto a voces de confianza"
    },
    "generator": {
      "emotional": "Quien construye con constancia y deja madurar su mejor sí en una ola emocional",
      "sacral": "Quien construye con vitalidad y firmeza, desde un sí visceral inconfundible",
      "splenic": "Quien construye con arraigo, desde una respuesta serena en el momento presente",
      "ego": "Quien construye con entrega, sosteniendo sus promesas con voluntad sincera",
      "self_projected": "Quien construye con paciencia y encuentra su rumbo al hablar con honestidad",
      "lunar": "Quien construye con solidez y honra el ritmo de ciclos constantes",
      "mental": "Quien construye con dedicación y afina su enfoque en compañía clara"
    },
    "manifestor": {
      "emotional": "Quien inicia con independencia y espera la calma antes de poner todo en marcha",
      "sacral": "Quien inicia con independencia, en oleadas creativas limpias",
      "splenic": "Quien inicia con audacia, siguiendo un instinto sereno en el momento",
      "ego": "Quien inicia con decisión, con la fuerza de una voluntad respaldada por el corazón",
      "self_projected": "Quien inicia abriendo camino y descubre su impulso en voz alta",
      "lunar": "Quien inicia como fuerza catalizadora y honra la reflexión sin prisas",
      "mental": "Quien inicia con visión y afina sus ideas junto a personas de confianza"
    },
    "reflector": {
      "emotional": "Un espejo abierto que explora la vida a lo largo de un ciclo lunar completo",
      "sacral": "Un espejo abierto que percibe cada entorno con calma a través de cada mes lunar",
      "splenic": "Un espejo abierto en sintonía con cambios sutiles a lo largo del ciclo lunar",
      "ego": "Un espejo abierto que se guía por un mes completo de exploración honesta",
      "self_projected": "Un espejo abierto que escucha crecer la claridad durante un mes lunar",
      "lunar": "Un espejo abierto cuya sabiduría más clara llega tras un ciclo lunar completo",
      "mental": "Un espejo abierto que refleja la salud de cada entorno con el paso del tiempo"
    }
  },
};

const TYPE_BODY_SELF: Record<BundleLocale, Record<HdTypeId, string>> = {
  en: {
    projector:
      "You are built to read rooms and sharpen systems in short, focused bursts rather than constant output.",
    manifesting_generator:
      "You move fast across multiple lanes, learn through motion, and thrive when you honor a real spark and briefly inform before switching tracks.",
    generator:
      "You carry sustainable daily power when you spend energy on things that pull a genuine gut yes instead of obligations.",
    manifestor:
      "You are built to spark fresh starts in clean surges, resting between waves and informing those around you before moving.",
    reflector:
      "With all nine centers open, you read the true temperature of every room and flourish around steady, respectful company.",
  },
  nl: {
    projector:
      "Je bent gebouwd om ruimtes te lezen en systemen aan te scherpen in korte, gerichte pieken in plaats van constante output.",
    manifesting_generator:
      "Je beweegt snel over meerdere sporen, leert al doende en bloeit op zodra je een echte vonk volgt en kort informeert voor een wissel.",
    generator:
      "Je hebt duurzame dagelijkse kracht wanneer je energie gaat naar wat een echt buik-ja oproept in plaats van pure plicht.",
    manifestor:
      "Je bent gebouwd om nieuwe beweging te starten in krachtige golven, uit te rusten tussendoor en vooraf kort te informeren.",
    reflector:
      "Met alle negen centra open proef je feilloos de echte sfeer van elke ruimte en gedij je in rustig, respectvol gezelschap.",
  },
  es: {
    "projector": "Tu diseño está hecho para leer el ambiente y afinar sistemas en ráfagas breves y enfocadas, más que en un ritmo constante.",
    "manifesting_generator": "Avanzas rápido por varios carriles, aprendes en movimiento y floreces cuando honras una chispa real e informas brevemente antes de cambiar de rumbo.",
    "generator": "Tienes una energía diaria sostenible cuando la dedicas a lo que despierta un sí visceral genuino, en lugar de actuar solo por obligación.",
    "manifestor": "Tu diseño está hecho para abrir nuevos comienzos en oleadas limpias, descansar entre ciclos e informar a quienes te rodean antes de avanzar.",
    "reflector": "Con los nueve centros abiertos, captas la temperatura real de cada entorno y floreces en una compañía serena y respetuosa."
  },
};

const TYPE_BODY_OTHER: Record<BundleLocale, Record<HdTypeId, string>> = {
  en: {
    projector:
      "{name} is built to read rooms and sharpen systems in short, focused bursts rather than constant output.",
    manifesting_generator:
      "{name} moves fast across multiple lanes, learns through motion, and thrives when honoring a real spark and briefly informing before switching tracks.",
    generator:
      "{name} carries sustainable daily power when spending energy on what pulls a genuine gut yes instead of pure obligation.",
    manifestor:
      "{name} is built to spark fresh starts in clean surges, resting between waves and informing others before moving.",
    reflector:
      "With all nine centers open, {name} reads the true temperature of every room and flourishes around steady, respectful company.",
  },
  nl: {
    projector:
      "{name} is gebouwd om ruimtes te lezen en systemen aan te scherpen in korte, gerichte pieken in plaats van constante output.",
    manifesting_generator:
      "{name} beweegt snel over meerdere sporen, leert al doende en bloeit op bij een echte vonk met een korte melding voor een wissel.",
    generator:
      "{name} heeft duurzame dagelijkse kracht wanneer energie gaat naar wat echt past in plaats van pure plicht.",
    manifestor:
      "{name} is gebouwd om nieuwe beweging te starten in krachtige golven, rust te nemen tussendoor en vooraf kort te informeren.",
    reflector:
      "Met alle negen centra open proeft {name} feilloos de echte sfeer van elke ruimte en gedijt {name} in rustig, respectvol gezelschap.",
  },
  es: {
    "projector": "El diseño de {name} está hecho para leer el ambiente y afinar sistemas en ráfagas breves y enfocadas, más que en un ritmo constante.",
    "manifesting_generator": "{name} avanza rápido por varios carriles, aprende en movimiento y florece cuando honra una chispa real e informa brevemente antes de cambiar de rumbo.",
    "generator": "{name} tiene una energía diaria sostenible cuando la dedica a lo que despierta un sí visceral genuino, en lugar de actuar solo por obligación.",
    "manifestor": "El diseño de {name} está hecho para abrir nuevos comienzos en oleadas limpias, descansar entre ciclos e informar a quienes le rodean antes de avanzar.",
    "reflector": "Con los nueve centros abiertos, {name} capta la temperatura real de cada entorno y florece en una compañía serena y respetuosa."
  },
};

const AUTH_BODY_SELF: Record<BundleLocale, Record<AuthorityId, string>> = {
  en: {
    emotional:
      "Because feelings move in a wave, big decisions clarify over a day or two instead of in the rush of the moment.",
    sacral:
      "Your clearest answer arrives right away as a physical pull or quiet drop in the gut, before the mind argues.",
    splenic:
      "Your clearest signal is a quiet, instant sense of safety and timing that does not shout twice.",
    ego:
      "Your true yes aligns with what your heart honestly wants and has the willpower to sustain.",
    self_projected:
      "Clarity lands when you hear yourself speak openly with trusted listeners, not by forcing silent debate.",
    lunar:
      "Major choices ripen across roughly 28 days of sampling perspectives in different places and company.",
    mental:
      "Outer clarity grows when you talk big questions through aloud inside supportive, healthy rooms.",
  },
  nl: {
    emotional:
      "Omdat gevoelens in een golf bewegen, worden grote keuzes helder over een dag of twee in plaats van op het heetst van de strijd.",
    sacral:
      "Je helderste antwoord komt direct als een fysieke trek of rustige rem in de buik, voordat het hoofd gaat rekenen.",
    splenic:
      "Je helderste signaal is een stil, direct gevoel voor veiligheid en timing dat maar één keer fluistert.",
    ego:
      "Een echt ja klopt met wat je hart oprecht wil en duurzaam kan dragen.",
    self_projected:
      "Helderheid landt zodra je jezelf hoort spreken in vertrouwd gezelschap, niet door stil te piekeren.",
    lunar:
      "Grote keuzes rijpen over ongeveer 28 dagen waarin je verschillende ruimtes en gesprekken proeft.",
    mental:
      "Helderheid groeit wanneer je grote vragen hardop verkent in fijne, gezonde ruimtes.",
  },
  es: {
    "emotional": "Como las emociones se mueven en oleadas, las grandes decisiones se aclaran en uno o dos días, no en la prisa del momento.",
    "sacral": "Tu respuesta más clara llega al instante como una atracción física o una calma firme en el centro visceral, antes de que la mente discuta.",
    "splenic": "Tu señal más clara es una sensación serena e instantánea de seguridad y oportunidad que no repite el aviso dos veces.",
    "ego": "Tu sí genuino se alinea con lo que tu corazón desea de verdad y tiene la voluntad de sostener.",
    "self_projected": "La claridad llega al escucharte hablar con franqueza junto a personas de confianza, no al forzar un debate en silencio.",
    "lunar": "Las decisiones importantes maduran en unos 28 días, mientras pruebas distintas perspectivas en lugares y compañías diferentes.",
    "mental": "La claridad exterior crece cuando conversas en voz alta sobre las grandes preguntas en entornos saludables y de apoyo."
  },
};

const AUTH_BODY_OTHER: Record<BundleLocale, Record<AuthorityId, string>> = {
  en: {
    emotional:
      "Because feelings move in a wave, big decisions clarify for {name} over a day or two instead of on the spot.",
    sacral:
      "The clearest answer for {name} arrives right away as a physical pull or quiet drop in the gut, before mental debate.",
    splenic:
      "The clearest signal for {name} is a quiet, instant sense of safety and timing that does not shout twice.",
    ego:
      "{name}'s true yes aligns with what is genuinely wanted and sustainable to keep.",
    self_projected:
      "Clarity lands when {name} hears ideas spoken aloud with trusted listeners, not under pressure to decide silently.",
    lunar:
      "Major choices ripen for {name} across roughly 28 days of sampling perspectives in different rooms.",
    mental:
      "Clarity grows when {name} talks big questions through aloud inside supportive, healthy spaces.",
  },
  nl: {
    emotional:
      "Omdat gevoelens in een golf bewegen, worden grote keuzes voor {name} helder over een dag of twee in plaats van direct.",
    sacral:
      "Het helderste antwoord voor {name} komt direct als een fysieke trek of rem in de buik, nog voor het hoofd begint.",
    splenic:
      "Het helderste signaal voor {name} is een stil, direct gevoel voor veiligheid en timing dat maar één keer klinkt.",
    ego:
      "Een echt ja klopt voor {name} met wat oprecht gewenst is en vol te houden blijft.",
    self_projected:
      "Helderheid landt zodra {name} zichzelf hoort spreken met vertrouwde luisteraars, niet onder stille druk.",
    lunar:
      "Grote keuzes rijpen voor {name} over ongeveer 28 dagen waarin verschillende ruimtes worden geproefd.",
    mental:
      "Helderheid groeit wanneer {name} grote vragen hardop verkent in fijne, gezonde ruimtes.",
  },
  es: {
    "emotional": "Como las emociones se mueven en oleadas, las grandes decisiones se aclaran para {name} en uno o dos días, no en el instante.",
    "sacral": "La respuesta más clara para {name} llega al instante como una atracción física o una calma firme en el centro visceral, antes del debate mental.",
    "splenic": "La señal más clara para {name} es una sensación serena e instantánea de seguridad y oportunidad que no repite el aviso dos veces.",
    "ego": "El sí genuino de {name} se alinea con lo que desea de verdad y puede sostener en el tiempo.",
    "self_projected": "La claridad llega cuando {name} escucha sus propias ideas en voz alta junto a personas de confianza, sin presión para decidir en silencio.",
    "lunar": "Las decisiones importantes maduran para {name} en unos 28 días, al explorar distintas perspectivas en diferentes entornos.",
    "mental": "La claridad crece cuando {name} conversa en voz alta sobre las grandes preguntas en espacios saludables y de apoyo."
  },
};

function definitionSentence(
  defId: DefinitionId,
  joiningCount: number,
  locale: BundleLocale,
  name: string,
): string {
  if (locale === "es") {
    if (!name) {
      if (defId === "single") {
        return "Tus centros definidos se conectan en un solo flujo continuo, manteniendo estable tu ritmo interno incluso a solas.";
      }
      if (defId === "none") {
        return "Sin canales fijos que marquen un único estado, los lugares sanos y la paciencia en los tiempos hacen el trabajo principal.";
      }
      if (defId === "triple_split" || defId === "quadruple_split") {
        return "Tu energía definida corre en varias islas separadas, así que cambiar de ambiente y moverte un poco ayuda a que todo se conecte.";
      }
      if (joiningCount === 1) {
        return "Tu definición partida separa dos zonas de tu energía; 1 puerta puente explica por qué la persona o el día adecuados hacen que todo encaje.";
      }
      if (joiningCount > 1) {
        return `Tu definición partida separa dos zonas de tu energía; ${joiningCount} puertas puente explican por qué las personas adecuadas hacen que todo encaje.`;
      }
      return "Tu definición partida separa dos zonas de tu energía, y por eso la compañía adecuada ayuda a que todo encaje en su lugar.";
    }
    if (defId === "single") {
      return `Los centros definidos de ${name} se conectan en un solo flujo continuo, manteniendo estable su ritmo interno incluso a solas.`;
    }
    if (defId === "none") {
      return `Sin canales fijos que marquen un único estado, los lugares sanos y la paciencia en los tiempos hacen el trabajo principal para ${name}.`;
    }
    if (defId === "triple_split" || defId === "quadruple_split") {
      return `La energía definida de ${name} corre en varias islas separadas, así que cambiar de ambiente y moverse un poco ayuda a que todo se conecte.`;
    }
    if (joiningCount === 1) {
      return `La definición partida de ${name} separa dos zonas de su energía; 1 puerta puente explica por qué la persona o el día adecuados hacen que todo encaje.`;
    }
    if (joiningCount > 1) {
      return `La definición partida de ${name} separa dos zonas de su energía; ${joiningCount} puertas puente explican por qué las personas adecuadas hacen que todo encaje.`;
    }
    return `La definición partida de ${name} separa dos zonas de su energía, y por eso la compañía adecuada ayuda a que todo encaje en su lugar.`;
  }

  if (locale === "nl") {
    if (!name) {
      if (defId === "single") {
        return "Je vaste centra lopen als één vloeiend geheel, waardoor je tempo ook alleen stabiel aanvoelt.";
      }
      if (defId === "none") {
        return "Geen vast kanaal zet je op één spoor: de juiste mensen en plekken vormen het kompas.";
      }
      if (defId === "triple_split" || defId === "quadruple_split") {
        return "Je vaste energie loopt in meerdere eilandjes, waardoor wandelen of tijd tussen verschillende mensen alles laat doorstromen.";
      }
      if (joiningCount === 1) {
        return "Je gespleten definitie houdt twee delen van je energie apart; één brugpoort verklaart waarom de juiste ander alles laat samenvallen.";
      }
      if (joiningCount > 1) {
        return `Je gespleten definitie houdt twee delen van je energie apart; ${joiningCount} brugpoorten verklaren waarom de juiste mensen alles laten samenvallen.`;
      }
      return "Je gespleten definitie houdt twee delen van je energie apart, waardoor het juiste gezelschap alles soepel laat samenvallen.";
    }
    if (defId === "single") {
      return `De vaste centra van ${name} lopen als één vloeiend geheel, waardoor het eigen ritme ook alleen stabiel voelt.`;
    }
    if (defId === "none") {
      return `Geen vast kanaal zet ${name} op één spoor: de juiste mensen en plekken vormen het kompas.`;
    }
    if (defId === "triple_split" || defId === "quadruple_split") {
      return `De vaste energie van ${name} loopt in meerdere eilandjes, waardoor afwisseling en ruimte tussen mensen helpen alles te laten stromen.`;
    }
    if (joiningCount === 1) {
      return `De gespleten definitie van ${name} houdt twee delen apart; één brugpoort verklaart waarom de juiste ander alles laat samenvallen.`;
    }
    if (joiningCount > 1) {
      return `De gespleten definitie van ${name} houdt twee delen apart; ${joiningCount} brugpoorten verklaren waarom de juiste mensen alles laten samenvallen.`;
    }
    return `De gespleten definitie van ${name} houdt twee delen apart, waardoor passend gezelschap alles soepel laat samenvallen.`;
  }

  if (!name) {
    if (defId === "single") {
      return "Your defined centers link into one continuous flow, keeping your internal rhythm steady even solo.";
    }
    if (defId === "none") {
      return "With no fixed channels locking in one mood, healthy places and patient timing do the heavy lifting.";
    }
    if (defId === "triple_split" || defId === "quadruple_split") {
      return "Your defined energy runs in several distinct islands, so varied rooms and light movement help everything connect.";
    }
    if (joiningCount === 1) {
      return "Your split links two separate areas of wiring, with 1 joining gate showing why the right person or day can make everything click.";
    }
    if (joiningCount > 1) {
      return `Your split links two separate areas of wiring, with ${joiningCount} joining gates showing why the right people can make everything click.`;
    }
    return "Your split links two separate areas of wiring, which is why the right partner or friend can make everything click into place.";
  }

  if (defId === "single") {
    return `${name}'s defined centers link into one continuous flow, keeping their internal rhythm steady even solo.`;
  }
  if (defId === "none") {
    return `With no fixed channels locking in one mood, healthy places and patient timing do the heavy lifting for ${name}.`;
  }
  if (defId === "triple_split" || defId === "quadruple_split") {
    return `${name}'s defined energy runs in several distinct islands, so varied rooms and light movement help everything connect.`;
  }
  if (joiningCount === 1) {
    return `${name}'s split keeps two areas of wiring separate, with 1 joining gate showing why the right person or day makes everything click.`;
  }
  if (joiningCount > 1) {
    return `${name}'s split keeps two areas of wiring separate, with ${joiningCount} joining gates showing why the right people make everything click.`;
  }
  return `${name}'s split keeps two areas of wiring separate, which is why the right company helps everything click into place.`;
}

export function buildChartSynthesis(input: ChartSynthesisInput): ChartSynthesis {
  const bLoc = bundleLocale(input.locale);
  const name = (input.personName || "").trim();
  const typeId = normalizeType(input.typeKey);
  const authId = normalizeAuthority(input.authorityStr);
  const defId = normalizeDefinition(input.definitionStr);

  const kicker = name
    ? bLoc === "es"
      ? `Cómo funciona en conjunto la carta de ${name}`
      : bLoc === "nl"
        ? `Hoe de chart van ${name} samenwerkt`
        : `How ${name}'s chart works together`
    : bLoc === "es"
      ? "Cómo funciona en conjunto tu carta"
      : bLoc === "nl"
        ? "Hoe je chart samenwerkt"
        : "How your chart works together";

  const headline = HEADLINES[bLoc][typeId][authId];
  const typeSentence = name
    ? subName(TYPE_BODY_OTHER[bLoc][typeId], name)
    : TYPE_BODY_SELF[bLoc][typeId];
  const authSentence = name
    ? subName(AUTH_BODY_OTHER[bLoc][authId], name)
    : AUTH_BODY_SELF[bLoc][authId];
  const defSentence = definitionSentence(defId, input.joiningCount, bLoc, name);

  return {
    kicker,
    headline,
    body: `${typeSentence} ${authSentence} ${defSentence}`,
    compass: typeCompassInfo(input.typeKey, input.locale, name || undefined),
    keyOpenCenter: pickKeyOpenCenter(input.definedCenters),
  };
}
