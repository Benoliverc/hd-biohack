"use client";

import { useEffect, useRef } from "react";

import type { DayCompletions } from "@/lib/protocolCompletions";
import { progressPct, protocolsMoveCardState } from "@/lib/protocolCompletions";
import type { CheckItem } from "./types";
import { useI18n } from "@/lib/i18n";
import { FlaskConical, Sunrise, Sun, Moon } from "lucide-react";

function SlotGlyph({ slot }: { slot?: "morning" | "midday" | "evening" }) {
  if (slot === "morning") return <Sunrise className="h-3.5 w-3.5 shrink-0 text-energy-ink" aria-hidden />;
  if (slot === "midday") return <Sun className="h-3.5 w-3.5 shrink-0 text-energy-ink" aria-hidden />;
  if (slot === "evening") return <Moon className="h-3.5 w-3.5 shrink-0 text-fg-secondary" aria-hidden />;
  return null;
}

/**
 * Prove-it checklist for Protocols. Keeps "Today's Move" naming.
 * What's-new narrative is not nested here.
 */
export function TodaysMoveCard({
  items,
  completions,
  doneMap,
  onToggle,
  onNote,
  doneCount,
  moveComplete,
  completeFlash,
  showNoKitFootnote,
  showUsualApplies,
  rotatedSlot,
  todayKitPick,
  highlightTodayKitPick = false,
  todayMoveLogged = false,
}: {
  items: CheckItem[];
  completions: DayCompletions;
  doneMap: Record<string, boolean>;
  onToggle: (it: CheckItem) => void;
  onNote: (id: string, note: string) => void;
  doneCount: number;
  moveComplete: boolean;
  completeFlash: boolean;
  showNoKitFootnote?: boolean;
  /** Quiet line when usual covers the day and no ad-hoc kit pick. */
  showUsualApplies?: boolean;
  /** Slot id that rotated vs yesterday — badge only, no essay. */
  rotatedSlot?: string | null;
  /** Today's kit pick — distinct row above the trio, not in checkItems / flash. */
  todayKitPick?: CheckItem | null;
  highlightTodayKitPick?: boolean;
  /** True when Today I-did-it (lifestyle Move) is already logged for this day. */
  todayMoveLogged?: boolean;
}) {
  const { t } = useI18n();
  const pct = progressPct(doneCount, items.length);
  const state = protocolsMoveCardState({
    itemCount: items.length,
    doneCount,
    todayMoveLogged,
    completeFlash,
  });
  const pickRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (!highlightTodayKitPick || !todayKitPick) return;
    pickRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightTodayKitPick, todayKitPick]);

  return (
    <section
      id="todays-move"
      className={`scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] overflow-hidden rounded-2xl border border-border shadow-soft ${
        moveComplete && items.length > 0 ? "today-move-achieved" : "bg-elevated"
      }`}
      data-testid="todays-move"
    >
      <div className="h-1 w-full bg-growth" aria-hidden />
      <div
        className={`space-y-2 border-b border-border px-4 py-3 sm:px-5 ${
          moveComplete && items.length > 0 ? "" : "bg-sunken"
        }`}
        data-testid="protocol-stack-header"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-growth bg-growth-soft text-growth-ink"
            aria-hidden
          >
            <FlaskConical className="h-4 w-4" />
          </span>
          <h2 className="min-w-0 text-base font-semibold leading-tight text-fg sm:text-lg">
            <span className="text-growth">{t("page.protocols.h1")}</span>
            <span className="mx-1.5 text-fg-muted" aria-hidden>·</span>
            <span>{t("protocols.moveTitle")}</span>
          </h2>
        </div>

        {items.length > 0 && !(todayMoveLogged && doneCount === 0) && (
          <div className="space-y-1.5" data-testid="protocol-progress-strip">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-secondary">
                {todayMoveLogged ? t("protocols.timedLeadsProgress") : t("protocols.moveProgress")}
              </p>
              <span className="sr-only" data-testid="protocol-done-count">
                {t("protocols.donePct", { done: doneCount, total: items.length, pct })}
              </span>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  moveComplete
                    ? "border-growth bg-growth-soft text-growth-ink"
                    : "border-border bg-elevated text-fg"
                }`}
                data-testid="protocol-done-count-inline"
              >
                {t("protocols.donePct", { done: doneCount, total: items.length, pct })}
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full border border-border bg-elevated"
              data-testid="protocol-progress"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={todayMoveLogged ? t("protocols.timedLeadsProgress") : t("protocols.moveProgress")}
            >
              <div
                className="h-full rounded-full bg-growth transition-[width] duration-300 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 p-4 sm:p-5">
      {state === "complete" && (
        <div
          className={`rounded-xl border border-growth bg-elevated px-3 py-2 type-body font-medium text-growth-ink ${
            completeFlash ? "animate-pulse" : ""
          }`}
          data-testid="protocol-move-complete"
          role="status"
        >
          {t("protocols.moveComplete")}
        </div>
      )}

      {state === "loggedOnToday" && (
        <p className="type-caption text-fg-secondary" data-testid="protocol-move-logged-on-today">
          {t("protocols.moveLoggedOnToday")}
        </p>
      )}

      {todayKitPick ? (
        <ul className="space-y-2">
          {(() => {
            const it = todayKitPick;
            const checked = Boolean(doneMap[it.id]);
            const note = completions[it.id]?.note || "";
            const whenLabel =
              it.slot === "morning"
                ? t("today.when.morning")
                : it.slot === "midday"
                  ? t("today.when.midday")
                  : it.slot === "evening"
                    ? t("today.when.evening")
                    : it.sub;
            return (
              <li key={it.id} ref={pickRef}>
                <div
                  className={`rounded-xl border px-3 py-2.5 ${
                    checked
                      ? "border-growth bg-growth-soft"
                      : "border-border bg-canvas"
                  } ${highlightTodayKitPick ? "border-growth shadow-soft" : ""}`}
                  data-testid="protocol-today-kit-pick"
                >
                  <label className="flex min-h-11 cursor-pointer gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--growth,theme(colors.emerald.600))]"
                      checked={checked}
                      onChange={() => onToggle(it)}
                      data-testid={`protocol-check-${it.id}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="type-chip uppercase tracking-wide text-fg">
                        {t("protocols.todayKitPick")}
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <SlotGlyph slot={it.slot} />
                        <span
                          className={`type-body font-medium text-fg ${checked ? "line-through" : ""}`}
                        >
                          {it.label}
                        </span>
                      </span>
                      {whenLabel ? (
                        <span className="mt-0.5 block type-caption text-fg">{whenLabel}</span>
                      ) : null}
                      {it.why ? (
                        <span className="mt-1 block text-xs text-fg">{it.why}</span>
                      ) : null}
                    </span>
                  </label>
                  {checked && (
                    <div className="mt-2 pl-7">
                      <label className="block type-caption text-fg" htmlFor={`note-${it.id}`}>
                        {t("protocols.reflection")}
                      </label>
                      <input
                        id={`note-${it.id}`}
                        type="text"
                        maxLength={120}
                        defaultValue={note}
                        placeholder={t("protocols.reflectionPlaceholder")}
                        className="mt-0.5 w-full rounded-lg border border-border bg-sunken px-2.5 py-1.5 text-xs text-fg placeholder:text-fg-muted"
                        data-testid={`protocol-note-${it.id}`}
                        onBlur={(e) => {
                          if (e.target.value.trim() !== (note || "").trim()) {
                            onNote(it.id, e.target.value);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            (e.target as HTMLInputElement).blur();
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })()}
        </ul>
      ) : null}

      <ul className="space-y-2">
        {items.map((it, idx) => {
          const checked = Boolean(doneMap[it.id]);
          const note = completions[it.id]?.note || "";
          return (
            <li key={it.id}>
              <div
                className={`rounded-xl border px-3 py-2.5 ${
                  checked
                    ? "border-growth bg-growth-soft"
                    : "border-border bg-canvas"
                } ${idx === 0 && !checked ? "border-growth shadow-soft" : ""}`}
              >
                <label className="flex cursor-pointer gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 accent-[var(--growth,theme(colors.emerald.600))]"
                    checked={checked}
                    onChange={() => onToggle(it)}
                    data-testid={`protocol-check-${it.id}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <SlotGlyph slot={it.slot} />
                      <span
                        className={`type-body ${
                          idx === 0 ? "font-semibold text-growth-ink" : "font-medium text-fg"
                        } ${checked ? "line-through" : ""}`}
                      >
                        {it.label}
                      </span>
                      {it.inInventory && (
                        <span
                          className="inline-flex items-center rounded-full border border-growth bg-growth-soft px-2 py-0.5 text-[12px] font-medium text-growth-ink"
                          data-testid={`from-kit-badge-${it.id}`}
                        >
                          {t("protocols.fromKit")}
                        </span>
                      )}
                      {it.inInventory &&
                        it.momentChip &&
                        !(rotatedSlot && it.id === rotatedSlot) && (
                          <span
                            className="inline-flex items-center rounded-full border border-border bg-elevated px-2 py-0.5 type-chip font-medium text-fg-secondary"
                            data-testid={`moment-chip-${it.id}`}
                          >
                            {it.momentChip}
                          </span>
                        )}
                    </span>
                    {it.sub && (
                      <span className="mt-0.5 block type-caption text-fg-secondary">{it.sub}</span>
                    )}
                    {it.why && (
                      <span className="mt-1 block text-xs text-fg-secondary">{it.why}</span>
                    )}
                    {rotatedSlot && it.id === rotatedSlot && (
                      <span
                        className="mt-1 inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--energy)_30%,transparent)] bg-energy-soft px-2 py-0.5 text-[12px] font-medium text-energy-ink"
                        data-testid={`new-vs-yesterday-badge-${it.id}`}
                      >
                        {t("protocols.newVsYesterday")}
                      </span>
                    )}
                  </span>
                </label>
                {checked && (
                  <div className="mt-2 pl-7">
                    <label className="block type-caption text-fg-secondary" htmlFor={`note-${it.id}`}>
                      {t("protocols.reflection")}
                    </label>
                    <input
                      id={`note-${it.id}`}
                      type="text"
                      maxLength={120}
                      defaultValue={note}
                      placeholder={t("protocols.reflectionPlaceholder")}
                      className="mt-0.5 w-full rounded-lg border border-border bg-sunken px-2.5 py-1.5 text-xs text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      data-testid={`protocol-note-${it.id}`}
                      onBlur={(e) => {
                        if (e.target.value.trim() !== (note || "").trim()) {
                          onNote(it.id, e.target.value);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {showUsualApplies ? (
        <p className="type-caption text-fg-secondary" data-testid="usual-applies-footnote">
          {t("protocols.usualStillApplies")}
        </p>
      ) : showNoKitFootnote ? (
        <p className="type-caption text-fg-secondary" data-testid="no-kit-match-footnote">
          {t("protocols.noKitMatch")}
        </p>
      ) : null}
      </div>
    </section>
  );
}
