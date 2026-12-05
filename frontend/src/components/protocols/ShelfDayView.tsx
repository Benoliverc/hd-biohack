"use client";

import { useI18n, type MessageKey } from "@/lib/i18n";
import {
  SHELF_NAME_CHIP_CLASS,
  WEEKDAY_TOKENS,
  groupShelfByWhen,
  groupShelfForWeekday,
  splitShelfUsual,
  usualDayLabel,
  usualWhenSlot,
  type ShelfDayItem,
  type ShelfWhenSlot,
  type WeekdayToken,
} from "./shelfDay";

const WHEN_KEYS: Record<ShelfWhenSlot, MessageKey> = {
  morning: "usual.when.morning",
  midday: "usual.when.midday",
  evening: "usual.when.evening",
};

const SLOTS: { id: ShelfWhenSlot; testId: string; labelKey: MessageKey }[] = [
  { id: "morning", testId: "shelf-day-slot-morning", labelKey: "usual.when.morning" },
  { id: "midday", testId: "shelf-day-slot-midday", labelKey: "usual.when.midday" },
  { id: "evening", testId: "shelf-day-slot-evening", labelKey: "usual.when.evening" },
];

const SHORT_DAY_KEYS: Record<WeekdayToken, MessageKey> = {
  mon: "usual.day.short.mon",
  tue: "usual.day.short.tue",
  wed: "usual.day.short.wed",
  thu: "usual.day.short.thu",
  fri: "usual.day.short.fri",
  sat: "usual.day.short.sat",
  sun: "usual.day.short.sun",
};

const FULL_DAY_KEYS: Record<WeekdayToken, MessageKey> = {
  mon: "usual.day.full.mon",
  tue: "usual.day.full.tue",
  wed: "usual.day.full.wed",
  thu: "usual.day.full.thu",
  fri: "usual.day.full.fri",
  sat: "usual.day.full.sat",
  sun: "usual.day.full.sun",
};

function ShelfNameChip({
  item,
  dayLabel,
}: {
  item: ShelfDayItem;
  dayLabel: string | null;
}) {
  return (
    <li data-testid={`shelf-chip-${item.id}`} className={SHELF_NAME_CHIP_CLASS}>
      <span>{item.name}</span>
      {dayLabel ? <span data-testid={`shelf-chip-days-${item.id}`}>{dayLabel}</span> : null}
    </li>
  );
}

function NameList({
  items,
  dayLabelFor,
}: {
  items: ShelfDayItem[];
  dayLabelFor: (item: ShelfDayItem) => string | null;
}) {
  return (
    <ul className="mt-1.5 flex flex-wrap gap-1.5">
      {items.map((item) => (
        <ShelfNameChip key={item.id} item={item} dayLabel={dayLabelFor(item)} />
      ))}
    </ul>
  );
}

/** Read-only steady stack: names in the usual time slots. */
export function ShelfDayView({
  inventory,
  onEdit,
}: {
  inventory: ShelfDayItem[];
  onEdit: () => void;
}) {
  const { t } = useI18n();
  const groups = groupShelfByWhen(inventory);
  const usualCount =
    groups.morning.length + groups.midday.length + groups.evening.length + groups.unset.length;
  const shortLabels = Object.fromEntries(
    WEEKDAY_TOKENS.map((token) => [token, t(SHORT_DAY_KEYS[token])]),
  ) as Record<WeekdayToken, string>;
  const dayLabelFor = (item: ShelfDayItem) => usualDayLabel(item, shortLabels);

  return (
    <div data-testid="shelf-day-view" className="space-y-3">
      <p className="type-body text-fg-secondary">{t("protocols.shelfDayCaption")}</p>
      {usualCount === 0 ? (
        <div className="space-y-2">
          <p className="type-body text-fg-secondary">{t("protocols.shelfDayEmpty")}</p>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-11 items-center text-sm font-medium text-growth-ink underline-offset-2 hover:underline"
          >
            {t("protocols.shelfViewEdit")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {SLOTS.map((slot) => {
            const items = groups[slot.id];
            return (
              <div key={slot.id} data-testid={slot.testId}>
                <p className="text-sm font-semibold text-fg">{t(slot.labelKey)}</p>
                {items.length === 0 ? (
                  <p className="mt-1 type-caption text-fg-muted">{t("protocols.shelfDaySlotEmpty")}</p>
                ) : (
                  <NameList items={items} dayLabelFor={dayLabelFor} />
                )}
              </div>
            );
          })}
          {groups.unset.length > 0 ? (
            <div data-testid="shelf-day-slot-unset">
              <p className="text-sm font-semibold text-fg">{t("usual.when.clear")}</p>
              <NameList items={groups.unset} dayLabelFor={dayLabelFor} />
              <p className="mt-1 type-caption text-fg-muted">{t("protocols.shelfDayUnsetHint")}</p>
            </div>
          ) : null}
          {groups.notUsual.length > 0 ? (
            <p className="type-caption text-fg-muted" data-testid="shelf-day-not-usual">
              {t("protocols.shelfDayNotUsual", {
                names: groups.notUsual.map((item) => item.name).join(", "),
              })}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

/**
 * Read-only schedule by item. Time and days are shown, not edited.
 * A row switches to Edit and focuses that item.
 */
export function ShelfSupplementView({
  inventory,
  onEdit,
  onEditItem,
}: {
  inventory: ShelfDayItem[];
  onEdit: () => void;
  onEditItem: (id: number) => void;
}) {
  const { t } = useI18n();
  const { usual, notUsual } = splitShelfUsual(inventory);
  const shortLabels = Object.fromEntries(
    WEEKDAY_TOKENS.map((token) => [token, t(SHORT_DAY_KEYS[token])]),
  ) as Record<WeekdayToken, string>;

  return (
    <div data-testid="shelf-supplement-view" className="space-y-3">
      <p className="type-body text-fg-secondary" data-testid="shelf-supplement-caption">
        {t("protocols.shelfSupplementCaption")}
      </p>
      {usual.length === 0 ? (
        <div className="space-y-2">
          <p className="type-body text-fg-secondary">{t("protocols.shelfDayEmpty")}</p>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-11 items-center text-sm font-medium text-growth-ink underline-offset-2 hover:underline"
          >
            {t("protocols.shelfViewEdit")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <ul className="space-y-2">
            {usual.map((item) => {
              const when = usualWhenSlot(item);
              const dayLabel = usualDayLabel(item, shortLabels);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    data-testid={`shelf-supplement-row-${item.id}`}
                    onClick={() => onEditItem(item.id)}
                    className="flex min-h-11 w-full flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl border border-border bg-canvas px-3 py-2 text-left"
                  >
                    <span className="min-w-0 flex-1 text-sm font-medium text-fg">{item.name}</span>
                    <span className="text-sm text-fg" data-testid={`shelf-supplement-when-${item.id}`}>
                      {when ? t(WHEN_KEYS[when]) : t("usual.when.clear")}
                    </span>
                    <span className="text-sm text-fg" data-testid={`shelf-supplement-days-${item.id}`}>
                      {dayLabel ?? t("usual.days.every")}
                    </span>
                    <span className="type-caption text-fg-secondary">{t("protocols.shelfViewEdit")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {notUsual.length > 0 ? (
            <p className="type-caption text-fg-muted" data-testid="shelf-supplement-not-usual">
              {t("protocols.shelfDayNotUsual", {
                names: notUsual.map((item) => item.name).join(", "),
              })}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Monday through Sunday. Every-day items repeat. Custom days appear only then. */
export function ShelfWeekView({ inventory }: { inventory: ShelfDayItem[] }) {
  const { t } = useI18n();
  const notUsual = inventory.filter((item) => item.is_usual !== true);

  return (
    <div data-testid="shelf-week-view" className="space-y-3">
      <p className="type-body text-fg-secondary" data-testid="shelf-week-caption">
        {t("protocols.shelfWeekCaption")}
      </p>
      <div className="space-y-4">
        {WEEKDAY_TOKENS.map((token) => {
          const groups = groupShelfForWeekday(inventory, token);
          return (
            <div key={token} data-testid={`shelf-week-day-${token}`} className="space-y-2">
              <p className="text-sm font-semibold text-fg">{t(FULL_DAY_KEYS[token])}</p>
              {SLOTS.map((slot) => {
                const items = groups[slot.id];
                return (
                  <div key={slot.id} data-testid={`shelf-week-${token}-${slot.id}`}>
                    <p className="text-sm font-semibold text-fg">{t(slot.labelKey)}</p>
                    {items.length === 0 ? (
                      <p className="mt-1 type-caption text-fg-muted">{t("protocols.shelfDaySlotEmpty")}</p>
                    ) : (
                      <NameList items={items} dayLabelFor={() => null} />
                    )}
                  </div>
                );
              })}
              {groups.unset.length > 0 ? (
                <div data-testid={`shelf-week-${token}-unset`}>
                  <p className="text-sm font-semibold text-fg">{t("usual.when.clear")}</p>
                  <NameList items={groups.unset} dayLabelFor={() => null} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {notUsual.length > 0 ? (
        <p className="type-caption text-fg-muted" data-testid="shelf-week-not-usual">
          {t("protocols.shelfDayNotUsual", {
            names: notUsual.map((item) => item.name).join(", "),
          })}
        </p>
      ) : null}
    </div>
  );
}
