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
        title: `Intimidad (${g}) abre la cercanía rápido`,
        body: `En conjunto completan el circuito del vínculo y la vulnerabilidad honesta. Dejar que el tiempo emocional respire convierte la atracción inmediata con ${them} en calidez duradera.`,
        tryLine: `Nombra en voz alta el ritmo de cercanía que te sienta bien para que ni tú ni ${them} tengan que adivinar.`,
      };
    }
    return {
      title: isNl(locale) ? `Intimiteit (${g}) opent snel nabijheid` : `Intimacy (${g}) unlocks closeness fast`,
      body: isNl(locale)
        ? `Samen maken jullie de poort naar aanraking en diepe eerlijkheid open. Rust in het ritme maakt de aantrekkingskracht warmer in plaats van haastig met ${them}.`
        : `Together you complete the wire for bonding and honest vulnerability. Letting emotional timing breathe turns instant pull with ${them} into lasting warmth.`,
      tryLine: isNl(locale)
        ? `Zeg hardop wat nu klopt qua nabijheid, zodat jij en ${them} niet hoeven te gissen.`
        : `Say your closeness pace out loud so neither you nor ${them} has to read minds.`,
    };
  }
  if (id === "19-49") {
    if (isEs(locale)) {
      return {
        title: `Síntesis (${g}) percibe necesidades sutiles`,
        body: `La cercanía vive en el contacto, la lealtad y notar a tiempo qué necesita cada persona. Los pequeños gestos honestos con ${them} calan más hondo que las grandes palabras.`,
        tryLine: `Revisa una vez por semana qué resulta nutritivo ahora en el contacto y el tiempo compartido.`,
      };
    }
    return {
      title: isNl(locale) ? `Synthese (${g}) leest subtiele signalen` : `Sensitivity (${g}) reads subtle needs`,
      body: isNl(locale)
        ? `Nabijheid zit bij jullie in aanraking, loyaliteit en op tijd voelen wat de ander nodig heeft. Kleine gebaren tellen hier zwaarder dan grote woorden.`
        : `Closeness lives in touch, loyalty, and noticing what each other needs early. Small honest check-ins with ${them} land deeper than grand gestures.`,
      tryLine: isNl(locale)
        ? `Check één keer per week wat nu veilig en fijn voelt in aanraking en tijd samen.`
        : `Check in once a week on what feels nourishing right now in touch and time together.`,
    };
  }
  if (id === "37-40") {
    if (isEs(locale)) {
      return {
        title: `Comunidad (${g}) construye un hogar cálido`,
        body: `Este vínculo florece cuando el cuidado, el afecto y el esfuerzo diario son claramente mutuos. Los acuerdos claros mantienen la calidez sencilla entre tú y ${them}.`,
        tryLine: `Nombra en voz alta las pequeñas expectativas sobre el tiempo y el hogar antes de que se acumule silencio.`,
      };
    }
    return {
      title: isNl(locale) ? `Gemeenschap (${g}) bouwt aan een warm thuis` : `Community (${g}) builds a warm home base`,
      body: isNl(locale)
        ? `Jullie band voelt het sterkst wanneer geven, ontvangen en samen leven in balans blijven. Duidelijke afspraken houden de warmte vanzelfsprekend.`
        : `This bond thrives when care, affection, and everyday effort stay visibly mutual. Clear agreements keep warmth easy between you and ${them}.`,
      tryLine: isNl(locale)
        ? `Spreek verwachtingen over tijd en huishouden luchtig uit voor er stilte ontstaat.`
        : `Name small expectations around time and home out loud before resentment builds.`,
    };
  }
  if (id === "30-41") {
    if (isEs(locale)) {
      return {
        title: `Reconocimiento (${g}) enciende el deseo compartido`,
        body: `En conjunto la imaginación y las ganas de vivir nuevas experiencias crecen rápido. Mantener los planes ligeros permite disfrutar la chispa con ${them} sin expectativas pesadas.`,
        tryLine: `Elige una experiencia nueva y ligera para probar en común antes de volver un sueño un plan fijo.`,
      };
    }
    return {
      title: isNl(locale) ? `Herkenning (${g}) voedt verlangen en verbeelding` : `Recognition (${g}) sparks shared desire`,
      body: isNl(locale)
        ? `Samen schieten dromen en het verlangen naar nieuwe ervaringen makkelijk omhoog. Houd plannen speels zodat een wissel in verwachting luchtig blijft.`
        : `Together imagination and hunger for new experiences rise quickly. Keeping plans light lets you enjoy the spark with ${them} without heavy expectations.`,
      tryLine: isNl(locale)
        ? `Kies één klein nieuw plan om samen te proberen zonder meteen alles vast te leggen.`
        : `Pick one playful experience to try together before turning a daydream into a fixed plan.`,
    };
  }
  if (id === "29-46") {
    if (isEs(locale)) {
      return {
        title: `Descubrimiento (${g}) crece al vivir el momento`,
        body: `La química se profundiza cuando tú y ${them} entran en experiencias nuevas con atención plena. Estar presente importa más que forzar un resultado perfecto.`,
        tryLine: `Di un sí pleno solo a las aventuras compartidas que se sientan verdaderas para ambas partes.`,
      };
    }
    return {
      title: isNl(locale) ? `Ontdekking (${g}) leeft in samen beleven` : `Discovery (${g}) grows through shared life`,
      body: isNl(locale)
        ? `De chemie wordt het diepst wanneer jullie samen iets nieuws instappen en in het moment blijven. Hoe jullie een ervaring beleven telt meer dan het perfecte resultaat.`
        : `Chemistry deepens when you and ${them} step into fresh experiences with your whole attention. Being present beats forcing a neat outcome.`,
      tryLine: isNl(locale)
        ? `Zeg alleen vol ja tegen gedeelde avonturen die voor jullie allebei echt goed voelen.`
        : `Commit fully only to the adventures that feel like an honest yes for both of you.`,
    };
  }
  if (id === "10-20") {
    if (isEs(locale)) {
      return {
        title: `Despertar (${g}) invita a una presencia sincera`,
        body: `Cerca de ${them} resulta más fácil mostrarse con autenticidad en el momento presente. Respirar una vez antes de decir una verdad directa mantiene esa apertura tierna.`,
        tryLine: `Comparte lo que sientes verdadero ahora en una frase sencilla antes de sobrepensarlo.`,
      };
    }
    return {
      title: isNl(locale) ? `Ontwaken (${g}) brengt rauwe eerlijkheid` : `Awakening (${g}) invites candid presence`,
      body: isNl(locale)
        ? `Bij ${them} kom je makkelijker echt tevoorschijn in het hier en nu. Een korte ademhaling vóór een scherp punt houdt die openheid liefdevol.`
        : `Around ${them} it feels easier to show up fully as yourself in the moment. One breath before blunt honesty keeps that openness tender.`,
      tryLine: isNl(locale)
        ? `Deel hoe het nu voor je voelt in één rustige zin in plaats van te piekeren.`
        : `Share what feels true right now in one plain sentence before overthinking it.`,
    };
  }
  if (id === "5-15") {
    if (isEs(locale)) {
      return {
        title: `Ritmo (${g}) mezcla rutina y fluidez`,
        body: `En conjunto crean un ritmo compartido con raíz y vida junto a ${them}. Un pequeño anclaje flexible evita que los cambios de agenda se sientan personales.`,
        tryLine: `Protege un ritual semanal sencillo donde ambas personas bajen el ritmo al mismo tiempo.`,
      };
    }
    return {
      title: isNl(locale) ? `Ritme (${g}) mengt houvast met souplesse` : `Rhythm (${g}) blends ritual and flow`,
      body: isNl(locale)
        ? `Samen vinden jullie een levend dagritme dat zowel rust als afwisseling geeft. Een vast anker voorkomt dat een volle agenda persoonlijk voelt.`
        : `Together you create a shared tempo that feels grounded yet alive with ${them}. One flexible anchor keeps schedule shifts from feeling personal.`,
      tryLine: isNl(locale)
        ? `Bescherm één vast wekelijks moment waarop jullie allebei echt mogen vertragen.`
        : `Protect one simple weekly ritual where you both slow down together.`,
    };
  }
  if (entry.role === "electromagnetic") {
    if (isEs(locale)) {
      return {
        title: `${chName} (${g}) completa la chispa`,
        body: `Tú y ${them} sostienen cada parte de ${chName}. Esa división crea una atracción inconfundible que se siente más cálida cuando nadie apresura el ritmo.`,
        tryLine: `Observa cómo cambia ${chName} cuando tú y ${them} comparten cinco minutos sin prisa.`,
      };
    }
    return {
      title: isNl(locale) ? `${chName} (${g}) sluit de vonk samen` : `${chName} (${g}) completes your spark`,
      body: isNl(locale)
        ? `Jij en ${them} brengen elk een helft mee van ${chName}. Dat geeft een directe aantrekkingskracht die pas echt ontspant als jullie elkaar het eigen tempo gunnen.`
        : `You and ${them} each hold one side of ${chName}. That split creates unmistakable pull that feels warmest when neither rushes the other.`,
      tryLine: isNl(locale)
        ? `Merk eens op hoe ${chName} voelt zodra jullie samen een rustige pauze nemen.`
        : `Notice how ${chName} shifts when you and ${them} share five unhurried minutes.`,
    };
  }
  if (isEs(locale)) {
    return {
      title: `${chName} (${g}) se siente familiar al instante`,
      body: `Tanto tú como ${them} llevan ${chName} por cuenta propia. Esa coincidencia construye comodidad natural, siempre que sigan comprobando en voz alta lo que cada persona supone.`,
      tryLine: `Mantén la curiosidad y pregunta a ${them} directamente incluso cuando algo parezca obvio.`,
    };
  }
  return {
    title: isNl(locale) ? `${chName} (${g}) voelt direct vertrouwd` : `${chName} (${g}) feels instantly familiar`,
    body: isNl(locale)
      ? `Jullie dragen ${chName} allebei helemaal zelf. Dat geeft herkenning en gemak, zolang jullie blijven checken of de ander hetzelfde bedoelt.`
      : `Both you and ${them} carry ${chName} solo. That overlap builds natural comfort, as long as you still check assumptions out loud.`,
    tryLine: isNl(locale)
      ? `Vraag af en toe wat de ander nu echt nodig heeft, ook al voelt dit thema bekend.`
      : `Stay curious and ask ${them} directly even when a feeling seems obvious to both of you.`,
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
        title: `${aStr} y ${bStr} ven más allá de las proyecciones`,
        body: `El perfil 6/2 ve con claridad más allá de las proyecciones externas sobre el 5/1 y mantiene expectativas honestas y realistas. Las invitaciones claras y el tiempo de retiro nombrado sostienen la confianza con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} en ${bStr} kijken voorbij het plaatje`
        : `${aStr} and ${bStr} see past projections`,
      body: isNl(locale)
        ? `De 6/2 kijkt nuchter door verwachtingen rond de 5/1 heen, terwijl ${them} eerlijke rust en heldere uitnodigingen waardeert. Helder zeggen wat je ziet houdt het vertrouwen hoog.`
        : `The 6/2 sees straight past outer projections around the 5/1, keeping expectations grounded and honest. Clear invitations and named retreat time keep trust high with ${them}.`,
    };
  }
  if ((pA[0] === 2 || pA[1] === 2) && (pB[0] === 2 || pB[1] === 2)) {
    if (isEs(locale)) {
      return {
        title: `Ambos perfiles (${aStr} + ${bStr}) piden calma a solas`,
        body: `Con la línea 2 en los dos lados, retirarse a solas es cuidado y no distancia. Reencontrarse después de ese espacio devuelve la soltura natural con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `Beide profielen (${aStr} + ${bStr}) vragen solotijd`
        : `Both profiles (${aStr} + ${bStr}) need quiet retreat`,
      body: isNl(locale)
        ? `Met lijn 2 aan beide kanten is je alleen terugtrekken geen afstand, maar onderhoud. Na rustige tijd apart komt de warmte met ${them} vanzelf terug.`
        : `With Line 2 on both sides, solo quiet time is care rather than distance. Coming back after space restores natural ease with ${them}.`,
    };
  }
  if (pA.includes(5) || pB.includes(5)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: haz explícitas las expectativas`,
        body: `La línea 5 atrae con facilidad esperanzas no dichas de resolverlo todo. Decir con claridad qué es posible mantiene la cercanía con ${them} realista y justa.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: houd verwachtingen helder`
        : `${aStr} + ${bStr}: keep expectations explicit`,
      body: isNl(locale)
        ? `Lijn 5 trekt snel grote verwachtingen aan. Gewoon eerlijk zeggen wat wel en niet kan voorkomt teleurstelling en houdt nabijheid met ${them} licht.`
        : `Line 5 easily draws unspoken hopes to fix things. Saying clearly what is possible keeps closeness with ${them} grounded and fair.`,
    };
  }
  if (pA.includes(3) || pB.includes(3)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: el amor aprende probando`,
        body: `Con la línea 3 en juego, los pequeños tropiezos vuelven más sabia la confianza con ${them}, en lugar de probar que algo falla. Reír y ajustar sobre la marcha mantiene vivo el vínculo.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: groeien door uitproberen`
        : `${aStr} + ${bStr}: love learns by testing`,
      body: isNl(locale)
        ? `Met lijn 3 in dit paar horen omwegen en kleine experimenten bij hoe vertrouwen groeit. Licht kunnen bijsturen samen geeft lucht.`
        : `With Line 3 in the mix, small missteps are how trust gets wiser, not proof something is broken. Laughing and adjusting together keeps the bond lively.`,
    };
  }
  if (pA.includes(4) || pB.includes(4)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: la confianza nace de la amistad`,
        body: `La línea 4 ama con más profundidad a través de la constancia fiable y un círculo cercano cálido. La honestidad sencilla mantiene firme la base con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: vriendschap draagt liefde`
        : `${aStr} + ${bStr}: trust grows from friendship`,
      body: isNl(locale)
        ? `Lijn 4 bouwt het diepst op betrouwbaarheid, openheid en mensen om jullie heen die echt goed voelen. Eerlijke updates houden het fundament met ${them} stevig.`
        : `Line 4 loves deepest through steady reliability and a warm shared circle. Plain honesty keeps the foundation with ${them} feeling secure.`,
    };
  }
  if (pA.includes(1) || pB.includes(1)) {
    if (isEs(locale)) {
      return {
        title: `${aStr} + ${bStr}: la claridad crea seguridad`,
        body: `La línea 1 se relaja cuando el terreno se siente sólido y honesto. Tomarse tiempo para responder preguntas profundiza la confianza con ${them}.`,
      };
    }
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: eerst een veilige basis`
        : `${aStr} + ${bStr}: clarity builds safety`,
      body: isNl(locale)
        ? `Lijn 1 ontspant zodra de basis helder is. Vragen stellen en samen feiten checken voorkomt ruis bij grotere stappen met ${them}.`
        : `Line 1 relaxes when the ground feels solid and honest. Taking time to answer questions deepens trust with ${them}.`,
    };
  }
  if (isEs(locale)) {
    return {
      title: `${aStr} y ${bStr} aportan miradas complementarias`,
      body: `Estos dos perfiles combinan ritmos distintos para aprender y acercarse. Respetar la forma natural de cada persona mantiene viva la curiosidad con ${them}.`,
    };
  }
  return {
    title: isNl(locale)
      ? `${aStr} en ${bStr} vinden een eigen ritme`
      : `${aStr} and ${bStr} bring complementary lenses`,
    body: isNl(locale)
      ? `Jullie profielen combineren verschillende manieren van kijken en verbinden. Elkaar die eigen manier gunnen houdt het gesprek met ${them} nieuwsgierig.`
      : `Your two profiles pair different rhythms for learning and closeness. Letting each other approach life naturally keeps things curious with ${them}.`,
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
        title: `Bajar el ritmo por separado protege la cercanía`,
        body: `Tu Sacral abierto absorbe la energía constante de ${them} durante todo el día. Una pausa tranquila antes de dormir mantiene el afecto cálido en lugar de llegar al agotamiento.`,
        tryLine: `Toma 30 minutos de calma a solas antes de dormir para que el descanso llegue limpio después de compartir tiempo.`,
      };
    }
    return {
      center: sacral.center,
      title: isNl(locale) ? "Apart afbouwen beschermt jullie nabijheid" : "Unwinding separately protects your closeness",
      body: isNl(locale)
        ? `Jij pikt de constante Sacrale energie van ${them} op. Een rustige overgang voor het slapengaan laat jullie allebei ontspannen zonder prikkelbaarheid.`
        : `Your open Sacral absorbs ${possessive(them, locale)} steady energy all day. Quiet evening wind-down keeps affection warm instead of overtired.`,
      tryLine: isNl(locale)
        ? `Bouw 30 minuten rustig in je eigen ritme af voordat je grote avonden plant.`
        : `Take 30 quiet solo minutes before bed so rest lands cleanly after time together.`,
    };
  }
  if (sacral?.direction === "self_to_friend") {
    if (isEs(locale)) {
      return {
        center: sacral.center,
        title: `Dale a ${them} espacio para descansar temprano`,
        body: `Tu energía Sacral constante puede llevar a ${them} más allá de sus propias reservas. Terminar el día antes mantiene la cercanía ligera en lugar de drenar fuerzas.`,
        tryLine: `Pregunta al empezar la tarde si ${them} tiene ganas de movimiento o de descanso tranquilo.`,
      };
    }
    return {
      center: sacral.center,
      title: isNl(locale) ? `Laat ${them} in eigen tempo landen` : `Give ${them} room to wind down early`,
      body: isNl(locale)
        ? `Jouw vaste motor kan ${them} langer doortrekken dan goed voelt. Samen eerder schakelen naar rust houdt de sfeer speels en licht.`
        : `Your steady Sacral energy can keep ${them} going past their own battery. Calling it early keeps closeness light instead of drained.`,
      tryLine: isNl(locale)
        ? `Vraag aan het begin van de avond of ${them} energie heeft voor actie of juist rust.`
        : `Check early in the evening whether ${them} wants movement or calm rest.`,
    };
  }
  if (sp?.direction === "both_defined") {
    if (isEs(locale)) {
      return {
        center: sp.center,
        title: `Dos olas emocionales agradecen un ritmo lento`,
        body: `Ambas cartas sienten profundo en tiempos distintos. Dejar reposar las decisiones importantes una noche mantiene el equilibrio entre pasión y calma con ${them}.`,
        tryLine: `Pausa las conversaciones pesadas en noches de poca energía y retómalas cuando ambas olas se calmen.`,
      };
    }
    return {
      center: sp.center,
      title: isNl(locale) ? "Twee emotionele golven vragen geduld" : "Two emotional waves reward slow timing",
      body: isNl(locale)
        ? `Jullie voelen allebei diep en op eigen momenten. Grote afspraken een nachtje laten bezinken maakt intimiteit met ${them} merkbaar lichter.`
        : `You both feel deeply on separate schedules. Letting big choices sleep overnight keeps passion and calm in balance with ${them}.`,
      tryLine: isNl(locale)
        ? `Parkeer zware gesprekken bij vermoeidheid en kom terug als beide golven rustig zijn.`
        : `Pause heavy talks on low-energy nights and revisit when both waves settle.`,
    };
  }
  if (sp && (sp.direction === "friend_to_self" || sp.direction === "self_to_friend")) {
    if (isEs(locale)) {
      return {
        center: sp.center,
        title: `Las olas de ánimo son tiempo, no veredictos`,
        body: `Una parte amplifica el clima emocional de la otra. Nombrar una ola con suavidad evita que la tensión pasajera con ${them} se sienta personal.`,
        tryLine: `Usa una señal tranquila: "sigo transitando una ola, no es nada contigo".`,
      };
    }
    return {
      center: sp.center,
      title: isNl(locale) ? "Gevoel mag golven zonder schuld" : "Mood waves are timing, not verdicts",
      body: isNl(locale)
        ? `Een van jullie versterkt het gevoel van de ander. Even benoemen dat een stemming voorbijgaat geeft meteen meer lucht met ${them}.`
        : `One of you amplifies the other's emotional weather. Naming a wave lightly stops temporary tension with ${them} from feeling personal.`,
      tryLine: isNl(locale)
        ? `Zeg simpelweg "ik zit nog in een golf" wanneer stilte nodig is.`
        : `Use one calm cue: "still riding a wave, not upset with you."`,
    };
  }
  if (gRow && bothOpenDefinedTogether(gRow.direction, gRow.center, definedCenters)) {
    if (isEs(locale)) {
      return {
        center: gRow.center,
        title: `Los espacios compartidos moldean el vínculo`,
        body: `En conjunto se enciende el Centro G y nace un sentido más claro de pertenencia. Elige lugares tranquilos donde tú y ${them} suelten el aire con facilidad.`,
        tryLine: `Vuelve a visitar o explora un lugar tranquilo cada mes donde ambas partes se sientan a gusto.`,
      };
    }
    return {
      center: gRow.center,
      title: isNl(locale) ? "Plekken kleuren hoe jullie samen zijn" : "Shared spaces shape your bond",
      body: isNl(locale)
        ? `Samen gaat het G-centrum aan en geven jullie elkaar een thuisgevoel. Kies plekken waar jullie allebei zichtbaar ontspannen.`
        : `Together G / Identity switches on, bringing a clearer sense of belonging. Choose calm places where both you and ${them} exhale easily.`,
      tryLine: isNl(locale)
        ? `Plan één keer per maand bewust een fijne plek die jullie nog nooit samen bezochten.`
        : `Revisit or explore one calm place together each month where you both feel at ease.`,
    };
  }
  if (isEs(locale)) {
    return {
      title: `Las pequeñas pausas mantienen fresca la cercanía`,
      body: `La cercanía real respira mejor con tiempo compartido y reinicios suaves a solas. Planear momentos tranquilos hace que todo fluya con naturalidad junto a ${them}.`,
      tryLine: `Reserva un momento semanal sin prisa y sin planes para compartir en calma.`,
    };
  }
  return {
    title: isNl(locale) ? "Kleine pauzes houden warmte fris" : "Small resets keep closeness fresh",
    body: isNl(locale)
      ? `Geen enkele relatie loopt continu op topsnelheid. Bewuste rustmomenten naast samenzijn houden het met ${them} vanzelfsprekend.`
      : `Real closeness breathes best with both shared time and gentle solo resets. Planned calm moments keep things effortless with ${them}.`,
    tryLine: isNl(locale)
      ? `Houd een vast moment per week vrij zonder verplichtingen voor jullie twee.`
      : `Keep one unhurried weekly window with zero plans for just the two of you.`,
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
        ? `${cLabel} se enciende al coincidir`
        : isNl(locale)
          ? `${cLabel} gaat samen voelbaar aan`
          : `${cLabel} lights up when you meet`,
      body: isEs(locale)
        ? `Lo que permanece abierto en ambas cartas individuales se enciende junto a ${them}. Disfruta esa chispa compartida sin dejar de honrar la calma a solas.`
        : isNl(locale)
          ? `Wat in beide losse charts open blijft, wordt samen met ${them} een gedeelde focus. Geef die energie ruimte zonder er vaste druk van te maken.`
          : `What stays open in both solo charts switches on with ${them}. Enjoy the shared spark while still honoring solo calm.`,
      jumpCenter: switchedOnRow.center,
    });
    tryLine = isEs(locale)
      ? `Después de compartir tiempo, respira con calma y observa qué se siente únicamente tuyo.`
      : isNl(locale)
        ? `Check na tijd samen even rustig wat weer helemaal van jouzelf voelt.`
        : `After time together, take a quiet breath and notice what feels uniquely yours.`;
  } else {
    insights.push({
      id: "attraction",
      labelKey: "soul.aligned.love.attractionLabel",
      title: isEs(locale)
        ? `El espacio abierto mantiene viva la química`
        : isNl(locale)
          ? "Ruimte houdt de klik levend"
          : "Open room keeps chemistry curious",
      body: isEs(locale)
        ? `Nada impone un único guion aquí. La curiosidad sin prisa y la cercanía elegida mantienen fresca la atracción con ${them}.`
        : isNl(locale)
          ? `Jullie band dwingt geen vast kanaal af. Vrijwillige nabijheid en nieuwsgierigheid geven samen met ${them} de sterkste aantrekkingskracht.`
          : `Nothing forces one fixed script here. Unhurried curiosity and chosen closeness keep the pull with ${them} fresh.`,
    });
    tryLine = isEs(locale)
      ? `Prueba una salida ligera y sin presión donde nadie tenga que dirigir el plan.`
      : isNl(locale)
        ? `Plan af en toe iets kleins en nieuws zonder vaste verwachting.`
        : `Try one light, low-pressure date together where neither leads the script.`;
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
        ? `${edgeName} (${edgeGates}) invita a cuidar el ritmo`
        : isNl(locale)
          ? `${edgeName} (${edgeGates}) vraagt eerlijke afstemming`
          : `${edgeName} (${edgeGates}) invites gentle pacing`,
      body: isEs(locale)
        ? `Una parte sostiene el canal completo mientras la otra lleva una sola puerta. Nombrar el ritmo temprano mantiene la tensión con ${them} cálida y clara.`
        : isNl(locale)
          ? `Hier draagt een van jullie het hele kanaal en de ander een poort. Het tempo benoemen helpt om wrijving met ${them} zacht te houden.`
          : `One of you carries the whole channel while the other holds one gate. Naming the pace early keeps tension with ${them} warm and clear.`,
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

const CENTER_COPY: Record<string, CenterCopyEntry> = {
  Head: {
    togetherCue: {
      en: "Together you spark big curiosity and questions neither thinks of alone.",
      nl: "Samen wekken jullie grote vragen en nieuwsgierigheid die alleen niet opkomen.",
      es: "En conjunto despiertan grandes preguntas y una curiosidad que no surge por separado.",
    },
    togetherTip: {
      en: "Enjoy wondering aloud, and park late-night loops until morning.",
      nl: "Geniet van hardop denken en parkeer nachtvragen tot de ochtend.",
      es: "Disfruta pensar en voz alta y deja las vueltas mentales nocturnas para la mañana.",
    },
    flowFromThemRole: {
      en: "{name} amplifies your mind",
      nl: "{name} versterkt jouw denken",
      es: "{name} amplifica tu mente",
    },
    flowFromThemCue: {
      en: "{name}'s mental pressure can feel like your urgent question to solve.",
      nl: "De mentale druk van {name} kan voelen als een dringende vraag van jouzelf.",
      es: "La presión mental de {name} puede sentirse como una pregunta urgente que te toca resolver.",
    },
    flowFromThemTip: {
      en: "Ask: is this question mine, or {poss}?",
      nl: "Vraag: is deze vraag van mij, of van {name}?",
      es: "Pregúntate: ¿esta pregunta es mía o de {name}?",
    },
    flowFromYouRole: {
      en: "You spark {poss} thinking",
      nl: "Jij zet {name} aan het denken",
      es: "Despiertas el pensamiento de {name}",
    },
    flowFromYouCue: {
      en: "Your open wondering can feel like pressure for {name} to find an answer.",
      nl: "Jouw losse vragen kunnen voor {name} voelen als druk om het op te lossen.",
      es: "Tus preguntas abiertas pueden sentirse para {name} como presión para encontrar una respuesta.",
    },
    flowFromYouTip: {
      en: "Say plainly when you are just musing out loud.",
      nl: "Zeg even dat je gewoon hardop mijmert en geen oplossing zoekt.",
      es: "Avisa con sencillez cuando solo estás reflexionando en voz alta.",
    },
    sharedCue: {
      en: "Curiosity runs steadily in both of you; save deep debates for calm mornings.",
      nl: "Nieuwsgierigheid stroomt bij allebei; bewaar diepe vragen voor rustige ochtenden.",
      es: "La curiosidad fluye de manera constante en ambas cartas; deja los debates profundos para mañanas tranquilas.",
    },
    sharedTip: {
      en: "Check whether you are both still curious, or just looping on the same question.",
      nl: "Check even of jullie allebei nog nieuwsgierig zijn, of in dezelfde vraag blijven hangen.",
      es: "Revisa si ambas partes siguen con curiosidad o si solo dan vueltas a la misma pregunta.",
    },
    openCue: {
      en: "Outside ideas easily echo here for both of you. Keep evenings quiet when minds feel full.",
      nl: "Prikkels van buiten blijven makkelijk hangen bij allebei. Houd drukke avonden simpel.",
      es: "Las ideas del entorno resuenan con facilidad en ambas cartas. Mantén las noches en calma cuando la mente se sature.",
    },
    openTip: {
      en: "Step back from screens before assuming every thought matters today.",
      nl: "Leg schermen weg voor je denkt dat elke gedachte vandaag belangrijk is.",
      es: "Aléjate de las pantallas antes de asumir que cada pensamiento de hoy es importante.",
    },
  },
  Ajna: {
    togetherCue: {
      en: "Together you lock ideas into clearer frameworks than either forms solo.",
      nl: "Samen zetten jullie losse indrukken om in helderdere ideeën dan alleen.",
      es: "En conjunto ordenan las ideas en estructuras más claras que por separado.",
    },
    togetherTip: {
      en: "Leave room to change your mind once you have quiet time apart.",
      nl: "Houd ruimte om later bij te sturen na even rustige tijd alleen.",
      es: "Deja espacio para cambiar de opinión tras un rato de calma a solas.",
    },
    flowFromThemRole: {
      en: "{name} brings certainty",
      nl: "{name} brengt vaste overtuiging",
      es: "{name} aporta certeza",
    },
    flowFromThemCue: {
      en: "{poss} clear opinions can sound final even when you stay flexible.",
      nl: "De heldere mening van {name} kan definitief klinken terwijl jij flexibel blijft.",
      es: "Las opiniones claras de {name} pueden sonar definitivas aunque tú mantengas flexibilidad.",
    },
    flowFromThemTip: {
      en: "Stay curious: you do not need to lock down one fixed view.",
      nl: "Blijf nieuwsgierig: je hoeft niet meteen een vaste conclusie te kiezen.",
      es: "Conserva la curiosidad: no hace falta fijar una sola conclusión.",
    },
    flowFromYouRole: {
      en: "You anchor the frame",
      nl: "Jij brengt het vaste kader",
      es: "Tú sostienes la estructura",
    },
    flowFromYouCue: {
      en: "Your steady perspective helps organize {poss} ideas when shared gently.",
      nl: "Jouw vaste blik helpt {name} ideeën ordenen als je die luchtig deelt.",
      es: "Tu perspectiva firme ayuda a ordenar las ideas de {name} si la compartes con suavidad.",
    },
    flowFromYouTip: {
      en: "Frame views as options, not final verdicts.",
      nl: "Deel je idee als optie, niet als het enige juiste antwoord.",
      es: "Presenta tus ideas como opciones, no como veredictos finales.",
    },
    sharedCue: {
      en: "You both trust clear thinking and steady patterns; skip needing to win small debates.",
      nl: "Jullie vertrouwen allebei op helder denken en patronen; niemand hoeft een discussie te winnen.",
      es: "Ambas cartas confían en el pensamiento claro y en patrones firmes; evita buscar ganar debates pequeños.",
    },
    sharedTip: {
      en: "Say \"what if we are both partly right?\" whenever a view starts to feel fixed.",
      nl: "Zeg \"wat als we allebei deels gelijk hebben?\" zodra een mening vastloopt.",
      es: "Prueba decir \"¿y si ambas miradas tienen parte de razón?\" cuando una postura se ponga rígida.",
    },
    openCue: {
      en: "You both stay mentally flexible and open to fresh viewpoints.",
      nl: "Jullie blijven allebei flexibel in het hoofd en open voor nieuwe invalshoeken.",
      es: "Ambas mentes conservan flexibilidad y apertura ante nuevos puntos de vista.",
    },
    openTip: {
      en: "Jot down bright ideas simply instead of over-analyzing them.",
      nl: "Noteer goede ideeën simpel in plaats van ze kapot te denken.",
      es: "Anota las buenas ideas de forma simple en lugar de darles demasiadas vueltas.",
    },
  },
  Throat: {
    togetherCue: {
      en: "Together ideas find words faster and conversations flow more easily.",
      nl: "Samen vinden gedachten sneller woorden en lopen gesprekken makkelijker.",
      es: "En conjunto las ideas encuentran palabras más rápido y la conversación fluye con soltura.",
    },
    togetherTip: {
      en: "Pause a beat in lively talks so both views land cleanly.",
      nl: "Pauzeer even in vlotte gesprekken zodat beide kanten echt landen.",
      es: "Haz una pequeña pausa en charlas animadas para que ambas posturas lleguen con claridad.",
    },
    flowFromThemRole: {
      en: "{name} steers the voice",
      nl: "{name} geeft richting aan het gesprek",
      es: "{name} guía la conversación",
    },
    flowFromThemCue: {
      en: "{poss} steady voice can fill the room while your point waits for space.",
      nl: "De vaste stem van {name} pakt makkelijk ruimte terwijl jouw punt wacht.",
      es: "La voz firme de {name} puede llenar el espacio mientras tu punto espera turno.",
    },
    flowFromThemTip: {
      en: "Take a calm breath and claim one clear sentence when you are ready.",
      nl: "Adem even in en deel rustig een heldere zin wanneer jij er klaar voor bent.",
      es: "Respira con calma y toma una frase clara cuando sientas el momento.",
    },
    flowFromYouRole: {
      en: "Your words carry weight",
      nl: "Jouw woorden wegen stevig",
      es: "Tus palabras tienen peso",
    },
    flowFromYouCue: {
      en: "Your casual thoughts can sound settled and final to {name}.",
      nl: "Jouw losse ideeën klinken voor {name} soms al vast en definitief.",
      es: "Tus ideas casuales pueden sonar ya decididas y definitivas para {name}.",
    },
    flowFromYouTip: {
      en: "Flag half-baked drafts out loud and leave quiet space to reply.",
      nl: "Zeg even als je nog hardop denkt en laat ruimte voor reactie.",
      es: "Avisa cuando aún estás pensando en voz alta y deja silencio para responder.",
    },
    sharedCue: {
      en: "Direct speech comes naturally to both of you once timing feels right.",
      nl: "Duidelijk praten voelt natuurlijk voor jullie allebei zodra het moment klopt.",
      es: "Hablar con franqueza nace con naturalidad en ambas partes cuando el momento es adecuado.",
    },
    sharedTip: {
      en: "Take turns finishing a thought so neither talks over the other.",
      nl: "Laat elkaar een gedachte rustig afmaken zodat niemand over de ander heen praat.",
      es: "Tomen turnos para terminar una idea sin interrumpirse.",
    },
    openCue: {
      en: "Voice shifts with the room for both of you. Calm timing or notes help big topics land.",
      nl: "Hoe je praat wisselt per sfeer. Rustig moment of kort bericht helpt bij lastige thema's.",
      es: "La expresión cambia según el ambiente en ambas cartas. Un momento tranquilo o una nota breve ayudan con temas delicados.",
    },
    openTip: {
      en: "Send a brief warm note first before a sensitive talk.",
      nl: "Stuur eventueel eerst een kort berichtje voor een spannend gesprek.",
      es: "Envía un mensaje breve y cálido antes de una conversación sensible.",
    },
  },
  G: {
    togetherCue: {
      en: "Together you give each other a clearer sense of direction, warmth, and belonging.",
      nl: "Samen geven jullie elkaar een helderder gevoel van richting, warmte en thuis.",
      es: "En conjunto se aportan un sentido más claro de dirección, calidez y pertenencia.",
    },
    togetherTip: {
      en: "Check whether a big life plan still feels true after solo quiet time.",
      nl: "Check of een groot plan ook na een rustig weekend alleen nog klopt.",
      es: "Revisa si un gran plan de vida sigue sintiéndose verdadero después de pasar tiempo a solas.",
    },
    flowFromThemRole: {
      en: "{name} brings steady direction",
      nl: "{name} geeft vaste richting",
      es: "{name} aporta dirección constante",
    },
    flowFromThemCue: {
      en: "{poss} clear inner compass feels grounding when you spend time together.",
      nl: "Het heldere kompas van {name} voelt stabiel en veilig als jullie samen zijn.",
      es: "La brújula interior de {name} se siente firme y tranquilizadora al compartir tiempo.",
    },
    flowFromThemTip: {
      en: "Keep small solo anchors for the places and paths that feel like yours.",
      nl: "Bewaar kleine eigen ankers voor plekken en keuzes die helemaal van jou zijn.",
      es: "Conserva pequeños anclajes propios para los lugares y caminos que sientes tuyos.",
    },
    flowFromYouRole: {
      en: "You bring clear direction",
      nl: "Jij geeft heldere richting",
      es: "Tú aportas dirección clara",
    },
    flowFromYouCue: {
      en: "Your steady path feels magnetic; leave {name} room to explore their own rhythm.",
      nl: "Jouw pad voelt helder; geef {name} ruimte voor een eigen tempo en zoektocht.",
      es: "Tu rumbo firme tiene fuerza; dale a {name} espacio para explorar su propio ritmo.",
    },
    flowFromYouTip: {
      en: "Ask what feels like home for {name} before assuming your pace fits.",
      nl: "Vraag wat voor {name} als thuis voelt voor je jouw pad als standaard kiest.",
      es: "Pregunta qué se siente como hogar para {name} antes de asumir que tu ritmo encaja.",
    },
    sharedCue: {
      en: "You both carry a strong inner compass; honoring both paths keeps trust steady.",
      nl: "Jullie hebben allebei een sterk eigen kompas; beide paden eren geeft vertrouwen.",
      es: "Ambas cartas tienen una brújula interior firme; respetar los dos caminos sostiene la confianza.",
    },
    sharedTip: {
      en: "Check in quarterly on where you each want to head next.",
      nl: "Check elk kwartaal even waar jullie ieder naartoe willen bewegen.",
      es: "Conversen cada pocos meses sobre hacia dónde quiere avanzar cada persona.",
    },
    openCue: {
      en: "Spaces shape how you both feel. Notice which rooms bring out your calmest self.",
      nl: "Omgeving kleurt jullie allebei sterk. Let op welke plekken jullie goed doen.",
      es: "Los espacios influyen mucho en cómo se sienten ambas personas. Observa qué lugares sacan tu versión más serena.",
    },
    openTip: {
      en: "Change rooms or take a walk whenever things feel flat or unclear.",
      nl: "Wissel van plek of maak een korte wandeling als iets stroef voelt.",
      es: "Cambia de lugar o da un paseo corto cuando el ambiente se sienta plano o confuso.",
    },
  },
  Heart: {
    togetherCue: {
      en: "Together willpower and follow-through switch on noticeably around shared goals.",
      nl: "Samen gaan wilskracht en daadkracht voelbaar aan rond gezamenlijke doelen.",
      es: "En conjunto se activan la voluntad y la constancia en torno a metas compartidas.",
    },
    togetherTip: {
      en: "Keep promises realistic so shared momentum never feels forced.",
      nl: "Houd beloftes realistisch zodat de vaart nooit geforceerd raakt.",
      es: "Mantén promesas realistas para que el impulso común nunca se sienta forzado.",
    },
    flowFromThemRole: {
      en: "{name} brings steady willpower",
      nl: "{name} brengt vaste wilskracht",
      es: "{name} aporta voluntad firme",
    },
    flowFromThemCue: {
      en: "{poss} drive can pull you into over-promising just to keep up.",
      nl: "De drive van {name} kan je verleiden tot te veel beloven om bij te blijven.",
      es: "El empuje de {name} puede llevarte a prometer de más solo para seguir el ritmo.",
    },
    flowFromThemTip: {
      en: "Say only what you truly want to carry without proving yourself.",
      nl: "Beloof alleen wat je echt wilt dragen, zonder iets te hoeven bewijzen.",
      es: "Acepta solo lo que de verdad quieres sostener, sin necesidad de demostrar nada.",
    },
    flowFromYouRole: {
      en: "You set a strong bar",
      nl: "Jij legt de lat hoog",
      es: "Tú pones el listón alto",
    },
    flowFromYouCue: {
      en: "Your follow-through can feel like silent pressure on {name} to prove effort.",
      nl: "Jouw daadkracht kan voor {name} voelen als stille druk om te presteren.",
      es: "Tu constancia puede sentirse para {name} como una presión silenciosa por demostrar esfuerzo.",
    },
    flowFromYouTip: {
      en: "Keep deals light and celebrate rest just as much as finished tasks.",
      nl: "Houd afspraken luchtig en waardeer rust net zo sterk als resultaat.",
      es: "Mantén los acuerdos ligeros y celebra el descanso tanto como las tareas terminadas.",
    },
    sharedCue: {
      en: "Two strong wills achieve a lot together when pride stays out of agreements.",
      nl: "Twee sterke willen krijgen veel voor elkaar als trots buiten de afspraak blijft.",
      es: "Dos voluntades firmes logran mucho cuando el orgullo queda fuera de los acuerdos.",
    },
    sharedTip: {
      en: "Agree who owns what before starting, and leave ego out of follow-through.",
      nl: "Spreek vooraf af wie wat draagt en houd trots buiten de uitvoering.",
      es: "Acuerden quién sostiene cada tarea antes de empezar y dejen el orgullo fuera.",
    },
    openCue: {
      en: "Neither you nor {name} carries constant willpower pressure here. Keep promises light.",
      nl: "Geen van beiden draagt hier vaste wilskrachtdruk. Houd beloftes licht.",
      es: "Ninguna de las dos cartas carga presión constante de voluntad aquí. Mantén las promesas ligeras.",
    },
    openTip: {
      en: "Nothing to prove to each other. Rest beats over-promising.",
      nl: "Niets te bewijzen aan elkaar. Rust wint het van te veel beloven.",
      es: "No hay nada que demostrarse mutuamente. Descansar vale más que prometer de más.",
    },
  },
  Solar_Plexus: {
    togetherCue: {
      en: "Together emotional depth switches on noticeably; give big feelings room to settle.",
      nl: "Samen gaat emotionele diepte duidelijk aan; geef grote gevoelens tijd om te zakken.",
      es: "En conjunto la profundidad emocional se enciende de forma notable; dale tiempo a las emociones intensas para asentarse.",
    },
    togetherTip: {
      en: "Sleep on big promises once feelings peak so clarity catches up.",
      nl: "Slaap een nachtje over grote beloftes als het gevoel hoog oploopt.",
      es: "Consulta con la almohada las grandes promesas cuando la emoción esté alta para que la claridad llegue.",
    },
    flowFromThemRole: {
      en: "{name} sets the emotional weather",
      nl: "{name} kleurt de sfeer",
      es: "{name} marca el clima emocional",
    },
    flowFromThemCue: {
      en: "{poss} mood wave feels louder inside you than it looks from outside.",
      nl: "De stemming van {name} voelt vanbinnen sterker aan dan je aan de buitenkant ziet.",
      es: "La ola emocional de {name} se siente más fuerte por dentro de lo que parece por fuera.",
    },
    flowFromThemTip: {
      en: "Wait before reading a wave as a verdict on you two.",
      nl: "Wacht even voor je een stemming als oordeel over jullie leest.",
      es: "Espera un momento antes de leer un cambio de ánimo como un veredicto sobre el vínculo.",
    },
    flowFromYouRole: {
      en: "Your wave fills the room",
      nl: "Jouw golf vult de ruimte",
      es: "Tu ola llena el espacio",
    },
    flowFromYouCue: {
      en: "{name} absorbs your emotional shifts even when you stay quiet.",
      nl: "{name} pikt jouw stemmingsgolven op, zelfs als je niets zegt.",
      es: "{name} absorbe tus cambios emocionales incluso cuando guardas silencio.",
    },
    flowFromYouTip: {
      en: "Say lightly when you are still riding a wave so {name} can relax.",
      nl: "Noem even dat je in een golf zit zodat {name} niets op zichzelf betrekt.",
      es: "Comenta con sencillez cuando aún transitas una ola para que {name} descanse con calma.",
    },
    sharedCue: {
      en: "You both ride emotional waves; big calls benefit from patience.",
      nl: "Jullie golven allebei emotioneel; grote keuzes vragen geduld.",
      es: "Ambas partes transitan olas emocionales; las decisiones grandes agradecen paciencia.",
    },
    sharedTip: {
      en: "Check if both waves are calm before locking in big plans.",
      nl: "Check of beide golven rustig zijn voor je grote plannen vastlegt.",
      es: "Verifica que ambas olas estén en calma antes de cerrar planes importantes.",
    },
    openCue: {
      en: "Shared spaces color both of your moods. Check the room before blaming the bond.",
      nl: "Omgeving kleurt jullie stemming allebei. Check de sfeer voor je aan jullie twijfelt.",
      es: "Los espacios compartidos tiñen el ánimo de ambas personas. Revisa el ambiente antes de culpar al vínculo.",
    },
    openTip: {
      en: "Step into quiet air when tension spikes out of nowhere.",
      nl: "Zoek even rustige lucht op als spanning plots lijkt op te lopen.",
      es: "Sal un momento a respirar en calma cuando la tensión suba de repente.",
    },
  },
  Sacral: {
    togetherCue: {
      en: "Together life-force energy switches on, making shared time feel vibrant and charged.",
      nl: "Samen gaat levensenergie voelbaar aan, wat jullie tijd samen levendig maakt.",
      es: "En conjunto se despierta la energía vital y el tiempo compartido se siente vibrante y vivo.",
    },
    togetherTip: {
      en: "Enjoy the burst, then build in real rest before the tank drops.",
      nl: "Geniet van die energie en plan op tijd echte rust in.",
      es: "Disfruta el impulso y luego incluye descanso real antes de agotar las reservas.",
    },
    flowFromThemRole: {
      en: "{name} fuels your pace",
      nl: "{name} geeft tempo mee",
      es: "{name} impulsa tu ritmo",
    },
    flowFromThemCue: {
      en: "You pick up {poss} steady buzz and can easily push past your own battery.",
      nl: "Je pikt de constante energie van {name} op en gaat makkelijk voorbij je eigen grens.",
      es: "Absorbes la energía constante de {name} y es fácil pasar por alto tu propio límite.",
    },
    flowFromThemTip: {
      en: "Ask: do I still have energy, or am I riding {poss}?",
      nl: "Vraag: heb ik nog energie, of lift ik mee met {name}?",
      es: "Pregúntate: ¿sigo teniendo energía propia o sigo el ritmo de {name}?",
    },
    flowFromYouRole: {
      en: "You fuel the tempo",
      nl: "Jij voedt het tempo",
      es: "Tú marcas el ritmo",
    },
    flowFromYouCue: {
      en: "Your steady drive can nudge {name} past their natural rest point.",
      nl: "Jouw vaste motor kan {name} ongemerkt voorbij het eigen rustpunt trekken.",
      es: "Tu motor constante puede empujar a {name} más allá de su punto natural de descanso.",
    },
    flowFromYouTip: {
      en: "Leave easy exits so {name} can pause without guilt.",
      nl: "Maak pauzeren makkelijk zodat {name} zonder schuldgevoel kan rusten.",
      es: "Facilita pausas claras para que {name} descanse sin culpa.",
    },
    sharedCue: {
      en: "Two steady engines share energy well when both answer with an honest yes or no.",
      nl: "Twee vaste motoren passen goed samen als jullie allebei eerlijk ja of nee zeggen.",
      es: "Dos motores constantes se entienden bien cuando cada persona responde con un sí o un no honesto.",
    },
    sharedTip: {
      en: "Share energy on what excites both of you, and stop cleanly when one tires.",
      nl: "Deel energie in wat jullie allebei blij maakt en stop op tijd zodra een van beiden moe wordt.",
      es: "Compartan energía en lo que entusiasma a ambas partes y paren a tiempo cuando una se canse.",
    },
    openCue: {
      en: "Neither carries constant motor energy here. Rest days together matter.",
      nl: "Geen van beiden draagt hier vaste motordruk. Samen rustdagen plannen helpt.",
      es: "Ninguna de las dos cartas sostiene energía motora constante aquí. Planear días de descanso importa mucho.",
    },
    openTip: {
      en: "Stop while the day still feels good instead of running until empty.",
      nl: "Stop op een fijn punt in plaats van door te gaan tot de tank leeg is.",
      es: "Detente cuando el día aún se sienta bien, en lugar de seguir hasta quedar sin energía.",
    },
  },
  Spleen: {
    togetherCue: {
      en: "Together instant intuition sharpens, helping you sense what feels safe quickly.",
      nl: "Samen wordt intuïtie scherper, waardoor jullie snel voelen wat goed en veilig voelt.",
      es: "En conjunto la intuición inmediata se afina y ayuda a percibir rápido qué se siente seguro.",
    },
    togetherTip: {
      en: "Honor quiet instincts together, even before you can explain them.",
      nl: "Respecteer een stil instinct samen, ook als je het nog niet kunt uitleggen.",
      es: "Respeta los instintos silenciosos en común, incluso antes de poder explicarlos.",
    },
    flowFromThemRole: {
      en: "{name} brings steady instinct",
      nl: "{name} geeft rustig instinct",
      es: "{name} aporta instinto sereno",
    },
    flowFromThemCue: {
      en: "{poss} calm gut cues feel reassuring when life feels uncertain.",
      nl: "Het rustige buikgevoel van {name} geeft houvast als iets onzeker voelt.",
      es: "La corazonada tranquila de {name} brinda sostén cuando la vida se siente incierta.",
    },
    flowFromThemTip: {
      en: "Still pause and notice when a subtle signal is only for you.",
      nl: "Blijf wel zelf voelen wanneer een subtiel signaal alleen voor jou geldt.",
      es: "Aun así, haz una pausa para notar cuándo una señal sutil es solo para ti.",
    },
    flowFromYouRole: {
      en: "You spot timing fast",
      nl: "Jij voelt timing snel aan",
      es: "Percibes el momento rápido",
    },
    flowFromYouCue: {
      en: "Your instant alerts are quiet and sharp; share them gently without alarm.",
      nl: "Jouw snelle signalen zijn stil maar scherp; deel ze rustig zonder paniek.",
      es: "Tus alertas inmediatas son discretas y certeras; compártelas con suavidad y sin alarma.",
    },
    flowFromYouTip: {
      en: "Say what you notice simply so {name} does not feel startled.",
      nl: "Benoem rustig wat je opmerkt zodat {name} niet schrikt.",
      es: "Di con sencillez lo que notas para que {name} no se sobresalte.",
    },
    sharedCue: {
      en: "Shared gut instinct helps spot what feels safe early.",
      nl: "Gedeeld instinct ziet snel wat veilig en kloppend voelt.",
      es: "El instinto compartido ayuda a detectar pronto qué se siente seguro.",
    },
    sharedTip: {
      en: "Pause and share quiet hunches out loud before either ignores a warning sign.",
      nl: "Deel een stil voorgevoel hardop voordat een van beiden een signaal negeert.",
      es: "Compartan en voz alta las corazonadas discretas antes de ignorar una señal.",
    },
    openCue: {
      en: "Letting go of old habits takes gentle care for both of you.",
      nl: "Oude gewoontes loslaten vraagt zachte aandacht bij jullie allebei.",
      es: "Soltar viejos hábitos pide cuidado suave en ambas cartas.",
    },
    openTip: {
      en: "Check in monthly on which routines actually still feel nourishing.",
      nl: "Check maandelijks even welke gewoontes nog echt goed voelen.",
      es: "Revisa cada mes qué rutinas siguen nutriendo de verdad.",
    },
  },
  Root: {
    togetherCue: {
      en: "Together momentum switches on to get plans moving and off the list.",
      nl: "Samen komt er vaart los om plannen vlot van de lijst te krijgen.",
      es: "En conjunto se enciende el impulso para poner planes en marcha y avanzar en la lista.",
    },
    togetherTip: {
      en: "Finish one realistic step, then exhale together.",
      nl: "Rond één haalbare stap af en adem daarna samen uit.",
      es: "Completa un paso realista y luego respira con calma.",
    },
    flowFromThemRole: {
      en: "{name} sets the urgency",
      nl: "{name} zet vaart en druk",
      es: "{name} marca la urgencia",
    },
    flowFromThemCue: {
      en: "{poss} adrenaline pulse can feel like your own deadline today.",
      nl: "De haast van {name} kan voelen als jouw eigen deadline voor vandaag.",
      es: "El pulso de adrenalina de {name} puede sentirse como una fecha límite propia hoy.",
    },
    flowFromThemTip: {
      en: "Ask: does this actually need to happen today?",
      nl: "Check even: moet dit echt vandaag al gebeuren?",
      es: "Pregúntate: ¿esto realmente tiene que ocurrir hoy?",
    },
    flowFromYouRole: {
      en: "You set the pace",
      nl: "Jij zet het tempo",
      es: "Tú marcas la prisa",
    },
    flowFromYouCue: {
      en: "Your drive to get things moving can nudge {name} to hurry before they want to.",
      nl: "Jouw drang om door te pakken kan {name} opjagen voordat {name} daar klaar voor is.",
      es: "Tu impulso por avanzar puede apurar a {name} antes de que quiera moverse.",
    },
    flowFromYouTip: {
      en: "Check in: does this actually need to happen today?",
      nl: "Check even: moet dit echt vandaag al gebeuren?",
      es: "Comprueba antes: ¿esto realmente tiene que ocurrir hoy?",
    },
    sharedCue: {
      en: "You both handle pressure well; unplug together so drive stays healthy.",
      nl: "Jullie kunnen allebei tegen druk; schakel samen af voor gezonde rust.",
      es: "Ambas partes manejan bien la presión; desconectar en común mantiene sano el impulso.",
    },
    sharedTip: {
      en: "Notice when shared adrenaline is helpful momentum versus unnecessary rush.",
      nl: "Merk op wanneer gedeelde haast helpt en wanneer het onnodige druk wordt.",
      es: "Observa cuándo la presión compartida impulsa y cuándo se vuelve prisa innecesaria.",
    },
    openCue: {
      en: "Outside stress sneaks in easily for both of you. Protect slow mornings.",
      nl: "Druk van buiten sluipt snel binnen bij allebei. Bescherm rustige ochtenden.",
      es: "El estrés externo se filtra con facilidad en ambas cartas. Protege las mañanas tranquilas.",
    },
    openTip: {
      en: "Keep to-do lists short and leave buffer between errands.",
      nl: "Houd lijstjes kort en laat ruimte tussen afspraken.",
      es: "Mantén las listas cortas y deja margen entre un pendiente y otro.",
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
      en: `${displayName} switches on when you spend time together.`,
      nl: `${displayName} gaat aan zodra jullie samen tijd doorbrengen.`,
      es: `${displayName} se activa al compartir tiempo en común.`,
    },
    togetherTip: {
      en: "Notice what shifts back once you take solo space.",
      nl: "Let op wat er verandert zodra je weer tijd alleen neemt.",
      es: "Observa qué cambia cuando retomas tu espacio a solas.",
    },
    flowFromThemRole: {
      en: "{name} amplifies this center",
      nl: "{name} versterkt dit centrum",
      es: "{name} amplifica este centro",
    },
    flowFromThemCue: {
      en: "You may amplify {poss} energy in this area.",
      nl: "Je versterkt hier makkelijk de energie van {name}.",
      es: "Aquí es fácil amplificar la energía de {name}.",
    },
    flowFromThemTip: {
      en: "Ask: is this feeling mine, or {poss}?",
      nl: "Vraag: is dit van mij, of van {name}?",
      es: "Pregúntate: ¿esto es mío o de {name}?",
    },
    flowFromYouRole: {
      en: "You amplify this center",
      nl: "Jij versterkt dit centrum",
      es: "Tú amplificas este centro",
    },
    flowFromYouCue: {
      en: "{name} may pick up your steady energy here.",
      nl: "{name} pikt hier makkelijk jouw vaste energie op.",
      es: "{name} puede captar tu energía constante en esta área.",
    },
    flowFromYouTip: {
      en: "Name clearly when this energy is yours.",
      nl: "Benoem rustig wanneer dit gevoel alleen van jou is.",
      es: "Nombra con calma cuando esta energía es solo tuya.",
    },
    sharedCue: {
      en: "You both hold steady energy here on your own.",
      nl: "Jullie dragen hier allebei van nature constante energie.",
      es: "Ambas cartas sostienen energía constante aquí por cuenta propia.",
    },
    sharedTip: {
      en: "Appreciate the shared steadiness, and stay curious about small shifts.",
      nl: "Waardeer de gedeelde rust en blijf nieuwsgierig naar kleine verschuivingen.",
      es: "Valoren la constancia compartida y mantengan curiosidad ante los pequeños cambios.",
    },
    openCue: {
      en: "Neither of you carries constant pressure here.",
      nl: "Geen van beiden draagt hier constante druk.",
      es: "Ninguna de las dos cartas carga presión constante en este centro.",
    },
    openTip: {
      en: "Keep this area light and unhurried.",
      nl: "Houd dit gebied licht en zonder haast.",
      es: "Mantén esta área ligera y sin prisa.",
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
