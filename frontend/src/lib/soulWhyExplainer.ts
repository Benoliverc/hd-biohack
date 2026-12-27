/**
 * Pure TypeScript view-model builder for the Soul "Why it feels this way" drawer.
 * Turns raw SoulSyncResult mechanics into beginner-friendly explanations, live
 * 9-center schematic states, Card Footer takeaways, and deep-link jump targets.
 * Zero React dependency, zero em/en dashes, informal Dutch (je/jij/jullie).
 */
import type { SoulBadge, SoulSyncResult } from "@/lib/api";
import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";
import { displayCenter } from "@/lib/hdCore";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { soulCenterCounts } from "@/lib/soulCenterCounts";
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
  state: MiniCenterState;
  stateLabel: string;
  detailLine: string;
};

export type WhyRecipeRow = {
  id: string;
  badge: string;
  label: string;
  explanation: string;
  tone: "sage" | "warm" | "neutral";
  target: WhyJumpTarget;
};

export type WhySignalCard = {
  id: string;
  category: string;
  title: string;
  whatItFeelsLike: string;
  hdTerm: string;
  takeaway: string;
  ctaLabel: string;
  tone: "sage" | "warm" | "neutral";
  target: WhyJumpTarget;
};

export type WhyExploreTile = {
  id: string;
  title: string;
  subtitle: string;
  countBadge?: string;
  tone: "sage" | "warm" | "neutral";
  target: WhyJumpTarget;
};

export type WhyLabels = {
  you: string;
  together: string;
  howChartsCombine: string;
  tapCenterHint: string;
  legendSteady: string;
  legendSwitchedOn: string;
  legendOpen: string;
  seeInCenters: string;
  keySignals: string;
  keepReading: string;
  whatThisMeans: string;
  mainPattern: string;
  undertone: string;
  activeLinks: string;
  inHdTerms: string;
};

export type SoulWhyViewModel = {
  summaryPill: string;
  selfType: string;
  friendType: string;
  friendName: string;
  selfDefinedCount: number;
  friendDefinedCount: number;
  compositeDefined: number | null;
  compositeOpen: number | null;
  centers: MiniCenterNode[];
  defaultCenterKey: string;
  recipeRows: WhyRecipeRow[];
  mainPattern: {
    eyebrow: string;
    title: string;
    explanation: string;
    activeTags: string[];
    undertone?: {
      eyebrow: string;
      title: string;
      explanation: string;
    };
  } | null;
  signals: WhySignalCard[];
  exploreTiles: WhyExploreTile[];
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

const CENTER_NAMES_NL: Record<string, string> = {
  Head: "Hoofd",
  Ajna: "Ajna",
  Throat: "Keel",
  G: "G / Identiteit",
  Heart: "Ego / Hart",
  Solar_Plexus: "Zonnevlecht",
  Sacral: "Sacraal",
  Spleen: "Milt",
  Root: "Wortel",
};

const CENTER_THEME_SHORT: Record<string, LocalizedPair> = {
  Head: { en: "questions and mental sparks", nl: "vragen en ideeën" },
  Ajna: { en: "how you organize thoughts", nl: "hoe je gedachten ordent" },
  Throat: { en: "voice and turning thoughts into action", nl: "stem en van plan naar actie" },
  G: { en: "identity, love, and direction", nl: "identiteit, richting en houvast" },
  Heart: { en: "willpower and promises", nl: "wilskracht en beloftes" },
  Solar_Plexus: { en: "mood waves and emotional tone", nl: "emotionele golven en sfeer" },
  Sacral: { en: "work-and-play battery energy", nl: "energie en fysiek uithoudingsvermogen" },
  Spleen: { en: "instinct and gut warnings", nl: "intuïtie en scherp aanvoelen" },
  Root: { en: "drive, urgency, and pace", nl: "druk, tempo en daadkracht" },
};

const SIGNATURE_EXPLAINER: Record<
  string,
  { title: LocalizedPair; explanation: LocalizedPair; undertoneTitle: LocalizedPair; undertoneExplanation: LocalizedPair }
> = {
  magnetic_alchemy: {
    title: { en: "Opposite halves snap together", nl: "Tegenpolen klikken direct in elkaar" },
    explanation: {
      en: "Each chart brings missing pieces the other does not carry alone, creating fast pull and real charge when you meet.",
      nl: "Elke chart brengt precies een stukje mee dat de ander mist, waardoor er snel aantrekking en lading ontstaat.",
    },
    undertoneTitle: { en: "Fast magnetic pull", nl: "Snelle aantrekkingskracht" },
    undertoneExplanation: {
      en: "Underneath the main theme, closeness builds fast here. Name when you want space before making big promises.",
      nl: "Onder het hoofdthema groeit nabijheid hier snel. Zeg wanneer je ruimte wilt voordat je grote beloftes doet.",
    },
  },
  integrated_flow: {
    title: { en: "Separate islands become one circuit", nl: "Losse delen worden samen een stroom" },
    explanation: {
      en: "Parts that feel separate when you are solo bridge across the two charts, so clarity and momentum arrive together.",
      nl: "Delen die alleen apart blijven, verbinden via jullie twee charts, waardoor rust en vaart vanzelf opkomen.",
    },
    undertoneTitle: { en: "Linked flow undertone", nl: "Verbonden onderstroom" },
    undertoneExplanation: {
      en: "Underneath, meeting each other helps unfinished ideas move smoothly from thought into clear action.",
      nl: "Onderliggend helpt elkaars aanwezigheid om losse ideeën soepel om te zetten in duidelijke actie.",
    },
  },
  harmonic_sanctuary: {
    title: { en: "Familiar rhythm built right in", nl: "Vertrouwd ritme zit er al in" },
    explanation: {
      en: "Both charts share steady common ground, so being side by side feels natural without forcing chemistry.",
      nl: "Jullie charts delen veel vertrouwde basis, zodat samen zijn natuurlijk voelt zonder iets te forceren.",
    },
    undertoneTitle: { en: "Quiet familiarity", nl: "Rustige vertrouwdheid" },
    undertoneExplanation: {
      en: "Underneath, you naturally get each other's timing and daily pace before explaining a word.",
      nl: "Onderliggend voel je elkaars timing en dagelijkse tempo vaak al aan voordat er iets gezegd is.",
    },
  },
  catalytic_growth: {
    title: { en: "High activation that stretches both", nl: "Veel activiteit die jullie laat groeien" },
    explanation: {
      en: "Many areas switch on together, including spots where one person naturally sets the pace and the other adjusts.",
      nl: "Veel gebieden gaan samen aan, inclusief plekken waar de een het tempo bepaalt en de ander meebeweegt.",
    },
    undertoneTitle: { en: "Growth through friction", nl: "Groei door wrijving" },
    undertoneExplanation: {
      en: "Underneath, differences over who leads push honest conversations and sharper boundaries over time.",
      nl: "Onderliggend zorgen verschillen in tempo voor eerlijke gesprekken en heldere grenzen.",
    },
  },
  spacious_explorers: {
    title: { en: "Open air between two charts", nl: "Lucht en ruimte tussen twee charts" },
    explanation: {
      en: "Fewer areas lock in automatically when you meet, so connection stays fresh, curious, and chosen on purpose.",
      nl: "Minder gebieden schakelen automatisch aan, waardoor contact fris, nieuwsgierig en bewust gekozen blijft.",
    },
    undertoneTitle: { en: "Spacious undertone", nl: "Open onderstroom" },
    undertoneExplanation: {
      en: "Underneath, shared freedom keeps things light. Plan small rituals when you want steadier closeness.",
      nl: "Onderliggend houdt vrijheid het licht. Plan kleine rituelen als je bewust meer nabijheid wilt.",
    },
  },
};

function isDutch(locale: string): boolean {
  return locale === "nl";
}

function pick(locale: string, pair: LocalizedPair): string {
  return isDutch(locale) ? pair.nl : pair.en;
}

function normalizeGates(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const nums = raw
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n) && n > 0);
  return [...nums].sort((a, b) => a - b);
}

function channelNickname(locale: string, gates: number[]): string {
  const id = gates.join("-");
  if (!id) return "";
  if (isDutch(locale)) return NL_SOUL_CHANNEL_NAMES[id] || id;
  return CHANNEL_NAMES[id] || id;
}

function formatChannelTag(locale: string, gates: number[]): string {
  const id = gates.join("-");
  if (!id) return "";
  const nick = channelNickname(locale, gates);
  return nick && nick !== id ? `${nick} (${id})` : id;
}

function formatCenterLabel(key: string, locale: string): string {
  if (isDutch(locale)) return CENTER_NAMES_NL[key] || displayCenter(key);
  return displayCenter(key);
}

function normalizeCenterKey(raw: string): string {
  const clean = raw.trim();
  const hit = CANONICAL_CENTER_ORDER.find(
    (k) => k.toLowerCase() === clean.toLowerCase(),
  );
  return hit || clean;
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
      you: "Jij",
      together: "Samen",
      howChartsCombine: "Hoe jullie twee charts samenkomen",
      tapCenterHint: "Tik op een center om te zien wat hier gebeurt",
      legendSteady: "Vast bij een of beiden",
      legendSwitchedOn: "Gaat samen aan",
      legendOpen: "Open ruimte",
      seeInCenters: "Bekijk bij Centers",
      keySignals: "Belangrijkste signalen in jullie chart",
      keepReading: "Ontdek meer hieronder",
      whatThisMeans: "Wat dit betekent",
      mainPattern: "Hoofdpatroon",
      undertone: "Ondertoon",
      activeLinks: "Actief bij jullie",
      inHdTerms: "In HD-termen",
    };
  }
  return {
    you: "You",
    together: "Together",
    howChartsCombine: "How your two charts combine",
    tapCenterHint: "Tap a center to see what happens here",
    legendSteady: "Consistent",
    legendSwitchedOn: "Switched on together",
    legendOpen: "Open space",
    seeInCenters: "See in Centers",
    keySignals: "Key chart signals",
    keepReading: "Keep reading below",
    whatThisMeans: "What this means",
    mainPattern: "Main pattern",
    undertone: "Undertone",
    activeLinks: "Active in your pair",
    inHdTerms: "In HD terms",
  };
}

function buildMiniCenterDetail(
  locale: string,
  key: string,
  selfState: string,
  friendState: string,
  state: MiniCenterState,
  friendName: string,
): { stateLabel: string; detailLine: string } {
  const theme = pick(
    locale,
    CENTER_THEME_SHORT[key] || { en: "this energy area", nl: "dit energiegebied" },
  );
  if (state === "switched_on") {
    return isDutch(locale)
      ? {
          stateLabel: "Gaat samen aan",
          detailLine: `Beiden open alleen, samen actief rond ${theme}.`,
        }
      : {
          stateLabel: "Switched on together",
          detailLine: `Open alone for both, yet lit up together around ${theme}.`,
        };
  }
  if (state === "open") {
    return isDutch(locale)
      ? {
          stateLabel: "Open ruimte",
          detailLine: `Open bij jullie allebei rond ${theme}. Fijne plek om druk los te laten.`,
        }
      : {
          stateLabel: "Open space",
          detailLine: `Open for both around ${theme}. Great spot to breathe and stay flexible.`,
        };
  }
  if (selfState === "defined" && friendState === "defined") {
    return isDutch(locale)
      ? {
          stateLabel: "Samen vast",
          detailLine: `Beiden hebben dit vast rond ${theme}. Sterk gedeeld ritme.`,
        }
      : {
          stateLabel: "Consistent for both",
          detailLine: `Both hold this steadily around ${theme}. Strong common ground.`,
        };
  }
  if (selfState === "defined") {
    return isDutch(locale)
      ? {
          stateLabel: "Vast via jou",
          detailLine: `Jij brengt vaste energie rond ${theme}; ${friendName} pikt dit mee.`,
        }
      : {
          stateLabel: "Anchored by you",
          detailLine: `You bring steady ${theme}; ${friendName} experiences it with you.`,
        };
  }
  return isDutch(locale)
    ? {
        stateLabel: `Vast via ${friendName}`,
        detailLine: `${friendName} brengt vaste energie rond ${theme}; jij pikt dit mee.`,
      }
    : {
        stateLabel: `Anchored by ${friendName}`,
        detailLine: `${friendName} brings steady ${theme}; you experience it with them.`,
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

  const findChannel = (role: SoulChannelRole, targetId: string) =>
    roleRows[role].find((r) => r.id === targetId) || null;

  switch (id) {
    case "mutual_split_bridge":
      return {
        id,
        category: nl ? "Verbinding" : "Connection",
        title: nl ? "Jullie vullen elkaars gaten aan" : "You close each other's gaps",
        whatItFeelsLike: nl
          ? "Alleen voelt je energie soms opgedeeld in losse eilandjes. Samen met " +
            friendName +
            " valt dat snel op zijn plek, waardoor denken en kiezen soepeler voelen."
          : "On your own, parts of your energy can feel split apart. Together with " +
            friendName +
            ", missing links click shut so clarity feels quicker.",
        hdTerm:
          badge.detail?.trim() ||
          (nl ? "Split + Split wordt samen Single" : "Split + Split, Single together"),
        takeaway: nl
          ? "Neem soms solo-tijd zodat je je eigen ritme blijft herkennen."
          : "Take short solo breaks so you still remember your own rhythm.",
        ctaLabel: nl ? "Open Draaiboek" : "See in Playbook",
        tone: "sage",
        target: { kind: "playbook", cardId: "circuit_bridge" },
      };

    case "shared_compass":
      return {
        id,
        category: nl ? "Richting" : "Direction",
        title: nl ? "Samen vinden jullie richting" : "A shared inner compass",
        whatItFeelsLike: nl
          ? "Geen van jullie heeft alleen een vast gevoel van richting. Samen klikt een gedeeld kompas aan, waardoor doelen en plekken sneller kloppend voelen."
          : "Neither chart holds a fixed direction alone. Together your identity area switches on, making next steps and places feel clearer.",
        hdTerm: nl ? "Open G + Open G wordt samen aan" : "Open G + Open G, G switched on",
        takeaway: nl
          ? "Check af en toe wat echt jouw keuze is buiten het paar."
          : "Check in solo now and then so your own compass stays clear.",
        ctaLabel: nl ? "Bekijk G-center" : "See G Center",
        tone: "warm",
        target: { kind: "center", center: "G" },
      };

    case "intimacy_lock": {
      const ch = findChannel("electromagnetic", "6-59");
      return {
        id,
        category: nl ? "Vonk" : "Spark",
        title: nl ? "Sterke aantrekkingskracht" : "Closeness runs strong",
        whatItFeelsLike: nl
          ? "Jullie brengen elk een helft van een krachtig nabijheids-kanaal mee. Dat geeft warmte, aantrekkingskracht en soms snelle gevoeligheid rond afwijzing."
          : "Each chart holds half of the intimacy wiring. Together it snaps on, bringing real pull, warmth, and extra sensitivity around rejection.",
        hdTerm: nl ? "Kanaal 6-59 (Intimiteit)" : "Channel 6-59 (Intimacy)",
        takeaway: nl
          ? "Spreek duidelijk uit wanneer je dichtbij wilt zijn of rust zoekt."
          : "Say out loud when you want closeness and when you need a reset.",
        ctaLabel: nl ? "Open Kanaal 6-59" : "See Channel 6-59",
        tone: "warm",
        target: {
          kind: "channels",
          role: "electromagnetic",
          channelId: "6-59",
          elementId: ch?.elementId || soulChannelElementId({ role: "electromagnetic", gates: [6, 59], index: 0 }),
        },
      };
    }

    case "integration_triad": {
      const isComposite = detailLower.includes("composite");
      return {
        id,
        category: nl ? "Kracht" : "Momentum",
        title: nl
          ? "Identiteit, stem en actie sluiten aan"
          : "Identity, voice, and drive link up",
        whatItFeelsLike: nl
          ? "Wie je bent, wat je uitspreekt en je drang om te handelen koppelen samen. Dat geeft een scherp, zelfredzaam gevoel als jullie iets opbouwen."
          : "Who you are, how you speak, and the drive to act wire up across both charts. Together you feel capable, sharp, and switched on.",
        hdTerm: isComposite
          ? nl
            ? "Samengestelde 10-20-34 triade"
            : "Composite 10-20-34 triad"
          : nl
            ? "Poort 10 ontmoet 20-34"
            : "Gate 10 meets 20-34",
        takeaway: nl
          ? "Dit gaat over daadkracht en focus, niet alleen over nabijheid."
          : "This powers capability and momentum rather than emotional closeness.",
        ctaLabel: nl ? "Bekijk Kanalen" : "Explore Channels",
        tone: "sage",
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
        category: nl ? "Basis" : "Care",
        title: nl ? "Jullie zorgen vanzelf voor elkaar" : "Natural care for daily needs",
        whatItFeelsLike: nl
          ? "Jullie delen allebei dezelfde warme basisdraad. Eten, comfort en checken of het goed gaat met de ander voelen hier heel natuurlijk."
          : "Both charts carry the full care-and-comfort wiring. Practical gestures like food, warmth, and quick check-ins come naturally here.",
        hdTerm: nl ? "Kanaal 19-49 (Synthese)" : "Channel 19-49 (Synthesis)",
        takeaway: nl
          ? "Kleine praktische zorg helpt vaak meer dan een lang gesprek."
          : "Practical kindness often helps more than over-talking moods.",
        ctaLabel: nl ? "Open Kanaal 19-49" : "See Channel 19-49",
        tone: "sage",
        target: {
          kind: "channels",
          role: "companionship",
          channelId: "19-49",
          elementId: ch?.elementId || soulChannelElementId({ role: "companionship", gates: [19, 49], index: 0 }),
        },
      };
    }

    case "mirror_gates":
      return {
        id,
        category: nl ? "Spiegel" : "Mirror",
        title: nl ? "Dezelfde open thema's" : "You share the same open themes",
        whatItFeelsLike: nl
          ? "In open gebieden hebben jullie dezelfde losse poorten. Dat voelt als snelle herkenning, al kunnen jullie elkaars onzekerheid ook vergroten."
          : "Both charts carry matching single gates inside open areas. It sparks instant recognition, and can sometimes echo the same doubts.",
        hdTerm: badge.detail?.trim() || (nl ? "Gedeelde losse poorten" : "Shared hanging gates"),
        takeaway: nl
          ? "Vraag bij spanning rustig: 'Van wie is dit verhaal eigenlijk?'"
          : "When a worry spikes, pause and ask whose feeling started it.",
        ctaLabel: firstOpenCenter
          ? nl
            ? `Bekijk ${formatCenterLabel(firstOpenCenter, locale)}`
            : `See ${formatCenterLabel(firstOpenCenter, locale)}`
          : nl
            ? "Bekijk Centers"
            : "See Centers",
        tone: "neutral",
        target: { kind: "center", center: firstOpenCenter },
      };

    case "composite_8_1":
      return {
        id,
        category: nl ? "Energie" : "Energy",
        title: nl ? "Bijna alles staat aan samen" : "Almost everything lights up together",
        whatItFeelsLike: nl
          ? "Samen schakelen acht van de negen energiegebieden aan. Het kan heel volledig voelen, met een open plek die als ventiel blijft ademen."
          : "Eight of the nine energy centers turn on when you meet. It can feel electric and complete, leaving one open spot to breathe.",
        hdTerm: nl ? "8 aan, 1 open samen" : "8 active, 1 open together",
        takeaway: nl
          ? "Plan bewust wat tijd apart zodat je je eigen energie houdt."
          : "Keep small pockets of solo time so the bond stays refreshing.",
        ctaLabel: firstOpenCenter
          ? nl
            ? "Bekijk de open plek"
            : "See the open spot"
          : nl
            ? "Bekijk Centers"
            : "See Centers",
        tone: "warm",
        target: { kind: "center", center: firstOpenCenter },
      };

    case "composite_9_0":
      return {
        id,
        category: nl ? "Energie" : "Energy",
        title: nl ? "Alle negen gebieden gaan aan" : "Every center turns on together",
        whatItFeelsLike: nl
          ? "Wanneer jullie samen zijn, zijn alle negen energiegebieden gevuld. Dat geeft een krachtig, alles-in-een gevoel dat ook intens kan worden."
          : "Meeting fills all nine energy centers between you. It feels whole and magnetic, though staying together nonstop can feel intense.",
        hdTerm: nl ? "9 aan, 0 open samen" : "9 active, 0 open together",
        takeaway: nl
          ? "Houd eigen hobby's en pauzes apart om fris en helder te blijven."
          : "Protect solo downtime and habits so both of you stay grounded.",
        ctaLabel: nl ? "Bekijk Centers" : "See Centers",
        tone: "warm",
        target: { kind: "center", center: null },
      };

    default:
      if (!badge.label && !badge.description) return null;
      return {
        id,
        category: nl ? "Signaal" : "Signal",
        title: badge.label || id,
        whatItFeelsLike: badge.description || "",
        hdTerm: badge.detail?.trim() || (nl ? "Chart-signaal" : "Chart signal"),
        takeaway: nl
          ? "Bekijk de details hieronder voor praktische tips."
          : "Explore the tabs below for practical takeaways.",
        ctaLabel: nl ? "Bekijk Centers" : "See Centers",
        tone: "neutral",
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

  const selfType = result.self?.type || (nl ? "Jouw chart" : "Your chart");
  const friendType = result.friend?.type || (nl ? "Hun chart" : "Their chart");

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

  const counts = soulCenterCounts(strip, result.composite);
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

    const { stateLabel, detailLine } = buildMiniCenterDetail(
      locale,
      key,
      selfState,
      friendState,
      state,
      friendName,
    );

    return {
      key,
      label: formatCenterLabel(key, locale),
      state,
      stateLabel,
      detailLine,
    };
  });

  const firstSwitchedOn = centers.find((c) => c.state === "switched_on")?.key || null;
  const firstOpenCenter = centers.find((c) => c.state === "open")?.key || null;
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

  // Compact live pill shown right on the collapsed summary trigger
  const onPart =
    compositeDefined != null ? `${compositeDefined}/9 ${nl ? "aan" : "on"}` : "";
  let summaryPill = "";
  if (sparkCount > 0) {
    const sparkWord =
      sparkCount === 1
        ? nl
          ? "vonk"
          : "spark"
        : nl
          ? "vonken"
          : "sparks";
    summaryPill = onPart ? `${sparkCount} ${sparkWord} · ${onPart}` : `${sparkCount} ${sparkWord}`;
  } else if (sharedCount > 0) {
    const sharedWord = nl ? "gedeeld" : "shared";
    summaryPill = onPart ? `${sharedCount} ${sharedWord} · ${onPart}` : `${sharedCount} ${sharedWord}`;
  } else if (onPart) {
    summaryPill = onPart;
  } else {
    const sigCount = (result.badges || []).length;
    summaryPill =
      sigCount > 0
        ? `${sigCount} ${sigCount === 1 ? (nl ? "signaal" : "signal") : nl ? "signalen" : "signals"}`
        : nl
          ? "Uitleg"
          : "Inside";
  }

  // 3 beginner recipe rows explaining how the two charts combine
  const recipeRows: WhyRecipeRow[] = [];
  if (sparkCount > 0) {
    recipeRows.push({
      id: "recipe-sparks",
      badge: `${sparkCount}`,
      label: sparkCount === 1 ? (nl ? "vonk-kanaal" : "spark link") : nl ? "vonk-kanalen" : "spark links",
      explanation: nl
        ? "Jullie maken samen kanalen af die niemand alleen heeft."
        : "Half-and-half wiring that snaps on when you meet.",
      tone: "warm",
      target: {
        kind: "channels",
        role: "electromagnetic",
        channelId: roleRows.electromagnetic[0]?.id || null,
        elementId: roleRows.electromagnetic[0]?.elementId || "soul-completed-channels",
      },
    });
  } else if (sharedCount > 0) {
    recipeRows.push({
      id: "recipe-shared",
      badge: `${sharedCount}`,
      label: sharedCount === 1 ? (nl ? "gedeeld kanaal" : "shared link") : nl ? "gedeelde kanalen" : "shared links",
      explanation: nl
        ? "Jullie hebben allebei al precies dezelfde basisdraad."
        : "Natural rhythm you both already carry solo.",
      tone: "sage",
      target: {
        kind: "channels",
        role: "companionship",
        channelId: roleRows.companionship[0]?.id || null,
        elementId: roleRows.companionship[0]?.elementId || "soul-completed-channels",
      },
    });
  } else {
    recipeRows.push({
      id: "recipe-channels",
      badge: `${totalChannels}`,
      label: nl ? "kanalen" : "links",
      explanation: nl
        ? "Bekijk hoe jullie poorten en kanalen op elkaar reageren."
        : "See how your gates and solo strengths interact.",
      tone: "neutral",
      target: {
        kind: "channels",
        role: null,
        channelId: null,
        elementId: "soul-completed-channels",
      },
    });
  }

  const switchedOnCount = centers.filter((c) => c.state === "switched_on").length;
  if (switchedOnCount > 0) {
    recipeRows.push({
      id: "recipe-switched-on",
      badge: `+${switchedOnCount}`,
      label: switchedOnCount === 1 ? (nl ? "center gaat aan" : "center turns on") : nl ? "centers gaan aan" : "centers turn on",
      explanation: nl
        ? "Open in jullie eigen chart, maar actief zodra jullie samen zijn."
        : "Open solo for both, yet lit up together.",
      tone: "warm",
      target: { kind: "center", center: firstSwitchedOn },
    });
  } else if (compositeDefined != null) {
    recipeRows.push({
      id: "recipe-total-on",
      badge: `${compositeDefined}/9`,
      label: nl ? "centers aan" : "centers active",
      explanation: nl
        ? "Zoveel energiegebieden lopen samen stabiel door."
        : "How many energy areas run steadily when you meet.",
      tone: "sage",
      target: { kind: "center", center: defaultCenterKey },
    });
  }

  const openCount = compositeOpen ?? centers.filter((c) => c.state === "open").length;
  if (openCount > 0) {
    recipeRows.push({
      id: "recipe-open",
      badge: `${openCount}`,
      label: openCount === 1 ? (nl ? "open plek" : "open spot") : nl ? "open plekken" : "open spots",
      explanation: nl
        ? "Ruimte om te ademen en niet alles persoonlijk te nemen."
        : "Shared breathing room where pressure can release.",
      tone: "sage",
      target: { kind: "center", center: firstOpenCenter },
    });
  } else {
    recipeRows.push({
      id: "recipe-solo",
      badge: "0",
      label: nl ? "open plekken" : "open spots",
      explanation: nl
        ? "Alles staat aan samen, dus korte solo-pauzes geven lucht."
        : "Every center fills together, so solo resets matter.",
      tone: "warm",
      target: { kind: "center", center: null },
    });
  }

  // Main signature pattern + real live channel tags + optional undertone
  const sigId = result.signature?.id || "";
  const sigInfo = SIGNATURE_EXPLAINER[sigId];
  const secId = result.secondary_signature?.id || "";
  const secInfo = SIGNATURE_EXPLAINER[secId];

  const liveTags: string[] = [];
  const tagPool =
    sigId === "harmonic_sanctuary"
      ? [...roleRows.companionship, ...roleRows.electromagnetic]
      : sigId === "catalytic_growth"
        ? [...roleRows.compromise, ...roleRows.dominance, ...roleRows.electromagnetic]
        : [...roleRows.electromagnetic, ...roleRows.companionship, ...roleRows.compromise];
  for (const row of tagPool) {
    if (liveTags.length >= 3) break;
    const tag = formatChannelTag(locale, row.gates);
    if (tag && !liveTags.includes(tag)) liveTags.push(tag);
  }

  const mainPattern = sigInfo
    ? {
        eyebrow: labels.mainPattern,
        title: pick(locale, sigInfo.title),
        explanation: pick(locale, sigInfo.explanation),
        activeTags: liveTags,
        undertone: secInfo
          ? {
              eyebrow: labels.undertone,
              title: pick(locale, secInfo.undertoneTitle),
              explanation: pick(locale, secInfo.undertoneExplanation),
            }
          : undefined,
      }
    : result.signature?.label
      ? {
          eyebrow: labels.mainPattern,
          title: result.signature.label,
          explanation: result.signature.subtext || "",
          activeTags: liveTags,
        }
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

  const exploreTiles: WhyExploreTile[] = isPartner
    ? [
        {
          id: "explore-love",
          title: nl ? "Liefde" : "Love",
          subtitle: nl
            ? "Hoe jullie besluiten, praten en verbinden."
            : "How you decide, talk, and click.",
          tone: "warm",
          target: { kind: "love", elementId: "soul-chapter-love" },
        },
        {
          id: "explore-channels",
          title: nl ? "Kanalen" : "Channels",
          subtitle: nl
            ? "Elke vonk, gedeelde basis en groeirand."
            : "Every spark, shared link, and growth edge.",
          countBadge: totalChannels > 0 ? `${totalChannels}` : undefined,
          tone: "sage",
          target: {
            kind: "channels",
            role: null,
            channelId: null,
            elementId: "soul-completed-channels",
          },
        },
        {
          id: "explore-centers",
          title: "Centers",
          subtitle: nl
            ? "Waar jullie elkaar opladen en rust vinden."
            : "Where you amplify each other and rest.",
          countBadge: compositeDefined != null ? `${compositeDefined}/9` : undefined,
          tone: "neutral",
          target: { kind: "center", center: defaultCenterKey },
        },
      ]
    : [
        {
          id: "explore-playbook",
          title: nl ? "Draaiboek" : "Playbook",
          subtitle: nl
            ? "Korte tips voor ritme, focus en rust."
            : "Short tips for pace, focus, and resets.",
          tone: "sage",
          target: { kind: "playbook", cardId: null },
        },
        {
          id: "explore-channels",
          title: nl ? "Kanalen" : "Channels",
          subtitle: nl
            ? "Elke vonk, gedeelde basis en groeirand."
            : "Every spark, shared link, and growth edge.",
          countBadge: totalChannels > 0 ? `${totalChannels}` : undefined,
          tone: "warm",
          target: {
            kind: "channels",
            role: null,
            channelId: null,
            elementId: "soul-completed-channels",
          },
        },
        {
          id: "explore-centers",
          title: "Centers",
          subtitle: nl
            ? "Waar jullie elkaar opladen en rust vinden."
            : "Where you amplify each other and rest.",
          countBadge: compositeDefined != null ? `${compositeDefined}/9` : undefined,
          tone: "neutral",
          target: { kind: "center", center: defaultCenterKey },
        },
      ];

  return {
    summaryPill,
    selfType,
    friendType,
    friendName,
    selfDefinedCount,
    friendDefinedCount,
    compositeDefined,
    compositeOpen,
    centers,
    defaultCenterKey,
    recipeRows,
    mainPattern,
    signals,
    exploreTiles,
    labels,
  };
}
