/**
 * Pure helper for the Settings support/feedback mailto link.
 * Zero runtime imports so pure Node 22 guards can unit-test it directly.
 */

export const SUPPORT_EMAIL = "baselineapp@proton.me";

export type SupportLinkInput = {
  platform?: string | null;
  appVersion?: string | null;
  webBuild?: string | null;
  locale?: "en" | "nl" | "es";
};

export function buildSupportMailtoHref(input: SupportLinkInput = {}): string {
  const locale = input.locale === "nl" ? "nl" : input.locale === "es" ? "es" : "en";
  const subject =
    locale === "nl"
      ? "Feedback over Baseline"
      : locale === "es"
        ? "Comentarios sobre Baseline"
        : "Baseline feedback";
  const unknown =
    locale === "nl" ? "onbekend" : locale === "es" ? "desconocido" : "unknown";
  const platform = (input.platform || unknown).trim() || unknown;
  const appVersion = (input.appVersion || "Browser").trim() || "Browser";
  const webBuild = (input.webBuild || "dev").trim() || "dev";

  const lines =
    locale === "nl"
      ? [
          "Beschrijf kort je vraag, bug of idee:",
          "",
          "",
          "---",
          `Platform: ${platform}`,
          `App-versie: ${appVersion}`,
          `Webversie: ${webBuild}`,
          `Taal: ${locale}`,
        ]
      : locale === "es"
        ? [
            "Cuéntanos brevemente tu duda, error o idea:",
            "",
            "",
            "---",
            `Plataforma: ${platform}`,
            `Versión de la app: ${appVersion}`,
            `Versión web: ${webBuild}`,
            `Idioma: ${locale}`,
          ]
        : [
            "Share your question, bug, or idea:",
            "",
            "",
            "---",
            `Platform: ${platform}`,
            `App version: ${appVersion}`,
            `Web build: ${webBuild}`,
            `Language: ${locale}`,
          ];

  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines.join("\n"),
  )}`;
}
