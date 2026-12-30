/**
 * Shared 64-gate meanings for Deep dive Incarnation Cross.
 * Short names stay English. Each locale has one locked sentence.
 * Other-person charts still use these you/je sentences.
 */
import type { Locale } from "@/lib/i18n/types";

export type CrossGateMeaning = {
  gate: number;
  shortName: string;
  en: string;
  nl: string;
};

export const CROSS_GATE_MEANINGS: readonly CrossGateMeaning[] = [
  {
    gate: 1,
    shortName: "Self-Expression",
    en: "This gate is about self-expression: finding the courage to show who you are, even when the room is quiet.",
    nl: "Deze poort gaat over zelfexpressie: de moed vinden om te laten zien wie je bent, ook wanneer de kamer stil is.",
  },
  {
    gate: 2,
    shortName: "Direction of the Self",
    en: "This gate is about direction: knowing which way is yours, and taking the next step that way.",
    nl: "Deze poort gaat over richting: weten welke weg van jou is en de volgende stap die kant op zetten.",
  },
  {
    gate: 3,
    shortName: "Ordering",
    en: "This gate is about ordering: bringing something new into a shape that others can follow.",
    nl: "Deze poort gaat over ordenen: iets nieuws in een vorm brengen die anderen kunnen volgen.",
  },
  {
    gate: 4,
    shortName: "Formulization",
    en: "This gate is about answers: turning a puzzle over until a clear solution shows up.",
    nl: "Deze poort gaat over antwoorden: een puzzel blijven omdraaien tot er een heldere oplossing verschijnt.",
  },
  {
    gate: 5,
    shortName: "Fixed Patterns",
    en: "This gate is about rhythm: keeping a steady pattern so life has somewhere to land.",
    nl: "Deze poort gaat over ritme: een vast patroon aanhouden zodat het leven ergens kan landen.",
  },
  {
    gate: 6,
    shortName: "Friction",
    en: "This gate is about friction: the heat that rises when feelings meet, and what that heat can clear.",
    nl: "Deze poort gaat over wrijving: de hitte die opkomt wanneer gevoelens elkaar raken en wat die hitte kan opruimen.",
  },
  {
    gate: 7,
    shortName: "Role of the Self",
    en: "This gate is about leading by example: taking a role others can trust and follow.",
    nl: "Deze poort gaat over het goede voorbeeld geven: een rol innemen die anderen kunnen vertrouwen en volgen.",
  },
  {
    gate: 8,
    shortName: "Contribution",
    en: "This gate is about contribution: making what is yours and offering it into the shared field.",
    nl: "Deze poort gaat over bijdragen: maken wat van jou is en het in het gedeelde veld aanbieden.",
  },
  {
    gate: 9,
    shortName: "Focus",
    en: "This gate is about focus: staying with one small thing long enough for it to matter.",
    nl: "Deze poort gaat over focus: lang genoeg bij een klein ding blijven zodat het ertoe doet.",
  },
  {
    gate: 10,
    shortName: "Behavior of the Self",
    en: "This gate is about behavior: living your truth in how you move through ordinary days.",
    nl: "Deze poort gaat over gedrag: je waarheid leven in hoe je door gewone dagen beweegt.",
  },
  {
    gate: 11,
    shortName: "Ideas",
    en: "This gate is about ideas: holding a vision long enough for it to become something real.",
    nl: "Deze poort gaat over ideeën: een visie lang genoeg vasthouden tot die iets echts wordt.",
  },
  {
    gate: 12,
    shortName: "Caution",
    en: "This gate is about caution: knowing when to speak, and when silence is the wiser move.",
    nl: "Deze poort gaat over voorzichtigheid: weten wanneer je spreekt en wanneer stilte de wijzere zet is.",
  },
  {
    gate: 13,
    shortName: "The Listener",
    en: "This gate is about listening: being the one who hears a story through to the end.",
    nl: "Deze poort gaat over luisteren: degene zijn die een verhaal tot het eind hoort.",
  },
  {
    gate: 14,
    shortName: "Power Skills",
    en: "This gate is about praktische kracht: putting energy into work that creates real value.",
    nl: "Deze poort gaat over praktische kracht: energie steken in werk dat echte waarde schept.",
  },
  {
    gate: 15,
    shortName: "Extremes",
    en: "This gate is about extremes: ranging wide in pace and mood, and still belonging.",
    nl: "Deze poort gaat over extremen: wijd uiteenlopen in tempo en stemming en toch erbij horen.",
  },
  {
    gate: 16,
    shortName: "Skills",
    en: "This gate is about skills: the enthusiasm to practice, and to bring what you know out into the world.",
    nl: "Deze poort gaat over vaardigheden: het enthousiasme om te oefenen en om wat je weet de wereld in te brengen.",
  },
  {
    gate: 17,
    shortName: "Opinions",
    en: "This gate is about opinions: seeing a pattern and naming what you think is true.",
    nl: "Deze poort gaat over meningen: een patroon zien en benoemen wat jij denkt dat waar is.",
  },
  {
    gate: 18,
    shortName: "Correction",
    en: "This gate is about correction: spotting what is off and bringing it back into health.",
    nl: "Deze poort gaat over correctie: zien wat scheef zit en het terugbrengen naar gezondheid.",
  },
  {
    gate: 19,
    shortName: "Wanting",
    en: "This gate is about wanting: sensing a need early, before it has words.",
    nl: "Deze poort gaat over verlangen: een behoefte vroeg voelen, nog voordat die woorden heeft.",
  },
  {
    gate: 20,
    shortName: "The Now",
    en: "This gate is about the now: saying and doing what is true in this exact moment.",
    nl: "Deze poort gaat over het nu: zeggen en doen wat waar is in dit precieze moment.",
  },
  {
    gate: 21,
    shortName: "The Hunter",
    en: "This gate is about control: knowing what is worth claiming, and guarding it well.",
    nl: "Deze poort gaat over controle: weten wat het waard is om te claimen en het goed bewaken.",
  },
  {
    gate: 22,
    shortName: "Openness",
    en: "This gate is about openness: letting grace in, and sharing it when the mood is right.",
    nl: "Deze poort gaat over openheid: sierlijkheid en mildheid binnenlaten en die delen wanneer de stemming klopt.",
  },
  {
    gate: 23,
    shortName: "Assimilation",
    en: "This gate is about assimilation: boiling something complex down to a simple truth.",
    nl: "Deze poort gaat over assimilatie: iets ingewikkelds terugbrengen tot een eenvoudige waarheid.",
  },
  {
    gate: 24,
    shortName: "Rationalization",
    en: "This gate is about rationalization: returning to a question until the mind finds peace.",
    nl: "Deze poort gaat over rationalisatie: bij een vraag terugkomen tot de geest rust vindt.",
  },
  {
    gate: 25,
    shortName: "Spirit of the Self",
    en: "This gate is about love of life: meeting the world with a warm, open heart.",
    nl: "Deze poort gaat over liefde voor het leven: de wereld ontmoeten met een warm, open hart.",
  },
  {
    gate: 26,
    shortName: "The Trickster",
    en: "This gate is about the speelse dwarsligger: using memory and charm to get the best deal.",
    nl: "Deze poort gaat over de speelse dwarsligger: geheugen en charme gebruiken om de beste deal te krijgen.",
  },
  {
    gate: 27,
    shortName: "Caring",
    en: "This gate is about caring: feeding and protecting what is in your charge.",
    nl: "Deze poort gaat over zorgen: voeden en beschermen wat onder jouw hoede is.",
  },
  {
    gate: 28,
    shortName: "The Game Player",
    en: "This gate is about the game: finding meaning in risk, and playing it with your eyes open.",
    nl: "Deze poort gaat over het spel: betekenis vinden in risico en het met open ogen spelen.",
  },
  {
    gate: 29,
    shortName: "Perseverance",
    en: "This gate is about perseverance: saying yes, and staying with that yes through the cycle.",
    nl: "Deze poort gaat over doorzetten: ja zeggen en bij dat ja blijven tot de cyclus rond is.",
  },
  {
    gate: 30,
    shortName: "Recognition of Feelings",
    en: "This gate is about feelings: recognizing desire when it rises, and letting it be felt.",
    nl: "Deze poort gaat over gevoelens: verlangen herkennen wanneer het opkomt en er ruimte aan geven.",
  },
  {
    gate: 31,
    shortName: "Leading",
    en: "This gate is about leading: speaking for the group when the group is ready to hear it.",
    nl: "Deze poort gaat over leiden: voor de groep spreken wanneer de groep klaar is om te horen.",
  },
  {
    gate: 32,
    shortName: "Continuity",
    en: "This gate is about continuity: sensing what will last, and what will not.",
    nl: "Deze poort gaat over continuïteit: voelen wat blijft en wat niet.",
  },
  {
    gate: 33,
    shortName: "Privacy",
    en: "This gate is about privacy: stepping back to remember, then sharing the story when it is time.",
    nl: "Deze poort gaat over privacy: terugstappen om te herinneren en het verhaal delen wanneer het tijd is.",
  },
  {
    gate: 34,
    shortName: "Power",
    en: "This gate is about power: pure life force that moves when it is time to act.",
    nl: "Deze poort gaat over power: pure levenskracht die beweegt wanneer het tijd is om te handelen.",
  },
  {
    gate: 35,
    shortName: "Change",
    en: "This gate is about change: collecting experiences so life stays fresh.",
    nl: "Deze poort gaat over verandering: ervaringen verzamelen zodat het leven fris blijft.",
  },
  {
    gate: 36,
    shortName: "Crisis",
    en: "This gate is about crisis: finding emotional wisdom in the middle of the storm.",
    nl: "Deze poort gaat over crisis: emotionele wijsheid vinden midden in de storm.",
  },
  {
    gate: 37,
    shortName: "Friendship",
    en: "This gate is about friendship: building the deals and bonds that hold a community.",
    nl: "Deze poort gaat over vriendschap: de afspraken en banden bouwen die een gemeenschap dragen.",
  },
  {
    gate: 38,
    shortName: "The Fighter",
    en: "This gate is about fighting for purpose: standing up for what feels worth the struggle.",
    nl: "Deze poort gaat over vechten voor purpose: opkomen voor wat de strijd waard voelt.",
  },
  {
    gate: 39,
    shortName: "Provocation",
    en: "This gate is about provocation: poking what is stuck so levenslust can move again.",
    nl: "Deze poort gaat over provocatie: aansporen wat vastzit zodat levenslust weer kan bewegen.",
  },
  {
    gate: 40,
    shortName: "Aloneness",
    en: "This gate is about aloneness: knowing when to give, and when to rest alone.",
    nl: "Deze poort gaat over alleen zijn: weten wanneer je geeft en wanneer je alleen rust.",
  },
  {
    gate: 41,
    shortName: "Contraction",
    en: "This gate is about contraction: holding a hunger that starts a new story.",
    nl: "Deze poort gaat over samentrekking: een honger vasthouden die een nieuw verhaal start.",
  },
  {
    gate: 42,
    shortName: "Increase",
    en: "This gate is about increase: staying through a cycle until the growth is complete.",
    nl: "Deze poort gaat over toename: door een cyclus heen blijven tot de groei compleet is.",
  },
  {
    gate: 43,
    shortName: "Insight",
    en: "This gate is about insight: a sudden knowing that arrives ready-made.",
    nl: "Deze poort gaat over inzicht: een plotseling weten dat kant-en-klaar aankomt.",
  },
  {
    gate: 44,
    shortName: "Alertness",
    en: "This gate is about alertness: smelling what is coming in the pattern of the past.",
    nl: "Deze poort gaat over alertheid: ruiken wat eraan komt in het patroon van het verleden.",
  },
  {
    gate: 45,
    shortName: "The Gatherer",
    en: "This gate is about gathering: holding the resources of the tribe and sharing them with care.",
    nl: "Deze poort gaat over verzamelen: de middelen van de stam vasthouden en ze met zorg delen.",
  },
  {
    gate: 46,
    shortName: "Determination of the Self",
    en: "This gate is about determination: being in the right place, where the body can succeed.",
    nl: "Deze poort gaat over vastberadenheid: op de juiste plek zijn, waar het lichaam kan slagen.",
  },
  {
    gate: 47,
    shortName: "Realization",
    en: "This gate is about realization: making sense of pressure until an epiphany lands.",
    nl: "Deze poort gaat over besef: druk begrijpelijk maken tot er een inzicht landt.",
  },
  {
    gate: 48,
    shortName: "Depth",
    en: "This gate is about depth: building skill in the dark until the solution is ready.",
    nl: "Deze poort gaat over diepte: vaardigheid in het donker opbouwen tot de oplossing klaar is.",
  },
  {
    gate: 49,
    shortName: "Principles",
    en: "This gate is about principles: knowing what you will stand for, and what you will refuse.",
    nl: "Deze poort gaat over principes: weten waar je voor staat en wat je weigert.",
  },
  {
    gate: 50,
    shortName: "Values",
    en: "This gate is about values: guarding the rules that keep a community healthy.",
    nl: "Deze poort gaat over waarden: de regels bewaken die een gemeenschap gezond houden.",
  },
  {
    gate: 51,
    shortName: "Shock",
    en: "This gate is about schok: the jolt that wakes courage, in you or in others.",
    nl: "Deze poort gaat over schok: de schok die moed wekt, in jou of in anderen.",
  },
  {
    gate: 52,
    shortName: "Stillness",
    en: "This gate is about stillness: sitting long enough for the next move to become obvious.",
    nl: "Deze poort gaat over stilte: lang genoeg zitten tot de volgende zet vanzelf duidelijk wordt.",
  },
  {
    gate: 53,
    shortName: "Beginnings",
    en: "This gate is about beginnings: starting a cycle, and knowing it will ask for follow-through.",
    nl: "Deze poort gaat over begin: een cyclus starten en weten dat die om doorzetting zal vragen.",
  },
  {
    gate: 54,
    shortName: "Ambition",
    en: "This gate is about ambition: the drijfveer to rise, and to transform the material world.",
    nl: "Deze poort gaat over ambitie: de drijfveer om te stijgen en de materiële wereld te veranderen.",
  },
  {
    gate: 55,
    shortName: "Spirit",
    en: "This gate is about levenslust: the changing mood that tells you when life feels full, and when it does not.",
    nl: "Deze poort gaat over levenslust: de wisselende stemming die je vertelt wanneer het leven vol voelt en wanneer niet.",
  },
  {
    gate: 56,
    shortName: "Stimulation",
    en: "This gate is about stimulation: telling the story that keeps life interesting.",
    nl: "Deze poort gaat over stimulatie: het verhaal vertellen dat het leven interessant houdt.",
  },
  {
    gate: 57,
    shortName: "Intuitive Clarity",
    en: "This gate is about intuitive clarity: the body's sharp alert in the present moment.",
    nl: "Deze poort gaat over intuïtieve helderheid: de scherpe alertheid van het lichaam in het huidige moment.",
  },
  {
    gate: 58,
    shortName: "Joy",
    en: "This gate is about joy: the spark that wants life to feel better than it does.",
    nl: "Deze poort gaat over vreugde: de vonk die wil dat het leven dieper voelt dan het doet.",
  },
  {
    gate: 59,
    shortName: "Sexuality",
    en: "This gate is about closeness: the life force that wants to meet another person and take the wall down between you.",
    nl: "Deze poort gaat over nabijheid: de levenskracht die een ander mens wil ontmoeten en de muur tussen jullie wil laten zakken.",
  },
  {
    gate: 60,
    shortName: "Limitation",
    en: "This gate is about limitation: accepting the wall, and finding the pulse inside it.",
    nl: "Deze poort gaat over beperking: de muur aanvaarden en de puls erin vinden.",
  },
  {
    gate: 61,
    shortName: "Mystery",
    en: "This gate is about mystery: living with the question that has no ordinary answer.",
    nl: "Deze poort gaat over mysterie: leven met de vraag die geen gewoon antwoord heeft.",
  },
  {
    gate: 62,
    shortName: "Details",
    en: "This gate is about details: naming the small facts so the big picture can stand.",
    nl: "Deze poort gaat over details: de kleine feiten benoemen zodat het grote plaatje kan staan.",
  },
  {
    gate: 63,
    shortName: "Doubt",
    en: "This gate is about doubt: questioning until a pattern is proven, or released.",
    nl: "Deze poort gaat over twijfel: vragen stellen tot een patroon bewezen is, of losgelaten.",
  },
  {
    gate: 64,
    shortName: "Confusion",
    en: "This gate is about confusion: sitting in the fog until the pieces fall into order.",
    nl: "Deze poort gaat over verwarring: in de mist zitten tot de stukken op hun plek vallen.",
  },
];

const BY_GATE = new Map(CROSS_GATE_MEANINGS.map((row) => [row.gate, row]));

export function crossGateMeaning(gate: number): CrossGateMeaning {
  const row = BY_GATE.get(gate);
  if (!row) {
    throw new Error(`Missing Incarnation Cross gate meaning for gate ${gate}`);
  }
  return row;
}

export function crossGateMeaningSentence(gate: number, locale: Locale): string {
  return crossGateMeaning(gate)[locale];
}
