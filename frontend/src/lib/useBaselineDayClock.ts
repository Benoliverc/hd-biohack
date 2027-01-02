"use client";

import { useEffect, useRef, useState } from "react";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { invalidateDayRolloverCaches } from "@/lib/api";
import { msUntilNextRollover, noveltyDayKey } from "@/lib/timezone";

/**
 * Live unified 04:00 AM Baseline day clock.
 * Advances automatically at the next 04:00 reset in `timeZone`, on foreground
 * (`visibilitychange`, window focus, Capacitor `appStateChange`), and once per
 * minute while visible so "Resets in ..." countdowns stay fresh.
 */
export function useBaselineDayClock(timeZone?: string | null): { dayKey: string; now: Date } {
  const [now, setNow] = useState<Date>(() => new Date());
  const dayKey = noveltyDayKey(timeZone, now);
  const lastZoneRef = useRef<string>(timeZone ?? "");
  const lastDayKeyRef = useRef<string>(dayKey);

  useEffect(() => {
    const zoneKey = timeZone ?? "";
    if (lastZoneRef.current !== zoneKey) {
      lastZoneRef.current = zoneKey;
      lastDayKeyRef.current = dayKey;
      invalidateDayRolloverCaches();
      return;
    }
    if (lastDayKeyRef.current !== dayKey) {
      lastDayKeyRef.current = dayKey;
      invalidateDayRolloverCaches();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("baseline:day-rollover", { detail: { dayKey } }));
      }
    }
  }, [timeZone, dayKey]);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const delay = Math.min(msUntilNextRollover(timeZone, now), 2_147_483_647);
    const rolloverTimer = window.setTimeout(tick, delay);
    return () => window.clearTimeout(rolloverTimer);
  }, [timeZone, dayKey, now]);

  useEffect(() => {
    const tickVisible = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    const tickFocus = () => setNow(new Date());
    const interval = window.setInterval(tickVisible, 60_000);
    document.addEventListener("visibilitychange", tickVisible);
    window.addEventListener("focus", tickFocus);

    let handle: PluginListenerHandle | null = null;
    let disposed = false;
    if (Capacitor.isNativePlatform()) {
      void App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) setNow(new Date());
      })
        .then((h) => {
          if (disposed) void h.remove();
          else handle = h;
        })
        .catch(() => undefined);
    }

    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tickVisible);
      window.removeEventListener("focus", tickFocus);
      if (handle) void handle.remove();
    };
  }, []);

  return { dayKey, now };
}
