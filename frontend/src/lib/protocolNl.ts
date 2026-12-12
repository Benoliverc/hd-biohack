/**
 * Dutch for protocol lines the API still sends in English.
 * Supplement product names stay as labeled. Feature name Today's Move stays English.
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
    "Root-weer: beweeg je lijf voordat je de haast van de ruimte overneemt.",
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
    "bescherm het eerste uur zodat open centers geen haast overnemen.",
  "Protein-forward meal": "Maaltijd met eiwit voorop",
  "Palm-sized protein + whole food": "Eiwit ter grootte van je handpalm, plus gewoon eten",
  "Steady fuel for Sacral response without a crash.":
    "Stabiele brandstof voor een Sacral-antwoord, zonder een dip.",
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
    "Sluit de lus van de dag voordat open centers het nachtlawaai opnemen.",
  "No big decisions on the emotional crest": "Geen grote besluiten op de emotionele top",
  "Sleep on it; re-check tomorrow": "Slaap er een nacht over en kijk morgen opnieuw",
  "One Sacral check-in before the next block": "Eén Sacral-check voordat het volgende blok begint",
  "Respond first: don't initiate from a mental to-do crest.":
    "Antwoord eerst: start niet vanaf een mentale to-do-top.",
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
  "Line-shift check: same gate, new flavour": "Lijnwissel: dezelfde gate, een nieuwe smaak",
  "2 min notice": "2 min aandacht",
  "Moon line moved: keep the gate, change the angle.":
    "De Maanlijn verschoof: houd de gate, verander de hoek.",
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
    "Nuance van het weekthema, zonder een nieuwe stack.",
  "New Sun gate: orient before tasks": "Nieuwe Zon-gate: oriënteer je vóór de taken",
  "2 min quiet": "2 min stilte",
  "Weekly theme turn: orient, then respond.":
    "Het weekthema draait: oriënteer je, en antwoord dan.",
  "Sun-gate single thread (25 min)": "Zon-gate, één draad (25 min)",
  "New Sun gate: one thread beats a new supplement.":
    "Nieuwe Zon-gate: één draad is beter dan een nieuw supplement.",
  "Sun-gate wind-down · no late research": "Zon-gate afbouw · geen late research",
  "Screens down early": "Schermen vroeg uit",
  "Protect the new weekly theme from overnight noise.":
    "Bescherm het nieuwe weekthema tegen nachtlawaai.",
  "Hanging-pressure notice, no force-bridge": "Merk de hangende druk, forceer geen brug",
  "Name the gate, don't chase it": "Benoem de gate, jaag er niet achteraan",
  "Sky pressing a hanging gate: information, not a to-do.":
    "De hemel drukt op een hangende gate: informatie, geen to-do.",
  "Release the chase: one breath for the open wire":
    "Laat de jacht los: één ademhaling voor de open draad",
  "No outreach required": "Je hoeft niemand te bereiken",
  "Hanging pressure clears or peaks: don't manufacture the bridge.":
    "Hangende druk zakt of piekt: maak de brug niet zelf.",
  "Conditioning check: is this urgency yours?": "Conditioning-check: is deze haast van jou?",
  "Body yes/no": "Lijf: ja of nee",
  "Bridges / temporary centers shifted: don't over-identify.":
    "Bruggen of tijdelijke centers verschoven: vereenzelvig je er niet mee.",
  "Aura hygiene after borrowed weather": "Aura-hygiëne na geleend weer",
  "Solo 15 min before sleep": "15 min alleen vóór het slapen",
  "Conditioning update: discharge before you call it identity.":
    "Conditioning-update: ontlaad voordat je het je identiteit noemt.",
  "Continuity angle: same sky, new 10-min lens":
    "Continuïteit: dezelfde hemel, een nieuwe lens van 10 min",
  "One fresh question only": "Maar één nieuwe vraag",
  "Same conditioning day: novelty is the angle, not a new stack.":
    "Dezelfde conditioning-dag: de nieuwigheid is de hoek, niet een nieuwe stack.",
  "Open-center scan: what did you borrow this morning?":
    "Scan van open centers: wat heb je vanochtend geleend?",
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
    "Spleen-weer: neem de ingeving voordat de feed je Head vult.",
  "Direction / identity reset: match Out & about weather with real sky.":
    "Richting en identiteit: stem buiten-weer af op de echte hemel.",
  "Emotional Authority: truth isn't in the peak of the wave.":
    "Emotional Authority: de waarheid zit niet in de top van de golf.",
  "Open Head/Ajna soak mental pressure: certainty comes from one thread.":
    "Open Head en Ajna nemen mentale druk op: zekerheid komt uit één draad.",
  "Keep the day's move sharp, not a full stack.":
    "Houd de move van de dag scherp, niet een volle stack.",
  "From your chart focus this week.": "Vanuit de focus van je chart deze week.",
  "Baseline kit: prefer what you already own; skip if evening lead already covers it.":
    "Baseline kit: gebruik wat je al hebt, en sla het over als de avondlead het al dekt.",
  "Baseline kit: protects sleep when Root or emotional weather is loud.":
    "Baseline kit: beschermt slaap wanneer Root of emotioneel weer luid is.",
  "Baseline kit: resets direction when G or Root are noisy.":
    "Baseline kit: zet de richting terug wanneer G of Root lawaai maken.",
  "As on your label / clinician guidance": "Zoals op het etiket of volgens je behandelaar",
  "Per label (often evening)": "Volgens het etiket (vaak 's avonds)",
  "By early afternoon": "Tegen de vroege middag",
  "Caffeine cutoff": "Cafeïne-stop",
  "Body yes/no, then inform if MG": "Lijf ja of nee, en informeer daarna als je MG bent",
  "Then leave it": "En laat het dan liggen",
  "Downshift after a high-motor day.": "Schakel terug na een dag met veel motor.",
  "Evening transit support.": "Avondsteun vanuit de transit.",
  "Immune / intuition pulse.": "Immuun- en intuïtiepuls.",
  "Midday / around training": "Middag of rond de training",
  "Notice today's sky signal: colour the day without forcing a new stack.":
    "Merk het signaal van de hemel van vandaag: kleur de dag zonder een nieuwe stack te forceren.",
  "Open or busy Root amplifies hurry: minerals before other people's urgency.":
    "Een open of drukke Root versterkt haast: mineralen vóór de urgentie van anderen.",
  "Quiet Head/Ajna pressure before the day's certainty loops open.":
    "Stille Head- en Ajna-druk voordat de zekerheidslussen van de dag opengaan.",
  "Reduce over-analysis loops while the mind channel is bridged.":
    "Maak de analyse-lussen kleiner terwijl het mind-kanaal overbrugd is.",
  "Splenic weather is quiet: support instinct, don't override with tabs.":
    "Spleen-weer is stil: steun het instinct, en overstem het niet met tabs.",
  "Transit-weighted midday support.": "Middagsteun met het gewicht van de transit.",
  "What's new vs yesterday": "Wat nieuw is vs gisteren",
  "Vitamin D3 with food": "Vitamine D3 met eten",
  "Per label / clinician guidance": "Volgens het etiket of volgens je behandelaar",
  "Spleen/immune weather: daylight in a softgel you own.":
    "Spleen-weer: daglicht in een softgel die je al hebt.",
  "Magnesium Glycinate: close the motor loop": "Magnesium Glycinate: sluit de motorlus",
  "Charged day. Use what you own. Skip extra stimulants.":
    "Opgeladen dag. Gebruik wat je hebt. Sla extra stimulanten over.",
};

const BAND: Record<string, string> = {
  Quiet: "Rustig",
  Steady: "Stabiel",
  Charged: "Opgeladen",
  Hyper: "Hoog",
  Drained: "Leeg",
  Low: "Laag",
  High: "Hoog",
};

const CONSIDER = " (consider adding)";

export function localizeProtocolText(locale: string, raw: string | null | undefined): string {
  const text = String(raw ?? "");
  if (!text || locale !== "nl") return text;
  const exact = EXACT[text];
  if (exact) return exact;
  if (text.endsWith(CONSIDER)) {
    const base = text.slice(0, -CONSIDER.length);
    const mapped = EXACT[base];
    return mapped ? `${mapped} (overwegen toe te voegen)` : text;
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
    return `Zon in Gate ${sky[1]} Lijn ${sky[2]} / Aarde in Gate ${sky[3]} Lijn ${sky[4]}`;
  }
  return text;
}
