"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import type { DayCompletions } from "@/lib/protocolCompletions";
import {
  centerProfileHref,
  getCenterMeta,
  inferMomentFlipDetails,
  type BlueprintCenterKey,
  type DialGuidance,
  type EnergyDialLevel,
  type ProtocolSlot,
} from "@/lib/protocolsBlueprint";
import { ProtocolsMiniBlueprintSvg } from "./ProtocolsBlueprintSvg";
import type { CheckItem } from "./types";

function CheckCircleButton({
  done,
  ariaLabel,
  onClick,
  testId,
}: {
  done: boolean;
  ariaLabel: string;
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      className={`proto-check-tap${done ? " is-done" : ""}`}
      aria-pressed={done}
      aria-label={ariaLabel}
      data-testid={testId}
      onClick={onClick}
    >
      <span className="proto-check-ring">
        <svg className="proto-check-svg" viewBox="0 0 20 20" aria-hidden="true">
          <polyline points="4 10.5 8 14.5 16 6" />
        </svg>
      </span>
    </button>
  );
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProtocolsRhythmTab({
  checkItems,
  todayKitPick,
  highlightTodayKitPick = false,
  baselineCheckItems,
  completions,
  doneMap,
  onToggle,
  onNote,
  dialLevel,
  onDialChange,
  dialGuidance,
  definedCenters,
  authority,
  doList,
  dontList,
  onJumpToCenter,
  weekCardSlot,
  todayMoveLogged = false,
}: {
  checkItems: CheckItem[];
  todayKitPick?: CheckItem | null;
  highlightTodayKitPick?: boolean;
  baselineCheckItems: CheckItem[];
  completions: DayCompletions;
  doneMap: Record<string, boolean>;
  onToggle: (it: CheckItem) => void;
  onNote: (id: string, note: string) => void;
  dialLevel: EnergyDialLevel;
  onDialChange: (next: EnergyDialLevel) => void;
  dialGuidance: DialGuidance;
  definedCenters: BlueprintCenterKey[];
  authority?: string | null;
  doList: string[];
  dontList: string[];
  onJumpToCenter: (center: BlueprintCenterKey) => void;
  weekCardSlot?: ReactNode;
  todayMoveLogged?: boolean;
}) {
  const { t, locale } = useI18n();
  const [flippedSlots, setFlippedSlots] = useState<Record<string, boolean>>({});
  const [flipPhases, setFlipPhases] = useState<Record<string, "out" | "in">>({});
  const [dialAnimating, setDialAnimating] = useState(false);
  const [guardrailsOpen, setGuardrailsOpen] = useState(false);
  const [basicsOpen, setBasicsOpen] = useState(false);
  const flipTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const dialTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pickRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timers = flipTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => clearTimeout(id));
      if (dialTimerRef.current) clearTimeout(dialTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!highlightTodayKitPick || !todayKitPick) return;
    pickRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightTodayKitPick, todayKitPick]);

  function slotLabel(slot: ProtocolSlot): string {
    if (slot === "morning") return t("protocols.slotMorning");
    if (slot === "midday") return t("protocols.slotMidday");
    return t("protocols.slotEvening");
  }

  function handleDialSelect(next: EnergyDialLevel) {
    if (next === dialLevel) return;
    void triggerHaptic("light");
    setDialAnimating(true);
    onDialChange(next);
    if (dialTimerRef.current) clearTimeout(dialTimerRef.current);
    dialTimerRef.current = setTimeout(() => {
      dialTimerRef.current = null;
      setDialAnimating(false);
    }, 260);
  }

  function toggleFlip(slot: ProtocolSlot, targetFlipped: boolean) {
    void triggerHaptic("light");
    if (prefersReducedMotion()) {
      setFlippedSlots((prev) => ({ ...prev, [slot]: targetFlipped }));
      return;
    }
    if (flipTimersRef.current[slot]) {
      clearTimeout(flipTimersRef.current[slot]);
    }
    setFlipPhases((prev) => ({ ...prev, [slot]: "out" }));
    flipTimersRef.current[slot] = setTimeout(() => {
      setFlippedSlots((prev) => ({ ...prev, [slot]: targetFlipped }));
      setFlipPhases((prev) => ({ ...prev, [slot]: "in" }));
      flipTimersRef.current[slot] = setTimeout(() => {
        delete flipTimersRef.current[slot];
        setFlipPhases((prev) => {
          if (!(slot in prev)) return prev;
          const next = { ...prev };
          delete next[slot];
          return next;
        });
      }, 240);
    }, 145);
  }

  const bySlot = new Map<ProtocolSlot, CheckItem>();
  for (const item of checkItems) {
    if (item.slot) bySlot.set(item.slot, item);
  }
  const orderedItems = dialGuidance.slotOrder
    .map((slot) => bySlot.get(slot))
    .filter((item): item is CheckItem => Boolean(item));
  const itemsToRender = orderedItems.length > 0 ? orderedItems : checkItems;

  const dialTone = dialLevel === 0 ? "tone-low" : dialLevel === 2 ? "tone-wired" : "tone-mid";
  const dialCenterMeta = getCenterMeta(dialGuidance.center, locale);
  const dialCenterOpen = !definedCenters.includes(dialGuidance.center);
  const tickableBasics = baselineCheckItems.filter((it) => !it.covered);

  return (
    <div className="proto-rhythm-grid">
      <div className="proto-rhythm-dial">
        {/* Energy Dial Check-In */}
        <section
          id="protocols-energy-dial"
          className={`proto-card proto-dial-card scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] ${dialTone}`}
          data-testid="protocols-energy-dial"
        >
        <div className="proto-card-body">
          <div className="proto-hero-top">
            <p className={`proto-kicker ${dialLevel === 2 ? "is-warm" : "is-growth"}`}>
              {t("protocols.v2.dialLabel")}
            </p>
            <button
              type="button"
              className="proto-center-chip"
              onClick={() => {
                void triggerHaptic("light");
                onJumpToCenter(dialGuidance.center);
              }}
            >
              <span className={`proto-dot${dialCenterOpen ? " is-open" : ""}`} aria-hidden />
              <span>{dialCenterMeta.name}</span>
            </button>
          </div>

          <div className="mt-3">
            <input
              type="range"
              min={0}
              max={2}
              step={1}
              value={dialLevel}
              onChange={(e) => handleDialSelect(Number(e.target.value) as EnergyDialLevel)}
              className="proto-dial-range"
              aria-label={t("protocols.v2.dialLabel")}
              data-testid="protocols-energy-dial-range"
            />
            <div
              className="proto-dial-stops"
              role="group"
              aria-label={t("protocols.v2.dialLabel")}
            >
              {(
                [
                  { level: 0 as const, label: t("protocols.v2.dialLow") },
                  { level: 1 as const, label: t("protocols.v2.dialMid") },
                  { level: 2 as const, label: t("protocols.v2.dialWired") },
                ]
              ).map((stop) => {
                const active = dialLevel === stop.level;
                return (
                  <button
                    key={stop.level}
                    type="button"
                    aria-pressed={active}
                    data-testid={`protocols-dial-stop-${stop.level}`}
                    className={`proto-dial-stop${stop.level === 2 ? " is-wired" : ""}${active ? " is-active" : ""}`}
                    onClick={() => handleDialSelect(stop.level)}
                  >
                    {stop.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className={`proto-card-footer${dialLevel === 2 ? " is-warm" : ""}`}>
          <div className="proto-footer-split">
            <span className="min-w-0 flex-1 text-fg">{dialGuidance.message}</span>
            <span className="proto-lifted-pill">
              {t("protocols.v2.liftedPrefix")}: {slotLabel(dialGuidance.spotlightSlot)}
            </span>
          </div>
        </div>
        </section>
      </div>

      <div className="proto-rhythm-moments">
        {/* Optional Today's Cupboard Pick */}
        {todayKitPick ? (
          <section
            ref={pickRef}
            className={`proto-card proto-kit-ribbon${doneMap[todayKitPick.id] ? " is-done" : ""}${
              highlightTodayKitPick ? " is-spotlight" : ""
            }`}
            data-testid="protocol-today-kit-pick"
          >
            <CheckCircleButton
              done={Boolean(doneMap[todayKitPick.id])}
              ariaLabel={todayKitPick.label}
              onClick={() => onToggle(todayKitPick)}
            />
            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-[14px] font-semibold leading-tight ${
                  doneMap[todayKitPick.id] ? "text-growth-ink line-through" : "text-fg"
                }`}
              >
                {todayKitPick.label}
              </p>
              <p className="mt-0.5 truncate text-xs text-fg-secondary">
                {doneMap[todayKitPick.id]
                  ? t("protocols.v2.kitPickDone")
                  : todayKitPick.why || t("protocols.v2.kitPickKicker")}
              </p>
            </div>
            <span className="proto-role-pill shrink-0">{t("protocols.v2.kitPickPill")}</span>
          </section>
        ) : null}

      {/* Reorderable Moment Flip Cards (habit front stays clean) */}
      <section
        id="todays-move"
        data-testid="todays-move"
        className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] space-y-3"
      >
        {todayMoveLogged ? (
          <p className="px-1 text-xs text-fg-secondary" data-testid="protocol-move-logged-on-today">
            {t("protocols.moveLoggedOnToday")}
          </p>
        ) : null}
        {itemsToRender.length > 0 ? (() => {
          const momentsTotal = itemsToRender.length;
          const momentsDone = itemsToRender.filter((it) => Boolean(doneMap[it.id])).length;
          return (
            <div className="proto-moments-head">
              <span className="proto-kicker is-quiet">{t("protocols.v2.momentsHeading")}</span>
              <span
                className={`proto-count-pill${
                  momentsDone === momentsTotal
                    ? " is-complete"
                    : momentsDone > 0
                      ? " is-active"
                      : ""
                }`}
                data-testid="protocols-moment-count"
                aria-label={t("protocols.v2.momentsCountAria", {
                  done: momentsDone,
                  total: momentsTotal,
                })}
              >
                {momentsDone === momentsTotal
                  ? `✓ ${momentsDone}/${momentsTotal}`
                  : `${momentsDone}/${momentsTotal}`}
              </span>
            </div>
          );
        })() : null}
        {itemsToRender.map((item, idx) => {
          const slot: ProtocolSlot = item.slot || "morning";
          const isDone = Boolean(doneMap[item.id]);
          const isFlipped = Boolean(flippedSlots[slot]);
          const isSpotlight = idx === 0;
          const bareTitle = item.label.replace(/^[^:]+:\s*/, "");
          const details = inferMomentFlipDetails({
            slot,
            title: bareTitle,
            why: item.why,
            definedCenters,
            authority,
            locale,
          });
          const cMeta = getCenterMeta(details.center, locale);
          const isOpenCenter = !details.isDefined;
          const noteVal = completions[item.id]?.note || "";
          const phase = flipPhases[slot];
          const flipClass =
            phase === "out"
              ? " is-flip-out"
              : phase === "in"
                ? " is-flip-in"
                : "";

          return (
            <div key={item.id} className="proto-flip-stage">
              <article
                data-testid={`protocol-moment-card-${slot}`}
                className={`proto-card${
                  isFlipped
                    ? ` is-flipped${isOpenCenter ? " is-open-center" : ""}`
                    : isDone
                      ? " is-done"
                      : isSpotlight
                        ? " is-spotlight"
                        : ""
                }${dialAnimating && isSpotlight && !isFlipped ? " is-entering" : ""}${flipClass}`}
              >
                {isFlipped ? (
                  <>
                    <div className="proto-card-body">
                      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <span className="proto-slot-lbl">{slotLabel(slot)}</span>
                            <span className={`proto-status-pill${isOpenCenter ? " is-open" : ""}`}>
                              {isOpenCenter
                                ? t("protocols.v2.centerBadgeOpen")
                                : t("protocols.v2.centerBadgeSteady")}
                            </span>
                          </div>
                          <h3 className="display-serif font-serif text-[20px] font-medium leading-tight text-fg">
                            {cMeta.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          className="proto-flip-btn is-flipped"
                          data-testid={`protocol-flip-back-${slot}`}
                          onClick={() => toggleFlip(slot, false)}
                        >
                          {t("protocols.v2.habitSide")} ↻
                        </button>
                      </div>

                      <div className="proto-flip-body-grid">
                        <div className="proto-mini-frame">
                          <ProtocolsMiniBlueprintSvg
                            definedCenters={definedCenters}
                            highlightKey={details.center}
                            width={64}
                          />
                          <span className="text-center text-xs text-fg-muted">{cMeta.short}</span>
                        </div>
                        <div className="min-w-0 space-y-2">
                          <p className="text-[15px] font-semibold leading-snug text-fg">
                            {details.headline}
                          </p>
                          <p className="text-[13.5px] leading-relaxed text-fg-secondary">
                            {details.explain}
                          </p>
                          <div className="proto-notice-box">
                            <strong className="font-semibold text-fg">
                              {t("protocols.v2.noticeLabel")}:{" "}
                            </strong>
                            {details.notice}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className={`proto-card-footer${isOpenCenter ? " is-warm" : ""}`}>
                      <div className="proto-footer-split">
                        <Link
                          href={centerProfileHref(details.center)}
                          className="proto-chart-cta"
                          data-testid={`protocol-moment-chart-link-${slot}`}
                        >
                          {t("protocols.v2.openInChart")} ↗
                        </Link>
                        <button
                          type="button"
                          className="proto-link-btn"
                          onClick={() => {
                            void triggerHaptic("light");
                            onJumpToCenter(details.center);
                          }}
                        >
                          {t("protocols.v2.exploreDesign")} →
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="proto-card-body">
                      <div className="proto-moment-row">
                        <CheckCircleButton
                          done={isDone}
                          ariaLabel={item.label}
                          testId={`protocol-check-${slot}`}
                          onClick={() => onToggle(item)}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="proto-moment-head-bar">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="proto-slot-lbl">{slotLabel(slot)}</span>
                              {isSpotlight && !isDone ? (
                                <span className="proto-best-pill">
                                  {t("protocols.v2.bestNow")}
                                </span>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              className="proto-flip-btn"
                              data-testid={`protocol-flip-front-${slot}`}
                              onClick={() => toggleFlip(slot, true)}
                            >
                              <span className={`proto-dot${isOpenCenter ? " is-open" : ""}`} aria-hidden />
                              <span>{t("protocols.v2.chartSide")} ↻</span>
                            </button>
                          </div>

                          <p className="proto-moment-title">{bareTitle}</p>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="text-[13px] text-fg-secondary">
                              {item.sub ? `${item.sub} · ` : ""}
                              {details.shortLink}
                            </p>
                            {item.inInventory ? (
                              <span className="proto-cupboard-pill">
                                {t("protocols.v2.fromCupboard")}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>

                    {isDone ? (
                      <div className="proto-card-footer">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-fg-secondary">
                            {t("protocols.v2.landedWell")}
                          </span>
                          {(
                            [
                              { id: "good", label: t("protocols.v2.fbGood"), warm: false },
                              { id: "too_much", label: t("protocols.v2.fbMuch"), warm: true },
                            ] as const
                          ).map((opt) => {
                            const active = noteVal === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={active}
                                className={`proto-chip-mini${opt.warm ? " is-warm" : ""}${
                                  active ? " is-active" : ""
                                }`}
                                onClick={() => {
                                  void triggerHaptic("light");
                                  onNote(item.id, active ? "" : opt.id);
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        {noteVal === "good" || noteVal === "too_much" ? (
                          <p className="mt-1.5 text-xs text-fg-secondary">
                            {noteVal === "good"
                              ? t("protocols.v2.fbGoodSaved")
                              : t("protocols.v2.fbMuchSaved")}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                )}
              </article>
            </div>
          );
        })}
        </section>
      </div>

      {/* Today's Guardrails & Everyday Basics */}
      {doList.length > 0 || dontList.length > 0 || tickableBasics.length > 0 ? (() => {
        const cleanGuardrailLine = (line: string): string =>
          line.replace(/\(([^()]+)\s+\(([^()]+)\)\)/g, "($1, $2)");
        const basicsDone = tickableBasics.filter((it) => Boolean(doneMap[it.id])).length;
        const guardPreview = doList[0] ? cleanGuardrailLine(doList[0]) : dontList[0] ? cleanGuardrailLine(dontList[0]) : "";
        return (
          <div className="proto-rhythm-support">
            <div className="proto-card proto-support-sheet">
              {doList.length > 0 || dontList.length > 0 ? (
                <section className="proto-support-row" data-testid="protocols-guardrails">
                  <button
                    type="button"
                    className="proto-support-trigger"
                    data-testid="protocols-guardrails-toggle"
                    aria-expanded={guardrailsOpen}
                    aria-label={t("protocols.v2.guardAria")}
                    onClick={() => {
                      void triggerHaptic("light");
                      setGuardrailsOpen((v) => !v);
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="proto-support-title">{t("protocols.v2.guardTitle")}</span>
                        <span className="proto-role-pill">
                          {t("protocols.v2.guardBadge", {
                            doCount: doList.length,
                            dontCount: dontList.length,
                          })}
                        </span>
                      </div>
                      {!guardrailsOpen && guardPreview ? (
                        <p className="mt-1 truncate text-xs text-fg-muted">{guardPreview}</p>
                      ) : null}
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-fg-muted transition-transform duration-150 ${
                        guardrailsOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden
                    />
                  </button>
                  {guardrailsOpen ? (
                    <div className="border-t border-border px-4 pb-4 pt-3">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                        {doList.length > 0 ? (
                          <div>
                            <h3 className="proto-kicker is-growth mb-2">
                              {t("protocols.v2.doLabel")}
                            </h3>
                            <ul className="proto-guard-list">
                              {doList.map((line, i) => (
                                <li key={i} className="proto-guard-item">
                                  <span className="proto-dot mt-2" aria-hidden />
                                  <span className="min-w-0 text-[13px] leading-relaxed text-fg-secondary">
                                    {cleanGuardrailLine(line)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                        {dontList.length > 0 ? (
                          <div
                            className={
                              doList.length > 0
                                ? "border-t border-border pt-3 sm:border-t-0 sm:pt-0 lg:border-t lg:pt-3"
                                : ""
                            }
                          >
                            <h3 className="proto-kicker is-warm mb-2">
                              {t("protocols.v2.dontLabel")}
                            </h3>
                            <ul className="proto-guard-list">
                              {dontList.map((line, i) => (
                                <li key={i} className="proto-guard-item">
                                  <span className="proto-dot is-open mt-2" aria-hidden />
                                  <span className="min-w-0 text-[13px] leading-relaxed text-fg-secondary">
                                    {cleanGuardrailLine(line)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {tickableBasics.length > 0 ? (
                <section className="proto-support-row" data-testid="protocols-everyday-basics">
                  <button
                    type="button"
                    className="proto-support-trigger"
                    data-testid="protocols-basics-toggle"
                    aria-expanded={basicsOpen}
                    aria-label={t("protocols.v2.basicsAria")}
                    onClick={() => {
                      void triggerHaptic("light");
                      setBasicsOpen((v) => !v);
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="proto-support-title block">{t("protocols.v2.basicsLabel")}</span>
                      {!basicsOpen ? (
                        <div className="mt-1 flex min-w-0 items-center gap-2">
                          <span className="inline-flex shrink-0 items-center gap-1" aria-hidden>
                            {tickableBasics.slice(0, 6).map((it) => {
                              const on = Boolean(doneMap[it.id]);
                              return (
                                <span
                                  key={it.id}
                                  className={`proto-dot${on ? "" : " is-empty"}`}
                                />
                              );
                            })}
                          </span>
                          <span className="min-w-0 truncate text-xs text-fg-muted">
                            {tickableBasics.map((it) => it.label).join(" · ")}
                          </span>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`proto-count-pill${
                          basicsDone === tickableBasics.length
                            ? " is-complete"
                            : basicsDone > 0
                              ? " is-active"
                              : ""
                        }`}
                      >
                        {basicsDone === tickableBasics.length
                          ? `✓ ${basicsDone}/${tickableBasics.length}`
                          : `${basicsDone}/${tickableBasics.length}`}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-fg-muted transition-transform duration-150 ${
                          basicsOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden
                      />
                    </div>
                  </button>
                  {basicsOpen ? (
                    <div className="border-t border-border px-4 pb-4 pt-3">
                      <div className="flex flex-wrap gap-2">
                        {tickableBasics.map((it) => {
                          const on = Boolean(doneMap[it.id]);
                          return (
                            <button
                              key={it.id}
                              type="button"
                              aria-pressed={on}
                              data-testid={`protocol-basic-${it.id}`}
                              onClick={() => onToggle(it)}
                              className={`min-h-11 rounded-full border px-3.5 py-2 text-[13px] transition ${
                                on
                                  ? "border-growth bg-growth-soft font-semibold text-growth-ink"
                                  : "border-border bg-canvas font-medium text-fg hover:border-growth"
                              }`}
                            >
                              {on ? "✓ " : "+ "}
                              {it.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}
            </div>
          </div>
        );
      })() : null}

      {weekCardSlot ? <div className="proto-rhythm-week">{weekCardSlot}</div> : null}
    </div>
  );
}
