/**
 * Pure helpers for the aligned Soul bottom tabs (Love chemistry, Playbook summary,
 * and people-centered Centers grouping). Zero React/DOM imports so Node 22 can
 * unit-test this module directly with stripTypeScriptTypes.
 * Zero em/en dashes; informal Dutch (je/jij/jullie) only.
 */
import type { CopyPart } from "@/lib/api";
import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";
import { displayCenter } from "@/lib/hdCore";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { bothOpenDefinedTogether, type ConditioningRow } from "@/lib/soulCenterCounts";
import {
  readChannelEntries,
  soulChannelElementId,
  type ChannelRolesInput,
  type SoulChannelEntry,
  type SoulChannelJump,
} from "@/lib/soulMechanicsUpgrade";

type LocaleStr = "en" | "nl" | string;
type LPair = { en: string; nl: string };

function isNl(locale: LocaleStr): boolean {
  return (locale || "").trim().toLowerCase().startsWith("nl");
}

function pick(locale: LocaleStr, pair: LPair): string {
  return isNl(locale) ? pair.nl : pair.en;
}

function cleanName(raw: string | null | undefined): string {
  return (raw || "").trim();
}

function resolveChannelName(locale: LocaleStr, channelId: string, fallback: string): string {
  if (channelId) {
    if (isNl(locale) && NL_SOUL_CHANNEL_NAMES[channelId]) return NL_SOUL_CHANNEL_NAMES[channelId];
    if (!isNl(locale) && CHANNEL_NAMES[channelId]) return CHANNEL_NAMES[channelId];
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
  const key = normCenterKey(center);
  if (isNl(locale)) {
    const nlMap: Record<string, string> = {
      Head: "Hoofd",
      Ajna: "Ajna",
      Throat: "Keel",
      G: "G / Identity",
      Heart: "Ego / Hart",
      Solar_Plexus: "Solar Plexus",
      Sacral: "Sacraal",
      Spleen: "Milt",
      Root: "Wortel",
    };
    return nlMap[key] || displayCenter(center);
  }
  return displayCenter(center);
}

function possessive(name: string, locale: LocaleStr): string {
  if (!name) return isNl(locale) ? "hun" : "their";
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
    return {
      title: isNl(locale) ? `Gevoeligheid (${g}) leest subtiele signalen` : `Sensitivity (${g}) reads subtle needs`,
      body: isNl(locale)
        ? `Nabijheid zit bij jullie in aanraking, loyaliteit en op tijd voelen wat de ander nodig heeft. Kleine gebaren tellen hier zwaarder dan grote woorden.`
        : `Closeness lives in touch, loyalty, and noticing what each other needs early. Small honest check-ins with ${them} land deeper than grand gestures.`,
      tryLine: isNl(locale)
        ? `Check een keer per week wat nu veilig en fijn voelt in aanraking en tijd samen.`
        : `Check in once a week on what feels nourishing right now in touch and time together.`,
    };
  }
  if (id === "37-40") {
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
    return {
      title: isNl(locale) ? `Erkenning (${g}) voedt verlangen en verbeelding` : `Recognition (${g}) sparks shared desire`,
      body: isNl(locale)
        ? `Samen schieten dromen en verlangen voor nieuwe ervaringen makkelijk omhoog. Houd plannen speels, zodat een wissel in verwachting luchtig blijft.`
        : `Together imagination and hunger for new experiences rise quickly. Keeping plans light lets you enjoy the spark with ${them} without heavy expectations.`,
      tryLine: isNl(locale)
        ? `Kies een klein nieuw plan om samen te proeven zonder meteen alles vast te leggen.`
        : `Pick one playful experience to try together before turning a daydream into a fixed plan.`,
    };
  }
  if (id === "29-46") {
    return {
      title: isNl(locale) ? `Ontdekking (${g}) leeft in samen beleven` : `Discovery (${g}) grows through shared life`,
      body: isNl(locale)
        ? `De chemie wordt het diepst wanneer jullie samen iets nieuws instappen en in het moment blijven. Hoe jullie een ervaring beleven telt meer dan het perfecte resultaat.`
        : `Chemistry deepens when you and ${them} step into fresh experiences with your whole attention. Being present beats forcing a neat outcome.`,
      tryLine: isNl(locale)
        ? `Zeg alleen vol ja tegen gedeelde avonturen die voor allebei echt goed voelen.`
        : `Commit fully only to the adventures that feel like an honest yes for both of you.`,
    };
  }
  if (id === "10-20") {
    return {
      title: isNl(locale) ? `Ontwaken (${g}) brengt rauwe eerlijkheid` : `Awakening (${g}) invites candid presence`,
      body: isNl(locale)
        ? `Bij ${them} kom je makkelijker echt tevoorschijn in het hier en nu. Een korte ademhaling voor een scherp punt houdt die openheid liefdevol.`
        : `Around ${them} it feels easier to show up fully as yourself in the moment. One breath before blunt honesty keeps that openness tender.`,
      tryLine: isNl(locale)
        ? `Deel hoe het nu voor je voelt in een rustige zin in plaats van te overdenken.`
        : `Share what feels true right now in one plain sentence before overthinking it.`,
    };
  }
  if (id === "5-15") {
    return {
      title: isNl(locale) ? `Ritme (${g}) mengt houvast met souplesse` : `Rhythm (${g}) blends ritual and flow`,
      body: isNl(locale)
        ? `Samen vinden jullie een levend dagritme dat zowel rust als afwisseling geeft. Een vast anker voorkomt dat een volle agenda persoonlijk voelt.`
        : `Together you create a shared tempo that feels grounded yet alive with ${them}. One flexible anchor keeps schedule shifts from feeling personal.`,
      tryLine: isNl(locale)
        ? `Bescherm een vast wekelijks moment waarop jullie allebei echt mogen vertragen.`
        : `Protect one simple weekly ritual where you both slow down together.`,
    };
  }
  if (entry.role === "electromagnetic") {
    return {
      title: isNl(locale) ? `${chName} (${g}) sluit de vonk samen` : `${chName} (${g}) completes your spark`,
      body: isNl(locale)
        ? `Jij en ${them} brengen elk een helft mee van ${chName}. Dat geeft een directe aantrekkingskracht die pas echt ontspant als jullie elkaars tempo gunnen.`
        : `You and ${them} each hold one side of ${chName}. That split creates unmistakable pull that feels warmest when neither rushes the other.`,
      tryLine: isNl(locale)
        ? `Merk eens op hoe ${chName} voelt zodra jullie samen een rustige pauze nemen.`
        : `Notice how ${chName} shifts when you and ${them} share five unhurried minutes.`,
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
    return {
      title: isNl(locale)
        ? `${aStr} + ${bStr}: eerst een veilige basis`
        : `${aStr} + ${bStr}: clarity builds safety`,
      body: isNl(locale)
        ? `Lijn 1 ontspant zodra de basis helder is. Vragen stellen en samen feiten checken voorkomt ruis bij grotere stappen met ${them}.`
        : `Line 1 relaxes when the ground feels solid and honest. Taking time to answer questions deepens trust with ${them}.`,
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
    return {
      center: sacral.center,
      title: isNl(locale) ? "Apart afbouwen beschermt jullie nabijheid" : "Unwinding separately protects your closeness",
      body: isNl(locale)
        ? `Jij pikt ${possessive(them, locale)} constante Sacraal-energie op. Een rustige overgang voor het slapen laat jullie allebei ontspannen zonder prikkelbaarheid.`
        : `Your open Sacral absorbs ${possessive(them, locale)} steady energy all day. Quiet evening wind-down keeps affection warm instead of overtired.`,
      tryLine: isNl(locale)
        ? `Bouw 30 minuten rustig voor je eigen ritme af voordat je grote avonden plant.`
        : `Take 30 quiet solo minutes before bed so rest lands cleanly after time together.`,
    };
  }
  if (sacral?.direction === "self_to_friend") {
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
    return {
      center: gRow.center,
      title: isNl(locale) ? "Plekken kleuren hoe jullie samenzijn" : "Shared spaces shape your bond",
      body: isNl(locale)
        ? `Samen gaat G / Identity aan en geven jullie elkaar een thuisgevoel. Kies plekken waar jullie allebei zichtbaar ontspannen.`
        : `Together G / Identity switches on, bringing a clearer sense of belonging. Choose calm places where both you and ${them} exhale easily.`,
      tryLine: isNl(locale)
        ? `Plan een keer per maand bewust een fijne plek die jullie nog nooit samen bezochten.`
        : `Revisit or explore one calm place together each month where you both feel at ease.`,
    };
  }
  return {
    title: isNl(locale) ? "Kleine pauzes houden warmte fris" : "Small resets keep closeness fresh",
    body: isNl(locale)
      ? `Geen enkele relatie loopt continu op topsnelheid. Bewuste rustmomenten naast samenzijn houden de klik met ${them} natuurlijk.`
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
  const them = name || (isNl(locale) ? "de ander" : "them");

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
      title: isNl(locale)
        ? `${cLabel} gaat samen voelbaar aan`
        : `${cLabel} lights up when you meet`,
      body: isNl(locale)
        ? `Wat in beide losse charts open blijft, wordt samen met ${them} een gedeelde focus. Geef die energie ruimte zonder er vaste druk van te maken.`
        : `What stays open in both solo charts switches on with ${them}. Enjoy the shared spark while still honoring solo calm.`,
      jumpCenter: switchedOnRow.center,
    });
    tryLine = isNl(locale)
      ? `Check na tijd samen even rustig wat weer helemaal van jouzelf voelt.`
      : `After time together, take a quiet breath and notice what feels uniquely yours.`;
  } else {
    insights.push({
      id: "attraction",
      labelKey: "soul.aligned.love.attractionLabel",
      title: isNl(locale) ? "Ruimte houdt de klik levend" : "Open room keeps chemistry curious",
      body: isNl(locale)
        ? `Jullie band dwingt geen vast kanaal af. Vrijwillige nabijheid en nieuwsgierigheid geven samen met ${them} de sterkste aantrekkingskracht.`
        : `Nothing forces one fixed script here. Unhurried curiosity and chosen closeness keep the pull with ${them} fresh.`,
      tryLine: isNl(locale)
        ? `Plan af en toe iets kleins en nieuws zonder vaste verwachting.`
        : `Try one light, low-pressure date together where neither leads the script.`,
    });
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
      title: isNl(locale)
        ? `${edgeName} (${edgeGates}) vraagt eerlijke afstemming`
        : `${edgeName} (${edgeGates}) invites gentle pacing`,
      body: isNl(locale)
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
  openCue: LPair;
  openTip: LPair;
};

const CENTER_COPY: Record<string, CenterCopyEntry> = {
  Head: {
    togetherCue: {
      en: "Together you spark big curiosity and questions neither thinks of alone.",
      nl: "Samen wekken jullie grote vragen en nieuwsgierigheid die alleen niet opkomen.",
    },
    togetherTip: {
      en: "Enjoy wondering aloud, and park late-night loops until morning.",
      nl: "Geniet van hardop denken en parkeer nachtvragen tot de ochtend.",
    },
    flowFromThemRole: {
      en: "{name} amplifies your mind",
      nl: "{name} versterkt jouw denken",
    },
    flowFromThemCue: {
      en: "{name}'s mental pressure can feel like your urgent question to solve.",
      nl: "De mentale druk van {name} kan voelen als een dringende vraag van jouzelf.",
    },
    flowFromThemTip: {
      en: "Ask: is this question mine, or {poss}?",
      nl: "Vraag: is deze vraag van mij, of van {name}?",
    },
    flowFromYouRole: {
      en: "You spark {poss} thinking",
      nl: "Jij zet {name} aan het denken",
    },
    flowFromYouCue: {
      en: "Your open wondering can feel like pressure for {name} to find an answer.",
      nl: "Jouw losse vragen kunnen voor {name} voelen als druk om het op te lossen.",
    },
    flowFromYouTip: {
      en: "Say plainly when you are just musing out loud.",
      nl: "Zeg even dat je gewoon hardop mijmert en geen oplossing zoekt.",
    },
    sharedCue: {
      en: "Curiosity runs steadily in both of you; save deep debates for calm mornings.",
      nl: "Nieuwsgierigheid stroomt bij allebei; bewaar diepe vragen voor rustige ochtenden.",
    },
    openCue: {
      en: "Outside ideas easily echo here for both of you. Keep evenings quiet when minds feel full.",
      nl: "Prikkels van buiten blijven makkelijk hangen bij allebei. Houd drukke avonden simpel.",
    },
    openTip: {
      en: "Step back from screens before assuming every thought matters today.",
      nl: "Leg schermen weg voor je denkt dat elke gedachte vandaag belangrijk is.",
    },
  },
  Ajna: {
    togetherCue: {
      en: "Together you lock ideas into clearer frameworks than either forms solo.",
      nl: "Samen zetten jullie losse indrukken om in helderdere ideeën dan alleen.",
    },
    togetherTip: {
      en: "Leave room to change your mind once you have quiet time apart.",
      nl: "Houd ruimte om later bij te sturen na even rustige tijd alleen.",
    },
    flowFromThemRole: {
      en: "{name} brings certainty",
      nl: "{name} brengt vaste overtuiging",
    },
    flowFromThemCue: {
      en: "{poss} clear opinions can sound final even when you stay flexible.",
      nl: "De heldere mening van {name} kan definitief klinken terwijl jij flexibel blijft.",
    },
    flowFromThemTip: {
      en: "Stay curious: you do not need to lock down one fixed view.",
      nl: "Blijf nieuwsgierig: je hoeft niet meteen een vaste conclusie te kiezen.",
    },
    flowFromYouRole: {
      en: "You anchor the frame",
      nl: "Jij brengt het vaste kader",
    },
    flowFromYouCue: {
      en: "Your steady perspective helps organize {poss} ideas when shared gently.",
      nl: "Jouw vaste blik helpt {name} ideeën ordenen als je die luchtig deelt.",
    },
    flowFromYouTip: {
      en: "Frame views as options, not final verdicts.",
      nl: "Deel je idee als optie, niet als het enige juiste antwoord.",
    },
    sharedCue: {
      en: "You both trust clear thinking and steady patterns; skip needing to win small debates.",
      nl: "Jullie vertrouwen allebei op helder denken en patronen; niemand hoeft een discussie te winnen.",
    },
    openCue: {
      en: "You both stay mentally flexible and open to fresh viewpoints.",
      nl: "Jullie blijven allebei lenig in het hoofd en open voor nieuwe invalshoeken.",
    },
    openTip: {
      en: "Jot down bright ideas simply instead of over-analyzing them.",
      nl: "Noteer goede ideeën simpel in plaats van ze kapot te denken.",
    },
  },
  Throat: {
    togetherCue: {
      en: "Together ideas find words faster and conversations flow more easily.",
      nl: "Samen vinden gedachten sneller woorden en lopen gesprekken makkelijker.",
    },
    togetherTip: {
      en: "Pause a beat in lively talks so both views land cleanly.",
      nl: "Pauzeer even in vlotte gesprekken zodat beide kanten echt landen.",
    },
    flowFromThemRole: {
      en: "{name} steers the voice",
      nl: "{name} geeft richting aan het gesprek",
    },
    flowFromThemCue: {
      en: "{poss} steady voice can fill the room while your point waits for space.",
      nl: "De vaste stem van {name} pakt makkelijk ruimte terwijl jouw punt wacht.",
    },
    flowFromThemTip: {
      en: "Take a calm breath and claim one clear sentence when you are ready.",
      nl: "Adem even in en deel rustig een heldere zin wanneer jij er klaar voor bent.",
    },
    flowFromYouRole: {
      en: "Your words carry weight",
      nl: "Jouw woorden wegen stevig",
    },
    flowFromYouCue: {
      en: "Your casual thoughts can sound settled and final to {name}.",
      nl: "Jouw losse ideeën klinken voor {name} soms al vast en definitief.",
    },
    flowFromYouTip: {
      en: "Flag half-baked drafts out loud and leave quiet space to reply.",
      nl: "Zeg even als je nog hardop denkt en laat ruimte voor reactie.",
    },
    sharedCue: {
      en: "Direct speech comes naturally to both of you once timing feels right.",
      nl: "Duidelijk praten voelt natuurlijk voor jullie allebei zodra het moment klopt.",
    },
    openCue: {
      en: "Voice shifts with the room for both of you. Calm timing or notes help big topics land.",
      nl: "Hoe je praat wisselt per sfeer. Rustig moment of kort bericht helpt bij lastige thema's.",
    },
    openTip: {
      en: "Send a brief warm note first before a sensitive talk.",
      nl: "Stuur eventueel eerst een kort berichtje voor een spannend gesprek.",
    },
  },
  G: {
    togetherCue: {
      en: "Together you give each other a clearer sense of direction, warmth, and belonging.",
      nl: "Samen geven jullie elkaar een helderder gevoel van richting, warmte en thuis.",
    },
    togetherTip: {
      en: "Check whether a big life plan still feels true after solo quiet time.",
      nl: "Check of een groot plan ook na een rustig weekend alleen nog klopt.",
    },
    flowFromThemRole: {
      en: "{name} brings steady direction",
      nl: "{name} geeft vaste richting",
    },
    flowFromThemCue: {
      en: "{poss} clear inner compass feels grounding when you spend time together.",
      nl: "Het heldere kompas van {name} voelt stabiel en veilig als jullie samen zijn.",
    },
    flowFromThemTip: {
      en: "Keep small solo anchors for the places and paths that feel like yours.",
      nl: "Bewaar kleine eigen ankers voor plekken en keuzes die helemaal van jou zijn.",
    },
    flowFromYouRole: {
      en: "You bring clear direction",
      nl: "Jij geeft heldere richting",
    },
    flowFromYouCue: {
      en: "Your steady path feels magnetic; leave {name} room to explore their own rhythm.",
      nl: "Jouw pad voelt helder; geef {name} ruimte voor een eigen tempo en zoektocht.",
    },
    flowFromYouTip: {
      en: "Ask what feels like home for {name} before assuming your pace fits.",
      nl: "Vraag wat voor {name} als thuis voelt voor je jouw pad als standaard kiest.",
    },
    sharedCue: {
      en: "You both carry a strong inner compass; honoring both paths keeps trust steady.",
      nl: "Jullie hebben allebei een sterk eigen kompas; beide paden eren geeft vertrouwen.",
    },
    openCue: {
      en: "Spaces shape how you both feel. Notice which rooms bring out your calmest self.",
      nl: "Omgeving kleurt jullie allebei sterk. Let op welke plekken jullie goed doen.",
    },
    openTip: {
      en: "Change rooms or take a walk whenever things feel flat or unclear.",
      nl: "Wissel van plek of maak een korte wandeling als iets stroef voelt.",
    },
  },
  Heart: {
    togetherCue: {
      en: "Together willpower and follow-through switch on noticeably around shared goals.",
      nl: "Samen gaat wilskracht en daadkracht voelbaar aan rond gezamenlijke doelen.",
    },
    togetherTip: {
      en: "Keep promises realistic so shared momentum never feels forced.",
      nl: "Houd beloftes realistisch zodat de vaart nooit geforceerd raakt.",
    },
    flowFromThemRole: {
      en: "{name} brings steady willpower",
      nl: "{name} brengt vaste wilskracht",
    },
    flowFromThemCue: {
      en: "{poss} drive can pull you into over-promising just to keep up.",
      nl: "De drive van {name} kan je verleiden tot te veel beloven om bij te blijven.",
    },
    flowFromThemTip: {
      en: "Say only what you truly want to carry without proving yourself.",
      nl: "Beloof alleen wat je echt wilt dragen, zonder iets te hoeven bewijzen.",
    },
    flowFromYouRole: {
      en: "You set a strong bar",
      nl: "Jij legt de lat hoog",
    },
    flowFromYouCue: {
      en: "Your follow-through can feel like silent pressure on {name} to prove effort.",
      nl: "Jouw daadkracht kan voor {name} voelen als stille druk om te presteren.",
    },
    flowFromYouTip: {
      en: "Keep deals light and celebrate rest just as much as finished tasks.",
      nl: "Houd afspraken luchtig en waardeer rust net zo sterk als resultaat.",
    },
    sharedCue: {
      en: "Two strong wills achieve a lot together when pride stays out of agreements.",
      nl: "Twee sterke willen krijgen veel voor elkaar als trots buiten de afspraak blijft.",
    },
    openCue: {
      en: "Neither you nor {name} carries constant willpower pressure here. Keep promises light.",
      nl: "Geen van beiden draagt hier vaste wilskrachtdruk. Houd beloftes licht.",
    },
    openTip: {
      en: "Nothing to prove to each other. Rest beats over-promising.",
      nl: "Niets te bewijzen aan elkaar. Rust wint het van te veel beloven.",
    },
  },
  Solar_Plexus: {
    togetherCue: {
      en: "Together emotional depth switches on noticeably; give big feelings room to settle.",
      nl: "Samen gaat emotionele diepte duidelijk aan; geef grote gevoelens tijd om te zakken.",
    },
    togetherTip: {
      en: "Sleep on big promises once feelings peak so clarity catches up.",
      nl: "Slaap een nachtje over grote beloftes als het gevoel hoog oploopt.",
    },
    flowFromThemRole: {
      en: "{name} sets the emotional weather",
      nl: "{name} kleurt de sfeer",
    },
    flowFromThemCue: {
      en: "{poss} mood wave feels louder inside you than it looks from outside.",
      nl: "De stemming van {name} voelt vanbinnen luider dan vanbuiten te zien is.",
    },
    flowFromThemTip: {
      en: "Wait before reading a wave as a verdict on you two.",
      nl: "Wacht even voor je een stemming als oordeel over jullie leest.",
    },
    flowFromYouRole: {
      en: "Your wave fills the room",
      nl: "Jouw golf vult de ruimte",
    },
    flowFromYouCue: {
      en: "{name} absorbs your emotional shifts even when you stay quiet.",
      nl: "{name} pikt jouw stemmingsgolven op, zelfs als je niets zegt.",
    },
    flowFromYouTip: {
      en: "Say lightly when you are still riding a wave so {name} can relax.",
      nl: "Noem even dat je in een golf zit zodat {name} niets op zichzelf betrekt.",
    },
    sharedCue: {
      en: "You both ride emotional waves; big calls benefit from patience.",
      nl: "Jullie golven allebei emotioneel; grote keuzes vragen geduld.",
    },
    openCue: {
      en: "Shared spaces color both of your moods. Check the room before blaming the bond.",
      nl: "Omgeving kleurt jullie stemming allebei. Check de sfeer voor je aan jullie twijfelt.",
    },
    openTip: {
      en: "Step into quiet air when tension spikes out of nowhere.",
      nl: "Zoek even rustige lucht op als spanning plots lijkt op te lopen.",
    },
  },
  Sacral: {
    togetherCue: {
      en: "Together life-force energy switches on, making shared time feel vibrant and charged.",
      nl: "Samen gaat levensenergie voelbaar aan, wat jullie tijd samen levendig maakt.",
    },
    togetherTip: {
      en: "Enjoy the burst, then build in real rest before the tank drops.",
      nl: "Geniet van die energie en plan op tijd echte rust in.",
    },
    flowFromThemRole: {
      en: "{name} fuels your pace",
      nl: "{name} geeft tempo mee",
    },
    flowFromThemCue: {
      en: "You pick up {poss} steady buzz and can easily push past your own battery.",
      nl: "Je pikt {poss} constante energie op en gaat makkelijk voorbij je eigen grens.",
    },
    flowFromThemTip: {
      en: "Ask: do I still have energy, or am I riding {poss}?",
      nl: "Vraag: heb ik nog energie, of lift ik mee met {name}?",
    },
    flowFromYouRole: {
      en: "You fuel the tempo",
      nl: "Jij voedt het tempo",
    },
    flowFromYouCue: {
      en: "Your steady drive can nudge {name} past their natural rest point.",
      nl: "Jouw vaste motor kan {name} ongemerkt voorbij het eigen rustpunt trekken.",
    },
    flowFromYouTip: {
      en: "Leave easy exits so {name} can pause without guilt.",
      nl: "Maak pauzeren makkelijk zodat {name} zonder schuldgevoel kan rusten.",
    },
    sharedCue: {
      en: "Two steady engines share energy well when both answer with an honest yes or no.",
      nl: "Twee vaste motoren matchen sterk als jullie allebei eerlijk ja of nee zeggen.",
    },
    openCue: {
      en: "Neither carries constant motor energy here. Rest days together matter.",
      nl: "Geen van beiden draagt hier vaste motordruk. Samen rustdagen plannen helpt.",
    },
    openTip: {
      en: "Stop while the day still feels good instead of running until empty.",
      nl: "Stop op een fijn punt in plaats van door te gaan tot de tank leeg is.",
    },
  },
  Spleen: {
    togetherCue: {
      en: "Together instant intuition sharpens, helping you sense what feels safe quickly.",
      nl: "Samen wordt intuïtie scherper, waardoor jullie snel voelen wat veilig klopt.",
    },
    togetherTip: {
      en: "Honor quiet instincts together, even before you can explain them.",
      nl: "Respecteer een stil instinct samen, ook als je het nog niet kunt uitleggen.",
    },
    flowFromThemRole: {
      en: "{name} brings steady instinct",
      nl: "{name} geeft rustig instinct",
    },
    flowFromThemCue: {
      en: "{poss} calm gut cues feel reassuring when life feels uncertain.",
      nl: "Het rustige buikgevoel van {name} geeft houvast als iets onzeker voelt.",
    },
    flowFromThemTip: {
      en: "Still pause and notice when a subtle signal is only for you.",
      nl: "Blijf wel zelf voelen wanneer een subtiel signaal alleen voor jou geldt.",
    },
    flowFromYouRole: {
      en: "You spot timing fast",
      nl: "Jij voelt timing snel aan",
    },
    flowFromYouCue: {
      en: "Your instant alerts are quiet and sharp; share them gently without alarm.",
      nl: "Jouw snelle signalen zijn stil maar scherp; deel ze rustig zonder paniek.",
    },
    flowFromYouTip: {
      en: "Say what you notice simply so {name} does not feel startled.",
      nl: "Benoem rustig wat je opmerkt zodat {name} niet schrikt.",
    },
    sharedCue: {
      en: "Shared gut instinct helps spot what feels safe early.",
      nl: "Gedeeld instinct ziet snel wat veilig en kloppend voelt.",
    },
    openCue: {
      en: "Letting go of old habits takes gentle care for both of you.",
      nl: "Oude gewoontes loslaten vraagt zachte aandacht bij jullie allebei.",
    },
    openTip: {
      en: "Check in monthly on which routines actually still feel nourishing.",
      nl: "Check maandelijks even welke gewoontes nog echt goed voelen.",
    },
  },
  Root: {
    togetherCue: {
      en: "Together momentum switches on to get plans moving and off the list.",
      nl: "Samen gaat drive aan om plannen vlot van de lijst te krijgen.",
    },
    togetherTip: {
      en: "Finish one realistic step, then exhale together.",
      nl: "Rond een haalbare stap af en adem daarna samen uit.",
    },
    flowFromThemRole: {
      en: "{name} sets the urgency",
      nl: "{name} zet vaart en druk",
    },
    flowFromThemCue: {
      en: "{poss} adrenaline pulse can feel like your own deadline today.",
      nl: "De haast van {name} kan voelen als jouw eigen deadline voor vandaag.",
    },
    flowFromThemTip: {
      en: "Ask: does this actually need to happen today?",
      nl: "Check even: moet dit echt vandaag al gebeuren?",
    },
    flowFromYouRole: {
      en: "You set the pace",
      nl: "Jij zet het tempo",
    },
    flowFromYouCue: {
      en: "Your drive to get things moving can nudge {name} to hurry before they want to.",
      nl: "Jouw drang om door te pakken kan {name} opjagen voordat {name} daar klaar voor is.",
    },
    flowFromYouTip: {
      en: "Check in: does this actually need to happen today?",
      nl: "Check even: moet dit echt vandaag al gebeuren?",
    },
    sharedCue: {
      en: "You both handle pressure well; unplug together so drive stays healthy.",
      nl: "Jullie kunnen allebei tegen druk; schakel samen af voor gezonde rust.",
    },
    openCue: {
      en: "Outside stress sneaks in easily for both of you. Protect slow mornings.",
      nl: "Druk van buiten sluipt snel binnen bij allebei. Bescherm rustige ochtenden.",
    },
    openTip: {
      en: "Keep to-do lists short and leave buffer between errands.",
      nl: "Houd lijstjes kort en laat ruimte tussen afspraken.",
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
    },
    togetherTip: {
      en: "Notice what shifts back once you take solo space.",
      nl: "Let op wat er verandert zodra je weer tijd alleen neemt.",
    },
    flowFromThemRole: { en: "{name} amplifies this center", nl: "{name} versterkt dit centrum" },
    flowFromThemCue: {
      en: "You may amplify {poss} energy in this area.",
      nl: "Je versterkt hier makkelijk de energie van {name}.",
    },
    flowFromThemTip: {
      en: "Ask: is this feeling mine, or {poss}?",
      nl: "Vraag: is dit van mij, of van {name}?",
    },
    flowFromYouRole: { en: "You amplify this center", nl: "Jij versterkt dit centrum" },
    flowFromYouCue: {
      en: "{name} may pick up your steady energy here.",
      nl: "{name} pikt hier makkelijk jouw vaste energie op.",
    },
    flowFromYouTip: {
      en: "Name clearly when this energy is yours.",
      nl: "Benoem rustig wanneer dit gevoel alleen van jou is.",
    },
    sharedCue: {
      en: "You both hold steady energy here on your own.",
      nl: "Jullie dragen hier allebei van nature constante energie.",
    },
    openCue: {
      en: "Neither of you carries constant pressure here.",
      nl: "Geen van beiden draagt hier constante druk.",
    },
    openTip: {
      en: "Keep this area light and unhurried.",
      nl: "Houd dit gebied licht en zonder haast.",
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
  const you = isNl(locale) ? "Jij" : "You";
  const them = cleanName(input.friendName) || (isNl(locale) ? "de ander" : "them");

  const together: SoulCenterViewRow[] = [];
  const flows: SoulCenterViewRow[] = [];
  const shared: SoulCenterViewRow[] = [];
  const open: SoulCenterViewRow[] = [];

  for (const row of strip) {
    const key = normCenterKey(row.center);
    const dName = displayCenterLocalized(row.center, locale);
    const copy = CENTER_COPY[key] ?? defaultCenterCopy(dName);
    const youState = `${you}: ${row.self === "defined" ? (isNl(locale) ? "stabiel" : "defined") : "open"}`;
    const friendState = `${them}: ${row.friend === "defined" ? (isNl(locale) ? "stabiel" : "defined") : "open"}`;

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
        tip: "",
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
    const conj = isNl(locale) ? "en" : "and";
    if (names.length === 2) return `${names[0]} ${conj} ${names[1]}`;
    return `${names.slice(0, -1).join(", ")}, ${conj} ${names[names.length - 1]}`;
  };

  let lead = "";
  if (emNames.length > 0) {
    const joined = joinList(emNames);
    if (isNl(locale)) {
      const verb = emNames.length === 1 ? "gaat" : "gaan";
      const openBit =
        openCount === 0
          ? "Geen centrum blijft open voor beiden."
          : openCount === 1
            ? "1 centrum blijft open voor beiden."
            : `${openCount} centra blijven open voor beiden.`;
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
  } else if (isNl(locale)) {
    lead =
      openCount === 0
        ? `Samen met ${them} zijn alle 9 centra actief.`
        : openCount === 1
          ? `Geen nieuw centrum gaat samen aan. 1 centrum blijft open voor jullie beiden.`
          : `Geen nieuw centrum gaat samen aan. ${openCount} centra blijven open voor jullie beiden.`;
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
