/**
 * Snapshot-only other-person overlay for Profile, Authority plain and Centers tips (Snapshot panel
 * fixes, 25 Nov 2026). Deep dive and the frozen hdCopy bundles are untouched.
 * English strings are locked in the build brief; ES/NL carry the same meaning, name-forward.
 * DE/FR follow today's you-voice coverage: their Profile / Authority / Centers bundles are English,
 * so other-person uses the English strings there too (translation is out of scope).
 * `{name}` is the person's display name (friendChipLabel, same as the Type box).
 * Retired 27 Nov 2026: de/fr/es are not selectable and resolve to English.
 */
import { PROFILE_LINE_NAMES_ES, PROFILE_LINE_NAMES_NL, type DisplayLocale } from "@/lib/hdCore";
import type { LocaleCopy } from "@/lib/i18n/types";
import { withPersonName } from "./snapshotShortCopy";

type BundleLocale = "en" | "es" | "nl";

/** Which hdCopy bundle a UI locale reads (mirrors resolveHdCopy: only nl is translated). */
export function snapshotBundleLocale(locale: DisplayLocale): BundleLocale {
  if (locale === "es") return "es";
  return locale === "nl" ? "nl" : "en";
}

export const SNAPSHOT_AUTHORITY_PLAIN_OTHER: Record<BundleLocale, Record<string, string>> = {
  en: {
    "Emotional (Solar Plexus)": "{name}'s clear answers arrive after feelings move: big calls need a night's sleep.",
    Sacral: "{name}'s yes is a gut sound or visceral pull in the now. Not a clear yes? It's a no (or not yet).",
    Splenic: "{name}'s yes is a quiet instinct about safety and timing: easy to talk themselves out of.",
    "Ego / Heart": "{name}'s yes is what they can honestly will and sustain: promises they can keep.",
    "Self-Projected": "{name}'s yes shows up when they hear themselves talk it out in the right company.",
    Lunar: "{name}'s yes needs time: sampling across a lunar cycle before locking big choices.",
    "Mental / Environmental (Outer Authority)": "{name} decides with trusted sounding boards and healthy rooms: the mind reflects, it doesn't boss alone.",
  },
  es: {
    "Emotional (Solar Plexus)": "Las respuestas claras de {name} llegan cuando las emociones ya se asentaron: las decisiones importantes necesitan una noche de descanso.",
    "Sacral": "El sí de {name} es un sonido espontáneo o un impulso visceral en el presente. ¿No es un sí claro? Entonces es un no (o todavía no).",
    "Splenic": "El sí de {name} es un instinto sereno sobre seguridad y momento oportuno: muy fácil de descartar con la mente.",
    "Ego / Heart": "El sí de {name} nace de lo que quiere y sostiene con honestidad: promesas que de verdad puede cumplir.",
    "Self-Projected": "El sí de {name} aparece al escucharse hablar en voz alta junto a la compañía adecuada.",
    "Lunar": "El sí de {name} necesita tiempo: explorar durante un ciclo lunar antes de cerrar decisiones importantes.",
    "Mental / Environmental (Outer Authority)": "{name} decide junto a personas de confianza con quienes pensar en voz alta y en espacios sanos: la mente refleja, no manda por su cuenta."
  },
  nl: {
    "Emotional (Solar Plexus)": "De heldere antwoorden van {name} komen nadat gevoelens zijn bewogen: grote keuzes hebben een nacht slaap nodig.",
    Sacral: "Het ja van {name} is een geluid vanuit de buik of een viscerale trek in het nu. Geen duidelijk ja? Dan is het een nee (of nog-niet).",
    Splenic: "Het ja van {name} is een stil instinct over veiligheid en timing: makkelijk om weg te praten.",
    "Ego / Heart": "Het ja van {name} is wat {name} eerlijk wil en kan volhouden: beloften die {name} kan houden.",
    "Self-Projected": "Het ja van {name} verschijnt wanneer {name} zichzelf hoort praten in het juiste gezelschap.",
    Lunar: "Het ja van {name} heeft tijd nodig: proeven over een maancyclus voordat grote keuzes worden vastgezet.",
    "Mental / Environmental (Outer Authority)": "{name} besluit met vertrouwde klankborden en gezonde ruimtes: het hoofd weerspiegelt, het is niet alleen de baas.",
  },
};

export const SNAPSHOT_OPEN_CENTER_WATCH_OTHER: Record<BundleLocale, Record<string, string>> = {
  en: {
    Head: "{name} can soak up other people's questions, not every puzzle is theirs to solve.",
    Ajna: "{name} can sample every opinion: watch overthinking and certainty addiction.",
    Throat: "{name} can feel pressure to speak or perform: correct timing matters before pushing output.",
    G: "Direction can shift with the room: a change of place helps {name} before forcing purpose.",
    Heart: "Willpower can feel inconsistent: worth does not have to be proved by overcommitting.",
    Solar_Plexus: "{name} amplifies emotions around them: check what is theirs before deciding.",
    Sacral: "{name} does not have a consistent work motor: rest is strategy, not failure.",
    Spleen: "{name} can pick up fear vibes: a pause helps before health-scare rabbit holes.",
    Root: "{name} amplifies hurry: other people's deadlines are not automatically theirs.",
  },
  es: {
    "Head": "{name} puede absorber las preguntas ajenas; no le toca resolver cada enigma.",
    "Ajna": "{name} puede explorar todas las opiniones: conviene vigilar el exceso de análisis y la dependencia de las certezas.",
    "Throat": "{name} puede sentir presión por hablar o destacar: importa elegir el momento justo antes de forzar resultados.",
    "G": "El rumbo puede variar según el lugar: cambiar de espacio ayuda a {name} antes de forzar un propósito.",
    "Heart": "La fuerza de voluntad puede sentirse irregular: no hace falta demostrar valía acumulando compromisos.",
    "Solar_Plexus": "{name} amplifica las emociones del entorno: conviene distinguir cuáles son propias antes de decidir.",
    "Sacral": "{name} no tiene un motor de trabajo constante: descansar es estrategia, no un fracaso.",
    "Spleen": "{name} puede captar miedos del entorno: una pausa ayuda antes de caer en espirales de preocupación por la salud.",
    "Root": "{name} amplifica la prisa: los plazos de otras personas no son automáticamente los suyos."
  },
  nl: {
    Head: "{name} kan de vragen van andere mensen opzuigen, niet elke puzzel is aan {name} om op te lossen.",
    Ajna: "{name} kan elke mening proeven: let op piekeren en verslaving aan zekerheid.",
    Throat: "{name} kan druk voelen om te spreken of op te treden: de juiste timing telt voordat er output wordt doorgedrukt.",
    G: "Richting kan meebewegen met de ruimte: een andere plek helpt {name} voordat een doel wordt geforceerd.",
    Heart: "Wilskracht kan wisselend voelen: waarde hoeft niet bewezen te worden door te veel toe te zeggen.",
    Solar_Plexus: "{name} versterkt de emoties eromheen: check wat van {name} is voordat er besloten wordt.",
    Sacral: "{name} heeft geen gestage werk-motor: rust is strategie, geen falen.",
    Spleen: "{name} kan angstvibes oppikken: een pauze helpt voordat de eindeloze zoektochten over gezondheidskwaaltjes beginnen.",
    Root: "{name} versterkt haast: de deadlines van andere mensen zijn niet automatisch die van {name}.",
  },
};

/** Other-person Profile line briefs (same structure and meaning as PROFILE_LINES, second person swapped). */
export const SNAPSHOT_PROFILE_LINES_OTHER: Record<BundleLocale, Record<number, string>> = {
    en: {
    1: "{name} likes a solid base: research, study, and feeling sure before trusting the ground.",
    2: "{name} has natural gifts people notice, needs time alone, and does better when invited, not pushed.",
    3: "{name} learns by trying, including when something does not work, and updates the plan from what actually happened.",
    4: "Doors open for {name} through people they already know. Influence travels through friends and colleagues, not cold outreach.",
    5: "People often come to {name} for a practical fix. It helps to be clear about which problems are actually theirs to take on.",
    6: "{name} grows in chapters: try, step back, then live what has been learned, and becomes an example over time.",
  },
  es: {
    "1": "{name} prefiere una base firme: investigar, estudiar y sentir seguridad antes de confiar en el terreno.",
    "2": "{name} tiene dones naturales que se notan enseguida; necesita tiempo en soledad y fluye mejor con invitación que bajo presión.",
    "3": "{name} aprende probando, incluso cuando algo falla; luego ajusta el plan según lo que ocurrió de verdad.",
    "4": "Las puertas se abren para {name} mediante personas que ya conoce. Su influencia viaja a través de amistades y colegas, no por contactos en frío.",
    "5": "La gente suele acudir a {name} buscando una solución práctica. Ayuda tener claridad sobre qué problemas le toca asumir de verdad.",
    "6": "{name} crece por etapas: primero prueba, luego toma distancia y después vive lo aprendido hasta convertirse en un ejemplo con el tiempo."
  },
    nl: {
    1: "{name} houdt van een stevige basis: onderzoeken, studeren en zich zeker voelen voordat de grond wordt vertrouwd.",
    2: "{name} heeft natuurlijke gaven die mensen opmerken, heeft tijd alleen nodig en het gaat beter als {name} wordt uitgenodigd, niet geduwd.",
    3: "{name} leert door te proberen, ook als iets niet lukt en past het plan aan op wat er echt gebeurde.",
    4: "Voor {name} gaan deuren open via mensen die {name} al kent. Invloed reist via vrienden en collega’s, niet via koud benaderen.",
    5: "Mensen komen vaak naar {name} voor een praktische oplossing. Het helpt om helder te zijn over welke problemen echt van {name} zijn om op te pakken.",
    6: "{name} groeit in hoofdstukken: proberen, een stap terug en dan leven wat is geleerd en wordt met de tijd een voorbeeld.",
  },
};

export const SNAPSHOT_PROFILE_FALLBACK_OTHER: Record<BundleLocale, string> = {
  en: "{name}'s profile is how they meet the world and how they digest experience.",
  es: "El Perfil de {name} muestra cómo se relaciona con el mundo y cómo digiere cada experiencia.",
  nl: "Het Profiel van {name} is hoe {name} de wereld ontmoet en ervaring verteert.",
};

/** Line names localize via hdCore for Dutch; section labels match each bundle's profilePlainLine. */
const PROFILE_LINE_NAMES: Record<number, string> = {
  1: "Investigator",
  2: "Hermit",
  3: "Martyr",
  4: "Opportunist",
  5: "Heretic",
  6: "Role Model",
};
const PROFILE_LABELS: Record<BundleLocale, { outward: string; underneath: string }> = {
  en: { outward: "Outward (line {n})", underneath: "Underneath (line {n})" },
  es: { outward: "Hacia afuera (línea {n})", underneath: "Por debajo (línea {n})" },
  nl: { outward: "Naar buiten (lijn {n})", underneath: "Daaronder (lijn {n})" },
};

/** Other-person twin of profilePlainLine: same `{profile} — {nameA} / {nameB}.` + Outward / Underneath shape. */
export function snapshotProfileOtherLine(profile: string, locale: DisplayLocale, name: string): string {
  const bundle = snapshotBundleLocale(locale);
  const m = /^(\d)\s*\/\s*(\d)$/.exec(profile.trim());
  if (!m) return withPersonName(SNAPSHOT_PROFILE_FALLBACK_OTHER[bundle], name);
  const a = Number(m[1]);
  const b = Number(m[2]);
  const lineNames = bundle === "es" ? PROFILE_LINE_NAMES_ES : bundle === "nl" ? PROFILE_LINE_NAMES_NL : PROFILE_LINE_NAMES;
  const lines = SNAPSHOT_PROFILE_LINES_OTHER[bundle];
  const labels = PROFILE_LABELS[bundle];
  return withPersonName(
    `${a}/${b}: ${lineNames[a] || "?"} / ${lineNames[b] || "?"}.\n\n` +
      `${labels.outward.replace("{n}", String(a))}: ${lines[a] || ""}\n\n` +
      `${labels.underneath.replace("{n}", String(b))}: ${lines[b] || ""}`,
    name,
  );
}

export function snapshotAuthorityOtherPlain(authority: string, locale: DisplayLocale, name: string): string | undefined {
  const template = SNAPSHOT_AUTHORITY_PLAIN_OTHER[snapshotBundleLocale(locale)][authority];
  return template === undefined ? undefined : withPersonName(template, name);
}

export function snapshotCenterOtherTip(center: string, locale: DisplayLocale, name: string): string | undefined {
  const template = SNAPSHOT_OPEN_CENTER_WATCH_OTHER[snapshotBundleLocale(locale)][center];
  return template === undefined ? undefined : withPersonName(template, name);
}

/** Locked Centers caption for other-person charts (official UX B1 amendment, 25 Nov 2026). */
export const SNAPSHOT_CENTERS_HELP_OTHER: LocaleCopy = {
  en: "Open centers: where {name} can pick up other people’s energy (energy leaks to notice).",
  de: "Offene Zentren: wo {name} die Energie anderer aufnehmen kann (Energielecks, die es zu bemerken gilt).",
  es: "Centros abiertos: donde {name} puede absorber la energía ajena (fugas de energía que conviene notar).",
  fr: "Centres ouverts: là où {name} peut prendre l’énergie des autres (fuites d’énergie à remarquer).",
  nl: "Open centra: waar {name} de energie van anderen kan oppikken (energielekken om op te merken).",
};

export function snapshotCentersOtherHelp(locale: DisplayLocale, name: string): string {
  return withPersonName(SNAPSHOT_CENTERS_HELP_OTHER[locale] ?? SNAPSHOT_CENTERS_HELP_OTHER.en, name);
}
