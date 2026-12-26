"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import type { MindStyleCombinedView } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { buildMindStyleCard } from "@/lib/mindStyleCard";

const EXPAND_MS = 220;
const EXPAND_EASING = "cubic-bezier(0.2, 0, 0, 1)";
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function prefersReducedMotion(): boolean {
  return (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function stickyStackBottom(node: HTMLElement | null): number {
  if (!node) return 0;
  const px = parseFloat(window.getComputedStyle(node).scrollMarginTop);
  return Number.isFinite(px) ? px : 0;
}

export function MindStylePointCard({
  view,
  letters,
  savedNote,
  actionError,
  onChangeLetters,
  onTurnOff,
}: {
  view: MindStyleCombinedView | null;
  letters: string;
  savedNote: boolean;
  actionError: string | null;
  onChangeLetters: () => void;
  onTurnOff: () => void;
}) {
  const { t, locale } = useI18n();
  const card = view ? buildMindStyleCard(view, locale) : null;
  const [open, setOpen] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<Animation | null>(null);
  const closingRef = useRef(false);
  const pinTopRef = useRef<number | null>(null);
  const pendingExpandFromRef = useRef<number | null>(null);
  const pinFrameRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      animRef.current?.cancel();
      if (pinFrameRef.current !== null) cancelAnimationFrame(pinFrameRef.current);
    },
    [],
  );

  const capturePin = () => {
    const toggle = toggleRef.current;
    if (!toggle || typeof toggle.getBoundingClientRect !== "function") return;
    pinTopRef.current = Math.max(toggle.getBoundingClientRect().top, stickyStackBottom(cardRef.current));
  };

  const restorePin = () => {
    const toggle = toggleRef.current;
    const target = pinTopRef.current;
    if (!toggle || target === null) return;
    const drift = toggle.getBoundingClientRect().top - target;
    if (Math.abs(drift) >= 0.5) window.scrollBy({ top: drift, left: 0, behavior: "instant" as ScrollBehavior });
  };

  const holdPinWhileAnimating = () => {
    if (pinFrameRef.current !== null) cancelAnimationFrame(pinFrameRef.current);
    const tick = () => {
      restorePin();
      pinFrameRef.current = animRef.current ? requestAnimationFrame(tick) : null;
    };
    pinFrameRef.current = requestAnimationFrame(tick);
  };

  const releasePin = () => {
    restorePin();
    pinTopRef.current = null;
    if (pinFrameRef.current !== null) cancelAnimationFrame(pinFrameRef.current);
    pinFrameRef.current = null;
  };

  const animateBody = (from: number, to: number, onDone?: () => void) => {
    const body = bodyRef.current;
    animRef.current?.cancel();
    if (!body || typeof body.animate !== "function" || prefersReducedMotion()) {
      onDone?.();
      return;
    }
    const anim = body.animate(
      [
        { height: `${from}px`, opacity: from === 0 ? 0 : 1, overflow: "hidden" },
        { height: `${to}px`, opacity: to === 0 ? 0 : 1, overflow: "hidden" },
      ],
      { duration: EXPAND_MS, easing: EXPAND_EASING },
    );
    animRef.current = anim;
    anim.onfinish = () => {
      animRef.current = null;
      onDone?.();
    };
  };

  useBrowserLayoutEffect(() => {
    if (!open) {
      animRef.current?.cancel();
      animRef.current = null;
      closingRef.current = false;
    }
    const from = pendingExpandFromRef.current;
    const body = bodyRef.current;
    if (open && from !== null && body) {
      pendingExpandFromRef.current = null;
      animateBody(from, body.scrollHeight, releasePin);
      holdPinWhileAnimating();
    }
    if (!open && !animRef.current && pinTopRef.current !== null) releasePin();
    else restorePin();
    // Runs only on open or close commits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onToggleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    capturePin();
    if (prefersReducedMotion()) {
      setOpen((value) => !value);
      return;
    }
    const body = bodyRef.current;
    if (!open || closingRef.current) {
      const from = animRef.current && body ? body.getBoundingClientRect().height : 0;
      if (open) {
        closingRef.current = false;
        if (body) {
          animateBody(from, body.scrollHeight, releasePin);
          holdPinWhileAnimating();
        }
      } else {
        pendingExpandFromRef.current = from;
        setOpen(true);
      }
      return;
    }
    if (!body) {
      setOpen(false);
      return;
    }
    closingRef.current = true;
    animateBody(body.getBoundingClientRect().height, 0, () => {
      if (closingRef.current) {
        closingRef.current = false;
        setOpen(false);
      } else {
        releasePin();
      }
    });
    holdPinWhileAnimating();
  };

  const source = t("mindStyle.cardSource", { letters });
  const heading = view?.heading || t("mindStyle.cardHeading");

  return (
    <section
      ref={cardRef}
      id="mind-style-combined"
      data-testid="mind-style-combined"
      className="scroll-mt-[var(--chart-scroll-mt)] overflow-hidden rounded-2xl border border-[color:var(--fact-border)] border-l-4 border-l-energy bg-energy-soft px-4 py-4"
    >
      {savedNote ? (
        <p className="mb-3 text-sm leading-relaxed text-fg-secondary" data-testid="mind-style-saved">
          {t("mindStyle.saved")}
        </p>
      ) : null}

      <p
        className="text-[11px] font-semibold uppercase tracking-[0.08em] text-energy-ink"
        data-testid="mind-style-combined-source"
      >
        {source}
      </p>
      <h2
        className="mt-1 text-[16px] font-semibold leading-snug text-fg"
        data-testid="mind-style-combined-heading"
      >
        {heading}
      </h2>

      {card?.meetLine ? (
        <p
          className="mt-4 border-l-[3px] border-growth pl-3 text-[15px] leading-relaxed text-fg"
          data-testid="mind-style-meet"
        >
          <PointLead line={card.meetLine} />
        </p>
      ) : null}
      {card?.differLine ? (
        <p
          className="mt-3 border-l-[3px] border-energy pl-3 text-[15px] leading-relaxed text-fg"
          data-testid="mind-style-differ"
        >
          <PointLead line={card.differLine} />
        </p>
      ) : null}

      {open ? (
        <div
          ref={bodyRef}
          id="mind-style-letters"
          data-testid="mind-style-letters"
          className="mt-4 border-t border-[color:var(--fact-border)] pt-3"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-energy-ink">
            {t("mindStyle.eachLetter")}
          </p>
          <div className="mt-3 space-y-3">
            {(card?.letters || []).map((block) => (
              <div key={block.letter} className="flex gap-3" data-testid={`mind-style-letter-${block.letter}`}>
                <span
                  className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-energy text-sm font-semibold text-energy-ink"
                  aria-hidden
                >
                  {block.letter}
                </span>
                <div>
                  <p className="text-sm font-semibold text-fg">{block.name}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-fg-secondary">{block.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
            <button
              type="button"
              className="min-h-11 text-sm text-energy-ink underline-offset-2 hover:underline"
              onClick={onChangeLetters}
              data-testid="mind-style-change"
            >
              {t("mindStyle.change")}
            </button>
            <button
              type="button"
              className="min-h-11 text-sm text-energy-ink underline-offset-2 hover:underline"
              data-testid="mind-style-turn-off"
              onClick={onTurnOff}
            >
              {t("mindStyle.turnOff")}
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-fg-secondary" data-testid="mind-style-card-note">
            {t("mindStyle.cardNote")}
          </p>
          {actionError ? <p className="mt-2 text-xs text-danger">{actionError}</p> : null}
        </div>
      ) : null}

      <button
        ref={toggleRef}
        type="button"
        className="mt-4 flex min-h-11 w-full items-center justify-between border-t border-[color:var(--fact-border)] pt-2 text-left text-sm font-medium text-energy-ink"
        aria-expanded={open}
        aria-controls={open ? "mind-style-letters" : undefined}
        data-testid="mind-style-letters-toggle"
        onClick={onToggleClick}
      >
        <span>{open ? t("mindStyle.hideLetters") : t("mindStyle.seeEachLetter")}</span>
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-energy-soft text-energy-ink"
          aria-hidden
        >
          <Chevron open={open} />
        </span>
      </button>
    </section>
  );
}

function PointLead({ line }: { line: string }) {
  const split = line.indexOf(". ");
  if (split === -1) return <>{line}</>;
  return (
    <>
      <span className="font-semibold text-fg">{line.slice(0, split + 1)}</span> {line.slice(split + 2)}
    </>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d={open ? "M4 10l4-4 4 4" : "M4 6l4 4 4-4"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
