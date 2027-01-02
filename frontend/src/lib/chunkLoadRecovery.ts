/**
 * Loop-proof one-time auto-reload recovery for stale Next.js deploy chunks
 * (version skew on web browsers, including iOS Safari module-loader TypeErrors).
 * Zero runtime imports so pure Node 22 guards can unit-test it directly.
 */

export const CHUNK_RECOVERY_STORAGE_KEY = "hd-biohack:chunk-reload-ts";
export const CHUNK_RECOVERY_COOLDOWN_MS = 60_000;

const STALE_CHUNK_PATTERNS: RegExp[] = [
  /\bChunkLoadError\b/i,
  /loading\s+(?:css\s+)?chunk\s+\S+\s+failed/i,
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /undefined is not an object \(evaluating ['"](?:[a-zA-Z0-9_$]+\.)*[a-zA-Z0-9_$]+\[[a-zA-Z0-9_$]+\]\.call['"]\)/i,
  /cannot read propert(?:y 'call' of undefined|ies of undefined \(reading 'call'\))/i,
  /can't access property ["']call["'],\s*(?:[a-zA-Z0-9_$]+\.)*[a-zA-Z0-9_$]+\[[a-zA-Z0-9_$]+\] is undefined/i,
  /\/_next\/static\/.*\.(?:js|css)/i,
];

type MinimalStorage = Pick<Storage, "getItem" | "setItem">;

export type StaleChunkRecoveryOptions = {
  isNative?: boolean;
  online?: boolean;
  now?: number;
  storage?: MinimalStorage | null;
  reload?: () => void;
};

function extractErrorParts(err: unknown): { name: string; message: string } {
  if (err == null) return { name: "", message: "" };
  if (typeof err === "string") return { name: "", message: err };
  if (typeof err === "object") {
    const rec = err as { name?: unknown; message?: unknown };
    return {
      name: typeof rec.name === "string" ? rec.name : "",
      message: typeof rec.message === "string" ? rec.message : "",
    };
  }
  return { name: "", message: "" };
}

export function isStaleChunkError(err: unknown): boolean {
  const { name, message } = extractErrorParts(err);
  if (name === "ChunkLoadError") return true;
  if (!message) return false;
  return STALE_CHUNK_PATTERNS.some((re) => re.test(message));
}

function detectNativeFallback(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const win = window as { Capacitor?: { isNativePlatform?: () => boolean } };
    return win.Capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

export function attemptStaleChunkRecovery(
  err: unknown,
  opts?: StaleChunkRecoveryOptions,
): boolean {
  const isNative = opts?.isNative !== undefined ? opts.isNative : detectNativeFallback();
  if (isNative) return false;
  if (!isStaleChunkError(err)) return false;

  const isOnline =
    opts?.online !== undefined
      ? opts.online
      : typeof navigator === "undefined"
        ? true
        : navigator.onLine !== false;
  if (!isOnline) return false;

  let storage: MinimalStorage | null = null;
  try {
    storage =
      opts && "storage" in opts
        ? (opts.storage ?? null)
        : typeof window !== "undefined"
          ? window.sessionStorage
          : null;
  } catch {
    return false;
  }
  if (!storage) return false;

  const now = opts?.now ?? Date.now();
  try {
    const rawPrev = storage.getItem(CHUNK_RECOVERY_STORAGE_KEY);
    const prev = rawPrev != null && rawPrev !== "" ? Number(rawPrev) : NaN;
    if (Number.isFinite(prev) && Math.abs(now - prev) < CHUNK_RECOVERY_COOLDOWN_MS) {
      return false;
    }
  } catch {
    return false;
  }

  try {
    storage.setItem(CHUNK_RECOVERY_STORAGE_KEY, String(now));
  } catch {
    return false;
  }

  try {
    if (opts?.reload) {
      opts.reload();
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
    return true;
  } catch {
    return false;
  }
}
