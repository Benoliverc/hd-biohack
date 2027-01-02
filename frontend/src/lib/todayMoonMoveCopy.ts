/**
 * Moon gate Move copy. One headline and one supporting line per gate, English, Dutch, and Spanish.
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
    headline: "Geef één creatieve impuls vandaag een kleine vorm.",
    support: "Kies één idee en maak er vóór de middag een ruwe versie van. Stop zodra die er is, ook als het nog niet af is.",
  },
  2: {
    headline: "Zet de volgende stap in de richting die al als de jouwe voelt.",
    support: "Kies één kleine actie die je vandaag kunt afronden, zoals dat bericht sturen of een moment inplannen. Wil je eerst elke optie vergelijken, stop dan na die ene actie.",
  },
  3: {
    headline: "Geef een rommelige start een eenvoudige volgorde.",
    support: "Schrijf de twee of drie onderdelen op die al voor je liggen, en maak het makkelijkste af voordat je aan de rest begint. Komt er iets nieuws bij, zet dat dan onderaan in plaats van opnieuw te beginnen.",
  },
  4: {
    headline: "Schrijf een bruikbaar antwoord, en laat de perfecte formule liggen.",
    support: "Formuleer de vraag in één zin, en schrijf daarna het beste antwoord dat je nu hebt. Blijf je dezelfde regel herschrijven, stop dan en gebruik je eerste versie.",
  },
  5: {
    headline: "Houd je gewone ritme aan, en sla het extra plan over.",
    support: "Doe de volgende taak op het tijdstip dat je al had gepland. Duikt er een nieuw schema op, laat dat dan tot morgen liggen tenzij het vandaag moet.",
  },
  6: {
    headline: "Benoem de wrijving één keer, en laat het moment daarna los.",
    support: "Als nabijheid gespannen voelt, zeg dan in één zin wat je nodig hebt. Kom vandaag niet opnieuw op hetzelfde punt terug, tenzij de ander erom vraagt.",
  },
  7: {
    headline: "Beantwoord de vraag over jouw rol, en laat de rest liggen.",
    support: "Als iemand vraagt wie iets oppakt, zeg dan ja of nee op die ene vraag. Bied je niet aan voor het vervolgwerk, tenzij daar ook om gevraagd wordt.",
  },
  8: {
    headline: "Bied één bijdrage aan die echt van jou is.",
    support: "Deel één stuk werk of één helder voorstel, en stop daarna. Pakt niemand het op, laat het dan liggen in plaats van vandaag een tweede versie aan te bieden.",
  },
  9: {
    headline: "Blijf bij één klein detail tot dat deel af is.",
    support: "Kies het detail dat de taak vlot trekt, en maak alleen dat af. Springt je aandacht naar het hele project, kom dan terug bij hetzelfde detail.",
  },
  10: {
    headline: "Handel op de manier die al bij jou past.",
    support: "Doe de volgende taak op jouw eigen manier, zonder een rol te spelen. Merk je dat je jezelf gaat aanpassen aan verwachtingen, stop dan en keer terug naar de taak.",
  },
  11: {
    headline: "Vang de ideeën op, en maak er nog geen plan van.",
    support: "Schrijf elk idee in één regel op zodra het opkomt. Sluit je notitie zodra de stroom afneemt, en bewaar het plannen voor een andere dag.",
  },
  12: {
    headline: "Zeg minder, en laat de stilte een deel van het werk doen.",
    support: "Als je iets zegt, gebruik dan één heldere zin. Zijn de woorden er nog niet, blijf dan stil en vul de stilte niet op.",
  },
  13: {
    headline: "Luister naar één verhaal, en geef het niet door.",
    support: "Geef één verhaal je volle aandacht, en laat het daarna rusten. Vertel het vandaag niet door aan iemand anders.",
  },
  14: {
    headline: "Zet één vaardigheid die je al beheerst in voor een echte taak.",
    support: "Kies de taak die past bij een vaardigheid waar je op vertrouwt, en maak een bruikbaar deel af. Begin vandaag niet aan iets nieuws om te leren.",
  },
  15: {
    headline: "Kies één tempo en blijf daarbij, ook als de dag schommelt.",
    support: "Kies 's ochtends een rustig tempo, met pauzes waar je ze had gepland. Voelt de middag ineens haastig aan, houd dan hetzelfde tempo aan tot je taak klaar is.",
  },
  16: {
    headline: "Oefen één keer gericht, en stop voordat je enthousiasme op je kunde vooruitloopt.",
    support: "Doe één gerichte oefenronde met de vaardigheid die je opbouwt. Als je je klaar voelt om het te laten zien, wacht dan tot die ronde echt af is.",
  },
  17: {
    headline: "Benoem het patroon dat je ziet, en zet het niet vast als het enige antwoord.",
    support: "Geef je mening in één zin, en vraag daarna wat die zou veranderen. Merk je dat je die gaat verdedigen, stop dan en laat de vraag open.",
  },
  18: {
    headline: "Herstel één ding dat echt niet klopt, en laat de rest liggen.",
    support: "Kies de ene fout die het werk blokkeert, en verbeter alleen die. Ga je meer fouten zoeken, stop dan na de eerste verbetering.",
  },
  19: {
    headline: "Benoem één behoefte helder, en dring na het antwoord niet verder aan.",
    support: "Zeg in één zin wat je nodig hebt tegen de persoon die kan reageren. Is het antwoord nee of niet nu, stop daar dan voor vandaag.",
  },
  20: {
    headline: "Doe wat dit moment vraagt, niet wat het plan eromheen zegt.",
    support: "Heeft iemand een antwoord nodig of gaat er iets kapot, handel dat dan eerst af voordat je aan je geplande taak begint. Kom pas terug bij je plan als dat is geregeld.",
  },
  21: {
    headline: "Hak één knoop door over wie de regie heeft, en laat de rest met rust.",
    support: "Spreek af wie het ene open punt oppakt, en houd je daaraan. Neem vandaag geen tweede punt over.",
  },
  22: {
    headline: "Laat de stemming van vandaag de toon bepalen, en sla het extra gesprek over.",
    support: "Als je je open voelt, voer dan het ene gesprek dat ertoe doet. Merk je dat je gesloten bent, stel het gesprek dan uit in plaats van het te forceren.",
  },
  23: {
    headline: "Zeg de kern in een paar woorden.",
    support: "Breng je uitleg terug tot de ene zin die de kern raakt. Wil je extra uitleg toevoegen, stop dan na die zin.",
  },
  24: {
    headline: "Geef de terugkerende vraag één heldere regel, en leg die daarna opzij.",
    support: "Schrijf de vraag en je beste antwoord in één regel op. Komt je hoofd erop terug, lees die regel dan één keer en ga verder met je taak.",
  },
  25: {
    headline: "Doe één gewoon, vriendelijk gebaar, zonder bijbedoeling.",
    support: "Help met één klein ding dat zich al aandient. Stop daar, en maak er geen groter aanbod van.",
  },
  26: {
    headline: "Doe één eerlijk voorstel, en laat de rest van de afspraak liggen.",
    support: "Benoem in gewone woorden de ene voorwaarde die voor jou telt. Heeft de ander tijd nodig, stop dan en doe er vandaag niets extra's bij.",
  },
  27: {
    headline: "Zorg voor één ding dat aandacht nodig heeft, en stop daarna.",
    support: "Voed, herstel of geef rust aan het ene ding dat echt op raakt. Voeg vandaag geen tweede zorgtaak toe.",
  },
  28: {
    headline: "Zie het risico als informatie, en ga geen krachtproef aan.",
    support: "Schrijf in één zin op wat er echt op het spel staat. Is de volgende stap alleen een krachtproef, laat die dan voor een andere dag liggen.",
  },
  29: {
    headline: "Zeg alleen ja tegen het ene ding dat je echt kunt volhouden.",
    support: "Kies één toezegging die je vandaag kunt volhouden. Komt er een tweede ja op, zeg dan: vandaag niet.",
  },
  30: {
    headline: "Laat het sterke gevoel zakken voordat je beslist.",
    support: "Benoem het gevoel in één regel, en wacht tot het zakt. Neem geen beslissing zolang het nog zo sterk aanwezig is.",
  },
  31: {
    headline: "Spreek alleen als iemand om jouw leiding heeft gevraagd.",
    support: "Als je gevraagd bent, geef dan de richting waar iemand om vroeg. Heeft niemand erom gevraagd, bewaar je idee dan en wacht.",
  },
  32: {
    headline: "Bewaar het ene ding dat standhoudt, en laat de rest los.",
    support: "Kijk wat al werkt, en bescherm dat ene deel. Begin niets nieuws alleen om het gevoel te hebben dat je vooruitgaat.",
  },
  33: {
    headline: "Neem even afstand en noteer wat de afgelopen periode je leerde.",
    support: "Schrijf drie regels over wat werkte en wat niet. Stop daarna, en begin vandaag geen volgende cyclus.",
  },
  34: {
    headline: "Zet één korte golf energie in voor één taak, en rust daarna uit.",
    support: "Kies de taak die deze energie het best gebruikt, en maak dat deel af. Zakt je energie weg, stop dan in plaats van aan een volgende taak te beginnen.",
  },
  35: {
    headline: "Probeer één nieuwe ervaring, en stop voordat het een hele lijst wordt.",
    support: "Kies één nieuw ding, zoals een les, een route of een maaltijd, en houd het daarbij. Verzamel je toch meer ideeën voor later, schrijf ze dan op en bewaar ze voor een andere dag.",
  },
  36: {
    headline: "Laat het zware gevoel voorbijtrekken, en probeer het nog niet op te lossen.",
    support: "Geef het gevoel even de ruimte, en pak daarna één eenvoudige taak op. Zie het dieptepunt niet als een definitief antwoord.",
  },
  37: {
    headline: "Houd één afspraak helder, en laat de andere banden met rust.",
    support: "Kijk naar de ene belofte die nu aan de beurt is, en kom die na. Kom vandaag niet terug op oudere afspraken.",
  },
  38: {
    headline: "Sta voor het ene ding dat je waardevol vindt, en sla de extra strijd over.",
    support: "Benoem in één zin wat voor jou telt als dat echt wordt tegengewerkt. Gaat het alleen om verhitte strijd, stap dan weg en ga er vandaag niet mee door.",
  },
  39: {
    headline: "Merk op wat de prikkel opriep, en antwoord nog niet.",
    support: "Schrijf in één regel op welk gevoel er opkwam. Wacht tot de stemming zakt voordat je reageert.",
  },
  40: {
    headline: "Neem de tijd alleen die je nodig hebt, en noem je voorwaarden één keer.",
    support: "Plan één blok tijd voor jezelf zonder verzoeken van anderen. Heeft iemand steun nodig, zeg dan wat je kunt geven en laat het daarbij.",
  },
  41: {
    headline: "Zie het gevoel van minder als een begin, niet als een tekort.",
    support: "Benoem het ene kleine begin dat vandaag mogelijk is. Probeer niet elk tekort op te vullen voordat die start er is.",
  },
  42: {
    headline: "Rond de cyclus af die al loopt.",
    support: "Ga terug naar het ene ding waaraan je begon, en rond het volgende deel af. Begin vandaag geen nieuwe cyclus.",
  },
  43: {
    headline: "Schrijf het plotselinge inzicht op, en forceer de juiste woorden nog niet.",
    support: "Zet het inzicht in één ruwe zin, ook als die nog niet compleet is. Laat het liggen tot je het helderder onder woorden kunt brengen.",
  },
  44: {
    headline: "Vertrouw op het patroon dat je herkent, en controleer het één keer.",
    support: "Benoem het oude patroon dat je ziet in één regel. Controleer één feit voordat je handelt, en negeer het patroon niet.",
  },
  45: {
    headline: "Spreek alleen namens de groep op het ene punt dat van jou is.",
    support: "Als je gevraagd wordt, benoem dan dat ene gedeelde punt helder. Haal er vandaag geen extra stemmen bij.",
  },
  46: {
    headline: "Volg het tempo van je lichaam, en laat de dag zich ontvouwen.",
    support: "Doe de volgende taak in het tempo dat je lichaam kan volhouden. Word je daar voorbij gejaagd, stop dan en herstel voordat je verdergaat.",
  },
  47: {
    headline: "Wacht op het inzicht, en pers het er niet uit.",
    support: "Noteer de druk in één regel, en doe daarna een eenvoudige taak. Kom er pas op terug als het vanzelf helder wordt.",
  },
  48: {
    headline: "Gebruik één deel van wat je weet, en laat de rest liggen.",
    support: "Pas dat ene bruikbare inzicht toe op de taak voor je. Stop vandaag niet alles wat je weet in deze ene taak.",
  },
  49: {
    headline: "Benoem het ene principe dat bepaalt wie erbij hoort.",
    support: "Zeg in één zin welke voorwaarde ertoe doet. Wordt daar niet aan voldaan, stop dan en onderhandel vandaag niet opnieuw.",
  },
  50: {
    headline: "Draag de ene verantwoordelijkheid die echt van jou is.",
    support: "Doe de zorgtaak die op jouw lijst staat, en maak die af. Neem vandaag geen tweede verantwoordelijkheid op je.",
  },
  51: {
    headline: "Zie de schok als een vonk, niet als de beslissing.",
    support: "Schrijf in één regel op wat de schok je liet zien. Wacht tot de lading zakt voordat je je plan wijzigt.",
  },
  52: {
    headline: "Geef de stilte een uur de ruimte, en laat de actie even wachten.",
    support: "Blijf in de pauze tot de volgende heldere stap zich aandient. Vul de stilte niet met een nieuwe taak.",
  },
  53: {
    headline: "Zet de eerste stap, en zie die niet als het hele pad.",
    support: "Doe alleen de eerste zet, zoals het eerste gesprek of de eerste pagina. Stop daarna en noteer wat je leerde, in plaats van vandaag meteen alles erdoorheen te drukken.",
  },
  54: {
    headline: "Zet de volgende stap omhoog, zonder de hele klim in één keer te willen doen.",
    support: "Doe de ene actie die het werk vooruithelpt. Stop na die stap, ook als het grotere doel nog openstaat.",
  },
  55: {
    headline: "Laat de stemmingsschommeling voorbijgaan, zonder achter een van beide uitersten aan te lopen.",
    support: "Benoem in één regel of je stemming hoog of laag is. Blijf hoe dan ook bij dezelfde eenvoudige taak, en pas je plan niet aan je stemming aan.",
  },
  56: {
    headline: "Zeg het één keer, en laat het verhaal je dag niet overnemen.",
    support: "Vertel de ander de kern in één of twee zinnen, en wacht de reactie af. Voel je de neiging het opnieuw uit te leggen, laat dat dan liggen tenzij de ander erom vraagt.",
  },
  57: {
    headline: "Volg het stille signaal, en redeneer het niet weg.",
    support: "Als iets niet goed voelt, pauzeer dan en ga dat ene signaal na. Blijft het niet goed voelen, stop er dan mee.",
  },
  58: {
    headline: "Geef de dag iets meer ruimte voor wat levendig aanvoelt.",
    support: "Voeg één klein ding toe dat je dag optilt, en houd het daarbij. Stop voordat het een hele lijst wordt.",
  },
  59: {
    headline: "Laat één iemand iets dichterbij komen, als dat goed voelt.",
    support: "Deel één persoonlijk detail met iemand die je vertrouwt, en merk hoe dat voelt. Voelt het als te veel, dan kun je daar stoppen.",
  },
  60: {
    headline: "Gebruik de grens als een helder kader, en werk daarbinnen.",
    support: "Benoem de grens in één zin, en zet daarna de volgende stap die erbinnen past. Forceer vandaag niets buiten dat kader.",
  },
  61: {
    headline: "Houd de innerlijke vraag vast, en eis geen snel antwoord.",
    support: "Schrijf de vraag in één regel op en laat die open. Doe iets eenvoudigs in plaats van vandaag naar het antwoord te zoeken.",
  },
  62: {
    headline: "Controleer de kleine feiten voordat je een grote uitspraak doet.",
    support: "Controleer de twee details waar je uitspraak van afhangt. Ontbreekt één van die details, stop dan en doe die uitspraak nog niet.",
  },
  63: {
    headline: "Laat de twijfel het patroon toetsen, en zie die niet als falen.",
    support: "Schrijf je twijfel op als één vraag. Controleer die vraag één keer, en laat de rest van de twijfel voor later.",
  },
  64: {
    headline: "Laat de mist met rust tot het beeld helder wordt.",
    support: "Voelt een beslissing nog onduidelijk, parkeer die dan en doe iets eenvoudigs. Beslis later vandaag of morgen, zodra je je keuze in één zin kunt samenvatten.",
  },
};

const ES: Record<number, MoonMovePair> = {
  1: {
    headline: "Dale hoy una forma pequeña a un impulso creativo.",
    support: "Elige una idea y prepara una versión inicial antes del mediodía. Detente en cuanto exista esa versión, aunque aún siga incompleta.",
  },
  2: {
    headline: "Da el siguiente paso en la dirección que ya sientes tuya.",
    support: "Elige una acción pequeña que puedas cerrar hoy, como enviar ese mensaje o agendar un momento. Si te dan ganas de comparar todas las opciones antes, detente tras esa única acción.",
  },
  3: {
    headline: "Dale un orden sencillo a un comienzo enredado.",
    support: "Anota las dos o tres partes que ya tienes enfrente y termina la más fácil antes de tocar las demás. Si aparece algo nuevo, agrégalo al final en lugar de empezar de cero.",
  },
  4: {
    headline: "Escribe una respuesta que funcione y deja de lado la fórmula perfecta.",
    support: "Resume la pregunta en una frase y luego redacta la mejor respuesta que tengas ahora mismo. Si después sigues reescribiendo la misma línea, detente y usa ese borrador.",
  },
  5: {
    headline: "Mantén tu horario habitual y omite el plan extra.",
    support: "Haz la siguiente tarea a la hora que ya tenías definida. Si aparece un horario nuevo, déjalo para mañana a menos que venza hoy.",
  },
  6: {
    headline: "Nombra la fricción una vez y deja pasar el momento.",
    support: "Si la cercanía se siente tensa, di en una sola frase qué necesitas. No vuelvas a abrir el mismo tema hoy a menos que la otra persona te lo pida.",
  },
  7: {
    headline: "Responde la pregunta sobre tu rol y deja el resto.",
    support: "Si alguien pregunta quién se encargará de algo, responde sí o no a ese único pedido. No te ofrezcas para el seguimiento a menos que también te lo pidan.",
  },
  8: {
    headline: "Ofrece un aporte que sea realmente tuyo.",
    support: "Comparte un avance o una sugerencia concreta y luego detente. Si nadie lo toma, déjalo ahí en vez de ofrecer hoy una segunda versión.",
  },
  9: {
    headline: "Quédate con un detalle pequeño hasta dejarlo terminado.",
    support: "Elige el detalle que desbloquea la tarea y termina únicamente ese punto. Si tu atención salta al proyecto entero, regresa al mismo detalle.",
  },
  10: {
    headline: "Actúa de la manera que ya se siente como tú.",
    support: "Haz la siguiente tarea a tu modo, sin montar una actuación. Si notas que empiezas a ajustarte para encajar con lo que se espera, detente y vuelve a la tarea.",
  },
  11: {
    headline: "Atrapa las ideas y no las conviertas todavía en un plan.",
    support: "Anota cada idea en una sola línea conforme vaya llegando. Cierra la nota cuando baje el ritmo y deja la planificación para otro día.",
  },
  12: {
    headline: "Di menos y deja que la pausa haga parte del trabajo.",
    support: "Si hablas, usa una sola frase clara. Si las palabras no llegan con claridad, guarda silencio y no llenes el hueco.",
  },
  13: {
    headline: "Escucha una historia y no la lleves más allá.",
    support: "Dale a ese relato toda tu atención y luego déjalo terminar. Hoy no se lo cuentes a nadie más.",
  },
  14: {
    headline: "Usa una habilidad que ya tienes en una tarea real.",
    support: "Elige la tarea que coincida con una habilidad en la que confías y termina una parte utilizable. Deja para otro día aprender una habilidad nueva.",
  },
  15: {
    headline: "Elige un ritmo y mantenlo, aunque el día cambie.",
    support: "Fija una velocidad normal por la mañana, con las pausas que ya planeaste. Si la tarde se vuelve urgente de golpe, mantén el mismo ritmo hasta terminar la tarea.",
  },
  16: {
    headline: "Practica la habilidad una vez y detente antes de que el entusiasmo se adelante.",
    support: "Haz una sola ronda enfocada de la habilidad que estás desarrollando. Si sientes ganas de mostrarla, espera hasta que esa ronda termine de verdad.",
  },
  17: {
    headline: "Nombra el patrón que ves y no lo fijes como única respuesta.",
    support: "Di tu opinión en una frase y luego pregunta qué la haría cambiar. Si notas que empiezas a defenderla, detente y deja la pregunta abierta.",
  },
  18: {
    headline: "Corrige una cosa que de verdad falla y deja el resto.",
    support: "Elige el único defecto que frena el trabajo y corrige únicamente ese punto. Si empiezas a buscar más fallas, detente tras el primer arreglo.",
  },
  19: {
    headline: "Nombra una necesidad con claridad y no insistas más allá de la respuesta.",
    support: "Di en una sola frase qué necesitas a la persona que puede responder. Si la respuesta es no o ahora no, déjalo ahí por hoy.",
  },
  20: {
    headline: "Haz lo que pide este momento y no lo que dicta el plan alrededor.",
    support: "Cuando alguien necesite una respuesta o algo se rompa, resuelve eso antes de abrir la tarea planeada. Vuelve al plan únicamente cuando quede solucionado.",
  },
  21: {
    headline: "Decide una cuestión de control y deja el resto en paz.",
    support: "Define quién se encarga del único tema pendiente y respeta ese reparto. Hoy no asumas un segundo asunto.",
  },
  22: {
    headline: "Deja que el ánimo de hoy marque el tono y omite la charla extra.",
    support: "Si sientes apertura, ten la única conversación que importa. Si tu ánimo se inclina a la reserva, pospón la charla en vez de forzarla.",
  },
  23: {
    headline: "Di el punto esencial en pocas palabras.",
    support: "Reduce tu explicación a la única frase que sostiene la idea. Si empiezas a agregar contexto, detente al terminar esa frase.",
  },
  24: {
    headline: "Dale una línea clara a la pregunta que se repite y luego suéltala.",
    support: "Escribe la pregunta y la mejor respuesta que tengas. Si tu mente regresa a ella, lee esa línea una vez y vuelve a la tarea.",
  },
  25: {
    headline: "Haz un gesto amable común y corriente, sin intenciones extra.",
    support: "Ayuda con una cosa pequeña que ya tienes enfrente. Detente ahí y no lo conviertas en una oferta más grande.",
  },
  26: {
    headline: "Haz una petición justa y deja el resto del acuerdo.",
    support: "Expresa en palabras simples la única condición que necesitas. Si la otra parte necesita tiempo, detente y no agregues concesiones hoy.",
  },
  27: {
    headline: "Cuida una cosa que lo necesita y luego detente.",
    support: "Alimenta, deja descansar o repara aquello que realmente está en un punto bajo. Hoy no agregues una segunda tarea de cuidado.",
  },
  28: {
    headline: "Toma el riesgo como información y no aceptes la provocación.",
    support: "Escribe en una sola frase qué está realmente en juego. Si el siguiente paso es únicamente una provocación, déjalo para otro día.",
  },
  29: {
    headline: "Di sí únicamente a aquello que puedas sostener.",
    support: "Elige un compromiso que puedas sostener durante hoy. Si se asoma un segundo sí, di que hoy no.",
  },
  30: {
    headline: "Deja pasar la emoción fuerte antes de decidir.",
    support: "Nombra lo que sientes en una línea y espera a que baje la intensidad. No tomes la decisión mientras siga tan fuerte.",
  },
  31: {
    headline: "Habla únicamente si alguien te pidió tomar la iniciativa.",
    support: "Si te lo pidieron, da la única dirección que te solicitaron. Si nadie te lo pidió, guarda la idea y espera.",
  },
  32: {
    headline: "Conserva lo único que puede durar y suelta el resto.",
    support: "Mira qué ya está funcionando y protege esa parte. No empieces un esfuerzo nuevo únicamente para sentir que avanzas.",
  },
  33: {
    headline: "Toma distancia y anota qué te dejó el último tramo.",
    support: "Escribe tres líneas sobre lo que funcionó y lo que no. Luego detente y no inicies el siguiente ciclo hoy.",
  },
  34: {
    headline: "Usa un solo impulso de fuerza en una tarea y luego descansa.",
    support: "Elige la tarea que necesita ese impulso y termina esa parte. Cuando baje tu energía, detente en vez de empezar otra.",
  },
  35: {
    headline: "Prueba una experiencia nueva y detente antes de convertirla en una lista.",
    support: "Elige una sola novedad, como una clase, una ruta o una comida, y quédate ahí. Si empiezan a surgir más ideas para después, anótalas y déjalas para otro día.",
  },
  36: {
    headline: "Deja que la emoción pesada pase y no intentes resolverla todavía.",
    support: "Dale una pausa breve a ese sentimiento y vuelve a una tarea sencilla. No tomes el momento bajo como una respuesta final.",
  },
  37: {
    headline: "Mantén claro un solo acuerdo y deja en paz los demás vínculos.",
    support: "Revisa la promesa que toca cumplir ahora y encárgate de ella. Hoy no reabras acuerdos anteriores.",
  },
  38: {
    headline: "Defiende lo que valoras y evita la pelea innecesaria.",
    support: "Nombra ese valor en una frase si alguien se opone de verdad. Si la discusión es solo calor del momento, retírate y no sigas hoy.",
  },
  39: {
    headline: "Nota qué despertó la provocación y todavía no respondas.",
    support: "Escribe en una línea la emoción que apareció. Espera a que el ánimo se asiente antes de contestar.",
  },
  40: {
    headline: "Toma el tiempo a solas que necesitas y di tus condiciones una vez.",
    support: "Reserva un tramo sin peticiones. Si alguien necesita apoyo, explica qué puedes ofrecer y detente ahí.",
  },
  41: {
    headline: "Toma la sensación de poco como un comienzo, no como una falta.",
    support: "Nombra el único inicio pequeño que tienes hoy. No intentes llenar cada vacío antes de que ese primer paso exista.",
  },
  42: {
    headline: "Termina el ciclo que ya está abierto.",
    support: "Vuelve a aquello que empezaste y cierra su siguiente tramo. No abras un ciclo nuevo hoy.",
  },
  43: {
    headline: "Anota la idea repentina y todavía no fuerces las palabras.",
    support: "Escríbela en una frase en borrador, aunque quede incompleta. Déjala ahí hasta poder expresarla con mayor claridad.",
  },
  44: {
    headline: "Confía en el patrón que reconoces y verifícalo una vez.",
    support: "Nombra en una línea el patrón anterior que detectas. Comprueba un dato antes de actuar y no pases por alto esa señal.",
  },
  45: {
    headline: "Habla por el grupo solo sobre el punto que te corresponde.",
    support: "Si te lo piden, expresa con claridad ese único punto en común. Hoy no sumes más voces.",
  },
  46: {
    headline: "Sigue el ritmo de tu cuerpo y deja que el día fluya.",
    support: "Haz la siguiente tarea a la velocidad que tu cuerpo sostenga. Si sientes presión para ir más rápido, detente y recupera tu ritmo antes de seguir.",
  },
  47: {
    headline: "Espera la comprensión y no la fuerces a salir.",
    support: "Anota la presión en una línea y haz una tarea sencilla. Regresa al tema solo si se aclara por sí mismo.",
  },
  48: {
    headline: "Usa una parte de lo que sabes y deja el resto aparte.",
    support: "Aplica ese único dato útil a la tarea que tienes delante. Hoy no vuelques en ella todo tu conocimiento.",
  },
  49: {
    headline: "Nombra el principio que define quién forma parte.",
    support: "Di en una frase la condición esencial. Si no se cumple, detente y no vuelvas a negociar hoy.",
  },
  50: {
    headline: "Sostén la única responsabilidad que realmente te toca.",
    support: "Haz la tarea de cuidado que está en tu lista y termínala. Hoy no asumas una segunda responsabilidad.",
  },
  51: {
    headline: "Toma el sobresalto como una chispa y no como la decisión.",
    support: "Escribe en una línea qué te reveló la sorpresa. Espera a que baje la intensidad antes de cambiar el plan.",
  },
  52: {
    headline: "Dale esta hora a la quietud y deja esperar la actividad.",
    support: "Permanece en esa pausa hasta que aparezca el siguiente paso claro. No la llenes con una tarea nueva.",
  },
  53: {
    headline: "Da el primer paso sin tomarlo como todo el camino.",
    support: "Haz solo la acción inicial, como la primera llamada o la primera página. Luego detente y anota qué aprendiste en vez de intentar terminarlo todo hoy.",
  },
  54: {
    headline: "Sube el siguiente peldaño sin querer saltar toda la escalera.",
    support: "Haz la única acción que hace avanzar el trabajo. Detente después de ese paso, aunque el objetivo mayor siga abierto.",
  },
  55: {
    headline: "Deja pasar el vaivén del ánimo y no sigas ningún extremo.",
    support: "Anota en una línea si tu ánimo está arriba o abajo. De cualquier modo, sigue con la misma tarea sencilla y mantén el plan intacto.",
  },
  56: {
    headline: "Dilo una sola vez y no dejes que la historia maneje el día.",
    support: "Explica el punto a la otra persona en una o dos frases y deja que responda. Si te dan ganas de repetirlo, déjalo así salvo que te lo pida.",
  },
  57: {
    headline: "Sigue la alerta silenciosa y no te convenzas de ignorarla.",
    support: "Si algo se siente fuera de lugar, haz una pausa y revisa esa señal. Si persiste esa sensación, detén la acción.",
  },
  58: {
    headline: "Dale al día un poco más de ligereza para lo que se siente vivo.",
    support: "Suma una sola cosa pequeña que alegre tu día y haz únicamente esa. Detente antes de que se vuelva una lista larga.",
  },
  59: {
    headline: "Deja que una persona se acerque un poco más si te sienta bien.",
    support: "Comparte un detalle real con alguien de confianza y observa cómo te sientes. Si resulta demasiado, puedes detenerte ahí.",
  },
  60: {
    headline: "Usa el límite como un marco claro y trabaja dentro de él.",
    support: "Nombra el límite en una frase y da el siguiente paso que quepa ahí. Hoy no fuerces nada fuera de ese marco.",
  },
  61: {
    headline: "Sostén la pregunta interior sin exigir una respuesta rápida.",
    support: "Escribe la pregunta en una línea y déjala abierta. Haz una tarea sencilla en vez de perseguir la respuesta hoy.",
  },
  62: {
    headline: "Verifica los datos pequeños antes de hacer una gran afirmación.",
    support: "Comprueba los dos detalles de los que depende esa idea. Si falta alguno, detente y todavía no la afirmes.",
  },
  63: {
    headline: "Deja que la duda ponga a prueba el patrón sin verla como un fallo.",
    support: "Escribe la duda como una sola pregunta. Compruébala una vez y deja el resto para más adelante.",
  },
  64: {
    headline: "Deja en paz la niebla hasta que la imagen encaje.",
    support: "Si una decisión sigue sin aclararse, déjala en pausa y haz una tarea sencilla. Decide más tarde hoy o mañana, cuando puedas expresar tu elección en una frase.",
  },
};

export function moonMoveCopy(gate: number | null | undefined, locale: string): MoonMovePair | null {
  if (gate == null || !Number.isInteger(gate) || gate < 1 || gate > 64) return null;
  const table = locale === "nl" ? NL : locale === "es" ? ES : EN;
  return table[gate] ?? null;
}

export function moonMoveTables(): {
  en: Record<number, MoonMovePair>;
  nl: Record<number, MoonMovePair>;
  es: Record<number, MoonMovePair>;
} {
  return { en: EN, nl: NL, es: ES };
}
