"use client";

import Link from "next/link";
import { Activity, ArrowRight, FlaskConical, Sparkles, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export type HowBaselineWorksMapProps = {
  variant: "story" | "settings";
  onNavigate?: () => void;
  onStayOnChart?: () => void;
};

export function HowBaselineWorksMap({
  variant,
  onNavigate,
  onStayOnChart,
}: HowBaselineWorksMapProps) {
  const { t } = useI18n();

  const cards = [
    {
      id: "today" as const,
      href: "/transits",
      icon: Activity,
      iconClass: "is-today",
      title: t("welcome.map.todayTitle"),
      when: t("welcome.map.todayWhen"),
      body: t("welcome.map.todayBody"),
    },
    {
      id: "protocols" as const,
      href: "/biohack",
      icon: FlaskConical,
      iconClass: "is-protocols",
      title: t("welcome.map.protocolsTitle"),
      when: t("welcome.map.protocolsWhen"),
      body: t("welcome.map.protocolsBody"),
    },
    {
      id: "chart" as const,
      href: "/profile",
      icon: UserRound,
      iconClass: "is-chart",
      title: t("welcome.map.chartTitle"),
      when: t("welcome.map.chartWhen"),
      body: t("welcome.map.chartBody"),
    },
    {
      id: "soul" as const,
      href: "/soul",
      icon: Sparkles,
      iconClass: "is-soul",
      title: t("welcome.map.soulTitle"),
      when: t("welcome.map.soulWhen"),
      body: t("welcome.map.soulBody"),
    },
  ];

  return (
    <div data-testid="how-baseline-works-map" className="ws-map-grid">
      {cards.map((item) => {
        const Icon = item.icon;
        const inner = (
          <>
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <span className={`ws-map-icon ${item.iconClass}`} aria-hidden="true">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="ws-when-pill">{item.when}</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-fg">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-secondary">{item.body}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-growth">
              <span>
                {variant === "story" && item.id === "chart"
                  ? t("welcome.map.stayOnChart")
                  : t("welcome.map.openAction", { tab: item.title })}
              </span>
              {variant === "story" && item.id === "chart" ? null : (
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </span>
          </>
        );

        if (variant === "story" && item.id === "chart") {
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`how-map-card-${item.id}`}
              onClick={onStayOnChart}
              className="ws-map-card"
            >
              {inner}
            </button>
          );
        }

        return (
          <Link
            key={item.id}
            href={item.href}
            data-testid={`how-map-card-${item.id}`}
            onClick={onNavigate}
            className="ws-map-card"
          >
            {inner}
          </Link>
        );
      })}
    </div>
  );
}
