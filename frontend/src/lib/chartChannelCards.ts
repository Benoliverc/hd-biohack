/**
 * Structured EN/NL guidance (In balance / Watch for / In practice) for all 36 channels,
 * plus helpers to extract a crisp 1-liner and "What it is" section from existing channel essays.
 * Subject-neutral / imperative voice keeps copy accurate for both own charts and saved people.
 * Uses type-only imports so pure Node 22 assertions can import this file directly.
 */
import type { Locale } from "@/lib/i18n/types";

export type ChannelCardGuidance = {
  inBalance: string;
  watchFor: string;
  inPractice: string;
};

type LocalizedChannelGuidance = {
  en: ChannelCardGuidance;
  nl: ChannelCardGuidance;
};

export const CHANNEL_CARD_GUIDANCE: Record<string, LocalizedChannelGuidance> = {
  "1-8": {
    en: {
      inBalance: "Offering an original point of view cleanly, trusting the right audience notices.",
      watchFor: "Polishing or pushing creative expression just to win immediate applause.",
      inPractice: "Share one unfiltered creative piece today without checking how it lands right away.",
    },
    nl: {
      inBalance: "Een eigen kijk rustig aanbieden en vertrouwen dat de juiste mensen het zien.",
      watchFor: "Creatieve uitingen oppoetsen of opdringen om direct applaus te krijgen.",
      inPractice: "Deel vandaag één eerlijk creatief idee zonder meteen op reacties te letten.",
    },
  },
  "2-14": {
    en: {
      inBalance: "Steady energy flowing down a direction that feels unmistakably authentic.",
      watchFor: "Pouring deep stamina into someone else's roadmap out of habit.",
      inPractice: "Name one project worth full fuel this week and trim one borrowed goal.",
    },
    nl: {
      inBalance: "Gestage energie langs een koers die helemaal eigen en kloppend voelt.",
      watchFor: "Veel uithoudingsvermogen stoppen in andermans plan uit gewoonte.",
      inPractice: "Kies deze week één project dat echte brandstof verdient en schrap één geleend doel.",
    },
  },
  "3-60": {
    en: {
      inBalance: "Letting quiet pauses incubate real change until the new pattern clicks.",
      watchFor: "Forcing reinvention on dull days instead of respecting the off-cycle.",
      inPractice: "When restlessness hits, protect ten calm minutes before changing anything.",
    },
    nl: {
      inBalance: "Stille pauzes benutten tot echte vernieuwing vanzelf doorbreekt.",
      watchFor: "Op vlakke dagen verandering forceren in plaats van het ritme te volgen.",
      inPractice: "Pak bij onrust eerst tien rustige minuten voordat iets wordt omgegooid.",
    },
  },
  "4-63": {
    en: {
      inBalance: "Testing ideas patiently until a reliable, shareable answer emerges.",
      watchFor: "Turning casual moments into endless loops of mental doubt and debate.",
      inPractice: "Write down one open question and park it until fresh evidence shows up.",
    },
    nl: {
      inBalance: "Ideeën rustig toetsen tot een betrouwbaar, deelbaar antwoord ontstaat.",
      watchFor: "Gewone momenten laten uitlopen in eindeloze twijfel en hoofddebatten.",
      inPractice: "Schrijf één open vraag op en parkeer die tot er nieuw bewijs is.",
    },
  },
  "5-15": {
    en: {
      inBalance: "Honoring natural daily flow so others feel grounded inside that tempo.",
      watchFor: "Cramming into a rigid external schedule that fights the body's pace.",
      inPractice: "Keep one daily anchor routine flexible enough to breathe around energy.",
    },
    nl: {
      inBalance: "Het eigen dagritme eren zodat anderen vanzelf meebewegen in die rust.",
      watchFor: "Een strak extern schema volgen dat botst met het natuurlijke tempo.",
      inPractice: "Houd vandaag één vast dagmoment soepel genoeg om mee te ademen.",
    },
  },
  "6-59": {
    en: {
      inBalance: "Opening deep warmth and access gradually as mutual clarity builds.",
      watchFor: "Jumping straight to high closeness before trust has caught up.",
      inPractice: "Slow down one meaningful conversation and let closeness unfold over time.",
    },
    nl: {
      inBalance: "Diepe warmte en nabijheid stap voor stap openen naarmate helderheid groeit.",
      watchFor: "Te snel vol in nabijheid duiken voordat het vertrouwen meekomt.",
      inPractice: "Vertraag één belangrijk gesprek en geef vertrouwen de tijd om te landen.",
    },
  },
  "7-31": {
    en: {
      inBalance: "Stepping into group direction calmly when peers ask for guidance.",
      watchFor: "Taking the wheel uninvited and running into unnecessary resistance.",
      inPractice: "Offer one concise direction note only when a group actually opens the floor.",
    },
    nl: {
      inBalance: "Kalm richting geven zodra een groep om duidelijke leiding vraagt.",
      watchFor: "Ongevraagd het stuur grijpen en onnodige weerstand oproepen.",
      inPractice: "Geef één korte koerssuggestie alleen wanneer een groep ruimte maakt.",
    },
  },
  "9-52": {
    en: {
      inBalance: "Anchoring deep, quiet focus on a single detail until the piece finishes.",
      watchFor: "Fragmenting attention across tabs and treating restlessness as failure.",
      inPractice: "Protect one uninterrupted twenty-five minute block for a single concrete task.",
    },
    nl: {
      inBalance: "Diepe, stille focus op één detail houden tot het werk echt af is.",
      watchFor: "Aandacht versnipperen over taken en onrust zien als falen.",
      inPractice: "Bescherm één ononderbroken blok van vijfentwintig minuten voor één taak.",
    },
  },
  "10-20": {
    en: {
      inBalance: "Speaking honestly in the moment without over-rehearsing.",
      watchFor: "Performing a polished version of the self to win approval.",
      inPractice: "Say the simple, true version first and let it breathe.",
    },
    nl: {
      inBalance: "Eerlijk spreken in het moment zonder eerst alles te repeteren.",
      watchFor: "Een gepolijste versie laten zien om goedkeuring te winnen.",
      inPractice: "Zeg eerst de simpele, eerlijke versie en laat die even rusten.",
    },
  },
  "10-34": {
    en: {
      inBalance: "Moving forward on personal conviction backed by genuine body power.",
      watchFor: "Charging ahead on pride or busyness without checking real alignment.",
      inPractice: "Pause for one breath before moving so strength serves a chosen path.",
    },
    nl: {
      inBalance: "Vooruitgaan vanuit eigen overtuiging met echte lichaamskracht erachter.",
      watchFor: "Doorstomen uit trots of drukte zonder te voelen of het echt klopt.",
      inPractice: "Wacht één ademhaling voor actie zodat kracht een bewuste koers dient.",
    },
  },
  "10-57": {
    en: {
      inBalance: "Trusting quiet body instincts that protect authenticity and safety.",
      watchFor: "Overriding a clear gut hunch just to keep everyone comfortable.",
      inPractice: "Notice one subtle body signal early today and adjust posture or pace.",
    },
    nl: {
      inBalance: "Vertrouwen op stille lichaamssignalen die echtheid en veiligheid bewaken.",
      watchFor: "Een helder intuïtief signaal negeren om anderen gerust te stellen.",
      inPractice: "Merk vandaag vroeg één subtiel lichaamssignaal op en pas het tempo aan.",
    },
  },
  "11-56": {
    en: {
      inBalance: "Turning vivid ideas into crisp stories that spark reflection.",
      watchFor: "Talking through half-formed concepts as though every idea needs action.",
      inPractice: "Label one thought out loud as just a story worth exploring, not a plan.",
    },
    nl: {
      inBalance: "Levende ideeën omzetten in heldere verhalen die aan het denken zetten.",
      watchFor: "Half-gare ideeën delen alsof elk idee meteen actie vraagt.",
      inPractice: "Benoem één gedachte hardop als verhaal om te verkennen, nog niet als plan.",
    },
  },
  "12-22": {
    en: {
      inBalance: "Sharing heartfelt words when the emotional mood actually feels open.",
      watchFor: "Forcing warmth or social charm during a flat or closed wave.",
      inPractice: "Check mood readiness before answering an intense message or invite.",
    },
    nl: {
      inBalance: "Oprechte woorden delen zodra de emotionele stemming echt open voelt.",
      watchFor: "Warmte of gezelligheid forceren tijdens een vlakke of gesloten golf.",
      inPractice: "Voel eerst of de stemming klopt voordat een intens bericht beantwoord wordt.",
    },
  },
  "13-33": {
    en: {
      inBalance: "Taking private space to digest experiences before sharing the wisdom.",
      watchFor: "Retelling raw events before reflection turns memory into insight.",
      inPractice: "Keep one recent lesson private for a day until the clear takeaway appears.",
    },
    nl: {
      inBalance: "Eigen ruimte nemen om ervaringen te verwerken voor het verhaal gedeeld wordt.",
      watchFor: "Rauwe gebeurtenissen doorvertellen voor reflectie er inzicht van maakt.",
      inPractice: "Houd één recente ervaring een dag voor jezelf tot de kern helder wordt.",
    },
  },
  "16-48": {
    en: {
      inBalance: "Pairing patient practice with genuine skill expressed when ready.",
      watchFor: "Waiting forever for perfection or winging it without real depth.",
      inPractice: "Pick one skill worth steady practice and ship a small honest sample.",
    },
    nl: {
      inBalance: "Geduldig oefenen koppelen aan echte vaardigheid op het juiste moment.",
      watchFor: "Eindeloos op perfectie wachten of iets afraffelen zonder diepte.",
      inPractice: "Kies één vaardigheid voor gestage oefening en toon één klein eerlijk resultaat.",
    },
  },
  "17-62": {
    en: {
      inBalance: "Organizing observations into crisp, practical details others can use.",
      watchFor: "Delivering opinions as rigid verdicts that leave zero room to discuss.",
      inPractice: "Turn one big critique into two concrete facts and one open question.",
    },
    nl: {
      inBalance: "Waarnemingen ordenen tot concrete details waar anderen mee verder kunnen.",
      watchFor: "Meningen brengen als harde oordelen zonder ruimte voor gesprek.",
      inPractice: "Maak van één grote opmerking twee concrete feiten en één open vraag.",
    },
  },
  "18-58": {
    en: {
      inBalance: "Spotting improvements with lightness so fixing brings genuine joy.",
      watchFor: "Sliding into relentless fault-finding toward work, peers, or self.",
      inPractice: "Offer one helpful polish today, then leave everything else untouched.",
    },
    nl: {
      inBalance: "Verbeteringen zien met luchtigheid zodat bijstellen echt plezier geeft.",
      watchFor: "Afdrijven naar voortdurende kritiek op werk, anderen of het eigen stuk.",
      inPractice: "Bied vandaag één zinvolle verbetering aan en laat de rest gewoon rusten.",
    },
  },
  "19-49": {
    en: {
      inBalance: "Clear agreements and honest expectations around time, money, and care.",
      watchFor: "Absorbing unmet needs quietly until sudden resentment spikes.",
      inPractice: "State one concrete need before agreeing to a shared commitment.",
    },
    nl: {
      inBalance: "Heldere afspraken en eerlijke verwachtingen rond tijd, geld en zorg.",
      watchFor: "Stil ieders behoeften opvangen tot er plots onvrede oploopt.",
      inPractice: "Benoem één concrete behoefte voordat een gezamenlijke afspraak vastligt.",
    },
  },
  "20-34": {
    en: {
      inBalance: "Moving decisively on live energy that clearly fits the moment.",
      watchFor: "Staying perpetually busy out of momentum rather than genuine yes.",
      inPractice: "Pause between tasks long enough to feel whether energy still backs the next one.",
    },
    nl: {
      inBalance: "Daadkrachtig bewegen op levende energie die echt bij het moment past.",
      watchFor: "Altijd druk blijven op automatische piloot zonder een echte ja.",
      inPractice: "Las een korte pauze in tussen taken om te voelen of de energie nog meegaat.",
    },
  },
  "20-57": {
    en: {
      inBalance: "Voicing crisp intuitive hits plainly while the timing stays live.",
      watchFor: "Second-guessing quiet knowing into silence or dramatic exaggeration.",
      inPractice: "When a calm instinct lands, state it in one short, neutral sentence.",
    },
    nl: {
      inBalance: "Heldere intuïtieve signalen simpel uitspreken zolang de timing leeft.",
      watchFor: "Stil weten kapotanalyseren tot zwijgen of juist te groot maken.",
      inPractice: "Komt er een rustig intuïtief signaal langs, benoem het in één neutrale zin.",
    },
  },
  "21-45": {
    en: {
      inBalance: "Leading resources fairly with clear boundaries and shared trust.",
      watchFor: "Gripping every detail out of fear of losing control or standing.",
      inPractice: "Delegate one small decision cleanly and avoid stepping back in to steer.",
    },
    nl: {
      inBalance: "Middelen eerlijk sturen met duidelijke grenzen en wederzijds vertrouwen.",
      watchFor: "Elk detail vasthouden uit angst voor verlies van controle of positie.",
      inPractice: "Draag één kleine keuze helder over zonder alsnog terug te sturen.",
    },
  },
  "23-43": {
    en: {
      inBalance: "Letting an insight incubate until it can be shared in clear, simple terms.",
      watchFor: "Blurt-sharing raw downloads before listeners are ready to hear them.",
      inPractice: "Wait until invited, then explain the breakthrough in one plain sentence.",
    },
    nl: {
      inBalance: "Een inzicht laten rijpen tot het helder en simpel gedeeld kan worden.",
      watchFor: "Ruwe ingevingen eruit gooien voordat luisteraars er klaar voor zijn.",
      inPractice: "Wacht op een opening en vat de doorbraak in één gewone zin samen.",
    },
  },
  "24-61": {
    en: {
      inBalance: "Giving big questions quiet breathing room until insight lands naturally.",
      watchFor: "Looping anxiously on unsolved mysteries late at night or under pressure.",
      inPractice: "Step into quiet movement for fifteen minutes instead of pushing for an answer.",
    },
    nl: {
      inBalance: "Grote vragen stille ruimte geven tot het inzicht vanzelf landt.",
      watchFor: "Onrustig blijven malen over onopgeloste vragen onder tijdsdruk.",
      inPractice: "Ga vijftien minuten rustig bewegen in plaats van naar een antwoord te duwen.",
    },
  },
  "25-51": {
    en: {
      inBalance: "Channeling bold courage into leaps that expand spirit and honesty.",
      watchFor: "Chasing intense competition just to prove worth or rattle a room.",
      inPractice: "Choose one brave first step aimed at growth rather than outdoing others.",
    },
    nl: {
      inBalance: "Moed richten op sprongen die ruimte en eerlijkheid vergroten.",
      watchFor: "Felle competitie opzoeken om eigen waarde te bewijzen.",
      inPractice: "Kies één dappere eerste stap voor groei in plaats van winnen van anderen.",
    },
  },
  "26-44": {
    en: {
      inBalance: "Backing ideas and people honestly, pairing instinct with real rest.",
      watchFor: "Selling a pitch harder than true belief or stamina can sustain.",
      inPractice: "Check integrity before promoting anything and stop once the point lands.",
    },
    nl: {
      inBalance: "Eerlijk achter ideeën en mensen staan, met instinct en genoeg rust.",
      watchFor: "Iets harder verkopen dan het echte geloof of de energie kan dragen.",
      inPractice: "Toets of een aanbod echt klopt en stop zodra de boodschap is geland.",
    },
  },
  "27-50": {
    en: {
      inBalance: "Caring generously with clear, sustainable values that protect energy.",
      watchFor: "Carrying everyone's weight until exhaustion turns care into resentment.",
      inPractice: "Keep one supportive boundary clear so help stays steady and generous.",
    },
    nl: {
      inBalance: "Gul zorgen met heldere, houdbare waarden die de energie beschermen.",
      watchFor: "Ieders last dragen tot uitputting zorg omslaat in wrevel.",
      inPractice: "Houd één zorgzame grens helder zodat steun warm en blijvend blijft.",
    },
  },
  "28-38": {
    en: {
      inBalance: "Standing firm for challenges that genuinely deepen meaning and craft.",
      watchFor: "Turning small, pointless friction into draining battles out of stubbornness.",
      inPractice: "Before pushing back, ask plainly whether the friction actually matters.",
    },
    nl: {
      inBalance: "Stevig staan voor uitdagingen die echt zin en verdieping geven.",
      watchFor: "Kleine zinloze wrijving uit koppigheid opblazen tot vermoeiende strijd.",
      inPractice: "Vraag voor tegenin gaan even nuchter of deze strijd er echt toe doet.",
    },
  },
  "29-46": {
    en: {
      inBalance: "Committing fully to the rare experiences that invite whole-body discovery.",
      watchFor: "Saying yes too quickly and feeling trapped halfway through the cycle.",
      inPractice: "Pause before promising, reserving a full yes for what truly earns immersion.",
    },
    nl: {
      inBalance: "Voluit kiezen voor de zeldzame ervaringen die echte ontdekking brengen.",
      watchFor: "Te snel ja zeggen en halverwege vastlopen in de belofte.",
      inPractice: "Pauzeer voor toezeggen en bewaar een volle ja voor wat echt klopt.",
    },
  },
  "30-41": {
    en: {
      inBalance: "Honoring desire as creative fuel while waiting for emotional clarity.",
      watchFor: "Expecting one new chapter to deliver every imagined feeling at once.",
      inPractice: "Enjoy the spark of a wish lightly without rushing into a big promise.",
    },
    nl: {
      inBalance: "Verlangen zien als brandstof terwijl emotionele helderheid groeit.",
      watchFor: "Verwachten dat één nieuw hoofdstuk elk verbeeld gevoel meteen waarmaakt.",
      inPractice: "Geniet licht van een nieuwe wens zonder meteen een grote belofte te doen.",
    },
  },
  "32-54": {
    en: {
      inBalance: "Climbing steadily toward lasting goals guided by grounded instinct.",
      watchFor: "Chasing status or pace jumps that bypass what the body can sustain.",
      inPractice: "Name one durable next step instead of stretching for three promotions at once.",
    },
    nl: {
      inBalance: "Gestage ambitie richten op blijvende groei op gevoel en timing.",
      watchFor: "Tempo of status najagen dat voorbijgaat aan wat het lichaam kan dragen.",
      inPractice: "Kies één houdbare vervolgstap in plaats van drie sprongen tegelijk.",
    },
  },
  "34-57": {
    en: {
      inBalance: "Pairing real stamina with split-second instinct in the present moment.",
      watchFor: "Charging ahead on raw force while missing quiet caution signals.",
      inPractice: "Check immediate body comfort before scaling effort on a demanding day.",
    },
    nl: {
      inBalance: "Echte kracht koppelen aan direct instinct in het huidige moment.",
      watchFor: "Op pure kracht doorlopen en zachte waarschuwingen missen.",
      inPractice: "Check op een drukke dag even of het lichaam nog rustig meekomt.",
    },
  },
  "35-36": {
    en: {
      inBalance: "Meeting new chapters with curiosity and letting the wave settle first.",
      watchFor: "Chasing novelty purely to escape boredom or emotional discomfort.",
      inPractice: "Wait out one emotional swing before starting a brand-new adventure.",
    },
    nl: {
      inBalance: "Nieuwe hoofdstukken nieuwsgierig ingaan nadat de golf even landt.",
      watchFor: "Steeds iets nieuws opzoeken puur om verveling of ongemak te ontlopen.",
      inPractice: "Wacht één emotionele golf af voordat een nieuw avontuur begint.",
    },
  },
  "37-40": {
    en: {
      inBalance: "Warm loyalty held together by explicit, fair give-and-take.",
      watchFor: "Assuming unspoken bargains hold until quiet exhaustion breaks trust.",
      inPractice: "Spell out one mutual expectation plainly so rest and effort stay balanced.",
    },
    nl: {
      inBalance: "Warme loyaliteit gesteund door heldere, eerlijke wederkerigheid.",
      watchFor: "Uitgaan van onuitgesproken afspraken tot stille moeheid vertrouwen breekt.",
      inPractice: "Spreek één wederzijdse verwachting helder uit voor evenwicht in rust en inzet.",
    },
  },
  "39-55": {
    en: {
      inBalance: "Letting emotional waves move freely so passion stays honest and alive.",
      watchFor: "Judging low moods as broken or provoking reactions just to feel movement.",
      inPractice: "Give a flat mood simple music or space instead of forcing bright energy.",
    },
    nl: {
      inBalance: "Emotionele golven vrij laten bewegen zodat bezieling echt en levend blijft.",
      watchFor: "Lage stemmingen zien als fout of reacties uitlokken voor beweging.",
      inPractice: "Geef een vlakke bui wat rust of muziek in plaats van opgewektheid forceren.",
    },
  },
  "42-53": {
    en: {
      inBalance: "Entering worthwhile cycles clearly and finishing cleanly before restarting.",
      watchFor: "Opening fresh projects while old loose ends quietly siphon stamina.",
      inPractice: "Close or consciously release one lingering loop before beginning the next.",
    },
    nl: {
      inBalance: "Waardevolle cycli bewust starten en netjes afronden voor iets nieuws.",
      watchFor: "Nieuwe projecten openen terwijl oude eindjes stil energie wegzuigen.",
      inPractice: "Rond één openstaand project af of laat het bewust los voor de volgende start.",
    },
  },
  "47-64": {
    en: {
      inBalance: "Letting scattered memories settle until a meaningful story clicks.",
      watchFor: "Demanding instant logical sense from fog that simply needs time.",
      inPractice: "Park confusing details overnight and watch clarity arrive in pieces.",
    },
    nl: {
      inBalance: "Losse herinneringen laten bezinken tot een zinvol verhaal klikt.",
      watchFor: "Direct logische zin eisen uit mist die gewoon tijd nodig heeft.",
      inPractice: "Parkeer verwarrende details een nacht en laat helderheid in stukjes komen.",
    },
  },
};

const FALLBACK_GUIDANCE: LocalizedChannelGuidance = {
  en: {
    inBalance: "Using this steady wiring cleanly with Strategy and Authority.",
    watchFor: "Forcing this theme nonstop or shrinking back from it.",
    inPractice: "Notice one moment today where this strength works without extra push.",
  },
  nl: {
    inBalance: "Deze vaste bedrading rustig gebruiken met Strategy en Authority.",
    watchFor: "Dit thema continu forceren of juist wegdrukken.",
    inPractice: "Merk vandaag één moment op waarop deze kracht vanzelf werkt.",
  },
};

export function channelCardGuidance(key: string, locale: Locale): ChannelCardGuidance {
  const entry = CHANNEL_CARD_GUIDANCE[key] ?? FALLBACK_GUIDANCE;
  return entry[locale];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripLeadingChannelName(line: string, names: readonly string[]): string {
  let out = line.trim();
  const candidates = names
    .map((n) => n.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const name of candidates) {
    const escaped = escapeRegExp(name);
    const re = new RegExp(`^${escaped}\\s+(?:is\\s+)?`, "i");
    if (re.test(out)) {
      const stripped = out.replace(re, "").trim();
      if (stripped.length >= 12) {
        out = stripped.charAt(0).toUpperCase() + stripped.slice(1);
        break;
      }
    }
  }
  return out;
}

/**
 * Pull a scannable 1-liner and the "What it is" / "Wat het is" section body
 * out of an existing channel essay, trimming redundant leading channel names.
 */
export function extractChannelPreview(
  essayText: string,
  channelNamesToStrip: readonly string[] = [],
): { oneLiner: string; whatItIs: string } {
  const paras = (essayText || "")
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const rawFirst = paras[0] || "";
  const oneLiner = stripLeadingChannelName(rawFirst, channelNamesToStrip);
  const whatPara = paras.find((p) => /^(?:What it is|Wat het is)\n/i.test(p));
  const whatItIs = whatPara
    ? whatPara.replace(/^(?:What it is|Wat het is)\n+/i, "").trim()
    : rawFirst;
  return { oneLiner, whatItIs };
}
