"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown, Pencil, Plus } from "lucide-react";
import type { SavedChartRow } from "@/lib/api";
import { displayType } from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";

export type ChartUtilityBarProps = {
  hasMultiplePeople: boolean;
  visibleRows: SavedChartRow[];
  overflowRows: SavedChartRow[];
  activeChartId: number | null;
  activePersonLabel: string;
  isPreview: boolean;
  moreOpen: boolean;
  onToggleMore: () => void;
  onCloseMore: () => void;
  onSelectPerson: (row: SavedChartRow) => void;
  editorOpen: boolean;
  onToggleEditor: () => void;
  onOpenEditorAndFocus: () => void;
  canCreatePeople: boolean;
  busy: boolean;
  onAddPerson: () => void;
  shareSlot?: ReactNode;
  barAriaLabel: string;
  getChipName: (row: SavedChartRow) => string;
  isSelfRow: (row: SavedChartRow) => boolean;
};

/**
 * Sticky frosted top utility bar for Chart (Proposal 1).
 * Shows up to 3 recent saved people + expandable +N menu on the left,
 * and compact Share, Edit, Add Person, and drawer caret actions on the right.
 */
export function ChartUtilityBar({
  hasMultiplePeople,
  visibleRows,
  overflowRows,
  activeChartId,
  activePersonLabel,
  isPreview,
  moreOpen,
  onToggleMore,
  onCloseMore,
  onSelectPerson,
  editorOpen,
  onToggleEditor,
  onOpenEditorAndFocus,
  canCreatePeople,
  busy,
  onAddPerson,
  shareSlot,
  barAriaLabel,
  getChipName,
  isSelfRow,
}: ChartUtilityBarProps) {
  const { t, locale } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const rootStyle = document.documentElement.style;
    const publish = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) rootStyle.setProperty("--chart-section-nav-h", `${Math.ceil(h)}px`);
    };
    publish();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(publish) : null;
    ro?.observe(el);
    window.addEventListener("resize", publish);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", publish);
      rootStyle.removeProperty("--chart-section-nav-h");
    };
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) {
        onCloseMore();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseMore();
        moreBtnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen, onCloseMore]);

  return (
    <div ref={rootRef} className="chart-utility-bar" data-testid="chart-person-bar" aria-label={barAriaLabel}>
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        <div
          className="flex min-w-0 flex-1 items-center gap-1 sm:gap-1.5"
          role="group"
          aria-label={t("chart.people.savedPeople")}
          data-testid="chart-quick-switcher"
        >
          {hasMultiplePeople ? (
            visibleRows.map((row) => {
              const isSelf = isSelfRow(row);
              const active = activeChartId === row.id && !isPreview;
              const chipName = getChipName(row);
              const isPartner = row.role === "partner";
              return (
                <button
                  key={row.id}
                  type="button"
                  data-testid={`chart-quick-switch-${row.id}`}
                  aria-pressed={active}
                  title={chipName}
                  onClick={() => {
                    void triggerHaptic("light");
                    onCloseMore();
                    onSelectPerson(row);
                  }}
                  className={[
                    "chart-recent-chip min-w-0 shrink",
                    active ? "is-active" : "",
                    active && !isSelf && isPartner ? "is-partner" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span className="truncate">{chipName}</span>
                  {isPartner ? (
                    <span className="shrink-0" aria-hidden="true">
                      ♡
                    </span>
                  ) : null}
                </button>
              );
            })
          ) : (
            <span className="chart-recent-chip is-active">
              <span className="truncate">
                {activePersonLabel}
                {isPreview ? ` · ${t("chart.people.preview")}` : ""}
              </span>
            </span>
          )}

          {hasMultiplePeople && overflowRows.length > 0 ? (
            <button
              ref={moreBtnRef}
              type="button"
              data-testid="chart-more-people-toggle"
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              aria-controls="chart-more-people-menu"
              aria-label={`${t("chart.people.savedPeople")} (+${overflowRows.length})`}
              onClick={() => {
                void triggerHaptic("light");
                onToggleMore();
              }}
              className={["chart-recent-chip is-more shrink-0", moreOpen ? "is-active" : ""]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="tabular-nums">+{overflowRows.length}</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform sm:h-3.5 sm:w-3.5 ${moreOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
          ) : null}

          {hasMultiplePeople && isPreview ? (
            <span className="inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-border bg-sunken px-2 text-xs font-medium text-fg-secondary">
              {t("chart.people.preview")}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 border-l border-border pl-1 sm:gap-1 sm:pl-1.5">
          {shareSlot ? <div className="shrink-0">{shareSlot}</div> : null}

          <button
            type="button"
            data-testid="chart-edit-birth-details"
            title={t("chart.people.editBirth")}
            aria-label={t("chart.people.editBirthAria", { name: activePersonLabel })}
            onClick={() => {
              void triggerHaptic("light");
              onOpenEditorAndFocus();
            }}
            className="relative inline-flex min-h-8 w-7 shrink-0 items-center justify-center gap-1 rounded-full text-xs font-medium text-fg-secondary transition before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] hover:bg-sunken hover:text-fg sm:min-h-9 sm:w-auto sm:min-w-9 sm:px-2"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{t("chart.p1.editToggle")}</span>
          </button>

          {canCreatePeople ? (
            <button
              type="button"
              data-testid="add-new-person"
              disabled={busy}
              title={t("chart.people.addNewPerson")}
              aria-label={t("chart.people.addNewPerson")}
              onClick={() => {
                void triggerHaptic("light");
                onAddPerson();
              }}
              className="relative inline-flex min-h-8 w-7 shrink-0 items-center justify-center gap-1 rounded-full border border-border bg-sunken text-xs font-medium text-fg transition before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] hover:border-growth disabled:opacity-60 sm:min-h-9 sm:w-auto sm:px-2.5"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t("chart.people.addNewPerson")}</span>
            </button>
          ) : null}

          <button
            type="button"
            aria-expanded={editorOpen}
            aria-label={editorOpen ? t("chart.people.hide") : t("chart.people.show")}
            onClick={() => {
              void triggerHaptic("light");
              onToggleEditor();
            }}
            className="relative inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-full text-fg-secondary transition before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] hover:bg-sunken hover:text-fg sm:h-9 sm:w-7"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${editorOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
            <span className="sr-only">{editorOpen ? t("chart.people.hide") : t("chart.people.show")}</span>
          </button>
        </div>
      </div>

      {moreOpen && overflowRows.length > 0 ? (
        <div
          id="chart-more-people-menu"
          role="menu"
          aria-label={t("chart.people.savedPeople")}
          data-testid="chart-more-people-menu"
          className="absolute inset-x-0 top-[calc(100%+0.375rem)] z-40 mx-3 max-h-[min(60vh,22rem)] overflow-y-auto rounded-xl border border-border bg-elevated p-1.5 shadow-soft sm:mx-4"
        >
          <div className="flex items-center justify-between px-2.5 pb-1 pt-1 text-[11px] font-medium uppercase tracking-wide text-fg-secondary">
            <span>{t("chart.people.savedPeople")}</span>
            <span className="tabular-nums">{overflowRows.length}</span>
          </div>
          <div className="space-y-0.5">
            {overflowRows.map((row) => {
              const isSelf = isSelfRow(row);
              const name = getChipName(row);
              const meta = [row.type ? displayType(row.type, locale) : "", row.profile]
                .filter((v) => typeof v === "string" && v.trim() && v !== "n/a")
                .join(" · ");
              return (
                <button
                  key={row.id}
                  type="button"
                  role="menuitem"
                  data-testid={`chart-more-switch-${row.id}`}
                  onClick={() => {
                    onCloseMore();
                    onSelectPerson(row);
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium text-fg">{name}</span>
                    {isSelf ? (
                      <span className="shrink-0 rounded-full border border-growth bg-growth-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-growth-ink">
                        {t("chart.people.youBadge")}
                      </span>
                    ) : row.role === "partner" ? (
                      <span className="shrink-0 rounded-full border border-energy bg-energy-soft px-2 py-0.5 text-[10px] font-medium text-energy-ink">
                        ♡ {t("chart.people.partnerRole")}
                      </span>
                    ) : null}
                  </span>
                  {meta ? <span className="shrink-0 text-xs text-fg-secondary">{meta}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
