/**
 * Beginner-first EN/NL cues, self try-this tips, and third-person with-them tips for the 4 Variable Arrows.
 * Feature names and value names stay English in every locale. Dutch uses je/jij (never u/uw) for self copy,
 * and strictly third-person phrasing with {name} for withThem copy.
 * Uses type-only imports so pure Node 22 assertions can import this file directly.
 */
import type { DigestionName, MotivationName, PerspectiveName } from "@/lib/chartVariables";
import type { EnvironmentName } from "@/lib/essays/snapshotEnvironmentCopy";

export type ArrowMicroCopy = {
  cue: string;
  tryThis: string;
  withThem: string;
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
      withThem: "Keep shared plans sequential with {name}: finish one topic before bringing in the next.",
    },
    nl: {
      cue: "Simpel, één ding tegelijk",
      tryThis: "Houd vandaag één maaltijd of werkblok ongemengd en let op hoe helder je hoofd daarna voelt.",
      withThem: "Houd plannen met {name} op volgorde: rond één onderwerp af voordat het volgende komt.",
    },
  },
  Taste: {
    en: {
      cue: "Light variety, small samples",
      tryThis: "Sample a few small portions or options today before committing to one full plate.",
      withThem: "Offer {name} a couple of small options to test rather than locking into one fixed plan.",
    },
    nl: {
      cue: "Lichte variatie, kleine proefjes",
      tryThis: "Proef vandaag een paar kleine opties voordat je kiest voor één vaste keuze.",
      withThem: "Bied {name} een paar kleine opties aan om te testen in plaats van één vast plan.",
    },
  },
  Thirst: {
    en: {
      cue: "Warm, liquid, in motion",
      tryThis: "Drink warm water or tea before meals and notice how quickly focus settles.",
      withThem: "Meet {name} somewhere warm and lightly moving over coffee or tea rather than a cold, flat room.",
    },
    nl: {
      cue: "Warm, vloeibaar, in beweging",
      tryThis: "Drink warm water of thee voor je eet en merk hoe snel je focus landt.",
      withThem: "Spreek met {name} af op een warme, levendige plek met thee of koffie in plaats van een koele ruimte.",
    },
  },
  Touch: {
    en: {
      cue: "Calm space, zero rush",
      tryThis: "Eat or read one step away from loud alerts and notice how much easier it lands.",
      withThem: "Keep meals and big talks with {name} unhurried, phone-free, and calm.",
    },
    nl: {
      cue: "Rustige plek, geen haast",
      tryThis: "Eet of lees één keer zonder meldingen in de buurt en voel hoeveel makkelijker het landt.",
      withThem: "Houd maaltijden en grote gesprekken met {name} rustig, zonder haast en zonder schermen.",
    },
  },
  Sound: {
    en: {
      cue: "Right room sound and hum",
      tryThis: "Match today's sound to the task: gentle buzz for focus, or steady quiet if noise grates.",
      withThem: "Ask which room sound helps {name} settle before choosing a noisy cafe or dead-quiet table.",
    },
    nl: {
      cue: "Juiste geluid en ritme",
      tryThis: "Stem het geluid af op wat je doet: lichte ruis voor focus, of rust als lawaai schuurt.",
      withThem: "Stem de geluidsplek even af met {name} voordat een druk café of stille tafel wordt gekozen.",
    },
  },
  Light: {
    en: {
      cue: "Bright, direct daylight",
      tryThis: "Take the first main meal or thinking block beside a bright window or outdoors.",
      withThem: "Pick bright daylight tables or outdoor walks when spending focused time with {name}.",
    },
    nl: {
      cue: "Helder, direct daglicht",
      tryThis: "Doe je eerste grote maaltijd of denkblok naast een licht raam of even buiten.",
      withThem: "Kies een lichte plek bij het raam of een wandeling buiten voor goede tijd met {name}.",
    },
  },
};

export const ENVIRONMENT_ARROW_COPY: Record<EnvironmentName, LocalizedArrowCopy> = {
  Caves: {
    en: {
      cue: "Cozy, contained, own door",
      tryThis: "Take one focused block in a closed corner with your back to a wall.",
      withThem: "Give {name} a cozy corner or quiet room with a door rather than an exposed middle table.",
    },
    nl: {
      cue: "Geborgen, eigen deur",
      tryThis: "Plan één focusblok in een rustige hoek met je rug naar de muur.",
      withThem: "Geef {name} een beschutte hoek of rustige kamer in plaats van een open tafel middenin.",
    },
  },
  Markets: {
    en: {
      cue: "Lively buzz and exchange",
      tryThis: "Spend an hour somewhere ideas, people, or goods circulate, then head home to rest.",
      withThem: "Meet {name} where life and conversation buzz, then let {name} wind down back home.",
    },
    nl: {
      cue: "Levendig verkeer en uitwisseling",
      tryThis: "Breng een uur door op een plek met mensen en beweging, en kom daarna thuis tot rust.",
      withThem: "Spreek met {name} af op een levendige plek vol uitwisseling en geef daarna ruimte om thuis te landen.",
    },
  },
  Workshops: {
    en: {
      cue: "Warm, hands-on, lived-in",
      tryThis: "Work from an informal room where things are actively made rather than a stiff office.",
      withThem: "Invite {name} into relaxed, lived-in spaces instead of stiff, overly formal venues.",
    },
    nl: {
      cue: "Warm, informeel, in gebruik",
      tryThis: "Werk in een ontspannen ruimte waar dingen worden gemaakt in plaats van een stijve kamer.",
      withThem: "Nodig {name} uit op een warme, informele plek in plaats van een stijve, formele ruimte.",
    },
  },
  Mountains: {
    en: {
      cue: "Height, air, wide view",
      tryThis: "Climb to a higher floor, overlook, or balcony for one clear decision session.",
      withThem: "Choose spots with fresh air, height, or a wide view when talking big ideas with {name}.",
    },
    nl: {
      cue: "Hoogte, lucht, vrij zicht",
      tryThis: "Zoek voor één belangrijke keuze een hogere verdieping of plek met ruim uitzicht op.",
      withThem: "Kies een plek met frisse lucht en ruim uitzicht voor grote gesprekken met {name}.",
    },
  },
  Valleys: {
    en: {
      cue: "Low, busy ground floor",
      tryThis: "Do one working block on a ground floor where footsteps and street life drift past.",
      withThem: "Meet {name} on ground level near foot traffic or a courtyard rather than tucked high away.",
    },
    nl: {
      cue: "Lage, levendige begane grond",
      tryThis: "Doe één werkblok beneden waar mensen en geluiden rustig langskomen.",
      withThem: "Spreek met {name} af op de begane grond of bij een levendige straat in plaats van hoog afgelegen.",
    },
  },
  Shores: {
    en: {
      cue: "Edge, threshold, near water",
      tryThis: "Sit by a window edge, doorway, or waterfront where two spaces meet.",
      withThem: "Head near water, a terrace edge, or a window seat so {name} feels both open air and shelter.",
    },
    nl: {
      cue: "Rand, drempel, bij water",
      tryThis: "Ga bij een raam, rand van een kamer of het water zitten waar twee werelden raken.",
      withThem: "Zoek met {name} water, een terrasrand of een raamplek op waar binnen en buiten raken.",
    },
  },
};

export const PERSPECTIVE_ARROW_COPY: Record<PerspectiveName, LocalizedArrowCopy> = {
  Personal: {
    en: {
      cue: "Starts from direct life",
      tryThis: "Write down what actually happened to you before comparing with anyone else's frame.",
      withThem: "Let {name} start from direct personal experience before layering in outside opinions.",
    },
    nl: {
      cue: "Begint bij eigen ervaring",
      tryThis: "Schrijf eerst op wat jij echt meemaakte voordat je naar het verhaal van een ander kijkt.",
      withThem: "Laat {name} eerst vanuit eigen ervaring spreken voordat externe meningen erbij komen.",
    },
  },
  Possibility: {
    en: {
      cue: "Spots what could open next",
      tryThis: "List two unexpected paths before locking onto the first obvious option.",
      withThem: "Brainstorm what could still open up with {name} instead of closing the conversation too early.",
    },
    nl: {
      cue: "Ziet wat nog open ligt",
      tryThis: "Noem twee onverwachte opties voordat je vastklikt op het eerste voor de hand liggende plan.",
      withThem: "Verken met {name} wat nog mogelijk is in plaats van het gesprek te snel dicht te timmeren.",
    },
  },
  Power: {
    en: {
      cue: "Reads who holds the room",
      tryThis: "Before a group call, notice who actually shapes the decision.",
      withThem: "Be transparent with {name} about who decides and where real influence sits in the plan.",
    },
    nl: {
      cue: "Ziet wie invloed draagt",
      tryThis: "Let voor een groepsgesprek eens op wie echt richting geeft aan de beslissing.",
      withThem: "Wees open naar {name} over wie beslist en waar de echte invloed in het plan ligt.",
    },
  },
  Wanting: {
    en: {
      cue: "Tracks honest desire",
      tryThis: "Ask plainly what each side actually wants so the real stakes stay visible.",
      withThem: "Name honest wants openly around {name} rather than hiding behind polite hints.",
    },
    nl: {
      cue: "Ziet echt verlangen",
      tryThis: "Vraag helder wat iedereen echt wil, zodat er niets onder tafel blijft liggen.",
      withThem: "Benoem eerlijke wensen open naar {name} in plaats van ze achter beleefde hints te verbergen.",
    },
  },
  Probability: {
    en: {
      cue: "Weighs realistic odds",
      tryThis: "Sketch the most likely outcome alongside the dream outcome before saying yes.",
      withThem: "Share realistic odds and clear expectations alongside big ideas when planning with {name}.",
    },
    nl: {
      cue: "Weegt eerlijke kansen",
      tryThis: "Zet de meest waarschijnlijke uitkomst naast het ideaalbeeld voordat je ja zegt.",
      withThem: "Deel naast grote plannen ook realistische kansen en verwachtingen met {name}.",
    },
  },
  Communion: {
    en: {
      cue: "Sees the shared bond",
      tryThis: "Notice what shifts between people in the room, not only each person alone.",
      withThem: "Include how a decision affects the shared group bond, not only solo logic, when talking with {name}.",
    },
    nl: {
      cue: "Ziet wat tussen mensen leeft",
      tryThis: "Let op wat er tussen mensen verandert, niet alleen op elk individu apart.",
      withThem: "Neem met {name} mee wat een keuze doet met de onderlinge band, niet alleen met losse logica.",
    },
  },
};

export const MOTIVATION_ARROW_COPY: Record<MotivationName, LocalizedArrowCopy> = {
  Fear: {
    en: {
      cue: "Spots risk to prepare",
      tryThis: "Name one realistic snag calmly and pair it with one simple safeguard.",
      withThem: "Treat {name}'s cautions as smart preparation rather than dismissing them as negativity.",
    },
    nl: {
      cue: "Ziet risico om te plannen",
      tryThis: "Benoem rustig één realistisch risico en koppel er één simpele voorzorg aan.",
      withThem: "Zie de zorgen van {name} als slimme voorbereiding in plaats van ze weg te wuiven als negatief.",
    },
  },
  Hope: {
    en: {
      cue: "Pulled by a better future",
      tryThis: "Keep one clear picture of what gets better on the desk while handling dull steps.",
      withThem: "Connect everyday tasks with {name} back to the hopeful picture ahead so drive stays alive.",
    },
    nl: {
      cue: "Getrokken door vooruitzicht",
      tryThis: "Houd één concreet beeld van wat beter wordt voor ogen tijdens saaie tussenstappen.",
      withThem: "Koppel gewone stappen met {name} terug aan het positieve toekomstbeeld zodat het blijft stromen.",
    },
  },
  Desire: {
    en: {
      cue: "Pulled by genuine want",
      tryThis: "Drop one obligation this week that has zero genuine want behind it.",
      withThem: "Respect what genuinely excites {name} instead of leaning on duty or guilt to persuade.",
    },
    nl: {
      cue: "Getrokken door echt verlangen",
      tryThis: "Schrap deze week één verplichting waar nul echt verlangen achter zit.",
      withThem: "Respecteer wat {name} echt wil in plaats van aan te sturen op plicht of schuldgevoel.",
    },
  },
  Need: {
    en: {
      cue: "Moves for what is essential",
      tryThis: "Circle the one truly necessary item on today's list and treat the rest as optional.",
      withThem: "Lead with what is truly essential when pitching a request or plan to {name}.",
    },
    nl: {
      cue: "Beweegt voor wat nodig is",
      tryThis: "Omcirkel het ene echte must-do van vandaag en zie de rest als optioneel.",
      withThem: "Begin bij wat echt nodig is zodra een vraag of plan aan {name} wordt voorgelegd.",
    },
  },
  Guilt: {
    en: {
      cue: "Corrects what feels off",
      tryThis: "Pick one small unfinished fix to make right, then close the mental loop.",
      withThem: "Invite {name} to spot one practical fix together rather than dwelling on blame.",
    },
    nl: {
      cue: "Herstelt wat niet klopt",
      tryThis: "Kies één klein onaf ding om recht te zetten en sluit de gedachte daarna af.",
      withThem: "Vraag {name} om één praktische verbetering in plaats van te blijven hangen in schuld.",
    },
  },
  Innocence: {
    en: {
      cue: "Clean, unforced motive",
      tryThis: "Check whether a plan feels simple and clear before stacking extra reasons onto it.",
      withThem: "Keep asks to {name} simple and agenda-free rather than stacking clever incentives.",
    },
    nl: {
      cue: "Schoon, ongedwongen motief",
      tryThis: "Voel even of een plan simpel en helder blijft zonder extra redenen op te stapelen.",
      withThem: "Houd vragen aan {name} simpel en zonder dubbele agenda in plaats van slimme prikkels te stapelen.",
    },
  },
};

/** Replace {name} safely (immune to special replacement sequences like $&). */
export function fillArrowPersonName(text: string, personName: string): string {
  return text.replace(/\{name\}/g, () => personName);
}

/** Remove a redundant leading "Thirst: " / "Caves: " prefix so the footer body reads smoothly. */
export function stripVariableLeadPrefix(text: string, valueName: string): string {
  const trimmed = text.trim();
  if (!trimmed || !valueName) return trimmed;
  const escaped = valueName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = trimmed.replace(new RegExp(`^${escaped}\\s*:\\s*`, "i"), "");
  if (!stripped) return trimmed;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}
