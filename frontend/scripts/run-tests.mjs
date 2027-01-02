import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const CURATED_SCRIPTS = [
  "assert-admin-console-upgrade.mjs",
  "assert-admin-next-level.mjs",
  "assert-audit-batch-b.mjs",
  "assert-audit-batch-c.mjs",
  "assert-audit-p1-p2-fixes.mjs",
  "assert-auth-gate-signed-out-form.mjs",
  "assert-calm-default-option1.mjs",
  "assert-chart-channels-arrows.mjs",
  "assert-chart-generation-animation.mjs",
  "assert-chart-person-switch.mjs",
  "assert-chunk-load-recovery.mjs",
  "assert-compact-top-protocols-chart.mjs",
  "assert-daily-hd-note-curriculum.mjs",
  "assert-dark-theme-contrast.mjs",
  "assert-day41-polish-bundle.mjs",
  "assert-email-auth-hardening.mjs",
  "assert-es-authentic-copy.mjs",
  "assert-es-hd-consistency.mjs",
  "assert-four-tabs-alignment.mjs",
  "assert-home-redesign-v3.mjs",
  "assert-how-to-read-upgrade.mjs",
  "assert-i18n-settings-5-locales.mjs",
  "assert-login-hd-guide.mjs",
  "assert-mind-style-proposal-1.mjs",
  "assert-nav-icons-option1.mjs",
  "assert-nav-reset-and-scroll.mjs",
  "assert-nl-authentic-copy.mjs",
  "assert-nl-hd-consistency.mjs",
  "assert-prelaunch-polish.mjs",
  "assert-primary-nav-390-labels.mjs",
  "assert-protocol-completions.mjs",
  "assert-protocols-1b-blueprint.mjs",
  "assert-protocols-tick-follows-item.mjs",
  "assert-public-delete-account.mjs",
  "assert-share-atelier-a1.mjs",
  "assert-signup-and-add-person.mjs",
  "assert-soul-bottom-tabs-alignment.mjs",
  "assert-soul-calm-default.mjs",
  "assert-soul-essentials.mjs",
  "assert-soul-last-selected.mjs",
  "assert-soul-link-sharing.mjs",
  "assert-soul-tabs-centers-first.mjs",
  "assert-today-empty-no-me-chart.mjs",
  "assert-today-lower-cards.mjs",
  "assert-today-moon-move-copy.mjs",
  "assert-today-move-clarity.mjs",
  "assert-today-option1-checked.mjs",
  "assert-today-v2-redesign.mjs",
  "assert-today-weather-vs-season.mjs",
  "assert-try-chart-first.mjs",
  "assert-unified-reset-0400.mjs",
  "assert-welcome-story.mjs",
];

const present = new Set(readdirSync(scriptsDir));
const failures = [];

for (const name of CURATED_SCRIPTS) {
  if (!present.has(name)) {
    failures.push({ name, reason: "missing script" });
    continue;
  }
  const scriptPath = resolve(scriptsDir, name);
  const res = spawnSync(process.execPath, [scriptPath], {
    cwd: resolve(scriptsDir, ".."),
    stdio: "inherit",
  });
  if (res.status !== 0) {
    failures.push({ name, reason: `exit ${res.status}` });
  }
}

if (failures.length > 0) {
  console.error(`\nFAILED ${failures.length}/${CURATED_SCRIPTS.length} frontend assertion scripts:`);
  for (const f of failures) {
    console.error(`  - ${f.name} (${f.reason})`);
  }
  process.exit(1);
}

console.log(`\nALL ${CURATED_SCRIPTS.length} curated frontend assertion scripts passed.`);
