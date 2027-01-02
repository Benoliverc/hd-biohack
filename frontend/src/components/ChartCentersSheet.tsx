"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { SavedChartRow } from "@/lib/api";
import { DeepDiveEssayBody } from "@/components/DeepDiveEssayBody";
import { displayCenter, type CenterKey, type DisplayLocale } from "@/lib/hdCore";
import { openCenterQuestionKey, openCenterQuestionOtherKey } from "@/lib/openCenterQuestions";
import { pickKeyOpenCenter } from "@/lib/chartSynthesisCopy";
import { snapshotCenterOtherTip } from "@/lib/essays/snapshotOtherPersonCopy";
import { centerInspectorCopy } from "@/lib/essays/chartVoiceInspector";
import { deepDiveDefinedCenterCopy, useChartVoiceDeepLazy } from "@/lib/essays/chartVoiceDeep";
import { findCircleCenterDefiners, openCenterContrast } from "@/lib/chartCircleBridge";
import { centerCardGuidance } from "@/lib/chartCenterCards";
import { crossGateMeaning } from "@/lib/incarnationCrossGateMeanings";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import {
  CENTER_GATES,
  CENTER_READING_ORDER,
  CHANNEL_NAMES,
  GATE_TO_CENTER,
  centerFamily,
  normCenter,
} from "@/lib/bodygraphGeometryV2";
import type { ActiveChannelSummary, ChartSelection } from "@/lib/chartBodygraphInteractive";

export type ChartCentersSheetProps = {
  centerFilter: "all" | "defined" | "open";
  onCenterFilterChange: (next: "all" | "defined" | "open") => void;
  definedCenters: string[];
  activeChannels: ActiveChannelSummary[];
  activatedGates: Set<number>;
  selection: ChartSelection | null;
  onSelect: (next: ChartSelection | null) => void;
  onHighlightCenterOnMap: (next: ChartSelection | null) => void;
  savedPeople: readonly SavedChartRow[];
  currentChartId: number | null;
  personName: string;
  centerExpandRequest: { center: CenterKey; seq: number } | null;
  CENTER_COPY: Record<CenterKey, { defined: string; open: string; bodyHint?: string }>;
};

export function ChartCentersSheet({
  centerFilter,
  onCenterFilterChange,
  definedCenters,
  activeChannels,
  activatedGates,
  selection,
  onSelect,
  onHighlightCenterOnMap,
  savedPeople,
  currentChartId,
  personName,
  centerExpandRequest,
  CENTER_COPY,
}: ChartCentersSheetProps) {
  const { t, locale } = useI18n();
  useChartVoiceDeepLazy(locale);
  const initialOpen = () => pickKeyOpenCenter(definedCenters) ?? CENTER_READING_ORDER[0];
  const [openCenterKey, setOpenCenterKey] = useState<CenterKey | null>(initialOpen);
  const [expandedFullGuide, setExpandedFullGuide] = useState<Record<string, boolean>>({});
  const personIdentity = `${currentChartId ?? "self"}:${personName}`;
  const [seenPersonIdentity, setSeenPersonIdentity] = useState(personIdentity);
  const lastExpandSeqRef = useRef(centerExpandRequest?.seq ?? 0);

  if (seenPersonIdentity !== personIdentity) {
    setSeenPersonIdentity(personIdentity);
    setOpenCenterKey(pickKeyOpenCenter(definedCenters) ?? CENTER_READING_ORDER[0]);
    setExpandedFullGuide({});
  }

  useEffect(() => {
    if (!centerExpandRequest || lastExpandSeqRef.current === centerExpandRequest.seq) return;
    lastExpandSeqRef.current = centerExpandRequest.seq;
    setOpenCenterKey(centerExpandRequest.center);
    const reqDefined = new Set(definedCenters.map(normCenter)).has(centerExpandRequest.center);
    if (
      (centerFilter === "defined" && !reqDefined) ||
      (centerFilter === "open" && reqDefined)
    ) {
      onCenterFilterChange("all");
    }
  }, [centerExpandRequest, centerFilter, definedCenters, onCenterFilterChange]);

  const definedSet = new Set(definedCenters.map(normCenter));
  const defCount = CENTER_READING_ORDER.filter((ck) => definedSet.has(ck)).length;
  const openCount = 9 - defCount;

  const visibleCenters = CENTER_READING_ORDER.filter((ck) => {
    const isDef = definedSet.has(ck);
    if (centerFilter === "defined") return isDef;
    if (centerFilter === "open") return !isDef;
    return true;
  });

  const loc: DisplayLocale = locale;
  const localizedChannelName = (key: string, fallback: string) =>
    loc === "es" && ES_SOUL_CHANNEL_NAMES[key]
      ? ES_SOUL_CHANNEL_NAMES[key]
      : loc === "nl" && NL_SOUL_CHANNEL_NAMES[key]
        ? NL_SOUL_CHANNEL_NAMES[key]
        : fallback || CHANNEL_NAMES[key] || key;

  const dotClass = (ck: CenterKey, isDef: boolean): string => {
    if (!isDef) return "is-open";
    const fam = centerFamily(ck);
    if (fam === "clay") return "is-clay";
    if (fam === "sand") return "is-sand";
    return "is-sage";
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-growth">
          {personName
            ? t("chart.p1.centersKickerOther", { name: personName })
            : t("chart.p1.centersKicker")}
        </p>
        <span className="shrink-0 rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-medium text-fg-muted">
          {t("chart.p1.synthStatCenters", { def: defCount, open: openCount })}
        </span>
      </div>

      <div
        data-testid="chart-centers-filter"
        role="group"
        aria-label={t("chart.p1.tabCenters")}
        className="chart-ch-filter-bar"
      >
        <button
          type="button"
          aria-pressed={centerFilter === "all"}
          onClick={() => onCenterFilterChange("all")}
          className="chart-ch-filter-pill"
        >
          <span>{t("chart.p1.filterAll")}</span>
        </button>
        <button
          type="button"
          aria-pressed={centerFilter === "defined"}
          onClick={() => onCenterFilterChange("defined")}
          className="chart-ch-filter-pill"
        >
          <span className="chart-ch-dot is-individual" aria-hidden="true" />
          <span>{t("chart.p1.filterDefined", { n: defCount })}</span>
        </button>
        <button
          type="button"
          aria-pressed={centerFilter === "open"}
          onClick={() => onCenterFilterChange("open")}
          className="chart-ch-filter-pill"
        >
          <span className="chart-ctr-filter-ring" aria-hidden="true" />
          <span>{t("chart.p1.filterOpen", { n: openCount })}</span>
        </button>
      </div>

      <div data-testid="chart-centers-sheet" className="chart-ch-sheet">
        {visibleCenters.map((ck) => {
          const isDef = definedSet.has(ck);
          const isOpen = openCenterKey === ck;
          const isSel = selection?.kind === "center" && selection.center === ck;
          const copy = personName
            ? centerInspectorCopy(ck, locale, personName) ?? CENTER_COPY[ck]
            : CENTER_COPY[ck];
          const guidance = centerCardGuidance(ck, locale);
          const otherOpenTip = !isDef && personName ? snapshotCenterOtherTip(ck, locale, personName) : null;
          const oneLiner = otherOpenTip || (isDef ? copy?.defined : copy?.open) || "";
          const activeHere = (CENTER_GATES[ck] || []).filter((g) => activatedGates.has(g));
          const gCount = activeHere.length;
          const chHere = activeChannels.filter(
            (c) => GATE_TO_CENTER[c.a] === ck || GATE_TO_CENTER[c.b] === ck,
          );
          const openQKey = !isDef
            ? personName
              ? openCenterQuestionOtherKey(ck)
              : openCenterQuestionKey(ck)
            : null;
          const openQuestion = openQKey
            ? personName
              ? t(openQKey, { name: personName })
              : t(openQKey)
            : null;
          const contrast = !isDef ? openCenterContrast(ck, locale) : null;
          const circleDefiners =
            !isDef && savedPeople.length > 0
              ? findCircleCenterDefiners({
                  center: ck,
                  currentChartId,
                  savedPeople,
                  personFallback: t("chart.people.personFallback"),
                  youLabel: t("chart.people.youLabel"),
                })
              : [];
          const selfDefinesForOther = Boolean(personName && circleDefiners.some((h) => h.isSelf));
          const friendDefiners = circleDefiners.filter((h) => !h.isSelf);
          const fullOpen = Boolean(expandedFullGuide[ck]);

          return (
            <div
              key={ck}
              data-center-row={ck}
              className={`chart-ch-row${isOpen ? " is-open" : ""}${isSel ? " is-map-selected" : ""}`}
            >
              <button
                type="button"
                data-center-toggle={ck}
                aria-expanded={isOpen}
                onClick={() => setOpenCenterKey(isOpen ? null : ck)}
                className="chart-ch-trigger"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`chart-ctr-dot ${dotClass(ck, isDef)}`} aria-hidden="true" />
                    <span className="truncate text-sm font-semibold text-fg">
                      {displayCenter(ck, locale)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`chart-ch-circuit-badge ${isDef ? "is-individual" : "is-open-center"}`}
                    >
                      {isDef ? t("chart.p1.centerDefinedBadge") : t("chart.p1.centerOpenBadge")}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-fg-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <p className="mt-1.5 text-sm leading-snug text-fg-secondary">
                  {oneLiner}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-fg-muted">
                  <span>
                    {gCount === 1
                      ? t("chart.p1.activeGatesCountOne")
                      : t("chart.p1.activeGatesCount", { n: gCount })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{guidance.theme}</span>
                  {!isDef && circleDefiners.length > 0 ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-growth">
                        {selfDefinesForOther
                          ? t("chart.p1.definedByYouShort")
                          : circleDefiners[0].name}
                      </span>
                    </>
                  ) : null}
                </p>
              </button>

              {isOpen ? (
                <div data-center-drawer={ck} className="chart-ch-drawer">
                  <div className="space-y-3 p-3.5 sm:px-4">
                    {!isDef ? (
                      <>
                        {openQuestion ? (
                          <div className="chart-checkin-box space-y-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                              {personName
                                ? t("chart.p1.notSelfCheckInOther", { name: personName })
                                : t("chart.p1.notSelfCheckIn")}
                            </p>
                            <p className="chart-checkin-quote display-serif">
                              &ldquo;{openQuestion}&rdquo;
                            </p>
                          </div>
                        ) : null}

                        {contrast ? (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="chart-ch-cue is-balance">
                              <p className="text-xs font-semibold text-growth">
                                {t("chart.p1.whenGrounded")}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                                {contrast.grounded}
                              </p>
                            </div>
                            <div className="chart-ch-cue is-watch">
                              <p className="text-xs font-semibold text-energy-ink">
                                {t("chart.p1.whenAmplified")}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                                {contrast.amplified}
                              </p>
                            </div>
                          </div>
                        ) : null}

                        {selfDefinesForOther ? (
                          <div className="rounded-xl border border-growth bg-growth-soft px-3 py-2 text-xs text-growth-ink">
                            <span className="font-semibold">{t("chart.p1.definedByYou")}</span>{" "}
                            {t("chart.p1.definedByYouBody", {
                              name: personName,
                              center: displayCenter(ck, locale),
                            })}
                          </div>
                        ) : friendDefiners.length > 0 ? (
                          <div className="rounded-xl border border-border bg-sunken px-3 py-2 text-xs text-fg-secondary">
                            {t("chart.p1.definedInCircle")}{" "}
                            <strong className="text-fg">
                              {friendDefiners.map((h) => h.name).join(", ")}
                            </strong>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                            {t("chart.p1.channelsWhatItIs")}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-fg-secondary">
                            {copy?.defined}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="chart-ch-cue is-balance">
                            <p className="text-xs font-semibold text-growth">
                              {t("chart.p1.channelsInBalance")}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                              {guidance.defined.inBalance}
                            </p>
                          </div>
                          <div className="chart-ch-cue is-watch">
                            <p className="text-xs font-semibold text-energy-ink">
                              {t("chart.p1.channelsWatchFor")}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                              {guidance.defined.watchFor}
                            </p>
                          </div>
                        </div>
                      </>
                    )}

                    {chHere.length > 0 || activeHere.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {chHere.map((ch) => (
                          <button
                            key={ch.key}
                            type="button"
                            onClick={() =>
                              onSelect({ kind: "channel", key: ch.key, a: ch.a, b: ch.b })
                            }
                            className="rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink transition hover:opacity-90"
                          >
                            {ch.key} {localizedChannelName(ch.key, ch.name)}
                          </button>
                        ))}
                        {activeHere.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => onSelect({ kind: "gate", gate: g })}
                            className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg transition hover:border-growth"
                          >
                            {g} · {crossGateMeaning(g).shortName}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {copy?.bodyHint ? (
                      <p className="text-xs leading-snug text-fg-muted">
                        {t("chart.deepDive.bodyHint", { hint: copy.bodyHint })}
                      </p>
                    ) : null}

                    {isDef ? (
                      <div>
                        <button
                          type="button"
                          aria-expanded={fullOpen}
                          onClick={() =>
                            setExpandedFullGuide((prev) => ({ ...prev, [ck]: !prev[ck] }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-growth hover:underline"
                        >
                          <span>
                            {fullOpen ? t("chart.p1.hideEssay") : t("chart.p1.readFullEssay")}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${fullOpen ? "rotate-180" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                        {fullOpen ? (
                          <div className="mt-2.5 border-t border-border pt-2.5 text-sm leading-relaxed text-fg-secondary">
                            <DeepDiveEssayBody
                              text={deepDiveDefinedCenterCopy(ck, locale, personName || undefined)}
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="chart-ch-drawer-footer">
                    <p className="text-xs leading-relaxed text-fg">
                      <strong className="font-semibold text-growth">
                        {t("chart.p1.channelsInPractice")}
                      </strong>{" "}
                      {isDef ? guidance.defined.inPractice : guidance.open.inPractice}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-fg-muted">{guidance.theme}</span>
                      <button
                        type="button"
                        data-highlight-center={ck}
                        aria-pressed={isSel}
                        onClick={() =>
                          onHighlightCenterOnMap(
                            isSel ? null : { kind: "center", center: ck },
                          )
                        }
                        className={`chart-ch-map-btn${isSel ? " is-active" : ""}`}
                      >
                        {isSel ? (
                          <>
                            <span>{t("chart.p1.channelsShowingOnMap")}</span>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            <span>{t("chart.p1.channelsHighlightOnMap")}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
