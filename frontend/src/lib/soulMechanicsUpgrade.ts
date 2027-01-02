import type {
  CopyPart,
  SoulCard,
  SoulDriver,
  SoulPartnerNuance,
} from "@/lib/api";
import { GATE_TO_CENTER } from "@/lib/bodygraphGeometryV2";
import { todaySoulMessages as todaySoulEn } from "@/lib/i18n/messages/todaySoul.en";
import { todaySoulMessages as todaySoulNl } from "@/lib/i18n/messages/todaySoul.nl";
import { todaySoulMessages as todaySoulEs } from "@/lib/i18n/messages/todaySoul.es";

/** The 14 spectrum driver kinds emitted by backend/app/hd/soul_sync.py build_spectrums. */
export const SPECTRUM_DRIVER_KINDS = [
  "electromagnetic",
  "hanging_bridge",
  "new_motor",
  "intimacy_lock",
  "integration_triad",
  "mutual_or_single_flow",
  "companionship",
  "dominance",
  "shared_authority",
  "shared_compass",
  "sacral_asymmetry",
  "double_emotional",
  "compromise",
  "authority_speed_gap",
] as const;

export type SpectrumDriverKind = (typeof SPECTRUM_DRIVER_KINDS)[number];

export const SOUL_CHANNEL_ROLES = [
  "electromagnetic",
  "companionship",
  "compromise",
  "dominance",
] as const;

export type SoulChannelRole = (typeof SOUL_CHANNEL_ROLES)[number];

export type SoulUpgradeKey =
  | Extract<keyof typeof todaySoulEn, `soul.upgrade.${string}`>
  | Extract<keyof typeof todaySoulNl, `soul.upgrade.${string}`>;

export type SoulUpgradeVars = Record<string, string | number>;

export type ChannelRolesInput =
  | Record<string, Array<Record<string, unknown>>>
  | null
  | undefined;

export type SoulChannelEntry = {
  role: SoulChannelRole;
  channel: string;
  gates: number[];
  channelId: string;
  /** dominance only: who holds the full channel. */
  holder: "self" | "friend" | null;
  /** compromise only: who holds the full channel. */
  full: "self" | "friend" | null;
  partnerNuance: SoulPartnerNuance | null;
  index: number;
};

export type SoulBridgeRef = {
  gate: number;
  channel: string;
};

export type SoulChannelJump = {
  /** Channel role to reveal, or null when the driver has no channel. */
  role: SoulChannelRole | null;
  /** Sorted gate id such as "20-34", or null. */
  channelId: string | null;
  channelName: string | null;
  /** DOM id of the channel tile, or "soul-completed-channels" for the section. */
  elementId: string;
  /** True when the target sits inside the Growth Edge accordion. */
  expandGrowth?: boolean;
  /** True when the target sits inside the Solo Strengths accordion. */
  expandSolo: boolean;
};

export type CompromiseTuning = {
  channelId: string;
  headline: string;
  body: string;
  /** Paragraph(s) before "What to do" / "Wat te doen". */
  dynamicIntro: string;
  /** The "What to do" / "Wat te doen" guidance, without that lead-in. */
  tryThis: string;
  headlinePart: CopyPart | null;
  bodyPart: CopyPart | null;
};

const EN_TABLE = todaySoulEn as unknown as Record<string, string>;
const NL_TABLE = todaySoulNl as unknown as Record<string, string>;
const ES_TABLE = todaySoulEs as unknown as Record<string, string>;

export function isDutchLocale(locale: string | null | undefined): boolean {
  return (locale ?? "").trim().toLowerCase().startsWith("nl");
}

export function isSpanishLocale(locale: string | null | undefined): boolean {
  return (locale ?? "").trim().toLowerCase().startsWith("es");
}

export function soulUpgradeText(
  locale: string | null | undefined,
  key: SoulUpgradeKey,
  vars?: SoulUpgradeVars,
): string {
  const table = isDutchLocale(locale)
    ? NL_TABLE
    : isSpanishLocale(locale)
      ? ES_TABLE
      : EN_TABLE;
  const raw = table[key] ?? EN_TABLE[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
    vars[name] != null ? String(vars[name]) : match,
  );
}

export function isSpectrumDriverKind(kind: string): kind is SpectrumDriverKind {
  return (SPECTRUM_DRIVER_KINDS as readonly string[]).includes(kind);
}

export function isSoulChannelRole(role: string): role is SoulChannelRole {
  return (SOUL_CHANNEL_ROLES as readonly string[]).includes(role);
}

export function channelIdFromGates(gates: readonly number[]): string {
  return [...gates].sort((a, b) => a - b).join("-");
}

function readGates(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (const item of raw) {
    const n = typeof item === "number" ? item : Number(item);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function readSide(raw: unknown): "self" | "friend" | null {
  return raw === "self" || raw === "friend" ? raw : null;
}

function readNuance(raw: unknown): SoulPartnerNuance | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.romantic_synergy !== "string" && typeof o.gift_in_love !== "string") {
    return null;
  }
  return raw as SoulPartnerNuance;
}

export function readChannelEntries(
  channelRoles: ChannelRolesInput,
  role: SoulChannelRole,
): SoulChannelEntry[] {
  const rows = channelRoles?.[role] ?? [];
  return rows.map((row, index) => {
    const gates = readGates(row.gates);
    return {
      role,
      channel: typeof row.channel === "string" ? row.channel : "",
      gates,
      channelId: channelIdFromGates(gates),
      holder: role === "dominance" ? readSide(row.holder) : null,
      full: role === "compromise" ? readSide(row.full) : null,
      partnerNuance: readNuance(row.partner_nuance),
      index,
    };
  });
}

/** Stable DOM id. Electromagnetic and companionship keep the existing test id suffix. */
export function soulChannelElementId(entry: Pick<SoulChannelEntry, "role" | "gates" | "index">): string {
  const gateTxt = entry.gates.length ? entry.gates.join("-") : "";
  const suffix = gateTxt || String(entry.index);
  switch (entry.role) {
    case "electromagnetic":
      return `soul-channel-em-${suffix}`;
    case "companionship":
      return `soul-channel-comp-${suffix}`;
    case "compromise":
      return `soul-channel-compromise-${suffix}`;
    case "dominance":
      return `soul-channel-dom-${suffix}`;
  }
}

export function formatCenterName(center: string | undefined, locale: string): string {
  const key = (center ?? "").trim();
  if (!key) return "";
  const upgradeKey = `soul.upgrade.center.${key}`;
  const table = isDutchLocale(locale)
    ? NL_TABLE
    : isSpanishLocale(locale)
      ? ES_TABLE
      : EN_TABLE;
  if (upgradeKey in table || upgradeKey in EN_TABLE) {
    return soulUpgradeText(locale, upgradeKey as SoulUpgradeKey);
  }
  return key.replace(/_/g, " ");
}

export type DriverFormatOptions = {
  /** Localized channel name, when the caller resolved a nickname. */
  channelName?: string;
};

/** Human label for one spectrum driver. Covers all 14 backend kinds. */
export function formatSpectrumDriver(
  driver: SoulDriver,
  locale: string,
  options?: DriverFormatOptions,
): string {
  const gates = readGates(driver.gates);
  const gateTxt = gates.length ? gates.join("-") : "";
  const channel = (options?.channelName || driver.channel || "").trim();
  const vars: SoulUpgradeVars = {
    channel: channel || soulUpgradeText(locale, "soul.upgrade.channels.title"),
    gates: gateTxt,
    gate: driver.gate ?? "",
    center: formatCenterName(driver.center, locale),
  };
  const kind = driver.kind;
  if (!isSpectrumDriverKind(kind)) {
    return soulUpgradeText(locale, "soul.upgrade.driver.unknown");
  }
  let label = soulUpgradeText(locale, `soul.upgrade.driver.${kind}`, vars);
  if (!gateTxt) {
    label = label.replace(/\s*·\s*$/, "").replace(/\s*\(\)/, "");
  }
  if (kind === "hanging_bridge" && driver.gate == null) {
    label = label.replace(/\s*\{gate\}/, "").trim();
  }
  return label;
}

/**
 * Exact gate split for one channel role.
 * electromagnetic: each person holds one gate.
 * companionship: both hold both gates.
 * compromise: one holds both gates, the other holds one (entry.full).
 * dominance: one holds both gates, the other holds none (entry.holder).
 */
export function computeChannelOwnershipLabel(
  role: SoulChannelRole,
  channel: Pick<SoulChannelEntry, "gates" | "holder" | "full"> | Record<string, unknown>,
  locale: string,
): string {
  const gates = readGates((channel as { gates?: unknown }).gates);
  const gateTxt = gates.length ? gates.join("-") : "";
  const vars: SoulUpgradeVars = { gates: gateTxt };
  let key: SoulUpgradeKey;
  if (role === "electromagnetic") {
    key = "soul.upgrade.channels.split.electromagnetic";
  } else if (role === "companionship") {
    key = "soul.upgrade.channels.split.companionship";
  } else if (role === "compromise") {
    const full = readSide((channel as { full?: unknown }).full);
    key =
      full === "self"
        ? "soul.upgrade.channels.split.compromise.you"
        : full === "friend"
          ? "soul.upgrade.channels.split.compromise.they"
          : "soul.upgrade.channels.split.compromise.unknown";
  } else {
    const holder = readSide((channel as { holder?: unknown }).holder);
    key =
      holder === "self"
        ? "soul.upgrade.channels.split.dominance.you"
        : holder === "friend"
          ? "soul.upgrade.channels.split.dominance.they"
          : "soul.upgrade.channels.split.dominance.unknown";
  }
  let label = soulUpgradeText(locale, key, vars);
  if (!gateTxt) label = label.replace(/\s*\(\)/, "");
  return label;
}

const TRY_LEAD = /(?:^|\n)\s*(?:What to do|Wat te doen|Qué hacer)\s*:\s*/i;

export function extractDynamicIntro(body: string): string {
  const match = TRY_LEAD.exec(body);
  if (match) {
    return match.index > 0 ? body.slice(0, match.index).trim() : "";
  }
  const parts = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(0, -1).join("\n\n").trim() : "";
}

export function extractTryThis(body: string): string {
  const match = TRY_LEAD.exec(body);
  if (!match) {
    const parts = body.split(/\n\s*\n/);
    return (parts.length > 1 ? parts[parts.length - 1] : body).trim();
  }
  return body.slice(match.index + match[0].length).trim();
}

export function spectrumBand(position: number): "low" | "mid" | "high" {
  const n = Number.isFinite(position) ? position : 0;
  if (n >= 60) return "high";
  if (n >= 30) return "mid";
  return "low";
}

export function spectrumMidLabel(spectrumId: string, locale: string): string {
  if (spectrumId === "auric_charge") {
    return soulUpgradeText(locale, "soul.upgrade.spectrum.mid.auric_charge");
  }
  if (spectrumId === "circuit_continuity") {
    return soulUpgradeText(locale, "soul.upgrade.spectrum.mid.circuit_continuity");
  }
  if (spectrumId === "somatic_pacing") {
    return soulUpgradeText(locale, "soul.upgrade.spectrum.mid.somatic_pacing");
  }
  return soulUpgradeText(locale, "soul.upgrade.spectrum.mid.default");
}

export function spectrumPolarityLabel(
  spectrum: { id: string; position: number },
  poles: { low: string; high: string },
  locale: string,
): string {
  const band = spectrumBand(spectrum.position);
  if (band === "low") return poles.low;
  if (band === "high") return poles.high;
  return spectrumMidLabel(spectrum.id, locale);
}

/**
 * Collapse hanging_bridge drivers whose gate is already covered by a channel
 * driver on the same spectrum, and drop duplicate bridge entries for the same gate.
 */
export function dedupeSpectrumDrivers(drivers: readonly SoulDriver[]): SoulDriver[] {
  const coveredGates = new Set<number>();
  for (const d of drivers) {
    if (
      d.kind === "electromagnetic" ||
      d.kind === "companionship" ||
      d.kind === "compromise" ||
      d.kind === "dominance"
    ) {
      for (const g of readGates(d.gates)) {
        coveredGates.add(g);
      }
    }
  }
  const seenBridgeGates = new Set<number>();
  const out: SoulDriver[] = [];
  for (const d of drivers) {
    if (d.kind === "hanging_bridge" && d.gate != null) {
      const g = Number(d.gate);
      if (Number.isFinite(g)) {
        if (coveredGates.has(g) || seenBridgeGates.has(g)) {
          continue;
        }
        seenBridgeGates.add(g);
      }
    }
    out.push(d);
  }
  return out;
}

export function spectrumDriverTestId(
  spectrumId: string,
  driver: Pick<SoulDriver, "kind">,
  index: number,
): string {
  return `soul-spectrum-driver-${spectrumId}-${driver.kind}-${index}`;
}

export function channelConnectedCenters(
  gates: readonly number[],
  locale: string,
): [string, string] | null {
  if (gates.length < 2) return null;
  const c1 = GATE_TO_CENTER[gates[0]];
  const c2 = GATE_TO_CENTER[gates[1]];
  if (!c1 || !c2) return null;
  return [formatCenterName(c1, locale), formatCenterName(c2, locale)];
}

function partChannelId(part: CopyPart | null | undefined): string {
  const raw = part?.params?.channel_id;
  if (raw == null) return "";
  const nums = String(raw)
    .split(/[^0-9]+/)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0);
  return nums.length ? channelIdFromGates(nums) : "";
}

function partChannelName(part: CopyPart | null | undefined): string {
  const raw = part?.params?.channel;
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

/**
 * Map compromise tuning copy from the power_dynamics card, keyed by sorted
 * channel id ("9-52"). Also stores "name:<channel>" when the block names the
 * channel but has no channel_id.
 */
export function extractCompromiseTuningByChannel(
  cards: readonly SoulCard[] | null | undefined,
): Record<string, CompromiseTuning> {
  const out: Record<string, CompromiseTuning> = {};
  const card = (cards ?? []).find((c) => c.id === "power_dynamics");
  if (!card) return out;
  for (const block of card.body_blocks ?? []) {
    const headlinePart = block.headline_part ?? null;
    const bodyPart = block.body_part ?? null;
    const channelId = partChannelId(bodyPart) || partChannelId(headlinePart);
    const name = partChannelName(bodyPart) || partChannelName(headlinePart);
    const rawBody = block.body ?? "";
    const tuning: CompromiseTuning = {
      channelId,
      headline: block.headline ?? "",
      body: rawBody,
      dynamicIntro: extractDynamicIntro(rawBody),
      tryThis: extractTryThis(rawBody),
      headlinePart,
      bodyPart,
    };
    if (channelId) out[channelId] = tuning;
    if (name) out[`name:${name}`] = tuning;
    if (!channelId && !name && block.headline) {
      const guess = block.headline.replace(/\s+Tuning$/i, "").trim().toLowerCase();
      if (guess) out[`name:${guess}`] = tuning;
    }
  }
  return out;
}

export function lookupCompromiseTuning(
  map: Record<string, CompromiseTuning>,
  entry: Pick<SoulChannelEntry, "channelId" | "channel">,
): CompromiseTuning | null {
  if (entry.channelId && map[entry.channelId]) return map[entry.channelId];
  const name = entry.channel.trim().toLowerCase();
  if (name && map[`name:${name}`]) return map[`name:${name}`];
  return null;
}

function findEntryByGate(
  channelRoles: ChannelRolesInput,
  gate: number,
): SoulChannelEntry | null {
  const order: SoulChannelRole[] = [
    "electromagnetic",
    "compromise",
    "companionship",
    "dominance",
  ];
  for (const role of order) {
    const hit = readChannelEntries(channelRoles, role).find((e) => e.gates.includes(gate));
    if (hit) return hit;
  }
  return null;
}

function findEntryByChannel(
  channelRoles: ChannelRolesInput,
  channelId: string,
  channelName: string,
  preferred?: SoulChannelRole,
): SoulChannelEntry | null {
  const order: SoulChannelRole[] = preferred
    ? [preferred, ...SOUL_CHANNEL_ROLES.filter((r) => r !== preferred)]
    : [...SOUL_CHANNEL_ROLES];
  for (const role of order) {
    const hit = readChannelEntries(channelRoles, role).find((e) => {
      if (channelId && e.channelId === channelId) return true;
      if (channelName && e.channel.trim().toLowerCase() === channelName.trim().toLowerCase()) {
        return true;
      }
      return false;
    });
    if (hit) return hit;
  }
  return null;
}

function jumpForEntry(entry: SoulChannelEntry): SoulChannelJump {
  return {
    role: entry.role,
    channelId: entry.channelId || null,
    channelName: entry.channel || null,
    elementId: soulChannelElementId(entry),
    expandGrowth: entry.role === "compromise",
    expandSolo: entry.role === "dominance",
  };
}

export const SOUL_CHANNELS_SECTION_ID = "soul-completed-channels";

export const SOUL_CHANNEL_JUMP_EVENT = "soul-upgrade-jump-channel";

const INTEGRATION_TRIAD_CHANNEL_IDS = [
  "10-20",
  "20-34",
  "10-34",
  "10-57",
  "20-57",
  "34-57",
] as const;

/** Where a driver chip should land in Channels. */
export function resolveDriverChannelJump(
  driver: SoulDriver,
  channelRoles: ChannelRolesInput,
  bridges?: readonly SoulBridgeRef[] | null,
): SoulChannelJump {
  const section: SoulChannelJump = {
    role: null,
    channelId: null,
    channelName: null,
    elementId: SOUL_CHANNELS_SECTION_ID,
    expandGrowth: false,
    expandSolo: false,
  };
  const gates = readGates(driver.gates);
  const channelId = channelIdFromGates(gates);
  const channelName = (driver.channel ?? "").trim();

  if (
    driver.kind === "electromagnetic" ||
    driver.kind === "companionship" ||
    driver.kind === "dominance" ||
    driver.kind === "compromise"
  ) {
    const preferred = driver.kind;
    const hit = findEntryByChannel(channelRoles, channelId, channelName, preferred);
    if (hit) return jumpForEntry(hit);
    if (channelId || channelName) {
      return {
        role: preferred,
        channelId: channelId || null,
        channelName: channelName || null,
        elementId: SOUL_CHANNELS_SECTION_ID,
        expandGrowth: preferred === "compromise",
        expandSolo: preferred === "dominance",
      };
    }
    return section;
  }

  if (driver.kind === "hanging_bridge" && driver.gate != null) {
    const gate = Number(driver.gate);
    const byGate = findEntryByGate(channelRoles, gate);
    if (byGate) return jumpForEntry(byGate);
    const bridge = (bridges ?? []).find((b) => Number(b.gate) === gate);
    if (bridge?.channel) {
      const byName = findEntryByChannel(channelRoles, "", bridge.channel);
      if (byName) return jumpForEntry(byName);
    }
    return section;
  }

  if (driver.kind === "intimacy_lock") {
    const hit = findEntryByChannel(channelRoles, "6-59", "Intimacy");
    if (hit) return jumpForEntry(hit);
  }

  if (driver.kind === "integration_triad") {
    for (const cid of INTEGRATION_TRIAD_CHANNEL_IDS) {
      const hit = findEntryByChannel(channelRoles, cid, "");
      if (hit) return jumpForEntry(hit);
    }
  }

  return section;
}

export function driverLinksToChannel(jump: SoulChannelJump): boolean {
  return Boolean(jump.channelId || jump.channelName || jump.role);
}

export type SoulDriverTarget =
  | { kind: "channel"; jump: SoulChannelJump }
  | { kind: "center"; center: string }
  | { kind: "playbook"; cardId: "circuit_bridge" | "somatic_playbook" }
  | { kind: "love"; elementId: string }
  | { kind: "none" };

export function resolveDriverTarget(
  driver: SoulDriver,
  channelRoles: ChannelRolesInput,
  bridges?: readonly SoulBridgeRef[] | null,
  options?: { isPartner?: boolean },
): SoulDriverTarget {
  const jump = resolveDriverChannelJump(driver, channelRoles, bridges);
  if (driverLinksToChannel(jump)) {
    return { kind: "channel", jump };
  }
  if (driver.kind === "hanging_bridge") {
    return { kind: "playbook", cardId: "circuit_bridge" };
  }
  if (driver.kind === "new_motor") {
    const center = (driver.center ?? "").trim();
    if (center) return { kind: "center", center };
  }
  if (driver.kind === "shared_compass") {
    return { kind: "center", center: "G" };
  }
  if (driver.kind === "mutual_or_single_flow") {
    return { kind: "playbook", cardId: "circuit_bridge" };
  }
  if (
    driver.kind === "sacral_asymmetry" ||
    driver.kind === "double_emotional" ||
    driver.kind === "authority_speed_gap"
  ) {
    return { kind: "playbook", cardId: "somatic_playbook" };
  }
  if (driver.kind === "shared_authority") {
    return options?.isPartner
      ? { kind: "love", elementId: "soul-love-decide" }
      : { kind: "none" };
  }
  return { kind: "none" };
}

export type SoulDriverTone = "spark" | "shared" | "growth" | "solo" | "neutral";

export function driverTone(driver: SoulDriver, target: SoulDriverTarget): SoulDriverTone {
  if (target.kind === "channel") {
    if (target.jump.role === "electromagnetic") return "spark";
    if (target.jump.role === "companionship") return "shared";
    if (target.jump.role === "compromise") return "growth";
    if (target.jump.role === "dominance") return "solo";
  }
  switch (driver.kind) {
    case "electromagnetic":
    case "intimacy_lock":
    case "hanging_bridge":
    case "new_motor":
      return "spark";
    case "companionship":
    case "mutual_or_single_flow":
    case "shared_authority":
    case "shared_compass":
    case "integration_triad":
      return "shared";
    case "compromise":
    case "sacral_asymmetry":
    case "double_emotional":
    case "authority_speed_gap":
      return "growth";
    case "dominance":
      return "solo";
    default:
      return "neutral";
  }
}

export type ChannelGateSplit = {
  selfLabel: string;
  friendLabel: string;
  selfTone: "full" | "half" | "open";
  friendTone: "full" | "half" | "open";
  connector: "spark" | "shared" | "edge" | "solo";
  summary: string;
};

export function resolveChannelGateSplit(
  entry: Pick<SoulChannelEntry, "role" | "gates" | "holder" | "full">,
  locale: string,
  options?: {
    friendName?: string | null;
    selfGates?: ReadonlySet<number> | null;
    friendGates?: ReadonlySet<number> | null;
  },
): ChannelGateSplit {
  const gates = [...entry.gates].sort((a, b) => a - b);
  const gateTxt = gates.length ? gates.join("-") : "";
  const friendName = (options?.friendName ?? "").trim();
  const themLabel = friendName || soulUpgradeText(locale, "soul.upgrade.channels.them");
  const selfGates = options?.selfGates ?? null;
  const friendGates = options?.friendGates ?? null;

  if (entry.role === "electromagnetic") {
    const sHits = gates.filter((g) => selfGates?.has(g));
    const fHits = gates.filter((g) => friendGates?.has(g));
    if (sHits.length === 1 && fHits.length === 1 && sHits[0] !== fHits[0]) {
      const selfGate = sHits[0];
      const friendGate = fHits[0];
      return {
        selfLabel: soulUpgradeText(locale, "soul.upgrade.channels.gateSingle", { gate: selfGate }),
        friendLabel: soulUpgradeText(locale, "soul.upgrade.channels.gateSingle", {
          gate: friendGate,
        }),
        selfTone: "half",
        friendTone: "half",
        connector: "spark",
        summary: soulUpgradeText(locale, "soul.upgrade.channels.split.electromagnetic.named", {
          selfGate,
          friendGate,
          name: themLabel,
        }),
      };
    }
    return {
      selfLabel: soulUpgradeText(locale, "soul.upgrade.channels.gateOne"),
      friendLabel: soulUpgradeText(locale, "soul.upgrade.channels.gateOne"),
      selfTone: "half",
      friendTone: "half",
      connector: "spark",
      summary: computeChannelOwnershipLabel("electromagnetic", entry, locale),
    };
  }

  if (entry.role === "companionship") {
    const bothLabel = soulUpgradeText(locale, "soul.upgrade.channels.gateBoth", { gates: gateTxt });
    return {
      selfLabel: bothLabel,
      friendLabel: bothLabel,
      selfTone: "full",
      friendTone: "full",
      connector: "shared",
      summary: friendName
        ? soulUpgradeText(locale, "soul.upgrade.channels.split.companionship.named", {
            gates: gateTxt,
            name: friendName,
          })
        : computeChannelOwnershipLabel("companionship", entry, locale),
    };
  }

  if (entry.role === "compromise") {
    const fullLabel = soulUpgradeText(locale, "soul.upgrade.channels.gateFull", { gates: gateTxt });
    if (entry.full === "self") {
      const fHits = gates.filter((g) => friendGates?.has(g));
      const hangingGate = fHits.length === 1 ? fHits[0] : null;
      return {
        selfLabel: fullLabel,
        friendLabel:
          hangingGate != null
            ? soulUpgradeText(locale, "soul.upgrade.channels.gateOnly", { gate: hangingGate })
            : soulUpgradeText(locale, "soul.upgrade.channels.gateOne"),
        selfTone: "full",
        friendTone: "half",
        connector: "edge",
        summary:
          friendName && hangingGate != null
            ? soulUpgradeText(locale, "soul.upgrade.channels.split.compromise.youNamed", {
                gates: gateTxt,
                hangingGate,
                name: friendName,
              })
            : friendName
              ? soulUpgradeText(locale, "soul.upgrade.channels.split.compromise.youNamedNoGate", {
                  gates: gateTxt,
                  name: friendName,
                })
              : computeChannelOwnershipLabel("compromise", entry, locale),
      };
    }
    if (entry.full === "friend") {
      const sHits = gates.filter((g) => selfGates?.has(g));
      const hangingGate = sHits.length === 1 ? sHits[0] : null;
      return {
        selfLabel:
          hangingGate != null
            ? soulUpgradeText(locale, "soul.upgrade.channels.gateOnly", { gate: hangingGate })
            : soulUpgradeText(locale, "soul.upgrade.channels.gateOne"),
        friendLabel: fullLabel,
        selfTone: "half",
        friendTone: "full",
        connector: "edge",
        summary:
          friendName && hangingGate != null
            ? soulUpgradeText(locale, "soul.upgrade.channels.split.compromise.theyNamed", {
                gates: gateTxt,
                hangingGate,
                name: friendName,
              })
            : friendName
              ? soulUpgradeText(locale, "soul.upgrade.channels.split.compromise.theyNamedNoGate", {
                  gates: gateTxt,
                  name: friendName,
                })
              : computeChannelOwnershipLabel("compromise", entry, locale),
      };
    }
    return {
      selfLabel: soulUpgradeText(locale, "soul.upgrade.channels.gateOne"),
      friendLabel: fullLabel,
      selfTone: "half",
      friendTone: "full",
      connector: "edge",
      summary: computeChannelOwnershipLabel("compromise", entry, locale),
    };
  }

  // dominance
  const fullLabel = soulUpgradeText(locale, "soul.upgrade.channels.gateFull", { gates: gateTxt });
  const openLabel = soulUpgradeText(locale, "soul.upgrade.channels.gateOpen");
  if (entry.holder === "friend") {
    return {
      selfLabel: openLabel,
      friendLabel: fullLabel,
      selfTone: "open",
      friendTone: "full",
      connector: "solo",
      summary: friendName
        ? soulUpgradeText(locale, "soul.upgrade.channels.split.dominance.theyNamed", {
            gates: gateTxt,
            name: friendName,
          })
        : computeChannelOwnershipLabel("dominance", entry, locale),
    };
  }
  return {
    selfLabel: fullLabel,
    friendLabel: openLabel,
    selfTone: "full",
    friendTone: "open",
    connector: "solo",
    summary:
      entry.holder === "self" && friendName
        ? soulUpgradeText(locale, "soul.upgrade.channels.split.dominance.youNamed", {
            gates: gateTxt,
            name: friendName,
          })
        : computeChannelOwnershipLabel("dominance", entry, locale),
  };
}
