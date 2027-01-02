/** Everyday Soul highlight copy for Today. English, Dutch, and Spanish. */

export type HighlightLocale = "en" | "nl" | "es";

export type ChannelHighlightCopy = {
  theme: Record<HighlightLocale, string>;
  action: Record<HighlightLocale, string>;
};

export const HIGHLIGHT_UI = {
  en: {
    skyLabel: "WITH {name} · TODAY",
    skyLine: "Today lights a theme you share with {name}: {theme}.",
    tryThis: "Try this:",
    sharedToday: "Shared today",
    openSoul: "Open Soul",
    fallbackLabel: "BETWEEN YOU · {name}",
    fallbackLine: "Together you share {channel}: {theme} lands easier next to them.",
    fallbackAction: "say one true thing to {name} today, then stop.",
    quietLine: "With {name}, closeness works best when you choose it.",
    quietAction: "plan one short check in with {name}, not a long talk.",
    personFallback: "Person",
  },
  nl: {
    skyLabel: "MET {name} · VANDAAG",
    skyLine: "Vandaag licht een thema op dat jij met {name} deelt: {theme}.",
    tryThis: "Probeer dit:",
    sharedToday: "Vandaag gedeeld",
    openSoul: "Open Soul",
    fallbackLabel: "TUSSEN JULLIE · {name}",
    fallbackLine: "Jullie delen {channel}: {theme} gaat samen makkelijker.",
    fallbackAction: "zeg vandaag één eerlijk ding tegen {name}, en stop dan.",
    quietLine: "Met {name} werkt nabijheid het best als jij die kiest.",
    quietAction: "plan één kort contactmoment met {name}, geen lang gesprek.",
    personFallback: "Persoon",
  },
  es: {
    skyLabel: "CON {name} · HOY",
    skyLine: "Hoy se ilumina un tema que compartes con {name}: {theme}.",
    tryThis: "Prueba esto:",
    sharedToday: "Compartido hoy",
    openSoul: "Abrir Soul",
    fallbackLabel: "ENTRE TÚ Y {name}",
    fallbackLine: "Compartes {channel}: {theme} fluye con más facilidad a su lado.",
    fallbackAction: "dile hoy una verdad a {name} y después detente.",
    quietLine: "Con {name}, la cercanía funciona mejor cuando la eliges tú.",
    quietAction: "planea un contacto breve con {name}, no una charla larga.",
    personFallback: "Persona",
  },
} as const;

export const CHANNEL_HIGHLIGHT_COPY: Record<string, ChannelHighlightCopy> = {
  "1-8": {
    theme: {
      en: "offering what only you see",
      nl: "aanbieden wat alleen jij ziet",
      es: "ofrecer lo que solo tú ves",
    },
    action: {
      en: "tell {name} one idea that is yours, then stop.",
      nl: "vertel {name} één idee dat van jou is, en stop dan.",
      es: "cuéntale a {name} una idea tuya y luego detente.",
    },
  },
  "2-14": {
    theme: {
      en: "staying on a path that feels yours",
      nl: "op een pad blijven dat als het jouwe voelt",
      es: "seguir un camino que se siente tuyo",
    },
    action: {
      en: "tell {name} the one next step that feels yours, then leave it there.",
      nl: "vertel {name} welke volgende stap als de jouwe voelt, en laat het daarbij.",
      es: "dile a {name} cuál es el siguiente paso que sientes tuyo y déjalo ahí.",
    },
  },
  "3-60": {
    theme: {
      en: "letting an old pattern change when the time is right",
      nl: "een oud patroon laten veranderen als de tijd rijp is",
      es: "dejar que un viejo patrón cambie cuando llegue el momento",
    },
    action: {
      en: "name one old habit to {name}, then wait before you change it.",
      nl: "vertel {name} over één oude gewoonte, en wacht nog even voordat je die verandert.",
      es: "nómbrale a {name} un hábito antiguo y espera antes de cambiarlo.",
    },
  },
  "4-63": {
    theme: {
      en: "checking a pattern until the answer can be trusted",
      nl: "een patroon toetsen tot het antwoord te vertrouwen is",
      es: "revisar un patrón hasta poder confiar en la respuesta",
    },
    action: {
      en: "ask {name} one clear question, then wait for the answer.",
      nl: "stel {name} één heldere vraag, en wacht dan op het antwoord.",
      es: "hazle una pregunta clara a {name} y espera la respuesta.",
    },
  },
  "5-15": {
    theme: {
      en: "moving at your own pace",
      nl: "bewegen in je eigen tempo",
      es: "avanzar a tu propio ritmo",
    },
    action: {
      en: "tell {name} the pace that works for you today, then keep that pace.",
      nl: "vertel {name} welk tempo vandaag voor jou werkt, en houd dat tempo aan.",
      es: "dile a {name} qué ritmo te funciona hoy y mantén ese ritmo.",
    },
  },
  "6-59": {
    theme: {
      en: "letting someone closer when it feels right",
      nl: "iemand dichterbij laten als het goed voelt",
      es: "dejar acercarse a alguien cuando se siente bien",
    },
    action: {
      en: "ask {name} if a short check in is welcome, then respect the answer.",
      nl: "vraag {name} of een korte check-in welkom is, en respecteer dan het antwoord.",
      es: "pregúntale a {name} si le viene bien un contacto breve y respeta su respuesta.",
    },
  },
  "7-31": {
    theme: {
      en: "leading when others choose you",
      nl: "leiding geven als anderen jou kiezen",
      es: "guiar cuando las demás personas te eligen",
    },
    action: {
      en: "offer {name} one suggestion, then wait to see if they want it.",
      nl: "doe {name} één voorstel, en wacht af of dat welkom is.",
      es: "ofrécele a {name} una sugerencia y espera a ver si le interesa.",
    },
  },
  "9-52": {
    theme: {
      en: "staying with one thing until it is done",
      nl: "bij één ding blijven tot het af is",
      es: "mantener el foco en una sola cosa hasta terminarla",
    },
    action: {
      en: "tell {name} the one task you will finish, then do only that.",
      nl: "vertel {name} welke ene taak je afmaakt, en doe daarna alleen die.",
      es: "dile a {name} la única tarea que vas a terminar y haz solo esa.",
    },
  },
  "10-20": {
    theme: {
      en: "being yourself out loud",
      nl: "openlijk jezelf zijn",
      es: "mostrarte tal cual eres en voz alta",
    },
    action: {
      en: "text {name} one thing you meant to say, then put the phone down.",
      nl: "stuur {name} één ding dat je wilde zeggen, en leg dan je telefoon weg.",
      es: "escríbele a {name} algo que querías decir y luego deja el teléfono a un lado.",
    },
  },
  "10-34": {
    theme: {
      en: "following your own way of doing things",
      nl: "je eigen manier van doen volgen",
      es: "seguir tu propia manera de hacer las cosas",
    },
    action: {
      en: "tell {name} how you want to do one thing, then follow that way.",
      nl: "vertel {name} hoe jij één ding wilt aanpakken, en volg daarna die manier.",
      es: "cuéntale a {name} cómo quieres hacer una cosa y sigue ese camino.",
    },
  },
  "10-57": {
    theme: {
      en: "trusting a quiet body sense of what keeps you yourself",
      nl: "op een stil lichaamsgevoel vertrouwen over wat jou jezelf laat blijven",
      es: "confiar en esa señal serena del cuerpo que te mantiene fiel a ti",
    },
    action: {
      en: "tell {name} one quiet yes or no from your body, then stop explaining.",
      nl: "deel één stil ja of nee uit je lichaam met {name}, en stop dan met uitleggen.",
      es: "comparte con {name} un sí o un no sereno de tu cuerpo y deja de dar explicaciones.",
    },
  },
  "11-56": {
    theme: {
      en: "turning ideas into stories",
      nl: "ideeën omzetten in verhalen",
      es: "convertir ideas en historias",
    },
    action: {
      en: "tell {name} one short story from today, then stop.",
      nl: "vertel {name} één kort verhaal van vandaag, en stop dan.",
      es: "cuéntale a {name} una historia breve de hoy y déjalo ahí.",
    },
  },
  "12-22": {
    theme: {
      en: "sharing a mood when the feeling is ready",
      nl: "een stemming delen als het gevoel er klaar voor is",
      es: "compartir un estado de ánimo cuando el momento es adecuado",
    },
    action: {
      en: "if the feeling is ready, tell {name} one mood, then leave it there.",
      nl: "deel hoe je je voelt met {name} zodra het moment klopt, en laat het daarbij.",
      es: "si sientes que es el momento, dile a {name} cómo está tu ánimo y déjalo ahí.",
    },
  },
  "13-33": {
    theme: {
      en: "stepping away and bringing the story back",
      nl: "even weggaan en het verhaal mee terugbrengen",
      es: "tomar distancia un momento y regresar con la historia",
    },
    action: {
      en: "tell {name} you need a short pause, then come back with one line.",
      nl: "zeg tegen {name} dat je een korte pauze nodig hebt, en kom terug met één zin.",
      es: "dile a {name} que necesitas una pausa breve y vuelve con una sola frase.",
    },
  },
  "16-48": {
    theme: {
      en: "letting skill and depth meet",
      nl: "vaardigheid en diepte laten samenkomen",
      es: "dejar que la habilidad y la profundidad se encuentren",
    },
    action: {
      en: "show {name} one thing you can do well, then stop.",
      nl: "laat {name} één ding zien dat je goed kunt, en stop dan.",
      es: "muéstrale a {name} una cosa que haces bien y déjalo ahí.",
    },
  },
  "17-62": {
    theme: {
      en: "naming a pattern in useful detail",
      nl: "een patroon in bruikbare details benoemen",
      es: "nombrar un patrón con detalles útiles",
    },
    action: {
      en: "tell {name} one clear detail you noticed, then stop.",
      nl: "vertel {name} één duidelijk detail dat je opviel, en stop dan.",
      es: "dile a {name} un detalle claro que notaste y luego detente.",
    },
  },
  "18-58": {
    theme: {
      en: "making one thing better",
      nl: "één ding beter maken",
      es: "mejorar una sola cosa",
    },
    action: {
      en: "offer {name} one small improvement, then leave the rest.",
      nl: "stel {name} één kleine verbetering voor, en laat de rest liggen.",
      es: "ofrécele a {name} una pequeña mejora y deja el resto como está.",
    },
  },
  "19-49": {
    theme: {
      en: "noticing needs and whether a deal is fair",
      nl: "behoeften opmerken en voelen of een afspraak eerlijk is",
      es: "notar las necesidades y si un acuerdo se siente justo",
    },
    action: {
      en: "ask {name} if one plan still feels fair, then listen.",
      nl: "vraag {name} of een gezamenlijk plan nog eerlijk voelt, en luister dan.",
      es: "pregúntale a {name} si un plan todavía se siente justo y luego escucha.",
    },
  },
  "20-34": {
    theme: {
      en: "speaking and acting while the energy is here",
      nl: "spreken en handelen zolang de energie er is",
      es: "hablar y actuar mientras la energía está presente",
    },
    action: {
      en: "do one small thing with {name} while you have the energy, then stop.",
      nl: "doe één klein ding met {name} zolang je de energie hebt, en stop dan.",
      es: "haz algo pequeño con {name} mientras tengas energía y luego detente.",
    },
  },
  "20-57": {
    theme: {
      en: "saying a quiet knowing in the moment",
      nl: "op het moment zelf een stil weten uitspreken",
      es: "expresar una certeza serena en el momento",
    },
    action: {
      en: "tell {name} one quiet knowing, then stop.",
      nl: "deel één stil intuïtief weten met {name}, en stop dan.",
      es: "comparte con {name} una certeza intuitiva breve y luego detente.",
    },
  },
  "21-45": {
    theme: {
      en: "saying how shared resources should move",
      nl: "bepalen hoe gedeelde middelen worden ingezet",
      es: "definir cómo se mueven los recursos compartidos",
    },
    action: {
      en: "ask {name} how one shared cost should be handled, then stop.",
      nl: "vraag {name} hoe jullie één gedeelde uitgave regelen, en stop dan.",
      es: "pregúntale a {name} cómo manejar un gasto compartido y déjalo ahí.",
    },
  },
  "23-43": {
    theme: {
      en: "waiting for the right moment to share an insight",
      nl: "wachten op het juiste moment om een inzicht te delen",
      es: "esperar el momento adecuado para compartir una idea clara",
    },
    action: {
      en: "if the moment is right, tell {name} one insight, then stop.",
      nl: "deel één inzicht met {name} als het moment klopt, en stop dan.",
      es: "si es el momento adecuado, dile a {name} una idea clara y luego detente.",
    },
  },
  "24-61": {
    theme: {
      en: "listening for what cannot be forced",
      nl: "luisteren naar wat zich niet laat dwingen",
      es: "escuchar lo que no se puede forzar",
    },
    action: {
      en: "sit with {name} for one quiet minute, then let the question rest.",
      nl: "blijf één stille minuut bij {name} zitten, en laat de vraag daarna rusten.",
      es: "comparte un minuto en silencio con {name} y deja descansar la pregunta.",
    },
  },
  "25-51": {
    theme: {
      en: "starting something you have not tried",
      nl: "iets beginnen dat je nog niet hebt geprobeerd",
      es: "empezar algo que aún no has probado",
    },
    action: {
      en: "tell {name} one small first step you will try, then take only that step.",
      nl: "vertel {name} welke kleine eerste stap je wilt proberen, en zet daarna alleen die stap.",
      es: "cuéntale a {name} un primer paso pequeño que quieres probar y da solo ese paso.",
    },
  },
  "26-44": {
    theme: {
      en: "knowing what to offer and when to let go",
      nl: "weten wat je kunt aanbieden en wanneer je loslaat",
      es: "saber qué ofrecer y cuándo soltar",
    },
    action: {
      en: "offer {name} one useful thing, then let it go if they decline.",
      nl: "bied {name} iets nuttigs aan, en laat het los als het antwoord nee is.",
      es: "ofrécele a {name} algo útil y suéltalo si prefiere decir que no.",
    },
  },
  "27-50": {
    theme: {
      en: "caring for what matters now",
      nl: "zorgen voor wat nu telt",
      es: "cuidar lo que importa ahora",
    },
    action: {
      en: "do one small caring thing for {name}, then stop.",
      nl: "doe iets kleins en zorgzaams voor {name}, en stop dan.",
      es: "haz un gesto pequeño de cuidado por {name} y luego detente.",
    },
  },
  "28-38": {
    theme: {
      en: "choosing which fight is worth it",
      nl: "kiezen welke strijd het waard is",
      es: "elegir qué batalla vale la pena",
    },
    action: {
      en: "tell {name} which one issue is worth your time, then leave the rest.",
      nl: "vertel {name} welk ene punt je tijd waard is, en laat de rest liggen.",
      es: "dile a {name} cuál es el único tema que merece tu tiempo y deja el resto.",
    },
  },
  "29-46": {
    theme: {
      en: "saying yes and learning by living it",
      nl: "ja zeggen en leren door te ervaren",
      es: "decir que sí y aprender viviéndolo",
    },
    action: {
      en: "say yes to one small plan with {name}, then see how it feels.",
      nl: "zeg ja tegen één klein plan met {name}, en kijk dan hoe het voelt.",
      es: "di que sí a un plan pequeño con {name} y observa cómo se siente.",
    },
  },
  "30-41": {
    theme: {
      en: "letting a feeling move without treating it as a verdict",
      nl: "een gevoel laten voorbijtrekken zonder het als oordeel te zien",
      es: "dejar que un sentimiento pase sin tomarlo como un veredicto",
    },
    action: {
      en: "tell {name} one feeling, then let it pass without deciding.",
      nl: "deel één gevoel met {name}, en laat het daarna gaan zonder te beslissen.",
      es: "comparte un sentimiento con {name} y déjalo pasar sin decidir nada.",
    },
  },
  "32-54": {
    theme: {
      en: "rising without leaving your timing",
      nl: "vooruitkomen zonder je eigen timing los te laten",
      es: "crecer sin salirte de tu propio ritmo",
    },
    action: {
      en: "tell {name} one next step that fits your timing, then wait.",
      nl: "vertel {name} welke volgende stap bij jouw timing past, en wacht dan.",
      es: "dile a {name} un siguiente paso que respete tu ritmo y luego espera.",
    },
  },
  "34-57": {
    theme: {
      en: "knowing when to act and when to hold",
      nl: "weten wanneer je handelt en wanneer je wacht",
      es: "saber cuándo actuar y cuándo esperar",
    },
    action: {
      en: "tell {name} whether you will act or wait on one thing, then keep that choice.",
      nl: "vertel {name} of je bij één ding nu in actie komt of nog wacht, en houd die keuze aan.",
      es: "dile a {name} si vas a actuar o esperar en un tema y mantén esa decisión.",
    },
  },
  "35-36": {
    theme: {
      en: "treating an experience as one chapter",
      nl: "een ervaring als één hoofdstuk zien",
      es: "ver una experiencia como un solo capítulo",
    },
    action: {
      en: "tell {name} one thing you learned from today, then close the chapter.",
      nl: "vertel {name} één ding dat je vandaag leerde, en sluit daarna dat hoofdstuk.",
      es: "cuéntale a {name} una cosa que aprendiste hoy y cierra ese capítulo.",
    },
  },
  "37-40": {
    theme: {
      en: "making loyalty and deals plain",
      nl: "loyaliteit en afspraken duidelijk maken",
      es: "dejar claras la lealtad y los acuerdos",
    },
    action: {
      en: "tell {name} one clear agreement, then stop.",
      nl: "spreek één duidelijke afspraak met {name} af, en stop dan.",
      es: "plantéale a {name} un acuerdo claro y luego detente.",
    },
  },
  "39-55": {
    theme: {
      en: "letting a mood move",
      nl: "een stemming laten voorbijtrekken",
      es: "dejar que el estado de ánimo siga su curso",
    },
    action: {
      en: "tell {name} the mood you are in, then give it room to pass.",
      nl: "vertel {name} in welke stemming je bent, en geef die daarna ruimte om weg te zakken.",
      es: "dile a {name} cómo está tu ánimo y dale espacio para que pase.",
    },
  },
  "42-53": {
    theme: {
      en: "knowing when to start, stay, or finish",
      nl: "weten wanneer je begint, doorgaat of afrondt",
      es: "saber cuándo empezar, seguir o cerrar",
    },
    action: {
      en: "tell {name} whether one plan is starting, staying, or finishing, then stop.",
      nl: "vertel {name} of een plan nu begint, doorloopt of wordt afgerond, en stop dan.",
      es: "dile a {name} si un plan apenas empieza, sigue en curso o termina, y déjalo ahí.",
    },
  },
  "47-64": {
    theme: {
      en: "giving meaning time to arrive",
      nl: "betekenis de tijd geven om te ontstaan",
      es: "darle tiempo al sentido para que llegue",
    },
    action: {
      en: "tell {name} one confusing bit, then leave it until it makes sense.",
      nl: "deel één verwarrend punt met {name}, en laat het rusten tot het op zijn plek valt.",
      es: "comparte con {name} un punto confuso y déjalo reposar hasta que tenga sentido.",
    },
  },
};

export function interpolateHighlight(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] != null ? vars[name] : `{${name}}`,
  );
}
