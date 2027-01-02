"use client";

import { useEffect, useState } from "react";
import { api, type SavedChartRow } from "@/lib/api";
import {
  chartDetailsFromRow,
  firstSentence,
  howYouDecideLine,
  pickHomeSoulPerson,
  pickYouChartRow,
  protocolStackRows,
  quietPairLabel,
  todaySummaryFromResponse,
  type HomeChartDetails,
  type HomeSoulSummary,
  type HomeStackRow,
  type HomeTodaySummary,
} from "@/lib/homeLive";
import { useI18n } from "@/lib/i18n";
import {
  baselineDayKeyInZone,
  loadDayCompletions,
  mergeServerCompletions,
  pendingItemIdsForDay,
  resolveProtocolsTz,
} from "@/lib/protocolCompletions";
import {
  leadFpKey,
  loadLeadFingerprint,
  prevDayKeyFromYmd,
} from "@/lib/protocolLeadFingerprint";
import { useApp } from "@/lib/store";
import { friendSignatureForId } from "@/components/soul/friendSignatureCopy";
import { partnerSignatureForId } from "@/components/soul/partnerSignatureCopy";

export type HomeLiveState = {
  decideLine: string | null;
  today: HomeTodaySummary | null;
  todayHeadline: string | null;
  stackRows: HomeStackRow[] | null;
  chart: HomeChartDetails | null;
  mindStyleLetters: string | null;
  soul: HomeSoulSummary | null;
  soulEmpty: boolean;
};

const EMPTY: HomeLiveState = {
  decideLine: null,
  today: null,
  todayHeadline: null,
  stackRows: null,
  chart: null,
  mindStyleLetters: null,
  soul: null,
  soulEmpty: false,
};

const MIND_STYLE_RE = /^[A-Z]{4}$/i;

export function useHomeLive(args: {
  enabled: boolean;
  userId: number | null;
  chartId: number | null;
  timeZone: string;
  biohackingUnlocked?: boolean;
  dayKey?: string;
}): HomeLiveState {
  const { t, locale } = useI18n();
  const { previewAsFree } = useApp();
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
      let linkedRows: SavedChartRow[] = [];
      try {
        const [chartRows, connRes] = await Promise.all([
          api.charts(userId),
          api.getSoulConnections().catch(() => ({ connected: [], pending: [] })),
        ]);
        rows = chartRows;
        linkedRows = connRes.connected || [];
      } catch {
        if (!cancelled) setState(EMPTY);
        return;
      }
      if (cancelled) return;
      const allSoulRows: SavedChartRow[] = [...rows, ...linkedRows];
      const you = pickYouChartRow(rows, chartId);
      const decideLine = howYouDecideLine(you, locale);
      const chart = chartDetailsFromRow(you, locale);
      setState((prev) => ({ ...prev, decideLine, chart }));

      const day = args.dayKey || baselineDayKeyInZone(zone);
      const localCompletions = loadDayCompletions(userId, chartId, day);

      const dayResP = api
        .listProtocolCompletions(userId, chartId, { day })
        .catch(() => ({ items: [] }));

      const todayResP = api.transitsToday(chartId, { userId, previewAsFree, dayKey: day }).catch(() => null);

      const mindStyleP = api
        .getMindStyle()
        .then((res) => {
          if (res?.status !== "active") return null;
          const letters = typeof res.letters === "string" ? res.letters.trim() : "";
          return MIND_STYLE_RE.test(letters) ? letters.toUpperCase() : null;
        })
        .catch(() => null);

      const yFp = loadLeadFingerprint(leadFpKey(userId, chartId, prevDayKeyFromYmd(day)));
      const protoResP = proUnlocked
        ? api.protocol(userId, chartId, { yesterdayLeadFingerprint: yFp, dayKey: day }).catch(() => null)
        : Promise.resolve(null);

      const pickedPerson = pickHomeSoulPerson(allSoulRows, you?.id ?? chartId, userId);
      const canLoadSoul = proUnlocked || Boolean(pickedPerson);
      const soulP: Promise<{ soul: HomeSoulSummary | null; soulEmpty: boolean }> = canLoadSoul
        ? (async () => {
            if (!you || !pickedPerson) {
              return { soul: null, soulEmpty: proUnlocked };
            }
            try {
              const reading = await api.soulSync({
                user_id: userId,
                self_chart_id: you.id,
                friend_chart_id: pickedPerson.id,
                context: "life",
              });
              if (!reading?.signature?.id) return { soul: null, soulEmpty: false };
              const isPartner = pickedPerson.role === "partner" || reading.friend?.role === "partner";
              const partnerCopy = isPartner ? partnerSignatureForId(reading.signature.id, t) : null;
              const friendCopy = isPartner ? null : friendSignatureForId(reading.signature.id, t);
              const copy = partnerCopy ?? friendCopy;
              const signatureTitle = copy?.title || String(reading.signature.label || "").trim();
              if (!signatureTitle) return { soul: null, soulEmpty: false };
              const rawCue = partnerCopy
                ? partnerCopy.hook || partnerCopy.body || ""
                : friendCopy?.body || "";
              const signatureCue = firstSentence(rawCue) || undefined;
              const personName = pickedPerson.label?.trim() || t("home.soul.person");
              return {
                soul: {
                  personName,
                  isPartner,
                  youTypeProfile: quietPairLabel(you.type, you.profile, locale),
                  personTypeProfile: quietPairLabel(pickedPerson.type, pickedPerson.profile, locale),
                  signatureTitle,
                  signatureChip: copy?.chip || undefined,
                  signatureCue,
                },
                soulEmpty: false,
              };
            } catch {
              return { soul: null, soulEmpty: false };
            }
          })()
        : Promise.resolve({ soul: null, soulEmpty: false });

      const [dayRes, todayRes, mindStyleLetters, protoRes, soulRes] = await Promise.all([
        dayResP,
        todayResP,
        mindStyleP,
        protoResP,
        soulP,
      ]);
      if (cancelled) return;

      const completions = mergeServerCompletions(
        localCompletions,
        dayRes.items,
        pendingItemIdsForDay(userId, chartId, day)
      );
      const today = todaySummaryFromResponse({
        response: todayRes,
        completions,
        natalType: you?.type ?? null,
        locale,
        t,
      });

      const stack = protoRes
        ? protocolStackRows({
            protocol: protoRes.protocol,
            completions,
            locale,
            slotLabel,
          })
        : [];
      const stackRows = stack.length ? stack : null;

      setState({
        decideLine,
        today,
        todayHeadline: today?.headline ?? null,
        stackRows,
        chart,
        mindStyleLetters,
        soul: soulRes.soul,
        soulEmpty: soulRes.soulEmpty,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [args.enabled, args.userId, args.chartId, args.timeZone, args.biohackingUnlocked, args.dayKey, previewAsFree, locale, t]);

  return state;
}
