"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, type SavedChartRow, type SoulSyncResult } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { noveltyDayKey } from "@/lib/timezone";
import { writeSoulLastPersonId } from "@/lib/soulLastSelected";
import { useApp } from "@/lib/store";
import {
  buildSoulHighlightView,
  pickRotatedPerson,
  shouldShowSoulHighlight,
  stableOtherPeople,
  writeTodaySoulHighlightPersonId,
  type SoulHighlightView,
} from "@/lib/todaySoulHighlight";
import "./today-soul-highlight.css";

function FlatPairMark({ isPartner }: { isPartner: boolean }) {
  const stroke = isPartner ? "var(--energy-ink)" : "var(--growth-text)";
  const fill = isPartner
    ? "color-mix(in srgb, var(--energy) 26%, transparent)"
    : "color-mix(in srgb, var(--growth) 22%, transparent)";
  return (
    <svg
      width="28"
      height="18"
      viewBox="0 0 28 18"
      aria-hidden="true"
      className="today-soul-flat-mark"
    >
      <circle cx="10" cy="9" r="7" fill={fill} stroke={stroke} strokeWidth="1.5" />
      <circle
        cx="18"
        cy="9"
        r="7"
        fill="color-mix(in srgb, var(--canvas) 55%, transparent)"
        stroke={stroke}
        strokeWidth="1.5"
        opacity="0.88"
      />
    </svg>
  );
}

type Props = {
  userId?: number | null;
  chartId?: number | null;
  preferredTimezone?: string | null;
  noveltyDay?: string | null;
  hasNatal?: boolean;
  /** Reuse parent's transit_gates from GET /transits/today to avoid a duplicate request. */
  transitGates?: number[] | null;
};

export default function TodaySoulHighlight({
  userId = null,
  chartId = null,
  preferredTimezone = null,
  noveltyDay = null,
  hasNatal = false,
  transitGates: transitGatesProp = null,
}: Props) {
  const { locale, t } = useI18n();
  const { biohackingUnlocked } = useApp();
  const dayKey = noveltyDay || noveltyDayKey(preferredTimezone);
  const [people, setPeople] = useState<SavedChartRow[]>([]);
  const [peopleReady, setPeopleReady] = useState(false);
  const [pair, setPair] = useState<SoulSyncResult | null>(null);
  const [pairFailed, setPairFailed] = useState(false);
  const [pairReady, setPairReady] = useState(false);
  const transitGates = transitGatesProp;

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
    if (userId == null || chartId == null || !hasNatal) {
      setPeople([]);
      setPeopleReady(true);
      return;
    }
    let cancelled = false;
    setPeopleReady(false);
    Promise.all([
      api.charts(userId),
      api.getSoulConnections().catch(() => ({ connected: [], pending: [] })),
    ])
      .then(([rows, conn]) => {
        if (cancelled) return;
        setPeople([...rows, ...(conn.connected || [])]);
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
  }, [userId, chartId, hasNatal]);

  useEffect(() => {
    if (
      userId == null ||
      chartId == null ||
      !hasNatal ||
      personId == null
    ) {
      setPair(null);
      setPairFailed(false);
      setPairReady(true);
      return;
    }
    let cancelled = false;
    setPairReady(false);
    setPairFailed(false);
    setPair(null);
    api
      .soulSync({
        user_id: userId,
        self_chart_id: chartId,
        friend_chart_id: personId,
        context: "life",
      })
      .then((sync) => {
        if (cancelled) return;
        setPair(sync);
        setPairFailed(false);
        setPairReady(true);
        writeTodaySoulHighlightPersonId(userId, personId);
      })
      .catch(() => {
        if (cancelled) return;
        setPair(null);
        setPairFailed(true);
        setPairReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, chartId, hasNatal, personId]);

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
    proUnlocked: biohackingUnlocked || others.length > 0,
    hasNatal,
    otherPeopleCount: peopleReady ? others.length : 0,
    pairLoaded: pairReady && Boolean(view),
    pairFailed,
  });

  if (!visible || !view) return null;

  const pillLabel = view.isPartner ? t("today.lower.partnerPill") : view.pill;
  const kickerLabel =
    view.label || t("today.lower.soulQuietKicker", { name: view.personName });

  return (
    <aside
      className={`today-soul-highlight today-aligned-card ${view.isPartner ? "is-partner" : "is-friend"}`}
      data-testid="today-soul-highlight"
      data-state={view.state}
      data-person-id={String(view.personId)}
      data-channel={view.channelKey || undefined}
      data-partner={view.isPartner ? "true" : "false"}
    >
      <div className="today-aligned-body">
        <div
          className="today-aligned-top"
          data-testid="today-soul-highlight-header"
        >
          <div className="today-aligned-kicker-wrap">
            <FlatPairMark isPartner={view.isPartner} />
            <p
              className={`today-aligned-kicker ${view.isPartner ? "is-warm" : ""}`}
              data-testid="today-soul-highlight-label"
            >
              {kickerLabel}
            </p>
          </div>
          {pillLabel ? (
            <span
              className={`today-aligned-pill ${view.isPartner ? "is-warm" : ""}`}
              data-testid="today-soul-highlight-pill"
            >
              {pillLabel}
            </span>
          ) : null}
        </div>
        <p
          className="today-soul-highlight-line today-aligned-headline display-serif"
          data-testid="today-soul-highlight-line"
        >
          {view.line}
        </p>
      </div>
      <div
        className={`today-aligned-footer ${view.isPartner ? "is-warm" : ""}`}
        data-testid="today-soul-highlight-action"
      >
        <p className={`today-aligned-footer-try ${view.isPartner ? "is-warm" : ""}`}>
          <strong>{view.actionLead}</strong> {view.actionBody}
        </p>
        <div className="today-aligned-footer-actions">
          {view.channelLabel ? (
            <span
              className="today-channel-chip"
              data-testid="today-soul-highlight-channel"
            >
              {view.channelLabel}
            </span>
          ) : (
            <span />
          )}
          <Link
            href="/soul"
            className={`today-aligned-footer-link min-h-11 ${view.isPartner ? "is-warm" : ""}`}
            data-testid="today-soul-highlight-open"
            onClick={() => {
              if (userId != null) writeSoulLastPersonId(userId, view.personId);
            }}
          >
            {view.openSoul} &rarr;
          </Link>
        </div>
      </div>
    </aside>
  );
}
