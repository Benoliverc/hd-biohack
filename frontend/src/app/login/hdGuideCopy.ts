/**
 * Human Design section copy for the login page.
 * English is the v5 section, with the v5 curly apostrophe kept on the sky label.
 * Dutch and Spanish match the locked mockup language data.
 */

export const HD_GUIDE_LOCALES = ["en", "nl", "es"] as const;
export type HdGuideLocale = (typeof HD_GUIDE_LOCALES)[number];

export type HdGuideCopy = {
  scrollCueBefore: string;
  scrollCueLink: string;
  kicker: string;
  title: string;
  lede1a: string;
  lede1b: string;
  lede1c: string;
  lede2: string;
  keyDefined: string;
  keyDefinedBody: string;
  keyOpen: string;
  keyOpenBody: string;
  keyGates: string;
  keyGatesBody: string;
  caption: string;
  railLabel: string;
  tab1: string;
  tab2: string;
  tab3: string;
  tab4: string;
  tab5: string;
  p1step: string;
  p1h: string;
  p1lead: string;
  typeH: string;
  typeP: string;
  stratH: string;
  stratP: string;
  authH: string;
  authP: string;
  driftH: string;
  driftP: string;
  whereH: string;
  whereP: string;
  nextTypes: string;
  p2step: string;
  p2h: string;
  p2lead: string;
  genOne: string;
  genBody: string;
  genStrat: string;
  genMeta: string;
  mgOne: string;
  mgBody: string;
  mgStrat: string;
  manOne: string;
  manBody: string;
  manStrat: string;
  projOne: string;
  projBody: string;
  projStrat: string;
  refOne: string;
  refBody: string;
  refStrat: string;
  refMeta: string;
  curiousH: string;
  curiousP: string;
  prevLoop: string;
  nextProfile: string;
  p3step: string;
  p3h: string;
  p3lead: string;
  profileSub: string;
  profileLead: string;
  personality: string;
  design: string;
  line1: string;
  line1b: string;
  line2: string;
  line2b: string;
  line3: string;
  line3b: string;
  line4: string;
  line4b: string;
  line5: string;
  line5b: string;
  line6: string;
  line6b: string;
  crossSub: string;
  crossP: string;
  clickH: string;
  clickP: string;
  prevTypes: string;
  nextGates: string;
  p4step: string;
  p4h: string;
  p4lead: string;
  statesH: string;
  definedH: string;
  definedP: string;
  hangingH: string;
  hangingP: string;
  skyLabel: string;
  bridgeH: string;
  bridgeP: string;
  weatherH: string;
  weatherP: string;
  yourChartH: string;
  yourChartP: string;
  todaySkyH: string;
  todaySkyP: string;
  bridgesH: string;
  bridgesP: string;
  openH: string;
  openP: string;
  passingH: string;
  passingP: string;
  roomH: string;
  roomP: string;
  layersH: string;
  layersP: string;
  prevProfile: string;
  nextProto: string;
  p5step: string;
  p5h: string;
  p5lead: string;
  morning: string;
  midday: string;
  evening: string;
  proto1a: string;
  proto1b: string;
  proto2a: string;
  proto2b: string;
  proto3: string;
  proto4a: string;
  proto4b: string;
  prevGates: string;
  ctaH: string;
  cta1a: string;
  cta1b: string;
  cta2a: string;
  cta2b: string;
  cta3a: string;
  cta3b: string;
  create: string;
  signin: string;
  trust: string;
  disclaimer: string;
};

export const HD_GUIDE_COPY: Record<HdGuideLocale, HdGuideCopy> = {
  en: {
    scrollCueBefore: "New to Human Design?",
    scrollCueLink: "Start with the five ideas below.",
    kicker: "New to Human Design",
    title: "What is Human Design?",
    lede1a: "Why does one person run on steady, all-day energy while another works best in focused bursts? Why does advice that works for a friend leave you flat?",
    lede1b: "Human Design offers a map for questions like these.",
    lede1c: "Using your birth date, time, and place, it draws a bodygraph: nine centers joined by channels, with 64 gates along the way.",
    lede2: "A bodygraph shows where your energy runs steadily and where you stay open to the world around you. Baseline calculates your map and translates it into a practical daily guide.",
    keyDefined: "Defined centers (filled):",
    keyDefinedBody: "Energy that runs consistently in you.",
    keyOpen: "Open centers (outline):",
    keyOpenBody: "Areas that take in and amplify what is around you.",
    keyGates: "Gates (gold dots):",
    keyGatesBody: "Specific themes that sit at each end of a channel.",
    caption: "Illustrative bodygraph. Your own will look different.",
    railLabel: "Five chapters",
    tab1: "Type, Strategy, Authority",
    tab2: "The five types",
    tab3: "Profile and Incarnation Cross",
    tab4: "Gates, channels, and day weather",
    tab5: "From day weather to Protocols",
    p1step: "01 of 05",
    p1h: "Three questions every chart answers",
    p1lead: "Before any smaller detail, a chart answers three core questions: what kind of energy you carry, how to engage with life with less friction, and how to recognize a reliable yes or no. In Human Design these are your Type, your Strategy, and your Authority.",
    typeH: "Type",
    typeP: "Your baseline energy pattern: steady and responsive, fast and responsive, initiating, guiding, or reflective. The next chapter opens all five.",
    stratH: "Strategy",
    stratP: "The way of engaging with life that creates the least friction for your type. Each type has its own.",
    authH: "Authority",
    authP: "Your personal decision filter. Rather than deciding from the mind alone, Authority points to where a trustworthy answer shows up for you, such as a gut response, an emotional wave that clears with time, or a quick intuitive hit.",
    driftH: "When the three drift apart",
    driftP: "Pushing from willpower alone leaves a familiar feeling behind: frustration, anger, bitterness, or disappointment. Human Design treats those feelings as signals, not flaws.",
    whereH: "Where Baseline starts",
    whereP: "Save your chart and these three sit together at the top of Snapshot, before anything else. If you take only one thing from this guide, start here.",
    nextTypes: "Next: The five types",
    p2step: "02 of 05",
    p2h: "The five types",
    p2lead: "Every chart belongs to one of five types. Open a card to see how that type operates at its best, and what signals it is working against the grain.",
    genOne: "Builds best when something real draws out a gut yes.",
    genBody: "Steady work energy that switches on when life gives you something concrete to answer. Human Design calls this motor the Sacral. At its best, the work feels satisfying. Frustration is the sign that you started from pressure or said yes to please someone.",
    genStrat: "Strategy: To Respond",
    genMeta: "Most common type",
    mgOne: "Moves fast after a real yes, and lets others know before changing course.",
    mgBody: "Sacral energy with a direct route to the Throat, the center of expression and action. Once something is a true yes, you can move quickly, skip steps, and keep several tracks going at once. The speed comes after the response, not in place of it. Things go well when the work satisfies you and the people around you are not caught off guard.",
    mgStrat: "Strategy: To Respond (then inform)",
    manOne: "Built to start things, and to let the people affected know first.",
    manBody: "An inner urge, then action. People sense you coming, which is why informing matters: it is a courtesy that clears resistance, not a request for permission. Peace is the sign of a Manifestor on track. Anger shows up when others control your pace, or when you act without a word.",
    manStrat: "Strategy: To Inform",
    projOne: "Sees how people and systems work, and shares that insight where it is invited.",
    projBody: "Here to guide rather than grind. Without a consistent Sacral motor, Projectors are not built for the all-day doing of Generators. Energy returns through recognition and real rest. Success is guidance that lands with people who asked for it. Bitterness follows when you push to be heard where no one invited you in. For a Projector, \"not yet\" can be a complete answer.",
    projStrat: "Strategy: Wait for the Invitation",
    refOne: "Takes in people and places, and gives big decisions about a month.",
    refBody: "With no defined centers, Reflectors sample and mirror their surroundings. Where you are, and who you are with, matters more than for any other type. The right community leaves you feeling surprisingly like yourself. Surprise and delight mark a Reflector in a healthy place. Disappointment arrives when a choice is rushed or the setting does not suit you.",
    refStrat: "Strategy: Wait a Lunar Cycle",
    refMeta: "Rarest type",
    curiousH: "Curious which one is yours?",
    curiousP: "Your type comes from how your centers connect, so a quiz cannot guess it. Create your chart and Baseline names your Type, Strategy, and Authority.",
    prevLoop: "Previous: Type, Strategy, Authority",
    nextProfile: "Next: Profile and Incarnation Cross",
    p3step: "03 of 05",
    p3h: "Profile and Incarnation Cross",
    p3lead: "Type shows how your energy moves. Profile shows how you learn and move through life, and your Incarnation Cross names the broader theme running through what you do and care about.",
    profileSub: "Profile: two numbers, six lines",
    profileLead: "A profile pairs two numbers, such as 1/3 or 4/6. The first line comes from the Personality side of your chart, the conscious style you usually recognize in yourself. The second comes from the Design side, which runs more quietly underneath.",
    personality: "Personality",
    design: "Design",
    line1: "Investigator (researcher):",
    line1b: "Builds solid ground before moving.",
    line2: "Hermit (natural):",
    line2b: "Develops gifts in quiet solitude before being called out.",
    line3: "Martyr (experimenter):",
    line3b: "Learns fastest through real-world trial and error.",
    line4: "Opportunist (networker):",
    line4b: "Finds momentum through trusted friends and familiar circles.",
    line5: "Heretic (problem solver):",
    line5b: "Looked to by others for practical answers.",
    line6: "Role Model (example):",
    line6b: "Gathers lived experience early, then leads by example.",
    crossSub: "Incarnation Cross: your life theme",
    crossP: "Four primary gates form your Incarnation Cross: your conscious Personality Sun and Earth, and your unconscious Design Sun and Earth. Together they describe a recurring life theme. Each Cross also carries an angle showing where that theme plays out: Right Angle (focused on your personal path), Juxtaposition (a fixed, singular focus), or Left Angle (worked out through other people).",
    clickH: "Often the moment it clicks",
    clickP: "Many people arrive curious about their Type and stay when they read their Profile and Cross. Your full profile reading and Cross breakdown wait inside Chart, under Deep dive, once your chart is saved.",
    prevTypes: "Previous: The five types",
    nextGates: "Next: Gates, channels, and day weather",
    p4step: "04 of 05",
    p4h: "Gates, channels, and day weather",
    p4lead: "Look closely at a bodygraph and you will see lines linking the centers. Each line is a channel with a gate at both ends, and those 64 gates hold the specific themes of your chart. This is also where your fixed birth chart meets the moving sky.",
    statesH: "Three states on the chart",
    definedH: "Defined channel:",
    definedP: "You hold both gates from birth, so that theme runs steadily in you every day.",
    hangingH: "Hanging gate:",
    hangingP: "You hold one gate, while the other end stays open.",
    skyLabel: "today\u2019s sky",
    bridgeH: "Temporary bridge:",
    bridgeP: "As the Sun, Moon, and planets move, they activate gates across the board. When a transit lands on the missing end of your hanging gate, it completes the channel for a few hours or days.",
    weatherH: "How day weather works",
    weatherP: "Your birth chart stays fixed for life. Above it, the planets keep moving. Baseline calls the daily mix of your chart and today's transits chart weather, and it lives on your Today screen.",
    yourChartH: "Your chart",
    yourChartP: "Set at birth. The same centers, channels, and gates every day.",
    todaySkyH: "Today\u2019s sky",
    todaySkyP: "Sun, Moon, and planets on the move, lighting up gates as they go.",
    bridgesH: "Bridges:",
    bridgesP: "A passing transit can complete a hanging gate for a stretch, making a theme you only half carry feel suddenly whole.",
    openH: "Open centers:",
    openP: "Transits can add temporary pressure or pull through the centers that absorb what is around you.",
    passingH: "Passing themes:",
    passingP: "Some topics feel louder for a few days, then fade as the planets move on.",
    roomH: "The room you are in:",
    roomP: "People and places also condition open centers. Reflectors notice this most because every center is open for them.",
    layersH: "Where the two layers meet",
    layersP: "Today lists the bridges active for you right now and how long they last. They are passing weather, not a permanent change in who you are.",
    prevProfile: "Previous: Profile and Incarnation Cross",
    nextProto: "Next: From day weather to Protocols",
    p5step: "05 of 05",
    p5h: "From day weather to Protocols",
    p5lead: "You cannot change the sky, and you do not need to memorize 64 gates to use your chart. Baseline turns your design and today's weather into a short, checkable list for morning, midday, and evening.",
    morning: "Morning",
    midday: "Midday",
    evening: "Evening",
    proto1a: "Anchor to your Strategy and Authority:",
    proto1b: "Use them as your steady baseline on both quiet days and busy ones.",
    proto2a: "Pace around active themes:",
    proto2b: "Adjust focus, meetings, and rest when transits complete your hanging gates or add pressure to open centers.",
    proto3: "Protocols start with small, timed supports already in your home.",
    proto4a: "Read how two charts connect:",
    proto4b: "Save another person's chart in Soul for a short reading of how your two charts connect.",
    prevGates: "Previous: Gates, channels, and day weather",
    ctaH: "What happens after you create an account",
    cta1a: "Enter your birth details",
    cta1b: "Add your birth date, time, and place. Even an approximate time is enough to start.",
    cta2a: "Read your Snapshot",
    cta2b: "Your Type, Strategy, Authority, Profile, and Incarnation Cross appear together at the top of Chart, with Deep dive ready when you want more.",
    cta3a: "Open Today and Protocols",
    cta3b: "See today's active bridges and open your daily protocol list.",
    create: "Create account",
    signin: "Sign in",
    trust: "Chart calculation runs on our own Swiss Ephemeris engine. Your birth data stays yours, under your account.",
    disclaimer: "Informational only, not medical advice.",
  },
  nl: {
    scrollCueBefore: "Nieuw bij Human Design?",
    scrollCueLink: "Begin met de vijf basisprincipes hieronder.",
    kicker: "Nieuw bij Human Design",
    title: "Wat is Human Design?",
    lede1a: "Waarom heeft de één de hele dag constante energie, terwijl de ander het best werkt in korte, gerichte pieken? Waarom werkt advies dat voor een vriend geweldig uitpakt bij jou helemaal niet?",
    lede1b: "Human Design biedt een kaart voor dit soort vragen.",
    lede1c: "Op basis van je geboortedatum, -tijd en -plaats tekent het een BodyGraph: negen centra verbonden door kanalen, met in totaal 64 poorten.",
    lede2: "Een BodyGraph laat zien waar je energie stabiel stroomt en waar je open staat voor de wereld om je heen. Baseline berekent je kaart en vertaalt die naar een praktische dagelijkse gids.",
    keyDefined: "Gedefinieerde centra (gevuld):",
    keyDefinedBody: "Energie die bij jou constant aanwezig is.",
    keyOpen: "Open centra (omtrek):",
    keyOpenBody: "Gebieden die de energie om je heen opvangen en versterken.",
    keyGates: "Poorten (gouden stippen):",
    keyGatesBody: "Specifieke thema's aan elk uiteinde van een kanaal.",
    caption: "Voorbeeld van een BodyGraph. Jouw eigen chart ziet er anders uit.",
    railLabel: "Vijf hoofdstukken",
    tab1: "Type, Strategie, Autoriteit",
    tab2: "De vijf types",
    tab3: "Profiel en Incarnatiekruis",
    tab4: "Poorten, kanalen en dagweer",
    tab5: "Van dagweer naar Protocols",
    p1step: "01 van 05",
    p1h: "Drie vragen die elke chart beantwoordt",
    p1lead: "Nog vóór alle kleinere details beantwoordt een chart drie kernvragen: wat voor energie je meebrengt, hoe je met minder wrijving door het leven beweegt en hoe je een betrouwbaar ja of nee herkent. In Human Design zijn dat je Type, je Strategie en je Autoriteit.",
    typeH: "Type",
    typeP: "Je basisenergiepatroon: stabiel en responsief, snel en responsief, initiërend, begeleidend of reflectief. Het volgende hoofdstuk licht ze alle vijf toe.",
    stratH: "Strategie",
    stratP: "De manier van handelen die voor jouw type de minste wrijving geeft. Elk type heeft zijn eigen strategie.",
    authH: "Autoriteit",
    authP: "Je persoonlijke beslisfilter. In plaats van alleen met je hoofd te beslissen, laat je Autoriteit zien waar bij jou een betrouwbaar antwoord vandaan komt: een direct buikgevoel, een emotionele golf die met de tijd opklaart of een snelle intuïtieve ingeving.",
    driftH: "Wanneer de drie uiteenlopen",
    driftP: "Alleen op wilskracht doorduwen laat een bekend gevoel achter: frustratie, boosheid, bitterheid of teleurstelling. Human Design ziet die gevoelens als signalen, niet als gebreken.",
    whereH: "Waar Baseline begint",
    whereP: "Sla je chart op en deze drie staan samen bovenaan je overzicht, vóór al het andere. Als je één ding uit deze gids meeneemt, begin dan hier.",
    nextTypes: "Volgende: De vijf types",
    p2step: "02 van 05",
    p2h: "De vijf types",
    p2lead: "Elke chart hoort bij één van de vijf types. Open een kaart om te zien hoe dat type op zijn best werkt en welke signalen laten zien dat je tegen je energie in gaat.",
    genOne: "Bouwt het best wanneer iets concreets een duidelijk ja vanuit je buik oproept.",
    genBody: "Constante werkenergie die aangaat wanneer het leven je iets concreets geeft om op te reageren. Human Design noemt die motor het Sacraal. Op z'n best geeft het werk voldoening. Frustratie is het teken dat je onder druk begon of ja zei om iemand te plezieren.",
    genStrat: "Strategie: Wachten om te reageren",
    genMeta: "Meest voorkomende type",
    mgOne: "Schakelt snel na een echt ja en informeert anderen vóór een koerswijziging.",
    mgBody: "Sacrale energie met een directe route naar de Keel, het centrum van expressie en actie. Zodra iets een echt ja is, kun je snel schakelen, stappen overslaan en meerdere projecten tegelijk oppakken. De snelheid komt na het reageren, niet in plaats ervan. Het gaat goed wanneer het werk je voldoening geeft en de mensen om je heen niet worden overvallen.",
    mgStrat: "Strategie: Reageren en informeren",
    manOne: "Gebouwd om dingen in gang te zetten en betrokkenen vooraf te informeren.",
    manBody: "Een innerlijke aandrang, dan actie. Mensen voelen je aankomen, daarom is informeren belangrijk: het is beleefdheid die weerstand wegneemt, geen verzoek om toestemming. Vrede is het teken van een Manifestor op koers. Boosheid ontstaat wanneer anderen je tempo bepalen of wanneer je handelt zonder iets te laten weten.",
    manStrat: "Strategie: Informeren",
    projOne: "Ziet hoe mensen en systemen werken en deelt dat inzicht waar erom wordt gevraagd.",
    projBody: "Gemaakt om te begeleiden, niet om je de hele dag uit de naad te werken. Zonder constante Sacrale motor zijn Projectors niet gebouwd om net zo lang door te gaan als Generators. Energie komt terug door echte erkenning en voldoende rust. Succes is begeleiding die echt aanslaat bij mensen die erom vroegen. Bitterheid ontstaat wanneer je blijft duwen om gehoord te worden waar niemand je heeft uitgenodigd. Voor een Projector kan \"nog niet\" een volledig antwoord zijn.",
    projStrat: "Strategie: Wachten op de uitnodiging",
    refOne: "Neemt de sfeer van mensen en plekken op en gunt grote beslissingen ongeveer een maand.",
    refBody: "Zonder gedefinieerde centra proeven en weerspiegelen Reflectors hun omgeving. Waar je bent en met wie telt meer dan bij elk ander type. In de juiste kring voel je je verrassend echt jezelf. Verrassing en vreugde zijn de signalen van een Reflector op een gezonde plek. Teleurstelling komt wanneer een keuze te snel gaat of de omgeving niet bij je past.",
    refStrat: "Strategie: Wachten op een maancyclus",
    refMeta: "Zeldzaamste type",
    curiousH: "Benieuwd welke van jou is?",
    curiousP: "Je type volgt uit hoe jouw centra met elkaar verbonden zijn, dus een quiz kan het niet raden. Maak je chart aan en Baseline toont je Type, Strategie en Autoriteit.",
    prevLoop: "Vorige: Type, Strategie, Autoriteit",
    nextProfile: "Volgende: Profiel en Incarnatiekruis",
    p3step: "03 van 05",
    p3h: "Profiel en Incarnatiekruis",
    p3lead: "Type laat zien hoe je energie beweegt. Profiel laat zien hoe je leert en door het leven beweegt, en je Incarnatiekruis beschrijft de rode draad in wat je doet en belangrijk vindt.",
    profileSub: "Profiel: twee getallen, zes lijnen",
    profileLead: "Een profiel koppelt twee getallen, zoals 1/3 of 4/6. De eerste lijn komt van de Personality-kant van je chart, de bewuste stijl die je meestal in jezelf herkent. De tweede komt van de Design-kant, die stiller op de achtergrond meespeelt.",
    personality: "Personality",
    design: "Design",
    line1: "Onderzoeker (lijn 1):",
    line1b: "Bouwt eerst een stevig fundament voordat er actie volgt.",
    line2: "Kluizenaar (lijn 2):",
    line2b: "Ontwikkelt talenten in alle rust, totdat anderen daar een beroep op doen.",
    line3: "Martelaar (lijn 3):",
    line3b: "Leert het snelst door uitproberen en bijsturen in de praktijk.",
    line4: "Opportunist (lijn 4):",
    line4b: "Vindt momentum via vertrouwde vrienden en bekende kringen.",
    line5: "Ketter (lijn 5):",
    line5b: "Wordt door anderen gevraagd om praktische antwoorden.",
    line6: "Rolmodel (lijn 6):",
    line6b: "Verzamelt al vroeg rijke levenservaring en inspireert daarna door zelf het voorbeeld te geven.",
    crossSub: "Incarnatiekruis: je levensthema",
    crossP: "Vier primaire poorten vormen je Incarnatiekruis: je bewuste Personality Zon en Aarde, en je onbewuste Design Zon en Aarde. Samen beschrijven ze een terugkerend levensthema. Elk kruis heeft ook een hoek die laat zien waar dat thema speelt: Rechte hoek (gericht op je persoonlijke pad), Juxtapositie (een vaste, enkelvoudige focus), of Linkerhoek (uitgewerkt via andere mensen).",
    clickH: "Vaak het moment waarop het klikt",
    clickP: "Veel mensen beginnen uit nieuwsgierigheid naar hun Type en blijven hangen zodra ze hun Profiel en Incarnatiekruis lezen. Je volledige profiellezing en de uitleg van je Incarnatiekruis vind je in Chart, onder Verdieping, zodra je je chart hebt opgeslagen.",
    prevTypes: "Vorige: De vijf types",
    nextGates: "Volgende: Poorten, kanalen en dagweer",
    p4step: "04 van 05",
    p4h: "Poorten, kanalen en dagweer",
    p4lead: "Kijk goed naar een BodyGraph en je ziet lijnen tussen de centra. Elke lijn is een kanaal met een poort aan beide uiteinden, en die 64 poorten dragen de specifieke thema's van je chart. Hier komt je vaste geboortechart ook samen met de bewegende hemel.",
    statesH: "Drie vormen op de chart",
    definedH: "Gedefinieerd kanaal:",
    definedP: "Je hebt beide poorten vanaf je geboorte, dus dat thema werkt elke dag stabiel in jou.",
    hangingH: "Hangende poort:",
    hangingP: "Je hebt één poort, terwijl het andere uiteinde open blijft.",
    skyLabel: "hemel van vandaag",
    bridgeH: "Tijdelijke brug:",
    bridgeP: "Terwijl de Zon, Maan en planeten bewegen, activeren ze steeds andere poorten op de kaart. Wanneer een transit op het ontbrekende uiteinde van je hangende poort valt, maakt die het kanaal een paar uur of dagen compleet.",
    weatherH: "Hoe dagweer werkt",
    weatherP: "Je geboortechart blijft je leven lang vast. Daarboven blijven de planeten bewegen. Baseline noemt de dagelijkse mix van je chart en de transits van vandaag chartweer, en dat zie je op je Today-scherm.",
    yourChartH: "Jouw chart",
    yourChartP: "Vastgelegd bij geboorte. Elke dag dezelfde centra, kanalen en poorten.",
    todaySkyH: "Hemel van vandaag",
    todaySkyP: "Zon, Maan en planeten in beweging, die onderweg steeds andere poorten activeren.",
    bridgesH: "Bruggen:",
    bridgesP: "Een passerende transit kan een hangende poort even compleet maken, zodat een thema dat je maar half draagt opeens heel voelt.",
    openH: "Open centra:",
    openP: "Transits kunnen tijdelijk extra druk of aantrekkingskracht geven via de centra die je omgeving opvangen.",
    passingH: "Passerende thema's:",
    passingP: "Sommige onderwerpen zijn een paar dagen sterker aanwezig en vervagen weer zodra de planeten verder trekken.",
    roomH: "De ruimte waarin je bent:",
    roomP: "Ook mensen en plekken beïnvloeden je open centra. Reflectors merken dit het meest omdat elk centrum bij hen open is.",
    layersH: "Waar de twee lagen samenkomen",
    layersP: "Today toont de bruggen die nu voor jou actief zijn en hoe lang ze duren. Het is passerend weer, geen permanente verandering in wie je bent.",
    prevProfile: "Vorige: Profiel en Incarnatiekruis",
    nextProto: "Volgende: Van dagweer naar Protocols",
    p5step: "05 van 05",
    p5h: "Van dagweer naar Protocols",
    p5lead: "Je kunt de hemel niet veranderen en je hoeft de 64 poorten niet uit je hoofd te leren om je chart te gebruiken. Baseline zet je design en het weer van vandaag om in een korte, afvinkbare lijst voor ochtend, middag en avond.",
    morning: "Ochtend",
    midday: "Middag",
    evening: "Avond",
    proto1a: "Houd vast aan je Strategie en Autoriteit:",
    proto1b: "Gebruik ze als je stabiele basis op rustige én drukke dagen.",
    proto2a: "Pas je tempo aan rond actieve thema's:",
    proto2b: "Pas focus, afspraken en rust aan wanneer transits je hangende poorten compleet maken of druk zetten op je open centra.",
    proto3: "Protocols beginnen met kleine, goed getimede gewoontes en hulpmiddelen die je al in huis hebt.",
    proto4a: "Zie hoe twee charts op elkaar aansluiten:",
    proto4b: "Sla de chart van iemand anders op in Soul voor een korte lezing over hoe jullie twee charts op elkaar aansluiten.",
    prevGates: "Vorige: Poorten, kanalen en dagweer",
    ctaH: "Wat er gebeurt nadat je een account aanmaakt",
    cta1a: "Vul je geboortegegevens in",
    cta1b: "Vul je geboortedatum, -tijd en -plaats in. Zelfs een geschatte tijd is genoeg om te beginnen.",
    cta2a: "Lees je Basis",
    cta2b: "Je Type, Strategie, Autoriteit, Profiel en Incarnatiekruis verschijnen samen bovenaan Chart, en Verdieping staat klaar zodra je meer wilt weten.",
    cta3a: "Open Today en Protocols",
    cta3b: "Bekijk de actieve bruggen van vandaag en open je dagelijkse lijst in Protocols.",
    create: "Account aanmaken",
    signin: "Inloggen",
    trust: "De chartberekening draait op onze eigen Swiss Ephemeris-engine. Je geboortegegevens blijven van jou, onder jouw account.",
    disclaimer: "Alleen informatief, geen medisch advies.",
  },
  es: {
    scrollCueBefore: "¿Nuevo en Human Design?",
    scrollCueLink: "Empieza con las cinco ideas de abajo.",
    kicker: "Nuevo en Human Design",
    title: "¿Qué es Human Design?",
    lede1a: "¿Por qué una persona funciona con energía constante todo el día y otra rinde mejor en rachas focalizadas? ¿Por qué un consejo que le sirve a un amigo a ti te deja frío?",
    lede1b: "Human Design ofrece un mapa para preguntas como estas.",
    lede1c: "Con tu fecha, hora y lugar de nacimiento dibuja un bodygraph: nueve centros unidos por canales, con 64 puertas a lo largo del camino.",
    lede2: "Un bodygraph muestra dónde tu energía corre de forma constante y dónde te quedas abierto al mundo que te rodea. Baseline calcula tu mapa y lo traduce en una guía diaria práctica.",
    keyDefined: "Centros definidos (rellenos):",
    keyDefinedBody: "Energía que corre de forma consistente en ti.",
    keyOpen: "Centros abiertos (contorno):",
    keyOpenBody: "Zonas que toman y amplifican lo que hay a tu alrededor.",
    keyGates: "Puertas (puntos dorados):",
    keyGatesBody: "Temas concretos que se sientan en cada extremo de un canal.",
    caption: "Bodygraph ilustrativo. El tuyo se verá distinto.",
    railLabel: "Cinco capítulos",
    tab1: "Type, Strategy, Authority",
    tab2: "Los cinco types",
    tab3: "Profile e Incarnation Cross",
    tab4: "Gates, channels y el clima del día",
    tab5: "Del clima del día a Protocols",
    p1step: "01 de 05",
    p1h: "Tres preguntas que responde cada chart",
    p1lead: "Antes de cualquier detalle menor, un chart responde tres preguntas centrales: qué tipo de energía llevas, cómo entrar en la vida con menos fricción, y cómo reconocer un sí o un no fiable. En Human Design son tu Type, tu Strategy y tu Authority.",
    typeH: "Type",
    typeP: "Tu patrón de energía de base: constante y receptivo, rápido y receptivo, iniciador, guía o reflectante. El siguiente capítulo abre los cinco.",
    stratH: "Strategy",
    stratP: "La forma de entrar en la vida que crea menos fricción para tu type. Cada type tiene la suya.",
    authH: "Authority",
    authP: "Tu filtro personal de decisión. En lugar de decidir solo desde la mente, Authority señala dónde aparece en ti una respuesta de confianza, como una respuesta del cuerpo, una ola emocional que aclara con el tiempo, o un golpe intuitivo rápido.",
    driftH: "Cuando los tres se separan",
    driftP: "Empujar solo con fuerza de voluntad deja un sentimiento familiar: frustración, ira, amargura o decepción. Human Design trata esos sentimientos como señales, no como fallos.",
    whereH: "Dónde empieza Baseline",
    whereP: "Guarda tu chart y estos tres quedan juntos arriba en Snapshot, antes que nada. Si te llevas una sola cosa de esta guía, empieza aquí.",
    nextTypes: "Siguiente: Los cinco types",
    p2step: "02 de 05",
    p2h: "Los cinco types",
    p2lead: "Cada chart pertenece a uno de cinco types. Abre una tarjeta para ver cómo opera ese type en su mejor versión, y qué señales muestran que va a contracorriente.",
    genOne: "Construye mejor cuando algo real enciende un sí del cuerpo.",
    genBody: "Energía de trabajo constante que se enciende cuando la vida te da algo concreto a lo que responder. Human Design llama Sacral a ese motor. En su mejor momento, el trabajo se siente satisfactorio. La frustración es la señal de que empezaste desde la presión o dijiste sí para agradar a alguien.",
    genStrat: "Strategy: To Respond",
    genMeta: "Type más común",
    mgOne: "Se mueve rápido después de un sí real, y avisa a los demás antes de cambiar de rumbo.",
    mgBody: "Energía Sacral con una ruta directa a la Throat, el centro de expresión y acción. Cuando algo es un sí verdadero, puedes moverte rápido, saltarte pasos y llevar varias pistas a la vez. La velocidad llega después de la respuesta, no en su lugar. Las cosas van bien cuando el trabajo te satisface y las personas a tu alrededor no se quedan sorprendidas.",
    mgStrat: "Strategy: To Respond (then inform)",
    manOne: "Hecho para empezar cosas, y para avisar primero a las personas afectadas.",
    manBody: "Un impulso interior, luego la acción. La gente te siente llegar, por eso importa informar: es una cortesía que baja la resistencia, no un pedido de permiso. La paz es la señal de un Manifestor en curso. La ira aparece cuando otros controlan tu ritmo, o cuando actúas sin decir una palabra.",
    manStrat: "Strategy: To Inform",
    projOne: "Ve cómo funcionan las personas y los sistemas, y comparte esa mirada donde te invitan.",
    projBody: "Está aquí para guiar, no para deslomarse. Sin un motor Sacral constante, los Projectors no están hechos para el hacer de todo el día de los Generators. La energía vuelve con el reconocimiento y el descanso real. El éxito es una guía que aterriza con quien la pidió. La amargura sigue cuando empujas para que te oigan donde nadie te invitó. Para un Projector, \"todavía no\" puede ser una respuesta completa.",
    projStrat: "Strategy: Wait for the Invitation",
    refOne: "Toma personas y lugares, y da a las grandes decisiones cerca de un mes.",
    refBody: "Sin centros definidos, los Reflectors prueban y reflejan lo que les rodea. Dónde estás, y con quién, importa más que para cualquier otro type. La comunidad adecuada te deja sintiéndote sorprendentemente tú. La sorpresa y el disfrute marcan a un Reflector en un lugar sano. La decepción llega cuando una elección se apresura o el entorno no te conviene.",
    refStrat: "Strategy: Wait a Lunar Cycle",
    refMeta: "Type más raro",
    curiousH: "¿Curioso por saber cuál es el tuyo?",
    curiousP: "Tu type sale de cómo se conectan tus centros, así que un cuestionario no puede adivinarlo. Crea tu chart y Baseline nombra tu Type, Strategy y Authority.",
    prevLoop: "Anterior: Type, Strategy, Authority",
    nextProfile: "Siguiente: Profile e Incarnation Cross",
    p3step: "03 de 05",
    p3h: "Profile e Incarnation Cross",
    p3lead: "Type muestra cómo se mueve tu energía. Profile muestra cómo aprendes y te mueves por la vida, y tu Incarnation Cross nombra el tema más amplio que atraviesa lo que haces y lo que te importa.",
    profileSub: "Profile: dos números, seis líneas",
    profileLead: "Un profile une dos números, como 1/3 o 4/6. La primera línea viene del lado Personality de tu chart, el estilo consciente que sueles reconocer en ti. La segunda viene del lado Design, que corre más en silencio debajo.",
    personality: "Personality",
    design: "Design",
    line1: "Investigator (investigador):",
    line1b: "Construye suelo firme antes de moverse.",
    line2: "Hermit (natural):",
    line2b: "Desarrolla dones en soledad tranquila antes de que lo llamen afuera.",
    line3: "Martyr (experimentador):",
    line3b: "Aprende más rápido con prueba y error en el mundo real.",
    line4: "Opportunist (conectador):",
    line4b: "Encuentra impulso a través de amigos de confianza y círculos conocidos.",
    line5: "Heretic (solucionador):",
    line5b: "Otros buscan en él respuestas prácticas.",
    line6: "Role Model (ejemplo):",
    line6b: "Reúne experiencia vivida temprano y luego guía con el ejemplo.",
    crossSub: "Incarnation Cross: tu tema de vida",
    crossP: "Cuatro puertas primarias forman tu Incarnation Cross: tu Personality Sun y Earth conscientes, y tu Design Sun y Earth inconscientes. Juntas describen un tema de vida que vuelve. Cada Cross también lleva un ángulo que muestra dónde se juega ese tema: Right Angle (centrado en tu camino personal), Juxtaposition (un foco fijo y singular), o Left Angle (trabajado a través de otras personas).",
    clickH: "A menudo el momento en que encaja",
    clickP: "Muchas personas llegan curiosas por su Type y se quedan cuando leen su Profile y Cross. Tu lectura completa de profile y el desglose del Cross esperan dentro de Chart, bajo Deep dive, cuando tu chart esté guardado.",
    prevTypes: "Anterior: Los cinco types",
    nextGates: "Siguiente: Gates, channels y el clima del día",
    p4step: "04 de 05",
    p4h: "Gates, channels y el clima del día",
    p4lead: "Mira de cerca un bodygraph y verás líneas que unen los centros. Cada línea es un canal con una puerta en ambos extremos, y esas 64 puertas sostienen los temas concretos de tu chart. Aquí también se encuentran tu chart natal fijo y el cielo en movimiento.",
    statesH: "Tres estados en el chart",
    definedH: "Canal definido:",
    definedP: "Tienes ambas puertas desde el nacimiento, así que ese tema corre en ti de forma constante cada día.",
    hangingH: "Puerta colgante:",
    hangingP: "Tienes una puerta, mientras el otro extremo se queda abierto.",
    skyLabel: "today's sky",
    bridgeH: "Puente temporal:",
    bridgeP: "Mientras el Sol, la Luna y los planetas se mueven, activan puertas por todo el mapa. Cuando un tránsito cae en el extremo que te falta de tu puerta colgante, completa el canal durante unas horas o días.",
    weatherH: "Cómo funciona el clima del día",
    weatherP: "Tu chart natal se queda fijo de por vida. Encima, los planetas siguen moviéndose. Baseline llama chart weather a la mezcla diaria de tu chart y los tránsitos de hoy, y vive en tu pantalla Today.",
    yourChartH: "Tu chart",
    yourChartP: "Fijado al nacer. Los mismos centros, canales y puertas cada día.",
    todaySkyH: "Today's sky",
    todaySkyP: "Sol, Luna y planetas en movimiento, iluminando puertas a su paso.",
    bridgesH: "Puentes:",
    bridgesP: "Un tránsito de paso puede completar una puerta colgante un rato, y hacer que un tema que solo llevas a medias se sienta de golpe entero.",
    openH: "Centros abiertos:",
    openP: "Los tránsitos pueden añadir presión o tirón temporal a través de los centros que absorben lo que hay a tu alrededor.",
    passingH: "Temas de paso:",
    passingP: "Algunos temas se sienten más fuertes unos días y luego se apagan cuando los planetas siguen.",
    roomH: "La habitación en la que estás:",
    roomP: "Las personas y los lugares también condicionan los centros abiertos. Los Reflectors lo notan más porque cada centro está abierto para ellos.",
    layersH: "Donde se encuentran las dos capas",
    layersP: "Today lista los puentes activos para ti ahora mismo y cuánto duran. Es clima de paso, no un cambio permanente de quién eres.",
    prevProfile: "Anterior: Profile e Incarnation Cross",
    nextProto: "Siguiente: Del clima del día a Protocols",
    p5step: "05 de 05",
    p5h: "Del clima del día a Protocols",
    p5lead: "No puedes cambiar el cielo, y no necesitas memorizar 64 puertas para usar tu chart. Baseline convierte tu diseño y el clima de hoy en una lista corta que puedes ir marcando para la mañana, el mediodía y la noche.",
    morning: "Mañana",
    midday: "Mediodía",
    evening: "Noche",
    proto1a: "Ancla a tu Strategy y Authority:",
    proto1b: "Úsalos como tu baseline constante en días tranquilos y en días ocupados.",
    proto2a: "Ajusta el ritmo alrededor de los temas activos:",
    proto2b: "Ajusta el foco, las reuniones y el descanso cuando los tránsitos completen tus puertas colgantes o añadan presión a centros abiertos.",
    proto3: "Protocols empiezan con apoyos pequeños y a tiempo que ya tienes en casa.",
    proto4a: "Lee cómo se conectan dos charts:",
    proto4b: "Guarda el chart de otra persona en Soul para una lectura breve de cómo se conectan vuestros dos charts.",
    prevGates: "Anterior: Gates, channels y el clima del día",
    ctaH: "Qué pasa después de crear una cuenta",
    cta1a: "Introduce tus datos de nacimiento",
    cta1b: "Añade tu fecha, hora y lugar de nacimiento. Incluso una hora aproximada basta para empezar.",
    cta2a: "Lee tu Snapshot",
    cta2b: "Tu Type, Strategy, Authority, Profile e Incarnation Cross aparecen juntos arriba en Chart, con Deep dive listo cuando quieras más.",
    cta3a: "Abre Today y Protocols",
    cta3b: "Mira los puentes activos de hoy y abre tu lista diaria de protocols.",
    create: "Crear cuenta",
    signin: "Iniciar sesión",
    trust: "El cálculo del chart corre en nuestro propio motor Swiss Ephemeris. Tus datos de nacimiento se quedan tuyos, bajo tu cuenta.",
    disclaimer: "Solo informativo, no es consejo médico.",
  },
};
