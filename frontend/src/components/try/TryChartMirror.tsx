"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { TryBodygraphFigure } from "@/components/try/TryBodygraphFigure";
import {
  TryAuthorityGraphic,
  TryHeroAuraSvg,
  TryProtocolsCurveSvg,
  TrySkyHorizonSvg,
  TrySoulOrbsSvg,
} from "@/components/try/TryChartArtwork";
import { useI18n } from "@/lib/i18n";
import { displayAuthority, displayStrategy, displayType } from "@/lib/hdCore";
import { variableArrowsFromChart } from "@/lib/chartVariables";
import {
  authorityFromChart,
  graphFromChart,
  profileFromChart,
  strategyFromChart,
  typeFromChart,
} from "@/lib/share/graphFromChart";
import {
  TRY_AUTHORITY_COPY,
  TRY_SOUL_PARTNERS,
  TRY_TYPE_COPY,
  computeLiveSkyPreview,
  crossPreviewHint,
  normalizeTryAuthorityKind,
  normalizeTryType,
  profileLineNames,
  type TrySoulPartnerKey,
} from "@/lib/tryChartCopy";

type Props = {
  chart: Record<string, unknown>;
  transit: Record<string, unknown> | null;
  birthCity: string;
  birthDate: string;
  isSignedIn: boolean;
  onEditDetails: () => void;
  onOpenSave: (intent: "general" | "soul") => void;
};

const SOUL_PARTNER_KEYS: TrySoulPartnerKey[] = ["generator", "manifestor", "friend"];

export function TryChartMirror({
  chart,
  transit,
  birthCity,
  birthDate,
  isSignedIn,
  onEditDetails,
  onOpenSave,
}: Props) {
  const { t, locale, setLocale } = useI18n();
  const [soulPartner, setSoulPartner] = useState<TrySoulPartnerKey>("generator");

  const graph = useMemo(() => graphFromChart(chart), [chart]);
  const rawType = typeFromChart(chart);
  const rawProfile = profileFromChart(chart);
  const rawStrategy = strategyFromChart(chart);
  const rawAuthority = authorityFromChart(chart);

  const typeKey = normalizeTryType(rawType);
  const authKind = normalizeTryAuthorityKind(rawAuthority);
  const typeCopy = TRY_TYPE_COPY[typeKey][locale];
  const authCopy = TRY_AUTHORITY_COPY[authKind][locale];
  const profileNames = profileLineNames(rawProfile, locale);
  const strategyDisplay = displayStrategy(rawStrategy, locale) || rawStrategy;
  const authorityDisplay = displayAuthority(rawAuthority, locale) || authCopy.shortLabel;

  const defCount = graph.definedCenters.length;
  const openCount = Math.max(0, 9 - defCount);
  const defPct = Math.round((defCount / 9) * 100);

  const cityShort = (birthCity || "").split(",")[0]?.trim() || "";
  const formattedDate = useMemo(() => {
    const parts = (birthDate || "").split("-");
    if (parts.length !== 3) return birthDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }, [birthDate]);

  const sky = useMemo(() => computeLiveSkyPreview(chart, transit), [chart, transit]);
  const isEs = (locale as string) === "es";
  const moonLabel = sky.moonGate
    ? locale === "nl"
      ? `Maan · Poort ${sky.moonGate} · ${sky.bridgeCount} ${sky.bridgeCount === 1 ? "brug" : "bruggen"}`
      : isEs
        ? `Luna · Puerta ${sky.moonGate} · ${sky.bridgeCount} ${sky.bridgeCount === 1 ? "puente" : "puentes"}`
        : `Moon Gate ${sky.moonGate} · ${sky.bridgeCount} ${sky.bridgeCount === 1 ? "bridge" : "bridges"}`
    : locale === "nl"
      ? `Hemel van nu · ${sky.bridgeCount} ${sky.bridgeCount === 1 ? "brug" : "bruggen"}`
      : isEs
        ? `Cielo de hoy · ${sky.bridgeCount} ${sky.bridgeCount === 1 ? "puente" : "puentes"}`
        : `Live sky · ${sky.bridgeCount} ${sky.bridgeCount === 1 ? "bridge" : "bridges"}`;

  const arrows = useMemo(() => {
    const parsed = variableArrowsFromChart(chart);
    const glyph = (dir: "left" | "right" | null, fallback: string) =>
      dir === "left" ? "←" : dir === "right" ? "→" : fallback;
    return [
      glyph(parsed.digestion, "←"),
      glyph(parsed.environment, "→"),
      glyph(parsed.perspective, "→"),
      glyph(parsed.motivation, "←"),
    ];
  }, [chart]);

  const channelPills = useMemo(() => {
    return (graph.channels || [])
      .map((ch) => {
        if (!ch.gates || ch.gates.length < 2) return null;
        const a = Number(ch.gates[0]);
        const b = Number(ch.gates[1]);
        if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
        return a < b ? `${a}-${b}` : `${b}-${a}`;
      })
      .filter((v): v is string => Boolean(v));
  }, [graph.channels]);

  const crossHint = useMemo(() => crossPreviewHint(chart, locale), [chart, locale]);

  const partnerObj = TRY_SOUL_PARTNERS[soulPartner];
  const partner = partnerObj[locale];
  const partnerOrbLabel =
    soulPartner === "friend"
      ? locale === "nl"
        ? "Vriend"
        : isEs
          ? "Amistad"
          : "Friend"
      : isEs
        ? "Pareja"
        : "Partner";

  return (
    <div
      className="try-stage-fade mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-5 sm:px-7 sm:pb-10 sm:pt-6"
      data-testid="try-chart-mirror"
    >
      {/* Clean preview top bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-base font-semibold tracking-tight text-fg">
            {t("brand.name")}
          </span>
          <span className="rounded-full border border-energy bg-energy-soft px-2.5 py-0.5 text-xs font-medium text-energy-ink">
            {t("try.previewPill")}
          </span>
          {cityShort ? (
            <span className="hidden text-xs text-fg-muted sm:inline">
              · {cityShort}
              {formattedDate ? ` · ${formattedDate}` : ""}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-full border border-border bg-elevated p-0.5 text-xs"
            role="group"
            aria-label={t("settings.languageTitle")}
          >
            {(["en", "nl", "es"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                aria-pressed={locale === code}
                className={`min-h-8 rounded-full px-2.5 font-medium transition ${
                  locale === code ? "bg-growth text-fg-inverse" : "text-fg-secondary hover:text-fg"
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onEditDetails}
            data-testid="try-edit-details"
            className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-3 text-xs font-medium text-fg transition hover:border-growth"
          >
            {t("try.editDetails")}
          </button>
          {isSignedIn ? (
            <Link
              href="/transits"
              className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-3 text-xs font-medium text-fg transition hover:border-growth"
            >
              {t("try.openApp")}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-3 text-xs font-medium text-fg transition hover:border-growth"
            >
              {t("nav.signIn")}
            </Link>
          )}
        </div>
      </header>

      {/* A. Editorial Identity Hero with Type-Specific Aura Graphic */}
      <section className="relative overflow-hidden rounded-[18px] border border-border bg-elevated p-5 sm:p-7">
        <div className="pointer-events-none absolute bottom-0 right-0 top-0 w-56 opacity-90 sm:w-72">
          <TryHeroAuraSvg typeKey={typeKey} />
        </div>
        <div className="relative z-[1] max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-growth bg-growth-soft px-3 py-1 font-semibold text-growth-ink">
              {typeCopy.archetype}
            </span>
            {rawProfile ? (
              <span className="rounded-full border border-border bg-sunken px-3 py-1 font-medium text-fg-secondary">
                {rawProfile}
                {profileNames ? ` · ${profileNames}` : ""}
              </span>
            ) : null}
          </div>
          <h1
            className="text-4xl leading-[1.08] tracking-tight text-fg [font-family:var(--font-display,inherit)] sm:text-5xl"
            data-testid="try-mirror-type"
          >
            {displayType(rawType || "Projector", locale)}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-fg-secondary sm:text-base">
            {typeCopy.summary}
          </p>
        </div>

        {/* 3 Positive Beginner Signal Tiles */}
        <div className="relative z-[1] mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-[13px] border border-border bg-canvas p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-growth-text">
              <span className="inline-block h-2 w-2 rounded-full bg-growth" aria-hidden="true" />
              {t("try.flowLabel")}
            </p>
            <p className="mt-0.5 text-base font-semibold text-fg">{typeCopy.signature}</p>
            <p className="text-xs text-fg-muted">{typeCopy.signatureSub}</p>
          </div>
          <div className="rounded-[13px] border border-border bg-canvas p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-energy-ink">
              <span className="inline-block h-2 w-2 rounded-full bg-energy" aria-hidden="true" />
              {t("try.rhythmLabel")}
            </p>
            <p className="mt-0.5 text-base font-semibold text-fg">{strategyDisplay}</p>
            <p className="text-xs text-fg-muted">{typeCopy.strategySub}</p>
          </div>
          <div className="rounded-[13px] border border-border bg-canvas p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-fg-secondary">
              <span className="inline-block h-2 w-2 rounded-full bg-energy" aria-hidden="true" />
              {t("try.compassLabel")}
            </p>
            <p className="mt-0.5 text-base font-semibold text-fg">{authCopy.shortLabel}</p>
            <p className="text-xs text-fg-muted">{authCopy.sub}</p>
          </div>
        </div>
      </section>

      {/* B. Authentic Field Notes v9 BodyGraph (Non-Clickable) + Positive Beginner Highlights */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-[340px_minmax(0,1fr)] md:items-start">
        <div className="chart-v9 space-y-3">
          <TryBodygraphFigure chart={chart} locale={locale} />
          <div className="space-y-2 border-t border-border pt-2">
            <p className="text-center text-xs leading-snug text-fg-secondary">
              {t("try.bodygraphKey")}
            </p>
            <div className="flex items-center justify-between pt-0.5 text-xs">
              <span className="font-semibold text-fg">{t("try.energyMixLabel")}</span>
              <span className="tabular-nums text-fg-secondary">
                {defCount} {t("try.definedTag")} · {openCount} {t("try.openTag")}
              </span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-full border border-border bg-sunken">
              <div className="bg-growth" style={{ width: `${defPct}%` }} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[18px] border border-border bg-elevated p-5 space-y-4">
            <h2 className="text-2xl leading-snug text-fg [font-family:var(--font-display,inherit)]">
              {t("try.shineTitle")}
            </h2>
            <div className="space-y-3">
              {typeCopy.shine.map((item, idx) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-[13px] border border-border bg-canvas p-3.5"
                >
                  <span
                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      idx === 0
                        ? "bg-growth-soft text-growth-ink"
                        : idx === 1
                          ? "bg-energy-soft text-energy-ink"
                          : "bg-sunken text-fg"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-fg">{item.title}</p>
                    <p className="text-xs leading-relaxed text-fg-secondary sm:text-sm">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[18px] border border-border bg-elevated p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-growth-text">
                {t("try.decisionKicker")}
              </p>
              <span className="text-xs font-medium text-fg-secondary">{authorityDisplay}</span>
            </div>
            <div className="rounded-[13px] border border-border bg-canvas px-3 py-2">
              <TryAuthorityGraphic kind={authKind} locale={locale} />
            </div>
            <p className="text-xs leading-relaxed text-fg-secondary sm:text-sm">
              {authCopy.explain}
            </p>
          </div>
        </div>
      </section>

      {/* C. Calm Next-Step Divider */}
      <div className="space-y-1 pt-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-growth-text">
          {t("try.hooksKicker")}
        </p>
        <h2 className="text-2xl leading-tight text-fg [font-family:var(--font-display,inherit)] sm:text-3xl">
          {t("try.hooksTitle")}
        </h2>
      </div>

      {/* Hook 1: Softened Soul Preview */}
      <section className="try-soul-card p-5 sm:p-6" data-testid="try-soul-preview">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.25fr_0.75fr] md:items-center">
          <div className="space-y-3">
            <span className="try-soul-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("try.soulEyebrow")}</span>
            </span>
            <h3 className="text-xl leading-snug text-fg [font-family:var(--font-display,inherit)] sm:text-2xl">
              {t("try.soulTitle")}
            </h3>
            <p className="text-xs leading-relaxed text-fg-secondary sm:text-sm">
              {t("try.soulSub")}
            </p>

            <div className="space-y-1.5 pt-0.5">
              <p className="text-xs font-medium text-fg-muted">{t("try.soulTrySample")}</p>
              <div className="flex flex-wrap gap-1.5">
                {SOUL_PARTNER_KEYS.map((pk) => {
                  const active = soulPartner === pk;
                  return (
                    <button
                      key={pk}
                      type="button"
                      data-testid={`try-soul-partner-${pk}`}
                      onClick={() => setSoulPartner(pk)}
                      className={`min-h-[34px] rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        active ? "try-soul-pill-active" : "try-soul-pill opacity-85 hover:opacity-100"
                      }`}
                    >
                      {TRY_SOUL_PARTNERS[pk][locale].chip}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="try-soul-inset space-y-1 rounded-2xl p-4">
              <p
                className="text-xs font-semibold tracking-wide"
                style={{ color: "var(--try-soul-accent)" }}
              >
                {partner.badge}
              </p>
              <p className="text-sm font-semibold text-fg">{partner.headline}</p>
              <p className="text-xs leading-relaxed text-fg-secondary">{partner.insight}</p>
            </div>

            <div className="pt-0.5">
              {isSignedIn ? (
                <Link
                  href="/soul?add=person"
                  className="try-soul-btn inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm"
                >
                  <span>{t("try.soulCtaSignedIn")}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  data-testid="try-save-soul-cta"
                  onClick={() => onOpenSave("soul")}
                  className="try-soul-btn inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm"
                >
                  <span>{t("try.soulCta")}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-1">
            <TrySoulOrbsSvg
              youLabel={t("try.soulYou")}
              partnerLabel={partnerOrbLabel}
              bridges={partnerObj.bridges}
              orbsLabel={partner.orbsLabel}
            />
          </div>
        </div>
      </section>

      {/* Hook 2: Today's Live Sky × Your Chart */}
      <section className="rounded-[18px] border border-border bg-elevated p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-growth-text">
              {t("try.skyKicker")}
            </p>
            <p className="text-xs font-medium text-fg-secondary">
              {sky.moonGate
                ? t("try.skyMeta", { gate: sky.moonGate, n: sky.bridgeCount })
                : t("try.skyMetaFallback", { n: sky.bridgeCount })}
            </p>
          </div>
          <span className="rounded-full border border-growth bg-growth-soft px-2.5 py-0.5 text-xs font-medium text-growth-ink">
            Today
          </span>
        </div>

        <div className="space-y-2.5 rounded-[13px] border border-border bg-canvas p-3.5">
          <TrySkyHorizonSvg moonLabel={moonLabel} />
          <p className="text-xl leading-snug text-fg [font-family:var(--font-display,inherit)] sm:text-2xl">
            {typeCopy.moveHeadline}
          </p>
          <p className="text-xs leading-relaxed text-fg-secondary sm:text-sm">
            {typeCopy.moveBody}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-[13px] border border-border bg-sunken p-3.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-fg">{t("try.whyLockTitle")}</span>
              <span className="rounded-full border border-border bg-canvas px-2 py-0.5 text-xs text-fg-secondary">
                {t("try.withAccount")}
              </span>
            </div>
            <p className="try-frost-teaser text-xs leading-relaxed text-fg-secondary">
              {typeCopy.whyBlur}
            </p>
          </div>
          <div className="rounded-[13px] border border-border bg-sunken p-3.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-fg">{t("try.aheadLockTitle")}</span>
              <span className="rounded-full border border-border bg-canvas px-2 py-0.5 text-xs text-fg-secondary">
                {t("try.withAccount")}
              </span>
            </div>
            <p className="try-frost-teaser text-xs leading-relaxed text-fg-secondary">
              {t("try.aheadLockBody")}
            </p>
          </div>
        </div>
      </section>

      {/* Hook 3: 4 Deeper Insights Ready Inside Chart */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-fg">{t("try.deepTitle")}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-[18px] border border-border bg-elevated p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-fg">{t("try.varsTitle")}</p>
              <span className="rounded-full border border-border bg-sunken px-2 py-0.5 text-xs text-fg-secondary">
                {t("try.withAccount")}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {arrows.map((ar, idx) => (
                <div
                  key={idx}
                  className="rounded-[11px] border border-border bg-canvas py-2 text-base font-bold text-growth-text"
                >
                  {ar}
                </div>
              ))}
            </div>
            <p className="try-frost-teaser text-xs text-fg-secondary">{t("try.varsSub")}</p>
          </div>

          <div className="rounded-[18px] border border-border bg-elevated p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-fg">{t("try.chTitle")}</p>
              <span className="rounded-full border border-border bg-sunken px-2 py-0.5 text-xs text-fg-secondary">
                {t("try.withAccount")}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {channelPills.length > 0 ? (
                channelPills.map((ch) => (
                  <span
                    key={ch}
                    className="rounded-full border border-growth bg-growth-soft px-3 py-1 text-xs font-semibold tabular-nums text-growth-ink"
                  >
                    {ch}
                  </span>
                ))
              ) : (
                <span className="rounded-full border border-border bg-sunken px-3 py-1 text-xs font-semibold text-fg-secondary">
                  {t("try.chReflector")}
                </span>
              )}
            </div>
            <p className="text-xs text-fg-secondary">{t("try.chSub")}</p>
          </div>

          <div className="rounded-[18px] border border-border bg-elevated p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-fg">{t("try.crossTitle")}</p>
              <span className="rounded-full border border-border bg-sunken px-2 py-0.5 text-xs text-fg-secondary">
                {t("try.withAccount")}
              </span>
            </div>
            <p className="try-frost-teaser text-lg text-fg [font-family:var(--font-display,inherit)]">
              {crossHint}
            </p>
            <p className="text-xs text-fg-secondary">{t("try.crossSub")}</p>
          </div>

          <div className="try-ms-card p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="try-ms-pill rounded-full px-2.5 py-0.5 text-xs font-bold">
                ENFP · INTJ · ?
              </span>
              <span className="text-xs font-medium" style={{ color: "var(--try-ms-ink)" }}>
                {t("try.withAccount")}
              </span>
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--try-ms-ink)" }}>
              {t("try.msTitle")}
            </p>
            <p className="text-xs leading-relaxed" style={{ color: "var(--try-ms-ink)" }}>
              {t("try.msSub")}
            </p>
          </div>
        </div>
      </section>

      {/* Hook 4: Daily Protocols Rhythm Card */}
      <section className="rounded-[18px] border border-border bg-elevated p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-growth-text">
              {t("try.protoKicker")}
            </p>
            <h3 className="text-base font-semibold text-fg">{t("try.protoTitle")}</h3>
          </div>
          <span className="text-xs text-fg-muted">{t("try.protoSub")}</span>
        </div>
        <div className="rounded-[13px] border border-border bg-canvas p-3">
          <TryProtocolsCurveSvg locale={locale} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {typeCopy.protoPills.map((pill) => (
            <span
              key={pill}
              className="rounded-full border border-border bg-sunken px-3 py-1 text-xs font-medium text-fg-secondary"
            >
              {pill}
            </span>
          ))}
        </div>
      </section>

      {/* D. Calm Sage Bottom Conversion Banner */}
      <section className="flex flex-col gap-4 rounded-[18px] border border-growth bg-growth-soft p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h3 className="text-2xl leading-snug text-growth-ink [font-family:var(--font-display,inherit)]">
            {isSignedIn ? t("try.bottomSignedInTitle") : t("try.bottomCtaTitle")}
          </h3>
          <p className="max-w-xl text-xs leading-relaxed text-growth-ink sm:text-sm">
            {isSignedIn
              ? t("try.bottomSignedInSub")
              : t("try.bottomCtaSub", {
                  type: rawType || "Projector",
                  profile: rawProfile || "",
                  city: cityShort || "",
                })}
          </p>
        </div>
        {isSignedIn ? (
          <Link
            href="/profile"
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-growth px-6 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
          >
            <span>{t("try.openChartSignedIn")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            data-testid="try-save-bottom-cta"
            onClick={() => onOpenSave("general")}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-growth px-6 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
          >
            <span>{t("try.bottomCtaBtn")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </section>

      {/* Footer trust links */}
      <footer className="space-y-1 text-center text-xs text-fg-secondary">
        <p>
          <Link href="/privacy" className="underline-offset-2 hover:underline">
            {t("privacy.link")}
          </Link>
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          <span suppressHydrationWarning>{t("privacy.copyrightShort", { year: new Date().getFullYear() })}</span>
        </p>
        <p>{t("home.trust.disclaimer")}</p>
      </footer>

      {/* Mobile sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-canvas px-4 py-3 safe-area-bottom sm:hidden">
        {isSignedIn ? (
          <Link
            href="/profile"
            className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-growth text-sm font-semibold text-fg-inverse"
          >
            <span>{t("try.openChartSignedIn")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            data-testid="try-save-mobile-cta"
            onClick={() => onOpenSave("general")}
            className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-growth text-sm font-semibold text-fg-inverse"
          >
            <span>{t("try.mobileStickySave")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
