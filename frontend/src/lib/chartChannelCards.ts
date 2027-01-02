/**
 * Structured EN/NL guidance (In balance / Watch for / In practice) for all 36 channels,
 * plus helpers to extract a crisp 1-liner and "What it is" section from existing channel essays.
 * Subject-neutral / imperative voice keeps copy accurate for both own charts and saved people.
 * Uses type-only imports so pure Node 22 assertions can import this file directly.
 */
import type { DisplayLocale } from "@/lib/hdCore";

export type ChannelCardGuidance = {
  inBalance: string;
  watchFor: string;
  inPractice: string;
};

type LocalizedChannelGuidance = {
  en: ChannelCardGuidance;
  nl: ChannelCardGuidance;
  es: ChannelCardGuidance;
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
    es: {
      inBalance: "Ofrecer una mirada propia con naturalidad, confiando en que las personas adecuadas la notarán.",
      watchFor: "Pulir o forzar la expresión creativa solo para buscar aplausos inmediatos.",
      inPractice: "Compartir hoy una creación sin filtro, sin mirar enseguida cómo se recibe.",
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
    es: {
      inBalance: "Energía constante que fluye hacia un rumbo que se siente genuinamente propio.",
      watchFor: "Invertir mucha resistencia en el camino de otra persona por pura costumbre.",
      inPractice: "Elegir esta semana un proyecto que merezca energía plena y soltar una meta ajena.",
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
    es: {
      inBalance: "Dejar que las pausas tranquilas maduren un cambio real hasta que surja un nuevo ritmo.",
      watchFor: "Forzar la reinvención en días planos en lugar de respetar la pausa del ciclo.",
      inPractice: "Cuando aparezca la inquietud, reservar diez minutos de calma antes de cambiar nada.",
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
    es: {
      inBalance: "Poner a prueba las ideas con paciencia hasta que surja una respuesta confiable y clara.",
      watchFor: "Convertir momentos cotidianos en bucles interminables de duda y debate mental.",
      inPractice: "Anotar una pregunta abierta y dejarla en pausa hasta que aparezcan datos nuevos.",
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
      watchFor: "Een strak extern schema volgen dat botst met het eigen tempo.",
      inPractice: "Houd vandaag één vast dagmoment soepel genoeg om mee te ademen.",
    },
    es: {
      inBalance: "Respetar el flujo diario natural para que quienes rodean ese ritmo también se sientan en calma.",
      watchFor: "Encajar a la fuerza en un horario rígido que choca con el ritmo del cuerpo.",
      inPractice: "Mantener un hábito diario de referencia lo bastante flexible para acompañar la energía.",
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
    es: {
      inBalance: "Abrir calidez y cercanía profunda poco a poco, a medida que crece la claridad mutua.",
      watchFor: "Pasar de golpe a una gran intimidad antes de que la confianza alcance ese ritmo.",
      inPractice: "Bajar el ritmo en una conversación importante y dejar que la cercanía tome su tiempo.",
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
    es: {
      inBalance: "Asumir con calma el rumbo del grupo cuando las personas piden guía.",
      watchFor: "Tomar el volante sin invitación y chocar con resistencia innecesaria.",
      inPractice: "Ofrecer una indicación breve solo cuando el grupo abra realmente el espacio.",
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
    es: {
      inBalance: "Sostener un enfoque profundo y sereno en un solo detalle hasta cerrar el trabajo.",
      watchFor: "Dispersar la atención entre demasiados frentes y vivir la inquietud como un fracaso.",
      inPractice: "Proteger un bloque de veinticinco minutos sin interrupciones para una sola tarea concreta.",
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
    es: {
      inBalance: "Hablar con honestidad en el momento presente, sin ensayar demasiado.",
      watchFor: "Representar una versión pulida para ganar aprobación externa.",
      inPractice: "Expresar primero la versión sencilla y sincera, y dejarla reposar.",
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
    es: {
      inBalance: "Avanzar por convicción propia con el respaldo de una fuerza física genuina.",
      watchFor: "Lanzarse por orgullo o por pura prisa sin comprobar si hay coherencia real.",
      inPractice: "Tomar una pausa de una respiración antes de actuar, para que la fuerza sirva al camino elegido.",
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
    es: {
      inBalance: "Confiar en el instinto tranquilo del cuerpo que cuida la autenticidad y la seguridad.",
      watchFor: "Pasar por alto una corazonada clara solo para mantener la comodidad ajena.",
      inPractice: "Notar temprano hoy una señal sutil del cuerpo y ajustar la postura o el ritmo.",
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
    es: {
      inBalance: "Convertir ideas vivas en relatos claros que despiertan reflexión.",
      watchFor: "Contar conceptos a medio formar como si cada idea exigiera acción inmediata.",
      inPractice: "Presentar una idea en voz alta solo como una historia para explorar, no como un plan.",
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
    es: {
      inBalance: "Compartir palabras sinceras cuando el clima emocional realmente se siente abierto.",
      watchFor: "Forzar calidez o simpatía en medio de una ola emocional plana o cerrada.",
      inPractice: "Observar cómo está el ánimo antes de responder a un mensaje intenso o a una invitación.",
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
    es: {
      inBalance: "Tomar espacio propio para digerir las experiencias antes de compartir su aprendizaje.",
      watchFor: "Contar hechos aún en bruto antes de que la reflexión convierta el recuerdo en comprensión.",
      inPractice: "Guardar en privado un aprendizaje reciente durante un día hasta que aparezca su esencia.",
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
    es: {
      inBalance: "Unir práctica paciente con destreza real, expresada en el momento oportuno.",
      watchFor: "Esperar siempre la perfección o improvisar sin verdadera profundidad.",
      inPractice: "Elegir una habilidad que merezca práctica constante y mostrar un pequeño avance honesto.",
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
    es: {
      inBalance: "Ordenar lo observado en detalles claros y prácticos que sirvan a otras personas.",
      watchFor: "Expresar opiniones como veredictos rígidos que no dejan espacio al diálogo.",
      inPractice: "Transformar una gran crítica en dos hechos concretos y una pregunta abierta.",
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
    es: {
      inBalance: "Detectar mejoras con ligereza para que afinar los detalles traiga alegría real.",
      watchFor: "Caer en una búsqueda constante de fallos hacia el trabajo, la gente o la propia persona.",
      inPractice: "Proponer hoy una mejora útil y dejar intacto todo lo demás.",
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
    es: {
      inBalance: "Acuerdos claros y expectativas honestas sobre tiempo, dinero y cuidado.",
      watchFor: "Absorber en silencio necesidades sin atender hasta que estalla el resentimiento.",
      inPractice: "Expresar una necesidad concreta antes de aceptar un compromiso compartido.",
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
    es: {
      inBalance: "Avanzar con decisión siguiendo una energía viva que encaja con el momento.",
      watchFor: "Mantenerse siempre en actividad por pura inercia en vez de seguir un sí genuino.",
      inPractice: "Pausar entre tareas lo suficiente para sentir si la energía sigue respaldando la siguiente.",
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
    es: {
      inBalance: "Expresar con sencillez intuiciones claras mientras el momento sigue vivo.",
      watchFor: "Dudar de un saber silencioso hasta callarlo o exagerarlo con dramatismo.",
      inPractice: "Cuando llegue un instinto sereno, decirlo en una frase corta y neutral.",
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
    es: {
      inBalance: "Administrar los recursos con justicia, límites claros y confianza compartida.",
      watchFor: "Aferrarse a cada detalle por miedo a perder control o lugar.",
      inPractice: "Delegar con claridad una decisión pequeña y evitar volver a tomar el mando.",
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
    es: {
      inBalance: "Dejar madurar una idea hasta poder compartirla con palabras claras y sencillas.",
      watchFor: "Soltar intuiciones en bruto antes de que haya disposición para escucharlas.",
      inPractice: "Esperar a que haya apertura y luego explicar el hallazgo en una frase simple.",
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
    es: {
      inBalance: "Dar espacio silencioso a las grandes preguntas hasta que la claridad llegue sola.",
      watchFor: "Dar vueltas con ansiedad a enigmas sin resolver por la noche o bajo presión.",
      inPractice: "Tomar quince minutos de movimiento tranquilo en lugar de forzar una respuesta.",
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
    es: {
      inBalance: "Canalizar la valentía hacia saltos que amplían el espíritu y la honestidad.",
      watchFor: "Buscar competencia intensa solo para demostrar valor o sacudir el ambiente.",
      inPractice: "Elegir un primer paso valiente orientado a crecer en lugar de superar a nadie.",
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
    es: {
      inBalance: "Respaldar ideas y personas con honestidad, uniendo instinto y descanso real.",
      watchFor: "Impulsar una propuesta más allá de lo que sostienen la convicción o la energía.",
      inPractice: "Revisar la sinceridad antes de promover algo y detenerse cuando el mensaje ya quedó claro.",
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
    es: {
      inBalance: "Cuidar con generosidad desde valores claros y sostenibles que protegen la energía.",
      watchFor: "Cargar con el peso de todo el mundo hasta que el agotamiento vuelve amargo el cuidado.",
      inPractice: "Mantener claro un límite amable para que la ayuda siga firme y generosa.",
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
    es: {
      inBalance: "Sostener con firmeza los desafíos que realmente dan sentido y oficio.",
      watchFor: "Convertir roces pequeños y vacíos en batallas agotadoras por terquedad.",
      inPractice: "Antes de oponerse, preguntarse con sencillez si ese roce realmente importa.",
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
    es: {
      inBalance: "Comprometerse de lleno con las pocas experiencias que invitan a descubrir con todo el cuerpo.",
      watchFor: "Decir sí demasiado rápido y sentirse sin salida a mitad del proceso.",
      inPractice: "Hacer una pausa antes de prometer y reservar un sí pleno para lo que merece entrega.",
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
    es: {
      inBalance: "Honrar el deseo como motor creativo mientras llega la claridad emocional.",
      watchFor: "Esperar que una sola etapa nueva cumpla de golpe cada sensación imaginada.",
      inPractice: "Disfrutar con ligereza la chispa de un deseo sin precipitarse a hacer una gran promesa.",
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
    es: {
      inBalance: "Avanzar con paso firme hacia metas duraderas, guiándose por un instinto realista.",
      watchFor: "Perseguir estatus o saltos de ritmo que superan lo que el cuerpo puede sostener.",
      inPractice: "Definir un siguiente paso sólido en vez de buscar tres grandes saltos a la vez.",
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
    es: {
      inBalance: "Unir resistencia real con un instinto rápido y preciso en el momento presente.",
      watchFor: "Embestir a pura fuerza pasando por alto señales suaves de cautela.",
      inPractice: "Comprobar el bienestar del cuerpo antes de exigir más esfuerzo en un día intenso.",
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
    es: {
      inBalance: "Recibir nuevas etapas con curiosidad, dejando primero que la ola emocional se asiente.",
      watchFor: "Buscar novedad solo para escapar del aburrimiento o la incomodidad emocional.",
      inPractice: "Dejar pasar una oscilación emocional completa antes de lanzarse a una nueva aventura.",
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
    es: {
      inBalance: "Lealtad cálida sostenida por un intercambio claro, justo y explícito.",
      watchFor: "Dar por sentados acuerdos tácitos hasta que el cansancio silencioso rompe la confianza.",
      inPractice: "Dejar clara una expectativa mutua para equilibrar el esfuerzo y el descanso.",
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
    es: {
      inBalance: "Permitir que las olas emocionales fluyan para que la pasión siga viva y honesta.",
      watchFor: "Juzgar los ánimos bajos como si algo fallara o provocar reacciones solo para sentir movimiento.",
      inPractice: "Dar espacio o música tranquila a un ánimo apagado en lugar de forzar alegría.",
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
    es: {
      inBalance: "Iniciar con claridad los ciclos valiosos y cerrarlos bien antes de volver a empezar.",
      watchFor: "Abrir proyectos nuevos mientras cabos sueltos drenan la energía en silencio.",
      inPractice: "Cerrar o soltar con conciencia un ciclo pendiente antes de iniciar el siguiente.",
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
    es: {
      inBalance: "Dejar reposar recuerdos dispersos hasta que cobren un sentido coherente.",
      watchFor: "Exigir lógica inmediata a una niebla mental que simplemente necesita tiempo.",
      inPractice: "Dejar descansar los detalles confusos hasta el día siguiente y notar cómo llega la claridad por partes.",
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
    inBalance: "Deze vaste bedrading rustig gebruiken met Strategie en Autoriteit.",
    watchFor: "Dit thema continu forceren of juist wegdrukken.",
    inPractice: "Merk vandaag één moment op waarop deze kracht vanzelf werkt.",
  },
  es: {
    inBalance: "Usar esta energía constante con claridad, siguiendo la Estrategia y la Autoridad.",
    watchFor: "Forzar este tema sin pausa o retraerse ante él.",
    inPractice: "Notar hoy un momento en que esta fortaleza funciona sin empuje extra.",
  },
};

export function channelCardGuidance(key: string, locale: DisplayLocale): ChannelCardGuidance {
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
    const re = new RegExp(`^${escaped}\\s+(?:(?:is|es)\\s+)?`, "i");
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
  const whatPara = paras.find((p) => /^(?:What it is|Wat het is|Qué es)\n/i.test(p));
  const whatItIs = whatPara
    ? whatPara.replace(/^(?:What it is|Wat het is|Qué es)\n+/i, "").trim()
    : rawFirst;
  return { oneLiner, whatItIs };
}
