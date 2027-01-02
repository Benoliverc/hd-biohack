/**
 * Spanish badge copy overrides for the Soul pair card.
 * Labels, descriptions, and chart-term footers stay on the frontend.
 */

import type { SoulBadgeCopy } from "./enBadgeDescriptions";

const ES_BADGE_COPY: Record<string, SoulBadgeCopy> = {
  mutual_split_bridge: {
    label: "Unen los espacios entre sí",
    description: "Por separado, cada persona tiene Definición partida: islas de energía que no se conectan del todo por cuenta propia. En conjunto, las Puertas colgantes se completan entre ambas cartas y la carta compuesta pasa a ser de Definición simple. Compartir la misma aura puede resultar muy clarificador porque el circuito se cierra. Sal de la habitación o de la llamada de vez en cuando, para que cada persona siga reconociendo su carta individual.",
    detail: "Partida + Partida, Simple en conjunto",
  },
  shared_compass: {
    label: "Una dirección compartida",
    description: "Ninguna de las dos personas tiene un Centro G definido por cuenta propia, así que el sentido de quién eres y hacia dónde vas puede sentirse abierto o moldeado por las personas y los lugares del entorno. En conjunto, el Centro G se define y comparten una dirección y un sentido de pertenencia que ninguna de las dos partes sostiene con constancia por separado. El riesgo aparece si \"quién soy\" empieza a depender del vínculo.",
    detail: "G abierto + G abierto, G definido en conjunto",
  },
  intimacy_lock: {
    label: "La cercanía tiene mucha fuerza",
    description: "Cada persona sostiene una mitad del Canal 59-6, así que al coincidir se cierra el canal de la intimidad. Esto puede traer calor, impulso creativo y sensibilidad frente al rechazo. Expresa en voz alta el consentimiento y la necesidad de descanso, sin tratar esa conexión como un permiso permanente.",
    detail: "Intimidad electromagnética, Canal 59-6",
  },
  integration_triad: {
    label: "Identidad, voz e impulso se conectan",
    description: "Quién eres, cómo lo expresas y el impulso de actuar se enlazan entre ambas cartas. Se trata de energía individual orientada al empoderamiento y la capacidad de acción, no de una medida de cercanía. Al coincidir, es fácil sentir gran claridad y capacidad de acción.",
    detail: "La Puerta 10 conecta con 20-34 entre ambas cartas",
  },
  tribal_bond: {
    label: "Cuidan las necesidades mutuas",
    description: "Ambas cartas ya llevan el canal completo de compañerismo, el Canal 19-49. El confort, la comida y preguntar si todo está bien entre las dos personas puede fluir con naturalidad. Apóyate en el cuidado práctico cuando baje el ánimo y evita convertir cada necesidad en una conversación eterna.",
    detail: "Canal 19-49, compañerismo",
  },
  mirror_gates: {
    label: "Comparten los mismos temas abiertos",
    description: "Comparten Puertas colgantes en centros que están abiertos en ambas cartas. Eso puede sentirse como reconocimiento inmediato y, a la vez, amplificar los mismos temas de condicionamiento. Usa las puertas indicadas como espejos: pregúntate a quién pertenece esa historia antes de entrar en una espiral.",
    detail: "Puertas colgantes compartidas",
  },
  composite_8_1: {
    label: "Casi todo está encendido",
    description: "Al coincidir, ocho de los nueve centros quedan definidos en la carta compuesta, así que solo uno permanece abierto. Un centro puede estar abierto en cada carta individual y aun así definirse al encontrarse. Ese único centro abierto es por donde puede liberarse la presión, por lo que no conviene tratar el vínculo como toda tu identidad. Aquí es donde más vale planear pausas: reserva tiempo por separado para que ese espacio abierto siga libre.",
    detail: "8 definidos, 1 abierto",
  },
  composite_9_0: {
    label: "Todo está encendido",
    description: "Al coincidir, los nueve centros quedan definidos en la carta compuesta. Incluso un centro abierto en ambas cartas individuales puede definirse al encontrarse. No conviertas el vínculo en toda tu identidad. Aquí es clave planear descansos: conserva tiempo por separado para que cada persona mantenga su propio ritmo.",
    detail: "9 definidos, 0 abiertos",
  },
};

const ES_TRIAD_CROSS = "En este vínculo, una parte aporta la Puerta 10 y la otra aporta las Puertas 20 y 34. Quién eres, cómo lo expresas y el impulso de actuar se enlazan entre ambas cartas. Se trata de energía individual orientada al empoderamiento y la capacidad de acción, no de una medida de cercanía. Al coincidir, es fácil sentir gran claridad y capacidad de acción.";

const ES_TRIAD_COMPOSITE = "En este vínculo, las Puertas 10, 20 y 34 se reúnen entre ambas cartas, aunque ninguna de las dos partes sostenga las tres por cuenta propia. Quién eres, cómo lo expresas y el impulso de actuar se enlazan entre ambas cartas. Se trata de energía individual orientada al empoderamiento y la capacidad de acción, no de una medida de cercanía. Al coincidir, es fácil sentir gran claridad y capacidad de acción.";

function triadVariant(detail: string | null | undefined): "cross" | "composite" {
  const raw = (detail || "").toLowerCase();
  if (raw.includes("composite")) return "composite";
  return "cross";
}

export function esSoulBadgeCopy(
  id: string,
  detail?: string | null,
): SoulBadgeCopy | undefined {
  const base = ES_BADGE_COPY[id];
  if (!base) return undefined;
  if (id === "integration_triad") {
    const variant = triadVariant(detail);
    return {
      label: base.label,
      description: variant === "composite" ? ES_TRIAD_COMPOSITE : ES_TRIAD_CROSS,
      detail:
        variant === "composite"
          ? "Tríada compuesta"
          : "La Puerta 10 conecta con 20-34 entre ambas cartas",
    };
  }
  if ((id === "mirror_gates" || id === "mutual_split_bridge") && detail && detail.trim()) {
    return { ...base, detail: detail.trim() };
  }
  return base;
}
