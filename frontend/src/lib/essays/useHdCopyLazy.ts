"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { DisplayLocale } from "@/lib/hdCore";
import type { HdCopyBundle } from "@/lib/essays/resolveHdCopy";
import {
  AUTHORITY_COPY as AUTHORITY_COPY_EN,
  AUTHORITY_PLAIN as AUTHORITY_PLAIN_EN,
  CENTER_COPY as CENTER_COPY_EN,
  DEEP_DIVE_DEFINED_CENTER_COPY as DEEP_DIVE_DEFINED_CENTER_COPY_EN,
  DEFINITION_COPY as DEFINITION_COPY_EN,
  OPEN_CENTER_WATCH as OPEN_CENTER_WATCH_EN,
  PROFILE_LINES as PROFILE_LINES_EN,
  STRATEGY_COPY as STRATEGY_COPY_EN,
  TYPE_BATTERY as TYPE_BATTERY_EN,
  TYPE_COPY as TYPE_COPY_EN,
  centersToWatch as centersToWatchEn,
  channelMeaning as channelMeaningEn,
  profileLearnMore as profileLearnMoreEn,
  profilePlainLine as profilePlainLineEn,
} from "@/lib/hdCopy";

const EN: HdCopyBundle = {
  TYPE_COPY: TYPE_COPY_EN,
  STRATEGY_COPY: STRATEGY_COPY_EN,
  AUTHORITY_COPY: AUTHORITY_COPY_EN,
  DEFINITION_COPY: DEFINITION_COPY_EN,
  PROFILE_LINES: PROFILE_LINES_EN,
  CENTER_COPY: CENTER_COPY_EN,
  DEEP_DIVE_DEFINED_CENTER_COPY: DEEP_DIVE_DEFINED_CENTER_COPY_EN,
  TYPE_BATTERY: TYPE_BATTERY_EN,
  AUTHORITY_PLAIN: AUTHORITY_PLAIN_EN,
  OPEN_CENTER_WATCH: OPEN_CENTER_WATCH_EN,
  profileLearnMore: profileLearnMoreEn,
  profilePlainLine: profilePlainLineEn,
  centersToWatch: centersToWatchEn,
  channelMeaning: channelMeaningEn,
};

let cachedNl: HdCopyBundle | null = null;
let nlPromise: Promise<HdCopyBundle> | null = null;

function loadNlHdCopy(): Promise<HdCopyBundle> {
  if (cachedNl) return Promise.resolve(cachedNl);
  if (!nlPromise) {
    nlPromise = import("@/lib/essays/hdCopy.nl")
      .then((mod) => {
        cachedNl = {
          TYPE_COPY: mod.TYPE_COPY,
          STRATEGY_COPY: mod.STRATEGY_COPY,
          AUTHORITY_COPY: mod.AUTHORITY_COPY,
          DEFINITION_COPY: mod.DEFINITION_COPY,
          PROFILE_LINES: mod.PROFILE_LINES,
          CENTER_COPY: mod.CENTER_COPY,
          DEEP_DIVE_DEFINED_CENTER_COPY: mod.DEEP_DIVE_DEFINED_CENTER_COPY,
          TYPE_BATTERY: mod.TYPE_BATTERY,
          AUTHORITY_PLAIN: mod.AUTHORITY_PLAIN,
          OPEN_CENTER_WATCH: mod.OPEN_CENTER_WATCH,
          profileLearnMore: mod.profileLearnMore,
          profilePlainLine: mod.profilePlainLine,
          centersToWatch: mod.centersToWatch,
          channelMeaning: mod.channelMeaning,
        };
        return cachedNl;
      })
      .catch((err) => {
        nlPromise = null;
        throw err;
      });
  }
  return nlPromise;
}

let cachedEs: HdCopyBundle | null = null;
let esPromise: Promise<HdCopyBundle> | null = null;

function loadEsHdCopy(): Promise<HdCopyBundle> {
  if (cachedEs) return Promise.resolve(cachedEs);
  if (!esPromise) {
    esPromise = import("@/lib/essays/hdCopy.es")
      .then((mod) => {
        cachedEs = {
          TYPE_COPY: mod.TYPE_COPY,
          STRATEGY_COPY: mod.STRATEGY_COPY,
          AUTHORITY_COPY: mod.AUTHORITY_COPY,
          DEFINITION_COPY: mod.DEFINITION_COPY,
          PROFILE_LINES: mod.PROFILE_LINES,
          CENTER_COPY: mod.CENTER_COPY,
          DEEP_DIVE_DEFINED_CENTER_COPY: mod.DEEP_DIVE_DEFINED_CENTER_COPY,
          TYPE_BATTERY: mod.TYPE_BATTERY,
          AUTHORITY_PLAIN: mod.AUTHORITY_PLAIN,
          OPEN_CENTER_WATCH: mod.OPEN_CENTER_WATCH,
          profileLearnMore: mod.profileLearnMore,
          profilePlainLine: mod.profilePlainLine,
          centersToWatch: mod.centersToWatch,
          channelMeaning: mod.channelMeaning,
        };
        return cachedEs;
      })
      .catch((err) => {
        esPromise = null;
        throw err;
      });
  }
  return esPromise;
}

/** Synchronous EN bundle, lazy-loading the large NL/ES essay bundles only when selected. */
export function useHdCopyLazy(): HdCopyBundle {
  const { locale } = useI18n();
  const loc: DisplayLocale = locale;
  const [nlBundle, setNlBundle] = useState<HdCopyBundle | null>(cachedNl);
  const [esBundle, setEsBundle] = useState<HdCopyBundle | null>(cachedEs);

  useEffect(() => {
    if (loc === "nl" && !nlBundle) {
      let cancelled = false;
      void loadNlHdCopy()
        .then((bundle) => {
          if (!cancelled) setNlBundle(bundle);
        })
        .catch(() => {
          /* keep EN fallback; next retry clears nlPromise */
        });
      return () => {
        cancelled = true;
      };
    }
    if (loc === "es" && !esBundle) {
      let cancelled = false;
      void loadEsHdCopy()
        .then((bundle) => {
          if (!cancelled) setEsBundle(bundle);
        })
        .catch(() => {
          /* keep EN fallback; next retry clears esPromise */
        });
      return () => {
        cancelled = true;
      };
    }
  }, [loc, nlBundle, esBundle]);

  if (loc === "nl" && nlBundle) return nlBundle;
  if (loc === "es" && esBundle) return esBundle;
  return EN;
}
