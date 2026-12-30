"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { api, type ExperimentPatterns, type ProtocolCompletionRow } from "@/lib/api";
import { displayCenter } from "@/lib/hdCore";
import {
  eveningCloseDisplay,
  isEveningCloseCompletion,
} from "@/lib/eveningSignatureClose";
import { useI18n } from "@/lib/i18n";
import { localizeProtocolText } from "@/lib/protocolNl";
import { formatProtocolNoteKey } from "@/lib/protocolsBlueprint";
import {
  filterHistoryRows,
  groupHistoryByWeek,
  historyWeekHeading,
  includeJustEndedWeek,
  isTodayKitItemId,
  priorHistoryRange,
  summarizeWeekReflections,
  type HistoryItem,
  type HistoryScope,
  type HistorySourceRow,
  type HistoryWeekGroup,
} from "@/lib/earlierWeeksHistory";
import {
  formatReflectionCounts,
  REFLECTION_PATTERN_THRESHOLD,
  reflectionLabelKey,
} from "@/lib/moveReflection";
import { buildPatternLine, buildPatternNoteMeta } from "@/lib/yourPatterns";
import {
  formatWeekDayLabel,
  loadDayCompletions,
  mergeServerCompletions,
  pendingItemIdsForDay,
  resolveProtocolsTz,
  saveDayCompletions,
  weekDayKeysInZone,
  type DayCompletions,
} from "@/lib/protocolCompletions";

type Props = {
  testId: "today-history" | "week-history";
  userId: number;
  chartId: number;
  timeZone?: string | null;
  scope: HistoryScope;
  includeEveningClose?: boolean;
  /**
   * When set, an outer control owns open/closed: the list renders as a plain region
   * with no inner summary, so one control opens and closes it.
   */
  open?: boolean;
  /** DOM id for the controlled region (pair with the outer control's aria-controls). */
  regionId?: string;
  /** Total reflections logged in the active 90-day experiment window (Today scope). */
  totalReflections?: number;
};

function rowsFromDayMap(day: string, map: DayCompletions): HistorySourceRow[] {
  return Object.entries(map).map(([id, item]) => ({
    item_id: id,
    day,
    kind: item.kind,
    label: item.label,
    done: item.done,
    note: item.note,
    reflection: item.reflection,
  }));
}

function collectWindowRows(args: {
  userId: number;
  chartId: number;
  from: string;
  to: string;
  weekKeys: string[];
  currentWeekKeys: ReadonlySet<string>;
  serverItems: ProtocolCompletionRow[];
  persist: boolean;
}): HistorySourceRow[] {
  const byDay = new Map<string, ProtocolCompletionRow[]>();
  for (const row of args.serverItems) {
    if (!row.day) continue;
    const list = byDay.get(row.day) || [];
    list.push(row);
    byDay.set(row.day, list);
  }
  const days = Array.from(new Set<string>([...args.weekKeys, ...Array.from(byDay.keys())]));
  const rows: HistorySourceRow[] = [];
  for (const day of days) {
    if (day < args.from || day > args.to) continue;
    if (args.currentWeekKeys.has(day)) continue;
    const base = loadDayCompletions(args.userId, args.chartId, day);
    const merged = mergeServerCompletions(
      base,
      byDay.get(day) || [],
      pendingItemIdsForDay(args.userId, args.chartId, day)
    );
    if (args.persist) saveDayCompletions(args.userId, args.chartId, day, merged);
    rows.push(...rowsFromDayMap(day, merged));
  }
  return rows;
}

const EarlierWeeksHistory = forwardRef(function EarlierWeeksHistory(
  {
    testId,
    userId,
    chartId,
    timeZone,
    scope,
    includeEveningClose = true,
    open,
    regionId,
    totalReflections,
  }: Props,
  ref: Ref<HTMLElement>
) {
  const { t, locale } = useI18n();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [weeks, setWeeks] = useState<HistoryWeekGroup[]>([]);
  const [patternsPayload, setPatternsPayload] = useState<ExperimentPatterns | null>(null);
  const [patternsStatus, setPatternsStatus] = useState<"idle" | "ready" | "failed">("idle");
  const isControlled = open !== undefined;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const shouldLoad = isControlled ? Boolean(open) : detailsOpen;
  const loadGenRef = useRef(0);

  const load = useCallback(async () => {
    const gen = ++loadGenRef.current;
    const range = priorHistoryRange(timeZone);
    const weeksForScope = (items: HistoryItem[]) => {
      const grouped = groupHistoryByWeek(items);
      if (scope !== "today") return grouped;
      return includeJustEndedWeek(grouped, range.weeks);
    };
    const currentWeekKeys = new Set(weekDayKeysInZone(resolveProtocolsTz(timeZone)));
    const weekKeys = range.weeks.flat();
    const localRows = collectWindowRows({
      userId,
      chartId,
      from: range.from,
      to: range.to,
      weekKeys,
      currentWeekKeys,
      serverItems: [],
      persist: false,
    });
    const localWeeks = weeksForScope(
      filterHistoryRows(localRows, {
        scope,
        includeEveningClose,
        from: range.from,
        to: range.to,
      })
    );
    if (localWeeks.length > 0) setWeeks(localWeeks);
    setStatus("loading");
    const patternsTask =
      scope === "today"
        ? api.getExperimentPatterns(userId, chartId).then(
            (payload) => {
              if (gen !== loadGenRef.current) return;
              setPatternsPayload(payload);
              setPatternsStatus("ready");
            },
            () => {
              if (gen !== loadGenRef.current) return;
              setPatternsPayload(null);
              setPatternsStatus("failed");
            }
          )
        : Promise.resolve().then(() => {
            if (gen !== loadGenRef.current) return;
            setPatternsPayload(null);
            setPatternsStatus("idle");
          });
    if (scope === "today") {
      setPatternsPayload(null);
      setPatternsStatus("idle");
    }
    try {
      const res = await api.listProtocolCompletions(userId, chartId, {
        from: range.from,
        to: range.to,
      });
      if (gen !== loadGenRef.current) return;
      const mergedRows = collectWindowRows({
        userId,
        chartId,
        from: range.from,
        to: range.to,
        weekKeys,
        currentWeekKeys,
        serverItems: res.items || [],
        persist: true,
      });
      setWeeks(
        weeksForScope(
          filterHistoryRows(mergedRows, {
            scope,
            includeEveningClose,
            from: range.from,
            to: range.to,
          })
        )
      );
      setStatus("ready");
    } catch {
      if (gen !== loadGenRef.current) return;
      setWeeks(localWeeks);
      setStatus("error");
    }
    await patternsTask;
  }, [userId, chartId, timeZone, scope, includeEveningClose]);

  useEffect(() => {
    if (!shouldLoad) return;
    void load();
    return () => {
      loadGenRef.current += 1;
    };
  }, [shouldLoad, load]);
  const reflectionTotal = typeof totalReflections === "number" ? totalReflections : 0;
  const patternLines =
    patternsPayload?.patterns
      .map((pattern) => {
        const line = buildPatternLine(pattern, t, displayCenter);
        return line ? { pattern, line } : null;
      })
      .filter((row): row is { pattern: ExperimentPatterns["patterns"][number]; line: string } => row != null) || [];
  const patternNotes = patternsPayload?.notes || [];
  const showPatternsBlock =
    scope === "today" &&
    patternsStatus === "ready" &&
    (patternLines.length > 0 || patternNotes.length > 0);
  const body = (
    <div className={isControlled ? "" : "mt-2"}>
      {showPatternsBlock ? (
        <div className="mb-3" data-testid="today-history-patterns">
          {patternLines.length > 0 ? (
            <div>
              <h3 className="type-caption font-medium text-fg-secondary">
                {t("history.patterns.title")}
              </h3>
              <ul className="mt-1 space-y-1">
                {patternLines.map(({ pattern, line }) => (
                  <li
                    key={`${pattern.kind}:${pattern.moment || ""}:${pattern.center || ""}`}
                    className="type-body text-fg"
                    data-testid="today-history-pattern-line"
                    data-kind={pattern.kind}
                  >
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {patternNotes.length > 0 ? (
            <div className={patternLines.length > 0 ? "mt-2.5" : undefined}>
              <h3 className="type-caption font-medium text-fg-secondary">
                {t("history.patterns.notesTitle")}
              </h3>
              <ul className="mt-1 space-y-1">
                {patternNotes.map((note) => {
                  const meta = buildPatternNoteMeta(note, locale, t, displayCenter);
                  return (
                    <li
                      key={`${note.day}:${note.note}`}
                      className="min-w-0"
                      data-testid="today-history-pattern-note"
                    >
                      {meta ? (
                        <p className="type-caption text-fg-muted break-words">{meta}</p>
                      ) : null}
                      <p className="type-caption italic text-fg-secondary break-words">
                        {note.note}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
      {scope === "today" && reflectionTotal > 0 ? (
        <p
          className="mb-2.5 type-caption text-fg-secondary"
          data-testid={
            reflectionTotal < REFLECTION_PATTERN_THRESHOLD
              ? `${testId}-reflection-progress`
              : `${testId}-reflection-ready`
          }
        >
          {reflectionTotal < REFLECTION_PATTERN_THRESHOLD
            ? t("history.reflectionProgress", {
                count: reflectionTotal,
                target: REFLECTION_PATTERN_THRESHOLD,
              })
            : t("history.reflectionReady", { count: reflectionTotal })}
        </p>
      ) : null}
      {status === "loading" && weeks.length === 0 ? (
        <p className="type-body text-fg-secondary" data-testid={`${testId}-wait`}>
          {t("history.waiting")}
        </p>
      ) : null}
      {status === "error" ? (
        <div
          className="mb-2 flex flex-wrap items-center gap-2"
          data-testid={`${testId}-error`}
        >
          <p className="type-body text-fg-secondary">{t("history.error")}</p>
          <button
            type="button"
            data-testid={`${testId}-retry`}
            onClick={() => void load()}
            className="type-caption text-fg underline-offset-2 hover:underline"
          >
            {t("history.retry")}
          </button>
        </div>
      ) : null}
      {status === "ready" && weeks.length === 0 ? (
        <p className="type-body text-fg-secondary" data-testid={`${testId}-empty`}>
          {t("history.empty")}
        </p>
      ) : null}
      {weeks.length > 0 ? (
        <div className="space-y-3" data-testid={`${testId}-list`}>
          {weeks.map((week) => {
            const weekSummary =
              scope === "today" ? summarizeWeekReflections(week) : null;
            const weekSummaryText = weekSummary
              ? formatReflectionCounts(weekSummary.aligned, weekSummary.stretched, t)
              : null;
            return (
            <section key={week.weekStart} data-testid={`${testId}-week`} data-week={week.weekStart}>
              <h3 className="type-caption font-medium text-fg-secondary">
                {historyWeekHeading(week.weekKeys, locale)}
                {weekSummaryText ? (
                  <span
                    className="font-normal text-fg-muted"
                    data-testid={`${testId}-week-reflections`}
                  >
                    {" "}
                    · {weekSummaryText}
                  </span>
                ) : null}
              </h3>
              {week.days.length === 0 && scope === "today" ? (
                <p
                  className="mt-1.5 type-body text-fg-secondary"
                  data-testid={`${testId}-week-empty`}
                >
                  {t("history.noMoveThisWeek")}
                </p>
              ) : (
              <ul className="mt-1.5 space-y-1.5">
                {week.days.map((day) =>
                  day.items.map((item) => {
                    const evening = isEveningCloseCompletion({
                      itemId: item.id,
                      kind: item.kind,
                    });
                    const display = evening ? eveningCloseDisplay(item.label) : null;
                    const title = display ? t(display.titleKey) : localizeProtocolText(locale, item.label);
                    const answer =
                      display?.answerKey != null ? t(display.answerKey) : null;
                    return (
                      <li
                        key={`${day.day}:${item.id}`}
                        className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm text-fg-secondary"
                        data-testid={`${testId}-item`}
                        data-day={day.day}
                        data-item={item.id}
                        data-kind={item.kind}
                      >
                        <span className="shrink-0 type-caption font-medium text-fg-secondary">
                          {formatWeekDayLabel(day.day, locale)}
                        </span>
                        <span className={item.kind === "baseline" ? "text-fg-muted" : "text-fg"}>
                          {title}
                        </span>
                        {answer ? (
                          <span className="text-fg">{answer}</span>
                        ) : null}
                        {item.kind === "baseline" ? (
                          <span className="rounded-full bg-sunken px-1.5 py-0.5 type-caption text-fg-secondary">
                            {t("protocols.week.pillBaseline")}
                          </span>
                        ) : null}
                        {item.kind === "kit" || isTodayKitItemId(item.id) ? (
                          <span className="rounded-full bg-sunken px-1.5 py-0.5 type-caption text-fg-secondary">
                            {t("protocols.week.pillKit")}
                          </span>
                        ) : null}
                        {item.reflection ? (
                          <span
                            data-testid={`${testId}-reflection`}
                            className={`rounded-full border px-2 py-0.5 type-caption ${
                              item.reflection === "aligned"
                                ? "border-growth bg-growth-soft text-growth-ink"
                                : "border-energy bg-energy-soft text-energy-ink"
                            }`}
                          >
                            {t(reflectionLabelKey(item.reflection))}
                          </span>
                        ) : null}
                        {item.note ? (() => {
                          const noteKey = formatProtocolNoteKey(item.note);
                          const pillClass =
                            item.note === "good"
                              ? "border-growth bg-growth-soft text-growth-ink"
                              : item.note === "too_much"
                                ? "border-energy bg-energy-soft text-energy-ink"
                                : "border-border bg-sunken text-fg-secondary";
                          return (
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${pillClass}`}
                            >
                              {noteKey ? t(noteKey) : item.note}
                            </span>
                          );
                        })() : null}
                      </li>
                    );
                  })
                )}
              </ul>
              )}
            </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );

  if (isControlled) {
    return (
      <section
        ref={ref}
        id={regionId}
        aria-label={t("history.earlierWeeks")}
        hidden={!open}
        className="rounded-xl border border-border bg-canvas px-3 py-2.5"
        data-testid={testId}
      >
        {body}
      </section>
    );
  }

  return (
    <details
      ref={ref as Ref<HTMLDetailsElement>}
      className="scroll-mt-[calc(var(--app-header-h,4.5rem)+0.75rem)] rounded-xl border border-border bg-canvas px-3 py-2.5"
      data-testid={testId}
      onToggle={(e) => setDetailsOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer list-none type-caption text-fg-secondary marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="underline-offset-2 hover:underline">{t("history.earlierWeeks")}</span>
      </summary>
      {body}
    </details>
  );
});

export default EarlierWeeksHistory;
