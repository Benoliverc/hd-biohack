/**
 * Dutch badge copy overrides for the Soul pair card.
 * Labels, descriptions, and chart-term footers stay on the frontend.
 */

import type { SoulBadgeCopy } from "./enBadgeDescriptions";

const NL_BADGE_COPY: Record<string, SoulBadgeCopy> = {
  mutual_split_bridge: {
    label: "Jullie sluiten elkaars gaten",
    description:
      "Apart draait ieder van jullie Gespleten definitie: eilanden van energie die vanzelf niet helemaal verbinden. Samen ronden hangende poorten over het paar af en wordt het gezamenlijk Enkelvoudige definitie. Tijd in dezelfde aura kan verhelderend voelen omdat het circuit sluit. Verlaat de ruimte of het gesprek af en toe, zodat ieder het eigen chart weer herinnert.",
    detail: "Gespleten + Gespleten, samen Enkelvoudig",
  },
  shared_compass: {
    label: "Een gedeelde richting",
    description:
      'Geen van jullie heeft alleen een gedefinieerd G-centrum, dus je gevoel van wie je bent en waar je naartoe gaat kan open voelen, of gevormd door de mensen en plekken om je heen. Samen wordt het G-centrum gedefinieerd, en delen jullie een richting en een gevoel van plek dat geen van jullie alleen stabiel vasthoudt. Het wordt riskant als "wie ik ben" van het paar gaat afhangen.',
    detail: "Open G + Open G, samen gedefinieerd G",
  },
  intimacy_lock: {
    label: "Nabijheid loopt hier sterk",
    description:
      "Ieder van jullie draagt een helft van Kanaal 59-6, dus samen sluit het intimiteitskanaal. Dat kan hitte, creatieve lading en een dunne huid rond afwijzing geven. Benoem toestemming en herstel hardop, en behandel de sluiting niet als blijvende toestemming.",
    detail: "Elektromagnetische intimiteit, Kanaal 59-6",
  },
  integration_triad: {
    label: "Identiteit, stem en drang sluiten aan",
    description:
      "Wie je bent, hoe je dat uitdrukt en de drang om te handelen sluiten over jullie twee aan. Dit is Individuele energie voor empowerment en bekwaamheid, geen maat voor nabijheid. Samen kunnen jullie je zeer bekwaam en alert voelen.",
    detail: "Poort 10 ontmoet 20-34 over het paar",
  },
  tribal_bond: {
    label: "Jullie letten op elkaars behoeften",
    description:
      "Jullie dragen allebei al het volle gedeeld kanaal, Kanaal 19-49. Comfort, eten en checken of het goed zit tussen jullie kan natuurlijk voelen. Leun op praktische zorg als de stemming zakt, en maak van elke behoefte geen lang gesprek.",
    detail: "Kanaal 19-49, gedeeld",
  },
  mirror_gates: {
    label: "Jullie delen dezelfde open thema's",
    description:
      "Jullie delen hangende poorten in centra die voor jullie allebei open zijn. Dat kan voelen als directe herkenning, en het kan dezelfde conditioneringsthema's ook versterken. Gebruik de genoemde poorten als spiegels: vraag wiens verhaal loopt voordat jullie allebei spiralen.",
    detail: "Gedeelde hangende poorten",
  },
  composite_8_1: {
    label: "Bijna alles staat aan",
    description:
      "Als jullie samen zijn, zijn acht van de negen centra in het paar gedefinieerd, dus blijft er maar één open. Een centrum kan in jullie eigen charts open zijn en toch definiëren wanneer jullie elkaar ontmoeten. Dat ene open centrum is waar druk kan wegvloeien, dus behandel de band niet als je hele identiteit. Dit is de plek om rust te plannen: houd wat tijd apart, zodat die open ruimte open blijft.",
    detail: "8 gedefinieerd, 1 open",
  },
  composite_9_0: {
    label: "Alles staat aan",
    description:
      "Als jullie samen zijn, zijn alle negen centers in het paar gedefinieerd. Een centrum dat in jullie eigen charts voor allebei open blijft, kan toch definiëren wanneer jullie elkaar ontmoeten. Behandel de band niet als je hele identiteit. Dit is de plek om rust te plannen: houd wat tijd apart, zodat ieder nog een eigen ritme heeft.",
    detail: "9 gedefinieerd, 0 open",
  },
};

const NL_TRIAD_CROSS =
  "In dit paar brengt de een Poort 10 en de ander Poorten 20 en 34. Wie je bent, hoe je dat uitdrukt en de drang om te handelen sluiten over jullie twee aan. Dit is Individuele energie voor empowerment en bekwaamheid, geen maat voor nabijheid. Samen kunnen jullie je zeer bekwaam en alert voelen.";

const NL_TRIAD_COMPOSITE =
  "In dit paar komen Poorten 10, 20 en 34 samen over jullie twee, ook al draagt geen van jullie alle drie alleen. Wie je bent, hoe je dat uitdrukt en de drang om te handelen sluiten over jullie twee aan. Dit is Individuele energie voor empowerment en bekwaamheid, geen maat voor nabijheid. Samen kunnen jullie je zeer bekwaam en alert voelen.";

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
