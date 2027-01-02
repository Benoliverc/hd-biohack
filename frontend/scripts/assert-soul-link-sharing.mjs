/**
 * Soul Link Sharing v2 invariants and pure-TS QR encoder verification.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-soul-link-sharing.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(root, "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

// 1. Unit-test pure-TS ISO 18004 QR encoder via Node 22 stripTypeScriptTypes
assert.equal(typeof stripTypeScriptTypes, "function", "Node 22 stripTypeScriptTypes required");
const qrJs = stripTypeScriptTypes(read("src/lib/soulInviteQr.ts"), { mode: "strip" });
const qrMod = await import(
  `data:text/javascript;base64,${Buffer.from(qrJs, "utf8").toString("base64")}`
);

const sampleUrl = "https://hdbaseline.com/meet?c=Ab3xK9mPq2wZ7rT4";
const qr1 = qrMod.encodeQrMatrix(sampleUrl);
const qr2 = qrMod.encodeQrMatrix(sampleUrl);
assert.equal(qr1.size, 33, `expected V4-Q 33x33 matrix for 46-byte URL, got ${qr1.size}`);
assert.deepEqual(qr1.modules, qr2.modules, "QR encoding must be deterministic");

function assertFinder(modules, top, left) {
  for (let dr = 0; dr < 7; dr += 1) {
    for (let dc = 0; dc < 7; dc += 1) {
      const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      const expected = onBorder || inCenter;
      assert.equal(
        modules[top + dr][left + dc],
        expected,
        `Finder mismatch at (${top + dr}, ${left + dc})`,
      );
    }
  }
}
assertFinder(qr1.modules, 0, 0);
assertFinder(qr1.modules, 0, qr1.size - 7);
assertFinder(qr1.modules, qr1.size - 7, 0);

// Timing patterns on row 6 and col 6 between separators
for (let i = 8; i < qr1.size - 8; i += 1) {
  const expected = i % 2 === 0;
  assert.equal(qr1.modules[6][i], expected, `Horizontal timing mismatch at col ${i}`);
  assert.equal(qr1.modules[i][6], expected, `Vertical timing mismatch at row ${i}`);
}
// Always-dark module at (4*version + 9, 8) == (size - 8, 8)
assert.equal(qr1.modules[qr1.size - 8][8], true, "Always-dark module must be true");

const svg = qrMod.qrMatrixToSvgPath(qr1.modules, 3, 2.2);
assert.equal(svg.viewBox, qr1.size + 6, "viewBox includes quiet zone on both sides");
assert.ok(svg.path.length > 500 && svg.path.startsWith("M"), "SVG path must be populated");

// 1b. Independent ISO/IEC 18004 QR decoder (Level Q, V1..V6) + RS syndrome + erasure budget test
const DEC_VERSIONS = [
  { version: 1, size: 21, total: 26, data: 13, ecc: 13, blocks: [13], aligns: [] },
  { version: 2, size: 25, total: 44, data: 22, ecc: 22, blocks: [22], aligns: [6, 18] },
  { version: 3, size: 29, total: 70, data: 34, ecc: 18, blocks: [17, 17], aligns: [6, 22] },
  { version: 4, size: 33, total: 100, data: 48, ecc: 26, blocks: [24, 24], aligns: [6, 26] },
  { version: 5, size: 37, total: 134, data: 62, ecc: 18, blocks: [15, 15, 16, 16], aligns: [6, 30] },
  { version: 6, size: 41, total: 172, data: 76, ecc: 24, blocks: [19, 19, 19, 19], aligns: [6, 34] },
];

const DEC_GF_EXP = new Uint8Array(512);
const DEC_GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    DEC_GF_EXP[i] = x;
    DEC_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) DEC_GF_EXP[i] = DEC_GF_EXP[i - 255];
}
const decGfMul = (a, b) => (a === 0 || b === 0 ? 0 : DEC_GF_EXP[DEC_GF_LOG[a] + DEC_GF_LOG[b]]);
const decMaskBit = (maskId, r, c) => {
  switch (maskId) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: throw new Error(`Invalid maskId ${maskId}`);
  }
};

function buildReservedMask(spec) {
  const { size, aligns } = spec;
  const res = Array.from({ length: size }, () => Array(size).fill(false));
  const markFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r >= 0 && r < size && c >= 0 && c < size) res[r][c] = true;
      }
    }
  };
  markFinder(0, 0);
  markFinder(0, size - 7);
  markFinder(size - 7, 0);
  for (const ar of aligns) {
    for (const ac of aligns) {
      if (res[ar][ac]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) res[ar + dr][ac + dc] = true;
      }
    }
  }
  for (let i = 8; i < size - 8; i += 1) {
    res[6][i] = true;
    res[i][6] = true;
  }
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      res[8][i] = true;
      res[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i += 1) res[8][size - 1 - i] = true;
  for (let i = 0; i < 7; i += 1) res[size - 1 - i][8] = true;
  res[size - 8][8] = true;
  return res;
}

function readDataPositions(spec, reserved) {
  const { size } = spec;
  const positions = [];
  let goingUp = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const r = goingUp ? size - 1 - step : step;
      for (let lr = 0; lr < 2; lr += 1) {
        const c = right - lr;
        if (!reserved[r][c]) positions.push([r, c]);
      }
    }
    goingUp = !goingUp;
  }
  return positions;
}

function buildInterleaveMap(spec) {
  const map = [];
  const maxData = Math.max(...spec.blocks);
  for (let i = 0; i < maxData; i += 1) {
    for (let b = 0; b < spec.blocks.length; b += 1) {
      if (i < spec.blocks[b]) map.push({ blockIdx: b, byteIdx: i });
    }
  }
  for (let i = 0; i < spec.ecc; i += 1) {
    for (let b = 0; b < spec.blocks.length; b += 1) {
      map.push({ blockIdx: b, byteIdx: spec.blocks[b] + i });
    }
  }
  return map;
}

function bchRemainder(bits15) {
  let rem = bits15;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return rem;
}

function decodeQrMatrix(modules) {
  const size = modules.length;
  const spec = DEC_VERSIONS.find((v) => v.size === size);
  assert.ok(spec, `Unsupported QR size ${size}`);

  // Read BOTH 15-bit format copies (MSB = bit 14, LSB = bit 0)
  let copy1 = 0;
  for (let i = 0; i <= 5; i += 1) copy1 = (copy1 << 1) | (modules[8][i] ? 1 : 0);
  copy1 = (copy1 << 1) | (modules[8][7] ? 1 : 0);
  copy1 = (copy1 << 1) | (modules[8][8] ? 1 : 0);
  copy1 = (copy1 << 1) | (modules[7][8] ? 1 : 0);
  for (let i = 9; i <= 14; i += 1) copy1 = (copy1 << 1) | (modules[14 - i][8] ? 1 : 0);

  let copy2 = 0;
  for (let i = 14; i >= 8; i -= 1) copy2 = (copy2 << 1) | (modules[size - 15 + i][8] ? 1 : 0);
  for (let i = 7; i >= 0; i -= 1) copy2 = (copy2 << 1) | (modules[8][size - 1 - i] ? 1 : 0);

  assert.equal(copy1, copy2, `QR V${spec.version} format copies differ`);
  const unmaskedFmt = copy1 ^ 0x5412;
  assert.equal(bchRemainder(unmaskedFmt), 0, `QR V${spec.version} BCH(15,5) format check failed`);
  const eccBits = (unmaskedFmt >>> 13) & 0b11;
  const maskId = (unmaskedFmt >>> 10) & 0b111;
  assert.equal(eccBits, 0b11, `QR V${spec.version} ECC level must be Q (0b11), got ${eccBits}`);

  const reserved = buildReservedMask(spec);
  const positions = readDataPositions(spec, reserved);
  const totalCodewordBits = spec.total * 8;
  assert.ok(positions.length >= totalCodewordBits, `Not enough data modules in V${spec.version}`);

  const codewords = new Array(spec.total).fill(0);
  for (let bitIdx = 0; bitIdx < totalCodewordBits; bitIdx += 1) {
    const [r, c] = positions[bitIdx];
    const bit = modules[r][c] !== decMaskBit(maskId, r, c) ? 1 : 0;
    codewords[bitIdx >>> 3] = (codewords[bitIdx >>> 3] << 1) | bit;
  }

  // De-interleave into RS blocks and verify all RS GF(256) syndromes === 0
  const interleave = buildInterleaveMap(spec);
  assert.equal(interleave.length, spec.total);
  const fullBlocks = spec.blocks.map((dLen) => new Array(dLen + spec.ecc).fill(0));
  for (let cwIdx = 0; cwIdx < spec.total; cwIdx += 1) {
    const { blockIdx, byteIdx } = interleave[cwIdx];
    fullBlocks[blockIdx][byteIdx] = codewords[cwIdx];
  }
  for (let b = 0; b < fullBlocks.length; b += 1) {
    const blk = fullBlocks[b];
    for (let s = 0; s < spec.ecc; s += 1) {
      const root = DEC_GF_EXP[s];
      let val = 0;
      for (const coeff of blk) val = decGfMul(val, root) ^ coeff;
      assert.equal(val, 0, `QR V${spec.version} block ${b} RS syndrome ${s} != 0`);
    }
  }

  // Concatenate data bytes and decode Byte mode (0100) + 8-bit length + UTF-8
  const dataBits = [];
  for (let b = 0; b < fullBlocks.length; b += 1) {
    for (let i = 0; i < spec.blocks[b]; i += 1) {
      const byte = fullBlocks[b][i];
      for (let k = 7; k >= 0; k -= 1) dataBits.push((byte >>> k) & 1);
    }
  }
  const readBits = (offset, len) => {
    let v = 0;
    for (let i = 0; i < len; i += 1) v = (v << 1) | dataBits[offset + i];
    return v;
  };
  assert.equal(readBits(0, 4), 0b0100, `QR V${spec.version} mode must be Byte (0100)`);
  const byteLen = readBits(4, 8);
  const outBytes = new Uint8Array(byteLen);
  for (let i = 0; i < byteLen; i += 1) outBytes[i] = readBits(12 + i * 8, 8);
  return { version: spec.version, text: new TextDecoder("utf-8", { fatal: true }).decode(outBytes) };
}

const qrVectors = [
  { expectedVersion: 1, text: "https://a.b" },
  { expectedVersion: 2, text: "https://hdbaseline.c" },
  { expectedVersion: 3, text: "https://hdbaseline.com/meet?c=12" },
  { expectedVersion: 4, text: sampleUrl },
  { expectedVersion: 5, text: "https://hdbaseline.com/meet?c=Ab3xK9mPq2wZ7rT4&lang=nl&v=202" },
  { expectedVersion: 6, text: "https://hdbaseline.com/meet?c=Ab3xK9mPq2wZ7rT4&utm_source=baseline_app_v23" },
  { expectedVersion: 2, text: "privé·één" },
];
for (const vec of qrVectors) {
  const enc = qrMod.encodeQrMatrix(vec.text);
  const dec = decodeQrMatrix(enc.modules);
  assert.equal(dec.version, vec.expectedVersion, `Expected V${vec.expectedVersion} for "${vec.text}"`);
  assert.equal(dec.text, vec.text, `QR decode mismatch for V${vec.expectedVersion}`);
}
assert.throws(
  () => qrMod.encodeQrMatrix("a".repeat(75)),
  /too long/i,
  "QR encoder must reject payloads > 74 bytes for Level Q V6",
);

// Center emblem erasure resilience check on V4-Q (clearCenterRadius = 2.2)
{
  const v4Spec = DEC_VERSIONS[3];
  const reserved = buildReservedMask(v4Spec);
  const positions = readDataPositions(v4Spec, reserved);
  const interleave = buildInterleaveMap(v4Spec);
  const center = (v4Spec.size - 1) / 2;
  const damagedPerBlock = v4Spec.blocks.map(() => new Set());
  let clearedModules = 0;
  for (let bitIdx = 0; bitIdx < v4Spec.total * 8; bitIdx += 1) {
    const [r, c] = positions[bitIdx];
    if (Math.hypot(r - center, c - center) <= 2.2) {
      clearedModules += 1;
      const cwIdx = bitIdx >>> 3;
      const { blockIdx, byteIdx } = interleave[cwIdx];
      damagedPerBlock[blockIdx].add(byteIdx);
    }
  }
  const blindErrorBudget = Math.floor(v4Spec.ecc / 2);
  assert.ok(clearedModules > 0, "Expected center emblem to cover at least one data module");
  for (let b = 0; b < damagedPerBlock.length; b += 1) {
    assert.ok(
      damagedPerBlock[b].size <= blindErrorBudget,
      `Center emblem damages ${damagedPerBlock[b].size} bytes in block ${b}, exceeding blind budget ${blindErrorBudget}`,
    );
  }
}

// 1c. Negative virtual ID runtime unit test on soulLastSelected.ts
{
  const store = new Map();
  const prevLs = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => { store.clear(); },
  };
  try {
    const lsJs = stripTypeScriptTypes(read("src/lib/soulLastSelected.ts"), { mode: "strip" });
    const lsMod = await import(
      `data:text/javascript;base64,${Buffer.from(lsJs, "utf8").toString("base64")}`
    );
    lsMod.writeSoulLastPersonId(99, -42);
    assert.equal(lsMod.readSoulLastPersonId(99), -42, "Negative virtual ID must round-trip in localStorage");
    const picked = lsMod.pickSoulOpenPerson({
      options: [
        { id: -1, role: "person", slot_kind: "friend" },
        { id: -42, role: "person", slot_kind: "friend" },
      ],
      meId: 10,
      previousId: null,
      rememberedId: -42,
    });
    assert.equal(picked, -42, "pickSoulOpenPerson must honor remembered negative virtual ID");
    const recent = lsMod.recordSoulRecentPersonId([-1, 5, -42], -42);
    assert.deepEqual(recent, [-42, -1, 5], "recordSoulRecentPersonId must dedupe and promote negative virtual ID");
    lsMod.writeSoulRecentPersonIds(99, recent);
    assert.deepEqual(lsMod.readSoulRecentPersonIds(99), [-42, -1, 5]);
  } finally {
    if (prevLs === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLs;
  }
}

// 2. Static export safety for Capacitor mobile builds
const meetEntries = readdirSync(resolve(root, "src/app/meet"));
assert.ok(meetEntries.includes("page.tsx"), "src/app/meet/page.tsx must exist");
assert.ok(
  !meetEntries.some((name) => name.includes("[")),
  "src/app/meet must not contain dynamic [code] segments (breaks output: export)",
);
const meetPage = read("src/app/meet/page.tsx");
assert.match(meetPage, /<Suspense[\s>]/, "/meet/page.tsx wraps useSearchParams in Suspense");
assert.match(meetPage, /useSearchParams\(/, "/meet/page.tsx reads ?c= query param");

// Regression guards for Bugs #1-#4 uncovered during deep integration audit
assert.match(meetPage, /\btRef\b/, "meet/page.tsx stabilizes t via tRef");
assert.match(meetPage, /\bloadedKeyRef\b/, "meet/page.tsx guards load effect via loadedKeyRef");
assert.match(meetPage, /\bnavigatingOutRef\b/, "meet/page.tsx guards redirect via navigatingOutRef");
assert.match(
  meetPage,
  /\}, \[code, sessionReady, user, natalChart, natalBindingLoading\]\);/,
  "meet/page.tsx load effect must not depend on t",
);
const compassSheet = read("src/components/soul/EnergyCompassSheet.tsx");
assert.match(
  compassSheet,
  /node\.row\.source !== "linked"[\s\S]{0,220}data-testid="compass-open-chart"/,
  "EnergyCompassSheet hides dead /profile?person=-N link for linked rows",
);
const useHomeLiveSrc = read("src/lib/useHomeLive.ts");
const homeLiveCardsSrc = read("src/components/home/HomeLiveCards.tsx");
const todayHighlightSrc = read("src/components/TodaySoulHighlight.tsx");
assert.match(useHomeLiveSrc, /getSoulConnections\(/, "useHomeLive merges linked Soul connections");
assert.match(todayHighlightSrc, /getSoulConnections\(/, "TodaySoulHighlight merges linked Soul connections");
assert.doesNotMatch(
  homeLiveCardsSrc,
  /\{biohackingUnlocked && soul \? \(/,
  "HomeLiveCards renders live Soul card for grandfathered Free users",
);

const authGate = read("src/components/AuthGate.tsx");
const header = read("src/components/Header.tsx");
const appShell = read("src/components/AppShell.tsx");
assert.match(authGate, /MEET_PATH\s*=\s*"\/meet"/, "AuthGate whitelists /meet");
assert.match(authGate, /readPendingSoulInvite\(\)/, "AuthGate redirects pending invite after /login");
assert.match(authGate, /router\.replace\(natalChart \? "\/transits" : "\/profile"\)/, "AuthGate preserves default redirect line");
assert.match(header, /pathname === "\/meet"/, "Header hides global nav on /meet");
assert.match(appShell, /pathname === "\/meet"/, "AppShell renders /meet full-bleed");

// 3. NO Partner/Friend role selector in invite, pending banner, or /meet flow
const inviteSheet = read("src/components/soul/SoulInviteSheet.tsx");
const pendingBanner = read("src/components/soul/SoulPendingBanner.tsx");
for (const [label, src] of [
  ["SoulInviteSheet.tsx", inviteSheet],
  ["SoulPendingBanner.tsx", pendingBanner],
  ["meet/page.tsx", meetPage],
]) {
  assert.doesNotMatch(
    src,
    /add-person-role-partner|setRole\(|role === "partner"/,
    `${label} must not ask users to pick partner mode during invite/connect`,
  );
  assert.doesNotMatch(src, /[\u2013\u2014]/, `${label} must not contain em/en dashes`);
}

// 4. Decision #3 grandfathered forever unlock in FE & BE
const soulPage = read("src/app/soul/page.tsx");
const routesPy = readRepo("backend/app/api/routes.py");
assert.match(soulPage, /hasExistingSoulPeople/, "SoulPage checks existing people before gating");
assert.match(soulPage, /canAddMore=\{false\}/, "Grandfathered Free users keep read access with canAddMore=false");
assert.doesNotMatch(
  routesPy,
  /raise HTTPException\(403,\s*"Soul sync requires Pro"\)/,
  "Backend /soul/sync must not block grandfathered users",
);
assert.match(
  routesPy,
  /existing(?:_row)?\.status == "ignored" and existing(?:_row)?\.recipient_user_id == current\.id/,
  "Backend blocks ignored recipient re-spam on accept",
);
assert.match(routesPy, /def _redacted_chart_payload/, "Backend redacts raw birth fields on linked connections");
assert.match(routesPy, /SoulInvite/, "Backend uses SoulInvite model");
assert.match(routesPy, /SoulConnection/, "Backend uses SoulConnection model");
const adminSubPanels = read("src/components/admin/AdminSubPanels.tsx");
const adminPageSrc = read("src/app/admin/page.tsx");
const usagePy = readRepo("backend/app/usage.py");
assert.match(adminSubPanels, /data-testid="admin-soul-links-insights"/, "AdminSubPanels renders Soul invite links panel");
assert.match(adminPageSrc, /\{\s*id:\s*"soul_link",\s*label:\s*"Soul links"\s*\}/, "Admin Logbook wires soul_link filter");
assert.match(adminPageSrc, /data-testid="person-soul-link-status"/, "Admin Person Detail shows Soul link status");
assert.match(adminPageSrc, /data-testid="person-linked-soul-count"/, "Admin Person Detail shows linked Soul count");
assert.match(usagePy, /def compute_soul_link_stats\(/, "Backend defines compute_soul_link_stats");

// 4b. Global Soul Pending Popup, upgraded banner, CSS, layout mount, and Header tab dot
{
  const store = new Map();
  const prevSs = globalThis.sessionStorage;
  globalThis.sessionStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => { store.clear(); },
  };
  try {
    const evJs = stripTypeScriptTypes(read("src/lib/soulPendingEvents.ts"), { mode: "strip" });
    const evMod = await import(
      `data:text/javascript;base64,${Buffer.from(evJs, "utf8").toString("base64")}`
    );
    assert.equal(evMod.hasUnsnoozedPending([], []), false);
    assert.equal(evMod.hasUnsnoozedPending([10], [10]), false, "Snoozed ID hides popup");
    assert.equal(
      evMod.hasUnsnoozedPending([10, 11], [10]),
      true,
      "New unsnoozed request resurfaces popup",
    );
    evMod.writeSnoozedPendingIds(42, [10, 10, 12]);
    assert.deepEqual(evMod.readSnoozedPendingIds(42), [10, 12]);
  } finally {
    if (prevSs === undefined) delete globalThis.sessionStorage;
    else globalThis.sessionStorage = prevSs;
  }
}

const pendingPopup = read("src/components/soul/SoulPendingPopup.tsx");
const pendingCss = read("src/components/soul/soul-pending.css");
const rootLayout = read("src/app/layout.tsx");
assert.match(rootLayout, /<SoulPendingPopup\s*\/>/, "Root layout mounts SoulPendingPopup globally");
assert.match(pendingPopup, /data-testid="soul-pending-popup"/, "SoulPendingPopup has popup testid");
assert.match(pendingPopup, /pathname === "\/soul"/, "SoulPendingPopup hides on /soul to avoid duplicating banner");
for (const hiddenRoute of ['"/login"', '"/meet"', '"/admin"', '"/try"', '"/reset-password"']) {
  assert.ok(pendingPopup.includes(hiddenRoute), `SoulPendingPopup hides on ${hiddenRoute}`);
}
assert.doesNotMatch(
  pendingPopup,
  /add-person-role-partner|setRole\(|role === "partner"/,
  "SoulPendingPopup must not ask users to pick partner mode",
);
assert.doesNotMatch(pendingPopup, /[\u2013\u2014]/, "SoulPendingPopup has no em/en dashes");
assert.doesNotMatch(pendingCss, /[\u2013\u2014]/, "soul-pending.css has no em/en dashes");
assert.match(pendingBanner, /soul-pending-surface/, "SoulPendingBanner uses high-visibility terracotta surface");
assert.match(pendingCss, /#a84e2d/, "soul-pending.css defines light terracotta fill");
assert.match(pendingCss, /html\.dark \.soul-pending-surface/, "soul-pending.css defines dark terracotta fill");
assert.match(pendingCss, /prefers-reduced-motion:\s*reduce/, "soul-pending.css respects reduced motion");
assert.match(header, /data-testid="nav-soul-pending-dot"/, "Header renders Soul pending indicator dot");
assert.match(soulPage, /SOUL_CONNECTIONS_CHANGED_EVENT/, "Soul page refreshes when pending status changes");

// 5. EN/NL soulLink.* exact parity, placeholders, zero dashes, zero formal u/uw, zero free/gratis, NL diacritics
function extractSoulLinkMap(src) {
  const map = new Map();
  const re = /^\s*"(soulLink\.[^"]+)"\s*:\s*("(?:\\.|[^"])*"),?\s*$/gm;
  let m;
  while ((m = re.exec(src))) map.set(m[1], JSON.parse(m[2]));
  return map;
}
function placeholders(str) {
  const out = new Set();
  const re = /\{([a-zA-Z0-9_]+)\}/g;
  let m;
  while ((m = re.exec(str))) out.add(m[1]);
  return [...out].sort().join(",");
}

const enMap = extractSoulLinkMap(read("src/lib/i18n/messages/en.ts"));
const nlMap = extractSoulLinkMap(read("src/lib/i18n/messages/nl.ts"));
assert.ok(enMap.size >= 100, `expected >= 100 soulLink.* keys, got ${enMap.size}`);
assert.equal(enMap.size, nlMap.size, `EN (${enMap.size}) vs NL (${nlMap.size}) soulLink.* key count mismatch`);

for (const [k, enVal] of enMap) {
  assert.ok(nlMap.has(k), `NL missing ${k}`);
  const nlVal = nlMap.get(k);
  assert.equal(
    placeholders(enVal),
    placeholders(nlVal),
    `Placeholder mismatch for ${k}: EN={${placeholders(enVal)}} NL={${placeholders(nlVal)}}`,
  );
  assert.doesNotMatch(enVal, /[\u2013\u2014]/, `EN ${k} has em/en dash`);
  assert.doesNotMatch(nlVal, /[\u2013\u2014]/, `NL ${k} has em/en dash`);
  assert.doesNotMatch(enVal, /\bfree\b/i, `EN ${k} mentions free`);
  assert.doesNotMatch(nlVal, /\b(gratis|kosteloos|free)\b/i, `NL ${k} mentions gratis/free`);
  assert.doesNotMatch(nlVal, /\b(u|uw)\b/i, `NL ${k} has formal u/uw: ${nlVal}`);
  assert.doesNotMatch(nlVal, /\bprive\b/i, `NL ${k} missing accent on privé: ${nlVal}`);
  assert.doesNotMatch(nlVal, /\bkopieren\b/i, `NL ${k} missing trema on kopiëren: ${nlVal}`);
}
for (const k of nlMap.keys()) {
  assert.ok(enMap.has(k), `EN missing ${k}`);
}
assert.match(nlMap.get("soulLink.spec.steadinessHigh"), /Eén geheel/, "NL steadinessHigh uses Eén");
assert.match(nlMap.get("soulLink.entrySub"), /één keer/, "NL entrySub uses één");

// 6. Static OG image exists and is exact 1200x630 PNG
const ogPath = resolve(root, "public/og/soul-invite-1200x630.png");
assert.ok(existsSync(ogPath), "public/og/soul-invite-1200x630.png must exist");
const buf = readFileSync(ogPath);
assert.equal(buf.readUInt32BE(0), 0x89504e47, "OG file must start with PNG magic");
assert.equal(buf.toString("ascii", 12, 16), "IHDR", "OG PNG must have IHDR chunk");
assert.equal(buf.readUInt32BE(16), 1200, "OG PNG width must be 1200");
assert.equal(buf.readUInt32BE(20), 630, "OG PNG height must be 630");

console.log(
  `PASS assert-soul-link-sharing (QR=V1..V6 decoded, erasure<=13B/blk, negIDs ok, keys=${enMap.size}, OG=1200x630)`,
);
