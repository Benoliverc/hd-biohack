import { pruneDatedStorageKeys } from "@/lib/pruneDatedStorage";

export const PROTOCOL_LEADS_PREFIX = "hd-biohack:protocol-leads:v1:";

export type LeadFingerprintWhatsNew = {
  summary?: string;
  lead_fingerprint?: string;
  [key: string]: unknown;
};

export function leadFpKey(userId: number, chartId: number, day: string): string {
  return `${PROTOCOL_LEADS_PREFIX}${userId}:${chartId}:${day}`;
}

export function prevDayKeyFromYmd(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return dayKey;
  const prev = new Date(Date.UTC(y, m - 1, d, 12) - 86_400_000);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  return `${prev.getUTCFullYear()}-${pad2(prev.getUTCMonth() + 1)}-${pad2(prev.getUTCDate())}`;
}

export function loadLeadFingerprint(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { fingerprint?: string };
    return typeof parsed?.fingerprint === "string" && parsed.fingerprint
      ? parsed.fingerprint
      : null;
  } catch {
    return null;
  }
}

export function saveLeadFingerprint(
  key: string,
  fingerprint: string,
  whatsNew?: LeadFingerprintWhatsNew | null,
): void {
  if (typeof window === "undefined") return;
  pruneDatedStorageKeys(PROTOCOL_LEADS_PREFIX, 45);
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ fingerprint, whats_new: whatsNew ?? null, saved_at: Date.now() }),
    );
  } catch {
    /* ignore quota */
  }
}
