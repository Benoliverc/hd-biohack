"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translate, useI18n, type MessageKey } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/types";

/**
 * Login display languages. Español is not added to app LOCALES: Settings, Today,
 * Chart, Protocols, and Soul keep resolving es to English. This provider loads
 * the Spanish catalog only for the login page.
 */
export const LOGIN_LOCALES = ["en", "nl", "es"] as const;
export type LoginLocale = (typeof LOGIN_LOCALES)[number];

export const LOGIN_LOCALE_LABELS: Record<LoginLocale, string> = {
  en: "English",
  nl: "Nederlands",
  es: "Español",
};

const STORAGE_KEY = "hd-biohack:login-display-locale";

/** Spanish login keeps the English hero headline and English pillar titles. Pillar bodies are the locked copy. The Spanish subhead stays in the retired catalog. */
const ES_LOGIN_OVERRIDES: Partial<Record<MessageKey, string>> = {
  "login.headline": "Chart. Today. Protocols. Soul.",
  "login.pillar.chart.title": "Chart",
  "login.pillar.today.title": "Today",
  "login.pillar.protocols.title": "Protocols",
  "login.pillar.soul.title": "Soul",
  "login.pillar.chart.body":
    "Cómo funciona normalmente tu energía, desde Type y Strategy hasta los detalles más pequeños.",
  "login.pillar.today.body": "Lo que el cielo está iluminando ahora, y qué puedes hacer con ello.",
  "login.pillar.protocols.body":
    "Pasos para la mañana, el mediodía y la noche que puedes ir marcando, empezando por lo que ya tienes.",
  "login.pillar.soul.body":
    "Una lectura breve de cómo te conectas con alguien cuyo chart has guardado.",
};

type EsCatalog = Partial<Record<MessageKey, string>>;
type Vars = Record<string, string | number>;

let esCatalog: EsCatalog | null = null;
let esPromise: Promise<void> | null = null;

function installEsForAsserts() {
  // tsx asserts read the Spanish catalog as soon as this module loads.
  // Next client builds drop this require and load Español with import() below.
  if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "development") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    esCatalog = require("@/lib/i18n/messages/es").messages as EsCatalog;
  }
}

installEsForAsserts();

function ensureEs(): Promise<void> {
  if (esCatalog) return Promise.resolve();
  if (!esPromise) {
    esPromise = import(/* webpackMode: "lazy" */ "@/lib/i18n/messages/es")
      .then((mod) => {
        esCatalog = mod.messages as EsCatalog;
      })
      .catch((err) => {
        esPromise = null;
        throw err;
      });
  }
  return esPromise;
}

function format(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] != null ? String(vars[name]) : `{${name}}`
  );
}

function isAppLocale(code: LoginLocale): code is Locale {
  return code === "en" || code === "nl";
}

export function translateLogin(code: LoginLocale, key: MessageKey, vars?: Vars): string {
  if (!isAppLocale(code)) {
    const override = ES_LOGIN_OVERRIDES[key];
    if (override) return format(override, vars);
    const row = esCatalog?.[key];
    if (row) return format(row, vars);
    return translate("en", key, vars);
  }
  return translate(code, key, vars);
}

type LoginI18nValue = {
  locale: LoginLocale;
  setLocale: (locale: LoginLocale) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  locales: typeof LOGIN_LOCALES;
  labels: typeof LOGIN_LOCALE_LABELS;
};

const Ctx = createContext<LoginI18nValue | null>(null);

export function LoginLocaleProvider({ children }: { children: React.ReactNode }) {
  const { locale: appLocale, setLocale: setAppLocale } = useI18n();
  const [spanish, setSpanish] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let wantSpanish = false;
    try {
      wantSpanish = localStorage.getItem(STORAGE_KEY) === "es";
    } catch {
      wantSpanish = false;
    }
    const ready = wantSpanish ? ensureEs() : Promise.resolve();
    void ready
      .then(() => {
        if (!cancelled) setSpanish(wantSpanish);
      })
      .catch(() => {
        /* keep the app locale if the Spanish catalog cannot load */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const locale: LoginLocale = spanish ? "es" : appLocale === "nl" ? "nl" : "en";

  useEffect(() => {
    if (!spanish) return;
    document.documentElement.lang = "es";
    return () => {
      document.documentElement.lang = appLocale === "nl" ? "nl" : "en";
    };
  }, [spanish, appLocale]);

  const setLocale = useCallback(
    (code: LoginLocale) => {
      if (!isAppLocale(code)) {
        void ensureEs()
          .then(() => {
            setSpanish(true);
            try {
              localStorage.setItem(STORAGE_KEY, "es");
            } catch {
              /* ignore */
            }
          })
          .catch(() => {
            /* keep the current login language if the catalog cannot load */
          });
        return;
      }
      setSpanish(false);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      setAppLocale(code);
    },
    [setAppLocale]
  );

  const t = useCallback(
    (key: MessageKey, vars?: Vars) => translateLogin(locale, key, vars),
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      locales: LOGIN_LOCALES,
      labels: LOGIN_LOCALE_LABELS,
    }),
    [locale, setLocale, t]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLoginLocale(): LoginI18nValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLoginLocale must be used within LoginLocaleProvider");
  return ctx;
}
