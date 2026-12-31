import type { TodayIndicationPayload } from "@/lib/api";

export type ProtocolStackSnap = {
  protocol: Record<string, unknown>;
  indication: TodayIndicationPayload | null;
  day: string;
  tz: string | null;
};

// Last good stack for one user, one chart, and one novelty day.
// Same day key family as protocol leads (user, chart, day).
// A snapshot is ignored when its day or timezone does not match.
// Shelf rebuilds, timezone changes, and sign-out drop the entry.
const protocolStackMemory = new Map<string, ProtocolStackSnap>();
let protocolStackEpoch = 0;

export function nextProtocolStackEpoch(): number {
  protocolStackEpoch += 1;
  return protocolStackEpoch;
}

export function isCurrentProtocolStackEpoch(epoch: number): boolean {
  return epoch === protocolStackEpoch;
}

export function protocolStackKey(userId: number, chartId: number, day: string): string {
  return `hd-biohack:protocol-stack:v1:${userId}:${chartId}:${day}`;
}

function parseProtocolStackSnap(raw: string): ProtocolStackSnap | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ProtocolStackSnap> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (!parsed.protocol || typeof parsed.protocol !== "object") return null;
    if (typeof parsed.day !== "string") return null;
    const tz = parsed.tz ?? null;
    if (tz != null && typeof tz !== "string") return null;
    const indication = parsed.indication ?? null;
    return {
      protocol: parsed.protocol as Record<string, unknown>,
      indication:
        indication && typeof indication === "object" ? (indication as TodayIndicationPayload) : null,
      day: parsed.day,
      tz,
    };
  } catch {
    return null;
  }
}

export function readProtocolStack(
  userId: number,
  chartId: number,
  day: string,
  tz: string | null,
): ProtocolStackSnap | null {
  const key = protocolStackKey(userId, chartId, day);
  const mem = protocolStackMemory.get(key) ?? null;
  let snap = mem;
  if (!snap && typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) snap = parseProtocolStackSnap(raw);
    } catch {
      snap = null;
    }
  }
  if (!snap) return null;
  // Day rollover is a different key. A mismatched day or timezone is ignored.
  if (snap.day !== day || (snap.tz ?? null) !== (tz ?? null)) {
    protocolStackMemory.delete(key);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    }
    return null;
  }
  protocolStackMemory.set(key, snap);
  return snap;
}

export function writeProtocolStack(
  userId: number,
  chartId: number,
  day: string,
  tz: string | null,
  protocol: Record<string, unknown>,
  indication: TodayIndicationPayload | null,
) {
  const key = protocolStackKey(userId, chartId, day);
  const snap: ProtocolStackSnap = { protocol, indication, day, tz };
  protocolStackMemory.set(key, snap);
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(snap));
  } catch {
    /* ignore quota */
  }
}

export function patchProtocolStackIndication(
  userId: number,
  chartId: number,
  day: string,
  tz: string | null,
  indication: TodayIndicationPayload,
) {
  const snap = readProtocolStack(userId, chartId, day, tz);
  if (!snap) return;
  writeProtocolStack(userId, chartId, day, tz, snap.protocol, indication);
}

export function dropProtocolStack(userId: number, chartId: number) {
  const prefix = `hd-biohack:protocol-stack:v1:${userId}:${chartId}:`;
  for (const key of Array.from(protocolStackMemory.keys())) {
    if (key.startsWith(prefix)) protocolStackMemory.delete(key);
  }
  if (typeof window === "undefined") return;
  try {
    const doomed: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(prefix)) doomed.push(key);
    }
    for (const key of doomed) sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function clearProtocolStackCaches() {
  protocolStackMemory.clear();
  protocolStackEpoch += 1;
  if (typeof window === "undefined") return;
  try {
    const doomed: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith("hd-biohack:protocol-stack:")) doomed.push(key);
    }
    for (const key of doomed) sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
