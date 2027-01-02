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
assert.match(routesPy, /def _redacted_chart_payload/, "Backend redacts raw birth fields on linked connections");
assert.match(routesPy, /SoulInvite/, "Backend uses SoulInvite model");
assert.match(routesPy, /SoulConnection/, "Backend uses SoulConnection model");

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
  `PASS assert-soul-link-sharing (QR=${qr1.size}x${qr1.size}, keys=${enMap.size}, OG=1200x630)`,
);
