/**
 * Pure bilingual copy and helper derivations for the public /try Chart Mirror (V3).
 * Zero React imports so Node 22 assertion scripts can unit-test every helper directly.
 *
 * Copy rules enforced by assert-try-chart-first.mjs:
 * - Positive-only beginner framing (no Not-Self warning terms or harsh weather phrasing).
 * - Zero "free", "gratis", or "kosteloos" claims.
 * - Canonical Human Design Nederlands (Solar Plexus, informal je/jouw, no em/en dashes).
 */

export type TryLocale = "en" | "nl" | "es";

export type TryTypeKey =
  | "projector"
  | "generator"
  | "manifesting_generator"
  | "manifestor"
  | "reflector";

export type TryAuthorityKind =
  | "emotional"
  | "sacral"
  | "splenic"
  | "ego"
  | "self_projected"
  | "mental"
  | "lunar";

export type TrySoulPartnerKey = "generator" | "manifestor" | "friend";

export type TryStrengthItem = {
  title: string;
  body: string;
};

export type TryTypeLocaleCopy = {
  archetype: string;
  summary: string;
  signature: string;
  signatureSub: string;
  strategySub: string;
  shine: readonly [TryStrengthItem, TryStrengthItem, TryStrengthItem];
  moveHeadline: string;
  moveBody: string;
  whyBlur: string;
  protoPills: readonly [string, string, string];
};

export type TryAuthorityLocaleCopy = {
  shortLabel: string;
  sub: string;
  explain: string;
};

export type TrySoulPartnerLocaleCopy = {
  chip: string;
  badge: string;
  headline: string;
  insight: string;
  orbsLabel: string;
};

export const HD_CHANNEL_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 8], [2, 14], [3, 60], [4, 63], [5, 15], [6, 59], [7, 31], [9, 52],
  [10, 20], [10, 34], [10, 57], [11, 56], [12, 22], [13, 33], [16, 48], [17, 62],
  [18, 58], [19, 49], [20, 34], [20, 57], [21, 45], [23, 43], [24, 61], [25, 51],
  [26, 44], [27, 50], [28, 38], [29, 46], [30, 41], [32, 54], [34, 57], [35, 36],
  [37, 40], [39, 55], [42, 53], [47, 64],
];

const PROFILE_LINES: Record<TryLocale, Record<number, string>> = {
  en: {
    1: "Investigator",
    2: "Hermit",
    3: "Martyr",
    4: "Opportunist",
    5: "Heretic",
    6: "Role Model",
  },
  nl: {
    1: "Onderzoeker",
    2: "Kluizenaar",
    3: "Martelaar",
    4: "Opportunist",
    5: "Ketter",
    6: "Rolmodel",
  },
  es: {
    1: "Investigador",
    2: "Ermitaño",
    3: "Mártir",
    4: "Oportunista",
    5: "Hereje",
    6: "Modelo de Rol",
  },
};

function normChannelKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function normalizeTryType(raw: string): TryTypeKey {
  const lower = String(raw || "").trim().toLowerCase();
  if (lower.includes("manifesting") && lower.includes("generator")) {
    return "manifesting_generator";
  }
  if (lower.includes("manifestante")) return "manifesting_generator";
  if (lower.includes("generator") || lower.includes("generador")) return "generator";
  if (lower.includes("manifestor") || lower.includes("manifestador")) return "manifestor";
  if (lower.includes("reflector")) return "reflector";
  return "projector";
}

export function normalizeTryAuthorityKind(raw: string): TryAuthorityKind {
  const lower = String(raw || "").trim().toLowerCase();
  if (lower.startsWith("emotional") || lower.includes("solar plexus") || lower.includes("plexo solar")) return "emotional";
  if (lower.startsWith("sacral")) return "sacral";
  if (lower.startsWith("splenic") || lower.includes("spleen") || lower.includes("esplén") || lower.includes("bazo")) return "splenic";
  if (lower.startsWith("ego") || lower.includes("heart") || lower.includes("coraz")) return "ego";
  if (lower.startsWith("self-projected") || lower.startsWith("self projected") || lower.includes("autoproyect")) {
    return "self_projected";
  }
  if (
    lower.startsWith("mental") ||
    lower.includes("environment") ||
    lower.includes("outer") ||
    lower.includes("entorno")
  ) {
    return "mental";
  }
  if (lower.startsWith("none") || lower.includes("lunar") || lower.includes("maancyclus")) {
    return "lunar";
  }
  return "emotional";
}

export function profileLineNames(profile: string, locale: TryLocale): string {
  const match = String(profile || "").trim().match(/^([1-6])\s*\/\s*([1-6])$/);
  if (!match) return "";
  const first = PROFILE_LINES[locale][Number(match[1])];
  const second = PROFILE_LINES[locale][Number(match[2])];
  if (!first || !second) return "";
  return `${first} · ${second}`;
}

export function computeLiveSkyPreview(
  chart: Record<string, unknown> | null | undefined,
  transit: Record<string, unknown> | null | undefined,
  channels: ReadonlyArray<readonly [number, number]> = HD_CHANNEL_PAIRS,
): { moonGate: number | null; moonLine: number | null; bridgeCount: number } {
  const tObj = transit || {};
  const cObj = chart || {};

  let moonGate: number | null = null;
  let moonLine: number | null = null;
  const activations = Array.isArray(tObj.activations) ? tObj.activations : [];
  for (const row of activations) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    if (String(rec.planet || "") !== "Moon") continue;
    const g = Number(rec.gate);
    const l = Number(rec.line);
    if (Number.isFinite(g) && g > 0) moonGate = g;
    if (Number.isFinite(l) && l > 0) moonLine = l;
    break;
  }

  const natalGates = new Set<number>(
    (Array.isArray(cObj.activated_gates) ? cObj.activated_gates : [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0),
  );
  const transitGates = new Set<number>(
    (Array.isArray(tObj.activated_gates) ? tObj.activated_gates : [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0),
  );
  const natalChannels = new Set<string>();
  const rawChannels = Array.isArray(cObj.channels) ? cObj.channels : [];
  for (const ch of rawChannels) {
    if (!ch || typeof ch !== "object") continue;
    const gates = (ch as { gates?: unknown }).gates;
    if (!Array.isArray(gates) || gates.length < 2) continue;
    const a = Number(gates[0]);
    const b = Number(gates[1]);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      natalChannels.add(normChannelKey(a, b));
    }
  }

  const combined = new Set<number>();
  natalGates.forEach((g) => combined.add(g));
  transitGates.forEach((g) => combined.add(g));
  let bridgeCount = 0;
  for (const [a, b] of channels) {
    if (natalChannels.has(normChannelKey(a, b))) continue;
    if (!combined.has(a) || !combined.has(b)) continue;
    if (transitGates.has(a) || transitGates.has(b)) bridgeCount += 1;
  }

  return { moonGate, moonLine, bridgeCount };
}

export function crossPreviewHint(
  chart: Record<string, unknown> | null | undefined,
  locale: TryLocale,
): string {
  const cross = chart?.incarnation_cross;
  if (cross && typeof cross === "object") {
    const rec = cross as Record<string, unknown>;
    const angle = String(rec.angle || "").trim().toLowerCase();
    const rawName = String(rec.name || "").trim();
    if (angle.includes("right") || rawName.toLowerCase().startsWith("right angle")) {
      return locale === "es" ? "Cruz de Ángulo Derecho de …" : "Right Angle Cross of …";
    }
    if (angle.includes("left") || rawName.toLowerCase().startsWith("left angle")) {
      return locale === "es" ? "Cruz de Ángulo Izquierdo de …" : "Left Angle Cross of …";
    }
    if (angle.includes("juxtaposition") || rawName.toLowerCase().startsWith("juxtaposition")) {
      return locale === "es" ? "Cruz de Yuxtaposición de …" : "Juxtaposition Cross of …";
    }
  }
  if (locale === "nl") return "Incarnation Cross van …";
  if (locale === "es") return "Cruz de Encarnación de …";
  return "Incarnation Cross of …";
}

export const TRY_TYPE_COPY: Record<TryTypeKey, Record<TryLocale, TryTypeLocaleCopy>> = {
  projector: {
    en: {
      archetype: "The Focused Guide",
      summary:
        "You notice patterns others glide past and bring clarity with surprising ease. Life flows brightest when you share your insight with people who warmly invite it.",
      signature: "Success",
      signatureSub: "Ease and genuine recognition",
      strategySub: "Let the right doors open toward you",
      shine: [
        {
          title: "Sharp pattern vision",
          body: "You naturally sense how people and ideas fit together, bringing fresh perspective to any room.",
        },
        {
          title: "Quality over volume",
          body: "Short, focused stretches let your best thinking shine while leaving plenty of calm energy.",
        },
        {
          title: "Built for deep bonds",
          body: "When you feel genuinely seen, your guidance lands lightly and creates lasting trust.",
        },
      ],
      moveHeadline: "Let the bigger picture assemble at its own calm pace.",
      moveBody:
        "Today's sky brings reflective curiosity. Unhurried space helps the right invitation stand out clearly.",
      whyBlur:
        "Today's sky highlights fresh insight across your chart, inviting a calm pause so your best idea lands smoothly.",
      protoPills: ["Morning quiet 15m", "Midday daylight walk", "Gentle evening wind-down"],
    },
    nl: {
      archetype: "De gerichte gids",
      summary:
        "Je ziet patronen waar anderen aan voorbijgaan en brengt verrassend snel helderheid. Het leven stroomt het mooist zodra je je inzichten deelt met mensen die je echt uitnodigen.",
      signature: "Succes",
      signatureSub: "Gemak en oprechte erkenning",
      strategySub: "Laat de juiste deuren vanzelf voor je opengaan",
      shine: [
        {
          title: "Scherpe blik op patronen",
          body: "Je voelt vanzelf aan hoe mensen en ideeën samenkomen en brengt rust en overzicht.",
        },
        {
          title: "Kwaliteit boven kwantiteit",
          body: "Korte, gerichte blokken laten je beste werk naar boven komen, terwijl je genoeg rustige energie overhoudt.",
        },
        {
          title: "Gemaakt voor diepe banden",
          body: "Als je je echt gezien voelt, komt jouw begeleiding moeiteloos binnen en groeit er blijvend vertrouwen.",
        },
      ],
      moveHeadline: "Laat het grotere plaatje in alle rust samenkomen.",
      moveBody:
        "De hemel van vandaag nodigt uit tot reflectie. Rustige ruimte laat de juiste uitnodiging helder oplichten.",
      whyBlur:
        "De hemel licht vandaag nieuwe inzichten op in je chart, zodat een rustige pauze je beste idee helder laat opkomen.",
      protoPills: ["15 min. ochtendstilte", "Middagwandeling buiten", "Rustig avondritueel"],
    },
    es: {
      archetype: "Guía de enfoque",
      summary:
        "Percibes patrones que otras personas pasan por alto y aportas claridad con naturalidad. Tu energía fluye mejor cuando compartes esa mirada con quienes te invitan de verdad.",
      signature: "Éxito",
      signatureSub: "Fluidez y reconocimiento genuino",
      strategySub: "Deja que las puertas correctas se abran hacia ti",
      shine: [
        {
          title: "Visión clara de patrones",
          body: "Intuyes con facilidad cómo encajan personas e ideas, y aportas calma y perspectiva.",
        },
        {
          title: "Calidad sobre cantidad",
          body: "Bloques breves y enfocados sacan lo mejor de tu mente mientras conservas energía serena.",
        },
        {
          title: "Vínculos profundos",
          body: "Cuando valoran de verdad tu mirada, tu guía llega con ligereza y construye confianza duradera.",
        },
      ],
      moveHeadline: "Deja que la imagen completa se arme a su propio ritmo.",
      moveBody:
        "El cielo de hoy despierta curiosidad serena. Dar espacio sin prisa deja ver con claridad la invitación adecuada.",
      whyBlur:
        "El cielo activa nuevas conexiones en tu carta e invita a una pausa breve para que tu mejor idea tome forma con suavidad.",
      protoPills: ["15 min de calma matinal", "Paseo con luz natural", "Cierre tranquilo de tarde"],
    },
  },
  generator: {
    en: {
      archetype: "The Steady Builder",
      summary:
        "Your body holds a renewable spark made to respond to real life. When you choose what genuinely lights you up, focus feels effortless and sleep comes sweet.",
      signature: "Satisfaction",
      signatureSub: "Fulfilled at the end of the day",
      strategySub: "Respond to what genuinely excites you",
      shine: [
        {
          title: "Renewable creative engine",
          body: "When a project genuinely appeals to you, your energy grows steadily as you build.",
        },
        {
          title: "Natural warmth for others",
          body: "Your steady presence draws supportive people and fresh opportunities your way.",
        },
        {
          title: "Gift for mastery",
          body: "Following your real gut yes turns ordinary steps into craft you feel proud of.",
        },
      ],
      moveHeadline: "Follow the one spark your gut smiles at today.",
      moveBody:
        "Today's sky opens fresh curiosity. Pick one tangible task that delights you and enjoy steady flow.",
      whyBlur:
        "Today's sky adds warm perspective across your centers as you choose your next joyful step.",
      protoPills: ["Morning movement", "Single joyful focus", "Early wind-down"],
    },
    nl: {
      archetype: "De duurzame bouwer",
      summary:
        "Je lichaam draagt een duurzame vonk om te reageren op het leven. Zodra je kiest voor wat echt energie geeft, komt flow vanzelf en slaap je heerlijk.",
      signature: "Voldoening",
      signatureSub: "Fijn voldaan aan het eind van de dag",
      strategySub: "Reageer op wat je echt blij maakt",
      shine: [
        {
          title: "Duurzame creatieve motor",
          body: "Zodra een project je raakt, groeit je energie vanzelf terwijl je bouwt.",
        },
        {
          title: "Natuurlijke warmte voor anderen",
          body: "Je stabiele aanwezigheid trekt fijne mensen en nieuwe kansen aan.",
        },
        {
          title: "Talent voor meesterschap",
          body: "Luisteren naar je echte ja maakt van kleine stappen werk waar je trots op bent.",
        },
      ],
      moveHeadline: "Volg vandaag het ene idee waar je vanbinnen direct op aangaat.",
      moveBody:
        "De hemel wekt vandaag nieuwe nieuwsgierigheid. Kies één concreet ding waar je blij van wordt en geniet van je flow.",
      whyBlur:
        "De hemel geeft vandaag een frisse, warme blik bij het kiezen van je volgende stap.",
      protoPills: ["Ochtendbeweging", "Eén fijn focusblok", "Vroeg tot rust komen"],
    },
    es: {
      archetype: "Energía constante",
      summary:
        "Tu cuerpo alberga una chispa renovable hecha para responder a la vida real. Cuando eliges aquello que de verdad te entusiasma, el enfoque fluye y el descanso llega solo.",
      signature: "Satisfacción",
      signatureSub: "Plenitud al cerrar el día",
      strategySub: "Responde a lo que realmente te entusiasma",
      shine: [
        {
          title: "Motor creativo renovable",
          body: "Cuando un proyecto despierta tu interés real, tu energía crece mientras lo construyes.",
        },
        {
          title: "Calidez natural",
          body: "Tu presencia estable atrae personas afines y oportunidades que encajan contigo.",
        },
        {
          title: "Don para el oficio",
          body: "Seguir tu sí auténtico transforma pasos sencillos en un trabajo que te llena de orgullo.",
        },
      ],
      moveHeadline: "Sigue hoy la idea concreta que despierta tu entusiasmo.",
      moveBody:
        "El cielo de hoy abre curiosidad fresca. Elige una tarea real que disfrutes y aprovecha un ritmo constante.",
      whyBlur:
        "El cielo suma una mirada cálida sobre tus centros mientras eliges tu próximo paso con gusto.",
      protoPills: ["Movimiento por la mañana", "Un bloque de enfoque", "Descanso temprano"],
    },
  },
  manifesting_generator: {
    en: {
      archetype: "The Multi-Passionate Creator",
      summary:
        "You blend steady creative fuel with quick, inventive momentum. Responding first and sharing brief updates lets your many interests click together gracefully.",
      signature: "Satisfaction",
      signatureSub: "Joyful progress across what you love",
      strategySub: "Respond first, then share a brief update",
      shine: [
        {
          title: "Quick bridge from spark to action",
          body: "Once your gut says yes, you naturally find fresh shortcuts and bring ideas alive quickly.",
        },
        {
          title: "Thrives with variety",
          body: "Holding more than one interest feeds your energy and keeps your creativity bright.",
        },
        {
          title: "Magnetic momentum",
          body: "A short heads-up before switching lanes helps everyone keep pace warmly beside you.",
        },
      ],
      moveHeadline: "Pick your clearest yes, share one quick note, and roll.",
      moveBody:
        "Today's sky sparks lively ideas. Let your body pick one joyful thread to move forward smoothly.",
      whyBlur:
        "Today's sky lights up fresh connections in your chart, making your next creative pivot crisp and effortless.",
      protoPills: ["Brisk morning start", "Two-lane focus window", "Unplugged evening pause"],
    },
    nl: {
      archetype: "De veelzijdige maker",
      summary:
        "Je combineert duurzame bouwkracht met vlotte, creatieve vaart. Eerst reageren en kort informeren laat al je interesses soepel samenkomen.",
      signature: "Voldoening",
      signatureSub: "Fijne vooruitgang in wat je raakt",
      strategySub: "Reageer eerst en deel een korte update",
      shine: [
        {
          title: "Van vonk naar actie",
          body: "Zodra je onderbuik ja zegt, zie je snel slimme routes en breng je ideeën tot leven.",
        },
        {
          title: "Bloeit bij afwisseling",
          body: "Meerdere interesses tegelijk houden je nieuwsgierig en je energie helder.",
        },
        {
          title: "Aanstekelijk tempo",
          body: "Een korte update voordat je schakelt maakt het voor anderen makkelijk om soepel met je mee te bewegen.",
        },
      ],
      moveHeadline: "Kies je helderste ja, stuur één korte update en ga.",
      moveBody:
        "De hemel brengt vandaag volop frisse ideeën. Kies één fijn spoor waar je lichaam direct op aangaat.",
      whyBlur:
        "De hemel licht vandaag nieuwe verbindingen op in je chart voor een soepele volgende stap.",
      protoPills: ["Frisse ochtendstart", "Afwisselend focusblok", "Schermvrije avondpauze"],
    },
    es: {
      archetype: "Energía versátil",
      summary:
        "Combinas combustible creativo constante con un impulso ágil e inventivo. Responder primero y avisar en pocas palabras permite que tus múltiples intereses encajen con soltura.",
      signature: "Satisfacción",
      signatureSub: "Avance vivo en lo que te apasiona",
      strategySub: "Responde primero y comparte un aviso breve",
      shine: [
        {
          title: "Puente rápido de la idea a la acción",
          body: "Cuando tu cuerpo dice que sí, encuentras atajos ingeniosos y das vida a las ideas con agilidad.",
        },
        {
          title: "Brillas con la variedad",
          body: "Mantener varios intereses despiertos alimenta tu energía y aviva tu creatividad.",
        },
        {
          title: "Impulso contagioso",
          body: "Un aviso breve antes de cambiar de rumbo facilita que quienes te acompañan sigan tu ritmo.",
        },
      ],
      moveHeadline: "Elige tu sí más claro, manda un aviso breve y ponte en marcha.",
      moveBody:
        "El cielo de hoy activa ideas llenas de vida. Deja que tu cuerpo elija un hilo que te motive avanzar.",
      whyBlur:
        "El cielo ilumina nuevas conexiones en tu carta para que tu próximo giro creativo fluya con naturalidad.",
      protoPills: ["Inicio ágil de mañana", "Bloque con variedad", "Pausa nocturna sin pantallas"],
    },
  },
  manifestor: {
    en: {
      archetype: "The Spark Starter",
      summary:
        "You are built to spark new momentum in crisp creative waves. Sharing a quick heads-up before you move keeps collaboration warm and your peace strong.",
      signature: "Peace",
      signatureSub: "Space to move smoothly",
      strategySub: "Share a brief heads-up as you move",
      shine: [
        {
          title: "Natural catalyst energy",
          body: "When inspiration sparks, you open fresh paths and set new ideas gracefully into motion.",
        },
        {
          title: "Crisp creative waves",
          body: "Focused bursts followed by real rest keep your originality bright and steady.",
        },
        {
          title: "Clear, direct voice",
          body: "A brief friendly update invites trust and leaves plenty of room to create your way.",
        },
      ],
      moveHeadline: "Trust your first quiet nudge and share a quick note.",
      moveBody:
        "Today's sky sparks fresh reflection. Move at your own creative rhythm and loop in anyone involved with a friendly update.",
      whyBlur:
        "Today's sky opens a gentle window of perspective in your chart, bringing clarity to the idea ready to start next.",
      protoPills: ["Creative morning burst", "Quick friendly update", "Restful evening reset"],
    },
    nl: {
      archetype: "De initiator",
      summary:
        "Je bent gebouwd om nieuwe beweging in gang te zetten in krachtige creatieve golven. Een korte update houdt samenwerking warm en bewaart je eigen rust.",
      signature: "Vrede",
      signatureSub: "Ruimte om soepel te bewegen",
      strategySub: "Geef een korte update bij je stappen",
      shine: [
        {
          title: "Natuurlijke startkracht",
          body: "Zodra inspiratie vonkt, open je nieuwe wegen en breng je ideeën in beweging.",
        },
        {
          title: "Heldere creatieve golven",
          body: "Gerichte pieken gevolgd door echte rust houden je originaliteit fris en krachtig.",
        },
        {
          title: "Duidelijke, directe stem",
          body: "Een korte vriendelijke update wekt vertrouwen en houdt ruimte om op jouw manier te maken.",
        },
      ],
      moveHeadline: "Vertrouw op je eerste stille impuls en geef een korte update.",
      moveBody:
        "De hemel brengt vandaag frisse reflectie. Beweeg in je eigen creatieve ritme en neem betrokkenen kort mee.",
      whyBlur:
        "De hemel opent vandaag een helder venster in je chart voor het idee dat klaarstaat om te beginnen.",
      protoPills: ["Creatief ochtendblok", "Korte vriendelijke update", "Rustige avondreset"],
    },
    es: {
      archetype: "Iniciativa propia",
      summary:
        "Tu diseño enciende nuevos caminos en olas creativas claras. Un aviso breve antes de moverte mantiene la armonía a tu alrededor y protege tu paz.",
      signature: "Paz",
      signatureSub: "Espacio para avanzar con soltura",
      strategySub: "Comparte un aviso breve al empezar",
      shine: [
        {
          title: "Impulso iniciador natural",
          body: "Cuando llega la inspiración, abres rutas nuevas y pones las ideas en movimiento.",
        },
        {
          title: "Olas creativas definidas",
          body: "Ráfagas intensas seguidas de descanso real mantienen fresca y firme tu originalidad.",
        },
        {
          title: "Voz clara y directa",
          body: "Un aviso amable genera confianza y te deja espacio para crear a tu manera.",
        },
      ],
      moveHeadline: "Confía en tu primer impulso sereno y comparte un aviso breve.",
      moveBody:
        "El cielo de hoy invita a una reflexión fresca. Avanza a tu propio ritmo creativo y mantén al tanto a quienes participan.",
      whyBlur:
        "El cielo abre una ventana de perspectiva en tu carta para aclarar la idea que ya está lista para despegar.",
      protoPills: ["Ráfaga creativa matinal", "Aviso amable y breve", "Descanso reparador"],
    },
  },
  reflector: {
    en: {
      archetype: "The Living Mirror",
      summary:
        "All nine centers are open, giving you an extraordinary sensitivity to places, seasons, and people. Great rooms and gentle timing bring out your brightest clarity.",
      signature: "Surprise",
      signatureSub: "Delight as life keeps unfolding",
      strategySub: "Let a full month reveal the full picture",
      shine: [
        {
          title: "Rare mirror wisdom",
          body: "You gently sense the genuine pulse of a room, helping everyone see what feels harmonious.",
        },
        {
          title: "Ever-fresh perspective",
          body: "Because every center stays open, each day offers a new way to sample life with wonder.",
        },
        {
          title: "Flourishes in good spaces",
          body: "Favorite cafés, bright walks, and unhurried friends bring out your clearest insight.",
        },
      ],
      moveHeadline: "Notice what lights up when you step into a favorite room.",
      moveBody:
        "Today's sky brings reflective inspiration. Stay curious, chat with a trusted friend, and let clarity unfold gently.",
      whyBlur:
        "Today's sky colors your open centers with fresh perspective, offering a gentle snapshot of the rhythm around you.",
      protoPills: ["Morning outdoor light", "Warm sounding-board chat", "Calm favorite corner"],
    },
    nl: {
      archetype: "De levende spiegel",
      summary:
        "Alle negen centra zijn open, wat je een bijzonder fijne antenne geeft voor plekken, seizoenen en mensen. Fijne plekken en een rustig tempo brengen jouw helderheid tot bloei.",
      signature: "Verrassing",
      signatureSub: "Verwondering als het leven zich ontvouwt",
      strategySub: "Laat een volle maand het beeld compleet maken",
      shine: [
        {
          title: "Bijzondere spiegelwijsheid",
          body: "Je voelt feilloos de echte sfeer van een plek aan en helpt anderen zien wat klopt.",
        },
        {
          title: "Altijd frisse blik",
          body: "Doordat elk centrum open blijft, geeft iedere dag een nieuwe manier om het leven te ervaren.",
        },
        {
          title: "Bloeit in mooie ruimtes",
          body: "Fijne plekken, daglicht en vertrouwde vrienden brengen jouw scherpste inzicht naar boven.",
        },
      ],
      moveHeadline: "Merk op wat er oplicht zodra je een fijne ruimte binnenstapt.",
      moveBody:
        "De hemel geeft vandaag mooie inspiratie. Blijf nieuwsgierig, klets met een goede vriend en laat helderheid rustig ontstaan.",
      whyBlur:
        "De hemel kleurt je open centra vandaag met een frisse kijk op het ritme om je heen.",
      protoPills: ["Ochtendlicht buiten", "Warm klankbordgesprek", "Rustige favoriete plek"],
    },
    es: {
      archetype: "Espejo del entorno",
      summary:
        "Los nueve centros están abiertos, lo que te da una sensibilidad especial para los lugares, los ciclos y las personas. Los espacios luminosos y el tiempo sin prisa sacan tu mayor claridad.",
      signature: "Sorpresa",
      signatureSub: "Asombro a medida que la vida se despliega",
      strategySub: "Deja que un mes entero muestre la imagen completa",
      shine: [
        {
          title: "Sabiduría de espejo",
          body: "Sientes con sutileza el pulso real de cada espacio y ayudas a ver qué está en armonía.",
        },
        {
          title: "Mirada siempre fresca",
          body: "Con todos los centros abiertos, cada día trae una nueva forma de experimentar la vida.",
        },
        {
          title: "Floreces en buenos espacios",
          body: "Los rincones agradables, la luz natural y la calma de amistades cercanas potencian tu claridad.",
        },
      ],
      moveHeadline: "Observa qué se ilumina al entrar en un lugar que te hace bien.",
      moveBody:
        "El cielo de hoy aporta inspiración serena. Mantén la curiosidad, conversa con alguien de confianza y deja que la claridad madure.",
      whyBlur:
        "El cielo aporta hoy un matiz nuevo a tus centros abiertos y refleja el ritmo que te rodea.",
      protoPills: ["Luz natural al despertar", "Charla tranquila de contraste", "Tu rincón favorito"],
    },
  },
};

export const TRY_AUTHORITY_COPY: Record<
  TryAuthorityKind,
  Record<TryLocale, TryAuthorityLocaleCopy>
> = {
  emotional: {
    en: {
      shortLabel: "Emotional Wave",
      sub: "Clarity blossoms over time",
      explain:
        "Your clearest yes arrives gently after riding both high and low moods. Giving big choices a night or two lets calm certainty shine through.",
    },
    nl: {
      shortLabel: "Emotionele golf",
      sub: "Helderheid groeit met de tijd",
      explain:
        "Jouw helderste ja komt rustig nadat piek en dal zijn gepasseerd. Grote keuzes een dagje laten rusten brengt stille zekerheid naar boven.",
    },
    es: {
      shortLabel: "Ola emocional",
      sub: "La claridad madura con el tiempo",
      explain:
        "Tu sí más claro llega con calma después de recorrer los altos y bajos del ánimo. Dejar reposar las decisiones grandes revela una certeza tranquila.",
    },
  },
  sacral: {
    en: {
      shortLabel: "Sacral Gut",
      sub: "Your body knows right away",
      explain:
        "Your clearest answers spark as a warm lean forward in your body right in the moment. Following that joyful yes builds lasting momentum.",
    },
    nl: {
      shortLabel: "Sacraal buikgevoel",
      sub: "Je lichaam weet het direct",
      explain:
        "Je helderste antwoorden voel je direct als een warm enthousiasme dat je vooruit trekt. Dat oprechte ja geeft blijvende vaart.",
    },
    es: {
      shortLabel: "Respuesta sacral",
      sub: "Tu cuerpo lo sabe al instante",
      explain:
        "Tus respuestas más claras aparecen en el momento como un impulso físico hacia adelante. Seguir ese sí genuino sostiene tu impulso.",
    },
  },
  splenic: {
    en: {
      shortLabel: "Splenic Intuition",
      sub: "Quiet confidence in the moment",
      explain:
        "Your intuition speaks gently and clearly in real time. Trusting that quiet first nudge keeps your path crisp and effortless.",
    },
    nl: {
      shortLabel: "Milt-intuïtie",
      sub: "Stille zekerheid in het nu",
      explain:
        "Je intuïtie spreekt zacht en helder in het nu. Vertrouwen op dat eerste stille seintje houdt je pad licht en soepel.",
    },
    es: {
      shortLabel: "Intuición esplénica",
      sub: "Certeza serena en el presente",
      explain:
        "Tu intuición habla en voz baja y con claridad en tiempo real. Confiar en esa primera señal ligera hace tu camino más fluido.",
    },
  },
  ego: {
    en: {
      shortLabel: "Heart Commitment",
      sub: "Follow what genuinely motivates you",
      explain:
        "Your best choices carry a wholehearted I want this. Backing the promises that truly excite your heart creates steady pride and ease.",
    },
    nl: {
      shortLabel: "Hart-autoriteit",
      sub: "Kies wat jij echt wilt dragen",
      explain:
        "Je beste keuzes voelen als een oprecht 'dit wil ik'. Beloftes waar je hart echt voor gaat, geven rust en kracht.",
    },
    es: {
      shortLabel: "Autoridad del Corazón",
      sub: "Sigue lo que de verdad te motiva",
      explain:
        "Tus mejores decisiones nacen de un sincero 'quiero hacer esto'. Respaldar compromisos que entusiasman a tu corazón trae calma y fuerza.",
    },
  },
  self_projected: {
    en: {
      shortLabel: "Self-Projected Voice",
      sub: "Truth shines when you speak aloud",
      explain:
        "Talking ideas out with a warm listener helps you hear your own direction clearly. Notice which sentences make you feel light and true.",
    },
    nl: {
      shortLabel: "Zelf-geprojecteerd",
      sub: "Waarheid klinkt als je hardop praat",
      explain:
        "Ideeën hardop delen met een fijn luisterend oor laat jouw eigen richting helder klinken. Merk op welke zinnen licht en echt aanvoelen.",
    },
    es: {
      shortLabel: "Voz autoproyectada",
      sub: "Tu verdad se aclara al hablar",
      explain:
        "Conversar tus ideas con alguien que sabe escuchar te permite oír tu propia dirección. Observa qué palabras suenan ligeras y verdaderas.",
    },
  },
  mental: {
    en: {
      shortLabel: "Outer Sounding Board",
      sub: "Places and conversations bring clarity",
      explain:
        "Your perspective brightens in calm, inspiring rooms. Bouncing options off trusted friends lets the right answer surface naturally.",
    },
    nl: {
      shortLabel: "Omgeving & klankbord",
      sub: "Plekken en gesprekken brengen overzicht",
      explain:
        "Je blik wordt helder in rustige, fijne ruimtes. Opties hardop spiegelen bij vertrouwde mensen laat het juiste antwoord vanzelf verschijnen.",
    },
    es: {
      shortLabel: "Entorno y contraste",
      sub: "Lugares y charlas traen claridad",
      explain:
        "Tu perspectiva se ilumina en espacios tranquilos e inspiradores. Contrastar opciones con personas de confianza ayuda a que aparezca la respuesta adecuada.",
    },
  },
  lunar: {
    en: {
      shortLabel: "Lunar Cycle",
      sub: "Clarity unfolds with the Moon",
      explain:
        "Big choices brighten gracefully as the Moon travels through all 64 gates. Talking things out in inspiring spaces lets the right answer arrive naturally.",
    },
    nl: {
      shortLabel: "Maancyclus",
      sub: "Helderheid groeit met de Maan",
      explain:
        "Grote keuzes klaren mooi op terwijl de Maan door alle 64 poorten beweegt. Praten in fijne ruimtes laat het juiste antwoord vanzelf verschijnen.",
    },
    es: {
      shortLabel: "Ciclo lunar",
      sub: "La claridad madura con la Luna",
      explain:
        "Las decisiones importantes se aclaran mientras la Luna recorre las 64 puertas. Conversar en buenos lugares permite que la respuesta llegue sin forzarla.",
    },
  },
};

export const TRY_SOUL_PARTNERS: Record<
  TrySoulPartnerKey,
  {
    bridges: number;
    en: TrySoulPartnerLocaleCopy;
    nl: TrySoulPartnerLocaleCopy;
    es: TrySoulPartnerLocaleCopy;
  }
> = {
  generator: {
    bridges: 3,
    en: {
      chip: "Generator Partner",
      badge: "Warm Spark · 3 Bridges",
      headline: "You bring clear focus, they bring steady warmth.",
      insight:
        "Your rhythms complement each other naturally. Unhurried evenings together give both of you room to shine.",
      orbsLabel: "Steady × Emotional",
    },
    nl: {
      chip: "Generator-partner",
      badge: "Warme vonk · 3 bruggen",
      headline: "Jij brengt richting, de ander brengt rustige warmte.",
      insight:
        "Jullie ritmes vullen elkaar mooi aan. Ontspannen avonden samen geven jullie allebei ruimte om te stralen.",
      orbsLabel: "Stabiel × Emotioneel",
    },
    es: {
      chip: "Pareja Generador",
      badge: "Chispa cálida · 3 puentes",
      headline: "Tú aportas enfoque claro; la otra persona, calidez constante.",
      insight:
        "Sus ritmos se complementan con naturalidad. Las tardes sin prisa dan espacio para que ambos brillen.",
      orbsLabel: "Constante × Emocional",
    },
  },
  manifestor: {
    bridges: 2,
    en: {
      chip: "Manifestor Partner",
      badge: "Room to Explore · 2 Bridges",
      headline: "Two independent paces that honor personal space.",
      insight:
        "Short check-ins before big ideas keep trust warm and effortless. Solo recharge time makes coming back together rich.",
      orbsLabel: "Independent × Focus",
    },
    nl: {
      chip: "Manifestor-partner",
      badge: "Ruimte om te verkennen · 2 bruggen",
      headline: "Twee eigen tempo's die ruimte vanzelf waarderen.",
      insight:
        "Korte updates bij grote ideeën houden het vertrouwen soepel. Tijd voor jezelf maakt samenkomen extra fijn.",
      orbsLabel: "Zelfstandig × Focus",
    },
    es: {
      chip: "Pareja Manifestador",
      badge: "Espacio para explorar · 2 puentes",
      headline: "Dos ritmos independientes que valoran el espacio propio.",
      insight:
        "Avisos breves ante ideas grandes mantienen la confianza fluida. El descanso individual enriquece el reencuentro.",
      orbsLabel: "Independiente × Enfoque",
    },
  },
  friend: {
    bridges: 1,
    en: {
      chip: "Projector Friend",
      badge: "Deep Mirror · 1 Bridge",
      headline: "Unhurried conversations where you feel genuinely seen.",
      insight:
        "Two calm hours together often spark more clarity than a packed weekend.",
      orbsLabel: "Shared Clarity",
    },
    nl: {
      chip: "Projector-vriend",
      badge: "Diepe spiegel · 1 brug",
      headline: "Rustige gesprekken waarin je je echt gezien voelt.",
      insight:
        "Twee rustige uren samen geven vaak meer helderheid dan een vol weekend.",
      orbsLabel: "Gedeelde helderheid",
    },
    es: {
      chip: "Amistad Proyector",
      badge: "Espejo profundo · 1 puente",
      headline: "Conversaciones sin prisa donde sientes que te ven de verdad.",
      insight:
        "Dos horas tranquilas en buena compañía suelen traer más claridad que un fin de semana lleno de planes.",
      orbsLabel: "Claridad compartida",
    },
  },
};
