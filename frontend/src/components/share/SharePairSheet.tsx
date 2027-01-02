"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  SharePairCard,
  type SharePairBar,
} from "@/components/share/SharePairCard";
import { useI18n, type MessageKey } from "@/lib/i18n";
import {
  SHARE_PAPERS,
  SHARE_PAPER_TOKENS,
  SHARE_SIZES,
  type ShareAspect,
  type SharePaper,
} from "@/lib/share/palette";
import { rasterizeOffscreenCard } from "@/lib/share/rasterizeCard";
import { shareCardImage } from "@/lib/share/shareCardImage";
import { exportStamp } from "@/lib/share/captureShareCard";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";

export type SharePairSheetProps = {
  open: boolean;
  onClose: () => void;
  signatureId?: string | null;
  signatureTitle: string;
  signatureSubtext?: string | null;
  personALabel: string;
  personAMeta?: string | null;
  personBLabel: string;
  personBMeta?: string | null;
  spectrums: SharePairBar[];
  highlightTitle?: string | null;
  highlightBody?: string | null;
};

const PAPER_LABEL_KEY: Record<SharePaper, MessageKey> = {
  linen: "share.paper.linen",
  forest: "share.paper.forest",
  basalt: "share.paper.basalt",
};

export function SharePairSheet({
  open,
  onClose,
  signatureId,
  signatureTitle,
  signatureSubtext,
  personALabel,
  personAMeta,
  personBLabel,
  personBMeta,
  spectrums,
  highlightTitle,
  highlightBody,
}: SharePairSheetProps) {
  const { t, locale } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [paper, setPaper] = useState<SharePaper>("linen");
  const [aspect, setAspect] = useState<ShareAspect>("story");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  busyRef.current = busy;
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useDialogFocusReturn(open);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setStatusMsg(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = dialogRef.current;
    if (node) {
      const serifScope = document.querySelector(".display-serif-scope");
      if (serifScope) {
        const displayFont = window
          .getComputedStyle(serifScope)
          .getPropertyValue("--font-display")
          .trim();
        if (displayFont) {
          node.style.setProperty("--font-display", displayFont);
        }
      }
      node.focus();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const size = SHARE_SIZES[aspect];
  const previewW = aspect === "story" ? 186 : 224;
  const previewH = Math.round((size.h * previewW) / size.w);
  const scale = previewW / size.w;

  const cardProps = {
    aspect,
    paper,
    locale,
    signatureId,
    signatureTitle,
    signatureSubtext,
    personALabel,
    personAMeta,
    personBLabel,
    personBMeta,
    spectrums,
    highlightTitle,
    highlightBody,
  };

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setStatusMsg(null);
    try {
      const blob = await rasterizeOffscreenCard(
        <SharePairCard {...cardProps} />,
        size,
      );
      const paperPart = paper !== "linen" ? `-${paper}` : "";
      const filename = `baseline-soul-pair${paperPart}-${aspect}-${size.w}x${size.h}-${exportStamp()}.png`;
      const outcome = await shareCardImage(
        blob,
        filename,
        t("soulLink.pairCardTitle"),
      );
      if (outcome === "downloaded") {
        setStatusMsg(t("share.savedImage"));
      } else {
        onClose();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(t("share.failed"));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.56)" }}
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid="share-pair-sheet"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[390px] flex-col gap-3.5 overflow-y-auto rounded-t-[24px] border border-border bg-elevated p-5 shadow-soft outline-none sm:rounded-[24px]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold leading-snug text-fg">
              {t("soulLink.pairCardTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-fg-secondary">
              {t("soulLink.pairCardSub")}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label={t("share.close")}
            onClick={() => {
              if (!busy) onClose();
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-fg-secondary transition hover:bg-sunken hover:text-fg disabled:opacity-60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1.5 py-0.5">
          <div
            className="relative overflow-hidden rounded-xl border border-border shadow-soft"
            style={{ width: previewW, height: previewH }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: size.w,
                height: size.h,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              <SharePairCard {...cardProps} />
            </div>
          </div>
          <span className="text-[11px] font-medium tabular-nums text-fg-muted">
            {size.w} × {size.h} px
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-muted">
            {t("share.paperLabel")}
          </div>
          <div
            role="radiogroup"
            aria-label={t("share.paperLabel")}
            className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-canvas p-1"
          >
            {SHARE_PAPERS.map((p) => {
              const active = paper === p;
              const swatch = SHARE_PAPER_TOKENS[p].swatch;
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`share-pair-paper-${p}`}
                  onClick={() => {
                    setPaper(p);
                    setStatusMsg(null);
                  }}
                  className={
                    active
                      ? "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-growth px-2 text-xs font-semibold text-fg-inverse transition"
                      : "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-fg-secondary transition hover:bg-sunken hover:text-fg"
                  }
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-border"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="truncate">{t(PAPER_LABEL_KEY[p])}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-muted">
            {t("share.formatLabel")}
          </div>
          <div
            role="radiogroup"
            aria-label={t("share.formatLabel")}
            className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-canvas p-1"
          >
            {(["story", "feed"] as const).map((a) => {
              const active = aspect === a;
              return (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`share-pair-aspect-${a}`}
                  onClick={() => {
                    setAspect(a);
                    setStatusMsg(null);
                  }}
                  className={
                    active
                      ? "min-h-9 rounded-lg bg-growth px-2 text-xs font-semibold text-fg-inverse transition"
                      : "min-h-9 rounded-lg px-2 text-xs font-medium text-fg-secondary transition hover:bg-sunken hover:text-fg"
                  }
                >
                  {a === "story" ? t("share.stories") : t("share.feed")}
                </button>
              );
            })}
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        ) : null}

        {statusMsg ? (
          <p
            role="status"
            data-testid="share-pair-status"
            className="text-center text-xs font-medium text-growth-text"
          >
            {statusMsg}
          </p>
        ) : null}

        <button
          type="button"
          disabled={busy}
          data-testid="share-pair-confirm"
          onClick={() => void handleConfirm()}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? t("share.sharing") : t("soulLink.pairCardShare")}
        </button>

        <p className="text-center text-[11px] leading-snug text-fg-muted">
          {t("soulLink.pairCardPrivacy")}
        </p>
      </div>
    </div>,
    document.body,
  );
}
