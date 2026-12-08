/**
 * Protocols stack snappiness source checks.
 * Run: npx tsx scripts/assert-protocols-stack-snappiness.mjs
 *
 * Stack means the checkable Today's Move card: timed rows from daily_plan,
 * plus the kit pick. Shelf stays closed for #stack.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");

const pkg = read("package.json");
const biohack = read("src/app/biohack/page.tsx");

assert.match(
  pkg,
  /"assert:protocols-stack-snappiness": "npx tsx scripts\/assert-protocols-stack-snappiness\.mjs"/,
  "package.json wires assert:protocols-stack-snappiness",
);

// 1. setProtocol is not held behind await transitP on the success path.
const protoAt = biohack.indexOf("await api.protocol(");
const setAt = biohack.indexOf("setProtocol(protoRes.protocol)", protoAt);
assert.ok(protoAt > 0 && setAt > protoAt, "protocol success reaches setProtocol(protoRes.protocol)");
const between = biohack.slice(protoAt, setAt);
assert.doesNotMatch(between, /await\s+transitP/, "setProtocol is not held behind await transitP");
assert.match(biohack, /const transitP = api\s*\n\s*\.transitsToday\(/, "protocol and transits still start together");

// 2. Transit .then still sets the kit pick under the latest-request guard.
const thenAt = biohack.indexOf(".then((res) => {");
const thenEnd = biohack.indexOf(".catch(() => {});", thenAt);
assert.ok(thenAt > 0 && thenEnd > thenAt, "transit .then is present");
const thenBody = biohack.slice(thenAt, thenEnd);
assert.match(thenBody, /req === protocolReq\.current/, "transit .then keeps the latest-request guard");
assert.match(thenBody, /setIndication\(transitIndication\)/, "transit .then still sets the kit pick");

// 3. Shared transits result is preferred when it is already in hand.
assert.match(biohack, /transitIndication \?\? protoRes\.indication/, "preference stays transitIndication ?? protoRes.indication");

// 4. Cache key is user + chart + novelty day. Shelf rebuild and timezone drop it.
assert.match(
  biohack,
  /function protocolStackKey\(userId: number, chartId: number, day: string\): string \{\s*return `hd-biohack:protocol-stack:v1:\$\{userId\}:\$\{chartId\}:\$\{day\}`;/,
  "cache key includes user, chart, and novelty day",
);
assert.match(biohack, /snap\.day !== day/, "a mismatched novelty day is ignored");
assert.match(biohack, /\(snap\.tz \?\? null\) !== \(tz \?\? null\)/, "a timezone change is ignored");

const loadStart = biohack.indexOf("const loadProtocol = useCallback");
const loadEnd = biohack.indexOf("const saveUsualConfirm");
assert.ok(loadStart > 0 && loadEnd > loadStart, "loadProtocol present");
const loadFn = biohack.slice(loadStart, loadEnd);
assert.match(loadFn, /if \(opts\?\.rebuild\) dropProtocolStack\(user\.id, youChart\.id\)/, "Shelf rebuild drops the cache");
assert.match(
  loadFn,
  /if \(opts\?\.rebuild\) \{\s*await refreshInventory\(\);\s*\}/,
  "inventory refresh stays on the rebuild path",
);
assert.equal((loadFn.match(/refreshInventory\(\)/g) || []).length, 1, "initial success does not refresh inventory again");

const tzStart = biohack.indexOf("const lastProtocolTz");
const tzEnd = biohack.indexOf("const saveUsualConfirm");
const tzFn = biohack.slice(tzStart, tzEnd);
assert.match(tzFn, /user\?\.preferred_timezone/, "timezone effect still watches the account zone");
assert.match(tzFn, /dropProtocolStack\(user\.id, youChart\.id\)/, "timezone change drops the cache");
assert.match(tzFn, /loadProtocol\(\{\s*rebuild:\s*true\s*\}\)/, "timezone change still reloads the stack");

// 5. You is the store natal. This page does not block on a second charts fetch.
assert.match(biohack, /const youReady = Boolean\(user\) && !natalBindingLoading/);
assert.match(biohack, /isSelfNatal\(natalChart\)/);
assert.match(biohack, /slot_kind !== "friend"/, "a friend is never You");
assert.doesNotMatch(biohack, /api\.charts\s*\(/, "page does not call api.charts");
assert.doesNotMatch(biohack, /setYouReady\(/, "youReady is not filled in by a charts callback");

// 6. Earlier weeks fetch only after the Week disclosure is opened.
const weekFnStart = biohack.indexOf("function WeekSkyCard");
const weekFnEnd = biohack.indexOf("function NatalBaselineCard");
assert.ok(weekFnStart > 0 && weekFnEnd > weekFnStart, "WeekSkyCard present");
const weekFn = biohack.slice(weekFnStart, weekFnEnd);
const hist = weekFn.indexOf("<EarlierWeeksHistory");
assert.ok(hist > 0, "EarlierWeeksHistory stays under This week");
assert.match(weekFn.slice(Math.max(0, hist - 220), hist), /open &&/, "EarlierWeeksHistory load is gated on Week disclosure open");
assert.match(weekFn, /testId="week-history"/);
assert.match(weekFn, /const \[open, setOpen\] = useState\(false\)/);

// Locked behavior: #stack does not open Shelf, body order, kit rebuild, skeleton id.
assert.match(biohack, /#stack must not open Shelf/);
assert.match(biohack, /setShelfOpen\(!stackDeep && \(deep \|\| inventory\.length === 0\)\)/);
const markers = [
  "<TodaysMoveCard",
  "<NatalBaselineCard",
  '<LiteracyCoach variant="protocols"',
  "<BaselineKitCard",
  'data-testid="shelf-disclosure"',
  'data-testid="usual-confirm"',
  "<WeekSkyCard",
  't("page.protocols.disclaimer")',
];
let prev = -1;
for (const marker of markers) {
  const idx = biohack.indexOf(marker);
  assert.ok(idx > prev, `order marker missing or out of place: ${marker}`);
  prev = idx;
}
const kitRebuilds = [...biohack.matchAll(/loadProtocol\(\{\s*rebuild:\s*true\s*\}\)/g)];
assert.ok(kitRebuilds.length >= 2, "kit add/remove rebuild path remains");
assert.match(
  biohack,
  /resolvingYou \|\| \(youChart && loading && !protocol\)/,
  "resolving You uses the stack-shaped skeleton",
);
assert.match(biohack, /data-testid="protocol-skeleton"/);

console.log("assert-protocols-stack-snappiness PASS");
