/**
 * Batch B frontend & mobile regression assertions (pure Node 22).
 * Run: node scripts/assert-audit-batch-b.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(scriptsDir, "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

// --- Runtime test: outbox preserves entries enqueued or updated mid-flush ---
const store = new Map();
const prevWindow = globalThis.window;
const prevLocalStorage = globalThis.localStorage;
const mockLocalStorage = {
  get length() {
    return store.size;
  },
  key(i) {
    return Array.from(store.keys())[i] ?? null;
  },
  getItem(k) {
    return store.has(k) ? store.get(k) : null;
  },
  setItem(k, v) {
    store.set(k, String(v));
  },
  removeItem(k) {
    store.delete(k);
  },
  clear() {
    store.clear();
  },
};
globalThis.window = { localStorage: mockLocalStorage };
globalThis.localStorage = mockLocalStorage;

try {
  const pc = await import("../src/lib/protocolCompletions.ts");
  pc.enqueuePendingCompletion({
    userId: 7,
    chartId: 11,
    day: "2026-12-31",
    itemId: "move:a",
    payload: {
      chart_id: 11,
      day: "2026-12-31",
      item_id: "move:a",
      kind: "move",
      label: "First",
      done: true,
    },
  });
  // Ensure the updated entry queued mid-flush gets a strictly newer queuedAt timestamp.
  const initial = pc.loadPendingCompletions();
  assert.equal(initial.length, 1);

  const flushed = await pc.flushPendingCompletions(7, async (_uid, payload) => {
    if (payload.item_id === "move:a") {
      // Wait 2ms so Date.now() advances before re-enqueueing move:a + adding move:b.
      await new Promise((r) => setTimeout(r, 5));
      pc.enqueuePendingCompletion({
        userId: 7,
        chartId: 11,
        day: "2026-12-31",
        itemId: "move:a",
        payload: { ...payload, done: false, label: "Updated mid-flush" },
      });
      pc.enqueuePendingCompletion({
        userId: 7,
        chartId: 11,
        day: "2026-12-31",
        itemId: "move:b",
        payload: {
          chart_id: 11,
          day: "2026-12-31",
          item_id: "move:b",
          kind: "baseline",
          label: "Added mid-flush",
          done: true,
        },
      });
    }
  });
  assert.equal(flushed, 1);
  const remaining = pc.loadPendingCompletions();
  assert.equal(remaining.length, 2, "both updated and new mid-flush entries must be kept");
  const updatedA = remaining.find((r) => r.itemId === "move:a");
  const addedB = remaining.find((r) => r.itemId === "move:b");
  assert.ok(updatedA && updatedA.payload.done === false);
  assert.ok(addedB && addedB.payload.done === true);
} finally {
  if (prevWindow === undefined) delete globalThis.window;
  else globalThis.window = prevWindow;
  if (prevLocalStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = prevLocalStorage;
}

// --- Static guards for Batch B fixes ---
const storeSrc = read("src/lib/store.tsx");
assert.match(storeSrc, /clearProtocolStackCaches/);
assert.match(storeSrc, /refreshGenRef\.current \+= 1;[\s\S]{0,120}setUsersLoading\(false\);[\s\S]{0,120}setUsersError\(null\);/);
assert.match(storeSrc, /purgeUserLocalCaches\(\)/);

const sessionSrc = read("src/lib/session.ts");
assert.match(sessionSrc, /let sessionMutationEpoch = 0;/);
assert.match(sessionSrc, /enqueuePreferenceOp/);
assert.match(sessionSrc, /if \(epoch !== sessionMutationEpoch\)/);

const bridgeSrc = read("src/components/MobileBridge.tsx");
const styleIdx = bridgeSrc.indexOf("StatusBar.setStyle");
const bgIdx = bridgeSrc.indexOf("StatusBar.setBackgroundColor");
assert.ok(styleIdx > 0 && bgIdx > styleIdx, "StatusBar.setStyle must run before Android setBackgroundColor");
assert.match(bridgeSrc, /Capacitor\.getPlatform\(\) === "android"/);
assert.match(bridgeSrc, /effectivelySignedIn\s*=\s*Boolean\(user\)\s*\|\|\s*Boolean\(usersError && readSessionToken\(\)\)/);
assert.match(bridgeSrc, /z-40 border-b border-border bg-elevated/);
assert.doesNotMatch(bridgeSrc, /z-\[60\]/);
assert.match(bridgeSrc, /clearAllApiCaches\(\)/);
assert.match(bridgeSrc, /baseline:reconnect/);

const soulSrc = read("src/app/soul/page.tsx");
assert.match(soulSrc, /chartsReqRef/);
assert.match(soulSrc, /setReading\(null\);\s*setSyncLoading\(true\);/);
assert.match(soulSrc, /if \(!result \|\| syncLoading\) return;/);
assert.match(soulSrc, /maxPeople=\{10\}/);
assert.doesNotMatch(soulSrc, /maxPeople=\{20\}/);

const sheetSrc = read("src/components/AddPersonSheet.tsx");
assert.match(sheetSrc, /maxPeople = 10/);
assert.match(sheetSrc, /handleClose[\s\S]{0,100}resetForm\(\)/);

const todayIndSrc = read("src/components/TodayIndication.tsx");
assert.match(todayIndSrc, /putQueueRef/);
assert.match(todayIndSrc, /value=\{noteDraft\}/);
assert.doesNotMatch(todayIndSrc, /key=\{`\$\{moveId\}:\$\{moveNote\}`\}/);

const biohackSrc = read("src/app/biohack/page.tsx");
assert.match(biohackSrc, /from "@\/lib\/protocolStackCache"/);
assert.match(biohackSrc, /completionsRef\.current = next;\s*setCompletions\(next\);/);
assert.match(biohackSrc, /const patchUsual[\s\S]{0,700}loadProtocol\(\{ rebuild: true \}\)/);
assert.match(biohackSrc, /removingRef\.current/);

const homeLiveSrc = read("src/lib/useHomeLive.ts");
assert.match(homeLiveSrc, /pendingItemIdsForDay\(userId, chartId, day\)/);
assert.match(homeLiveSrc, /previewAsFree/);

const globalErrorSrc = read("src/app/global-error.tsx");
assert.match(globalErrorSrc, /window\.location\.assign\("\/transits\/"\)/);

const resetPwSrc = read("src/app/reset-password/page.tsx");
assert.match(resetPwSrc, /window\.history\.replaceState\(null, "", window\.location\.pathname\)/);

const appShellSrc = read("src/components/AppShell.tsx");
assert.match(appShellSrc, /pathname === "\/reset-password"/);

const transitsSrc = read("src/app/transits/page.tsx");
assert.doesNotMatch(transitsSrc, /\{error && youChart \? <p className="text-sm text-danger">\{error\}<\/p> : null\}/);
assert.match(transitsSrc, /baseline:reconnect/);

console.log("PASS: assert-audit-batch-b.mjs");
