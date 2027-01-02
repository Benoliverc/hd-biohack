"use client";

import { useState } from "react";
import { Check, UserPlus, X } from "lucide-react";
import { api, type SoulPendingConnection } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import { quietTypeProfile } from "@/lib/soulPairNames";
import { dispatchSoulConnectionsChanged } from "@/lib/soulPendingEvents";
import "./soul-pending.css";

type SoulPendingBannerProps = {
  pending: SoulPendingConnection[];
  onApproved: (connectionId: number, virtualChartId: number) => void;
  onIgnored: (connectionId: number) => void;
};

export function SoulPendingBanner({
  pending,
  onApproved,
  onIgnored,
}: SoulPendingBannerProps) {
  const { t, locale } = useI18n();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!pending.length) return null;

  const respond = async (item: SoulPendingConnection, action: "approve" | "ignore") => {
    if (busyId != null) return;
    setBusyId(item.connection_id);
    setError(null);
    try {
      const res = await api.respondSoulConnection(item.connection_id, action);
      void triggerHaptic("light");
      dispatchSoulConnectionsChanged({
        approvedVirtualId: action === "approve" ? res.virtual_chart_id : null,
      });
      if (action === "approve" && res.virtual_chart_id != null) {
        onApproved(item.connection_id, res.virtual_chart_id);
      } else {
        onIgnored(item.connection_id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("soulLink.pendingError"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      data-testid="soul-pending-banner"
      aria-label={t("soulLink.pendingHeading")}
      className="soul-pending-surface space-y-2.5 rounded-2xl p-4"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em]">
        <span className="soul-pending-pulse" aria-hidden="true" />
        <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t("soulLink.pendingHeading")}</span>
        {pending.length > 1 ? (
          <span className="soul-pending-pill rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-normal">
            {t("soulLink.pendingCount", { current: pending.length, total: pending.length })}
          </span>
        ) : null}
      </div>

      <div className="space-y-2">
        {pending.map((item) => {
          const meta = quietTypeProfile(item.type ?? undefined, item.profile ?? undefined, locale);
          const busy = busyId === item.connection_id;
          return (
            <div
              key={item.connection_id}
              data-testid={`soul-pending-row-${item.connection_id}`}
              className="soul-pending-row flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {t("soulLink.pendingLine", { name: item.name })}
                </p>
                {meta ? <p className="soul-pending-meta text-xs">{meta}</p> : null}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId != null}
                  data-testid={`soul-pending-approve-${item.connection_id}`}
                  onClick={() => void respond(item, "approve")}
                  className="soul-pending-btn-primary inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{busy ? t("soulLink.saving") : t("soulLink.pendingApprove")}</span>
                </button>
                <button
                  type="button"
                  disabled={busyId != null}
                  data-testid={`soul-pending-ignore-${item.connection_id}`}
                  onClick={() => void respond(item, "ignore")}
                  className="soul-pending-btn-secondary inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("soulLink.pendingIgnore")}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="soul-pending-error rounded-lg px-2.5 py-2 text-xs">
          {error}
        </p>
      ) : null}
    </section>
  );
}
