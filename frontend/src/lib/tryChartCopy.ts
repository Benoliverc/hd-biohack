/**
 * Pure bilingual copy and helper derivations for the public /try Chart Mirror (V3).
 * Zero React imports so Node 22 assertion scripts can unit-test every helper directly.
 *
 * Copy rules enforced by assert-try-chart-first.mjs:
 * - Positive-only beginner framing (no Not-Self warning terms or harsh weather phrasing).
 * - Zero "free", "gratis", or "kosteloos" claims.
 * - Canonical Human Design Nederlands (Solar Plexus, informal je/jouw, no em/en dashes).
 */

export type TryLocale = "en" | "nl";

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
};

function normChannelKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function normalizeTryType(raw: string): TryTypeKey {
  const lower = String(raw || "").trim().toLowerCase();
  if (lower.includes("manifesting") && lower.includes("generator")) {
    return "manifesting_generator";
  }
  if (lower.includes("generator")) return "generator";
  if (lower.includes("manifestor")) return "manifestor";
  if (lower.includes("reflector")) return "reflector";
  return "projector";
}

export function normalizeTryAuthorityKind(raw: string): TryAuthorityKind {
  const lower = String(raw || "").trim().toLowerCase();
  if (lower.startsWith("emotional") || lower.includes("solar plexus")) return "emotional";
  if (lower.startsWith("sacral")) return "sacral";
  if (lower.startsWith("splenic") || lower.includes("spleen")) return "splenic";
  if (lower.startsWith("ego") || lower.includes("heart")) return "ego";
  if (lower.startsWith("self-projected") || lower.startsWith("self projected")) {
    return "self_projected";
  }
  if (
    lower.startsWith("mental") ||
    lower.includes("environment") ||
    lower.includes("outer")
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
      return "Right Angle Cross of …";
    }
    if (angle.includes("left") || rawName.toLowerCase().startsWith("left angle")) {
      return "Left Angle Cross of …";
    }
    if (angle.includes("juxtaposition") || rawName.toLowerCase().startsWith("juxtaposition")) {
      return "Juxtaposition Cross of …";
    }
  }
  return locale === "nl" ? "Incarnation Cross van …" : "Incarnation Cross of …";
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
  },
};

export const TRY_SOUL_PARTNERS: Record<
  TrySoulPartnerKey,
  { bridges: number; en: TrySoulPartnerLocaleCopy; nl: TrySoulPartnerLocaleCopy }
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
  },
};
