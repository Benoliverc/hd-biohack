import { channelKey, normCenter } from "./bodygraphGeometryV2";
import type { DisplayLocale } from "./hdCore";

export const CENTER_ORDER = [
  "Head",
  "Ajna",
  "Throat",
  "G",
  "Heart",
  "Spleen",
  "Sacral",
  "Solar_Plexus",
  "Root",
] as const;

export type BlueprintCenterKey = (typeof CENTER_ORDER)[number];
export type ProtocolsTab = "rhythm" | "design" | "cupboard";
export type EnergyDialLevel = 0 | 1 | 2;
export type ProtocolSlot = "morning" | "midday" | "evening";

export type FocusArea = {
  key: BlueprintCenterKey;
  isDefined: boolean;
  reason: string;
};

export type CenterGuideEntry = {
  key: BlueprintCenterKey;
  isDefined: boolean;
  name: string;
  short: string;
  body: string;
  question: string;
  habit: string;
  env: string;
  supplement: string;
  supplementWhy: string;
};

export type DialGuidance = {
  center: BlueprintCenterKey;
  spotlightSlot: ProtocolSlot;
  slotOrder: ProtocolSlot[];
  message: string;
};

export type MomentFlipDetails = {
  center: BlueprintCenterKey;
  isDefined: boolean;
  shortLink: string;
  headline: string;
  explain: string;
  notice: string;
};

export type CupboardStarter = {
  name: string;
  goal: "winddown" | "focus" | "energy";
  defaultSlot: ProtocolSlot;
  fact: Record<DisplayLocale, string>;
};

export const CENTER_PROFILE_SLUG: Record<BlueprintCenterKey, string> = {
  Head: "head",
  Ajna: "ajna",
  Throat: "throat",
  G: "g",
  Heart: "heart",
  Solar_Plexus: "solar_plexus",
  Sacral: "sacral",
  Spleen: "spleen",
  Root: "root",
};

export function centerProfileHref(center: BlueprintCenterKey): string {
  return `/profile?center=${CENTER_PROFILE_SLUG[center]}`;
}

/** Outer-corner anchor positions for numbered 1/2/3 blueprint beacon pins. */
export const PIN_ANCHORS: Record<BlueprintCenterKey, [number, number]> = {
  Head: [250, 34],
  Ajna: [254, 124],
  Throat: [262, 218],
  G: [260, 354],
  Heart: [356, 410],
  Spleen: [36, 464],
  Sacral: [260, 492],
  Solar_Plexus: [388, 466],
  Root: [260, 616],
};

function isBlueprintCenterKey(value: string): value is BlueprintCenterKey {
  return (CENTER_ORDER as readonly string[]).includes(value);
}

export function normalizeCenterList(raw: unknown): BlueprintCenterKey[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<BlueprintCenterKey>();
  const out: BlueprintCenterKey[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const norm = normCenter(item);
    if (isBlueprintCenterKey(norm) && !seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out;
}

export function extractActiveChannelKeys(rawChannels: unknown): string[] {
  if (!Array.isArray(rawChannels)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of rawChannels) {
    if (!row || typeof row !== "object") continue;
    const gates = (row as { gates?: unknown }).gates;
    if (!Array.isArray(gates) || gates.length < 2) continue;
    const a = Number(gates[0]);
    const b = Number(gates[1]);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) continue;
    const key = channelKey(a, b);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

type GuideSlice = {
  body: string;
  question: string;
  habit: string;
  env: string;
  supplement: string;
  supplementWhy: string;
};

type CenterCopyRecord = {
  name: string;
  short: string;
  open: GuideSlice;
  steady: GuideSlice;
};

const CENTER_COPY: Record<DisplayLocale, Record<BlueprintCenterKey, CenterCopyRecord>> = {
  en: {
    Head: {
      name: "Mind (Head)",
      short: "Mind",
      open: {
        body: "Your mind is a wide antenna for questions and fresh inspiration. Because you do not generate constant mental pressure yourself, thoughts around you can suddenly feel urgent even when they are not yours to solve.",
        question: "Am I trying to answer things that do not actually matter to me?",
        habit: "Park open questions in a notebook instead of keeping tabs open in your head.",
        env: "Keep the first 15 minutes of the morning quiet and screen-free.",
        supplement: "L-Theanine",
        supplementWhy: "Gentle calm edge when mental static builds up.",
      },
      steady: {
        body: "Inspiration moves through you at a reliable, rhythmic pace. Questions arrive when they are ready to explore, though sharing them before others are curious can leave you feeling rushed or unheard.",
        question: "Is this question ready to share, or still brewing quietly?",
        habit: "Take one daily quiet walk without podcasts so thoughts sort themselves.",
        env: "Protect a single morning block for deep curiosity.",
        supplement: "Omega-3",
        supplementWhy: "Long-horizon baseline support for clear thinking.",
      },
    },
    Ajna: {
      name: "Thinking (Ajna)",
      short: "Thinking",
      open: {
        body: "You are built to see many perspectives instead of locking onto one single opinion. The body cue shows up as mental tightness whenever you try to sound certain just to end the discomfort of not knowing yet.",
        question: "Am I trying to convince myself or others to be certain?",
        habit: "End brainstorming by writing one line: what I know vs what can wait.",
        env: "Limit open research tabs to three before taking a quick pause.",
        supplement: "Omega-3",
        supplementWhy: "Steady nourishment for heavy mental switching.",
      },
      steady: {
        body: "Your mind processes concepts and patterns in a consistent, recognizable way. It works best as a sounding board for ideas while your body handles the final decision.",
        question: "Have I checked my body response, not just my logic?",
        habit: "Use quick notes for clarity, then step back and let your Authority decide.",
        env: "Take a short midday brain-dump break away from your desk.",
        supplement: "L-Theanine",
        supplementWhy: "Smooths mental tension during intense analysis.",
      },
    },
    Throat: {
      name: "Voice (Throat)",
      short: "Voice",
      open: {
        body: "Your expression adapts naturally to whoever is in the room. When you relax and let timing come to you, words land cleanly; when you fear being skipped, you may talk faster or interrupt.",
        question: "Am I trying to attract attention right now?",
        habit: "Take one quiet breath before replying in fast group calls.",
        env: "Hydrate before speaking windows and leave breathing room between meetings.",
        supplement: "Electrolytes",
        supplementWhy: "Simple hydration support for long speaking days.",
      },
      steady: {
        body: "You carry a consistent voice and cadence that turns inner insight into clear language. Checking whether others are ready to hear it keeps your expression light instead of exhausting.",
        question: "Does this need to be said right now, or would silence say it better?",
        habit: "Batch voice notes or calls into one focused afternoon block.",
        env: "Keep warm water or electrolytes handy before key conversations.",
        supplement: "Electrolytes",
        supplementWhy: "Keeps voice and focus steady through busy call blocks.",
      },
    },
    G: {
      name: "Direction (G Center)",
      short: "Direction",
      open: {
        body: "Rooms, places, and company strongly shape how your day feels. Instead of hunting for one permanent label, treat your environment as the quickest lever when a day feels flat.",
        question: "Am I looking for direction in a place that feels wrong for my body?",
        habit: "If energy stalls, physically change rooms or step outside for five minutes.",
        env: "Spend focus hours in spaces where your shoulders drop naturally.",
        supplement: "Electrolytes",
        supplementWhy: "Pairs naturally with outdoor reset walks.",
      },
      steady: {
        body: "You carry a steady inner compass for what feels like you and where you belong. Trusting your own rhythm works better than trying to map out someone else's route.",
        question: "Does this choice match where my body already feels at home?",
        habit: "Start the day with outdoor light in a familiar favorite spot.",
        env: "Guard one calm corner at home that always feels like yours.",
        supplement: "Omega-3",
        supplementWhy: "Steady mood foundation across seasonal shifts.",
      },
    },
    Heart: {
      name: "Willpower (Heart)",
      short: "Willpower",
      open: {
        body: "Your willpower is not meant to run nonstop. Watch for the quiet urge to prove yourself through over-promising, which usually shows up later as tension in your chest or shoulders.",
        question: "Do I have something to prove right now?",
        habit: "Before committing, say: let me check my calendar and get back to you.",
        env: "Keep one unscheduled evening each week with zero obligations.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Eases the body after over-giving or tense days.",
      },
      steady: {
        body: "Your willpower works in clean, strong bursts followed by real rest. Pushing through recovery time with extra stimulants turns natural commitment into strain.",
        question: "Is my heart genuinely in this promise?",
        habit: "Run one clear promise window, then genuinely close the loop.",
        env: "Schedule real downtime right after major deliverables.",
        supplement: "Creatine",
        supplementWhy: "Supports short-burst physical and mental effort.",
      },
    },
    Spleen: {
      name: "Instinct (Spleen)",
      short: "Instinct",
      open: {
        body: "You sense what feels healthy or slightly off in a room right away, then pick up echoes of it. When you feel unsettled, check if you are holding on to a habit, plan, or worry that already expired.",
        question: "Am I holding on to what is no longer good for me?",
        habit: "Declutter one small commitment or nagging worry at the end of each week.",
        env: "Keep daily routines simple instead of hopping between ten new protocols.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Steady evening anchor that calms amplified sensitivity.",
      },
      steady: {
        body: "Your body gives a quiet, instant hit about safety, timing, and what fits right now. It only speaks once, so extra noise, urgency, or stacked caffeine can drown it out.",
        question: "What was my very first quiet hit before my mind started arguing?",
        habit: "Pause two seconds before answering invitations and trust the first pulse.",
        env: "Protect consistent sleep so subtle body signals stay easy to hear.",
        supplement: "Omega-3",
        supplementWhy: "Steady foundational support for daily resilience.",
      },
    },
    Sacral: {
      name: "Energy (Sacral)",
      short: "Energy",
      open: {
        body: "You can move brilliantly in focused bursts, yet your body does not produce endless steady fuel. Borrowed momentum from busy people or extra coffee can mask tiredness until you crash hard.",
        question: "Do I know when enough is enough today?",
        habit: "Lie flat for 20 minutes mid-afternoon with zero screens or audio.",
        env: "Head to bed 30 minutes before a late second wind kicks in.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Helps release borrowed buzz before sleep.",
      },
      steady: {
        body: "You carry deep, renewable life-force energy designed to respond to real yes moments. Spending it on joyless obligations drains your tank unevenly and makes evenings feel wired yet tired.",
        question: "Did my body give a clear yes, or am I running on obligation?",
        habit: "Lead breakfast with real protein and use physical movement to earn deep sleep.",
        env: "Stop caffeine early on frustrating days instead of forcing output.",
        supplement: "Creatine",
        supplementWhy: "Optional capacity support when your body says yes to training.",
      },
    },
    Solar_Plexus: {
      name: "Emotions (Solar Plexus)",
      short: "Emotions",
      open: {
        body: "You act like a sensitive emotional mirror, feeling other people's moods intensely in your own chest. Without quiet solo time, you can mistake someone else's storm for your own problem to fix.",
        question: "Am I avoiding honesty just to keep the room comfortable?",
        habit: "Take 10 solo minutes after intense rooms to separate yours from theirs.",
        env: "Choose calm daytime check-ins over late-night tense conversations.",
        supplement: "L-Theanine",
        supplementWhy: "Takes the edge off absorbed emotional intensity.",
      },
      steady: {
        body: "Your emotions move in natural, rich waves that carry real wisdom over time. Clarity rarely arrives at a high or low peak; sleeping on a choice lets the true answer settle out.",
        question: "Have I slept on this choice through at least one full wave?",
        habit: "Say I will sleep on it and notice how clear the answer feels tomorrow.",
        env: "Skip stacking stimulants on big-feeling days.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Softens evening nervous-system hum after big wave days.",
      },
    },
    Root: {
      name: "Drive (Root)",
      short: "Drive",
      open: {
        body: "You absorb everyone else's deadlines and urgency like static electricity. When your jaw tightens or you speed through tiny chores, your body is usually rushing just to escape borrowed pressure.",
        question: "Am I in a hurry just to get free of the pressure?",
        habit: "Set an early caffeine cutoff and take a 2-minute slow exhale walk midday.",
        env: "Silence urgent badge counts during focused work blocks.",
        supplement: "Ashwagandha",
        supplementWhy: "Optional gentle cycle when deadline pressure stays loud.",
      },
      steady: {
        body: "Your drive runs in natural grounded pulses: sprint, recover, repeat. Leaving the pedal pressed all week without a clear evening off-switch flattens those clean bursts.",
        question: "Is this pulse genuinely mine to run today?",
        habit: "Pair afternoon sprints with steady water and electrolytes.",
        env: "Keep one clear shutdown ritual so evening switches off.",
        supplement: "Electrolytes",
        supplementWhy: "Steady hydration keeps natural drive pulses even.",
      },
    },
  },
  nl: {
    Head: {
      name: "Hoofd",
      short: "Hoofd",
      open: {
        body: "Je hoofd werkt als een open antenne voor vragen en frisse ideeën. Omdat je zelf geen vaste mentale druk opwekt, kunnen vragen van anderen ineens heel dringend voelen terwijl ze niet van jou zijn.",
        question: "Probeer ik dingen op te lossen die eigenlijk niet van mij zijn?",
        habit: "Parkeer losse vragen in een notitieboekje in plaats van ze in je hoofd te houden.",
        env: "Houd de eerste 15 minuten na het opstaan rustig en schermvrij.",
        supplement: "L-Theanine",
        supplementWhy: "Zachte rust als mentale ruis oploopt.",
      },
      steady: {
        body: "Inspiratie komt in een vast, natuurlijk ritme bij je binnen. Vragen rijpen vanzelf; ze delen voordat anderen er klaar voor zijn geeft onnodige haast.",
        question: "Is deze vraag klaar om te delen, of mag hij nog even rijpen?",
        habit: "Maak een korte wandeling zonder podcast zodat gedachten vanzelf landen.",
        env: "Bescherm één rustig ochtendblok voor echte nieuwsgierigheid.",
        supplement: "Omega-3",
        supplementWhy: "Rustige basisondersteuning voor helder denken.",
      },
    },
    Ajna: {
      name: "Denken (Ajna)",
      short: "Denken",
      open: {
        body: "Je bent gebouwd om meerdere kanten te zien in plaats van vast te zitten aan één mening. Spanning in je hoofd ontstaat vaak als je zeker wilt klinken om van twijfel af te zijn.",
        question: "Probeer ik mezelf of anderen te overtuigen om zeker te lijken?",
        habit: "Sluit sparren af met één zin: wat vaststaat en wat mag wachten.",
        env: "Beperk open browsertabs tot drie voordat je even pauzeert.",
        supplement: "Omega-3",
        supplementWhy: "Voeding voor dagen waarop je hoofd veel schakelt.",
      },
      steady: {
        body: "Je hoofd ordent patronen en gedachten op een vaste, betrouwbare manier. Gebruik het voor overzicht, terwijl je lichaam de echte knoop doorhakt.",
        question: "Heb ik naast mijn logica ook naar mijn lichaam geluisterd?",
        habit: "Gebruik korte notities voor helderheid en laat je Autoriteit kiezen.",
        env: "Neem midden op de dag een korte pauze weg van je scherm om je hoofd leeg te maken.",
        supplement: "L-Theanine",
        supplementWhy: "Verzacht spanning tijdens intensief denkwerk.",
      },
    },
    Throat: {
      name: "Stem (Keel)",
      short: "Stem",
      open: {
        body: "Je manier van uiten beweegt mee met de mensen om je heen. Als je ontspant komen woorden vanzelf helder; bij angst om overgeslagen te worden ga je vaak sneller praten.",
        question: "Probeer ik op dit moment aandacht te trekken?",
        habit: "Haal één keer rustig adem voordat je reageert in snelle gesprekken.",
        env: "Drink genoeg water vóór overleg en plan ademruimte tussen calls.",
        supplement: "Electrolytes",
        supplementWhy: "Fijne hydratatie bij lange spreekdagen.",
      },
      steady: {
        body: "Je hebt een vaste stem en timing om inzichten helder uit te spreken. Aanvoelen of de ander er klaar voor is houdt het contact licht en ontspannen.",
        question: "Moet dit nu gezegd worden, of werkt stilte beter?",
        habit: "Bundel calls en spraakberichten in één middagblok.",
        env: "Zet warm water of elektrolyten klaar vóór belangrijke gesprekken.",
        supplement: "Electrolytes",
        supplementWhy: "Houdt stem en energie gelijkmatig tijdens volle dagen.",
      },
    },
    G: {
      name: "Richting (G-centrum)",
      short: "Richting",
      open: {
        body: "Ruimtes, plekken en gezelschap bepalen sterk hoe je dag voelt. In plaats van zoeken naar één vast label is van omgeving wisselen vaak je snelste reset.",
        question: "Zoek ik richting op een plek die eigenlijk niet goed voelt voor mijn lichaam?",
        habit: "Voelt een dag vlak? Wissel eerst van kamer of loop vijf minuten naar buiten.",
        env: "Kies plekken en mensen waar je schouders vanzelf zakken.",
        supplement: "Electrolytes",
        supplementWhy: "Past mooi bij een korte resetwandeling buiten.",
      },
      steady: {
        body: "Je draagt een stabiel innerlijk kompas voor wie je bent en waar je thuishoort. Je eigen tempo vertrouwen werkt beter dan andermans route natekenen.",
        question: "Past deze keuze bij waar mijn lichaam zich thuis voelt?",
        habit: "Start je dag met daglicht op een vertrouwde, fijne plek.",
        env: "Bewaar één rustige hoek in huis die helemaal van jou voelt.",
        supplement: "Omega-3",
        supplementWhy: "Stabiele basis tijdens drukke seizoenswissels.",
      },
    },
    Heart: {
      name: "Wilskracht (Hart)",
      short: "Wilskracht",
      open: {
        body: "Je wilskracht is niet bedoeld om continu door te draaien. Let op de neiging om je te bewijzen met te grote beloftes; dat merk je later als spanning in borst of schouders.",
        question: "Heb ik op dit moment iets te bewijzen?",
        habit: "Zeg eerst: ik kijk even in mijn agenda en kom erop terug.",
        env: "Houd elke week één avond helemaal vrij van verplichtingen.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Helpt ontladen na dagen vol geven.",
      },
      steady: {
        body: "Je wilskracht werkt in sterke, korte pieken gevolgd door echte rust. Doordrukken met extra koffie verandert gezonde inzet in overbelasting.",
        question: "Staat mijn hart echt achter deze belofte?",
        habit: "Werk één duidelijk blok met een concrete belofte af en sluit daarna echt af.",
        env: "Plan echte rust direct na grote opleveringen.",
        supplement: "Creatine",
        supplementWhy: "Steunt korte, krachtige fysieke en mentale blokken.",
      },
    },
    Spleen: {
      name: "Intuïtie (Milt)",
      short: "Intuïtie",
      open: {
        body: "Je voelt direct aan of iets gezond of net scheef zit in een ruimte, en vangt echo's daarvan op. Voel je onrust, check dan of je iets vasthoudt dat eigenlijk al klaar is.",
        question: "Houd ik vast aan iets dat eigenlijk niet meer goed voor me is?",
        habit: "Schrap aan het eind van de week één kleine verplichting die zwaar voelt.",
        env: "Houd routines simpel in plaats van steeds te wisselen.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Rustig avondanker bij verhoogde gevoeligheid.",
      },
      steady: {
        body: "Je lichaam geeft een stil, direct signaal over veiligheid, timing en wat nu klopt. Het fluistert maar één keer, dus haast of extra cafeïne kan het overstemmen.",
        question: "Wat was mijn allereerste stille signaal voordat mijn hoofd begon?",
        habit: "Wacht twee tellen voor je reageert en vertrouw je eerste ingeving.",
        env: "Bescherm vaste slaap zodat subtiele signalen helder blijven.",
        supplement: "Omega-3",
        supplementWhy: "Rustige basissteun voor dagelijkse veerkracht.",
      },
    },
    Sacral: {
      name: "Energie (Sacraal)",
      short: "Energie",
      open: {
        body: "Je werkt scherp in korte blokken, maar je lichaam maakt geen eindeloze voorraad aan. Geleend tempo of extra koffie maskeert vermoeidheid tot je batterij opeens leeg is.",
        question: "Weet ik vandaag wanneer genoeg echt genoeg is?",
        habit: "Ga 's middags 20 min plat liggen zonder scherm of audio.",
        env: "Ga naar bed 30 min voordat je late tweede adem opspeelt.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Helpt geleende energie loslaten voor het slapengaan.",
      },
      steady: {
        body: "Je hebt diepe, duurzame levensenergie die aangaat bij een echt ja. Te veel verplichtingen zonder plezier trekken je batterij scheef leeg en maken je 's avonds onrustig moe.",
        question: "Gaf mijn lichaam een helder ja, of draai ik op plicht?",
        habit: "Begin met een eiwitrijk ontbijt en fijne beweging voor diepe slaap.",
        env: "Stop eerder met koffie op frustrerende dagen in plaats van door te drukken.",
        supplement: "Creatine",
        supplementWhy: "Optionele steun op dagen met een duidelijk ja voor training.",
      },
    },
    Solar_Plexus: {
      name: "Gevoel (Solar Plexus)",
      short: "Gevoel",
      open: {
        body: "Je werkt als een gevoelige emotionele spiegel en voelt andermans stemming sterk in je eigen lichaam. Zonder rustige tijd alleen verwar je de sfeer uit een kamer al snel met iets van jezelf.",
        question: "Vermijd ik een eerlijk gesprek alleen voor tijdelijke rust?",
        habit: "Neem 10 minuten alleen na intens contact om te voelen wat van jou is.",
        env: "Kies rustige check-ins overdag boven late, gespannen gesprekken.",
        supplement: "L-Theanine",
        supplementWhy: "Verzacht overgenomen emotionele druk.",
      },
      steady: {
        body: "Je emoties bewegen in rijke, natuurlijke golven die met de tijd wijsheid geven. Helderheid komt zelden op een piek of in een dal; een nacht slapen brengt vanzelf rust in je antwoord.",
        question: "Heb ik hier minstens één golf overheen geslapen?",
        habit: "Zeg: ik slaap erop, en voel hoe helder het morgen klinkt.",
        env: "Stapel geen extra cafeïne op dagen met grote gevoelens.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Kalmeert je zenuwstelsel na dagen met grote golven.",
      },
    },
    Root: {
      name: "Drijfveer (Wortel)",
      short: "Drijfveer",
      open: {
        body: "Je vangt deadlines en haast van anderen op als statische spanning. Als je kaak strak staat of je kleine klusjes afraffelt, probeert je lijf vaak alleen maar van geleende druk af te komen.",
        question: "Heb ik haast alleen om van de druk af te zijn?",
        habit: "Zet een vroege cafeïnestop en doe 's middags 2 minuten rustig uitademen.",
        env: "Zet meldingen stil tijdens geconcentreerde werkblokken.",
        supplement: "Ashwagandha",
        supplementWhy: "Optioneel zacht inzetten in drukke weken.",
      },
      steady: {
        body: "Je drijfveer werkt in geaarde pulsen: sprint, herstel, herhaal. Het gaspedaal de hele week ingedrukt houden zonder duidelijke avondstop vlakt die kracht af.",
        question: "Is deze versnelling vandaag echt van mij?",
        habit: "Combineer middagwerk met water en elektrolyten.",
        env: "Sluit je werkdag af met een vast ritueel.",
        supplement: "Electrolytes",
        supplementWhy: "Houdt natuurlijke energiepulsen mooi gelijkmatig.",
      },
    },
  },
  es: {
    Head: {
      name: "Mente (Cabeza)",
      short: "Mente",
      open: {
        body: "Tu mente funciona como una antena amplia para las preguntas y la inspiración nueva. Como no generas una presión mental constante por cuenta propia, los pensamientos a tu alrededor pueden volverse urgentes de repente, aunque no te toque resolverlos.",
        question: "¿Estoy intentando responder cosas que en realidad no me importan?",
        habit: "Anota las preguntas abiertas en una libreta en lugar de dejar pestañas abiertas en la cabeza.",
        env: "Mantén los primeros 15 minutos de la mañana en calma y sin pantallas.",
        supplement: "L-Theanine",
        supplementWhy: "Aporta una calma suave cuando se acumula el ruido mental.",
      },
      steady: {
        body: "La inspiración se mueve en ti con un ritmo constante y confiable. Las preguntas llegan cuando están listas para explorarse, aunque compartirlas antes de que surja curiosidad en las demás personas puede dejarte con sensación de prisa o sin escucha.",
        question: "¿Esta pregunta está lista para compartirse o todavía madura en silencio?",
        habit: "Da una caminata diaria en silencio, sin audio, para que los pensamientos encuentren su orden.",
        env: "Protege un solo bloque de la mañana para la curiosidad profunda.",
        supplement: "Omega-3",
        supplementWhy: "Apoyo de base a largo plazo para pensar con claridad.",
      },
    },
    Ajna: {
      name: "Pensamiento (Ajna)",
      short: "Pensamiento",
      open: {
        body: "Tu naturaleza está hecha para ver múltiples perspectivas en lugar de aferrarte a una sola opinión. La señal del cuerpo aparece como rigidez mental cada vez que intentas sonar con certeza solo para aliviar la incomodidad de no saber todavía.",
        question: "¿Estoy intentando convencerme o convencer a alguien más de tener certeza?",
        habit: "Cierra una lluvia de ideas escribiendo una línea: lo que ya sé frente a lo que puede esperar.",
        env: "Limita las pestañas abiertas de consulta a tres antes de tomar una pausa breve.",
        supplement: "Omega-3",
        supplementWhy: "Nutrición constante cuando la mente cambia mucho de tema.",
      },
      steady: {
        body: "Tu mente procesa conceptos y patrones de una manera constante y reconocible. Funciona mejor como caja de resonancia para tus ideas mientras tu cuerpo toma la decisión final.",
        question: "¿Revisé la respuesta de mi cuerpo y no solo mi lógica?",
        habit: "Usa notas breves para ganar claridad, luego toma distancia y deja que tu Autoridad decida.",
        env: "Toma una pausa breve al mediodía, lejos del escritorio, para vaciar la mente.",
        supplement: "L-Theanine",
        supplementWhy: "Suaviza la tensión mental durante el análisis intenso.",
      },
    },
    Throat: {
      name: "Voz (Garganta)",
      short: "Voz",
      open: {
        body: "Tu expresión se adapta con naturalidad a quien esté en el lugar. Cuando te relajas y dejas que el momento llegue, las palabras caen con claridad; cuando temes que pasen por alto tu voz, tal vez hables más rápido o interrumpas.",
        question: "¿Estoy intentando llamar la atención en este momento?",
        habit: "Respira una vez con calma antes de responder en llamadas grupales rápidas.",
        env: "Hidrátate antes de los espacios donde hablas y deja respiros entre reuniones.",
        supplement: "Electrolytes",
        supplementWhy: "Apoyo sencillo de hidratación para días con mucha conversación.",
      },
      steady: {
        body: "Tienes una voz y una cadencia constantes que transforman lo que percibes por dentro en lenguaje claro. Revisar si hay disposición para escucharte mantiene tu expresión ligera en lugar de agotadora.",
        question: "¿Hace falta decir esto ahora o el silencio lo diría mejor?",
        habit: "Agrupa las notas de voz o las llamadas en un solo bloque de la tarde.",
        env: "Ten agua tibia o electrolitos a mano antes de conversaciones clave.",
        supplement: "Electrolytes",
        supplementWhy: "Mantiene firmes la voz y el enfoque durante bloques largos de llamadas.",
      },
    },
    G: {
      name: "Dirección (Centro G)",
      short: "Dirección",
      open: {
        body: "Los espacios, los lugares y la compañía influyen mucho en cómo se siente tu día. En lugar de buscar una etiqueta permanente, usa tu entorno como el ajuste más rápido cuando el día se siente plano.",
        question: "¿Estoy buscando dirección en un lugar que no le sienta bien a mi cuerpo?",
        habit: "Si la energía se estanca, cambia de habitación o sal al aire libre cinco minutos.",
        env: "Dedica tus horas de concentración a espacios donde tus hombros se sueltan de forma natural.",
        supplement: "Electrolytes",
        supplementWhy: "Acompaña muy bien las caminatas al aire libre para despejar la mente.",
      },
      steady: {
        body: "Llevas una brújula interna constante sobre lo que resuena contigo y el lugar al que perteneces. Confiar en tu propio ritmo funciona mejor que intentar trazar la ruta de otra persona.",
        question: "¿Esta decisión coincide con el lugar donde mi cuerpo ya se siente en casa?",
        habit: "Empieza el día con luz natural en un rincón conocido que te guste.",
        env: "Cuida un rincón tranquilo en casa que siempre se sienta tuyo.",
        supplement: "Omega-3",
        supplementWhy: "Base estable para el ánimo durante los cambios de estación.",
      },
    },
    Heart: {
      name: "Voluntad (Corazón)",
      short: "Voluntad",
      open: {
        body: "Tu voluntad no está hecha para funcionar sin parar. Presta atención al impulso silencioso de demostrar tu valía prometiendo de más, porque suele aparecer después como tensión en el pecho o en los hombros.",
        question: "¿Tengo algo que demostrar en este momento?",
        habit: "Antes de comprometerte, di: déjame revisar mi agenda y luego te confirmo.",
        env: "Reserva una noche libre cada semana sin ninguna obligación.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Alivia el cuerpo después de dar de más o tras días con tensión.",
      },
      steady: {
        body: "Tu voluntad funciona en impulsos claros y firmes seguidos de descanso real. Forzar el tiempo de recuperación con estimulantes extra convierte el compromiso natural en desgaste.",
        question: "¿Mi corazón está realmente en esta promesa?",
        habit: "Cumple un bloque claro para esa promesa y luego cierra el ciclo de verdad.",
        env: "Agenda descanso real justo después de las entregas importantes.",
        supplement: "Creatine",
        supplementWhy: "Apoya el esfuerzo físico y mental en tramos cortos e intensos.",
      },
    },
    Spleen: {
      name: "Instinto (Bazo)",
      short: "Instinto",
      open: {
        body: "Percibes al instante lo que se siente sano o algo fuera de lugar en un espacio, y luego recoges su eco. Cuando sientes inquietud, revisa si sigues aferrándote a un hábito, un plan o una preocupación que ya cumplió su ciclo.",
        question: "¿Estoy sosteniendo algo que ya no me hace bien?",
        habit: "Suelta un pequeño compromiso o una preocupación persistente al final de cada semana.",
        env: "Mantén tus rutinas diarias simples en lugar de saltar entre diez protocolos nuevos.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Ancla constante para la noche que calma la sensibilidad amplificada.",
      },
      steady: {
        body: "Tu cuerpo envía una señal silenciosa e instantánea sobre la seguridad, el momento adecuado y lo que encaja ahora mismo. Solo habla una vez, así que el ruido extra, la urgencia o acumular cafeína pueden taparla.",
        question: "¿Cuál fue mi primera señal silenciosa antes de que mi mente empezara a discutir?",
        habit: "Haz una pausa de dos segundos antes de responder invitaciones y confía en el primer impulso.",
        env: "Cuida un sueño constante para que las señales sutiles del cuerpo sigan siendo fáciles de escuchar.",
        supplement: "Omega-3",
        supplementWhy: "Apoyo de base constante para la resiliencia diaria.",
      },
    },
    Sacral: {
      name: "Energía (Sacral)",
      short: "Energía",
      open: {
        body: "Puedes avanzar con brillantez en tramos de enfoque, pero tu cuerpo no produce combustible infinito y constante. El impulso prestado de gente con prisa o del café extra puede ocultar el cansancio hasta que llega el bajón.",
        question: "¿Sé hoy cuándo ya es suficiente?",
        habit: "Recuéstate en posición horizontal 20 minutos a media tarde, sin pantallas ni audio.",
        env: "Ve a la cama 30 minutos antes de que aparezca un segundo impulso nocturno.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Ayuda a soltar la aceleración prestada antes de dormir.",
      },
      steady: {
        body: "Llevas una energía vital profunda y renovable, diseñada para responder a los sí genuinos. Gastarla en obligaciones sin disfrute vacía tu reserva de forma desigual y hace que al caer la noche se mezclen la aceleración y el cansancio.",
        question: "¿Mi cuerpo dio un sí claro o estoy funcionando por obligación?",
        habit: "Empieza el desayuno con proteína real y usa el movimiento físico para favorecer un sueño profundo.",
        env: "Corta la cafeína temprano en los días de frustración en lugar de forzar el rendimiento.",
        supplement: "Creatine",
        supplementWhy: "Apoyo opcional de capacidad cuando tu cuerpo dice que sí al entrenamiento.",
      },
    },
    Solar_Plexus: {
      name: "Emociones (Plexo Solar)",
      short: "Emociones",
      open: {
        body: "Actúas como un espejo emocional sensible que siente con intensidad en el pecho el ánimo de las demás personas. Sin tiempo tranquilo a solas, puedes confundir la tormenta ajena con un problema propio que debes resolver.",
        question: "¿Estoy evitando la honestidad solo para mantener la calma en el ambiente?",
        habit: "Toma 10 minutos a solas después de ambientes intensos para separar lo tuyo de lo ajeno.",
        env: "Elige conversaciones breves y tranquilas durante el día en lugar de charlas tensas por la noche.",
        supplement: "L-Theanine",
        supplementWhy: "Suaviza el filo de la intensidad emocional absorbida.",
      },
      steady: {
        body: "Tus emociones se mueven en olas naturales y ricas que traen sabiduría real con el tiempo. La claridad casi nunca llega en un pico alto o bajo; consultar una decisión con la almohada permite que la respuesta verdadera se asiente.",
        question: "¿Ya dejé pasar al menos una ola completa con una noche de sueño?",
        habit: "Di que lo consultarás con la almohada y observa qué tan clara se siente la respuesta mañana.",
        env: "Evita acumular estimulantes en los días de emociones intensas.",
        supplement: "Magnesium Glycinate",
        supplementWhy: "Suaviza la vibración nocturna del sistema nervioso tras días de olas intensas.",
      },
    },
    Root: {
      name: "Impulso (Raíz)",
      short: "Impulso",
      open: {
        body: "Absorbes las fechas límite y la urgencia ajenas como electricidad estática. Cuando se tensa la mandíbula o haces tareas pequeñas a toda velocidad, tu cuerpo suele acelerarse solo para escapar de una presión prestada.",
        question: "¿Tengo prisa solo para liberarme de la presión?",
        habit: "Fija un corte temprano para la cafeína y camina 2 minutos al mediodía exhalando lento.",
        env: "Silencia los contadores de notificaciones urgentes durante tus bloques de enfoque.",
        supplement: "Ashwagandha",
        supplementWhy: "Uso opcional y suave por ciclos cuando la presión de los plazos sigue alta.",
      },
      steady: {
        body: "Tu impulso funciona en pulsos naturales y firmes: tramo intenso, recuperación y vuelta a empezar. Mantener el acelerador a fondo toda la semana sin un cierre claro por la noche apaga esa fuerza.",
        question: "¿Este impulso es genuinamente mío para hoy?",
        habit: "Combina los tramos intensos de la tarde con agua y electrolitos constantes.",
        env: "Mantén un ritual claro de cierre para que la noche cambie de ritmo.",
        supplement: "Electrolytes",
        supplementWhy: "Una hidratación constante mantiene parejos tus pulsos naturales de impulso.",
      },
    },
  },
};

const ES_OPEN_SHORT: Record<BlueprintCenterKey, string> = {
  Head: "tu mente abierta",
  Ajna: "tu pensamiento abierto",
  Throat: "tu voz abierta",
  G: "tu dirección abierta",
  Heart: "tu voluntad abierta",
  Spleen: "tu instinto abierto",
  Sacral: "tu energía abierta",
  Solar_Plexus: "tus emociones abiertas",
  Root: "tu impulso abierto",
};

const ES_STEADY_SHORT: Record<BlueprintCenterKey, string> = {
  Head: "tu mente estable",
  Ajna: "tu pensamiento estable",
  Throat: "tu voz estable",
  G: "tu dirección estable",
  Heart: "tu voluntad estable",
  Spleen: "tu instinto estable",
  Sacral: "tu energía estable",
  Solar_Plexus: "tus emociones estables",
  Root: "tu impulso estable",
};

const ES_OPEN_ADJ: Record<BlueprintCenterKey, string> = {
  Head: "Abierta",
  Ajna: "Abierto",
  Throat: "Abierta",
  G: "Abierta",
  Heart: "Abierta",
  Spleen: "Abierto",
  Sacral: "Abierta",
  Solar_Plexus: "Abiertas",
  Root: "Abierto",
};

function focusReason(
  key: BlueprintCenterKey,
  isDefined: boolean,
  role: "open_amp" | "motor" | "authority" | "fallback",
  locale: DisplayLocale,
): string {
  const nl = locale === "nl";
  const es = locale === "es";
  if (role === "authority") {
    return nl
      ? "Hoe helderheid bij je landt"
      : es
        ? "Cómo llega tu claridad"
        : "How clarity lands for you";
  }
  if (key === "Root" && !isDefined) {
    return nl
      ? "Grootste haast- en koffieversterker"
      : es
        ? "Principal amplificador de prisa y cafeína"
        : "Main hurry & caffeine amplifier";
  }
  if (key === "Sacral" && !isDefined) {
    return nl
      ? "Voelen wanneer genoeg genoeg is"
      : es
        ? "Saber cuándo es suficiente"
        : "Knowing when enough is enough";
  }
  if (key === "Sacral" && isDefined) {
    return nl
      ? "Je vaste dagelijkse batterij"
      : es
        ? "Tu batería diaria constante"
        : "Your core daily battery";
  }
  if (key === "Solar_Plexus" && !isDefined) {
    return nl
      ? "Sfeer en emoties uit ruimtes oppikken"
      : es
        ? "Absorber el ánimo del ambiente"
        : "Absorbing moods from the room";
  }
  if (key === "Solar_Plexus" && isDefined) {
    return nl
      ? "Je emotionele golf in rust"
      : es
        ? "Tu ola emocional en el día a día"
        : "Your emotional wave in daily rhythm";
  }
  if (key === "Spleen" && isDefined) {
    return nl
      ? "Je stille beslissingskompas"
      : es
        ? "Tu brújula silenciosa para decidir"
        : "Your quiet decision compass";
  }
  if (key === "Spleen" && !isDefined) {
    return nl
      ? "Loslaten wat niet meer past"
      : es
        ? "Soltar hábitos que ya no encajan"
        : "Letting go of stale habits";
  }
  if (key === "Heart" && !isDefined) {
    return nl
      ? "Druk om jezelf te bewijzen"
      : es
        ? "Impulso de demostrar o prometer de más"
        : "Notice urge to prove or over-promise";
  }
  if (key === "Head" && !isDefined) {
    return nl
      ? "Vragen van anderen parkeren"
      : es
        ? "Dejar a un lado el ruido mental externo"
        : "Parking outside mental noise";
  }
  if (key === "Ajna" && !isDefined) {
    return nl
      ? "Flexibel blijven zonder haast"
      : es
        ? "Seguir flexible sin forzar certezas"
        : "Staying open without forced certainty";
  }
  if (key === "Root" && isDefined) {
    return nl
      ? "Geaarde pulsen met herstel"
      : es
        ? "Impulso con pausas claras"
        : "Grounded drive with clean recovery";
  }
  if (key === "G") {
    return isDefined
      ? nl
        ? "Je vaste innerlijke koers"
        : es
          ? "Tu rumbo interno constante"
          : "Your steady inner direction"
      : nl
        ? "Omgeving als snelste reset"
        : es
          ? "El entorno como tu ajuste más rápido"
          : "Environment as your quickest reset";
  }
  if (role === "motor") {
    return nl
      ? "Belangrijke energiebron voor vandaag"
      : es
        ? "Ancla clave de energía diaria"
        : "Key daily energy anchor";
  }
  if (role === "open_amp") {
    return nl
      ? "Pikt snel prikkels van buiten op"
      : es
        ? "Primer lugar donde absorbes estímulos"
        : "First spot to absorb outside input";
  }
  return isDefined
    ? nl
      ? "Vaste kracht in je chart"
      : es
        ? "Ancla constante en tu carta"
        : "Consistent anchor in your chart"
    : nl
      ? "Gevoelige antenne in je chart"
      : es
        ? "Antena sensible en tu carta"
        : "Sensitive antenna in your chart";
}

function authorityCenterFromText(authority?: string | null): BlueprintCenterKey | null {
  const a = String(authority || "").toLowerCase();
  if (!a) return null;
  if (a.includes("emotion") || a.includes("emoci") || a.includes("solar")) return "Solar_Plexus";
  if (a.includes("splen") || a.includes("esplén") || a.includes("esplen") || a.includes("spleen") || a.includes("milt") || a.includes("bazo")) return "Spleen";
  if (a.includes("sacral") || a.includes("sacraal")) return "Sacral";
  if (a.includes("ego") || a.includes("heart") || a.includes("hart") || a.includes("coraz")) return "Heart";
  if (a.includes("self") || a.includes("autopro")) return "G";
  if (a.includes("mental") || a.includes("env") || a.includes("entorno") || a.includes("outer")) return "Ajna";
  if (a.includes("lunar") || a.includes("moon") || a.includes("maan")) return "Root";
  return null;
}

function isNonSacralType(hdType?: string | null): boolean {
  const t = String(hdType || "").toLowerCase();
  return (
    t.includes("projector") ||
    t.includes("proyector") ||
    t.includes("manifestor") ||
    t.includes("manifestador") ||
    t.includes("reflector")
  );
}

export function pickTop3FocusAreas(args: {
  definedCenters: BlueprintCenterKey[];
  hdType?: string | null;
  authority?: string | null;
  locale: DisplayLocale;
}): { top3: FocusArea[]; additional: BlueprintCenterKey[] } {
  const definedSet = new Set<BlueprintCenterKey>(args.definedCenters);
  const picked: FocusArea[] = [];
  const used = new Set<BlueprintCenterKey>();

  const push = (key: BlueprintCenterKey | null | undefined, role: "open_amp" | "motor" | "authority" | "fallback") => {
    if (!key || used.has(key) || picked.length >= 3) return;
    const isDefined = definedSet.has(key);
    used.add(key);
    picked.push({
      key,
      isDefined,
      reason: focusReason(key, isDefined, role, args.locale),
    });
  };

  // Priority 1: Primary Open Amplifier
  if (isNonSacralType(args.hdType) && !definedSet.has("Sacral")) {
    push("Sacral", "open_amp");
  } else {
    const openPref: BlueprintCenterKey[] = [
      "Root",
      "Solar_Plexus",
      "Sacral",
      "Head",
      "Ajna",
      "Heart",
      "Spleen",
      "G",
      "Throat",
    ];
    const firstOpen = openPref.find((c) => !definedSet.has(c)) ?? null;
    push(firstOpen, "open_amp");
  }

  // Priority 2: Core Energy / Second High-Leverage Center
  if (definedSet.has("Sacral") && !used.has("Sacral")) {
    push("Sacral", "motor");
  } else if (!definedSet.has("Solar_Plexus") && !used.has("Solar_Plexus")) {
    push("Solar_Plexus", "open_amp");
  } else if (!definedSet.has("Root") && !used.has("Root")) {
    push("Root", "open_amp");
  }

  // Priority 3: Authority / Decision Compass
  const authCenter = authorityCenterFromText(args.authority);
  push(authCenter, "authority");

  // Backfill deterministically until 3 distinct centers are selected
  const backfillOrder: BlueprintCenterKey[] = [
    "Solar_Plexus",
    "Root",
    "Spleen",
    "Sacral",
    "G",
    "Throat",
    "Ajna",
    "Heart",
    "Head",
  ];
  for (const key of backfillOrder) {
    if (picked.length >= 3) break;
    push(key, "fallback");
  }

  const additional = CENTER_ORDER.filter((key) => !used.has(key));
  return { top3: picked, additional };
}

export function buildBlueprintSummary(args: {
  hdType?: string | null;
  authority?: string | null;
  definedCenters: BlueprintCenterKey[];
  top3: FocusArea[];
  locale: DisplayLocale;
}): string {
  const nl = args.locale === "nl";
  const es = args.locale === "es";
  const def = new Set(args.definedCenters);
  const firstOpen = args.top3.find((f) => !f.isDefined);
  const openName = firstOpen ? CENTER_COPY[args.locale][firstOpen.key].short : "";
  const nonSacral = isNonSacralType(args.hdType) || !def.has("Sacral");
  const authLow = String(args.authority || "").toLowerCase();

  if (nl) {
    const openShortNl = openName.toLowerCase();
    if (nonSacral && authLow.includes("splen")) {
      return "Je leest ruimtes scherp via je stille intuïtie, terwijl je open energiegebieden bewuste pauzes vragen voordat vermoeidheid opkomt.";
    }
    if (nonSacral && firstOpen) {
      return `Je energie werkt het best in korte, gerichte blokken; let vooral op je open ${openShortNl} om geleend tempo vroeg op te merken.`;
    }
    if (authLow.includes("emotion") && firstOpen) {
      return `Je draait op een vaste Sacrale motor met emotionele golven voor keuzes, terwijl je open ${openShortNl} als eerste druk van buiten oppikt.`;
    }
    if (firstOpen) {
      return `Je bouwt het best op je vaste energiecentra terwijl je open ${openShortNl} een fijn signaal blijft voor je dagelijkse tempo.`;
    }
    return "Al je energiecentra hebben een eigen vast ritme; korte pauzes en een rustige avondstop houden dat mooi in balans.";
  }

  if (es) {
    const openPhrase = firstOpen ? ES_OPEN_SHORT[firstOpen.key] : "";
    if (nonSacral && (authLow.includes("splen") || authLow.includes("esplén") || authLow.includes("esplen"))) {
      return "Lees los espacios con claridad a través de tu intuición silenciosa, mientras tus centros abiertos piden pausas reales antes de que aparezca el cansancio.";
    }
    if (nonSacral && firstOpen) {
      return `Tu energía rinde mejor en bloques claros y enfocados; observa primero ${openPhrase} para detectar a tiempo la prisa ajena.`;
    }
    if ((authLow.includes("emotion") || authLow.includes("emoci")) && firstOpen) {
      return `Funcionas con un motor Sacral constante y olas emocionales que guían tus decisiones, mientras ${openPhrase} es el primer lugar que nota la presión externa.`;
    }
    if (firstOpen) {
      return `Apoya tu día en tus centros constantes y observa ${openPhrase} como señal temprana de tu ritmo.`;
    }
    return "Tus centros mantienen un ritmo interno constante; una buena alimentación y un cierre nocturno claro los sostienen en equilibrio.";
  }

  if (nonSacral && authLow.includes("splen")) {
    return "You read rooms cleanly through quiet splenic intuition, while your open energy centers ask for honest pauses before fatigue builds.";
  }
  if (nonSacral && firstOpen) {
    return `Your energy works best in clean, focused bursts; watch your open ${openName} first to catch borrowed speed early.`;
  }
  if (authLow.includes("emotion") && firstOpen) {
    return `You run on a steady Sacral engine with emotional waves guiding decisions, while your open ${openName} is the first spot to catch outside rush.`;
  }
  if (firstOpen) {
    return `Build your day around your steady centers while keeping an eye on your open ${openName} for the earliest pacing cues.`;
  }
  return "Your centers carry consistent inner wiring; steady fuel and clear evening shutdown keep them balanced.";
}

export const CUPBOARD_STARTERS: CupboardStarter[] = [
  {
    name: "Magnesium Glycinate",
    goal: "winddown",
    defaultSlot: "evening",
    fact: {
      en: "Glycinate pairs magnesium with glycine: a gentle amino acid often saved for quiet evenings.",
      nl: "Glycinaat koppelt magnesium aan glycine: een zacht aminozuur dat vaak voor rustige avonden wordt bewaard.",
      es: "El glicinato une el magnesio con la glicina: un aminoácido suave que suele reservarse para las noches tranquilas.",
    },
  },
  {
    name: "Ashwagandha",
    goal: "winddown",
    defaultSlot: "evening",
    fact: {
      en: "An adaptogen often cycled gently during louder weeks rather than stacked every day.",
      nl: "Een adaptogeen dat vaak zacht in fases wordt gebruikt tijdens drukkere weken.",
      es: "Un adaptógeno que suele usarse en ciclos suaves durante semanas más intensas en lugar de tomarse todos los días.",
    },
  },
  {
    name: "L-Theanine",
    goal: "focus",
    defaultSlot: "midday",
    fact: {
      en: "Found naturally in green tea, L-Theanine softens sharp mental buzz without making you drowsy.",
      nl: "L-Theanine komt van nature voor in groene thee en verzacht scherpe onrust zonder je suf te maken.",
      es: "Presente de forma natural en el té verde, la L-Teanina suaviza el ruido mental intenso sin provocar sueño.",
    },
  },
  {
    name: "Omega-3",
    goal: "focus",
    defaultSlot: "morning",
    fact: {
      en: "Omega-3 fats are a steady baseline builder for clarity and calm focus over weeks.",
      nl: "Omega-3-vetzuren vormen over weken heen een rustige basis voor helderheid en focus.",
      es: "Los ácidos grasos Omega-3 construyen con el paso de las semanas una base constante de claridad y enfoque sereno.",
    },
  },
  {
    name: "Electrolytes",
    goal: "energy",
    defaultSlot: "midday",
    fact: {
      en: "Steady minerals keep energy level without borrowing tomorrow's alertness from extra caffeine.",
      nl: "Essentiële mineralen houden je energie op peil zonder extra cafeïne van morgen te lenen.",
      es: "Un aporte estable de minerales mantiene la energía pareja sin pedir prestada la lucidez de mañana con cafeína extra.",
    },
  },
  {
    name: "Creatine",
    goal: "energy",
    defaultSlot: "midday",
    fact: {
      en: "Creatine tops up short-burst cellular energy on days your body gives a clear yes to effort.",
      nl: "Creatine vult korte piekenergie aan op dagen dat je lichaam een duidelijk ja geeft voor inspanning.",
      es: "La creatina repone la energía celular de picos breves en los días en que tu cuerpo da un sí claro al esfuerzo.",
    },
  },
];

const EXTRA_STARTER_FACTS: Array<{ match: string; fact: Record<DisplayLocale, string> }> = [
  {
    match: "vitamin d3",
    fact: {
      en: "Vitamin D3 absorbs best alongside a meal containing fats, especially through darker months.",
      nl: "Vitamine D3 neem je het best bij een maaltijd met vetten voor een goede opname, vooral in donkere maanden.",
      es: "La Vitamina D3 se absorbe mejor junto a una comida con grasas, sobre todo en los meses con menos luz.",
    },
  },
  {
    match: "vitamin d",
    fact: {
      en: "Vitamin D3 absorbs best alongside a meal containing fats, especially through darker months.",
      nl: "Vitamine D3 neem je het best bij een maaltijd met vetten voor een goede opname, vooral in donkere maanden.",
      es: "La Vitamina D3 se absorbe mejor junto a una comida con grasas, sobre todo en los meses con menos luz.",
    },
  },
];

function findStarterMatch(name: string): CupboardStarter | null {
  const low = name.trim().toLowerCase();
  if (!low) return null;
  return (
    CUPBOARD_STARTERS.find(
      (s) =>
        s.name.toLowerCase() === low ||
        low.includes(s.name.toLowerCase()) ||
        s.name.toLowerCase().includes(low),
    ) ?? null
  );
}

export function starterFactForName(name: string, locale: DisplayLocale): string | null {
  const hit = findStarterMatch(name);
  if (hit) return hit.fact[locale];
  const low = name.trim().toLowerCase();
  if (!low) return null;
  const extra = EXTRA_STARTER_FACTS.find((e) => low.includes(e.match));
  return extra ? extra.fact[locale] : null;
}

export function starterDefaultSlotForName(name: string): ProtocolSlot | null {
  const hit = findStarterMatch(name);
  return hit ? hit.defaultSlot : null;
}

export function formatProtocolNoteKey(
  note: string | null | undefined,
): "protocols.v2.fbGood" | "protocols.v2.fbMuch" | null {
  if (note === "good") return "protocols.v2.fbGood";
  if (note === "too_much") return "protocols.v2.fbMuch";
  return null;
}

const KNOWN_STARTER_NAMES = new Set(CUPBOARD_STARTERS.map((s) => s.name.toLowerCase()));

function matchBackendSupplement(center: BlueprintCenterKey, baselineByCenter?: unknown): { name: string; note?: string } | null {
  if (!Array.isArray(baselineByCenter)) return null;
  for (const row of baselineByCenter) {
    if (!row || typeof row !== "object") continue;
    const c = normCenter(String((row as { center?: unknown }).center || ""));
    if (c !== center) continue;
    const items = (row as { items?: unknown }).items;
    if (!Array.isArray(items)) continue;
    for (const it of items) {
      if (!it || typeof it !== "object") continue;
      const action = String((it as { action?: unknown }).action || "");
      const name = String((it as { name?: unknown }).name || "").trim();
      const note = String((it as { note?: unknown }).note || "").trim();
      if (action === "decrease_or_pause" || !name) continue;
      if (KNOWN_STARTER_NAMES.has(name.toLowerCase())) {
        return { name, note: note || undefined };
      }
    }
  }
  return null;
}

export function getCenterMeta(center: BlueprintCenterKey, locale: DisplayLocale): { name: string; short: string } {
  const entry = CENTER_COPY[locale][center];
  return { name: entry.name, short: entry.short };
}

export function getCenterGuide(
  center: BlueprintCenterKey,
  isDefined: boolean,
  locale: DisplayLocale,
  baselineByCenter?: unknown,
): CenterGuideEntry {
  const rec = CENTER_COPY[locale][center];
  const slice = isDefined ? rec.steady : rec.open;
  const backendSupp = matchBackendSupplement(center, baselineByCenter);
  const supplement = backendSupp?.name || slice.supplement;
  const supplementWhy =
    backendSupp && backendSupp.name.toLowerCase() !== slice.supplement.toLowerCase()
      ? starterFactForName(backendSupp.name, locale) || slice.supplementWhy
      : slice.supplementWhy;
  return {
    key: center,
    isDefined,
    name: rec.name,
    short: rec.short,
    body: slice.body,
    question: slice.question,
    habit: slice.habit,
    env: slice.env,
    supplement,
    supplementWhy,
  };
}

export function resolveDialGuidance(args: {
  level: EnergyDialLevel;
  definedCenters: BlueprintCenterKey[];
  hdType?: string | null;
  authority?: string | null;
  locale: DisplayLocale;
}): DialGuidance {
  const nl = args.locale === "nl";
  const es = args.locale === "es";
  const def = new Set(args.definedCenters);
  const openSacral = !def.has("Sacral") || isNonSacralType(args.hdType);
  const openRoot = !def.has("Root");
  const openSolar = !def.has("Solar_Plexus");
  const authCenter = authorityCenterFromText(args.authority);

  if (args.level === 0) {
    if (openSacral) {
      return {
        center: "Sacral",
        spotlightSlot: "midday",
        slotOrder: ["midday", "evening", "morning"],
        message: nl
          ? "Lage batterij: nu plat rusten werkt beter dan doorbijten."
          : es
            ? "Batería baja: descansar en horizontal ahora rinde más que forzar."
            : "Low battery: horizontal rest now beats pushing through.",
      };
    }
    const lowCenter: BlueprintCenterKey = def.has("Solar_Plexus") ? "Solar_Plexus" : "Sacral";
    return {
      center: lowCenter,
      spotlightSlot: "evening",
      slotOrder: ["evening", "morning", "midday"],
      message: nl
        ? "Lage batterij: kies zacht herstel voor je weer gas geeft."
        : es
          ? "Batería baja: prioriza una recuperación suave antes de exigirte más."
          : "Low battery: favor gentle recovery before demanding output.",
    };
  }

  if (args.level === 1) {
    const midCenter: BlueprintCenterKey =
      authCenter && def.has(authCenter)
        ? authCenter
        : def.has("Sacral")
          ? "Sacral"
          : def.has("Spleen")
            ? "Spleen"
            : args.definedCenters[0] ?? "G";
    return {
      center: midCenter,
      spotlightSlot: "morning",
      slotOrder: ["morning", "midday", "evening"],
      message: nl
        ? "In balans: eet voedzaam en vertrouw op één fijn focusblok."
        : es
          ? "Ritmo equilibrado: aliméntate bien y confía en un bloque de enfoque."
          : "Balanced pace: fuel well and trust one focused block.",
    };
  }

  // level === 2 (Wired & fast)
  if (openRoot) {
    return {
      center: "Root",
      spotlightSlot: "midday",
      slotOrder: ["midday", "evening", "morning"],
      message: nl
        ? "Geleende haast bij open Wortel: pauzeer en reset je tempo."
        : es
          ? "Prisa prestada en la Raíz abierta: haz una pausa al mediodía y ajusta tu ritmo."
          : "Borrowed rush on open Root: pause midday and reset your pace.",
    };
  }
  if (openSolar) {
    return {
      center: "Solar_Plexus",
      spotlightSlot: "evening",
      slotOrder: ["evening", "midday", "morning"],
      message: nl
        ? "Overprikkeld veld: laat overgenomen sfeer los en bouw vroeg af."
        : es
          ? "Ambiente con mucha carga: suelta emociones ajenas y baja el ritmo temprano."
          : "Overstimulated field: shed borrowed moods and step down early.",
    };
  }
  return {
    center: "Root",
    spotlightSlot: "evening",
    slotOrder: ["evening", "midday", "morning"],
    message: nl
      ? "Hoog tempo: bouw bewust af zodat je zenuwstelsel kan landen."
      : es
        ? "Ritmo alto: baja la marcha a propósito para que tu sistema nervioso descanse."
        : "High tempo: step down deliberately so your nervous system can settle.",
  };
}

const _prunedPrefixes = new Set<string>();
const _DATE_SUFFIX_RE = /(\d{4}-\d{2}-\d{2})$/;

function pruneDatedStorageKeys(prefix: string, keepDays = 45): void {
  if (typeof window === "undefined" || _prunedPrefixes.has(prefix)) return;
  _prunedPrefixes.add(prefix);
  try {
    const cutoffDay = new Date(Date.now() - Math.max(1, keepDays) * 86_400_000).toISOString().slice(0, 10);
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const m = _DATE_SUFFIX_RE.exec(k);
      if (m && m[1] < cutoffDay) toRemove.push(k);
    }
    for (const k of toRemove) window.localStorage.removeItem(k);
  } catch {
    /* ignore storage errors */
  }
}

function dialStorageKey(userId: number, chartId: number, dayKey: string): string {
  return `hd-biohack:protocol-dial:v1:${userId}:${chartId}:${dayKey}`;
}

export function loadDialLevel(userId: number, chartId: number, dayKey: string): EnergyDialLevel {
  if (typeof window === "undefined") return 1;
  try {
    const raw = window.localStorage.getItem(dialStorageKey(userId, chartId, dayKey));
    if (raw === "0") return 0;
    if (raw === "1") return 1;
    if (raw === "2") return 2;
    return 1;
  } catch {
    return 1;
  }
}

export function saveDialLevel(
  userId: number,
  chartId: number,
  dayKey: string,
  level: EnergyDialLevel,
): void {
  if (typeof window === "undefined") return;
  pruneDatedStorageKeys("hd-biohack:protocol-dial:v1:", 45);
  try {
    window.localStorage.setItem(dialStorageKey(userId, chartId, dayKey), String(level));
  } catch {
    /* ignore storage quota */
  }
}

export function inferMomentFlipDetails(args: {
  slot: ProtocolSlot;
  title: string;
  why?: string;
  definedCenters: BlueprintCenterKey[];
  authority?: string | null;
  locale: DisplayLocale;
}): MomentFlipDetails {
  const nl = args.locale === "nl";
  const es = args.locale === "es";
  const def = new Set(args.definedCenters);
  const text = `${args.title} ${args.why || ""}`.toLowerCase();

  let center: BlueprintCenterKey;
  if (
    text.includes("root") ||
    text.includes("wortel") ||
    text.includes("raíz") ||
    text.includes("raiz") ||
    text.includes("rush") ||
    text.includes("haast") ||
    text.includes("prisa") ||
    text.includes("caffeine") ||
    text.includes("cafeine") ||
    text.includes("cafeïne") ||
    text.includes("cafeína") ||
    text.includes("cafeina") ||
    text.includes("electrolyte") ||
    text.includes("elektrolyt") ||
    text.includes("electrolit")
  ) {
    center = "Root";
  } else if (
    text.includes("solar") ||
    text.includes("emotion") ||
    text.includes("emoci") ||
    text.includes("gevoel") ||
    text.includes("wave") ||
    text.includes("golf") ||
    text.includes("ola") ||
    text.includes("magnesium") ||
    text.includes("magnesio")
  ) {
    center = "Solar_Plexus";
  } else if (
    text.includes("spleen") ||
    text.includes("milt") ||
    text.includes("bazo") ||
    text.includes("instinct") ||
    text.includes("instinto") ||
    text.includes("intu")
  ) {
    center = "Spleen";
  } else if (
    text.includes("head") ||
    text.includes("mind") ||
    text.includes("hoofd") ||
    text.includes("cabeza") ||
    text.includes("mente") ||
    text.includes("ajna") ||
    text.includes("theanine") ||
    text.includes("teanina") ||
    text.includes("omega")
  ) {
    center = text.includes("ajna") ? "Ajna" : "Head";
  } else if (
    text.includes("throat") ||
    text.includes("voice") ||
    text.includes("keel") ||
    text.includes("garganta") ||
    text.includes("voz")
  ) {
    center = "Throat";
  } else if (args.slot === "morning") {
    center = def.has("Sacral") ? "Sacral" : (authorityCenterFromText(args.authority) ?? "Spleen");
  } else if (args.slot === "midday") {
    center = !def.has("Root") ? "Root" : (!def.has("Sacral") ? "Sacral" : "G");
  } else {
    center = "Solar_Plexus";
  }

  const isDefined = def.has(center);
  const meta = CENTER_COPY[args.locale][center];
  const shortLink = nl
    ? `${meta.short} · ${isDefined ? "Stabiel" : "Open"}`
    : es
      ? `${meta.short} · ${isDefined ? "Estable" : ES_OPEN_ADJ[center]}`
      : `${isDefined ? "Steady" : "Open"} ${meta.short}`;
  const shortNl = meta.short.toLowerCase();
  const esOpenPhrase = ES_OPEN_SHORT[center];
  const esSteadyPhrase = ES_STEADY_SHORT[center];

  const fallbackBySlot: Record<ProtocolSlot, { headline: string; explain: string; notice: string }> = nl
    ? {
        morning: {
          headline: isDefined
            ? `Je vaste ${shortNl} houdt van een rustige eerste stap`
            : `Bescherm je open ${shortNl} voordat de dag luid wordt`,
          explain: isDefined
            ? "Echte voeding en daglicht zetten je natuurlijke ritme rustig aan zonder te leunen op adrenaline."
            : "Een stille start helpt je voelen wat vandaag echt van jou is voordat berichten en haast binnenkomen.",
          notice: "Meteen apps openen of op alleen koffie starten.",
        },
        midday: {
          headline: isDefined
            ? `Houd je ${shortNl} op peil tijdens het middagblok`
            : `Laat geleend tempo los uit je open ${shortNl}`,
          explain: isDefined
            ? "Een korte adempauze met water of beweging houdt je energie op peil tot de avond."
            : "Rond de middag sluipt andermans haast snel binnen. Een korte reset geeft je eigen ritme terug.",
          notice: "Sneller typen, gespannen kaak of nog snel doordrukken.",
        },
        evening: {
          headline: isDefined
            ? `Verzacht je ${shortNl} zodat diepe rust kan landen`
            : `Spoel overgenomen prikkels weg uit je open ${shortNl}`,
          explain: isDefined
            ? "Gedimd licht en een vaste avondstop helpen je motor en zenuwstelsel rustig uitschakelen."
            : "Tijd alleen helpt je loslaten wat niet van jou was, zodat je in je slaap echt herstelt.",
          notice: "Lichamelijk moe zijn maar in je hoofd nog doordraaien.",
        },
      }
    : es
      ? {
          morning: {
            headline: isDefined
              ? `A ${esSteadyPhrase} le sienta bien empezar con calma y buena base`
              : `Protege ${esOpenPhrase} antes de que el día suba de volumen`,
            explain: isDefined
              ? "Comida real y luz natural activan tu ritmo sin depender de la adrenalina."
              : "Un comienzo en silencio te ayuda a sentir qué es tuyo antes de abrir mensajes y prisas ajenas.",
            notice: "Abrir aplicaciones al despertar o arrancar solo con café.",
          },
          midday: {
            headline: isDefined
              ? `Sostén ${esSteadyPhrase} durante el bloque de la tarde`
              : `Suelta el ritmo prestado de ${esOpenPhrase}`,
            explain: isDefined
              ? "Una pausa breve con agua o movimiento mantiene tu energía pareja hasta la noche."
              : "A mediodía la urgencia ajena se cuela con facilidad. Un descanso corto te devuelve tu propio paso.",
            notice: "Mandíbula tensa, hacer tareas pequeñas con prisa o saltarte pausas.",
          },
          evening: {
            headline: isDefined
              ? `Suaviza ${esSteadyPhrase} para dar paso a un descanso profundo`
              : `Descarga el ruido absorbido en ${esOpenPhrase}`,
            explain: isDefined
              ? "Luz tenue y una señal clara de cierre ayudan a tu cuerpo a desconectar antes de dormir."
              : "Un rato a solas deja salir lo que no era tuyo para que el sueño realmente te recupere.",
            notice: "Notar el cuerpo sin fuerzas mientras la mente sigue girando.",
          },
        }
      : {
          morning: {
            headline: isDefined
              ? `Your steady ${meta.short} thrives on grounded fuel first`
              : `Protect your open ${meta.short} before the day gets loud`,
            explain: isDefined
              ? "Real food and morning daylight let your natural rhythm hum smoothly instead of pulling adrenaline."
              : "A quiet opening helps you hear your own pace before messages and outside pressure arrive.",
            notice: "Opening apps immediately or starting on coffee alone.",
          },
          midday: {
            headline: isDefined
              ? `Keep your steady ${meta.short} even through the afternoon`
              : `Unload borrowed speed from your open ${meta.short}`,
            explain: isDefined
              ? "A short pause with water or light movement keeps your energy level without borrowing tomorrow's alertness."
              : "By midday outside urgency creeps in easily. A brief reset returns you to your own natural pace.",
            notice: "Clenched jaw, racing through small tasks, or skipping breaks.",
          },
          evening: {
            headline: isDefined
              ? `Soften your ${meta.short} so deep rest can land`
              : `Release absorbed noise from your open ${meta.short}`,
            explain: isDefined
              ? "Dim light and a clear shutdown cue help your body switch off cleanly before sleep."
              : "Quiet solo space lets echoes from other people wash out so sleep actually restores you.",
            notice: "Feeling physically tired yet still mentally buzzing.",
          },
        };

  const f = fallbackBySlot[args.slot];
  const cleanWhy = (args.why || "").trim();
  const explain = cleanWhy.length >= 24 ? cleanWhy : f.explain;

  return {
    center,
    isDefined,
    shortLink,
    headline: f.headline,
    explain,
    notice: f.notice,
  };
}

export function fallbackGuardrails(
  definedCenters: BlueprintCenterKey[],
  hdType: string | null | undefined,
  locale: DisplayLocale,
): { doList: string[]; dontList: string[] } {
  const nl = locale === "nl";
  const es = locale === "es";
  const nonSacral = isNonSacralType(hdType) || !definedCenters.includes("Sacral");
  if (nonSacral) {
    return nl
      ? {
          doList: ["Rust voor je helemaal leeg bent.", "Wacht op een echte uitnodiging."],
          dontList: ["Generatoruren bijbenen met koffie.", "Andermans stemming meedragen."],
        }
      : es
        ? {
            doList: ["Descansa antes de llegar al límite.", "Espera una invitación clara antes de dar consejo."],
            dontList: ["Seguir el ritmo de un Generador a base de café.", "Cargar con ánimos intensos que no son tuyos."],
          }
        : {
            doList: ["Rest before you feel empty.", "Wait for clear invitations before advising."],
            dontList: ["Match Generator hours with extra coffee.", "Carry intense moods that are not yours."],
          };
  }
  return nl
    ? {
        doList: ["Wacht op een helder ja in je lijf.", "Gebruik je ochtend voor één fijne taak."],
        dontList: ["Beginnen uit mentale druk.", "Koffie stapelen na 14:00 bij haast."],
      }
    : es
      ? {
          doList: ["Sigue un sí claro del cuerpo antes que la prisa.", "Usa tu mañana para una tarea gratificante."],
          dontList: ["Empezar tareas por presión mental.", "Acumular café después de las 14:00 cuando hay prisa."],
        }
      : {
          doList: ["Follow a clear body yes over urgency.", "Use morning fuel for one satisfying task."],
          dontList: ["Start tasks out of mental pressure.", "Stack coffee after 2pm when hurried."],
        };
}
