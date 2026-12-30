/**
 * Pure helper for the Settings support/feedback mailto link.
 * Zero runtime imports so pure Node 22 guards can unit-test it directly.
 */

export const SUPPORT_EMAIL = "baselineapp@proton.me";

export type SupportLinkInput = {
  platform?: string | null;
  appVersion?: string | null;
  webBuild?: string | null;
  locale?: "en" | "nl";
};

export function buildSupportMailtoHref(input: SupportLinkInput = {}): string {
  const isNl = input.locale === "nl";
  const subject = isNl ? "Feedback over Baseline" : "Baseline feedback";
  const platform = (input.platform || (isNl ? "onbekend" : "unknown")).trim() || (isNl ? "onbekend" : "unknown");
  const appVersion = (input.appVersion || "Browser").trim() || "Browser";
  const webBuild = (input.webBuild || "dev").trim() || "dev";
  const lang = isNl ? "nl" : "en";

  const lines = isNl
    ? [
        "Beschrijf kort je vraag, bug of idee:",
        "",
        "",
        "---",
        `Platform: ${platform}`,
        `App-versie: ${appVersion}`,
        `Webversie: ${webBuild}`,
        `Taal: ${lang}`,
      ]
    : [
        "Share your question, bug, or idea:",
        "",
        "",
        "---",
        `Platform: ${platform}`,
        `App version: ${appVersion}`,
        `Web build: ${webBuild}`,
        `Language: ${lang}`,
      ];

  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines.join("\n"),
  )}`;
}
