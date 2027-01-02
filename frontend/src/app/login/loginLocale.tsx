"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { translate, useI18n, type MessageKey } from "@/lib/i18n";

/**
 * Login display languages. All three (English, Nederlands, Español) are now
 * live app locales backed directly by I18nProvider.
 */
export const LOGIN_LOCALES = ["en", "nl", "es"] as const;
export type LoginLocale = (typeof LOGIN_LOCALES)[number];

export const LOGIN_LOCALE_LABELS: Record<LoginLocale, string> = {
  en: "English",
  nl: "Nederlands",
  es: "Español",
};

const STORAGE_KEY = "hd-biohack:login-display-locale";

type Vars = Record<string, string | number>;

export function translateLogin(code: LoginLocale, key: MessageKey, vars?: Vars): string {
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
  const { locale, setLocale: setAppLocale, t } = useI18n();

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "es") {
        localStorage.removeItem(STORAGE_KEY);
        setAppLocale("es");
      }
    } catch {
      /* ignore storage errors */
    }
  }, [setAppLocale]);

  const setLocale = useCallback(
    (code: LoginLocale) => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore storage errors */
      }
      setAppLocale(code);
    },
    [setAppLocale]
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
