"use client";

import { useState } from "react";
import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { CHANNEL_NAMES } from "@/lib/bodygraphGeometryV2";
import { displayCenter } from "@/lib/hdCore";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { channelEssayForPerson, useChartVoiceDeepLazy } from "@/lib/essays/chartVoiceDeep";
import { channelCardGuidance, extractChannelPreview } from "@/lib/chartChannelCards";
import {
  CHANNEL_CIRCUIT,
  channelCircuitLabel,
  type ActiveChannelSummary,
  type ChartSelection,
  type CircuitFamily,
} from "@/lib/chartBodygraphInteractive";

export type ChartChannelsSheetProps = {
  activeChannels: ActiveChannelSummary[];
  selection: ChartSelection | null;
  onHighlightChannelOnMap: (next: ChartSelection | null) => void;
  personalityGates: Set<number>;
  designGates: Set<number>;
  personName: string;
  currentChartId: number | null;
  channelExpandRequest: { key: string; seq: number } | null;
  channelMeaning: (gates: number[], name?: string) => string;
};

const CIRCUIT_ORDER: readonly CircuitFamily[] = [
  "individual",
  "integration",
  "tribal",
  "collective",
];

function circuitDotClass(family: CircuitFamily): string {
  if (family === "tribal") return "is-tribal";
  if (family === "collective") return "is-collective";
  return "is-individual";
}

function circuitBadgeClass(family: CircuitFamily): string {
  if (family === "tribal") return "is-tribal";
  if (family === "collective") return "is-collective";
  return "is-individual";
}

export function ChartChannelsSheet({
  activeChannels,
  selection,
  onHighlightChannelOnMap,
  personalityGates,
  designGates,
  personName,
  currentChartId,
  channelExpandRequest,
  channelMeaning,
}: ChartChannelsSheetProps) {
  const { t, locale } = useI18n();
  useChartVoiceDeepLazy(locale);
  const [openChannelKey, setOpenChannelKey] = useState<string | null>(null);
  const [circuitFilter, setCircuitFilter] = useState<"all" | CircuitFamily>("all");
  const personIdentity = `${currentChartId ?? "self"}:${personName}`;
  const [seenPersonIdentity, setSeenPersonIdentity] = useState(personIdentity);
  const [seenExpandSeq, setSeenExpandSeq] = useState(channelExpandRequest?.seq ?? 0);

  if (seenPersonIdentity !== personIdentity) {
    setSeenPersonIdentity(personIdentity);
    setCircuitFilter("all");
    setOpenChannelKey(null);
  }

  if (channelExpandRequest && seenExpandSeq !== channelExpandRequest.seq) {
    setSeenExpandSeq(channelExpandRequest.seq);
    setCircuitFilter("all");
    setOpenChannelKey(channelExpandRequest.key);
  }

  if (activeChannels.length === 0) {
    return (
      <div className="rounded-[18px] border border-border bg-elevated p-4">
        <p className="text-xs font-semibold text-growth">{t("chart.deepDive.noFullChannels")}</p>
        <h3 className="mt-1 text-base font-semibold text-fg">{t("chart.p1.noChannelsTitle")}</h3>
        <p className="mt-1 text-sm text-fg-secondary">
          {personName
            ? t("chart.deepDive.alwaysOnHelp.other", { name: personName })
            : t("chart.deepDive.alwaysOnHelp")}
        </p>
      </div>
    );
  }

  const circuitCounts: Record<CircuitFamily, number> = {
    individual: 0,
    integration: 0,
    tribal: 0,
    collective: 0,
  };
  for (const ch of activeChannels) {
    const fam = CHANNEL_CIRCUIT[ch.key] ?? "individual";
    circuitCounts[fam] += 1;
  }
  const presentCircuits = CIRCUIT_ORDER.filter((fam) => circuitCounts[fam] > 0);
  const showFilters = activeChannels.length >= 4 && presentCircuits.length >= 2;
  const activeFilter: "all" | CircuitFamily =
    showFilters && circuitFilter !== "all" && circuitCounts[circuitFilter] > 0
      ? circuitFilter
      : "all";

  const visibleChannels =
    activeFilter === "all"
      ? activeChannels
      : activeChannels.filter((ch) => (CHANNEL_CIRCUIT[ch.key] ?? "individual") === activeFilter);

  const filterPillCount = 1 + presentCircuits.length;

  const localizedChannelName = (key: string, fallback: string) =>
    locale === "nl" && NL_SOUL_CHANNEL_NAMES[key]
      ? NL_SOUL_CHANNEL_NAMES[key]
      : locale === "es" && ES_SOUL_CHANNEL_NAMES[key]
        ? ES_SOUL_CHANNEL_NAMES[key]
        : fallback || CHANNEL_NAMES[key] || key;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-growth">
          {personName
            ? t("chart.p1.channelsKickerOther", { name: personName })
            : t("chart.p1.channelsKicker")}
        </p>
        <span className="shrink-0 rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-medium text-fg-muted">
          {activeChannels.length === 1
            ? t("chart.p1.synthStatChannelsOne")
            : t("chart.p1.synthStatChannels", { n: activeChannels.length })}
        </span>
      </div>

      {showFilters ? (
        <div
          data-testid="chart-channels-filter"
          role="group"
          aria-label={t("chart.p1.channelsFilterAria")}
          className={`chart-ch-filter-bar${filterPillCount >= 4 ? " is-grid-mobile" : ""}`}
        >
          <button
            type="button"
            data-circuit="all"
            aria-pressed={activeFilter === "all"}
            onClick={() => setCircuitFilter("all")}
            className="chart-ch-filter-pill"
          >
            <span>{t("chart.p1.channelsFilterAll", { n: activeChannels.length })}</span>
          </button>
          {presentCircuits.map((fam) => (
            <button
              key={fam}
              type="button"
              data-circuit={fam}
              aria-pressed={activeFilter === fam}
              onClick={() => setCircuitFilter(fam)}
              className="chart-ch-filter-pill"
            >
              <span
                className={`chart-ch-dot ${circuitDotClass(fam)}`}
                aria-hidden="true"
              />
              <span>
                {channelCircuitLabel(
                  activeChannels.find((c) => (CHANNEL_CIRCUIT[c.key] ?? "individual") === fam)?.key ?? "",
                  locale,
                )}{" "}
                ({circuitCounts[fam]})
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div data-testid="chart-channels-sheet" className="chart-ch-sheet">
        {visibleChannels.map((ch) => {
          const isOpen = openChannelKey === ch.key;
          const isSel = selection?.kind === "channel" && selection.key === ch.key;
          const fam = CHANNEL_CIRCUIT[ch.key] ?? "individual";
          const pHas = personalityGates.has(ch.a) || personalityGates.has(ch.b);
          const dHas = designGates.has(ch.a) || designGates.has(ch.b);
          const ownTag = pHas && dHas ? t("chart.p1.bothLabel") : dHas ? "Design" : "Personality";
          const ownDotCls = pHas && dHas ? "is-both" : dHas ? "is-design" : "is-personality";
          const displayName = localizedChannelName(ch.key, ch.name);
          const essayText = personName
            ? channelEssayForPerson([ch.a, ch.b], ch.name, locale, personName)
            : channelMeaning([ch.a, ch.b], ch.name);
          const stripNames = [
            displayName,
            ch.name,
            CHANNEL_NAMES[ch.key] ?? "",
            NL_SOUL_CHANNEL_NAMES[ch.key] ?? "",
            ES_SOUL_CHANNEL_NAMES[ch.key] ?? "",
          ].filter(Boolean);
          const preview = extractChannelPreview(essayText, stripNames);
          const guidance = channelCardGuidance(ch.key, locale);
          const centersText = ch.centers.map((c) => displayCenter(c, locale)).join(" ↔ ");

          return (
            <div
              key={ch.key}
              data-channel-row={ch.key}
              className={`chart-ch-row${isOpen ? " is-open" : ""}${isSel ? " is-map-selected" : ""}`}
            >
              <button
                type="button"
                data-channel-toggle={ch.key}
                aria-expanded={isOpen}
                onClick={() => setOpenChannelKey(isOpen ? null : ch.key)}
                className="chart-ch-trigger"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="chart-ch-gate-badge">{ch.key}</span>
                    <span className="truncate text-sm font-semibold text-fg">{displayName}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className={`chart-ch-circuit-badge ${circuitBadgeClass(fam)}`}>
                      {channelCircuitLabel(ch.key, locale)}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-fg-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <p className="mt-1.5 text-sm leading-snug text-fg-secondary">
                  {preview.oneLiner}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-fg-muted">
                  <span>{centersText}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`chart-ch-src-dot ${ownDotCls}`} aria-hidden="true" />
                  <span>{ownTag}</span>
                </p>
              </button>

              {isOpen ? (
                <div data-channel-drawer={ch.key} className="chart-ch-drawer">
                  <div className="p-3.5 sm:px-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                      {t("chart.p1.channelsWhatItIs")}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-fg-secondary">
                      {preview.whatItIs}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="chart-ch-cue is-balance">
                        <p className="text-xs font-semibold text-growth">
                          {t("chart.p1.channelsInBalance")}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                          {guidance.inBalance}
                        </p>
                      </div>
                      <div className="chart-ch-cue is-watch">
                        <p className="text-xs font-semibold text-energy-ink">
                          {t("chart.p1.channelsWatchFor")}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-fg-secondary">
                          {guidance.watchFor}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="chart-ch-drawer-footer">
                    <p className="text-xs leading-relaxed text-fg">
                      <strong className="font-semibold text-growth">
                        {t("chart.p1.channelsInPractice")}
                      </strong>{" "}
                      {guidance.inPractice}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-fg-muted">{centersText}</span>
                      <button
                        type="button"
                        data-highlight-ch={ch.key}
                        aria-pressed={isSel}
                        onClick={() =>
                          onHighlightChannelOnMap(
                            isSel ? null : { kind: "channel", key: ch.key, a: ch.a, b: ch.b },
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
