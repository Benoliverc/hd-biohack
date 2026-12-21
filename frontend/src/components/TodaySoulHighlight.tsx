"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, type SavedChartRow, type SoulSyncResult } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { noveltyDayKey } from "@/lib/timezone";
import { writeSoulLastPersonId } from "@/lib/soulLastSelected";
import { useApp } from "@/lib/store";
import SoulPairMark from "@/components/soul/SoulPairMark";
import {
  buildSoulHighlightView,
  pickRotatedPerson,
  shouldShowSoulHighlight,
  stableOtherPeople,
  writeTodaySoulHighlightPersonId,
  type SoulHighlightView,
} from "@/lib/todaySoulHighlight";
import "./today-soul-highlight.css";

type Props = {
  userId?: number | null;
  chartId?: number | null;
  preferredTimezone?: string | null;
  noveltyDay?: string | null;
  hasNatal?: boolean;
};

export default function TodaySoulHighlight({
  userId = null,
  chartId = null,
  preferredTimezone = null,
  noveltyDay = null,
  hasNatal = false,
}: Props) {
  const { locale, t } = useI18n();
  const { biohackingUnlocked } = useApp();
  const dayKey = noveltyDay || noveltyDayKey(preferredTimezone);
  const [people, setPeople] = useState<SavedChartRow[]>([]);
  const [peopleReady, setPeopleReady] = useState(false);
  const [pair, setPair] = useState<SoulSyncResult | null>(null);
  const [pairFailed, setPairFailed] = useState(false);
  const [pairReady, setPairReady] = useState(false);
  const [transitGates, setTransitGates] = useState<number[] | null>(null);

  const others = useMemo(
    () => stableOtherPeople(people, chartId),
    [people, chartId],
  );
  const person = useMemo(
    () => pickRotatedPerson(others, dayKey),
    [others, dayKey],
  );
  const personId = person?.id ?? null;

  useEffect(() => {
    if (!biohackingUnlocked || userId == null || chartId == null || !hasNatal) {
      setPeople([]);
      setPeopleReady(true);
      return;
    }
    let cancelled = false;
    setPeopleReady(false);
    api
      .charts(userId)
      .then((rows) => {
        if (cancelled) return;
        setPeople(rows);
        setPeopleReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setPeople([]);
        setPeopleReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [biohackingUnlocked, userId, chartId, hasNatal]);

  useEffect(() => {
    if (
      !biohackingUnlocked ||
      userId == null ||
      chartId == null ||
      !hasNatal ||
      personId == null
    ) {
      setPair(null);
      setPairFailed(false);
      setPairReady(true);
      setTransitGates(null);
      return;
    }
    let cancelled = false;
    setPairReady(false);
    setPairFailed(false);
    setPair(null);
    Promise.all([
      api.soulSync({
        user_id: userId,
        self_chart_id: chartId,
        friend_chart_id: personId,
        context: "life",
      }),
      api.transitsToday(chartId, { userId }),
    ])
      .then(([sync, today]) => {
        if (cancelled) return;
        setPair(sync);
        setTransitGates(today.overlay?.transit_gates ?? []);
        setPairFailed(false);
        setPairReady(true);
        writeTodaySoulHighlightPersonId(userId, personId);
      })
      .catch(() => {
        if (cancelled) return;
        setPair(null);
        setTransitGates(null);
        setPairFailed(true);
        setPairReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [biohackingUnlocked, userId, chartId, hasNatal, personId]);

  const view: SoulHighlightView | null = useMemo(() => {
    if (!person || !pair) return null;
    return buildSoulHighlightView({
      locale,
      dayKey,
      person,
      pair,
      transitGates,
    });
  }, [person, pair, locale, dayKey, transitGates]);

  const visible = shouldShowSoulHighlight({
    proUnlocked: biohackingUnlocked,
    hasNatal,
    otherPeopleCount: peopleReady ? others.length : 0,
    pairLoaded: pairReady && Boolean(view),
    pairFailed,
  });

  if (!visible || !view) return null;

  return (
    <aside
      className="today-soul-highlight rounded-2xl border border-growth/25 bg-growth-soft"
      data-testid="today-soul-highlight"
      data-state={view.state}
      data-person-id={String(view.personId)}
      data-channel={view.channelKey || undefined}
    >
      <div
        className="today-soul-highlight-header"
        data-testid="today-soul-highlight-header"
      >
        <span className="today-soul-highlight-mark">
          <SoulPairMark isPartner={false} usLabel={t("soul.pair.us")} />
        </span>
        {view.label ? (
          <p
            className="today-soul-highlight-label"
            data-testid="today-soul-highlight-label"
          >
            {view.label}
          </p>
        ) : null}
      </div>
      <div className="today-soul-highlight-body">
        <p
          className="today-soul-highlight-line display-serif"
          data-testid="today-soul-highlight-line"
        >
          {view.line}
        </p>
        <div
          className="mt-3 rounded-xl bg-elevated/80 px-3.5 py-2.5"
          data-testid="today-soul-highlight-action"
        >
          <p className="text-sm leading-relaxed text-fg">
            <strong className="font-semibold">{view.actionLead}</strong>{" "}
            {view.actionBody}
          </p>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          {view.pill ? (
            <span
              className="inline-flex items-center rounded-full bg-growth-soft px-2.5 py-1 text-xs font-medium text-growth-ink ring-1 ring-growth/20"
              data-testid="today-soul-highlight-pill"
            >
              {view.pill}
            </span>
          ) : (
            <span />
          )}
          <Link
            href="/soul"
            className="text-sm text-fg underline underline-offset-2 hover:underline"
            data-testid="today-soul-highlight-open"
            onClick={() => {
              if (userId != null) writeSoulLastPersonId(userId, view.personId);
            }}
          >
            {view.openSoul}
          </Link>
        </div>
      </div>
    </aside>
  );
}
