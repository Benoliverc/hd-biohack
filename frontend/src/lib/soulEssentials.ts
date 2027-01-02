/**
 * Pure TypeScript view-model builder for the beginner-friendly Soul Essentials tab.
 * Zero React dependency so Node 22 unit tests can exercise every pair combination directly.
 * Zero em/en dashes, zero curly quotes, informal Dutch (je/jij/jullie),
 * and canonical neutral Spanish (tú, Diseño Humano).
 */
import type { SoulSyncResult } from "@/lib/api";
import {
  displayAuthorityShort,
  displayChannelName,
  displayType,
  type DisplayLocale,
} from "@/lib/hdCore";
import {
  bothOpenDefinedTogether,
  safeSoulCenterCounts,
} from "@/lib/soulCenterCounts";
import {
  readChannelEntries,
  soulChannelElementId,
  type SoulChannelJump,
} from "@/lib/soulMechanicsUpgrade";
import { partnerFirstNameFromLabel, quietTypeProfile } from "@/lib/soulPairNames";

type Lang = "en" | "nl" | "es";
type L3 = { en: string; nl: string; es: string };

export type HdTypeSlug =
  | "generator"
  | "manifesting_generator"
  | "projector"
  | "manifestor"
  | "reflector";

export type AuthFamily = "slow_wave" | "instant" | "talk_out" | "lunar";

export type EssBeadState = "steady" | "sparked" | "open";

export type EssBead = {
  key: string;
  name: string;
  state: EssBeadState;
  desc: string;
};

export type EssAlignKind = "same" | "different" | "teamwork" | "love";

export type EssCompareRow = {
  key: "battery" | "decisions" | "stressed" | "role" | "loved";
  align: EssAlignKind;
  isLove: boolean;
  you: string;
  them: string;
  bridge: string;
};

export type EssMoment = {
  id: "energy" | "decisions" | "spark";
  meta: string;
  title: string;
  body: string;
  script: string;
  jumpChannel?: SoulChannelJump;
};

export type SoulEssentialsModel = {
  friendName: string;
  pairMeta: string;
  headline: string;
  flowsLabel: string;
  flowsDesc: string;
  rubsLabel: string;
  rubsDesc: string;
  beads: EssBead[];
  steadyCount: number;
  sparkedCount: number;
  openCount: number;
  channelsStatLabel: string;
  centersStatLabel: string;
  watchTopic: string;
  watchQuestion: string;
  quickCompare: EssCompareRow[];
  moments: EssMoment[];
  oneMoveAction: string;
  oneMoveWhy: string;
};

const CANONICAL_CENTER_ORDER = [
  "Head",
  "Ajna",
  "Throat",
  "G",
  "Heart",
  "Solar_Plexus",
  "Sacral",
  "Spleen",
  "Root",
] as const;

const WATCH_PRIORITY = [
  "Solar_Plexus",
  "Root",
  "Sacral",
  "Head",
  "Heart",
  "G",
  "Spleen",
  "Throat",
  "Ajna",
] as const;

function langOf(locale: DisplayLocale | string): Lang {
  if (locale === "nl") return "nl";
  if (locale === "es") return "es";
  return "en";
}

function pick(lang: Lang, entry: L3): string {
  return entry[lang];
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    vars[key] != null ? vars[key] : match,
  );
}

function normalizeType(raw: string | null | undefined): HdTypeSlug {
  const s = String(raw || "").trim().toLowerCase().replace(/[_-]+/g, " ");
  if (s.includes("manifesting generator") || s.includes("generador manifestante") || s === "mg") {
    return "manifesting_generator";
  }
  if (s.includes("manifestor") || s.includes("manifestador")) return "manifestor";
  if (s.includes("reflector")) return "reflector";
  if (s.includes("generator") || s.includes("generador")) return "generator";
  return "projector";
}

function normalizeAuthFamily(raw: string | null | undefined): AuthFamily {
  const s = String(raw || "").trim().toLowerCase();
  if (s.includes("emotional") || s.includes("solar plexus") || s.includes("plexo solar") || s.includes("emotioneel") || s.includes("emocional")) {
    return "slow_wave";
  }
  if (s.includes("lunar") || s === "none" || s.includes("maancyclus")) {
    return "lunar";
  }
  if (s.includes("self-projected") || s.includes("self projected") || s.includes("mental") || s.includes("environment") || s.includes("outer") || s.includes("autoproyect") || s.includes("entorno") || s.includes("omgeving")) {
    return "talk_out";
  }
  return "instant";
}

function isMotorType(t: HdTypeSlug): boolean {
  return t === "generator" || t === "manifesting_generator";
}

const CENTER_NAMES: Record<string, L3> = {
  Head: { en: "Mind (Head)", nl: "Hoofd", es: "Mente (Cabeza)" },
  Ajna: { en: "Thinking (Ajna)", nl: "Denken (Ajna)", es: "Pensamiento (Ajna)" },
  Throat: { en: "Voice (Throat)", nl: "Stem (Keel)", es: "Voz (Garganta)" },
  G: { en: "Direction (G Center)", nl: "Richting (G-centrum)", es: "Dirección (Centro G)" },
  Heart: { en: "Willpower (Heart)", nl: "Wilskracht (Hart)", es: "Voluntad (Corazón)" },
  Solar_Plexus: { en: "Emotions (Solar Plexus)", nl: "Gevoel (Solar Plexus)", es: "Emociones (Plexo Solar)" },
  Sacral: { en: "Energy (Sacral)", nl: "Energie (Sacraal)", es: "Energía (Sacral)" },
  Spleen: { en: "Instinct (Spleen)", nl: "Intuïtie (Milt)", es: "Instinto (Bazo)" },
  Root: { en: "Drive (Root)", nl: "Drijfveer (Wortel)", es: "Impulso (Raíz)" },
};

const CENTER_DESC: Record<string, Record<EssBeadState, L3>> = {
  Head: {
    steady: {
      en: "Questions and curiosity stay grounded when you talk things through.",
      nl: "Vragen en nieuwsgierigheid blijven rustig en helder als jullie praten.",
      es: "Las dudas y la curiosidad se mantienen en calma al conversar.",
    },
    sparked: {
      en: "Fresh ideas switch on fast between you two. Enjoy brainstorming, then pause.",
      nl: "Nieuwe ideeën springen snel aan samen. Fijn om te sparren, daarna even parkeren.",
      es: "Las ideas frescas se encienden rápido juntos. Disfruten pensar y luego suelten.",
    },
    open: {
      en: "Shared open space. Borrowed questions can feel urgent fast.",
      nl: "Allebei open. Vragen van anderen voelen snel dringend.",
      es: "Ambos abiertos. Las dudas ajenas pueden sentirse urgentes rápido.",
    },
  },
  Ajna: {
    steady: {
      en: "Steady mental ground for sorting ideas into clear plans.",
      nl: "Stabiele basis om ideeën te ordenen in duidelijke plannen.",
      es: "Base estable para ordenar ideas en planes claros.",
    },
    sparked: {
      en: "Sharp clarity switches on together. One conversation snaps things into place.",
      nl: "Scherpe helderheid gaat samen aan. Eén gesprek zet alles op zijn plek.",
      es: "La claridad mental se enciende juntos. Una charla lo ordena todo.",
    },
    open: {
      en: "Shared open space. Stay curious instead of forcing fast certainty.",
      nl: "Allebei open. Blijf nieuwsgierig in plaats van haastig zekerheid te zoeken.",
      es: "Ambos abiertos. Mantengan la curiosidad sin forzar certezas rápidas.",
    },
  },
  Throat: {
    steady: {
      en: "Conversations and shared ideas turn into clear words easily.",
      nl: "Gesprekken en ideeën landen makkelijk in heldere woorden.",
      es: "Las conversaciones fluyen y se expresan con claridad.",
    },
    sparked: {
      en: "Lively stories and momentum switch on whenever you talk together.",
      nl: "Levendige verhalen en vaart gaan vanzelf aan zodra jullie praten.",
      es: "Las historias vivas y el impulso se encienden al conversar juntos.",
    },
    open: {
      en: "Shared open space. Speak when it feels calm, not to fill silence.",
      nl: "Allebei open. Spreek vanuit rust, niet om stilte te vullen.",
      es: "Ambos abiertos. Hablen desde la calma, no para llenar el silencio.",
    },
  },
  G: {
    steady: {
      en: "A steady, familiar sense of direction and belonging together.",
      nl: "Een rustig, vertrouwd gevoel van richting en thuis zijn.",
      es: "Un sentido firme y cálido de rumbo y pertenencia.",
    },
    sparked: {
      en: "Shared pull and sense of path wake up whenever you are close.",
      nl: "Een gedeeld gevoel van richting wordt wakker zodra jullie dichtbij zijn.",
      es: "Un sentido compartido de camino se despierta al estar cerca.",
    },
    open: {
      en: "Shared open space. Choose places that genuinely feel good to both of you.",
      nl: "Allebei open. Kies plekken die voor jullie allebei echt goed voelen.",
      es: "Ambos abiertos. Elijan lugares que se sientan bien para ambos.",
    },
  },
  Heart: {
    steady: {
      en: "Clear footing around promises, follow-through, and effort.",
      nl: "Stevige houvast rond afspraken, beloftes en inzet.",
      es: "Base firme en acuerdos, promesas y esfuerzo.",
    },
    sparked: {
      en: "Drive to commit switches on together. Keep promises realistic.",
      nl: "Daadkracht gaat samen aan. Houd beloftes wel haalbaar.",
      es: "Las ganas de comprometerse se encienden juntos. Mantengan acuerdos realistas.",
    },
    open: {
      en: "Shared open space. Neither of you needs to prove worth by over-promising.",
      nl: "Allebei open. Niemand hoeft zich te bewijzen door te veel te beloven.",
      es: "Ambos abiertos. Nadie necesita demostrar valor prometiendo de más.",
    },
  },
  Solar_Plexus: {
    steady: {
      en: "Emotional depth feels familiar here. Let feelings settle before big calls.",
      nl: "Gevoelsdiepte voelt hier vertrouwd. Laat emoties zakken voor grote keuzes.",
      es: "La profundidad emocional es familiar aquí. Dejen que el ánimo se asiente antes de decidir.",
    },
    sparked: {
      en: "Warm highs and real feeling switch on whenever you share the room.",
      nl: "Warme pieken en echt gevoel gaan aan zodra jullie samen zijn.",
      es: "Calidez intensa y emoción real se encienden al compartir el espacio.",
    },
    open: {
      en: "Shared open space. Avoid keeping the peace by hiding small frustrations.",
      nl: "Allebei open. Verstop kleine irritaties niet alleen om de sfeer goed te houden.",
      es: "Ambos abiertos. Eviten callar pequeñas molestias solo por mantener la paz.",
    },
  },
  Sacral: {
    steady: {
      en: "Steady everyday vitality is available in the background.",
      nl: "Er is stabiele dagelijkse energie op de achtergrond aanwezig.",
      es: "Hay energía cotidiana constante disponible en segundo plano.",
    },
    sparked: {
      en: "Playful momentum and get-up-and-go wake up together. Still protect rest.",
      nl: "Speelse zin en vaart gaan samen aan. Bewaak toch genoeg rust.",
      es: "Impulso y ganas de hacer se encienden juntos. Igual cuiden el descanso.",
    },
    open: {
      en: "Shared open space. Rest before either of you hits empty.",
      nl: "Allebei open. Stop en rust voordat een van jullie leegloopt.",
      es: "Ambos abiertos. Descansen antes de agotarse.",
    },
  },
  Spleen: {
    steady: {
      en: "Quiet physical ease and grounded instincts when you are close.",
      nl: "Stille fysieke rust en helder buikgevoel als jullie samen zijn.",
      es: "Calma física tranquila e instinto firme al estar cerca.",
    },
    sparked: {
      en: "Alert intuition and timing switch on together in the moment.",
      nl: "Scherpe intuïtie en timing gaan samen aan in het moment.",
      es: "La intuición y el sentido de tiempo se encienden juntos.",
    },
    open: {
      en: "Shared open space. Notice if you hold on to plans longer than feels good.",
      nl: "Allebei open. Merk op of jullie te lang vasthouden aan wat niet meer klopt.",
      es: "Ambos abiertos. Observen si sostienen planes que ya no se sienten bien.",
    },
  },
  Root: {
    steady: {
      en: "A grounded pulse helps you move through tasks without panicking.",
      nl: "Een rustig ritme helpt jullie dingen doen zonder paniek.",
      es: "Un pulso firme les ayuda a avanzar sin entrar en prisa.",
    },
    sparked: {
      en: "Push and momentum switch on fast together. Unwind on purpose at night.",
      nl: "Druk en vaart gaan samen snel aan. Schakel 's avonds bewust af.",
      es: "El impulso se enciende rápido juntos. Desconecten a propósito por la noche.",
    },
    open: {
      en: "Shared open space. Outside hurry feels loud fast, so protect slow evenings.",
      nl: "Allebei open. Haast van buiten voelt snel luid, dus bescherm rustige avonden.",
      es: "Ambos abiertos. La prisa externa pesa rápido; protejan noches tranquilas.",
    },
  },
};

const WATCH_COPY: Record<string, { topic: L3; question: L3 }> = {
  Solar_Plexus: {
    topic: {
      en: "Shared open space: Emotions",
      nl: "Gedeelde open ruimte: Gevoel",
      es: "Espacio abierto compartido: Emociones",
    },
    question: {
      en: "Is there anything small we are holding back right now just to keep the mood smooth?",
      nl: "Houden we nu iets kleins in, alleen maar om de sfeer goed te houden?",
      es: "¿Hay algo pequeño que estamos callando ahora solo para evitar incomodidad?",
    },
  },
  Root: {
    topic: {
      en: "Shared open space: Drive & hurry",
      nl: "Gedeelde open ruimte: Haast & druk",
      es: "Espacio abierto compartido: Impulso y prisa",
    },
    question: {
      en: "Is this hurry actually ours, or did we just pick it up from work, the news, or each other?",
      nl: "Is deze haast echt van ons, of namen we die net over van werk, het nieuws of elkaar?",
      es: "¿Esta prisa es realmente nuestra o la acabamos de absorber del trabajo, las noticias o el uno del otro?",
    },
  },
  Sacral: {
    topic: {
      en: "Shared open space: Energy & rest",
      nl: "Gedeelde open ruimte: Energie & rust",
      es: "Espacio abierto compartido: Energía y descanso",
    },
    question: {
      en: "Are we pushing to finish this because we genuinely want to, or is it time to stop and rest?",
      nl: "Duwen we dit nu door omdat we echt willen, of is het tijd om te stoppen en uit te rusten?",
      es: "¿Seguimos empujando esto porque de verdad queremos, o ya es momento de parar y descansar?",
    },
  },
  Head: {
    topic: {
      en: "Shared open space: Mind & noise",
      nl: "Gedeelde open ruimte: Hoofd & ruis",
      es: "Espacio abierto compartido: Mente y ruido",
    },
    question: {
      en: "Does this question actually belong to us today, or can we leave it outside until tomorrow?",
      nl: "Hoort deze vraag vandaag echt bij ons, of kunnen we haar tot morgen laten liggen?",
      es: "¿Esta pregunta realmente nos toca hoy, o podemos dejarla para mañana?",
    },
  },
  Heart: {
    topic: {
      en: "Shared open space: Willpower & proving",
      nl: "Gedeelde open ruimte: Wilskracht & bewijzen",
      es: "Espacio abierto compartido: Voluntad y exigencia",
    },
    question: {
      en: "Are we saying yes because it feels right, or because we feel we have something to prove?",
      nl: "Zeggen we ja omdat het klopt, of omdat we het gevoel hebben iets te moeten bewijzen?",
      es: "¿Decimos que sí porque se siente bien, o por sentir que debemos demostrar algo?",
    },
  },
  G: {
    topic: {
      en: "Shared open space: Direction & place",
      nl: "Gedeelde open ruimte: Richting & plek",
      es: "Espacio abierto compartido: Rumbo y lugar",
    },
    question: {
      en: "Does this place feel genuinely right for both of us right now, or should we step somewhere calmer?",
      nl: "Voelt deze plek nu echt fijn voor ons allebei, of gaan we liever ergens rustiger zitten?",
      es: "¿Este lugar se siente realmente bien para ambos ahora, o nos conviene un sitio más tranquilo?",
    },
  },
  Spleen: {
    topic: {
      en: "Shared open space: Comfort & habits",
      nl: "Gedeelde open ruimte: Gewoontes & vasthouden",
      es: "Espacio abierto compartido: Hábitos y apego",
    },
    question: {
      en: "Are we keeping this plan because it still serves us, or simply because it feels familiar?",
      nl: "Houden we dit plan aan omdat het nog klopt, of alleen omdat het vertrouwd voelt?",
      es: "¿Mantenemos este plan porque aún nos hace bien, o solo porque nos resulta familiar?",
    },
  },
  Throat: {
    topic: {
      en: "Shared open space: Voice & pressure",
      nl: "Gedeelde open ruimte: Stem & druk",
      es: "Espacio abierto compartido: Voz y presión",
    },
    question: {
      en: "Do we need to explain or decide this out loud right now, or can we let silence breathe first?",
      nl: "Moeten we dit nu meteen uitspreken, of mag het eerst even rustig in stilte landen?",
      es: "¿Necesitamos explicarlo o resolverlo ahora mismo, o podemos dejar que el silencio respire?",
    },
  },
  Ajna: {
    topic: {
      en: "Shared open space: Certainty",
      nl: "Gedeelde open ruimte: Zekerheid",
      es: "Espacio abierto compartido: Certeza",
    },
    question: {
      en: "Is it okay to leave this undecided for now instead of forcing a neat answer?",
      nl: "Is het goed om dit even open te laten in plaats van snel een antwoord te forceren?",
      es: "¿Está bien dejar esto abierto por ahora en lugar de forzar una respuesta rápida?",
    },
  },
};

const ALL_DEFINED_WATCH: { topic: L3; question: L3 } = {
  topic: {
    en: "All 9 centers steadied: protect breathing room",
    nl: "Alle 9 centra stabiel: bewaar ademruimte",
    es: "Los 9 centros firmes: cuiden el aire propio",
  },
  question: {
    en: "Where do we each want a little solo space this week so being together stays light?",
    nl: "Waar wil ieder van ons deze week even wat eigen ruimte, zodat samen zijn licht blijft?",
    es: "¿Dónde necesita cada persona un poco de espacio a solas esta semana para que estar juntos siga ligero?",
  },
};

type TypeTraits = {
  battery: L3;
  stressed: L3;
  role: L3;
  loved: L3;
};

const TYPE_TRAITS: Record<HdTypeSlug, TypeTraits> = {
  generator: {
    battery: {
      en: "Steady engine · loves flow",
      nl: "Stabiele motor · houdt van ritme",
      es: "Motor constante · ama el flujo",
    },
    stressed: {
      en: "Pushes harder · feels stuck",
      nl: "Duwt harder · voelt zich vast",
      es: "Empuja más · siente bloqueo",
    },
    role: {
      en: "Build & keep things moving",
      nl: "Bouwen en doorpakken",
      es: "Construir y avanzar",
    },
    loved: {
      en: "Warmly asked & appreciated",
      nl: "Warm gevraagd en gewaardeerd",
      es: "Preguntas claras y aprecio",
    },
  },
  manifesting_generator: {
    battery: {
      en: "Fast sparks · loves variety",
      nl: "Snelle vonken · houdt van afwisseling",
      es: "Chispas rápidas · ama la variedad",
    },
    stressed: {
      en: "Rushes ahead · feels boxed in",
      nl: "Schiet vooruit · voelt zich klem",
      es: "Se apura · siente límites",
    },
    role: {
      en: "Connect dots & pivot fast",
      nl: "Schakelen en vaart maken",
      es: "Conectar ideas y girar rápido",
    },
    loved: {
      en: "Room to shift & quick heads-up",
      nl: "Ruimte om te schakelen",
      es: "Libertad para cambiar de rumbo",
    },
  },
  projector: {
    battery: {
      en: "Focused bursts · needs pauses",
      nl: "Gerichte pieken · pauzes nodig",
      es: "Rachas enfocadas · pide pausas",
    },
    stressed: {
      en: "Pulls back · feels unseen",
      nl: "Trekt terug · voelt zich ongezien",
      es: "Se retira · siente que no lo ven",
    },
    role: {
      en: "Spot what works best",
      nl: "Zien wat echt werkt",
      es: "Ver qué funciona mejor",
    },
    loved: {
      en: "Deeply seen & invited",
      nl: "Echt gezien en uitgenodigd",
      es: "Visto e invitado de verdad",
    },
  },
  manifestor: {
    battery: {
      en: "Bold starts · big recovery",
      nl: "Krachtige start · diepe rust",
      es: "Arranques fuertes · mucho descanso",
    },
    stressed: {
      en: "Gets guarded · feels blocked",
      nl: "Sluit af · voelt zich tegengewerkt",
      es: "Se cierra · siente frenos",
    },
    role: {
      en: "Kick off new chapters",
      nl: "Nieuwe dingen in gang zetten",
      es: "Abrir nuevos caminos",
    },
    loved: {
      en: "Trusted with full freedom",
      nl: "Vertrouwd met alle vrijheid",
      es: "Confianza y plena libertad",
    },
  },
  reflector: {
    battery: {
      en: "Mirrors the room · slow rhythm",
      nl: "Spiegelt de ruimte · zacht tempo",
      es: "Refleja el entorno · ritmo lento",
    },
    stressed: {
      en: "Loses clarity · feels let down",
      nl: "Verliest helderheid · teleurgesteld",
      es: "Pierde claridad · siente decepción",
    },
    role: {
      en: "Sense the mood of a space",
      nl: "De echte sfeer feilloos voelen",
      es: "Sentir el clima real de un lugar",
    },
    loved: {
      en: "Unhurried time & good places",
      nl: "Alle tijd en fijne plekken",
      es: "Tiempo sin prisa y buen ambiente",
    },
  },
};

const TYPE_ORDER: HdTypeSlug[] = [
  "generator",
  "manifesting_generator",
  "projector",
  "manifestor",
  "reflector",
];

type TypePairCopy = {
  headline: L3;
  flowsLabel: L3;
  flowsDesc: L3;
  rubsLabel: L3;
  rubsDesc: L3;
  dayTitle: L3;
  dayBody: L3;
  dayScript: L3;
  oneMove: L3;
  oneMoveWhy: L3;
  batteryBridge: L3;
  stressedBridge: L3;
  roleBridge: L3;
  lovedBridge: L3;
};

// Keys are ordered by TYPE_ORDER: `${first}_${second}`.
// `{a}` refers to the first type person ("you" or partner name);
// `{b}` refers to the second type person.
const TYPE_PAIR_STORIES: Record<string, TypePairCopy> = {
  generator_generator: {
    headline: {
      en: "Two steady engines that thrive on real excitement.",
      nl: "Twee stabiele motoren die opbloeien van echte zin.",
      es: "Dos motores constantes que crecen con entusiasmo real.",
    },
    flowsLabel: { en: "Warm momentum", nl: "Warme vaart", es: "Impulso cálido" },
    flowsDesc: {
      en: "Sharing hands-on projects and ending the day happily tired.",
      nl: "Samen iets opbouwen en aan het eind van de dag voldaan zijn.",
      es: "Compartir proyectos concretos y cerrar el día con satisfacción.",
    },
    rubsLabel: { en: "Duty autopilot", nl: "Automatische piloot", es: "Piloto automático" },
    rubsDesc: {
      en: "Both saying yes out of politeness until energy feels flat.",
      nl: "Allebei beleefd ja zeggen tot de lol eraf is.",
      es: "Decir sí por compromiso hasta que baja la energía.",
    },
    dayTitle: { en: "Built to enjoy the work together", nl: "Gemaakt om samen lekker bezig te zijn", es: "Hechos para disfrutar hacer juntos" },
    dayBody: {
      en: "You both carry steady daily fuel. Life feels effortless when you pick plans that spark an honest gut yes for both of you.",
      nl: "Jullie hebben allebei een sterke dagelijkse motor. Alles stroomt zodra jullie kiezen voor wat allebei een echt ja voelt.",
      es: "Ambos tienen energía cotidiana constante. Todo fluye cuando eligen planes que despiertan un sí real en los dos.",
    },
    dayScript: {
      en: "Let's only do the parts of today that actually light us up. What feels like a yes to you?",
      nl: "Laten we vandaag alleen doen wat echt energie geeft. Waar zeg jij volmondig ja tegen?",
      es: "Hagamos hoy solo lo que nos entusiasme de verdad. ¿A qué le dices sí sin dudar?",
    },
    oneMove: {
      en: "Pick one plan together this week by asking simple yes-or-no questions out loud.",
      nl: "Kies deze week samen één plan door simpele ja-of-nee-vragen hardop te stellen.",
      es: "Elijan un plan esta semana haciéndose preguntas simples de sí o no en voz alta.",
    },
    oneMoveWhy: {
      en: "It snaps you both out of polite autopilot and back into genuine energy.",
      nl: "Het haalt jullie allebei uit de beleefde routine en terug naar echte zin.",
      es: "Los saca del piloto automático y los devuelve al entusiasmo real.",
    },
    batteryBridge: {
      en: "Match excitement, not just hours; rest well after a full, satisfying day.",
      nl: "Let op plezier, niet alleen op uren; slaap goed na een volle dag.",
      es: "Midan el entusiasmo, no solo las horas; descansen bien tras un día pleno.",
    },
    stressedBridge: {
      en: "When frustration hits, switch to a smaller, more enjoyable step instead of forcing it.",
      nl: "Bij frustratie: kies even een kleinere, leukere stap in plaats van doorduwen.",
      es: "Si aparece frustración, cambien a un paso más simple en vez de forzar.",
    },
    roleBridge: {
      en: "Split hands-on tasks by what genuinely lights each person up, not by habit.",
      nl: "Verdeel taken op basis van wie er echt zin in heeft, niet uit gewoonte.",
      es: "Repartan tareas según lo que entusiasma a cada persona, no por costumbre.",
    },
    lovedBridge: {
      en: "Ask each other concrete yes-or-no questions instead of leaving everything vague.",
      nl: "Stel elkaar concrete ja-of-nee-vragen in plaats van alles open te laten.",
      es: "Háganse preguntas claras de sí o no en vez de dejarlo todo ambiguo.",
    },
  },
  generator_manifesting_generator: {
    headline: {
      en: "Steady depth beside quick, multi-track sparks.",
      nl: "Rustige diepte naast snelle, veelzijdige vonken.",
      es: "Profundidad constante junto a chispas rápidas.",
    },
    flowsLabel: { en: "Playful progress", nl: "Speelse vooruitgang", es: "Avance ágil" },
    flowsDesc: {
      en: "Big energy to build things together and keep life lively.",
      nl: "Veel energie om samen iets te bouwen en het levendig te houden.",
      es: "Mucha energía para construir juntos y mantener el día vivo.",
    },
    rubsLabel: { en: "Skipping steps", nl: "Stappen overslaan", es: "Saltarse pasos" },
    rubsDesc: {
      en: "{b} pivoting mid-plan while {a} still wants to finish cleanly.",
      nl: "{b} die ineens schakelt terwijl {a} het nog rustig wil afmaken.",
      es: "{b} cambiando de rumbo mientras {a} quiere cerrar bien lo actual.",
    },
    dayTitle: { en: "Depth meets quick pivots", nl: "Diepte ontmoet snel schakelen", es: "Profundidad y giros rápidos" },
    dayBody: {
      en: "Both batteries run strong, yet {a} enjoys finishing one track cleanly while {b} thrives moving across two or three ideas.",
      nl: "Allebei een volle motor, maar {a} rondt graag één spoor netjes af terwijl {b} geniet van afwisseling.",
      es: "Ambos tienen buena batería, pero {a} disfruta cerrar un tema mientras {b} brilla saltando entre varias ideas.",
    },
    dayScript: {
      en: "I'm hopping to the next thing for a bit. Do you want to finish this step your way?",
      nl: "Ik spring even naar het volgende idee. Wil jij dit stukje lekker op jouw manier afmaken?",
      es: "Paso un momento a otra idea. ¿Prefieres terminar este paso a tu manera?",
    },
    oneMove: {
      en: "Before starting a weekend task, name one quick heads-up if either of you changes course.",
      nl: "Spreek voor een weekendklus af dat je even een seintje geeft als je van plan verandert.",
      es: "Antes de empezar algo el fin de semana, acuerden avisarse si alguno cambia de rumbo.",
    },
    oneMoveWhy: {
      en: "A tiny update keeps {b} free and helps {a} feel steady.",
      nl: "Een kort seintje houdt {b} vrij en geeft {a} rust.",
      es: "Un aviso breve mantiene libre a {b} y le da calma a {a}.",
    },
    batteryBridge: {
      en: "Give {b} permission to pivot and let {a} stay happily focused on one track.",
      nl: "Laat {b} vrij schakelen en laat {a} rustig één ding goed afronden.",
      es: "Permitan que {b} gire rápido mientras {a} disfruta profundizar en un solo tema.",
    },
    stressedBridge: {
      en: "Slow down for two minutes and name which single step actually matters next.",
      nl: "Rem twee minuten af en noem samen welke ene stap nu echt telt.",
      es: "Bajen el ritmo dos minutos y nombren el único paso que importa ahora.",
    },
    roleBridge: {
      en: "Let {b} test quick shortcuts and let {a} polish what deserves to last.",
      nl: "Laat {b} snelle routes testen en {a} verfijnen wat blijvend mag zijn.",
      es: "Dejen que {b} pruebe atajos y {a} pula lo que merece durar.",
    },
    lovedBridge: {
      en: "Share quick updates on shifts and celebrate both the spark and the finish line.",
      nl: "Geef korte updates bij wendingen en vier zowel de start als het resultaat.",
      es: "Compártanse avisos breves y celebren tanto el inicio como el cierre.",
    },
  },
  generator_projector: {
    headline: {
      en: "{a} brings steady fuel; {b} spots the clearest path.",
      nl: "{a} brengt stabiele energie; {b} ziet het helderste pad.",
      es: "{a} trae energía constante; {b} ve el camino claro.",
    },
    flowsLabel: { en: "Easy momentum", nl: "Moeiteloze stroom", es: "Flujo natural" },
    flowsDesc: {
      en: "Turning loose sparks into real plans and laughing easily together.",
      nl: "Losse vonken omzetten in echte plannen en makkelijk samen lachen.",
      es: "Convertir chispas sueltas en planes reales y reír con facilidad.",
    },
    rubsLabel: { en: "Speed mismatch", nl: "Verschil in tempo", es: "Distinto ritmo" },
    rubsDesc: {
      en: "{b} matching {a}'s stamina until hitting empty or advising unasked.",
      nl: "{b} die het tempo van {a} volgt tot de batterij leeg is of ongevraagd adviseert.",
      es: "{b} siguiendo el ritmo de {a} hasta agotarse o aconsejar sin invitación.",
    },
    dayTitle: { en: "Marathon runner beside a sprinter", nl: "Marathonloper naast een sprinter", es: "Maratonista junto a sprinter" },
    dayBody: {
      en: "{a} happily keeps building long after {b}'s battery wants a break. Stepping away for an hour keeps both of you warm and sharp.",
      nl: "{a} bouwt vrolijk door lang nadat {b} toe is aan rust. Een uurtje pauze houdt jullie allebei warm en scherp.",
      es: "{a} sigue creando mucho después de que {b} pide calma. Tomarse una pausa devuelve claridad y calidez a ambos.",
    },
    dayScript: {
      en: "I'm going to recharge for 45 minutes so I'm really here tonight. Keep going at your pace.",
      nl: "Ik laad even 45 minuten op zodat ik er vanavond echt bij ben. Ga lekker door op jouw tempo.",
      es: "Voy a recargar 45 minutos para estar de verdad presente hoy. Sigue a tu ritmo.",
    },
    oneMove: {
      en: "Protect 20 quiet minutes before dinner, then ask {a} one simple yes-or-no question about the weekend.",
      nl: "Bewaar 20 rustige minuten voor het eten en stel {a} daarna één simpele ja-of-nee-vraag over het weekend.",
      es: "Cuiden 20 minutos tranquilos antes de cenar y luego hagan a {a} una pregunta simple de sí o no.",
    },
    oneMoveWhy: {
      en: "It honors {b}'s pause and draws out {a}'s easiest, most honest answer.",
      nl: "Het geeft {b} precies rust en {a} de makkelijkste, eerlijkste vraag.",
      es: "Respeta la pausa de {b} y activa la respuesta más sincera de {a}.",
    },
    batteryBridge: {
      en: "Plan quiet pauses without guilt so {a} keeps moving while {b} recharges.",
      nl: "Plan rustpauzes zonder schuldgevoel zodat {a} doorgaat terwijl {b} oplaadt.",
      es: "Planeen pausas sin culpa para que {a} avance mientras {b} recarga.",
    },
    stressedBridge: {
      en: "Pause the debate: space calms {b}, and one fresh option unsticks {a}.",
      nl: "Pauzeer het gesprek: rust helpt {b}, een nieuwe optie helpt {a}.",
      es: "Pausen la charla: el espacio calma a {b} y una opción nueva destraba a {a}.",
    },
    roleBridge: {
      en: "Wait until {a} asks for {b}'s sharp view, then let {a} run with it.",
      nl: "Wacht tot {a} om de blik van {b} vraagt en laat {a} daarna zelf uitvoeren.",
      es: "Esperen a que {a} pida la mirada de {b} y luego dejen que {a} ejecute.",
    },
    lovedBridge: {
      en: "Appreciate {a}'s steady effort, and genuinely invite {b}'s perspective.",
      nl: "Waardeer de inzet van {a} en nodig de mening van {b} echt uit.",
      es: "Valoren el esfuerzo constante de {a} e inviten la mirada de {b}.",
    },
  },
  generator_manifestor: {
    headline: {
      en: "Steady builder energy meets bold, independent starts.",
      nl: "Stabiele bouwer ontmoet krachtige, eigenzinnige starts.",
      es: "Energía constante junto a inicios valientes y libres.",
    },
    flowsLabel: { en: "Clean traction", nl: "Heldere kracht", es: "Tracción clara" },
    flowsDesc: {
      en: "{b} sparks bold ideas; {a} brings staying power when it feels right.",
      nl: "{b} start iets nieuws; {a} geeft uithoudingsvermogen als het klopt.",
      es: "{b} enciende ideas nuevas; {a} aporta constancia cuando resuena.",
    },
    rubsLabel: { en: "Control friction", nl: "Schuring rond regie", es: "Roce por control" },
    rubsDesc: {
      en: "{a} asking for explanations too fast, or {b} moving without a heads-up.",
      nl: "{a} die te snel om uitleg vraagt, of {b} die zonder bericht vertrekt.",
      es: "{a} pidiendo explicaciones rápido, o {b} actuando sin avisar.",
    },
    dayTitle: { en: "Big launches beside steady stamina", nl: "Grote starts naast vaste energie", es: "Grandes inicios junto a constancia" },
    dayBody: {
      en: "{b} moves in powerful waves followed by deep rest. {a} keeps a steadier daily rhythm. A quick update keeps both sides relaxed.",
      nl: "{b} beweegt in krachtige golven gevolgd door diepe rust. {a} houdt een vaster dagritme aan. Een korte update houdt beide rustig.",
      es: "{b} se mueve en olas fuertes seguidas de descanso profundo. {a} lleva un ritmo diario estable. Un aviso breve relaja a ambos.",
    },
    dayScript: {
      en: "I'm heading into a solo push for an hour. I'll catch up with you once I'm done.",
      nl: "Ik duik even een uurtje alleen ergens in. Daarna praat ik je weer bij.",
      es: "Me concentro a solas una hora y te cuento cuando termine.",
    },
    oneMove: {
      en: "Trade one simple heads-up before shifting evening plans, with zero extra questioning.",
      nl: "Geef één korte update voordat je avondplannen wijzigt, zonder kruisverhoor.",
      es: "Compartan un aviso breve antes de cambiar planes por la noche, sin interrogatorios.",
    },
    oneMoveWhy: {
      en: "It respects {b}'s freedom and keeps {a} feeling warmly included.",
      nl: "Het respecteert de vrijheid van {b} en houdt {a} betrokken.",
      es: "Respeta la libertad de {b} y mantiene tranquilo a {a}.",
    },
    batteryBridge: {
      en: "Never expect {b} to match {a}'s daily hours; honor big bursts and full pauses.",
      nl: "Verwacht niet dat {b} het tempo van {a} bijhoudt; gun pieken én diepe rust.",
      es: "No esperen el mismo ritmo diario; respeten las rachas y pausas de {b}.",
    },
    stressedBridge: {
      en: "Drop the pressure to justify choices; calm space resets {b} and fresh options reset {a}.",
      nl: "Laat het verantwoorden los: ruimte helpt {b}, een nieuwe keuze helpt {a}.",
      es: "Suelten justificarse: el espacio calma a {b} y otra opción destraba a {a}.",
    },
    roleBridge: {
      en: "Let {b} open doors, and let {a} choose which ones deserve steady effort.",
      nl: "Laat {b} deuren openen en {a} kiezen waar echte energie naartoe gaat.",
      es: "Dejen que {b} abra puertas y {a} elija en cuáles invertir energía.",
    },
    lovedBridge: {
      en: "Offer {b} trust and space; offer {a} honest heads-ups and simple questions.",
      nl: "Geef {b} vertrouwen en ruimte; geef {a} korte updates en duidelijke vragen.",
      es: "Den confianza y espacio a {b}; den avisos claros y preguntas simples a {a}.",
    },
  },
  generator_reflector: {
    headline: {
      en: "Steady life force paired with a gentle, honest mirror.",
      nl: "Stabiele levenskracht naast een zachte, eerlijke spiegel.",
      es: "Fuerza constante junto a un espejo suave y honesto.",
    },
    flowsLabel: { en: "Warm reflection", nl: "Warme spiegeling", es: "Reflejo cálido" },
    flowsDesc: {
      en: "{b} notices the real mood while {a} brings grounded warmth.",
      nl: "{b} voelt de echte sfeer aan terwijl {a} rustige warmte brengt.",
      es: "{b} percibe el clima real mientras {a} aporta calidez estable.",
    },
    rubsLabel: { en: "Over-pacing", nl: "Te hoog tempo", es: "Exceso de ritmo" },
    rubsDesc: {
      en: "{b} soaking up {a}'s nonstop drive until feeling wiped out.",
      nl: "{b} die het tempo van {a} overneemt tot de energie op is.",
      es: "{b} absorbiendo la energía constante de {a} hasta agotarse.",
    },
    dayTitle: { en: "Choose the setting first", nl: "Kies eerst een fijne plek", es: "Elijan primero el lugar" },
    dayBody: {
      en: "{a} loves steady momentum; {b} feels every detail of the room. Meeting somewhere calm makes both of you shine.",
      nl: "{a} houdt van lekker doorgaan; {b} voelt elk detail van de plek. Op een rustige locatie stralen jullie allebei.",
      es: "{a} disfruta avanzar constante; {b} percibe cada detalle del entorno. Un sitio calmo potencia a ambos.",
    },
    dayScript: {
      en: "Let's take a slow walk somewhere quiet instead of filling the afternoon with errands.",
      nl: "Laten we rustig ergens wandelen in plaats van de middag vol te plannen.",
      es: "Demos un paseo tranquilo en lugar de llenar la tarde con pendientes.",
    },
    oneMove: {
      en: "Ask {b} how a room or plan actually feels before locking it in.",
      nl: "Vraag {b} hoe een plek of plan echt aanvoelt voordat je iets vastlegt.",
      es: "Pregúntenle a {b} cómo se siente un lugar o plan antes de fijarlo.",
    },
    oneMoveWhy: {
      en: "{b} spots subtle friction early and helps {a} choose better energy.",
      nl: "{b} voelt wrijving vroeg aan en helpt {a} betere keuzes maken.",
      es: "{b} detecta roces pronto y ayuda a {a} a elegir mejor.",
    },
    batteryBridge: {
      en: "Keep solo wind-down time for {b}, especially after busy days together.",
      nl: "Bewaar eigen afschakeltijd voor {b}, vooral na drukke dagen samen.",
      es: "Cuiden momentos a solas para {b}, sobre todo tras días intensos.",
    },
    stressedBridge: {
      en: "Step into fresh air and drop the rush; clarity comes back quickly.",
      nl: "Loop even naar buiten en laat haast los; helderheid keert snel terug.",
      es: "Salgan a tomar aire fresco y suelten la prisa; la calma vuelve rápido.",
    },
    roleBridge: {
      en: "Trust {b} to read the mood of the group, and let {a} drive the steady work.",
      nl: "Vertrouw op {b} voor de sfeer en laat {a} het vaste werk doen.",
      es: "Confíen en {b} para leer el ambiente y en {a} para sostener la acción.",
    },
    lovedBridge: {
      en: "Give {b} unhurried time in good places; let {a} feel appreciated for real effort.",
      nl: "Geef {b} rustige tijd op fijne plekken; waardeer de echte inzet van {a}.",
      es: "Den tiempo sin prisa en buenos lugares a {b}; reconozcan el esfuerzo de {a}.",
    },
  },
  manifesting_generator_manifesting_generator: {
    headline: {
      en: "High-speed creative duo built for lively variety.",
      nl: "Snel en creatief duo dat leeft op afwisseling.",
      es: "Dúo creativo y veloz hecho para la variedad.",
    },
    flowsLabel: { en: "Electric flow", nl: "Bruisende vaart", es: "Impulso vivo" },
    flowsDesc: {
      en: "Turning wild ideas into real plans before lunch.",
      nl: "Spontane ideeën razendsnel omzetten in echte plannen.",
      es: "Convertir ideas espontáneas en planes reales en minutos.",
    },
    rubsLabel: { en: "Two fast lanes", nl: "Twee snelle banen", es: "Dos carriles rápidos" },
    rubsDesc: {
      en: "Both changing direction fast without pausing to flag the turn.",
      nl: "Allebei snel wisselen zonder even te zeggen dat de koers verandert.",
      es: "Ambos cambiando de rumbo rápido sin avisar el giro.",
    },
    dayTitle: { en: "Keep plans flexible and spoken", nl: "Houd plannen flexibel en helder", es: "Planes flexibles y hablados" },
    dayBody: {
      en: "Neither of you likes stiff schedules. When you tell each other quick updates on the go, your shared speed feels thrilling instead of chaotic.",
      nl: "Geen van beiden houdt van strakke schema's. Met korte updates voelt jullie snelheid heerlijk in plaats van rommelig.",
      es: "A ninguno le gustan las agendas rígidas. Con avisos rápidos, su velocidad se siente emocionante y no caótica.",
    },
    dayScript: {
      en: "Quick update: I'm shifting to Plan B for an hour. Still excited for dinner!",
      nl: "Korte update: ik schakel een uurtje naar plan B. Vanavond samen eten blijft top!",
      es: "Aviso rápido: paso al plan B una hora. ¡Sigo con ganas de cenar juntos!",
    },
    oneMove: {
      en: "Agree on a one-sentence 'plan changed' text habit so nobody feels left guessing.",
      nl: "Spreek een kort 'plan gewijzigd'-berichtje af zodat niemand hoeft te raden.",
      es: "Acuerden un mensaje breve de 'cambié el plan' para no dejar dudas.",
    },
    oneMoveWhy: {
      en: "It protects spontaneity while keeping trust relaxed.",
      nl: "Het beschermt spontaniteit en houdt het vertrouwen ontspannen.",
      es: "Protege la espontaneidad y cuida la confianza.",
    },
    batteryBridge: {
      en: "Let both people follow different side-quests and reunite when the energy clicks.",
      nl: "Laat ieder eigen zijpaden volgen en kom samen als de zin klopt.",
      es: "Dejen que cada uno siga sus rutas y reencuéntrense cuando apetezca.",
    },
    stressedBridge: {
      en: "Drop half the open tabs for the evening and laugh off the rush.",
      nl: "Sluit vanavond de helft van de plannen af en lach de haast weg.",
      es: "Suelten la mitad de los pendientes esta noche y bajen revoluciones.",
    },
    roleBridge: {
      en: "Tag-team fast starts and celebrate finishing the few things that truly matter.",
      nl: "Wissel snelle starts af en rond samen de paar dingen af die echt tellen.",
      es: "Altérnense al iniciar y celebren cerrar lo que de verdad importa.",
    },
    lovedBridge: {
      en: "Keep curiosity alive, inform early on pivots, and leave room for fun.",
      nl: "Blijf nieuwsgierig, meld wendingen op tijd en houd ruimte voor plezier.",
      es: "Mantengan la curiosidad, avisen giros y dejen espacio para jugar.",
    },
  },
  manifesting_generator_projector: {
    headline: {
      en: "{a} moves fast across ideas; {b} focuses the aim.",
      nl: "{a} beweegt snel over ideeën; {b} richt de blik scherp.",
      es: "{a} avanza veloz entre ideas; {b} afina la puntería.",
    },
    flowsLabel: { en: "Sharp focus", nl: "Scherpe focus", es: "Enfoque claro" },
    flowsDesc: {
      en: "{b} turning {a}'s whirlwind into one simple, effortless win.",
      nl: "{b} die de drukte van {a} terugbrengt naar één simpele winst.",
      es: "{b} ordenando la energía de {a} en una sola jugada simple.",
    },
    rubsLabel: { en: "Pace clash", nl: "Verschil in vaart", es: "Choque de ritmo" },
    rubsDesc: {
      en: "{b} feeling dizzy trying to keep up with {a}'s multi-track speed.",
      nl: "{b} die overprikkeld raakt door het snelle tempo van {a}.",
      es: "{b} sintiéndose saturado por la velocidad múltiple de {a}.",
    },
    dayTitle: { en: "Fast sparks beside calm perspective", nl: "Snelle vonken naast rustig overzicht", es: "Chispas rápidas y mirada serena" },
    dayBody: {
      en: "{a} thrives chasing several sparks at once. {b} runs best on calm focus and real pauses. Give each other permission to move at two different speeds.",
      nl: "{a} leeft op van meerdere sporen tegelijk. {b} werkt op rustige focus en pauzes. Geef elkaar ruimte voor twee eigen snelheden.",
      es: "{a} disfruta seguir varias chispas a la vez. {b} rinde mejor con enfoque sereno y pausas. Permítanse ir a dos velocidades.",
    },
    dayScript: {
      en: "I'm happy to take two things off my list and sit quietly with you for a bit.",
      nl: "Ik streep graag twee dingen weg om even rustig bij je te zitten.",
      es: "Quito dos cosas de mi lista para sentarme un rato tranquilo contigo.",
    },
    oneMove: {
      en: "Before tackling a busy day, let {a} share the shortlist and invite {b} to pick the easiest path.",
      nl: "Laat {a} op een drukke dag het lijstje delen en nodig {b} uit om de slimste route te kiezen.",
      es: "En un día intenso, {a} comparte la lista e invita a {b} a señalar la ruta más simple.",
    },
    oneMoveWhy: {
      en: "It saves {a} hours of wasted motion and helps {b} feel genuinely seen.",
      nl: "Het scheelt {a} veel omwegen en laat {b} zich echt gezien voelen.",
      es: "Ahorra esfuerzo a {a} y hace sentir visto a {b}.",
    },
    batteryBridge: {
      en: "Never treat {b}'s quiet rest as falling behind {a}'s momentum.",
      nl: "Zie de rust van {b} nooit als achterlopen op de vaart van {a}.",
      es: "Nunca vean el descanso de {b} como quedarse atrás frente a {a}.",
    },
    stressedBridge: {
      en: "Slow down for ten quiet minutes before trying to solve ten things at once.",
      nl: "Neem tien stille minuten voordat je tien dingen tegelijk oplost.",
      es: "Respiren diez minutos en calma antes de resolver diez cosas a la vez.",
    },
    roleBridge: {
      en: "Let {a} test lively ideas and ask {b} which shortcut actually fits.",
      nl: "Laat {a} ideeën testen en vraag {b} welke route echt werkt.",
      es: "Dejen que {a} pruebe ideas y pregunten a {b} qué atajo funciona.",
    },
    lovedBridge: {
      en: "Inform {b} before big shifts, and genuinely invite {b}'s take before diving in.",
      nl: "Informeer {b} voor grote wendingen en vraag oprecht om advies.",
      es: "Avisen antes de girar y pidan la mirada de {b} con genuino interés.",
    },
  },
  manifesting_generator_manifestor: {
    headline: {
      en: "Two bold movers built on speed and honest updates.",
      nl: "Twee doeners die varen op snelheid en duidelijke updates.",
      es: "Dos fuerzas ágiles guiadas por velocidad y avisos claros.",
    },
    flowsLabel: { en: "Fast trust", nl: "Snel vertrouwen", es: "Confianza rápida" },
    flowsDesc: {
      en: "Big ideas launch cleanly without endless meetings.",
      nl: "Grote ideeën starten soepel zonder eindeloos overleg.",
      es: "Las ideas arrancan rápido sin reuniones eternas.",
    },
    rubsLabel: { en: "Surprise turns", nl: "Onverwachte bochten", es: "Giros sorpresa" },
    rubsDesc: {
      en: "Making major moves before giving each other a quick heads-up.",
      nl: "Grote stappen zetten zonder elkaar even kort bij te praten.",
      es: "Dar pasos grandes sin avisarse antes con una línea.",
    },
    dayTitle: { en: "Respect speed, share the turn", nl: "Respecteer vaart, deel de bocht", es: "Respeten la velocidad, avisen el giro" },
    dayBody: {
      en: "Both of you despise feeling micromanaged. A tiny heads-up lets {a} zip freely and lets {b} start boldly without friction.",
      nl: "Allebei een hekel aan gecontroleerd worden. Een korte update laat {a} vrij schakelen en {b} rustig starten.",
      es: "Ambos detestan sentirse controlados. Un aviso breve deja libre a {a} y tranquilo a {b}.",
    },
    dayScript: {
      en: "Just keeping you in the loop: I'm swapping plans this afternoon, back by six.",
      nl: "Even kort voor jouw overzicht: ik gooi vanmiddag mijn plan om, rond zes weer terug.",
      es: "Para que lo sepas: cambio el plan esta tarde y vuelvo a las seis.",
    },
    oneMove: {
      en: "Keep updates short and factual, never asking permission when informing works.",
      nl: "Houd updates kort en feitelijk, vraag geen toestemming waar informeren werkt.",
      es: "Mantengan avisos breves y directos, sin pedir permiso cuando basta informar.",
    },
    oneMoveWhy: {
      en: "It dissolves tension around control almost instantly.",
      nl: "Het haalt spanning rond controle er bijna meteen vanaf.",
      es: "Disuelve la tensión por el control casi al instante.",
    },
    batteryBridge: {
      en: "Give {b} extra quiet recovery after intense days alongside {a}.",
      nl: "Gun {b} extra stille hersteltijd na drukke dagen met {a}.",
      es: "Den descanso extra a {b} después de días intensos junto a {a}.",
    },
    stressedBridge: {
      en: "Take a solo breather before talking; sharp edges soften in minutes.",
      nl: "Neem eerst allebei even lucht; scherpe randjes verzachten snel.",
      es: "Tomen aire por separado antes de hablar; la tensión baja en minutos.",
    },
    roleBridge: {
      en: "Let {b} clear new ground and let {a} accelerate the best part.",
      nl: "Laat {b} nieuwe grond openen en {a} het beste deel versnellen.",
      es: "Dejen que {b} abra terreno y {a} acelere lo mejor.",
    },
    lovedBridge: {
      en: "Show love through autonomy, honest timing, and cheering each other's leaps.",
      nl: "Toon liefde door vrijheid, eerlijke updates en elkaars sprongen te steunen.",
      es: "Muestren cariño con libertad, avisos honestos y apoyo en sus saltos.",
    },
  },
  manifesting_generator_reflector: {
    headline: {
      en: "Dynamic speed balanced by a calm, honest mirror.",
      nl: "Dynamische vaart in balans met een rustige spiegel.",
      es: "Velocidad dinámica equilibrada por un espejo sereno.",
    },
    flowsLabel: { en: "Fresh perspective", nl: "Frisse blik", es: "Mirada fresca" },
    flowsDesc: {
      en: "{b} showing which wild idea actually glows in real life.",
      nl: "{b} die laat zien welk wild idee echt klopt in het dagelijks leven.",
      es: "{b} mostrando qué idea realmente brilla en la práctica.",
    },
    rubsLabel: { en: "Whirlwind fatigue", nl: "Drukte-moeheid", es: "Fatiga de ritmo" },
    rubsDesc: {
      en: "{a} moving ten steps ahead before {b} has absorbed step one.",
      nl: "{a} die tien stappen vooruit is voordat {b} stap één verwerkt heeft.",
      es: "{a} avanzando diez pasos antes de que {b} asimile el primero.",
    },
    dayTitle: { en: "Slow the room down together", nl: "Vertraag samen de omgeving", es: "Bajen juntos el ritmo del lugar" },
    dayBody: {
      en: "{a} thrives on lively action; {b} needs calm spaces and generous time. Building quiet anchors into your week keeps both happy.",
      nl: "{a} houdt van actie; {b} heeft rustige plekken en tijd nodig. Vaste rustmomenten houden jullie allebei blij.",
      es: "{a} disfruta la acción viva; {b} necesita calma y tiempo amplio. Anclar momentos serenos cuida a ambos.",
    },
    dayScript: {
      en: "I'm excited about this idea, and I'd love to hear how it feels to you next week.",
      nl: "Ik ben enthousiast over dit idee en hoor graag volgende week hoe het voor jou voelt.",
      es: "Me entusiasma esta idea y me encantaría saber cómo la sientes la próxima semana.",
    },
    oneMove: {
      en: "Try one calm outing with zero agenda this week and let {b} pick the spot.",
      nl: "Doe deze week één rustig uitje zonder agenda en laat {b} de plek kiezen.",
      es: "Hagan una salida tranquila sin agenda esta semana y dejen que {b} elija el lugar.",
    },
    oneMoveWhy: {
      en: "It grounds {a}'s speed and lets {b} feel deeply at ease.",
      nl: "Het geeft rust aan de vaart van {a} en laat {b} ontspannen.",
      es: "Asienta la velocidad de {a} y da calma real a {b}.",
    },
    batteryBridge: {
      en: "Let {a} burn extra spark solo while {b} enjoys unhurried quiet.",
      nl: "Laat {a} extra energie alleen kwijt terwijl {b} rustig oplaadt.",
      es: "Dejen que {a} canalice energía extra aparte mientras {b} descansa.",
    },
    stressedBridge: {
      en: "Change the setting first; quiet space clears the fog fast.",
      nl: "Verander eerst van plek; rust haalt de mist snel weg.",
      es: "Cambien de entorno primero; la calma despeja rápido.",
    },
    roleBridge: {
      en: "Use {b}'s calm sense of place to decide where {a}'s energy belongs.",
      nl: "Gebruik het fijne gevoel van {b} om te kiezen waar {a} energie in steekt.",
      es: "Usen la sensibilidad de {b} para guiar hacia dónde va la energía de {a}.",
    },
    lovedBridge: {
      en: "Give {b} plenty of time and calm surroundings; keep {a} informed and playful.",
      nl: "Geef {b} tijd en fijne plekken; houd het voor {a} luchtig en duidelijk.",
      es: "Den tiempo y buen ambiente a {b}; mantengan juego y claridad con {a}.",
    },
  },
  projector_projector: {
    headline: {
      en: "Two keen observers built on depth and real rest.",
      nl: "Twee scherpe kijkers die draaien op diepte en rust.",
      es: "Dos miradas agudas hechas para profundidad y calma.",
    },
    flowsLabel: { en: "Deep seeing", nl: "Echt gezien worden", es: "Mirada profunda" },
    flowsDesc: {
      en: "Feeling instantly understood without explaining every detail.",
      nl: "Je meteen begrepen voelen zonder elk detail uit te leggen.",
      es: "Sentirse comprendidos al instante sin explicar todo.",
    },
    rubsLabel: { en: "Mutual fatigue", nl: "Samen moe", es: "Cansancio mutuo" },
    rubsDesc: {
      en: "Trying to power through long days with neither battery built for hustle.",
      nl: "Lange dagen doorduwen terwijl geen van beiden gebouwd is voor haast.",
      es: "Empujar días largos sin una batería pensada para correr.",
    },
    dayTitle: { en: "Quality time beats marathon days", nl: "Kwaliteit wint van lange dagen", es: "Calidad antes que cantidad" },
    dayBody: {
      en: "You both understand why quiet pauses matter. Short, rich conversations and early nights make this connection feel restorative.",
      nl: "Jullie snappen allebei waarom stilte zo fijn is. Korte, diepe gesprekken en op tijd rusten maken dit contact voedend.",
      es: "Ambos entienden el valor de las pausas. Charlas breves y noches tranquilas hacen que el vínculo recargue.",
    },
    dayScript: {
      en: "Let's pause here and rest while the mood still feels warm and easy.",
      nl: "Laten we hier even stoppen en rusten nu de sfeer nog warm en licht is.",
      es: "Paremos aquí a descansar mientras todo se siente cálido y ligero.",
    },
    oneMove: {
      en: "Trade one sincere piece of recognition this week before offering any advice.",
      nl: "Spreek deze week één oprechte waardering uit voordat je advies geeft.",
      es: "Digan un reconocimiento sincero esta semana antes de dar cualquier consejo.",
    },
    oneMoveWhy: {
      en: "Being truly seen lights up both batteries faster than fixing anything.",
      nl: "Echt gezien worden geeft jullie allebei sneller energie dan oplossingen.",
      es: "Sentirse visto recarga más rápido que cualquier solución.",
    },
    batteryBridge: {
      en: "Build real downtime into plans; neither of you has to play the tireless host.",
      nl: "Plan echte rust in; niemand hoeft de onvermoeibare gastheer te spelen.",
      es: "Incluyan pausas reales; nadie tiene que sostener un ritmo eterno.",
    },
    stressedBridge: {
      en: "Check if you are simply tired before reading tension as a personal issue.",
      nl: "Check eerst of je gewoon moe bent voordat je spanning persoonlijk maakt.",
      es: "Revisen si solo hay cansancio antes de tomarlo como algo personal.",
    },
    roleBridge: {
      en: "Take turns inviting each other's insight so neither feels talked over.",
      nl: "Nodig om de beurt elkaars blik uit zodat niemand zich overgeslagen voelt.",
      es: "Invítense por turnos a opinar para que nadie se sienta ignorado.",
    },
    lovedBridge: {
      en: "Offer unhurried attention, real appreciation, and cozy rest together.",
      nl: "Geef rustige aandacht, oprechte waardering en fijne rustmomenten samen.",
      es: "Ofrezcan atención sin prisa, aprecio real y descanso compartido.",
    },
  },
  projector_manifestor: {
    headline: {
      en: "Two self-paced minds built on freedom and sharp ideas.",
      nl: "Twee eigenzinnige geesten met vrijheid en scherpe ideeën.",
      es: "Dos mentes de ritmo propio con libertad e ideas claras.",
    },
    flowsLabel: { en: "Clean freedom", nl: "Heldere vrijheid", es: "Libertad clara" },
    flowsDesc: {
      en: "Zero clinginess, crisp talks, and respect for quiet solo days.",
      nl: "Geen geplak, scherpe gesprekken en respect voor stille dagen.",
      es: "Cero apego pesado, charlas precisas y respeto por el silencio.",
    },
    rubsLabel: { en: "Sudden pivots", nl: "Plotse wendingen", es: "Cambios bruscos" },
    rubsDesc: {
      en: "{b} jumping ahead unannounced, or {a} feeling brushed past.",
      nl: "{b} die zonder bericht vooruit schiet, of {a} die zich overgeslagen voelt.",
      es: "{b} avanzando sin avisar, o {a} sintiendo que lo pasaron por alto.",
    },
    dayTitle: { en: "Both built for bursts, not hustle", nl: "Allebei gebouwd voor pieken", es: "Ambos hechos para rachas cortas" },
    dayBody: {
      en: "Neither of you thrives on endless output. A focused coffee or quiet walk beats assuming you have gas for a marathon weekend.",
      nl: "Geen van beiden houdt van eindeloos doorgaan. Een goede koffie werkt beter dan een volgepland weekend.",
      es: "Ninguno rinde bien corriendo sin pausa. Un café enfocado supera llenar todo el fin de semana.",
    },
    dayScript: {
      en: "You never need my permission. Just drop me a one-line note when you switch the plan.",
      nl: "Je hebt nooit toestemming nodig. Stuur gewoon één zinnetje als het plan verandert.",
      es: "No necesitas mi permiso. Solo mándame una línea cuando cambies el plan.",
    },
    oneMove: {
      en: "Send one low-pressure message this week with zero expectation of an instant reply.",
      nl: "Stuur deze week één ontspannen berichtje zonder verwachting van direct antwoord.",
      es: "Manden un mensaje ligero esta semana sin esperar respuesta inmediata.",
    },
    oneMoveWhy: {
      en: "{b} thrives on freedom, and {a} keeps energy calm while waiting.",
      nl: "{b} bloeit op bij vrijheid en {a} blijft rustig in eigen energie.",
      es: "{b} florece con libertad y {a} cuida su propia calma.",
    },
    batteryBridge: {
      en: "Plan shorter, sharper hangouts and end while energy still feels warm.",
      nl: "Plan kortere, scherpe afspraken en stop terwijl het nog goed voelt.",
      es: "Planeen encuentros breves y cierren mientras la energía sigue alta.",
    },
    stressedBridge: {
      en: "Affirm {b}'s freedom and wait to be invited back into the plan.",
      nl: "Bevestig de vrijheid van {b} en wacht op een uitnodiging om mee te denken.",
      es: "Respeten la libertad de {b} y esperen invitación para opinar.",
    },
    roleBridge: {
      en: "Let {b} launch the spark; invite {a} to shape it cleanly when ready.",
      nl: "Laat {b} starten; nodig {a} uit om scherp vorm te geven zodra het past.",
      es: "Dejen que {b} encienda el inicio e inviten a {a} a afinarlo.",
    },
    lovedBridge: {
      en: "Treat silence as trust, send short updates, and genuinely ask for insight.",
      nl: "Zie stilte als vertrouwen, stuur korte updates en vraag oprecht om blik.",
      es: "Lean el silencio como confianza, avisen breve e inviten la mirada del otro.",
    },
  },
  projector_reflector: {
    headline: {
      en: "Quiet company that mirrors truth without pressure.",
      nl: "Rustig gezelschap dat zonder druk spiegelt wat klopt.",
      es: "Compañía serena que refleja lo verdadero sin presión.",
    },
    flowsLabel: { en: "Honest calm", nl: "Eerlijke rust", es: "Calma honesta" },
    flowsDesc: {
      en: "Soft presence, zero performing, and noticing subtle shifts together.",
      nl: "Zachte aanwezigheid, niets bewijzen en fijne nuances opmerken.",
      es: "Presencia suave, cero actuar y notar juntos los matices.",
    },
    rubsLabel: { en: "Noisy rooms", nl: "Drukke plekken", es: "Lugares ruidosos" },
    rubsDesc: {
      en: "Crowded, stressful spots leave both of you foggy or drained fast.",
      nl: "Drukke, stressvolle plekken maken jullie allebei snel wazig of moe.",
      es: "Sitios llenos de ruido y prisa pueden agotarlos o confundirlos rápido.",
    },
    dayTitle: { en: "Two sensitive antennas in one room", nl: "Twee gevoelige antennes samen", es: "Dos antenas sensibles juntas" },
    dayBody: {
      en: "Neither of you pushes heavy generator output, so nature, quiet corners, and soft evenings make the whole visit glow.",
      nl: "Geen van beiden duwt voortdurend energie de ruimte in, dus natuur en rustige hoekjes doen wonderen.",
      es: "Ninguno empuja energía constante, así que la naturaleza y los rincones serenos transforman el encuentro.",
    },
    dayScript: {
      en: "Let's skip the loud spot tonight and grab a quiet walk instead.",
      nl: "Laten we die drukke plek overslaan en lekker een rustige wandeling maken.",
      es: "Saltemos el sitio ruidoso hoy y demos un paseo tranquilo.",
    },
    oneMove: {
      en: "Move your next catch-up outside on a slow walk instead of a crowded cafe.",
      nl: "Verplaats jullie volgende afspraak naar een rustige wandeling in plaats van een druk café.",
      es: "Cambien su próximo café por una caminata tranquila al aire libre.",
    },
    oneMoveWhy: {
      en: "Both of you think and feel noticeably clearer when the room is calm.",
      nl: "Jullie voelen en denken allebei veel helderder als de ruimte rustig is.",
      es: "Ambos sienten y piensan más claro cuando el entorno está en calma.",
    },
    batteryBridge: {
      en: "Pick the quiet place first; good surroundings multiply both batteries.",
      nl: "Kies eerst een rustige plek; een fijne omgeving laadt jullie allebei op.",
      es: "Elijan primero un lugar calmo; el entorno cuida la energía de ambos.",
    },
    stressedBridge: {
      en: "Step into fresh air before sorting out any small misunderstanding.",
      nl: "Ga even naar buiten voordat je een misverstand uitpraat.",
      es: "Salgan a tomar aire fresco antes de resolver cualquier desacuerdo.",
    },
    roleBridge: {
      en: "Trust {b}'s read on rooms and groups, and offer {a}'s calm insight when asked.",
      nl: "Vertrouw op het gevoel van {b} voor plekken en deel de helderheid van {a} op vraag.",
      es: "Confíen en el pulso de {b} sobre espacios y en la visión de {a} cuando la pidan.",
    },
    lovedBridge: {
      en: "Protect unhurried mornings, real invitations, and spaces that feel like home.",
      nl: "Bewaar rustige ochtenden, echte uitnodigingen en plekken die als thuis voelen.",
      es: "Protejan tiempo sin prisa, invitaciones reales y lugares acogedores.",
    },
  },
  manifestor_manifestor: {
    headline: {
      en: "Two independent forces built on mutual respect.",
      nl: "Twee onafhankelijke krachten gebouwd op respect.",
      es: "Dos fuerzas independientes unidas por respeto mutuo.",
    },
    flowsLabel: { en: "Pure respect", nl: "Puur respect", es: "Respeto puro" },
    flowsDesc: {
      en: "Honoring each other's space and bold moves with zero drama.",
      nl: "Elkaars ruimte en grote stappen gunnen zonder gedoe.",
      es: "Respetar el espacio y los saltos del otro sin drama.",
    },
    rubsLabel: { en: "Silent walls", nl: "Stille muren", es: "Muros de silencio" },
    rubsDesc: {
      en: "Both acting without warning until it feels like living on separate islands.",
      nl: "Allebei zonder bericht handelen tot het voelt als twee aparte eilanden.",
      es: "Actuar sin avisarse hasta sentirse en islas separadas.",
    },
    dayTitle: { en: "Freedom works when you inform", nl: "Vrijheid werkt met korte updates", es: "Libertad con avisos simples" },
    dayBody: {
      en: "Neither of you wants to be managed. One clean sentence before making a shift keeps the door wide open without costing independence.",
      nl: "Geen van beiden wil gestuurd worden. Eén heldere zin voor een wending houdt de deur open met alle vrijheid.",
      es: "Ninguno quiere que lo dirijan. Una frase simple antes de cambiar mantiene la cercanía intacta.",
    },
    dayScript: {
      en: "No need to negotiate this. I'm taking the morning solo and I'm free at two.",
      nl: "Geen overleg nodig. Ik pak de ochtend voor mezelf en ben om twee uur weer vrij.",
      es: "Sin necesidad de negociar: tomo la mañana a solas y estoy libre a las dos.",
    },
    oneMove: {
      en: "Share one proactive update this week before changing a shared plan.",
      nl: "Deel deze week één korte update voordat je een gedeeld plan aanpast.",
      es: "Compartan un aviso breve antes de mover un plan compartido.",
    },
    oneMoveWhy: {
      en: "Informing buys more peace and freedom than silence ever does.",
      nl: "Informeren geeft meer rust en vrijheid dan stil blijven.",
      es: "Informar da mucha más paz y libertad que callar.",
    },
    batteryBridge: {
      en: "Celebrate separate recovery days; missing each other keeps things warm.",
      nl: "Vier aparte oplaaddagen; dat houdt de verbinding warm en licht.",
      es: "Celebren días separados de descanso; eso mantiene la calidez.",
    },
    stressedBridge: {
      en: "Give quiet space without chasing; return once the edge has passed.",
      nl: "Geef stilte zonder erachteraan te jagen; kom terug zodra de rust terug is.",
      es: "Den calma sin presionar; vuelvan a hablar cuando baje la tensión.",
    },
    roleBridge: {
      en: "Own separate lanes cleanly and meet at the moments that excite both.",
      nl: "Pak ieder eigen lijnen en ontmoet elkaar waar allebei vuur voelt.",
      es: "Lleven sus carriles aparte y encuéntrense en lo que entusiasma a ambos.",
    },
    lovedBridge: {
      en: "Offer total trust, zero nagging, and simple heads-ups before big shifts.",
      nl: "Bied volledig vertrouwen, geen controle en korte updates voor wendingen.",
      es: "Ofrezcan confianza plena, cero presión y avisos simples.",
    },
  },
  manifestor_reflector: {
    headline: {
      en: "Bold sparks grounded by a slow, honest mirror.",
      nl: "Krachtige vonken geaard door een eerlijke spiegel.",
      es: "Chispas valientes equilibradas por un espejo honesto.",
    },
    flowsLabel: { en: "Truthful calm", nl: "Eerlijke rust", es: "Calma sincera" },
    flowsDesc: {
      en: "{b} reflecting cleanly how {a}'s moves land in the room.",
      nl: "{b} die eerlijk spiegelt hoe de stappen van {a} landen.",
      es: "{b} reflejando con nitidez cómo aterrizan los pasos de {a}.",
    },
    rubsLabel: { en: "Sudden shocks", nl: "Plotse schokken", es: "Sobresaltos" },
    rubsDesc: {
      en: "{a} moving so fast that {b} loses the grounding of the space.",
      nl: "{a} die zo snel gaat dat {b} de rust van de plek verliest.",
      es: "{a} moviéndose tan rápido que {b} pierde su calma.",
    },
    dayTitle: { en: "One heads-up protects both rhythms", nl: "Eén update beschermt beide ritmes", es: "Un aviso cuida ambos ritmos" },
    dayBody: {
      en: "{a} launches bold waves; {b} feels every ripple. Sharing a gentle note ahead of time keeps {a} free and keeps {b} steady.",
      nl: "{a} zet krachtige golven in gang; {b} voelt elke rimpeling. Een rustig bericht vooraf geeft beiden gemak.",
      es: "{a} abre olas intensas; {b} siente cada eco. Avisar antes mantiene libre a {a} y sereno a {b}.",
    },
    dayScript: {
      en: "I'm switching gears for the evening, no pressure to join unless it feels good.",
      nl: "Ik gooi het plan voor vanavond om; voel je vrij om alleen aan te haken als het goed voelt.",
      es: "Cambio el plan de esta noche; únete solo si te resuena ahora.",
    },
    oneMove: {
      en: "Give {b} a calm heads-up before shifting plans, then enjoy their honest read.",
      nl: "Geef {b} een rustige update voor een wending en luister naar de eerlijke spiegel.",
      es: "Avisa a {b} con calma antes de cambiar planes y escucha su mirada honesta.",
    },
    oneMoveWhy: {
      en: "Gentle notice removes tension while honoring both rhythms.",
      nl: "Een zachte update haalt spanning weg en eert beide ritmes.",
      es: "Un aviso suave quita tensión y respeta ambos ritmos.",
    },
    batteryBridge: {
      en: "Both need real solo recovery; keep social plans light and optional.",
      nl: "Allebei echte rust nodig; houd sociale plannen luchtig en vrijblijvend.",
      es: "Ambos necesitan descanso a solas; mantengan planes sociales livianos.",
    },
    stressedBridge: {
      en: "Pause in a quiet spot; fresh air helps both reset naturally.",
      nl: "Neem een pauze op een rustige plek; frisse lucht helpt meteen.",
      es: "Hagan pausa en un sitio tranquilo; el aire fresco ordena a ambos.",
    },
    roleBridge: {
      en: "Let {a} initiate boldly and use {b}'s feedback on timing and place.",
      nl: "Laat {a} krachtig starten en gebruik {b}'s gevoel voor plek en timing.",
      es: "Dejen que {a} inicie y apoyen el paso en el pulso de {b}.",
    },
    lovedBridge: {
      en: "Respect {a}'s autonomy and give {b} unhurried space in good places.",
      nl: "Respecteer de vrijheid van {a} en geef {b} tijd op fijne plekken.",
      es: "Respeten la libertad de {a} y den calma y buen entorno a {b}.",
    },
  },
  reflector_reflector: {
    headline: {
      en: "Two rare mirrors shaped by place and gentle time.",
      nl: "Twee zeldzame spiegels gevormd door plek en tijd.",
      es: "Dos espejos raros guiados por lugar y tiempo calmo.",
    },
    flowsLabel: { en: "Spacious wonder", nl: "Ruime verwondering", es: "Asombro sereno" },
    flowsDesc: {
      en: "Feeling totally free to change with the day and stay curious.",
      nl: "Alle ruimte om mee te bewegen met de dag en nieuwsgierig te blijven.",
      es: "Libertad total de fluir con cada día y mantener la curiosidad.",
    },
    rubsLabel: { en: "Shared drift", nl: "Samen meewaaien", es: "Deriva compartida" },
    rubsDesc: {
      en: "Picking up the mood of loud places or rushing big choices together.",
      nl: "De sfeer van drukke plekken overnemen of samen grote keuzes overhaasten.",
      es: "Absorber el estrés de sitios ruidosos o apurar decisiones juntos.",
    },
    dayTitle: { en: "Your environment sets the whole mood", nl: "Jullie omgeving bepaalt de sfeer", es: "El entorno define todo el clima" },
    dayBody: {
      en: "With so much openness, the right park, cafe, or corner transforms how you both feel. Treat calm places as your number one habit.",
      nl: "Met zoveel openheid verandert een fijne plek meteen hoe jullie je voelen. Maak rustige plekken jullie vaste gewoonte.",
      es: "Con tanta apertura, el lugar adecuado transforma cómo se sienten ambos. Elijan espacios serenos primero.",
    },
    dayScript: {
      en: "Does this spot feel refreshing to you today, or should we move somewhere quieter?",
      nl: "Voelt deze plek vandaag licht voor je, of gaan we ergens rustiger zitten?",
      es: "¿Este sitio se siente ligero hoy, o nos movemos a un lugar más tranquilo?",
    },
    oneMove: {
      en: "Choose one favorite calm spot together and revisit it on different days this month.",
      nl: "Kies samen één favoriete rustige plek en bezoek die op verschillende dagen deze maand.",
      es: "Elijan un lugar tranquilo favorito y visítenlo en distintos días este mes.",
    },
    oneMoveWhy: {
      en: "Familiar calm lets both of you hear what is genuinely true over time.",
      nl: "Bekende rust laat jullie allebei voelen wat echt klopt door de tijd heen.",
      es: "La calma conocida les deja escuchar lo verdadero con claridad.",
    },
    batteryBridge: {
      en: "Protect slow mornings and reset separately after crowded events.",
      nl: "Bescherm rustige ochtenden en laad apart op na drukke plekken.",
      es: "Protejan mañanas lentas y descansen tras eventos con mucha gente.",
    },
    stressedBridge: {
      en: "Change the room first before deciding anything is wrong between you.",
      nl: "Wissel eerst van ruimte voordat je denkt dat er iets mis is tussen jullie.",
      es: "Cambien de espacio antes de suponer que hay un problema entre ambos.",
    },
    roleBridge: {
      en: "Share observations gently and let big decisions unfold over weeks.",
      nl: "Deel wat je opmerkt rustig en geef grote keuzes weken de tijd.",
      es: "Compartan lo que perciben y dejen que lo importante madure semanas.",
    },
    lovedBridge: {
      en: "Treasure unhurried conversations, beautiful rooms, and zero pressure to stay fixed.",
      nl: "Koester rustige gesprekken, fijne plekken en nul druk om vast te staan.",
      es: "Cuiden charlas sin prisa, buenos lugares y cero presión por definirse.",
    },
  },
};

function fixPairGrammar(text: string, lang: Lang): string {
  if (lang === "en") {
    const baseVerbs: Record<string, string> = {
      enjoys: "enjoy",
      thrives: "thrive",
      brings: "bring",
      spots: "spot",
      sparks: "spark",
      moves: "move",
      asks: "ask",
      benefits: "benefit",
      clears: "clear",
      feels: "feel",
      finds: "find",
      focuses: "focus",
      gets: "get",
      has: "have",
      holds: "hold",
      keeps: "keep",
      knows: "know",
      launches: "launch",
      loses: "lose",
      loves: "love",
      needs: "need",
      notices: "notice",
      reacts: "react",
      recharges: "recharge",
      runs: "run",
      wants: "want",
      is: "are",
    };
    const verbPattern = Object.keys(baseVerbs).join("|");
    return text
      .replace(/\bYou's\b/g, "Your")
      .replace(/\byou's\b/g, "your")
      .replace(
        new RegExp(`(?<!\\bof\\s)\\b([Yy]ou)(\\s+happily|\\s+still)?\\s+(${verbPattern})\\b`, "g"),
        (_m, pron: string, adv: string | undefined, verb: string) =>
          `${pron}${adv || ""} ${baseVerbs[verb] || verb}`,
      )
      .replace(/\.\s+you\b/g, ". You");
  }
  if (lang === "nl") {
    return text
      .replace(/\bJij's\b/g, "Jouw")
      .replace(/\bjij's\b/g, "jouw")
      .replace(/\b([Jj])ij\s+heeft\b/g, "$1ij hebt")
      .replace(
        /\b(van|voor|met|bij|naast|op|naar|aan|laat|Laat|geef|Geef|geeft|houdt|helpt|zet|bied|vraag|Vraag|gun|Gun|informeer|Informeer|stel|Stel|scheelt|over|rond|tegenover|door)\s+jij\b/g,
        "$1 jou",
      )
      .replace(/\.\s+jij\b/g, ". Jij")
      .replace(/\.\s+jou\b/g, ". Jou");
  }
  const esVerbMap: Record<string, string> = {
    abra: "abras",
    abre: "abres",
    acelere: "aceleres",
    aclara: "aclaras",
    afina: "afinas",
    aporta: "aportas",
    asimile: "asimiles",
    avance: "avances",
    avanza: "avanzas",
    brilla: "brillas",
    canalice: "canalices",
    comparte: "compartes",
    cuida: "cuidas",
    decide: "decides",
    descansa: "descansas",
    descanse: "descanses",
    detecta: "detectas",
    disfruta: "disfrutas",
    ejecute: "ejecutes",
    elija: "elijas",
    encienda: "enciendas",
    enciende: "enciendes",
    florece: "floreces",
    gire: "gires",
    inicie: "inicies",
    lleva: "llevas",
    necesita: "necesitas",
    percibe: "percibes",
    pida: "pidas",
    pide: "pides",
    piense: "pienses",
    pierde: "pierdes",
    pruebe: "pruebes",
    pula: "pulas",
    quiere: "quieres",
    reacciona: "reaccionas",
    recarga: "recargas",
    rinde: "rindes",
    sabe: "sabes",
    siente: "sientes",
    sigue: "sigues",
    sostiene: "sostienes",
    trae: "traes",
    ve: "ves",
  };
  const esVerbs = Object.keys(esVerbMap).join("|");
  return text
    .replace(/\b(frente\s+a|para|con|de|en|a)\s+tú\b/gi, (_m, prep: string) =>
      prep.toLowerCase() === "con" ? "contigo" : `${prep} ti`,
    )
    .replace(/\b([Tt]ú)\s+se\s+mueve\b/g, (_m, pron: string) => `${pron} te mueves`)
    .replace(/\b([Tt]ú)\s+lo\s+siente\b/g, (_m, pron: string) => `${pron} lo sientes`)
    .replace(
      new RegExp(`\\b([Tt]ú)\\s+(${esVerbs})\\b`, "g"),
      (_m, pron: string, v: string) => `${pron} ${esVerbMap[v] || v}`,
    )
    .replace(/\.\s+tú\b/g, ". Tú");
}

function resolveTypePair(a: HdTypeSlug, b: HdTypeSlug, lang: Lang, friendName: string) {
  const ia = TYPE_ORDER.indexOf(a);
  const ib = TYPE_ORDER.indexOf(b);
  const swapped = ia > ib;
  const first = swapped ? b : a;
  const second = swapped ? a : b;
  const story = TYPE_PAIR_STORIES[`${first}_${second}`] || TYPE_PAIR_STORIES.generator_projector;
  const youLabel = lang === "nl" ? "jij" : lang === "es" ? "tú" : "you";
  const aName = swapped ? friendName : youLabel;
  const bName = swapped ? youLabel : friendName;
  const vars = { a: aName, b: bName };
  const apply = (entry: L3) => {
    const raw = pick(lang, entry);
    const filled = fill(raw, vars);
    const fixed = fixPairGrammar(filled, lang);
    return raw.startsWith("{a}") || raw.startsWith("{b}")
      ? fixed.charAt(0).toUpperCase() + fixed.slice(1)
      : fixed;
  };
  const sameType = a === b;
  return {
    headline: apply(story.headline),
    flowsLabel: apply(story.flowsLabel),
    flowsDesc: apply(story.flowsDesc),
    rubsLabel: apply(story.rubsLabel),
    rubsDesc: apply(story.rubsDesc),
    dayTitle: apply(story.dayTitle),
    dayBody: apply(story.dayBody),
    dayScript: apply(story.dayScript),
    oneMoveAction: apply(story.oneMove),
    oneMoveWhy: apply(story.oneMoveWhy),
    batteryBridge: apply(story.batteryBridge),
    stressedBridge: apply(story.stressedBridge),
    roleBridge: apply(story.roleBridge),
    lovedBridge: apply(story.lovedBridge),
    batteryAlign: (
      sameType ||
      ((a === "projector" || a === "manifestor") && (b === "projector" || b === "manifestor")) ||
      (isMotorType(a) && isMotorType(b))
        ? "same"
        : "different"
    ) as EssAlignKind,
    stressedAlign: (sameType ? "same" : "different") as EssAlignKind,
    roleAlign: (sameType ? "same" : "teamwork") as EssAlignKind,
  };
}

const AUTH_SHORT_QC: Record<AuthFamily, L3> = {
  slow_wave: {
    en: "Sleep on big calls",
    nl: "Slaap er een nachtje over",
    es: "Duerme sobre lo importante",
  },
  instant: {
    en: "Instant body yes or no",
    nl: "Direct ja of nee in je lijf",
    es: "Sí o no rápido en el cuerpo",
  },
  talk_out: {
    en: "Hear yourself talk it out",
    nl: "Hoor jezelf erover praten",
    es: "Escúchate hablar en voz alta",
  },
  lunar: {
    en: "Take a full month on big calls",
    nl: "Neem een maand voor grote keuzes",
    es: "Date un mes en lo importante",
  },
};

const FAMILY_ORDER: AuthFamily[] = ["slow_wave", "instant", "talk_out", "lunar"];

type AuthPairStory = { title: L3; body: L3; script: L3; bridge: L3 };

const AUTH_PAIR_STORIES: Record<string, AuthPairStory> = {
  slow_wave_slow_wave: {
    title: { en: "Two waves that settle with sleep", nl: "Twee golven die rustig landen", es: "Dos olas que se aclaran con calma" },
    body: {
      en: "Neither of you trusts snap promises. Giving big choices a quiet night or two lets both true answers arrive without regret.",
      nl: "Geen van beiden vertrouwt op snelle beloftes. Een nachtje slapen geeft jullie allebei een rustig, echt antwoord.",
      es: "Ninguno confía en promesas apuradas. Dar una o dos noches tranquilas trae respuestas reales para ambos.",
    },
    script: {
      en: "Let's sleep on this tonight and see how we both feel tomorrow morning.",
      nl: "Laten we er een nachtje over slapen en morgenochtend voelen hoe het staat.",
      es: "Consultémoslo con la almohada hoy y vemos mañana cómo se siente.",
    },
    bridge: {
      en: "Never force a verdict during a high or low mood; wait until tomorrow feels neutral.",
      nl: "Forceer geen keuze in een piek of dal; wacht tot morgen rustig voelt.",
      es: "No decidan en un pico ni en un bajón; esperen a sentirse serenos.",
    },
  },
  slow_wave_instant: {
    title: { en: "Fast instinct meets slow clarity", nl: "Snelle intuïtie ontmoet rustige helderheid", es: "Instinto rápido y claridad lenta" },
    body: {
      en: "{b} knows quickly what feels right. {a} needs a calm night or two for feelings to settle. Both speeds are right; nobody is stalling.",
      nl: "{b} weet snel wat klopt. {a} heeft een rustige nacht nodig voordat het echte ja helder wordt. Beide snelheden kloppen precies.",
      es: "{b} sabe rápido qué resuena. {a} necesita una noche tranquila para sentir su sí verdadero. Ambos ritmos son válidos.",
    },
    script: {
      en: "I love that you're ready. Give me until tomorrow morning to feel my clear yes.",
      nl: "Fijn dat jij er klaar voor bent. Geef mij tot morgenochtend om mijn echte ja te voelen.",
      es: "Me encanta que ya lo sientas claro. Dame hasta mañana para sentir mi sí verdadero.",
    },
    bridge: {
      en: "Ask {b} simple yes-or-no questions, and give {a} until morning to confirm.",
      nl: "Stel {b} simpele ja/nee-vragen en geef {a} tot morgenochtend om te bevestigen.",
      es: "Hagan preguntas de sí o no a {b} y den hasta mañana a {a}.",
    },
  },
  slow_wave_talk_out: {
    title: { en: "Talking aloud meets sleeping on it", nl: "Hardop denken ontmoet een nachtje slapen", es: "Hablar en voz alta y dormirlo" },
    body: {
      en: "{b} clears thoughts by speaking freely with trusted people; {a} finds truth only after the mood settles. Listen without rushing a verdict.",
      nl: "{b} krijgt helderheid door hardop te praten; {a} pas als het gevoel gezakt is. Luister rustig zonder meteen een knoop door te hakken.",
      es: "{b} aclara al escucharse hablar; {a} cuando la emoción se asienta. Escuchen sin apurar un cierre.",
    },
    script: {
      en: "Talk it out with me tonight, and we'll make the actual call tomorrow.",
      nl: "Praat het vanavond lekker hardop uit, dan beslissen we morgen echt.",
      es: "Háblalo conmigo esta noche y tomamos la decisión real mañana.",
    },
    bridge: {
      en: "Let {b} vent freely as a sounding board, then let {a} sleep before committing.",
      nl: "Laat {b} vrij hardop sparren en laat {a} erover slapen voordat jullie iets vastleggen.",
      es: "Dejen que {b} piense en voz alta y que {a} descanse antes de decidir.",
    },
  },
  slow_wave_lunar: {
    title: { en: "Patience is your shared strength", nl: "Geduld is jullie gedeelde kracht", es: "La paciencia es su fuerza común" },
    body: {
      en: "Neither of you thrives on snap commitments. {a} wants a calm day or two; {b} benefits from revisiting big choices across weeks.",
      nl: "Geen van beiden houdt van overhaaste beloftes. {a} wil een dag of twee rust; {b} bekijkt grote keuzes graag over weken.",
      es: "Ninguno rinde con decisiones rápidas. {a} pide un par de días; {b} necesita revisar lo grande con semanas.",
    },
    script: {
      en: "No rush to decide tonight. Let's check back next week and see what still feels right.",
      nl: "Geen haast om vanavond te kiezen. Laten we volgende week kijken wat nog klopt.",
      es: "Sin prisa hoy. Lo volvemos a mirar la próxima semana.",
    },
    bridge: {
      en: "Revisit big options gently over time instead of expecting one decisive talk.",
      nl: "Kom rustig terug op grote plannen in plaats van alles in één gesprek te beslissen.",
      es: "Vuelvan a conversar opciones grandes con tiempo, no en una sola charla.",
    },
  },
  instant_instant: {
    title: { en: "Quick, honest signals together", nl: "Snelle, eerlijke signalen samen", es: "Señales rápidas y honestas juntos" },
    body: {
      en: "You both pick up fast body answers in the moment. Keep questions crisp and direct so you never drown a clean yes in overthinking.",
      nl: "Jullie voelen allebei snel het echte antwoord in je lijf. Houd vragen kort en helder zodat je het niet kapotdenkt.",
      es: "Ambos perciben respuestas rápidas en el cuerpo. Hagan preguntas directas para no sobrepensar.",
    },
    script: {
      en: "Don't overthink it: right this second, is it a yes or a no for you?",
      nl: "Niet te lang nadenken: is dit nu meteen een ja of een nee voor jou?",
      es: "Sin pensarlo demasiado: en este instante, ¿es un sí o un no para ti?",
    },
    bridge: {
      en: "Trust the first clean gut reaction instead of debating pros and cons for hours.",
      nl: "Vertrouw op de eerste heldere reactie in plaats van uren lijstjes maken.",
      es: "Confíen en la primera señal clara en vez de debatir horas.",
    },
  },
  instant_talk_out: {
    title: { en: "Quick gut meets talking it through", nl: "Snelle buik ontmoet hardop sparren", es: "Instinto rápido y charla abierta" },
    body: {
      en: "{a} knows in a heartbeat; {b} needs a calm voice check to hear what actually lands. Give {b} room to speak without jumping straight to the answer.",
      nl: "{a} weet het in één tel; {b} heeft ruimte nodig om hardop te horen wat klopt. Geef {b} die plek zonder meteen te antwoorden.",
      es: "{a} lo siente al instante; {b} necesita escucharse hablar para confirmarlo. Den espacio sin interrumpir.",
    },
    script: {
      en: "I already have my hunch, tell me out loud how this sounds to you.",
      nl: "Ik weet mijn gevoel al, vertel eens hardop hoe dit voor jou klinkt.",
      es: "Ya tengo mi pulso; cuéntame en voz alta cómo te suena a ti.",
    },
    bridge: {
      en: "Let {b} talk freely without fixing it, while {a} holds a crisp yes or no.",
      nl: "Laat {b} vrijuit praten zonder meteen op te lossen; {a} houdt het eigen gevoel kort.",
      es: "Dejen hablar libremente a {b} mientras {a} sostiene su sí o no simple.",
    },
  },
  instant_lunar: {
    title: { en: "Fast gut beside a patient cycle", nl: "Snelle intuïtie naast een rustige cyclus", es: "Pulso rápido y ciclo paciente" },
    body: {
      en: "{a} reacts fast in the moment; {b} gets clear on big decisions over roughly a month. Split small everyday picks from big life choices.",
      nl: "{a} reageert snel in het moment; {b} krijgt grote keuzes helder over ongeveer een maand. Scheid kleine van grote beslissingen.",
      es: "{a} decide rápido en el momento; {b} aclara lo grande en un mes. Separen lo cotidiano de lo importante.",
    },
    script: {
      en: "Today's dinner is easy, and we can give the big move all the time you need.",
      nl: "Het eten vanavond is simpel en de grote stap krijgt alle tijd die jij nodig hebt.",
      es: "Lo de hoy es simple, y el paso grande toma todo el tiempo que necesites.",
    },
    bridge: {
      en: "Let {a} handle quick daily calls while giving {b} weeks on major moves.",
      nl: "Laat {a} kleine keuzes vlot doen en geef {b} weken voor grote stappen.",
      es: "Dejen lo pequeño rápido a {a} y den semanas a {b} para lo grande.",
    },
  },
  talk_out_talk_out: {
    title: { en: "Two minds that clear by speaking", nl: "Twee geesten die helder worden door praten", es: "Dos mentes que se aclaran al hablar" },
    body: {
      en: "You both discover what is true by hearing your own voice in a healthy room. Take turns listening calmly instead of arguing.",
      nl: "Jullie horen allebei wat echt klopt zodra je het hardop zegt in goed gezelschap. Luister om de beurt zonder te overtuigen.",
      es: "Ambos descubren su verdad al escucharse en un espacio sano. Escúchense por turnos sin discutir.",
    },
    script: {
      en: "Don't solve it yet, just let me think out loud for five minutes and then it's your turn.",
      nl: "Los het nog niet op, laat me vijf minuten hardop denken en daarna ben jij.",
      es: "No lo resuelvas aún, déjame pensar en voz alta cinco minutos y luego sigues tú.",
    },
    bridge: {
      en: "Act as warm sounding boards for each other, never as a debate panel.",
      nl: "Wees elkaars rustige klankbord, geen jury die elkaar moet overtuigen.",
      es: "Sean espejos tranquilos entre sí, nunca un debate.",
    },
  },
  talk_out_lunar: {
    title: { en: "Sounding boards across real time", nl: "Klankbord over langere tijd", es: "Espejo hablado con calma" },
    body: {
      en: "{a} loves talking an option out once or twice; {b} benefits from talking it out across several days and rooms. Good company makes both shine.",
      nl: "{a} praat iets graag een keer hardop door; {b} doet dat fijn op meerdere dagen en plekken. Goed gezelschap helpt beiden.",
      es: "{a} aclara hablando un par de veces; {b} disfruta conversarlo en distintos días y lugares.",
    },
    script: {
      en: "Let's take this question on a walk this week and again next week before deciding.",
      nl: "Laten we deze vraag deze week én volgende week meenemen op een wandeling.",
      es: "Llevemos esta pregunta a caminar esta semana y la próxima antes de decidir.",
    },
    bridge: {
      en: "Use relaxed walks and fresh rooms so both voices hear themselves clearly.",
      nl: "Gebruik rustige wandelingen en fijne plekken zodat jullie jezelf helder horen.",
      es: "Usen paseos y lugares calmos para escucharse con nitidez.",
    },
  },
  lunar_lunar: {
    title: { en: "Slow time as your shared compass", nl: "Tijd als jullie gedeelde kompas", es: "El tiempo lento como brújula común" },
    body: {
      en: "Big decisions clarify over roughly a month for both of you. Enjoy sampling options across calm places instead of locking in too early.",
      nl: "Grote keuzes worden voor jullie allebei helder over ongeveer een maand. Proef opties op rustige plekken zonder haast.",
      es: "Las grandes decisiones se aclaran en un mes para ambos. Exploren opciones en calma sin apurarse.",
    },
    script: {
      en: "Let's revisit this in a couple of weeks and see what still lights us up.",
      nl: "Laten we hier over een paar weken naar terugkijken en voelen wat nog klopt.",
      es: "Revisemos esto en un par de semanas para ver qué sigue resonando.",
    },
    bridge: {
      en: "Treat a month-long pause on big choices as normal wisdom, not delay.",
      nl: "Zie een maand pauze bij grote keuzes als wijsheid, niet als uitstel.",
      es: "Vean un mes de calma como sabiduría, no como retraso.",
    },
  },
};

function resolveAuthPair(
  selfAuth: string | null | undefined,
  friendAuth: string | null | undefined,
  lang: Lang,
  friendName: string,
) {
  const fa = normalizeAuthFamily(selfAuth);
  const fb = normalizeAuthFamily(friendAuth);
  const ia = FAMILY_ORDER.indexOf(fa);
  const ib = FAMILY_ORDER.indexOf(fb);
  const swapped = ia > ib;
  const first = swapped ? fb : fa;
  const second = swapped ? fa : fb;
  const story = AUTH_PAIR_STORIES[`${first}_${second}`] || AUTH_PAIR_STORIES.slow_wave_instant;
  const youLabel = lang === "nl" ? "jij" : lang === "es" ? "tú" : "you";
  const aName = swapped ? friendName : youLabel;
  const bName = swapped ? youLabel : friendName;
  const vars = { a: aName, b: bName };
  const apply = (entry: L3) => {
    const raw = pick(lang, entry);
    const filled = fill(raw, vars);
    const fixed = fixPairGrammar(filled, lang);
    return raw.startsWith("{a}") || raw.startsWith("{b}")
      ? fixed.charAt(0).toUpperCase() + fixed.slice(1)
      : fixed;
  };
  const aShort = displayAuthorityShort(selfAuth || "", lang) || displayAuthorityShort("Emotional", lang);
  const bShort = displayAuthorityShort(friendAuth || "", lang) || displayAuthorityShort("Sacral", lang);
  return {
    align: (fa === fb ? "same" : "different") as EssAlignKind,
    youShort: pick(lang, AUTH_SHORT_QC[fa]),
    themShort: pick(lang, AUTH_SHORT_QC[fb]),
    bridge: apply(story.bridge),
    choiceMeta: `${aShort} + ${bShort}`,
    choiceTitle: apply(story.title),
    choiceBody: apply(story.body),
    choiceScript: apply(story.script),
  };
}

export function buildSoulEssentialsModel(input: {
  result: SoulSyncResult;
  friendLabel?: string | null;
  isPartner: boolean;
  locale: DisplayLocale;
}): SoulEssentialsModel {
  const { result, isPartner, locale } = input;
  const lang = langOf(locale);
  const friendName =
    partnerFirstNameFromLabel(result.friend?.label || input.friendLabel) ||
    (lang === "nl" ? "de ander" : lang === "es" ? "esta persona" : "them");

  const selfType = normalizeType(result.self?.type);
  const friendType = normalizeType(result.friend?.type);
  const pairMeta = [
    quietTypeProfile(result.self?.type, result.self?.profile, locale) ||
      displayType(result.self?.type || "", locale),
    quietTypeProfile(result.friend?.type, result.friend?.profile, locale) ||
      displayType(result.friend?.type || "", locale),
  ]
    .filter(Boolean)
    .join(" + ");

  const tPair = resolveTypePair(selfType, friendType, lang, friendName);
  const aPair = resolveAuthPair(
    result.self?.authority,
    result.friend?.authority,
    lang,
    friendName,
  );

  // Build 9-bead energy strip from conditioning_strip + composite defined centers
  const strip = Array.isArray(result.conditioning_strip) ? result.conditioning_strip : [];
  const compositeDefined = result.composite?.defined_centers ?? null;
  const stripByCenter = new Map(strip.map((row) => [row.center, row]));
  let steadyCount = 0;
  let sparkedCount = 0;
  let openCount = 0;

  const beads: EssBead[] = CANONICAL_CENTER_ORDER.map((centerKey) => {
    const row = stripByCenter.get(centerKey);
    const isBothOpen = row?.direction === "both_open";
    const isSparked = Boolean(
      row && bothOpenDefinedTogether(row.direction, centerKey, compositeDefined),
    );
    const state: EssBeadState = isSparked
      ? "sparked"
      : isBothOpen || (!row && Array.isArray(compositeDefined) && !compositeDefined.includes(centerKey))
        ? "open"
        : "steady";

    if (state === "sparked") sparkedCount += 1;
    else if (state === "open") openCount += 1;
    else steadyCount += 1;

    return {
      key: centerKey,
      name: pick(lang, CENTER_NAMES[centerKey]),
      state,
      desc: pick(lang, CENTER_DESC[centerKey][state]),
    };
  });

  const counts = safeSoulCenterCounts(strip, result.composite, locale);
  const steadiedTotal = counts ? counts.compositeDefined : steadyCount + sparkedCount;
  const centersStatLabel =
    lang === "nl"
      ? `${steadiedTotal} van 9 stabiel`
      : lang === "es"
        ? `${steadiedTotal} de 9 firmes`
        : `${steadiedTotal} of 9 steadied`;

  // Pick top shared open center for "The 1 thing to watch"
  const openKeys = beads.filter((b) => b.state === "open").map((b) => b.key);
  const topOpenKey = WATCH_PRIORITY.find((k) => openKeys.includes(k)) ?? null;
  const watchEntry = topOpenKey ? WATCH_COPY[topOpenKey] : ALL_DEFINED_WATCH;

  // Channel summary + Moment 3 ("What lights you up")
  const emEntries = readChannelEntries(result.channel_roles, "electromagnetic");
  const compEntries = readChannelEntries(result.channel_roles, "companionship");
  const growEntries = readChannelEntries(result.channel_roles, "compromise");
  const soloEntries = readChannelEntries(result.channel_roles, "dominance");

  const statBits: string[] = [];
  if (emEntries.length > 0) {
    statBits.push(
      lang === "nl"
        ? `${emEntries.length} ${emEntries.length === 1 ? "vonk" : "vonken"}`
        : lang === "es"
          ? `${emEntries.length} ${emEntries.length === 1 ? "chispa" : "chispas"}`
          : `${emEntries.length} ${emEntries.length === 1 ? "spark" : "sparks"}`,
    );
  }
  if (compEntries.length > 0) {
    statBits.push(
      lang === "nl"
        ? `${compEntries.length} ${compEntries.length === 1 ? "groef" : "groeven"}`
        : lang === "es"
          ? `${compEntries.length} ${compEntries.length === 1 ? "afinidad" : "afinidades"}`
          : `${compEntries.length} ${compEntries.length === 1 ? "groove" : "grooves"}`,
    );
  }
  if (growEntries.length > 0) {
    statBits.push(
      lang === "nl"
        ? `${growEntries.length} ${growEntries.length === 1 ? "aandachtspunt" : "aandachtspunten"}`
        : lang === "es"
          ? `${growEntries.length} ${growEntries.length === 1 ? "cuidado" : "cuidados"}`
          : `${growEntries.length} ${growEntries.length === 1 ? "watch-out" : "watch-outs"}`,
    );
  }
  const channelsStatLabel =
    statBits.length > 0
      ? statBits.join(" · ")
      : lang === "nl"
        ? "Open spiegel · 0 botsingen"
        : lang === "es"
          ? "Espejo abierto · 0 choques"
          : "Open mirror · 0 clashes";

  let sparkMoment: EssMoment;
  if (emEntries.length > 0) {
    const first = emEntries[0];
    const chName = displayChannelName(first.channelId || first.gates, first.channel, locale);
    sparkMoment = {
      id: "spark",
      meta:
        lang === "nl"
          ? `${emEntries.length} ${emEntries.length === 1 ? "vonk actief" : "vonken actief"}`
          : lang === "es"
            ? `${emEntries.length} ${emEntries.length === 1 ? "chispa activa" : "chispas activas"}`
            : `${emEntries.length} ${emEntries.length === 1 ? "spark" : "sparks"} active`,
      title:
        lang === "nl"
          ? `Samen gaat ${chName} aan`
          : lang === "es"
            ? `Juntos encienden ${chName}`
            : `Together you switch on ${chName}`,
      body:
        lang === "nl"
          ? `Jullie brengen allebei de helft van deze energie mee. Als jullie bij elkaar zijn, ontstaat er vanzelf iets levendigs dat geen van beiden alleen draagt.`
          : lang === "es"
            ? `Cada persona aporta la mitad de esta energía. Al coincidir se enciende algo vivo que ninguno sostiene por separado.`
            : `Each of you brings half of this energy. When you share a room, something lively wakes up that neither of you carries alone.`,
      script:
        lang === "nl"
          ? `Wat gaf jou vandaag de meeste energie? Ik wil gewoon luisteren, niets oplossen.`
          : lang === "es"
            ? `¿Qué te entusiasmó más hoy? Solo quiero escucharte, sin arreglar nada.`
            : `What felt most exciting about your day today? I just want to listen, not fix anything.`,
      jumpChannel: {
        role: "electromagnetic",
        channelId: first.channelId || null,
        channelName: chName || null,
        elementId: soulChannelElementId(first),
        expandGrowth: false,
        expandSolo: false,
      },
    };
  } else if (compEntries.length > 0) {
    const first = compEntries[0];
    const chName = displayChannelName(first.channelId || first.gates, first.channel, locale);
    sparkMoment = {
      id: "spark",
      meta:
        lang === "nl"
          ? `${compEntries.length} ${compEntries.length === 1 ? "gedeelde groef" : "gedeelde groeven"}`
          : lang === "es"
            ? `${compEntries.length} ${compEntries.length === 1 ? "afinidad" : "afinidades"}`
            : `${compEntries.length} shared ${compEntries.length === 1 ? "groove" : "grooves"}`,
      title:
        lang === "nl"
          ? `Makkelijke klik op ${chName}`
          : lang === "es"
            ? `Sintonía natural en ${chName}`
            : `Easy rhythm around ${chName}`,
      body: {
        en: `You both carry this theme on your own, so neither has to translate it. It feels familiar, steady, and easy to rely on.`,
        nl: `Jullie dragen dit thema allebei van nature, dus niemand hoeft het uit te leggen. Dat voelt vertrouwd en rustig.`,
        es: `Ambos llevan este tema de forma natural, así que nadie tiene que explicarlo. Se siente familiar y estable.`,
      }[lang],
      script: {
        en: `I love how easy this part feels with you. Let's make more room for it this week.`,
        nl: `Wat fijn hoe vanzelf dit stuk tussen ons gaat. Laten we er deze week meer ruimte voor maken.`,
        es: `Me encanta lo fácil que fluye esta parte entre ambos. Démosle más espacio esta semana.`,
      }[lang],
      jumpChannel: {
        role: "companionship",
        channelId: first.channelId || null,
        channelName: chName || null,
        elementId: soulChannelElementId(first),
        expandGrowth: false,
        expandSolo: false,
      },
    };
  } else if (soloEntries.length > 0 || growEntries.length > 0) {
    const first = growEntries[0] || soloEntries[0];
    const chName = displayChannelName(first.channelId || first.gates, first.channel, locale);
    sparkMoment = {
      id: "spark",
      meta:
        lang === "nl"
          ? "Samen leren"
          : lang === "es"
            ? "Aprender juntos"
            : "Growing together",
      title:
        lang === "nl"
          ? `Ruimte geven rond ${chName}`
          : lang === "es"
            ? `Dar espacio en ${chName}`
            : `Giving room around ${chName}`,
      body: {
        en: `One of you carries the steady anchor here while the other adds curiosity. Respecting who holds the stronger voice turns friction into calm.`,
        nl: `Een van jullie heeft hier het stevige anker en de ander brengt nieuwsgierigheid. Dat erkennen haalt wrijving er zo uit.`,
        es: `Una persona sostiene el ancla aquí y la otra suma curiosidad. Respetarlo convierte el roce en calma.`,
      }[lang],
      script: {
        en: `I know you feel this strongly. I want to hear your way before sharing mine.`,
        nl: `Ik merk dat dit belangrijk voor je is. Ik hoor graag eerst jouw kijk.`,
        es: `Sé que esto te importa mucho. Quiero escuchar tu mirada antes de dar la mía.`,
      }[lang],
      jumpChannel: {
        role: first.role,
        channelId: first.channelId || null,
        channelName: chName || null,
        elementId: soulChannelElementId(first),
        expandGrowth: first.role === "compromise",
        expandSolo: first.role === "dominance",
      },
    };
  } else {
    sparkMoment = {
      id: "spark",
      meta:
        lang === "nl"
          ? "Open spiegel"
          : lang === "es"
            ? "Espejo abierto"
            : "Open mirror",
      title: {
        en: "What calm reflection unlocks",
        nl: "Wat een rustige spiegel oplevert",
        es: "Lo que abre un espejo en calma",
      }[lang],
      body: {
        en: `No fixed spark-clash channels sit between you, and that is a gift. Unhurried conversation lets both of you hear yourselves more clearly.`,
        nl: `Er zitten geen vaste botsende kanalen tussen jullie en dat is juist mooi. Rustige gesprekken laten jullie jezelf helder horen.`,
        es: `No hay canales de choque fijo aquí, y eso es un regalo. La charla tranquila les ayuda a escucharse mejor.`,
      }[lang],
      script: {
        en: `How does life actually feel to you this week? Not the to-do list, just the real weather.`,
        nl: `Hoe voelt je week echt vanbinnen? Niet het takenlijstje, gewoon het echte gevoel.`,
        es: `¿Cómo se siente tu semana de verdad? No los pendientes, sino el clima real.`,
      }[lang],
    };
  }

  const quickCompare: EssCompareRow[] = [
    {
      key: "battery",
      align: tPair.batteryAlign,
      isLove: false,
      you: pick(lang, TYPE_TRAITS[selfType].battery),
      them: pick(lang, TYPE_TRAITS[friendType].battery),
      bridge: tPair.batteryBridge,
    },
    {
      key: "decisions",
      align: aPair.align,
      isLove: false,
      you: aPair.youShort,
      them: aPair.themShort,
      bridge: aPair.bridge,
    },
    {
      key: "stressed",
      align: tPair.stressedAlign,
      isLove: false,
      you: pick(lang, TYPE_TRAITS[selfType].stressed),
      them: pick(lang, TYPE_TRAITS[friendType].stressed),
      bridge: tPair.stressedBridge,
    },
    {
      key: "role",
      align: tPair.roleAlign,
      isLove: false,
      you: pick(lang, TYPE_TRAITS[selfType].role),
      them: pick(lang, TYPE_TRAITS[friendType].role),
      bridge: tPair.roleBridge,
    },
  ];

  if (isPartner) {
    quickCompare.push({
      key: "loved",
      align: "love",
      isLove: true,
      you: pick(lang, TYPE_TRAITS[selfType].loved),
      them: pick(lang, TYPE_TRAITS[friendType].loved),
      bridge: tPair.lovedBridge,
    });
  }

  const moments: EssMoment[] = [
    {
      id: "energy",
      meta: `${displayType(result.self?.type || "", locale)} + ${displayType(result.friend?.type || "", locale)}`,
      title: tPair.dayTitle,
      body: tPair.dayBody,
      script: tPair.dayScript,
    },
    {
      id: "decisions",
      meta: aPair.choiceMeta,
      title: aPair.choiceTitle,
      body: aPair.choiceBody,
      script: aPair.choiceScript,
    },
    sparkMoment,
  ];

  return {
    friendName,
    pairMeta,
    headline: tPair.headline,
    flowsLabel: tPair.flowsLabel,
    flowsDesc: tPair.flowsDesc,
    rubsLabel: tPair.rubsLabel,
    rubsDesc: tPair.rubsDesc,
    beads,
    steadyCount,
    sparkedCount,
    openCount,
    channelsStatLabel,
    centersStatLabel,
    watchTopic: pick(lang, watchEntry.topic),
    watchQuestion: pick(lang, watchEntry.question),
    quickCompare,
    moments,
    oneMoveAction: tPair.oneMoveAction,
    oneMoveWhy: tPair.oneMoveWhy,
  };
}
