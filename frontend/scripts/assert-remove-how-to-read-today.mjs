/**
 * Today has no in-page How to read chip. The header button still opens the reader.
 * Run: npx tsx scripts/assert-remove-how-to-read-today.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const sha256 = (text) => createHash("sha256").update(text).digest("hex");

const coach = read("src/components/LiteracyCoach.tsx");
const todayInd = read("src/components/TodayIndication.tsx");
const transits = read("src/app/transits/page.tsx");
const header = read("src/components/Header.tsx");
const ctx = read("src/components/LiteracyHowToReadContext.tsx");
const hdCopy = read("src/lib/hdCopy.ts");
const profile = read("src/app/profile/page.tsx");
const soul = read("src/app/soul/page.tsx");
const biohack = read("src/app/biohack/page.tsx");
const pkg = read("package.json");
const en = read("src/lib/i18n/messages/en.ts");
const nl = read("src/lib/i18n/messages/nl.ts");
const enSoul = read("src/lib/i18n/messages/todaySoul.en.ts");
const nlSoul = read("src/lib/i18n/messages/todaySoul.nl.ts");

assert.equal(pkg.split('"assert:remove-how-to-read-today"').length - 1, 1, "wired once");
assert.match(
  pkg,
  /"assert:remove-how-to-read-today": "npx tsx scripts\/assert-remove-how-to-read-today\.mjs"/,
);

// 1. Today variant renders no in-page chip and no hydrating placeholder.
const todayGate = coach.indexOf('if (variant === "today")');
const todayIfEnd = coach.indexOf("}", todayGate);
const chipState = coach.indexOf('data-literacy-state="chip"');
const hydratingState = coach.indexOf('data-literacy-state="hydrating"');
assert.ok(todayGate > 0 && todayIfEnd > todayGate, "today variant has its own return");
const todayBranch = coach.slice(todayGate, todayIfEnd + 1);
assert.match(
  todayBranch,
  /if \(variant === "today"\) \{\s*return reader;\s*\}/,
  "today closed path returns null",
);
assert.doesNotMatch(
  todayBranch,
  /data-literacy-state|className="h-10"|min-h-10|-reopen|chipLabel|invisible|sr-only|aria-hidden|opacity-0|display:\s*none/,
  "today branch is not a hidden chip or a height box",
);
assert.doesNotMatch(todayBranch, /How to read Today|today\.literacy\.howToReadTitle/, "no in-page How to read Today paint");
assert.ok(todayIfEnd < hydratingState && hydratingState < chipState, "chip and hydrating box are not on the today path");
const readerAt = coach.lastIndexOf("const reader = open ? (", todayGate);
assert.ok(readerAt > 0, "reader is the portal overlay");
const readerExpr = coach.slice(readerAt, todayGate);
assert.match(readerExpr, /<LiteracyReaderOverlay/);
assert.match(readerExpr, /\) : null;/);
assert.doesNotMatch(readerExpr, /-reopen|data-literacy-state|chipLabel|className="h-10"|min-h-10/);
assert.doesNotMatch(todayInd, /today-literacy-coach-reopen/);
assert.doesNotMatch(todayInd, /today-literacy-coach/);
assert.doesNotMatch(todayInd, /today\.literacy\.howToReadTitle/);
assert.doesNotMatch(transits, /today-literacy-coach-reopen/);

// 2. Coach stays mounted, still registers, still portals, still titles the dialog.
assert.match(transits, /literacyCoach=\{/);
assert.match(transits, /<LiteracyCoach variant="today"/);
assert.match(todayInd, /\{literacyCoach\}/);
assert.match(coach, /howToRead\.register\(/);
assert.match(coach, /const openReader = useCallback/);
assert.match(coach, /createPortal/);
assert.match(coach, /role="dialog"/);
assert.match(coach, /today: "today\.literacy\.howToReadTitle"/);
assert.match(readerExpr, /title=\{title\}/);

// 3. Header pin lifted for the account-row How to read placement. Context bytes stay.
// The header button still opens Today.
assert.equal(sha256(header), "1d2aed9f4e32406223813121e0fb99ff95204a28d57004a4f61f3706a1788436");
assert.equal(sha256(ctx), "72e674c09cf04464b15c8deedcb5b362bc03adc8a698b8b25f091b6399e40cbb");
assert.match(header, /data-testid="nav-how-to-read"/);
assert.match(header, /howToRead\?\.open\(\{ returnFocus: e\.currentTarget \}\)/);
assert.doesNotMatch(header, /howToRead\?\.open\([\s\S]*stepId/);
assert.match(header, /pathname === "\/transits"/);
assert.match(header, /pathname === "\/profile"/);
assert.match(header, /pathname === "\/soul"/);
assert.match(header, /pathname === "\/biohack"/);
assert.match(header, /howToRead\?\.available/);
assert.match(header, /"nav\.howToRead"/);

// 4. Invite, fact, disclaimer, and the other pages' chips stay.
const inviteIdx = todayInd.indexOf('data-testid="today-first-filled-invite"');
assert.ok(inviteIdx > 0, "first-filled invite stays");
const inviteBlock = todayInd.slice(inviteIdx, inviteIdx + 400);
assert.match(inviteBlock, /onHowToRead\?\.\(undefined, e\.currentTarget\)/);
assert.doesNotMatch(inviteBlock, /setOpen\(true\)|howToRead\?\.open|scrollIntoView/);
assert.doesNotMatch(todayInd, /has_previous_indication === false[\s\S]{0,400}useEffect/);
assert.equal(todayInd.includes('data-testid="hd-fact-how-to-read"'), false);
assert.ok(todayInd.includes('data-testid="hd-fact-of-the-day"'));
assert.ok(todayInd.includes('data-testid="hd-fact-text"'));
assert.ok(todayInd.includes('data-testid="indication-disclaimer"'));
const factTextAt = todayInd.indexOf('data-testid="hd-fact-text"');
const factTextOpen = todayInd.lastIndexOf("<p", factTextAt);
const factTextTag = todayInd.slice(factTextOpen, todayInd.indexOf(">", factTextAt) + 1);
assert.ok(factTextTag.includes('className="type-body text-fg display-serif"'));
assert.match(profile, /<LiteracyCoach/);
assert.match(soul, /<LiteracyCoach/);
assert.match(biohack, /<LiteracyCoach variant="protocols"/);
assert.match(coach.slice(chipState), /data-testid=\{\`\$\{testId\}-reopen\`\}/);
assert.match(coach, /const handleChipOpen/);
assert.match(
  coach,
  /focus: variant === "today" \? \(chipRef\.current \?\? openerRef\.current\) : chipRef\.current/,
);

// 5. No auto-open. Storage stays on v1. EN and NL strings stay.
assert.doesNotMatch(coach, /useEffect\([\s\S]{0,200}setOpen\(true\)/);
assert.match(hdCopy, /today: "baseline\.literacy\.today\.v1"/);
assert.match(hdCopy, /chart: "baseline\.literacy\.chart\.v1"/);
assert.match(hdCopy, /soul: "baseline\.literacy\.soul\.v1"/);
assert.match(hdCopy, /protocols: "baseline\.literacy\.protocols\.v1"/);
assert.doesNotMatch(hdCopy, /baseline\.literacy\.[a-z]+\.v2/);
assert.match(enSoul, /"today\.literacy\.howToReadTitle": "How to read Today"/);
assert.match(nlSoul, /"today\.literacy\.howToReadTitle": "How to read Today"/);
assert.match(en, /'nav\.howToRead': 'How to read'/);
assert.match(nl, /'nav\.howToRead': 'How to read'/);
assert.match(
  en,
  /'today\.firstFilledInvite': 'This is your Move for today\. How to read explains the rest, when you want it\.'/,
);
assert.match(
  nl,
  /'today\.firstFilledInvite': 'Dit is je Move voor vandaag\. How to read legt de rest uit, wanneer je wilt\.'/,
);

console.log("assert-remove-how-to-read-today: ok");
