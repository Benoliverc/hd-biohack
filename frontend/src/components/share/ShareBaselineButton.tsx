"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Share2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { captureAndShareBaseline } from "@/lib/share/captureShareCard";
import type { ShareAspect } from "@/lib/share/palette";
import type { ShareGraphProps } from "@/components/share/ShareBaselineCard";
import { SharePreviewSheet } from "@/components/share/SharePreviewSheet";

/** Pill is the Today control. Eyebrow is the legacy chart header. Compact sits in the top Chart bar. */
type ShareAppearance = "pill" | "eyebrow" | "compact";

type NatalBtn = {
  variant: "natal";
  typeLabel: string;
  profileLabel: string;
  strategyLabel: string;
  authorityLabel?: string;
  firstName?: string | null;
  graph: ShareGraphProps;
  disabled?: boolean;
  className?: string;
  appearance?: ShareAppearance;
};

type TodayBtn = {
  variant: "today";
  moveText: string;
  typeLabel: string;
  graph: ShareGraphProps;
  disabled?: boolean;
  className?: string;
  appearance?: ShareAppearance;
};

export type ShareBaselineButtonProps = NatalBtn | TodayBtn;

/**
 * Top-right "Share my Baseline" control. Natal opens the live 3-paper preview
 * sheet (Stories 9:16 or Feed 4:5). All exports go through shareCardImage.
 */
export function ShareBaselineButton(props: ShareBaselineButtonProps) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewAspect, setPreviewAspect] = useState<ShareAspect>("story");
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const eyebrow = props.appearance === "eyebrow";
  const compact = props.appearance === "compact";
  const label = busy ? t("share.sharing") : t("share.myBaseline");
  const compactLabel = busy ? t("share.sharing") : t("chart.p1.shareShort");

  const run = useCallback(
    async (aspect: ShareAspect) => {
      if (props.disabled || busy) return;
      if (props.variant === "natal") {
        if (!props.typeLabel.trim() || !props.profileLabel.trim() || !props.strategyLabel.trim()) return;
        setError(null);
        setMenuOpen(false);
        setPreviewAspect(aspect);
        setPreviewOpen(true);
        return;
      }
      if (!props.moveText.trim() || !props.typeLabel.trim()) {
        return;
      }
      setBusy(true);
      setError(null);
      setMenuOpen(false);
      try {
        await captureAndShareBaseline(
          {
            variant: "today",
            aspect,
            moveText: props.moveText,
            typeLabel: props.typeLabel,
            graph: props.graph,
            kicker: t("share.baselineToday"),
            moveLabel: t("today.move"),
          },
          { title: t("share.baselineToday") }
        );
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") {
          /* user cancelled share sheet */
        } else {
          setError(t("share.failed"));
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, props, t]
  );

  return (
    <div ref={rootRef} className={`relative inline-flex flex-col items-end ${props.className || ""}`}>
      <div
        className={
          eyebrow
            ? "chart-v9-share"
            : compact
              ? "inline-flex items-stretch overflow-hidden rounded-full border border-border bg-elevated"
              : "inline-flex items-stretch overflow-hidden rounded-full border border-border bg-elevated shadow-soft"
        }
      >
        <button
          type="button"
          data-testid="share-baseline-primary"
          disabled={props.disabled || busy}
          aria-label={compact ? label : undefined}
          onClick={(e) => {
            e.stopPropagation();
            void run("story");
          }}
          className={
            eyebrow
              ? "chart-v9-share-primary"
              : compact
                ? "inline-flex min-h-8 items-center gap-1 px-1.5 text-xs font-medium text-fg transition hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth disabled:cursor-wait disabled:opacity-60 sm:min-h-9 sm:px-2.5"
                : "inline-flex min-h-10 items-center gap-2 px-3.5 text-sm font-semibold text-fg transition hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-wait disabled:opacity-60"
          }
          title={t("share.stories")}
        >
          {eyebrow ? null : <Share2 className={compact ? "h-3.5 w-3.5 shrink-0 text-growth" : "h-4 w-4 shrink-0 text-growth"} aria-hidden />}
          <span className={compact ? "hidden sm:inline" : undefined}>{compact ? compactLabel : label}</span>
        </button>
        <button
          type="button"
          data-testid="share-baseline-menu"
          disabled={props.disabled || busy}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label={t("share.moreSizes")}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((o) => !o);
          }}
          className={
            eyebrow
              ? "chart-v9-share-menu"
              : compact
                ? "inline-flex min-h-8 items-center border-l border-border px-1 text-fg-muted transition hover:bg-sunken hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60 sm:min-h-9 sm:px-1.5"
                : "inline-flex min-h-10 items-center border-l border-border px-2.5 text-fg-muted transition hover:bg-sunken hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60"
          }
        >
          <span aria-hidden className={eyebrow ? undefined : "text-xs"}>
            ▾
          </span>
        </button>
      </div>
      {menuOpen ? (
        <div
          role="menu"
          data-testid="share-baseline-menu-panel"
          className="absolute right-0 top-full z-50 mt-1.5 min-w-[11rem] overflow-hidden rounded-xl border border-border bg-elevated py-1 shadow-soft"
        >
          <button
            type="button"
            role="menuitem"
            data-testid="share-baseline-story"
            className="block w-full px-3 py-2.5 text-left text-sm text-fg hover:bg-sunken"
            onClick={() => void run("story")}
          >
            {t("share.stories")}
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="share-baseline-feed"
            className="block w-full px-3 py-2.5 text-left text-sm text-fg hover:bg-sunken"
            onClick={() => void run("feed")}
          >
            {t("share.feed")}
          </button>
        </div>
      ) : null}
      {error ? (
        <p className="mt-1 max-w-[14rem] text-right text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {props.variant === "natal" ? (
        <SharePreviewSheet
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          initialAspect={previewAspect}
          typeLabel={props.typeLabel}
          profileLabel={props.profileLabel}
          strategyLabel={props.strategyLabel}
          authorityLabel={props.authorityLabel}
          firstName={props.firstName}
          graph={props.graph}
        />
      ) : null}
    </div>
  );
}
