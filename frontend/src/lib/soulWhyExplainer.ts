/**
 * Pure TypeScript view-model builder for the Soul "Why it feels this way" drawer.
 * V2 "Human & Simple" edition shaped by beginner usability reviews:
 * - One-sentence mental model before any chart terms
 * - Human-first center names with HD names in parentheses
 * - Warm, everyday language (no electrical jargon, no pill spam)
 * - Clean Dutch localization (no untranslated English inside NL copy)
 * Zero React dependency, zero em/en dashes, informal Dutch (je/jij/jullie).
 */
import type { SoulBadge, SoulSyncResult } from "@/lib/api";
import { safeSoulCenterCounts } from "@/lib/soulCenterCounts";
import {
  soulChannelElementId,
  type SoulChannelRole,
} from "@/lib/soulMechanicsUpgrade";
import { partnerFirstNameFromLabel } from "@/lib/soulPairNames";

export type WhyJumpTarget =
  | {
      kind: "channels";
      role?: SoulChannelRole | null;
      channelId?: string | null;
      elementId?: string;
    }
  | { kind: "center"; center?: string | null }
  | { kind: "playbook"; cardId?: string | null }
  | { kind: "love"; elementId?: string }
  | { kind: "spectrums" };

export type MiniCenterState = "switched_on" | "steady" | "open";

export type MiniCenterNode = {
  key: string;
  label: string;
  shortLabel: string;
  state: MiniCenterState;
  stateLabel: string;
  detailLine: string;
};

export type WhySummaryRow = {
  id: string;
  title: string;
  body: string;
  tone: "warm" | "sage" | "open";
  target: WhyJumpTarget;
};

export type WhySignalCard = {
  id: string;
  title: string;
  whatItFeelsLike: string;
  footnote: string;
  takeaway: string;
  ctaLabel: string;
  warm: boolean;
  target: WhyJumpTarget;
};

export type WhyBridgePill = {
  id: string;
  label: string;
  meta: string;
  warm: boolean;
  target: WhyJumpTarget;
};

export type WhyLabels = {
  tapCenterHint: string;
  legendSteady: string;
  legendSwitchedOn: string;
  legendOpen: string;
  seeInCenters: string;
  bridgeTitle: string;
};

export type SoulWhyViewModel = {
  summaryPill: string;
  mentalModel: string;
  friendName: string;
  selfDefinedCount: number;
  friendDefinedCount: number;
  compositeDefined: number | null;
  compositeOpen: number | null;
  centers: MiniCenterNode[];
  defaultCenterKey: string;
  summaryRows: WhySummaryRow[];
  mainPattern: {
    explanation: string;
    undertone?: string;
  } | null;
  signals: WhySignalCard[];
  bridgePills: WhyBridgePill[];
  labels: WhyLabels;
};

type LocalizedPair = { en: string; nl: string };

const CANONICAL_CENTER_ORDER = [
  "Head",
  "Ajna",
  "Throat",
  "G",
  "Heart",
  "Solar_Plexus",
  "Sacral",
  "Spleen",
  "Root",
] as const;

const CENTER_HUMAN_LABELS: Record<string, LocalizedPair> = {
  Head: { en: "Mind (Head)", nl: "Hoofd" },
  Ajna: { en: "Thinking (Ajna)", nl: "Denken (Ajna)" },
  Throat: { en: "Voice (Throat)", nl: "Stem (Keel)" },
  G: { en: "Direction (G Center)", nl: "Richting (G-centrum)" },
  Heart: { en: "Willpower (Heart)", nl: "Wilskracht (Hart)" },
  Solar_Plexus: { en: "Emotions (Solar Plexus)", nl: "Gevoel (Solar Plexus)" },
  Sacral: { en: "Energy (Sacral)", nl: "Energie (Sacraal)" },
  Spleen: { en: "Instinct (Spleen)", nl: "Intuïtie (Milt)" },
  Root: { en: "Drive (Root)", nl: "Drijfveer (Wortel)" },
};

const CENTER_SHORT_NAMES: Record<string, LocalizedPair> = {
  Head: { en: "Mind", nl: "Hoofd" },
  Ajna: { en: "Thinking", nl: "Denken" },
  Throat: { en: "Voice", nl: "Stem" },
  G: { en: "Direction", nl: "Richting" },
  Heart: { en: "Willpower", nl: "Wilskracht" },
  Solar_Plexus: { en: "Emotions", nl: "Gevoel" },
  Sacral: { en: "Energy", nl: "Energie" },
  Spleen: { en: "Instinct", nl: "Intuïtie" },
  Root: { en: "Drive", nl: "Drijfveer" },
};

const SIGNATURE_COPY: Record<
  string,
  { main: LocalizedPair; undertone: LocalizedPair }
> = {
  magnetic_alchemy: {
    main: {
      en: "You and {name} bring pieces the other does not carry alone, so the chemistry wakes up quickly.",
      nl: "Jij en {name} brengen stukken mee die de ander alleen niet heeft, waardoor de aantrekking snel wakker wordt.",
    },
    undertone: {
      en: "Also underneath: closeness builds fast here, so say when you need space before big promises.",
      nl: "Ook op de achtergrond: nabijheid groeit hier snel, dus zeg wanneer je ruimte wilt vóór grote beloftes.",
    },
  },
  integrated_flow: {
    main: {
      en: "Parts that feel disconnected when you are solo come together naturally with {name}, making momentum feel effortless.",
      nl: "Delen die alleen wat los van elkaar voelen, sluiten bij {name} vanzelf op elkaar aan, zodat vaart licht voelt.",
    },
    undertone: {
      en: "Also underneath: spending time together helps unfinished ideas turn into clear next steps.",
      nl: "Ook op de achtergrond: tijd samen helpt losse ideeën omzetten in heldere vervolgstappen.",
    },
  },
  harmonic_sanctuary: {
    main: {
      en: "You and {name} share familiar common ground, so being side by side feels natural without forcing it.",
      nl: "Jij en {name} delen veel vertrouwde basis, zodat samen zijn natuurlijk voelt zonder iets te forceren.",
    },
    undertone: {
      en: "Also underneath: you already get each other's timing before talking it through.",
      nl: "Ook op de achtergrond: jullie voelen elkaars timing vaak al aan voordat er iets gezegd is.",
    },
  },
  catalytic_growth: {
    main: {
      en: "A lot wakes up when you and {name} meet, including places where one sets the pace and the other adjusts.",
      nl: "Er wordt veel wakker zodra jij en {name} elkaar zien, ook op plekken waar de één het tempo zet en de ander meebeweegt.",
    },
    undertone: {
      en: "Also underneath: small differences in who leads can stretch you both into clearer boundaries.",
      nl: "Ook op de achtergrond: kleine verschillen in wie leidt brengen jullie samen naar heldere grenzen.",
    },
  },
  spacious_explorers: {
    main: {
      en: "You and {name} leave generous room between you, so connection stays fresh, curious, and chosen on purpose.",
      nl: "Jij en {name} laten veel lucht tussen elkaar, waardoor contact fris, nieuwsgierig en bewust gekozen blijft.",
    },
    undertone: {
      en: "Also underneath: shared freedom keeps things light, and simple rituals add steady closeness.",
      nl: "Ook op de achtergrond: gedeelde vrijheid houdt het licht en kleine rituelen brengen vaste nabijheid.",
    },
  },
};

const MAGNETIC_ALCHEMY_PERSON_COPY: { main: LocalizedPair; undertone: LocalizedPair } = {
  main: {
    en: "You and {name} bring pieces the other does not carry alone, so the energy between you wakes up fast.",
    nl: "Jij en {name} brengen stukken mee die de ander alleen niet heeft, waardoor de energie tussen jullie snel aangaat.",
  },
  undertone: {
    en: "Also underneath: intensity builds fast here, so pause and take solo space before big calls.",
    nl: "Ook op de achtergrond: de vaart loopt hier snel op, dus neem even ruimte voor jezelf vóór grote keuzes.",
  },
};

function isDutch(locale: string): boolean {
  return locale === "nl";
}

function pick(locale: string, pair: LocalizedPair): string {
  return isDutch(locale) ? pair.nl : pair.en;
}

function fillName(tpl: string, name: string): string {
  return tpl.replace(/\{name\}/g, name);
}

function normalizeGates(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const nums = raw
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n) && n > 0);
  return [...nums].sort((a, b) => a - b);
}

function normalizeCenterKey(raw: string): string {
  const clean = raw.trim();
  const hit = CANONICAL_CENTER_ORDER.find(
    (k) => k.toLowerCase() === clean.toLowerCase(),
  );
  return hit || clean;
}

function shortCenterName(key: string, locale: string): string {
  const pair = CENTER_SHORT_NAMES[key];
  if (pair) return pick(locale, pair);
  return key.replace(/_/g, " ");
}

function humanCenterLabel(key: string, locale: string): string {
  const pair = CENTER_HUMAN_LABELS[key];
  if (pair) return pick(locale, pair);
  return key.replace(/_/g, " ");
}

function joinList(items: string[], locale: string): string {
  if (items.length <= 1) return items[0] || "";
  if (items.length === 2) {
    return `${items[0]} ${isDutch(locale) ? "en" : "and"} ${items[1]}`;
  }
  const conj = isDutch(locale) ? "en" : "and";
  const sep = isDutch(locale) ? " " : ", ";
  return `${items.slice(0, -1).join(", ")}${sep}${conj} ${items[items.length - 1]}`;
}

function readRoleRows(
  channelRoles: Record<string, Array<Record<string, unknown>>> | undefined,
  role: SoulChannelRole,
): Array<{ gates: number[]; id: string; elementId: string }> {
  const rows = channelRoles?.[role];
  if (!Array.isArray(rows)) return [];
  return rows.map((row, index) => {
    const gates = normalizeGates(row.gates);
    const id = gates.join("-");
    return {
      gates,
      id,
      elementId: soulChannelElementId({ role, gates, index }),
    };
  });
}

function buildLabels(locale: string): WhyLabels {
  if (isDutch(locale)) {
    return {
      tapCenterHint: "Tik op een gebied om te zien wat hier gebeurt",
      legendSteady: "Stabiel",
      legendSwitchedOn: "Licht samen op",
      legendOpen: "Open ruimte",
      seeInCenters: "Bekijk bij Centra",
      bridgeTitle: "Kijk hoe dit uitpakt hieronder",
    };
  }
  return {
    tapCenterHint: "Tap an area to see what happens here",
    legendSteady: "Steady",
    legendSwitchedOn: "Lights up together",
    legendOpen: "Open to breathe",
    seeInCenters: "See in Centers",
    bridgeTitle: "See how this plays out below",
  };
}

function buildCenterCaption(
  locale: string,
  key: string,
  selfState: string,
  friendState: string,
  state: MiniCenterState,
  friendName: string,
): { stateLabel: string; detailLine: string } {
  const nl = isDutch(locale);
  const bothDefined = selfState === "defined" && friendState === "defined";
  const selfOnly = selfState === "defined" && friendState !== "defined";

  const captions: Record<
    string,
    {
      switchedOn: LocalizedPair;
      open: LocalizedPair;
      both: LocalizedPair;
      you: LocalizedPair;
      them: LocalizedPair;
    }
  > = {
    Head: {
      switchedOn: {
        en: "Open for both of you alone, yet ideas start humming when you meet.",
        nl: "Alleen bij allebei open, maar samen komen er snel nieuwe ideeën op gang.",
      },
      open: {
        en: "Open for both of you. A light place to let ideas pass without holding on.",
        nl: "Open bij jullie allebei. Een lichte plek om ideeën rustig te laten gaan.",
      },
      both: {
        en: "You both carry steady mental curiosity, so brainstorming stays lively.",
        nl: "Jullie hebben allebei veel nieuwsgierigheid, waardoor sparren levendig blijft.",
      },
      you: {
        en: "Your questions spark new thoughts when {name} is around.",
        nl: "Jouw vragen brengen nieuwe gedachten op gang als {name} dichtbij is.",
      },
      them: {
        en: "{name} brings steady questions that keep your thinking fresh.",
        nl: "{name} brengt fijne vragen mee die jouw denken fris houden.",
      },
    },
    Ajna: {
      switchedOn: {
        en: "Open for both of you alone, yet ideas click into clear shape together.",
        nl: "Alleen bij allebei open, maar samen vallen gedachten ineens op hun plek.",
      },
      open: {
        en: "Open for both of you. Nice flexibility in how you brainstorm together.",
        nl: "Open bij jullie allebei. Veel vrijheid in hoe jullie samen sparren.",
      },
      both: {
        en: "You both have firm ways of thinking, so staying curious keeps talks easy.",
        nl: "Jullie denken allebei op een eigen vaste manier; nieuwsgierig blijven helpt.",
      },
      you: {
        en: "You bring steady structure here, and {name} gets to borrow it.",
        nl: "Jij brengt hier vaste structuur, en {name} merkt dat direct.",
      },
      them: {
        en: "{name} brings steady structure that helps your ideas feel organized.",
        nl: "{name} brengt vaste structuur die jouw ideeën overzicht geeft.",
      },
    },
    Throat: {
      switchedOn: {
        en: "Open for both of you alone, yet conversations flow more easily together.",
        nl: "Alleen bij allebei open, maar samen komen woorden makkelijker naar buiten.",
      },
      open: {
        en: "Open for both of you. Plenty of space to speak when timing feels right.",
        nl: "Open bij jullie allebei. Ruimte om te spreken als het moment klopt.",
      },
      both: {
        en: "You both bring a clear voice here, making teamwork feel natural.",
        nl: "Jullie hebben allebei een vaste stem, wat samenwerken natuurlijk maakt.",
      },
      you: {
        en: "You bring a steady voice here, helping thoughts turn into words.",
        nl: "Jij brengt hier een vaste stem, zodat gedachten helder worden uitgesproken.",
      },
      them: {
        en: "{name} brings a steady voice here, and you feel it around them.",
        nl: "{name} brengt hier een vaste stem, wat jou helpt om scherp te zijn.",
      },
    },
    G: {
      switchedOn: {
        en: "Open for both of you alone, yet your sense of direction turns on together.",
        nl: "Alleen voor allebei open, maar samen licht jullie gevoel van richting op.",
      },
      open: {
        en: "Open for both of you. You can explore new places and chapters freely.",
        nl: "Open bij jullie allebei. Ruimte om nieuwe plekken en keuzes vrij te verkennen.",
      },
      both: {
        en: "You both know your own lane, so respecting both paths keeps trust steady.",
        nl: "Jullie hebben allebei een eigen koers; beide paden eren houdt rust.",
      },
      you: {
        en: "You bring a steady sense of direction that {name} naturally feels.",
        nl: "Jij brengt vaste richting mee waar {name} rustig op kan meevaren.",
      },
      them: {
        en: "{name} brings a steady sense of direction when you are side by side.",
        nl: "{name} brengt vaste richting mee zodra jullie samen zijn.",
      },
    },
    Heart: {
      switchedOn: {
        en: "Open for both of you alone, yet commitment feels stronger together.",
        nl: "Alleen is het bij jullie allebei open, maar samen voelt daadkracht ineens sterker.",
      },
      open: {
        en: "Open for both of you. Keep promises gentle so neither feels pressured.",
        nl: "Open bij jullie allebei. Houd beloftes licht zodat niemand druk voelt.",
      },
      both: {
        en: "You both bring strong drive around promises; agree clearly upfront.",
        nl: "Jullie hebben allebei veel wilskracht; maak afspraken vooraf helder.",
      },
      you: {
        en: "You carry steady follow-through here, which {name} naturally feels.",
        nl: "Jij brengt hier vaste daadkracht die {name} natuurlijk oppikt.",
      },
      them: {
        en: "{name} brings steady follow-through here, which helps plans move.",
        nl: "{name} brengt hier vaste daadkracht mee die plannen in beweging zet.",
      },
    },
    Solar_Plexus: {
      switchedOn: {
        en: "Open for both of you alone, yet feelings feel richer when you meet.",
        nl: "Alleen is het bij jullie allebei open, maar samen voelen emoties warmer en sterker.",
      },
      open: {
        en: "Open for both of you. Calm emotional space to reset without drama.",
        nl: "Open bij jullie allebei. Rustige plek om emotioneel op adem te komen.",
      },
      both: {
        en: "You both carry emotional waves here, so you already recognize this rhythm.",
        nl: "Jullie hebben allebei emotionele golven en herkennen dat ritme.",
      },
      you: {
        en: "Your moods set the emotional weather; flag when you just need time.",
        nl: "Jouw stemming kleurt de sfeer; zeg het gewoon als je even tijd nodig hebt.",
      },
      them: {
        en: "{name}'s emotional waves set the tone; give feelings time to settle.",
        nl: "De golven van {name} kleuren de sfeer; geef gevoelens rustig de tijd.",
      },
    },
    Sacral: {
      switchedOn: {
        en: "Open for both of you alone, yet extra physical energy wakes up together.",
        nl: "Alleen is het bij jullie allebei open, maar samen komt er extra energie vrij.",
      },
      open: {
        en: "Open for both of you. Short rests help you both keep energy steady.",
        nl: "Open bij jullie allebei. Korte pauzes houden jullie energie fijn in balans.",
      },
      both: {
        en: "You both bring steady daily stamina, so active days feel natural.",
        nl: "Jullie hebben allebei een vaste batterij, waardoor actieve dagen makkelijk voelen.",
      },
      you: {
        en: "Your steady daily energy sets a lively pace when {name} is nearby.",
        nl: "Jouw vaste batterij geeft een levendig tempo als {name} dichtbij is.",
      },
      them: {
        en: "{name} brings steady daily energy; remember to pause when you are full.",
        nl: "{name} brengt vaste energie mee; neem pauze zodra het voor jou genoeg is.",
      },
    },
    Spleen: {
      switchedOn: {
        en: "Open for both of you alone, yet gut instincts sharpen when you meet.",
        nl: "Alleen is het bij jullie allebei open, maar samen voel je dingen scherper aan.",
      },
      open: {
        en: "Open for both of you. Slow down before locking in sudden plans.",
        nl: "Open bij jullie allebei. Neem rustig de tijd voor snelle keuzes.",
      },
      both: {
        en: "You both rely on quick gut instincts; listen closely when timing shifts.",
        nl: "Jullie vertrouwen allebei op scherp aanvoelen; luister naar subtiele signalen.",
      },
      you: {
        en: "You bring quick gut instincts here that {name} can rely on.",
        nl: "Jij brengt hier scherp aanvoelen mee waarop {name} kan vertrouwen.",
      },
      them: {
        en: "{name} brings quick gut instincts here, helping you notice what feels right.",
        nl: "{name} brengt hier scherp aanvoelen mee voor wat echt klopt.",
      },
    },
    Root: {
      switchedOn: {
        en: "Open for both of you alone, yet urgency and drive pick up together.",
        nl: "Alleen is het bij jullie allebei open, maar samen neemt de vaart duidelijk toe.",
      },
      open: {
        en: "Open for both of you. A calm spot to move without rushing.",
        nl: "Open bij jullie allebei. Een rustige plek zonder onnodige haast.",
      },
      both: {
        en: "You both share steady momentum, so pacing feels surprisingly aligned.",
        nl: "Jullie delen een vaste vaart, waardoor het tempo vanzelf klopt.",
      },
      you: {
        en: "You bring steady momentum here, which {name} can lean on or pause.",
        nl: "Jij brengt hier vaste vaart waarop {name} kan meebewegen of pauzeren.",
      },
      them: {
        en: "{name} brings steady momentum here; pause before rushing along.",
        nl: "{name} brengt vaste vaart mee; check eerst of het tempo voor jou klopt.",
      },
    },
  };

  const entry = captions[key];
  if (state === "switched_on") {
    return {
      stateLabel: nl ? "Licht samen op" : "Lights up together",
      detailLine: entry
        ? fillName(pick(locale, entry.switchedOn), friendName)
        : nl
          ? "Alleen is het bij jullie allebei open, samen duidelijk actief."
          : "Open for both alone, active when you meet.",
    };
  }
  if (state === "open") {
    return {
      stateLabel: nl ? "Open ruimte" : "Open to breathe",
      detailLine: entry
        ? fillName(pick(locale, entry.open), friendName)
        : nl
          ? "Open bij jullie allebei om het licht te houden."
          : "Open for both of you to stay flexible.",
    };
  }
  if (bothDefined) {
    return {
      stateLabel: nl ? "Samen stabiel" : "Steady for both",
      detailLine: entry
        ? fillName(pick(locale, entry.both), friendName)
        : nl
          ? "Jullie brengen dit allebei stabiel mee."
          : "You both carry this steadily.",
    };
  }
  if (selfOnly) {
    return {
      stateLabel: nl ? "Via jou" : "From you",
      detailLine: entry
        ? fillName(pick(locale, entry.you), friendName)
        : nl
          ? `Jij brengt dit stabiel mee bij ${friendName}.`
          : `You bring this steadily with ${friendName}.`,
    };
  }
  return {
    stateLabel: nl ? `Via ${friendName}` : `From ${friendName}`,
    detailLine: entry
      ? fillName(pick(locale, entry.them), friendName)
      : nl
        ? `${friendName} brengt dit stabiel mee.`
        : `${friendName} brings this steadily.`,
  };
}

function buildSignalCard(args: {
  locale: string;
  badge: SoulBadge;
  friendName: string;
  firstOpenCenter: string | null;
  roleRows: Record<SoulChannelRole, Array<{ gates: number[]; id: string; elementId: string }>>;
}): WhySignalCard | null {
  const { locale, badge, friendName, firstOpenCenter, roleRows } = args;
  const nl = isDutch(locale);
  const id = badge.id;
  const detailLower = (badge.detail || "").toLowerCase();
  const openShort = firstOpenCenter ? shortCenterName(firstOpenCenter, locale) : "";

  const findChannel = (role: SoulChannelRole, targetId: string) =>
    roleRows[role].find((r) => r.id === targetId) || null;

  switch (id) {
    case "mutual_split_bridge":
      return {
        id,
        title: nl ? "Jullie vullen elkaars gaten aan" : "You close each other's gaps",
        whatItFeelsLike: nl
          ? `Alleen hebben jij en ${friendName} allebei stukjes die niet helemaal op elkaar aansluiten. Samen verbindt dat wel, waardoor kiezen makkelijker voelt.`
          : `On your own, you and ${friendName} each have spots that feel slightly disconnected. Together, everything connects so thinking and deciding feel easier.`,
        footnote: nl
          ? "Twee losse delen worden een geheel"
          : "Two separate parts becoming one flow",
        takeaway: nl
          ? "Neem af en toe een korte pauze alleen zodat je je eigen tempo blijft horen."
          : "Take short breaks on your own so you still hear your own pace.",
        ctaLabel: nl ? "Bekijk bruggen in Draaiboek" : "See bridges in Playbook",
        warm: false,
        target: { kind: "playbook", cardId: "circuit_bridge" },
      };

    case "shared_compass":
      return {
        id,
        title: nl ? "Een gedeeld gevoel van richting" : "A shared sense of direction",
        whatItFeelsLike: nl
          ? "Alleen heeft geen van beiden een vast innerlijk kompas. Samen licht Richting op, waardoor plekken en vervolgstappen vanzelf kloppen."
          : "Alone, neither of you has a fixed inner compass. Together, Direction lights up, so places and next steps can suddenly feel obvious.",
        footnote: nl ? "G-centrum · open + open" : "G Center · open + open",
        takeaway: nl
          ? "Check af en toe alleen wat echt jouw eigen pad blijft."
          : "Pause on your own now and then to check what still feels true for you.",
        ctaLabel: nl ? "Bekijk Richting bij Centra" : "See Direction in Centers",
        warm: true,
        target: { kind: "center", center: "G" },
      };

    case "intimacy_lock": {
      const ch = findChannel("electromagnetic", "6-59");
      return {
        id,
        title: nl ? "Nabijheid groeit snel" : "Closeness builds fast",
        whatItFeelsLike: nl
          ? `Jij en ${friendName} brengen elk een helft van een krachtig nabijheidsthema mee. Samen wordt het snel warm en kan gevoeligheid harder binnenkomen.`
          : `You and ${friendName} each bring half of an intense closeness theme. Together it warms up fast and can make sensitivity feel louder too.`,
        footnote: nl ? "Intimiteit · 6-59" : "Intimacy · 6-59",
        takeaway: nl
          ? "Zeg op tijd wanneer je dichtbij wilt zijn en wanneer je even rust zoekt."
          : "Say early when you want closeness and when you want a quiet reset.",
        ctaLabel: nl ? "Bekijk 6-59 bij Kanalen" : "See 6-59 in Channels",
        warm: true,
        target: {
          kind: "channels",
          role: "electromagnetic",
          channelId: "6-59",
          elementId:
            ch?.elementId ||
            soulChannelElementId({ role: "electromagnetic", gates: [6, 59], index: 0 }),
        },
      };
    }

    case "integration_triad": {
      const isComposite = detailLower.includes("composite");
      return {
        id,
        title: nl ? "Sterk in samen dingen waarmaken" : "Built for getting things done",
        whatItFeelsLike: nl
          ? "Samen komen wie je bent, wat je zegt en je drang om te handelen mooi bij elkaar. Dat geeft een scherp en daadkrachtig gevoel."
          : "Together, who you are, how you speak, and your drive to act line up cleanly. That gives both of you a sharp, capable energy.",
        footnote: isComposite
          ? nl
            ? "Poorten 10, 20 en 34 samen"
            : "Gates 10, 20, and 34 linked"
          : nl
            ? "Poort 10 ontmoet 20-34"
            : "Gate 10 meets 20-34",
        takeaway: nl
          ? "Gebruik deze kracht voor gedeelde plannen, niet alleen voor emotie."
          : "Use this strength for shared projects rather than expecting pure emotional heat.",
        ctaLabel: nl ? "Bekijk bij Kanalen" : "See in Channels",
        warm: false,
        target: {
          kind: "channels",
          role: null,
          channelId: null,
          elementId: "soul-completed-channels",
        },
      };
    }

    case "tribal_bond": {
      const ch = findChannel("companionship", "19-49");
      return {
        id,
        title: nl ? "Praktische zorg gaat vanzelf" : "Practical care comes easy",
        whatItFeelsLike: nl
          ? `Jij en ${friendName} delen dezelfde warme, betrouwbare basis. Even checken of alles goed gaat of samen eten voelt hier heel natuurlijk.`
          : `You and ${friendName} both carry the same warm, dependable streak. Small gestures like checking in or sharing food feel effortless here.`,
        footnote: nl ? "Synthese · 19-49" : "Synthesis · 19-49",
        takeaway: nl
          ? "Kleine praktische hulp landt vaak beter dan een lang gesprek."
          : "Simple practical help often lands better than long talks.",
        ctaLabel: nl ? "Bekijk 19-49 bij Kanalen" : "See 19-49 in Channels",
        warm: false,
        target: {
          kind: "channels",
          role: "companionship",
          channelId: "19-49",
          elementId:
            ch?.elementId ||
            soulChannelElementId({ role: "companionship", gates: [19, 49], index: 0 }),
        },
      };
    }

    case "mirror_gates":
      return {
        id,
        title: nl ? "Dezelfde open thema's" : "You recognize the same doubts",
        whatItFeelsLike: nl
          ? `In open gebieden delen jij en ${friendName} dezelfde thema's. Dat geeft snelle herkenning, al kunnen zorgen elkaar soms ook versterken.`
          : `In open areas, you and ${friendName} share the same themes. It feels immediately familiar, though worries can echo back and forth too.`,
        footnote: nl ? "Gedeelde open poorten" : "Shared open gates",
        takeaway: nl
          ? "Vraag bij spanning rustig: 'Bij wie begon dit gevoel eigenlijk?'"
          : "When a worry spikes, pause and ask whose feeling started it.",
        ctaLabel: openShort
          ? nl
            ? `Bekijk ${openShort} bij Centra`
            : `See ${openShort} in Centers`
          : nl
            ? "Bekijk bij Centra"
            : "See in Centers",
        warm: false,
        target: { kind: "center", center: firstOpenCenter },
      };

    case "composite_8_1":
      return {
        id,
        title: nl ? "Bijna alles gaat samen aan" : "Almost everything switches on",
        whatItFeelsLike: nl
          ? "Acht van de negen energiegebieden worden actief zodra jullie elkaar zien. Dat voelt heel volledig, met een open plek om te ademen."
          : "Eight of your nine energy areas come alive when you meet. It can feel wonderfully full, with one open area left to breathe.",
        footnote: nl ? "8 van 9 actief" : "8 of 9 active",
        takeaway: nl
          ? "Bewaar kleine momenten voor jezelf zodat het fris blijft."
          : "Keep small pockets of solo time so the bond stays fresh.",
        ctaLabel: openShort
          ? nl
            ? `Bekijk ${openShort} bij Centra`
            : `See ${openShort} in Centers`
          : nl
            ? "Bekijk bij Centra"
            : "See in Centers",
        warm: true,
        target: { kind: "center", center: firstOpenCenter },
      };

    case "composite_9_0":
      return {
        id,
        title: nl ? "Alle negen gebieden gaan aan" : "All nine areas light up together",
        whatItFeelsLike: nl
          ? "Zodra jullie samen zijn, zijn alle negen energiegebieden gevuld. Dat geeft een krachtig, vol gevoel dat soms ook intens kan worden."
          : "When you meet, all nine energy areas come alive between you. It feels whole and magnetic, though constant togetherness can feel intense.",
        footnote: nl ? "9 van 9 actief" : "9 of 9 active",
        takeaway: nl
          ? "Houd eigen hobby's en pauzes apart om fris en rustig te blijven."
          : "Protect simple solo time and habits so both of you stay grounded.",
        ctaLabel: nl ? "Bekijk bij Centra" : "See in Centers",
        warm: true,
        target: { kind: "center", center: null },
      };

    default:
      if (!badge.label && !badge.description) return null;
      return {
        id,
        title: badge.label || id,
        whatItFeelsLike: badge.description || "",
        footnote: badge.detail?.trim() || (nl ? "Uit jullie chart" : "From your charts"),
        takeaway: nl
          ? "Kijk hieronder verder voor praktische tips."
          : "Explore the tabs below for practical takeaways.",
        ctaLabel: nl ? "Bekijk bij Centra" : "See in Centers",
        warm: false,
        target: { kind: "center", center: firstOpenCenter },
      };
  }
}

export function buildSoulWhyModel(args: {
  locale: string;
  result: SoulSyncResult;
  isPartner: boolean;
  friendLabel?: string | null;
}): SoulWhyViewModel {
  const { locale, result, isPartner, friendLabel } = args;
  const nl = isDutch(locale);
  const labels = buildLabels(locale);

  const friendName =
    partnerFirstNameFromLabel(friendLabel || result.friend?.label) ||
    (isPartner ? (nl ? "je partner" : "your partner") : nl ? "de ander" : "them");

  const mentalModel = nl
    ? `Een chart laat 9 energiegebieden zien. Als jij en ${friendName} samen zijn, overlappen jullie charts: sommige blijven stabiel, nieuwe lichten op en open plekken geven ruimte.`
    : `A chart maps 9 areas of energy. When you and ${friendName} are together, your charts overlap: some areas stay steady, new ones light up, and open ones give you room to breathe.`;

  const strip = Array.isArray(result.conditioning_strip)
    ? result.conditioning_strip
    : [];
  const stripMap = new Map(
    strip.map((row) => [normalizeCenterKey(row.center), row]),
  );

  const compositeSet = new Set(
    (result.composite?.defined_centers || []).map((c) => normalizeCenterKey(c)),
  );

  const selfDefinedCount = strip.filter((r) => r.self === "defined").length;
  const friendDefinedCount = strip.filter((r) => r.friend === "defined").length;

  const counts = safeSoulCenterCounts(strip, result.composite, nl ? "nl" : "en");
  const compositeDefined =
    counts?.compositeDefined ??
    (typeof result.composite?.defined_count === "number"
      ? result.composite.defined_count
      : null);
  const compositeOpen =
    counts?.compositeOpen ??
    (typeof result.composite?.open_count === "number"
      ? result.composite.open_count
      : null);

  const centers: MiniCenterNode[] = CANONICAL_CENTER_ORDER.map((key) => {
    const row = stripMap.get(key);
    const selfState = row?.self || "open";
    const friendState = row?.friend || "open";
    const bothOpen = selfState !== "defined" && friendState !== "defined";
    const inComposite = compositeSet.has(key);

    let state: MiniCenterState;
    if (bothOpen && inComposite) {
      state = "switched_on";
    } else if (!bothOpen || inComposite) {
      state = "steady";
    } else {
      state = "open";
    }

    const { stateLabel, detailLine } = buildCenterCaption(
      locale,
      key,
      selfState,
      friendState,
      state,
      friendName,
    );

    return {
      key,
      label: humanCenterLabel(key, locale),
      shortLabel: shortCenterName(key, locale),
      state,
      stateLabel,
      detailLine,
    };
  });

  const switchedOnCenters = centers.filter((c) => c.state === "switched_on");
  const openCenters = centers.filter((c) => c.state === "open");
  const firstSwitchedOn = switchedOnCenters[0]?.key || null;
  const firstOpenCenter = openCenters[0]?.key || null;
  const defaultCenterKey = firstSwitchedOn || firstOpenCenter || "G";

  const roleRows: Record<
    SoulChannelRole,
    Array<{ gates: number[]; id: string; elementId: string }>
  > = {
    electromagnetic: readRoleRows(result.channel_roles, "electromagnetic"),
    companionship: readRoleRows(result.channel_roles, "companionship"),
    compromise: readRoleRows(result.channel_roles, "compromise"),
    dominance: readRoleRows(result.channel_roles, "dominance"),
  };

  const sparkCount = roleRows.electromagnetic.length;
  const sharedCount = roleRows.companionship.length;
  const totalChannels =
    sparkCount +
    sharedCount +
    roleRows.compromise.length +
    roleRows.dominance.length;

  // Everyday readable trigger pill
  const activePart =
    compositeDefined != null
      ? nl
        ? `${compositeDefined} van 9 actief`
        : `${compositeDefined} of 9 active`
      : "";
  let summaryPill = "";
  if (sparkCount > 0) {
    const sparkWord =
      sparkCount === 1 ? (nl ? "vonk" : "spark") : nl ? "vonken" : "sparks";
    summaryPill = activePart
      ? `${sparkCount} ${sparkWord} · ${activePart}`
      : `${sparkCount} ${sparkWord}`;
  } else if (sharedCount > 0) {
    summaryPill = activePart
      ? `${sharedCount} ${nl ? "gedeeld" : "shared"} · ${activePart}`
      : `${sharedCount} ${nl ? "gedeeld" : "shared"}`;
  } else if (activePart) {
    summaryPill = activePart;
  } else {
    const sigCount = (result.badges || []).length;
    summaryPill =
      sigCount > 0
        ? `${sigCount} ${sigCount === 1 ? (nl ? "reden" : "reason") : nl ? "redenen" : "reasons"}`
        : nl
          ? "Uitleg"
          : "Inside";
  }

  // Beat 1: 3 clean open-typography summary rows
  const summaryRows: WhySummaryRow[] = [];
  if (sparkCount > 0) {
    summaryRows.push({
      id: "summary-sparks",
      title: nl
        ? `${sparkCount} ${sparkCount === 1 ? "vonk" : "vonken"} tussen jullie`
        : `${sparkCount} ${sparkCount === 1 ? "spark" : "sparks"} between you`,
      body: nl
        ? "Jullie brengen elk een helft mee die pas samen tot leven komt."
        : "You each bring half of a connection that only turns on together.",
      tone: "warm",
      target: {
        kind: "channels",
        role: "electromagnetic",
        channelId: roleRows.electromagnetic[0]?.id || null,
        elementId:
          roleRows.electromagnetic[0]?.elementId || "soul-completed-channels",
      },
    });
  } else if (sharedCount > 0) {
    summaryRows.push({
      id: "summary-shared",
      title: nl
        ? `${sharedCount} ${sharedCount === 1 ? "gedeeld ritme" : "gedeelde ritmes"}`
        : `${sharedCount} shared ${sharedCount === 1 ? "rhythm" : "rhythms"}`,
      body: nl
        ? "Jullie dragen allebei dezelfde vaste kracht al in je eentje."
        : "You both already carry the same steady strength on your own.",
      tone: "sage",
      target: {
        kind: "channels",
        role: "companionship",
        channelId: roleRows.companionship[0]?.id || null,
        elementId:
          roleRows.companionship[0]?.elementId || "soul-completed-channels",
      },
    });
  } else {
    summaryRows.push({
      id: "summary-links",
      title: nl
        ? `${totalChannels} ${totalChannels === 1 ? "verbinding" : "verbindingen"}`
        : `${totalChannels} ${totalChannels === 1 ? "connection" : "connections"}`,
      body: nl
        ? "Bekijk hoe jullie poorten en sterke kanten op elkaar reageren."
        : "See how your gates and solo strengths meet each other.",
      tone: "sage",
      target: {
        kind: "channels",
        role: null,
        channelId: null,
        elementId: "soul-completed-channels",
      },
    });
  }

  if (switchedOnCenters.length > 0) {
    const names = joinList(
      switchedOnCenters.slice(0, 2).map((c) => c.shortLabel),
      locale,
    );
    summaryRows.push({
      id: "summary-lit",
      title: nl
        ? `${names} ${switchedOnCenters.length === 1 ? "licht samen op" : "lichten samen op"}`
        : `${names} ${switchedOnCenters.length === 1 ? "lights up" : "light up"}`,
      body: nl
        ? "Alleen bij allebei open, samen voelt het ineens helder."
        : "Open for both of you alone, clear when you are side by side.",
      tone: "warm",
      target: { kind: "center", center: firstSwitchedOn },
    });
  } else if (compositeDefined != null) {
    summaryRows.push({
      id: "summary-steady",
      title: nl
        ? `${compositeDefined} van 9 gebieden stabiel`
        : `${compositeDefined} of 9 areas steady`,
      body: nl
        ? "Genoeg overlap om vlot samen te werken zonder dat het vol voelt."
        : "Enough overlap to move smoothly together without feeling crowded.",
      tone: "sage",
      target: { kind: "center", center: defaultCenterKey },
    });
  }

  const openCount = compositeOpen ?? openCenters.length;
  if (openCount === 1 && openCenters[0]) {
    const name = openCenters[0].shortLabel;
    summaryRows.push({
      id: "summary-open",
      title: nl ? `1 open plek (${name})` : `1 open space (${name})`,
      body: nl
        ? "Jullie gedeelde ruimte om het licht te houden en druk los te laten."
        : "Your shared spot to stay light and let pressure go.",
      tone: "open",
      target: { kind: "center", center: openCenters[0].key },
    });
  } else if (openCount > 1) {
    const names = joinList(
      openCenters.slice(0, 3).map((c) => c.shortLabel),
      locale,
    );
    summaryRows.push({
      id: "summary-open",
      title: nl ? `${openCount} open plekken` : `${openCount} open spaces`,
      body: names
        ? nl
          ? `Veel ruimte rond ${names} om flexibel te blijven.`
          : `Plenty of room around ${names} to stay flexible.`
        : nl
          ? "Ruimte om te ademen en druk los te laten."
          : "Shared breathing room where pressure can release.",
      tone: "open",
      target: { kind: "center", center: firstOpenCenter },
    });
  } else {
    summaryRows.push({
      id: "summary-open",
      title: nl ? "Alle 9 gebieden actief" : "All 9 areas active",
      body: nl
        ? "Geen open plekken samen, dus korte solopauzes geven lucht."
        : "No open spaces left together, so short solo breaks bring fresh air.",
      tone: "warm",
      target: { kind: "center", center: null },
    });
  }

  // Beat 2: Main pattern prose + quiet undertone
  const sigId = result.signature?.id || "";
  const secId = result.secondary_signature?.id || "";
  const sigEntry =
    !isPartner && sigId === "magnetic_alchemy"
      ? MAGNETIC_ALCHEMY_PERSON_COPY
      : SIGNATURE_COPY[sigId];
  const secEntry =
    !isPartner && secId === "magnetic_alchemy"
      ? MAGNETIC_ALCHEMY_PERSON_COPY
      : SIGNATURE_COPY[secId];
  const mainPattern = sigEntry
    ? {
        explanation: fillName(pick(locale, sigEntry.main), friendName),
        undertone: secEntry
          ? fillName(pick(locale, secEntry.undertone), friendName)
          : undefined,
      }
    : result.signature?.subtext
      ? { explanation: result.signature.subtext }
      : null;

  const signals: WhySignalCard[] = [];
  for (const badge of result.badges || []) {
    const card = buildSignalCard({
      locale,
      badge,
      friendName,
      firstOpenCenter,
      roleRows,
    });
    if (card) signals.push(card);
  }

  // Beat 3: Compact bridge pills
  const bridgePills: WhyBridgePill[] = isPartner
    ? [
        {
          id: "bridge-love",
          label: nl ? "Liefde" : "Love",
          meta: "",
          warm: true,
          target: { kind: "love", elementId: "soul-chapter-love" },
        },
        {
          id: "bridge-channels",
          label: nl ? "Kanalen" : "Channels",
          meta: totalChannels > 0 ? `${totalChannels}` : "",
          warm: false,
          target: {
            kind: "channels",
            role: null,
            channelId: null,
            elementId: "soul-completed-channels",
          },
        },
        {
          id: "bridge-centers",
          label: nl ? "Centra" : "Centers",
          meta: compositeDefined != null ? `${compositeDefined}/9` : "",
          warm: false,
          target: { kind: "center", center: defaultCenterKey },
        },
      ]
    : [
        {
          id: "bridge-playbook",
          label: nl ? "Draaiboek" : "Playbook",
          meta: "",
          warm: false,
          target: { kind: "playbook", cardId: null },
        },
        {
          id: "bridge-channels",
          label: nl ? "Kanalen" : "Channels",
          meta: totalChannels > 0 ? `${totalChannels}` : "",
          warm: true,
          target: {
            kind: "channels",
            role: null,
            channelId: null,
            elementId: "soul-completed-channels",
          },
        },
        {
          id: "bridge-centers",
          label: nl ? "Centra" : "Centers",
          meta: compositeDefined != null ? `${compositeDefined}/9` : "",
          warm: false,
          target: { kind: "center", center: defaultCenterKey },
        },
      ];

  return {
    summaryPill,
    mentalModel,
    friendName,
    selfDefinedCount,
    friendDefinedCount,
    compositeDefined,
    compositeOpen,
    centers,
    defaultCenterKey,
    summaryRows,
    mainPattern,
    signals,
    bridgePills,
    labels,
  };
}
