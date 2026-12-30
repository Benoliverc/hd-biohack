/** Everyday Soul highlight copy for Today. English and Dutch only. */

export type HighlightLocale = "en" | "nl";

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
} as const;

export const CHANNEL_HIGHLIGHT_COPY: Record<string, ChannelHighlightCopy> = {
  "1-8": {
    theme: {
      en: "offering what only you see",
      nl: "aanbieden wat alleen jij ziet",
    },
    action: {
      en: "tell {name} one idea that is yours, then stop.",
      nl: "vertel {name} één idee dat van jou is, en stop dan.",
    },
  },
  "2-14": {
    theme: {
      en: "staying on a path that feels yours",
      nl: "op een pad blijven dat als het jouwe voelt",
    },
    action: {
      en: "tell {name} the one next step that feels yours, then leave it there.",
      nl: "vertel {name} welke volgende stap als de jouwe voelt, en laat het daarbij.",
    },
  },
  "3-60": {
    theme: {
      en: "letting an old pattern change when the time is right",
      nl: "een oud patroon laten veranderen als de tijd rijp is",
    },
    action: {
      en: "name one old habit to {name}, then wait before you change it.",
      nl: "vertel {name} over één oude gewoonte, en wacht nog even voordat je die verandert.",
    },
  },
  "4-63": {
    theme: {
      en: "checking a pattern until the answer can be trusted",
      nl: "een patroon toetsen tot het antwoord te vertrouwen is",
    },
    action: {
      en: "ask {name} one clear question, then wait for the answer.",
      nl: "stel {name} één heldere vraag, en wacht dan op het antwoord.",
    },
  },
  "5-15": {
    theme: {
      en: "moving at your own pace",
      nl: "bewegen in je eigen tempo",
    },
    action: {
      en: "tell {name} the pace that works for you today, then keep that pace.",
      nl: "vertel {name} welk tempo vandaag voor jou werkt, en houd dat tempo aan.",
    },
  },
  "6-59": {
    theme: {
      en: "letting someone closer when it feels right",
      nl: "iemand dichterbij laten als het goed voelt",
    },
    action: {
      en: "ask {name} if a short check in is welcome, then respect the answer.",
      nl: "vraag {name} of een korte check-in welkom is, en respecteer dan het antwoord.",
    },
  },
  "7-31": {
    theme: {
      en: "leading when others choose you",
      nl: "leiding geven als anderen jou kiezen",
    },
    action: {
      en: "offer {name} one suggestion, then wait to see if they want it.",
      nl: "doe {name} één voorstel, en wacht af of dat welkom is.",
    },
  },
  "9-52": {
    theme: {
      en: "staying with one thing until it is done",
      nl: "bij één ding blijven tot het af is",
    },
    action: {
      en: "tell {name} the one task you will finish, then do only that.",
      nl: "vertel {name} welke ene taak je afmaakt, en doe daarna alleen die.",
    },
  },
  "10-20": {
    theme: {
      en: "being yourself out loud",
      nl: "openlijk jezelf zijn",
    },
    action: {
      en: "text {name} one thing you meant to say, then put the phone down.",
      nl: "stuur {name} één ding dat je wilde zeggen, en leg dan je telefoon weg.",
    },
  },
  "10-34": {
    theme: {
      en: "following your own way of doing things",
      nl: "je eigen manier van doen volgen",
    },
    action: {
      en: "tell {name} how you want to do one thing, then follow that way.",
      nl: "vertel {name} hoe jij één ding wilt aanpakken, en volg daarna die manier.",
    },
  },
  "10-57": {
    theme: {
      en: "trusting a quiet body sense of what keeps you yourself",
      nl: "op een stil lichaamsgevoel vertrouwen over wat jou jezelf laat blijven",
    },
    action: {
      en: "tell {name} one quiet yes or no from your body, then stop explaining.",
      nl: "deel één stil ja of nee uit je lichaam met {name}, en stop dan met uitleggen.",
    },
  },
  "11-56": {
    theme: {
      en: "turning ideas into stories",
      nl: "ideeën omzetten in verhalen",
    },
    action: {
      en: "tell {name} one short story from today, then stop.",
      nl: "vertel {name} één kort verhaal van vandaag, en stop dan.",
    },
  },
  "12-22": {
    theme: {
      en: "sharing a mood when the feeling is ready",
      nl: "een stemming delen als het gevoel er klaar voor is",
    },
    action: {
      en: "if the feeling is ready, tell {name} one mood, then leave it there.",
      nl: "deel hoe je je voelt met {name} zodra het moment klopt, en laat het daarbij.",
    },
  },
  "13-33": {
    theme: {
      en: "stepping away and bringing the story back",
      nl: "even weggaan en het verhaal mee terugbrengen",
    },
    action: {
      en: "tell {name} you need a short pause, then come back with one line.",
      nl: "zeg tegen {name} dat je een korte pauze nodig hebt, en kom terug met één zin.",
    },
  },
  "16-48": {
    theme: {
      en: "letting skill and depth meet",
      nl: "vaardigheid en diepte laten samenkomen",
    },
    action: {
      en: "show {name} one thing you can do well, then stop.",
      nl: "laat {name} één ding zien dat je goed kunt, en stop dan.",
    },
  },
  "17-62": {
    theme: {
      en: "naming a pattern in useful detail",
      nl: "een patroon in bruikbare details benoemen",
    },
    action: {
      en: "tell {name} one clear detail you noticed, then stop.",
      nl: "vertel {name} één duidelijk detail dat je opviel, en stop dan.",
    },
  },
  "18-58": {
    theme: {
      en: "making one thing better",
      nl: "één ding beter maken",
    },
    action: {
      en: "offer {name} one small improvement, then leave the rest.",
      nl: "stel {name} één kleine verbetering voor, en laat de rest liggen.",
    },
  },
  "19-49": {
    theme: {
      en: "noticing needs and whether a deal is fair",
      nl: "behoeften opmerken en voelen of een afspraak eerlijk is",
    },
    action: {
      en: "ask {name} if one plan still feels fair, then listen.",
      nl: "vraag {name} of een gezamenlijk plan nog eerlijk voelt, en luister dan.",
    },
  },
  "20-34": {
    theme: {
      en: "speaking and acting while the energy is here",
      nl: "spreken en handelen zolang de energie er is",
    },
    action: {
      en: "do one small thing with {name} while you have the energy, then stop.",
      nl: "doe één klein ding met {name} zolang je de energie hebt, en stop dan.",
    },
  },
  "20-57": {
    theme: {
      en: "saying a quiet knowing in the moment",
      nl: "op het moment zelf een stil weten uitspreken",
    },
    action: {
      en: "tell {name} one quiet knowing, then stop.",
      nl: "deel één stil intuïtief weten met {name}, en stop dan.",
    },
  },
  "21-45": {
    theme: {
      en: "saying how shared resources should move",
      nl: "bepalen hoe gedeelde middelen worden ingezet",
    },
    action: {
      en: "ask {name} how one shared cost should be handled, then stop.",
      nl: "vraag {name} hoe jullie één gedeelde uitgave regelen, en stop dan.",
    },
  },
  "23-43": {
    theme: {
      en: "waiting for the right moment to share an insight",
      nl: "wachten op het juiste moment om een inzicht te delen",
    },
    action: {
      en: "if the moment is right, tell {name} one insight, then stop.",
      nl: "deel één inzicht met {name} als het moment klopt, en stop dan.",
    },
  },
  "24-61": {
    theme: {
      en: "listening for what cannot be forced",
      nl: "luisteren naar wat zich niet laat dwingen",
    },
    action: {
      en: "sit with {name} for one quiet minute, then let the question rest.",
      nl: "blijf één stille minuut bij {name} zitten, en laat de vraag daarna rusten.",
    },
  },
  "25-51": {
    theme: {
      en: "starting something you have not tried",
      nl: "iets beginnen dat je nog niet hebt geprobeerd",
    },
    action: {
      en: "tell {name} one small first step you will try, then take only that step.",
      nl: "vertel {name} welke kleine eerste stap je wilt proberen, en zet daarna alleen die stap.",
    },
  },
  "26-44": {
    theme: {
      en: "knowing what to offer and when to let go",
      nl: "weten wat je kunt aanbieden en wanneer je loslaat",
    },
    action: {
      en: "offer {name} one useful thing, then let it go if they decline.",
      nl: "bied {name} iets nuttigs aan, en laat het los als het antwoord nee is.",
    },
  },
  "27-50": {
    theme: {
      en: "caring for what matters now",
      nl: "zorgen voor wat nu telt",
    },
    action: {
      en: "do one small caring thing for {name}, then stop.",
      nl: "doe iets kleins en zorgzaams voor {name}, en stop dan.",
    },
  },
  "28-38": {
    theme: {
      en: "choosing which fight is worth it",
      nl: "kiezen welke strijd het waard is",
    },
    action: {
      en: "tell {name} which one issue is worth your time, then leave the rest.",
      nl: "vertel {name} welk ene punt je tijd waard is, en laat de rest liggen.",
    },
  },
  "29-46": {
    theme: {
      en: "saying yes and learning by living it",
      nl: "ja zeggen en leren door te ervaren",
    },
    action: {
      en: "say yes to one small plan with {name}, then see how it feels.",
      nl: "zeg ja tegen één klein plan met {name}, en kijk dan hoe het voelt.",
    },
  },
  "30-41": {
    theme: {
      en: "letting a feeling move without treating it as a verdict",
      nl: "een gevoel laten voorbijtrekken zonder het als oordeel te zien",
    },
    action: {
      en: "tell {name} one feeling, then let it pass without deciding.",
      nl: "deel één gevoel met {name}, en laat het daarna gaan zonder te beslissen.",
    },
  },
  "32-54": {
    theme: {
      en: "rising without leaving your timing",
      nl: "vooruitkomen zonder je eigen timing los te laten",
    },
    action: {
      en: "tell {name} one next step that fits your timing, then wait.",
      nl: "vertel {name} welke volgende stap bij jouw timing past, en wacht dan.",
    },
  },
  "34-57": {
    theme: {
      en: "knowing when to act and when to hold",
      nl: "weten wanneer je handelt en wanneer je wacht",
    },
    action: {
      en: "tell {name} whether you will act or wait on one thing, then keep that choice.",
      nl: "vertel {name} of je bij één ding nu in actie komt of nog wacht, en houd die keuze aan.",
    },
  },
  "35-36": {
    theme: {
      en: "treating an experience as one chapter",
      nl: "een ervaring als één hoofdstuk zien",
    },
    action: {
      en: "tell {name} one thing you learned from today, then close the chapter.",
      nl: "vertel {name} één ding dat je vandaag leerde, en sluit daarna dat hoofdstuk.",
    },
  },
  "37-40": {
    theme: {
      en: "making loyalty and deals plain",
      nl: "loyaliteit en afspraken duidelijk maken",
    },
    action: {
      en: "tell {name} one clear agreement, then stop.",
      nl: "spreek één duidelijke afspraak met {name} af, en stop dan.",
    },
  },
  "39-55": {
    theme: {
      en: "letting a mood move",
      nl: "een stemming laten voorbijtrekken",
    },
    action: {
      en: "tell {name} the mood you are in, then give it room to pass.",
      nl: "vertel {name} in welke stemming je bent, en geef die daarna ruimte om weg te zakken.",
    },
  },
  "42-53": {
    theme: {
      en: "knowing when to start, stay, or finish",
      nl: "weten wanneer je begint, doorgaat of afrondt",
    },
    action: {
      en: "tell {name} whether one plan is starting, staying, or finishing, then stop.",
      nl: "vertel {name} of een plan nu begint, doorloopt of wordt afgerond, en stop dan.",
    },
  },
  "47-64": {
    theme: {
      en: "giving meaning time to arrive",
      nl: "betekenis de tijd geven om te ontstaan",
    },
    action: {
      en: "tell {name} one confusing bit, then leave it until it makes sense.",
      nl: "deel één verwarrend punt met {name}, en laat het rusten tot het op zijn plek valt.",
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
