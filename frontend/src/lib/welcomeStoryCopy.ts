import type { CenterKey } from "@/lib/hdCore";
import type { Locale } from "@/lib/i18n/types";

export type WelcomeStorySlide = 0 | 1 | 2;

type BundleLocale = "en" | "nl" | "es";
export type HdTypeId = "projector" | "manifesting_generator" | "generator" | "manifestor" | "reflector";
export type AuthorityId =
  | "emotional"
  | "sacral"
  | "splenic"
  | "ego"
  | "self_projected"
  | "lunar"
  | "mental";

export type WelcomeStoryInput = {
  typeKey: string;
  authorityStr: string;
  definedCenters: readonly string[];
  locale: Locale | "es";
};

export type WelcomeStoryModel = {
  typeId: HdTypeId;
  authorityId: AuthorityId;
  auraLine: string;
  strategyAction: string;
  compassTip: string;
  compass: {
    inFlowLabel: string;
    inFlowDesc: string;
    offTrackLabel: string;
    offTrackDesc: string;
  };
  decisionTitle: string;
  decisionBody: string;
  testThisWeek: string;
  keyOpenCenter: CenterKey;
  defCount: number;
  openCount: number;
};

const KEY_OPEN_CENTER_PRIORITY: readonly CenterKey[] = [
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

const CANONICAL_CENTERS = new Set<CenterKey>(KEY_OPEN_CENTER_PRIORITY);

function normWelcomeCenter(raw: string): CenterKey | null {
  const cleaned = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (cleaned === "head" || cleaned === "crown" || cleaned === "cabeza") return "Head";
  if (cleaned === "ajna") return "Ajna";
  if (cleaned === "throat" || cleaned === "garganta") return "Throat";
  if (cleaned === "g" || cleaned === "g_center" || cleaned === "centro_g" || cleaned === "self" || cleaned === "identity") return "G";
  if (cleaned === "heart" || cleaned === "ego" || cleaned === "will" || cleaned === "corazon" || cleaned === "corazón") return "Heart";
  if (cleaned === "sacral") return "Sacral";
  if (cleaned === "solar_plexus" || cleaned === "solarplexus" || cleaned === "plexo_solar" || cleaned === "emotional") {
    return "Solar_Plexus";
  }
  if (cleaned === "spleen" || cleaned === "splenic" || cleaned === "bazo") return "Spleen";
  if (cleaned === "root" || cleaned === "raiz" || cleaned === "raíz") return "Root";
  return null;
}

function bundleLocale(locale: Locale | "es"): BundleLocale {
  if (locale === "nl") return "nl";
  if (locale === "es") return "es";
  return "en";
}

function normalizeType(typeName: string): HdTypeId {
  const lower = typeName.trim().toLowerCase();
  if (lower.includes("manifesting generator") || lower.includes("generador manifestante")) return "manifesting_generator";
  if (lower.includes("generator") || lower.includes("generador")) return "generator";
  if (lower.includes("manifestor") || lower.includes("manifestador")) return "manifestor";
  if (lower.includes("reflector")) return "reflector";
  return "projector";
}

function normalizeAuthority(authority: string): AuthorityId {
  const lower = authority.trim().toLowerCase();
  if (lower.includes("emotional") || lower.includes("solar plexus") || lower.includes("plexo solar")) return "emotional";
  if (lower.includes("sacral")) return "sacral";
  if (lower.includes("splenic") || lower.includes("spleen") || lower.includes("esplén") || lower.includes("bazo")) return "splenic";
  if (lower.includes("ego") || lower.includes("heart") || lower.includes("coraz")) return "ego";
  if (lower.includes("self-projected") || lower.includes("self projected") || lower.includes("autoproyect")) return "self_projected";
  if (lower.includes("lunar") || lower === "none") return "lunar";
  if (lower.includes("mental") || lower.includes("environment") || lower.includes("outer") || lower.includes("entorno")) {
    return "mental";
  }
  return "emotional";
}

type TypeWelcomeEntry = {
  auraLine: string;
  strategyAction: string;
  compassTip: string;
  inFlowLabel: string;
  inFlowDesc: string;
  offTrackLabel: string;
  offTrackDesc: string;
};

const TYPE_WELCOME_COPY: Record<BundleLocale, Record<HdTypeId, TypeWelcomeEntry>> = {
  en: {
    projector: {
      auraLine: "You read people and systems deeply. Your energy is focused and wise, built for guiding rather than grinding all day.",
      strategyAction: "Share your best insight where you are recognized and asked in. Protect your energy when nobody invited your take.",
      compassTip: "Notice one moment today where waiting to be asked saves your energy for the right room.",
      inFlowLabel: "Success",
      inFlowDesc: "Deeply seen and energizing without pushing.",
      offTrackLabel: "Bitterness",
      offTrackDesc: "A cue you offered energy uninvited or too fast.",
    },
    manifesting_generator: {
      auraLine: "You are a fast, multi-passionate builder. Your energy moves quickest when you follow real sparks and allow shortcuts.",
      strategyAction: "Respond to something real in front of you, test it quickly, and give a short heads-up before you pivot.",
      compassTip: "Skipping steps is part of your rhythm, as long as your gut actually lit up first.",
      inFlowLabel: "Satisfaction & Peace",
      inFlowDesc: "Creative momentum after real gut sparks and informing.",
      offTrackLabel: "Frustration & Anger",
      offTrackDesc: "A cue you rushed past a clear gut check or pivot note.",
    },
    generator: {
      auraLine: "You bring steady, magnetic life-force energy. When you work on what genuinely lights you up, everyone around you feels it.",
      strategyAction: "Stop chasing blank-page ideas and respond to real options, invitations, and moments that spark a clear gut yes.",
      compassTip: "If you keep forcing something that drains you, that flat feeling is useful data.",
      inFlowLabel: "Satisfaction",
      inFlowDesc: "Steady energy spent on work that lights up your gut.",
      offTrackLabel: "Frustration",
      offTrackDesc: "A cue you pushed without a real internal yes.",
    },
    manifestor: {
      auraLine: "You are wired to spark new directions independently. Your impact lands cleanest when people feel respected, not surprised.",
      strategyAction: "Follow your real urge to start, and give a brief heads-up to anyone directly affected before you move.",
      compassTip: "Informing is not asking permission. It simply clears friction out of your lane.",
      inFlowLabel: "Peace",
      inFlowDesc: "Open space to move cleanly on an inner urge.",
      offTrackLabel: "Anger",
      offTrackDesc: "A cue friction hit because others were not informed.",
    },
    reflector: {
      auraLine: "You mirror the health of every room you walk into. With all 9 centers open, your clarity grows from time and the right space.",
      strategyAction: "Give big decisions roughly a full lunar cycle while talking them over with trusted people in healthy places.",
      compassTip: "If a place suddenly feels heavy, check the environment before blaming yourself.",
      inFlowLabel: "Surprise",
      inFlowDesc: "Wonder and delight when the room suits your rhythm.",
      offTrackLabel: "Disappointment",
      offTrackDesc: "A cue the environment or pace is draining you.",
    },
  },
  nl: {
    projector: {
      auraLine: "Je doorziet mensen en patronen scherp. Jouw energie is gericht en wijs, gemaakt om te begeleiden in plaats van de hele dag door te buffelen.",
      strategyAction: "Deel je beste inzicht waar je echt wordt gezien en gevraagd. Spaar je energie waar niemand om je inzicht vroeg.",
      compassTip: "Let vandaag op één moment waarop wachten op een uitnodiging je energie spaart.",
      inFlowLabel: "Succes",
      inFlowDesc: "Echt gezien worden en energie houden zonder te forceren.",
      offTrackLabel: "Bitterheid",
      offTrackDesc: "Een signaal dat je ongevraagd of te snel energie gaf.",
    },
    manifesting_generator: {
      auraLine: "Je bent een snelle, veelzijdige bouwer. Je energie stroomt het best wanneer je echte vonken volgt en kortere routes mag nemen.",
      strategyAction: "Reageer op iets concreets dat op je pad komt, test het snel en geef een kort seintje voordat je van koers verandert.",
      compassTip: "Stappen overslaan hoort bij jouw ritme, zolang je buik er maar echt ja op zei.",
      inFlowLabel: "Voldoening & vrede",
      inFlowDesc: "Creatieve vaart na een echt ja en kort informeren.",
      offTrackLabel: "Frustratie & boosheid",
      offTrackDesc: "Een signaal dat je een buikcheck oversloeg of vergat anderen te informeren.",
    },
    generator: {
      auraLine: "Je draagt vaste, aanstekelijke levensenergie mee. Wanneer je doet wat je echt blij maakt, voelt iedereen dat.",
      strategyAction: "Blijf niet in je hoofd naar ideeën zoeken, maar reageer op concrete opties en momenten waar je buik duidelijk op reageert.",
      compassTip: "Blijf je forceren bij iets dat je leegtrekt, dan is dat frustrerende gevoel een nuttig signaal.",
      inFlowLabel: "Voldoening",
      inFlowDesc: "Vaste energie in werk waar je buik echt ja op zegt.",
      offTrackLabel: "Frustratie",
      offTrackDesc: "Een signaal dat je forceerde zonder echt ja.",
    },
    manifestor: {
      auraLine: "Je bent gebouwd om zelfstandig nieuwe dingen in gang te zetten. Je impact komt het best over als mensen vooraf weten waar ze aan toe zijn.",
      strategyAction: "Volg je eigen impuls om te starten en geef direct betrokkenen een kort seintje voordat je in actie komt.",
      compassTip: "Informeren is geen toestemming vragen. Het haalt simpelweg weerstand van je pad.",
      inFlowLabel: "Vrede",
      inFlowDesc: "Vrije ruimte om helder te starten vanuit een innerlijke impuls.",
      offTrackLabel: "Boosheid",
      offTrackDesc: "Een signaal van weerstand omdat anderen niet waren meegenomen.",
    },
    reflector: {
      auraLine: "Je spiegelt de sfeer en gezondheid van elke plek waar je bent. Met alle 9 centra open groeit helderheid door tijd en de juiste omgeving.",
      strategyAction: "Geef grote keuzes ongeveer een volle maancyclus de tijd, terwijl je er hardop over praat met vertrouwde mensen op fijne plekken.",
      compassTip: "Voelt een plek opeens zwaar, check dan eerst de omgeving voordat je jezelf de schuld geeft.",
      inFlowLabel: "Verrassing",
      inFlowDesc: "Verwondering wanneer de omgeving bij je ritme past.",
      offTrackLabel: "Teleurstelling",
      offTrackDesc: "Een signaal dat de omgeving of het tempo je leegtrekt.",
    },
  },
  es: {
    projector: {
      auraLine: "Lees con profundidad a las personas y a los sistemas. Tu energía es enfocada y sabia: está pensada para guiar, no para trabajar sin descanso.",
      strategyAction: "Comparte tu mejor perspectiva donde te reconozcan y te inviten. Protege tu energía cuando nadie pidió tu opinión.",
      compassTip: "Observa hoy un momento en que esperar la invitación cuida tu energía para el lugar adecuado.",
      inFlowLabel: "Éxito",
      inFlowDesc: "Reconocimiento genuino y energía viva sin forzar.",
      offTrackLabel: "Amargura",
      offTrackDesc: "Señal de que diste energía sin invitación o demasiado pronto.",
    },
    manifesting_generator: {
      auraLine: "Tienes una energía rápida y versátil. Tu impulso fluye mejor cuando sigues chispas reales y te permites tomar atajos.",
      strategyAction: "Responde a algo concreto frente a ti, pruébalo rápido y da un aviso breve antes de cambiar de rumbo.",
      compassTip: "Saltar pasos forma parte de tu ritmo, siempre que tu cuerpo haya dicho primero un sí claro.",
      inFlowLabel: "Satisfacción y paz",
      inFlowDesc: "Impulso creativo tras un sí visceral y un aviso claro.",
      offTrackLabel: "Frustración y rabia",
      offTrackDesc: "Señal de que aceleraste sin escuchar tu cuerpo o sin avisar antes.",
    },
    generator: {
      auraLine: "Llevas una energía vital constante y magnética. Cuando te dedicas a lo que realmente te enciende, todo a tu alrededor lo nota.",
      strategyAction: "Deja de forzar ideas en blanco y responde a opciones, propuestas y momentos concretos que despierten un sí en tu cuerpo.",
      compassTip: "Si insistes en algo que te agota, esa sensación plana es información muy valiosa.",
      inFlowLabel: "Satisfacción",
      inFlowDesc: "Energía constante puesta en lo que de verdad te motiva.",
      offTrackLabel: "Frustración",
      offTrackDesc: "Señal de que empujaste sin un sí interno auténtico.",
    },
    manifestor: {
      auraLine: "Tu diseño abre nuevos caminos de forma independiente. Tu impacto llega más limpio cuando las personas se sienten consideradas y no sorprendidas.",
      strategyAction: "Sigue tu impulso real de iniciar y avisa brevemente a quienes se verán afectados antes de moverte.",
      compassTip: "Informar no es pedir permiso: simplemente despeja fricción de tu camino.",
      inFlowLabel: "Paz",
      inFlowDesc: "Espacio abierto para actuar desde un impulso genuino.",
      offTrackLabel: "Rabia",
      offTrackDesc: "Señal de fricción porque faltó informar a las demás personas.",
    },
    reflector: {
      auraLine: "Reflejas la salud y el ambiente de cada lugar al que entras. Con los 9 centros abiertos, tu claridad nace del tiempo y del entorno adecuado.",
      strategyAction: "Dale a las decisiones grandes cerca de un ciclo lunar completo mientras conversas con personas de confianza en lugares sanos.",
      compassTip: "Si un espacio se siente pesado de pronto, revisa el ambiente antes de culparte.",
      inFlowLabel: "Sorpresa",
      inFlowDesc: "Asombro y bienestar cuando el entorno acompaña tu ritmo.",
      offTrackLabel: "Decepción",
      offTrackDesc: "Señal de que el lugar o el ritmo te está drenando.",
    },
  },
};

type AuthorityWelcomeEntry = {
  decisionTitle: string;
  decisionBody: string;
  testThisWeek: string;
};

const AUTHORITY_WELCOME_COPY: Record<BundleLocale, Record<AuthorityId, AuthorityWelcomeEntry>> = {
  en: {
    emotional: {
      decisionTitle: "Clarity comes over time, never in the moment",
      decisionBody: "Your moods move in a natural wave. Avoid locking in meaningful commitments on a sudden high or low. Let the wave settle first.",
      testThisWeek: "Say 'Let me sleep on it and get back to you tomorrow' on one small request instead of answering on the spot.",
    },
    sacral: {
      decisionTitle: "Your gut answers faster than your mind",
      decisionBody: "Your clearest yes or no shows up immediately in your body as a warm pull or a flat stop before your brain starts listing pros and cons.",
      testThisWeek: "Ask a friend to give you two simple yes-or-no questions and notice the first half-second body reaction.",
    },
    splenic: {
      decisionTitle: "Your intuition speaks once, softly, in the moment",
      decisionBody: "Trust the quiet, calm nudge right when something happens. It does not shout or repeat itself, and overthinking usually blurs it.",
      testThisWeek: "Notice one tiny quiet instinct today (which route, which call, which task) and honor it before debating it.",
    },
    ego: {
      decisionTitle: "Follow what you genuinely have the will to commit to",
      decisionBody: "Your clarity comes from honest desire, not guilt or obligation. Ask whether you truly want to back this with your own energy.",
      testThisWeek: "Before agreeing to one plan, ask plainly: 'Do I actually want this, and is there something in it for me too?'",
    },
    self_projected: {
      decisionTitle: "Hear your own truth out loud",
      decisionBody: "Talking with a trusted friend who simply listens lets you hear which path actually sounds alive and true in your own voice.",
      testThisWeek: "Pick one open choice and speak both options aloud for two minutes without asking the other person to fix it.",
    },
    lunar: {
      decisionTitle: "Time and healthy rooms reveal your real answer",
      decisionBody: "You do not have to decide at everyone else's speed. Check how a choice feels across different days, moods, and conversations.",
      testThisWeek: "Give one non-urgent choice a few extra days and notice how your view shifts in two different spaces.",
    },
    mental: {
      decisionTitle: "Your environment helps you think out loud",
      decisionBody: "Your mind shines at weighing ideas for others, yet for your own choices you need calm sounding boards and a room that feels right.",
      testThisWeek: "Talk through one personal question with someone you trust just to hear your own clarity, not to borrow their verdict.",
    },
  },
  nl: {
    emotional: {
      decisionTitle: "Helderheid groeit met de tijd, niet op het moment zelf",
      decisionBody: "Je stemming beweegt in een natuurlijke golf. Leg belangrijke keuzes liever niet vast op een piek of dal, maar laat de golf eerst zakken.",
      testThisWeek: "Zeg bij één kleine vraag: 'Ik slaap er een nachtje over en kom er morgen op terug.'",
    },
    sacral: {
      decisionTitle: "Je buik weet het sneller dan je hoofd",
      decisionBody: "Jouw helderste ja of nee voel je direct in je lichaam als een warme aantrekkingskracht of een duidelijke stop, nog voordat je hoofd gaat redeneren.",
      testThisWeek: "Laat iemand twee simpele ja-of-neevragen stellen en let op je reactie in de eerste halve seconde.",
    },
    splenic: {
      decisionTitle: "Je intuïtie spreekt één keer, zachtjes, in het moment",
      decisionBody: "Vertrouw op dat stille, rustige seintje zodra er iets gebeurt. Het schreeuwt niet en herhaalt zich niet, en door te piekeren raak je dat gevoel vaak kwijt.",
      testThisWeek: "Merk vandaag één klein intuïtief seintje op en volg het voordat je erover gaat twijfelen.",
    },
    ego: {
      decisionTitle: "Kies waar je echt met volle overtuiging achter staat",
      decisionBody: "Jouw helderheid komt uit oprecht willen, niet uit plichtgevoel. Check of je er echt je eigen energie in wilt steken.",
      testThisWeek: "Vraag jezelf vóór één afspraak eerlijk af: 'Wil ik dit echt, en levert het mij ook iets op?'",
    },
    self_projected: {
      decisionTitle: "Hoor hardop wat voor jou echt klopt",
      decisionBody: "Door te praten met iemand die rustig luistert, hoor je in je eigen stem welke keuze echt leeft en klopt.",
      testThisWeek: "Kies één open vraag en spreek beide opties twee minuten hardop uit zonder om advies te vragen.",
    },
    lunar: {
      decisionTitle: "Tijd en fijne plekken laten je echte antwoord zien",
      decisionBody: "Je hoeft niet in andermans tempo te beslissen. Kijk hoe een keuze voelt over verschillende dagen, stemmingen en gesprekken heen.",
      testThisWeek: "Geef één keuze zonder haast een paar extra dagen en merk het verschil op twee verschillende plekken.",
    },
    mental: {
      decisionTitle: "Je omgeving helpt je helder hardop denken",
      decisionBody: "Je hoofd is sterk in meedenken met anderen, maar voor jezelf helpen een rustig klankbord en een plek die goed voelt.",
      testThisWeek: "Bespreek één eigen vraag met iemand die je vertrouwt, puur om je eigen helderheid te horen.",
    },
  },
  es: {
    emotional: {
      decisionTitle: "La claridad llega con el tiempo, nunca en el instante",
      decisionBody: "Tu ánimo se mueve en una ola natural. Evita cerrar compromisos importantes en un pico de euforia o en un bajón: deja que la ola se asiente.",
      testThisWeek: "Ante una petición pequeña, responde: 'Lo pienso con calma y te digo mañana' en vez de contestar al instante.",
    },
    sacral: {
      decisionTitle: "Tu cuerpo responde más rápido que tu mente",
      decisionBody: "Tu sí o tu no más claro aparece al instante en el cuerpo, como un impulso que se abre o un freno neutro, antes de que la cabeza haga listas.",
      testThisWeek: "Pide a alguien dos preguntas simples de sí o no y observa tu reacción física en el primer medio segundo.",
    },
    splenic: {
      decisionTitle: "Tu intuición habla una sola vez, suave, en el presente",
      decisionBody: "Confía en esa señal silenciosa justo cuando ocurre algo. No grita ni se repite, y darle demasiadas vueltas suele apagarla.",
      testThisWeek: "Nota hoy un pequeño instinto silencioso (una ruta, una llamada, una tarea) y síguelo antes de debatirlo.",
    },
    ego: {
      decisionTitle: "Sigue aquello con lo que de verdad quieres comprometerte",
      decisionBody: "Tu claridad nace del deseo honesto, no de la culpa ni del deber. Pregúntate si realmente deseas sostener esto con tu energía.",
      testThisWeek: "Antes de aceptar un plan, pregúntate sin rodeos: '¿De verdad quiero esto y también hay algo para mí?'",
    },
    self_projected: {
      decisionTitle: "Escucha tu propia verdad en voz alta",
      decisionBody: "Conversar con alguien de confianza que solo escucha te permite oír qué opción suena viva y honesta en tu propia voz.",
      testThisWeek: "Elige una decisión abierta y habla en voz alta sobre ambas opciones dos minutos sin pedir consejo.",
    },
    lunar: {
      decisionTitle: "El tiempo y los buenos espacios revelan tu respuesta",
      decisionBody: "No tienes que decidir al ritmo de todo el mundo. Observa cómo se siente una opción en distintos días, ánimos y conversaciones.",
      testThisWeek: "Dale unos días extra a una decisión sin urgencia y nota cómo cambia tu mirada en dos lugares distintos.",
    },
    mental: {
      decisionTitle: "Tu entorno te ayuda a pensar en voz alta",
      decisionBody: "Tu mente brilla evaluando ideas para otras personas, pero para tus propias decisiones necesitas buen ambiente y alguien que sepa escuchar.",
      testThisWeek: "Comenta una pregunta personal con alguien de confianza solo para escuchar tu propia claridad, sin pedir su veredicto.",
    },
  },
};

export function pickWelcomeOpenCenter(definedCenters: readonly string[]): CenterKey {
  const defined = new Set<CenterKey>();
  for (const raw of definedCenters) {
    const ck = normWelcomeCenter(raw);
    if (ck && CANONICAL_CENTERS.has(ck)) defined.add(ck);
  }
  for (const ck of KEY_OPEN_CENTER_PRIORITY) {
    if (!defined.has(ck)) return ck;
  }
  return "G";
}

export function buildWelcomeStory(input: WelcomeStoryInput): WelcomeStoryModel {
  const loc = bundleLocale(input.locale);
  const typeId = normalizeType(input.typeKey);
  const authorityId = normalizeAuthority(input.authorityStr);
  const typeCopy = TYPE_WELCOME_COPY[loc][typeId];
  const authCopy = AUTHORITY_WELCOME_COPY[loc][authorityId];

  const defined = new Set<CenterKey>();
  for (const raw of input.definedCenters) {
    const ck = normWelcomeCenter(raw);
    if (ck && CANONICAL_CENTERS.has(ck)) defined.add(ck);
  }
  const defCount = defined.size;
  const openCount = Math.max(0, 9 - defCount);

  return {
    typeId,
    authorityId,
    auraLine: typeCopy.auraLine,
    strategyAction: typeCopy.strategyAction,
    compassTip: typeCopy.compassTip,
    compass: {
      inFlowLabel: typeCopy.inFlowLabel,
      inFlowDesc: typeCopy.inFlowDesc,
      offTrackLabel: typeCopy.offTrackLabel,
      offTrackDesc: typeCopy.offTrackDesc,
    },
    decisionTitle: authCopy.decisionTitle,
    decisionBody: authCopy.decisionBody,
    testThisWeek: authCopy.testThisWeek,
    keyOpenCenter: pickWelcomeOpenCenter(input.definedCenters),
    defCount,
    openCount,
  };
}

export function welcomeStoryStorageKey(userId: number | null, chartId: number | null): string {
  return `hd-biohack:welcome-story-seen:v1:${userId ?? "anon"}:${chartId ?? "self"}`;
}

export function readWelcomeStorySeen(userId: number | null, chartId: number | null): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(welcomeStoryStorageKey(userId, chartId)) === "1";
  } catch {
    return false;
  }
}

export function writeWelcomeStorySeen(userId: number | null, chartId: number | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(welcomeStoryStorageKey(userId, chartId), "1");
  } catch {
    /* private mode / quota */
  }
}
