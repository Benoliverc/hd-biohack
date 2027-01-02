/**
 * Pure helpers for the aligned Soul bottom tabs (Love chemistry, Playbook summary,
 * and people-centered Centers grouping). Zero React/DOM imports so Node 22 can
 * unit-test this module directly with stripTypeScriptTypes.
 * Zero em/en dashes; informal Dutch (je/jij/jullie) and Neutral International Spanish (tú).
 */
import type { CopyPart } from "@/lib/api";
import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";
import { displayCenter } from "@/lib/hdCore";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { bothOpenDefinedTogether, type ConditioningRow } from "@/lib/soulCenterCounts";
import {
  readChannelEntries,
  soulChannelElementId,
  type ChannelRolesInput,
  type SoulChannelEntry,
  type SoulChannelJump,
} from "@/lib/soulMechanicsUpgrade";

type LocaleStr = "en" | "nl" | "es" | string;
type LPair = { en: string; nl: string; es: string };

function isNl(locale: LocaleStr): boolean {
  return (locale || "").trim().toLowerCase().startsWith("nl");
}

function isEs(locale: LocaleStr): boolean {
  return (locale || "").trim().toLowerCase().startsWith("es");
}

function pick(locale: LocaleStr, pair: LPair): string {
  if (isEs(locale)) return pair.es;
  return isNl(locale) ? pair.nl : pair.en;
}

function cleanName(raw: string | null | undefined): string {
  return (raw || "").trim();
}

function resolveChannelName(locale: LocaleStr, channelId: string, fallback: string): string {
  if (channelId) {
    if (isEs(locale) && ES_SOUL_CHANNEL_NAMES[channelId]) return ES_SOUL_CHANNEL_NAMES[channelId];
    if (isNl(locale) && NL_SOUL_CHANNEL_NAMES[channelId]) return NL_SOUL_CHANNEL_NAMES[channelId];
    if (!isNl(locale) && !isEs(locale) && CHANNEL_NAMES[channelId]) return CHANNEL_NAMES[channelId];
  }
  return fallback || channelId;
}

function normCenterKey(center: string): string {
  const raw = (center || "").trim();
  const map: Record<string, string> = {
    head: "Head",
    ajna: "Ajna",
    throat: "Throat",
    g: "G",
    "g / identity": "G",
    identity: "G",
    heart: "Heart",
    ego: "Heart",
    "ego / heart": "Heart",
    solar_plexus: "Solar_Plexus",
    "solar plexus": "Solar_Plexus",
    sacral: "Sacral",
    spleen: "Spleen",
    root: "Root",
  };
  return map[raw.toLowerCase()] || raw.replace(/[\s-]+/g, "_");
}

function displayCenterLocalized(center: string, locale: LocaleStr): string {
  return displayCenter(center, isEs(locale) ? "es" : isNl(locale) ? "nl" : "en");
}

function possessive(name: string, locale: LocaleStr): string {
  if (!name) return isEs(locale) ? "su" : isNl(locale) ? "hun" : "their";
  if (isEs(locale)) return `de ${name}`;
  if (isNl(locale)) return name.endsWith("s") ? `${name}'` : `${name}'s`;
  return name.endsWith("s") ? `${name}'` : `${name}'s`;
}

function entryToJump(entry: SoulChannelEntry): SoulChannelJump {
  return {
    role: entry.role,
    channelId: entry.channelId || null,
    channelName: entry.channel || null,
    elementId: soulChannelElementId(entry),
    expandGrowth: entry.role === "compromise",
    expandSolo: entry.role === "dominance",
  };
}

function parseProfile(raw: string | null | undefined): [number, number] | null {
  const m = (raw || "").trim().match(/^([1-6])\s*\/\s*([1-6])$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2])];
}

// ---------------------------------------------------------------------------
// 1. Partner Love Chemistry (richer, pair-specific insights for Partner mode)
// ---------------------------------------------------------------------------

export type LoveChemistryChip = {
  id: string;
  tone: "spark" | "shared" | "center" | "profile";
  kind: "spark" | "shared" | "center" | "profile";
  channelName?: string;
  gates?: string;
  centerName?: string;
  profileA?: string;
  profileB?: string;
  jumpChannel?: SoulChannelJump;
  jumpCenter?: string;
};

export type LoveChemistryInsight = {
  id: "attraction" | "ritual" | "profile" | "stretch";
  labelKey:
    | "soul.aligned.love.attractionLabel"
    | "soul.aligned.love.ritualLabel"
    | "soul.aligned.love.profileLabel"
    | "soul.aligned.love.stretchLabel";
  title: string;
  body: string;
  jumpChannel?: SoulChannelJump;
  jumpCenter?: string;
};

export type PartnerLoveChemistry = {
  chips: LoveChemistryChip[];
  insights: LoveChemistryInsight[];
  tryLine: string;
};

export type PartnerLoveChemistryInput = {
  locale: LocaleStr;
  partnerName?: string | null;
  yourType?: string | null;
  theirType?: string | null;
  yourProfile?: string | null;
  theirProfile?: string | null;
  yourAuthority?: string | null;
  theirAuthority?: string | null;
  channelRoles?: ChannelRolesInput;
  conditioningStrip?: readonly ConditioningRow[] | null;
  compositeDefinedCenters?: readonly string[] | null;
};

const ROMANTIC_PRIORITY = [
  "6-59",
  "19-49",
  "37-40",
  "30-41",
  "35-36",
  "29-46",
  "10-20",
  "10-34",
  "5-15",
  "25-51",
];

function attractionCopyForChannel(
  entry: SoulChannelEntry,
  chName: string,
  them: string,
  locale: LocaleStr,
): { title: string; body: string; tryLine: string } {
  const id = entry.channelId;
  const g = entry.gates.length ? entry.gates.join("-") : id;
  if (id === "6-59") {
    if (isEs(locale)) {
      return {
        title: `Intimidad (${g}): las barreras caen rápido`,
        body: `Tú y ${them} saltan la charla fría y llegan a una cercanía real casi de golpe. Dejar que los sentimientos alcancen a la química convierte esa atracción viva en calidez duradera.`,
        tryLine: `Prueba decir: "Me encanta lo cerca que se siente esto. Dame un respiro suave para quedarme aquí contigo."`,
      };
    }
    return {
      title: isNl(locale)
        ? `Intimiteit (${g}): muren vallen snel`
        : `Intimacy (${g}): walls drop fast`,
      body: isNl(locale)
        ? `Jij en ${them} slaan beleefd geklets moeiteloos over en landen direct in echte nabijheid. Als het gevoel even tijd krijgt om de aantrekking bij te benen, wordt die vonk duurzaam warm.`
        : `You and ${them} skip polite small talk and land in real honesty almost right away. Giving feelings a beat to catch up with chemistry turns instant pull into lasting warmth.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Ik vind het heerlijk hoe dichtbij dit voelt. Geef me even een rustig moment om bij te landen."`
        : `Try saying: "I love how close this feels. Give me a quiet beat so I can stay right here with you."`,
    };
  }
  if (id === "19-49") {
    if (isEs(locale)) {
      return {
        title: `Síntesis (${g}): perciben lo sutil antes de hablar`,
        body: `Con ${them}, la cercanía vive en el tacto, la lealtad y notar temprano qué hace falta en el cuarto. Pedir directo lo que quieres evita que los pequeños desacuerdos duelan en silencio.`,
        tryLine: `Prueba decir: "Hoy me vendría muy bien un abrazo y una cena tranquila. ¿Cómo te sientes tú?"`,
      };
    }
    return {
      title: isNl(locale)
        ? `Synthese (${g}): fijne voelsprieten voor elkaar`
        : `Sensitivity (${g}): reads subtle needs fast`,
      body: isNl(locale)
        ? `Bij ${them} zit nabijheid in aanraking, loyaliteit en op tijd voelen wat de ander nodig heeft. Direct vragen haalt al het gissen weg en voorkomt dat kleine missers stil blijven hangen.`
        : `Closeness with ${them} lives in touch, loyalty, and noticing what each other needs early. Direct, warm asks take the guesswork out of it and land deeper than grand gestures.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Vanavond wil ik graag vroeg eten en een knuffel. Hoe zit jij erin?"`
        : `Try saying: "Tonight I would love an early dinner and a hug. How are you feeling?"`,
    };
  }
  if (id === "37-40") {
    if (isEs(locale)) {
      return {
        title: `Comunidad (${g}): construyen un hogar cálido`,
        body: `Este vínculo florece cuando el cuidado, el afecto y las tareas de cada día se sienten claramente mutuos entre tú y ${them}. Nombrar los acuerdos a tiempo protege la ternura.`,
        tryLine: `Prueba decir: "¿Qué parte de esta semana quieres que resolvamos en equipo y qué prefieres hacer a solas?"`,
      };
    }
    return {
      title: isNl(locale)
        ? `Gemeenschap (${g}): bouwt aan een warm thuis`
        : `Community (${g}): builds a warm home base`,
      body: isNl(locale)
        ? `Jullie band bloeit wanneer geven, ontvangen en samen het huishouden dragen zichtbaar gelijk voelen. Kleine afspraken licht uitspreken houdt de warmte met ${them} vanzelfsprekend.`
        : `This bond thrives when care, affection, and everyday effort feel visibly mutual with ${them}. Naming small agreements early keeps warmth effortless instead of quietly strained.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Welk stuk van deze week pakken we samen op en wat wil je even zelf doen?"`
        : `Try saying: "What part of this week do you want us to share, and what feels better to handle solo?"`,
    };
  }
  if (id === "30-41") {
    if (isEs(locale)) {
      return {
        title: `Reconocimiento (${g}): enciende el deseo compartido`,
        body: `Cerca de ${them}, la imaginación y las ganas de vivir algo nuevo suben rápido. Mantener los planes ligeros permite disfrutar la emoción sin convertir cada sueño en promesa pesada.`,
        tryLine: `Prueba decir: "Me encanta esta idea. ¿La probamos en pequeño este fin de semana antes de fijar todo?"`,
      };
    }
    return {
      title: isNl(locale)
        ? `Herkenning (${g}): voedt verlangen en dromen`
        : `Recognition (${g}): sparks shared desire`,
      body: isNl(locale)
        ? `Bij ${them} schieten verbeelding en zin in nieuwe plannen snel omhoog. Als je plannen luchtig houdt, geniet je samen volop van de vonk zonder te zware verwachtingen.`
        : `Around ${them}, imagination and hunger for fresh experiences rise quickly. Keeping plans light lets you enjoy the spark without turning every daydream into a heavy promise.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Laten we dit eerst eens klein proberen voor we meteen alles vastleggen."`
        : `Try saying: "I love this idea. Let us test a small version this weekend before locking it all in."`,
    };
  }
  if (id === "29-46") {
    if (isEs(locale)) {
      return {
        title: `Descubrimiento (${g}): crece al vivir el momento`,
        body: `La química con ${them} se profundiza cuando se lanzan juntos a algo nuevo con toda su atención. Estar realmente presentes pesa más que buscar el resultado perfecto.`,
        tryLine: `Prueba decir: "Solo digamos un sí pleno si nos emociona de verdad a los dos."`,
      };
    }
    return {
      title: isNl(locale)
        ? `Ontdekking (${g}): leeft in samen beleven`
        : `Discovery (${g}): grows through shared life`,
      body: isNl(locale)
        ? `De chemie met ${them} wordt het diepst wanneer jullie samen iets nieuws instappen en helemaal aanwezig blijven. Hoe het voelt om het te beleven telt meer dan het perfecte plaatje.`
        : `Chemistry with ${them} deepens when you step into fresh experiences with your whole attention. Being fully in the moment beats forcing a neat outcome.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Laten we alleen vol ja zeggen tegen plannen die voor ons allebei echt kloppen."`
        : `Try saying: "Let us say a full yes only to adventures that genuinely light us both up."`,
    };
  }
  if (id === "10-20") {
    if (isEs(locale)) {
      return {
        title: `Despertar (${g}): invita a una presencia sincera`,
        body: `Junto a ${them} resulta más fácil mostrarse sin filtros en el momento presente. Respirar una vez antes de decir una verdad directa mantiene esa franqueza tierna.`,
        tryLine: `Prueba decir: "Te lo comparto simple y con cariño: ahora mismo esto es lo que siento verdadero."`,
      };
    }
    return {
      title: isNl(locale)
        ? `Ontwaken (${g}): brengt echte openheid in het moment`
        : `Awakening (${g}): invites candid presence`,
      body: isNl(locale)
        ? `Bij ${them} laat je makkelijker meteen zien wie je echt bent. Eén rustige ademhaling vóór een directe opmerking houdt die eerlijkheid zacht en liefdevol.`
        : `Around ${them} it feels easier to drop masks and show up candidly in the moment. One quiet breath before blunt honesty keeps that openness tender.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Ik zeg het gewoon even simpel en met warmte: zo voelt het nu voor mij."`
        : `Try saying: "Let me share this gently in one plain sentence before I overthink it."`,
    };
  }
  if (id === "5-15") {
    if (isEs(locale)) {
      return {
        title: `Ritmo (${g}): mezcla rutina y fluidez`,
        body: `Con ${them} nace un compás compartido con raíz y vida. Cuidar un pequeño ritual fijo evita que los cambios de agenda se sientan personales.`,
        tryLine: `Prueba decir: "Protejamos un rato tranquilo cada semana donde ambos bajemos el ritmo juntos."`,
      };
    }
    return {
      title: isNl(locale)
        ? `Ritme (${g}): mengt houvast met souplesse`
        : `Rhythm (${g}): blends ritual and flow`,
      body: isNl(locale)
        ? `Samen met ${them} ontstaat een levendig dagritme dat rust en afwisseling geeft. Eén simpel weekanker voorkomt dat volle dagen persoonlijk aanvoelen.`
        : `With ${them} you find a shared tempo that feels grounded yet alive. One flexible weekly anchor keeps schedule shifts from feeling personal.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Laten we één vast rustig moment per week vrijhouden om samen te vertragen."`
        : `Try saying: "Let us protect one simple weekly hour where we both slow down together."`,
    };
  }
  if (entry.role === "electromagnetic") {
    if (isEs(locale)) {
      return {
        title: `${chName} (${g}): se enciende entre los dos`,
        body: `Tú y ${them} sostienen cada mitad de ${chName}. Esa química despierta rápido cuando están cerca y se siente más cálida cuando nadie apresura el ritmo.`,
        tryLine: `Prueba decir: "Me encanta lo vivo que se pone esto juntos. Vayamos paso a paso."`,
      };
    }
    return {
      title: isNl(locale)
        ? `${chName} (${g}): gaat samen direct aan`
        : `${chName} (${g}): lights up when you meet`,
      body: isNl(locale)
        ? `Jij en ${them} brengen ieder één helft van ${chName} mee. Dat geeft directe aantrekking die het allerfijnst blijft als niemand het tempo forceert.`
        : `You and ${them} each hold half of ${chName}. That split brings real pull right away and stays warmest when neither rushes the other.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Ik vind het heerlijk hoe levend dit voelt samen. Laten we rustig aan doen."`
        : `Try saying: "I love how alive this feels with you. Let us take five unhurried minutes right here."`,
    };
  }
  if (isEs(locale)) {
    return {
      title: `${chName} (${g}): territorio conocido desde el inicio`,
      body: `Tanto tú como ${them} traen ${chName} de forma natural. Esa base da comodidad fácil, siempre que sigan comprobando en voz alta lo que cada uno imagina.`,
      tryLine: `Prueba decir: "Aunque esto nos salga natural, dime cómo lo estás viviendo tú hoy."`,
    };
  }
  return {
    title: isNl(locale)
      ? `${chName} (${g}): voelt direct vertrouwd`
      : `${chName} (${g}): natural common ground`,
    body: isNl(locale)
      ? `Jij en ${them} dragen ${chName} allebei vanzelf mee. Dat geeft rust en herkenning, zolang jullie blijven checken of je hetzelfde bedoelt.`
      : `Both you and ${them} carry ${chName} naturally. That overlap brings easy comfort, as long as you still check assumptions out loud.`,
    tryLine: isNl(locale)
      ? `Probeer te zeggen: "Ook al voelt dit bekend voor ons, hoe beleef jij het nu echt?"`
      : `Try saying: "Even though this feels obvious to both of us, tell me what you need right now."`,
  };
}

function buildProfileInsight(
  pA: [number, number],
  pB: [number, number],
  them: string,
  locale: LocaleStr,
): { title: string; body: string } {
  const aStr = `${pA[0]}/${pA[1]}`;
  const bStr = `${pB[0]}/${pB[1]}`;
  const pairSet = new Set([aStr, bStr]);
  if (pairSet.has("6/2") && pairSet.has("5/1")) {
    if (isEs(locale)) {
      return {
        title: `${aStr} y ${bStr} ven más allá de las expectativas`,
        body: `El perfil 6/2 capta rápido quién eres detrás del ruido y mantiene expectativas realistas con el 5/1. Avisar cuando necesitas calma y ser claros con los planes cuida la confianza con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} en ${bStr} kijken voorbij het plaatje`
        : `${aStr} and ${bStr} see past projections`,
      body: isNl(locale)
        ? `De 6/2 prikt nuchter door verwachtingen rond de 5/1 heen, terwijl ${them} eerlijke rust en duidelijke afspraken waardeert. Zeggen wat je echt nodig hebt houdt het vertrouwen sterk.`
        : `The 6/2 sees straight past outer expectations around the 5/1, keeping promises grounded and honest. Naming solo recharge time early keeps trust warm with ${them}.`,
    };
  }
  if ((pA[0] === 2 || pA[1] === 2) && (pB[0] === 2 || pB[1] === 2)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: el silencio a solas nutre el cariño`,
        body: `Con la línea 2 en ambos lados, tomarse una tarde tranquila no es distancia sino recarga. Al volver con ${them}, la calidez regresa con naturalidad.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: stilte laadt jullie liefde op`
        : `${aStr} + ${bStr}: quiet recharge feeds the spark`,
      body: isNl(locale)
        ? `Met lijn 2 aan beide kanten is een rustige ochtend alleen geen afstand maar onderhoud. Daarna voelt terugkomen bij ${them} meteen weer warm.`
        : `With Line 2 on both sides, honest solo recharge is care rather than distance. Coming back to ${them} after quiet time restores natural ease.`,
    };
  }
  if (pA.includes(5) || pB.includes(5)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: acuerdos claros cuidan la cercanía`,
        body: `La línea 5 atrae fácilmente esperanzas no dichas de resolverlo todo. Decir con sencillez qué sí puedes dar mantiene el vínculo con ${them} ligero y justo.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: zeg verwachtingen hardop`
        : `${aStr} + ${bStr}: keep expectations spoken`,
      body: isNl(locale)
        ? `Lijn 5 trekt snel grote, stille verwachtingen aan. Gewoon eerlijk zeggen wat haalbaar is voorkomt druk en houdt nabijheid met ${them} licht.`
        : `Line 5 easily draws unspoken hopes to fix things. Naming what is realistic keeps closeness with ${them} relaxed and fair.`,
    };
  }
  if (pA.includes(3) || pB.includes(3)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: el amor aprende sobre la marcha`,
        body: `Con la línea 3 en juego, los tropiezos pequeños vuelven más sabia la confianza con ${them}, no demuestran que algo falle. Reír y ajustar juntos mantiene vivo el vínculo.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: groeien door samen te proberen`
        : `${aStr} + ${bStr}: love learns by living it`,
      body: isNl(locale)
        ? `Met lijn 3 horen omwegen en kleine missers juist bij hoe vertrouwen groeit. Samen lachen en bijsturen geeft lucht met ${them}.`
        : `With Line 3 in the mix, small missteps are how trust gets wiser, not proof something is broken. Adjusting together with humor keeps things lively with ${them}.`,
    };
  }
  if (pA.includes(4) || pB.includes(4)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: la confianza nace de la amistad`,
        body: `La línea 4 ama hondo a través de la constancia y un círculo cercano cálido. Las conversaciones honestas y sencillas sostienen la base con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: vriendschap draagt liefde`
        : `${aStr} + ${bStr}: trust grows from friendship`,
      body: isNl(locale)
        ? `Lijn 4 bouwt diep op betrouwbaarheid, openheid en een warme kring om jullie heen. Eerlijke updates houden het fundament met ${them} stevig.`
        : `Line 4 loves deepest through steady reliability and a warm shared circle. Plain honesty keeps the foundation with ${them} feeling secure.`,
    };
  }
  if (pA.includes(1) || pB.includes(1)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: la claridad trae calma`,
        body: `La línea 1 se relaja cuando el suelo se siente firme y honesto. Tomar tiempo para responder preguntas profundiza la confianza con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: helderheid geeft rust`
        : `${aStr} + ${bStr}: clarity builds safety`,
      body: isNl(locale)
        ? `Lijn 1 ontspant zodra de basis helder is. Samen rustig doorvragen voorkomt ruis bij grotere stappen met ${them}.`
        : `Line 1 relaxes when the ground feels solid and honest. Taking time to answer questions deepens trust with ${them}.`,
    };
  }
  if (isEs(locale)) {
    return {
      title: `${aStr} y ${bStr}: dos estilos que se complementan`,
      body: `Cada perfil aprende y se acerca a su propio ritmo. Dar espacio a la forma natural de ${them} mantiene viva la curiosidad entre ambos.`,
    };
  }
  return {
    title: isNl(locale)
      ? `${aStr} en ${bStr}: twee eigen manieren van liefhebben`
      : `${aStr} and ${bStr}: two complementary styles`,
    body: isNl(locale)
      ? `Jullie profielen combineren verschillende ritmes voor leren en nabijheid. Elkaar die eigen weg gunnen houdt het contact met ${them} nieuwsgierig.`
      : `Your two profiles pair different rhythms for learning and closeness. Leaving room for how ${them} naturally approaches life keeps curiosity alive.`,
  };
}

function buildRitualInsight(
  strip: readonly ConditioningRow[],
  definedCenters: readonly string[] | null | undefined,
  them: string,
  locale: LocaleStr,
): { title: string; body: string; center?: string; tryLine: string } {
  const rowOf = (key: string) => strip.find((r) => normCenterKey(r.center) === key);
  const sacral = rowOf("Sacral");
  const sp = rowOf("Solar_Plexus");
  const gRow = rowOf("G");

  if (sacral?.direction === "friend_to_self") {
    if (isEs(locale)) {
      return {
        center: sacral.center,
        title: `Retirarte antes protege el cariño`,
        body: `A las nueve ${them} puede seguir con pila mientras tu Sacral abierto ya pide silencio. Desconectar temprano no es alejarte: es cómo despiertas con ganas reales de acercarte mañana.`,
        tryLine: `Prueba decir: "Mi pila ya va bajando, voy a leer un rato. Búscame para un abrazo al terminar."`,
      };
    }
    return {
      center: sacral.center,
      title: isNl(locale)
        ? "Eerder afronden houdt de vonk warm"
        : "Calling it early protects the spark",
      body: isNl(locale)
        ? `Om negen uur loopt de vaste Sacrale motor van ${them} nog door terwijl jij al stilte zoekt. Op tijd stoppen is geen afstand; zo word je morgen blij wakker naast ${them}.`
        : `At 9 pm ${them} can still have fuel while your open Sacral is quietly done. Leaving 20 minutes early is how you wake up genuinely glad to reach for ${them} tomorrow.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Mijn batterij zakt een beetje, dus ik lees even. Kom me straks een knuffel halen."`
        : `Try saying: "My battery is dipping, so I am going to read for a bit. Come find me for a hug when you wrap up."`,
    };
  }
  if (sacral?.direction === "self_to_friend") {
    if (isEs(locale)) {
      return {
        center: sacral.center,
        title: `Deja que ${them} cierre la noche a tiempo`,
        body: `Tu motor Sacral firme puede arrastrar a ${them} más allá de su batería real. Invitar a parar pronto mantiene la cercanía ligera en lugar de agotada.`,
        tryLine: `Prueba decir: "¿Tienes ganas de seguir otro rato o prefieres que bajemos el ritmo ya?"`,
      };
    }
    return {
      center: sacral.center,
      title: isNl(locale)
        ? `Laat ${them} eerder tot rust komen`
        : `Give ${them} an easy early exit`,
      body: isNl(locale)
        ? `Jouw vaste Sacrale motor kan ${them} ongemerkt langer doortrekken dan goed voelt. Samen vroeg schakelen naar rust houdt de sfeer speels en warm.`
        : `Your steady Sacral energy can accidentally pull ${them} past their own battery. Offering an easy early stop keeps closeness warm instead of wrung out.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Heb je nog zin om door te gaan of wil je lekker op tijd stoppen vanavond?"`
        : `Try saying: "Still energized for one more stop, or ready to wind down early tonight?"`,
    };
  }
  if (sp?.direction === "both_defined") {
    if (isEs(locale)) {
      return {
        center: sp.center,
        title: `Dos olas emocionales agradecen dormirlo`,
        body: `Ambas cartas sienten profundo en tiempos distintos. Dar una noche a las charlas pesadas mantiene el equilibrio entre pasión y calma con ${them}.`,
        tryLine: `Prueba decir: "Retomemos esto mañana descansados para hablar desde la calma."`,
      };
    }
    return {
      center: sp.center,
      title: isNl(locale)
        ? "Twee emotionele golven vragen een nacht rust"
        : "Two emotional waves reward overnight pause",
      body: isNl(locale)
        ? `Jullie voelen allebei diep en op eigen momenten. Grote afspraken een nachtje laten rusten maakt nabijheid met ${them} merkbaar lichter.`
        : `You both feel deeply on separate schedules. Letting big choices sleep overnight keeps passion and calm balanced with ${them}.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Laten we dit morgen uitgerust oppakken als het allebei weer rustig voelt."`
        : `Try saying: "Let us pause this tonight and pick it back up tomorrow when we are both rested."`,
    };
  }
  if (sp && (sp.direction === "friend_to_self" || sp.direction === "self_to_friend")) {
    if (isEs(locale)) {
      return {
        center: sp.center,
        title: `Un día pesado no es un veredicto`,
        body: `Una parte siente el clima emocional de la otra a doble volumen. Nombrar rápido cuando solo es una ola evita que la tensión con ${them} parezca problema de pareja.`,
        tryLine: `Prueba decir: "¿Es una ola pesada en la que quieres compañía, o hay algo entre nosotros?"`,
      };
    }
    return {
      center: sp.center,
      title: isNl(locale)
        ? "Een zware bui is geen oordeel over jullie"
        : "Mood waves are weather, not verdicts",
      body: isNl(locale)
        ? `Een van jullie vangt de stemming van de ander dubbel zo sterk op. Even benoemen wat er speelt voorkomt dat tijdelijke spanning met ${them} persoonlijk voelt.`
        : `One of you feels the other's emotional weather at double volume. Checking in early stops a passing low wave with ${them} from feeling like a crisis.`,
      tryLine: isNl(locale)
        ? `Probeer te zeggen: "Is dit een pittige dag waarbij ik er mag zijn, of speelt er iets tussen ons?"`
        : `Try saying: "Is this a rough wave you just want company in, or is there something between us?"`,
    };
  }
  if (gRow && bothOpenDefinedTogether(gRow.direction, gRow.center, definedCenters)) {
    if (isEs(locale)) {
      return {
        center: gRow.center,
        title: `Caminar lejos del ruido aclara el rumbo`,
        body: `Al coincidir se enciende el Centro G y nace un sentido claro de pertenencia. Elegir lugares tranquilos ayuda a que tú y ${them} suelten el aire fácilmente.`,
        tryLine: `Cuiden una caminata semanal sin teléfonos para sentir hacia dónde quieren ir.`,
      };
    }
    return {
      center: gRow.center,
      title: isNl(locale)
        ? "Samen vertragen brengt richting in beeld"
        : "Shared spaces bring direction into focus",
      body: isNl(locale)
        ? `Zodra jullie samen zijn gaat het G-centrum aan en voelt een plek snel als thuis. Kies rustige plekken waar jij en ${them} zichtbaar uitademen.`
        : `Together the G Center wakes up and places start feeling clearly right or wrong. Choose calm spots where both you and ${them} exhale easily.`,
      tryLine: isNl(locale)
        ? `Bescherm elke week één wandeling zonder telefoon om te voelen wat nu echt klopt.`
        : `Protect one phone-free walk a week just to feel what place or plan calls to both of you.`,
    };
  }
  if (isEs(locale)) {
    return {
      title: `Las pausas simples mantienen fresca la cercanía`,
      body: `La cercanía respira mejor cuando alternan tiempo juntos y reinicios tranquilos a solas. Un pequeño hábito semanal mantiene el afecto con ${them} natural.`,
      tryLine: `Aparten una tarde sin planes y sin prisa solo para estar lado a lado.`,
    };
  }
  return {
    title: isNl(locale)
      ? "Kleine pauzes houden warmte fris"
      : "Small resets keep closeness fresh",
    body: isNl(locale)
      ? `Nabijheid ademt het best met samenzijn én rustige momenten voor jezelf. Een simpel weekritueel houdt het met ${them} moeiteloos warm.`
      : `Real closeness breathes best with shared time and gentle solo resets. One unhurried habit each week keeps things easy with ${them}.`,
    tryLine: isNl(locale)
      ? `Houd één vast uurtje per week vrij zonder plannen, gewoon voor jullie twee.`
      : `Keep one unhurried weekly window with zero agenda for just the two of you.`,
  };
}

export function buildPartnerLoveChemistry(
  input: PartnerLoveChemistryInput,
): PartnerLoveChemistry {
  const { locale } = input;
  const name = cleanName(input.partnerName);
  const them = name || (isEs(locale) ? "la otra persona" : isNl(locale) ? "de ander" : "them");

  const sparks = readChannelEntries(input.channelRoles, "electromagnetic");
  const shared = readChannelEntries(input.channelRoles, "companionship");
  const edges = readChannelEntries(input.channelRoles, "compromise");
  const strip = input.conditioningStrip ?? [];
  const definedCenters = input.compositeDefinedCenters ?? null;

  const pickBest = (list: SoulChannelEntry[]): SoulChannelEntry | null => {
    for (const id of ROMANTIC_PRIORITY) {
      const hit = list.find((e) => e.channelId === id);
      if (hit) return hit;
    }
    return list[0] ?? null;
  };

  const leadChannel = pickBest(sparks) ?? pickBest(shared);
  const switchedOnRow = strip.find((row) =>
    bothOpenDefinedTogether(row.direction, row.center, definedCenters),
  );
  const pA = parseProfile(input.yourProfile);
  const pB = parseProfile(input.theirProfile);

  const chips: LoveChemistryChip[] = [];
  if (leadChannel) {
    const chName = resolveChannelName(locale, leadChannel.channelId, leadChannel.channel);
    const gates = leadChannel.gates.length ? leadChannel.gates.join("-") : leadChannel.channelId;
    chips.push({
      id: `chip-${leadChannel.role}-${leadChannel.channelId}`,
      tone: leadChannel.role === "electromagnetic" ? "spark" : "shared",
      kind: leadChannel.role === "electromagnetic" ? "spark" : "shared",
      channelName: chName,
      gates,
      jumpChannel: entryToJump(leadChannel),
    });
  }
  if (switchedOnRow) {
    chips.push({
      id: `chip-center-${switchedOnRow.center}`,
      tone: "center",
      kind: "center",
      centerName: displayCenterLocalized(switchedOnRow.center, locale),
      jumpCenter: switchedOnRow.center,
    });
  }
  if (pA && pB) {
    chips.push({
      id: `chip-profile-${pA[0]}${pA[1]}-${pB[0]}${pB[1]}`,
      tone: "profile",
      kind: "profile",
      profileA: `${pA[0]}/${pA[1]}`,
      profileB: `${pB[0]}/${pB[1]}`,
    });
  }

  const insights: LoveChemistryInsight[] = [];
  let tryLine = "";

  if (leadChannel) {
    const chName = resolveChannelName(locale, leadChannel.channelId, leadChannel.channel);
    const copy = attractionCopyForChannel(leadChannel, chName, them, locale);
    insights.push({
      id: "attraction",
      labelKey: "soul.aligned.love.attractionLabel",
      title: copy.title,
      body: copy.body,
      jumpChannel: entryToJump(leadChannel),
    });
    tryLine = copy.tryLine;
  } else if (switchedOnRow) {
    const cLabel = displayCenterLocalized(switchedOnRow.center, locale);
    insights.push({
      id: "attraction",
      labelKey: "soul.aligned.love.attractionLabel",
      title: isEs(locale)
        ? `${cLabel} despierta cuando se encuentran`
        : isNl(locale)
          ? `${cLabel} wordt samen direct wakker`
          : `${cLabel} wakes up when you meet`,
      body: isEs(locale)
        ? `Algo que permanece abierto a solas cobra vida clara junto a ${them}. Disfruta esa chispa sin dejar de cuidar tu calma individual.`
        : isNl(locale)
          ? `Wat alleen wat stiller blijft, wordt samen met ${them} voelbaar levendig. Geniet van die energie zonder je eigen rust te verliezen.`
          : `What stays quiet on your own wakes up clearly around ${them}. Enjoy the shared pull while still keeping solo quiet intact.`,
      jumpCenter: switchedOnRow.center,
    });
    tryLine = isEs(locale)
      ? `Al volver a casa en silencio, nota qué parte de esa energía se siente solo tuya.`
      : isNl(locale)
        ? `Voel na tijd samen even rustig wat weer helemaal van jouzelf is.`
        : `After time together, take one quiet breath and notice what feels purely yours again.`;
  } else {
    insights.push({
      id: "attraction",
      labelKey: "soul.aligned.love.attractionLabel",
      title: isEs(locale)
        ? `El espacio abierto mantiene viva la curiosidad`
        : isNl(locale)
          ? "Open ruimte houdt het speels"
          : "Open room keeps curiosity alive",
      body: isEs(locale)
        ? `Nada impone un único guion aquí. La cercanía elegida sin prisa mantiene fresca la atracción con ${them}.`
        : isNl(locale)
          ? `Niets dwingt hier een vast patroon af. Gekozen nabijheid en nieuwsgierigheid houden de band met ${them} fris.`
          : `Nothing forces one fixed script here. Unhurried curiosity and chosen closeness keep the pull with ${them} fresh.`,
    });
    tryLine = isEs(locale)
      ? `Prueba un plan sencillo donde ninguno tenga que dirigir todo.`
      : isNl(locale)
        ? `Plan af en toe iets kleins en nieuws zonder vaste verwachting.`
        : `Try one light, unplanned hour together where neither runs the agenda.`;
  }

  const ritual = buildRitualInsight(strip, definedCenters, them, locale);
  insights.push({
    id: "ritual",
    labelKey: "soul.aligned.love.ritualLabel",
    title: ritual.title,
    body: ritual.body,
    ...(ritual.center ? { jumpCenter: ritual.center } : {}),
  });
  if (!tryLine) tryLine = ritual.tryLine;

  if (pA && pB) {
    const prof = buildProfileInsight(pA, pB, them, locale);
    insights.push({
      id: "profile",
      labelKey: "soul.aligned.love.profileLabel",
      title: prof.title,
      body: prof.body,
    });
  } else if (edges[0]) {
    const edgeName = resolveChannelName(locale, edges[0].channelId, edges[0].channel);
    const edgeGates = edges[0].gates.length ? edges[0].gates.join("-") : edges[0].channelId;
    insights.push({
      id: "stretch",
      labelKey: "soul.aligned.love.stretchLabel",
      title: isEs(locale)
        ? `${edgeName} (${edgeGates}) pide paciencia en el ritmo`
        : isNl(locale)
          ? `${edgeName} (${edgeGates}) vraagt rustig afstemmen`
          : `${edgeName} (${edgeGates}) rewards gentle pacing`,
      body: isEs(locale)
        ? `Uno lleva el canal entero y el otro sostiene un lado. Nombrar el ritmo temprano mantiene la cercanía con ${them} cálida y sin malentendidos.`
        : isNl(locale)
          ? `De één draagt het hele kanaal en de ander houdt één kant vast. Het tempo vroeg benoemen houdt het contact met ${them} zacht en helder.`
          : `One carries the full trait while the other holds one side of it. Naming the pace early keeps tension with ${them} warm and clear.`,
      jumpChannel: entryToJump(edges[0]),
    });
  }

  return { chips, insights, tryLine };
}

// ---------------------------------------------------------------------------
// 2. Centers Grouping (people-centered, zero "Person"/"Persoon")
// ---------------------------------------------------------------------------

export type CenterGroupId = "together" | "flows" | "shared" | "open";
export type CenterFilterId = "all" | CenterGroupId;

export type SoulCenterViewRow = {
  center: string;
  key: string;
  displayName: string;
  humanName: string;
  group: CenterGroupId;
  direction: string;
  youState: string;
  friendState: string;
  roleLine: string;
  fromName: string;
  toName: string;
  fromIsYou: boolean;
  cue: string;
  tip: string;
  hintPart?: CopyPart | null;
  rawHint?: string;
};

export type SoulCenterGroupsResult = {
  definedCount: number;
  openCount: number;
  counts: Record<CenterFilterId, number>;
  lead: string;
  together: SoulCenterViewRow[];
  flows: SoulCenterViewRow[];
  shared: SoulCenterViewRow[];
  open: SoulCenterViewRow[];
};

type CenterCopyEntry = {
  togetherCue: LPair;
  togetherTip: LPair;
  flowFromThemRole: LPair;
  flowFromThemCue: LPair;
  flowFromThemTip: LPair;
  flowFromYouRole: LPair;
  flowFromYouCue: LPair;
  flowFromYouTip: LPair;
  sharedCue: LPair;
  sharedTip: LPair;
  openCue: LPair;
  openTip: LPair;
};

const HUMAN_CENTER_NAMES: Record<string, LPair> = {
  Head: { en: "Mind · Head", nl: "Hoofd", es: "Mente · Cabeza" },
  Ajna: { en: "Thinking · Ajna", nl: "Denken · Ajna", es: "Pensamiento · Ajna" },
  Throat: { en: "Voice · Throat", nl: "Stem · Keel", es: "Voz · Garganta" },
  G: { en: "Direction · G Center", nl: "Richting · G-centrum", es: "Dirección · Centro G" },
  Heart: { en: "Willpower · Heart", nl: "Wilskracht · Hart", es: "Voluntad · Corazón" },
  Solar_Plexus: { en: "Emotions · Solar Plexus", nl: "Gevoel · Solar Plexus", es: "Emociones · Plexo Solar" },
  Sacral: { en: "Energy · Sacral", nl: "Energie · Sacraal", es: "Energía · Sacral" },
  Spleen: { en: "Instinct · Spleen", nl: "Intuïtie · Milt", es: "Instinto · Bazo" },
  Root: { en: "Drive · Root", nl: "Drijfveer · Wortel", es: "Impulso · Raíz" },
};

const CENTER_COPY: Record<string, CenterCopyEntry> = {
  Head: {
    togetherCue: {
      en: "Questions wake up fast when you talk; brainstorming turns lively in minutes.",
      nl: "Vragen springen snel aan zodra jullie praten; sparren krijgt direct vaart.",
      es: "Las preguntas despiertan rápido al conversar; las ideas toman ritmo en minutos.",
    },
    togetherTip: {
      en: "Enjoy wondering out loud, then laugh off late-night loops until morning.",
      nl: "Geniet van hardop denken en schuif late piekerrondjes vrolijk door naar morgen.",
      es: "Disfruta pensar en voz alta y deja las vueltas nocturnas para la mañana.",
    },
    flowFromThemRole: {
      en: "{name} sparks questions",
      nl: "{name} brengt vragen mee",
      es: "{name} despierta preguntas",
    },
    flowFromThemCue: {
      en: "{poss} mental buzz can feel like an urgent puzzle you suddenly have to solve.",
      nl: "De denkvragen van {name} kunnen voelen als een haastige puzzel die jij moet oplossen.",
      es: "La inquietud mental de {name} puede sentirse como un dilema urgente que te toca resolver.",
    },
    flowFromThemTip: {
      en: "Wait, is this question actually mine, or {poss}?",
      nl: "Even checken: is deze vraag van mij, of van {name}?",
      es: "¿Esta pregunta es realmente mía o de {name}?",
    },
    flowFromYouRole: {
      en: "You spark questions",
      nl: "Jij wekt vragen op",
      es: "Despiertas preguntas",
    },
    flowFromYouCue: {
      en: "Your casual wondering can feel like pressure for {name} to hunt down an answer.",
      nl: "Jouw losse vragen kunnen voor {name} voelen als druk om direct een antwoord te vinden.",
      es: "Tus dudas sueltas pueden sentirse para {name} como presión para encontrar respuesta ya.",
    },
    flowFromYouTip: {
      en: "Say plainly when you are just musing out loud, not asking for a fix.",
      nl: "Zeg even dat je gewoon hardop mijmert en geen oplossing verwacht.",
      es: "Avisa con sencillez cuando solo piensas en voz alta y no pides solución.",
    },
    sharedCue: {
      en: "You both stay curious and busy in the mind; late-night rabbit holes hook you fast.",
      nl: "Jullie blijven allebei nieuwsgierig; een laat artikel sleept jullie samen zo mee.",
      es: "Ambas mentes son curiosas; cualquier hilo nocturno puede engancharlas rápido.",
    },
    sharedTip: {
      en: "Ask out loud whether you are still enjoying the debate or just looping.",
      nl: "Check even hardop: vinden we dit nog leuk of blijven we gewoon ronddraaien?",
      es: "Pregunta en voz alta si siguen disfrutando la charla o solo dando vueltas.",
    },
    openCue: {
      en: "Outside questions can sneak in and feel urgent fast, even when they are not yours.",
      nl: "Vragen van anderen voelen snel dringend aan, zelfs als ze niet van jullie zijn.",
      es: "Las dudas ajenas pueden sonar urgentes demasiado rápido, aunque no sean suyas.",
    },
    openTip: {
      en: "Wait, whose problem is this actually, and does it matter before morning?",
      nl: "Van wie is deze zorg eigenlijk en hoeft hij vóór morgen opgelost?",
      es: "A ver, ¿de quién es este problema realmente y urge antes de mañana?",
    },
  },
  Ajna: {
    togetherCue: {
      en: "Loose ideas snap into crisp stories the second you bounce them back and forth.",
      nl: "Losse gedachten vallen in één gesprek op hun plek zodra jullie sparren.",
      es: "Las ideas sueltas encajan en una charla rápida en cuanto las rebotan.",
    },
    togetherTip: {
      en: "Are we exploring this idea, or trying to win the point?",
      nl: "Zijn we samen aan het verkennen of proberen we gelijk te krijgen?",
      es: "¿Estamos explorando la idea o queriendo ganar el punto?",
    },
    flowFromThemRole: {
      en: "{name} holds firm views",
      nl: "{name} heeft heldere standpunten",
      es: "{name} trae postura firme",
    },
    flowFromThemCue: {
      en: "{poss} clear opinions can sound final even when you prefer keeping doors open.",
      nl: "De vaste mening van {name} klinkt soms definitief terwijl jij graag soepel blijft.",
      es: "Las opiniones claras de {name} pueden sonar definitivas aunque prefieras mantener apertura.",
    },
    flowFromThemTip: {
      en: "Stay curious: you do not need to pick one fixed verdict tonight.",
      nl: "Blijf nieuwsgierig: je hoeft vanavond niet één vast oordeel te kiezen.",
      es: "Conserva curiosidad: no hace falta cerrar un veredicto fijo esta noche.",
    },
    flowFromYouRole: {
      en: "You give ideas shape",
      nl: "Jij ordent de ideeën",
      es: "Tú ordenas las ideas",
    },
    flowFromYouCue: {
      en: "Your clear take helps {name} sort messy thoughts when shared lightly.",
      nl: "Jouw scherpe blik helpt {name} rommelige gedachten ordenen als je het licht brengt.",
      es: "Tu mirada clara ayuda a {name} a ordenar ideas si la compartes sin rigidez.",
    },
    flowFromYouTip: {
      en: "Offer your view as one option, not the only right answer.",
      nl: "Deel je idee als optie en niet als het enige juiste antwoord.",
      es: "Comparte tu punto como una opción, no como la única respuesta.",
    },
    sharedCue: {
      en: "You both trust clear logic and sharp patterns; skip trying to out-argue small stuff.",
      nl: "Jullie houden allebei van helder denken; laat kleine discussies gewoon gaan.",
      es: "Ambos confían en pensar claro; evita pelear por detalles pequeños.",
    },
    sharedTip: {
      en: "Try saying: what if we are both partly right here?",
      nl: "Probeer eens te zeggen: wat als we hier allebei deels gelijk hebben?",
      es: "Prueba decir: ¿y si ambas miradas tienen parte de razón aquí?",
    },
    openCue: {
      en: "You both stay mentally flexible and open to changing your minds.",
      nl: "Jullie blijven allebei soepel in het hoofd en makkelijk van gedachten te veranderen.",
      es: "Ambas mentes conservan soltura y facilidad para cambiar de mirada.",
    },
    openTip: {
      en: "Write a good idea down in one line instead of over-thinking it all night.",
      nl: "Schrijf een goed idee in één zin op in plaats van het kapot te denken.",
      es: "Anota una buena idea en una línea en vez de darle mil vueltas.",
    },
  },
  Throat: {
    togetherCue: {
      en: "Conversations pick up speed fast and ideas turn into words without effort.",
      nl: "Gesprekken krijgen snel vaart en gedachten vinden vanzelf woorden.",
      es: "La charla toma impulso rápido y las ideas encuentran palabras sin esfuerzo.",
    },
    togetherTip: {
      en: "Leave one calm beat between thoughts so both voices land warmly.",
      nl: "Laat even een tel rust vallen zodat beide kanten echt binnenkomen.",
      es: "Deja un segundo de aire entre ideas para que ambas voces lleguen bien.",
    },
    flowFromThemRole: {
      en: "{name} drives the talk",
      nl: "{name} trekt het gesprek",
      es: "{name} lleva la charla",
    },
    flowFromThemCue: {
      en: "{poss} steady voice easily pulls conversations forward, tempting you to rush pauses.",
      nl: "De vlotte stem van {name} trekt gesprekken vooruit waardoor jij sneller stiltes opvult.",
      es: "La voz fluida de {name} avanza la charla y puede tentarte a llenar pausas pronto.",
    },
    flowFromThemTip: {
      en: "Give me ten seconds on that one; I want to say it cleanly.",
      nl: "Geef me tien tellen voor deze; ik wil het even helder zeggen.",
      es: "Dame diez segundos en esta; quiero decirlo claro.",
    },
    flowFromYouRole: {
      en: "Your words land hard",
      nl: "Jouw woorden blijven hangen",
      es: "Tus palabras pesan",
    },
    flowFromYouCue: {
      en: "Your offhand thoughts can sound settled and final to {name}.",
      nl: "Jouw losse opmerkingen klinken voor {name} al snel als een definitief besluit.",
      es: "Tus comentarios casuales pueden sonar ya decididos para {name}.",
    },
    flowFromYouTip: {
      en: "Say out loud when you are still drafting, and leave air for a reply.",
      nl: "Zeg even als je nog hardop denkt en geef ruimte voor reactie.",
      es: "Avisa cuando aún estás pensando en voz alta y deja espacio para responder.",
    },
    sharedCue: {
      en: "Honest words come easily to both of you once the timing feels calm.",
      nl: "Eerlijk praten gaat jullie allebei makkelijk af zodra het moment rustig voelt.",
      es: "Hablar directo nace fácil en ambos cuando el momento está sereno.",
    },
    sharedTip: {
      en: "Let each other finish one thought before jumping in with the next.",
      nl: "Laat elkaar één gedachte afmaken voordat je erop inspringt.",
      es: "Dejen terminar una idea antes de responder con la siguiente.",
    },
    openCue: {
      en: "How you speak shifts with the room. Big talks land better in calm moments or short notes.",
      nl: "Hoe je praat wisselt met de sfeer. Grote onderwerpen landen beter rustig of via een kort berichtje.",
      es: "Cómo se expresan cambia según el lugar. Los temas grandes llegan mejor en calma o por nota.",
    },
    openTip: {
      en: "Start sensitive talks with a short warm text so nobody feels cornered.",
      nl: "Begin een spannend gesprek met een kort warm bericht zodat niemand overvallen wordt.",
      es: "Abre un tema delicado con un mensaje breve y cálido para entrar sin tensión.",
    },
  },
  G: {
    togetherCue: {
      en: "A shared sense of where life is headed switches on the moment you are nearby.",
      nl: "Samen wordt het gevoel van koers en thuis zijn direct wakker.",
      es: "Despierta un sentido compartido de rumbo y pertenencia al estar cerca.",
    },
    togetherTip: {
      en: "What place or plan feels genuinely like us this month?",
      nl: "Welke plek of welk plan voelt deze maand echt als ons?",
      es: "¿Qué lugar o plan se siente de verdad nuestro este mes?",
    },
    flowFromThemRole: {
      en: "{name} brings steady direction",
      nl: "{name} geeft vaste koers",
      es: "{name} aporta rumbo firme",
    },
    flowFromThemCue: {
      en: "{poss} clear compass feels steadying when life feels up in the air.",
      nl: "Het heldere kompas van {name} geeft rust zodra dingen nog open liggen.",
      es: "La brújula clara de {name} da calma cuando todo se siente en el aire.",
    },
    flowFromThemTip: {
      en: "Keep small solo rituals for places and paths that feel purely yours.",
      nl: "Bewaar kleine eigen plekken en keuzes die helemaal van jou blijven.",
      es: "Conserva pequeños lugares y hábitos que se sientan puramente tuyos.",
    },
    flowFromYouRole: {
      en: "You bring clear direction",
      nl: "Jij geeft heldere koers",
      es: "Tú das rumbo claro",
    },
    flowFromYouCue: {
      en: "Your steady path feels magnetic; leave {name} room to test what fits them too.",
      nl: "Jouw vaste pad trekt aan; geef {name} ruimte om zelf te voelen wat past.",
      es: "Tu camino firme atrae; deja espacio para que {name} descubra qué encaja también.",
    },
    flowFromYouTip: {
      en: "Ask what feels like home to {name} before assuming your pace fits.",
      nl: "Vraag wat voor {name} als thuis voelt voor je jouw route als standaard kiest.",
      es: "Pregunta qué se siente como hogar para {name} antes de asumir tu ruta.",
    },
    sharedCue: {
      en: "You both know who you are on your own; respecting both paths keeps trust deep.",
      nl: "Jullie hebben allebei een sterk eigen kompas; beide paden eren verdiept het vertrouwen.",
      es: "Ambos tienen brújula propia; respetar los dos caminos cuida la confianza.",
    },
    sharedTip: {
      en: "Compare notes every season on where each of you wants to grow next.",
      nl: "Spreek elk seizoen even uit waar ieder van jullie zin in heeft.",
      es: "Conversen cada temporada sobre hacia dónde quiere crecer cada uno.",
    },
    openCue: {
      en: "Places shape your mood strongly. Notice which rooms bring out your calmest self.",
      nl: "Plekken kleuren hoe jullie je voelen. Let op waar jullie vanzelf ontspannen.",
      es: "Los lugares cambian mucho su ánimo. Observa qué espacios los ponen más serenos.",
    },
    openTip: {
      en: "Step outside or switch rooms the minute a talk starts feeling stuck.",
      nl: "Loop even naar buiten of wissel van kamer zodra een gesprek vastloopt.",
      es: "Sal a caminar o cambia de cuarto apenas una charla se sienta trabada.",
    },
  },
  Heart: {
    togetherCue: {
      en: "Shared drive to commit switches on fast around goals you care about.",
      nl: "Daadkracht gaat samen snel aan rond plannen die jullie belangrijk vinden.",
      es: "Las ganas de comprometerse despiertan rápido ante metas importantes.",
    },
    togetherTip: {
      en: "Keep promises realistic so teamwork feels warm, never heavy.",
      nl: "Houd beloftes haalbaar zodat samenwerken warm blijft en niet zwaar.",
      es: "Mantengan promesas realistas para que el equipo se sienta cálido y ligero.",
    },
    flowFromThemRole: {
      en: "{name} brings steady will",
      nl: "{name} brengt vaste wilskracht",
      es: "{name} aporta voluntad firme",
    },
    flowFromThemCue: {
      en: "{poss} follow-through can tempt you into over-promising just to keep up.",
      nl: "De drive van {name} verleidt je soms om te veel te beloven om mee te komen.",
      es: "El empuje de {name} puede tentarte a prometer de más solo por seguir el paso.",
    },
    flowFromThemTip: {
      en: "Only promise what you genuinely want to carry, with nothing left to prove.",
      nl: "Beloof alleen wat je echt wilt dragen; je hoeft niets te bewijzen.",
      es: "Promete solo lo que de verdad quieres sostener, sin nada que demostrar.",
    },
    flowFromYouRole: {
      en: "You set a high bar",
      nl: "Jij legt de lat hoog",
      es: "Tú pones el listón alto",
    },
    flowFromYouCue: {
      en: "Your drive can feel like quiet pressure for {name} to prove how hard they try.",
      nl: "Jouw daadkracht voelt voor {name} soms als stille druk om harder te werken.",
      es: "Tu empuje puede sonar para {name} como presión silenciosa por demostrar esfuerzo.",
    },
    flowFromYouTip: {
      en: "Keep agreements light and celebrate rest as much as finished tasks.",
      nl: "Houd afspraken luchtig en waardeer rust net zo hard als resultaat.",
      es: "Mantén acuerdos ligeros y celebra el descanso tanto como los logros.",
    },
    sharedCue: {
      en: "Two strong wills get a lot done once pride stays out of the room.",
      nl: "Twee sterke willen krijgen veel voor elkaar zodra trots buiten de deur blijft.",
      es: "Dos voluntades firmes logran mucho en cuanto el orgullo queda afuera.",
    },
    sharedTip: {
      en: "Agree clearly who owns what before diving in, so nobody keeps score.",
      nl: "Spreek vooraf helder af wie wat oppakt zodat niemand punten telt.",
      es: "Acuerden quién lleva cada tarea antes de empezar para evitar llevar cuentas.",
    },
    openCue: {
      en: "Neither of you has to earn love through heroic effort. Keep promises generous and light.",
      nl: "Je hoeft waardering niet te verdienen met grootse inzet. Houd beloftes licht en eerlijk.",
      es: "No hace falta ganarse el cariño con esfuerzos épicos. Mantengan promesas ligeras.",
    },
    openTip: {
      en: "Is this a promise I actually want to keep next week, not just right now?",
      nl: "Is dit een belofte die ik volgende week nog steeds fijn vind?",
      es: "¿Es una promesa que quiero cumplir la otra semana o solo hoy?",
    },
  },
  Solar_Plexus: {
    togetherCue: {
      en: "Feelings run deeper the minute you are close; give big waves room to land.",
      nl: "Gevoelens gaan direct dieper zodra jullie samen zijn; geef grote golven tijd.",
      es: "Las emociones se sienten más hondas al estar cerca; den aire a cada ola.",
    },
    togetherTip: {
      en: "Sleep on big promises after a peak mood so clarity catches up.",
      nl: "Slaap een nachtje over grote beloftes na een hoge piek.",
      es: "Duerman las grandes promesas después de un pico emocional.",
    },
    flowFromThemRole: {
      en: "{name} sets the mood",
      nl: "{name} kleurt de stemming",
      es: "{name} marca el clima",
    },
    flowFromThemCue: {
      en: "You pick up {poss} highs and lows at double volume, often before words come out.",
      nl: "Je vangt de hoge en lage buien van {name} dubbel zo sterk op, vaak vóór er iets gezegd wordt.",
      es: "Recoges las altas y bajas de {name} a doble volumen, incluso antes de que hable.",
    },
    flowFromThemTip: {
      en: "Is that mood from your day, or something we should unpack together?",
      nl: "Komt deze bui door jouw dag of is er iets tussen ons?",
      es: "¿Este ánimo viene de tu día o hay algo entre nosotros?",
    },
    flowFromYouRole: {
      en: "Your wave fills the room",
      nl: "Jouw bui vult de kamer",
      es: "Tu ola llena el cuarto",
    },
    flowFromYouCue: {
      en: "{name} feels your shifting mood deeply, even when you stay completely quiet.",
      nl: "{name} voelt jouw stemming sterk mee, zelfs als je helemaal stil blijft.",
      es: "{name} percibe hondo tu cambio de ánimo incluso cuando guardas silencio.",
    },
    flowFromYouTip: {
      en: "Give a calm heads-up: rough wave today, nothing wrong with us.",
      nl: "Geef een kort seintje: pittige dag vandaag, niets mis tussen ons.",
      es: "Da un aviso breve: día pesado hoy, todo bien entre nosotros.",
    },
    sharedCue: {
      en: "You both ride emotional waves; big calls always look clearer the next morning.",
      nl: "Jullie leven allebei in golven; grote keuzes zijn morgen altijd helderder.",
      es: "Ambos transitan olas emocionales; las decisiones grandes se ven mejor mañana.",
    },
    sharedTip: {
      en: "Wait until both waves feel steady before locking in costly plans.",
      nl: "Wacht tot beide golven rustig zijn voor je grote plannen vastzet.",
      es: "Esperen a que ambas olas estén en calma antes de cerrar planes caros.",
    },
    openCue: {
      en: "Other people's tension colors both of your moods fast. Check the room before blaming yourselves.",
      nl: "Spanning van anderen kleurt jullie bui allebei snel. Check de sfeer voor je aan elkaar twijfelt.",
      es: "La tensión ajena tiñe rápido el ánimo de los dos. Revisen el lugar antes de culparse.",
    },
    openTip: {
      en: "Step into quiet air for five minutes whenever tension spikes out of nowhere.",
      nl: "Pak vijf minuten rustige lucht zodra spanning ineens oploopt.",
      es: "Salgan cinco minutos a respirar tranquilo apenas la tensión suba sin motivo.",
    },
  },
  Sacral: {
    togetherCue: {
      en: "Energy wakes up fast side by side, making plans feel bright and lively.",
      nl: "Energie gaat samen snel stromen waardoor plannen meteen levendig voelen.",
      es: "La energía despierta rápido lado a lado y los planes se sienten vivos.",
    },
    togetherTip: {
      en: "Ride the fun burst, then wrap up while you still have a smile left.",
      nl: "Geniet van de vaart en rond af terwijl je nog glimlacht.",
      es: "Disfruten el impulso y cierren el día con energía todavía.",
    },
    flowFromThemRole: {
      en: "{name} boosts your pace",
      nl: "{name} geeft extra vaart",
      es: "{name} acelera tu paso",
    },
    flowFromThemCue: {
      en: "{poss} steady battery gives you a temporary boost, tempting you to stay out too late.",
      nl: "De batterij van {name} geeft je tijdelijk vaart waardoor je snel te lang doorgaat.",
      es: "La batería de {name} te presta empuje temporal y tienta a alargar demasiado el día.",
    },
    flowFromThemTip: {
      en: "Where is my real battery right now if I step into the next room for a minute?",
      nl: "Hoe vol is mijn eigen batterij nu als ik even naar de andere kamer loop?",
      es: "¿Cómo está mi batería real si paso un minuto al otro cuarto?",
    },
    flowFromYouRole: {
      en: "You fuel the pace",
      nl: "Jij voedt het tempo",
      es: "Tú llevas el motor",
    },
    flowFromYouCue: {
      en: "Your steady drive can accidentally carry {name} past their real stopping point.",
      nl: "Jouw vaste motor trekt {name} ongemerkt voorbij het echte rustpunt.",
      es: "Tu motor firme puede arrastrar a {name} más allá de su punto de descanso.",
    },
    flowFromYouTip: {
      en: "Offer easy exits so stopping early feels warm, not like letting you down.",
      nl: "Maak eerder stoppen makkelijk zodat rust warm voelt en niet als afhaken.",
      es: "Facilita parar pronto para que descansar se sienta cálido y sin culpa.",
    },
    sharedCue: {
      en: "Two steady engines hum nicely when both honor an honest yes or no.",
      nl: "Twee vaste motoren lopen soepel samen zodra allebei eerlijk ja of nee zeggen.",
      es: "Dos motores firmes se entienden bien cuando ambos dicen un sí o no honesto.",
    },
    sharedTip: {
      en: "Stop cleanly the minute one of you loses the spark, instead of pushing through.",
      nl: "Stop direct zodra één van jullie de zin verliest in plaats van doorduwen.",
      es: "Paren apenas alguno pierda las ganas en vez de seguir por inercia.",
    },
    openCue: {
      en: "Neither of you runs nonstop motor fuel. Calling it early keeps closeness warm.",
      nl: "Geen van beiden loopt eindeloos door. Op tijd stoppen houdt het samen warm.",
      es: "Ninguno tiene motor inagotable. Cerrar el día pronto cuida el cariño.",
    },
    openTip: {
      en: "Leave 20 minutes before empty so tomorrow starts rested.",
      nl: "Stop 20 minuten voordat de tank leeg is zodat morgen fris begint.",
      es: "Retírense 20 minutos antes de vaciarse para despertar descansados.",
    },
  },
  Spleen: {
    togetherCue: {
      en: "Shared gut radar sharpens fast, helping you catch what feels safe or off right away.",
      nl: "Samen wordt het buikgevoel scherp; wat klopt of wringt voel je direct.",
      es: "La intuición compartida se afina rápido para notar qué encaja o qué sobra.",
    },
    togetherTip: {
      en: "Trust that first quiet nudge together, even before you can explain it.",
      nl: "Vertrouw samen op dat eerste stille seintje, ook zonder hele uitleg.",
      es: "Confíen en ese primer aviso suave aunque todavía no sepan explicarlo.",
    },
    flowFromThemRole: {
      en: "{name} steadies the timing",
      nl: "{name} geeft kalm instinct",
      es: "{name} aporta instinto calmo",
    },
    flowFromThemCue: {
      en: "{poss} quiet gut sense feels reassuring when plans shift out of nowhere.",
      nl: "Het stille buikgevoel van {name} geeft rust als dingen ineens veranderen.",
      es: "La corazonada serena de {name} tranquiliza cuando todo cambia de golpe.",
    },
    flowFromThemTip: {
      en: "Pause once to check what feels safe for your own body too.",
      nl: "Check even zelf wat voor jouw eigen lijf klopt.",
      es: "Haz una pausa para sentir qué te da calma a ti también.",
    },
    flowFromYouRole: {
      en: "You read timing fast",
      nl: "Jij vangt signalen snel op",
      es: "Percibes el momento rápido",
    },
    flowFromYouCue: {
      en: "Your quick gut radar steadies {name}; one calm sentence lands better than repeating it.",
      nl: "Jouw snelle intuïtie geeft {name} rust; één kalme zin werkt beter dan herhalen.",
      es: "Tu radar tranquilo da seguridad a {name}; una frase simple basta sin repetirla.",
    },
    flowFromYouTip: {
      en: "Do you want to hear my quick gut read on this before you jump in?",
      nl: "Wil je mijn korte gevoel hierover horen voordat je de knoop doorhakt?",
      es: "¿Quieres escuchar mi corazonada rápida antes de decidir?",
    },
    sharedCue: {
      en: "You both trust quiet instincts and spot what feels off early.",
      nl: "Jullie vertrouwen allebei op stil buikgevoel en zien snel wat niet klopt.",
      es: "Ambos confían en su instinto y detectan temprano cuando algo no encaja.",
    },
    sharedTip: {
      en: "Say quiet hunches out loud once before brushing them aside to stay polite.",
      nl: "Spreek een stil voorgevoel één keer uit voor je het beleefd wegwuift.",
      es: "Digan en voz alta la corazonada antes de ignorarla por cortesía.",
    },
    openCue: {
      en: "Holding onto old routines longer than needed happens easily for both of you.",
      nl: "Oude gewoontes te lang vasthouden sluipt er makkelijk in bij allebei.",
      es: "Aferrarse a rutinas viejas más tiempo de la cuenta pasa fácil en ambos.",
    },
    openTip: {
      en: "Ask once a month which habit still feels good and which one is ready to go.",
      nl: "Vraag elke maand even welke gewoonte nog helpt en welke weg mag.",
      es: "Pregunten cada mes qué hábito sigue sumando y cuál ya cumplió su ciclo.",
    },
  },
  Root: {
    togetherCue: {
      en: "Drive to get things moving kicks in fast when you tackle life side by side.",
      nl: "De vaart om dingen op te pakken gaat snel aan zodra jullie samen beginnen.",
      es: "El impulso por mover pendientes se enciende rápido al trabajar juntos.",
    },
    togetherTip: {
      en: "Finish one realistic step, then actually sit down and exhale.",
      nl: "Rond één haalbare stap af en ga daarna echt even rustig zitten.",
      es: "Cierren un paso realista y siéntense un rato a soltar el aire.",
    },
    flowFromThemRole: {
      en: "{name} brings the rush",
      nl: "{name} brengt de vaart",
      es: "{name} trae la prisa",
    },
    flowFromThemCue: {
      en: "{poss} adrenaline pulse can make ordinary errands feel like urgent deadlines.",
      nl: "De vaart van {name} laat gewone klusjes soms voelen als haastige deadlines.",
      es: "La adrenalina de {name} hace que pendientes simples suenen urgentes hoy.",
    },
    flowFromThemTip: {
      en: "Does this actually have to happen tonight, or can it wait till tomorrow?",
      nl: "Moet dit echt vanavond nog, of schuiven we het lachend door naar morgen?",
      es: "¿Esto urge de verdad hoy o puede esperar hasta mañana?",
    },
    flowFromYouRole: {
      en: "You set the urgency",
      nl: "Jij zet het tempo",
      es: "Tú marcas la urgencia",
    },
    flowFromYouCue: {
      en: "Your push to clear the list can hurry {name} before they are ready to move.",
      nl: "Jouw drang om lijstjes weg te werken jaagt {name} soms op zonder dat het nodig is.",
      es: "Tu empuje por terminar la lista puede apurar a {name} antes de tiempo.",
    },
    flowFromYouTip: {
      en: "Ask once before diving in: ready to tackle this now, or tomorrow?",
      nl: "Vraag eerst even: zullen we dit nu doen of liever morgen?",
      es: "Pregunta una vez antes de arrancar: ¿lo hacemos hoy o mañana?",
    },
    sharedCue: {
      en: "You both handle pressure in a dependable rhythm; watch out for stacking two urgent evenings.",
      nl: "Jullie kunnen allebei tegen drukte; voorkom alleen dat twee volle planningen botsen.",
      es: "Los dos sostienen bien la presión; eviten apilar dos agendas urgentes la misma noche.",
    },
    sharedTip: {
      en: "What actually has to happen tonight, and what can wait till tomorrow?",
      nl: "Wat moet echt vanavond en wat schuiven we lachend door naar morgen?",
      es: "¿Qué urge de verdad hoy y qué puede esperar hasta mañana?",
    },
    openCue: {
      en: "Outside rush sneaks in fast for both of you. Guard slow mornings carefully.",
      nl: "Haast van buiten sluipt snel binnen bij allebei. Bescherm rustige ochtenden.",
      es: "La prisa externa se cuela rápido en ambos. Cuiden sus mañanas lentas.",
    },
    openTip: {
      en: "Leave ten quiet minutes between plans so nobody runs on fumes.",
      nl: "Laat tien rustige minuten tussen afspraken zodat niemand op reserve loopt.",
      es: "Dejen diez minutos de aire entre planes para no correr en reserva.",
    },
  },
};

function fillName(tpl: string, name: string, locale: LocaleStr): string {
  return tpl
    .replace(/\{poss\}/g, possessive(name, locale))
    .replace(/\{name\}/g, name);
}

function defaultCenterCopy(displayName: string): CenterCopyEntry {
  return {
    togetherCue: {
      en: `${displayName} wakes up noticeably the moment you spend time together.`,
      nl: `${displayName} wordt direct levendig zodra jullie samen zijn.`,
      es: `${displayName} despierta con claridad cuando comparten tiempo.`,
    },
    togetherTip: {
      en: "Notice what calms back down once you step into solo quiet.",
      nl: "Let op wat weer rustig wordt zodra je even tijd alleen neemt.",
      es: "Observa qué vuelve a la calma cuando regresas a tu silencio.",
    },
    flowFromThemRole: {
      en: "{name} steadies this area",
      nl: "{name} geeft hier houvast",
      es: "{name} sostiene esta área",
    },
    flowFromThemCue: {
      en: "You feel {poss} energy in this area much louder when you are close.",
      nl: "Je voelt de energie van {name} hier extra helder zodra jullie dichtbij zijn.",
      es: "Sientes la energía de {name} con más fuerza aquí cuando están cerca.",
    },
    flowFromThemTip: {
      en: "Check in gently: is this feeling mine, or {poss}?",
      nl: "Even checken: is dit gevoel van mij, of van {name}?",
      es: "¿Este sentir es mío o de {name}?",
    },
    flowFromYouRole: {
      en: "You steady this area",
      nl: "Jij geeft hier houvast",
      es: "Tú sostienes esta área",
    },
    flowFromYouCue: {
      en: "{name} picks up your steady presence in this area without trying.",
      nl: "{name} pikt jouw rustige kracht hier vanzelf op.",
      es: "{name} capta tu presencia constante aquí sin proponérselo.",
    },
    flowFromYouTip: {
      en: "Name clearly when this energy is purely yours so {name} can relax.",
      nl: "Zeg rustig wanneer dit alleen van jou is zodat {name} kan ontspannen.",
      es: "Avisa con calma cuando esto es solo tuyo para que {name} se relaje.",
    },
    sharedCue: {
      en: "You both hold reliable footing here even on your own.",
      nl: "Jullie hebben hier allebei van nature stevige grond.",
      es: "Ambos sostienen suelo firme aquí incluso por separado.",
    },
    sharedTip: {
      en: "Enjoy the shared ease, and keep checking small shifts out loud.",
      nl: "Geniet van het gemak en blijf kleine verschuivingen benoemen.",
      es: "Disfruten la calma y comenten en voz alta cualquier cambio pequeño.",
    },
    openCue: {
      en: "Neither of you has to push this area every day. Keep it flexible.",
      nl: "Niemand hoeft hier elke dag te duwen. Houd het licht en soepel.",
      es: "Ninguno necesita forzarse aquí cada día. Manténganlo ligero.",
    },
    openTip: {
      en: "Take a short breather before turning outside noise into your own task.",
      nl: "Adem even uit voor je ruis van buiten als eigen taak overneemt.",
      es: "Respiren un segundo antes de tomar ruido ajeno como tarea propia.",
    },
  };
}

export function buildSoulCenterGroups(input: {
  strip: readonly (ConditioningRow & { hint?: string; hint_part?: CopyPart | null })[];
  compositeDefinedCenters?: readonly string[] | null;
  locale: LocaleStr;
  friendName?: string | null;
}): SoulCenterGroupsResult {
  const { strip, compositeDefinedCenters = null, locale } = input;
  const you = isEs(locale) ? "Tú" : isNl(locale) ? "Jij" : "You";
  const them = cleanName(input.friendName) || (isEs(locale) ? "la otra persona" : isNl(locale) ? "de ander" : "them");

  const together: SoulCenterViewRow[] = [];
  const flows: SoulCenterViewRow[] = [];
  const shared: SoulCenterViewRow[] = [];
  const open: SoulCenterViewRow[] = [];

  for (const row of strip) {
    const key = normCenterKey(row.center);
    const dName = displayCenterLocalized(row.center, locale);
    const hName = HUMAN_CENTER_NAMES[key] ? pick(locale, HUMAN_CENTER_NAMES[key]) : dName;
    const copy = CENTER_COPY[key] ?? defaultCenterCopy(dName);
    const defWord = isEs(locale) ? "definido" : isNl(locale) ? "stabiel" : "defined";
    const openWord = isEs(locale) ? "abierto" : "open";
    const youState = `${you}: ${row.self === "defined" ? defWord : openWord}`;
    const friendState = `${them}: ${row.friend === "defined" ? defWord : openWord}`;

    if (bothOpenDefinedTogether(row.direction, row.center, compositeDefinedCenters)) {
      together.push({
        center: row.center,
        key,
        displayName: dName,
        humanName: hName,
        group: "together",
        direction: row.direction,
        youState,
        friendState,
        roleLine: "",
        fromName: you,
        toName: them,
        fromIsYou: true,
        cue: fillName(pick(locale, copy.togetherCue), them, locale),
        tip: fillName(pick(locale, copy.togetherTip), them, locale),
        hintPart: row.hint_part,
        rawHint: row.hint,
      });
    } else if (row.direction === "friend_to_self") {
      flows.push({
        center: row.center,
        key,
        displayName: dName,
        humanName: hName,
        group: "flows",
        direction: row.direction,
        youState,
        friendState,
        roleLine: fillName(pick(locale, copy.flowFromThemRole), them, locale),
        fromName: them,
        toName: you,
        fromIsYou: false,
        cue: fillName(pick(locale, copy.flowFromThemCue), them, locale),
        tip: fillName(pick(locale, copy.flowFromThemTip), them, locale),
        hintPart: row.hint_part,
        rawHint: row.hint,
      });
    } else if (row.direction === "self_to_friend") {
      flows.push({
        center: row.center,
        key,
        displayName: dName,
        humanName: hName,
        group: "flows",
        direction: row.direction,
        youState,
        friendState,
        roleLine: fillName(pick(locale, copy.flowFromYouRole), them, locale),
        fromName: you,
        toName: them,
        fromIsYou: true,
        cue: fillName(pick(locale, copy.flowFromYouCue), them, locale),
        tip: fillName(pick(locale, copy.flowFromYouTip), them, locale),
        hintPart: row.hint_part,
        rawHint: row.hint,
      });
    } else if (row.direction === "both_defined") {
      shared.push({
        center: row.center,
        key,
        displayName: dName,
        humanName: hName,
        group: "shared",
        direction: row.direction,
        youState,
        friendState,
        roleLine: "",
        fromName: you,
        toName: them,
        fromIsYou: true,
        cue: fillName(pick(locale, copy.sharedCue), them, locale),
        tip: fillName(pick(locale, copy.sharedTip), them, locale),
        hintPart: row.hint_part,
        rawHint: row.hint,
      });
    } else {
      open.push({
        center: row.center,
        key,
        displayName: dName,
        humanName: hName,
        group: "open",
        direction: row.direction,
        youState,
        friendState,
        roleLine: "",
        fromName: you,
        toName: them,
        fromIsYou: true,
        cue: fillName(pick(locale, copy.openCue), them, locale),
        tip: fillName(pick(locale, copy.openTip), them, locale),
        hintPart: row.hint_part,
        rawHint: row.hint,
      });
    }
  }

  const definedCount = together.length + flows.length + shared.length;
  const openCount = open.length;
  const emNames = together.map((t) => t.displayName);
  const joinList = (names: string[]) => {
    if (names.length <= 1) return names[0] || "";
    const conj = isEs(locale) ? "y" : isNl(locale) ? "en" : "and";
    if (names.length === 2) return `${names[0]} ${conj} ${names[1]}`;
    const sep = isEs(locale) || isNl(locale) ? " " : ", ";
    return `${names.slice(0, -1).join(", ")}${sep}${conj} ${names[names.length - 1]}`;
  };

  let lead = "";
  if (emNames.length > 0) {
    const joined = joinList(emNames);
    if (isEs(locale)) {
      const verb = emNames.length === 1 ? "se activa" : "se activan";
      const openBit =
        openCount === 0
          ? "Ningún centro permanece abierto para ambas partes."
          : openCount === 1
            ? "1 centro permanece abierto para ambas partes."
            : `${openCount} centros permanecen abiertos para ambas partes.`;
      lead = `${joined} ${verb} cuando tú y ${them} coinciden. ${openBit}`;
    } else if (isNl(locale)) {
      const verb = emNames.length === 1 ? "gaat" : "gaan";
      const openBit =
        openCount === 0
          ? "Geen centrum blijft open voor jullie allebei."
          : openCount === 1
            ? "1 centrum blijft open voor jullie allebei."
            : `${openCount} centra blijven open voor jullie allebei.`;
      lead = `${joined} ${verb} aan zodra jij en ${them} samen zijn. ${openBit}`;
    } else {
      const verb = emNames.length === 1 ? "turns" : "turn";
      const openBit =
        openCount === 0
          ? "No centers stay open for both of you."
          : openCount === 1
            ? "1 center stays open for both of you."
            : `${openCount} centers stay open for both of you.`;
      lead = `${joined} ${verb} on when you and ${them} are together. ${openBit}`;
    }
  } else if (isEs(locale)) {
    lead =
      openCount === 0
        ? `Cuando coincides con ${them}, los 9 centros están activos.`
        : openCount === 1
          ? `Ningún centro nuevo se activa en conjunto. 1 centro permanece abierto para ambas partes.`
          : `Ningún centro nuevo se activa en conjunto. ${openCount} centros permanecen abiertos para ambas partes.`;
  } else if (isNl(locale)) {
    lead =
      openCount === 0
        ? `Samen met ${them} zijn alle 9 centra actief.`
        : openCount === 1
          ? `Geen nieuw centrum gaat samen aan. 1 centrum blijft open voor jullie allebei.`
          : `Geen nieuw centrum gaat samen aan. ${openCount} centra blijven open voor jullie allebei.`;
  } else {
    lead =
      openCount === 0
        ? `With ${them}, all 9 centers are active together.`
        : openCount === 1
          ? `No new center switches on together. 1 center stays open for both of you.`
          : `No new center switches on together. ${openCount} centers stay open for both of you.`;
  }

  return {
    definedCount,
    openCount,
    counts: {
      all: strip.length,
      together: together.length,
      flows: flows.length,
      shared: shared.length,
      open: open.length,
    },
    lead,
    together,
    flows,
    shared,
    open,
  };
}

// ---------------------------------------------------------------------------
// 3. Playbook collapsed 1-line summary
// ---------------------------------------------------------------------------

export function playbookCollapsedSummary(
  blocks: ReadonlyArray<{ headline?: string | null; summary?: string | null }>,
): string | null {
  const first = blocks[0];
  if (!first) return null;
  const s = (first.summary || "").trim();
  if (s) return s;
  const h = (first.headline || "").trim();
  return h || null;
}
