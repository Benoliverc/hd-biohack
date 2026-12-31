/**
 * Concise, scannable editorial copy overrides for Soul Playbook and Love tabs (EN + NL).
 * Leaves backend API payloads and mechanics untouched while replacing dense essay walls
 * with crisp summaries, clear Try/Habit callouts, and channel pill tags.
 * Zero em/en dashes; informal Dutch (je/jij/jullie) throughout.
 */
import type { CopyPart, SoulCardBlock } from "@/lib/api";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";

function resolveSoulChannelNickname(
  locale: string,
  gates: readonly number[] | string | null | undefined,
  fallback = "",
): string {
  let id = "";
  if (Array.isArray(gates) && gates.length >= 2) {
    const nums = gates.map(Number).filter((n) => Number.isFinite(n));
    if (nums.length >= 2) id = [...nums].sort((a, b) => a - b).join("-");
  } else if (typeof gates === "string" && gates.trim()) {
    const parts = gates.split("-").map((p) => p.trim()).filter(Boolean);
    id =
      parts.length >= 2 && parts.every((p) => /^\d+$/.test(p))
        ? parts.map(Number).sort((a, b) => a - b).join("-")
        : gates.trim();
  }
  if (!id) return fallback;
  if (locale === "nl") return NL_SOUL_CHANNEL_NAMES[id] || fallback;
  return CHANNEL_NAMES[id] || fallback;
}

export type PlaybookBlockView = {
  headline: string;
  summary: string;
  action?: string;
  actionKind?: "try" | "habit";
  tags?: string[];
};

type LocalizedPair = {
  en: string;
  nl: string;
};

type LocalizedBlock = {
  headline: LocalizedPair;
  summary: LocalizedPair;
  action?: LocalizedPair;
  actionKind?: "try" | "habit";
};

type Params = Record<string, string | number>;

function isDutch(locale: string): boolean {
  return locale === "nl";
}

function pick(locale: string, pair: LocalizedPair): string {
  return isDutch(locale) ? pair.nl : pair.en;
}

function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] != null ? String(params[name]) : match,
  );
}

const HD_TYPE_ORDER = [
  "Manifesting Generator",
  "Manifestor",
  "Projector",
  "Reflector",
  "Generator",
];

type VerbRule =
  | [RegExp, string]
  | [RegExp, (match: string, you: string, adv: string, verb: string) => string];

const EN_YOU_VERBS: ReadonlyArray<VerbRule> = [
  [/\b(You|you) is\b/g, "$1 are"],
  [/\b(You|you) has\b/g, "$1 have"],
  [/\b(You|you) gets\b/g, "$1 get"],
  [/\b(You|you) needs\b/g, "$1 need"],
  [/\b(You|you) wants\b/g, "$1 want"],
  [/\b(You|you) feels\b/g, "$1 feel"],
  [/\b(You|you) moves\b/g, "$1 move"],
  [/\b(You|you) starts\b/g, "$1 start"],
  [/\b(You|you) sees\b/g, "$1 see"],
  [/\b(You|you) waits\b/g, "$1 wait"],
  [/\b(You|you) processes\b/g, "$1 process"],
  [/\b(You|you) pushes\b/g, "$1 push"],
  [/\b(You|you) pulls\b/g, "$1 pull"],
  [/\b(You|you) speaks\b/g, "$1 speak"],
  [/\b(You|you) talks\b/g, "$1 talk"],
  [/\b(You|you) answers\b/g, "$1 answer"],
  [/\b(You|you) turns\b/g, "$1 turn"],
  [/\b(You|you) switches\b/g, "$1 switch"],
  [/\b(You|you) keeps\b/g, "$1 keep"],
  [/\b(You|you) tends\b/g, "$1 tend"],
  [/\b(You|you) works\b/g, "$1 work"],
  [/\b(You|you) likes\b/g, "$1 like"],
  [/\b(You|you) stays\b/g, "$1 stay"],
  [/\b(You|you) runs\b/g, "$1 run"],
  [/\b(You|you) leaps\b/g, "$1 leap"],
  [/\b(You|you) offers\b/g, "$1 offer"],
  [/\b(You|you) carries\b/g, "$1 carry"],
  [/\b(You|you) holds\b/g, "$1 hold"],
  [/\b(You|you) follows\b/g, "$1 follow"],
  [/\b(You|you) gives\b/g, "$1 give"],
  [/\b(You|you) asks\b/g, "$1 ask"],
  [/\b(You|you) sets\b/g, "$1 set"],
  [/\b(You|you) brings\b/g, "$1 bring"],
  [/\b(You|you) leaves\b/g, "$1 leave"],
  [/\b(You|you) changes\b/g, "$1 change"],
  [/\b(You|you) decides\b/g, "$1 decide"],
  [/\b(You|you) prefers\b/g, "$1 prefer"],
  [/\b(You|you) checks\b/g, "$1 check"],
  [/\b(You|you) goes\b/g, "$1 go"],
  [/\b(You|you) trusts\b/g, "$1 trust"],
  [/\b(You|you) takes\b/g, "$1 take"],
  [/\b(You|you) slows\b/g, "$1 slow"],
  [/\b(You|you) speeds\b/g, "$1 speed"],
  [/\b(You|you) cools\b/g, "$1 cool"],
  [/\b(You|you) steps\b/g, "$1 step"],
  [/\b(You|you) pauses\b/g, "$1 pause"],
  [/\b(You|you) reads\b/g, "$1 read"],
  [/\b(You|you) drops\b/g, "$1 drop"],
  [/\b(You|you) names\b/g, "$1 name"],
  [/\b(You|you) picks\b/g, "$1 pick"],
  [/\b(You|you) tells\b/g, "$1 tell"],
  [/\b(You|you) samples\b/g, "$1 sample"],
  [/\b(You|you) loves\b/g, "$1 love"],
  [/\b(You|you) lands\b/g, "$1 land"],
  [/\b(You|you) resets\b/g, "$1 reset"],
  [/\b(You|you) absorbs\b/g, "$1 absorb"],
  [/\b(You|you) tracks\b/g, "$1 track"],
  [/\b(You|you) builds\b/g, "$1 build"],
  [/\b(You|you) guides\b/g, "$1 guide"],
  [/\b(You|you) shuts\b/g, "$1 shut"],
  [/\b(You|you) seeks\b/g, "$1 seek"],
  [/\b(You|you) finds\b/g, "$1 find"],
  [/\b(You|you) knows\b/g, "$1 know"],
  [/\b(You|you) (often|usually|quickly|easily|quietly|already|still|sometimes|never|always|rarely|seldom|naturally|really|genuinely|barely) (is|has|gets|needs|wants|feels|moves|starts|sees|waits|processes|pushes|pulls|speaks|talks|answers|turns|switches|keeps|tends|works|likes|stays|runs|leaps|offers|carries|holds|follows|gives|asks|sets|brings|leaves|changes|decides|prefers|checks|goes|trusts|takes|slows|steps|pauses|reads|drops|names|picks|tells|samples|seeks|finds|knows|absorbs|builds|guides|lands|loves|resets|shuts|tracks|cools|speeds)\b/g, (_m, you: string, adv: string, verb: string) => {
    const fixed =
      verb === "is" ? "are"
      : verb === "has" ? "have"
      : verb === "goes" ? "go"
      : verb === "processes" ? "process"
      : verb === "pushes" ? "push"
      : verb === "switches" ? "switch"
      : verb === "carries" ? "carry"
      : verb.endsWith("s") ? verb.slice(0, -1)
      : verb;
    return `${you} ${adv} ${fixed}`;
  }],
];

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normTypeName(raw: string | null | undefined): string {
  const s = (raw || "").trim();
  const map: Record<string, string> = {
    mg: "Manifesting Generator",
    manifestinggenerator: "Manifesting Generator",
    "manifesting generator": "Manifesting Generator",
    gen: "Generator",
    generator: "Generator",
    man: "Manifestor",
    manifestor: "Manifestor",
    proj: "Projector",
    projector: "Projector",
    ref: "Reflector",
    reflector: "Reflector",
  };
  return map[s.toLowerCase()] || s;
}

export function personalizeEnglishTypes(
  text: string,
  name?: string | null,
  youType?: string | null,
  theyType?: string | null,
): string {
  const cleanName = (name || "").trim();
  const you = normTypeName(youType);
  const they = normTypeName(theyType);
  if (!text || !cleanName || !you || !they) return text;
  let out = text;

  if (you === they) {
    const esc = escapeRe(you);
    out = out.replace(new RegExp(`\\b[Tt]he other ${esc}\\b`, "g"), cleanName);
    out = out.replace(new RegExp(`\\b[Tt]he second ${esc}\\b`, "g"), cleanName);
    return out;
  }

  for (const type of HD_TYPE_ORDER) {
    const role = type === they ? "them" : type === you ? "you" : "";
    if (!role) continue;
    const esc = escapeRe(type);
    out = out.replace(
      new RegExp(`(^|[\\n.;:!?]\\s*|\\s)${esc}:`, "g"),
      (_m, prefix: string) => `${prefix}${role === "you" ? "You" : cleanName}:`,
    );
    out = out.replace(new RegExp(`\\b(The|the) ${esc}\\b`, "g"), (_m, art: string) =>
      role === "you" ? (art === "The" ? "You" : "you") : cleanName,
    );
  }

  for (const [re, rep] of EN_YOU_VERBS) {
    out = typeof rep === "string" ? out.replace(re, rep) : out.replace(re, rep);
  }
  return out;
}

export function personalizeDutchTypes(
  text: string,
  name?: string | null,
  youType?: string | null,
  theyType?: string | null,
): string {
  const cleanName = (name || "").trim();
  const you = normTypeName(youType);
  const they = normTypeName(theyType);
  if (!text || !cleanName || !you || !they) return text;
  let out = text;

  if (you === they) {
    const esc = escapeRe(you);
    return out.replace(new RegExp(`\\b[Dd]e andere ${esc}\\b`, "g"), cleanName);
  }

  for (const type of HD_TYPE_ORDER) {
    const role = type === they ? "them" : type === you ? "you" : "";
    if (!role) continue;
    const esc = escapeRe(type);
    out = out.replace(
      new RegExp(`(^|[\\n.;:!?]\\s*|\\s)${esc}:`, "g"),
      (_m, prefix: string) => `${prefix}${role === "you" ? "Jij" : cleanName}:`,
    );
    out = out.replace(new RegExp(`\\b(De|de) ${esc}\\b`, "g"), (_m, art: string) =>
      role === "you" ? (art === "De" ? "Jij" : "jij") : cleanName,
    );
  }

  const objBeforeJij =
    /\b(voor|met|van|aan|op|naar|bij|tegen|naast|achter|rond|tussen|over|door|zonder|geeft|vraagt|helpt|laat|houdt|ziet|kent|trekt|duwt|raakt|maakt|brengt|leert|herinnert)\s+jij\b/gi;
  return out
    .replace(objBeforeJij, "$1 jou")
    .replace(/\bJij is\b/g, "Jij bent")
    .replace(/\bjij is\b/g, "jij bent")
    .replace(/\bJij heeft\b/g, "Jij hebt")
    .replace(/\bjij heeft\b/g, "jij hebt")
    .replace(/\bJij wil\b/g, "Jij wilt")
    .replace(/\bjij wil\b/g, "jij wilt")
    .replace(/\bIs jij\b/g, "Ben jij")
    .replace(/\bis jij\b/g, "ben jij")
    .replace(/\bHeeft jij\b/g, "Heb jij")
    .replace(/\bheeft jij\b/g, "heb jij")
    .replace(/\b([Jj]ij\b[^.!?\n;]*?)\bzichzelf\b/g, "$1jezelf")
    .replace(/\b([Jj]ij\b[^.!?\n;]*?)\bzich\b/g, "$1je");
}

function personalizeText(
  locale: string,
  text: string,
  opts?: { name?: string | null; youType?: string | null; theyType?: string | null },
): string {
  if (!opts?.name) return text;
  return isDutch(locale)
    ? personalizeDutchTypes(text, opts.name, opts.youType, opts.theyType)
    : personalizeEnglishTypes(text, opts.name, opts.youType, opts.theyType);
}

/** Remove duplicate leading sentence when the title is rendered separately above the body. */
export function stripDuplicateLead(title: string, body: string): string {
  const cleanTitle = (title || "").trim().replace(/[.]+$/, "");
  const cleanBody = (body || "").trim();
  if (!cleanTitle || !cleanBody) return cleanBody;
  const escaped = escapeRe(cleanTitle);
  const re = new RegExp(`^${escaped}[.!?]?\\s*`, "i");
  const stripped = cleanBody.replace(re, "").trim();
  return stripped || cleanBody;
}

// ---------------------------------------------------------------------------
// Playbook ledes, focus hints, and card titles
// ---------------------------------------------------------------------------

const PLAYBOOK_CARD_TITLES: Record<string, LocalizedPair> = {
  somatic_playbook: { en: "Daily rhythm", nl: "Dagelijks ritme" },
  power_dynamics: { en: "Where pace pulls", nl: "Waar tempo wringt" },
  circuit_bridge: { en: "How you wire together", nl: "Hoe jullie schakelen" },
  spark_glue: { en: "Spark & steady ground", nl: "Vonk en vaste grond" },
};

const PLAYBOOK_LEDES: Record<string, LocalizedPair> = {
  "soul.read.lede.magnetic_alchemy.life": {
    en: "Strong chemistry here. Go slow on big calls and take solo space after intense time.",
    nl: "Sterke chemie hier. Wacht met grote keuzes en neem solotijd na intense momenten.",
  },
  "soul.read.lede.integrated_flow.life": {
    en: "You often move as one. Keep a clear sense of what is yours and protect solo time.",
    nl: "Jullie bewegen vaak als één geheel. Bewaak wat van jou is en plan tijd apart.",
  },
  "soul.read.lede.harmonic_sanctuary.life": {
    en: "An easy, low-friction bond. Enjoy the comfort and speak small needs early.",
    nl: "Een rustige band met weinig wrijving. Geniet ervan en benoem kleine wensen op tijd.",
  },
  "soul.read.lede.catalytic_growth.life": {
    en: "You push each other to grow and sometimes clash. Name friction early and leave room to rest.",
    nl: "Jullie laten elkaar groeien en botsen soms. Benoem wrijving vroeg en gun elkaar rust.",
  },
  "soul.read.lede.spacious_explorers.life": {
    en: "This bond thrives on breathing room. Build closeness around choice, not constant closeness.",
    nl: "Deze band bloeit met ruimte. Bouw nabijheid rond keuze, niet rond altijd samen zijn.",
  },
  "soul.read.focusHint.life": {
    en: "Start with pace and closeness",
    nl: "Begin bij tempo en nabijheid",
  },
};

export function resolvePlaybookCardTitle(
  locale: string,
  cardId: string,
  _part: CopyPart | null | undefined,
  fallback: string,
): string {
  const entry = PLAYBOOK_CARD_TITLES[cardId];
  return entry ? pick(locale, entry) : fallback;
}

const PLAYBOOK_PERSON_LEDES: Record<string, LocalizedPair> = {
  "soul.read.lede.magnetic_alchemy.life": {
    en: "High spark and momentum here. Go slow on big calls and take solo space after intense time.",
    nl: "Veel vonk en vaart hier. Wacht met grote keuzes en neem solotijd na intense momenten.",
  },
};

export function resolvePlaybookLede(
  locale: string,
  part: CopyPart | null | undefined,
  fallback: string,
  isPartner = true,
): string {
  const key = part?.key;
  if (key && !isPartner && PLAYBOOK_PERSON_LEDES[key]) {
    return pick(locale, PLAYBOOK_PERSON_LEDES[key]);
  }
  if (key && PLAYBOOK_LEDES[key]) {
    return pick(locale, PLAYBOOK_LEDES[key]);
  }
  return fallback;
}

// ---------------------------------------------------------------------------
// Playbook blocks (all 37 soul.read.block.* keys)
// ---------------------------------------------------------------------------

const PLAYBOOK_BLOCKS: Record<string, LocalizedBlock> = {
  // --- Circuit bridge (7 keys) ---
  "soul.read.block.mentalStructuring.body.self": {
    headline: { en: "Clarity bridge", nl: "Helderheidsbrug" },
    summary: {
      en: "You help turn their loose thoughts into clear words you can both use.",
      nl: "Jij helpt hun losse gedachten omzetten in heldere woorden voor jullie allebei.",
    },
    action: {
      en: "End deep talks by naming one decision and one open question.",
      nl: "Sluit diepe gesprekken af met één besluit en één open vraag.",
    },
    actionKind: "habit",
  },
  "soul.read.block.mentalStructuring.body.friend": {
    headline: { en: "Clarity bridge", nl: "Helderheidsbrug" },
    summary: {
      en: "They help turn your swirling thoughts into clear language and a next step.",
      nl: "De ander helpt jouw drukke gedachten omzetten in duidelijke taal en een volgende stap.",
    },
    action: {
      en: "After talking, ask them to reflect one decision and one open question.",
      nl: "Vraag na een gesprek om een besluit en een open vraag te spiegelen.",
    },
    actionKind: "habit",
  },
  "soul.read.block.mentalStructuring.body.together": {
    headline: { en: "Clarity bridge", nl: "Helderheidsbrug" },
    summary: {
      en: "Together you turn foggy ideas into clear plans neither mind finds alone.",
      nl: "Samen maken jullie van vage ideeën heldere plannen die je alleen niet ziet.",
    },
    action: {
      en: "Write down one decision and one open question before you wrap up.",
      nl: "Schrijf voordat je afrondt één besluit en één open vraag op.",
    },
    actionKind: "habit",
  },
  "soul.read.block.kineticExecution.body": {
    headline: { en: "Idea to action", nl: "Van idee naar actie" },
    summary: {
      en: "Together, good ideas quickly turn into real moves instead of staying theoretical.",
      nl: "Samen worden goede ideeën snel echte stappen in plaats van alleen plannen.",
    },
    action: {
      en: "When an idea clicks, test one 15-minute step the same day.",
      nl: "Slaat een idee aan? Probeer diezelfde dag een stap van 15 minuten.",
    },
    actionKind: "habit",
  },
  "soul.read.block.trueNorthLock.body": {
    headline: { en: "Shared direction", nl: "Gedeelde richting" },
    summary: {
      en: "You create a steady sense of direction together that neither holds solo.",
      nl: "Samen voelen jullie een duidelijke richting die geen van beiden alleen heeft.",
    },
    action: {
      en: "Once a week, each name one top priority and check your calendar.",
      nl: "Noem elke week allebei één prioriteit en check of jullie agenda daarop aansluit.",
    },
    actionKind: "habit",
  },
  "soul.read.block.splitSingleFlow.body": {
    headline: { en: "Two parts, one flow", nl: "Twee delen, één stroom" },
    summary: {
      en: "Separately you feel split; together things click fast and decisions move smoothly.",
      nl: "Apart voel je soms een splitsing; samen valt alles snel op zijn plek.",
    },
    action: {
      en: "Take brief solo breaks after long days so both nervous systems reset.",
      nl: "Neem korte solopauzes na lange dagen zodat je allebei weer reset.",
    },
    actionKind: "habit",
  },
  "soul.read.block.quietWiring.body": {
    headline: { en: "Quiet wiring", nl: "Rustige bedrading" },
    summary: {
      en: "No dramatic bridge lights up here, so connection comes from choice, not friction.",
      nl: "Hier staat geen felle brug aan; verbinding groeit door keuze, niet door druk.",
    },
    action: {
      en: "Design shared rituals instead of waiting for energy to click automatically.",
      nl: "Kies bewuste rituelen in plaats van wachten tot het vanzelf vonkt.",
    },
    actionKind: "habit",
  },

  // --- Spark & steady ground (4 keys) ---
  "soul.read.block.spark.body": {
    headline: { en: "Spark", nl: "Vonk" },
    summary: {
      en: "You complete channels neither holds alone. Chemistry feels bright, fast, and alive.",
      nl: "Jullie maken samen kanalen compleet. De dynamiek voelt helder, snel en levendig.",
    },
    action: {
      en: "Keep big decisions short during high intensity and schedule solo recovery.",
      nl: "Houd grote keuzes kort op piekmomenten en plan daarna solorust.",
    },
    actionKind: "try",
  },
  "soul.read.block.bedrock.body": {
    headline: { en: "Steady ground", nl: "Vaste grond" },
    summary: {
      en: "Shared channels bring familiar rhythm, ease, and steady trust without constant talking.",
      nl: "Gedeelde kanalen geven een vertrouwd ritme, rust en vanzelfsprekend vertrouwen.",
    },
    action: {
      en: "Voice small preferences early so ease does not turn into silent assumptions.",
      nl: "Spreek kleine voorkeuren vroeg uit, zodat gemak geen aanname wordt.",
    },
    actionKind: "try",
  },
  "soul.read.block.dominance.body": {
    headline: { en: "Solo gifts", nl: "Eigen sterktes" },
    summary: {
      en: "One of you runs these channels steadily, offering reliable focus the other can lean on.",
      nl: "Eén van jullie draagt deze kanalen vast, als rustige basis voor de ander.",
    },
    action: {
      en: "Appreciate the gift while letting each person keep their own decisions.",
      nl: "Waardeer die kracht, maar laat ieder zijn eigen keuzes houden.",
    },
    actionKind: "try",
  },
  "soul.read.block.quietField.body": {
    headline: { en: "Calm field", nl: "Kalm veld" },
    summary: {
      en: "Few headline chemistry wires here. Your bond grows steadily through chosen routines.",
      nl: "Op papier is de lading rustig. Jullie band groeit door bewust gekozen ritme.",
    },
    action: {
      en: "Anchor connection with simple habits like shared meals, walks, or check-ins.",
      nl: "Bouw verbinding met simpele rituelen zoals samen eten, wandelen of inchecken.",
    },
    actionKind: "try",
  },

  // --- Power dynamics / Where pace pulls (19 keys) ---
  "soul.read.block.concentrationTuning.body.self": {
    headline: { en: "Focus pace", nl: "Focustempo" },
    summary: {
      en: "You hold steady focus under pressure. They may feel shut out when you dive deep.",
      nl: "Jij houdt vaste focus onder druk. De ander kan zich buitengesloten voelen als je diep duikt.",
    },
    action: {
      en: "State your focus window upfront and name one interruption that is always okay.",
      nl: "Zeg vooraf hoe lang je focust en welke onderbreking altijd mag.",
    },
    actionKind: "try",
  },
  "soul.read.block.concentrationTuning.body.friend": {
    headline: { en: "Focus pace", nl: "Focustempo" },
    summary: {
      en: "They hold steady focus under pressure. You may feel restless or behind when they lock in.",
      nl: "De ander houdt vaste focus onder druk. Jij voelt je soms onrustig bij die diepe concentratie.",
    },
    action: {
      en: "Ask how long they need heads-down and name one check-in you need.",
      nl: "Vraag hoe lang diegene ongestoord werkt en spreek een rustig moment af om weer bij te praten.",
    },
    actionKind: "try",
  },
  "soul.read.block.explorationTuning.body.self": {
    headline: { en: "Adventure pace", nl: "Avonturentempo" },
    summary: {
      en: "You follow new paths readily. They may feel pulled along or left watching.",
      nl: "Jij kiest snel nieuwe paden. De ander kan zich meegesleurd of buitengesloten voelen.",
    },
    action: {
      en: "Check for a clear yes before booking plans, and clarify solo versus shared.",
      nl: "Vraag om een duidelijk ja voor je boekt, en noem of het solo of samen is.",
    },
    actionKind: "try",
  },
  "soul.read.block.explorationTuning.body.friend": {
    headline: { en: "Adventure pace", nl: "Avonturentempo" },
    summary: {
      en: "They move quickly onto new paths. You may feel rushed or sidelined.",
      nl: "De ander stapt snel een nieuw pad op. Jij voelt je soms opgejaagd of buitenspel.",
    },
    action: {
      en: "Give a clear yes, maybe, or not today before plans lock in.",
      nl: "Geef een duidelijk ja, misschien of vandaag niet voordat iets vaststaat.",
    },
    actionKind: "try",
  },
  "soul.read.block.synthesisTuning.body.self": {
    headline: { en: "Needs & fairness", nl: "Behoeften en eerlijkheid" },
    summary: {
      en: "You track fairness and belonging steadily. They feel the mood shift without the full signal.",
      nl: "Jij voelt eerlijkheid en erbij horen scherp aan. De ander vangt vooral de sfeer op.",
    },
    action: {
      en: "Wait for calm, then name the simple need instead of changing the rules fast.",
      nl: "Wacht tot je kalm bent en noem de basisbehoefte voor je regels aanpast.",
    },
    actionKind: "try",
  },
  "soul.read.block.synthesisTuning.body.friend": {
    headline: { en: "Needs & fairness", nl: "Behoeften en eerlijkheid" },
    summary: {
      en: "They feel fairness and belonging strongly. Changes in rules can catch you off guard.",
      nl: "De ander voelt eerlijkheid en erbij horen sterk. Nieuwe afspraken voelen soms ineens plotseling.",
    },
    action: {
      en: "Hear rule talk as a need first, then pause until feelings settle.",
      nl: "Hoor een gesprek over afspraken eerst als een behoefte en pauzeer tot de emotie zakt.",
    },
    actionKind: "try",
  },
  "soul.read.block.structuringTuning.body.self": {
    headline: { en: "Insight timing", nl: "Timing van inzicht" },
    summary: {
      en: "Your insights land sharp once shaped. Rushed phrasing can sound odd to them.",
      nl: "Jouw inzichten komen het sterkst binnen als ze eerst mogen rijpen. Te snel gedeeld klinken ze soms vreemd.",
    },
    action: {
      en: "Boil a big idea into one sentence before pitching, then ask if it landed.",
      nl: "Vat een groot idee in één zin samen en check of het landt.",
    },
    actionKind: "try",
  },
  "soul.read.block.structuringTuning.body.friend": {
    headline: { en: "Insight timing", nl: "Timing van inzicht" },
    summary: {
      en: "Their breakthroughs need a beat to take shape before they sound clear.",
      nl: "Hun doorbraken hebben even tijd nodig om helder te klinken.",
    },
    action: {
      en: "Ask for one headline sentence first before debating the idea.",
      nl: "Vraag eerst om een kernzin voordat je over het idee gaat sparren.",
    },
    actionKind: "try",
  },
  "soul.read.block.purposeTenacityTuning.body.self": {
    headline: { en: "Choosing battles", nl: "Strijd kiezen" },
    summary: {
      en: "You carry stubborn grit for real purpose. They may feel tension without seeing the why.",
      nl: "Jij hebt doorzettingskracht voor wat telt. De ander voelt soms druk zonder het waarom te kennen.",
    },
    action: {
      en: "Check if a fight serves real purpose, and share the why before pushing.",
      nl: "Check of een strijd echt zin heeft en deel het waarom voor je doordrukt.",
    },
    actionKind: "try",
  },
  "soul.read.block.purposeTenacityTuning.body.friend": {
    headline: { en: "Choosing battles", nl: "Strijd kiezen" },
    summary: {
      en: "They bring strong grit to challenges. You may feel pulled into a fight that is not yours.",
      nl: "De ander brengt veel vechtlust mee. Jij voelt soms druk om een strijd over te nemen.",
    },
    action: {
      en: "Ask whether a battle truly matters to them before stepping in.",
      nl: "Vraag eerst of deze strijd echt belangrijk is voordat je meedoet.",
    },
    actionKind: "try",
  },
  "soul.read.block.transformationTuning.body.self": {
    headline: { en: "Ambition & stability", nl: "Ambitie en rust" },
    summary: {
      en: "You balance drive with instinct for what lasts. They may feel the climb as strain.",
      nl: "Jij balanceert ambitie met gevoel voor wat houdbaar is. De ander voelt soms vooral de haast.",
    },
    action: {
      en: "Before a big leap, ask what stability they need while you build.",
      nl: "Vraag vóór een grote stap welke zekerheid de ander nodig heeft terwijl jij bouwt.",
    },
    actionKind: "try",
  },
  "soul.read.block.transformationTuning.body.friend": {
    headline: { en: "Ambition & stability", nl: "Ambitie en rust" },
    summary: {
      en: "They push toward growth with instinct. You may sense momentum without the inner gauge.",
      nl: "De ander stuurt sterk op groei. Jij voelt de druk zonder die innerlijke rem.",
    },
    action: {
      en: "Name the stability you need before backing their next big move.",
      nl: "Benoem welke basis jij nodig hebt voordat je meegaat in die volgende stap.",
    },
    actionKind: "try",
  },
  "soul.read.block.communityTuning.body.self": {
    headline: { en: "Agreements & loyalty", nl: "Afspraken en loyaliteit" },
    summary: {
      en: "You sense fair exchange strongly. Unspoken expectations can create quiet tension.",
      nl: "Jij voelt scherp aan of geven en nemen eerlijk blijft. Ongeschreven afspraken geven snel stille spanning.",
    },
    action: {
      en: "Put time, money, and care deals into plain words before resentment builds.",
      nl: "Maak afspraken over tijd, geld en zorg concreet voordat ergernis groeit.",
    },
    actionKind: "try",
  },
  "soul.read.block.communityTuning.body.friend": {
    headline: { en: "Agreements & loyalty", nl: "Afspraken en loyaliteit" },
    summary: {
      en: "They care deeply about fair give-and-take. Guessing their expectations adds friction.",
      nl: "De ander hecht sterk aan eerlijk geven en nemen. Raden naar verwachtingen geeft wrijving.",
    },
    action: {
      en: "Ask what fair exchange looks like to them and renegotiate out loud.",
      nl: "Vraag wat voor de ander eerlijk voelt en stel afspraken hardop bij.",
    },
    actionKind: "try",
  },
  "soul.read.block.desireImaginationTuning.body.self": {
    headline: { en: "Desire & pace", nl: "Verlangen en tempo" },
    summary: {
      en: "You feel big hunger for new experiences. They may feel rushed into your next spark.",
      nl: "Jij voelt sterk verlangen naar iets nieuws. De ander voelt zich soms meegetrokken.",
    },
    action: {
      en: "Share whether a craving is a daydream or a real invitation to plan.",
      nl: "Zeg of een wens een dagdroom is of een echte uitnodiging om te plannen.",
    },
    actionKind: "try",
  },
  "soul.read.block.desireImaginationTuning.body.friend": {
    headline: { en: "Desire & pace", nl: "Verlangen en tempo" },
    summary: {
      en: "Their longing for new chapters moves in waves. Not every wish needs instant action.",
      nl: "Hun verlangen naar nieuwe hoofdstukken komt in golven. Niet elke wens vraagt actie.",
    },
    action: {
      en: "Listen with warmth first and wait before reorganizing your week.",
      nl: "Luister eerst met aandacht en wacht even voor je de week omgooit.",
    },
    actionKind: "try",
  },
  "soul.read.block.channelTuning.body.self": {
    headline: { en: "{channel} pace", nl: "Tempo van {channel}" },
    summary: {
      en: "You hold all of {channel}; they hold one gate and feel its pull less steadily.",
      nl: "Jij draagt heel {channel}; de ander heeft alleen een poort en voelt dat minder constant.",
    },
    action: {
      en: "Slow down to check whether their yes matches yours before committing.",
      nl: "Vertraag en check of hun ja klopt met dat van jou voor je vastlegt.",
    },
    actionKind: "try",
  },
  "soul.read.block.channelTuning.body.friend": {
    headline: { en: "{channel} pace", nl: "Tempo van {channel}" },
    summary: {
      en: "They hold all of {channel}; you hold one gate and can feel swept along.",
      nl: "De ander draagt heel {channel}; jij hebt alleen een poort en voelt je soms meegetrokken.",
    },
    action: {
      en: "Pause and check your own pace before matching theirs.",
      nl: "Pauzeer en voel je eigen tempo voordat je dat van hen overneemt.",
    },
    actionKind: "try",
  },
  "soul.read.block.steadyThermostats.body": {
    headline: { en: "Even pace", nl: "Gelijkmatig tempo" },
    summary: {
      en: "No compromise channels here, so fewer built-in thermostat clashes over who sets the pace.",
      nl: "Geen groeikanalen hier, dus minder ingebouwde botsingen over wie het tempo bepaalt.",
    },
    action: {
      en: "Still check in after busy weeks so quiet fatigue does not stack up.",
      nl: "Check toch in na drukke weken zodat stille vermoeidheid niet opstapelt.",
    },
    actionKind: "try",
  },

  // --- Somatic / Daily rhythm (7 keys) ---
  "soul.read.block.sacralAuraHygiene.body.named": {
    headline: { en: "Energy wind-down", nl: "Energie afbouwen" },
    summary: {
      en: "You & {name} share uneven battery energy. Long days together can quietly overcharge the non-Sacral.",
      nl: "Jij en {name} hebben een ander energietempo. Lange dagen samen kunnen voor de niet-Sacraal te vol worden.",
    },
    action: {
      en: "Take 30 to 60 minutes solo before sleep after big days together.",
      nl: "Neem 30 tot 60 minuten solotijd voor het slapen na volle dagen samen.",
    },
    actionKind: "habit",
  },
  "soul.read.block.sacralAuraHygiene.body.nameless": {
    headline: { en: "Energy wind-down", nl: "Energie afbouwen" },
    summary: {
      en: "One of you runs steady Sacral battery; the other needs quiet time to discharge it.",
      nl: "Een van jullie heeft vaste Sacrale energie; de ander moet die rustig laten zakken.",
    },
    action: {
      en: "Take 30 to 60 minutes solo before sleep after big days together.",
      nl: "Neem 30 tot 60 minuten solotijd voor het slapen na volle dagen samen.",
    },
    actionKind: "habit",
  },
  "soul.read.block.profileResonance.body.6_2_5_1": {
    headline: { en: "Profile match ({profile_a} + {profile_b})", nl: "Profielmatch ({profile_a} + {profile_b})" },
    summary: {
      en: "People often expect the 5/1 to step in and fix things, which can get heavy. The 6/2 naturally looks past those projections to who they really are. Keeping invitations clear and honest turns that clarity into real trust.",
      nl: "Mensen verwachten vaak dat een 5/1 alles oplost, wat zwaar kan worden. De 6/2 kijkt vanzelf door die projecties heen naar wie iemand echt is. Heldere, eerlijke uitnodigingen maken van die scherpe blik echt vertrouwen.",
    },
    action: {
      en: "Before advising, ask: \"Do you want my take right now?\"",
      nl: "Vraag voor je adviseert: \"Wil je nu mijn blik horen?\"",
    },
    actionKind: "habit",
  },
  "soul.read.block.profileResonance.body.generic": {
    headline: { en: "Social bandwidth ({profile_a} + {profile_b})", nl: "Sociale ruimte ({profile_a} + {profile_b})" },
    summary: {
      en: "Your profiles recharge differently. Solo needs are design, not distance.",
      nl: "Jullie profielen laden anders op. Solotijd hoort bij jullie ontwerp en is geen afstand.",
    },
    action: {
      en: "Share whether you need solo time, quiet company, or social time this week.",
      nl: "Zeg aan het begin van de week of je solo, rustig samen of sociaal wilt.",
    },
    actionKind: "habit",
  },
  "soul.read.block.doubleEmotional.body": {
    headline: { en: "Two emotional waves", nl: "Twee emotionele golven" },
    summary: {
      en: "Highs and lows can amplify together. A hard mood feels truer than it is.",
      nl: "Pieken en dalen versterken elkaar snel. Een zwaar moment voelt definitiever dan het is.",
    },
    action: {
      en: "Sleep on big decisions and choose comfort over problem-solving in a low.",
      nl: "Slaap over grote keuzes en kies in een dal voor rust boven oplossen.",
    },
    actionKind: "habit",
  },
  "soul.read.block.doubleEmotional.body.withExtras": {
    headline: { en: "Two emotional waves", nl: "Twee emotionele golven" },
    summary: {
      en: "Highs and lows amplify together, especially around {extras}.",
      nl: "Pieken en dalen versterken elkaar, vooral rond {extras}.",
    },
    action: {
      en: "Sleep on big decisions and choose comfort over problem-solving in a low.",
      nl: "Slaap over grote keuzes en kies in een dal voor rust boven oplossen.",
    },
    actionKind: "habit",
  },
  "soul.read.block.easyPacing.body": {
    headline: { en: "Easy pace", nl: "Rustig tempo" },
    summary: {
      en: "Few built-in speed clashes here, so quiet tiredness can sneak up unannounced.",
      nl: "Weinig ingebouwde tempobotsingen hier, waardoor stille moeheid soms ongemerkt oploopt.",
    },
    action: {
      en: "Book short solo recovery after intense weeks even when you feel fine.",
      nl: "Plan na drukke weken toch korte solorust, ook als je je goed voelt.",
    },
    actionKind: "habit",
  },
};

function extractTagsFromBlock(locale: string, blk: SoulCardBlock, rawBody: string): string[] {
  const params = blk.body_part?.params;
  if (params?.channel_ids) {
    const ids = String(params.channel_ids)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const holders = params.holders != null ? String(params.holders).split(",") : [];
    return ids.map((id, idx) => {
      const gates = id
        .split("-")
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isFinite(n));
      const label = resolveSoulChannelNickname(locale, gates.length >= 2 ? gates : id, id);
      const holder = holders[idx]?.trim();
      const ownerPrefix =
        holder === "self"
          ? isDutch(locale)
            ? "Jij: "
            : "You: "
          : holder === "friend"
            ? isDutch(locale)
              ? "De ander: "
              : "Them: "
            : "";
      return label && label !== id ? `${ownerPrefix}${label} (${id})` : `${ownerPrefix}${id}`;
    });
  }

  const citeMatch = rawBody.match(/(?:^|\n)(?:Channels|Kanalen|On this pair|Bij dit paar):\s*(.+)$/i);
  if (citeMatch) {
    return citeMatch[1]
      .split(",")
      .map((s) => s.trim().replace(/\.$/, ""))
      .filter(Boolean);
  }
  return [];
}

function formatExtrasForLocale(locale: string, raw: unknown): string {
  const labels: Record<string, LocalizedPair> = {
    shared1949: { en: "19-49 comfort", nl: "19-49 zorg" },
    shared596: { en: "59-6 closeness", nl: "59-6 nabijheid" },
    desire3041: { en: "30-41 desire waves", nl: "30-41 verlangensgolven" },
  };
  return String(raw || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => (labels[id] ? pick(locale, labels[id]) : id))
    .join(", ");
}

/** Fallback splitter for any unmapped future backend Playbook block. */
export function splitFallbackPlaybookBody(
  headline: string,
  rawBody: string,
): PlaybookBlockView {
  const tags: string[] = [];
  let text = (rawBody || "").trim();

  text = text.replace(
    /\n*(?:Channels|Kanalen|On this pair|Bij dit paar):\s*([^\n]+)$/i,
    (_m, list: string) => {
      for (const item of list.split(",")) {
        const clean = item.trim().replace(/\.$/, "");
        if (clean) tags.push(clean);
      }
      return "";
    },
  ).trim();

  let action: string | undefined;
  let actionKind: "try" | "habit" | undefined;

  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  let summary = paras.join(" ");

  const actionMatch = summary.match(
    /(?:^|\s)(Habit|Gewoonte|What to do|Wat te doen):\s*([\s\S]+)$/i,
  );
  if (actionMatch) {
    const cue = actionMatch[1].toLowerCase();
    actionKind = cue === "habit" || cue === "gewoonte" ? "habit" : "try";
    action = actionMatch[2].trim();
    summary = summary.slice(0, actionMatch.index).trim();
  }

  return {
    headline: (headline || "").trim(),
    summary,
    ...(action ? { action, actionKind } : {}),
    ...(tags.length ? { tags } : {}),
  };
}

export function resolvePlaybookBlock(
  locale: string,
  blk: SoulCardBlock,
  fallbackHeadline: string,
  fallbackBody: string,
): PlaybookBlockView {
  const key = blk.body_part?.key;
  const entry = key ? PLAYBOOK_BLOCKS[key] : undefined;
  const tags = extractTagsFromBlock(locale, blk, fallbackBody);

  if (!entry) {
    const parsed = splitFallbackPlaybookBody(fallbackHeadline, fallbackBody);
    return tags.length && !parsed.tags?.length ? { ...parsed, tags } : parsed;
  }

  const rawParams: Params = { ...(blk.body_part?.params || {}) };
  if (rawParams.channel_id && !rawParams.channel) {
    rawParams.channel = resolveSoulChannelNickname(locale, String(rawParams.channel_id), String(rawParams.channel_id));
  } else if (rawParams.channel && /^\d/.test(String(rawParams.channel))) {
    rawParams.channel = resolveSoulChannelNickname(locale, String(rawParams.channel), String(rawParams.channel));
  }
  if (rawParams.extras) {
    rawParams.extras = formatExtrasForLocale(locale, rawParams.extras);
  }
  if (blk.headline_part?.params) {
    for (const [k, v] of Object.entries(blk.headline_part.params)) {
      if (rawParams[k] == null && v != null) rawParams[k] = v;
    }
  }

  const headline = interpolate(pick(locale, entry.headline), rawParams);
  const summary = interpolate(pick(locale, entry.summary), rawParams);
  const action = entry.action ? interpolate(pick(locale, entry.action), rawParams) : undefined;

  return {
    headline,
    summary,
    ...(action ? { action, actionKind: entry.actionKind || "try" } : {}),
    ...(tags.length ? { tags } : {}),
  };
}

// ---------------------------------------------------------------------------
// Love tab concise rewrites (EN + NL)
// ---------------------------------------------------------------------------

const LOVE_TEXT_BANK: Record<string, LocalizedPair> = {
  // --- howYouLove (10 keys) ---
  "soul.read.howYouLove.generator.named": {
    en: "You show love by showing up for what excites you. {name} feels safe when your yes and no are honest.",
    nl: "Je toont liefde door vol te gaan voor wat je blij maakt. {name} vertrouwt je eerlijke ja en nee.",
  },
  "soul.read.howYouLove.generator.nameless": {
    en: "You show love by showing up for what excites you. They feel safe when your yes and no are honest.",
    nl: "Je toont liefde door vol te gaan voor wat je blij maakt. De ander vertrouwt op je eerlijke ja en nee.",
  },
  "soul.read.howYouLove.manifesting_generator.named": {
    en: "You love by following lively sparks and pivoting fast. {name} feels close when you narrate the turn.",
    nl: "Je toont liefde door meerdere vonken te volgen. {name} blijft dichtbij als je een koerswijziging even noemt.",
  },
  "soul.read.howYouLove.manifesting_generator.nameless": {
    en: "You love by following lively sparks and pivoting fast. They feel close when you narrate the turn.",
    nl: "Je toont liefde door meerdere vonken te volgen. De ander blijft dichtbij als je een koerswijziging even noemt.",
  },
  "soul.read.howYouLove.manifestor.named": {
    en: "You love by starting things that move life forward. A quick heads-up makes {name} feel included.",
    nl: "Je toont liefde door dingen in beweging te zetten. Een kort seintje vooraf geeft {name} rust.",
  },
  "soul.read.howYouLove.manifestor.nameless": {
    en: "You love by starting things that move life forward. A quick heads-up makes them feel included.",
    nl: "Je toont liefde door dingen in beweging te zetten. Een kort seintje vooraf geeft de ander rust.",
  },
  "soul.read.howYouLove.projector.named": {
    en: "You love by seeing {name} clearly. Your care lands best when they invite your perspective first.",
    nl: "Je toont liefde door {name} scherp te zien. Jouw zorg landt het best na een open uitnodiging.",
  },
  "soul.read.howYouLove.projector.nameless": {
    en: "You love by seeing them clearly. Your care lands best when they invite your perspective first.",
    nl: "Je toont liefde door de ander scherp te zien. Jouw zorg landt het best na een open uitnodiging.",
  },
  "soul.read.howYouLove.reflector.named": {
    en: "You love by reflecting the life you share honestly. You thrive when {name} gives you time and calm space.",
    nl: "Je toont liefde door jullie leven eerlijk te spiegelen. Je bloeit als {name} je tijd en rust geeft.",
  },
  "soul.read.howYouLove.reflector.nameless": {
    en: "You love by reflecting the life you share honestly. You thrive when they give you time and calm space.",
    nl: "Je toont liefde door jullie leven eerlijk te spiegelen. Je bloeit als de ander je tijd en rust geeft.",
  },

  // --- howTheyLove (10 keys) ---
  "soul.read.howTheyLove.generator.named": {
    en: "{name} loves by putting steady energy into what lights them up. You feel cared for when their yes is real.",
    nl: "{name} toont liefde door volle inzet waar een ja zit. Jij voelt die warmte zodra het ja van {name} echt is.",
  },
  "soul.read.howTheyLove.generator.nameless": {
    en: "They love by putting steady energy into what lights them up. You feel cared for when their yes is real.",
    nl: "De ander toont liefde door volle inzet waar een ja zit. Jij voelt die warmte zodra dat ja echt is.",
  },
  "soul.read.howTheyLove.manifesting_generator.named": {
    en: "{name} loves by chasing real sparks and switching gears quickly. You feel close when they share the pivot.",
    nl: "{name} toont liefde met vaart en frisse wendingen. Jij voelt nabijheid als {name} je meeneemt in elke draai.",
  },
  "soul.read.howTheyLove.manifesting_generator.nameless": {
    en: "They love by chasing real sparks and switching gears quickly. You feel close when they share the pivot.",
    nl: "De ander toont liefde met vaart en frisse wendingen. Jij voelt nabijheid als je wordt meegenomen in elke draai.",
  },
  "soul.read.howTheyLove.manifestor.named": {
    en: "{name} loves by initiating new chapters. You feel respected when they tell you before leaping.",
    nl: "{name} toont liefde door iets nieuws te starten. Jij voelt respect als {name} het je eerst even laat weten.",
  },
  "soul.read.howTheyLove.manifestor.nameless": {
    en: "They love by initiating new chapters. You feel respected when they tell you before leaping.",
    nl: "De ander toont liefde door iets nieuws te starten. Jij voelt respect als je het eerst even hoort.",
  },
  "soul.read.howTheyLove.projector.named": {
    en: "{name} loves by noticing what matters most for you. Ask for their view and let them rest.",
    nl: "{name} toont liefde door precies te zien wat klopt voor jou. Vraag om die blik en gun {name} rust.",
  },
  "soul.read.howTheyLove.projector.nameless": {
    en: "They love by noticing what matters most for you. Ask for their view and let them rest.",
    nl: "De ander toont liefde door precies te zien wat klopt voor jou. Vraag om die blik en gun de ander rust.",
  },
  "soul.read.howTheyLove.reflector.named": {
    en: "{name} loves by mirroring your shared world with honesty. Give them calm space and unhurried time.",
    nl: "{name} toont liefde door jullie wereld helder te spiegelen. Geef rustige ruimte en tijd zonder haast.",
  },
  "soul.read.howTheyLove.reflector.nameless": {
    en: "They love by mirroring your shared world with honesty. Give them calm space and unhurried time.",
    nl: "De ander toont liefde door jullie wereld helder te spiegelen. Geef rustige ruimte en tijd zonder haast.",
  },

  // --- Throat voice notes (4 keys) ---
  "soul.read.communicate.throat.you_open_they_defined.body": {
    en: "Their words can feel final. Repeat what you heard before you agree.",
    nl: "Hun woorden kunnen definitief klinken. Herhaal eerst wat je hoorde voor je ja zegt.",
  },
  "soul.read.communicate.throat.you_defined_they_open.body": {
    en: "Your casual ideas can sound settled to them. Flag drafts out loud.",
    nl: "Jouw losse ideeën klinken voor hen soms al vast. Noem dat je nog hardop denkt.",
  },
  "soul.read.communicate.throat.both_defined.body": {
    en: "Both voices carry weight. Take turns with a clear \"your turn\" pause.",
    nl: "Beide stemmen wegen zwaar. Wissel af met een duidelijke \"jouw beurt\"-pauze.",
  },
  "soul.read.communicate.throat.both_open.body": {
    en: "Words may land better written. Try a short text before big talks.",
    nl: "Woorden landen soms beter op papier. Stuur eerst een kort bericht voor grote gesprekken.",
  },

  // --- Communicate pairs (15 pairs x body + try) ---
  "soul.read.communicate.pair.generator_projector.body": {
    en: "The Generator talks through energy; the Projector waits to be asked.",
    nl: "De Generator praat om energie te voelen; de Projector wacht op een vraag.",
  },
  "soul.read.communicate.pair.generator_projector.try": {
    en: "Generator: ask one question. Projector: share after \"want my take?\"",
    nl: "Generator: stel een vraag. Projector: deel pas na \"wil je mijn blik?\"",
  },
  "soul.read.communicate.pair.generator_generator.body": {
    en: "You both process out loud, which can build steam or talk past each other.",
    nl: "Jullie denken allebei hardop: dat geeft vaart, al praat je soms langs elkaar heen.",
  },
  "soul.read.communicate.pair.generator_generator.try": {
    en: "Pause after sharing and ask: \"Does this still feel like a yes?\"",
    nl: "Pauzeer na elk punt en vraag: \"Voelt dit nog als een ja?\"",
  },
  "soul.read.communicate.pair.generator_manifesting_generator.body": {
    en: "The Generator seeks one clear yes; the Manifesting Generator may pivot mid-sentence.",
    nl: "De Generator zoekt een duidelijk ja; de Manifesting Generator wisselt soms halverwege.",
  },
  "soul.read.communicate.pair.generator_manifesting_generator.try": {
    en: "Manifesting Generator: say \"still exploring\" when turning. Generator: answer honestly.",
    nl: "Manifesting Generator: zeg \"ik verken nog\" bij een draai. Generator: antwoord eerlijk.",
  },
  "soul.read.communicate.pair.generator_manifestor.body": {
    en: "The Manifestor speaks to start; the Generator needs a moment to respond.",
    nl: "De Manifestor praat om te starten; de Generator heeft even nodig om te voelen.",
  },
  "soul.read.communicate.pair.generator_manifestor.try": {
    en: "Manifestor: share first, then ask for a yes or no. Generator: keep it plain.",
    nl: "Manifestor: deel eerst en vraag dan om ja of nee. Generator: houd het kort.",
  },
  "soul.read.communicate.pair.generator_reflector.body": {
    en: "The Generator finds clarity in talk; the Reflector needs calm time first.",
    nl: "De Generator krijgt helderheid al pratend; de Reflector heeft eerst rust nodig.",
  },
  "soul.read.communicate.pair.generator_reflector.try": {
    en: "Set a pause before big talks and revisit once the room feels calm.",
    nl: "Spreek een pauze af voor grote gesprekken en kom terug als het rustig is.",
  },
  "soul.read.communicate.pair.manifesting_generator_manifesting_generator.body": {
    en: "You both leap quickly and can skip updates while moving fast.",
    nl: "Jullie schakelen allebei snel en slaan soms een update over.",
  },
  "soul.read.communicate.pair.manifesting_generator_manifesting_generator.try": {
    en: "Dump open threads for two minutes each, then pick one topic.",
    nl: "Noem elk twee minuten je losse lijntjes en kies daarna één onderwerp.",
  },
  "soul.read.communicate.pair.manifesting_generator_manifestor.body": {
    en: "Fast updates can blur together into accidental joint plans.",
    nl: "Snelle updates lopen soms door elkaar als gedeelde plannen.",
  },
  "soul.read.communicate.pair.manifesting_generator_manifestor.try": {
    en: "Say \"just telling you\" versus \"let's decide together\" out loud.",
    nl: "Zeg hardop: \"ik meld dit even\" of \"laten we samen beslissen\".",
  },
  "soul.read.communicate.pair.manifesting_generator_projector.body": {
    en: "Quick pivots can feel scattered unless the Projector knows what to look at.",
    nl: "Snelle wendingen voelen onrustig als de Projector niet weet waar te focussen.",
  },
  "soul.read.communicate.pair.manifesting_generator_projector.try": {
    en: "Manifesting Generator: name one thread. Projector: guide only on that thread.",
    nl: "Manifesting Generator: kies één onderwerp. Projector: reageer alleen daarop.",
  },
  "soul.read.communicate.pair.manifesting_generator_reflector.body": {
    en: "Fast sparks meet a slower need to sense the room over time.",
    nl: "Snelle vonken ontmoeten de behoefte om een sfeer rustig met de tijd aan te voelen.",
  },
  "soul.read.communicate.pair.manifesting_generator_reflector.try": {
    en: "Share what excites you as news, not a request for an instant vote.",
    nl: "Deel je idee als nieuws, niet als vraag om direct een oordeel.",
  },
  "soul.read.communicate.pair.manifestor_manifestor.body": {
    en: "Two starters talking can sound like two competing decisions.",
    nl: "Twee initiators klinken soms als twee concurrerende besluiten.",
  },
  "soul.read.communicate.pair.manifestor_manifestor.try": {
    en: "Give a short heads-up and ask if it overlaps before launching.",
    nl: "Geef een kort seintje en check voordat je start of jullie plannen elkaar niet kruisen.",
  },
  "soul.read.communicate.pair.manifestor_projector.body": {
    en: "A blunt start lands gently when paired with an open invite for feedback.",
    nl: "Een directe start landt zachter met een echte vraag om feedback.",
  },
  "soul.read.communicate.pair.manifestor_projector.try": {
    en: "Manifestor: share early and ask what they see. Projector: wait for that ask.",
    nl: "Manifestor: deel vroeg en vraag hun blik. Projector: wacht op die vraag.",
  },
  "soul.read.communicate.pair.manifestor_reflector.body": {
    en: "Decisive announcements need space so the Reflector never feels cornered.",
    nl: "Snelle aankondigingen vragen ruimte zodat de Reflector zich niet klem voelt.",
  },
  "soul.read.communicate.pair.manifestor_reflector.try": {
    en: "Share plans early and revisit once they have had quiet time.",
    nl: "Deel plannen vroeg en kom terug na rustige verwerkingstijd.",
  },
  "soul.read.communicate.pair.projector_projector.body": {
    en: "You both see deeply, so uninvited advice can sting quickly.",
    nl: "Jullie kijken allebei scherp, waardoor ongevraagd advies snel kan prikken.",
  },
  "soul.read.communicate.pair.projector_projector.try": {
    en: "Ask before guiding: \"Would you like my perspective right now?\"",
    nl: "Vraag eerst: \"Wil je nu mijn blik horen?\"",
  },
  "soul.read.communicate.pair.projector_reflector.body": {
    en: "Both value calm pacing and listening over rapid-fire talking.",
    nl: "Jullie houden allebei van rustig tempo en luisteren boven snel praten.",
  },
  "soul.read.communicate.pair.projector_reflector.try": {
    en: "Keep big talks short, unhurried, and in a comfortable room.",
    nl: "Houd grote gesprekken kort, rustig en op een fijne plek.",
  },
  "soul.read.communicate.pair.reflector_reflector.body": {
    en: "Words shift with mood and setting, so clarity grows across calm check-ins.",
    nl: "Woorden kleuren mee met sfeer en plek; helderheid groeit in rustige gesprekken.",
  },
  "soul.read.communicate.pair.reflector_reflector.try": {
    en: "Take a short walk or revisit the next day before locking plans.",
    nl: "Maak eerst een wandeling of praat de volgende dag verder voor je beslist.",
  },

  // --- Clash pairs (15 pairs x body + try; .withTempo appends short tempo sentence) ---
  "soul.read.clash.generator_projector.body": {
    en: "The Generator stays in to move energy; the Projector feels unseen and pulls back.",
    nl: "De Generator blijft erin tot de energie beweegt; de Projector voelt zich ongezien en trekt zich terug.",
  },
  "soul.read.clash.generator_projector.try": {
    en: "Take a short break. Return with one clear question and one observation.",
    nl: "Neem een korte pauze. Kom terug met één vraag en één observatie.",
  },
  "soul.read.clash.generator_generator.body": {
    en: "Frustration stacks when both push forward instead of taking a breath.",
    nl: "Frustratie loopt op als jullie allebei doordrukken zonder ademruimte.",
  },
  "soul.read.clash.generator_generator.try": {
    en: "Step apart for 15 minutes and restart with what you actually want.",
    nl: "Ga 15 minuten apart en begin opnieuw met wat je echt wilt.",
  },
  "soul.read.clash.generator_manifesting_generator.body": {
    en: "The Generator feels rushed; the Manifesting Generator feels held back.",
    nl: "De Generator voelt zich opgejaagd; de Manifesting Generator voelt zich afgeremd.",
  },
  "soul.read.clash.generator_manifesting_generator.try": {
    en: "Agree on one issue to finish first before opening another.",
    nl: "Spreek een punt af om af te ronden voor er een nieuw bij komt.",
  },
  "soul.read.clash.generator_manifestor.body": {
    en: "The Generator feels steamrolled; the Manifestor feels controlled or slowed.",
    nl: "De Generator voelt zich overrompeld; de Manifestor voelt zich gecontroleerd.",
  },
  "soul.read.clash.generator_manifestor.try": {
    en: "Reset with a clean heads-up, then give a direct yes or no.",
    nl: "Herstart met een kort seintje en geef daarna een helder ja of nee.",
  },
  "soul.read.clash.generator_reflector.body": {
    en: "The Generator wants closure now; the Reflector shuts down under pressure.",
    nl: "De Generator wil nu helderheid; de Reflector klapt dicht onder druk.",
  },
  "soul.read.clash.generator_reflector.try": {
    en: "Pause the debate and pick a calmer time and place to talk.",
    nl: "Pauzeer de discussie en kies een rustiger moment en plek.",
  },
  "soul.read.clash.manifesting_generator_manifesting_generator.body": {
    en: "Heat rises fast and jumps topics before either problem lands.",
    nl: "De spanning loopt op en springt van onderwerp naar onderwerp zonder iets af te ronden.",
  },
  "soul.read.clash.manifesting_generator_manifesting_generator.try": {
    en: "Cool off briefly, then solve one concrete point at a time.",
    nl: "Koel even af en los daarna één concreet punt tegelijk op.",
  },
  "soul.read.clash.manifesting_generator_manifestor.body": {
    en: "Two fast wills collide over who moves first and who adjusts.",
    nl: "Twee snelle krachten botsen over wie eerst beweegt en wie zich aanpast.",
  },
  "soul.read.clash.manifesting_generator_manifestor.try": {
    en: "Name who owns the next step so neither feels pushed.",
    nl: "Benoem wie de volgende stap neemt zodat niemand zich geduwd voelt.",
  },
  "soul.read.clash.manifesting_generator_projector.body": {
    en: "The Projector feels scattered by speed; the Manifesting Generator feels critiqued.",
    nl: "De Projector raakt overprikkeld door het tempo; de Manifesting Generator voelt kritiek.",
  },
  "soul.read.clash.manifesting_generator_projector.try": {
    en: "Pause, slow down, and invite one clear reflection on one topic.",
    nl: "Pauzeer, vertraag en vraag een korte reflectie op één onderwerp.",
  },
  "soul.read.clash.manifesting_generator_reflector.body": {
    en: "Urgency pushes against a need for calm space, creating instant friction.",
    nl: "Haast botst op behoefte aan rustige ruimte en geeft direct spanning.",
  },
  "soul.read.clash.manifesting_generator_reflector.try": {
    en: "Drop the deadline for today and revisit after a night's rest.",
    nl: "Laat de deadline vandaag los en kom terug na een nacht rust.",
  },
  "soul.read.clash.manifestor_manifestor.body": {
    en: "Unannounced moves spark power struggles and silence.",
    nl: "Onaangekondigde stappen zorgen snel voor machtsstrijd of stilte.",
  },
  "soul.read.clash.manifestor_manifestor.try": {
    en: "Take space, then state your next move cleanly without blame.",
    nl: "Neem ruimte en benoem je volgende stap helder zonder verwijt.",
  },
  "soul.read.clash.manifestor_projector.body": {
    en: "The Projector feels blindsided; the Manifestor feels managed.",
    nl: "De Projector voelt zich overvallen; de Manifestor voelt zich gestuurd.",
  },
  "soul.read.clash.manifestor_projector.try": {
    en: "Ask first if feedback is welcome; keep updates short and direct.",
    nl: "Vraag eerst of feedback welkom is; houd updates kort en direct.",
  },
  "soul.read.clash.manifestor_reflector.body": {
    en: "A sharp start can shock the Reflector; silence can frustrate the Manifestor.",
    nl: "Een felle start schrikt de Reflector af; stilte frustreert de Manifestor.",
  },
  "soul.read.clash.manifestor_reflector.try": {
    en: "Name when you will talk again so space feels safe, not cold.",
    nl: "Spreek af wanneer jullie verder praten zodat ruimte veilig voelt.",
  },
  "soul.read.clash.projector_projector.body": {
    en: "Both can feel unseen or stung by sharp feedback at the same time.",
    nl: "Allebei kunnen jullie je ongezien of geraakt voelen door scherpe feedback.",
  },
  "soul.read.clash.projector_projector.try": {
    en: "Soften tone, take turns speaking, and stop giving advice mid-fight.",
    nl: "Verzacht je toon, praat om de beurt en geef tijdens een ruzie geen advies.",
  },
  "soul.read.clash.projector_reflector.body": {
    en: "Tiredness and overthinking spiral when neither feels rested.",
    nl: "Moeheid en piekeren lopen op als niemand genoeg rust heeft.",
  },
  "soul.read.clash.projector_reflector.try": {
    en: "Rest first, change rooms, and keep the repair talk brief.",
    nl: "Rust eerst uit, wissel van plek en houd het herstelgesprek kort.",
  },
  "soul.read.clash.reflector_reflector.body": {
    en: "Bad energy in the room bounces back and forth until you step outside it.",
    nl: "Zware sfeer in de ruimte kaatst heen en weer tot je eruit stapt.",
  },
  "soul.read.clash.reflector_reflector.try": {
    en: "Step into a fresh setting before trying to untangle the disagreement.",
    nl: "Kies eerst een frisse omgeving voor je de ruzie gaat uitpraten.",
  },

  // --- Authority sides & tails for concise composed How you decide ---
  "soul.read.authority.side.emotional.you": {
    en: "You need feelings to settle before a real yes.",
    nl: "Bij jou moet een gevoel eerst zakken voor een echt ja.",
  },
  "soul.read.authority.side.emotional.they": {
    en: "They need feelings to settle before a real yes.",
    nl: "Bij de ander moet een gevoel eerst zakken voor een echt ja.",
  },
  "soul.read.authority.side.emotional.named": {
    en: "{name} needs feelings to settle before a real yes.",
    nl: "Bij {name} moet een gevoel eerst zakken voor een echt ja.",
  },
  "soul.read.authority.side.sacral.you": {
    en: "Your gut answers yes or no right now.",
    nl: "Jouw buik zegt meteen ja of nee.",
  },
  "soul.read.authority.side.sacral.they": {
    en: "Their gut answers yes or no right now.",
    nl: "Hun buik zegt meteen ja of nee.",
  },
  "soul.read.authority.side.sacral.named": {
    en: "{name}'s gut answers yes or no right now.",
    nl: "De buik van {name} zegt meteen ja of nee.",
  },
  "soul.read.authority.side.splenic.you": {
    en: "Your instinct spots right or wrong in a flash.",
    nl: "Jouw instinct voelt in een flits wat klopt.",
  },
  "soul.read.authority.side.splenic.they": {
    en: "Their instinct spots right or wrong in a flash.",
    nl: "Hun instinct voelt in een flits wat klopt.",
  },
  "soul.read.authority.side.splenic.named": {
    en: "{name}'s instinct spots right or wrong in a flash.",
    nl: "Het instinct van {name} voelt in een flits wat klopt.",
  },
  "soul.read.authority.side.ego.you": {
    en: "You decide by what you truly will stand behind.",
    nl: "Jij kiest voor waar je echt achter wilt staan.",
  },
  "soul.read.authority.side.ego.they": {
    en: "They decide by what they truly will stand behind.",
    nl: "De ander kiest voor waar diegene echt achter wil staan.",
  },
  "soul.read.authority.side.ego.named": {
    en: "{name} decides by what they truly will stand behind.",
    nl: "{name} kiest voor waar {name} echt achter wil staan.",
  },
  "soul.read.authority.side.self_projected.you": {
    en: "You find truth by hearing yourself speak.",
    nl: "Jij hoort je waarheid door het hardop te zeggen.",
  },
  "soul.read.authority.side.self_projected.they": {
    en: "They find truth by hearing themselves speak.",
    nl: "De ander hoort de eigen waarheid door het hardop te zeggen.",
  },
  "soul.read.authority.side.self_projected.named": {
    en: "{name} finds truth by hearing themselves speak.",
    nl: "{name} hoort de waarheid door het hardop te zeggen.",
  },
  "soul.read.authority.side.lunar.you": {
    en: "You need time and a calm space before knowing.",
    nl: "Jij hebt tijd en een fijne plek nodig om te weten.",
  },
  "soul.read.authority.side.lunar.they": {
    en: "They need time and a calm space before knowing.",
    nl: "De ander heeft tijd en een fijne plek nodig om te weten.",
  },
  "soul.read.authority.side.lunar.named": {
    en: "{name} needs time and a calm space before knowing.",
    nl: "{name} heeft tijd en een fijne plek nodig om te weten.",
  },
  "soul.read.authority.side.mental.you": {
    en: "You clarify choices by talking aloud with trusted people.",
    nl: "Jij vindt helderheid door het met vertrouwde mensen te bespreken.",
  },
  "soul.read.authority.side.mental.they": {
    en: "They clarify choices by talking aloud with trusted people.",
    nl: "De ander vindt helderheid door het met vertrouwde mensen te bespreken.",
  },
  "soul.read.authority.side.mental.named": {
    en: "{name} clarifies choices by talking aloud with trusted people.",
    nl: "{name} vindt helderheid door het met vertrouwde mensen te bespreken.",
  },

  // --- Harmony extras (2 keys) ---
  "soul.read.harmony.sharedAuthority.body": {
    en: "Having the same inner clock means neither of you has to rush or stall the other's process. The subtle trap is assuming you reached the same yes at the same moment. Confirming where you stand out loud keeps that alignment honest.",
    nl: "Dezelfde innerlijke klok betekent dat niemand de ander hoeft op te jagen of af te remmen. De stille valkuil is aannemen dat jullie op precies hetzelfde moment op hetzelfde ja zitten. Hardop zeggen waar je staat houdt die afstemming eerlijk.",
  },
  "soul.read.harmony.companionship.body": {
    en: "{listed} runs naturally in both of your charts, so this part of life feels effortless together. That familiarity is a real anchor, yet it can make you skip checking in when something shifts. Naming what you notice keeps ease alive.",
    nl: "{listed} zit van nature in jullie allebei, waardoor dit stuk samen direct vertrouwd voelt. Dat gemak is een stevig anker, maar maakt dat je minder snel checkt als er iets verschuift. Hardop benoemen wat opvalt houdt die lichtheid levend.",
  },

  // --- All 36 center dynamics (9 centers x 4 states) ---
  "soul.read.center.solar_plexus.you_open_they_defined.body": {
    en: "Their mood shifts land amplified in your body, so a passing low can quickly feel like your fault or a verdict on you two. Trying to smooth it over only adds strain. Giving the wave space reveals what is actually yours.",
    nl: "Hun stemmingswisselingen komen versterkt bij jou binnen, waardoor een tijdelijke dip snel voelt als jouw schuld of een oordeel over jullie. Dat willen gladstrijken geeft alleen maar extra spanning. De golf even laten uitrollen maakt zichtbaar wat echt van jou is.",
  },
  "soul.read.center.solar_plexus.you_defined_they_open.body": {
    en: "Your emotional wave sets the weather for both of you, even in silence. Asking where things stand mid-wave often makes them mirror your tension back. Naming that you are still riding a wave lets them stay grounded.",
    nl: "Jouw emotionele golf bepaalt al snel de sfeer voor jullie allebei, ook als je niets zegt. Midden in die golf om duidelijkheid vragen maakt dat de ander vooral jouw spanning spiegelt. Even benoemen dat je nog op een golf zit houdt hen gegrond.",
  },
  "soul.read.center.solar_plexus.both_defined.body": {
    en: "Each of you rides an emotional wave on its own timetable, so your highs and lows rarely line up. Friction starts when one pushes for an answer mid-wave. Treating \"not yet\" as honest pacing keeps big talks clean.",
    nl: "Jullie bewegen allebei op een eigen emotionele golf met een eigen ritme, waardoor pieken en dalen zelden tegelijk vallen. Gedoe begint wanneer één van jullie midden in een golf al antwoord wil. \"Nog niet\" zien als eerlijk tempo houdt grote gesprekken zuiver.",
  },
  "soul.read.center.solar_plexus.both_open.body": {
    en: "Because neither of you generates a fixed emotional wave, heavy rooms, friends, or tense news can sweep through you both fast. It is easy to mistake that borrowed static for a problem between you. Stepping out for quiet air resets the picture.",
    nl: "Omdat geen van jullie een vaste emotionele golf maakt, waaien drukke ruimtes of spanning van anderen snel bij jullie allebei naar binnen. Die geleende ruis lijkt dan al gauw een probleem tussen jullie. Even samen stilte opzoeken zet het beeld weer scherp.",
  },
  "soul.read.center.sacral.you_open_they_defined.body": {
    en: "Around their steady motor, you borrow extra stamina that makes overcommitting feel easy in the moment. The bill arrives later once you step away and hit a wall. Checking your own tank before saying yes protects your rhythm.",
    nl: "Naast hun vaste motor leen je tijdelijk extra uithoudingsvermogen, waardoor te veel toezeggen op dat moment licht voelt. De rekening komt pas later zodra je weer alleen bent en leegloopt. Eerst bij je eigen batterij inchecken voor je ja zegt beschermt je ritme.",
  },
  "soul.read.center.sacral.you_defined_they_open.body": {
    en: "Your steady drive makes long pushes feel natural, so it is easy to assume they share that stamina. Keeping up on your fuel drains them fast once the day slows down. Inviting them in without matching speeds keeps closeness warm.",
    nl: "Jouw constante drive maakt lang doorgaan voor jou vanzelfsprekend, waardoor je makkelijk aanneemt dat zij dat tempo ook hebben. Meedraaien op jouw brandstof put hen achteraf snel uit. Hen uitnodigen zonder hetzelfde ritme te verwachten houdt de nabijheid warm.",
  },
  "soul.read.center.sacral.both_defined.body": {
    en: "Two strong motors under one roof make shared plans take off fast and feel deeply alive. Friction starts when a plan keeps rolling after one person's gut goes flat. Honoring an honest no keeps all that vitality on your side.",
    nl: "Twee sterke motoren onder één dak zorgen dat gezamenlijke plannen snel vaart krijgen en levendig voelen. Gedoe ontstaat pas als een plan blijft doorrollen terwijl bij één van jullie het buikgevoel al wegvalt. Een eerlijk nee serieus nemen houdt al die energie in balans.",
  },
  "soul.read.center.sacral.both_open.body": {
    en: "Neither of you is built for nonstop output, so busy environments can pull you both into overdoing before you notice. Tiredness then shows up as tension instead of rest. Protecting recovery windows before you run empty keeps life spacious.",
    nl: "Geen van jullie is gebouwd om eindeloos door te draaien, waardoor drukke omgevingen jullie ongemerkt in de hoogste versnelling trekken. Vermoeidheid uit zich dan eerder in kortafheid dan in rust nemen. Samen rustmomenten beschermen voor de tank leeg is houdt het licht.",
  },
  "soul.read.center.throat.you_open_they_defined.body": {
    en: "Their words arrive with natural certainty, so a passing thought can easily sound like a settled plan. You might agree too quickly or hold back your own view to keep peace. Taking a beat lets you hear what is actually decided.",
    nl: "Hun woorden komen van nature stellig naar buiten, waardoor een losse gedachte al snel als vast plan klinkt. Je stemt dan makkelijk te snel in of slikt je eigen blik in voor de rust. Een korte pauze laat zien wat er echt is besloten.",
  },
  "soul.read.center.throat.you_defined_they_open.body": {
    en: "Thinking out loud gives your words a finality you rarely intend, so a rough brainstorm can land like a fixed plan. Leaving quiet space after you speak invites their perspective in. Flagging open ideas keeps talks genuinely two-sided.",
    nl: "Als je hardop denkt klinkt dat vaak definitiever dan je bedoelt, waardoor een los idee als vast besluit kan landen. Even een stilte laten vallen nodigt hun eigen blik echt uit. Zeggen dat je nog verkent houdt het gesprek gelijkwaardig.",
  },
  "soul.read.center.throat.both_defined.body": {
    en: "Neither of you is wired to stay quiet, bringing real spark and directness to everyday talks. Under stress, though, you can easily talk past each other to land a point. Taking deliberate turns keeps both views sharp and heard.",
    nl: "Geen van jullie is gebouwd om stil te blijven, wat veel vuur en directheid in gesprekken brengt. Onder spanning praat je daardoor wel snel langs elkaar heen om je punt te maken. Bewust om de beurt spreken houdt jullie allebei echt gehoord.",
  },
  "soul.read.center.throat.both_open.body": {
    en: "Important words flow best for you both when the setting feels relaxed and unhurried. Going quiet can look like agreement or distance when you are simply finding the right moment. Low-pressure check-ins or short notes help hard topics land cleanly.",
    nl: "Belangrijke woorden stromen bij jullie allebei het best als de sfeer rustig en ontspannen is. Stil worden kan dan lijken op instemming of afstand terwijl je gewoon het juiste moment zoekt. Laagdrempelig inchecken of een kort berichtje helpt lastige thema's goed landen.",
  },
  "soul.read.center.g.you_open_they_defined.body": {
    en: "Their clarity about where they are headed feels steady and grounding to lean into. Over time, orbiting their compass can quietly blur what feels right for you. Keeping small solo plans and favorite spaces keeps your own footing clear.",
    nl: "Hun helderheid over waar ze heen willen geeft een stevig en rustig houvast. Op termijn kan meebewegen op hun kompas wel langzaam vervagen wat echt bij jou past. Kleine eigen plannen en fijne plekken vasthouden houdt je eigen kompas scherp.",
  },
  "soul.read.center.g.you_defined_they_open.body": {
    en: "Your inner compass feels steady and magnetic, so they naturally orient around your plans and sense of home. Assuming your path fits them too can leave them unmoored when things shift. Asking what feels right for them keeps room for both.",
    nl: "Jouw innerlijke kompas voelt stevig en aantrekkelijk, waardoor de ander zich vanzelf richt naar jouw plannen en thuisgevoel. Aannemen dat jouw pad ook voor hen werkt kan hen onrustig maken zodra iets schuift. Vragen wat voor hen klopt geeft ruimte aan allebei.",
  },
  "soul.read.center.g.both_defined.body": {
    en: "You each bring a clear sense of who you are, giving the bond honesty and backbone instead of guesswork. Clashes start when one tries to steer the other's path. Respecting separate lanes alongside shared plans keeps love steady.",
    nl: "Jullie brengen allebei een stevig eigen besef van wie je bent mee, wat de relatie eerlijk en helder maakt. Botsingen ontstaan pas wanneer één de koers van de ander probeert bij te sturen. Naast gezamenlijke plannen ieders eigen lijn respecteren houdt de liefde sterk.",
  },
  "soul.read.center.g.both_open.body": {
    en: "How you feel together shifts noticeably with the places, routines, and people around you. A flat week is often about the wrong setting rather than a flaw in the bond. Noticing which environments lift you both turns place into an ally.",
    nl: "Hoe jullie je samen voelen beweegt sterk mee met de plekken, routines en mensen om jullie heen. Een vlakke week zegt dan vaak meer over de omgeving dan over jullie band. Merk op waar jullie samen opbloeien en gebruik de plek bewust als steun.",
  },
  "soul.read.center.heart.you_open_they_defined.body": {
    en: "Their drive and follow-through can feel like an unspoken bar you have to match to prove loyalty. Overpromising in the moment quickly turns into strain on a tired week. Sticking to smaller, honest agreements keeps trust effortless.",
    nl: "Hun wilskracht en daadkracht kunnen voelen als een stille lat die jij ook moet halen om loyaliteit te tonen. Te grote beloftes doen breekt je in een drukke week al snel op. Kiezen voor kleinere, eerlijke afspraken houdt het vertrouwen ontspannen.",
  },
  "soul.read.center.heart.you_defined_they_open.body": {
    en: "Keeping bold commitments comes naturally to you, which can pull them into deals fueled by your willpower instead of their capacity. A smaller promise from them is not less devotion. Keeping expectations light lets their real yes show up.",
    nl: "Grote afspraken nakomen gaat jou natuurlijk af, waardoor de ander soms meegaat op jouw wilskracht in plaats van eigen draagkracht. Een kleinere belofte betekent niet minder toewijding. Afspraken luchtig en zonder druk houden geeft ruimte aan hun echte ja.",
  },
  "soul.read.center.heart.both_defined.body": {
    en: "When you both commit to something fair, your combined follow-through can move mountains together. The rough edge is pride, which makes renegotiating an outdated agreement feel like losing. Updating deals openly without keeping score turns strength into real partnership.",
    nl: "Zodra jullie allebei achter een eerlijke afspraak staan verzetten jullie samen bergen. De scherpe rand is trots, waardoor een achterhaalde deal bijstellen snel voelt als verliezen. Afspraken open bijwerken zonder de score bij te houden maakt jullie kracht een echt team.",
  },
  "soul.read.center.heart.both_open.body": {
    en: "Neither of you is built for constant proving, yet outside pressure can still lure you into keeping score. Dropping the urge to look impressive brings instant ease into the house. Simple, realistic promises fit your rhythm far better.",
    nl: "Geen van jullie is gemaakt om zich steeds te bewijzen, maar druk van buiten kan jullie toch verleiden tot scoreborddenken. Stoppen met indruk willen maken brengt direct rust in huis. Simpele, haalbare afspraken passen veel beter bij jullie ritme.",
  },
  "soul.read.center.root.you_open_they_defined.body": {
    en: "Their surge of adrenaline can hit your system like a fire alarm, making ordinary tasks feel suddenly urgent. Rushing just to calm the room drains you fast. Checking whether a deadline is truly yours restores a steady pace.",
    nl: "Hun adrenalinestoot kan bij jou binnenkomen als een brandalarm, waardoor gewone klussen ineens haast krijgen. Meehollen om de rust terug te krijgen vreet ongemerkt energie. Even checken of een deadline echt van jou is brengt je eigen tempo terug.",
  },
  "soul.read.center.root.you_defined_they_open.body": {
    en: "Bursts of pressure feel like healthy fuel for you, giving you clean momentum to finish things. Next to you, that same pulse can land like an emergency they must fix immediately. Naming when urgency is only yours lets them exhale.",
    nl: "Druk werkt voor jou vaak als gezonde brandstof om meters te maken. Naast jou kan diezelfde versnelling alleen landen als een noodgeval dat zij meteen moeten oplossen. Even zeggen wanneer de haast alleen van jou is geeft hen direct lucht.",
  },
  "soul.read.center.root.both_defined.body": {
    en: "You both handle pressure cleanly, turning tight weeks into real momentum together. The quiet risk is feeding off each other's adrenaline until ordinary days feel like a sprint. Treating real downtime as part of the engine keeps your drive healthy.",
    nl: "Jullie zetten druk allebei makkelijk om in daadkracht, waardoor drukke weken samen sterk aanvoelen. Het stille risico is elkaars adrenaline aanjagen tot elke gewone dag een sprint wordt. Echte ontspanning inplannen als onderdeel van de motor houdt jullie tempo gezond.",
  },
  "soul.read.center.root.both_open.body": {
    en: "Other people's rush and tight schedules soak into you both faster than you realize. Once both nervous systems run hot, borrowed urgency easily turns into tension between you. Slow mornings and realistic lists keep home feeling grounded.",
    nl: "Haast van anderen en volle agenda's kruipen sneller bij jullie allebei naar binnen dan je doorhebt. Zodra jullie allebei op scherp staan, verandert die geleende druk makkelijk in onderlinge spanning. Rustige ochtenden en korte lijstjes houden thuis echt ontspannen.",
  },
  "soul.read.center.spleen.you_open_they_defined.body": {
    en: "Their calm gut read on safety and timing feels reassuring, making it easy to lean on their radar. Still, treating every hunch of theirs as final can drown out your own signals. Pausing to check your body keeps your judgment clear.",
    nl: "Hun kalme intuïtie rond veiligheid en timing geeft veel rust, waardoor je makkelijk op hun radar vaart. Toch kan blind meegaan op elk voorgevoel van hen jouw eigen signalen overstemmen. Even bij je eigen lijf voelen houdt je oordeel helder.",
  },
  "soul.read.center.spleen.you_defined_they_open.body": {
    en: "Your radar catches what feels off in a split second, often before logic catches up. Delivered abruptly, a passing hunch can feel like an alarm or strict rule to them. Clarifying soft preferences from firm stops keeps things calm.",
    nl: "Jouw radar pikt razendsnel op wat wringt, vaak nog voor je het kunt uitleggen. Te scherp gebracht landt zo'n voorgevoel bij hen als alarm of vaste regel. Zeggen of het een voorkeur of grens is houdt het rustig.",
  },
  "soul.read.center.spleen.both_defined.body": {
    en: "You both get quick, quiet signals about what feels safe or off, so neither needs a long explanation to respect a gut no. Tension only shows up when two hunches collide. Pausing with curiosity instead of debate lets both instincts breathe.",
    nl: "Jullie krijgen allebei snelle, stille lichaamssignalen over wat klopt of wringt, waardoor een intuïtief nee weinig uitleg nodig heeft. Spanning ontstaat pas als twee eerste ingevingen botsen. Even nieuwsgierig pauzeren in plaats van debatteren geeft beide signalen ruimte.",
  },
  "soul.read.center.spleen.both_open.body": {
    en: "Outside alarms, heavy headlines, and stale comfort habits can linger in both of you longer than needed. Left unchecked, borrowed worries quietly start shaping choices at home. Asking where a fear actually started keeps daily life light and fresh.",
    nl: "Alarmerend nieuws, andermans zorgen en oude gewoontes die niet meer werken blijven makkelijk bij jullie allebei hangen. Ongemerkt gaan geleende angsten dan keuzes thuis sturen. Eerst checken waar een zorg eigenlijk vandaan komt houdt jullie routines licht en fris.",
  },
  "soul.read.center.ajna.you_open_they_defined.body": {
    en: "Because their reasoning lands in a clear, structured frame, their take can sound like the only logical answer. You might drop a half-formed insight too soon just to match their certainty. Voicing your unfinished angle first protects your mental flexibility.",
    nl: "Omdat hun redenering in een strak kader landt, klinkt hun visie al snel als de enige logische uitkomst. Je laat een halfgevormd idee dan makkelijk te vroeg los voor hun zekerheid. Jouw open blik eerst uitspreken beschermt je mentale vrijheid.",
  },
  "soul.read.center.ajna.you_defined_they_open.body": {
    en: "Concepts settle into clear viewpoints for you, bringing sharp structure to talks. The catch is that they can absorb your frame mid-sentence and lose their own angle. Asking for their take before sharing yours keeps thinking genuinely open.",
    nl: "Ideeën klikken bij jou snel vast in een helder standpunt, wat gesprekken fijne structuur geeft. De valkuil is dat de ander jouw kader overneemt en de eigen gedachtelijn kwijtraakt. Eerst naar hun blik vragen houdt het denken echt open.",
  },
  "soul.read.center.ajna.both_defined.body": {
    en: "Lively conversations come naturally here because neither of you folds easily under pushback. The snag is turning an interesting exchange into a deadlock over who is right. Letting two views stand side by side keeps curiosity and respect sharp.",
    nl: "Scherpe gesprekken komen hier vanzelf omdat geen van jullie zomaar buigt bij tegengas. Het struikelblok is wanneer een boeiende uitwisseling vastloopt op gelijk krijgen. Twee visies naast elkaar laten bestaan houdt nieuwsgierigheid en respect levend.",
  },
  "soul.read.center.ajna.both_open.body": {
    en: "Seeing many angles makes you both adaptable and curious, though strong opinions from friends or podcasts can pull you in circles. Overthinking quickly clouds simple choices. Putting the core question in one plain line cuts straight through the noise.",
    nl: "Veel invalshoeken kunnen zien maakt jullie flexibel en nieuwsgierig, maar stellige meningen van buiten kunnen jullie ook in rondjes laten draaien. Te lang doordenken vertroebelt simpele keuzes snel. De kernvraag in één korte zin zetten haalt direct de ruis weg.",
  },
  "soul.read.center.head.you_open_they_defined.body": {
    en: "Their stream of big questions and unfinished puzzles can settle into your mind long after they have moved on. You may catch yourself trying to solve worries that never belonged to you. Sorting what is actually yours brings immediate quiet.",
    nl: "Hun stroom grote vragen en losse puzzels blijft vaak nog in jouw hoofd malen als zij allang verder zijn. Je betrapt jezelf er dan op dat je vraagstukken oplost die niet van jou zijn. Scheiden wat echt van jou is geeft direct rust.",
  },
  "soul.read.center.head.you_defined_they_open.body": {
    en: "Big puzzles and \"what ifs\" feel energizing to you, simply how your mind stays alive. For them, those same open loops can linger as heavy pressure to find an answer. Flagging when you are just musing takes the weight right off.",
    nl: "Grote puzzels en \"wat als\"-vragen geven jou energie en houden je geest levendig. Bij de ander kunnen zulke open eindjes juist blijven hangen als druk om een oplossing te vinden. Even melden dat je hardop mijmert haalt die druk meteen weg.",
  },
  "soul.read.center.head.both_defined.body": {
    en: "Curiosity and big ideas bounce effortlessly between you, turning everyday moments into fascinating rabbit holes. Late at night, though, all that mental ping-pong can keep neither of you resting. Parking unanswered questions until morning protects both inspiration and sleep.",
    nl: "Nieuwsgierigheid en grote ideeën stuiteren moeiteloos tussen jullie heen en weer, wat gewone momenten boeiend maakt. Laat op de avond houdt dat mentale pingpongen jullie alleen allebei wakker. Onopgeloste vragen tot de ochtend parkeren beschermt inspiratie én slaap.",
  },
  "soul.read.center.head.both_open.body": {
    en: "Feeds, headlines, and other people's endless questions can crowd both of your heads before the evening even starts. Once both minds feel full, small talks take twice the effort. Protecting screen-free quiet at night lets clarity come back naturally.",
    nl: "Schermen, nieuws en eindeloze vragen van anderen vullen jullie hoofden sneller dan je merkt. Zodra het bij jullie allebei vol zit kost zelfs een klein gesprek dubbel zoveel moeite. Prikkelarme avonden zonder scherm laten helderheid vanzelf terugkeren.",
  },
};

const TEMPO_SENTENCE: LocalizedPair = {
  en: "Do not settle a fight on the faster clock.",
  nl: "Los een ruzie niet op in het snelste tempo.",
};

export function resolveLoveEditorialText(
  locale: string,
  part: CopyPart | null | undefined,
  fallback: string,
  opts?: { name?: string | null; youType?: string | null; theyType?: string | null },
): string {
  const key = part?.key;
  if (!key) return fallback;

  const params: Params = { ...(part?.params || {}) };
  if (opts?.name && !params.name) params.name = opts.name.trim();
  const mergeOpts = {
    name: (params.name != null ? String(params.name) : opts?.name) || null,
    youType: (params.you_type != null ? String(params.you_type) : opts?.youType) || null,
    theyType: (params.they_type != null ? String(params.they_type) : opts?.theyType) || null,
  };

  // Composed authority decision line using concise side sentences (skips verbose tail).
  if (key === "soul.read.decide.composed") {
    const bits = [params.you_key, params.they_key]
      .map((k) => (k != null ? LOVE_TEXT_BANK[String(k)] : undefined))
      .map((entry) => (entry ? interpolate(pick(locale, entry), params) : ""))
      .filter(Boolean);
    if (bits.length) return bits.join(" ");
    return fallback;
  }

  // Clash withTempo composes base clash rewrite + crisp tempo line.
  if (key.startsWith("soul.read.clash.") && key.endsWith(".body.withTempo")) {
    const baseKey = key.slice(0, -".withTempo".length);
    const baseEntry = LOVE_TEXT_BANK[baseKey];
    if (baseEntry) {
      const baseText = personalizeText(locale, pick(locale, baseEntry), mergeOpts);
      return `${baseText} ${pick(locale, TEMPO_SENTENCE)}`;
    }
    return fallback;
  }

  const entry = LOVE_TEXT_BANK[key];
  if (!entry) return fallback;

  if (key === "soul.read.harmony.companionship.body" && params.channel_ids && isDutch(locale)) {
    const names = String(params.channel_ids)
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean)
      .map((id) => {
        const gates = id.split("-").map((n) => Number(n.trim())).filter((n) => Number.isFinite(n));
        return resolveSoulChannelNickname(locale, gates.length >= 2 ? gates : id, id);
      });
    if (names.length === 1) params.listed = names[0];
    else if (names.length === 2) params.listed = `${names[0]} en ${names[1]}`;
    else if (names.length > 2) params.listed = `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;
  }

  const interpolated = interpolate(pick(locale, entry), params);
  return personalizeText(locale, interpolated, mergeOpts);
}
