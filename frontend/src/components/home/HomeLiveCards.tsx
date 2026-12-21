"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Activity, Check, FlaskConical, Sparkles, UserRound } from "lucide-react";
import { ShareBodygraphV2 } from "@/components/share/ShareBodygraphV2";
import type { HomeChartDetails, HomeStackRow } from "@/lib/homeLive";
import { useI18n } from "@/lib/i18n";

type StaticCard = {
  href: string;
  testId: string;
  icon: typeof Activity;
  title: string;
  body: string;
  b1: string;
  b2?: string;
  status: string;
};

function StaticOutcomeCard({ card }: { card: StaticCard }) {
  const Icon = card.icon;
  return (
    <Link
      href={card.href}
      data-testid={card.testId}
      className="group flex flex-col rounded-2xl border border-border bg-elevated p-5 shadow-soft transition hover:border-growth/50"
    >
      <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-sunken text-growth">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h2 className="type-section text-fg group-hover:text-growth-deep">{card.title}</h2>
        <span className="type-chip inline-flex items-center rounded-full border border-border bg-sunken px-2 py-0.5 font-medium text-fg-secondary">
          {card.status}
        </span>
      </div>
      <div className="type-body text-fg-secondary">
        <p>{card.body}</p>
        <ul className="mt-2 list-disc space-y-0.5 pl-4">
          <li>{card.b1}</li>
          {card.b2 ? <li>{card.b2}</li> : null}
        </ul>
      </div>
    </Link>
  );
}

function CardChrome({
  href,
  testId,
  icon: Icon,
  title,
  status,
  statusClass,
  children,
}: {
  href: string;
  testId: string;
  icon: typeof Activity;
  title: string;
  status: string;
  statusClass?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      data-testid={testId}
      className="group flex flex-col rounded-2xl border border-border bg-elevated p-5 shadow-soft transition hover:border-growth/50"
    >
      <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-sunken text-growth">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h2 className="type-section text-fg group-hover:text-growth-deep">{title}</h2>
        <span
          className={
            statusClass ||
            "type-chip inline-flex items-center rounded-full border border-border bg-sunken px-2 py-0.5 font-medium text-fg-secondary"
          }
        >
          {status}
        </span>
      </div>
      {children}
    </Link>
  );
}

export function HomeLiveCards({
  live,
  todayHeadline,
  stackRows,
  chart,
  soul,
  fallback,
}: {
  live: boolean;
  todayHeadline: string | null;
  stackRows: HomeStackRow[] | null;
  chart: HomeChartDetails | null;
  soul: {
    youTypeProfile: string;
    personTypeProfile: string;
    signatureTitle: string;
  } | null;
  fallback: {
    today: StaticCard;
    protocols: StaticCard;
    chart: StaticCard;
    soul: StaticCard;
  };
}) {
  const { t, locale } = useI18n();
  const stackDone = stackRows ? stackRows.filter((row) => row.done).length : 0;
  const stackTotal = stackRows?.length ?? 0;
  const completedSlots = stackRows?.filter((row) => row.done).map((row) => row.slotLabel) ?? [];
  const nextOpen = stackRows?.find((row) => !row.done) ?? null;
  const extraOpen = stackRows?.filter((row) => !row.done).slice(1, 2) ?? [];

  return (
    <div className={live ? "grid gap-4" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-4"}>
      {live && todayHeadline ? (
        <CardChrome
          href="/transits"
          testId="home-card-today"
          icon={Activity}
          title={t("home.outcome.today.title")}
          status={t("home.status.ready")}
        >
          <div className="type-body text-fg-secondary">
            <p>{t("home.outcome.today.body")}</p>
            <ul className="home-preview-list home-preview-focus">
              <li className="is-on">
                <span className="home-preview-marker" aria-hidden />
                <span>{t("home.today.focusMove", { headline: todayHeadline })}</span>
              </li>
              <li>
                <span className="home-preview-marker" aria-hidden />
                <span>{t("home.today.spotTomorrow")}</span>
              </li>
            </ul>
          </div>
        </CardChrome>
      ) : (
        <StaticOutcomeCard card={fallback.today} />
      )}

      {live && stackRows && stackTotal > 0 ? (
        <CardChrome
          href="/biohack"
          testId="home-view-protocols"
          icon={FlaskConical}
          title={t("home.outcome.protocols.title")}
          status={t("home.protocols.progress", { done: stackDone, total: stackTotal })}
          statusClass="type-chip inline-flex items-center rounded-full bg-growth-soft px-2 py-0.5 font-medium text-growth-ink"
        >
          <div className="type-body text-fg-secondary">
            <p>{t("home.protocols.bodyLive")}</p>
            <ul className="home-preview-list home-preview-check">
              {completedSlots.length ? (
                <li className="is-done">
                  <span className="home-preview-marker" aria-hidden>
                    <Check className="h-3 w-3 text-fg-inverse" strokeWidth={3} />
                  </span>
                  <span>
                    {t("home.protocols.completedSlots", {
                      slots:
                        locale === "nl"
                          ? joinNlCompleted(completedSlots)
                          : joinEnCompleted(completedSlots),
                    })}
                  </span>
                </li>
              ) : nextOpen ? (
                <li>
                  <span className="home-preview-marker" aria-hidden />
                  <span>
                    {t("home.protocols.nextOpen", {
                      slot: nextOpen.slotLabel,
                      routine: nextOpen.routine,
                    })}
                  </span>
                </li>
              ) : null}
              {completedSlots.length && nextOpen ? (
                <li>
                  <span className="home-preview-marker" aria-hidden />
                  <span>
                    {t("home.protocols.nextOpen", {
                      slot: nextOpen.slotLabel,
                      routine: nextOpen.routine,
                    })}
                  </span>
                </li>
              ) : !completedSlots.length && extraOpen[0] ? (
                <li>
                  <span className="home-preview-marker" aria-hidden />
                  <span>
                    {t("home.protocols.nextOpen", {
                      slot: extraOpen[0].slotLabel,
                      routine: extraOpen[0].routine,
                    })}
                  </span>
                </li>
              ) : null}
            </ul>
          </div>
        </CardChrome>
      ) : (
        <StaticOutcomeCard card={fallback.protocols} />
      )}

      {live && chart ? (
        <CardChrome
          href="/profile"
          testId="home-card-chart"
          icon={UserRound}
          title={t("home.outcome.chart.title")}
          status={fallback.chart.status}
        >
          <div className="home-chart-snap">
            <div className="home-chart-graph rounded-md bg-[#f6f3ec] p-0.5" aria-hidden>
              <ShareBodygraphV2
                definedCenters={chart.graph.definedCenters}
                channels={chart.graph.channels}
                activatedGates={chart.graph.activatedGates}
                hangingGates={chart.graph.hangingGates}
                personalityGates={chart.graph.personalityGates}
                designGates={chart.graph.designGates}
                personality={chart.graph.personality}
                design={chart.graph.design}
              />
            </div>
            <dl className="m-0 flex min-w-0 flex-col gap-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.08em] text-fg-secondary">
                  {t("home.chart.typeLabel")}
                </dt>
                <dd className="m-0 font-medium leading-[1.2] text-fg [font-family:var(--font-display,inherit)] text-[22px]">
                  {chart.type}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.08em] text-fg-secondary">
                  {t("home.chart.profileLabel")}
                </dt>
                <dd className="m-0 text-[15px] font-medium leading-[1.4] text-fg">{chart.profile}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.08em] text-fg-secondary">
                  {t("home.chart.authorityStrategy")}
                </dt>
                <dd className="m-0 text-[15px] font-medium leading-[1.4] text-fg">
                  {[chart.authority, chart.strategy].filter(Boolean).join(" · ")}
                </dd>
              </div>
            </dl>
          </div>
          {chart.channels.length ? (
            <div className="mt-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.08em] text-fg-secondary">
                {t("home.chart.channels")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {chart.channels.map((label) => (
                  <span
                    key={label}
                    className="whitespace-nowrap rounded-full border border-border bg-sunken px-2.5 py-0.5 text-[13px] font-medium leading-[1.4] text-fg"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </CardChrome>
      ) : (
        <StaticOutcomeCard card={fallback.chart} />
      )}

      {live && soul ? (
        <CardChrome
          href="/soul"
          testId="home-card-soul"
          icon={Sparkles}
          title={t("home.outcome.soul.title")}
          status={t("home.status.ready")}
        >
          <div className="home-soul-circles" aria-hidden="true" data-testid="home-soul-circles">
            <div className="halo" />
            <div className="orb you">
              <div className="lab l">
                <div className="who">{t("home.soul.you")}</div>
                {soul.youTypeProfile ? <div className="ty">{soul.youTypeProfile}</div> : null}
              </div>
            </div>
            <div className="orb them">
              <div className="lab r">
                <div className="who">{t("home.soul.person")}</div>
                {soul.personTypeProfile ? <div className="ty">{soul.personTypeProfile}</div> : null}
              </div>
            </div>
            <div className="mid">{t("home.soul.us")}</div>
          </div>
          <div className="mt-3 rounded-[14px] border border-border bg-canvas px-3.5 py-3">
            <div className="text-[22px] font-medium leading-[1.2] text-fg [font-family:var(--font-display,inherit)]">
              {t("home.soul.headline")}
            </div>
            <div className="mt-0.5 text-sm leading-[1.45] text-fg-secondary">{t("home.soul.meet")}</div>
          </div>
          <ul className="home-preview-list home-preview-dots">
            <li>
              <span className="home-preview-marker" aria-hidden />
              <span>
                <b className="font-semibold">{t("soul.chrome.auraSignature")}</b>
                {" · "}
                {soul.signatureTitle}
              </span>
            </li>
          </ul>
        </CardChrome>
      ) : (
        <StaticOutcomeCard card={fallback.soul} />
      )}
    </div>
  );
}

function joinEnCompleted(slots: string[]): string {
  if (slots.length === 1) return slots[0];
  if (slots.length === 2) return `${slots[0]} & ${slots[1]}`;
  return `${slots[0]}, ${slots[1]} & ${slots[2]}`;
}

function joinNlCompleted(slots: string[]): string {
  if (slots.length === 1) return slots[0];
  if (slots.length === 2) return `${slots[0]}- en ${slots[1].toLowerCase()}`;
  return `${slots[0]}-, ${slots[1].toLowerCase()}- en ${slots[2].toLowerCase()}`;
}
