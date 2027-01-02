"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ArrowRight, Check, Heart, RotateCw, X } from "lucide-react";
import {
  CHART_LITERACY_I18N,
  LITERACY_STORAGE_KEYS,
  PROTOCOLS_LITERACY_I18N,
  SOUL_LITERACY_I18N,
  type LiteracyCueId,
  type LiteracyJumpMeta,
  type LiteracyStep,
  type LiteracyStepI18n,
} from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import { TODAY_LITERACY_I18N } from "@/lib/todayCopy";
import { api } from "@/lib/api";
import {
  useLiteracyHowToReadOptional,
  type LiteracyHowToReadOpenOpts,
} from "@/components/LiteracyHowToReadContext";
import "./literacy-reader.css";

export type LiteracyCoachVariant = "chart" | "soul" | "today" | "protocols";

type Props = {
  variant: LiteracyCoachVariant;
  onJump?: (targetId: string, meta?: LiteracyJumpMeta) => void;
  /** Set on another person's Chart. Switches Chart How to read only. */
  personName?: string;
  /** Include Mind style card on Chart when enabled for the viewer's own chart. */
  includeMindStyle?: boolean;
  /** Horizontal alignment for the quiet footer chip. */
  align?: "center" | "start";
};

type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

const HISTORY_FLAG = "literacyReader";

type HistoryState = { literacyReader?: boolean } & Record<string, unknown>;

function readDismissed(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(key: string): void {
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    /* private mode / quota — still quiet the chip in UI */
  }
}

function isReaderHistoryState(state: unknown): boolean {
  return Boolean(
    state &&
      typeof state === "object" &&
      (state as HistoryState).literacyReader === true
  );
}

function defaultJump(targetId: string): void {
  const el = document.getElementById(targetId);
  if (!el) return;
  const url = `${window.location.pathname}${window.location.search}#${targetId}`;
  window.history.replaceState(window.history.state, "", url);
  // Post-Jump scroll is instant so it never fights a just-closed overlay.
  el.scrollIntoView({ behavior: "auto", block: "start" });
}

function focusableElements(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  return Array.from(nodes).filter(
    (el) => el.getAttribute("aria-hidden") !== "true" && !el.hasAttribute("inert")
  );
}

const WEEK_PREVIEW_DOTS = [true, true, false, true, true, false, true];

function LiteracyStepCue({ cueId, t }: { cueId: LiteracyCueId; t: TFn }) {
  switch (cueId) {
    case "proto-dial":
      return (
        <div className="literacy-cue-box space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="literacy-pill is-neutral">{t("guide.cue.low")}</span>
              <span className="literacy-pill is-growth">{t("guide.cue.steady")}</span>
              <span className="literacy-pill is-energy">{t("guide.cue.wired")}</span>
            </div>
            <span className="literacy-pill is-growth">{t("guide.cue.topStepMatches")}</span>
          </div>
          <div className="literacy-meter-track">
            <div className="literacy-meter-fill" style={{ width: "52%" }} />
          </div>
        </div>
      );
    case "proto-moments":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="literacy-check-badge" aria-hidden>
              <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
            </span>
            <span className="text-xs font-semibold text-fg">{t("guide.cue.tapToTick")}</span>
          </div>
          <span className="literacy-pill is-neutral">
            <span>{t("guide.cue.flipForWhy")}</span>
            <RotateCw className="h-3 w-3" aria-hidden />
          </span>
        </div>
      );
    case "proto-week":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-fg-secondary">
              {t("guide.cue.last7")}
            </span>
            {WEEK_PREVIEW_DOTS.map((active, i) => (
              <span
                key={i}
                aria-hidden
                className={`literacy-week-dot${active ? " is-on" : ""}`}
              />
            ))}
          </div>
          <span className="literacy-pill is-season">{t("guide.cue.noticeWhatHelps")}</span>
        </div>
      );
    case "proto-design":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <span className="literacy-pill is-growth">
            <span>{t("guide.cue.tapCenterFlip")}</span>
            <RotateCw className="h-3 w-3" aria-hidden />
          </span>
          <span className="literacy-pill is-neutral">{t("guide.cue.saveCupboard")}</span>
        </div>
      );
    case "proto-cupboard":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <span className="literacy-pill is-neutral">{t("guide.cue.sampleItem")}</span>
          <span className="literacy-pill is-energy">
            <ArrowRight className="h-3 w-3" aria-hidden />
            <span>{t("guide.cue.usedDailyPick")}</span>
          </span>
        </div>
      );
    case "today-move":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="literacy-dot is-growth" aria-hidden />
            <span className="text-xs font-semibold text-fg">{t("guide.cue.tryOneCue")}</span>
          </div>
          <span className="literacy-pill is-growth">
            <span>{t("guide.cue.done")}</span>
            <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden />
          </span>
        </div>
      );
    case "today-why":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center gap-2">
          <span className="literacy-pill is-growth">
            <span className="literacy-dot is-growth" aria-hidden />
            <span>{t("guide.cue.energySteady")}</span>
          </span>
          <span className="literacy-pill is-neutral">{t("guide.cue.placeAlone")}</span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-fg-secondary">
            <span>{t("guide.cue.flipCard")}</span>
            <RotateCw className="h-3 w-3" aria-hidden />
          </span>
        </div>
      );
    case "today-sky":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center gap-2">
          <span className="literacy-pill is-energy">
            <span className="literacy-dot is-energy" aria-hidden />
            <span>{t("guide.cue.passingToday")}</span>
          </span>
          <span className="literacy-pill is-season">
            <span className="literacy-dot is-muted" aria-hidden />
            <span>{t("guide.cue.longerSeason")}</span>
          </span>
        </div>
      );
    case "today-ahead":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <span className="literacy-pill is-neutral">{t("guide.cue.tomorrowShift")}</span>
          <span className="literacy-pill is-energy">{t("guide.cue.dailyNote10s")}</span>
        </div>
      );
    case "chart-bg":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg">
              <span className="literacy-shape-swatch is-defined" aria-hidden />
              <span>{t("guide.cue.defined")}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-secondary">
              <span className="literacy-shape-swatch is-open" aria-hidden />
              <span>{t("guide.cue.open")}</span>
            </span>
          </div>
          <span className="literacy-pill is-neutral">{t("guide.cue.tapAnyShape")}</span>
        </div>
      );
    case "chart-essentials":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="literacy-pill is-growth">{t("guide.cue.type")}</span>
            <ArrowRight className="h-3 w-3 text-fg-muted" aria-hidden />
            <span className="literacy-pill is-neutral">{t("guide.cue.strategy")}</span>
            <ArrowRight className="h-3 w-3 text-fg-muted" aria-hidden />
            <span className="literacy-pill is-neutral">{t("guide.cue.authority")}</span>
          </div>
          <span className="text-xs font-semibold text-fg-secondary">
            {t("guide.cue.tapReadMore")}
          </span>
        </div>
      );
    case "chart-centers":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center gap-2">
          <span className="literacy-pill is-growth">{t("guide.cue.definedFuel")}</span>
          <span className="literacy-pill is-neutral">{t("guide.cue.openAbsorb")}</span>
        </div>
      );
    case "chart-channels":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-fg">
            <svg width="48" height="16" viewBox="0 0 48 16" aria-hidden>
              <line
                x1="7"
                y1="8"
                x2="41"
                y2="8"
                stroke="var(--growth)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="7" cy="8" r="4" fill="var(--growth)" />
              <circle cx="41" cy="8" r="4" fill="var(--growth)" />
            </svg>
            <span>{t("guide.cue.fullWireGift")}</span>
          </span>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-fg-secondary">
            <svg width="48" height="16" viewBox="0 0 48 16" aria-hidden>
              <line
                x1="7"
                y1="8"
                x2="24"
                y2="8"
                stroke="var(--energy)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1="24"
                y1="8"
                x2="41"
                y2="8"
                stroke="var(--border)"
                strokeWidth="2"
                strokeDasharray="3 3"
              />
              <circle cx="7" cy="8" r="4" fill="var(--energy)" />
              <circle
                cx="41"
                cy="8"
                r="4"
                fill="var(--canvas)"
                stroke="var(--fg-muted)"
                strokeWidth="1.5"
              />
            </svg>
            <span>{t("guide.cue.halfWireSpark")}</span>
          </span>
        </div>
      );
    case "chart-deeper":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center gap-1.5">
          <span className="literacy-pill is-neutral">{t("guide.cue.howConnect")}</span>
          <span className="literacy-pill is-neutral">{t("guide.cue.lifeTheme")}</span>
          <span className="literacy-pill is-energy">{t("guide.cue.fourArrows")}</span>
        </div>
      );
    case "chart-mind":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <span className="literacy-pill is-indigo">
            <span className="literacy-dot is-indigo" aria-hidden />
            <span>{t("guide.cue.mindStyle")}</span>
          </span>
          <span className="text-xs font-semibold text-fg-secondary">
            {t("guide.cue.compareHeadBody")}
          </span>
        </div>
      );
    case "soul-sig":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center justify-between gap-2">
          <span className="display-serif text-sm font-semibold text-fg">Magnetic Mirrors</span>
          <span className="literacy-pill is-season">{t("guide.cue.understandDynamic")}</span>
        </div>
      );
    case "soul-spec":
      return (
        <div className="literacy-cue-box space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-28 shrink-0 font-semibold text-fg-secondary">
              {t("guide.cue.intensity")}
            </span>
            <div className="literacy-meter-track flex-1">
              <div className="literacy-meter-fill is-energy" style={{ width: "72%" }} />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-28 shrink-0 font-semibold text-fg-secondary">
              {t("guide.cue.steadiness")}
            </span>
            <div className="literacy-meter-track flex-1">
              <div className="literacy-meter-fill" style={{ width: "48%" }} />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-28 shrink-0 font-semibold text-fg-secondary">
              {t("guide.cue.pace")}
            </span>
            <div className="literacy-meter-track flex-1">
              <div className="literacy-meter-fill" style={{ width: "61%" }} />
            </div>
          </div>
        </div>
      );
    case "soul-play":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center gap-1.5">
          <span className="literacy-pill is-energy">{t("guide.cue.sparkIgnition")}</span>
          <span className="literacy-pill is-growth">{t("guide.cue.bedrockEasy")}</span>
          <span className="literacy-pill is-neutral">{t("guide.cue.soloAnchor")}</span>
        </div>
      );
    case "soul-love":
      return (
        <div className="literacy-cue-box flex flex-wrap items-center gap-2">
          <span className="literacy-pill is-danger">
            <Heart className="h-3 w-3" aria-hidden />
            <span>{t("guide.cue.partnerStarters")}</span>
          </span>
        </div>
      );
    case "soul-compass":
      return (
        <div className="literacy-cue-box flex items-center justify-between gap-3">
          <svg width="78" height="54" viewBox="0 0 78 54" aria-hidden className="shrink-0">
            <circle
              cx="39"
              cy="27"
              r="22"
              fill="none"
              stroke="var(--border)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle cx="39" cy="27" r="12" fill="none" stroke="var(--border)" strokeWidth="1" />
            <circle cx="39" cy="27" r="5" fill="var(--growth)" />
            <circle cx="20" cy="18" r="4" fill="var(--energy)" />
            <circle cx="58" cy="17" r="4" fill="var(--fg-secondary)" />
            <circle cx="53" cy="42" r="4" fill="var(--literacy-indigo)" />
          </svg>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs font-semibold text-fg">{t("guide.cue.youCenter")}</p>
            <p className="text-xs text-fg-secondary">{t("guide.cue.tapCompare")}</p>
          </div>
        </div>
      );
  }
}

type OverlayProps = {
  testId: string;
  eyebrow: string;
  title: string;
  titleId: string;
  startSteps: [string, string, string];
  steps: LiteracyStep[];
  initialStepId?: string;
  closeRef: RefObject<HTMLButtonElement>;
  onClose: () => void;
  onJumpStep: (step: LiteracyStep) => void;
  onGotIt: () => void;
};

function LiteracyReaderOverlay({
  testId,
  eyebrow,
  title,
  titleId,
  startSteps,
  steps,
  initialStepId,
  closeRef,
  onClose,
  onJumpStep,
  onGotIt,
}: OverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const [chromeH, setChromeH] = useState(112);
  const [activeStepId, setActiveStepId] = useState<string>(
    () => initialStepId || steps[0]?.id || ""
  );
  const initKeyRef = useRef<string | null>(null);
  const portalTarget = useLiteracyPortal();
  const { t } = useI18n();

  useLayoutEffect(() => {
    const el = chromeRef.current;
    if (!el) return;
    const publish = () => setChromeH(el.getBoundingClientRect().height);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const initKey = `${testId}:${initialStepId ?? ""}`;
    if (initKeyRef.current === initKey) return;
    initKeyRef.current = initKey;
    closeRef.current?.focus();
    const scroller = articleRef.current;
    if (!scroller) return;
    if (initialStepId) {
      setActiveStepId(initialStepId);
      const section = document.getElementById(`${testId}-section-${initialStepId}`);
      section?.scrollIntoView({ behavior: "auto", block: "start" });
    } else {
      setActiveStepId(steps[0]?.id || "");
      scroller.scrollTop = 0;
    }
  }, [closeRef, initialStepId, steps, testId]);

  useEffect(() => {
    const scroller = articleRef.current;
    if (!scroller) return;
    const onScroll = () => {
      const marker = scroller.scrollTop + 96;
      let current = steps[0]?.id || "";
      for (const step of steps) {
        const el = document.getElementById(`${testId}-section-${step.id}`);
        if (el && el.offsetTop <= marker) {
          current = step.id;
        }
      }
      setActiveStepId((prev) => (prev === current ? prev : current));
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [steps, testId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const root = overlayRef.current;
      if (!root) return;
      const list = focusableElements(root);
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const jumpToSection = (stepId: string, pillEl: HTMLButtonElement | null) => {
    setActiveStepId(stepId);
    const section = document.getElementById(`${testId}-section-${stepId}`);
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
    pillEl?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  if (!portalTarget) return null;

  const overlay = (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid={`${testId}-reader`}
      className="literacy-reader-shell fixed inset-0 flex h-[100dvh] w-full flex-col bg-canvas"
    >
      <div
        ref={chromeRef}
        className="shrink-0 border-b border-border bg-canvas px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
      >
        <div className="mx-auto max-w-prose">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="literacy-eyebrow">{eyebrow}</p>
              <h2 id={titleId} className="display-serif mt-0.5 text-[22px] leading-tight text-fg">
                {title}
              </h2>
              <p
                className="mt-0.5 text-xs text-fg-secondary"
                data-testid={`${testId}-sections-count`}
              >
                {t("guide.chrome.meta", { n: steps.length })}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t("literacy.chrome.close")}
              data-testid={`${testId}-close`}
              className="literacy-close-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <nav
            ref={railRef}
            className="literacy-rail mt-3"
            aria-label={t("literacy.chrome.sectionsAria")}
            data-testid={`${testId}-rail`}
          >
            {steps.map((step, idx) => {
              const active = activeStepId === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={(e) => jumpToSection(step.id, e.currentTarget)}
                  data-testid={`${testId}-rail-${step.id}`}
                  className={`literacy-rail-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus${
                    active ? " is-active" : ""
                  }`}
                >
                  {idx + 1}. {step.railLabel}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div
        ref={articleRef}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
      >
        <article className="mx-auto max-w-prose space-y-3 py-5">
          <div className="literacy-start-card space-y-2.5" data-testid={`${testId}-start-here`}>
            <p className="literacy-start-title">{t("guide.chrome.startHere")}</p>
            <ol className="space-y-2">
              {startSteps.map((line, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm leading-snug text-fg">
                  <span className="literacy-start-badge">{i + 1}</span>
                  <span className="pt-0.5 font-medium">{line}</span>
                </li>
              ))}
            </ol>
          </div>

          {steps.map((step, idx) => (
            <section
              key={step.id}
              id={`${testId}-section-${step.id}`}
              data-testid={`${testId}-step-${step.id}`}
              data-literacy-step={step.id}
              className="literacy-topic-card space-y-3"
              style={{ scrollMarginTop: `${chromeH + 10}px` }}
            >
              <div className="space-y-0.5">
                <span className="literacy-step-index">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="display-serif text-[19px] leading-snug text-fg">{step.title}</h3>
              </div>

              <div className="literacy-hw-block space-y-2.5">
                <div className="space-y-0.5">
                  <p className="literacy-hw-label">{t("guide.chrome.howLabel")}</p>
                  <p className="text-[13.5px] font-medium leading-relaxed text-fg">{step.how}</p>
                </div>
                <div className="space-y-0.5 border-t border-border pt-2.5">
                  <p className="literacy-hw-label is-why">{t("guide.chrome.whyLabel")}</p>
                  <p className="text-[13.5px] leading-relaxed text-fg-secondary">{step.why}</p>
                </div>
              </div>

              <LiteracyStepCue cueId={step.cueId} t={t} />

              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => onJumpStep(step)}
                  data-testid={`${testId}-jump-${step.id}`}
                  className="literacy-show-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <span>{t("guide.chrome.showPrefix")}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  <span>{step.jumpLabel}</span>
                </button>
              </div>
            </section>
          ))}

          <div className="pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
            <button
              type="button"
              onClick={onGotIt}
              data-testid={`${testId}-dismiss`}
              className="literacy-got-it-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <span>{t("literacy.chrome.gotIt")}</span>
              <Check className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </article>
      </div>
    </div>
  );

  return createPortal(overlay, portalTarget);
}

function useLiteracyPortal(): HTMLElement | null {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = document.createElement("div");
    el.setAttribute("data-literacy-reader-portal", "true");
    el.style.position = "relative";
    el.style.zIndex = "50";
    document.body.appendChild(el);
    setTarget(el);
    return () => {
      el.remove();
    };
  }, []);

  return target;
}

const EYEBROW_KEYS: Record<LiteracyCoachVariant, MessageKey> = {
  chart: "guide.chrome.eyebrow.chart",
  soul: "guide.chrome.eyebrow.soul",
  today: "guide.chrome.eyebrow.today",
  protocols: "guide.chrome.eyebrow.protocols",
};

const TITLE_KEYS: Record<LiteracyCoachVariant, MessageKey> = {
  chart: "chart.literacy.howToReadTitle",
  soul: "soul.literacy.howToReadTitle",
  today: "today.literacy.howToReadTitle",
  protocols: "protocols.literacy.howToUseTitle",
};

const REOPEN_KEYS: Record<LiteracyCoachVariant, MessageKey> = {
  chart: "nav.howToRead",
  soul: "nav.howToRead",
  today: "nav.howToRead",
  protocols: "nav.howToUse",
};

function startStepsFor(
  variant: LiteracyCoachVariant,
  chartOther: boolean,
  personName: string | undefined,
  t: TFn
): [string, string, string] {
  if (variant === "protocols") {
    return [t("guide.protocols.start.1"), t("guide.protocols.start.2"), t("guide.protocols.start.3")];
  }
  if (variant === "today") {
    return [t("guide.today.start.1"), t("guide.today.start.2"), t("guide.today.start.3")];
  }
  if (variant === "soul") {
    return [t("guide.soul.start.1"), t("guide.soul.start.2"), t("guide.soul.start.3")];
  }
  if (chartOther && personName) {
    return [
      t("guide.chart.start.1.other", { name: personName }),
      t("guide.chart.start.2.other", { name: personName }),
      t("guide.chart.start.3.other", { name: personName }),
    ];
  }
  return [t("guide.chart.start.1"), t("guide.chart.start.2"), t("guide.chart.start.3")];
}

export default function LiteracyCoach({
  variant,
  onJump,
  personName,
  includeMindStyle = false,
  align = "center",
}: Props) {
  const { t } = useI18n();
  const chartOther = variant === "chart" && Boolean(personName);
  const storageKey = LITERACY_STORAGE_KEYS[variant];
  const steps: LiteracyStep[] = useMemo(() => {
    const banks: Record<LiteracyCoachVariant, readonly LiteracyStepI18n[]> = {
      chart: CHART_LITERACY_I18N,
      soul: SOUL_LITERACY_I18N,
      today: TODAY_LITERACY_I18N,
      protocols: PROTOCOLS_LITERACY_I18N,
    };
    const visibleBank = banks[variant].filter(
      (step) => !step.requireMindStyle || (variant === "chart" && includeMindStyle && !chartOther)
    );
    return visibleBank.map((step) => ({
      id: step.id,
      railLabel: t(step.railKey),
      title: t(step.titleKey),
      how:
        chartOther && personName && step.otherHowKey
          ? t(step.otherHowKey, { name: personName })
          : t(step.howKey),
      why:
        chartOther && personName && step.otherWhyKey
          ? t(step.otherWhyKey, { name: personName })
          : t(step.whyKey),
      jumpLabel: t(step.jumpKey),
      targetId: step.targetId,
      cueId: step.cueId,
      deepDiveTab: step.deepDiveTab,
    }));
  }, [variant, includeMindStyle, chartOther, personName, t]);
  const testId =
    variant === "chart"
      ? "chart-literacy-coach"
      : variant === "soul"
        ? "soul-literacy-coach"
        : variant === "protocols"
          ? "protocols-literacy-coach"
          : "today-literacy-coach";
  const eyebrow = t(EYEBROW_KEYS[variant]);
  const title =
    chartOther && personName
      ? t("chart.literacy.howToReadTitle.other", { name: personName })
      : t(TITLE_KEYS[variant]);
  const reopenLabel = t(REOPEN_KEYS[variant]);
  const startSteps = startStepsFor(variant, chartOther, personName, t);

  const titleDomId = useId();
  const pathname = usePathname();
  const howToRead = useLiteracyHowToReadOptional();
  const [hydrated, setHydrated] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);
  const [openStepId, setOpenStepId] = useState<string | undefined>(undefined);
  const chipRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const pushedRef = useRef(false);
  const consumingRef = useRef(false);
  const pendingConsumeRef = useRef<(() => void) | null>(null);
  const pendingAfterCloseRef = useRef<(() => void) | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    setDismissed(readDismissed(storageKey));
    setHydrated(true);
  }, [storageKey]);

  const lockPage = useCallback((portal: Element | null) => {
    const previous: Array<{
      el: HTMLElement;
      inert: string | null;
      hidden: string | null;
    }> = [];
    Array.from(document.body.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      if (child === portal || child.hasAttribute("data-literacy-reader-portal")) return;
      previous.push({
        el: child,
        inert: child.getAttribute("inert"),
        hidden: child.getAttribute("aria-hidden"),
      });
      child.setAttribute("inert", "");
      child.setAttribute("aria-hidden", "true");
    });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      previous.forEach(({ el, inert, hidden }) => {
        if (inert === null) el.removeAttribute("inert");
        else el.setAttribute("inert", inert);
        if (hidden === null) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", hidden);
      });
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const unlockRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const portal = document.querySelector("[data-literacy-reader-portal]");
    unlockRef.current = lockPage(portal);
    return () => {
      unlockRef.current?.();
      unlockRef.current = null;
      const after = pendingAfterCloseRef.current;
      pendingAfterCloseRef.current = null;
      after?.();
    };
  }, [open, lockPage]);

  const consumeHistoryEntry = useCallback((): Promise<void> => {
    if (!pushedRef.current) return Promise.resolve();
    if (typeof window !== "undefined" && isReaderHistoryState(window.history.state)) {
      return new Promise((resolve) => {
        consumingRef.current = true;
        pushedRef.current = false;
        pendingConsumeRef.current = resolve;
        window.history.back();
      });
    }
    pushedRef.current = false;
    return Promise.resolve();
  }, []);

  const finishClose = useCallback(
    (opts?: { after?: () => void; focus?: HTMLElement | null }) => {
      const run = () => {
        void consumeHistoryEntry().then(() => {
          requestAnimationFrame(() => {
            opts?.focus?.focus();
            opts?.after?.();
          });
        });
      };
      if (openRef.current) {
        pendingAfterCloseRef.current = run;
        setOpen(false);
        setOpenStepId(undefined);
      } else {
        run();
      }
    },
    [consumeHistoryEntry]
  );

  const fireLiteracyEvent = useCallback(
    (action: "open" | "got_it" | "jump", stepId?: string) => {
      void api.recordLiteracyEvent({
        action,
        variant,
        ...(stepId ? { step_id: stepId } : {}),
      });
    },
    [variant]
  );

  const openReader = useCallback(
    (opts?: LiteracyHowToReadOpenOpts) => {
      openerRef.current = opts?.returnFocus ?? openerRef.current;
      setOpenStepId(opts?.stepId);
      setOpen(true);
      fireLiteracyEvent("open", opts?.stepId);
      if (typeof window !== "undefined" && !pushedRef.current) {
        const prev =
          window.history.state && typeof window.history.state === "object"
            ? (window.history.state as HistoryState)
            : {};
        window.history.pushState({ ...prev, [HISTORY_FLAG]: true }, "", window.location.href);
        pushedRef.current = true;
      }
    },
    [fireLiteracyEvent]
  );

  const closeWithoutWriting = useCallback(() => {
    finishClose({ focus: openerRef.current });
  }, [finishClose]);

  const handleGotIt = useCallback(() => {
    writeDismissed(storageKey);
    setDismissed(true);
    fireLiteracyEvent("got_it");
    finishClose({
      focus: chipRef.current ?? openerRef.current,
    });
  }, [finishClose, fireLiteracyEvent, storageKey]);

  const handleJump = useCallback(
    (step: LiteracyStep) => {
      const meta: LiteracyJumpMeta | undefined = step.deepDiveTab
        ? { deepDiveTab: step.deepDiveTab }
        : undefined;
      fireLiteracyEvent("jump", step.id);
      const runJump = () => {
        if (onJump) {
          onJump(step.targetId, meta);
        } else {
          defaultJump(step.targetId);
        }
      };
      finishClose({ after: runJump });
    },
    [finishClose, fireLiteracyEvent, onJump]
  );

  useEffect(() => {
    const onPopState = () => {
      if (consumingRef.current) {
        consumingRef.current = false;
        const resolve = pendingConsumeRef.current;
        pendingConsumeRef.current = null;
        resolve?.();
        return;
      }
      if (openRef.current) {
        pushedRef.current = false;
        pendingAfterCloseRef.current = () => {
          openerRef.current?.focus();
        };
        setOpen(false);
        setOpenStepId(undefined);
        return;
      }
      if (isReaderHistoryState(window.history.state)) {
        window.history.back();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const pathRef = useRef(pathname);
  useEffect(() => {
    const prev = pathRef.current;
    pathRef.current = pathname;
    if (prev !== pathname && openRef.current) {
      pushedRef.current = false;
      pendingAfterCloseRef.current = null;
      setOpen(false);
      setOpenStepId(undefined);
    }
  }, [pathname]);

  useEffect(() => {
    if (!howToRead) return;
    howToRead.register({
      open: (opts) => {
        openReader(opts);
      },
    });
    return () => howToRead.register(null);
  }, [howToRead, openReader]);

  const handleChipOpen = useCallback(() => {
    openReader({ returnFocus: chipRef.current, stepId: undefined });
  }, [openReader]);

  const reader = open ? (
    <LiteracyReaderOverlay
      testId={testId}
      eyebrow={eyebrow}
      title={title}
      titleId={titleDomId}
      startSteps={startSteps}
      steps={steps}
      initialStepId={openStepId}
      closeRef={closeRef}
      onClose={closeWithoutWriting}
      onJumpStep={handleJump}
      onGotIt={handleGotIt}
    />
  ) : null;

  const alignClass = align === "start" ? "justify-start" : "justify-center";

  if (!hydrated) {
    return (
      <div
        data-testid={testId}
        data-literacy-state="hydrating"
        className={`flex h-10 ${alignClass}`}
        aria-hidden
      />
    );
  }

  const chipLabel = dismissed ? reopenLabel : title;

  return (
    <div
      data-testid={testId}
      data-literacy-state="chip"
      data-literacy-dismissed={dismissed ? "true" : "false"}
      className={`literacy-reader-shell flex ${alignClass}`}
    >
      <button
        ref={chipRef}
        type="button"
        onClick={handleChipOpen}
        data-testid={`${testId}-reopen`}
        className={`literacy-footer-chip focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus${
          dismissed ? " is-dismissed" : ""
        }`}
      >
        <span className="literacy-footer-q" aria-hidden>
          ?
        </span>
        <span>{chipLabel}</span>
      </button>
      {reader}
    </div>
  );
}
