"use client";

import { useRef, useState, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { scheduleTabAreaScrollToTop } from "@/lib/primaryTabScroll";
import { useHdCopyLazy } from "@/lib/essays/useHdCopyLazy";
import { DeepDiveEssayBody } from "@/components/DeepDiveEssayBody";
import { MindStyleSection } from "@/components/MindStyleSection";
import { ChartFourArrowsCard } from "@/components/ChartFourArrowsCard";
import { ChartChannelsSheet } from "@/components/ChartChannelsSheet";
import { ChartCentersSheet } from "@/components/ChartCentersSheet";
import LiteracyCoach from "@/components/LiteracyCoach";
import { profilePresentation } from "@/lib/profilePresentation";
import { openCenterQuestionKey, openCenterQuestionOtherKey } from "@/lib/openCenterQuestions";
import {
  displayAuthority,
  displayCenter,
  displayDefinition,
  displayStrategy,
  displayType,
  type CenterKey,
  type DisplayLocale,
} from "@/lib/hdCore";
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
import { snapshotAuthorityOtherPlain } from "@/lib/essays/snapshotOtherPersonCopy";
import { snapshotProfileLine } from "@/lib/essays/snapshotProfileVoice";
import {
  deepDiveDefinitionCopy,
  deepDiveProfileLearnMore,
  useChartVoiceDeepLazy,
} from "@/lib/essays/chartVoiceDeep";
import { deepDiveAuthorityCopy, deepDiveStrategyCopy } from "@/lib/essays/deepDiveStrategyAuthorityCopy";
import { deepDiveTypeSections } from "@/lib/essays/deepDiveTypeCopy";
import { joiningGateDeepDiveCopy, type JoiningGateSpec } from "@/lib/essays/joiningGateDeepDive";
import { deepDiveIncarnationCrossEssay } from "@/lib/essays/deepDiveIncarnationCrossPack";
import {
  incarnationCrossDeepDiveParagraphs,
  incarnationCrossLiteracy,
} from "@/lib/chartLiteracyCopy";
import {
  isDigestionName,
  isMotivationName,
  isPerspectiveName,
  type VariableArrows,
} from "@/lib/chartVariables";
import { isEnvironmentName } from "@/lib/essays/snapshotEnvironmentCopy";
import { crossGateLabel, readIncarnationCross } from "@/lib/incarnationCross";
import { crossGateMeaning } from "@/lib/incarnationCrossGateMeanings";
import {
  CENTER_READING_ORDER,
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
  type ActiveChannelSummary,
  type ChartSelection,
  type ChartTab,
} from "@/lib/chartBodygraphInteractive";

type Activation = Record<string, unknown>;

export type ChartProposalTabsProps = {
  tab: ChartTab;
  onTabChange: (next: ChartTab) => void;
  centerFilter?: "all" | "defined" | "open";
  onCenterFilterChange?: (next: "all" | "defined" | "open") => void;
  savedPeople?: readonly SavedChartRow[];
  currentChartId?: number | null;
  selection: ChartSelection | null;
  onSelect: (next: ChartSelection | null) => void;
  onHighlightChannelOnMap?: (next: ChartSelection | null) => void;
  onHighlightCenterOnMap?: (next: ChartSelection | null) => void;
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
  defEssayExpandToken?: number;
  crossExpandToken?: number;
  planetsExpandToken?: number;
  centerExpandRequest?: { center: CenterKey; seq: number } | null;
  channelExpandRequest?: { key: string; seq: number } | null;
  liveSkyGateSet?: Set<number>;
  liveSkyBridgeCount?: number;
  onActivateSkyLens?: () => void;
  mindStyleEnabled: boolean;
  mindStyleChartId: number | null;
  tabResetSeq?: number;
  welcomeStorySeen?: boolean;
  onOpenWelcomeStory?: (slide?: 0 | 1 | 2) => void;
  onDismissWelcomeBanner?: () => void;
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

function countEssaySections(text: string): number {
  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.length >= 2 ? blocks.length : 0;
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
  savedPeople = [],
  currentChartId = null,
  selection,
  onSelect,
  onHighlightChannelOnMap,
  onHighlightCenterOnMap,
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
  defEssayExpandToken = 0,
  crossExpandToken = 0,
  planetsExpandToken = 0,
  centerExpandRequest = null,
  channelExpandRequest = null,
  liveSkyGateSet,
  liveSkyBridgeCount = 0,
  onActivateSkyLens,
  mindStyleEnabled,
  mindStyleChartId,
  tabResetSeq = 0,
  welcomeStorySeen = true,
  onOpenWelcomeStory,
  onDismissWelcomeBanner,
  onCoachJump,
}: ChartProposalTabsProps) {
  const { t, locale } = useI18n();
  useChartVoiceDeepLazy(locale);
  const {
    CENTER_COPY,
    AUTHORITY_PLAIN,
    AUTHORITY_COPY,
    DEFINITION_COPY,
    profileLearnMore,
    channelMeaning,
  } = useHdCopyLazy();

  const name = personName.trim();
  const chartIdentity = `${currentChartId ?? "unsaved"}:${name}:${typeKey}:${profileStr}`;
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const [seenChartIdentity, setSeenChartIdentity] = useState(chartIdentity);
  const [seenTab, setSeenTab] = useState<ChartTab>(tab);
  const [seenResetSeq, setSeenResetSeq] = useState(tabResetSeq);

  const [internalCenterFilter, setInternalCenterFilter] = useState<"all" | "defined" | "open">("all");
  const centerFilter = controlledCenterFilter ?? internalCenterFilter;
  const setCenterFilter = (next: "all" | "defined" | "open") => {
    if (controlledCenterFilter === undefined) setInternalCenterFilter(next);
    onCenterFilterChange?.(next);
  };
  const [antennaOpen, setAntennaOpen] = useState(false);
  const [deeperOpen, setDeeperOpen] = useState(false);
  const [expandedEssays, setExpandedEssays] = useState<Record<string, boolean>>({});
  const [seenDefExpandToken, setSeenDefExpandToken] = useState(defEssayExpandToken);
  const [seenCrossExpandToken, setSeenCrossExpandToken] = useState(crossExpandToken);
  const [seenPlanetsExpandToken, setSeenPlanetsExpandToken] = useState(planetsExpandToken);
  const [planetsOpen, setPlanetsOpen] = useState(false);
  const [showAllPlanets, setShowAllPlanets] = useState(false);

  if (seenChartIdentity !== chartIdentity) {
    setSeenChartIdentity(chartIdentity);
    setAntennaOpen(false);
    setDeeperOpen(false);
    setExpandedEssays({});
    setPlanetsOpen(false);
    setShowAllPlanets(false);
  }

  if (seenTab !== tab || seenResetSeq !== tabResetSeq) {
    setSeenTab(tab);
    setSeenResetSeq(tabResetSeq);
    setAntennaOpen(false);
    setDeeperOpen(false);
    setExpandedEssays({});
    setPlanetsOpen(false);
    setShowAllPlanets(false);
  }

  if (seenDefExpandToken !== defEssayExpandToken) {
    setSeenDefExpandToken(defEssayExpandToken);
    setDeeperOpen(true);
    setExpandedEssays((prev) => ({ ...prev, def: true }));
  }

  if (seenCrossExpandToken !== crossExpandToken) {
    setSeenCrossExpandToken(crossExpandToken);
    setDeeperOpen(true);
    setExpandedEssays((prev) => ({ ...prev, cross: true }));
  }

  if (seenPlanetsExpandToken !== planetsExpandToken) {
    setSeenPlanetsExpandToken(planetsExpandToken);
    setDeeperOpen(true);
    setPlanetsOpen(true);
  }

  const handleUserTabSelect = (next: ChartTab) => {
    onTabChange(next);
    scheduleTabAreaScrollToTop(tabsAnchorRef.current, [
      "--app-header-h",
      "--chart-section-nav-h",
    ]);
  };

  const toggleEssay = (key: string) =>
    setExpandedEssays((prev) => ({ ...prev, [key]: !prev[key] }));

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
        areaA: areaA.map((c) => displayCenter(c, locale)).join(" + "),
        areaB: areaB.map((c) => displayCenter(c, locale)).join(" + "),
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

  const openQKey = synthesis?.keyOpenCenter
    ? name
      ? openCenterQuestionOtherKey(synthesis.keyOpenCenter)
      : openCenterQuestionKey(synthesis.keyOpenCenter)
    : null;
  const openQuestion = openQKey
    ? name
      ? t(openQKey, { name })
      : t(openQKey)
    : null;

  const visiblePlanets = showAllPlanets ? HD_PLANET_ORDER : HD_PLANET_ORDER.slice(0, 4);

  const tabs: Array<{ id: ChartTab; label: string }> = [
    { id: "essentials", label: t("chart.p1.tabEssentials") },
    { id: "centers", label: t("chart.p1.tabCenters") },
    { id: "channels", label: t("chart.p1.tabChannels") },
  ];
  if (mindStyleEnabled) {
    tabs.push({ id: "mind_style", label: t("chart.p1.tabMindStyle") });
  }
  const effectiveTab: ChartTab =
    !mindStyleEnabled && tab === "mind_style" ? "essentials" : tab;

  const cross = readIncarnationCross(chart);
  const digestion = isDigestionName(chart.digestion) ? chart.digestion : null;
  const environment = isEnvironmentName(chart.environment) ? chart.environment : null;
  const perspective = isPerspectiveName(chart.perspective) ? chart.perspective : null;
  const motivation = isMotivationName(chart.motivation) ? chart.motivation : null;

  const typeSections = deepDiveTypeSections(typeKey, locale, name || undefined);
  const stratDeep = deepDiveStrategyCopy(strategyStr, locale, name || undefined);
  const typeSectionCount = typeSections.length + (stratDeep ? 1 : 0);

  const authText = deepDiveAuthorityCopy(authorityStr, locale, name || undefined)?.learnMore || "";
  const authSectionCount = countEssaySections(authText);

  const profileText = name
    ? deepDiveProfileLearnMore(profileStr, locale, name)
    : profileLearnMore(profileStr);
  const profileSectionCount = countEssaySections(profileText);

  const deeperPreview = [
    displayDefinition(definitionStr, locale),
    cross?.name,
    t("chart.p1.deeperPlanetsShort"),
  ]
    .filter(Boolean)
    .join(" · ");

  const allGuidesOpen = Boolean(
    expandedEssays.type &&
      expandedEssays.auth &&
      expandedEssays.profile &&
      deeperOpen &&
      expandedEssays.def &&
      (!cross || expandedEssays.cross),
  );

  const handleToggleAllGuides = () => {
    if (allGuidesOpen) {
      setExpandedEssays({});
      setDeeperOpen(false);
      setPlanetsOpen(false);
      setAntennaOpen(false);
    } else {
      setExpandedEssays({
        type: true,
        auth: true,
        profile: true,
        def: true,
        ...(cross ? { cross: true } : {}),
      });
      setDeeperOpen(true);
      setPlanetsOpen(true);
    }
  };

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

      <div ref={tabsAnchorRef} className="h-0" aria-hidden="true" />
      {/* Flat sticky tab bar (3 tabs default, 4 tabs on own saved chart with Mind style) */}
      <div
        className={`chart-p1-tabs mb-3${mindStyleEnabled ? " has-mind-style" : ""}`}
        role="group" aria-label={t("chart.deepDive.domains")}
      >
        {tabs.map((item) => {
          const active = effectiveTab === item.id;
          const isMindStyle = item.id === "mind_style";
          return (
            <button
              key={item.id}
              type="button"
              id={`chart-p1-tab-${item.id}`}
              aria-pressed={active}
              onClick={() => handleUserTabSelect(item.id)}
              className={`chart-p1-tab-btn${isMindStyle ? " is-mind-style" : ""}${active ? " is-active" : ""}`}
            >
              {isMindStyle ? <span className="chart-p1-ms-dot" aria-hidden="true" /> : null}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div aria-labelledby={`chart-p1-tab-${effectiveTab}`} className="space-y-3">
        {effectiveTab === "essentials" ? (
          <>
            {!name && onOpenWelcomeStory && !welcomeStorySeen ? (
              <div
                data-testid="chart-welcome-starter-banner"
                className="ws-starter-banner space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                      {t("welcome.starter.badge")}
                    </p>
                    <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-fg">
                      {t("welcome.starter.title")}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label={t("welcome.starter.dismiss")}
                    data-testid="chart-welcome-starter-dismiss"
                    onClick={onDismissWelcomeBanner}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-fg-secondary transition hover:border-growth hover:text-fg"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-fg-secondary">
                  {t("welcome.starter.body")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="chart-welcome-starter-cta-story"
                    onClick={() => onOpenWelcomeStory(0)}
                    className="inline-flex min-h-11 items-center rounded-full bg-growth px-4 text-xs font-semibold text-fg-inverse transition hover:bg-growth-deep"
                  >
                    {t("welcome.starter.ctaStory")}
                  </button>
                  <button
                    type="button"
                    data-testid="chart-welcome-starter-cta-map"
                    onClick={() => onOpenWelcomeStory(2)}
                    className="inline-flex min-h-11 items-center rounded-full border border-border bg-canvas px-4 text-xs font-semibold text-fg transition hover:border-growth"
                  >
                    {t("welcome.starter.ctaMap")}
                  </button>
                </div>
              </div>
            ) : null}

            {synthesis ? (
              <div
                data-testid="chart-essentials-synthesis"
                className="chart-synth-card"
              >
                <div className="chart-synth-body space-y-3">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-growth">
                        {synthesis.kicker}
                      </p>
                      <span
                        className="text-xs font-medium text-fg-secondary"
                        data-testid="chart-synth-identity"
                      >
                        {typeKey}
                        {profileStr ? ` · ${profileStr}` : ""}
                      </span>
                    </div>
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
                      onClick={() => handleUserTabSelect("centers")}
                      className="inline-flex min-h-8 items-center rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg transition hover:border-growth"
                    >
                      {t("chart.p1.synthStatCenters", { def: defCount, open: openCount })}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUserTabSelect("channels")}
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
                </div>

                {synthesis.keyOpenCenter ? (
                  <>
                    <button
                      type="button"
                      data-testid="chart-synthesis-open-antenna"
                      aria-expanded={antennaOpen}
                      onClick={() => setAntennaOpen((v) => !v)}
                      className="chart-synth-antenna-footer"
                    >
                      <span className="min-w-0 text-xs font-semibold text-energy-ink">
                        {t("chart.p1.keyOpenAntenna")}:{" "}
                        <span className="text-fg">
                          {t("chart.p1.openCenterName", {
                            center: displayCenter(synthesis.keyOpenCenter, locale),
                          })}
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-energy-ink">
                        <span>{t("chart.p1.seeCheckInQuestion")}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${antennaOpen ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    {antennaOpen ? (
                      <div
                        data-testid="chart-synthesis-open-antenna-drawer"
                        className="chart-synth-antenna-drawer space-y-2"
                      >
                        {openQuestion ? (
                          <p className="text-sm leading-relaxed text-fg">
                            &ldquo;{openQuestion}&rdquo;
                          </p>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            onSelect({ kind: "center", center: synthesis.keyOpenCenter! })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-growth hover:underline"
                        >
                          <span>{t("chart.p1.inspectOnMap")}</span>
                          <span aria-hidden="true">&rarr;</span>
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : null}

            <ChartFourArrowsCard
              key={`${chartIdentity}:${tabResetSeq}`}
              digestion={digestion}
              environment={environment}
              perspective={perspective}
              motivation={motivation}
              variableArrows={variableArrows}
              timeUnknown={timeUnknown}
              personName={name}
            />

            {/* Unified Core Blueprint sheet */}
            <div data-testid="chart-core-blueprint" className="chart-ch-sheet divide-y divide-border">
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  {t("chart.p1.coreBlueprintTitle")}
                </span>
                <span className="text-xs font-medium text-fg-muted">3</span>
              </div>

              {/* Type & Strategy row */}
              <div id="deep-dive-type" className="px-4 py-3.5">
                <p className="flex items-center justify-between gap-2 text-xs font-semibold text-growth">
                  <span>Type &amp; {t("chart.people.strategy")}</span>
                  <span className="font-medium text-fg-muted">{displayType(typeKey, locale)}</span>
                </p>
                <h3 className="mt-1 text-base font-semibold text-fg">
                  {displayType(typeKey, locale)} · {displayStrategy(strategyStr, locale)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                  {(name
                    ? snapshotStrategyOtherCopy(strategyStr, locale, name)
                    : snapshotStrategyCopy(strategyStr, locale)) ?? displayStrategy(strategyStr, locale)}
                </p>
                <ExpandButton
                  open={Boolean(expandedEssays.type)}
                  onClick={() => toggleEssay("type")}
                >
                  {expandedEssays.type
                    ? t("chart.p1.hideEssay")
                    : typeSectionCount >= 2
                      ? t("chart.p1.readMoreSections", { n: typeSectionCount })
                      : t("chart.p1.readFullEssay")}
                </ExpandButton>
                {expandedEssays.type ? (
                  <div className="mt-3 space-y-3 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                    {typeSections.map(({ heading, body }) => (
                      <section key={heading}>
                        <h4 className="font-semibold text-fg">{heading}</h4>
                        <p className="mt-1">{body}</p>
                      </section>
                    ))}
                    {stratDeep ? (
                      <section id="deep-dive-strategy" className="pt-1">
                        <h4 className="font-semibold text-fg">{t("chart.people.strategy")}</h4>
                        <p className="mt-1">{stratDeep.learnMore}</p>
                      </section>
                    ) : null}
                    <ExpandButton open onClick={() => toggleEssay("type")}>
                      {t("chart.p1.closeGuide")}
                    </ExpandButton>
                  </div>
                ) : null}
              </div>

              {/* Decision Authority row */}
              <div id="deep-dive-inner-authority" className="px-4 py-3.5">
                <p className="flex items-center justify-between gap-2 text-xs font-semibold text-growth">
                  <span>{t("chart.people.authority")}</span>
                  <span className="font-medium text-fg-muted">{displayAuthority(authorityStr, locale)}</span>
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                  {(name && snapshotAuthorityOtherPlain(authorityStr, locale, name)) ||
                    AUTHORITY_PLAIN[authorityStr] ||
                    AUTHORITY_COPY[authorityStr]?.summary ||
                    displayAuthority(authorityStr, locale)}
                </p>
                {needsEmotionalRespondConnector(strategyStr, authorityStr) ? (
                  <p className="mt-2 text-sm text-fg-secondary">
                    {name
                      ? SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR_OTHER[locale]
                      : SNAPSHOT_EMOTIONAL_RESPOND_CONNECTOR[locale]}
                  </p>
                ) : null}
                <ExpandButton
                  open={Boolean(expandedEssays.auth)}
                  onClick={() => toggleEssay("auth")}
                >
                  {expandedEssays.auth
                    ? t("chart.p1.hideEssay")
                    : authSectionCount >= 2
                      ? t("chart.p1.readMoreSections", { n: authSectionCount })
                      : t("chart.p1.readFullEssay")}
                </ExpandButton>
                {expandedEssays.auth ? (
                  <div className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                    <DeepDiveEssayBody text={authText} />
                    <ExpandButton open onClick={() => toggleEssay("auth")}>
                      {t("chart.p1.closeGuide")}
                    </ExpandButton>
                  </div>
                ) : null}
              </div>

              {/* Profile row (profile number included plainly, no green highlight) */}
              <div id="deep-dive-profile" className="px-4 py-3.5">
                <p className="flex items-center justify-between gap-2 text-xs font-semibold text-growth">
                  <span>{t("chart.people.profile")}</span>
                  <span className="font-medium text-fg-muted">{profileStr}</span>
                </p>
                <h3 className="mt-1 text-base font-semibold text-fg">
                  {profilePresentation(profileStr, "", locale).value}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                  {snapshotProfileLine(profileStr, locale, name || undefined)}
                </p>
                <ExpandButton
                  open={Boolean(expandedEssays.profile)}
                  onClick={() => toggleEssay("profile")}
                >
                  {expandedEssays.profile
                    ? t("chart.p1.hideEssay")
                    : profileSectionCount >= 2
                      ? t("chart.p1.readMoreSections", { n: profileSectionCount })
                      : t("chart.p1.readFullEssay")}
                </ExpandButton>
                {expandedEssays.profile ? (
                  <div className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-fg-secondary">
                    <DeepDiveEssayBody text={profileText} />
                    <ExpandButton open onClick={() => toggleEssay("profile")}>
                      {t("chart.p1.closeGuide")}
                    </ExpandButton>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Informative Deeper chart layers drawer (collapsed by default) */}
            <div data-testid="chart-deeper-layers" className="chart-ch-sheet">
              <button
                type="button"
                data-testid="chart-deeper-layers-toggle"
                aria-expanded={deeperOpen}
                onClick={() => setDeeperOpen((v) => !v)}
                className="chart-ch-trigger"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-fg">
                        {t("chart.p1.deeperLayersTitle")}
                      </span>
                      <span className="rounded-full border border-border bg-sunken px-2 py-0.5 text-xs font-medium text-fg-secondary">
                        {t("chart.p1.deeperLayersCount", { n: cross ? 3 : 2 })}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-fg-muted">
                      {deeperPreview}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-fg-muted transition-transform ${deeperOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {deeperOpen ? (
                <div className="space-y-2.5 border-t border-border p-3">
                  {/* Definition */}
                  <div id="deep-dive-definition" className="rounded-xl border border-border bg-sunken p-3.5">
                    <p className="flex items-center justify-between text-xs font-semibold text-growth">
                      <span>{t("chart.people.definition")}</span>
                      <span className="text-fg-muted">{areas.length}</span>
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-fg">{displayDefinition(definitionStr, locale)}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-fg-secondary">
                      {(name
                        ? snapshotDefinitionOtherCopy(definitionStr, locale, name)
                        : snapshotDefinitionCopy(definitionStr, locale)) ?? displayDefinition(definitionStr, locale)}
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
                            {(locale as DisplayLocale) === "es" ? "Puerta" : locale === "nl" ? "Poort" : "Gate"} {j.gate} ({Math.min(j.from, j.to)}-{Math.max(j.from, j.to)})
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
                        <ExpandButton open onClick={() => toggleEssay("def")}>
                          {t("chart.p1.closeGuide")}
                        </ExpandButton>
                      </div>
                    ) : null}
                  </div>

                  {/* Incarnation Cross */}
                  {cross ? (
                    <div id="deep-dive-incarnation-cross" className="rounded-xl border border-border bg-sunken p-3.5">
                      <p className="text-xs font-semibold text-growth">
                        {(locale as DisplayLocale) === "es" ? "Cruz de Encarnación" : locale === "nl" ? "Incarnatiekruis" : "Incarnation Cross"}
                      </p>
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
                          <ExpandButton open onClick={() => toggleEssay("cross")}>
                            {t("chart.p1.closeGuide")}
                          </ExpandButton>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Nested Planetary Activations disclosure (Big 4 + Expand to All 13) */}
                  <div id="deep-dive-planets" data-testid="chart-planets-disclosure" className="rounded-xl border border-border bg-sunken">
                    <button
                      type="button"
                      aria-expanded={planetsOpen}
                      onClick={() => setPlanetsOpen((v) => !v)}
                      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-fg transition hover:opacity-90"
                    >
                      <span className="truncate">{t("chart.p1.planetsTitle")}</span>
                      <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-fg-muted">
                        <span>{t("chart.p1.planetsSub")}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-fg-muted transition-transform ${planetsOpen ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    {planetsOpen ? (
                      <div className="border-t border-border px-3.5 pb-3.5 pt-3">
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
                                            : "border-transparent text-energy-ink hover:bg-elevated"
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
                                            : "border-transparent text-fg hover:bg-elevated"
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
                          className="mt-3 flex min-h-10 w-full items-center justify-between rounded-xl border border-border bg-elevated px-3.5 text-xs font-semibold text-fg transition hover:border-growth"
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
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Quiet expand-all footer */}
            <div
              data-testid="chart-expand-all-bar"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-sunken px-3.5 py-2.5"
            >
              <span className="text-xs text-fg-muted">
                {t("chart.p1.expandAllPrompt")}
              </span>
              <button
                type="button"
                data-testid="chart-expand-all-btn"
                onClick={handleToggleAllGuides}
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-elevated px-3 py-1 text-xs font-semibold text-fg transition hover:border-growth"
              >
                {allGuidesOpen ? t("chart.p1.collapseAllBtn") : t("chart.p1.expandAllBtn")}
              </button>
            </div>
          </>
        ) : null}

        {effectiveTab === "centers" ? (
          <ChartCentersSheet
            key={`${chartIdentity}:${tabResetSeq}`}
            centerFilter={centerFilter}
            onCenterFilterChange={setCenterFilter}
            definedCenters={definedCenters}
            activeChannels={activeChannels}
            activatedGates={activatedGates}
            selection={selection}
            onSelect={onSelect}
            onHighlightCenterOnMap={onHighlightCenterOnMap ?? onSelect}
            savedPeople={savedPeople}
            currentChartId={currentChartId}
            personName={name}
            centerExpandRequest={centerExpandRequest}
            CENTER_COPY={CENTER_COPY}
          />
        ) : null}

        {effectiveTab === "channels" ? (
          <div className="space-y-3">
            <ChartChannelsSheet
              key={`${chartIdentity}:${tabResetSeq}`}
              activeChannels={activeChannels}
              selection={selection}
              onHighlightChannelOnMap={onHighlightChannelOnMap ?? onSelect}
              personalityGates={personalityGates}
              designGates={designGates}
              personName={name}
              currentChartId={currentChartId}
              channelExpandRequest={channelExpandRequest}
              channelMeaning={channelMeaning}
            />

            <div className="rounded-[18px] border border-border bg-elevated p-4">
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

        {effectiveTab === "mind_style" && mindStyleEnabled ? (
          <div data-testid="chart-mindstyle-tab-panel" className="chart-mindstyle-shell space-y-3">
            <MindStyleSection
              key={`${mindStyleChartId ?? "self"}:${tabResetSeq}`}
              enabled={mindStyleEnabled}
              chartId={mindStyleChartId}
              inDedicatedTab
            />
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4">
        <LiteracyCoach
          variant="chart"
          personName={name}
          includeMindStyle={mindStyleEnabled}
          onJump={(targetId, meta) => onCoachJump(targetId, meta?.deepDiveTab)}
        />
        {!name && onOpenWelcomeStory ? (
          <button
            type="button"
            data-testid="chart-reopen-welcome-story"
            onClick={() => onOpenWelcomeStory(0)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-2 text-xs font-medium text-fg transition hover:border-growth hover:text-growth-ink"
          >
            {t("welcome.starter.reopenPill")}
          </button>
        ) : null}
      </div>
    </section>
  );
}
