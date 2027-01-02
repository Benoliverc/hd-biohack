/**
 * Unit + static wiring guards for loop-proof stale-chunk auto-reload recovery.
 * Pure Node 22 ESM, zero external deps.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(frontendRoot, rel), "utf8");

const {
  CHUNK_RECOVERY_COOLDOWN_MS,
  CHUNK_RECOVERY_STORAGE_KEY,
  attemptStaleChunkRecovery,
  isStaleChunkError,
} = await import("../src/lib/chunkLoadRecovery.ts");

// 1. Positive stale-chunk detections
const safariErr = new TypeError("undefined is not an object (evaluating 'd[e].call')");
assert.equal(isStaleChunkError(safariErr), true);
assert.equal(isStaleChunkError("undefined is not an object (evaluating 'd[e].call')"), true);
assert.equal(
  isStaleChunkError("Cannot read properties of undefined (reading 'call')"),
  true,
);
assert.equal(
  isStaleChunkError('can\'t access property "call", d[e] is undefined'),
  true,
);
assert.equal(isStaleChunkError({ name: "ChunkLoadError", message: "boom" }), true);
assert.equal(isStaleChunkError("Loading chunk 412 failed."), true);
assert.equal(isStaleChunkError("Loading CSS chunk 89 failed."), true);
assert.equal(
  isStaleChunkError(
    "Failed to fetch dynamically imported module: https://hdbaseline.com/_next/static/chunks/1.js",
  ),
  true,
);
assert.equal(isStaleChunkError("Importing a module script failed."), true);
assert.equal(isStaleChunkError("error loading dynamically imported module"), true);

// 2. Negative detections (must never trigger auto-reload)
for (const benign of [
  "Failed to fetch",
  "TypeError: undefined",
  "undefined is not an object (evaluating 'user.name')",
  "NetworkError when attempting to fetch resource",
  null,
  undefined,
  {},
  "",
]) {
  assert.equal(isStaleChunkError(benign), false, `Should ignore: ${String(benign)}`);
}

// 3. Recovery state machine (cooldown, native, offline, storage errors, non-chunk errors)
function createMockStorage() {
  const map = new Map();
  return {
    map,
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}

const storage = createMockStorage();
let reloads = 0;
const reload = () => {
  reloads += 1;
};

// First stale-chunk error online on web reloads once and records timestamp.
assert.equal(
  attemptStaleChunkRecovery(safariErr, { isNative: false, online: true, now: 1_000, storage, reload }),
  true,
);
assert.equal(reloads, 1);
assert.equal(storage.getItem(CHUNK_RECOVERY_STORAGE_KEY), "1000");

// Second error within cooldown must NOT reload (loop-proof).
assert.equal(
  attemptStaleChunkRecovery(safariErr, {
    isNative: false,
    online: true,
    now: 1_000 + CHUNK_RECOVERY_COOLDOWN_MS - 1,
    storage,
    reload,
  }),
  false,
);
assert.equal(reloads, 1);

// Third error at/after cooldown reloads again and updates timestamp.
const later = 1_000 + CHUNK_RECOVERY_COOLDOWN_MS;
assert.equal(
  attemptStaleChunkRecovery(safariErr, { isNative: false, online: true, now: later, storage, reload }),
  true,
);
assert.equal(reloads, 2);
assert.equal(storage.getItem(CHUNK_RECOVERY_STORAGE_KEY), String(later));

// Native Capacitor never reloads.
assert.equal(
  attemptStaleChunkRecovery(safariErr, {
    isNative: true,
    online: true,
    now: later + CHUNK_RECOVERY_COOLDOWN_MS + 10,
    storage: createMockStorage(),
    reload,
  }),
  false,
);
assert.equal(reloads, 2);

// Offline browser never reloads.
assert.equal(
  attemptStaleChunkRecovery(safariErr, {
    isNative: false,
    online: false,
    now: later + CHUNK_RECOVERY_COOLDOWN_MS + 10,
    storage: createMockStorage(),
    reload,
  }),
  false,
);
assert.equal(reloads, 2);

// Throwing sessionStorage.setItem fails safe without reloading.
assert.equal(
  attemptStaleChunkRecovery(safariErr, {
    isNative: false,
    online: true,
    now: 500_000,
    storage: {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    },
    reload,
  }),
  false,
);
assert.equal(reloads, 2);

// Null storage fails safe without reloading.
assert.equal(
  attemptStaleChunkRecovery(safariErr, {
    isNative: false,
    online: true,
    now: 500_000,
    storage: null,
    reload,
  }),
  false,
);
assert.equal(reloads, 2);

// Non-chunk error never reloads.
assert.equal(
  attemptStaleChunkRecovery(new Error("Failed to fetch"), {
    isNative: false,
    online: true,
    now: 500_000,
    storage: createMockStorage(),
    reload,
  }),
  false,
);
assert.equal(reloads, 2);

// 4. Static wiring checks
const mobileBridge = read("src/components/MobileBridge.tsx");
const errorBoundary = read("src/app/error.tsx");
const globalError = read("src/app/global-error.tsx");
const helperSrc = read("src/lib/chunkLoadRecovery.ts");

assert.match(mobileBridge, /from "@\/lib\/chunkLoadRecovery"/);
assert.match(mobileBridge, /attemptStaleChunkRecovery\(err,\s*\{\s*isNative:/);
assert.match(mobileBridge, /tryRecover\(errEvent\.error\)\s*\|\|\s*tryRecover\(errEvent\.message\)/);
assert.match(mobileBridge, /tryRecover\(reason\)/);
assert.match(mobileBridge, /window\.addEventListener\("error",\s*onError,\s*\{\s*capture:\s*true\s*\}\)/);

for (const [label, src] of [
  ["error.tsx", errorBoundary],
  ["global-error.tsx", globalError],
]) {
  assert.match(src, /from "@\/lib\/chunkLoadRecovery"/, `${label} imports chunkLoadRecovery`);
  assert.match(src, /attemptStaleChunkRecovery\(error,/, `${label} invokes attemptStaleChunkRecovery`);
  assert.match(src, /isStaleChunkError\(error\)/, `${label} checks isStaleChunkError on retry`);
  assert.match(src, /window\.location\.reload\(\)/, `${label} reloads on stale-chunk retry`);
  assert.match(src, /reportClientError\(/, `${label} keeps reportClientError`);
}

assert.doesNotMatch(helperSrc, /[\u2013\u2014]/, "chunkLoadRecovery.ts avoids em/en dashes");

console.log("PASS assert-chunk-load-recovery (unit + wiring checks verified)");
