"use client";

import { useState } from "react";
import { Check, UserPlus, X } from "lucide-react";
import { api, type SoulPendingConnection } from "@/lib/api";
import { triggerHaptic } from "@/lib/haptics";
import { useI18n } from "@/lib/i18n";
import { quietTypeProfile } from "@/lib/soulPairNames";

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
  const { t } = useI18n();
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
      className="space-y-2.5 rounded-2xl border border-border bg-elevated p-4"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-fg-secondary">
        <UserPlus className="h-3.5 w-3.5 text-growth-text" aria-hidden="true" />
        <span>{t("soulLink.pendingHeading")}</span>
      </div>

      <div className="space-y-2">
        {pending.map((item) => {
          const meta = quietTypeProfile(item.type ?? undefined, item.profile ?? undefined);
          const busy = busyId === item.connection_id;
          return (
            <div
              key={item.connection_id}
              data-testid={`soul-pending-row-${item.connection_id}`}
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-canvas px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">
                  {t("soulLink.pendingLine", { name: item.name })}
                </p>
                {meta ? <p className="text-xs text-fg-muted">{meta}</p> : null}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId != null}
                  data-testid={`soul-pending-approve-${item.connection_id}`}
                  onClick={() => void respond(item, "approve")}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-growth px-3 text-xs font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{busy ? t("soulLink.saving") : t("soulLink.pendingApprove")}</span>
                </button>
                <button
                  type="button"
                  disabled={busyId != null}
                  data-testid={`soul-pending-ignore-${item.connection_id}`}
                  onClick={() => void respond(item, "ignore")}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-elevated px-2.5 text-xs font-medium text-fg-secondary transition hover:bg-sunken hover:text-fg disabled:opacity-60"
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
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
