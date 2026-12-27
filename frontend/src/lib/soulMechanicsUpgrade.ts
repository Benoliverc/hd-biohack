import type {
  CopyPart,
  SoulCard,
  SoulDriver,
  SoulPartnerNuance,
} from "@/lib/api";
import { todaySoulMessages as todaySoulEn } from "@/lib/i18n/messages/todaySoul.en";
import { todaySoulMessages as todaySoulNl } from "@/lib/i18n/messages/todaySoul.nl";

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
  /** True when the target sits inside the Solo Strengths accordion. */
  expandSolo: boolean;
};

export type CompromiseTuning = {
  channelId: string;
  headline: string;
  body: string;
  /** The "What to do" / "Wat te doen" guidance, without that lead-in. */
  tryThis: string;
  headlinePart: CopyPart | null;
  bodyPart: CopyPart | null;
};

const EN_TABLE = todaySoulEn as unknown as Record<string, string>;
const NL_TABLE = todaySoulNl as unknown as Record<string, string>;

export function isDutchLocale(locale: string | null | undefined): boolean {
  return (locale ?? "").trim().toLowerCase().startsWith("nl");
}

export function soulUpgradeText(
  locale: string | null | undefined,
  key: SoulUpgradeKey,
  vars?: SoulUpgradeVars,
): string {
  const table = isDutchLocale(locale) ? NL_TABLE : EN_TABLE;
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
  const table = isDutchLocale(locale) ? NL_TABLE : EN_TABLE;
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
    label = label.replace(/\s*\(\)/, "");
  }
  if (kind === "hanging_bridge" && driver.gate == null) {
    label = label.replace(/\s*\{gate\}/, "").trim();
  }
  return label;
}

export function formatSpectrumDriverPoints(driver: SoulDriver, locale: string): string {
  const pts = Number(driver.pts);
  if (!Number.isFinite(pts)) return "";
  return soulUpgradeText(locale, "soul.upgrade.spectrum.points", { pts });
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

const TRY_LEAD = /(?:^|\n)\s*(?:What to do|Wat te doen)\s*:\s*/i;

export function extractTryThis(body: string): string {
  const match = TRY_LEAD.exec(body);
  if (!match) {
    const parts = body.split(/\n\s*\n/);
    return (parts.length > 1 ? parts[parts.length - 1] : body).trim();
  }
  return body.slice(match.index + match[0].length).trim();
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
    const tuning: CompromiseTuning = {
      channelId,
      headline: block.headline ?? "",
      body: block.body ?? "",
      tryThis: extractTryThis(block.body ?? ""),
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
    expandSolo: entry.role === "dominance",
  };
}

export const SOUL_CHANNELS_SECTION_ID = "soul-completed-channels";

export const SOUL_CHANNEL_JUMP_EVENT = "soul-upgrade-jump-channel";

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

  return section;
}

export function driverLinksToChannel(jump: SoulChannelJump): boolean {
  return Boolean(jump.channelId || jump.channelName || jump.role);
}
