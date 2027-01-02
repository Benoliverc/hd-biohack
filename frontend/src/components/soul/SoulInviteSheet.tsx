"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Check, Copy, Link2, Pause, Play, QrCode, RotateCcw, Share2, ShieldCheck, X } from "lucide-react";
import { api, type SoulInviteState } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import { encodeQrMatrix, qrMatrixToSvgPath } from "@/lib/soulInviteQr";
import { useApp } from "@/lib/store";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";

type SoulInviteSheetProps = {
  open: boolean;
  onClose: () => void;
};

const PUBLIC_ORIGIN = "https://hdbaseline.com";

export function SoulInviteSheet({ open, onClose }: SoulInviteSheetProps) {
  const { t } = useI18n();
  const { user, mergeUser } = useApp();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [tab, setTab] = useState<"link" | "qr">("link");
  const [invite, setInvite] = useState<SoulInviteState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useDialogFocusReturn(open);

  const loadInvite = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSoulInvite();
      setInvite(data);
      setNameInput(data.has_first_name ? data.display_name : "");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("soulLink.loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      setCopied(false);
      setNameSaved(false);
      return;
    }
    setTab("link");
    void loadInvite();
  }, [open, loadInvite]);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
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

  const inviteUrl = invite ? `${PUBLIC_ORIGIN}/meet?c=${encodeURIComponent(invite.code)}` : "";

  const qrData = useMemo(() => {
    if (!inviteUrl) return null;
    try {
      const matrix = encodeQrMatrix(inviteUrl);
      return qrMatrixToSvgPath(matrix.modules, 3, 2.2);
    } catch {
      return null;
    }
  }, [inviteUrl]);

  if (!open || typeof document === "undefined") return null;

  const isPaused = invite?.status === "paused";
  const shareText = t("soulLink.shareMessage", { url: inviteUrl });

  const copyUrl = async () => {
    if (!inviteUrl) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const input = document.createElement("textarea");
        input.value = inviteUrl;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.left = "-9999px";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
      }
      setCopied(true);
      void triggerHaptic("light");
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setError(t("soulLink.copyFailed"));
    }
  };

  const handleShare = async () => {
    if (!inviteUrl) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await Share.share({
          title: t("soulLink.shareTitle"),
          text: shareText,
          url: inviteUrl,
          dialogTitle: t("soulLink.shareTitle"),
        });
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (msg.includes("cancel")) return;
      }
    }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: t("soulLink.shareTitle"),
          text: t("soulLink.shareShortText"),
          url: inviteUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    await copyUrl();
  };

  const handleSaveName = async () => {
    if (!invite || savingName) return;
    setSavingName(true);
    setError(null);
    setNameSaved(false);
    try {
      const updated = await api.patchSoulInvite({ first_name: nameInput.trim() });
      setInvite(updated);
      setNameInput(updated.has_first_name ? updated.display_name : "");
      if (user) {
        mergeUser({
          ...user,
          first_name: updated.has_first_name ? updated.display_name : null,
        });
      }
      setNameSaved(true);
      window.setTimeout(() => setNameSaved(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("soulLink.saveError"));
    } finally {
      setSavingName(false);
    }
  };

  const handleTogglePause = async () => {
    if (!invite || statusBusy) return;
    setStatusBusy(true);
    setError(null);
    try {
      const next = invite.status === "paused" ? "active" : "paused";
      const updated = await api.patchSoulInvite({ status: next });
      setInvite(updated);
      void triggerHaptic("light");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("soulLink.saveError"));
    } finally {
      setStatusBusy(false);
    }
  };

  const handleResetLink = async () => {
    if (!invite || statusBusy) return;
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setStatusBusy(true);
    setError(null);
    try {
      const updated = await api.patchSoulInvite({ reset: true, status: "active" });
      setInvite(updated);
      setConfirmReset(false);
      setCopied(false);
      void triggerHaptic("medium");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("soulLink.saveError"));
    } finally {
      setStatusBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.56)" }}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid="soul-invite-sheet"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[410px] flex-col gap-4 overflow-y-auto rounded-t-[24px] border border-border bg-elevated p-5 shadow-soft outline-none sm:rounded-[24px]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold leading-snug text-fg">
              {t("soulLink.sheetTitle")}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-fg-secondary">
              {t("soulLink.sheetSub")}
            </p>
          </div>
          <button
            type="button"
            aria-label={t("soulLink.close")}
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-fg-secondary transition hover:bg-sunken hover:text-fg"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Link | QR segmented switcher */}
        <div
          role="tablist"
          aria-label={t("soulLink.modeAria")}
          className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-canvas p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "link"}
            data-testid="soul-invite-tab-link"
            onClick={() => setTab("link")}
            className={
              tab === "link"
                ? "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-growth px-2 text-xs font-semibold text-fg-inverse transition"
                : "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-fg-secondary transition hover:bg-sunken hover:text-fg"
            }
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("soulLink.tabLink")}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "qr"}
            data-testid="soul-invite-tab-qr"
            onClick={() => setTab("qr")}
            className={
              tab === "qr"
                ? "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-growth px-2 text-xs font-semibold text-fg-inverse transition"
                : "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-fg-secondary transition hover:bg-sunken hover:text-fg"
            }
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("soulLink.tabQr")}</span>
          </button>
        </div>

        {loading && !invite ? (
          <div className="py-8 text-center text-xs text-fg-muted">
            {t("soulLink.loading")}
          </div>
        ) : invite && !invite.self_chart_ready ? (
          <div className="space-y-3 rounded-2xl border border-border bg-canvas p-4 text-center">
            <p className="text-sm text-fg-secondary">{t("soulLink.needsMeChart")}</p>
            <Link
              href="/profile"
              onClick={onClose}
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-growth px-4 text-xs font-semibold text-fg-inverse hover:bg-growth-deep"
            >
              {t("soulLink.openChartCta")}
            </Link>
          </div>
        ) : invite ? (
          <>
            {tab === "link" ? (
              <div className="space-y-3.5">
                {/* Inline display name editor */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="soul-invite-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-muted"
                  >
                    {t("soulLink.nameLabel")}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="soul-invite-name"
                      type="text"
                      maxLength={64}
                      data-testid="soul-invite-name-input"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        setNameSaved(false);
                      }}
                      placeholder={t("soulLink.namePlaceholder")}
                      className="min-h-10 min-w-0 flex-1 rounded-xl border border-border bg-canvas px-3 text-sm text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
                    />
                    <button
                      type="button"
                      disabled={savingName}
                      data-testid="soul-invite-name-save"
                      onClick={() => void handleSaveName()}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-border bg-canvas px-3 text-xs font-medium text-fg transition hover:bg-sunken disabled:opacity-60"
                    >
                      {nameSaved ? (
                        <Check className="h-4 w-4 text-growth-text" aria-hidden="true" />
                      ) : savingName ? (
                        t("soulLink.saving")
                      ) : (
                        t("soulLink.saveName")
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-fg-muted">
                    {t("soulLink.shownAs", { name: invite.display_name })}
                  </p>
                </div>

                {/* Read-only link box */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5">
                    <span
                      data-testid="soul-invite-url"
                      className="min-w-0 flex-1 truncate text-xs font-medium text-fg"
                    >
                      {inviteUrl}
                    </span>
                    <button
                      type="button"
                      data-testid="soul-invite-copy"
                      onClick={() => void copyUrl()}
                      className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-elevated px-2.5 text-xs font-medium text-fg transition hover:bg-sunken"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-growth-text" aria-hidden="true" />
                          <span>{t("soulLink.copied")}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t("soulLink.copy")}</span>
                        </>
                      )}
                    </button>
                  </div>
                  {isPaused ? (
                    <p
                      data-testid="soul-invite-paused-note"
                      className="text-xs font-medium text-fg-secondary"
                    >
                      {t("soulLink.pausedHint")}
                    </p>
                  ) : null}
                </div>

                {/* Primary Share button */}
                <button
                  type="button"
                  disabled={isPaused}
                  data-testid="soul-invite-share"
                  onClick={() => void handleShare()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t("soulLink.shareBtn")}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-1" data-testid="soul-invite-qr-view">
                <div className="relative rounded-2xl border border-border bg-[#F6F3EC] p-4 shadow-soft">
                  {qrData ? (
                    <>
                      <svg
                        viewBox={`0 0 ${qrData.viewBox} ${qrData.viewBox}`}
                        className="h-52 w-52"
                        role="img"
                        aria-label={t("soulLink.qrAria")}
                      >
                        <rect width={qrData.viewBox} height={qrData.viewBox} fill="#F6F3EC" />
                        <path d={qrData.path} fill="#1C201D" />
                      </svg>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-[#374F3E] text-base font-semibold text-[#F6F3EC] shadow"
                        style={{
                          fontFamily: "var(--font-display, Georgia, serif)",
                        }}
                      >
                        B
                      </span>
                    </>
                  ) : (
                    <div className="flex h-52 w-52 items-center justify-center text-xs text-fg-muted">
                      {t("soulLink.qrError")}
                    </div>
                  )}
                </div>
                <p className="max-w-[260px] text-center text-xs leading-relaxed text-fg-secondary">
                  {t("soulLink.qrCaption")}
                </p>
                <button
                  type="button"
                  onClick={() => void copyUrl()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-canvas px-4 text-xs font-medium text-fg transition hover:bg-sunken"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-growth-text" aria-hidden="true" />
                      <span>{t("soulLink.copied")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("soulLink.copyLinkFallback")}</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Privacy note */}
            <div className="flex items-start gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5 text-[11px] leading-relaxed text-fg-secondary">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-growth-text" aria-hidden="true" />
              <span>{t("soulLink.privacyInline")}</span>
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
              >
                {error}
              </p>
            ) : null}

            {/* Pause / Reset controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <button
                type="button"
                disabled={statusBusy}
                data-testid="soul-invite-toggle-pause"
                onClick={() => void handleTogglePause()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-fg-secondary transition hover:bg-sunken hover:text-fg disabled:opacity-60"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("soulLink.resumeLink")}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("soulLink.pauseLink")}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={statusBusy}
                data-testid="soul-invite-reset"
                onClick={() => void handleResetLink()}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition disabled:opacity-60 ${
                  confirmReset
                    ? "bg-danger-soft text-danger"
                    : "text-fg-secondary hover:bg-sunken hover:text-fg"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {confirmReset ? t("soulLink.resetConfirm") : t("soulLink.resetLink")}
                </span>
              </button>
            </div>
          </>
        ) : error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
