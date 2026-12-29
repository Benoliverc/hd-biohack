"use client";

import { useEffect, useState } from "react";
import { api, type SavedChartRow } from "@/lib/api";
import {
  chartDetailsFromRow,
  howYouDecideLine,
  moveHeadline,
  pickHomeSoulPerson,
  pickYouChartRow,
  protocolStackRows,
  quietPairLabel,
  type HomeChartDetails,
  type HomeStackRow,
} from "@/lib/homeLive";
import { useI18n } from "@/lib/i18n";
import {
  dayKeyInZone,
  loadDayCompletions,
  mergeServerCompletions,
  resolveProtocolsTz,
} from "@/lib/protocolCompletions";
import { friendSignatureForId } from "@/components/soul/friendSignatureCopy";
import { partnerSignatureForId } from "@/components/soul/partnerSignatureCopy";

export type HomeLiveState = {
  decideLine: string | null;
  todayHeadline: string | null;
  stackRows: HomeStackRow[] | null;
  chart: HomeChartDetails | null;
  soul: {
    youTypeProfile: string;
    personTypeProfile: string;
    signatureTitle: string;
  } | null;
};

const EMPTY: HomeLiveState = {
  decideLine: null,
  todayHeadline: null,
  stackRows: null,
  chart: null,
  soul: null,
};

export function useHomeLive(args: {
  enabled: boolean;
  userId: number | null;
  chartId: number | null;
  timeZone: string;
  biohackingUnlocked?: boolean;
}): HomeLiveState {
  const { t, locale } = useI18n();
  const [state, setState] = useState<HomeLiveState>(EMPTY);

  useEffect(() => {
    if (!args.enabled || args.userId == null || args.chartId == null) {
      setState(EMPTY);
      return;
    }
    const userId = args.userId;
    const chartId = args.chartId;
    const zone = resolveProtocolsTz(args.timeZone);
    const proUnlocked = args.biohackingUnlocked !== false;
    let cancelled = false;
    setState(EMPTY);

    const slotLabel = (slot: "morning" | "midday" | "evening") =>
      slot === "morning"
        ? t("protocols.slotMorning")
        : slot === "midday"
          ? t("protocols.slotMidday")
          : t("protocols.slotEvening");

    (async () => {
      let rows: SavedChartRow[] = [];
      try {
        rows = await api.charts(userId);
      } catch {
        if (!cancelled) setState(EMPTY);
        return;
      }
      if (cancelled) return;
      const you = pickYouChartRow(rows, chartId);
      const decideLine = howYouDecideLine(you, locale);
      const chart = chartDetailsFromRow(you);
      setState((prev) => ({ ...prev, decideLine, chart }));

      const todayP = api
        .transitsToday(chartId, { userId })
        .then((res) => moveHeadline(res.indication, t))
        .catch(() => null);

      const stackP = proUnlocked
        ? (async () => {
            try {
              const day = dayKeyInZone(zone);
              const local = loadDayCompletions(userId, chartId, day);
              const [proto, dayRes] = await Promise.all([
                api.protocol(userId, chartId),
                api.listProtocolCompletions(userId, chartId, { day }).catch(() => ({ items: [] })),
              ]);
              const completions = mergeServerCompletions(local, dayRes.items);
              const stack = protocolStackRows({
                protocol: proto.protocol,
                completions,
                locale,
                slotLabel,
              });
              return stack.length ? stack : null;
            } catch {
              return null;
            }
          })()
        : Promise.resolve(null);

      const soulP = proUnlocked
        ? (async () => {
            const person = pickHomeSoulPerson(rows, you?.id ?? chartId, userId);
            if (!you || !person) return null;
            try {
              const reading = await api.soulSync({
                user_id: userId,
                self_chart_id: you.id,
                friend_chart_id: person.id,
                context: "life",
              });
              if (!reading?.signature?.id) return null;
              const isPartner = person.role === "partner" || reading.friend?.role === "partner";
              const copy = isPartner
                ? partnerSignatureForId(reading.signature.id, t)
                : friendSignatureForId(reading.signature.id, t);
              const signatureTitle = copy?.title || String(reading.signature.label || "").trim();
              if (!signatureTitle) return null;
              return {
                youTypeProfile: quietPairLabel(you.type, you.profile),
                personTypeProfile: quietPairLabel(person.type, person.profile),
                signatureTitle,
              };
            } catch {
              return null;
            }
          })()
        : Promise.resolve(null);

      const [todayHeadline, stackRows, soul] = await Promise.all([todayP, stackP, soulP]);
      if (cancelled) return;
      setState({
        decideLine,
        todayHeadline,
        stackRows,
        chart,
        soul,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [args.enabled, args.userId, args.chartId, args.timeZone, args.biohackingUnlocked, locale, t]);

  return state;
}
