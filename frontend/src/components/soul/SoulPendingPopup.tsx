"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, Check, UserPlus, X } from "lucide-react";
import { api, type SoulPendingConnection } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import { normalizePathname } from "@/lib/pathname";
import { quietTypeProfile } from "@/lib/soulPairNames";
import {
  SOUL_CONNECTIONS_CHANGED_EVENT,
  dispatchSoulConnectionsChanged,
  dispatchSoulPendingCount,
  hasUnsnoozedPending,
  readSnoozedPendingIds,
  writeSnoozedPendingIds,
} from "@/lib/soulPendingEvents";
import { useApp } from "@/lib/store";
import "./soul-pending.css";

const HIDDEN_PATHS = new Set([
  "/login",
  "/try",
  "/meet",
  "/reset-password",
  "/privacy",
  "/terms",
  "/delete-account",
  "/admin",
]);

const VISIBILITY_THROTTLE_MS = 30_000;

type ApprovedBannerState = {
  name: string;
  virtualChartId: number | null;
};

export function SoulPendingPopup() {
  const pathname = normalizePathname(usePathname());
  const { user, sessionReady, natalChart } = useApp();
  const { t, locale } = useI18n();

  const [pending, setPending] = useState<SoulPendingConnection[]>([]);
  const [snoozedIds, setSnoozedIds] = useState<number[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [approvedBanner, setApprovedBanner] = useState<ApprovedBannerState | null>(null);

  const lastFetchRef = useRef(0);
  const reqGenRef = useRef(0);
  const approveTimerRef = useRef<number | null>(null);

  const userId = user?.id ?? null;
  const hasNatal = Boolean(natalChart);

  useEffect(() => {
    if (userId == null) {
      setSnoozedIds([]);
      setPending([]);
      setApprovedBanner(null);
      setError(null);
      dispatchSoulPendingCount(0);
      return;
    }
    setSnoozedIds(readSnoozedPendingIds(userId));
  }, [userId]);

  useEffect(() => {
    dispatchSoulPendingCount(pending.length);
  }, [pending.length]);

  useEffect(() => {
    return () => {
      if (approveTimerRef.current != null) {
        window.clearTimeout(approveTimerRef.current);
      }
    };
  }, []);

  const fetchPending = useCallback(async () => {
    if (!sessionReady || userId == null || !hasNatal) {
      setPending([]);
      return;
    }
    const gen = ++reqGenRef.current;
    lastFetchRef.current = Date.now();
    try {
      const res = await api.getSoulConnections();
      if (gen !== reqGenRef.current) return;
      setPending(res.pending || []);
    } catch {
      /* keep previous state when background refresh fails */
    }
  }, [sessionReady, userId, hasNatal]);

  useEffect(() => {
    if (!sessionReady || userId == null || !hasNatal) return;
    void fetchPending();

    const onReconnect = () => {
      void fetchPending();
    };
    const onChanged = () => {
      void fetchPending();
    };
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastFetchRef.current < VISIBILITY_THROTTLE_MS) return;
      void fetchPending();
    };

    window.addEventListener("baseline:reconnect", onReconnect);
    window.addEventListener(SOUL_CONNECTIONS_CHANGED_EVENT, onChanged);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("baseline:reconnect", onReconnect);
      window.removeEventListener(SOUL_CONNECTIONS_CHANGED_EVENT, onChanged);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sessionReady, userId, hasNatal, fetchPending]);

  useEffect(() => {
    if (pathname === "/soul" && approvedBanner) {
      setApprovedBanner(null);
    }
  }, [pathname, approvedBanner]);

  const handleSnooze = () => {
    if (userId == null) return;
    const next = Array.from(
      new Set([...snoozedIds, ...pending.map((item) => item.connection_id)]),
    );
    setSnoozedIds(next);
    writeSnoozedPendingIds(userId, next);
    setError(null);
  };

  const handleRespond = async (
    item: SoulPendingConnection,
    action: "approve" | "ignore",
  ) => {
    if (busyId != null) return;
    setBusyId(item.connection_id);
    setError(null);
    try {
      const res = await api.respondSoulConnection(item.connection_id, action);
      void triggerHaptic("light");
      setPending((prev) => prev.filter((row) => row.connection_id !== item.connection_id));
      dispatchSoulConnectionsChanged({
        approvedVirtualId: action === "approve" ? res.virtual_chart_id : null,
      });

      if (action === "approve") {
        setApprovedBanner({
          name: item.name,
          virtualChartId: res.virtual_chart_id ?? null,
        });
        if (approveTimerRef.current != null) {
          window.clearTimeout(approveTimerRef.current);
        }
        approveTimerRef.current = window.setTimeout(() => {
          setApprovedBanner(null);
          approveTimerRef.current = null;
        }, 6000);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("soulLink.pendingError"));
    } finally {
      setBusyId(null);
    }
  };

  if (!user || !hasNatal || HIDDEN_PATHS.has(pathname) || pathname === "/soul") {
    return null;
  }

  const snoozedSet = new Set(snoozedIds);
  const unsnoozed = pending.filter((item) => !snoozedSet.has(item.connection_id));
  const showPending = hasUnsnoozedPending(
    pending.map((item) => item.connection_id),
    snoozedIds,
  );

  if (showPending && unsnoozed.length > 0) {
    const current = unsnoozed[0];
    const meta = quietTypeProfile(current.type ?? undefined, current.profile ?? undefined, locale);
    const busy = busyId === current.connection_id;
    return (
      <aside
        role="status"
        aria-live="polite"
        data-testid="soul-pending-popup"
        className="soul-pending-popup-wrap"
      >
        <div className="soul-pending-surface space-y-3 rounded-2xl p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em]">
              <span className="soul-pending-pulse" aria-hidden="true" />
              <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("soulLink.pendingHeading")}</span>
              {unsnoozed.length > 1 ? (
                <span className="soul-pending-pill rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-normal">
                  {t("soulLink.pendingCount", { current: 1, total: unsnoozed.length })}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleSnooze}
              aria-label={t("soulLink.pendingLater")}
              data-testid="soul-pending-popup-snooze"
              className="soul-pending-icon-close -mr-1.5 -mt-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="soul-pending-row rounded-xl px-3 py-2.5">
            <p className="text-sm font-semibold leading-snug">
              {t("soulLink.pendingLine", { name: current.name })}
            </p>
            {meta ? <p className="soul-pending-meta mt-0.5 text-xs">{meta}</p> : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyId != null}
              data-testid="soul-pending-popup-approve"
              onClick={() => void handleRespond(current, "approve")}
              className="soul-pending-btn-primary inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold disabled:opacity-60"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{busy ? t("soulLink.saving") : t("soulLink.pendingApprove")}</span>
            </button>
            <button
              type="button"
              disabled={busyId != null}
              data-testid="soul-pending-popup-ignore"
              onClick={() => void handleRespond(current, "ignore")}
              className="soul-pending-btn-secondary inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-3 text-sm font-medium disabled:opacity-60"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("soulLink.pendingIgnore")}</span>
            </button>
          </div>

          {error ? (
            <p role="alert" className="soul-pending-error rounded-lg px-2.5 py-2 text-xs">
              {error}
            </p>
          ) : null}
        </div>
      </aside>
    );
  }

  if (approvedBanner) {
    const href =
      approvedBanner.virtualChartId != null
        ? `/soul?person=${encodeURIComponent(String(approvedBanner.virtualChartId))}`
        : "/soul";
    return (
      <aside
        role="status"
        aria-live="polite"
        data-testid="soul-pending-approved-popup"
        className="soul-pending-popup-wrap"
      >
        <div className="soul-pending-surface is-approved space-y-3 rounded-2xl p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("soulLink.pendingAdded", { name: approvedBanner.name })}</span>
            </div>
            <button
              type="button"
              onClick={() => setApprovedBanner(null)}
              aria-label={t("soulLink.pendingLater")}
              className="soul-pending-icon-close -mr-1.5 -mt-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <Link
            href={href}
            data-testid="soul-pending-popup-open-soul"
            onClick={() => setApprovedBanner(null)}
            className="soul-pending-btn-primary inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
          >
            <span>{t("soulLink.pendingOpenSoul")}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    );
  }

  return null;
}
