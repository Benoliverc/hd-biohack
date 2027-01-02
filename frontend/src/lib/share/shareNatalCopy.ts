/**
 * Pure bilingual copy helper for the Atelier Print A1 natal share card.
 * Zero React imports so Node 22 assertion scripts can unit-test directly.
 */
import { displayAuthorityShort, displayType } from "@/lib/hdCore";
import {
  normalizeTryType,
  profileLineNames,
  type TryTypeKey,
} from "@/lib/tryChartCopy";

export type ShareLocale = "en" | "nl" | "es";

export function resolveShareLocale(raw: string | null | undefined): ShareLocale {
  if (raw === "nl") return "nl";
  if (raw === "es") return "es";
  return "en";
}

export type NatalShareResolvedCopy = {
  typeDisplay: string;
  isLongType: boolean;
  profileDisplay: string;
  subtitle: string;
  strategyDisplay: string;
  authorityDisplay: string;
  signatureDisplay: string;
  natalPlateLabel: string;
  strategyHeading: string;
  authorityHeading: string;
  signatureHeading: string;
  tagline: string;
  domain: string;
};

type TypeCardCopy = {
  archetype: string;
  strategy: string;
  signature: string;
};

const TYPE_CARD_COPY: Record<TryTypeKey, Record<ShareLocale, TypeCardCopy>> = {
  projector: {
    en: {
      archetype: "The Focused Guide",
      strategy: "Wait for invitation",
      signature: "Success",
    },
    nl: {
      archetype: "De gerichte gids",
      strategy: "Wachten op uitnodiging",
      signature: "Succes",
    },
    es: {
      archetype: "Guía de enfoque",
      strategy: "Esperar invitación",
      signature: "Éxito",
    },
  },
  generator: {
    en: {
      archetype: "The Steady Builder",
      strategy: "Wait to respond",
      signature: "Satisfaction",
    },
    nl: {
      archetype: "De duurzame bouwer",
      strategy: "Wachten om te reageren",
      signature: "Voldoening",
    },
    es: {
      archetype: "Energía constante",
      strategy: "Esperar para responder",
      signature: "Satisfacción",
    },
  },
  manifesting_generator: {
    en: {
      archetype: "The Multi-Passionate Builder",
      strategy: "Respond & inform",
      signature: "Satisfaction",
    },
    nl: {
      archetype: "De veelzijdige bouwer",
      strategy: "Reageren + informeren",
      signature: "Voldoening",
    },
    es: {
      archetype: "Energía versátil",
      strategy: "Responder e informar",
      signature: "Satisfacción",
    },
  },
  manifestor: {
    en: {
      archetype: "The Natural Initiator",
      strategy: "Inform first",
      signature: "Peace",
    },
    nl: {
      archetype: "De natuurlijke initiator",
      strategy: "Eerst informeren",
      signature: "Vrede",
    },
    es: {
      archetype: "Iniciativa propia",
      strategy: "Informar primero",
      signature: "Paz",
    },
  },
  reflector: {
    en: {
      archetype: "The Clear Mirror",
      strategy: "Wait a lunar cycle",
      signature: "Surprise",
    },
    nl: {
      archetype: "De zuivere spiegel",
      strategy: "Wachten op een maancyclus",
      signature: "Verrassing",
    },
    es: {
      archetype: "Espejo del entorno",
      strategy: "Esperar un ciclo lunar",
      signature: "Sorpresa",
    },
  },
};

const CHROME_COPY: Record<
  ShareLocale,
  {
    natalPlateLabel: string;
    strategyHeading: string;
    authorityHeading: string;
    signatureHeading: string;
    tagline: string;
    domain: string;
  }
> = {
  en: {
    natalPlateLabel: "NATAL CHART",
    strategyHeading: "STRATEGY",
    authorityHeading: "AUTHORITY",
    signatureHeading: "SIGNATURE",
    tagline: "Chart · Today · Soul",
    domain: "hdbaseline.com",
  },
  nl: {
    natalPlateLabel: "GEBOORTECHART",
    strategyHeading: "STRATEGIE",
    authorityHeading: "AUTORITEIT",
    signatureHeading: "SIGNAAL",
    tagline: "Chart · Vandaag · Soul",
    domain: "hdbaseline.com",
  },
  es: {
    natalPlateLabel: "CARTA NATAL",
    strategyHeading: "ESTRATEGIA",
    authorityHeading: "AUTORIDAD",
    signatureHeading: "FIRMA",
    tagline: "Carta · Hoy · Soul",
    domain: "hdbaseline.com",
  },
};

export function buildNatalShareCopy(input: {
  typeLabel: string;
  profileLabel: string;
  strategyLabel?: string;
  authorityLabel?: string;
  locale: ShareLocale;
}): NatalShareResolvedCopy {
  const locale = resolveShareLocale(input.locale);
  const typeKey = normalizeTryType(input.typeLabel);
  const typeCopy = TYPE_CARD_COPY[typeKey][locale];
  const chrome = CHROME_COPY[locale];

  const rawType = (input.typeLabel || "").trim() || "Projector";
  const typeDisplay = displayType(rawType, locale);
  const isLongType = typeDisplay.length > 14;
  const profileDisplay = (input.profileLabel || "").trim();
  const lineNames = profileLineNames(profileDisplay, locale);
  const subtitle = [typeCopy.archetype, lineNames].filter(Boolean).join(" · ");

  const rawAuthority = (input.authorityLabel || "").trim();
  const authorityDisplay = rawAuthority
    ? displayAuthorityShort(rawAuthority, locale)
    : "";

  return {
    typeDisplay,
    isLongType,
    profileDisplay,
    subtitle,
    strategyDisplay: typeCopy.strategy,
    authorityDisplay,
    signatureDisplay: typeCopy.signature,
    natalPlateLabel: chrome.natalPlateLabel,
    strategyHeading: chrome.strategyHeading,
    authorityHeading: chrome.authorityHeading,
    signatureHeading: chrome.signatureHeading,
    tagline: chrome.tagline,
    domain: chrome.domain,
  };
}
