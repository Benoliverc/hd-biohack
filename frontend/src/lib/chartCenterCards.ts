/**
 * Structured EN/NL guidance for all 9 Human Design centers so the Centers tab
 * matches the scannability and practical depth of the Channels sheet.
 * Subject-neutral / imperative phrasing reads cleanly on both own charts and saved people.
 * Uses type-only imports so pure Node 22 assertions can import this file directly.
 */
import type { CenterKey } from "@/lib/hdCore";
import type { Locale } from "@/lib/i18n/types";

export type CenterCardGuidance = {
  theme: string;
  defined: {
    inBalance: string;
    watchFor: string;
    inPractice: string;
  };
  open: {
    inPractice: string;
  };
};

type LocalizedCenterGuidance = {
  en: CenterCardGuidance;
  nl: CenterCardGuidance;
};

export const CENTER_CARD_GUIDANCE: Record<CenterKey, LocalizedCenterGuidance> = {
  Head: {
    en: {
      theme: "Inspiration & questions",
      defined: {
        inBalance: "Consistent curiosity focused on enduring themes worth pondering.",
        watchFor: "Pushing open minds nearby to feel urgent about the same puzzles.",
        inPractice: "Write recurring questions in one note and revisit only when timing feels calm.",
      },
      open: {
        inPractice: "Label urgent thoughts as passing room noise before spending an hour solving them.",
      },
    },
    nl: {
      theme: "Inspiratie & vragen",
      defined: {
        inBalance: "Vaste nieuwsgierigheid rond blijvende vragen die echt de moeite waard zijn.",
        watchFor: "Open hoofden dichtbij onder druk zetten om dezelfde puzzels op te lossen.",
        inPractice: "Noteer terugkerende vragen op één plek en bekijk ze alleen op rustige momenten.",
      },
      open: {
        inPractice: "Bestempel dringende gedachten eerst als ruis uit de omgeving voor er uren in gaan zitten.",
      },
    },
  },
  Ajna: {
    en: {
      theme: "Concepts & thinking",
      defined: {
        inBalance: "Reliable mental framework that turns scattered facts into clear structure.",
        watchFor: "Insisting one fixed viewpoint must be the only correct answer.",
        inPractice: "Share insights clearly as a structured lens while leaving room for other minds.",
      },
      open: {
        inPractice: "Skip defending every opinion and let fresh perspectives come and go freely.",
      },
    },
    nl: {
      theme: "Concepten & denken",
      defined: {
        inBalance: "Betrouwbare manier van denken die losse feiten omzet in heldere structuur.",
        watchFor: "Vasthouden aan één vast idee alsof dat het enige juiste antwoord is.",
        inPractice: "Deel inzichten helder als een denkkader en laat ruimte voor andere invalshoeken.",
      },
      open: {
        inPractice: "Verdedig niet elke mening en laat nieuwe perspectieven rustig langsstromen.",
      },
    },
  },
  Throat: {
    en: {
      theme: "Voice & action",
      defined: {
        inBalance: "Steady, recognizable expression flowing directly from connected centers.",
        watchFor: "Talking simply to fill silence instead of waiting for real momentum.",
        inPractice: "Notice which topics land with weight and keep filler remarks brief.",
      },
      open: {
        inPractice: "Pause before jumping into a quiet room and speak once energy actually invites it.",
      },
    },
    nl: {
      theme: "Stem & actie",
      defined: {
        inBalance: "Vaste, herkenbare expressie die direct voortkomt uit verbonden centra.",
        watchFor: "Praten om stilte te vullen in plaats van te wachten op echte inhoud.",
        inPractice: "Merk welke onderwerpen echt landen en houd tussendoor-opmerkingen kort.",
      },
      open: {
        inPractice: "Wacht even in een stil gesprek en spreek pas zodra de opening er echt is.",
      },
    },
  },
  G: {
    en: {
      theme: "Identity & direction",
      defined: {
        inBalance: "Quiet, reliable compass guiding choices of direction, love, and values.",
        watchFor: "Assuming everyone nearby should share the exact same path or pace.",
        inPractice: "Honor the settled inner direction without squeezing others into that lane.",
      },
      open: {
        inPractice: "Check how a room feels in the body first: better places bring clearer direction.",
      },
    },
    nl: {
      theme: "Identiteit & richting",
      defined: {
        inBalance: "Stil, betrouwbaar kompas dat koers, liefde en waarden vanzelf stuurt.",
        watchFor: "Verwachten dat iedereen dichtbij exact hetzelfde pad of tempo volgt.",
        inPractice: "Eer de vaste innerlijke koers zonder anderen in hetzelfde spoor te duwen.",
      },
      open: {
        inPractice: "Voel eerst hoe een plek in het lichaam valt: goede plekken geven vanzelf richting.",
      },
    },
  },
  Heart: {
    en: {
      theme: "Willpower & worth",
      defined: {
        inBalance: "Clean promises backed by real will, followed by honest recovery rest.",
        watchFor: "Making big pledges out of pride or overstretching when rest is due.",
        inPractice: "Commit only where will is genuinely present, then honor clear rest windows.",
      },
      open: {
        inPractice: "Drop one unnecessary promise this week and separate personal worth from workload.",
      },
    },
    nl: {
      theme: "Wilskracht & eigenwaarde",
      defined: {
        inBalance: "Heldere beloftes met echte wilskracht, gevolgd door eerlijke rusttijd.",
        watchFor: "Grote toezeggingen doen uit trots of doorgaan terwijl herstel nodig is.",
        inPractice: "Beloof alleen waar echte wil achter zit en bewaak vaste rustmomenten.",
      },
      open: {
        inPractice: "Schrap deze week één onnodige belofte en koppel eigenwaarde los van prestaties.",
      },
    },
  },
  Solar_Plexus: {
    en: {
      theme: "Emotional wave",
      defined: {
        inBalance: "Respecting the natural wave and letting major decisions ripen over time.",
        watchFor: "Locking in permanent promises at an emotional high or sharp low.",
        inPractice: "Sleep on big calls at least once so calm clarity beats momentary heat.",
      },
      open: {
        inPractice: "Pause before absorbing tense moods nearby and step outside for a steady breath.",
      },
    },
    nl: {
      theme: "Emotionele golf",
      defined: {
        inBalance: "De natuurlijke golf respecteren en grote keuzes rustig laten rijpen.",
        watchFor: "Blijvende beloftes vastzetten op een hoge piek of diep dal.",
        inPractice: "Slaap minstens één nacht over grote beslissingen tot rustige helderheid komt.",
      },
      open: {
        inPractice: "Neem niet direct andermans spanning over en stap even weg voor een rustige ademhaling.",
      },
    },
  },
  Sacral: {
    en: {
      theme: "Vitality & response",
      defined: {
        inBalance: "Sustainable stamina poured into work and days that spark a clear gut yes.",
        watchFor: "Running past fatigue on duties the body never genuinely agreed to.",
        inPractice: "Drain good energy into real yeses and stop cleanly once the tank drops.",
      },
      open: {
        inPractice: "Wrap focused effort before deep exhaustion hits and leave margin for daily rest.",
      },
    },
    nl: {
      theme: "Vitaliteit & respons",
      defined: {
        inBalance: "Duurzame energie gestopt in dagen en taken met een heldere buik-ja.",
        watchFor: "Doorgaan voorbij moeheid op klussen waar het lichaam nooit ja op zei.",
        inPractice: "Geef energie aan echte ja-momenten en stop helder zodra de tank leger raakt.",
      },
      open: {
        inPractice: "Rond inspanning af voor diepe uitputting en houd elke dag ruimte voor rust.",
      },
    },
  },
  Spleen: {
    en: {
      theme: "Instinct & safety",
      defined: {
        inBalance: "Quiet, timely bodily knowing about health, safety, and what fits now.",
        watchFor: "Brushing past subtle first warnings because the mind prefers a tidy story.",
        inPractice: "Respect the first calm flicker in the moment before over-explaining it away.",
      },
      open: {
        inPractice: "Review lingering habits or plans lightly and let go once safety no longer fits.",
      },
    },
    nl: {
      theme: "Instinct & veiligheid",
      defined: {
        inBalance: "Stil, tijdig lichaamsweten rond gezondheid, veiligheid en juiste timing.",
        watchFor: "Zachte eerste signalen negeren omdat het hoofd een logisch verhaal verkiest.",
        inPractice: "Eer het eerste rustige signaal in het moment voor het wordt weggeredeneerd.",
      },
      open: {
        inPractice: "Kijk nuchter naar oude gewoontes en laat los wat niet meer past of veilig voelt.",
      },
    },
  },
  Root: {
    en: {
      theme: "Drive & pressure",
      defined: {
        inBalance: "Grounded pulse of momentum with healthy pauses between intense pushes.",
        watchFor: "Mistaking constant internal hurry for a mandate to rush everyone nearby.",
        inPractice: "Channel deadlines into clean sprints followed by deliberate stillness.",
      },
      open: {
        inPractice: "Move deliberately when everyone rushes and remember not every item is urgent.",
      },
    },
    nl: {
      theme: "Drijfkracht & druk",
      defined: {
        inBalance: "Gegronde versnelling met gezonde pauzes tussen intensieve stukken door.",
        watchFor: "Innerlijke haast verwarren met de opdracht om anderen op te jagen.",
        inPractice: "Zet deadlines om in korte, scherpe blokken met bewuste rust erna.",
      },
      open: {
        inPractice: "Houd bewust tempo als iedereen haast maakt; niet elke taak heeft echte spoed.",
      },
    },
  },
};

export function centerCardGuidance(center: CenterKey, locale: Locale): CenterCardGuidance {
  return CENTER_CARD_GUIDANCE[center][locale];
}
