"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Pencil } from "lucide-react";
import type { MindStyleCombinedView } from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { buildMindStyleCard } from "@/lib/mindStyleCard";

const EXPAND_MS = 220;
const EXPAND_EASING = "cubic-bezier(0.2, 0, 0, 1)";
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const POLE_KEY: Record<string, MessageKey> = {
  E: "mindStyle.pole.E",
  I: "mindStyle.pole.I",
  S: "mindStyle.pole.S",
  N: "mindStyle.pole.N",
  T: "mindStyle.pole.T",
  F: "mindStyle.pole.F",
  J: "mindStyle.pole.J",
  P: "mindStyle.pole.P",
};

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

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function parseInsightLine(
  line: string,
  fallbackPill: string,
): { pill: string; title: string | null; body: string } {
  const colonIdx = line.indexOf(": ");
  if (colonIdx > 0 && colonIdx <= 32) {
    const pill = line.slice(0, colonIdx).trim();
    const rest = line.slice(colonIdx + 2).trim();
    const dotIdx = rest.indexOf(". ");
    if (dotIdx > 0 && dotIdx <= 48) {
      return {
        pill,
        title: capitalizeFirst(rest.slice(0, dotIdx).trim()),
        body: rest.slice(dotIdx + 2).trim(),
      };
    }
    return { pill, title: null, body: rest };
  }
  return { pill: fallbackPill, title: null, body: line };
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
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [seenLetters, setSeenLetters] = useState(letters);
  if (seenLetters !== letters) {
    setSeenLetters(letters);
    setSelectedLetter(null);
  }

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

  const onHeroLetterClick = (ch: string) => {
    const isSame = open && selectedLetter === ch;
    setSelectedLetter(isSame ? null : ch);
    if (!open) {
      if (prefersReducedMotion()) {
        setOpen(true);
      } else {
        pendingExpandFromRef.current = 0;
        setOpen(true);
      }
    }
  };

  const normalizedLetters = letters.trim().toUpperCase();
  const codeChars = normalizedLetters.slice(0, 4).split("");
  const heading = view?.heading || t("mindStyle.cardHeading");
  const meetParsed = card?.meetLine ? parseInsightLine(card.meetLine, t("mindStyle.meet")) : null;
  const differParsed = card?.differLine ? parseInsightLine(card.differLine, t("mindStyle.differ")) : null;

  return (
    <section
      ref={cardRef}
      id="mind-style-combined"
      data-testid="mind-style-combined"
      className="ms-card scroll-mt-[var(--chart-scroll-mt)]"
    >
      <div className="ms-hero">
        <div className="flex items-center justify-between gap-2">
          <span className="ms-hero-pill">{t("chart.p1.mindStyleBadge")}</span>
          <button
            type="button"
            className="ms-hero-change-btn"
            onClick={onChangeLetters}
            data-testid="mind-style-change"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t("mindStyle.change")}</span>
          </button>
        </div>

        <div className="mt-3.5">
          <p className="ms-hero-kicker" data-testid="mind-style-combined-source">
            {t("mindStyle.row")} · {t("mindStyle.chosen")}
          </p>
          <p className="ms-type-code mt-1" data-testid="mind-style-type-code">
            {normalizedLetters}
          </p>
        </div>

        <div
          className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="group"
          aria-label={t("mindStyle.eachLetter")}
        >
          {codeChars.map((ch, idx) => {
            const matched = card?.letters.find((b) => b.letter === ch);
            const label = matched?.name || (POLE_KEY[ch] ? t(POLE_KEY[ch]) : ch);
            const active = open && selectedLetter === ch;
            return (
              <button
                key={`${ch}-${idx}`}
                type="button"
                data-testid={`mind-style-hero-letter-${ch}`}
                aria-pressed={active}
                onClick={() => onHeroLetterClick(ch)}
                className={`ms-hero-tile${active ? " is-active" : ""}`}
              >
                <span className="ms-hero-tile-letter" aria-hidden="true">
                  {ch}
                </span>
                <span className="min-w-0 text-xs font-medium leading-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="ms-body">
        {savedNote ? (
          <p
            className="mb-3 rounded-xl border border-[color:var(--ms-border)] bg-canvas px-3 py-2 text-sm leading-relaxed text-fg"
            data-testid="mind-style-saved"
          >
            {t("mindStyle.saved")}
          </p>
        ) : null}

        <h2
          className="text-[17px] font-semibold leading-snug text-fg"
          data-testid="mind-style-combined-heading"
        >
          {heading}
        </h2>

        {meetParsed || differParsed ? (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {meetParsed ? (
              <div className="ms-insight-box is-meet" data-testid="mind-style-meet">
                <span className="ms-insight-pill is-meet">
                  <span className="ms-insight-dot" aria-hidden="true" />
                  <span>{meetParsed.pill}</span>
                </span>
                {meetParsed.title ? (
                  <p className="mt-2 text-[15px] font-semibold leading-snug text-fg">
                    {meetParsed.title}
                  </p>
                ) : null}
                <p className="mt-1 text-sm leading-relaxed text-fg">{meetParsed.body}</p>
              </div>
            ) : null}
            {differParsed ? (
              <div className="ms-insight-box is-differ" data-testid="mind-style-differ">
                <span className="ms-insight-pill is-differ">
                  <span className="ms-insight-dot" aria-hidden="true" />
                  <span>{differParsed.pill}</span>
                </span>
                {differParsed.title ? (
                  <p className="mt-2 text-[15px] font-semibold leading-snug text-fg">
                    {differParsed.title}
                  </p>
                ) : null}
                <p className="mt-1 text-sm leading-relaxed text-fg">{differParsed.body}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {open ? (
          <div
            ref={bodyRef}
            id="mind-style-letters"
            data-testid="mind-style-letters"
            className="mt-4 border-t border-[color:var(--ms-border)] pt-3.5"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--ms-ink)]">
              {t("mindStyle.eachLetter")}
            </p>
            <div className="mt-3 space-y-2.5">
              {(card?.letters || []).map((block) => {
                const isSelected = selectedLetter === block.letter;
                return (
                  <div
                    key={block.letter}
                    className={`ms-letter-card flex gap-3${isSelected ? " is-selected" : ""}`}
                    data-testid={`mind-style-letter-${block.letter}`}
                  >
                    <span className="ms-letter-badge mt-0.5" aria-hidden="true">
                      {block.letter}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-fg">{block.name}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-fg-secondary">{block.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <button
          ref={toggleRef}
          type="button"
          className="ms-toggle-btn mt-4"
          aria-expanded={open}
          aria-controls={open ? "mind-style-letters" : undefined}
          data-testid="mind-style-letters-toggle"
          onClick={onToggleClick}
        >
          <span>{open ? t("mindStyle.hideLetters") : t("mindStyle.seeEachLetter")}</span>
          <span className="ms-toggle-icon" aria-hidden="true">
            <Chevron open={open} />
          </span>
        </button>
      </div>

      <div className="ms-footer">
        <p className="text-xs leading-relaxed text-fg-secondary" data-testid="mind-style-card-note">
          {t("mindStyle.cardNote")}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="min-h-11 text-xs font-semibold text-[color:var(--ms-ink)] underline-offset-2 hover:underline"
            data-testid="mind-style-turn-off"
            onClick={onTurnOff}
          >
            {t("mindStyle.turnOff")}
          </button>
        </div>
        {actionError ? <p className="mt-1.5 text-xs text-danger">{actionError}</p> : null}
      </div>
    </section>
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
