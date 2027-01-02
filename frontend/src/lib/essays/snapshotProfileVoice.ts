/**
 * Snapshot Profile line briefs are one short takeaway per line.
 * English and Dutch only. Retired de/fr/es resolve to the English briefs.
 * Names are inserted with a function replacer so "$&" stays literal.
 */
import type { DisplayLocale } from "@/lib/hdCore";
import { resolveHdCopy } from "@/lib/essays/resolveHdCopy";
import { snapshotProfileOtherLine } from "@/lib/essays/snapshotOtherPersonCopy";

type LineNo = 1 | 2 | 3 | 4 | 5 | 6;
type LeadLocale = "en" | "nl" | "es";

/** Complete Snap brief for that line (self). Not spliced onto PROFILE_LINES.brief. */
export const PROFILE_LEAD_SELF: Record<LeadLocale, Record<LineNo, string>> = {
  en: {
    1: "You like a solid base: you research, study, and feel sure before you trust the ground.",
    2: "You have natural gifts people notice. You need time alone, and you do better when you are invited, not pushed.",
    3: "You learn by trying, including when something does not work, and you update the plan from what actually happened.",
    4: "Doors open through people you already know. Your influence travels through friends and colleagues, not cold outreach.",
    5: "People often come to you for a practical fix. Be clear about which problems are actually yours to take on.",
    6: "You grow in chapters: try, step back, then live what you have learned, and become an example over time.",
  },
  nl: {
    1: "Je houdt van een stevige basis: je onderzoekt, studeert, en voelt je zeker voordat je de grond vertrouwt.",
    2: "Je hebt natuurlijke gaven die mensen opmerken. Je hebt tijd alleen nodig, en het gaat beter als je wordt uitgenodigd, niet geduwd.",
    3: "Je leert door te proberen, ook als iets niet lukt, en je past het plan aan op wat er echt gebeurde.",
    4: "Deuren gaan open via mensen die je al kent. Je invloed reist via vrienden en collega’s, niet via koud benaderen.",
    5: "Mensen komen vaak naar je toe voor een praktische oplossing. Wees helder over welke problemen echt van jou zijn om op te pakken.",
    6: "Je groeit in hoofdstukken: proberen, een stap terug, en dan leven wat je hebt geleerd, en met de tijd een voorbeeld worden.",
  },
  es: {
    "1": "Prefieres una base firme: investigas, estudias y necesitas sentir seguridad antes de confiar en el terreno.",
    "2": "Tienes dones naturales que las demás personas notan. Necesitas tiempo en soledad y fluyes mejor cuando llega una invitación, no bajo presión.",
    "3": "Aprendes probando, incluso cuando algo falla; luego ajustas el plan según lo que ocurrió de verdad.",
    "4": "Las puertas se abren mediante personas que ya conoces. Tu influencia viaja a través de amistades y colegas, no por contactos en frío.",
    "5": "La gente suele acudir a ti buscando una solución práctica. Ten claridad sobre qué problemas te toca asumir de verdad.",
    "6": "Creces por etapas: primero pruebas, luego tomas distancia y después vives lo aprendido hasta convertirte en un ejemplo con el tiempo."
  },
};

/** Complete Snap brief for that line (other). `{name}` is inserted by the caller. */
export const PROFILE_LEAD_OTHER: Record<LeadLocale, Record<LineNo, string>> = {
  en: {
    1: "{name} likes a solid base: research, study, and feeling sure before trusting the ground.",
    2: "{name} has natural gifts people notice, needs time alone, and does better when invited, not pushed.",
    3: "{name} learns by trying, including when something does not work, and updates the plan from what actually happened.",
    4: "Doors open for {name} through people they already know. Influence travels through friends and colleagues, not cold outreach.",
    5: "People often come to {name} for a practical fix. It helps to be clear about which problems are actually theirs to take on.",
    6: "{name} grows in chapters: try, step back, then live what has been learned, and becomes an example over time.",
  },
  nl: {
    1: "{name} houdt van een stevige basis: onderzoeken, studeren, en zich zeker voelen voordat de grond wordt vertrouwd.",
    2: "{name} heeft natuurlijke gaven die mensen opmerken, heeft tijd alleen nodig, en het gaat beter als {name} wordt uitgenodigd, niet geduwd.",
    3: "{name} leert door te proberen, ook als iets niet lukt, en past het plan aan op wat er echt gebeurde.",
    4: "Voor {name} gaan deuren open via mensen die {name} al kent. Invloed reist via vrienden en collega’s, niet via koud benaderen.",
    5: "Mensen komen vaak naar {name} voor een praktische oplossing. Het helpt om helder te zijn over welke problemen echt van {name} zijn om op te pakken.",
    6: "{name} groeit in hoofdstukken: proberen, een stap terug, en dan leven wat is geleerd, en wordt met de tijd een voorbeeld.",
  },
  es: {
    "1": "{name} prefiere una base firme: investigar, estudiar y sentir seguridad antes de confiar en el terreno.",
    "2": "{name} tiene dones naturales que se notan enseguida; necesita tiempo en soledad y fluye mejor con invitación que bajo presión.",
    "3": "{name} aprende probando, incluso cuando algo falla; luego ajusta el plan según lo que ocurrió de verdad.",
    "4": "Las puertas se abren para {name} mediante personas que ya conoce. Su influencia viaja a través de amistades y colegas, no por contactos en frío.",
    "5": "La gente suele acudir a {name} buscando una solución práctica. Ayuda tener claridad sobre qué problemas le toca asumir de verdad.",
    "6": "{name} crece por etapas: primero prueba, luego toma distancia y después vive lo aprendido hasta convertirse en un ejemplo con el tiempo."
  },
};

function leadLocale(locale: DisplayLocale): LeadLocale {
  if (locale === "es") return "es";
  return locale === "nl" ? "nl" : "en";
}

function insertName(template: string, name: string): string {
  return template.replaceAll("{name}", () => name);
}

/** Keep the section label and replace the brief with the short takeaway. */
function withBrief(sectionLine: string, brief: string): string {
  const colon = sectionLine.indexOf(": ");
  if (colon < 0) return sectionLine;
  return `${sectionLine.slice(0, colon + 2)}${brief}`;
}

export function snapshotProfileLine(profile: string, locale: DisplayLocale, name?: string): string {
  const active = leadLocale(locale);
  const match = /^(\d)\s*\/\s*(\d)$/.exec(profile.trim());
  if (!match) {
    if (!name) return resolveHdCopy(active).profilePlainLine(profile);
    return insertName(snapshotProfileOtherLine(profile, active, "{name}"), name);
  }

  if (name) {
    return insertName(snapshotProfileOtherLine(profile, active, "{name}"), name);
  }

  const outward = Number(match[1]) as LineNo;
  const underneath = Number(match[2]) as LineNo;
  const briefs = PROFILE_LEAD_SELF[active];
  const parts = resolveHdCopy(active).profilePlainLine(profile).split("\n\n");
  if (parts.length >= 3 && briefs[outward] && briefs[underneath]) {
    parts[1] = withBrief(parts[1], briefs[outward]);
    parts[2] = withBrief(parts[2], briefs[underneath]);
  }
  return parts.join("\n\n");
}
