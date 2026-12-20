/**
 * Moon gate Move copy. One headline and one supporting line per gate, English and Dutch.
 * The supporting line adds the practical step. It does not restate the headline.
 * No energy stance, no preferred space, and no place.
 */

export type MoonMovePair = {
  headline: string;
  support: string;
};

const EN: Record<number, MoonMovePair> = {
  1: {
    headline: "Give one creative urge a small form today.",
    support: "Pick one idea and make a rough version of it before noon. Stop when that version exists, even if it is unfinished.",
  },
  2: {
    headline: "Take the next step in the direction that already feels yours.",
    support: "Choose one small action you can finish today, like sending the message or booking the time. If you feel pulled to compare every option first, stop after that one action.",
  },
  3: {
    headline: "Give the uneven start a simple order.",
    support: "Write down the two or three pieces already in front of you, and finish the easiest one before you touch the others. If a new piece shows up, add it to the bottom instead of starting over.",
  },
  4: {
    headline: "Write one working answer, and leave the perfect formula.",
    support: "Put the question in one sentence, then write the best answer you have right now. If you are still rewriting the same line after that, stop and use the draft.",
  },
  5: {
    headline: "Keep your usual timing, and skip the extra plan.",
    support: "Do the next task at the hour you already set for it. If a new schedule shows up, leave it until tomorrow unless it is due today.",
  },
  6: {
    headline: "Name the friction once, then let the moment pass.",
    support: "If closeness feels tense, say what you need in one sentence. Do not reopen the same point again today unless the other person asks.",
  },
  7: {
    headline: "Answer the question about your role, and leave the rest.",
    support: "If someone asks who is handling something, say yes or no to that one ask. Don't volunteer for the follow-up work unless they ask for that too.",
  },
  8: {
    headline: "Offer one contribution that is actually yours.",
    support: "Share one piece of work or one clear suggestion, then stop. If nobody takes it up, leave it instead of offering a second version today.",
  },
  9: {
    headline: "Stay with one small detail until that piece is done.",
    support: "Choose the detail that unblocks the task, and finish only that. If your focus jumps to the whole project, come back to the same detail.",
  },
  10: {
    headline: "Act in the way that already feels like you.",
    support: "Do the next task in your own manner, without adding a performance. If you start adjusting yourself to fit what is expected, stop and return to the task.",
  },
  11: {
    headline: "Catch the ideas, and do not turn them into a plan yet.",
    support: "Write each idea in one line as it arrives. Close the note when the rush slows, and leave planning for another day.",
  },
  12: {
    headline: "Say less, and let the pause do some of the work.",
    support: "If you speak, use one clear sentence. If the words are not ready, stay quiet and do not fill the gap.",
  },
  13: {
    headline: "Listen to one story, and do not carry it further.",
    support: "Give one account your full attention, then let it end. Do not retell it to someone else today.",
  },
  14: {
    headline: "Use one skill you already have on one real task.",
    support: "Pick the task that matches a skill you trust, and finish a usable piece. Skip starting a new skill today.",
  },
  15: {
    headline: "Pick one pace and stay with it, even if the day swings.",
    support: "Set a normal speed in the morning, with breaks where you planned them. If the afternoon suddenly feels urgent, keep the same speed until the task is done.",
  },
  16: {
    headline: "Practice the skill once, and stop before enthusiasm runs ahead.",
    support: "Do one focused round of the skill you are building. If you feel ready to show it off, wait until that round is actually done.",
  },
  17: {
    headline: "Name the pattern you see, and do not lock it as the answer.",
    support: "Say the opinion in one sentence, then ask what would change it. If you start defending it, stop and leave the question open.",
  },
  18: {
    headline: "Fix one thing that is actually off, and leave the rest.",
    support: "Choose the single flaw that blocks the work, and correct only that. If you start scanning for more faults, stop after the first fix.",
  },
  19: {
    headline: "Name one need clearly, and do not press past the answer.",
    support: "Say what you need in one sentence to the person who can respond. If the answer is no or not now, stop there for today.",
  },
  20: {
    headline: "Do what this moment asks, not what the plan around it says.",
    support: "When someone needs an answer, or something breaks, handle that before you open the planned task. Come back to the plan only after that is settled.",
  },
  21: {
    headline: "Decide one question of control, and leave the rest alone.",
    support: "Name who is handling the one open item, and stick to that. Do not take over a second item today.",
  },
  22: {
    headline: "Let today's mood set the tone, and skip the extra conversation.",
    support: "If you feel open, have the one talk that matters. If the mood is closed, postpone the talk instead of forcing it.",
  },
  23: {
    headline: "Say the essential point in a few words.",
    support: "Cut the explanation to the one sentence that carries the point. If you start adding background, stop after that sentence.",
  },
  24: {
    headline: "Give the repeating question one clear line, then set it down.",
    support: "Write the question and the best line you have. If the mind returns to it, read that line once and go back to the task.",
  },
  25: {
    headline: "Do one ordinary kind act, with no extra agenda.",
    support: "Help with one small thing that is already in front of you. Stop there, and do not turn it into a larger offer.",
  },
  26: {
    headline: "Make one fair ask, and leave the rest of the deal.",
    support: "State the one term you need, in plain words. If the other side needs time, stop and do not sweeten the ask today.",
  },
  27: {
    headline: "Care for one thing that needs it, then stop.",
    support: "Feed, rest, or repair the one thing that is actually low. Do not add a second care task today.",
  },
  28: {
    headline: "Treat the risk as information, and do not take the dare.",
    support: "Write down what is actually at stake in one sentence. If the next step is only a dare, leave it for another day.",
  },
  29: {
    headline: "Say yes only to the one thing you can stay with.",
    support: "Choose one commitment you can keep through today. If a second yes is forming, say not today.",
  },
  30: {
    headline: "Let the strong feeling pass before you decide.",
    support: "Name the feeling in one line, and wait until it eases. Do not make the decision while it is still loud.",
  },
  31: {
    headline: "Speak only if someone asked for your lead.",
    support: "If you were asked, give the one direction that was requested. If nobody asked, keep the idea and wait.",
  },
  32: {
    headline: "Keep the one thing that can last, and drop the rest.",
    support: "Look at what is already working, and protect that one piece. Do not start a new effort just to feel progress.",
  },
  33: {
    headline: "Step back and note what the last stretch taught you.",
    support: "Write three lines about what worked and what did not. Then stop, and do not start the next cycle today.",
  },
  34: {
    headline: "Use one burst of power on one task, then rest.",
    support: "Pick the task that needs the burst, and finish that piece. When the energy drops, stop instead of starting another task.",
  },
  35: {
    headline: "Try one new experience, and stop before it becomes a list.",
    support: "Pick one new thing, such as a class, a route, or a meal, and do only that. If you start collecting more ideas for later, write them down and leave them for another day.",
  },
  36: {
    headline: "Let the heavy feeling move through, and do not fix it yet.",
    support: "Give the feeling a short pause, then return to one simple task. Do not treat the low point as a final answer.",
  },
  37: {
    headline: "Keep one agreement clear, and leave the other bonds alone.",
    support: "Check the one promise that is due, and do that. Do not reopen older agreements today.",
  },
  38: {
    headline: "Stand for the one thing you value, and skip the extra fight.",
    support: "Name the value in one sentence if it is actually opposed. If the fight is only heat, step away and do not continue it today.",
  },
  39: {
    headline: "Notice what the provocation stirred, and do not answer yet.",
    support: "Write the feeling that showed up, in one line. Wait until the mood settles before you reply.",
  },
  40: {
    headline: "Take the alone time you need, and name the terms once.",
    support: "Block one stretch with no asks in it. If someone needs support, say what you can give and stop there.",
  },
  41: {
    headline: "Treat the sense of less as a start, not a lack.",
    support: "Name the one small beginning that is available today. Do not try to fill every gap before that start exists.",
  },
  42: {
    headline: "Finish the cycle that is already open.",
    support: "Return to the one thing you started, and close its next piece. Do not open a new cycle today.",
  },
  43: {
    headline: "Write the sudden insight down, and do not force the words yet.",
    support: "Put the insight in one rough sentence, even if it is incomplete. Leave it until you can say it more clearly.",
  },
  44: {
    headline: "Trust the pattern you recognize, and check it once.",
    support: "Name the past pattern you see in one line. Check one fact before you act, and do not ignore the pattern.",
  },
  45: {
    headline: "Speak for the group only on the one point that is yours.",
    support: "If you are asked, say the one shared point clearly. Do not gather more voices today.",
  },
  46: {
    headline: "Follow the body's pace, and let the day unfold.",
    support: "Do the next task at the speed your body can keep. If you feel pushed past that, stop and reset before continuing.",
  },
  47: {
    headline: "Wait for the realization, and do not squeeze it out.",
    support: "Note the pressure in one line, then do a simple task. Come back only if the point becomes clear on its own.",
  },
  48: {
    headline: "Use one piece of what you know, and leave the rest.",
    support: "Apply the one useful point to the task in front of you. Do not empty everything you know into it today.",
  },
  49: {
    headline: "Name the one principle that decides who belongs.",
    support: "Say the term that matters in one sentence. If the terms are not met, stop and do not renegotiate today.",
  },
  50: {
    headline: "Keep the one responsibility that is actually yours.",
    support: "Do the care task that is on your list, and finish it. Do not take on a second responsibility today.",
  },
  51: {
    headline: "Treat the jolt as a spark, and do not make it the decision.",
    support: "Write what the shock showed you in one line. Wait until the charge drops before you change the plan.",
  },
  52: {
    headline: "Let stillness have the hour, and let activity wait.",
    support: "Sit with the pause until the next clear step shows up. Do not fill the pause with a new task.",
  },
  53: {
    headline: "Take the first step, and don't treat it as the whole path.",
    support: "Do the opening action only, such as the first call or the first page. Then stop and note what you learned, instead of pushing through the whole thing today.",
  },
  54: {
    headline: "Take the next step up, and do not jump the whole climb.",
    support: "Do the one action that moves the work forward. Stop after that step, even if the larger aim is still open.",
  },
  55: {
    headline: "Let the mood swing pass, and do not follow either end.",
    support: "Name whether the mood is high or low, in one line. Keep the same simple task either way, and do not change the plan for the mood.",
  },
  56: {
    headline: "Say the thing once, and don't let the story run the day.",
    support: "Tell the person the point in one or two sentences, then let them respond. If you feel the urge to explain it again, leave it unless they ask.",
  },
  57: {
    headline: "Follow the quiet alert, and do not talk yourself out of it.",
    support: "If something feels off, pause and check that one signal. If it still feels off, stop the action.",
  },
  58: {
    headline: "Give the day a little more ease for what feels alive.",
    support: "Add one small thing that lifts the day, and do only that. Stop before it becomes a longer list.",
  },
  59: {
    headline: "Let one person a little closer, if that feels right.",
    support: "Share one real detail with one person you trust, and see how that feels. If it feels like too much, you can stop there.",
  },
  60: {
    headline: "Use the limit as a clear frame, and work inside it.",
    support: "Name the limit in one sentence, then do the next step that fits inside it. Do not push past the frame today.",
  },
  61: {
    headline: "Hold the inner question, and do not demand a quick answer.",
    support: "Write the question in one line and leave it open. Do a simple task instead of hunting for the answer today.",
  },
  62: {
    headline: "Check the small facts before you make the big claim.",
    support: "Verify the two details the claim depends on. If either detail is missing, stop and do not state the claim yet.",
  },
  63: {
    headline: "Let the doubt test the pattern, and do not treat it as failure.",
    support: "Write the doubt as one question. Check that question once, then leave the rest of the doubt for later.",
  },
  64: {
    headline: "Leave the fog alone until the picture clicks.",
    support: "If a decision still feels unclear, park it and do a simple task instead. Decide later today, or tomorrow, once you can say the choice in one sentence.",
  },
};

const NL: Record<number, MoonMovePair> = {
  1: {
    headline: "Geef een creatieve drang vandaag een kleine vorm.",
    support: "Kies een idee en maak er voor de middag een ruwe versie van. Stop als die versie er is, ook als die nog niet af is.",
  },
  2: {
    headline: "Zet de volgende stap in de richting die al van jou voelt.",
    support: "Kies een kleine actie die je vandaag kunt afronden, zoals het bericht sturen of de tijd vastleggen. Als je eerst elke optie wilt vergelijken, stop na die ene actie.",
  },
  3: {
    headline: "Geef de ongelijke start een eenvoudige volgorde.",
    support: "Schrijf de twee of drie stukken op die al voor je liggen, en maak het makkelijkste af voordat je de andere aanraakt. Als er een nieuw stuk bijkomt, zet het onderaan in plaats van opnieuw te beginnen.",
  },
  4: {
    headline: "Schrijf een werkend antwoord, en laat de perfecte formule liggen.",
    support: "Zet de vraag in een zin, en schrijf daarna het beste antwoord dat je nu hebt. Als je dezelfde regel daarna nog herschrijft, stop en gebruik het concept.",
  },
  5: {
    headline: "Houd je gewone timing aan, en sla het extra plan over.",
    support: "Doe de volgende taak op het uur dat je er al voor had gezet. Als er een nieuw schema opduikt, laat het tot morgen liggen tenzij het vandaag moet.",
  },
  6: {
    headline: "Noem de wrijving een keer, en laat het moment daarna gaan.",
    support: "Als nabijheid gespannen voelt, zeg in een zin wat je nodig hebt. Open hetzelfde punt vandaag niet opnieuw, tenzij de ander erom vraagt.",
  },
  7: {
    headline: "Beantwoord de vraag over jouw rol, en laat de rest liggen.",
    support: "Als iemand vraagt wie iets oppakt, zeg ja of nee op die ene vraag. Bied je niet aan voor het vervolgwerk, tenzij ze daar ook om vragen.",
  },
  8: {
    headline: "Bied een bijdrage aan die echt van jou is.",
    support: "Deel een stuk werk of een helder voorstel, en stop daarna. Als niemand het oppakt, laat het liggen in plaats van vandaag een tweede versie aan te bieden.",
  },
  9: {
    headline: "Blijf bij een klein detail tot dat stuk af is.",
    support: "Kies het detail dat de taak vlot trekt, en maak alleen dat af. Als je aandacht naar het hele project springt, kom terug bij hetzelfde detail.",
  },
  10: {
    headline: "Handel op de manier die al bij jou past.",
    support: "Doe de volgende taak op jouw eigen manier, zonder er een voorstelling van te maken. Als je jezelf gaat aanpassen aan wat er verwacht wordt, stop en ga terug naar de taak.",
  },
  11: {
    headline: "Vang de ideeën op, en maak er nog geen plan van.",
    support: "Schrijf elk idee in een regel op zodra het komt. Sluit de notitie als de stroom zakt, en laat het plannen voor een andere dag.",
  },
  12: {
    headline: "Zeg minder, en laat de pauze een deel van het werk doen.",
    support: "Als je spreekt, gebruik een heldere zin. Als de woorden er nog niet zijn, blijf stil en vul het gat niet.",
  },
  13: {
    headline: "Luister naar een verhaal, en draag het niet verder.",
    support: "Geef een relaas je volle aandacht, en laat het daarna eindigen. Vertel het vandaag niet door aan iemand anders.",
  },
  14: {
    headline: "Gebruik een vaardigheid die je al hebt op een echte taak.",
    support: "Kies de taak die past bij een vaardigheid die je vertrouwt, en maak een bruikbaar stuk af. Begin vandaag geen nieuwe vaardigheid.",
  },
  15: {
    headline: "Kies een tempo en blijf erbij, ook als de dag schommelt.",
    support: "Zet 's ochtends een gewoon tempo, met pauzes waar je ze had gepland. Als de middag ineens dringend voelt, houd hetzelfde tempo tot de taak klaar is.",
  },
  16: {
    headline: "Oefen de vaardigheid een keer, en stop voordat het enthousiasme vooruitloopt.",
    support: "Doe een gerichte ronde van de vaardigheid die je opbouwt. Als je klaar voelt om het te laten zien, wacht tot die ronde echt af is.",
  },
  17: {
    headline: "Noem het patroon dat je ziet, en zet het niet vast als het antwoord.",
    support: "Zeg de mening in een zin, en vraag daarna wat die zou veranderen. Als je haar gaat verdedigen, stop en laat de vraag open.",
  },
  18: {
    headline: "Herstel een ding dat echt scheef zit, en laat de rest liggen.",
    support: "Kies de ene fout die het werk blokkeert, en verbeter alleen die. Als je meer fouten gaat zoeken, stop na de eerste verbetering.",
  },
  19: {
    headline: "Noem een behoefte helder, en druk niet voorbij het antwoord.",
    support: "Zeg in een zin wat je nodig hebt tegen de persoon die kan reageren. Als het antwoord nee of niet nu is, stop daar voor vandaag.",
  },
  20: {
    headline: "Doe wat dit moment vraagt, niet wat het plan eromheen zegt.",
    support: "Als iemand een antwoord nodig heeft, of iets kapotgaat, handel dat af voordat je de geplande taak opent. Kom pas terug bij het plan als dat is geregeld.",
  },
  21: {
    headline: "Beslis een vraag over controle, en laat de rest met rust.",
    support: "Noem wie het ene open punt oppakt, en blijf daarbij. Neem vandaag geen tweede punt over.",
  },
  22: {
    headline: "Laat de stemming van vandaag de toon zetten, en sla het extra gesprek over.",
    support: "Als je open voelt, voer het ene gesprek dat ertoe doet. Als de stemming dicht is, stel het gesprek uit in plaats van het te forceren.",
  },
  23: {
    headline: "Zeg het wezenlijke punt in een paar woorden.",
    support: "Breng de uitleg terug tot de ene zin die het punt draagt. Als je achtergrond gaat toevoegen, stop na die zin.",
  },
  24: {
    headline: "Geef de terugkerende vraag een heldere regel, en leg haar daarna neer.",
    support: "Schrijf de vraag en de beste regel die je hebt. Als je hoofd ernaar terugkeert, lees die regel een keer en ga terug naar de taak.",
  },
  25: {
    headline: "Doe een gewone vriendelijke daad, zonder extra agenda.",
    support: "Help met een klein ding dat al voor je ligt. Stop daar, en maak er geen groter aanbod van.",
  },
  26: {
    headline: "Doe een eerlijk verzoek, en laat de rest van de deal liggen.",
    support: "Noem de ene voorwaarde die je nodig hebt, in gewone woorden. Als de ander tijd nodig heeft, stop en maak het verzoek vandaag niet zoeter.",
  },
  27: {
    headline: "Zorg voor een ding dat het nodig heeft, en stop daarna.",
    support: "Voed, rust of herstel het ene ding dat echt laag is. Voeg vandaag geen tweede zorgtak toe.",
  },
  28: {
    headline: "Behandel het risico als informatie, en ga niet in op de uitdaging.",
    support: "Schrijf in een zin op wat er echt op het spel staat. Als de volgende stap alleen een uitdaging is, laat die voor een andere dag.",
  },
  29: {
    headline: "Zeg alleen ja tegen het ene ding waar je bij kunt blijven.",
    support: "Kies een toezegging die je vandaag kunt volhouden. Als er een tweede ja ontstaat, zeg niet vandaag.",
  },
  30: {
    headline: "Laat het sterke gevoel zakken voordat je beslist.",
    support: "Noem het gevoel in een regel, en wacht tot het zakt. Neem de beslissing niet terwijl het nog luid is.",
  },
  31: {
    headline: "Spreek alleen als iemand om jouw leiding heeft gevraagd.",
    support: "Als je gevraagd bent, geef de ene richting waar om gevraagd is. Als niemand vroeg, houd het idee en wacht.",
  },
  32: {
    headline: "Houd het ene ding dat kan blijven, en laat de rest vallen.",
    support: "Kijk wat al werkt, en bescherm dat ene stuk. Begin geen nieuwe inspanning alleen om voortgang te voelen.",
  },
  33: {
    headline: "Stap terug en noteer wat het laatste stuk je leerde.",
    support: "Schrijf drie regels over wat werkte en wat niet. Stop daarna, en begin vandaag geen volgende cyclus.",
  },
  34: {
    headline: "Gebruik een stoot kracht op een taak, en rust daarna.",
    support: "Kies de taak die de stoot nodig heeft, en maak dat stuk af. Als de energie zakt, stop in plaats van een volgende taak te beginnen.",
  },
  35: {
    headline: "Probeer een nieuwe ervaring, en stop voordat het een lijst wordt.",
    support: "Kies een nieuw ding, zoals een les, een route of een maaltijd, en doe alleen dat. Als je meer ideeën voor later gaat verzamelen, schrijf ze op en laat ze voor een andere dag.",
  },
  36: {
    headline: "Laat het zware gevoel doorbewegen, en los het nog niet op.",
    support: "Geef het gevoel een korte pauze, en ga daarna terug naar een eenvoudige taak. Behandel het dieptepunt niet als een definitief antwoord.",
  },
  37: {
    headline: "Houd een afspraak helder, en laat de andere banden met rust.",
    support: "Kijk naar de ene belofte die nu moet, en doe die. Open vandaag geen oudere afspraken opnieuw.",
  },
  38: {
    headline: "Sta voor het ene ding dat je waardeert, en sla het extra gevecht over.",
    support: "Noem de waarde in een zin als die echt wordt tegengewerkt. Als het gevecht alleen hitte is, stap weg en ga er vandaag niet mee door.",
  },
  39: {
    headline: "Merk op wat de prikkel opriep, en antwoord nog niet.",
    support: "Schrijf het gevoel dat opkwam in een regel. Wacht tot de stemming zakt voordat je antwoordt.",
  },
  40: {
    headline: "Neem de tijd alleen die je nodig hebt, en noem de voorwaarden een keer.",
    support: "Blokkeer een stuk zonder vragen erin. Als iemand steun nodig heeft, zeg wat je kunt geven en stop daar.",
  },
  41: {
    headline: "Behandel het gevoel van minder als een start, niet als een tekort.",
    support: "Noem het ene kleine begin dat vandaag beschikbaar is. Probeer niet elk gat te vullen voordat die start er is.",
  },
  42: {
    headline: "Maak de cyclus af die al openstaat.",
    support: "Ga terug naar het ene ding dat je begon, en sluit het volgende stuk. Open vandaag geen nieuwe cyclus.",
  },
  43: {
    headline: "Schrijf het plotselinge inzicht op, en dwing de woorden nog niet.",
    support: "Zet het inzicht in een ruwe zin, ook als die nog niet compleet is. Laat het liggen tot je het helderder kunt zeggen.",
  },
  44: {
    headline: "Vertrouw het patroon dat je herkent, en check het een keer.",
    support: "Noem het oude patroon dat je ziet in een regel. Check een feit voordat je handelt, en negeer het patroon niet.",
  },
  45: {
    headline: "Spreek alleen voor de groep op het ene punt dat van jou is.",
    support: "Als je gevraagd wordt, zeg het ene gedeelde punt helder. Verzamel vandaag geen extra stemmen.",
  },
  46: {
    headline: "Volg het tempo van je lichaam, en laat de dag zich ontvouwen.",
    support: "Doe de volgende taak op het tempo dat je lichaam kan volhouden. Als je daar voorbij wordt geduwd, stop en herstel voordat je verdergaat.",
  },
  47: {
    headline: "Wacht op het inzicht, en pers het er niet uit.",
    support: "Noteer de druk in een regel, en doe daarna een eenvoudige taak. Kom pas terug als het punt vanzelf helder wordt.",
  },
  48: {
    headline: "Gebruik een stuk van wat je weet, en laat de rest liggen.",
    support: "Pas het ene bruikbare punt toe op de taak voor je. Giet vandaag niet alles wat je weet erin leeg.",
  },
  49: {
    headline: "Noem het ene principe dat bepaalt wie erbij hoort.",
    support: "Zeg de voorwaarde die ertoe doet in een zin. Als aan de voorwaarden niet is voldaan, stop en onderhandel vandaag niet opnieuw.",
  },
  50: {
    headline: "Houd de ene verantwoordelijkheid die echt van jou is.",
    support: "Doe de zorgtak die op jouw lijst staat, en maak die af. Neem vandaag geen tweede verantwoordelijkheid op.",
  },
  51: {
    headline: "Behandel de schok als een vonk, en maak er niet de beslissing van.",
    support: "Schrijf in een regel wat de schok je liet zien. Wacht tot de lading zakt voordat je het plan wijzigt.",
  },
  52: {
    headline: "Laat de stilte het uur hebben, en laat de activiteit wachten.",
    support: "Blijf bij de pauze tot de volgende heldere stap zich toont. Vul de stilte niet met een nieuwe taak.",
  },
  53: {
    headline: "Zet de eerste stap, en behandel die niet als het hele pad.",
    support: "Doe alleen de openingsactie, zoals het eerste gesprek of de eerste pagina. Stop daarna en noteer wat je leerde, in plaats van vandaag het hele ding door te duwen.",
  },
  54: {
    headline: "Zet de volgende stap omhoog, en sla niet de hele klim over.",
    support: "Doe de ene actie die het werk vooruit helpt. Stop na die stap, ook als het grotere doel nog open is.",
  },
  55: {
    headline: "Laat de stemmingsschommeling gaan, en volg geen van beide kanten.",
    support: "Noem in een regel of de stemming hoog of laag is. Houd hoe dan ook dezelfde eenvoudige taak, en wijzig het plan niet voor de stemming.",
  },
  56: {
    headline: "Zeg het een keer, en laat het verhaal de dag niet leiden.",
    support: "Vertel de persoon het punt in een of twee zinnen, en laat die reageren. Als je het opnieuw wilt uitleggen, laat het liggen tenzij die erom vraagt.",
  },
  57: {
    headline: "Volg het stille signaal, en praat jezelf er niet uit.",
    support: "Als iets niet goed voelt, pauzeer en check dat ene signaal. Als het nog steeds niet goed voelt, stop de actie.",
  },
  58: {
    headline: "Geef de dag iets meer ruimte voor wat levend voelt.",
    support: "Voeg een klein ding toe dat de dag optilt, en doe alleen dat. Stop voordat het een langere lijst wordt.",
  },
  59: {
    headline: "Laat een persoon iets dichterbij, als dat goed voelt.",
    support: "Deel een echt detail met een persoon die je vertrouwt, en kijk hoe dat voelt. Als het te veel voelt, kun je daar stoppen.",
  },
  60: {
    headline: "Gebruik de grens als een helder kader, en werk daarbinnen.",
    support: "Noem de grens in een zin, en doe daarna de volgende stap die erbinnen past. Duw vandaag niet voorbij het kader.",
  },
  61: {
    headline: "Houd de innerlijke vraag vast, en eis geen snel antwoord.",
    support: "Schrijf de vraag in een regel en laat haar open. Doe een eenvoudige taak in plaats van vandaag naar het antwoord te zoeken.",
  },
  62: {
    headline: "Check de kleine feiten voordat je de grote bewering doet.",
    support: "Controleer de twee details waar de bewering van afhangt. Als een van die details ontbreekt, stop en zeg de bewering nog niet.",
  },
  63: {
    headline: "Laat de twijfel het patroon toetsen, en behandel haar niet als falen.",
    support: "Schrijf de twijfel als een vraag. Check die vraag een keer, en laat de rest van de twijfel voor later.",
  },
  64: {
    headline: "Laat de mist met rust tot het beeld klikt.",
    support: "Als een beslissing nog onduidelijk voelt, parkeer die en doe in plaats daarvan een eenvoudige taak. Beslis later vandaag, of morgen, zodra je de keuze in een zin kunt zeggen.",
  },
};

export function moonMoveCopy(gate: number | null | undefined, locale: string): MoonMovePair | null {
  if (gate == null || !Number.isInteger(gate) || gate < 1 || gate > 64) return null;
  const table = locale === "nl" ? NL : EN;
  return table[gate] ?? null;
}

export function moonMoveTables(): { en: Record<number, MoonMovePair>; nl: Record<number, MoonMovePair> } {
  return { en: EN, nl: NL };
}
