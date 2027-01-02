import {
  displayAuthority,
  displayCenter,
  displayChannelName,
  displayStrategy,
} from "@/lib/hdCore";
import { localizeProtocolTextEs } from "@/lib/protocolEs";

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
  Hyper: "Zeer hoog",
  Drained: "Uitgeput",
  Low: "Laag",
  High: "Hoog",
  Midday: "Middag",
  Evening: "Avond",
  "On waking": "Direct na het opstaan",
  "With breakfast": "Bij het ontbijt",
  "Evening wind-down": "Afbouwen in de avond",
  "Before noon": "Vóór de middag",
  "Within 30 min of waking": "Binnen 30 min na het opstaan",
  "Early wind-down · no late research tabs": "Vroeg afbouwen · geen late browsertabs",
  "Standard care for your chart (permanent)": "Vaste basis voor jouw chart (blijvend)",
  "Standard care for your chart": "Vaste basis voor jouw chart",
  "This week's transit adjustments (temporary)": "Aanpassingen van deze week (tijdelijk)",
  "Today's micro-adjustment (temporary)": "Kleine bijsturing van vandaag (tijdelijk)",
  "Grounding walk before messages": "Aardende wandeling vóór je berichten",
  "Root weather: move the body before you take on the room's hurry.":
    "Wortelweer: beweeg eerst je lijf voordat je de haast om je heen overneemt.",
  "Name the Moon theme out loud once": "Zeg het maanthema één keer hardop",
  "Anchor the new Moon gate without forcing a plan.":
    "Sta even stil bij de nieuwe Maanpoort zonder meteen een plan te forceren.",
  "Skip extra stimulants · early wind-down": "Geen extra oppeppers · vroeg afbouwen",
  "let motors finish the loop without borrowed fuel.":
    "laat je energie rustig tot stilstand komen zonder geleende brandstof.",
  "Short alone reset before the day opens": "Korte reset alleen voordat de dag begint",
  "5-10 min, no feed": "5-10 min, geen scherm",
  "Swap duplicate kit lead for a behavior: one supplement once per day.":
    "Vervang een dubbel supplement door een gewoonte: één supplement per dag is genoeg.",
  "Single-task window (25-50 min) · phone face-down":
    "Eén taak tegelijk (25-50 min) · telefoon omgedraaid",
  "Single-task window (25-50 min)": "Eén taak tegelijk (25-50 min)",
  "One focus only": "Maar één focus",
  "10-15 min, phone away": "10-15 min, telefoon weg",
  "5-10 min outdoors or hallway": "5-10 min buiten of even op de gang",
  "5-15 min outdoors if possible": "5-15 min buiten als het lukt",
  "60-90 min before bed": "60-90 min voor het slapengaan",
  "Last coffee/tea ~6-8h before bed": "Laatste koffie of thee 6-8 uur voor het slapen",
  "Quiet start: protein + no messages first": "Rustige start: eerst eiwitten, nog geen berichten",
  "Eat before Slack / news": "Eet eerst vóór Slack of het nieuws",
  "protect the first hour so open centers don't borrow urgency.":
    "bescherm het eerste uur zodat je open centra geen andermans haast oppikken.",
  "Protein-forward meal": "Eiwitrijke maaltijd",
  "Palm-sized protein + whole food": "Een handpalm eiwitten met pure voeding",
  "Steady fuel for Sacral response without a crash.":
    "Stabiele brandstof voor je Sacrale reactie, zonder dip achteraf.",
  "Outdoor light walk": "Wandeling in daglicht",
  "Daylight + short walk": "Daglicht en een korte wandeling",
  "Morning outdoor light + place that feels like home":
    "Ochtenddaglicht buiten, op een plek die als thuis voelt",
  "Protein + short alone walk: don't open Slack first":
    "Eiwitten en een korte wandeling alleen: open Slack nog niet",
  "Protein before messages": "Eiwitten vóór je berichten",
  "Fewer tabs before noon: one open question only":
    "Minder tabs vóór de middag: maar één open vraag",
  "Journal or park the rest": "Schrijf de rest op of parkeer het",
  "Midday work block": "Werkblok midden op de dag",
  "One focus, phone face-down": "Eén focus, telefoon omgedraaid",
  "10-20 min": "10-20 min",
  "Screens down before the second wind": "Schermen uit vóór de tweede adem",
  "Skip coffee, pre-workout, late research tabs":
    "Sla koffie, pre-workout en late browsertabs over",
  "Close the day's loop before open centers soak overnight noise.":
    "Rond de dag rustig af voordat open centra onrust meenemen de nacht in.",
  "No big decisions on the emotional crest": "Geen grote keuzes op een emotionele piek",
  "Sleep on it; re-check tomorrow": "Slaap er een nacht over en kijk morgen opnieuw",
  "One Sacral check-in before the next block": "Eén Sacrale check vóór je volgende blok",
  "Respond first: don't initiate from a mental to-do crest.":
    "Reageer eerst: begin niets vanuit een volle to-dolijst in je hoofd.",
  "Protect one initiation / inform window": "Bescherm één moment om te starten en te informeren",
  "One recognized window": "Eén erkend moment",
  "Invitation-only deep-work block": "Diep werk alleen op uitnodiging",
  "Projector battery is recognition + rest, not all-day output.":
    "Een Projector laadt op door erkenning en rust, niet door de hele dag door te gaan.",
  "Short alone reset before the day opens.": "Korte reset alleen voordat de dag begint.",
  "Moon-gate soft start, no feed for 10 min": "Zachte start met de Maanpoort, 10 min geen scherm",
  "Water + light only": "Alleen water en daglicht",
  "New Moon gate: let the theme colour the morning before inputs.":
    "Nieuwe Maanpoort: laat het thema de ochtend kleuren voordat alle prikkels binnenkomen.",
  "Moon-gate pause: 3 breaths before the next yes":
    "Maanpoortpauze: 3 ademhalingen vóór je volgende ja",
  "Stand, breathe, then decide": "Sta even op, haal adem en beslis dan",
  "Novelty micro from today's Moon gate signal.":
    "Een klein nieuw accent vanuit het Maanpoortsignaal van vandaag.",
  "One sentence, then back to work": "Eén zin en dan weer verder",
  "Moon-note · 5 lines, no fix": "Maannotitie · 5 regels, zonder op te lossen",
  "Paper or notes app": "Papier of je notitie-app",
  "Close the Moon-gate day with notice, not optimization.":
    "Sluit de Maanpoortdag af met aandacht, niet door alles te willen verbeteren.",
  "Line-shift check: same gate, new flavour": "Lijnwissel: dezelfde poort, een nieuwe nuance",
  "2 min notice": "2 min even stilstaan",
  "Moon line moved: keep the gate, change the angle.":
    "De Maanlijn is opgeschoven: houd de poort, kijk alleen vanuit een andere hoek.",
  "Drop one tab that belongs to yesterday's line": "Sluit één tab die nog bij gisteren hoort",
  "Close it for good tonight": "Sluit die vanavond echt af",
  "Line novelty: don't carry the old flavour into sleep.":
    "Nieuwe lijn: neem de oude sfeer niet mee naar bed.",
  "Sun-line walk: 8 min outdoors": "Zonlijnwandeling: 8 min buiten",
  "No podcast": "Zonder podcast",
  "Sun theme line-shift: body before more certainty.":
    "Nieuwe lijn in het zonthema: eerst je lijf, dan pas zekerheid.",
  "Sun-line close: one sentence of theme": "Zonlijnslot: één zin over het thema",
  "Write it, leave it": "Schrijf het op en laat het los",
  "Weekly theme nuance without a new stack.":
    "Een nuance bij het weekthema, zonder een nieuwe routine op te stapelen.",
  "New Sun gate: orient before tasks": "Nieuwe Zonpoort: kijk eerst rond vóór je taken",
  "2 min quiet": "2 min stilte",
  "Weekly theme turn: orient, then respond.":
    "Het weekthema kantelt: oriënteer je eerst en reageer daarna.",
  "Sun-gate single thread (25 min)": "Zonpoort: één focusspoor (25 min)",
  "New Sun gate: one thread beats a new supplement.":
    "Nieuwe Zonpoort: één duidelijk spoor werkt beter dan een nieuw supplement.",
  "Sun-gate wind-down · no late research": "Afbouwen bij de Zonpoort · geen laat uitzoekwerk",
  "Screens down early": "Schermen vroeg uit",
  "Protect the new weekly theme from overnight noise.":
    "Bescherm het nieuwe weekthema tegen onrust in de nacht.",
  "Hanging-pressure notice, no force-bridge": "Merk de hangende druk op, forceer geen brug",
  "Name the gate, don't chase it": "Benoem de poort, jaag er niet achteraan",
  "Sky pressing a hanging gate: information, not a to-do.":
    "De hemel drukt op een hangende poort: zie het als informatie, niet als to-do.",
  "Release the chase: one breath for the open wire":
    "Laat het najagen los: één ademhaling bij de open draad",
  "No outreach required": "Je hoeft niemand te benaderen",
  "Hanging pressure clears or peaks: don't manufacture the bridge.":
    "Hangende druk zakt of piekt: bouw de brug niet zelf kunstmatig.",
  "Conditioning check: is this urgency yours?": "Conditioneringscheck: is deze haast van jou?",
  "Body yes/no": "Lijf: ja of nee",
  "Bridges / temporary centers shifted: don't over-identify.":
    "Bruggen of tijdelijke centra zijn verschoven: identificeer je er niet mee.",
  "Aura hygiene after borrowed weather": "Aurahygiëne na geleende energie",
  "Solo 15 min before sleep": "15 min alleen voor het slapengaan",
  "Conditioning update: discharge before you call it identity.":
    "Conditioneringsupdate: laat eerst los wat niet van jou is voordat je het als jezelf ziet.",
  "Continuity angle: same sky, new 10-min lens":
    "Vervolg: dezelfde hemel, een nieuwe blik van 10 min",
  "One fresh question only": "Maar één nieuwe vraag",
  "Same conditioning day: novelty is the angle, not a new stack.":
    "Dezelfde conditioneringsdag: kies een andere invalshoek, geen extra routine.",
  "Open-center scan: what did you borrow this morning?":
    "Scan van je open centra: wat heb je vanochtend opgepikt?",
  "Name one, drop one": "Benoem er één en laat er één los",
  "Day-N continuity: watch amplification, don't invent weather.":
    "Dagcontinuïteit: let op wat versterkt wordt en maak er niet meer van dan het is.",
  "Day-N close: keep the theme, change the room":
    "Dagslot: houd het thema vast, wissel van ruimte",
  "Different chair / light": "Een andere stoel of ander licht",
  "Continuity novelty: same theme, different somatic set.":
    "Zelfde thema, andere fysieke plek voor een frisse start.",
  "Same theme, softer start": "Zelfde thema, zachtere start",
  "Continuity day: don't force a new protocol; soften the entry.":
    "Zelfde golf vandaag: forceer geen nieuw protocol, maak alleen het begin zachter.",
  "Spleen/instinct weather: take the hit before the feed fills your Head.":
    "Miltweer: luister naar je eerste ingeving voordat het scherm je Hoofd vult.",
  "Direction / identity reset: match Out & about weather with real sky.":
    "Richting en identiteit: stem je buitenmoment af op de actuele hemel.",
  "Emotional Authority: truth isn't in the peak of the wave.":
    "Emotionele autoriteit: helderheid zit nooit op de piek van de golf.",
  "Open Head/Ajna soak mental pressure: certainty comes from one thread.":
    "Een open Hoofd en Ajna vangen mentale druk op: rust komt uit één focusspoor.",
  "Keep the day's move sharp, not a full stack.":
    "Houd de move van vandaag scherp in plaats van alles tegelijk te doen.",
  "From your chart focus this week.": "Vanuit de focus van je chart deze week.",
  "Baseline kit: prefer what you already own; skip if evening lead already covers it.":
    "Basiskastje: kies wat je al in huis hebt en sla over als de avondtip het al dekt.",
  "Baseline kit: protects sleep when Root or emotional weather is loud.":
    "Basiskastje: beschermt je slaap als Wortelweer of emotioneel weer heftig is.",
  "Baseline kit: resets direction when G or Root are noisy.":
    "Basiskastje: brengt je richting weer tot rust als G-centrum of Wortel onrustig is.",
  "As on your label / clinician guidance": "Volgens het etiket of je behandelaar",
  "Per label / clinician guidance": "Volgens het etiket of je behandelaar",
  "Per label (often evening)": "Volgens het etiket (vaak 's avonds)",
  "By early afternoon": "Uiterlijk begin van de middag",
  "Caffeine cutoff": "Cafeïnestop",
  "Body yes/no, then inform if MG": "Lijf: ja of nee, en informeer daarna als je MG bent",
  "Then leave it": "En laat het dan los",
  "Downshift after a high-motor day.": "Schakel terug na een energieke, drukke dag.",
  "Evening transit support.": "Avondsteun passend bij de transit.",
  "Immune / intuition pulse.": "Immuun- en intuïtiesteun.",
  "Midday / around training": "Middag of rond je training",
  "Notice today's sky signal: colour the day without forcing a new stack.":
    "Merk het hemelsignaal van vandaag op: geef de dag kleur zonder een nieuwe routine te forceren.",
  "Open or busy Root amplifies hurry: minerals before other people's urgency.":
    "Een open of drukke Wortel versterkt haast: kies eerst voor mineralen vóór andermans urgentie.",
  "Quiet Head/Ajna pressure before the day's certainty loops open.":
    "Geef de druk in je Hoofd en Ajna rust voordat de drang naar zekerheid op gang komt.",
  "Reduce over-analysis loops while the mind channel is bridged.":
    "Doorbreek het piekeren zolang het denkkanaal door de hemel overbrugd is.",
  "Splenic weather is quiet: support instinct, don't override with tabs.":
    "Het Miltweer is rustig: steun je instinct en overstem het niet met nog meer tabs.",
  "Transit-weighted midday support.": "Middagsteun afgestemd op de transit.",
  "What's new vs yesterday": "Nieuw ten opzichte van gisteren",
  "Vitamin D3 with food": "Vitamine D3 bij een maaltijd",
  "Omega-3 with food": "Omega-3 bij een maaltijd",
  "Spleen/immune weather: daylight in a softgel you own.":
    "Miltweer: daglicht uit een softgel die je al in huis hebt.",
  "Magnesium Glycinate: close the motor loop": "Magnesium Glycinate: rond de motorlus af",
  "Charged day. Use what you own. Skip extra stimulants.":
    "Opgeladen dag. Gebruik wat je hebt. Sla extra oppeppers over.",
  // Starter supplement actions from supplement_actions.json
  "Magnesium Glycinate: soft landing": "Magnesium Glycinate: zachte landing",
  "High-energy day: wind down with what you own.":
    "Energieke dag: bouw af met wat je al in huis hebt.",
  "Steady night cue from your kit.": "Vast avondsignaal uit je kastje.",
  "Magnesium Glycinate before the second wind": "Magnesium Glycinate vóór de tweede adem",
  "Emotional weather: minerals before late tabs.":
    "Emotioneel weer: eerst mineralen in plaats van late tabs.",
  "Magnesium Glycinate with food if your label allows":
    "Magnesium Glycinate bij het eten als het etiket dat toestaat",
  "Low day: gentle mineral, no new stack.":
    "Rustige dag: een mild mineraal, geen nieuwe routine.",
  "Mind-bridge day: fat-soluble support you already own.":
    "Dag met een denkbrug: vetoplosbare steun die je al in huis hebt.",
  "Omega-3 with the midday meal": "Omega-3 bij de lunch",
  "Keep the Head quiet without a new nootropic.":
    "Houd je Hoofd rustig zonder een nieuw nootropicum.",
  "Omega-3 with dinner if you skipped morning":
    "Omega-3 bij het avondeten als je de ochtend hebt overgeslagen",
  "Recovery day: use the bottle on the shelf.":
    "Hersteldag: pak gewoon het potje dat je al hebt.",
  "Omega-3: steady fats on a wave day": "Omega-3: stabiele vetten op een golfdag",
  "Emotional weather: basics before extras.":
    "Emotioneel weer: eerst de basis, dan pas extra's.",
  "Vitamin D3: morning with a meal": "Vitamine D3: 's ochtends bij een maaltijd",
  "Low sky day: stick to the bottle you already trust.":
    "Rustige hemeldag: houd het bij wat je al vertrouwt.",
  "Vitamin D3 if you missed breakfast": "Vitamine D3 als je het ontbijt hebt overgeslagen",
  "Catch-up with food; skip megadosing.":
    "Inhalen bij het eten; sla hoge doseringen over.",
  "Creatine: Sacral-yes training day": "Creatine: trainingsdag met een Sacraal ja",
  "Body said yes to effort: use the tub you own.":
    "Je lijf zei ja tegen inspanning: gebruik wat je al hebt staan.",
  "Creatine with your morning meal": "Creatine bij je ontbijt",
  "Capacity support. Skip extra stimulants.":
    "Steun voor je energie. Sla extra oppeppers over.",
  "Creatine only if training still feels like a yes":
    "Creatine alleen als trainen nog als een ja voelt",
  "Low day: skip heroic sets; keep the habit light.":
    "Rustige dag: geen zware records, houd het licht.",
  "Ashwagandha: pulse on a loud Root day": "Ashwagandha: kort inzetten op een drukke Worteldag",
  "High pressure: adaptogen you own, not more coffee.":
    "Hoge druk: een adaptogeen uit je kastje in plaats van extra koffie.",
  "Ashwagandha if you're cycling it": "Ashwagandha als je het in een cyclus gebruikt",
  "Wave day: support calm; skip if it wires you.":
    "Golfdag: steun je rust en sla over als je er juist onrustig van wordt.",
  "Ashwagandha only if it doesn't flatten you":
    "Ashwagandha alleen als het je niet vlak maakt",
  "Low day: notice body response before a second dose.":
    "Rustige dag: voel eerst hoe je lijf reageert voordat je meer neemt.",
  "L-Theanine before the tab storm": "L-Theanine vóór de vloed aan tabs",
  "Head/Ajna bridge: calm focus from your kit.":
    "Hoofd- en Ajna-brug: kalme focus uit je kastje.",
  "L-Theanine for a single-task window": "L-Theanine voor één taak tegelijk",
  "High energy: smooth the edges, don't add stim.":
    "Veel energie: verzacht de scherpe randjes, geen extra oppeppers.",
  "L-Theanine after social load": "L-Theanine na veel sociaal contact",
  "Borrowed feelings: clear what isn't yours.":
    "Overgenomen gevoelens: laat los wat niet van jou is.",
  "Electrolytes before other people's urgency":
    "Elektrolyten vóór de haast van anderen",
  "Root weather: minerals before Slack.":
    "Wortelweer: eerst mineralen vóór Slack.",
  "Electrolytes around the high-output block":
    "Elektrolyten rond je drukke werkblok",
  "Motor day: hydrate the effort you already chose.":
    "Drukke dag: hydrateer de inspanning waar je zelf voor koos.",
  "Electrolytes + water, then reassess":
    "Elektrolyten met water en kijk daarna opnieuw",
  "Low day: fluids before another coffee.":
    "Rustige dag: eerst vocht in plaats van nog een koffie.",
  // Guardrails (daily_plan.do / daily_plan.dont)
  "Only start work that gets a clear yes after the feelings have moved.":
    "Begin alleen aan werk dat een helder ja krijgt nadat de emotie is gaan liggen.",
  "Only start work that gets a clear yes.":
    "Begin alleen aan werk dat een helder ja krijgt.",
  "Only start work that gets a clear Sacral yes (sounds/body response).":
    "Begin alleen aan werk dat een helder Sacraal ja krijgt (geluid of lijfsreactie).",
  "Initiate from FOMO or a mental to-do list before something responds.":
    "Starten vanuit FOMO of een volle to-dolijst zonder dat er iets naar je toekomt.",
  "Protect sleep and wait for recognition before giving heavy advice.":
    "Bescherm je slaap en wacht op erkenning voordat je zwaar advies geeft.",
  "Match Generator work hours with stimulants.":
    "Generatoruren bijbenen met extra oppeppers.",
  "Inform the people affected before you initiate.":
    "Informeer de mensen die het raakt voordat je begint.",
  "Push through anger with more caffeine instead of informing.":
    "Door boosheid heen drukken met meer cafeïne in plaats van te informeren.",
  "Change room/people before changing your stack on a low day.":
    "Wissel van plek of gezelschap voordat je op een rustige dag je routine omgooit.",
  "Make identity-level decisions in one afternoon.":
    "Grote levenskeuzes in één middag willen maken.",
  "Keep social initiation optional. Alone weather first.":
    "Laat sociaal contact vrijblijvend. Eerst even alleen opladen.",
  "Fill the calendar to match other people's pace.":
    "Je agenda volplannen op het tempo van anderen.",
  "Single-task the main move. Focus corner over multitasking.":
    "Doe één ding tegelijk. Kies een rustige werkplek boven multitasken.",
  "Context-switch every notification during the lead block.":
    "Bij elke melding overschakelen tijdens je belangrijkste werkblok.",
  "Take the inform / walk move outdoors when you can.":
    "Doe je informeer- of wandelmoment buiten als het lukt.",
  "One clear conversation beats three half-present ones.":
    "Eén helder gesprek werkt beter dan drie half aanwezige.",
  "Get sky / trees before another indoor loop.":
    "Ga even naar buiten voordat je binnen weer hetzelfde rondje draait.",
  "Stack afternoon/evening caffeine when you feel other people's urgency.":
    "Extra cafeïne nemen in de middag of avond bij de haast van anderen.",
  "Big decisions at the emotional peak.":
    "Grote beslissingen nemen op een emotionele piek.",
  "Others' feelings are not yours: don't take them as a decision.":
    "Andermans gevoelens zijn niet van jou: baseer je keuze er niet op.",
  // CENTER_STACKS adjust lines
  "Strict caffeine cutoff by early afternoon; favor grounding walks.":
    "Strikte cafeïnestop uiterlijk begin van de middag; kies voor aardende wandelingen.",
  "Avoid stacking stimulants on high-wave days; breathwork before decisions.":
    "Geen extra oppeppers op dagen met hoge golven; haal eerst rustig adem vóór je beslist.",
  "Cap information intake; single-task windows.":
    "Beperk hoeveel informatie je opneemt; werk aan één taak tegelijk.",
  "Journal open questions rather than forcing answers.":
    "Schrijf open vragen op in plaats van antwoorden te forceren.",
  "Honor sacral yes/no; don't push past true fatigue.":
    "Luister naar je sacrale ja of nee; druk niet door echte vermoeidheid heen.",
  "Schedule expression (calls, writing) when Throat is clear.":
    "Plan gesprekken en schrijven wanneer je Keel helder voelt.",
  "Willpower is finite: one commitment window, then rest.":
    "Wilskracht is eindig: één duidelijk blok, daarna rust.",
  "Trust first instinct; don't override with mental noise.":
    "Vertrouw op je eerste instinct; overstem het niet met piekergedachten.",
  "Protect place and people that feel like home.":
    "Bescherm plekken en mensen die als thuis voelen.",
  // Weekly / sky / directive defaults
  "Steady sky: follow Strategy and Authority.": "Stabiele hemel: volg je Strategie en Autoriteit.",
  "Steady day: follow Strategy and Authority.": "Stabiele dag: volg je Strategie en Autoriteit.",
  // Extra supplement_actions timings
  "Around training": "Rond je training",
  "Around training / midday": "Rond je training of in de middag",
  "As labelled": "Volgens het etiket",
  "After a heavy meal": "Na een stevige maaltijd",
  "Away from high zinc if labelled": "Niet tegelijk met veel zink (volgens etiket)",
  "Away from minerals if labelled": "Niet tegelijk met mineralen (volgens etiket)",
  "Away from tea/coffee if labelled": "Niet tegelijk met thee of koffie (volgens etiket)",
  "Before effort": "Vóór inspanning",
  "Between meals if labelled": "Tussen maaltijden door (volgens etiket)",
  "Early evening": "Vroege avond",
  "Empty stomach if labelled": "Op een lege maag (volgens etiket)",
  "Evening with food if labelled": "'s Avonds bij het eten (volgens etiket)",
  "In coffee/tea if that's your ritual": "In koffie of thee als dat je ritueel is",
  "Morning away from big protein if labelled":
    "'s Ochtends los van veel eiwitten (volgens etiket)",
  "Morning away from hot drinks if labelled":
    "'s Ochtends los van warme dranken (volgens etiket)",
  "Morning in coffee/tea if that's your ritual":
    "'s Ochtends in koffie of thee als dat je ritueel is",
  "Morning tea or capsule": "Ochtendthee of capsule",
  "Morning tea/capsule": "Ochtendthee of capsule",
  "Near bedtime": "Rond bedtijd",
  "Post-effort / evening": "Na inspanning of 's avonds",
  "Post-training or lunch": "Na je training of bij de lunch",
  "Pre-effort if that's your habit": "Vóór inspanning als dat je gewoonte is",
  "Pre-training": "Vóór je training",
  "With a carb-heavy meal": "Bij een koolhydraatrijke maaltijd",
  "With a heavy meal": "Bij een stevige maaltijd",
  "With a main meal": "Bij een hoofdmaaltijd",
  "With a meal": "Bij een maaltijd",
  "With dinner": "Bij het avondeten",
  "With fat if labelled": "Bij een vetrijke maaltijd (volgens etiket)",
  "With food": "Bij een maaltijd",
  "With lunch": "Bij de lunch",
  "With plenty of water": "Met ruim water",
  "With protein-heavy meals if labelled": "Bij een eiwitrijke maaltijd (volgens etiket)",
};

const BAND: Record<string, string> = {
  Quiet: "Rustig",
  Steady: "Stabiel",
  Charged: "Opgeladen",
  Hyper: "Zeer hoog",
  Drained: "Uitgeput",
  Low: "Laag",
  High: "Hoog",
};

const WEATHER_NL: Record<string, string> = {
  Quiet: "Rustig weer",
  Steady: "Stabiel weer",
  Charged: "Opgeladen weer",
  Hyper: "Hoog energetisch weer",
  Drained: "Rustig herstelweer",
  Low: "Weinig energie vandaag",
  High: "Veel energie vandaag",
};

const DAY_ADJ_NL: Record<string, string> = {
  Quiet: "Rustige",
  Steady: "Stabiele",
  Charged: "Opgeladen",
  Hyper: "Zeer energieke",
  Drained: "Rustige",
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

const BRIDGE_NAME_NL: Record<string, string> = {
  Mind: "Hoofdbrug",
  Head: "Hoofdbrug",
  Ajna: "Ajna-brug",
  Throat: "Keelbrug",
  G: "G-centrum-brug",
  Heart: "Hartbrug",
  Spleen: "Miltbrug",
  Sacral: "Sacraalbrug",
  "Solar Plexus": "Solar Plexus-brug",
  Root: "Wortelbrug",
};

const CONSIDER = " (consider adding)";

function nlCenterList(raw: string): string {
  return raw
    .split(/,\s*/)
    .map((c) => displayCenter(c.trim(), "nl"))
    .join(", ");
}

function translateWeatherToken(raw: string): string {
  const parts = raw.split(/\s*\/\s*/).map((part) => {
    const t = part.trim();
    if (t === "today's sky") return "de hemel van vandaag";
    if (BAND[t]) return BAND[t].toLowerCase();
    if (SPACE_NL[t]) return SPACE_NL[t];
    return displayCenter(t, "nl");
  });
  return parts.join(" / ");
}

export function localizeProtocolText(locale: string, raw: string | null | undefined): string {
  const text = String(raw ?? "");
  if (!text) return text;
  if (locale === "es") return localizeProtocolTextEs(text);
  if (locale !== "nl") return text;
  const exact = EXACT[text];
  if (exact) return exact;
  if (text.endsWith(CONSIDER)) {
    const base = text.slice(0, -CONSIDER.length);
    const mapped = EXACT[base];
    return `${mapped || base} (optioneel om toe te voegen)`;
  }
  const matchesWeather = text.match(/^Matches today's (.+) weather\.$/);
  if (matchesWeather) {
    return `Past bij het weer van vandaag: ${translateWeatherToken(matchesWeather[1])}.`;
  }
  const guardStrat = text.match(/^Follow Strategy \((.+)\) · decide with Authority \((.+)\)\.$/);
  if (guardStrat) {
    const st =
      guardStrat[1] === "your chart strategy"
        ? "je strategie"
        : displayStrategy(guardStrat[1], "nl");
    const au =
      guardStrat[2] === "your body's yes"
        ? "het ja van je lichaam"
        : displayAuthority(guardStrat[2], "nl");
    return `Volg je Strategie (${st}) · beslis met je Autoriteit (${au}).`;
  }
  const osTheme = text.match(/^(.+) operating system \+ open-center hygiene$/);
  if (osTheme) {
    return `${osTheme[1]}-ontwerp + rust voor open centra`;
  }
  const typeOs = text.match(/^(.+) Type OS: clear borrowed noise before you engage\.$/);
  if (typeOs) {
    const label = typeOs[1] === "Your" ? "Jouw ontwerp" : `${typeOs[1]}-ontwerp`;
    return `${label}: laat geleende ruis los voordat je reageert.`;
  }
  const bridgeWhy = text.match(/^(.+) bridge wants certainty: don't feed it with more inputs\.$/);
  if (bridgeWhy) {
    const rawName = bridgeWhy[1].trim();
    const bridgeLabel = BRIDGE_NAME_NL[rawName] || `Brug naar ${displayCenter(rawName, "nl")}`;
    return `De ${bridgeLabel} zoekt zekerheid: voed hem niet met extra prikkels.`;
  }
  const focusWhy = text.match(
    /^(Quiet|Steady|Charged|Hyper|Drained|Low|High) \/ (alone|focus|out|people|nature): fewer tabs keeps temporary definition from looping\.$/,
  );
  if (focusWhy) {
    return `${BAND[focusWhy[1]]} / ${SPACE_NL[focusWhy[2]]}: minder tabs voorkomt dat tijdelijke definitie blijft malen.`;
  }
  const dayUse = text.match(
    /^(Quiet|Steady|Charged|Hyper|Drained|Low|High) day\. Use what you own\. Skip extra stimulants\.$/,
  );
  if (dayUse) {
    return `${DAY_ADJ_NL[dayUse[1]]} dag. Gebruik wat je hebt. Sla extra oppeppers over.`;
  }
  const skyNoteBridge = text.match(
    /^Channel (\d+-\d+) \(([^)]+)\) bridged involving ([^:]+): temporary conditioning; don't over-identify\.$/,
  );
  if (skyNoteBridge) {
    const chName = displayChannelName(skyNoteBridge[1], skyNoteBridge[2], "nl");
    return `Kanaal ${skyNoteBridge[1]} (${chName}) overbrugd via ${nlCenterList(skyNoteBridge[3])}: tijdelijke conditionering; identificeer je er niet mee.`;
  }
  const skyNoteNewly = text.match(/^Temporary definition in (.+): expect unfamiliar pressure\.$/);
  if (skyNoteNewly) {
    return `Tijdelijke definitie in ${nlCenterList(skyNoteNewly[1])}: verwacht onbekende druk.`;
  }
  const directiveBridge = text.match(
    /^Channel (\d+-\d+) \(([^)]+)\) is bridged today involving ([^.]+)\. Expect temporary conditioning on open centers; favor the evening wind-down stack and pause extra stimulants\.$/,
  );
  if (directiveBridge) {
    const chName = displayChannelName(directiveBridge[1], directiveBridge[2], "nl");
    return `Kanaal ${directiveBridge[1]} (${chName}) is vandaag overbrugd via ${nlCenterList(directiveBridge[3])}. Verwacht tijdelijke conditionering op open centra; bouw vanavond rustig af en sla extra oppeppers over.`;
  }
  const chip = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) · (.+)$/);
  if (chip) {
    const right = EXACT[chip[2]] || displayCenter(chip[2], "nl");
    return `${BAND[chip[1]]} · ${right}`;
  }
  const weather = text.match(/^(Quiet|Steady|Charged|Hyper|Drained|Low|High) weather: (.+)$/);
  if (weather) {
    const tail = EXACT[weather[2]] || weather[2];
    return `${WEATHER_NL[weather[1]]}: ${tail}`;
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
