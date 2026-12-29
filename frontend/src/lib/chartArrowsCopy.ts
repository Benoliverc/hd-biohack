/**
 * Beginner-first EN/NL cues and practical try-this tips for the 4 Variable Arrows.
 * Feature names and value names stay English in every locale. Dutch uses je/jij.
 * Uses type-only imports so pure Node 22 assertions can import this file directly.
 */
import type { DigestionName, MotivationName, PerspectiveName } from "@/lib/chartVariables";
import type { EnvironmentName } from "@/lib/essays/snapshotEnvironmentCopy";

export type ArrowMicroCopy = {
  cue: string;
  tryThis: string;
};

type LocalizedArrowCopy = {
  en: ArrowMicroCopy;
  nl: ArrowMicroCopy;
};

export const DIGESTION_ARROW_COPY: Record<DigestionName, LocalizedArrowCopy> = {
  Appetite: {
    en: {
      cue: "Simple, one thing at a time",
      tryThis: "Keep one meal or work input unmixed today and notice how clear the mind feels afterward.",
    },
    nl: {
      cue: "Simpel, één ding tegelijk",
      tryThis: "Houd vandaag één maaltijd of werkblok ongemengd en let op hoe helder je hoofd daarna voelt.",
    },
  },
  Taste: {
    en: {
      cue: "Light variety, small samples",
      tryThis: "Sample a few small portions or options today before committing to one full plate.",
    },
    nl: {
      cue: "Lichte variatie, kleine proefjes",
      tryThis: "Proef vandaag een paar kleine opties voordat je kiest voor één vaste keuze.",
    },
  },
  Thirst: {
    en: {
      cue: "Warm, liquid, in motion",
      tryThis: "Drink warm water or tea before meals and notice how quickly focus settles.",
    },
    nl: {
      cue: "Warm, vloeibaar, in beweging",
      tryThis: "Drink warm water of thee voor je eet en merk hoe snel je focus landt.",
    },
  },
  Touch: {
    en: {
      cue: "Calm space, zero rush",
      tryThis: "Eat or read one step away from loud alerts and notice how much easier it lands.",
    },
    nl: {
      cue: "Rustige plek, geen haast",
      tryThis: "Eet of lees één keer zonder meldingen in de buurt en voel hoeveel makkelijker het landt.",
    },
  },
  Sound: {
    en: {
      cue: "Right room sound and hum",
      tryThis: "Match today's sound to the task: gentle buzz for focus, or steady quiet if noise grates.",
    },
    nl: {
      cue: "Juiste geluid en ritme",
      tryThis: "Stem het geluid af op wat je doet: lichte ruis voor focus, of rust als lawaai schuurt.",
    },
  },
  Light: {
    en: {
      cue: "Bright, direct daylight",
      tryThis: "Take the first main meal or thinking block beside a bright window or outdoors.",
    },
    nl: {
      cue: "Helder, direct daglicht",
      tryThis: "Doe je eerste grote maaltijd of denkblok naast een licht raam of even buiten.",
    },
  },
};

export const ENVIRONMENT_ARROW_COPY: Record<EnvironmentName, LocalizedArrowCopy> = {
  Caves: {
    en: {
      cue: "Cozy, contained, own door",
      tryThis: "Take one focused block in a closed corner with your back to a wall.",
    },
    nl: {
      cue: "Geborgen, eigen deur",
      tryThis: "Plan één focusblok in een rustige hoek met je rug naar de muur.",
    },
  },
  Markets: {
    en: {
      cue: "Lively buzz and exchange",
      tryThis: "Spend an hour somewhere ideas, people, or goods circulate, then head home to rest.",
    },
    nl: {
      cue: "Levendig verkeer en uitwisseling",
      tryThis: "Breng een uur door op een plek met mensen en beweging, en kom daarna thuis tot rust.",
    },
  },
  Workshops: {
    en: {
      cue: "Warm, hands-on, lived-in",
      tryThis: "Work from an informal room where things are actively made rather than a stiff office.",
    },
    nl: {
      cue: "Warm, informeel, in gebruik",
      tryThis: "Werk in een ontspannen ruimte waar dingen worden gemaakt in plaats van een stijve kamer.",
    },
  },
  Mountains: {
    en: {
      cue: "Height, air, wide view",
      tryThis: "Climb to a higher floor, overlook, or balcony for one clear decision session.",
    },
    nl: {
      cue: "Hoogte, lucht, vrij zicht",
      tryThis: "Zoek voor één belangrijke keuze een hogere verdieping of plek met ruim uitzicht op.",
    },
  },
  Valleys: {
    en: {
      cue: "Low, busy ground floor",
      tryThis: "Do one working block on a ground floor where footsteps and street life drift past.",
    },
    nl: {
      cue: "Lage, levendige begane grond",
      tryThis: "Doe één werkblok beneden waar mensen en geluiden rustig langskomen.",
    },
  },
  Shores: {
    en: {
      cue: "Edge, threshold, near water",
      tryThis: "Sit by a window edge, doorway, or waterfront where two spaces meet.",
    },
    nl: {
      cue: "Rand, drempel, bij water",
      tryThis: "Ga bij een raam, rand van een kamer of het water zitten waar twee werelden raken.",
    },
  },
};

export const PERSPECTIVE_ARROW_COPY: Record<PerspectiveName, LocalizedArrowCopy> = {
  Personal: {
    en: {
      cue: "Starts from direct life",
      tryThis: "Write down what actually happened to you before comparing with anyone else's frame.",
    },
    nl: {
      cue: "Begint bij eigen ervaring",
      tryThis: "Schrijf eerst op wat jij echt meemaakte voordat je naar het verhaal van een ander kijkt.",
    },
  },
  Possibility: {
    en: {
      cue: "Spots what could open next",
      tryThis: "List two unexpected paths before locking onto the first obvious option.",
    },
    nl: {
      cue: "Ziet wat nog open ligt",
      tryThis: "Noem twee onverwachte opties voordat je vastklikt op het eerste voor de hand liggende plan.",
    },
  },
  Power: {
    en: {
      cue: "Reads who holds the room",
      tryThis: "Before a group call, notice who actually shapes the decision.",
    },
    nl: {
      cue: "Ziet wie invloed draagt",
      tryThis: "Let voor een groepsgesprek eens op wie echt richting geeft aan de beslissing.",
    },
  },
  Wanting: {
    en: {
      cue: "Tracks honest desire",
      tryThis: "Ask plainly what each side actually wants so the real stakes stay visible.",
    },
    nl: {
      cue: "Ziet echt verlangen",
      tryThis: "Vraag helder wat iedereen echt wil, zodat er niets onder tafel blijft liggen.",
    },
  },
  Probability: {
    en: {
      cue: "Weighs realistic odds",
      tryThis: "Sketch the most likely outcome alongside the dream outcome before saying yes.",
    },
    nl: {
      cue: "Weegt eerlijke kansen",
      tryThis: "Zet de meest waarschijnlijke uitkomst naast het ideaalbeeld voordat je ja zegt.",
    },
  },
  Communion: {
    en: {
      cue: "Sees the shared bond",
      tryThis: "Notice what shifts between people in the room, not only each person alone.",
    },
    nl: {
      cue: "Ziet wat tussen mensen leeft",
      tryThis: "Let op wat er tussen mensen verandert, niet alleen op elk individu apart.",
    },
  },
};

export const MOTIVATION_ARROW_COPY: Record<MotivationName, LocalizedArrowCopy> = {
  Fear: {
    en: {
      cue: "Spots risk to prepare",
      tryThis: "Name one realistic snag calmly and pair it with one simple safeguard.",
    },
    nl: {
      cue: "Ziet risico om te plannen",
      tryThis: "Benoem rustig één realistisch risico en koppel er één simpele voorzorg aan.",
    },
  },
  Hope: {
    en: {
      cue: "Pulled by a better future",
      tryThis: "Keep one clear picture of what gets better on the desk while handling dull steps.",
    },
    nl: {
      cue: "Getrokken door vooruitzicht",
      tryThis: "Houd één concreet beeld van wat beter wordt voor ogen tijdens saaie tussenstappen.",
    },
  },
  Desire: {
    en: {
      cue: "Pulled by what you truly want",
      tryThis: "Drop one obligation this week that has zero genuine want behind it.",
    },
    nl: {
      cue: "Getrokken door echt verlangen",
      tryThis: "Schrap deze week één verplichting waar nul echt verlangen achter zit.",
    },
  },
  Need: {
    en: {
      cue: "Moves for what is essential",
      tryThis: "Circle the one truly necessary item on today's list and treat the rest as optional.",
    },
    nl: {
      cue: "Beweegt voor wat nodig is",
      tryThis: "Omcirkel het ene echte must-do van vandaag en zie de rest als optioneel.",
    },
  },
  Guilt: {
    en: {
      cue: "Corrects what feels off",
      tryThis: "Pick one small unfinished fix to make right, then close the mental loop.",
    },
    nl: {
      cue: "Herstelt wat niet klopt",
      tryThis: "Kies één klein onaf ding om recht te zetten en sluit de gedachte daarna af.",
    },
  },
  Innocence: {
    en: {
      cue: "Clean, unforced motive",
      tryThis: "Check whether a plan feels simple and clear before stacking extra reasons onto it.",
    },
    nl: {
      cue: "Schoon, ongedwongen motief",
      tryThis: "Voel even of een plan simpel en helder blijft zonder extra redenen op te stapelen.",
    },
  },
};

/** Remove a redundant leading "Thirst: " / "Caves: " prefix so the footer body reads smoothly. */
export function stripVariableLeadPrefix(text: string, valueName: string): string {
  const trimmed = text.trim();
  if (!trimmed || !valueName) return trimmed;
  const escaped = valueName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = trimmed.replace(new RegExp(`^${escaped}\\s*:\\s*`, "i"), "");
  if (!stripped) return trimmed;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}
