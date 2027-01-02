"use client";

import { useState, type Ref } from "react";
import type { InventoryItem, UsualWhenSlot } from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import type { DisplayLocale } from "@/lib/hdCore";
import { localizeProtocolText } from "@/lib/protocolNl";
import {
  CUPBOARD_STARTERS,
  starterDefaultSlotForName,
  starterFactForName,
  type ProtocolSlot,
} from "@/lib/protocolsBlueprint";
import {
  WEEKDAY_TOKENS,
  customUsualDays,
  toggleUsualDay,
  type WeekdayToken,
} from "./shelfDay";

type KitFact = {
  supplement: string;
  body: string;
  source_id: string;
  foot?: string;
};

const SHORT_DAY_KEY: Record<WeekdayToken, MessageKey> = {
  mon: "usual.day.short.mon",
  tue: "usual.day.short.tue",
  wed: "usual.day.short.wed",
  thu: "usual.day.short.thu",
  fri: "usual.day.short.fri",
  sat: "usual.day.short.sat",
  sun: "usual.day.short.sun",
};

function slotLabelKey(slot: ProtocolSlot): MessageKey {
  if (slot === "morning") return "usual.when.morning";
  if (slot === "midday") return "usual.when.midday";
  return "usual.when.evening";
}

export function ProtocolsCupboardTab({
  inventory,
  inventoryLoading,
  resolvingYou,
  invName,
  setInvName,
  adding,
  removingId,
  invFeedback,
  focusInvId,
  patchingUsualId,
  user,
  addInv,
  removeInv,
  patchUsual,
  addInputRef,
  planSlotFor,
  kitFact,
  cupView,
  setCupView,
  usualConfirmOpen,
  usualDraft,
  setUsualDraft,
  usualSaving,
  saveUsualConfirm,
  dismissUsualConfirm,
}: {
  inventory: InventoryItem[];
  inventoryLoading: boolean;
  resolvingYou: boolean;
  invName: string;
  setInvName: (v: string) => void;
  adding: boolean;
  removingId: number | null;
  invFeedback: string | null;
  focusInvId: number | null;
  patchingUsualId: number | null;
  user: boolean;
  addInv: (name?: string) => Promise<unknown>;
  removeInv: (item: InventoryItem) => Promise<void>;
  patchUsual: (
    item: InventoryItem,
    next: {
      is_usual?: boolean;
      usual_when?: UsualWhenSlot | "";
      usual_days?: WeekdayToken[] | null;
    },
  ) => Promise<void>;
  addInputRef: Ref<HTMLInputElement>;
  planSlotFor: (name: string) => ProtocolSlot | null;
  kitFact?: KitFact | null;
  cupView: "schedule" | "manage";
  setCupView: (v: "schedule" | "manage") => void;
  usualConfirmOpen: boolean;
  usualDraft: Record<number, boolean>;
  setUsualDraft: (fn: (prev: Record<number, boolean>) => Record<number, boolean>) => void;
  usualSaving: boolean;
  saveUsualConfirm: () => Promise<void>;
  dismissUsualConfirm: () => void;
}) {
  const { t, locale } = useI18n();
  const [openItemId, setOpenItemId] = useState<number | null>(null);

  const factName = kitFact?.supplement || inventory[0]?.name || null;
  const starterFact = factName ? starterFactForName(factName, locale) : null;
  const loc: DisplayLocale = locale;
  const factText =
    loc === "nl" || loc === "es"
      ? starterFact || (kitFact?.body ? localizeProtocolText(locale, kitFact.body) : null)
      : kitFact?.body || starterFact;

  const findOwned = (name: string) =>
    inventory.find((it) => it.name.trim().toLowerCase() === name.trim().toLowerCase());

  const slotForSchedule = (it: InventoryItem): ProtocolSlot => {
    if (it.usual_when === "morning" || it.usual_when === "midday" || it.usual_when === "evening") {
      return it.usual_when;
    }
    return planSlotFor(it.name) || starterDefaultSlotForName(it.name) || "morning";
  };

  return (
    <div id="shelf" className="space-y-3.5 scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)]" data-testid="shelf-disclosure">
      <div
        className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-sunken p-1"
        role="group"
        aria-label={t("protocols.v2.tabCupboard")}
      >
        <button
          type="button"
          data-testid="cupboard-view-schedule"
          aria-pressed={cupView === "schedule"}
          onClick={() => setCupView("schedule")}
          className={`min-h-11 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
            cupView === "schedule"
              ? "bg-elevated text-fg shadow-soft"
              : "text-fg-secondary hover:text-fg"
          }`}
        >
          {t("protocols.v2.cupSchedule")}
        </button>
        <button
          type="button"
          data-testid="cupboard-view-manage"
          aria-pressed={cupView === "manage"}
          onClick={() => setCupView("manage")}
          className={`min-h-11 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
            cupView === "manage"
              ? "bg-elevated text-fg shadow-soft"
              : "text-fg-secondary hover:text-fg"
          }`}
        >
          {t("protocols.v2.cupManage")}
        </button>
      </div>

      {usualConfirmOpen && inventory.length > 0 ? (
        <aside
          className="rounded-2xl border border-growth bg-growth-soft px-4 py-3"
          data-testid="usual-confirm"
        >
          <p className="text-sm font-semibold text-fg">{t("usual.title")}</p>
          <p className="mt-1 text-sm text-fg">{t("usual.confirmLead")}</p>
          <p className="mt-1 text-xs text-fg-secondary">{t("usual.confirmHint")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {inventory.map((it) => {
              const on = Boolean(usualDraft[it.id]);
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    data-testid={`usual-confirm-chip-${it.id}`}
                    aria-pressed={on}
                    disabled={usualSaving}
                    onClick={() => setUsualDraft((d) => ({ ...d, [it.id]: !d[it.id] }))}
                    className={`min-h-11 rounded-full border px-3 py-1.5 text-xs ${
                      on
                        ? "border-growth bg-growth-soft text-growth-ink"
                        : "border-border bg-sunken text-fg"
                    } disabled:opacity-50`}
                  >
                    {it.name}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="usual-confirm-save"
              disabled={usualSaving}
              onClick={() => void saveUsualConfirm()}
              className="min-h-11 rounded-xl border border-growth bg-growth-soft px-3 py-2 text-sm font-medium text-growth-ink disabled:opacity-50"
            >
              {t("usual.confirmDone")}
            </button>
            <button
              type="button"
              data-testid="usual-confirm-skip"
              disabled={usualSaving}
              onClick={dismissUsualConfirm}
              className="min-h-11 rounded-xl border border-border px-3 py-2 text-sm text-fg-secondary disabled:opacity-50"
            >
              {t("usual.confirmSkip")}
            </button>
          </div>
        </aside>
      ) : null}

      {factName && factText ? (
        <section className="proto-card" data-testid="protocols-kit-fact">
          <div className="proto-card-body">
            <p className="proto-kicker is-growth">
              {t("protocols.v2.didYouKnow")} · {factName}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg-secondary">{factText}</p>
          </div>
        </section>
      ) : null}

      {cupView === "schedule" ? (
        <section className="proto-card" data-testid="cupboard-schedule-card">
          <div className="proto-card-body space-y-3.5">
            {inventoryLoading || resolvingYou ? (
              <p className="text-sm text-fg-muted">{t("protocols.loadingShelf")}</p>
            ) : inventory.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-fg-secondary">{t("protocols.v2.emptyCupboard")}</p>
                <button
                  type="button"
                  onClick={() => setCupView("manage")}
                  className="proto-chart-cta"
                >
                  {t("protocols.v2.cupManage")}
                </button>
              </div>
            ) : (() => {
              const usualItems = inventory.filter((it) => it.is_usual === true);
              const occasionalItems = inventory.filter((it) => it.is_usual !== true);
              return (
                <>
                  {(["morning", "midday", "evening"] as const).map((slot) => {
                    const rows = usualItems.filter((it) => slotForSchedule(it) === slot);
                    return (
                      <div key={slot}>
                        <p className="proto-kicker">{t(slotLabelKey(slot))}</p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {rows.length === 0 ? (
                            <span className="text-[13px] text-fg-muted">
                              {t("protocols.v2.nothingSet")}
                            </span>
                          ) : (
                            rows.map((it) => {
                              const custom = customUsualDays(it);
                              const daysText = custom
                                ? custom.map((d) => t(SHORT_DAY_KEY[d])).join(", ")
                                : t("usual.days.every");
                              return (
                                <span key={it.id} className="proto-cupboard-pill">
                                  {it.name} · {daysText}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {occasionalItems.length > 0 ? (
                    <div className="border-t border-border pt-3">
                      <p className="proto-kicker">{t("usual.notUsual")}</p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {occasionalItems.map((it) => (
                          <span key={it.id} className="proto-cupboard-pill text-fg-secondary">
                            {it.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              );
            })()}
          </div>
        </section>
      ) : (
        <div className="space-y-3.5" data-testid="shelf-editor">
          {/* Custom add input + grouped starter chips */}
          <section className="proto-card">
            <div className="proto-card-body space-y-3.5">
              <div className="flex flex-wrap gap-2">
                <input
                  ref={addInputRef}
                  data-testid="shelf-add-input"
                  className="min-h-11 min-w-[12rem] flex-1 rounded-xl border border-border bg-canvas px-3 py-2 text-base text-fg sm:text-sm"
                  placeholder={t("protocols.addSupplementPlaceholder")}
                  value={invName}
                  disabled={!user || adding || inventoryLoading || resolvingYou}
                  onChange={(e) => setInvName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void addInv();
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={!user || adding || inventoryLoading || resolvingYou || !invName.trim()}
                  onClick={() => void addInv()}
                  className="min-h-11 rounded-xl border border-growth bg-growth-soft px-4 py-2 text-sm font-semibold text-growth-ink disabled:opacity-50"
                >
                  {adding ? t("protocols.adding") : t("protocols.addToShelf")}
                </button>
              </div>

              {invFeedback ? (
                <p className="text-xs font-medium text-growth-ink" role="status">
                  {invFeedback}
                </p>
              ) : null}

              <div className="space-y-2.5">
                <p className="proto-kicker">{t("protocols.v2.quickStarters")}</p>
                {(
                  [
                    { goal: "winddown", key: "protocols.v2.goalWinddown" as MessageKey },
                    { goal: "focus", key: "protocols.v2.goalFocus" as MessageKey },
                    { goal: "energy", key: "protocols.v2.goalEnergy" as MessageKey },
                  ] as const
                ).map(({ goal, key }) => (
                  <div key={goal}>
                    <p className="mb-1.5 text-xs font-semibold text-fg-muted">{t(key)}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CUPBOARD_STARTERS.filter((s) => s.goal === goal).map((s) => {
                        const owned = findOwned(s.name);
                        const busy = adding || (owned != null && removingId === owned.id);
                        return (
                          <button
                            key={s.name}
                            type="button"
                            disabled={!user || busy}
                            aria-pressed={Boolean(owned)}
                            data-testid={`starter-${s.name.toLowerCase().replace(/\s+/g, "-")}`}
                            onClick={() => {
                              if (owned) void removeInv(owned);
                              else void addInv(s.name);
                            }}
                            className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              owned
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-border bg-canvas text-fg-secondary hover:border-growth hover:text-fg"
                            }`}
                          >
                            {owned ? "✓ " : "+ "}
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Compact Manage Rows */}
          {inventoryLoading || resolvingYou ? (
            <p className="text-sm text-fg-muted">{t("protocols.loadingShelf")}</p>
          ) : inventory.length > 0 ? (
            <section className="proto-card">
              <div className="proto-card-body space-y-2" data-testid="shelf-usual-list">
                {inventory.map((it) => {
                  const usual = Boolean(it.is_usual);
                  const open = openItemId === it.id;
                  const busy = patchingUsualId === it.id || removingId === it.id || adding;
                  const planSlot = usual ? planSlotFor(it.name) : null;
                  const usualWhen =
                    it.usual_when === "morning" ||
                    it.usual_when === "midday" ||
                    it.usual_when === "evening"
                      ? it.usual_when
                      : null;
                  const showPlanNote = Boolean(
                    usual && usualWhen && planSlot && planSlot !== usualWhen,
                  );
                  const custom = customUsualDays(it);
                  const summaryText = [
                    usualWhen ? t(slotLabelKey(usualWhen)) : t(slotLabelKey(slotForSchedule(it))),
                    custom
                      ? custom.map((d) => t(SHORT_DAY_KEY[d])).join(", ")
                      : t("usual.days.every"),
                  ].join(" · ");

                  return (
                    <div
                      key={it.id}
                      data-testid={`shelf-item-${it.id}`}
                      className={`overflow-hidden rounded-xl border bg-canvas ${
                        focusInvId === it.id ? "border-growth ring-2 ring-growth" : "border-border"
                      }`}
                    >
                      <div className="flex min-h-[54px] flex-wrap items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-fg">{it.name}</p>
                          <p className="text-xs text-fg-muted">{summaryText}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            aria-expanded={open}
                            onClick={() => setOpenItemId(open ? null : it.id)}
                            className={`min-h-11 rounded-full border px-3 text-xs font-semibold transition ${
                              open
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-border bg-elevated text-fg-secondary hover:text-fg"
                            }`}
                          >
                            {t("protocols.v2.timeBtn")}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={t("protocols.removeItem", { name: it.name })}
                            onClick={() => void removeInv(it)}
                            className="inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-elevated text-sm text-fg-muted hover:text-danger disabled:opacity-50"
                          >
                            {removingId === it.id ? "…" : "×"}
                          </button>
                        </div>
                      </div>

                      {open ? (
                        <div className="space-y-2.5 border-t border-border bg-elevated px-3 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              aria-pressed={usual}
                              disabled={busy}
                              data-testid={`usual-toggle-${it.id}`}
                              onClick={() =>
                                void patchUsual(it, {
                                  is_usual: !usual,
                                  usual_when: !usual ? undefined : "",
                                  usual_days: !usual ? undefined : [],
                                })
                              }
                              className={`min-h-11 rounded-full border px-3 text-xs font-semibold ${
                                usual
                                  ? "border-growth bg-growth-soft text-growth-ink"
                                  : "border-border bg-canvas text-fg-secondary"
                              } disabled:opacity-50`}
                            >
                              {usual ? t("usual.markUsual") : t("usual.notUsual")}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5" data-testid={`usual-when-${it.id}`}>
                            {(["morning", "midday", "evening"] as const).map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                disabled={busy}
                                aria-pressed={it.usual_when === slot}
                                onClick={() =>
                                  void patchUsual(it, {
                                    is_usual: true,
                                    usual_when: it.usual_when === slot ? "" : slot,
                                  })
                                }
                                className={`min-h-11 rounded-full border px-3 text-xs font-semibold ${
                                  it.usual_when === slot
                                    ? "border-growth bg-growth-soft text-growth-ink"
                                    : "border-border bg-canvas text-fg-secondary"
                                } disabled:opacity-50`}
                              >
                                {t(slotLabelKey(slot))}
                              </button>
                            ))}
                          </div>

                          <div data-testid={`usual-days-${it.id}`}>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                data-testid={`usual-day-every-${it.id}`}
                                aria-pressed={!custom}
                                onClick={() => {
                                  if (custom) void patchUsual(it, { usual_days: [] });
                                }}
                                className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold ${
                                  !custom
                                    ? "border-growth bg-growth-soft text-growth-ink"
                                    : "border-border bg-canvas text-fg-secondary"
                                } disabled:opacity-50`}
                              >
                                {t("usual.days.every")}
                              </button>
                              {WEEKDAY_TOKENS.map((token) => {
                                const on = Boolean(custom?.includes(token));
                                return (
                                  <button
                                    key={token}
                                    type="button"
                                    disabled={busy}
                                    data-testid={`usual-day-${token}-${it.id}`}
                                    aria-pressed={on}
                                    onClick={() =>
                                      void patchUsual(it, {
                                        is_usual: true,
                                        usual_days: toggleUsualDay(it.usual_days, token) ?? [],
                                      })
                                    }
                                    className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold ${
                                      on
                                        ? "border-growth bg-growth-soft text-growth-ink"
                                        : "border-border bg-canvas text-fg-secondary"
                                    } disabled:opacity-50`}
                                  >
                                    {t(SHORT_DAY_KEY[token])}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {showPlanNote && usualWhen && planSlot ? (
                            <p
                              className="text-xs text-fg-muted"
                              data-testid={`shelf-usual-plan-note-${it.id}`}
                            >
                              {t("protocols.usualTimeDiffers", {
                                when: t(slotLabelKey(usualWhen)),
                                slot: t(slotLabelKey(planSlot)).toLocaleLowerCase(),
                              })}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
