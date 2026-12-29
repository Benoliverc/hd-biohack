"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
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

/** Synchronous EN bundle, lazy-loading the large NL essay bundle only when locale === "nl". */
export function useHdCopyLazy(): HdCopyBundle {
  const { locale } = useI18n();
  const [nlBundle, setNlBundle] = useState<HdCopyBundle | null>(cachedNl);

  useEffect(() => {
    if (locale !== "nl" || nlBundle) return;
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
  }, [locale, nlBundle]);

  if (locale === "nl" && nlBundle) return nlBundle;
  return EN;
}
