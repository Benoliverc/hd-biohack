import type { Locale } from "@/lib/i18n/types";

export function chartVoiceLanguage(locale: Locale): "en" | "nl" {
  return locale === "nl" ? "nl" : "en";
}

export function fillChartVoiceName(template: string, name: string): string {
  return template.replaceAll("{name}", () => name);
}

export function spokenChartVoiceName(personName?: string): string {
  return (personName || "").trim();
}
