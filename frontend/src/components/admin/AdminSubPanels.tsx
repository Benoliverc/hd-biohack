"use client";

import { useMemo, useState } from "react";
import type {
  AdminInsights,
  AdminPlatforms,
  UsageStatsDay,
  UsageStatsMonth,
  UsageStatsWeek,
} from "@/lib/api";

export type TrendMode = "day" | "week" | "month";

export function platformMeta(platform: string | null | undefined): {
  label: string;
  long: string;
  cls: string;
} {
  switch (platform) {
    case "ios_app":
      return { label: "iPhone", long: "iPhone app", cls: "is-ios" };
    case "android_app":
      return { label: "Android", long: "Android app", cls: "is-android" };
    case "web_mobile":
      return { label: "Web mob", long: "Mobile Web", cls: "is-web" };
    case "web_desktop":
      return { label: "Web desk", long: "Desktop Web", cls: "is-web" };
    default:
      return { label: "Not seen", long: "Not seen yet", cls: "is-stone" };
  }
}

export function versionStatusMeta(status: string | null | undefined): {
  label: string;
  cls: string;
  dot: string;
} {
  switch (status) {
    case "current":
      return { label: "Current", cls: "is-current", dot: "is-sage" };
    case "behind":
      return { label: "Behind", cls: "is-behind", dot: "is-amber" };
    case "legacy":
      return { label: "Legacy", cls: "is-legacy", dot: "is-stone" };
    default:
      return { label: "Not seen", cls: "is-unknown", dot: "is-stone" };
  }
}

export function formatShortVersion(
  platform: string | null | undefined,
  appVersion: string | null | undefined,
  webVersion: string | null | undefined,
): string {
  if (!platform) return "Pending";
  if (appVersion === "Legacy binary" || webVersion === "pre-telemetry") {
    return "Legacy";
  }
  if (platform === "web_mobile" || platform === "web_desktop") {
    return webVersion || "Browser";
  }
  const shortApp = (appVersion || "").split(" ")[0] || "App";
  if (webVersion && webVersion !== "dev") return `${shortApp} · ${webVersion}`;
  return shortApp;
}

export function AdminClientBadge({
  platform,
  appVersion,
  webVersion,
}: {
  platform?: string | null;
  appVersion?: string | null;
  webVersion?: string | null;
}) {
  if (!platform) {
    return <span className="admin-badge is-stone">Not seen</span>;
  }
  const pm = platformMeta(platform);
  const ver =
    appVersion === "Legacy binary" || webVersion === "pre-telemetry"
      ? "Legacy"
      : platform.startsWith("web_")
        ? webVersion || ""
        : (appVersion || "").split(" ")[0] || "";
  return (
    <span className={`admin-badge ${pm.cls}`}>
      {ver ? `${pm.label} · ${ver}` : pm.label}
    </span>
  );
}

function formatHktShort(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  try {
    const d = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : `${iso}Z`);
    return d.toLocaleString("en-HK", {
      timeZone: "Asia/Hong_Kong",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AdminActivityChart({
  mode,
  daily,
  weekly,
  monthly,
}: {
  mode: TrendMode;
  daily: UsageStatsDay[];
  weekly: UsageStatsWeek[];
  monthly: UsageStatsMonth[];
}) {
  const points = useMemo(() => {
    if (mode === "day") {
      return daily.slice(-14).map((d) => ({
        key: d.day,
        label: d.day,
        short: d.day.slice(-2),
        active: d.active_users ?? d.unique_users_logged_in,
        moves: d.moves_completed ?? 0,
        logins: d.logins,
        charts: d.charts_generated,
        views:
          (d.page_visits?.home.views ?? 0) +
          (d.page_visits?.protocols.views ?? 0) +
          (d.page_visits?.today.views ?? 0) +
          (d.page_visits?.chart.views ?? 0) +
          (d.page_visits?.soul.views ?? 0),
      }));
    }
    if (mode === "week") {
      return weekly.slice(-10).map((w) => ({
        key: w.week,
        label: w.week,
        short: w.week.replace(/^\d{4}-/, ""),
        active: w.active_users ?? w.unique_users_logged_in,
        moves: w.moves_completed ?? 0,
        logins: w.logins,
        charts: w.charts_generated,
        views:
          (w.page_visits?.home.views ?? 0) +
          (w.page_visits?.protocols.views ?? 0) +
          (w.page_visits?.today.views ?? 0) +
          (w.page_visits?.chart.views ?? 0) +
          (w.page_visits?.soul.views ?? 0),
      }));
    }
    return monthly.slice(-8).map((m) => ({
      key: m.month,
      label: m.month,
      short: m.month.slice(2),
      active: m.active_users ?? m.unique_users_logged_in,
      moves: m.moves_completed ?? 0,
      logins: m.logins,
      charts: m.charts_generated,
      views:
        (m.page_visits?.home.views ?? 0) +
        (m.page_visits?.protocols.views ?? 0) +
        (m.page_visits?.today.views ?? 0) +
        (m.page_visits?.chart.views ?? 0) +
        (m.page_visits?.soul.views ?? 0),
    }));
  }, [mode, daily, weekly, monthly]);

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const activeIdx =
    points.length === 0
      ? -1
      : selectedIdx != null && selectedIdx >= 0 && selectedIdx < points.length
        ? selectedIdx
        : points.length - 1;

  if (points.length === 0) {
    return (
      <p className="py-4 text-sm text-fg-muted">
        No activity recorded in this window yet.
      </p>
    );
  }

  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.active, p.moves)),
  );
  const W = 680;
  const H = 196;
  const padL = 36;
  const padR = 12;
  const padT = 14;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const step = innerW / points.length;
  const barW = Math.min(20, Math.max(8, step * 0.34));
  const ticks = Array.from(new Set([0, Math.round(maxVal / 2), maxVal]));
  const selected = points[activeIdx] ?? points[points.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4 text-xs text-fg-secondary">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-growth" aria-hidden />
          Active users
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-energy" aria-hidden />
          Move completions
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          className="admin-chart-svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Activity trend bar chart"
        >
          {ticks.map((tick) => {
            const y = padT + innerH - (tick / maxVal) * innerH;
            return (
              <g key={`tick-${tick}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--fg-muted)"
                  fontSize="12"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {points.map((pt, i) => {
            const cx = padL + step * i + step / 2;
            const hA = pt.active > 0 ? Math.max(4, (pt.active / maxVal) * innerH) : 2;
            const hM = pt.moves > 0 ? Math.max(4, (pt.moves / maxVal) * innerH) : 2;
            const yA = padT + innerH - hA;
            const yM = padT + innerH - hM;
            const isSel = i === activeIdx;
            return (
              <g
                key={pt.key}
                role="button"
                tabIndex={0}
                className="cursor-pointer outline-none"
                aria-label={`${pt.label}: ${pt.active} active, ${pt.moves} moves`}
                onClick={() => setSelectedIdx(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedIdx(i);
                  }
                }}
              >
                <rect
                  x={cx - step * 0.44}
                  y={padT - 4}
                  width={step * 0.88}
                  height={innerH + 8}
                  rx="8"
                  fill={isSel ? "var(--growth-soft)" : "transparent"}
                  opacity={isSel ? 0.72 : 0}
                />
                <rect
                  x={cx - barW - 1}
                  y={yA}
                  width={barW}
                  height={hA}
                  rx="4"
                  fill="var(--growth)"
                  opacity={isSel ? 1 : 0.82}
                />
                <rect
                  x={cx + 1}
                  y={yM}
                  width={barW}
                  height={hM}
                  rx="4"
                  fill="var(--energy)"
                  opacity={isSel ? 1 : 0.82}
                />
                <text
                  x={cx}
                  y={H - 10}
                  textAnchor="middle"
                  fill={isSel ? "var(--fg)" : "var(--fg-muted)"}
                  fontWeight={isSel ? "600" : "400"}
                  fontSize="12"
                >
                  {pt.short}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selected ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-sm">
          <strong className="tabular-nums text-fg">{selected.label} (HKT)</strong>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-fg-secondary">
            <span>
              <strong className="text-fg">{selected.active}</strong> active
            </span>
            <span>
              <strong className="text-fg">{selected.moves}</strong> moves
            </span>
            <span>
              <strong className="text-fg">{selected.logins}</strong> logins
            </span>
            <span>
              <strong className="text-fg">{selected.charts}</strong> charts
            </span>
            <span>
              <strong className="text-fg">{selected.views}</strong> views
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminPlatformsTab({
  data,
  loading,
  liveWebBuild,
  onJumpToPeople,
}: {
  data: AdminPlatforms | null;
  loading: boolean;
  liveWebBuild: string;
  onJumpToPeople: (opts: { platform?: string; segment?: string }) => void;
}) {
  const [verFilter, setVerFilter] = useState<string>("all");

  const versions = useMemo(() => {
    const rows = data?.versions ?? [];
    return rows.filter((r) => {
      if (verFilter === "all") return true;
      if (verFilter === "web") {
        return r.platform === "web_mobile" || r.platform === "web_desktop";
      }
      if (verFilter === "behind") {
        return r.status === "behind" || r.status === "legacy";
      }
      return r.platform === verFilter;
    });
  }, [data, verFilter]);

  const maxUsers = Math.max(
    1,
    ...(data?.versions ?? []).map((r) => r.users),
  );
  const splits = (data?.splits ?? []).filter((s) => s.key !== "none");
  const notSeen = data?.not_seen_count ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="admin-card-muted">
          <p className="admin-kicker">Web live build</p>
          <p className="admin-kpi-num is-mono">
            {data?.benchmarks?.web_build || liveWebBuild || "dev"}
          </p>
          <p className="mt-1 text-xs text-fg-secondary">Current web bundle reference</p>
        </div>
        <div className="admin-card-muted">
          <p className="admin-kicker">Latest iPhone app</p>
          <p className="admin-kpi-num">
            {loading ? "..." : data?.benchmarks?.ios_version || "Not seen yet"}
          </p>
          <p className="mt-1 text-xs text-fg-secondary">Auto-detected from active headers</p>
        </div>
        <div className="admin-card-muted">
          <p className="admin-kicker">Latest Android app</p>
          <p className="admin-kpi-num">
            {loading ? "..." : data?.benchmarks?.android_version || "Not seen yet"}
          </p>
          <p className="mt-1 text-xs text-fg-secondary">Auto-detected from active headers</p>
        </div>
      </div>

      <div>
        <h2 className="admin-section-title">Client split</h2>
        <p className="mt-1 text-sm text-fg-secondary">
          Tap any platform card to filter matching accounts in People.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {splits.map((s) => {
            const pm = platformMeta(s.key);
            return (
              <button
                key={s.key}
                type="button"
                className="admin-platform-card"
                onClick={() => onJumpToPeople({ platform: s.key, segment: "all" })}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className={`admin-badge ${pm.cls}`}>{s.label}</span>
                  {s.behind_count > 0 ? (
                    <span className="admin-badge is-behind">
                      {s.behind_count} behind
                    </span>
                  ) : (
                    <span className="admin-badge is-current">All current</span>
                  )}
                </div>
                <p className="admin-kpi-num">{loading ? "..." : s.count}</p>
                <p className="text-xs text-fg-secondary">
                  {s.pct}% · {s.active_7d} active 7d
                </p>
              </button>
            );
          })}
        </div>
        {notSeen > 0 ? (
          <p className="mt-2 text-xs text-fg-secondary">
            {notSeen} account{notSeen === 1 ? "" : "s"} have not opened Baseline since client tracking was enabled.
          </p>
        ) : null}
      </div>

      <article className="admin-card space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="admin-section-title">Version adoption matrix</h2>
            <p className="mt-1 text-sm text-fg-secondary">
              Which native binary and UI build each member actually sees.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Version matrix filter">
            {[
              { id: "all", label: "All" },
              { id: "ios_app", label: "iPhone app" },
              { id: "android_app", label: "Android app" },
              { id: "web", label: "Web" },
              { id: "behind", label: "Behind only" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={verFilter === f.id}
                className="admin-pill-btn"
                onClick={() => setVerFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-desktop-only admin-table-shell">
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Native binary</th>
                  <th>UI build</th>
                  <th>Status</th>
                  <th className="min-w-[150px]">Users</th>
                  <th>Last seen (HKT)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-fg-muted">Loading...</td>
                  </tr>
                ) : versions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-fg-muted">
                      No client version rows match yet. Traffic will populate automatically as members open the app.
                    </td>
                  </tr>
                ) : (
                  versions.map((r, idx) => {
                    const pm = platformMeta(r.platform);
                    const st = versionStatusMeta(r.status);
                    const fillCls =
                      r.status === "current"
                        ? ""
                        : r.status === "behind"
                          ? "is-amber"
                          : "is-stone";
                    return (
                      <tr key={`${r.platform}-${r.app_version}-${r.web_version}-${idx}`}>
                        <td>
                          <span className={`admin-badge ${pm.cls}`}>{pm.long}</span>
                        </td>
                        <td className="font-semibold tabular-nums text-fg">
                          {r.app_version || "Unknown"}
                        </td>
                        <td className="font-mono text-xs text-fg-secondary">
                          {r.web_version || "n/a"}
                        </td>
                        <td>
                          <span className={`admin-badge ${st.cls}`}>{st.label}</span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <strong className="min-w-[20px] tabular-nums text-fg">
                              {r.users}
                            </strong>
                            <div className="admin-bar-track h-2">
                              <div
                                className={`admin-bar-fill ${fillCls}`}
                                style={{ width: `${Math.round((r.users / maxUsers) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap tabular-nums text-fg-secondary">
                          {formatHktShort(r.last_seen_at)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            className="min-h-9 whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-growth hover:underline"
                            onClick={() =>
                              onJumpToPeople({
                                platform:
                                  r.platform.startsWith("web_") ? "web" : r.platform,
                                segment:
                                  r.status === "behind" || r.status === "legacy"
                                    ? "outdated"
                                    : "all",
                              })
                            }
                          >
                            View users
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-mobile-only space-y-2.5">
          {versions.length === 0 ? (
            <p className="text-sm text-fg-muted">
              No client version rows match yet.
            </p>
          ) : (
            versions.map((r, idx) => {
              const pm = platformMeta(r.platform);
              const st = versionStatusMeta(r.status);
              return (
                <div
                  key={`m-${r.platform}-${r.app_version}-${r.web_version}-${idx}`}
                  className="space-y-2 rounded-xl border border-border bg-canvas p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`admin-badge ${pm.cls}`}>{pm.long}</span>
                    <span className={`admin-badge ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <strong className="text-fg">{r.app_version || "Unknown"}</strong>
                    <span className="font-mono text-xs text-fg-secondary">
                      {r.web_version || "n/a"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-fg-secondary">
                    <span className="tabular-nums">
                      <strong className="text-fg">{r.users}</strong> user{r.users === 1 ? "" : "s"} · Last {formatHktShort(r.last_seen_at)}
                    </span>
                    <button
                      type="button"
                      className="min-h-9 font-semibold text-growth"
                      onClick={() =>
                        onJumpToPeople({
                          platform: r.platform.startsWith("web_") ? "web" : r.platform,
                          segment:
                            r.status === "behind" || r.status === "legacy"
                              ? "outdated"
                              : "all",
                        })
                      }
                    >
                      View users
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="text-xs text-fg-secondary">
          Pre-update Android and iOS installs are detected automatically from Origin and User-Agent headers and tagged Legacy until updated.
        </p>
      </article>

      <div className="grid gap-3 md:grid-cols-2">
        <article className="admin-card space-y-4">
          <h2 className="admin-section-title">Language and sign-in</h2>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <strong className="text-fg">Language</strong>
              <span className="text-xs tabular-nums text-fg-secondary">
                {(data?.languages ?? [])
                  .map((l) => `${l.key.toUpperCase()} ${l.pct}%`)
                  .join(" · ") || "n/a"}
              </span>
            </div>
            <div className="admin-stacked-bar">
              {(data?.languages ?? []).map((l, i) => (
                <span
                  key={l.key}
                  className={i === 0 ? "admin-seg-good" : "admin-seg-ios"}
                  style={{ width: `${l.pct}%` }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-fg-secondary">
              {(data?.languages ?? []).map((l) => (
                <span key={`leg-${l.key}`}>
                  {l.label} ({l.count})
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <strong className="text-fg">Sign-in method</strong>
              <span className="text-xs tabular-nums text-fg-secondary">
                {(data?.auth_providers ?? [])
                  .map((a) => `${a.label} ${a.pct}%`)
                  .join(" · ") || "n/a"}
              </span>
            </div>
            <div className="admin-stacked-bar">
              {(data?.auth_providers ?? []).map((a, i) => (
                <span
                  key={a.key}
                  className={i === 0 ? "admin-seg-ios" : "admin-seg-web"}
                  style={{ width: `${a.pct}%` }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-fg-secondary">
              {(data?.auth_providers ?? []).map((a) => (
                <span key={`auth-${a.key}`}>
                  {a.label} ({a.count})
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className="admin-card space-y-3">
          <h2 className="admin-section-title">Top timezones</h2>
          <div className="space-y-2.5">
            {(data?.timezones ?? []).length === 0 ? (
              <p className="text-sm text-fg-muted">No timezone data yet.</p>
            ) : (
              (data?.timezones ?? []).map((tz) => (
                <div key={tz.key}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                    <strong className="truncate text-fg">{tz.label}</strong>
                    <span className="whitespace-nowrap text-xs tabular-nums text-fg-secondary">
                      {tz.count} · {tz.pct}%
                    </span>
                  </div>
                  <div className="admin-bar-track h-2">
                    <div
                      className="admin-bar-fill"
                      style={{ width: `${Math.min(100, Math.round(tz.pct))}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </div>
    </div>
  );
}

export function AdminInsightsExtras({
  insights,
}: {
  insights: AdminInsights | null;
}) {
  const moveQ = insights?.move_quality;
  const tabs = insights?.tab_adoption ?? [];
  const hd = insights?.hd_type_mix;
  const feat = insights?.feature_adoption;

  return (
    <div className="space-y-4">
      <article className="admin-card space-y-3">
        <div>
          <h3 className="admin-section-title">Daily Move and reflection quality</h3>
          <p className="mt-1 text-sm text-fg-secondary">
            How often active members finish their Move and how well it landed.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="admin-card-muted">
            <p className="admin-kicker">Move completion rate</p>
            <p className="admin-kpi-num">
              {moveQ?.completion_rate_pct != null ? `${moveQ.completion_rate_pct}%` : "n/a"}
            </p>
            <p className="mt-1 text-xs text-fg-secondary">
              {moveQ?.completed_users ?? 0} active users · Repeat movers (3+ days): {moveQ?.repeat_movers ?? 0}
            </p>
          </div>
          <div className="admin-card-muted flex flex-col justify-center gap-2">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <strong className="text-fg">Reflection resonance</strong>
              <span className="text-xs tabular-nums text-fg-secondary">
                {moveQ?.landed_pct != null
                  ? `${moveQ.landed_pct}% landed · ${moveQ.missed_pct ?? 0}% missed`
                  : "No reflections yet"}
              </span>
            </div>
            <div className="admin-stacked-bar h-3.5">
              <span
                className="admin-seg-good"
                style={{ width: `${moveQ?.landed_pct ?? 0}%` }}
              />
              <span
                className="admin-seg-miss"
                style={{ width: `${moveQ?.missed_pct ?? 0}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-fg-secondary">
              <span>Landed well ({moveQ?.landed_count ?? 0})</span>
              <span>Missed a bit ({moveQ?.missed_count ?? 0})</span>
            </div>
          </div>
        </div>
      </article>

      <div className="grid gap-3 md:grid-cols-2">
        <article className="admin-card space-y-3">
          <div>
            <h3 className="admin-section-title">Tab adoption and depth</h3>
            <p className="mt-1 text-sm text-fg-secondary">
              Share of active users visiting each tab and average visits.
            </p>
          </div>
          <div className="space-y-2.5">
            {tabs.map((row) => (
              <div key={row.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <strong className="text-fg">{row.label}</strong>
                  <span className="text-xs tabular-nums text-fg-secondary">
                    {row.pct_of_active}% active · {row.avg_visits} visits
                  </span>
                </div>
                <div className="admin-bar-track h-2.5">
                  <div
                    className="admin-bar-fill"
                    style={{ width: `${Math.min(100, row.pct_of_active)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="admin-card space-y-3">
          <div>
            <h3 className="admin-section-title">Human Design type mix</h3>
            <p className="mt-1 text-sm text-fg-secondary">
              All-time across real accounts. Aggregate chart percentages only, zero individual birth data exposed.
            </p>
          </div>
          <div className="space-y-2.5">
            {(hd?.items ?? []).map((item) => (
              <div key={item.name}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <strong className="text-fg">{item.name}</strong>
                  <span className="text-xs tabular-nums text-fg-secondary">
                    {item.pct}% ({item.count})
                  </span>
                </div>
                <div className="admin-bar-track h-2.5">
                  <div
                    className="admin-bar-fill is-ios"
                    style={{ width: `${Math.min(100, Math.round(item.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {hd && hd.total_natal_charts > 0 ? (
            <p className="text-xs text-fg-secondary">
              {hd.unknown_birth_time_pct ?? 0}% of saved charts have unknown birth time ({hd.unknown_birth_time_count} of {hd.total_natal_charts}).
            </p>
          ) : null}
        </article>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="admin-card">
          <p className="admin-kicker">Saved people (Soul)</p>
          <p className="admin-kpi-num">
            {feat?.saved_people_pct != null ? `${feat.saved_people_pct}%` : "n/a"}
          </p>
          <p className="mt-1 text-xs text-fg-secondary">
            All-time · avg {feat?.avg_saved_people ?? 0} charts per activated user
          </p>
        </div>
        <div className="admin-card">
          <p className="admin-kicker">Partner Mode tagged</p>
          <p className="admin-kpi-num">
            {feat?.partner_tagged_pct != null ? `${feat.partner_tagged_pct}%` : "n/a"}
          </p>
          <p className="mt-1 text-xs text-fg-secondary">
            All-time · {feat?.partner_tagged_count ?? 0} accounts tagged a partner
          </p>
        </div>
        <div className="admin-card">
          <p className="admin-kicker">Active Kit items</p>
          <p className="admin-kpi-num">
            {feat?.active_kit_pct != null ? `${feat.active_kit_pct}%` : "n/a"}
          </p>
          <p className="mt-1 text-xs text-fg-secondary">
            All-time · avg {feat?.avg_kit_items ?? 0} active items per kit user
          </p>
        </div>
      </div>

      {(() => {
        const sl = insights?.soul_links;
        return (
          <article className="admin-card space-y-3" data-testid="admin-soul-links-insights">
            <div>
              <h3 className="admin-section-title">Soul invite links</h3>
              <p className="mt-1 text-sm text-fg-secondary">
                Invite link funnel for the selected HKT window plus live all-time totals, seed/dev excluded.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="admin-card-muted">
                <p className="admin-kicker">Links created</p>
                <p className="admin-kpi-num">{sl?.invites_created ?? 0}</p>
                <p className="mt-1 text-xs text-fg-secondary">New links in window</p>
              </div>
              <div className="admin-card-muted">
                <p className="admin-kicker">Previews</p>
                <p className="admin-kpi-num">{sl?.previews_total ?? 0}</p>
                <p className="mt-1 text-xs text-fg-secondary">
                  {sl?.previews_guest ?? 0} guest · {sl?.previews_signed_in ?? 0} signed in
                </p>
              </div>
              <div className="admin-card-muted">
                <p className="admin-kicker">Connections</p>
                <p className="admin-kpi-num">{sl?.accepts ?? 0}</p>
                <p className="mt-1 text-xs text-fg-secondary">
                  {sl?.preview_to_accept_pct != null
                    ? `${sl.preview_to_accept_pct}% of previews`
                    : "No previews yet"}
                </p>
              </div>
              <div className="admin-card-muted">
                <p className="admin-kicker">Mutual approvals</p>
                <p className="admin-kpi-num">{sl?.approvals ?? 0}</p>
                <p className="mt-1 text-xs text-fg-secondary">Approved on both sides</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="admin-card-muted">
                <p className="admin-kicker">Live links</p>
                <p className="text-lg font-semibold tabular-nums text-fg">
                  {sl?.active_invites ?? 0} active
                </p>
                <p className="mt-0.5 text-xs text-fg-secondary">
                  {sl?.paused_invites ?? 0} paused
                </p>
              </div>
              <div className="admin-card-muted">
                <p className="admin-kicker">Mutual pairs</p>
                <p className="text-lg font-semibold tabular-nums text-fg">
                  {sl?.connected_pairs ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-fg-secondary">
                  {sl?.pending_pairs ?? 0} pending
                </p>
              </div>
              <div className="admin-card-muted">
                <p className="admin-kicker">Ignored</p>
                <p className="text-lg font-semibold tabular-nums text-fg">
                  {sl?.ignored_pairs ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-fg-secondary">All-time requests</p>
              </div>
              <div className="admin-card-muted">
                <p className="admin-kicker">Members linked</p>
                <p className="text-lg font-semibold tabular-nums text-fg">
                  {sl?.unique_connected_users ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-fg-secondary">
                  {sl?.unique_sharers ?? 0} sharers
                </p>
              </div>
            </div>
          </article>
        );
      })()}
    </div>
  );
}
