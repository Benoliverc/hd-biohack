"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { displayCenter, type CenterKey } from "@/lib/hdCore";
import { openCenterQuestionKey } from "@/lib/openCenterQuestions";
import {
  CENTER_READING_ORDER,
  CENTER_SHAPES,
  FIGURE_VIEWBOX,
  SILHOUETTE_D,
  centerFamily,
  normCenter,
  type Pt,
} from "@/lib/bodygraphGeometryV2";
import { buildWelcomeStory, type WelcomeStorySlide } from "@/lib/welcomeStoryCopy";
import { HowBaselineWorksMap } from "@/components/HowBaselineWorksMap";

export type ChartWelcomeStoryProps = {
  open: boolean;
  initialSlide?: WelcomeStorySlide;
  onClose: (markSeen?: boolean) => void;
  typeKey: string;
  profileStr: string;
  strategyStr: string;
  authorityStr: string;
  definitionStr: string;
  definedCenters: readonly string[];
  activeChannelCount: number;
  onInspectOpenCenter?: (center: CenterKey) => void;
};

function polyPath(pts: readonly Pt[]): string {
  const first = pts[0];
  if (!first) return "";
  let d = `M${first[0]},${first[1]}`;
  for (let i = 1; i < pts.length; i += 1) {
    const pt = pts[i];
    d += `L${pt[0]},${pt[1]}`;
  }
  return `${d}Z`;
}

function centerFillColor(center: CenterKey): string {
  const fam = centerFamily(center);
  if (fam === "clay") return "var(--energy)";
  if (fam === "sand") return "var(--fact-border)";
  return "var(--growth)";
}

function MiniBodygraphThumb({ definedCenters }: { definedCenters: readonly string[] }) {
  const defined = new Set(definedCenters.map(normCenter));
  return (
    <div className="ws-mini-bg-wrap" aria-hidden="true">
      <svg
        width="68"
        height="92"
        viewBox={FIGURE_VIEWBOX}
        focusable="false"
        style={{ display: "block", width: "100%", height: "100%" }}
      >
        <path
          d={SILHOUETTE_D}
          fill="var(--fg)"
          fillOpacity="0.06"
          stroke="var(--fg-muted)"
          strokeOpacity="0.35"
          strokeWidth="6"
        />
        {CENTER_READING_ORDER.map((ck) => {
          const isDef = defined.has(ck);
          return (
            <path
              key={ck}
              d={polyPath(CENTER_SHAPES[ck])}
              fill={isDef ? centerFillColor(ck) : "var(--canvas)"}
              fillOpacity={isDef ? 0.9 : 1}
              stroke={isDef ? "var(--fg)" : "var(--fg-muted)"}
              strokeOpacity={isDef ? 0.3 : 0.72}
              strokeWidth={isDef ? 6 : 8}
              strokeDasharray={isDef ? undefined : "18 14"}
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

export function ChartWelcomeStory({
  open,
  initialSlide = 0,
  onClose,
  typeKey,
  profileStr,
  strategyStr,
  authorityStr,
  definitionStr,
  definedCenters,
  activeChannelCount,
  onInspectOpenCenter,
}: ChartWelcomeStoryProps) {
  const { t, locale } = useI18n();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [slide, setSlide] = useState<WelcomeStorySlide>(initialSlide);
  const [seenOpen, setSeenOpen] = useState(open);

  if (seenOpen !== open) {
    setSeenOpen(open);
    if (open) {
      setSlide(initialSlide);
    }
  }

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose(true);
      } else if (event.key === "ArrowRight") {
        setSlide((prev) => (prev < 2 ? ((prev + 1) as WelcomeStorySlide) : prev));
      } else if (event.key === "ArrowLeft") {
        setSlide((prev) => (prev > 0 ? ((prev - 1) as WelcomeStorySlide) : prev));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const model = buildWelcomeStory({
    typeKey,
    authorityStr,
    definedCenters,
    locale,
  });

  const openCenterName = displayCenter(model.keyOpenCenter);
  const openQKey = openCenterQuestionKey(model.keyOpenCenter);
  const openQuestion = openQKey ? t(openQKey) : "";
  const statsText =
    activeChannelCount === 1
      ? t("welcome.story.statsLineOneChannel", {
          def: model.defCount,
          open: model.openCount,
        })
      : t("welcome.story.statsLine", {
          def: model.defCount,
          open: model.openCount,
          channels: activeChannelCount,
        });

  const stepTabs: Array<{ id: WelcomeStorySlide; label: string }> = [
    { id: 0, label: t("welcome.story.step1Tab") },
    { id: 1, label: t("welcome.story.step2Tab") },
    { id: 2, label: t("welcome.story.step3Tab") },
  ];

  const kickerText =
    slide === 0
      ? t("welcome.story.kicker1")
      : slide === 1
        ? t("welcome.story.kicker2")
        : t("welcome.story.kicker3");

  return (
    <div
      className="ws-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(true);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="welcome-story-dialog"
        className="ws-dialog"
      >
        <div className="ws-header">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                {kickerText}
              </p>
              <h2 id={titleId} className="display-serif mt-0.5 text-[22px] font-medium leading-tight text-fg">
                {t("welcome.story.dialogLabel")}
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              aria-label={t("welcome.story.close")}
              data-testid="welcome-story-close"
              onClick={() => onClose(true)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-fg transition hover:border-growth"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="ws-step-rail" role="tablist" aria-label={t("welcome.story.dialogLabel")}>
            {stepTabs.map((item) => {
              const active = slide === item.id;
              const done = slide > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`welcome-story-step-${item.id}`}
                  onClick={() => setSlide(item.id)}
                  className={`ws-step-pill${active ? " is-active" : done ? " is-done" : ""}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="ws-scroll">
          {slide === 0 ? (
            <div data-testid="welcome-story-slide-0" className="space-y-3">
              <div className="ws-hero-band">
                <div className="flex items-start gap-3.5">
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full border border-growth bg-canvas px-2.5 py-0.5 text-xs font-semibold text-growth-ink">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{definitionStr || typeKey}</span>
                    </span>
                    <h3 className="display-serif mt-2 text-[25px] font-medium leading-tight text-fg">
                      {typeKey}
                      {profileStr ? (
                        <span className="ml-1.5 text-[18px] font-normal text-fg-secondary">
                          {profileStr}
                        </span>
                      ) : null}
                    </h3>
                    <p className="mt-1.5 text-xs font-medium text-fg-secondary">{statsText}</p>
                  </div>
                  <MiniBodygraphThumb definedCenters={definedCenters} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-fg">{model.auraLine}</p>
              </div>

              <div className="ws-strategy-box space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                  {t("welcome.story.yourMoveLabel")} · {strategyStr}
                </p>
                <p className="text-sm leading-relaxed text-fg-secondary">
                  {model.strategyAction}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-growth bg-elevated p-3">
                  <p className="text-xs font-semibold text-growth">
                    {t("welcome.story.inFlow")}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-fg">
                    {model.compass.inFlowLabel}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-fg-secondary">
                    {model.compass.inFlowDesc}
                  </p>
                </div>
                <div className="rounded-2xl border border-energy bg-elevated p-3">
                  <p className="text-xs font-semibold text-energy-ink">
                    {t("welcome.story.offTrack")}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-fg">
                    {model.compass.offTrackLabel}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-fg-secondary">
                    {model.compass.offTrackDesc}
                  </p>
                </div>
              </div>

              <p className="px-0.5 text-xs leading-relaxed text-fg-secondary">
                {model.compassTip}
              </p>
            </div>
          ) : null}

          {slide === 1 ? (
            <div data-testid="welcome-story-slide-1" className="space-y-3">
              <div className="ws-hero-band space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                  {authorityStr}
                </p>
                <h3 className="display-serif text-[23px] font-medium leading-tight text-fg">
                  {model.decisionTitle}
                </h3>
                <p className="text-sm leading-relaxed text-fg-secondary">
                  {model.decisionBody}
                </p>
              </div>

              <div className="ws-test-box">
                <p className="text-sm leading-relaxed">
                  <strong className="font-semibold">{t("welcome.story.testThisWeek")}</strong>{" "}
                  {model.testThisWeek}
                </p>
              </div>

              <div className="ws-antenna-box space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                  {t("welcome.story.openAntennaKicker", { center: openCenterName })}
                </p>
                <p className="display-serif text-[19px] font-medium leading-snug text-fg">
                  &ldquo;{openQuestion}&rdquo;
                </p>
                <p className="text-xs leading-relaxed text-fg-secondary">
                  {t("welcome.story.openAntennaNote")}
                </p>
                {onInspectOpenCenter ? (
                  <button
                    type="button"
                    data-testid="welcome-story-inspect-center"
                    onClick={() => onInspectOpenCenter(model.keyOpenCenter)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-energy bg-canvas px-3.5 text-xs font-semibold text-energy-ink transition hover:opacity-90"
                  >
                    <span>{t("welcome.story.seeCenterOnChart")}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {slide === 2 ? (
            <div data-testid="welcome-story-slide-2" className="space-y-3">
              <div className="px-0.5">
                <h3 className="display-serif text-[23px] font-medium leading-tight text-fg">
                  {t("welcome.map.headline")}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-fg-secondary">
                  {t("welcome.map.subtitle")}
                </p>
              </div>
              <HowBaselineWorksMap
                variant="story"
                onNavigate={() => onClose(true)}
                onStayOnChart={() => onClose(true)}
              />
            </div>
          ) : null}
        </div>

        <div className="ws-footer">
          {slide === 0 ? (
            <button
              type="button"
              data-testid="welcome-story-skip"
              onClick={() => onClose(true)}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-fg-secondary hover:text-fg"
            >
              {t("welcome.story.skip")}
            </button>
          ) : (
            <button
              type="button"
              data-testid="welcome-story-back"
              onClick={() => setSlide((prev) => (prev > 0 ? ((prev - 1) as WelcomeStorySlide) : prev))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-canvas px-3.5 text-sm font-medium text-fg transition hover:border-growth"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t("welcome.story.back")}</span>
            </button>
          )}

          {slide < 2 ? (
            <button
              type="button"
              data-testid="welcome-story-next"
              onClick={() => setSlide((prev) => (prev < 2 ? ((prev + 1) as WelcomeStorySlide) : prev))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-growth px-5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
            >
              <span>{t("welcome.story.next")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                data-testid="welcome-story-explore-chart"
                onClick={() => onClose(true)}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-canvas px-3.5 text-sm font-medium text-fg transition hover:border-growth"
              >
                {t("welcome.story.keepExploring")}
              </button>
              <Link
                href="/transits"
                data-testid="welcome-story-go-today"
                onClick={() => onClose(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
              >
                <span>{t("welcome.story.goToday")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
