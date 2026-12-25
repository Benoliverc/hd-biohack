"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  type MindStyleCombinedView,
  type MindStyleSpectrum,
  type MindStyleState,
} from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { ChartDisclosure } from "@/components/ChartDisclosure";

type Axis = "ei" | "sn" | "tf" | "jp";
type Step = "choice" | "letters" | "spectrum" | "review";

const AXES: Axis[] = ["ei", "sn", "tf", "jp"];
const AXIS_LABEL: Record<Axis, MessageKey> = {
  ei: "mindStyle.axis.ei",
  sn: "mindStyle.axis.sn",
  tf: "mindStyle.axis.tf",
  jp: "mindStyle.axis.jp",
};
const POLES: Record<Axis, [MessageKey, MessageKey, string, string]> = {
  ei: ["mindStyle.pole.E", "mindStyle.pole.I", "E", "I"],
  sn: ["mindStyle.pole.S", "mindStyle.pole.N", "S", "N"],
  tf: ["mindStyle.pole.T", "mindStyle.pole.F", "T", "F"],
  jp: ["mindStyle.pole.J", "mindStyle.pole.P", "J", "P"],
};

function emptyAxes(): Record<Axis, string | null> {
  return { ei: null, sn: null, tf: null, jp: null };
}

function lettersFromAxes(axes: Record<Axis, string | null>): string {
  return AXES.map((axis) => axes[axis] || "·").join("");
}

function axesComplete(axes: Record<Axis, string | null>): boolean {
  return AXES.every((axis) => Boolean(axes[axis]));
}

export function MindStyleSection({ enabled, chartId }: { enabled: boolean; chartId?: number | null }) {
  const { t, locale } = useI18n();
  const [state, setState] = useState<MindStyleState | null>(null);
  const [view, setView] = useState<MindStyleCombinedView | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = async () => {
    setActionError(null);
    const [next, combined] = await Promise.all([
      api.getMindStyle(),
      api.getMindStyleCombinedView(locale, chartId).catch(() => null),
    ]);
    setState(next);
    setView(next.status === "active" && next.letters ? combined : null);
  };

  useEffect(() => {
    if (!enabled) return;
    let cancel = false;
    void (async () => {
      try {
        const [next, combined] = await Promise.all([
          api.getMindStyle(),
          api.getMindStyleCombinedView(locale, chartId).catch(() => null),
        ]);
        if (cancel) return;
        setState(next);
        setView(next.status === "active" && next.letters ? combined : null);
      } catch {
        if (!cancel) setState({ status: "off" });
      }
    })();
    return () => {
      cancel = true;
    };
  }, [enabled, locale, chartId]);

  useEffect(() => {
    setSavedNote(false);
  }, [chartId]);

  useEffect(() => {
    if (!savedNote || !view) return;
    const node = document.getElementById("mind-style-combined");
    if (!node) return;
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [savedNote, view]);

  if (!enabled || !state || state.status === "hidden") return null;

  const openSheet = () => setSheetOpen(true);

  return (
    <div id="mind-style" className="scroll-mt-[var(--chart-scroll-mt)]">
      {state.status === "active" && state.letters ? (
        <ChartDisclosure
          testId="mind-style-row"
          label={t("mindStyle.row")}
          summaryAria={t("mindStyle.collapsedAria", { letters: state.letters })}
          value={
            <span
              className="font-medium text-energy-ink underline decoration-dotted decoration-1 underline-offset-4"
              aria-label={t("mindStyle.collapsedAria", { letters: state.letters })}
            >
              {state.letters}
            </span>
          }
        >
          <p className="text-xs text-fg-muted" data-testid="mind-style-chosen">
            {t("mindStyle.chosen")}
          </p>
          <ul className="mt-2 space-y-1">
            {(view?.letter_lines || []).map((line) => (
              <li key={line.letter} className="text-sm text-fg-secondary">
                <span className="font-medium text-energy-ink">{line.letter}:</span> {line.text}
              </li>
            ))}
          </ul>
          {view ? (
            <div className="mt-3 border-t border-border pt-3" data-testid="mind-style-preview">
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">
                {view.preview_label}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-fg-secondary">{view.preview}</p>
              <a
                href="#mind-style-combined"
                className="mt-2 inline-flex min-h-11 items-center text-sm text-growth underline-offset-2 hover:underline"
                data-testid="mind-style-see-full"
              >
                {t("mindStyle.seeFull")} ↓
              </a>
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            <button type="button" className="min-h-11 text-sm text-growth" onClick={openSheet} data-testid="mind-style-change">
              {t("mindStyle.change")}
            </button>
            <button
              type="button"
              className="min-h-11 text-sm text-fg-secondary"
              data-testid="mind-style-turn-off"
              onClick={() => {
                setActionError(null);
                void api
                  .patchMindStyle("paused")
                  .then(() => reload())
                  .catch(() => setActionError(t("settings.saveFailed")));
              }}
            >
              {t("mindStyle.turnOff")}
            </button>
          </div>
          {actionError ? <p className="mt-2 text-xs text-danger">{actionError}</p> : null}
        </ChartDisclosure>
      ) : (
        <div
          className="rounded-xl border border-dashed border-border bg-elevated/60 px-3 py-3"
          data-testid="mind-style-invite"
        >
          <p className="text-sm text-fg">
            <span className="font-semibold">{t("mindStyle.row")}:</span>{" "}
            <span className="text-fg-muted">
              {state.status === "paused" ? t("mindStyle.off") : t("mindStyle.optional")}
            </span>
          </p>
          {state.status !== "paused" ? (
            <p className="mt-1 text-sm leading-relaxed text-fg-secondary">{t("mindStyle.emptyBody")}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {state.status === "paused" ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-full border border-growth/40 bg-canvas px-4 text-sm font-medium text-growth"
                data-testid="mind-style-turn-on"
                onClick={() => {
                  setActionError(null);
                  void api
                    .patchMindStyle("active")
                    .then(() => reload())
                    .catch(() => setActionError(t("settings.saveFailed")));
                }}
              >
                {t("mindStyle.turnOn")}
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-full border border-growth/40 bg-canvas px-4 text-sm font-medium text-growth"
                data-testid="mind-style-add"
                onClick={openSheet}
              >
                {t("mindStyle.add")}
              </button>
            )}
            {state.status !== "paused" ? (
              <button
                type="button"
                className="min-h-11 text-sm text-fg-muted"
                data-testid="mind-style-hide"
                onClick={() => {
                  setActionError(null);
                  void api
                    .patchMindStyle("hidden")
                    .then(() => reload())
                    .catch(() => setActionError(t("settings.saveFailed")));
                }}
              >
                {t("mindStyle.hide")}
              </button>
            ) : null}
          </div>
          {actionError ? <p className="mt-2 text-xs text-danger">{actionError}</p> : null}
        </div>
      )}

      {view && state.status === "active" ? <CombinedView view={view} savedNote={savedNote} /> : null}

      {sheetOpen ? (
        <MindStyleSheet
          locale={locale}
          initial={state}
          onClose={() => setSheetOpen(false)}
          onSaved={async () => {
            setSheetOpen(false);
            setSavedNote(true);
            await reload();
          }}
        />
      ) : null}
    </div>
  );
}

function CombinedView({ view, savedNote }: { view: MindStyleCombinedView; savedNote: boolean }) {
  const { t } = useI18n();
  return (
    <section
      id="mind-style-combined"
      data-testid="mind-style-combined"
      className="scroll-mt-[var(--chart-scroll-mt)] rounded-xl border border-border bg-elevated px-4 py-4"
    >
      {savedNote ? (
        <p className="mb-3 text-sm leading-relaxed text-fg-secondary" data-testid="mind-style-saved">
          {t("mindStyle.saved")}{" "}
          <a href="#mind-style-combined" className="text-growth underline-offset-2 hover:underline">
            {t("mindStyle.seeCombined")}
          </a>
        </p>
      ) : null}
      <p
        className="text-xs font-semibold uppercase tracking-wide text-energy-ink"
        data-testid="mind-style-combined-source"
      >
        {view.source}
      </p>
      <h2 className="type-display mt-1 text-[22px] leading-tight text-fg" data-testid="mind-style-combined-heading">
        {view.heading}
      </h2>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">{view.chart_brief_label}</p>
        <dl className="mt-2 space-y-1">
          {view.chart_brief.map((row) => (
            <div key={row.label} className="text-sm leading-relaxed text-fg-secondary">
              <dt className="inline font-medium text-fg">{row.label}: </dt>
              <dd className="inline">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">{view.mind_style_brief_label}</p>
        <p className="mt-2 text-sm leading-relaxed text-fg-secondary">
          <span className="font-medium text-energy-ink">{view.letters}</span>
          {view.mind_style_brief.slice(view.letters.length)}
        </p>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">{view.portrait_label}</p>
        <div className="mt-2 space-y-3">
          {view.portrait.map((paragraph) => (
            <p key={paragraph} className="text-[15px] leading-relaxed text-fg">
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">{view.letters_label}</p>
        <div className="mt-2 space-y-4">
          {view.letters_blocks.map((block) => (
            <div key={block.letter}>
              <p className="text-sm font-medium text-energy-ink">
                {block.letter} {block.name}
              </p>
              {block.chart_line ? (
                <p className="mt-0.5 text-xs text-fg-muted">{block.chart_line}</p>
              ) : null}
              <p className="mt-1 text-sm leading-relaxed text-fg-secondary">{block.text}</p>
            </div>
          ))}
        </div>
      </div>

      <ThemeList label={view.reinforce_label} themes={view.reinforce} />
      <ThemeList label={view.pull_label} themes={view.pull_apart} />

      <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-fg-muted">{view.note}</p>
    </section>
  );
}

function ThemeList({
  label,
  themes,
}: {
  label: string;
  themes: Array<{ id: string; lead: string; text: string }>;
}) {
  return (
    <div className="mt-4 border-t border-border pt-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">{label}</p>
      <div className="mt-2 space-y-2">
        {themes.map((theme) => (
          <p key={theme.id + theme.text} className="text-sm leading-relaxed text-fg-secondary">
            {theme.lead ? <span className="font-semibold text-fg">{theme.lead}. </span> : null}
            {theme.text}
          </p>
        ))}
      </div>
    </div>
  );
}

export function MindStyleSheet({
  locale,
  initial,
  onClose,
  onSaved,
  startAt,
}: {
  locale: string;
  initial: MindStyleState;
  onClose: () => void;
  onSaved: () => Promise<void>;
  startAt?: "choice" | "letters" | "spectrum";
}) {
  const { t } = useI18n();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sheetTitle = initial.letters ? t("mindStyle.changeTitle") : t("mindStyle.sheetTitle");
  const [step, setStep] = useState<Step>(
    startAt ?? (initial.letters ? "letters" : "choice")
  );
  const [axes, setAxes] = useState<Record<Axis, string | null>>(() => ({
    ei: initial.axes?.ei || null,
    sn: initial.axes?.sn || null,
    tf: initial.axes?.tf || null,
    jp: initial.axes?.jp || null,
  }));
  const [spectrum, setSpectrum] = useState<Record<Axis, number | null>>({
    ei: null,
    sn: null,
    tf: null,
    jp: null,
  });
  const [cardIndex, setCardIndex] = useState(0);
  const [cards, setCards] = useState<MindStyleSpectrum | null>(null);
  const [leans, setLeans] = useState<Record<Axis, boolean>>({ ei: false, sn: false, tf: false, jp: false });
  const [unset, setUnset] = useState<Record<Axis, boolean>>({ ei: false, sn: false, tf: false, jp: false });
  const [saving, setSaving] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [cardsLocale, setCardsLocale] = useState<string | null>(null);
  const sourceRef = useRef<"self_entered" | "spectrum">(initial.source === "spectrum" ? "spectrum" : "self_entered");

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (step !== "spectrum") return;
    if (cards && cardsLocale === locale) return;
    let cancel = false;
    setSheetError(null);
    void api
      .getMindStyleSpectrum(locale)
      .then((next) => {
        if (cancel) return;
        setCards(next);
        setCardsLocale(locale);
      })
      .catch(() => {
        if (!cancel) setSheetError(t("settings.saveFailed"));
      });
    return () => {
      cancel = true;
    };
  }, [step, cards, cardsLocale, locale, t]);

  const preview = useMemo(() => lettersFromAxes(axes), [axes]);
  const canSave = axesComplete(axes);

  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setSheetError(null);
    try {
      await api.putMindStyle({
        axes: { ei: axes.ei!, sn: axes.sn!, tf: axes.tf!, jp: axes.jp! },
        source: sourceRef.current,
        spectrum: sourceRef.current === "spectrum" ? spectrum : undefined,
      });
      await onSaved();
    } catch {
      setSheetError(t("settings.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const applySpectrumToReview = () => {
    const nextAxes = emptyAxes();
    const nextLeans = { ei: false, sn: false, tf: false, jp: false };
    const nextUnset = { ei: false, sn: false, tf: false, jp: false };
    for (const axis of AXES) {
      const value = spectrum[axis];
      const [left, right] = [POLES[axis][2], POLES[axis][3]];
      if (value == null || value === 3) {
        nextUnset[axis] = true;
      } else if (value <= 2) {
        nextAxes[axis] = left;
        nextLeans[axis] = value === 2;
      } else {
        nextAxes[axis] = right;
        nextLeans[axis] = value === 4;
      }
    }
    setAxes(nextAxes);
    setLeans(nextLeans);
    setUnset(nextUnset);
    sourceRef.current = "spectrum";
    setStep("review");
  };

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={sheetTitle}
      data-testid="mind-style-sheet"
    >
      <button type="button" className="absolute inset-0 bg-black/50" aria-label={t("mindStyle.close")} onClick={onClose} />
      <div className="fixed inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-[20px] border-t border-border bg-canvas px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-2.5">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
        {sheetError ? (
          <p className="mb-3 rounded-lg border border-danger/40 bg-elevated px-3 py-2 text-xs text-danger" role="alert">
            {sheetError}
          </p>
        ) : null}
        {step === "choice" ? (
          <div data-testid="mind-style-choice">
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-secondary">{t("mindStyle.sheetEyebrow")}</p>
            <h2 ref={titleRef} tabIndex={-1} className="type-display mt-1 text-[22px] text-fg outline-none">
              {sheetTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-secondary">{t("mindStyle.sheetLead")}</p>
            <button
              type="button"
              className="mt-4 flex w-full items-center justify-between rounded-xl border border-border bg-elevated px-4 py-3 text-left"
              data-testid="mind-style-path-a"
              onClick={() => {
                sourceRef.current = "self_entered";
                setStep("letters");
              }}
            >
              <span>
                <span className="block text-sm font-medium text-fg">{t("mindStyle.pathA")}</span>
                <span className="mt-0.5 block text-sm text-fg-secondary">{t("mindStyle.pathABody")}</span>
              </span>
              <span aria-hidden>›</span>
            </button>
            <button
              type="button"
              className="mt-2 flex w-full items-center justify-between rounded-xl border border-border bg-elevated px-4 py-3 text-left"
              data-testid="mind-style-path-b"
              onClick={() => {
                setCardIndex(0);
                setStep("spectrum");
              }}
            >
              <span>
                <span className="block text-sm font-medium text-fg">{t("mindStyle.pathB")}</span>
                <span className="mt-0.5 block text-sm text-fg-secondary">{t("mindStyle.pathBBody")}</span>
              </span>
              <span aria-hidden>›</span>
            </button>
            <button type="button" className="mt-4 min-h-11 w-full text-sm text-fg-secondary underline" onClick={onClose}>
              {t("mindStyle.notNow")}
            </button>
          </div>
        ) : null}

        {step === "letters" || step === "review" ? (
          <div data-testid={step === "review" ? "mind-style-review" : "mind-style-path-a-screen"}>
            <h2 ref={titleRef} tabIndex={-1} className="type-display text-[22px] text-fg outline-none">
              {step === "review" ? t("mindStyle.reviewTitle") : sheetTitle}
            </h2>
            {step === "review" ? (
              <p className="mt-2 text-sm leading-relaxed text-fg-secondary">{t("mindStyle.reviewLead")}</p>
            ) : null}
            <p className="mt-3 text-sm font-medium text-energy-ink" data-testid="mind-style-letter-preview">
              {preview}
            </p>
            <div className="mt-3 space-y-3">
              {AXES.map((axis) => (
                <AxisToggle
                  key={axis}
                  axis={axis}
                  value={axes[axis]}
                  marker={step === "review" && unset[axis] && !axes[axis] ? t("mindStyle.youChoose") : null}
                  lean={step === "review" && leans[axis] ? t("mindStyle.slightLean") : null}
                  onChange={(letter) => {
                    setAxes((prev) => ({ ...prev, [axis]: letter }));
                    setUnset((prev) => ({ ...prev, [axis]: false }));
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={!canSave || saving}
              data-testid="mind-style-save"
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-growth px-4 text-sm font-semibold text-white disabled:opacity-50"
              onClick={() => void save()}
            >
              {t("mindStyle.save")}
            </button>
            {!canSave ? <p className="mt-2 text-center text-xs text-fg-muted">{t("mindStyle.saveHelper")}</p> : null}
            {step === "letters" ? (
              <button
                type="button"
                className="mt-3 min-h-11 w-full text-sm text-growth"
                onClick={() => {
                  setCardIndex(0);
                  setStep("spectrum");
                }}
              >
                {t("mindStyle.switchToB")}
              </button>
            ) : null}
          </div>
        ) : null}

        {step === "spectrum" ? (
          <SpectrumCard
            cards={cards}
            index={cardIndex}
            value={spectrum[AXES[cardIndex]]}
            onPick={(value) => setSpectrum((prev) => ({ ...prev, [AXES[cardIndex]]: value }))}
            onBack={() => {
              if (cardIndex === 0) setStep(initial.letters ? "letters" : "choice");
              else setCardIndex((n) => n - 1);
            }}
            onNext={() => {
              if (cardIndex < 3) setCardIndex((n) => n + 1);
              else applySpectrumToReview();
            }}
            onSkip={() => {
              setSpectrum((prev) => ({ ...prev, [AXES[cardIndex]]: 3 }));
              if (cardIndex < 3) setCardIndex((n) => n + 1);
              else applySpectrumToReview();
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function AxisToggle({
  axis,
  value,
  marker,
  lean,
  onChange,
}: {
  axis: Axis;
  value: string | null;
  marker: string | null;
  lean: string | null;
  onChange: (letter: string) => void;
}) {
  const { t } = useI18n();
  const [leftKey, rightKey, left, right] = POLES[axis];
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-fg">{t(AXIS_LABEL[axis])}</p>
        {marker ? <span className="text-xs text-energy-ink">{marker}</span> : null}
        {lean ? <span className="text-xs text-fg-muted">{lean}</span> : null}
      </div>
      <div role="radiogroup" aria-label={t(AXIS_LABEL[axis])} className="grid grid-cols-2 gap-2">
        {[
          [left, leftKey],
          [right, rightKey],
        ].map(([letter, key]) => {
          const selected = value === letter;
          return (
            <button
              key={letter}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`min-h-11 rounded-xl border px-2 text-sm ${
                selected ? "border-growth bg-growth-soft text-fg" : "border-border bg-elevated text-fg-secondary"
              }`}
              onClick={() => onChange(letter)}
            >
              <span className="font-medium text-energy-ink">{letter}</span> {t(key as MessageKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SpectrumCard({
  cards,
  index,
  value,
  onPick,
  onBack,
  onNext,
  onSkip,
}: {
  cards: MindStyleSpectrum | null;
  index: number;
  value: number | null;
  onPick: (value: number) => void;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const { t } = useI18n();
  const card = cards?.cards[index];
  if (!card) return <p className="text-sm text-fg-secondary">{t("mindStyle.progress", { n: index + 1 })}</p>;
  const sizes = [10, 8, 6, 8, 10];
  return (
    <div data-testid="mind-style-spectrum">
      <p className="text-xs text-fg-muted">{t("mindStyle.progress", { n: index + 1 })}</p>
      <h2 className="type-display mt-2 text-[22px] leading-snug text-fg">{card.scenario}</h2>
      <div role="radiogroup" aria-label={card.scenario} className="mt-5 flex items-center justify-between">
        {[1, 2, 3, 4, 5].map((point, i) => {
          const selected = value === point;
          return (
            <button
              key={point}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={card.scale_labels[i]}
              className={`flex h-11 w-11 items-center justify-center rounded-full border ${
                selected ? "border-growth bg-growth-soft" : "border-border"
              }`}
              onClick={() => onPick(point)}
            >
              <span
                className={`rounded-full ${selected ? "bg-growth" : "bg-fg-muted"}`}
                style={{ width: sizes[i], height: sizes[i] }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-xs text-fg-muted" aria-hidden>
        <span>{card.left}</span>
        <span>{card.right}</span>
      </div>
      <p className="mt-3 text-sm text-fg-secondary">{t("mindStyle.scaleHint")}</p>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className="min-h-11 text-sm text-fg-secondary" onClick={onBack}>
          {t("mindStyle.back")}
        </button>
        <button
          type="button"
          disabled={value == null}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-growth px-4 text-sm font-semibold text-white disabled:opacity-50"
          onClick={onNext}
        >
          {index === 3 ? t("mindStyle.seeLetters") : t("mindStyle.next")}
        </button>
      </div>
      <button type="button" className="mt-3 min-h-11 w-full text-sm text-fg-muted underline" onClick={onSkip}>
        {t("mindStyle.skip")}
      </button>
    </div>
  );
}
