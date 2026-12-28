/**
 * Admin console & client platform/version telemetry source assertions.
 * Run: node frontend/scripts/assert-admin-console-upgrade.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const feRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(feRoot, "..");
const readFe = (rel) => readFileSync(resolve(feRoot, rel), "utf8");
const readRepo = (rel) => readFileSync(resolve(repoRoot, rel), "utf8");

const pkg = readFe("package.json");
const nextCfg = readFe("next.config.mjs");
const clientInfo = readFe("src/lib/clientInfo.ts");
const api = readFe("src/lib/api.ts");
const tracker = readFe("src/components/PageViewTracker.tsx");
const adminPage = readFe("src/app/admin/page.tsx");
const subPanels = readFe("src/components/admin/AdminSubPanels.tsx");
const adminCss = readFe("src/components/admin/admin-console.css");

const modelsPy = readRepo("backend/app/models.py");
const dbPy = readRepo("backend/app/database.py");
const telPy = readRepo("backend/app/client_telemetry.py");
const authPy = readRepo("backend/app/session_auth.py");
const routesPy = readRepo("backend/app/api/routes.py");

// 1. Package script registered
assert.ok(
  pkg.includes('"assert:admin-console-upgrade": "npx tsx scripts/assert-admin-console-upgrade.mjs"'),
  "package.json registers assert:admin-console-upgrade",
);

// 2. Next config exposes NEXT_PUBLIC_APP_BUILD in both mobile and web branches
const buildMatches = nextCfg.match(/NEXT_PUBLIC_APP_BUILD:/g) || [];
assert.ok(buildMatches.length >= 2, "next.config.mjs exposes NEXT_PUBLIC_APP_BUILD in mobile and web configs");

// 3. Frontend telemetry wiring
assert.ok(clientInfo.includes("export function getClientHeaders"), "clientInfo exports getClientHeaders");
assert.ok(clientInfo.includes("export const LIVE_WEB_BUILD"), "clientInfo exports LIVE_WEB_BUILD");
assert.ok(clientInfo.includes("Capacitor.isNativePlatform"), "clientInfo checks native Capacitor platform");
assert.ok(clientInfo.includes("App.getInfo"), "clientInfo reads native version via @capacitor/app");
assert.ok(tracker.includes("primeClientInfo"), "PageViewTracker primes clientInfo");
assert.ok(api.includes("...getClientHeaders()"), "api.ts attaches getClientHeaders()");
assert.ok(api.includes("adminPlatforms:"), "api.ts defines adminPlatforms");

// 4. All 4 tabs + role="group" + aria-pressed (zero role="tablist")
for (const tabId of ['"overview"', '"platforms"', '"insights"', '"people"']) {
  assert.ok(adminPage.includes(tabId), `admin/page.tsx references tab ${tabId}`);
}
assert.ok(!adminPage.includes('role="tablist"'), "admin/page.tsx avoids role=tablist");
assert.ok(!subPanels.includes('role="tablist"'), "AdminSubPanels avoids role=tablist");
assert.ok(adminPage.includes('role="group"'), "admin/page.tsx uses role=group");
assert.ok(adminPage.includes("aria-pressed"), "admin/page.tsx uses aria-pressed");

// 5. Design hygiene: zero invalid slash-opacity modifiers, zero left accent bars, zero em/en dashes
const forbiddenOpacity = /(bg-growth\/|border-danger\/|bg-energy\/|bg-sunken\/|border-growth\/)/;
assert.ok(!forbiddenOpacity.test(adminPage), "admin/page.tsx has zero invalid CSS-var slash-opacity utilities");
assert.ok(!forbiddenOpacity.test(subPanels), "AdminSubPanels.tsx has zero invalid CSS-var slash-opacity utilities");
assert.ok(!/border-left\s*:|border-l-\d/.test(adminCss), "admin-console.css has zero border-left accent bars");
assert.ok(!/[—–]/.test(adminPage), "admin/page.tsx has zero em/en dashes");
assert.ok(!/[—–]/.test(subPanels), "AdminSubPanels.tsx has zero em/en dashes");
assert.ok(!/[—–]/.test(adminCss), "admin-console.css has zero em/en dashes");

// 6. Backend telemetry wiring
for (const col of ["last_platform", "last_app_version", "last_web_version", "last_seen_at"]) {
  assert.ok(modelsPy.includes(col), `models.py defines User.${col}`);
  assert.ok(dbPy.includes(col), `database.py migrates User.${col}`);
}
assert.ok(telPy.includes("def extract_client_info"), "client_telemetry.py defines extract_client_info");
assert.ok(telPy.includes("capacitor://localhost"), "client_telemetry.py includes legacy Capacitor fallback");
assert.ok(authPy.includes("touch_user_client"), "session_auth.py touches client telemetry");
assert.ok(routesPy.includes('"/admin/platforms"'), "routes.py exposes GET /admin/platforms");

console.log("PASS assert-admin-console-upgrade");
