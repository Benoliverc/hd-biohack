import type { DisplayLocale } from "@/lib/hdCore";
import en from "./deepDiveType.en.json";
import nl from "./deepDiveType.nl.json";
import es from "./deepDiveType.es.json";

const TYPE_ESSAYS = { en, nl, es } satisfies Record<DisplayLocale, typeof en>;
export type DeepDiveType = keyof typeof en.self;

function isDeepDiveType(value: string): value is DeepDiveType {
  return Object.hasOwn(en.self, value);
}

/** A missing/unknown Type has no essay; never substitute another Type or language. */
export function deepDiveTypeSections(type: string, locale: DisplayLocale, personName?: string) {
  if (!isDeepDiveType(type)) return [];
  const sections = TYPE_ESSAYS[locale][personName ? "other" : "self"][type];
  return sections.map(({ heading, body }) => ({
    heading,
    body: personName ? body.replaceAll("{name}", () => personName) : body,
  }));
}
