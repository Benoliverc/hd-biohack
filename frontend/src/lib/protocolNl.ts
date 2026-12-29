import {
  displayAuthority,
  displayCenter,
  displayChannelName,
  displayStrategy,
} from "@/lib/hdCore";

/**
 * Dutch for protocol lines the API still sends in English.
 * Supplement product names stay labeled; HD terms use Human Design Nederlands.
 * No em dashes or en dashes. Informal je/jij.
 */

const EXACT: Record<string, string> = {
  Morning: "Ochtend",
  Quiet: "Rustig",
  Steady: "Stabiel",
  Charged: "Opgeladen",
  Hyper: "Hoog",
  Drained: "Leeg",
  Low: "Laag",
  High: "Hoog",
  Midday: "Middag",
  Evening: "Avond",
  "On waking": "Bij het ontwaken",
  "With breakfast": "Bij het ontbijt",
  "Evening wind-down": "Avondafbouw",
  "Before noon": "Voor de middag",
  "Within 30 min of waking": "Binnen 30 min na het wakker worden",
  "Early wind-down · no late research tabs": "Vroeg afbouwen · geen late research-tabs",
  "Standard care for your chart (permanent)": "Standaardzorg voor je chart (vast)",
  "Standard care for your chart": "Standaardzorg voor je chart",
  "This week's transit adjustments (temporary)": "Aanpassingen van deze week (tijdelijk)",
  "Today's micro-adjustment (temporary)": "Micro-aanpassing van vandaag (tijdelijk)",
  "Grounding walk before messages": "Aardende wandeling vóór berichten",
  "Root weather: move the body before you take on the room's hurry.":
    "Wortel-weer: beweeg je lijf voordat je de haast van de ruimte overneemt.",
  "Name the Moon theme out loud once": "Zeg het Maanthema één keer hardop",
  "Anchor the new Moon gate without forcing a plan.":
    "Veranker de nieuwe Maanpoort zonder een plan te forceren.",
  "Skip extra stimulants · early wind-down": "Sla extra stimulanten over · vroeg afbouwen",
  "let motors finish the loop without borrowed fuel.":
    "laat de motoren de lus afmaken zonder geleende brandstof.",
  "Short alone reset before the day opens": "Korte reset alleen voordat de dag opent",
  "5-10 min, no feed": "5-10 min, geen feed",
  "Swap duplicate kit lead for a behavior: one supplement once per day.":
    "Vervang een dubbele kitlead door een gedrag: één supplement één keer per dag.",
  "Single-task window (25-50 min) · phone face-down":
    "Eén taak (25-50 min) · telefoon met het scherm naar beneden",
  "Single-task window (25-50 min)": "Eén taak (25-50 min)",
  "One focus only": "Maar één focus",
  "10-15 min, phone away": "10-15 min, telefoon weg",
  "5-10 min outdoors or hallway": "5-10 min buiten of in de gang",
  "5-15 min outdoors if possible": "5-15 min buiten als het kan",
  "60-90 min before bed": "60-90 min voor het slapen",
  "Last coffee/tea ~6-8h before bed": "Laatste koffie of thee 6-8 uur voor het slapen",
  "Quiet start: protein + no messages first": "Stille start: eerst eiwit, nog geen berichten",
  "Eat before Slack / news": "Eet vóór Slack of het nieuws",
  "protect the first hour so open centers don't borrow urgency.":
    "bescherm het eerste uur zodat open centra geen haast overnemen.",
  "Protein-forward meal": "Maaltijd met eiwit voorop",
  "Palm-sized protein + whole food": "Eiwit ter grootte van je handpalm, plus gewoon eten",
  "Steady fuel for Sacral response without a crash.":
    "Stabiele brandstof voor een Sacrale reactie, zonder een dip.",
  "Outdoor light walk": "Wandel in buitenlicht",
  "Daylight + short walk": "Daglicht en een korte wandeling",
  "Morning outdoor light + place that feels like home":
    "Ochtendlicht buiten, op een plek die als thuis voelt",
  "Protein + short alone walk: don't open Slack first":
    "Eiwit en een korte wandeling alleen: open Slack niet eerst",
  "Protein before messages": "Eiwit vóór berichten",
  "Fewer tabs before noon: one open question only":
    "Minder tabs vóór de middag: maar één open vraag",
  "Journal or park the rest": "Schrijf het op of parkeer de rest",
  "Midday work block": "Werkblok voor de middag",
  "One focus, phone face-down": "Eén focus, telefoon met het scherm naar beneden",
  "10-20 min": "10-20 min",
  "Screens down before the second wind": "Schermen uit vóór de tweede wind",
  "Skip coffee, pre-workout, late research tabs":
    "Sla koffie, pre-workout en late research-tabs over",
  "Close the day's loop before open centers soak overnight noise.":
    "Sluit de lus van de dag voordat open centra het nachtlawaai opnemen.",
  "No big decisions on the emotional crest": "Geen grote besluiten op de emotionele top",
  "Sleep on it; re-check tomorrow": "Slaap er een nacht over en kijk morgen opnieuw",
  "One Sacral check-in before the next block": "Eén Sacrale check voordat het volgende blok begint",
  "Respond first: don't initiate from a mental to-do crest.":
    "Reageer eerst: start niet vanaf een mentale to-do-top.",
  "Protect one initiation / inform window": "Bescherm één start- of informatiemoment",
  "One recognized window": "Eén erkend moment",
  "Invitation-only deep-work block": "Diep werk alleen op uitnodiging",
  "Projector battery is recognition + rest, not all-day output.":
    "De batterij van een Projector is erkenning en rust, niet de hele dag presteren.",
  "Short alone reset before the day opens.": "Korte reset alleen voordat de dag opent.",
  "Moon-gate soft start, no feed for 10 min": "Zachte Maanpoort-start, 10 min geen feed",
  "Water + light only": "Alleen water en licht",
  "New Moon gate: let the theme colour the morning before inputs.":
    "Nieuwe Maanpoort: laat het thema de ochtend kleuren voordat er input komt.",
  "Moon-gate pause: 3 breaths before the next yes":
    "Maanpoort-pauze: 3 ademhalingen vóór het volgende ja",
  "Stand, breathe, then decide": "Sta, adem, en beslis dan",
  "Novelty micro from today's Moon gate signal.":
    "Korte nieuwigheid vanuit het Maanpoort-signaal van vandaag.",
  "One sentence, then back to work": "Eén zin, en dan weer aan het werk",
  "Moon-note · 5 lines, no fix": "Maannotitie · 5 regels, geen oplossing",
  "Paper or notes app": "Papier of een notitie-app",
  "Close the Moon-gate day with notice, not optimization.":
    "Sluit de Maanpoort-dag met aandacht, niet met optimaliseren.",
  "Line-shift check: same gate, new flavour": "Lijnwissel: dezelfde poort, een nieuwe smaak",
  "2 min notice": "2 min aandacht",
  "Moon line moved: keep the gate, change the angle.":
    "De Maanlijn verschoof: houd de poort, verander de hoek.",
  "Drop one tab that belongs to yesterday's line": "Sluit één tab die bij de lijn van gisteren hoort",
  "Close it for good tonight": "Sluit die voor vannacht echt",
  "Line novelty: don't carry the old flavour into sleep.":
    "Lijn-nieuwigheid: neem de oude smaak niet mee de slaap in.",
  "Sun-line walk: 8 min outdoors": "Zonlijn-wandeling: 8 min buiten",
  "No podcast": "Geen podcast",
  "Sun theme line-shift: body before more certainty.":
    "Zonthema wisselt van lijn: eerst het lijf, dan meer zekerheid.",
  "Sun-line close: one sentence of theme": "Zonlijn-slot: één zin over het thema",
  "Write it, leave it": "Schrijf het op en laat het liggen",
  "Weekly theme nuance without a new stack.":
    "Nuance van het weekthema, zonder een nieuw dagritme.",
  "New Sun gate: orient before tasks": "Nieuwe Zon-poort: oriënteer je vóór de taken",
  "2 min quiet": "2 min stilte",
  "Weekly theme turn: orient, then respond.":
    "Het weekthema draait: oriënteer je, en reageer dan.",
  "Sun-gate single thread (25 min)": "Zon-poort, één draad (25 min)",
  "New Sun gate: one thread beats a new supplement.":
    "Nieuwe Zon-poort: één draad is beter dan een nieuw supplement.",
  "Sun-gate wind-down · no late research": "Zon-poort afbouw · geen late research",
  "Screens down early": "Schermen vroeg uit",
  "Protect the new weekly theme from overnight noise.":
    "Bescherm het nieuwe weekthema tegen nachtlawaai.",
  "Hanging-pressure notice, no force-bridge": "Merk de hangende druk, forceer geen brug",
  "Name the gate, don't chase it": "Benoem de poort, jaag er niet achteraan",
  "Sky pressing a hanging gate: information, not a to-do.":
    "De hemel drukt op een hangende poort: informatie, geen to-do.",
  "Release the chase: one breath for the open wire":
    "Laat de jacht los: één ademhaling voor de open draad",
  "No outreach required": "Je hoeft niemand te bereiken",
  "Hanging pressure clears or peaks: don't manufacture the bridge.":
    "Hangende druk zakt of piekt: maak de brug niet zelf.",
  "Conditioning check: is this urgency yours?": "Conditioneringscheck: is deze haast van jou?",
  "Body yes/no": "Lijf: ja of nee",
  "Bridges / temporary centers shifted: don't over-identify.":
    "Bruggen of tijdelijke centra verschoven: vereenzelvig je er niet mee.",
  "Aura hygiene after borrowed weather": "Aura-hygiëne na geleend weer",
  "Solo 15 min before sleep": "15 min alleen vóór het slapen",
  "Conditioning update: discharge before you call it identity.":
    "Conditioneringsupdate: ontlaad voordat je het je identiteit noemt.",
  "Continuity angle: same sky, new 10-min lens":
    "Continuïteit: dezelfde hemel, een nieuwe lens van 10 min",
  "One fresh question only": "Maar één nieuwe vraag",
  "Same conditioning day: novelty is the angle, not a new stack.":
    "Dezelfde conditioneringsdag: de nieuwigheid is de hoek, niet een nieuw dagritme.",
  "Open-center scan: what did you borrow this morning?":
    "Scan van open centra: wat heb je vanochtend geleend?",
  "Name one, drop one": "Benoem er één, en laat er één vallen",
  "Day-N continuity: watch amplification, don't invent weather.":
    "Dag-continuïteit: let op versterking, verzin geen weer.",
  "Day-N close: keep the theme, change the room":
    "Dag-slot: houd het thema, verander de ruimte",
  "Different chair / light": "Een andere stoel of ander licht",
  "Continuity novelty: same theme, different somatic set.":
    "Continuïteits-nieuwigheid: hetzelfde thema, een andere lichamelijke setting.",
  "Same theme, softer start": "Hetzelfde thema, een zachtere start",
  "Continuity day: don't force a new protocol; soften the entry.":
    "Continuïteitsdag: forceer geen nieuw protocol, maak de start zachter.",
  "Spleen/instinct weather: take the hit before the feed fills your Head.":
    "Milt-weer: neem de ingeving voordat de feed je Hoofd vult.",
  "Direction / identity reset: match Out & about weather with real sky.":
    "Richting en identiteit: stem buiten-weer af op de echte hemel.",
  "Emotional Authority: truth isn't in the peak of the wave.":
    "Emotionele autoriteit: de waarheid zit niet in de top van de golf.",
  "Open Head/Ajna soak mental pressure: certainty comes from one thread.":
    "Open Hoofd en Ajna nemen mentale druk op: zekerheid komt uit één draad.",
  "Keep the day's move sharp, not a full stack.":
    "Houd de move van de dag scherp, niet een vol dagritme.",
  "From your chart focus this week.": "Vanuit de focus van je chart deze week.",
  "Baseline kit: prefer what you already own; skip if evening lead already covers it.":
    "Basiskastje: gebruik wat je al hebt, en sla het over als de avondtip het al dekt.",
  "Baseline kit: protects sleep when Root or emotional weather is loud.":
    "Basiskastje: beschermt slaap wanneer Wortel of emotioneel weer luid is.",
  "Baseline kit: resets direction when G or Root are noisy.":
    "Basiskastje: zet de richting terug wanneer G-centrum of Wortel lawaai maken.",
  "As on your label / clinician guidance": "Zoals op het etiket of volgens je behandelaar",
  "Per label (often evening)": "Volgens het etiket (vaak 's avonds)",
  "By early afternoon": "Tegen de vroege middag",
  "Caffeine cutoff": "Cafeïnestop",
  "Body yes/no, then inform if MG": "Lijf ja of nee, en informeer daarna als je MG bent",
  "Then leave it": "En laat het dan liggen",
  "Downshift after a high-motor day.": "Schakel terug na een dag met veel motor.",
  "Evening transit support.": "Avondsteun vanuit de transit.",
  "Immune / intuition pulse.": "Immuun- en intuïtiepuls.",
  "Midday / around training": "Middag of rond de training",
  "Notice today's sky signal: colour the day without forcing a new stack.":
    "Merk het signaal van de hemel van vandaag: kleur de dag zonder een nieuw dagritme te forceren.",
  "Open or busy Root amplifies hurry: minerals before other people's urgency.":
    "Een open of drukke Wortel versterkt haast: mineralen vóór de urgentie van anderen.",
  "Quiet Head/Ajna pressure before the day's certainty loops open.":
    "Stille Hoofd- en Ajna-druk voordat de zekerheidslussen van de dag opengaan.",
  "Reduce over-analysis loops while the mind channel is bridged.":
    "Maak de analyse-lussen kleiner terwijl het mind-kanaal overbrugd is.",
  "Splenic weather is quiet: support instinct, don't override with tabs.":
    "Milt-weer is stil: steun het instinct, en overstem het niet met tabs.",
  "Transit-weighted midday support.": "Middagsteun met het gewicht van de transit.",
  "What's new vs yesterday": "Wat nieuw is t.o.v. gisteren",
  "Vitamin D3 with food": "Vitamine D3 met eten",
  "Per label / clinician guidance": "Volgens het etiket of volgens je behandelaar",
  "Spleen/immune weather: daylight in a softgel you own.":
    "Milt-weer: daglicht in een softgel die je al hebt.",
  "Magnesium Glycinate: close the motor loop": "Magnesium Glycinate: sluit de motorlus",
  "Charged day. Use what you own. Skip extra stimulants.":
    "Opgeladen dag. Gebruik wat je hebt. Sla extra stimulanten over.",
  // Guardrails (daily_plan.do / daily_plan.dont)
  "Only start work that gets a clear yes after the feelings have moved.": "Begin alleen aan werk dat een heldere ja krijgt nadat je gevoelens zijn gaan liggen.",
  "Only start work that gets a clear yes.": "Begin alleen aan werk dat een heldere ja krijgt.",
  "Only start work that gets a clear Sacral yes (sounds/body response).": "Begin alleen aan werk dat een heldere Sacrale ja krijgt (geluid of lijfsreactie).",
  "Initiate from FOMO or a mental to-do list before something responds.": "Initiëren vanuit FOMO of een mentale to-dolijst voordat iets zich aandient.",
  "Protect sleep and wait for recognition before giving heavy advice.": "Bescherm je slaap en wacht op erkenning voordat je zwaar advies geeft.",
  "Match Generator work hours with stimulants.": "Generator-werkuren proberen bij te benen met stimulanten.",
  "Inform the people affected before you initiate.": "Informeer de mensen die het raakt voordat je begint.",
  "Push through anger with more caffeine instead of informing.": "Door boosheid heen duwen met meer cafeïne in plaats van te informeren.",
  "Change room/people before changing your stack on a low day.": "Wissel van plek of gezelschap voordat je op een lage dag je routine verandert.",
  "Make identity-level decisions in one afternoon.": "Identiteitsbeslissingen nemen in één middag.",
  "Keep social initiation optional. Alone weather first.": "Houd sociaal initiatief optioneel. Eerst ruimte voor jezelf.",
  "Fill the calendar to match other people's pace.": "Je agenda volplannen op het tempo van anderen.",
  "Single-task the main move. Focus corner over multitasking.": "Doe één ding tegelijk. Focushoek boven multitasken.",
  "Context-switch every notification during the lead block.": "Bij elke melding schakelen tijdens je hoofdwerkblok.",
  "Take the inform / walk move outdoors when you can.": "Neem je informeer- of wandelmoment mee naar buiten als het kan.",
  "One clear conversation beats three half-present ones.": "Eén helder gesprek werkt beter dan drie half aanwezige.",
  "Get sky / trees before another indoor loop.": "Zoek lucht en bomen op voordat je weer binnen een rondje draait.",
  "Stack afternoon/evening caffeine when you feel other people's urgency.": "Extra cafeïne stapelen in de middag of avond bij de haast van anderen.",
  "Big decisions at the emotional peak.": "Grote beslissingen nemen op de emotionele piek.",
  "Others' feelings are not yours: don't take them as a decision.": "Andermans gevoelens zijn niet van jou: gebruik ze niet als beslissing.",
  // CENTER_STACKS adjust lines
  "Strict caffeine cutoff by early afternoon; favor grounding walks.": "Strikte cafeïnestop vroeg in de middag; kies voor aardende wandelingen.",
  "Avoid stacking stimulants on high-wave days; breathwork before decisions.": "Stapel geen stimulanten op dagen met hoge golven; ademhaling vóór besluiten.",
  "Cap information intake; single-task windows.": "Beperk je informatie-inname; werk in blokken met één taak.",
  "Journal open questions rather than forcing answers.": "Schrijf open vragen op in plaats van antwoorden te forceren.",
  "Honor sacral yes/no; don't push past true fatigue.": "Respecteer je sacrale ja of nee; duw niet door echte vermoeidheid heen.",
  "Schedule expression (calls, writing) when Throat is clear.": "Plan expressie (gesprekken, schrijven) wanneer je Keel helder is.",
  "Willpower is finite: one commitment window, then rest.": "Wilskracht is eindig: één afspraakblok, daarna rust.",
  "Trust first instinct; don't override with mental noise.": "Vertrouw op je eerste instinct; overstem het niet met mentale ruis.",
  "Protect place and people that feel like home.": "Bescherm plekken en mensen die als thuis voelen.",
  // Weekly / sky / directive defaults
  "Steady sky: follow Strategy and Authority.": "Stabiele hemel: volg je Strategie en Autoriteit.",
  "Steady day: follow Strategy and Authority.": "Stabiele dag: volg je Strategie en Autoriteit.",
  // Extra supplement_actions timings
  "Around training": "Rond de training",
  "Around training / midday": "Rond de training of middag",
  "As labelled": "Volgens etiket",
  "After a heavy meal": "Na een stevige maaltijd",
  "Away from high zinc if labelled": "Niet tegelijk met veel zink (volgens etiket)",
  "Away from minerals if labelled": "Niet tegelijk met mineralen (volgens etiket)",
  "Away from tea/coffee if labelled": "Niet tegelijk met thee of koffie (volgens etiket)",
  "Before effort": "Vóór inspanning",
  "Between meals if labelled": "Tussen maaltijden (volgens etiket)",
  "Early evening": "Vroege avond",
  "Empty stomach if labelled": "Op lege maag (volgens etiket)",
  "Evening with food if labelled": "'s Avonds met eten (volgens etiket)",
  "In coffee/tea if that's your ritual": "In koffie of thee als dat je ritueel is",
  "Morning away from big protein if labelled": "'s Ochtends los van veel eiwit (volgens etiket)",
  "Morning away from hot drinks if labelled": "'s Ochtends los van warme dranken (volgens etiket)",
  "Morning in coffee/tea if that's your ritual": "'s Ochtends in koffie of thee als dat je ritueel is",
  "Morning tea or capsule": "Ochtendthee of capsule",
  "Morning tea/capsule": "Ochtendthee of capsule",
  "Near bedtime": "Rond bedtijd",
  "Post-effort / evening": "Na inspanning of 's avonds",
  "Post-training or lunch": "Na training of lunch",
  "Pre-effort if that's your habit": "Vóór inspanning als dat je gewoonte is",
  "Pre-training": "Vóór de training",
  "With a carb-heavy meal": "Bij een koolhydraatrijke maaltijd",
  "With a heavy meal": "Bij een stevige maaltijd",
  "With a main meal": "Bij een hoofdmaaltijd",
  "With a meal": "Bij een maaltijd",
  "With dinner": "Bij het avondeten",
  "With fat if labelled": "Met vet (volgens etiket)",
  "With food": "Met eten",
  "With lunch": "Bij de lunch",
  "With plenty of water": "Met ruim water",
  "With protein-heavy meals if labelled": "Bij een eiwitrijke maaltijd (volgens etiket)",

};

const BAND: Record<string, string> = {
  Quiet: "Rustig",
  Steady: "Stabiel",
  Charged: "Opgeladen",
  Hyper: "Zeer hoog",
  Drained: "Leeg",
  Low: "Laag",
  High: "Hoog",
};

const DAY_ADJ_NL: Record<string, string> = {
  Quiet: "Rustige",
  Steady: "Stabiele",
  Charged: "Opgeladen",
  Hyper: "Zeer energieke",
  Drained: "Lege",
  Low: "Lage",
  High: "Hoge",
};

const SPACE_NL: Record<string, string> = {
  alone: "alleen",
  focus: "focus",
  out: "onderweg",
  people: "mensen",
  nature: "natuur",
};

const CONSIDER = " (consider adding)";

function nlCenterList(raw: string): string {
  return raw
    .split(/,\s*/)
    .map((c) => displayCenter(c.trim(), "nl"))
    .join(", ");
}

export function localizeProtocolText(locale: string, raw: string | null | undefined): string {
  const text = String(raw ?? "");
  if (!text || locale !== "nl") return text;
  const exact = EXACT[text];
  if (exact) return exact;
  if (text.endsWith(CONSIDER)) {
    const base = text.slice(0, -CONSIDER.length);
    const mapped = EXACT[base];
    return `${mapped || base} (overwegen toe te voegen)`;
  }
  const guardStrat = text.match(/^Follow Strategy \((.+)\) · decide with Authority \((.+)\)\.$/);
  if (guardStrat) {
    const st = guardStrat[1] === "your chart strategy" ? "je strategie" : displayStrategy(guardStrat[1], "nl");
    const au = guardStrat[2] === "your body's yes" ? "de ja van je lichaam" : displayAuthority(guardStrat[2], "nl");
    return `Volg je Strategie (${st}) · beslis met je Autoriteit (${au}).`;
  }
  const osTheme = text.match(/^(.+) operating system \+ open-center hygiene$/);
  if (osTheme) {
    return `${osTheme[1]}-ontwerp + rust voor open centra`;
  }
  const typeOs = text.match(/^(.+) Type OS: clear borrowed noise before you engage\.$/);
  if (typeOs) {
    const label = typeOs[1] === "Your" ? "Jouw" : typeOs[1];
    return `${label}-ontwerp: laat geleende ruis los voordat je reageert.`;
  }
  const bridgeWhy = text.match(/^(.+) bridge wants certainty: don't feed it with more inputs\.$/);
  if (bridgeWhy) {
    const name = bridgeWhy[1] === "Mind" ? "Hoofd" : bridgeWhy[1];
    return `${name}-brug zoekt zekerheid: voed hem niet met extra prikkels.`;
  }
  const focusWhy = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) \/ (alone|focus|out|people|nature): fewer tabs keeps temporary definition from looping\.$/);
  if (focusWhy) {
    return `${BAND[focusWhy[1]]} / ${SPACE_NL[focusWhy[2]]}: minder tabs voorkomt dat tijdelijke definitie blijft malen.`;
  }
  const dayUse = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) day\. Use what you own\. Skip extra stimulants\.$/);
  if (dayUse) {
    return `${DAY_ADJ_NL[dayUse[1]]} dag. Gebruik wat je hebt. Sla extra stimulanten over.`;
  }
  const skyNoteBridge = text.match(/^Channel (\d+-\d+) \(([^)]+)\) bridged involving ([^:]+): temporary conditioning; don't over-identify\.$/);
  if (skyNoteBridge) {
    const chName = displayChannelName(skyNoteBridge[1], skyNoteBridge[2], "nl");
    return `Kanaal ${skyNoteBridge[1]} (${chName}) overbrugd via ${nlCenterList(skyNoteBridge[3])}: tijdelijke conditionering; vereenzelvig je er niet mee.`;
  }
  const skyNoteNewly = text.match(/^Temporary definition in (.+): expect unfamiliar pressure\.$/);
  if (skyNoteNewly) {
    return `Tijdelijke definitie in ${nlCenterList(skyNoteNewly[1])}: verwacht onbekende druk.`;
  }
  const directiveBridge = text.match(/^Channel (\d+-\d+) \(([^)]+)\) is bridged today involving ([^.]+)\. Expect temporary conditioning on open centers; favor the evening wind-down stack and pause extra stimulants\.$/);
  if (directiveBridge) {
    const chName = displayChannelName(directiveBridge[1], directiveBridge[2], "nl");
    return `Kanaal ${directiveBridge[1]} (${chName}) is vandaag overbrugd via ${nlCenterList(directiveBridge[3])}. Verwacht tijdelijke conditionering op open centra; kies voor je avondafbouw en sla extra stimulanten over.`;
  }
  const chip = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) · (.+)$/);
  if (chip) return `${BAND[chip[1]]} · ${chip[2]}`;
  const weather = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) weather: (.+)$/);
  if (weather) {
    const tail = EXACT[weather[2]] || weather[2];
    return `${BAND[weather[1]]} weer: ${tail}`;
  }
  const sky = text.match(/^Sun in Gate (\d+) Line (\d+) \/ Earth in Gate (\d+) Line (\d+)$/);
  if (sky) {
    return `Zon in Poort ${sky[1]} Lijn ${sky[2]} / Aarde in Poort ${sky[3]} Lijn ${sky[4]}`;
  }
  const slotPrefix = text.match(/^(Morning|Midday|Evening): (.+)$/);
  if (slotPrefix) {
    const slotNl = EXACT[slotPrefix[1]] || slotPrefix[1];
    return `${slotNl}: ${localizeProtocolText("nl", slotPrefix[2])}`;
  }
  return text;
}
