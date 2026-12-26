"use client";

import { useId } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useHdCopyLazy } from "@/lib/essays/useHdCopyLazy";
import { centerInspectorCopy } from "@/lib/essays/chartVoiceInspector";
import { channelEssayForPerson } from "@/lib/essays/chartVoiceDeep";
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
import { NL_SOUL_CHANNEL_NAMES } from "@/lib/i18n/soulChannelNames.nl";
import { displayCenter, type CenterKey } from "@/lib/hdCore";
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
  typeSignatureInfo,
  type ActiveChannelSummary,
  type ChartSelection,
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
  onJumpToTab?: (tab: "essentials" | "centers" | "channels" | "advanced") => void;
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
}: ChartInspectorPanelProps) {
  const { t, locale } = useI18n();
  const { CENTER_COPY, AUTHORITY_PLAIN, AUTHORITY_COPY, channelMeaning } = useHdCopyLazy();
  const titleId = useId();
  const definedSet = new Set(definedCenters.map(normCenter));
  const name = personName.trim();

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
              {t("chart.p1.tryOpenCenter", { center: displayCenter(sampleOpenCenter) })}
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
      const activeHere = (CENTER_GATES[selection.center] || []).filter((g) => activatedGates.has(g));
      const chHere = activeChannels.filter(
        (c) => GATE_TO_CENTER[c.a] === selection.center || GATE_TO_CENTER[c.b] === selection.center,
      );
      const fam = isDef ? centerFamily(selection.center) : null;
      return (
        <div
          data-testid="chart-center-inspector"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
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
              {displayCenter(selection.center)}
            </h3>
          </div>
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
      return (
        <div className="chart-v9-inspector space-y-2.5" role="dialog" aria-modal="false" aria-labelledby={titleId}>
          <div>
            <p className={`text-xs font-semibold ${dHas && !pHas ? "text-energy-ink" : "text-growth"}`}>
              {ch ? channelCircuitLabel(ch.key, locale) : t("chart.v9.bridges")} · {selection.key}
            </p>
            <h3 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-fg">
              {selection.key} {chName}
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-fg-secondary">{firstParagraph(fullEssay)}</p>
          <div className="rounded-xl border border-border bg-sunken p-2.5 text-xs leading-relaxed text-fg-secondary">
            {ch ? (
              <div>
                <strong className="text-fg">{t("chart.p1.wiredBy")}</strong> {ownLabel}
              </div>
            ) : null}
            <div>
              <strong className="text-fg">{t("chart.p1.connects")}</strong>{" "}
              {ca ? displayCenter(ca) : ""} ↔ {cb ? displayCenter(cb) : ""}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelect({ kind: "gate", gate: selection.a })}
              className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
            >
              Gate {selection.a} · {crossGateMeaning(selection.a).shortName}
            </button>
            <button
              type="button"
              onClick={() => onSelect({ kind: "gate", gate: selection.b })}
              className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
            >
              Gate {selection.b} · {crossGateMeaning(selection.b).shortName}
            </button>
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
      const homeCenter = GATE_TO_CENTER[g] as CenterKey | undefined;
      const pairs = CHANNELS.filter(([a, b]) => a === g || b === g).map(([a, b]) => ({
        a: Math.min(a, b),
        b: Math.max(a, b),
        key: channelKey(a, b),
      }));

      return (
        <div className="chart-v9-inspector space-y-2.5" role="dialog" aria-modal="false" aria-labelledby={titleId}>
          <div>
            <p className={`text-xs font-semibold ${isSky ? "text-energy-ink" : "text-growth"}`}>
              {isJoin
                ? t("chart.p1.joiningGateKicker")
                : isSky
                  ? t("chart.p1.transitGateKicker")
                  : `Gate ${g}${homeCenter ? ` · ${displayCenter(homeCenter)}` : ""}`}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
                Gate {g}: {gInfo.shortName}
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
              ? t("chart.p1.joiningGateBody", { gate: g })
              : isSky
                ? t("chart.p1.transitGateBody")
                : gInfo[locale]}
          </p>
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
                      {o.side === "design" ? "Design" : "Personality"} {PLANET_GLYPH[o.planet] || ""} {label}
                    </span>
                    <span className="tabular-nums text-fg-muted">
                      {o.line ? `Lijn/Line ${o.line}`.replace("Lijn/Line", locale === "nl" ? "Lijn" : "Line") : ""}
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
                {t("chart.p1.inspectCenter", { center: displayCenter(homeCenter) })}
              </button>
            ) : null}
            {pairs.map((pr) => (
              <button
                key={pr.key}
                type="button"
                onClick={() => onSelect({ kind: "channel", key: pr.key, a: pr.a, b: pr.b })}
                className="rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink"
              >
                {pr.key} {localizedChannelName(pr.key, "", locale)}
              </button>
            ))}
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
      const matchCh = parsed
        ? activeChannels.find((c) => c.a === parsed.gate || c.b === parsed.gate)
        : undefined;
      return (
        <div className="chart-v9-inspector space-y-2.5" role="dialog" aria-modal="false" aria-labelledby={titleId}>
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
                Gate {parsed.gate}: {crossGateMeaning(parsed.gate).shortName}
              </strong>
              {homeCenter ? ` · ${displayCenter(homeCenter)}` : ""}
              <p className="mt-1">{crossGateMeaning(parsed.gate)[locale]}</p>
              {parsed.line && LINE_META[parsed.line] ? (
                <p className="mt-1 text-fg-muted">{LINE_META[parsed.line][locale]}</p>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {homeCenter ? (
              <button
                type="button"
                onClick={() => onSelect({ kind: "center", center: homeCenter })}
                className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-fg hover:border-growth"
              >
                {t("chart.p1.inspectCenter", { center: displayCenter(homeCenter) })}
              </button>
            ) : null}
            {matchCh ? (
              <button
                type="button"
                onClick={() => onSelect({ kind: "channel", key: matchCh.key, a: matchCh.a, b: matchCh.b })}
                className="rounded-full border border-growth bg-growth-soft px-2.5 py-1 text-xs font-semibold text-growth-ink"
              >
                {matchCh.key} {localizedChannelName(matchCh.key, matchCh.name, locale)}
              </button>
            ) : null}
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
        <div className="chart-v9-inspector space-y-2.5" role="dialog" aria-modal="false" aria-labelledby={titleId}>
          <div>
            <p className={`text-xs font-semibold ${isDesignSide ? "text-energy-ink" : "text-growth"}`}>
              {t("chart.p1.variableKicker")} · {isDesignSide ? "Design" : "Personality"}
            </p>
            <h3 id={titleId} className="mt-0.5 text-lg font-semibold tracking-tight text-fg">
              {dir === "left" ? "◀ " : dir === "right" ? "▶ " : ""}
              {variableTitle(k, locale)}
              {typeof rawVal === "string" && rawVal ? `: ${rawVal}` : ""}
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
        strategy;
      return (
        <div className="chart-v9-inspector space-y-2" role="dialog" aria-modal="false" aria-labelledby={titleId}>
          <p className="text-xs font-semibold text-growth">{t("chart.people.strategy")}</p>
          <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">{strategy}</h3>
          <p className="text-sm leading-relaxed text-fg-secondary">{text}</p>
        </div>
      );
    }
    if (selection.signal === "authority") {
      const text =
        (name && snapshotAuthorityOtherPlain(authority, locale, name)) ||
        AUTHORITY_PLAIN[authority] ||
        AUTHORITY_COPY[authority]?.summary ||
        authority;
      return (
        <div className="chart-v9-inspector space-y-2" role="dialog" aria-modal="false" aria-labelledby={titleId}>
          <p className="text-xs font-semibold text-growth">{t("chart.people.authority")}</p>
          <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">{authority}</h3>
          <p className="text-sm leading-relaxed text-fg-secondary">{text}</p>
        </div>
      );
    }
    const sig = typeSignatureInfo(typeName, locale);
    return (
      <div className="chart-v9-inspector space-y-2" role="dialog" aria-modal="false" aria-labelledby={titleId}>
        <p className="text-xs font-semibold text-growth">{t("chart.p1.signalLabel")}</p>
        <h3 id={titleId} className="text-lg font-semibold tracking-tight text-fg">{sig.full}</h3>
        <p className="text-sm leading-relaxed text-fg-secondary">{sig.summary}</p>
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
