import type { DisplayLocale } from "@/lib/hdCore";

export function chartVoiceLanguage(locale: DisplayLocale): "en" | "nl" | "es" {
  if (locale === "nl") return "nl";
  if (locale === "es") return "es";
  return "en";
}

export function fillChartVoiceName(template: string, name: string): string {
  return template.replaceAll("{name}", () => name);
}

export function spokenChartVoiceName(personName?: string): string {
  return (personName || "").trim();
}
