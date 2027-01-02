/**
 * Snapshot Environment line (Baseline, 25 Nov 2026): locked short copy, approximate caveat and
 * title marker from the build brief. All five locales, no English fallback.
 * Environment = Human Design Color (1–6) of the Design Nodes, computed by the backend.
 * Feature name and the six values stay English in every locale. Color 3 displays as Workshops
 * (Baseline's name for the traditional HD Environment 'Kitchens').
 * Budget (short copy only; the caveat is extra): <= 80 words and <= 500 characters.
 */
import type { DisplayLocale } from "@/lib/hdCore";
import type { LocaleCopy } from "@/lib/i18n/types";

export { SNAPSHOT_COPY_MAX_CHARS, SNAPSHOT_COPY_MAX_WORDS } from "./snapshotShortCopy";

type ByLocale = LocaleCopy;

export const ENVIRONMENT_NAMES = ["Caves", "Markets", "Workshops", "Mountains", "Valleys", "Shores"] as const;
export type EnvironmentName = (typeof ENVIRONMENT_NAMES)[number];

export const SNAPSHOT_ENVIRONMENT_COPY: Record<EnvironmentName, ByLocale> = {
  // Color 1
  Caves: {
    en: "You think and rest best in a small, contained place: a quiet room, a corner, a space with a door you control. Too much open traffic can scatter you. Give yourself a cave you can withdraw into, even on a busy day.",
    de: "Du denkst und ruhst am besten in einem kleinen, geschützten Ort: einem stillen Zimmer, einer Ecke, einem Raum mit einer Tür, die du kontrollierst. Zu viel offener Betrieb kann dich zerstreuen. Gönn dir eine Caves, in die du dich zurückziehen kannst, auch an einem vollen Tag.",
    es: "Tu entorno de Cuevas funciona mejor cuando piensas y descansas en un lugar pequeño y recogido: una habitación tranquila, un rincón, un espacio con una puerta bajo tu control. Demasiado tránsito abierto puede dispersarte. Date una cueva propia donde refugiarte, incluso en un día intenso.",
    fr: "Tu penses et tu te reposes mieux dans un petit lieu contenu: une pièce calme, un coin, un espace avec une porte que tu contrôles. Trop de passage ouvert peut te disperser. Offre-toi une Caves où tu peux te retirer, même lors d’une journée chargée.",
    nl: "Je denkt en rust het best in een kleine, besloten plek: een stille kamer, een hoek, een ruimte met een deur die jij bepaalt. Te veel open verkeer kan je verstrooien. Geef jezelf een eigen grot waar je je in kunt terugtrekken, ook op een drukke dag.",
  },
  // Color 2
  Markets: {
    en: "You come alive where people and goods move: shops, streets, busy rooms, the flow of exchange. A sealed-off quiet can leave you stale. Spend regular time in that human traffic, then go home.",
    de: "Du wirst lebendig, wo Menschen und Dinge sich bewegen: Läden, Straßen, belebte Räume, der Fluss des Austauschs. Eine abgeriegelte Stille kann dich fade werden lassen. Verbring regelmäßig Zeit in diesem menschlichen Verkehr, und geh dann nach Hause.",
    es: "En Mercados cobras vida donde circulan personas y bienes: tiendas, calles, salas animadas y el flujo del intercambio. Un silencio aislado puede dejarte sin chispa. Pasa tiempo con regularidad en ese movimiento humano y luego vuelve a casa.",
    fr: "Tu t’animes là où les personnes et les biens circulent: boutiques, rues, pièces animées, le flux de l’échange. Un calme trop fermé peut te laisser ternir. Passe régulièrement du temps dans ce trafic humain, puis rentre.",
    nl: "Je komt tot leven waar mensen en goederen bewegen: winkels, straten, drukke ruimtes, de stroom van uitwisseling. Een afgesloten stilte kan je mat maken. Breng regelmatig tijd door in dat menselijke verkeer en ga dan naar huis.",
  },
  // Color 3
  Workshops: {
    en: "You do best in a warm, informal working space: a workshop, a studio, somewhere things are being made and shared. Stiff or purely formal rooms can feel wrong. Look for spaces that are lived-in and in use.",
    de: "Du bist am besten in einem warmen, informellen Arbeitsraum: in Workshops, einer Werkstatt, irgendwo, wo Dinge gemacht und geteilt werden. Steife oder rein formelle Räume können sich falsch anfühlen. Such Räume, die bewohnt und in Gebrauch sind.",
    es: "Tu entorno de Talleres pide un espacio de trabajo cálido e informal: un taller, un estudio, un lugar donde se crean y comparten cosas. Las salas rígidas o puramente formales suelen sentirse ajenas. Busca espacios habitados y en uso.",
    fr: "Tu es au mieux dans un espace de travail chaud et informel: Workshops, un atelier, quelque part où l’on fabrique et l’on partage. Les pièces raides ou uniquement formelles peuvent sonner faux. Cherche des espaces habités et en usage.",
    nl: "Je doet het het best in een warme, informele werkruimte: een werkplaats of atelier, ergens waar dingen worden gemaakt en gedeeld. Stijve of puur formele kamers kunnen verkeerd voelen. Zoek ruimtes die bewoond zijn en in gebruik.",
  },
  // Color 4
  Mountains: {
    en: "You think best with some height and distance: a view, an upper floor, a place a little above the crowd. Being packed in the middle of everything can blur you. Give yourself perspective, then come back down.",
    de: "Du denkst am besten mit etwas Höhe und Abstand: einem Blick, einem oberen Stockwerk, einem Ort ein wenig über der Menge. Mitten in allem gedrängt zu sein, kann dich unscharf machen. Gönn dir Überblick, und komm dann wieder herunter.",
    es: "En Montañas piensas con más claridad si hay altura y distancia: una buena vista, un piso alto, un sitio algo por encima de la multitud. Estar en medio del bullicio puede nublarte. Date perspectiva primero y luego baja de nuevo.",
    fr: "Tu penses mieux avec un peu de hauteur et de distance: une vue, un étage élevé, un lieu un peu au-dessus de la foule. Être tassé au milieu de tout peut te brouiller. Offre-toi de la perspective, puis redescends.",
    nl: "Je denkt het best met wat hoogte en afstand: een uitzicht, een bovenverdieping, een plek iets boven de menigte. In het midden van alles staan kan je vertroebelen. Geef jezelf overzicht en kom dan weer naar beneden.",
  },
  // Color 5
  Valleys: {
    en: "You settle best on low, busy ground: a ground-floor desk, a café, a courtyard, a seat by a hallway or street. High, isolated rooms like a top floor or a quiet attic can leave you stale. This week, do at least one working block in a low place where people pass by, and notice how you feel.",
    de: "Du kommst am besten auf niedrigem, belebtem Grund zur Ruhe: an einem Schreibtisch im Erdgeschoss, in einem Café, in einem Hof, an einem Platz an einem Flur oder einer Straße. Hohe, isolierte Räume wie ein oberstes Stockwerk oder ein stiller Dachboden können dich fade machen. Mach diese Woche mindestens einen Arbeitsblock an einem niedrigen Ort, wo Menschen vorbeigehen, und merke, wie du dich fühlst.",
    es: "En Valles encuentras calma en terreno bajo y transitado: un escritorio en planta baja, un café, un patio o un asiento junto a un pasillo o a la calle. Los pisos altos y aislados o un ático silencioso pueden apagarte. Esta semana, haz al menos un bloque de trabajo en un lugar bajo por donde pase gente y observa cómo te sientes.",
    fr: "Tu t’installes mieux en terrain bas et vivant: un bureau au rez-de-chaussée, un café, une cour, une place près d’un couloir ou d’une rue. Les pièces hautes et isolées, comme un dernier étage ou un grenier calme, peuvent te laisser ternir. Cette semaine, fais au moins un créneau de travail dans un lieu bas où les personnes passent, et remarque comment tu te sens.",
    nl: "Je komt het best tot rust op laag, druk terrein: een bureau op de begane grond, een café, een binnenplaats, een plek bij een gang of een straat. Hoge, afgezonderde kamers zoals een bovenste verdieping of een stille zolder kunnen je mat maken. Doe deze week minstens één werkblok op een lage plek waar mensen voorbijkomen en let op hoe je je voelt.",
  },
  // Color 6
  Shores: {
    en: "You thrive on a threshold: by water, at the edge of a room, where two places meet. Being stuck far inland, with no edge in sight, can dull you. Give yourself a shoreline, even a window onto one.",
    de: "Du blühst an einer Schwelle auf: am Wasser, am Rand eines Raums, wo zwei Orte sich treffen. Weit im Inland festzusitzen, ohne einen Rand in Sicht, kann dich stumpf machen. Gönn dir eine Shores, auch nur ein Fenster dorthin.",
    es: "En Costas prosperas en un umbral: junto al agua, al borde de una habitación, donde dos lugares se encuentran. Quedarte tierra adentro, sin una orilla a la vista, puede adormecerte. Regálate una orilla, aunque sea una ventana que mire hacia ella.",
    fr: "Tu t’épanouis sur un seuil: près de l’eau, au bord d’une pièce, là où deux lieux se rencontrent. Rester coincé loin à l’intérieur, sans aucun bord en vue, peut t’émousser. Offre-toi une Shores, même seulement une fenêtre sur une.",
    nl: "Je floreert op een drempel: bij water, aan de rand van een kamer, waar twee plekken elkaar ontmoeten. Ver landinwaarts vastzitten, zonder een rand in zicht, kan je dof maken. Geef jezelf een kustlijn of rand, al is het maar een raam dat erop uitkijkt.",
  },
};

/** One-line caveat at the top of the open body when time_unknown is true. Not in the copy budget. */
export const SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT: ByLocale = {
  en: "Birth time is unknown, so this Environment is approximate. If the true time is far from noon, it may be the adjacent place.",
  de: "Die Geburtszeit ist unbekannt, darum ist dieses Environment ungefähr. Wenn die echte Zeit weit von Mittag liegt, kann es der benachbarte Ort sein.",
  es: "La hora de nacimiento es desconocida, así que este Entorno es aproximado. Si la hora real está lejos del mediodía, podría corresponder al lugar contiguo.",
  fr: "L’heure de naissance est inconnue, donc cet Environment est approximatif. Si l’heure réelle est loin de midi, ça peut être le lieu d’à côté.",
  nl: "De geboortetijd is onbekend, dus deze omgeving (Environment) is bij benadering. Als de echte tijd ver van 12:00 ligt, kan het de naastgelegen plek zijn.",
};

/** Title tag: `Environment: {Value} ({marker})` when time_unknown is true. */
export const SNAPSHOT_ENVIRONMENT_APPROX_MARKER: ByLocale = {
  en: "approximate",
  de: "ungefähr",
  es: "aproximado",
  fr: "approximatif",
  nl: "ongeveer",
};

export function isEnvironmentName(value: unknown): value is EnvironmentName {
  return typeof value === "string" && (ENVIRONMENT_NAMES as readonly string[]).includes(value);
}

/** Collapsed title value: the English Environment name, plus the locale marker when time is unknown. */
export function snapshotEnvironmentValue(name: EnvironmentName, locale: DisplayLocale, timeUnknown: boolean): string {
  return timeUnknown ? `${name} (${SNAPSHOT_ENVIRONMENT_APPROX_MARKER[locale] ?? SNAPSHOT_ENVIRONMENT_APPROX_MARKER.en})` : name;
}

/**
 * Other-person Environment copy (Snapshot panel fixes, 25 Nov 2026): locked strings, `{name}` is the
 * person's display name. Same budget and English value names as the you-voice map.
 */
export const SNAPSHOT_ENVIRONMENT_OTHER_COPY: Record<EnvironmentName, ByLocale> = {
  Caves: {
    en: "{name} thinks and rests best in a small, contained place: a quiet room, a corner, a space with a door they control. Too much open traffic can scatter them. A cave they can withdraw into helps, even on a busy day.",
    de: "{name} denkt und ruht am besten in einem kleinen, geschützten Ort: einem stillen Zimmer, einer Ecke, einem Raum mit einer Tür, die {name} kontrolliert. Zu viel offener Betrieb kann zerstreuen. Eine Caves, in die {name} sich zurückziehen kann, hilft, auch an einem vollen Tag.",
    es: "Con un entorno de Cuevas, {name} piensa y descansa mejor en un lugar pequeño y recogido: una habitación tranquila, un rincón, un espacio con una puerta bajo su control. Demasiado tránsito abierto puede dispersar su atención. Contar con una cueva donde refugiarse ayuda mucho, incluso en un día intenso.",
    fr: "{name} pense et se repose mieux dans un petit lieu contenu: une pièce calme, un coin, un espace avec une porte que {name} contrôle. Trop de passage ouvert peut disperser {name}. Une Caves où {name} peut se retirer aide, même lors d’une journée chargée.",
    nl: "{name} denkt en rust het best in een kleine, besloten plek: een stille kamer, een hoek, een ruimte met een deur die {name} bepaalt. Te veel open verkeer kan {name} verstrooien. Een eigen grot waar {name} zich in kan terugtrekken helpt, ook op een drukke dag.",
  },
  Markets: {
    en: "{name} comes alive where people and goods move: shops, streets, busy rooms, the flow of exchange. A sealed-off quiet can leave them stale. Regular time in that human traffic, then going home, is the useful rhythm.",
    de: "{name} wird lebendig, wo Menschen und Dinge sich bewegen: Läden, Straßen, belebte Räume, der Fluss des Austauschs. Eine abgeriegelte Stille kann fade machen. Regelmäßig Zeit in diesem menschlichen Verkehr, und dann nach Hause, ist der sinnvolle Rhythmus.",
    es: "En Mercados, {name} cobra vida donde circulan personas y bienes: tiendas, calles, salas animadas y el flujo del intercambio. Un silencio aislado puede dejar su energía sin chispa. Pasar tiempo con regularidad en ese movimiento humano y volver luego a casa marca un buen ritmo.",
    fr: "{name} s’anime là où les personnes et les biens circulent: boutiques, rues, pièces animées, le flux de l’échange. Un calme trop fermé peut laisser {name} ternir. Du temps régulier dans ce trafic humain, puis rentrer, est le rythme utile.",
    nl: "{name} komt tot leven waar mensen en goederen bewegen: winkels, straten, drukke ruimtes, de stroom van uitwisseling. Een afgesloten stilte kan {name} mat maken. Regelmatig tijd in dat menselijke verkeer en dan naar huis, is het nuttige ritme.",
  },
  Workshops: {
    en: "{name} does best in a warm, informal working space: a workshop, a studio, somewhere things are being made and shared. Stiff or purely formal rooms can feel wrong. Lived-in spaces that are in use are the ones to look for.",
    de: "{name} ist am besten in einem warmen, informellen Arbeitsraum: in Workshops, einer Werkstatt, irgendwo, wo Dinge gemacht und geteilt werden. Steife oder rein formelle Räume können sich falsch anfühlen. Räume, die bewohnt und in Gebrauch sind, sind die richtigen.",
    es: "Con un entorno de Talleres, {name} rinde mejor en un espacio de trabajo cálido e informal: un taller, un estudio, un lugar donde se crean y comparten cosas. Las salas rígidas o puramente formales suelen sentirse ajenas. Conviene buscar espacios habitados y en uso.",
    fr: "{name} est au mieux dans un espace de travail chaud et informel: Workshops, un atelier, quelque part où l’on fabrique et l’on partage. Les pièces raides ou uniquement formelles peuvent sonner faux. Les espaces habités et en usage sont ceux qu’il faut chercher.",
    nl: "{name} doet het het best in een warme, informele werkruimte: een werkplaats of atelier, ergens waar dingen worden gemaakt en gedeeld. Stijve of puur formele kamers kunnen verkeerd voelen. Ruimtes die bewoond zijn en in gebruik, zijn de juiste om te zoeken.",
  },
  Mountains: {
    en: "{name} thinks best with some height and distance: a view, an upper floor, a place a little above the crowd. Being packed in the middle of everything can blur them. Perspective first, then coming back down, is the useful rhythm.",
    de: "{name} denkt am besten mit etwas Höhe und Abstand: einem Blick, einem oberen Stockwerk, einem Ort ein wenig über der Menge. Mitten in allem gedrängt zu sein, kann unscharf machen. Zuerst Überblick, und dann wieder herunter, ist der sinnvolle Rhythmus.",
    es: "En Montañas, {name} piensa con más claridad si hay altura y distancia: una buena vista, un piso alto, un sitio algo por encima de la multitud. Estar en medio del bullicio puede nublar su mirada. Tomar perspectiva primero y bajar después es el ritmo más útil.",
    fr: "{name} pense mieux avec un peu de hauteur et de distance: une vue, un étage élevé, un lieu un peu au-dessus de la foule. Être tassé au milieu de tout peut brouiller {name}. D’abord la perspective, puis redescendre, est le rythme utile.",
    nl: "{name} denkt het best met wat hoogte en afstand: een uitzicht, een bovenverdieping, een plek iets boven de menigte. In het midden van alles staan kan {name} vertroebelen. Eerst overzicht en dan weer naar beneden, is het nuttige ritme.",
  },
  Valleys: {
    en: "{name} settles best on low, busy ground: a ground-floor desk, a café, a courtyard, a seat by a hallway or street. High, isolated rooms like a top floor or a quiet attic can leave them stale. A useful test: one working block this week in a low place where people pass by, then notice whether their energy steadies.",
    de: "{name} kommt am besten auf niedrigem, belebtem Grund zur Ruhe: an einem Schreibtisch im Erdgeschoss, in einem Café, in einem Hof, an einem Platz an einem Flur oder einer Straße. Hohe, isolierte Räume wie ein oberstes Stockwerk oder ein stiller Dachboden können fade machen. Ein brauchbarer Test: diese Woche ein Arbeitsblock an einem niedrigen Ort, wo Menschen vorbeigehen, und dann merken, ob die Energie sich setzt.",
    es: "En Valles, {name} encuentra calma en terreno bajo y transitado: un escritorio en planta baja, un café, un patio o un asiento junto a un pasillo o a la calle. Los pisos altos y aislados o un ático silencioso pueden apagar su ánimo. Una prueba útil: un bloque de trabajo esta semana en un lugar bajo por donde pase gente, observando si su energía se estabiliza.",
    fr: "{name} s’installe mieux en terrain bas et vivant: un bureau au rez-de-chaussée, un café, une cour, une place près d’un couloir ou d’une rue. Les pièces hautes et isolées, comme un dernier étage ou un grenier calme, peuvent laisser à {name} un sentiment terne. Un test utile : un créneau de travail cette semaine dans un lieu bas où les personnes passent, puis remarquer si l’énergie de {name} se pose.",
    nl: "{name} komt het best tot rust op laag, druk terrein: een bureau op de begane grond, een café, een binnenplaats, een plek bij een gang of een straat. Hoge, afgezonderde kamers zoals een bovenste verdieping of een stille zolder kunnen {name} mat maken. Een nuttige test: één werkblok deze week op een lage plek waar mensen voorbijkomen en daarna merken of de energie tot rust komt.",
  },
  Shores: {
    en: "{name} thrives on a threshold: by water, at the edge of a room, where two places meet. Being stuck far inland, with no edge in sight, can dull them. A shoreline helps, even a window onto one.",
    de: "{name} blüht an einer Schwelle auf: am Wasser, am Rand eines Raums, wo zwei Orte sich treffen. Weit im Inland festzusitzen, ohne einen Rand in Sicht, kann stumpf machen. Eine Shores hilft, auch nur ein Fenster dorthin.",
    es: "En Costas, {name} prospera en un umbral: junto al agua, al borde de una habitación, donde dos lugares se encuentran. Quedarse tierra adentro, sin una orilla a la vista, puede adormecer su energía. Una orilla siempre ayuda, incluso una ventana que mire hacia ella.",
    fr: "{name} s’épanouit sur un seuil: près de l’eau, au bord d’une pièce, là où deux lieux se rencontrent. Rester coincé loin à l’intérieur, sans aucun bord en vue, peut émousser {name}. Une Shores aide, même seulement une fenêtre sur une.",
    nl: "{name} floreert op een drempel: bij water, aan de rand van een kamer, waar twee plekken elkaar ontmoeten. Ver landinwaarts vastzitten, zonder een rand in zicht, kan {name} dof maken. Een kustlijn of rand helpt, al is het maar een raam dat erop uitkijkt.",
  },
};

/** You-voice by default; the other-person variant with `personName` filled in when one is given. */
export function snapshotEnvironmentCopy(name: EnvironmentName, locale: DisplayLocale, personName?: string): string {
  if (personName) {
    const tpl = SNAPSHOT_ENVIRONMENT_OTHER_COPY[name][locale] ?? SNAPSHOT_ENVIRONMENT_OTHER_COPY[name].en;
    return tpl.replaceAll("{name}", personName);
  }
  return SNAPSHOT_ENVIRONMENT_COPY[name][locale] ?? SNAPSHOT_ENVIRONMENT_COPY[name].en;
}
