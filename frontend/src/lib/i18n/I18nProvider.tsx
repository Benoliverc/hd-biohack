"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { messages as en, type MessageKey } from "./messages/en";
import {
  DEFAULT_LOCALE,
  LOCALE_NATIVE_LABELS,
  LOCALES,
  resolveLocale,
  type Locale,
} from "./types";

const STORAGE_KEY = "hd-biohack:preferred-locale";

type Vars = Record<string, string | number>;
type Catalog = Record<MessageKey, string>;

type I18nValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  locales: typeof LOCALES;
  labels: typeof LOCALE_NATIVE_LABELS;
};

const Ctx = createContext<I18nValue | null>(null);

const tables: { en: Catalog; nl?: Catalog; es?: Catalog } = {
  en: en as unknown as Catalog,
};

let nlCatalogPromise: Promise<void> | null = null;
let esCatalogPromise: Promise<void> | null = null;

function installAssertCatalogs() {
  // tsx asserts call translate("nl") or translate("es") as soon as this module loads.
  // The require stays inside this branch so Next can drop it. The browser
  // loads non-English catalogs lazily with import() below.
  if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "development") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    tables.nl = require("./messages/nl").messages as Catalog;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    tables.es = require("./messages/es").messages as Catalog;
  }
}

installAssertCatalogs();

export function ensureLocaleCatalog(locale: Locale | "es"): Promise<void> {
  if (locale === "nl") {
    if (tables.nl) return Promise.resolve();
    if (!nlCatalogPromise) {
      nlCatalogPromise = import(/* webpackMode: "lazy" */ "./messages/nl")
        .then((mod) => {
          tables.nl = mod.messages as unknown as Catalog;
        })
        .catch((err) => {
          nlCatalogPromise = null;
          throw err;
        });
    }
    return nlCatalogPromise;
  }
  if (locale === "es") {
    if (tables.es) return Promise.resolve();
    if (!esCatalogPromise) {
      esCatalogPromise = import(/* webpackMode: "lazy" */ "./messages/es")
        .then((mod) => {
          tables.es = mod.messages as unknown as Catalog;
        })
        .catch((err) => {
          esCatalogPromise = null;
          throw err;
        });
    }
    return esCatalogPromise;
  }
  return Promise.resolve();
}

function format(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] != null ? String(vars[name]) : `{${name}}`
  );
}

/** Look up a key in an explicit locale (avoids stale `t` closure after setLocale). */
export function translate(
  locale: Locale | "es",
  key: MessageKey,
  vars?: Vars
): string {
  const table =
    (locale === "nl" ? tables.nl : locale === "es" ? tables.es : undefined) ||
    tables.en;
  const raw = table[key] ?? tables.en[key] ?? String(key);
  const effectiveVars =
    (key === "privacy.copyright" || key === "privacy.copyrightShort") &&
    (!vars || vars.year == null)
      ? { ...vars, year: new Date().getFullYear() }
      : vars;
  return format(raw, effectiveVars);
}


function readStoredLocale(): Locale | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return resolveLocale(raw);
  } catch {
    return null;
  }
}

function writeStoredLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
}

function localeFromAccountOrStorage(accountLocale?: string | null): Locale {
  if (accountLocale != null && String(accountLocale).trim() !== "") {
    return resolveLocale(accountLocale);
  }
  return readStoredLocale() || DEFAULT_LOCALE;
}

if (typeof window !== "undefined") {
  try {
    const stored = resolveLocale(localStorage.getItem(STORAGE_KEY)) as Locale | "es";
    if (stored === "nl" || stored === "es") {
      void ensureLocaleCatalog(stored);
    }
  } catch {
    /* ignore */
  }
}

export function I18nProvider({
  children,
  accountLocale,
}: {
  children: React.ReactNode;
  /** From session user.preferred_locale. Null or empty uses stored locale or en. */
  accountLocale?: string | null;
}) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const localeRequest = useRef(0);

  // Hydrate from account → localStorage → en once we know account preference.
  // Dutch strings wait until that catalog has loaded.
  useEffect(() => {
    const request = ++localeRequest.current;
    const next = localeFromAccountOrStorage(accountLocale);
    void ensureLocaleCatalog(next)
      .then(() => {
        if (request !== localeRequest.current) return;
        setLocaleState(next);
      })
      .catch(() => {
        /* keep English if the catalog cannot load */
      });
  }, [accountLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    const request = ++localeRequest.current;
    void ensureLocaleCatalog(next)
      .then(() => {
        // A later setLocale (for example reverting a failed Settings save)
        // must win over a catalog load that resolves afterwards.
        if (request !== localeRequest.current) return;
        setLocaleState(next);
        writeStoredLocale(next);
      })
      .catch(() => {
        /* keep the current locale if the catalog cannot load */
      });
  }, []);

  const t = useCallback(
    (key: MessageKey, vars?: Vars) => translate(locale, key, vars),
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      locales: LOCALES,
      labels: LOCALE_NATIVE_LABELS,
    }),
    [locale, setLocale, t]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function readDocumentLocale(): Locale {
  if (typeof document === "undefined") return DEFAULT_LOCALE;
  return resolveLocale(document.documentElement.lang);
}

export function I18nLocaleRoot({
  locale,
  children,
}: {
  locale: Locale;
  children?: React.ReactNode;
}) {
  const resolved = resolveLocale(locale);
  const t = useCallback(
    (key: MessageKey, vars?: Vars) => translate(resolved, key, vars),
    [resolved],
  );
  const setLocale = useCallback(() => {
    /* no-op: an off-screen tree must not change the app locale or storage */
  }, []);
  const value = useMemo(
    () => ({
      locale: resolved,
      setLocale,
      t,
      locales: LOCALES,
      labels: LOCALE_NATIVE_LABELS,
    }),
    [resolved, setLocale, t],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { LOCALES, LOCALE_NATIVE_LABELS, DEFAULT_LOCALE, resolveLocale };
export type { Locale, MessageKey };
