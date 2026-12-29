"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { HomeAppMapArt } from "@/components/home/HomeCardArtwork";
import { useI18n } from "@/lib/i18n";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";

export function HomeAppMapModal({
  open,
  onClose,
  isBeginner,
}: {
  open: boolean;
  onClose: () => void;
  isBeginner: boolean;
}) {
  const { t } = useI18n();
  useDialogFocusReturn(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const cards = [
    {
      kind: "today" as const,
      href: "/transits",
      title: t("home.outcome.today.title"),
      pill: isBeginner ? t("home.map.todayPill") : t("home.map.todayPillPro"),
      desc: t("home.map.todayDesc"),
    },
    {
      kind: "protocols" as const,
      href: "/biohack",
      title: t("home.outcome.protocols.title"),
      pill: isBeginner ? t("home.map.protocolsPill") : t("home.map.protocolsPillPro"),
      desc: t("home.map.protocolsDesc"),
    },
    {
      kind: "chart" as const,
      href: "/profile",
      title: t("home.outcome.chart.title"),
      pill: isBeginner ? t("home.map.chartPill") : t("home.map.chartPillPro"),
      desc: t("home.map.chartDesc"),
    },
    {
      kind: "soul" as const,
      href: "/soul",
      title: t("home.outcome.soul.title"),
      pill: isBeginner ? t("home.map.soulPill") : t("home.map.soulPillPro"),
      desc: t("home.map.soulDesc"),
    },
  ];

  return (
    <div
      className="home-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-app-map-title"
      data-testid="home-app-map-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="home-modal-card p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-growth-text">
              {t("home.map.kicker")}
            </p>
            <h2
              id="home-app-map-title"
              className="text-[26px] font-medium leading-tight text-fg [font-family:var(--font-display,inherit)]"
            >
              {t("home.map.title")}
            </h2>
            <p className="text-sm text-fg-secondary">{t("home.map.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("home.map.closeAria")}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-border bg-elevated text-fg transition hover:border-growth-text"
          >
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {cards.map((card) => (
            <Link
              key={card.kind}
              href={card.href}
              onClick={onClose}
              className="home-card home-card-link gap-3 p-4"
            >
              <div className="home-art-frame flex items-center justify-center p-2">
                <HomeAppMapArt kind={card.kind} />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[20px] font-medium text-fg [font-family:var(--font-display,inherit)]">
                    {card.title}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-border bg-sunken px-2.5 py-0.5 text-xs font-semibold text-fg-secondary">
                    {card.pill}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-fg-secondary">{card.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p className="text-xs text-fg-secondary">{t("home.map.footerNote")}</p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep"
          >
            {t("home.map.gotIt")}
          </button>
        </div>
      </div>
    </div>
  );
}
