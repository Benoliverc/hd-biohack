/**
 * Dutch badge copy overrides for the Soul pair card.
 * Labels, descriptions, and chart-term footers stay on the frontend.
 */

import type { SoulBadgeCopy } from "./enBadgeDescriptions";

const NL_BADGE_COPY: Record<string, SoulBadgeCopy> = {
  mutual_split_bridge: {
    label: "Jullie vullen elkaars gaten aan",
    description:
      "Apart hebben jullie allebei een Gespleten definitie: eilandjes van energie die vanzelf niet helemaal verbinden. Samen sluiten jullie elkaars hangende poorten aan en vormen jullie samen een Enkelvoudige definitie. Tijd in dezelfde aura kan heel verhelderend voelen omdat de kring dan rond is. Stap af en toe even uit de ruimte of het gesprek zodat ieder de eigen chart weer voelt.",
    detail: "Gespleten + Gespleten, samen Enkelvoudig",
  },
  shared_compass: {
    label: "Een gedeelde richting",
    description:
      'Geen van jullie heeft alleen een gedefinieerd G-centrum, dus jullie gevoel van richting en identiteit kan open blijven en meebewegen met de mensen en plekken om jullie heen. Samen wordt het G-centrum gedefinieerd en delen jullie een richting en een gevoel van plek dat geen van beiden alleen constant vasthoudt. Het wordt lastig zodra "wie ik ben" te veel van jullie samen gaat afhangen.',
    detail: "Open G + Open G, samen gedefinieerd G",
  },
  intimacy_lock: {
    label: "Nabijheid loopt hier sterk",
    description:
      "Ieder van jullie draagt een helft van Kanaal 59-6, dus samen sluiten jullie het intimiteitskanaal. Dat kan spanning, creatieve lading en gevoeligheid voor afwijzing oproepen. Spreek instemming en herstel hardop uit en zie die aantrekking niet als vanzelfsprekend.",
    detail: "Elektromagnetische intimiteit, Kanaal 59-6",
  },
  integration_triad: {
    label: "Identiteit, stem en daadkracht sluiten aan",
    description:
      "Wie je bent, hoe je dat uitspreekt en de drang om te handelen sluiten bij jullie twee mooi op elkaar aan. Dit is individuele energie voor kracht en zelfredzaamheid, geen maat voor nabijheid. Samen kunnen jullie je scherp en heel bekwaam voelen.",
    detail: "Poort 10 ontmoet 20-34 tussen jullie",
  },
  tribal_bond: {
    label: "Jullie letten op elkaars behoeften",
    description:
      "Jullie dragen allebei het volledige gedeelde kanaal, Kanaal 19-49. Comfort, eten en even checken of het goed gaat tussen jullie voelt vaak vanzelfsprekend. Leun op praktische zorg als de stemming zakt en maak niet van elke behoefte een lang gesprek.",
    detail: "Kanaal 19-49, gedeeld",
  },
  mirror_gates: {
    label: "Jullie delen dezelfde open thema's",
    description:
      "Jullie delen hangende poorten in centra die voor jullie allebei open zijn. Dat kan voelen als directe herkenning en kan tegelijk dezelfde conditionering versterken. Gebruik de genoemde poorten als spiegel: vraag van wie het verhaal is voordat jullie allebei gaan malen.",
    detail: "Gedeelde hangende poorten",
  },
  composite_8_1: {
    label: "Bijna alles staat aan",
    description:
      "Als jullie samen zijn, zijn acht van de negen centra gedefinieerd en blijft er maar één open. Een centrum dat in jullie losse charts open is, kan toch gedefinieerd raken zodra jullie samen zijn. Dat ene open centrum is waar spanning kan ontsnappen, dus laat de band niet jullie hele identiteit worden. Plan bewust rust en houd wat tijd apart zodat die open ruimte vrij blijft.",
    detail: "8 gedefinieerd, 1 open",
  },
  composite_9_0: {
    label: "Alles staat aan",
    description:
      "Als jullie samen zijn, zijn alle negen centra gedefinieerd. Een centrum dat in jullie losse charts voor allebei open blijft, kan toch gedefinieerd raken zodra jullie samen zijn. Laat de band niet jullie hele identiteit worden. Plan bewust rust en houd wat tijd apart zodat ieder nog een eigen ritme houdt.",
    detail: "9 gedefinieerd, 0 open",
  },
};

const NL_TRIAD_CROSS =
  "In deze verbinding brengt de één Poort 10 mee en de ander Poorten 20 en 34. Wie je bent, hoe je dat uitspreekt en de drang om te handelen sluiten bij jullie twee mooi op elkaar aan. Dit is individuele energie voor kracht en zelfredzaamheid, geen maat voor nabijheid. Samen kunnen jullie je scherp en heel bekwaam voelen.";

const NL_TRIAD_COMPOSITE =
  "In deze verbinding komen Poorten 10, 20 en 34 samen tussen jullie, ook al draagt geen van beiden ze alle drie alleen. Wie je bent, hoe je dat uitspreekt en de drang om te handelen sluiten bij jullie twee mooi op elkaar aan. Dit is individuele energie voor kracht en zelfredzaamheid, geen maat voor nabijheid. Samen kunnen jullie je scherp en heel bekwaam voelen.";

function triadVariant(detail: string | null | undefined): "cross" | "composite" {
  const raw = (detail || "").toLowerCase();
  if (raw.includes("composite")) return "composite";
  return "cross";
}

export function nlSoulBadgeCopy(
  id: string,
  detail?: string | null,
): SoulBadgeCopy | undefined {
  const base = NL_BADGE_COPY[id];
  if (!base) return undefined;
  if (id === "integration_triad") {
    const variant = triadVariant(detail);
    return {
      label: base.label,
      description: variant === "composite" ? NL_TRIAD_COMPOSITE : NL_TRIAD_CROSS,
      detail:
        variant === "composite"
          ? "Gezamenlijke triade"
          : "Poort 10 ontmoet 20-34 over het paar",
    };
  }
  if ((id === "mirror_gates" || id === "mutual_split_bridge") && detail && detail.trim()) {
    return { ...base, detail: detail.trim() };
  }
  return base;
}
