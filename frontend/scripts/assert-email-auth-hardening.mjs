/**
 * Email + auth hardening regression guard.
 * Pure Node 22 check: zero tsx or node_modules dependency.
 * Run: node scripts/assert-email-auth-hardening.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const feRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(feRoot, "..");
const readFe = (rel) => readFileSync(resolve(feRoot, rel), "utf8");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

// 1. Unit test accountApiMessage 72-byte mapping
const tmp = mkdtempSync(join(tmpdir(), "hd-acct-msg-"));
try {
  const src = stripTypeScriptTypes(readFe("src/app/settings/accountApiMessage.ts"), {
    mode: "strip",
  });
  const modPath = join(tmp, "accountApiMessage.mjs");
  writeFileSync(modPath, src, "utf8");
  const { accountApiMessage } = await import(pathToFileURL(modPath).href);
  const tKey = (k) => k;
  assert.equal(
    accountApiMessage("Password must be at most 72 bytes.", tKey, 400),
    "login.passwordTooLong",
  );
  assert.equal(
    accountApiMessage("Password must be at least 8 characters", tKey, 400),
    "login.passwordTooShort",
  );
  assert.equal(accountApiMessage("Too many attempts", tKey, 429), "settings.rateLimited");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 2. Frontend reset-password page checks
const resetPage = readFe("src/app/reset-password/page.tsx");
assert.match(resetPage, /showForgotLink/, "reset-password gates inline forgot link on expired/invalid token");
assert.match(resetPage, /!password\.trim\(\) \|\| password\.length < 8/, "reset-password rejects whitespace-only/short password");
assert.match(resetPage, /new TextEncoder\(\)\.encode\(password\)\.length > 72/, "reset-password checks 72-byte cap");
assert.match(resetPage, /status === 429/, "reset-password surfaces 429 rate-limit message");
assert.match(resetPage, /msg\.includes\("72"\)/, "reset-password distinguishes 72-byte 400 from expired link");
assert.match(resetPage, /msg\.includes\("at least 8"\)/, "reset-password distinguishes length 400 from expired link");
assert.match(resetPage, /settings\.networkError/, "reset-password uses settings.networkError i18n key");
assert.doesNotMatch(resetPage, /[\u2014\u2013]/, "reset-password has zero em/en dashes");

// 3. Frontend settings/password page checks
const pwPage = readFe("src/app/settings/password/page.tsx");
assert.match(pwPage, /!newPassword\.trim\(\) \|\| newPassword\.length < 8/, "change-password rejects whitespace-only/short password");
assert.match(pwPage, /new TextEncoder\(\)\.encode\(newPassword\)\.length > 72/, "change-password checks 72-byte cap");
assert.doesNotMatch(pwPage, /[\u2014\u2013]/, "settings/password has zero em/en dashes");

// 4. Frontend login onForgot checks
const loginPage = readFe("src/app/login/page.tsx");
const onForgotStart = loginPage.indexOf("async function onForgot");
const onForgotEnd = loginPage.indexOf("const supportLine", onForgotStart);
const onForgotBody = loginPage.slice(onForgotStart, onForgotEnd);
assert.ok(onForgotStart >= 0 && onForgotEnd > onForgotStart, "located onForgot handler");
const catchBlock = onForgotBody.slice(onForgotBody.indexOf("catch"));
assert.doesNotMatch(catchBlock, /setInfo\(t\("login\.resetSent"\)\)/, "onForgot must not fake resetSent on request error");
assert.match(catchBlock, /status === 429/, "onForgot handles 429 rate limit");
assert.match(catchBlock, /settings\.networkError/, "onForgot surfaces network error");
assert.match(onForgotBody, /login\.invalidEmail/, "onForgot validates email format");

// 5. Admin mail health card & design hygiene
const adminPage = readFe("src/app/admin/page.tsx");
assert.match(adminPage, /data-testid="admin-mail-health"/, "admin/page.tsx renders mail health card");
assert.match(adminPage, /mail_health/, "admin/page.tsx reads pulse.mail_health");
assert.doesNotMatch(adminPage, /[\u2014\u2013]/, "admin/page.tsx has zero em/en dashes");
assert.doesNotMatch(
  adminPage,
  /(bg-growth\/|border-danger\/|bg-energy\/|bg-sunken\/|border-growth\/)/,
  "admin/page.tsx avoids invalid slash-opacity modifiers on CSS-var tokens",
);

// 6. Backend & ops script wiring
const mailPy = readRepo("backend/app/mail.py");
const mainPy = readRepo("backend/app/main.py");
const usagePy = readRepo("backend/app/usage.py");
const schemasPy = readRepo("backend/app/schemas.py");
const checkEnv = readRepo("scripts/check-prod-env.sh");

assert.match(mailPy, /def mail_config_status/, "mail.py exports mail_config_status");
assert.match(mailPy, /_EMAIL_TOKEN_RE\.sub\("\[redacted-email\]"/, "mail.py redacts emails in Resend error logs");
assert.match(mailPy, /password_reset_sent/, "mail.py emits password_reset_sent");
assert.match(mailPy, /password_reset_failed/, "mail.py emits password_reset_failed");
assert.match(mainPy, /mail_config_status/, "main.py logs mail config warnings in production lifespan");
assert.match(mainPy, /NOMINATIM_USER_AGENT/, "main.py warns on placeholder NOMINATIM_USER_AGENT");
assert.match(usagePy, /def compute_mail_health/, "usage.py defines compute_mail_health");
assert.match(usagePy, /"mail_health": compute_mail_health\(db\)/, "overview_new_user_pulse returns mail_health");
assert.match(schemasPy, /class AdminMailHealthOut/, "schemas.py defines AdminMailHealthOut");
for (const key of ["RESEND_API_KEY", "RESEND_FROM_EMAIL", "FRONTEND_BASE_URL", "SEED_DEV_USERS", "BETA_FULL_ACCESS"]) {
  assert.ok(checkEnv.includes(key), `check-prod-env.sh validates ${key}`);
}

console.log("PASS assert-email-auth-hardening");
