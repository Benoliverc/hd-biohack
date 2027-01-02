"use client";

import Link from "next/link";
import { useEffect, useId } from "react";
import { X } from "lucide-react";
import type { SavedChartRow } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useHdCopyLazy } from "@/lib/essays/useHdCopyLazy";
import { centerInspectorCopy } from "@/lib/essays/chartVoiceInspector";
import { channelEssayForPerson, useChartVoiceDeepLazy } from "@/lib/essays/chartVoiceDeep";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";
import { snapshotStrategyCopy, snapshotStrategyOtherCopy } from "@/lib/essays/snapshotShortCopy";
import { snapshotAuthorityOtherPlain } from "@/lib/essays/snapshotOtherPersonCopy";
import {
  digestionLiteracy,
  motivationLiteracy,
  perspectiveLiteracy,
  snapshotVariableCaveat,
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
} from "@/lib/essays/snapshotEnvironmentCopy";
import { crossGateMeaning } from "@/lib/incarnationCrossGateMeanings";
import { ES_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.es";
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import {
  displayAuthority,
  displayCenter,
  displayStrategy,
  displayVariableValue,
  type CenterKey,
  type DisplayLocale,
} from "@/lib/hdCore";
import { openCenterQuestionKey, openCenterQuestionOtherKey } from "@/lib/openCenterQuestions";
import { typeCompassInfo } from "@/lib/chartSynthesisCopy";
import {
  findCircleCenterDefiners,
  findCircleGateBridges,
  openCenterContrast,
} from "@/lib/chartCircleBridge";
import {
  CENTER_GATES,
  CHANNEL_NAMES,
  CHANNELS,
  GATE_TO_CENTER,
  PLANET_GLYPH,
  centerFamily,
  channelKey,
  normCenter,
} from "@/lib/bodygraphGeometryV2";
import {
  LINE_META,
  PLANET_META,
  channelCircuitLabel,
  type ActiveChannelSummary,
  type ChartSelection,
  type ChartTab,
  type VariableKey,
} from "@/lib/chartBodygraphInteractive";

type Activation = {
  planet?: unknown;
  gate?: unknown;
  line?: unknown;
  label?: unknown;
};

export type ChartInspectorPanelProps = {
  variant: "desktop" | "sheet";
  selection: ChartSelection | null;
  onSelect: (next: ChartSelection | null) => void;
  onOpenVisualKey: () => void;
  onJumpToCenterDeepDive?: (center: CenterKey) => void;
  onJumpToChannelDeepDive?: (channelKey: string) => void;
  onJumpToTab?: (tab: ChartTab) => void;
  chart: Record<string, unknown>;
  definedCenters: string[];
  activeChannels: ActiveChannelSummary[];
  activatedGates: Set<number>;
  joiningGateSet: Set<number>;
  transitGateSet: Set<number>;
  personality: Activation[];
  design: Activation[];
  personalityGates: Set<number>;
  designGates: Set<number>;
  typeName: string;
  strategy: string;
  authority: string;
  personName?: string;
  timeUnknown?: boolean;
  variableArrows?: VariableArrows;
  liveSkyGateSet?: Set<number>;
  skyLayerOn?: boolean;
  onShowSkyLayer?: () => void;
  savedPeople?: readonly SavedChartRow[];
  currentChartId?: number | null;
  onSwitchPersonById?: (personId: number) => void;
  onOpenSoulForPerson?: (personId: number) => void;
};

function readGateLine(row: Activation): { gate: number; line: number | null } | null {
  const label = String(row.label ?? "");
  if (label.includes(".")) {
    const [gRaw, lRaw] = label.split(".");
    const g = Number(gRaw);
    const l = Number(lRaw);
    if (Number.isFinite(g) && g > 0) {
      return { gate: g, line: Number.isFinite(l) && l > 0 ? l : null };
    }
  }
  const g = Number(row.gate);
  const l = Number(row.line);
  if (!Number.isFinite(g) || g <= 0) return null;
  return { gate: g, line: Number.isFinite(l) && l > 0 ? l : null };
}

function variableTitle(key: VariableKey, locale: string): string {
  if (locale === "es") {
    if (key === "digestion") return "Digestión";
    if (key === "environment") return "Entorno";
    if (key === "perspective") return "Perspectiva";
    return "Motivación";
  }
  if (locale !== "nl") {
    if (key === "digestion") return "Digestion";
    if (key === "environment") return "Environment";
    if (key === "perspective") return "Perspective";
    return "Motivation";
  }
  if (key === "digestion") return "Spijsvertering";
  if (key === "environment") return "Omgeving";
  if (key === "perspective") return "Perspectief";
  return "Motivatie";
}

function localizedChannelName(key: string, fallback: string, locale: string): string {
  if (locale === "es" && ES_SOUL_CHANNEL_NAMES[key]) return ES_SOUL_CHANNEL_NAMES[key];
  if (locale === "nl" && NL_SOUL_CHANNEL_NAMES[key]) return NL_SOUL_CHANNEL_NAMES[key];
  return fallback || CHANNEL_NAMES[key] || key;
}

function firstParagraph(text: string): string {
  const part = text.split(/\n\n+/)[0]?.trim() || "";
  if (part.length <= 240) return part;
  const cut = part.slice(0, 236);
  const dot = cut.lastIndexOf(".");
  return dot > 100 ? cut.slice(0, dot + 1) : `${cut}...`;
}

export function ChartInspectorPanel({
  variant,
  selection,
  onSelect,
  onOpenVisualKey,
  onJumpToCenterDeepDive,
  onJumpToChannelDeepDive,
  onJumpToTab,
  chart,
  definedCenters,
  activeChannels,
  activatedGates,
  joiningGateSet,
  transitGateSet,
  personality,
  design,
  personalityGates,
  designGates,
  typeName,
  strategy,
  authority,
  personName = "",
  timeUnknown = false,
  variableArrows,
  liveSkyGateSet,
  skyLayerOn = false,
  onShowSkyLayer,
  savedPeople = [],
  currentChartId = null,
  onSwitchPersonById,
  onOpenSoulForPerson,
}: ChartInspectorPanelProps) {
  const { t, locale } = useI18n();
  useChartVoiceDeepLazy(locale);
  const { CENTER_COPY, AUTHORITY_PLAIN, AUTHORITY_COPY, channelMeaning } = useHdCopyLazy();
  const titleId = useId();
  useDialogFocusReturn(variant === "sheet" && Boolean(selection));
  const dialogAttrs = variant === "sheet" ? {} : { role: "dialog" as const, "aria-modal": "false" as const, "aria-labelledby": titleId };
  useEffect(() => {
    if (variant !== "sheet" || !selection) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSelect(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [variant, selection, onSelect]);
  const definedSet = new Set(definedCenters.map(normCenter));
  const name = personName.trim();
  const skyGates = liveSkyGateSet ?? transitGateSet;

  const renderContent = () => {
    if (!selection) {
      const sampleOpenCenter = (["Heart", "G", "Sacral", "Head"] as CenterKey[]).find(
        (c) => !definedSet.has(c),
      ) ?? "Heart";
      return (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-growth">{t("chart.p1.inspectorEmptyKicker")}</p>
          <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
            {t("chart.p1.inspectorEmptyTitle")}
          </h3>
          <p className="text-sm leading-relaxed text-fg-secondary">
            {t("chart.p1.inspectorEmptyBody")}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => onSelect({ kind: "center", center: sampleOpenCenter })}
              className="rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-semibold text-growth-ink transition hover:opacity-90"
            >
              {t("chart.p1.tryOpenCenter", { center: displayCenter(sampleOpenCenter, locale) })}
            </button>
            <button
              type="button"
              onClick={() => onSelect({ kind: "planet", side: "personality", planet: "Sun" })}
              className="rounded-full border border-energy bg-energy-soft px-3 py-1 text-xs font-semibold text-energy-ink transition hover:opacity-90"
            >
              {t("chart.p1.trySun")}
            </button>
            <button
              type="button"
              onClick={onOpenVisualKey}
              className="rounded-full border border-border bg-sunken px-3 py-1 text-xs font-medium text-fg-secondary transition hover:text-fg"
            >
              ? {t("chart.p1.visualKey")}
            </button>
          </div>
        </div>
      );
    }

    if (selection.kind === "center") {
      const isDef = definedSet.has(selection.center);
      const selfCopy = CENTER_COPY[selection.center];
      const copy = name
        ? centerInspectorCopy(selection.center, locale, name) ?? selfCopy
        : selfCopy;
      const openQKey = !isDef
        ? name
          ? openCenterQuestionOtherKey(selection.center)
          : openCenterQuestionKey(selection.center)
        : null;
      const openQuestion = openQKey ? (name ? t(openQKey, { name }) : t(openQKey)) : null;
      const contrast = !isDef ? openCenterContrast(selection.center, locale) : null;
      const circleDefiners =
        !isDef && savedPeople.length > 0
          ? findCircleCenterDefiners({
              center: selection.center,
              currentChartId,
              savedPeople,
              personFallback: t("chart.people.personFallback"),
              youLabel: t("chart.people.youLabel"),
            })
          : [];
      const selfDefinesForOther = Boolean(name && circleDefiners.some((h) => h.isSelf));
      const friendDefiners = circleDefiners.filter((h) => !h.isSelf);
      const activeHere = (CENTER_GATES[selection.center] || []).filter((g) => activatedGates.has(g));
      const chHere = activeChannels.filter(
        (c) => GATE_TO_CENTER[c.a] === selection.center || GATE_TO_CENTER[c.b] === selection.center,
      );
      const fam = isDef ? centerFamily(selection.center) : null;
      return (
        <div
          data-testid="chart-center-inspector"
          {...dialogAttrs}
          className="chart-v9-inspector space-y-2.5"
        >
          <div>
            <p
              className={`text-xs font-semibold ${
                fam === "clay" ? "text-energy-ink" : isDef ? "text-growth" : "text-fg-muted"
              }`}
            >
              {isDef ? t("chart.deepDive.definedConsistent") : t("chart.deepDive.openAmplifies")}
            </p>
            <h3 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-fg">
              {displayCenter(selection.center, locale)}
            </h3>
          </div>
          {openQuestion ? (
            <div data-testid="chart-inspector-open-checkin" className="chart-checkin-box space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-energy-ink">
                {name ? t("chart.p1.notSelfCheckInOther", { name }) : t("chart.p1.notSelfCheckIn")}
              </p>
              <p className="chart-checkin-quote display-serif">
                &ldquo;{openQuestion}&rdquo;
              </p>
            </div>
          ) : null}
          {contrast ? (
            <div
              data-testid="chart-inspector-open-contrast"
              className="grid grid-cols-2 gap-2"
            >
              <div className="rounded-xl border border-growth bg-canvas p-2.5">
                <p className="text-xs font-semibold text-growth">
                  {t("chart.p1.whenGrounded")}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-fg-secondary">
                  {contrast.grounded}
                </p>
              </div>
              <div className="rounded-xl border border-energy bg-canvas p-2.5">
                <p className="text-xs font-semibold text-energy-ink">
                  {t("chart.p1.whenAmplified")}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-fg-secondary">
                  {contrast.amplified}
                </p>
              </div>
            </div>
          ) : null}
          {selfDefinesForOther ? (
            <div
              data-testid="chart-inspector-circle-cond"
              className="rounded-xl border border-growth bg-growth-soft px-3 py-2 text-xs text-growth-ink"
            >
              <span className="font-semibold">{t("chart.p1.definedByYou")}</span>{" "}
              {t("chart.p1.definedByYouBody", {
                name,
                center: displayCenter(selection.center, locale),
              })}
            </div>
          ) : friendDefiners.length > 0 ? (
            <div
              data-testid="chart-inspector-circle-cond"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-sunken px-3 py-2 text-xs text-fg-secondary"
            >
              <span>
                {t("chart.p1.definedInCircle")}{" "}
                <strong className="text-fg">
                  {friendDefiners.map((h) => h.name).join(", ")}
                </strong>
              </span>
              {onSwitchPersonById ? (
                <button
                  type="button"
                  onClick={() => onSwitchPersonById(friendDefiners[0].personId)}
                  className="font-semibold text-growth underline underline-offset-2"
                >
                  {t("chart.p1.viewPerson", { name: friendDefiners[0].name })} →
                </button>
              ) : null}
            </div>
          ) : null}
          {copy ? (
            <p className="text-sm leading-relaxed text-fg-secondary">
              {isDef ? copy.defined : copy.open}
            </p>
          ) : null}
          {copy?.bodyHint ? (
            <p className="text-xs text-fg-muted">{t("chart.deepDive.bodyHint", { hint: copy.bodyHint })}</p>
          ) : null}
          <div className="rounded-xl border border-border bg-sunken p-2.5 text-xs text-fg-secondary">
            <p className="font-semibold text-fg">
              {t("chart.p1.activeGatesHere", { n: activeHere.length })}
            </p>
            {activeHere.length ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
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
            ) : (
              <p className="mt-1 text-fg-muted">{t("chart.p1.noActiveGatesHere")}</p>
            )}
          </div>
          {chHere.length ? (
            <div className="flex flex-wrap gap-1.5">
              {chHere.map((ch) => (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => onSelect({ kind: "channel", key: ch.key, a: ch.a, b: ch.b })}
                  className="rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink"
                >
                  {ch.key} {localizedChannelName(ch.key, ch.name, locale)}
                </button>
              ))}
            </div>
          ) : null}
          {name ? (
            <p className="text-xs text-fg-muted">{t("chart.deepDive.otherPersonNote", { name })}</p>
          ) : null}
          <button
            type="button"
            data-testid="chart-center-inspector-deep-dive"
            onClick={() => {
              onSelect(null);
              if (onJumpToCenterDeepDive) onJumpToCenterDeepDive(selection.center);
              else onJumpToTab?.("centers");
            }}
            className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-growth hover:underline"
          >
            {t("chart.people.readMoreInDeepDive")} →
          </button>
        </div>
      );
    }

    if (selection.kind === "channel") {
      const ch = activeChannels.find((c) => c.key === selection.key);
      const isCompleteNatal = Boolean(ch);
      const holdsA = activatedGates.has(selection.a);
      const holdsB = activatedGates.has(selection.b);
      const skyA = skyGates.has(selection.a);
      const skyB = skyGates.has(selection.b);
      const isSkyBridge = !isCompleteNatal && ((holdsA && skyB) || (holdsB && skyA));
      const heldGate = holdsA && !holdsB ? selection.a : holdsB && !holdsA ? selection.b : null;
      const missingGate = heldGate === selection.a ? selection.b : heldGate === selection.b ? selection.a : null;
      const chName = localizedChannelName(selection.key, ch?.name || "", locale);
      const pHas = personalityGates.has(selection.a) || personalityGates.has(selection.b);
      const dHas = designGates.has(selection.a) || designGates.has(selection.b);
      const ownLabel = pHas && dHas
        ? t("chart.p1.wiredBoth")
        : dHas
          ? t("chart.p1.wiredDesign")
          : t("chart.p1.wiredPersonality");
      const fullEssay = name
        ? channelEssayForPerson([selection.a, selection.b], ch?.name || CHANNEL_NAMES[selection.key] || "", locale, name)
        : channelMeaning([selection.a, selection.b], ch?.name || CHANNEL_NAMES[selection.key] || "");
      const ca = GATE_TO_CENTER[selection.a];
      const cb = GATE_TO_CENTER[selection.b];
      const statusBadgeCls = isCompleteNatal
        ? "border-growth bg-growth-soft text-growth-ink"
        : isSkyBridge
          ? "border-dashed border-energy bg-energy-soft text-energy-ink"
          : "border-dashed border-border bg-sunken text-fg-secondary";
      const statusLabel = isCompleteNatal
        ? t("chart.p1.activeChannelBadge")
        : isSkyBridge
          ? t("chart.p1.activeBridgeToday")
          : missingGate
            ? t("chart.p1.needsGateBadge", { g: missingGate })
            : t("chart.p1.incompleteChannelKicker");
      return (
        <div className="chart-v9-inspector space-y-2.5" {...dialogAttrs}>
          <div>
            <p
              className={`text-xs font-semibold ${
                isSkyBridge
                  ? "text-energy-ink"
                  : !isCompleteNatal
                    ? "text-fg-muted"
                    : dHas && !pHas
                      ? "text-energy-ink"
                      : "text-growth"
              }`}
            >
              {isCompleteNatal
                ? `${ch ? channelCircuitLabel(ch.key, locale) : t("chart.v9.bridges")} · ${selection.key}`
                : isSkyBridge
                  ? `${t("chart.p1.tempSkyChannelKicker")} · ${selection.key}`
                  : `${t("chart.p1.incompleteChannelKicker")} · ${selection.key}`}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
                {selection.key} {chName}
              </h3>
              <span
                data-channel-state={isCompleteNatal ? "complete" : isSkyBridge ? "sky-bridge" : "hanging"}
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeCls}`}
              >
                {statusLabel}
              </span>
            </div>
          </div>
          {!isCompleteNatal && heldGate && missingGate ? (
            <div
              className={`rounded-xl border border-dashed p-2.5 text-xs space-y-1 ${
                isSkyBridge ? "border-energy bg-energy-soft" : "border-border bg-sunken"
              }`}
            >
              <p className={`font-semibold ${isSkyBridge ? "text-energy-ink" : "text-fg"}`}>
                {isSkyBridge ? t("chart.p1.skyBridgeKicker") : t("chart.p1.hangingReachKicker")}
              </p>
              <p className="leading-relaxed text-fg-secondary">
                {isSkyBridge
                  ? name
                    ? t("chart.p1.skyBridgeBodyOther", {
                        name,
                        missing: missingGate,
                        key: selection.key,
                        channel: chName,
                      })
                    : t("chart.p1.skyBridgeBody", {
                        missing: missingGate,
                        key: selection.key,
                        channel: chName,
                      })
                  : name
                    ? t("chart.p1.channelNeedsGateNoteOther", {
                        name,
                        held: heldGate,
                        missing: missingGate,
                      })
                    : t("chart.p1.channelNeedsGateNote", {
                        held: heldGate,
                        missing: missingGate,
                      })}
              </p>
              {isSkyBridge && !skyLayerOn && onShowSkyLayer ? (
                <button
                  type="button"
                  onClick={onShowSkyLayer}
                  className="pt-0.5 text-xs font-semibold text-energy-ink underline underline-offset-2"
                >
                  {t("chart.p1.showOnSkyLens")} →
                </button>
              ) : null}
            </div>
          ) : null}
          <p className="text-sm leading-relaxed text-fg-secondary">{firstParagraph(fullEssay)}</p>
          <div className="rounded-xl border border-border bg-sunken p-2.5 text-xs leading-relaxed text-fg-secondary">
            {ch ? (
              <div>
                <strong className="text-fg">{t("chart.p1.wiredBy")}</strong> {ownLabel}
              </div>
            ) : null}
            <div>
              <strong className="text-fg">{t("chart.p1.connects")}</strong>{" "}
              {ca ? displayCenter(ca, locale) : ""} ↔ {cb ? displayCenter(cb, locale) : ""}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelect({ kind: "gate", gate: selection.a })}
              className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
            >
              {(locale as DisplayLocale) === "es" ? "Puerta" : locale === "nl" ? "Poort" : "Gate"} {selection.a} · {crossGateMeaning(selection.a).shortName}
            </button>
            <button
              type="button"
              onClick={() => onSelect({ kind: "gate", gate: selection.b })}
              className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
            >
              {(locale as DisplayLocale) === "es" ? "Puerta" : locale === "nl" ? "Poort" : "Gate"} {selection.b} · {crossGateMeaning(selection.b).shortName}
            </button>
            {isCompleteNatal ? (
              <button
                type="button"
                data-testid="chart-channel-inspector-deep-dive"
                onClick={() => {
                  onSelect(null);
                  if (onJumpToChannelDeepDive) onJumpToChannelDeepDive(selection.key);
                  else onJumpToTab?.("channels");
                }}
                className="inline-flex items-center px-1 text-xs font-semibold text-growth hover:underline"
              >
                {t("chart.p1.readFullEssay")} →
              </button>
            ) : null}
          </div>
        </div>
      );
    }

    if (selection.kind === "gate") {
      const g = selection.gate;
      const gInfo = crossGateMeaning(g);
      const origins: Array<{ side: "design" | "personality"; planet: string; line: number | null }> = [];
      for (const row of design) {
        const parsed = readGateLine(row);
        if (parsed?.gate === g && row.planet) {
          origins.push({ side: "design", planet: String(row.planet), line: parsed.line });
        }
      }
      for (const row of personality) {
        const parsed = readGateLine(row);
        if (parsed?.gate === g && row.planet) {
          origins.push({ side: "personality", planet: String(row.planet), line: parsed.line });
        }
      }
      const isJoin = joiningGateSet.has(g) && origins.length === 0;
      const isSky = transitGateSet.has(g) && origins.length === 0;
      const isNatalAndSky = transitGateSet.has(g) && origins.length > 0;
      const userHoldsGate = activatedGates.has(g) || origins.length > 0;
      const homeCenter = GATE_TO_CENTER[g] as CenterKey | undefined;
      const pairs = CHANNELS.filter(([a, b]) => a === g || b === g).map(([a, b]) => {
        const key = channelKey(a, b);
        const partnerGate = a === g ? b : a;
        const isCompleteNatal = activeChannels.some((c) => c.key === key);
        const isSkyBridged = !isCompleteNatal && userHoldsGate && skyGates.has(partnerGate);
        return {
          a: Math.min(a, b),
          b: Math.max(a, b),
          key,
          partnerGate,
          isCompleteNatal,
          isSkyBridged,
        };
      });
      const incompletePairs = pairs.filter((pr) => !pr.isCompleteNatal);
      const featuredReach =
        !isJoin && !isSky && userHoldsGate
          ? incompletePairs.find((pr) => pr.isSkyBridged) ?? incompletePairs[0] ?? null
          : null;

      return (
        <div className="chart-v9-inspector space-y-2.5" {...dialogAttrs}>
          <div>
            <p
              className={`text-xs font-semibold ${
                isSky || featuredReach?.isSkyBridged ? "text-energy-ink" : "text-growth"
              }`}
            >
              {isJoin
                ? t("chart.p1.joiningGateKicker")
                : isSky
                  ? t("chart.p1.transitGateKicker")
                  : `${(locale as DisplayLocale) === "es" ? "Puerta" : locale === "nl" ? "Poort" : "Gate"} ${g}${homeCenter ? ` · ${displayCenter(homeCenter, locale)}` : ""}`}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
                {(locale as DisplayLocale) === "es" ? "Puerta" : locale === "nl" ? "Poort" : "Gate"} {g}: {gInfo.shortName}
              </h3>
              {isNatalAndSky ? (
                <span
                  data-testid="chart-inspector-sky-active"
                  className="inline-flex items-center rounded-full border border-energy bg-energy-soft px-2 py-0.5 text-[11px] font-semibold text-energy-ink"
                >
                  {t("chart.p1.activeInTodaySky")}
                </span>
              ) : null}
            </div>
          </div>
          <p className="text-sm leading-relaxed text-fg-secondary">
            {isJoin
              ? name
                ? t("chart.p1.joiningGateBodyOther", { name, gate: g })
                : t("chart.p1.joiningGateBody", { gate: g })
              : isSky
                ? name
                  ? t("chart.p1.transitGateBodyOther", { name })
                  : t("chart.p1.transitGateBody")
                : gInfo[locale]}
          </p>
          {featuredReach ? (
            <div
              data-testid="chart-inspector-hanging-reach"
              className={`rounded-xl border border-dashed p-2.5 text-xs space-y-1 ${
                featuredReach.isSkyBridged
                  ? "border-energy bg-energy-soft"
                  : "border-border bg-sunken"
              }`}
            >
              <p
                className={`font-semibold ${
                  featuredReach.isSkyBridged ? "text-energy-ink" : "text-fg"
                }`}
              >
                {featuredReach.isSkyBridged
                  ? t("chart.p1.skyBridgeKicker")
                  : t("chart.p1.hangingReachKicker")}
              </p>
              <p className="leading-relaxed text-fg-secondary">
                {featuredReach.isSkyBridged
                  ? name
                    ? t("chart.p1.skyBridgeBodyOther", {
                        name,
                        missing: featuredReach.partnerGate,
                        key: featuredReach.key,
                        channel: localizedChannelName(featuredReach.key, "", locale),
                      })
                    : t("chart.p1.skyBridgeBody", {
                        missing: featuredReach.partnerGate,
                        key: featuredReach.key,
                        channel: localizedChannelName(featuredReach.key, "", locale),
                      })
                  : name
                    ? t("chart.p1.hangingReachBodyOther", {
                        name,
                        missing: featuredReach.partnerGate,
                        channel: localizedChannelName(featuredReach.key, "", locale),
                      })
                    : t("chart.p1.hangingReachBody", {
                        missing: featuredReach.partnerGate,
                        channel: localizedChannelName(featuredReach.key, "", locale),
                      })}
              </p>
              {featuredReach.isSkyBridged && !skyLayerOn && onShowSkyLayer ? (
                <button
                  type="button"
                  data-testid="chart-inspector-show-sky"
                  onClick={onShowSkyLayer}
                  className="pt-0.5 text-xs font-semibold text-energy-ink underline underline-offset-2"
                >
                  {t("chart.p1.showOnSkyLens")} →
                </button>
              ) : null}
            </div>
          ) : null}
          {featuredReach && savedPeople.length > 0 ? (() => {
            const bridgeHits = findCircleGateBridges({
              targetMissingGate: featuredReach.partnerGate,
              channelKey: featuredReach.key,
              channelName: localizedChannelName(featuredReach.key, "", locale),
              isSplitBridge: joiningGateSet.has(featuredReach.partnerGate),
              currentChartId,
              savedPeople,
              personFallback: t("chart.people.personFallback"),
              youLabel: t("chart.people.youLabel"),
            });
            if (bridgeHits.length === 0) return null;
            const youHit = Boolean(name && bridgeHits.some((h) => h.isSelf));
            const others = bridgeHits.filter((h) => !h.isSelf);
            const namesText = others.map((h) => h.name).join(", ");
            const soulTargetId = youHit ? currentChartId : others[0]?.personId ?? null;
            const bodyText = youHit
              ? t("chart.p1.youHoldGateBody", {
                  missing: featuredReach.partnerGate,
                  key: featuredReach.key,
                  channel: localizedChannelName(featuredReach.key, "", locale),
                })
              : (others.length === 1
                  ? t("chart.p1.circleHoldsGate", {
                      names: namesText,
                      missing: featuredReach.partnerGate,
                    })
                  : t("chart.p1.circleHoldsGatePlural", {
                      names: namesText,
                      missing: featuredReach.partnerGate,
                    })) +
                (joiningGateSet.has(featuredReach.partnerGate)
                  ? t("chart.p1.circleSplitSuffix")
                  : "");
            if (!youHit && others.length === 0) return null;
            return (
              <div
                data-testid="chart-inspector-circle-bridge"
                className="space-y-1 rounded-xl border border-growth bg-growth-soft p-2.5 text-xs text-growth-ink"
              >
                <p className="font-semibold">
                  ✦{" "}
                  {youHit
                    ? t("chart.p1.youCompleteFor", { name })
                    : t("chart.p1.bridgedInCircle")}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{bodyText}</span>
                  <Link
                    href="/soul"
                    onClick={() => {
                      if (soulTargetId != null) onOpenSoulForPerson?.(soulTargetId);
                    }}
                    className="shrink-0 font-semibold underline underline-offset-2"
                  >
                    {t("chart.p1.openInSoul")} ↗
                  </Link>
                </div>
              </div>
            );
          })() : null}
          {origins.length ? (
            <div className="space-y-1 rounded-xl border border-border bg-sunken p-2.5 text-xs text-fg-secondary">
              {origins.map((o) => {
                const pm = PLANET_META[o.planet];
                const label = pm ? pm.name[locale] : o.planet.replace("_", " ");
                return (
                  <button
                    key={`${o.side}-${o.planet}`}
                    type="button"
                    onClick={() => onSelect({ kind: "planet", side: o.side, planet: o.planet })}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-left transition hover:bg-elevated"
                  >
                    <span className="font-semibold text-fg">
                      {o.side === "design"
                        ? (locale as DisplayLocale) === "es" ? "Diseño" : "Design"
                        : (locale as DisplayLocale) === "es" ? "Personalidad" : "Personality"}{" "}
                      {PLANET_GLYPH[o.planet] || ""} {label}
                    </span>
                    <span className="tabular-nums text-fg-muted">
                      {o.line
                        ? `${(locale as DisplayLocale) === "es" ? "Línea" : locale === "nl" ? "Lijn" : "Line"} ${o.line}`
                        : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {homeCenter ? (
              <button
                type="button"
                onClick={() => onSelect({ kind: "center", center: homeCenter })}
                className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
              >
                {t("chart.p1.inspectCenter", { center: displayCenter(homeCenter, locale) })}
              </button>
            ) : null}
            {pairs.map((pr) => {
              const chName = localizedChannelName(pr.key, "", locale);
              const pillCls = pr.isCompleteNatal
                ? "border-growth bg-growth-soft font-semibold text-growth-ink"
                : pr.isSkyBridged
                  ? "border-dashed border-energy bg-energy-soft font-semibold text-energy-ink"
                  : "border-dashed border-border bg-sunken font-medium text-fg-secondary hover:border-fg-muted";
              const suffix = pr.isCompleteNatal
                ? t("chart.p1.activeChannelBadge")
                : pr.isSkyBridged
                  ? t("chart.p1.activeBridgeToday")
                  : t("chart.p1.needsGateBadge", { g: pr.partnerGate });
              const chState = pr.isCompleteNatal
                ? "complete"
                : pr.isSkyBridged
                  ? "sky-bridge"
                  : "hanging";
              return (
                <button
                  key={pr.key}
                  type="button"
                  data-channel-state={chState}
                  onClick={() => onSelect({ kind: "channel", key: pr.key, a: pr.a, b: pr.b })}
                  className={`rounded-full border px-2.5 py-1 text-xs transition ${pillCls}`}
                >
                  {pr.key} {chName} · {suffix}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (selection.kind === "planet") {
      const rows = selection.side === "design" ? design : personality;
      const row = rows.find((r) => String(r.planet || "") === selection.planet);
      const parsed = row ? readGateLine(row) : null;
      const meta = PLANET_META[selection.planet];
      const isD = selection.side === "design";
      const homeCenter = parsed ? (GATE_TO_CENTER[parsed.gate] as CenterKey | undefined) : undefined;
      const planetPairs = parsed
        ? CHANNELS.filter(([a, b]) => a === parsed.gate || b === parsed.gate).map(([a, b]) => {
            const key = channelKey(a, b);
            const partnerGate = a === parsed.gate ? b : a;
            const isCompleteNatal = activeChannels.some((c) => c.key === key);
            const isSkyBridged = !isCompleteNatal && skyGates.has(partnerGate);
            return {
              a: Math.min(a, b),
              b: Math.max(a, b),
              key,
              partnerGate,
              isCompleteNatal,
              isSkyBridged,
            };
          })
        : [];
      return (
        <div className="chart-v9-inspector space-y-2.5" {...dialogAttrs}>
          <div>
            <p className={`text-xs font-semibold ${isD ? "text-energy-ink" : "text-growth"}`}>
              {isD ? t("chart.p1.designSideNote") : t("chart.p1.personalitySideNote")}
            </p>
            <h3 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-fg">
              <span>{PLANET_GLYPH[selection.planet] || ""}</span>{" "}
              {meta ? meta.name[locale] : selection.planet.replace("_", " ")}
              {parsed ? ` · ${parsed.gate}${parsed.line ? `.${parsed.line}` : ""}` : ""}
            </h3>
          </div>
          {meta ? (
            <p className="text-sm leading-relaxed text-fg-secondary">
              <strong className="text-fg">{meta.weight[locale]}.</strong> {meta.desc[locale]}
            </p>
          ) : null}
          {parsed ? (
            <div className="rounded-xl border border-border bg-sunken p-2.5 text-xs leading-relaxed text-fg-secondary">
              <strong className="text-fg">
                {(locale as DisplayLocale) === "es" ? "Puerta" : locale === "nl" ? "Poort" : "Gate"} {parsed.gate}: {crossGateMeaning(parsed.gate).shortName}
              </strong>
              {homeCenter ? ` · ${displayCenter(homeCenter, locale)}` : ""}
              <p className="mt-1">{crossGateMeaning(parsed.gate)[locale]}</p>
              {parsed.line && LINE_META[parsed.line] ? (
                <p className="mt-1 text-fg-muted">{LINE_META[parsed.line][locale]}</p>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {parsed ? (
              <button
                type="button"
                onClick={() => onSelect({ kind: "gate", gate: parsed.gate })}
                className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
              >
                {t("chart.p1.inspectGate", { g: parsed.gate })}
              </button>
            ) : null}
            {homeCenter ? (
              <button
                type="button"
                onClick={() => onSelect({ kind: "center", center: homeCenter })}
                className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
              >
                {t("chart.p1.inspectCenter", { center: displayCenter(homeCenter, locale) })}
              </button>
            ) : null}
            {planetPairs.map((pr) => {
              const chName = localizedChannelName(pr.key, "", locale);
              const pillCls = pr.isCompleteNatal
                ? "border-growth bg-growth-soft font-semibold text-growth-ink"
                : pr.isSkyBridged
                  ? "border-dashed border-energy bg-energy-soft font-semibold text-energy-ink"
                  : "border-dashed border-border bg-sunken font-medium text-fg-secondary hover:border-fg-muted";
              const suffix = pr.isCompleteNatal
                ? t("chart.p1.activeChannelBadge")
                : pr.isSkyBridged
                  ? t("chart.p1.activeBridgeToday")
                  : t("chart.p1.needsGateBadge", { g: pr.partnerGate });
              const chState = pr.isCompleteNatal
                ? "complete"
                : pr.isSkyBridged
                  ? "sky-bridge"
                  : "hanging";
              return (
                <button
                  key={pr.key}
                  type="button"
                  data-channel-state={chState}
                  onClick={() => onSelect({ kind: "channel", key: pr.key, a: pr.a, b: pr.b })}
                  className={`rounded-full border px-2.5 py-1 text-xs transition ${pillCls}`}
                >
                  {pr.key} {chName} · {suffix}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (selection.kind === "variable") {
      const k = selection.variable;
      const dir = variableArrows?.[k] ?? null;
      const dirLabel = dir === "left" ? t("chart.p1.activeDir") : t("chart.p1.receptiveDir");
      const rawVal = chart[k];
      let copyText = "";
      let caveat = "";
      if (k === "digestion" && isDigestionName(rawVal)) {
        copyText = digestionLiteracy(rawVal, locale, name || undefined);
        if (timeUnknown) caveat = snapshotVariableCaveat("Digestion", locale);
      } else if (k === "environment" && isEnvironmentName(rawVal)) {
        copyText = snapshotEnvironmentCopy(rawVal, locale, name || undefined);
        if (timeUnknown) caveat = SNAPSHOT_ENVIRONMENT_APPROX_CAVEAT[locale];
      } else if (k === "perspective" && isPerspectiveName(rawVal)) {
        copyText = perspectiveLiteracy(rawVal, locale, name || undefined);
        if (timeUnknown) caveat = snapshotVariableCaveat("Perspective", locale);
      } else if (k === "motivation" && isMotivationName(rawVal)) {
        copyText = motivationLiteracy(rawVal, locale, name || undefined);
        if (timeUnknown) caveat = snapshotVariableCaveat("Motivation", locale);
      }
      const isDesignSide = k === "digestion" || k === "environment";
      return (
        <div className="chart-v9-inspector space-y-2.5" {...dialogAttrs}>
          <div>
            <p className={`text-xs font-semibold ${isDesignSide ? "text-energy-ink" : "text-growth"}`}>
              {t("chart.p1.variableKicker")} · {isDesignSide ? "Design" : "Personality"}
            </p>
            <h3 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-fg">
              {dir === "left" ? "◀ " : dir === "right" ? "▶ " : ""}
              {variableTitle(k, locale)}
              {typeof rawVal === "string" && rawVal ? `: ${displayVariableValue(k, rawVal, locale)}` : ""}
              {dir ? ` (${dirLabel})` : ""}
            </h3>
          </div>
          {caveat ? <p className="text-xs text-energy-ink">{caveat}</p> : null}
          {copyText ? <p className="text-sm leading-relaxed text-fg-secondary">{copyText}</p> : null}
          <div className="rounded-xl border border-border bg-sunken p-2.5 text-xs text-fg-secondary">
            {t("chart.p1.variableDirectionNote")}
          </div>
        </div>
      );
    }

    // Signal pill (strategy | authority | signature)
    if (selection.signal === "strategy") {
      const text =
        (name ? snapshotStrategyOtherCopy(strategy, locale, name) : snapshotStrategyCopy(strategy, locale)) ??
        displayStrategy(strategy, locale);
      return (
        <div className="chart-v9-inspector space-y-2" {...dialogAttrs}>
          <p className="text-xs font-semibold text-growth">{t("chart.people.strategy")}</p>
          <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
            {displayStrategy(strategy, locale)}
          </h3>
          <p className="text-sm leading-relaxed text-fg-secondary">{text}</p>
        </div>
      );
    }
    if (selection.signal === "authority") {
      const text =
        (name && snapshotAuthorityOtherPlain(authority, locale, name)) ||
        AUTHORITY_PLAIN[authority] ||
        AUTHORITY_COPY[authority]?.summary ||
        displayAuthority(authority, locale);
      return (
        <div className="chart-v9-inspector space-y-2" {...dialogAttrs}>
          <p className="text-xs font-semibold text-growth">{t("chart.people.authority")}</p>
          <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
            {displayAuthority(authority, locale)}
          </h3>
          <p className="text-sm leading-relaxed text-fg-secondary">{text}</p>
        </div>
      );
    }
    const compass = typeCompassInfo(typeName, locale, name || undefined);
    return (
      <div className="chart-v9-inspector space-y-2.5" {...dialogAttrs}>
        <div>
          <p className="text-xs font-semibold text-growth">{t("chart.p1.signalLabel")}</p>
          <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">{compass.full}</h3>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-growth bg-sunken p-2.5">
            <p className="text-xs font-semibold text-growth">{t("chart.p1.inFlowLabel")}</p>
            <p className="mt-0.5 text-sm font-semibold text-fg">{compass.inFlowLabel}</p>
            <p className="mt-0.5 text-xs leading-snug text-fg-secondary">{compass.inFlowDesc}</p>
          </div>
          <div className="rounded-xl border border-energy bg-sunken p-2.5">
            <p className="text-xs font-semibold text-energy-ink">{t("chart.p1.offTrackLabel")}</p>
            <p className="mt-0.5 text-sm font-semibold text-fg">{compass.offTrackLabel}</p>
            <p className="mt-0.5 text-xs leading-snug text-fg-secondary">{compass.offTrackDesc}</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-fg-secondary">{compass.summary}</p>
      </div>
    );
  };

  if (variant === "desktop") {
    return (
      <aside
        aria-label={t("chart.p1.inspectorEmptyKicker")}
        className="hidden rounded-2xl border border-border bg-elevated p-4 lg:block"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">{renderContent()}</div>
          {selection ? (
            <button
              type="button"
              aria-label={t("literacy.chrome.close")}
              onClick={() => onSelect(null)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-sunken text-fg-secondary transition hover:text-fg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </aside>
    );
  }

  if (!selection) return null;

  return (
    <div
      className="chart-p1-sheet-backdrop lg:hidden"
      onClick={() => onSelect(null)}
      data-testid="chart-mobile-inspector-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="chart-p1-sheet-card" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-border" aria-hidden="true" />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">{renderContent()}</div>
          <button
            type="button"
            aria-label={t("literacy.chrome.close")}
            onClick={() => onSelect(null)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-sunken text-fg"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChartVisualKeyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  useDialogFocusReturn(open);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);
  if (!open) return null;

  const items = [
    {
      title: t("chart.p1.keyDefinedTitle"),
      body: t("chart.p1.keyDefinedBody"),
      swatch: (
        <span
          className="block h-5 w-8 rounded border"
          style={{
            background: "linear-gradient(180deg, #5f876b, #2e4536)",
            borderColor: "#94c0a0",
          }}
        />
      ),
    },
    {
      title: t("chart.p1.keyOpenTitle"),
      body: t("chart.p1.keyOpenBody"),
      swatch: (
        <span
          className="block h-5 w-8 rounded border border-dashed"
          style={{ background: "var(--elevated)", borderColor: "var(--fg-muted)" }}
        />
      ),
    },
    {
      title: t("chart.p1.keyPersonalityTitle"),
      body: t("chart.p1.keyPersonalityBody"),
      swatch: <span className="block h-1.5 w-8 rounded-full bg-fg" />,
    },
    {
      title: t("chart.p1.keyDesignTitle"),
      body: t("chart.p1.keyDesignBody"),
      swatch: <span className="block h-1.5 w-8 rounded-full" style={{ background: "#de8058" }} />,
    },
    {
      title: t("chart.p1.keyBothTitle"),
      body: t("chart.p1.keyBothBody"),
      swatch: (
        <span className="flex h-2 w-8 items-center rounded-full px-0.5" style={{ background: "#de8058" }}>
          <span className="block h-0.5 w-full rounded-full bg-fg" />
        </span>
      ),
    },
    {
      title: t("chart.p1.keyHangingTitle"),
      body: t("chart.p1.keyHangingBody"),
      swatch: (
        <span
          className="block h-1 w-8 rounded-full"
          style={{ background: "linear-gradient(90deg, var(--fg) 0%, var(--fg) 48%, transparent 100%)" }}
        />
      ),
    },
    {
      title: t("chart.p1.keyJoiningTitle"),
      body: t("chart.p1.keyJoiningBody"),
      swatch: <span className="block h-0 w-8 border-t-2 border-dashed border-growth" />,
    },
    {
      title: t("chart.p1.keySkyTitle"),
      body: t("chart.p1.keySkyBody"),
      swatch: <span className="block h-0 w-8 border-t-2 border-dashed" style={{ borderColor: "#ebba63" }} />,
    },
  ];

  return (
    <div
      className="chart-p1-key-backdrop"
      onClick={onClose}
      data-testid="chart-visual-key-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t("chart.p1.visualKeyTitle")}
    >
      <div className="chart-p1-key-card" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-border sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-growth">{t("chart.p1.visualKey")}</p>
            <h3 className="text-lg font-semibold tracking-tight text-fg">
              {t("chart.p1.visualKeyTitle")}
            </h3>
          </div>
          <button
            type="button"
            aria-label={t("literacy.chrome.close")}
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-sunken text-fg"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 space-y-2.5">
          {items.map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <div className="flex w-9 shrink-0 items-center justify-center">{item.swatch}</div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-fg">{item.title}</p>
                <p className="text-xs text-fg-secondary">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
