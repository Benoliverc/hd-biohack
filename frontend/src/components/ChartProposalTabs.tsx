"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useHdCopyLazy } from "@/lib/essays/useHdCopyLazy";
import { DeepDiveEssayBody } from "@/components/DeepDiveEssayBody";
import { MindStyleSection } from "@/components/MindStyleSection";
import LiteracyCoach from "@/components/LiteracyCoach";
import { profilePresentation } from "@/lib/profilePresentation";
import { displayCenter, type CenterKey } from "@/lib/hdCore";
import { openCenterQuestionKey, openCenterQuestionOtherKey } from "@/lib/openCenterQuestions";
import { buildChartSynthesis } from "@/lib/chartSynthesisCopy";
import {
  snapshotDefinitionCopy,
  snapshotDefinitionOtherCopy,
  snapshotStrategyCopy,
  snapshotStrategyOtherCopy,
  needsEmotionalRespondConnector,
  SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR,
  SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR_OTHER,
} from "@/lib/essays/snapshotShortCopy";
import {
  snapshotAuthorityOtherPlain,
  snapshotCenterOtherTip,
} from "@/lib/essays/snapshotOtherPersonCopy";
import { snapshotProfileLine } from "@/lib/essays/snapshotProfileVoice";
import {
  channelEssayForPerson,
  deepDiveDefinedCenterCopy,
  deepDiveDefinitionCopy,
  deepDiveProfileLearnMore,
} from "@/lib/essays/chartVoiceDeep";
import { deepDiveAuthorityCopy, deepDiveStrategyCopy } from "@/lib/essays/deepDiveStrategyAuthorityCopy";
import { deepDiveTypeSections } from "@/lib/essays/deepDiveTypeCopy";
import { joiningGateDeepDiveCopy, type JoiningGateSpec } from "@/lib/essays/joiningGateDeepDive";
import { deepDiveIncarnationCrossEssay } from "@/lib/essays/deepDiveIncarnationCrossPack";
import {
  digestionLiteracy,
  incarnationCrossDeepDiveParagraphs,
  incarnationCrossLiteracy,
  motivationLiteracy,
  perspectiveLiteracy,
  snapshotVariableCaveat,
  snapshotVariableValue,
} from "@/lib/chartLiteracyCopy";
import {
  isDigestionName,
  isMotivationName,
  isPerspectiveName,
  type VariableArrows,
} from "@/lib/chartVariables";
import {
  isEnvironmentName,
  SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT,
  snapshotEnvironmentCopy,
  snapshotEnvironmentValue,
} from "@/lib/essays/snapshotEnvironmentCopy";
import { crossGateLabel, readIncarnationCross } from "@/lib/incarnationCross";
import { crossGateMeaning } from "@/lib/incarnationCrossGateMeanings";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import {
  CENTER_GATES,
  CENTER_READING_ORDER,
  CHANNEL_NAMES,
  GATE_TO_CENTER,
  HD_PLANET_ORDER,
  PLANET_GLYPH,
  definitionAreas,
  joiningGates,
  normCenter,
  type GraphChannel,
} from "@/lib/bodygraphGeometryV2";
import type { SavedChartRow } from "@/lib/api";
import { findCircleGateBridges } from "@/lib/chartCircleBridge";
import {
  PLANET_META,
  channelCircuitLabel,
  type ActiveChannelSummary,
  type ChartSelection,
  type ChartTab,
  type VariableKey,
} from "@/lib/chartBodygraphInteractive";

type Activation = Record<string, unknown>;

export type ChartProposalTabsProps = {
  tab: ChartTab;
  onTabChange: (next: ChartTab) => void;
  centerFilter?: "all" | "defined" | "open";
  onCenterFilterChange?: (next: "all" | "defined" | "open") => void;
  onActivateVariablesLayer?: () => void;
  savedPeople?: readonly SavedChartRow[];
  currentChartId?: number | null;
  selection: ChartSelection | null;
  onSelect: (next: ChartSelection | null) => void;
  chart: Record<string, unknown>;
  personality: Activation[];
  design: Activation[];
  definedCenters: string[];
  activeChannels: ActiveChannelSummary[];
  hangingGates: Array<{ held?: number; missing?: number; channel?: string }>;
  activatedGates: Set<number>;
  personalityGates: Set<number>;
  designGates: Set<number>;
  typeKey: string;
  profileStr: string;
  strategyStr: string;
  authorityStr: string;
  definitionStr: string;
  personName?: string;
  variableArrows?: VariableArrows;
  timeUnknown: boolean;
  compareTypesSlot?: ReactNode;
  typeEssayExpandToken?: number;
  defEssayExpandToken?: number;
  centerExpandRequest?: { center: CenterKey; seq: number } | null;
  channelExpandRequest?: { key: string; seq: number } | null;
  liveSkyGateSet?: Set<number>;
  liveSkyBridgeCount?: number;
  onActivateSkyLens?: () => void;
  mindStyleEnabled: boolean;
  mindStyleChartId: number | null;
  onCoachJump: (targetId: string, domain?: "core" | "centers" | "channels" | "planets") => void;
};

function readGateLineText(rows: Activation[], planet: string): string {
  const row = rows.find((r) => String(r.planet || "") === planet);
  if (!row) return "-";
  const label = String(row.label ?? "");
  if (label.includes(".")) return label;
  const g = Number(row.gate);
  const l = Number(row.line);
  if (!Number.isFinite(g) || g <= 0) return "-";
  return Number.isFinite(l) && l > 0 ? `${g}.${l}` : String(g);
}

function ExpandButton({
  open,
  onClick,
  children,
}: {
  open: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-growth hover:underline"
    >
      <span>{children ?? (open ? t("chart.p1.hideEssay") : t("chart.p1.readFullEssay"))}</span>
      <ChevronDown
        className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        aria-hidden="true"
      />
    </button>
  );
}

export function ChartProposalTabs({
  tab,
  onTabChange,
  centerFilter: controlledCenterFilter,
  onCenterFilterChange,
  onActivateVariablesLayer,
  savedPeople = [],
  currentChartId = null,
  selection,
  onSelect,
  chart,
  personality,
  design,
  definedCenters,
  activeChannels,
  hangingGates,
  activatedGates,
  personalityGates,
  designGates,
  typeKey,
  profileStr,
  strategyStr,
  authorityStr,
  definitionStr,
  personName = "",
  variableArrows,
  timeUnknown,
  compareTypesSlot,
  typeEssayExpandToken = 0,
  defEssayExpandToken = 0,
  centerExpandRequest = null,
  channelExpandRequest = null,
  liveSkyGateSet,
  liveSkyBridgeCount = 0,
  onActivateSkyLens,
  mindStyleEnabled,
  mindStyleChartId,
  onCoachJump,
}: ChartProposalTabsProps) {
  const { t, locale } = useI18n();
  const {
    CENTER_COPY,
    AUTHORITY_PLAIN,
    AUTHORITY_COPY,
    DEFINITION_COPY,
    profileLearnMore,
    channelMeaning,
  } = useHdCopyLazy();

  const [internalCenterFilter, setInternalCenterFilter] = useState<"all" | "defined" | "open">("all");
  const centerFilter = controlledCenterFilter ?? internalCenterFilter;
  const setCenterFilter = (next: "all" | "defined" | "open") => {
    if (controlledCenterFilter === undefined) setInternalCenterFilter(next);
    onCenterFilterChange?.(next);
  };
  const [expandedEssays, setExpandedEssays] = useState<Record<string, boolean>>({});
  const [seenExpandToken, setSeenExpandToken] = useState(typeEssayExpandToken);
  const [seenDefExpandToken, setSeenDefExpandToken] = useState(defEssayExpandToken);
  const [seenCenterExpandSeq, setSeenCenterExpandSeq] = useState(centerExpandRequest?.seq ?? 0);
  const [seenChannelExpandSeq, setSeenChannelExpandSeq] = useState(channelExpandRequest?.seq ?? 0);
  const [compareOpen, setCompareOpen] = useState(false);
  const [showAllPlanets, setShowAllPlanets] = useState(false);

  if (seenExpandToken !== typeEssayExpandToken) {
    setSeenExpandToken(typeEssayExpandToken);
    setExpandedEssays((prev) => ({ ...prev, type: true }));
  }

  if (seenDefExpandToken !== defEssayExpandToken) {
    setSeenDefExpandToken(defEssayExpandToken);
    setExpandedEssays((prev) => ({ ...prev, def: true }));
  }

  if (centerExpandRequest && seenCenterExpandSeq !== centerExpandRequest.seq) {
    setSeenCenterExpandSeq(centerExpandRequest.seq);
    setExpandedEssays((prev) => ({ ...prev, [`center-${centerExpandRequest.center}`]: true }));
  }

  if (channelExpandRequest && seenChannelExpandSeq !== channelExpandRequest.seq) {
    setSeenChannelExpandSeq(channelExpandRequest.seq);
    setExpandedEssays((prev) => ({ ...prev, [`ch-${channelExpandRequest.key}`]: true }));
  }

  const toggleEssay = (key: string) =>
    setExpandedEssays((prev) => ({ ...prev, [key]: !prev[key] }));

  const name = personName.trim();
  const definedSet = new Set(definedCenters.map(normCenter));
  const defCount = CENTER_READING_ORDER.filter((c) => definedSet.has(c)).length;
  const openCount = 9 - defCount;

  const graphChannels: GraphChannel[] = activeChannels.map((c) => ({
    gates: [c.a, c.b],
    name: c.name,
    centers: c.centers,
  }));
  const areas = definitionAreas(definedCenters, graphChannels);
  const joins = joiningGates(definedCenters, graphChannels, Array.from(activatedGates));
  const joiningSpecs: JoiningGateSpec[] = joins.flatMap((join) => {
    const heldC = GATE_TO_CENTER[join.from];
    const missC = GATE_TO_CENTER[join.to];
    const areaA = heldC ? areas.find((a) => a.includes(heldC)) : undefined;
    const areaB = missC ? areas.find((a) => a.includes(missC)) : undefined;
    if (!areaA || !areaB) return [];
    return [
      {
        gate: join.gate,
        areaA: areaA.map((c) => displayCenter(c)).join(" + "),
        areaB: areaB.map((c) => displayCenter(c)).join(" + "),
      },
    ];
  });

  const synthesis = typeKey
    ? buildChartSynthesis({
        typeKey,
        profileStr,
        authorityStr,
        definitionStr,
        definedCenters,
        joiningCount: joins.length,
        locale,
        personName: name || undefined,
      })
    : null;

  const localizedChannelName = (key: string, fallback: string) =>
    locale === "nl" && NL_SOUL_CHANNEL_NAMES[key]
      ? NL_SOUL_CHANNEL_NAMES[key]
      : fallback || CHANNEL_NAMES[key] || key;

  const visiblePlanets = showAllPlanets ? HD_PLANET_ORDER : HD_PLANET_ORDER.slice(0, 4);

  const tabs: Array<{ id: ChartTab; label: string }> = [
    { id: "essentials", label: t("chart.p1.tabEssentials") },
    { id: "centers", label: t("chart.p1.tabCenters") },
    { id: "channels", label: t("chart.p1.tabChannels") },
    { id: "advanced", label: t("chart.p1.tabAdvanced") },
  ];

  const cross = readIncarnationCross(chart);
  const digestion = isDigestionName(chart.digestion) ? chart.digestion : null;
  const environment = isEnvironmentName(chart.environment) ? chart.environment : null;
  const perspective = isPerspectiveName(chart.perspective) ? chart.perspective : null;
  const motivation = isMotivationName(chart.motivation) ? chart.motivation : null;

  return (
    <section id="deep-dive" className="relative">
      {/* Hidden legacy hash anchors */}
      <div className="pointer-events-none absolute left-0 top-0 h-0 w-0 overflow-hidden" aria-hidden="true">
        <div id="core" />
        <div id="centers" />
        <div id="channels" />
        <div id="planets" />
        <div id="activations" />
      </div>

      {/* Flat sticky 4-tab bar */}
      <div className="chart-p1-tabs mb-3" role="tablist" aria-label={t("chart.deepDive.domains")}>
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`chart-p1-tab-${item.id}`}
              aria-selected={active}
              onClick={() => onTabChange(item.id)}
              className={`chart-p1-tab-btn ${active ? "is-active" : ""}`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-labelledby={`chart-p1-tab-${tab}`} className="space-y-3">
        {tab === "essentials" ? (
          <>
            {synthesis ? (
              <div
                data-testid="chart-essentials-synthesis"
                className="chart-synth-card space-y-3"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                    {synthesis.kicker}
                  </p>
                  <h3 className="chart-synth-title display-serif mt-1">
                    {synthesis.headline}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-fg-secondary">
                  {synthesis.body}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTabChange("centers")}
                    className="inline-flex min-h-8 items-center rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg transition hover:border-growth"
                  >
                    {t("chart.p1.synthStatCenters", { def: defCount, open: openCount })}
                  </button>
                  <button
                    type="button"
                    onClick={() => onTabChange("channels")}
                    className="inline-flex min-h-8 items-center rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg transition hover:border-growth"
                  >
                    {activeChannels.length === 1
                      ? t("chart.p1.synthStatChannelsOne")
                      : t("chart.p1.synthStatChannels", { n: activeChannels.length })}
                  </button>
                  {liveSkyBridgeCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => onActivateSkyLens?.()}
                      className="inline-flex min-h-8 items-center rounded-full border border-dashed border-energy bg-energy-soft px-2.5 py-1 text-xs font-semibold text-energy-ink transition hover:opacity-90"
                    >
                      {t("chart.p1.synthStatSkyBridges", { n: liveSkyBridgeCount })}
                    </button>
                  ) : null}
                </div>

                <div
                  data-testid="chart-essentials-compass"
                  className="space-y-2 border-t border-border pt-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    {name
                      ? t("chart.p1.compassTitleOther", { name })
                      : t("chart.p1.compassTitle")}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-growth bg-elevated p-3">
                      <p className="text-xs font-semibold text-growth">
                        {t("chart.p1.inFlowLabel")}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-fg">
                        {synthesis.compass.inFlowLabel}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-fg-secondary">
                        {synthesis.compass.inFlowDesc}
                      </p>
                    </div>
                    <div className="rounded-xl border border-energy bg-elevated p-3">
                      <p className="text-xs font-semibold text-energy-ink">
                        {t("chart.p1.offTrackLabel")}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-fg">
                        {synthesis.compass.offTrackLabel}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-fg-secondary">
                        {synthesis.compass.offTrackDesc}
                      </p>
                    </div>
                  </div>
                </div>

                {synthesis.keyOpenCenter ? (
                  <button
                    type="button"
                    data-testid="chart-synthesis-open-antenna"
                    onClick={() =>
                      onSelect({ kind: "center", center: synthesis.keyOpenCenter! })
                    }
                    className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border border-dashed border-border bg-elevated px-3 py-2.5 text-left transition hover:border-energy"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-fg-muted">
                        {t("chart.p1.keyOpenAntenna")}
                      </p>
                      <p className="text-xs font-semibold text-fg">
                        {t("chart.p1.openCenterName", {
                          center: displayCenter(synthesis.keyOpenCenter),
                        })}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-growth">
                      {t("chart.p1.seeCheckInQuestion")} →
                    </span>
                  </button>
                ) : null}
              </div>
            ) : null}

            {/* Type & Strategy card */}
            <div id="deep-dive-type" className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold text-growth">
                <span>Type &amp; {t("chart.people.strategy")}</span>
                <span className="text-fg-muted">{profileStr}</span>
              </p>
              <h3 className="mt-1 text-base font-semibold text-fg">
                {typeKey} · {strategyStr}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                {(name
                  ? snapshotStrategyOtherCopy(strategyStr, locale, name)
                  : snapshotStrategyCopy(strategyStr, locale)) ?? strategyStr}
              </p>
              <ExpandButton open={Boolean(expandedEssays.type)} onClick={() => toggleEssay("type")} />
              {expandedEssays.type ? (
                <div className="mt-3 space-y-3 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                  {deepDiveTypeSections(typeKey, locale, name || undefined).map(({ heading, body }) => (
                    <section key={heading}>
                      <h4 className="font-semibold text-fg">{heading}</h4>
                      <p className="mt-1">{body}</p>
                    </section>
                  ))}
                  {(() => {
                    const stratDeep = deepDiveStrategyCopy(strategyStr, locale, name || undefined);
                    if (!stratDeep) return null;
                    return (
                      <section id="deep-dive-strategy" className="pt-1">
                        <h4 className="font-semibold text-fg">{t("chart.people.strategy")}</h4>
                        <p className="mt-1">{stratDeep.learnMore}</p>
                      </section>
                    );
                  })()}
                </div>
              ) : null}
            </div>

            {/* Decision Authority card */}
            <div id="deep-dive-inner-authority" className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold text-growth">
                <span>{t("chart.people.authority")}</span>
                <span className="text-fg-muted">{authorityStr}</span>
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                {(name && snapshotAuthorityOtherPlain(authorityStr, locale, name)) ||
                  AUTHORITY_PLAIN[authorityStr] ||
                  AUTHORITY_COPY[authorityStr]?.summary ||
                  authorityStr}
              </p>
              {needsEmotionalRespondConnector(strategyStr, authorityStr) ? (
                <p className="mt-2 text-sm text-fg-secondary">
                  {name
                    ? SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR_OTHER[locale]
                    : SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR[locale]}
                </p>
              ) : null}
              <ExpandButton open={Boolean(expandedEssays.auth)} onClick={() => toggleEssay("auth")} />
              {expandedEssays.auth ? (
                <div className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                  <DeepDiveEssayBody
                    text={deepDiveAuthorityCopy(authorityStr, locale, name || undefined)?.learnMore || ""}
                  />
                </div>
              ) : null}
            </div>

            {/* Profile card */}
            <div id="deep-dive-profile" className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold text-growth">
                <span>{t("chart.people.profile")}</span>
                <span className="text-fg-muted">{profileStr}</span>
              </p>
              <h3 className="mt-1 text-base font-semibold text-fg">
                {profilePresentation(profileStr).value}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                {snapshotProfileLine(profileStr, locale, name || undefined)}
              </p>
              <ExpandButton open={Boolean(expandedEssays.profile)} onClick={() => toggleEssay("profile")} />
              {expandedEssays.profile ? (
                <div className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                  <DeepDiveEssayBody
                    text={
                      name
                        ? deepDiveProfileLearnMore(profileStr, locale, name)
                        : profileLearnMore(profileStr)
                    }
                  />
                </div>
              ) : null}
            </div>

            {/* Definition card */}
            <div id="deep-dive-definition" className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold text-growth">
                <span>{t("chart.people.definition")}</span>
                <span className="text-fg-muted">{areas.length}</span>
              </p>
              <h3 className="mt-1 text-base font-semibold text-fg">{definitionStr}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                {(name
                  ? snapshotDefinitionOtherCopy(definitionStr, locale, name)
                  : snapshotDefinitionCopy(definitionStr, locale)) ?? definitionStr}
              </p>
              {joins.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {joins.map((j) => (
                    <button
                      key={`${j.from}-${j.to}`}
                      type="button"
                      onClick={() => onSelect({ kind: "gate", gate: j.gate })}
                      className="rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink"
                    >
                      Gate {j.gate} ({Math.min(j.from, j.to)}-{Math.max(j.from, j.to)})
                    </button>
                  ))}
                </div>
              ) : null}
              <ExpandButton open={Boolean(expandedEssays.def)} onClick={() => toggleEssay("def")} />
              {expandedEssays.def ? (
                <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                  {joiningSpecs.length > 0 ? (
                    (() => {
                      const jCopy = joiningGateDeepDiveCopy(locale, name || undefined, joiningSpecs);
                      return (
                        <div className="space-y-2 pb-2">
                          <h4 className="font-semibold text-fg">{t("chart.v9.joiningGate")}</h4>
                          <p>{jCopy.what}</p>
                          {jCopy.specifics.map((para, i) => (
                            <p key={i}>{para}</p>
                          ))}
                          <p>{jCopy.why}</p>
                        </div>
                      );
                    })()
                  ) : null}
                  <DeepDiveEssayBody
                    text={
                      (name
                        ? deepDiveDefinitionCopy(definitionStr, locale, name)
                        : DEFINITION_COPY[definitionStr]
                      )?.learnMore || ""
                    }
                  />
                </div>
              ) : null}
            </div>

            {/* Quiet collapsible Compare all 5 Types drawer wrapping ChartTypeBox */}
            <div>
              <button
                type="button"
                onClick={() => setCompareOpen((v) => !v)}
                className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-semibold text-fg transition hover:border-growth"
              >
                <span>{t("chart.p1.compareTypes")}</span>
                <ChevronDown
                  className={`h-4 w-4 text-fg-muted transition-transform ${compareOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {compareOpen ? (
                <div className="mt-2">{compareTypesSlot}</div>
              ) : null}
            </div>

            <MindStyleSection enabled={mindStyleEnabled} chartId={mindStyleChartId} />

            <LiteracyCoach
              variant="chart"
              personName={name}
              onJump={(targetId, meta) => onCoachJump(targetId, meta?.deepDiveTab)}
            />
          </>
        ) : null}

        {tab === "centers" ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCenterFilter("all")}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  centerFilter === "all"
                    ? "border-fg bg-fg text-canvas"
                    : "border-border bg-elevated text-fg-secondary hover:text-fg"
                }`}
              >
                {t("chart.p1.filterAll")}
              </button>
              <button
                type="button"
                onClick={() => setCenterFilter("defined")}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  centerFilter === "defined"
                    ? "border-fg bg-fg text-canvas"
                    : "border-border bg-elevated text-fg-secondary hover:text-fg"
                }`}
              >
                {t("chart.p1.filterDefined", { n: defCount })}
              </button>
              <button
                type="button"
                onClick={() => setCenterFilter("open")}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  centerFilter === "open"
                    ? "border-fg bg-fg text-canvas"
                    : "border-border bg-elevated text-fg-secondary hover:text-fg"
                }`}
              >
                {t("chart.p1.filterOpen", { n: openCount })}
              </button>
            </div>

            <div className="space-y-2.5">
              {CENTER_READING_ORDER.filter((ck) => {
                const isDef = definedSet.has(ck);
                if (centerFilter === "defined") return isDef;
                if (centerFilter === "open") return !isDef;
                return true;
              }).map((ck) => {
                const isDef = definedSet.has(ck);
                const isSel = selection?.kind === "center" && selection.center === ck;
                const copy = CENTER_COPY[ck];
                const gCount = (CENTER_GATES[ck] || []).filter((g) => activatedGates.has(g)).length;
                const openQKey = !isDef
                  ? name
                    ? openCenterQuestionOtherKey(ck)
                    : openCenterQuestionKey(ck)
                  : null;
                const openQuestion = openQKey ? (name ? t(openQKey, { name }) : t(openQKey)) : null;
                const otherOpenTip = !isDef && name ? snapshotCenterOtherTip(ck, locale, name) : null;
                const essayKey = `center-${ck}`;
                return (
                  <div
                    key={ck}
                    className={`rounded-2xl border p-4 transition ${
                      isSel
                        ? "border-growth bg-growth-soft"
                        : "border-border bg-elevated hover:border-growth"
                    }`}
                  >
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() =>
                        onSelect(isSel ? null : { kind: "center", center: ck })
                      }
                    >
                      <p className="flex items-center justify-between text-xs font-semibold">
                        <span className={isDef ? "text-growth" : "text-fg-muted"}>
                          {isDef ? t("chart.deepDive.definedConsistent") : t("chart.deepDive.openAmplifies")}
                        </span>
                        <span className="text-fg-muted">
                          {gCount === 1
                            ? t("chart.p1.activeGatesCountOne")
                            : t("chart.p1.activeGatesCount", { n: gCount })}
                        </span>
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-fg">{displayCenter(ck)}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-fg-secondary">
                        {otherOpenTip || (isDef ? copy?.defined : copy?.open) || ""}
                      </p>
                      {openQuestion ? (
                        <div className="chart-checkin-box mt-2.5 space-y-0.5">
                          <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                            {name
                              ? t("chart.p1.notSelfCheckInOther", { name })
                              : t("chart.p1.notSelfCheckIn")}
                          </p>
                          <p className="chart-checkin-quote display-serif">
                            &ldquo;{openQuestion}&rdquo;
                          </p>
                        </div>
                      ) : null}
                    </button>
                    {isDef ? (
                      <>
                        <ExpandButton
                          open={Boolean(expandedEssays[essayKey])}
                          onClick={() => toggleEssay(essayKey)}
                        />
                        {expandedEssays[essayKey] ? (
                          <div className="mt-2.5 border-t border-border pt-2.5 text-sm leading-relaxed text-fg-secondary">
                            <DeepDiveEssayBody
                              text={deepDiveDefinedCenterCopy(ck, locale, name || undefined)}
                            />
                          </div>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        ) : null}

        {tab === "channels" ? (
          <div className="space-y-2.5">
            {activeChannels.length > 0 ? (
              activeChannels.map((ch) => {
                const isSel = selection?.kind === "channel" && selection.key === ch.key;
                const pHas = personalityGates.has(ch.a) || personalityGates.has(ch.b);
                const dHas = designGates.has(ch.a) || designGates.has(ch.b);
                const ownTag = pHas && dHas ? t("chart.p1.bothLabel") : dHas ? "Design" : "Personality";
                const essayKey = `ch-${ch.key}`;
                return (
                  <div
                    key={ch.key}
                    className={`rounded-2xl border p-4 transition ${
                      isSel
                        ? "border-growth bg-growth-soft"
                        : "border-border bg-elevated hover:border-growth"
                    }`}
                  >
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() =>
                        onSelect(
                          isSel ? null : { kind: "channel", key: ch.key, a: ch.a, b: ch.b },
                        )
                      }
                    >
                      <p className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-growth">{channelCircuitLabel(ch.key, locale)}</span>
                        <span className="text-fg-muted">{ownTag}</span>
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-fg">
                        {ch.key} {localizedChannelName(ch.key, ch.name)}
                      </h3>
                      <p className="mt-0.5 text-xs text-fg-muted">
                        {ch.centers.map(displayCenter).join(" ↔ ")}
                      </p>
                    </button>
                    <ExpandButton
                      open={Boolean(expandedEssays[essayKey])}
                      onClick={() => toggleEssay(essayKey)}
                    />
                    {expandedEssays[essayKey] ? (
                      <div className="mt-2.5 border-t border-border pt-2.5 text-sm leading-relaxed text-fg-secondary">
                        <DeepDiveEssayBody
                          text={
                            name
                              ? channelEssayForPerson([ch.a, ch.b], ch.name, locale, name)
                              : channelMeaning([ch.a, ch.b], ch.name)
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <div className="rounded-2xl border border-border bg-elevated p-4">
                <p className="text-xs font-semibold text-growth">{t("chart.deepDive.noFullChannels")}</p>
                <h3 className="mt-1 text-base font-semibold text-fg">{t("chart.p1.noChannelsTitle")}</h3>
                <p className="mt-1 text-sm text-fg-secondary">
                  {name
                    ? t("chart.deepDive.alwaysOnHelp.other", { name })
                    : t("chart.deepDive.alwaysOnHelp")}
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold">
                <span className="text-growth">{t("chart.p1.hangingGatesTitle")}</span>
                <span className="text-fg-muted">
                  {hangingGates.length === 1
                    ? t("chart.p1.hangingGatesSubOne")
                    : t("chart.p1.hangingGatesSub", { n: hangingGates.length })}
                </span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                {name
                  ? t("chart.v9.hangingHint.other", { name })
                  : t("chart.v9.hangingHint")}
              </p>
              {hangingGates.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {hangingGates.map((h) => {
                    const held = Number(h.held);
                    const missing = Number(h.missing);
                    if (!Number.isFinite(held) || held <= 0) return null;
                    const d = designGates.has(held);
                    const p = personalityGates.has(held);
                    const skyBridged =
                      Number.isFinite(missing) &&
                      missing > 0 &&
                      Boolean(liveSkyGateSet?.has(missing));
                    const circleHits =
                      Number.isFinite(missing) && missing > 0 && savedPeople.length > 0
                        ? findCircleGateBridges({
                            targetMissingGate: missing,
                            channelKey: `${Math.min(held, missing)}-${Math.max(held, missing)}`,
                            channelName: h.channel || "",
                            isSplitBridge: false,
                            currentChartId,
                            savedPeople,
                            personFallback: t("chart.people.personFallback"),
                            youLabel: t("chart.people.youLabel"),
                          })
                        : [];
                    const firstCircle = circleHits.find((c) => !c.isSelf) ?? (name ? circleHits[0] : null);
                    const hasCircle = Boolean(firstCircle);
                    return (
                      <button
                        key={`${held}-${String(h.missing)}`}
                        type="button"
                        data-sky-bridged={skyBridged ? "true" : undefined}
                        data-circle-bridged={hasCircle ? "true" : undefined}
                        onClick={() => onSelect({ kind: "gate", gate: held })}
                        className={`inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs font-medium transition ${
                          skyBridged
                            ? "border-energy bg-energy-soft font-semibold text-energy-ink hover:opacity-90"
                            : hasCircle
                              ? "border-growth bg-growth-soft font-medium text-growth-ink hover:opacity-90"
                              : "border-border bg-sunken text-fg hover:border-fg-muted"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                            skyBridged
                              ? "bg-energy"
                              : hasCircle
                                ? "bg-growth"
                                : d && !p
                                  ? "bg-energy"
                                  : "bg-fg"
                          }`}
                        />
                        <span>
                          {held} · {crossGateMeaning(held).shortName}
                          {Number.isFinite(missing) && missing > 0 ? ` → ${missing}` : ""}
                          {skyBridged ? ` · ${t("chart.p1.skyTagShort")}` : ""}
                          {firstCircle ? ` · ${firstCircle.name}` : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-fg-secondary">{t("chart.deepDive.noHanging")}</p>
              )}
            </div>
          </div>
        ) : null}

        {tab === "advanced" ? (
          <div className="space-y-3">
            {cross ? (
              <div id="deep-dive-incarnation-cross" className="rounded-2xl border border-border bg-elevated p-4">
                <p className="text-xs font-semibold text-growth">Incarnation Cross</p>
                <h3 className="mt-1 text-base font-semibold text-fg">
                  {cross.name} · {cross.shorthand}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                  {incarnationCrossLiteracy(cross.angle, locale, name || undefined)}
                </p>
                <ExpandButton
                  open={Boolean(expandedEssays.cross)}
                  onClick={() => toggleEssay("cross")}
                />
                {expandedEssays.cross ? (
                  <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                    <p className="text-xs text-fg-muted">
                      {t("chart.p1.crossAngle", { angle: cross.angle })} · {t("chart.p1.sunLabel")} {crossGateLabel(cross.personality_sun)} / {t("chart.p1.earthLabel")}{" "}
                      {crossGateLabel(cross.personality_earth)} · Design {t("chart.p1.sunLabel")}{" "}
                      {crossGateLabel(cross.design_sun)} / {t("chart.p1.earthLabel")} {crossGateLabel(cross.design_earth)}
                    </p>
                    {(() => {
                      const essay = deepDiveIncarnationCrossEssay(cross.key, locale, name || undefined);
                      if (essay) {
                        return (
                          <>
                            <h4 className="font-semibold text-fg">{essay.title}</h4>
                            {essay.paragraphs.map((p, i) => (
                              <p key={i}>{p}</p>
                            ))}
                          </>
                        );
                      }
                      return incarnationCrossDeepDiveParagraphs(
                        cross.name,
                        cross.angle,
                        {
                          personalitySun: cross.personality_sun.gate,
                          personalityEarth: cross.personality_earth.gate,
                          designSun: cross.design_sun.gate,
                          designEarth: cross.design_earth.gate,
                        },
                        locale,
                        name || undefined,
                      ).map((p, i) => <p key={i}>{p}</p>);
                    })()}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* 4 Variable Arrows Interactive Grid */}
            <div className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold">
                <span className="text-growth">{t("chart.p1.variablesTitle")}</span>
                <span className="text-fg-muted">{t("chart.p1.variablesTapHint")}</span>
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      key: "digestion" as VariableKey,
                      label: locale === "nl" ? "Spijsvertering" : "Digestion",
                      value: digestion ? snapshotVariableValue(digestion, locale, timeUnknown) : null,
                      caveat: digestion && timeUnknown ? snapshotVariableCaveat("Digestion", locale) : "",
                      copy: digestion ? digestionLiteracy(digestion, locale, name || undefined) : "",
                    },
                    {
                      key: "environment" as VariableKey,
                      label: locale === "nl" ? "Omgeving" : "Environment",
                      value: environment ? snapshotEnvironmentValue(environment, locale, timeUnknown) : null,
                      caveat: environment && timeUnknown ? SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT[locale] : "",
                      copy: environment ? snapshotEnvironmentCopy(environment, locale, name || undefined) : "",
                    },
                    {
                      key: "perspective" as VariableKey,
                      label: locale === "nl" ? "Perspectief" : "Perspective",
                      value: perspective ? snapshotVariableValue(perspective, locale, timeUnknown) : null,
                      caveat: perspective && timeUnknown ? snapshotVariableCaveat("Perspective", locale) : "",
                      copy: perspective ? perspectiveLiteracy(perspective, locale, name || undefined) : "",
                    },
                    {
                      key: "motivation" as VariableKey,
                      label: locale === "nl" ? "Motivatie" : "Motivation",
                      value: motivation ? snapshotVariableValue(motivation, locale, timeUnknown) : null,
                      caveat: motivation && timeUnknown ? snapshotVariableCaveat("Motivation", locale) : "",
                      copy: motivation ? motivationLiteracy(motivation, locale, name || undefined) : "",
                    },
                  ] as const
                ).map((item) => {
                  const dir = variableArrows?.[item.key] ?? null;
                  const isSel = selection?.kind === "variable" && selection.variable === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        onActivateVariablesLayer?.();
                        onSelect({ kind: "variable", variable: item.key });
                      }}
                      className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                        isSel
                          ? "border-growth bg-growth-soft"
                          : "border-border bg-sunken hover:border-growth"
                      }`}
                    >
                      <span className="text-xs text-fg-muted">{item.label}</span>
                      <span className="mt-0.5 text-xs font-semibold text-fg">
                        {dir === "left" ? "◀ " : dir === "right" ? "▶ " : ""}
                        {item.value || (dir === "left" ? t("chart.p1.activeDir") : dir === "right" ? t("chart.p1.receptiveDir") : "-")}
                      </span>
                      {timeUnknown && item.caveat ? (
                        <span className="mt-1 text-[11px] leading-snug text-fg-muted">
                          {item.caveat}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Planetary Activations Table (Big 4 + Expand to All 13) */}
            <div className="rounded-2xl border border-border bg-elevated p-4">
              <p className="flex items-center justify-between text-xs font-semibold">
                <span className="text-growth">{t("chart.deepDive.tabPlanets")}</span>
                <span className="text-fg-muted">
                  {showAllPlanets ? t("chart.p1.allThirteenLabel") : t("chart.p1.bigFourLabel")}
                </span>
              </p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-sm" style={{ fontVariantNumeric: "tabular-nums" }}>
                  <thead>
                    <tr className="border-b border-border text-xs text-fg-muted">
                      <th className="py-1.5 text-left font-semibold">{t("chart.p1.planetCol")}</th>
                      <th className="py-1.5 text-center font-semibold">Design</th>
                      <th className="py-1.5 text-center font-semibold">Personality</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePlanets.map((pl) => {
                      const dText = readGateLineText(design, pl);
                      const pText = readGateLineText(personality, pl);
                      const dActive = selection?.kind === "planet" && selection.side === "design" && selection.planet === pl;
                      const pActive = selection?.kind === "planet" && selection.side === "personality" && selection.planet === pl;
                      const pm = PLANET_META[pl];
                      return (
                        <tr key={pl} className="border-b border-border">
                          <td className="py-1.5 text-fg">
                            <span className="mr-1.5 inline-block w-4 text-center">{PLANET_GLYPH[pl] || ""}</span>
                            {pm ? pm.name[locale] : pl.replace("_", " ")}
                          </td>
                          <td className="py-1 text-center">
                            <button
                              type="button"
                              onClick={() => onSelect({ kind: "planet", side: "design", planet: pl })}
                              className={`rounded-lg border px-2 py-0.5 text-xs font-semibold transition ${
                                dActive
                                  ? "border-energy bg-energy-soft text-energy-ink"
                                  : "border-transparent text-energy-ink hover:bg-sunken"
                              }`}
                            >
                              {dText}
                            </button>
                          </td>
                          <td className="py-1 text-center">
                            <button
                              type="button"
                              onClick={() => onSelect({ kind: "planet", side: "personality", planet: pl })}
                              className={`rounded-lg border px-2 py-0.5 text-xs font-semibold transition ${
                                pActive
                                  ? "border-growth bg-growth-soft text-growth-ink"
                                  : "border-transparent text-fg hover:bg-sunken"
                              }`}
                            >
                              {pText}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => setShowAllPlanets((v) => !v)}
                className="mt-3 flex min-h-10 w-full items-center justify-between rounded-xl border border-border bg-sunken px-3.5 text-xs font-semibold text-fg transition hover:border-growth"
              >
                <span>
                  {showAllPlanets ? t("chart.p1.collapsePlanets") : t("chart.p1.showAllPlanets")}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-fg-muted transition-transform ${showAllPlanets ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
