"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart } from "lucide-react";
import {
  HomeAppMapArt,
  HomeBodygraphMini,
  HomeFourArrowsStrip,
  HomeProtocolsCurveArt,
  HomeSoulOrbsArt,
  HomeTodayHorizonArt,
} from "@/components/home/HomeCardArtwork";
import type {
  HomeChartDetails,
  HomeSoulSummary,
  HomeStackRow,
  HomeTodaySummary,
} from "@/lib/homeLive";
import { displayType } from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";
import { formatResetsIn } from "@/lib/timezone";

export function HomeLiveCards({
  chartLabel,
  biohackingUnlocked,
  timeZone,
  today,
  stackRows,
  chart,
  mindStyleLetters,
  soul,
  soulEmpty,
  clockNow,
}: {
  chartLabel: string;
  biohackingUnlocked: boolean;
  timeZone: string;
  today: HomeTodaySummary | null;
  stackRows: HomeStackRow[] | null;
  chart: HomeChartDetails | null;
  mindStyleLetters: string | null;
  soul: HomeSoulSummary | null;
  soulEmpty: boolean;
  clockNow?: Date;
}) {
  const { t, locale } = useI18n();
  const [resetsText, setResetsText] = useState("");

  useEffect(() => {
    setResetsText(formatResetsIn(clockNow ?? new Date(), timeZone, t));
  }, [clockNow, timeZone, t]);

  const stackDone = stackRows ? stackRows.filter((row) => row.done).length : 0;
  const stackTotal = stackRows?.length ?? 0;
  const nextOpenIdx = stackRows ? stackRows.findIndex((row) => !row.done) : -1;
  const nextOpen = nextOpenIdx >= 0 && stackRows ? stackRows[nextOpenIdx] : null;
  const allProtocolsDone = stackTotal > 0 && stackDone >= stackTotal;

  const todaySettled = Boolean(biohackingUnlocked && today?.moveDone);
  const bridgeSummary = today
    ? today.bridgeCount === 0
      ? t("today.v2.quietSkyShort")
      : today.bridgeCount === 1
        ? t("today.v2.bridgesShortOne")
        : t("today.v2.bridgesShortMany", { n: today.bridgeCount })
    : "";
  const moonBadgeText =
    today && today.moonGate != null
      ? `${t("today.v2.moonGateShort", { gate: today.moonGate })} · ${bridgeSummary}`
      : bridgeSummary;

  const visibleChannels = chart ? chart.channels.slice(0, 3) : [];
  const hiddenChannelCount = chart ? Math.max(0, chart.channels.length - 3) : 0;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-label={t("home.map.title")}>
      {/* 1. TODAY CARD (read-only destination to /transits) */}
      <Link
        href="/transits"
        data-testid="home-card-today"
        className={`home-card home-card-link home-card-today gap-3.5 p-4 sm:p-[18px]${
          todaySettled ? " is-settled" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-fg">{t("home.outcome.today.title")}</h2>
            {moonBadgeText ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: todaySettled ? "var(--growth)" : "var(--energy)" }}
                  aria-hidden
                />
                <span>{moonBadgeText}</span>
              </span>
            ) : null}
          </div>
          <span
            className={
              todaySettled
                ? "inline-flex items-center gap-1 rounded-full bg-growth px-2.5 py-1 text-xs font-semibold text-fg-inverse"
                : "inline-flex items-center rounded-full border border-border bg-canvas px-2.5 py-1 text-xs font-semibold text-fg-secondary"
            }
          >
            {todaySettled ? <Check className="h-3 w-3" strokeWidth={2.7} aria-hidden /> : null}
            <span>
              {todaySettled ? t("home.today.settledStatus") : t("home.today.openStatus")}
            </span>
          </span>
        </div>

        <div className="home-art-frame px-2 py-2">
          <HomeTodayHorizonArt settled={todaySettled} />
        </div>

        <div className="flex-1 space-y-1.5">
          {today ? (
            <>
              <p className="text-[22px] font-medium leading-[1.24] tracking-[-0.01em] text-fg [font-family:var(--font-display,inherit)]">
                {today.headline}
              </p>
              <p className="text-sm leading-relaxed text-fg-secondary">
                {todaySettled ? t("home.today.settledCue") : today.personalCue || t("home.outcome.today.body")}
              </p>
            </>
          ) : (
            <>
              <p className="text-[22px] font-medium leading-[1.24] text-fg [font-family:var(--font-display,inherit)]">
                {t("home.title.hasChart")}
              </p>
              <p className="text-sm leading-relaxed text-fg-secondary">
                {t("home.outcome.today.body")}
              </p>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="min-w-0 text-xs text-fg-secondary">
            {today?.tomorrowLine ? (
              <>
                <strong className="font-semibold text-fg">{t("home.today.tomorrowPrefix")}</strong>{" "}
                {today.tomorrowLine}
              </>
            ) : (
              t("home.today.spotTomorrow")
            )}
          </span>
          <span className="home-footer-link">
            <span>{todaySettled ? t("home.today.reviewCta") : t("home.today.checkInCta")}</span>
            <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </Link>

      {/* 2. PROTOCOLS CARD (read-only destination to /biohack) */}
      {biohackingUnlocked ? (
        <Link
          href="/biohack"
          data-testid="home-view-protocols"
          className="home-card home-card-link gap-3.5 p-4 sm:p-[18px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-fg">
                {t("home.outcome.protocols.title")}
              </h2>
              {stackTotal > 0 ? (
                <span className="inline-flex items-center rounded-full border border-border bg-growth-soft px-2.5 py-0.5 text-xs font-semibold text-growth-ink">
                  {t("home.protocols.ratio", { done: stackDone, total: stackTotal })}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
                  {t("home.status.ready")}
                </span>
              )}
            </div>
            {resetsText ? (
              <span className="text-xs font-medium text-fg-secondary">{resetsText}</span>
            ) : null}
          </div>

          <div className="home-art-frame space-y-1.5 px-2.5 pb-2.5 pt-2">
            {stackRows && stackTotal > 0 ? (
              <>
                <HomeProtocolsCurveArt doneCount={stackDone} total={stackTotal} />
                <div className="grid grid-cols-3 gap-1 text-center text-xs">
                  {stackRows.slice(0, 3).map((row, idx) => {
                    const isNext = idx === nextOpenIdx;
                    return (
                      <div key={row.id} className="space-y-0.5">
                        <div
                          className={`font-semibold ${
                            row.done
                              ? "text-growth-text"
                              : isNext
                                ? "text-fg"
                                : "text-fg-secondary"
                          }`}
                        >
                          {row.slotLabel}
                        </div>
                        <div className={isNext ? "text-energy-ink" : "text-fg-secondary"}>
                          {row.done
                            ? t("home.protocols.slotDone")
                            : isNext
                              ? t("home.protocols.slotNext")
                              : t("home.protocols.slotLater")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <HomeAppMapArt kind="protocols" />
            )}
          </div>

          <div className="home-inset-box flex flex-1 flex-col justify-center rounded-xl border border-border px-3.5 py-3">
            {stackRows && stackTotal > 0 ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-fg-secondary">
                  {nextOpen ? t("home.protocols.upNextLabel") : t("home.protocols.rhythmLabel")}
                </p>
                <p className="mt-0.5 text-sm font-medium leading-snug text-fg">
                  {nextOpen
                    ? `${nextOpen.slotLabel} · ${nextOpen.routine}`
                    : t("home.protocols.allDone")}
                </p>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-fg-secondary">
                {t("home.protocols.bodyLive")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-fg-secondary">{t("home.protocols.habitsFootnote")}</span>
            <span className="home-footer-link">
              <span>
                {allProtocolsDone ? t("home.protocols.reviewCta") : t("home.protocols.continueCta")}
              </span>
              <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </Link>
      ) : (
        <Link
          href="/biohack"
          data-testid="home-view-protocols"
          className="home-card home-card-link gap-3.5 p-4 sm:p-[18px]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-fg">
                {t("home.outcome.protocols.title")}
              </h2>
              <span className="inline-flex items-center rounded-full border border-border bg-energy-soft px-2.5 py-0.5 text-xs font-semibold text-energy-ink">
                {t("home.free.proBadge")}
              </span>
            </div>
            <span className="text-xs text-fg-secondary">{t("home.free.optionalLabel")}</span>
          </div>
          <div className="home-art-frame flex items-center justify-center p-2">
            <HomeAppMapArt kind="protocols" />
          </div>
          <div className="flex-1 space-y-1.5">
            <p className="text-[21px] font-medium leading-snug text-fg [font-family:var(--font-display,inherit)]">
              {t("home.protocols.freeHeadline")}
            </p>
            <p className="text-sm leading-relaxed text-fg-secondary">
              {t("home.protocols.freeBody")}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-fg-secondary">{t("home.protocols.freeNote")}</span>
            <span className="home-footer-link">
              <span>{t("home.protocols.previewCta")}</span>
              <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </Link>
      )}

      {/* 3. CHART CARD (stretched link avoids nested <a> inside <a>) */}
      <div
        className="home-card home-card-link relative gap-3.5 p-4 sm:p-[18px]"
        data-testid="home-card-chart-wrap"
      >
        <Link
          href="/profile"
          data-testid="home-card-chart"
          className="home-card-stretch"
          aria-label={t("home.chart.openCta")}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-fg">{t("home.outcome.chart.title")}</h2>
            <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
              {chartLabel}
            </span>
          </div>
          {mindStyleLetters ? (
            <Link
              href="/profile#mind-style"
              data-testid="home-chart-mind-style"
              className="home-ms-badge relative z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--home-ms-accent)" }}
                aria-hidden
              />
              <span>{t("home.chart.mindStylePill", { letters: mindStyleLetters })}</span>
            </Link>
          ) : (
            <span className="text-xs text-fg-secondary">{t("home.chart.essentialsLabel")}</span>
          )}
        </div>

        {chart ? (
          <>
            <div className="home-chart-snap">
              <div className="flex shrink-0 items-center justify-center rounded-xl border border-border bg-canvas px-1.5 py-1">
                <HomeBodygraphMini graph={chart.graph} />
              </div>
              <dl className="m-0 min-w-0 flex-1 space-y-2.5">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-fg-secondary">
                    {t("home.chart.typeLabel")}
                  </dt>
                  <dd className="m-0 text-[22px] font-medium leading-tight text-fg [font-family:var(--font-display,inherit)]">
                    {displayType(chart.type, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-fg-secondary">
                    {t("home.chart.profileLabel")}
                  </dt>
                  <dd className="m-0 text-sm font-medium leading-snug text-fg">{chart.profile}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-fg-secondary">
                    {t("home.chart.authorityStrategy")}
                  </dt>
                  <dd className="m-0 text-sm font-medium leading-snug text-fg">
                    {[chart.authority, chart.strategy].filter(Boolean).join(" · ")}
                  </dd>
                </div>
              </dl>
            </div>

            {chart.hasAnyArrow ? (
              <HomeFourArrowsStrip
                arrows={chart.variableArrows}
                labels={{
                  title: t("home.chart.fourArrows"),
                  active: t("chart.p1.arrowsLegendLeft"),
                  receptive: t("chart.p1.arrowsLegendRight"),
                  names: {
                    digestion: t("chart.p1.arrowsQDigestion"),
                    environment: t("chart.p1.arrowsQEnvironment"),
                    perspective: t("chart.p1.arrowsQPerspective"),
                    motivation: t("chart.p1.arrowsQMotivation"),
                  },
                }}
              />
            ) : null}

            {visibleChannels.length ? (
              <div className="flex flex-1 flex-wrap content-start items-center gap-1.5">
                {visibleChannels.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center whitespace-nowrap rounded-full border border-border bg-sunken px-2.5 py-1 text-xs font-medium text-fg"
                  >
                    {label}
                  </span>
                ))}
                {hiddenChannelCount > 0 ? (
                  <span className="inline-flex items-center whitespace-nowrap rounded-full border border-border bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink">
                    {t("home.chart.moreChannels", { n: hiddenChannelCount })}
                  </span>
                ) : null}
              </div>
            ) : (
              <div className="flex-1" />
            )}
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-3">
            <div className="home-art-frame flex items-center justify-center p-2">
              <HomeAppMapArt kind="chart" />
            </div>
            <p className="text-sm leading-relaxed text-fg-secondary">
              {t("home.outcome.chart.body")}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <Link
            href="/profile?guide=story"
            data-testid="home-chart-story-link"
            className="relative z-10 text-xs font-medium text-fg-secondary underline-offset-2 hover:underline"
          >
            {t("home.chart.replayStory")}
          </Link>
          <span className="home-footer-link">
            <span>{t("home.chart.openCta")}</span>
            <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </div>

      {/* 4. SOUL CARD (read-only destination to /soul) */}
      {soul ? (
        <Link
          href="/soul"
          data-testid="home-card-soul"
          className={`home-card home-card-link home-card-soul gap-3.5 p-4 sm:p-[18px]${
            soul.isPartner ? " is-partner" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-fg">{t("home.outcome.soul.title")}</h2>
              {soul.isPartner ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-energy-soft px-2.5 py-0.5 text-xs font-semibold text-energy-ink">
                  <Heart className="h-3 w-3 fill-current" aria-hidden />
                  <span>{t("home.soul.partnerBadge")}</span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
                  {t("home.soul.personBadge")}
                </span>
              )}
            </div>
            <span className="text-xs font-medium text-fg-secondary">
              {t("home.soul.pairNames", { name: soul.personName })}
            </span>
          </div>

          <div className="home-art-frame flex items-center justify-center px-1.5 py-1.5">
            <HomeSoulOrbsArt
              mode={soul.isPartner ? "partner" : "person"}
              youLabel={t("common.me")}
              youSub={soul.youTypeProfile || undefined}
              themLabel={soul.personName}
              themSub={soul.personTypeProfile || undefined}
            />
          </div>

          <div
            className={`home-soul-sig-box flex-1 space-y-1.5 rounded-2xl border bg-canvas p-3.5${
              soul.isPartner ? " is-partner" : " border-border"
            }`}
          >
            {soul.signatureChip ? (
              <div>
                <span
                  className={
                    soul.isPartner
                      ? "inline-flex items-center rounded-full bg-energy-soft px-2 py-0.5 text-xs font-semibold tracking-[0.04em] text-energy-ink"
                      : "inline-flex items-center rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold tracking-[0.04em] text-fg-secondary"
                  }
                >
                  {soul.signatureChip}
                </span>
              </div>
            ) : null}
            <p className="text-[21px] font-medium leading-[1.24] text-fg [font-family:var(--font-display,inherit)]">
              {soul.signatureTitle}
            </p>
            {soul.signatureCue ? (
              <p className="text-sm leading-relaxed text-fg-secondary">{soul.signatureCue}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-fg-secondary">
              {soul.isPartner ? t("home.soul.partnerNote") : t("home.soul.personNote")}
            </span>
            <span className="home-footer-link">
              <span>{t("home.soul.openWithCta", { name: soul.personName })}</span>
              <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </Link>
      ) : biohackingUnlocked && soulEmpty ? (
        <Link
          href="/soul?add=person"
          data-testid="home-card-soul"
          className="home-card home-card-link home-card-soul gap-3.5 p-4 sm:p-[18px]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-fg">{t("home.outcome.soul.title")}</h2>
            <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
              {t("home.soul.emptyBadge")}
            </span>
          </div>
          <div className="home-art-frame flex items-center justify-center px-2 py-3">
            <HomeSoulOrbsArt
              mode="empty"
              youLabel={t("common.me")}
              themLabel={t("home.soul.addPersonCta")}
            />
          </div>
          <div className="flex-1 space-y-1.5">
            <p className="text-[22px] font-medium leading-snug text-fg [font-family:var(--font-display,inherit)]">
              {t("home.soul.emptyTitle")}
            </p>
            <p className="text-sm leading-relaxed text-fg-secondary">{t("home.soul.emptyBody")}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-fg-secondary">{t("home.soul.emptyNote")}</span>
            <span className="home-footer-link">
              <span>{t("home.soul.addPersonCta")}</span>
              <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </Link>
      ) : (
        <Link
          href="/soul"
          data-testid="home-card-soul"
          className="home-card home-card-link gap-3.5 p-4 sm:p-[18px]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-fg">{t("home.outcome.soul.title")}</h2>
              {!biohackingUnlocked ? (
                <span className="inline-flex items-center rounded-full border border-border bg-energy-soft px-2.5 py-0.5 text-xs font-semibold text-energy-ink">
                  {t("home.free.proBadge")}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
                  {t("home.status.ready")}
                </span>
              )}
            </div>
            {!biohackingUnlocked ? (
              <span className="text-xs text-fg-secondary">{t("home.free.optionalLabel")}</span>
            ) : null}
          </div>
          <div className="home-art-frame flex items-center justify-center p-2">
            <HomeAppMapArt kind="soul" />
          </div>
          <div className="flex-1 space-y-1.5">
            <p className="text-[21px] font-medium leading-snug text-fg [font-family:var(--font-display,inherit)]">
              {t("home.soul.freeHeadline")}
            </p>
            <p className="text-sm leading-relaxed text-fg-secondary">{t("home.soul.freeBody")}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs text-fg-secondary">{t("home.soul.freeNote")}</span>
            <span className="home-footer-link">
              <span>{t("home.soul.previewCta")}</span>
              <ArrowRight className="home-arrow-shift h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </Link>
      )}
    </div>
  );
}
