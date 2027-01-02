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
    scrollCueBefore: "¿Es tu primera vez con Human Design?",
    scrollCueLink: "Empieza con las cinco ideas clave de abajo.",
    kicker: "Empieza por aquí",
    title: "¿Qué es Human Design?",
    lede1a: "¿Por qué una persona sostiene energía constante todo el día mientras otra rinde mejor en ráfagas enfocadas? ¿Por qué un consejo que a una amistad le funciona de maravilla a ti no te mueve?",
    lede1b: "El Diseño Humano ofrece un mapa para preguntas así.",
    lede1c: "A partir de tu fecha, hora y lugar de nacimiento traza un gráfico corporal: nueve centros conectados por canales y 64 puertas a lo largo del mapa.",
    lede2: "Ese mapa muestra dónde tu energía fluye de forma constante y dónde te abres a lo que ocurre a tu alrededor. Baseline calcula tu carta y la traduce en una guía práctica para el día a día.",
    keyDefined: "Centros definidos (rellenos):",
    keyDefinedBody: "Energía que funciona de manera constante en ti.",
    keyOpen: "Centros abiertos (contorno):",
    keyOpenBody: "Áreas que perciben y amplifican la energía de tu entorno.",
    keyGates: "Puertas (puntos dorados):",
    keyGatesBody: "Temas concretos situados en cada extremo de un canal.",
    caption: "Gráfico ilustrativo. Tu propia carta se verá diferente.",
    railLabel: "Cinco capítulos",
    tab1: "Tipo, Estrategia y Autoridad",
    tab2: "Los cinco tipos",
    tab3: "Perfil y Cruz de Encarnación",
    tab4: "Puertas, canales y clima del día",
    tab5: "Del clima del día a Protocolos",
    p1step: "01 de 05",
    p1h: "Tres preguntas que responde toda carta",
    p1lead: "Antes de entrar en detalles, una carta responde tres preguntas esenciales: qué clase de energía llevas, cómo moverte por la vida con menos fricción y cómo reconocer un sí o un no confiable. En Diseño Humano son tu Tipo, tu Estrategia y tu Autoridad.",
    typeH: "Tipo",
    typeP: "Tu patrón base de energía: constante y receptiva, rápida y receptiva, iniciadora, guía o reflectora. En el siguiente capítulo verás los cinco.",
    stratH: "Estrategia",
    stratP: "La forma de relacionarte con la vida que genera menos fricción para tu tipo. Cada tipo tiene la suya.",
    authH: "Autoridad",
    authP: "Tu filtro personal para decidir. En lugar de resolverlo todo con la mente, la Autoridad señala dónde surge una respuesta confiable en ti: una respuesta visceral, una ola emocional que se aclara con el tiempo o una señal intuitiva inmediata.",
    driftH: "Cuando estas tres señales se desajustan",
    driftP: "Forzar el paso solo con fuerza de voluntad deja sensaciones conocidas: frustración, rabia, amargura o decepción. El Diseño Humano las lee como señales útiles, no como defectos.",
    whereH: "Por dónde empieza Baseline",
    whereP: "Al guardar tu carta, estos tres pilares aparecen juntos arriba del todo en tu resumen. Si te llevas una sola idea de esta guía, empieza por aquí.",
    nextTypes: "Siguiente: Los cinco tipos",
    p2step: "02 de 05",
    p2h: "Los cinco tipos",
    p2lead: "Cada carta pertenece a uno de los cinco tipos. Abre cualquier tarjeta para ver cómo funciona en equilibrio y qué señales avisan que vas a contracorriente.",
    genOne: "Construye mejor cuando algo concreto despierta un sí visceral.",
    genBody: "Energía de trabajo sostenible que se activa cuando la vida te ofrece algo real a lo que responder. El Diseño Humano llama Sacral a ese motor. Cuando fluyes, la jornada deja satisfacción. La frustración indica que empezaste desde la presión o que dijiste sí por compromiso.",
    genStrat: "Estrategia: Esperar para responder",
    genMeta: "El tipo más común",
    mgOne: "Avanza rápido tras un sí genuino y avisa antes de cambiar de rumbo.",
    mgBody: "Energía Sacral conectada directamente a la Garganta, el centro de expresión y acción. Cuando algo es un sí auténtico, puedes ir a gran velocidad, saltar pasos y llevar varios proyectos a la vez. La rapidez llega después de la respuesta, no en su lugar. Todo encaja mejor cuando disfrutas el proceso y avisas a quienes te rodean.",
    mgStrat: "Estrategia: Responder y luego informar",
    manOne: "Su diseño inicia movimiento y avisa primero a las personas involucradas.",
    manBody: "Un impulso interior seguido de acción. La gente percibe tu fuerza al avanzar, por eso informar es clave: es un gesto claro que reduce la resistencia, no una forma de pedir permiso. La paz confirma que vas en buen camino. La rabia aparece cuando intentan controlar tu ritmo o cuando actúas sin avisar.",
    manStrat: "Estrategia: Informar antes de actuar",
    projOne: "Percibe cómo funcionan personas y sistemas, y comparte esa visión cuando hay invitación.",
    projBody: "Tu fortaleza está en guiar, no en trabajar sin pausa todo el día. Sin un motor Sacral constante, el diseño de un Proyector no busca sostener el mismo ritmo continuo que un Generador. La energía se recupera con reconocimiento genuino y descanso real. El éxito llega cuando guías a quien sí lo pidió. La amargura aparece al insistir donde nadie te invitó. Para un Proyector, \"todavía no\" también es una respuesta completa.",
    projStrat: "Estrategia: Esperar la invitación",
    refOne: "Percibe el pulso de personas y lugares, y da cerca de un mes a las decisiones grandes.",
    refBody: "Sin centros definidos, un Reflector percibe y refleja lo que sucede en su entorno. El lugar donde estás y la gente con quien compartes pesan más que en cualquier otro tipo. En el ambiente adecuado te sientes fiel a ti. La sorpresa y el asombro confirman un buen entorno; la decepción aparece cuando se fuerza una decisión o el espacio no te favorece.",
    refStrat: "Estrategia: Esperar un ciclo lunar",
    refMeta: "El tipo menos frecuente",
    curiousH: "¿Quieres descubrir cuál es el tuyo?",
    curiousP: "Tu tipo nace de cómo se conectan tus centros, así que ningún test puede adivinarlo. Crea tu carta y Baseline te mostrará tu Tipo, Estrategia y Autoridad.",
    prevLoop: "Anterior: Tipo, Estrategia y Autoridad",
    nextProfile: "Siguiente: Perfil y Cruz de Encarnación",
    p3step: "03 de 05",
    p3h: "Perfil y Cruz de Encarnación",
    p3lead: "El Tipo muestra cómo se mueve tu energía. El Perfil explica cómo aprendes y caminas por la vida, y tu Cruz de Encarnación nombra el tema de fondo que atraviesa lo que haces y valoras.",
    profileSub: "Perfil: dos números, seis líneas",
    profileLead: "Un perfil combina dos números, como 1/3 o 4/6. La primera línea corresponde al lado de Personalidad de tu carta: la faceta consciente que sueles reconocer en ti. La segunda viene del lado de Diseño, que actúa con más discreción de fondo.",
    personality: "Personalidad",
    design: "Diseño",
    line1: "Investigador (línea 1):",
    line1b: "Construye una base sólida antes de avanzar.",
    line2: "Ermitaño (línea 2):",
    line2b: "Cultiva dones naturales en calma hasta que alguien los reconoce y los llama.",
    line3: "Mártir (línea 3):",
    line3b: "Aprende más rápido probando, equivocándose y ajustando en la vida real.",
    line4: "Oportunista (línea 4):",
    line4b: "Encuentra impulso en amistades de confianza y círculos cercanos.",
    line5: "Hereje (línea 5):",
    line5b: "Las demás personas suelen buscar en esta línea soluciones prácticas.",
    line6: "Modelo de Rol (línea 6):",
    line6b: "Acumula experiencia en la primera etapa y luego inspira con su propio ejemplo.",
    crossSub: "Cruz de Encarnación: tu tema de vida",
    crossP: "Cuatro puertas principales forman tu Cruz de Encarnación: el Sol y la Tierra de Personalidad (conscientes) y el Sol y la Tierra de Diseño (inconscientes). En conjunto describen un tema vital recurrente. Cada Cruz lleva además un ángulo que muestra dónde se despliega: Ángulo Derecho (centrado en tu camino personal), Yuxtaposición (un enfoque fijo y singular) o Ángulo Izquierdo (desplegado junto a otras personas).",
    clickH: "A menudo, el momento en que todo encaja",
    clickP: "Muchas personas llegan por curiosidad sobre su Tipo y se quedan al leer su Perfil y su Cruz. Tu lectura completa de Perfil y el desglose de la Cruz te esperan en Carta, dentro de Explorar a fondo, en cuanto guardes tu carta.",
    prevTypes: "Anterior: Los cinco tipos",
    nextGates: "Siguiente: Puertas, canales y clima del día",
    p4step: "04 de 05",
    p4h: "Puertas, canales y clima del día",
    p4lead: "Si miras de cerca el gráfico corporal verás líneas que unen los centros. Cada línea es un canal con una puerta en cada extremo, y esas 64 puertas guardan los temas concretos de tu carta. Aquí también se encuentran tu carta natal fija y el cielo en movimiento.",
    statesH: "Tres estados en la carta",
    definedH: "Canal definido:",
    definedP: "Tienes ambas puertas desde el nacimiento, así que ese tema funciona de forma constante en ti cada día.",
    hangingH: "Puerta colgante:",
    hangingP: "Tienes una puerta activada mientras el otro extremo permanece abierto.",
    skyLabel: "cielo de hoy",
    bridgeH: "Puente temporal:",
    bridgeP: "Al moverse, el Sol, la Luna y los planetas activan puertas por todo el mapa. Cuando un tránsito toca el extremo que te falta de una puerta colgante, completa el canal durante unas horas o unos días.",
    weatherH: "Cómo funciona el clima del día",
    weatherP: "Tu carta natal permanece fija toda la vida. Encima de ella, los planetas siguen en movimiento. Baseline llama clima de la carta a la mezcla diaria entre tu diseño y los tránsitos del día, y lo verás en la pantalla Hoy.",
    yourChartH: "Tu carta",
    yourChartP: "Fijada al nacer. Los mismos centros, canales y puertas cada día.",
    todaySkyH: "Cielo de hoy",
    todaySkyP: "Sol, Luna y planetas en movimiento, activando puertas a su paso.",
    bridgesH: "Puentes:",
    bridgesP: "Un tránsito pasajero puede completar una puerta colgante por un tiempo y hacer que un tema que normalmente vives a medias se sienta entero de pronto.",
    openH: "Centros abiertos:",
    openP: "Los tránsitos pueden sumar presión o empuje temporal a través de los centros que captan el ambiente.",
    passingH: "Temas pasajeros:",
    passingP: "Algunos asuntos cobran más fuerza unos días y luego se calman cuando los planetas siguen avanzando.",
    roomH: "El espacio donde estás:",
    roomP: "Las personas y los lugares también influyen en los centros abiertos. Para un Reflector esto es aún más evidente, porque todos sus centros están abiertos.",
    layersH: "Dónde se unen ambas capas",
    layersP: "La pantalla Hoy muestra los puentes activos ahora mismo y cuánto duran. Son clima pasajero, no un cambio permanente en quien eres.",
    prevProfile: "Anterior: Perfil y Cruz de Encarnación",
    nextProto: "Siguiente: Del clima del día a Protocolos",
    p5step: "05 de 05",
    p5h: "Del clima del día a Protocolos",
    p5lead: "No puedes cambiar el cielo y tampoco necesitas memorizar 64 puertas para aprovechar tu carta. Baseline convierte tu diseño y el clima del día en una lista breve y práctica para la mañana, el mediodía y la noche.",
    morning: "Mañana",
    midday: "Mediodía",
    evening: "Noche",
    proto1a: "Apóyate en tu Estrategia y Autoridad:",
    proto1b: "Úsalas como tu referencia estable tanto en días tranquilos como en días intensos.",
    proto2a: "Adapta tu ritmo a los temas activos:",
    proto2b: "Ajusta el enfoque, las reuniones y el descanso cuando los tránsitos completen tus puertas colgantes o generen presión en centros abiertos.",
    proto3: "Los protocolos parten de hábitos pequeños y bien situados, empezando por lo que ya tienes en casa.",
    proto4a: "Descubre cómo se conectan dos cartas:",
    proto4b: "Guarda la carta de otra persona en Soul para leer en clave práctica cómo interactúan sus energías.",
    prevGates: "Anterior: Puertas, canales y clima del día",
    ctaH: "Qué pasa al crear una cuenta",
    cta1a: "Ingresa tus datos de nacimiento",
    cta1b: "Añade tu fecha, hora y lugar de nacimiento. Incluso una hora aproximada sirve para empezar.",
    cta2a: "Lee tu resumen",
    cta2b: "Tu Tipo, Estrategia, Autoridad, Perfil y Cruz de Encarnación aparecen juntos arriba en Carta, con Explorar a fondo disponible cuando quieras profundizar.",
    cta3a: "Abre Hoy y Protocolos",
    cta3b: "Consulta los puentes activos de hoy y revisa tu lista diaria en Protocolos.",
    create: "Crear cuenta",
    signin: "Iniciar sesión",
    trust: "El cálculo del chart corre en nuestro propio motor Swiss Ephemeris. Tus datos de nacimiento se quedan tuyos, bajo tu cuenta.",
    disclaimer: "Solo informativo, no es consejo médico.",
  },
};
