"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  api,
  isApiError,
  type AdminInsights,
  type AdminOverviewPulse,
  type AdminPlatforms,
  type AdminUserDetail,
  type AdminUserListItem,
  type PageVisitsStats,
  type UsageEvent,
  type UsageStatsDay,
  type UsageStatsMonth,
  type UsageStatsWeek,
} from "@/lib/api";
import { LIVE_WEB_BUILD } from "@/lib/clientInfo";
import { useApp } from "@/lib/store";
import { isAdminUser } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";
import {
  AdminActivityChart,
  AdminClientBadge,
  AdminInsightsExtras,
  AdminPlatformsTab,
  formatShortVersion,
  platformMeta,
  versionStatusMeta,
  type TrendMode,
} from "@/components/admin/AdminSubPanels";
import "@/components/admin/admin-console.css";

type AdminTab = "overview" | "platforms" | "insights" | "people";
type InsightsPeriod = 7 | 30 | 90;
type PeopleSort = "last_active_desc" | "joined_desc" | "logins_desc";

const EVENT_LABELS: Record<string, string> = {
  login: "Login",
  signup: "Signup",
  chart_generated: "Chart",
  protocol_generated: "Protocol",
  page_view: "Page",
  literacy_event: "How to read",
  soul_invite_created: "Soul link",
  soul_invite_previewed: "Soul preview",
  soul_invite_accepted: "Soul connect",
  soul_connection_approved: "Soul approved",
};

const LITERACY_VARIANT_LABELS: Record<string, string> = {
  today: "Today",
  chart: "Chart",
  soul: "Soul",
  protocols: "Protocols",
};

const FUNNEL_STEP_ORDER = ["Signed up", "Me natal", "Today view", "Move done"] as const;

const PAGE_LABELS: Record<keyof PageVisitsStats, string> = {
  home: "Home",
  protocols: "Protocols",
  today: "Today",
  chart: "Chart",
  soul: "Soul",
};

const PAGE_CARD_ORDER: { key: keyof PageVisitsStats; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "protocols", label: "Protocols" },
  { key: "today", label: "Today" },
  { key: "chart", label: "Chart" },
  { key: "soul", label: "Soul" },
];

const EMPTY_PAGE_VISITS: PageVisitsStats = {
  home: { views: 0, unique_users: 0 },
  today: { views: 0, unique_users: 0 },
  chart: { views: 0, unique_users: 0 },
  protocols: { views: 0, unique_users: 0 },
  soul: { views: 0, unique_users: 0 },
};

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  try {
    const d = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : `${iso}Z`);
    return d.toLocaleString("en-HK", {
      timeZone: "Asia/Hong_Kong",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatDay(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  try {
    const d = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : `${iso}Z`);
    return d.toLocaleDateString("en-HK", {
      timeZone: "Asia/Hong_Kong",
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatRelative(iso: string | null | undefined): string {
  if (!iso) return "Never";
  try {
    const d = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : `${iso}Z`);
    const mins = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    return `${days}d ago`;
  } catch {
    return "n/a";
  }
}

function notesFor(ev: UsageEvent): string {
  const m = ev.metadata || {};
  if (ev.event_type === "page_view") {
    const page = typeof m.page === "string" ? m.page : "";
    const label =
      page in PAGE_LABELS ? PAGE_LABELS[page as keyof PageVisitsStats] : "";
    return label || (typeof m.path === "string" ? m.path : "n/a");
  }
  if (ev.event_type === "signup") return "New account";
  if (ev.event_type === "literacy_event") {
    const action = typeof m.action === "string" ? m.action : "";
    const variant = typeof m.variant === "string" ? m.variant : "";
    const variantLabel =
      variant in LITERACY_VARIANT_LABELS ? LITERACY_VARIANT_LABELS[variant] : variant;
    const actionLabel =
      action === "got_it" ? "Got it" : action === "jump" ? "Jump" : action === "open" ? "Open" : action;
    const bits: string[] = [];
    if (actionLabel) bits.push(actionLabel);
    if (variantLabel) bits.push(variantLabel);
    if (m.step_id) bits.push(String(m.step_id));
    return bits.join(" · ") || "n/a";
  }
  if (ev.event_type === "soul_invite_created") {
    return m.invite_id != null ? `Invite #${m.invite_id}` : "Link created";
  }
  if (ev.event_type === "soul_invite_previewed") {
    const label = m.authenticated ? "Signed-in preview" : "Guest preview";
    return m.time_unknown ? `${label} · unknown time` : label;
  }
  if (ev.event_type === "soul_invite_accepted") {
    return m.connection_id != null ? `Connection #${m.connection_id}` : "Connected";
  }
  if (ev.event_type === "soul_connection_approved") {
    if (m.connection_id != null) {
      return `Connection #${m.connection_id}${m.via_invite ? " · via link" : ""}`;
    }
    return "Approved";
  }
  const bits: string[] = [];
  if (m.saved === true) bits.push("saved");
  if (m.saved === false) bits.push("unsaved");
  if (m.slot_kind) bits.push(String(m.slot_kind));
  if (m.natal_chart_id != null) bits.push(`chart #${m.natal_chart_id}`);
  if (m.protocol_id != null) bits.push(`protocol #${m.protocol_id}`);
  if (m.backfill) bits.push("backfill");
  return bits.join(" · ") || "n/a";
}

function pct(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "n/a";
  return `${v}%`;
}

function MetricCard({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: string | number;
  hint?: string;
  loading?: boolean;
}) {
  return (
    <div className="admin-card">
      <p className="admin-kicker">{label}</p>
      <p className="admin-kpi-num">{loading ? "..." : value}</p>
      {hint ? <p className="mt-1 text-xs text-fg-secondary">{hint}</p> : null}
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { user, sessionReady, mergeUser } = useApp();
  const { t } = useI18n();
  const allowed = isAdminUser(user);

  const [tab, setTab] = useState<AdminTab>("overview");
  const [period, setPeriod] = useState<TrendMode>("day");
  const [funnelPeriod, setFunnelPeriod] = useState<7 | 30>(7);
  const [showSignups24h, setShowSignups24h] = useState(false);
  const [showRawUsage, setShowRawUsage] = useState(false);

  const [planBusy, setPlanBusy] = useState(false);
  const [planFeedback, setPlanFeedback] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);

  const [daily, setDaily] = useState<UsageStatsDay[]>([]);
  const [weekly, setWeekly] = useState<UsageStatsWeek[]>([]);
  const [monthly, setMonthly] = useState<UsageStatsMonth[]>([]);
  const [events, setEvents] = useState<UsageEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const limit = 50;
  const [eventFilter, setEventFilter] = useState<string>("");
  const [dayFilter, setDayFilter] = useState<string>("");
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const [pulse, setPulse] = useState<AdminOverviewPulse | null>(null);
  const [loadingPulse, setLoadingPulse] = useState(false);

  const [platforms, setPlatforms] = useState<AdminPlatforms | null>(null);
  const [loadingPlatforms, setLoadingPlatforms] = useState(false);

  const [insightsPeriod, setInsightsPeriod] = useState<InsightsPeriod>(30);
  const [insights, setInsights] = useState<AdminInsights | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const [peopleQ, setPeopleQ] = useState("");
  const [peopleQDebounced, setPeopleQDebounced] = useState("");
  const [peoplePlatform, setPeoplePlatform] = useState<string>("all");
  const [peopleSegment, setPeopleSegment] = useState<string>("all");
  const [peopleSort, setPeopleSort] = useState<PeopleSort>("last_active_desc");
  const [people, setPeople] = useState<AdminUserListItem[]>([]);
  const [peopleTotal, setPeopleTotal] = useState(0);
  const [peopleOffset, setPeopleOffset] = useState(0);
  const [includeSeed, setIncludeSeed] = useState(false);
  const peopleLimit = 50;
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [peoplePlanBusy, setPeoplePlanBusy] = useState(false);
  const [peoplePlanFeedback, setPeoplePlanFeedback] = useState<string | null>(null);
  const [peoplePlanError, setPeoplePlanError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowed) {
      setForbidden(true);
    }
  }, [sessionReady, user, allowed, router]);

  useEffect(() => {
    const tmr = setTimeout(() => setPeopleQDebounced(peopleQ.trim()), 250);
    return () => clearTimeout(tmr);
  }, [peopleQ]);

  const loadStats = useCallback(async () => {
    if (!user || !allowed) return;
    setLoadingStats(true);
    setError(null);
    try {
      if (period === "day") {
        setDaily(await api.adminUsageStatsDaily(user.id));
      } else if (period === "week") {
        setWeekly(await api.adminUsageStatsWeekly(user.id, 12));
      } else {
        setMonthly(await api.adminUsageStatsMonthly(user.id, 12));
      }
    } catch (e) {
      if (isApiError(e) && e.status === 403) setForbidden(true);
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingStats(false);
    }
  }, [user, allowed, period]);

  const loadEvents = useCallback(async () => {
    if (!user || !allowed) return;
    setLoadingEvents(true);
    setError(null);
    try {
      const page = await api.adminUsageEvents(user.id, {
        limit,
        offset,
        day: dayFilter || undefined,
        event_type: eventFilter || undefined,
      });
      setEvents(page.items);
      setTotal(page.total);
    } catch (e) {
      if (isApiError(e) && e.status === 403) setForbidden(true);
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingEvents(false);
    }
  }, [user, allowed, offset, dayFilter, eventFilter]);

  const loadPulse = useCallback(async () => {
    if (!user || !allowed) return;
    setLoadingPulse(true);
    try {
      setPulse(await api.adminOverviewPulse(user.id, LIVE_WEB_BUILD));
    } catch (e) {
      if (isApiError(e) && e.status === 403) setForbidden(true);
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingPulse(false);
    }
  }, [user, allowed]);

  const loadPlatforms = useCallback(async () => {
    if (!user || !allowed) return;
    setLoadingPlatforms(true);
    try {
      setPlatforms(await api.adminPlatforms(user.id, LIVE_WEB_BUILD));
    } catch (e) {
      if (isApiError(e) && e.status === 403) setForbidden(true);
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingPlatforms(false);
    }
  }, [user, allowed]);

  const loadInsights = useCallback(async () => {
    if (!user || !allowed) return;
    setLoadingInsights(true);
    try {
      setInsights(await api.adminInsights(user.id, insightsPeriod));
    } catch (e) {
      if (isApiError(e) && e.status === 403) setForbidden(true);
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingInsights(false);
    }
  }, [user, allowed, insightsPeriod]);

  const loadPeople = useCallback(async () => {
    if (!user || !allowed) return;
    setLoadingPeople(true);
    try {
      const page = await api.adminUsers(user.id, {
        q: peopleQDebounced || undefined,
        limit: peopleLimit,
        offset: peopleOffset,
        sort: peopleSort,
        include_seed: includeSeed,
        platform: peoplePlatform,
        segment: peopleSegment,
        live_web_build: LIVE_WEB_BUILD,
      });
      setPeople(page.items);
      setPeopleTotal(page.total);
    } catch (e) {
      if (isApiError(e) && e.status === 403) setForbidden(true);
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingPeople(false);
    }
  }, [
    user,
    allowed,
    peopleQDebounced,
    peopleOffset,
    peopleSort,
    includeSeed,
    peoplePlatform,
    peopleSegment,
  ]);

  const loadDetail = useCallback(
    async (id: number) => {
      if (!user || !allowed) return;
      setLoadingDetail(true);
      try {
        setDetail(await api.adminUserDetail(user.id, id, LIVE_WEB_BUILD));
      } catch (e) {
        if (isApiError(e) && e.status === 403) setForbidden(true);
        else setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoadingDetail(false);
      }
    },
    [user, allowed],
  );

  useEffect(() => {
    if (tab === "overview") {
      void loadStats();
      void loadEvents();
      void loadPulse();
    }
  }, [tab, loadStats, loadEvents, loadPulse]);

  useEffect(() => {
    if (tab === "platforms") void loadPlatforms();
  }, [tab, loadPlatforms]);

  useEffect(() => {
    if (tab === "insights") void loadInsights();
  }, [tab, loadInsights]);

  useEffect(() => {
    if (tab === "people") void loadPeople();
  }, [tab, loadPeople]);

  useEffect(() => {
    if (selectedId != null) void loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  useEffect(() => {
    setPeoplePlanFeedback(null);
    setPeoplePlanError(null);
  }, [selectedId]);

  const currentTier =
    user?.subscription_tier === "biohacker_pro" || user?.biohacking_enabled
      ? "biohacker_pro"
      : "free";

  const setPlan = useCallback(
    async (tier: "free" | "biohacker_pro") => {
      if (!user || !allowed || tier === currentTier) return;
      setPlanBusy(true);
      setPlanError(null);
      setPlanFeedback(null);
      try {
        const updated = await api.setTier(user.id, tier, user.id);
        mergeUser(updated);
        const label = tier === "biohacker_pro" ? t("admin.planPro") : t("admin.planFree");
        setPlanFeedback(t("admin.planSaved", { tier: label }));
      } catch (e) {
        setPlanError(e instanceof Error ? e.message : t("admin.planError"));
      } finally {
        setPlanBusy(false);
      }
    },
    [user, allowed, currentTier, mergeUser, t],
  );

  const personTier =
    detail?.subscription_tier === "biohacker_pro" || detail?.biohacking_enabled
      ? "biohacker_pro"
      : "free";

  const setPersonPlan = useCallback(
    async (tier: "free" | "biohacker_pro") => {
      if (!user || !allowed || !detail || tier === personTier) return;
      setPeoplePlanBusy(true);
      setPeoplePlanError(null);
      setPeoplePlanFeedback(null);
      try {
        const updated = await api.setTier(detail.id, tier, user.id);
        if (updated.id === user.id) {
          mergeUser(updated);
        }
        setPeople((rows) =>
          rows.map((row) =>
            row.id === updated.id
              ? {
                  ...row,
                  subscription_tier: updated.subscription_tier,
                  biohacking_enabled: updated.biohacking_enabled,
                  biohacking_unlocked: updated.biohacking_unlocked ?? updated.biohacking_enabled,
                }
              : row,
          ),
        );
        const label = tier === "biohacker_pro" ? t("admin.planPro") : t("admin.planFree");
        setPeoplePlanFeedback(t("admin.planSaved", { tier: label }));
        await Promise.all([loadPeople(), loadDetail(detail.id)]);
      } catch (e) {
        setPeoplePlanError(e instanceof Error ? e.message : t("admin.planError"));
      } finally {
        setPeoplePlanBusy(false);
      }
    },
    [user, allowed, detail, personTier, mergeUser, t, loadPeople, loadDetail],
  );

  const refreshActiveTab = useCallback(() => {
    if (tab === "overview") {
      void loadStats();
      void loadEvents();
      void loadPulse();
    } else if (tab === "platforms") {
      void loadPlatforms();
    } else if (tab === "insights") {
      void loadInsights();
    } else {
      void loadPeople();
      if (selectedId != null) void loadDetail(selectedId);
    }
  }, [tab, loadStats, loadEvents, loadPulse, loadPlatforms, loadInsights, loadPeople, loadDetail, selectedId]);

  const jumpToPeople = useCallback((opts: { platform?: string; segment?: string }) => {
    setPeoplePlatform(opts.platform ?? "all");
    setPeopleSegment(opts.segment ?? "all");
    setPeopleQ("");
    setPeopleOffset(0);
    setSelectedId(null);
    setTab("people");
  }, []);

  const cards = useMemo(() => {
    if (period === "day") {
      const last = daily[daily.length - 1];
      return {
        label: last?.day ? `Day ${last.day} (HKT)` : "Today (HKT)",
        pageVisits: last?.page_visits ?? EMPTY_PAGE_VISITS,
      };
    }
    if (period === "week") {
      const last = weekly[weekly.length - 1];
      return {
        label: last?.week ? `Week ${last.week} (Mon-Sun HKT)` : "Current Mon-Sun week (HKT)",
        pageVisits: last?.page_visits ?? EMPTY_PAGE_VISITS,
      };
    }
    const last = monthly[monthly.length - 1];
    return {
      label: last?.month ? `Month ${last.month} (HKT)` : "This month (HKT)",
      pageVisits: last?.page_visits ?? EMPTY_PAGE_VISITS,
    };
  }, [period, daily, weekly, monthly]);

  const activeFunnel = funnelPeriod === 7 ? pulse?.funnel_7 : pulse?.funnel_30;
  const funnelSteps = useMemo(() => {
    const map = new Map((activeFunnel?.steps ?? []).map((s) => [s.label, s]));
    return FUNNEL_STEP_ORDER.map((label) => {
      const found = map.get(label);
      return found ?? { key: label.toLowerCase().replace(/\s+/g, "_"), label, count: 0, dropoff: null, pct: null };
    });
  }, [activeFunnel]);

  const platformSummary = useMemo(() => {
    const mix = pulse?.platform_mix ?? [];
    const byKey = new Map(mix.map((m) => [m.key, m]));
    const ios = byKey.get("ios_app")?.count ?? 0;
    const android = byKey.get("android_app")?.count ?? 0;
    const web = (byKey.get("web_mobile")?.count ?? 0) + (byKey.get("web_desktop")?.count ?? 0);
    const none = byKey.get("none")?.count ?? 0;
    const totalCount = Math.max(1, ios + android + web + none);
    return {
      ios,
      android,
      web,
      none,
      iosPct: Math.round((100 * ios) / totalCount),
      androidPct: Math.round((100 * android) / totalCount),
      webPct: Math.round((100 * web) / totalCount),
      nonePct: Math.round((100 * none) / totalCount),
    };
  }, [pulse]);

  const behindCount =
    platforms?.behind_total ?? pulse?.signals?.outdated_builds ?? 0;
  const realAccountsCount =
    pulse?.total_accounts ?? platforms?.total_accounts ?? 0;

  if (!sessionReady || !user) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 text-sm text-fg-muted">
        Loading...
      </main>
    );
  }

  if (forbidden || !allowed) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-2xl border border-border bg-elevated p-6 shadow-soft">
          <h1 className="text-xl font-semibold text-fg">Admin only</h1>
          <p className="mt-2 text-sm text-fg-secondary">
            This page is only for approved operator accounts.
          </p>
          <Link
            href="/transits"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-border bg-canvas px-4 text-sm text-fg"
          >
            Back to Today
          </Link>
        </div>
      </main>
    );
  }

  const hasPeopleFilter =
    peoplePlatform !== "all" ||
    peopleSegment !== "all" ||
    peopleQDebounced.length > 0 ||
    includeSeed;

  return (
    <main className="admin-console mx-auto max-w-6xl space-y-5 px-4 py-6 pb-20">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">Founder Console · HKT</p>
          <h1 className="admin-title">Admin</h1>
          <p className="admin-sub">
            Product health, client versions, and member insights.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-elevated px-3 text-xs text-fg-secondary"
            title="Current frontend build"
          >
            <span>Web</span>
            <strong className="font-mono text-fg">{LIVE_WEB_BUILD}</strong>
          </span>
          <button
            type="button"
            className="inline-flex min-h-10 items-center rounded-xl border border-border bg-canvas px-3.5 text-sm font-medium text-fg hover:bg-elevated"
            onClick={refreshActiveTab}
          >
            Refresh
          </button>
        </div>
      </header>

      <div className="admin-tabs-scroll">
        <div className="admin-tab-strip" role="group" aria-label="Admin sections">
          <button
            type="button"
            aria-pressed={tab === "overview"}
            className="admin-tab-btn"
            onClick={() => setTab("overview")}
          >
            <span>Overview</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "platforms"}
            className="admin-tab-btn"
            onClick={() => setTab("platforms")}
          >
            <span>Platforms</span>
            {behindCount > 0 ? (
              <span className="admin-badge is-behind">{behindCount} behind</span>
            ) : null}
          </button>
          <button
            type="button"
            aria-pressed={tab === "insights"}
            className="admin-tab-btn"
            onClick={() => setTab("insights")}
          >
            <span>Insights</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "people"}
            className="admin-tab-btn"
            onClick={() => setTab("people")}
          >
            <span>People</span>
            {realAccountsCount > 0 ? (
              <span className="admin-badge is-stone tabular-nums">{realAccountsCount}</span>
            ) : null}
          </button>
        </div>
      </div>

      {error ? (
        <div className="admin-alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {tab === "overview" && (
        <div className="space-y-5">
          <section
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
            data-testid="admin-health-strip"
          >
            <article className="admin-card">
              <p className="admin-kicker">Active today</p>
              <p className="admin-kpi-num">
                {loadingPulse
                  ? "..."
                  : pulse?.dau_today ?? pulse?.health?.unique_logins_today ?? 0}
              </p>
              <p className="mt-1 text-xs text-fg-secondary">
                WAU {pulse?.wau ?? 0} · Stickiness {pct(pulse?.stickiness_pct)}
              </p>
            </article>
            <article className="admin-card">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="admin-kicker">New signups</p>
                {(pulse?.signups_last_24h?.length ?? 0) > 0 ? (
                  <button
                    type="button"
                    aria-expanded={showSignups24h}
                    className="admin-badge is-sage cursor-pointer"
                    onClick={() => setShowSignups24h((v) => !v)}
                  >
                    Last 24h ({pulse?.signups_last_24h.length})
                  </button>
                ) : null}
              </div>
              <p className="admin-kpi-num">
                {loadingPulse ? "..." : `${pulse?.new_today_count ?? 0} today`}
              </p>
              <p className="mt-1 text-xs text-fg-secondary">
                {pulse?.new_this_week ?? 0} last 7d ·{" "}
                {pulse
                  ? `${pulse.week_spark_delta >= 0 ? "+" : ""}${pulse.week_spark_delta} vs prior 7d`
                  : "7d HKT window"}
              </p>
            </article>
            <article className="admin-card">
              <p className="admin-kicker">Daily Move</p>
              <p className="admin-kpi-num">
                {loadingPulse ? "..." : pulse?.today_moves_done ?? 0}
              </p>
              <p className="mt-1 text-xs text-fg-secondary">
                Completed today · {pct(pulse?.today_moves_landed_pct)} landed well
              </p>
            </article>
            <article className="admin-card">
              <p className="admin-kicker">Real accounts</p>
              <p className="admin-kpi-num">
                {loadingPulse ? "..." : pulse?.total_accounts ?? 0}
              </p>
              <p className="mt-1 text-xs text-fg-secondary">
                {pulse?.pro_count ?? 0} Pro · {pulse?.free_count ?? 0} Free
              </p>
            </article>
          </section>

          {showSignups24h && (pulse?.signups_last_24h?.length ?? 0) > 0 ? (
            <section className="admin-card space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="admin-kicker">Joined in last 24h (HKT)</p>
                <button
                  type="button"
                  className="text-xs font-semibold text-growth hover:underline"
                  onClick={() => setShowSignups24h(false)}
                >
                  Hide
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {pulse?.signups_last_24h.map((item, idx) => (
                  <div
                    key={`${item.user_id ?? item.email}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <strong className="block truncate text-fg">
                        {item.display_name || item.email}
                      </strong>
                      <span className="text-xs text-fg-secondary">{item.email}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AdminClientBadge
                        platform={item.platform}
                        appVersion={item.app_version}
                        webVersion={item.web_version}
                      />
                      <span className="text-xs tabular-nums text-fg-secondary">
                        {formatWhen(item.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="admin-card space-y-2.5">
            <p className="admin-kicker">Founder signals</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="admin-signal-chip is-amber"
                onClick={() => jumpToPeople({ segment: "outdated" })}
              >
                <span className="admin-dot is-amber" aria-hidden />
                <span>
                  {pulse?.signals?.outdated_builds ?? 0} on older or legacy builds
                </span>
              </button>
              <button
                type="button"
                className="admin-signal-chip"
                onClick={() => jumpToPeople({ segment: "no_chart" })}
              >
                <span className="admin-dot is-stone" aria-hidden />
                <span>
                  {pulse?.signals?.no_chart ?? 0} signed up, no Me chart yet
                </span>
              </button>
              <button
                type="button"
                className="admin-signal-chip"
                onClick={() => jumpToPeople({ segment: "quiet" })}
              >
                <span className="admin-dot is-rust" aria-hidden />
                <span>
                  {pulse?.signals?.quiet_over_7d ?? 0} previously active quiet &gt;7d
                </span>
              </button>
              {pulse?.mail_health &&
              (pulse.mail_health.status !== "ready" || pulse.mail_health.failed_7d > 0) ? (
                <a
                  href="#admin-mail-health"
                  className="admin-signal-chip is-amber"
                >
                  <span className="admin-dot is-rust" aria-hidden />
                  <span>
                    {pulse.mail_health.failed_7d > 0
                      ? `${pulse.mail_health.failed_7d} reset mail failure${pulse.mail_health.failed_7d === 1 ? "" : "s"} (7d)`
                      : "Reset mail needs attention"}
                  </span>
                </a>
              ) : null}
              {(pulse?.client_errors?.total_24h ?? 0) > 0 ? (
                <a
                  href="#admin-client-errors"
                  className="admin-signal-chip is-amber"
                >
                  <span className="admin-dot is-rust" aria-hidden />
                  <span>
                    {pulse?.client_errors?.total_24h} app error
                    {pulse?.client_errors?.total_24h === 1 ? "" : "s"} (24h)
                  </span>
                </a>
              ) : null}
            </div>
          </section>

          {pulse?.mail_health ? (() => {
            const mh = pulse.mail_health;
            const isHealthy = mh.status === "ready" && mh.failed_7d === 0;
            const isUnconfigured = mh.status === "unconfigured";
            const badgeClass = isHealthy
              ? "admin-badge is-sage"
              : isUnconfigured
                ? "admin-badge is-behind"
                : "admin-badge is-amber";
            const badgeLabel = isHealthy
              ? "Ready"
              : isUnconfigured
                ? "Not configured"
                : "Needs attention";
            return (
              <section
                id="admin-mail-health"
                className="admin-card space-y-2.5"
                data-testid="admin-mail-health"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="admin-kicker">Password reset mail</p>
                  <span className={badgeClass}>{badgeLabel}</span>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-fg-secondary">
                  <span>
                    Sender domain{" "}
                    <strong className="font-mono text-fg">
                      {mh.from_domain || "not set"}
                    </strong>
                  </span>
                  <span>
                    Reset link host{" "}
                    <strong className="font-mono text-fg">
                      {mh.frontend_base_url || "not set"}
                    </strong>
                  </span>
                  <span>
                    7d delivery{" "}
                    <strong className="text-fg tabular-nums">
                      {mh.sent_7d} sent · {mh.failed_7d} failed
                    </strong>
                  </span>
                </div>
                {mh.warnings.length > 0 ? (
                  <ul className="space-y-1 text-xs text-fg-secondary">
                    {mh.warnings.map((w) => (
                      <li key={w} className="flex items-start gap-2">
                        <span className="mt-1 admin-dot is-amber" aria-hidden />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {mh.last_failure_at ? (
                  <p className="admin-alert-danger text-xs">
                    Last failure: HTTP {mh.last_failure_status ?? 0} (
                    {mh.last_failure_reason || "error"}) · {formatWhen(mh.last_failure_at)}
                  </p>
                ) : null}
              </section>
            );
          })() : null}

          {pulse?.client_errors ? (() => {
            const ce = pulse.client_errors;
            const isClean = ce.total_7d === 0;
            const badgeClass = isClean ? "admin-badge is-sage" : "admin-badge is-amber";
            const badgeLabel = isClean ? "Clean" : "Watch";
            const platformLabel = (key: string) => {
              if (key === "android_app") return "Android";
              if (key === "ios_app") return "iOS";
              if (key === "web_mobile") return "Web mobile";
              if (key === "web_desktop") return "Web desktop";
              return key;
            };
            const platformEntries = Object.entries(ce.by_platform || {}).sort((a, b) => b[1] - a[1]);
            return (
              <section
                id="admin-client-errors"
                className="admin-card space-y-2.5"
                data-testid="admin-client-errors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="admin-kicker">App errors (7d)</p>
                  <span className={badgeClass}>{badgeLabel}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-fg-secondary">
                  <span>
                    24h{" "}
                    <strong className="text-fg tabular-nums">{ce.total_24h}</strong>
                  </span>
                  <span>
                    7d{" "}
                    <strong className="text-fg tabular-nums">{ce.total_7d}</strong>
                  </span>
                  {platformEntries.map(([plat, count]) => (
                    <span
                      key={plat}
                      className="rounded-full border border-border bg-canvas px-2 py-0.5 text-xs text-fg"
                    >
                      {platformLabel(plat)}: <strong className="tabular-nums">{count}</strong>
                    </span>
                  ))}
                </div>
                {ce.top_errors.length > 0 ? (
                  <ul className="space-y-1.5 text-xs">
                    {ce.top_errors.map((err) => (
                      <li
                        key={`${err.platform}|${err.route}|${err.message}`}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl border border-border bg-canvas px-3 py-2"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-fg tabular-nums">
                              {err.count}x
                            </span>
                            <span className="font-mono text-fg-secondary">{err.route}</span>
                            <span className="text-fg-muted">
                              {platformLabel(err.platform)}
                              {err.app_version ? ` · ${err.app_version}` : ""}
                            </span>
                          </div>
                          <p className="break-words text-fg-secondary">{err.message}</p>
                        </div>
                        {err.last_seen_at ? (
                          <span className="shrink-0 text-fg-muted">
                            {formatWhen(err.last_seen_at)}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-fg-muted">
                    No anonymous client errors recorded in the last 7 days.
                  </p>
                )}
              </section>
            );
          })() : null}

          <section className="admin-card space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="admin-section-title">Platform mix</h2>
                <p className="mt-1 text-sm text-fg-secondary">
                  Where real accounts last opened Baseline (seed/dev excluded).
                </p>
              </div>
              <button
                type="button"
                className="min-h-10 rounded-lg px-2 text-sm font-semibold text-growth hover:underline"
                onClick={() => setTab("platforms")}
              >
                Inspect versions
              </button>
            </div>
            <div className="admin-stacked-bar" aria-label="Platform share bar">
              <span className="admin-seg-ios" style={{ width: `${platformSummary.iosPct}%` }} />
              <span className="admin-seg-android" style={{ width: `${platformSummary.androidPct}%` }} />
              <span className="admin-seg-web" style={{ width: `${platformSummary.webPct}%` }} />
              <span className="admin-seg-none" style={{ width: `${platformSummary.nonePct}%` }} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-fg-secondary">
              <span>iPhone app <strong className="text-fg tabular-nums">{platformSummary.iosPct}%</strong> ({platformSummary.ios})</span>
              <span>Android app <strong className="text-fg tabular-nums">{platformSummary.androidPct}%</strong> ({platformSummary.android})</span>
              <span>Web <strong className="text-fg tabular-nums">{platformSummary.webPct}%</strong> ({platformSummary.web})</span>
              <span>Not seen <strong className="text-fg tabular-nums">{platformSummary.nonePct}%</strong> ({platformSummary.none})</span>
            </div>
          </section>

          <section
            className="admin-card space-y-3"
            data-testid="admin-funnel"
            aria-label="Activation funnel: Signed up, Me natal, Today view, Move done"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="admin-section-title">Activation funnel</h2>
                <p className="mt-1 text-sm text-fg-secondary">
                  New cohorts reaching each core step within the selected HKT window.
                </p>
              </div>
              <div className="admin-segmented" role="group" aria-label="Funnel window">
                <button
                  type="button"
                  aria-pressed={funnelPeriod === 7}
                  className="admin-seg-btn"
                  onClick={() => setFunnelPeriod(7)}
                >
                  7d
                </button>
                <button
                  type="button"
                  aria-pressed={funnelPeriod === 30}
                  className="admin-seg-btn"
                  onClick={() => setFunnelPeriod(30)}
                >
                  30d
                </button>
              </div>
            </div>
            <div className="space-y-2.5">
              {funnelSteps.map((step) => (
                <div
                  key={step.key}
                  className="grid grid-cols-1 gap-1.5 sm:grid-cols-[112px_minmax(0,1fr)_136px] sm:items-center sm:gap-3"
                >
                  <span className="text-sm font-semibold text-fg">{step.label}</span>
                  <div className="admin-bar-track h-3">
                    <div
                      className="admin-bar-fill"
                      style={{ width: `${Math.min(100, step.pct ?? 0)}%` }}
                    />
                  </div>
                  <span className="text-xs tabular-nums text-fg-secondary sm:text-right">
                    <strong className="text-fg">{step.count}</strong> · {pct(step.pct)}
                    {step.dropoff != null ? ` (-${step.dropoff})` : ""}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            className="admin-card flex flex-wrap items-center justify-between gap-3 py-3"
            data-testid="admin-plan-switch"
          >
            <div>
              <p className="text-sm font-semibold text-fg">{t("admin.planTitle")}</p>
              <p className="text-xs text-fg-secondary">
                {t("admin.planCurrent", {
                  tier: currentTier === "biohacker_pro" ? t("admin.planPro") : t("admin.planFree"),
                })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="admin-segmented" role="group" aria-label={t("admin.planTitle")}>
                {(
                  [
                    { id: "free" as const, label: t("admin.planFree") },
                    { id: "biohacker_pro" as const, label: t("admin.planPro") },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={planBusy}
                    aria-pressed={currentTier === opt.id}
                    className="admin-seg-btn disabled:opacity-60"
                    onClick={() => void setPlan(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {planBusy ? (
                <span className="text-xs text-fg-muted" role="status">{t("admin.planSaving")}</span>
              ) : null}
              {planFeedback && !planBusy ? (
                <span className="text-xs font-medium text-growth" role="status">{planFeedback}</span>
              ) : null}
              {planError ? (
                <span className="text-xs text-danger" role="alert">{planError}</span>
              ) : null}
            </div>
          </section>

          <section className="admin-card space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-fg">Usage</h2>
                <p className="mt-1 text-sm text-fg-secondary">
                  HKT days: logins, moves, charts, and tab views (seed/dev excluded).
                </p>
              </div>
              <div className="admin-segmented" role="group" aria-label="Trend grouping">
                {(["day", "week", "month"] as TrendMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={period === m}
                    className="admin-seg-btn capitalize"
                    onClick={() => setPeriod(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {loadingStats ? (
              <p className="py-4 text-sm text-fg-muted">Loading...</p>
            ) : (
              <AdminActivityChart
                mode={period}
                daily={daily}
                weekly={weekly}
                monthly={monthly}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <span className="text-xs text-fg-secondary">
                Current snapshot: {cards.label} · Today {cards.pageVisits.today.views} views · Soul {cards.pageVisits.soul.views} views
              </span>
              <button
                type="button"
                aria-expanded={showRawUsage}
                className="min-h-10 rounded-xl border border-border bg-canvas px-3 text-xs font-medium text-fg hover:bg-elevated"
                onClick={() => setShowRawUsage((v) => !v)}
              >
                {showRawUsage ? "Hide raw 14-day table" : "View raw 14-day table"}
              </button>
            </div>

            {showRawUsage ? (
              <div className="space-y-4">
                <div className="admin-table-shell">
                  <div className="border-b border-border bg-elevated px-3 py-2 text-xs font-semibold text-fg-secondary">
                    Last 14 days (HKT)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Day</th>
                          <th>Active</th>
                          <th>Moves</th>
                          <th>Logins</th>
                          <th>Charts</th>
                          <th>Protocols</th>
                        </tr>
                      </thead>
                      <tbody>
                        {daily.slice().reverse().map((row) => (
                          <tr key={row.day}>
                            <td className="tabular-nums font-medium text-fg">{row.day}</td>
                            <td className="tabular-nums">{row.active_users ?? row.unique_users_logged_in}</td>
                            <td className="tabular-nums">{row.moves_completed ?? 0}</td>
                            <td className="tabular-nums">{row.logins}</td>
                            <td className="tabular-nums">{row.charts_generated}</td>
                            <td className="tabular-nums">{row.protocols_generated}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="admin-table-shell">
                  <div className="border-b border-border bg-elevated px-3 py-2 text-xs font-semibold text-fg-secondary">
                    Page visits: last 14 days (HKT)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Day</th>
                          <th>Home</th>
                          <th>Protocols</th>
                          <th>Today</th>
                          <th>Chart</th>
                          <th>Soul</th>
                        </tr>
                      </thead>
                      <tbody>
                        {daily.slice().reverse().map((row) => {
                          const pv = row.page_visits ?? EMPTY_PAGE_VISITS;
                          return (
                            <tr key={`pv-${row.day}`}>
                              <td className="tabular-nums font-medium text-fg">{row.day}</td>
                              <td className="tabular-nums">{pv.home.views}</td>
                              <td className="tabular-nums">{pv.protocols.views}</td>
                              <td className="tabular-nums">{pv.today.views}</td>
                              <td className="tabular-nums">{pv.chart.views}</td>
                              <td className="tabular-nums">{pv.soul.views}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          <section className="admin-card space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-fg">Logbook</h2>
                <p className="mt-0.5 text-xs text-fg-secondary">
                  Recent activity stamped with client platform and version (HKT).
                </p>
              </div>
              <label className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-canvas px-3 text-xs text-fg-secondary">
                Day (HKT)
                <input
                  type="date"
                  className="bg-transparent text-sm text-fg outline-none"
                  value={dayFilter}
                  onChange={(e) => {
                    setOffset(0);
                    setDayFilter(e.target.value);
                  }}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Logbook event filter">
              {[
                { id: "", label: "All" },
                { id: "signup", label: "Signups" },
                { id: "login", label: "Login" },
                { id: "chart_generated", label: "Chart" },
                { id: "protocol_generated", label: "Protocol" },
                { id: "page_view", label: "Pages" },
                { id: "literacy_event", label: "How to read" },
                { id: "soul_link", label: "Soul links" },
              ].map((f) => (
                <button
                  key={f.id || "all"}
                  type="button"
                  aria-pressed={eventFilter === f.id}
                  className="admin-pill-btn"
                  onClick={() => {
                    setOffset(0);
                    setEventFilter(f.id);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="admin-table-shell">
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Time (HKT)</th>
                      <th>User</th>
                      <th>Event</th>
                      <th>Client</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingEvents ? (
                      <tr>
                        <td colSpan={5} className="text-fg-muted">Loading...</td>
                      </tr>
                    ) : events.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-fg-muted">
                          No events yet: signups, logins, charts, and protocols will appear here.
                        </td>
                      </tr>
                    ) : (
                      events.map((ev) => {
                        const m = ev.metadata || {};
                        return (
                          <tr key={ev.id}>
                            <td className="whitespace-nowrap tabular-nums text-fg-secondary">
                              {formatWhen(ev.created_at)}
                            </td>
                            <td>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <strong className="text-fg">
                                  {ev.display_name || ev.username || (ev.user_id == null && !ev.email ? "Guest" : "n/a")}
                                </strong>
                                {ev.is_seed_or_dev ? (
                                  <span className="admin-badge is-stone">Seed/dev</span>
                                ) : null}
                              </div>
                              <div className="text-xs text-fg-muted">{ev.email}</div>
                            </td>
                            <td>
                              <span className="admin-badge is-sage">
                                {EVENT_LABELS[ev.event_type] || ev.event_type}
                              </span>
                            </td>
                            <td>
                              <AdminClientBadge
                                platform={typeof m.platform === "string" ? m.platform : null}
                                appVersion={typeof m.app_version === "string" ? m.app_version : null}
                                webVersion={typeof m.web_version === "string" ? m.web_version : null}
                              />
                            </td>
                            <td className="text-fg-secondary">{notesFor(ev)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-border bg-elevated px-3 py-2 text-xs text-fg-secondary">
                <span>
                  {total === 0
                    ? "0 events"
                    : `${offset + 1}-${Math.min(offset + limit, total)} of ${total}`}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="min-h-9 rounded-lg border border-border bg-canvas px-3 disabled:opacity-40"
                    disabled={offset <= 0}
                    onClick={() => setOffset((o) => Math.max(0, o - limit))}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    className="min-h-9 rounded-lg border border-border bg-canvas px-3 disabled:opacity-40"
                    disabled={offset + limit >= total}
                    onClick={() => setOffset((o) => o + limit)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === "platforms" && (
        <AdminPlatformsTab
          data={platforms}
          loading={loadingPlatforms}
          liveWebBuild={LIVE_WEB_BUILD}
          onJumpToPeople={jumpToPeople}
        />
      )}

      {tab === "insights" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="admin-section-title">Product insights</h2>
              <p className="mt-1 text-sm text-fg-secondary">
                Averages over active users in the period. Windows are HKT calendar days, seed/dev excluded.
              </p>
            </div>
            <div className="admin-segmented" role="group" aria-label="Insights period">
              {([7, 30, 90] as InsightsPeriod[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={insightsPeriod === d}
                  className="admin-seg-btn"
                  onClick={() => setInsightsPeriod(d)}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <MetricCard
              label="Active users"
              value={insights?.active_users ?? 0}
              hint={`Last ${insightsPeriod}d (HKT)`}
              loading={loadingInsights}
            />
            <MetricCard
              label="DAU / WAU"
              value={pct(insights?.dau_wau_stickiness_pct)}
              hint="Stickiness ratio"
              loading={loadingInsights}
            />
            <MetricCard
              label="Activation"
              value={pct(insights?.activation_pct)}
              hint={
                insights
                  ? `Me natal <=7d (${insights.activation_count} of ${insights.new_users})`
                  : undefined
              }
              loading={loadingInsights}
            />
            <MetricCard
              label="Return D1 / D7"
              value={
                loadingInsights
                  ? "..."
                  : `${pct(insights?.return_d1_pct)} / ${pct(insights?.return_d7_pct)}`
              }
              hint={insightsPeriod === 7 ? "D1 eligible · D7 needs 30d+" : "Mature cohort retention"}
            />
            <MetricCard
              label="Median since seen"
              value={
                insights?.median_days_since_last_seen != null
                  ? `${insights.median_days_since_last_seen}d`
                  : insights?.median_days_since_last_login != null
                    ? `${insights.median_days_since_last_login}d`
                    : "n/a"
              }
              hint="All real accounts"
              loading={loadingInsights}
            />
          </div>

          <AdminInsightsExtras insights={insights} />

          <div className="admin-card space-y-3" data-testid="admin-literacy-insights">
            <div>
              <h3 className="admin-section-title">How to read</h3>
              <p className="mt-1 text-sm text-fg-secondary">
                New events only for the selected HKT window, seed/dev excluded.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard
                label="Opens"
                value={insights?.literacy?.opens ?? 0}
                hint={`Last ${insightsPeriod} days (HKT)`}
                loading={loadingInsights}
              />
              <MetricCard
                label="Got it rate"
                value={pct(insights?.literacy?.got_it_rate)}
                hint={
                  insights?.literacy
                    ? `${insights.literacy.got_it} Got it of ${insights.literacy.opens} opens`
                    : undefined
                }
                loading={loadingInsights}
              />
            </div>
            <h4 className="admin-kicker pt-1">Per-page split</h4>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {(["today", "chart", "soul", "protocols"] as const).map((key) => {
                const row = insights?.literacy?.by_variant?.[key];
                return (
                  <MetricCard
                    key={key}
                    label={LITERACY_VARIANT_LABELS[key]}
                    value={row?.opens ?? 0}
                    hint={
                      loadingInsights
                        ? undefined
                        : `Opens · Got it rate ${pct(row?.got_it_rate)}`
                    }
                    loading={loadingInsights}
                  />
                );
              })}
            </div>
          </div>
        </section>
      )}

      {tab === "people" && (
        <section className="space-y-4">
          <article className="admin-card admin-people-toolbar space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-h-11 min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-border bg-canvas px-3 text-sm">
                <span className="text-fg-muted">Search</span>
                <input
                  type="search"
                  className="min-h-10 w-full bg-transparent text-fg outline-none"
                  placeholder="Name, email, username"
                  value={peopleQ}
                  onChange={(e) => {
                    setPeopleOffset(0);
                    setPeopleQ(e.target.value);
                  }}
                />
              </label>
              <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-canvas px-3 text-xs text-fg-secondary">
                <span>Sort</span>
                <select
                  className="bg-transparent text-sm font-medium text-fg outline-none"
                  value={peopleSort}
                  onChange={(e) => {
                    setPeopleOffset(0);
                    setPeopleSort(e.target.value as PeopleSort);
                  }}
                >
                  <option value="last_active_desc">Last active</option>
                  <option value="joined_desc">Newest</option>
                  <option value="logins_desc">Most logins</option>
                </select>
              </label>
              <label
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-canvas px-3 text-sm text-fg-secondary"
                data-testid="people-include-seed"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-growth"
                  checked={includeSeed}
                  onChange={(e) => {
                    setPeopleOffset(0);
                    setIncludeSeed(e.target.checked);
                  }}
                />
                Include seed/dev
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by platform">
                <span className="admin-kicker mr-1">Platform</span>
                {[
                  { id: "all", label: "All" },
                  { id: "ios_app", label: "iPhone" },
                  { id: "android_app", label: "Android" },
                  { id: "web", label: "Web" },
                  { id: "none", label: "Not seen" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={peoplePlatform === opt.id}
                    className="admin-pill-btn"
                    onClick={() => {
                      setPeopleOffset(0);
                      setPeoplePlatform(opt.id);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by segment">
                <span className="admin-kicker mr-1">Segment</span>
                {[
                  { id: "all", label: "All" },
                  { id: "outdated", label: "Outdated" },
                  { id: "pro", label: "Pro" },
                  { id: "no_chart", label: "No chart" },
                  { id: "quiet", label: "Quiet >7d" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={peopleSegment === opt.id}
                    className="admin-pill-btn"
                    onClick={() => {
                      setPeopleOffset(0);
                      setPeopleSegment(opt.id);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </article>

          {hasPeopleFilter ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3.5 py-2 text-xs text-fg-secondary">
              <span>
                {peopleTotal} match{peopleTotal === 1 ? "" : "es"}
                {peoplePlatform !== "all" ? ` · Platform: ${peoplePlatform === "web" ? "Web" : platformMeta(peoplePlatform).long}` : ""}
                {peopleSegment !== "all" ? ` · Segment: ${peopleSegment.replace("_", " ")}` : ""}
                {peopleQDebounced ? ` · Query: ${peopleQDebounced}` : ""}
                {includeSeed ? " · Including seed/dev" : ""}
              </span>
              <button
                type="button"
                className="font-semibold text-growth hover:underline"
                onClick={() => {
                  setPeoplePlatform("all");
                  setPeopleSegment("all");
                  setPeopleQ("");
                  setIncludeSeed(false);
                  setPeopleOffset(0);
                }}
              >
                Clear filters
              </button>
            </div>
          ) : null}

          <div
            className={`admin-people-grid ${selectedId != null ? "admin-mobile-detail-open" : ""}`}
          >
            <div className="admin-people-list-col space-y-2.5">
              <div className="admin-desktop-only admin-table-shell">
                <div className="overflow-x-auto">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Platform</th>
                        <th>Version</th>
                        <th>Tier</th>
                        <th>Setup</th>
                        <th>Last active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingPeople ? (
                        <tr>
                          <td colSpan={6} className="text-fg-muted">Loading...</td>
                        </tr>
                      ) : people.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-fg-muted">No users match.</td>
                        </tr>
                      ) : (
                        people.map((row) => {
                          const selected = selectedId === row.id;
                          const pm = platformMeta(row.last_platform);
                          const st = versionStatusMeta(row.version_status);
                          return (
                            <tr
                              key={row.id}
                              className={`is-clickable ${selected ? "is-selected" : ""}`}
                              onClick={() => setSelectedId(row.id)}
                            >
                              <td>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <strong className="text-fg">
                                    {row.display_name || row.username || "n/a"}
                                  </strong>
                                  {row.is_seed_or_dev ? (
                                    <span
                                      data-testid="people-seed-badge"
                                      className="admin-badge is-stone"
                                    >
                                      Seed/dev
                                    </span>
                                  ) : null}
                                </div>
                                <div className="text-xs text-fg-muted">{row.email}</div>
                              </td>
                              <td>
                                <span className={`admin-badge ${pm.cls}`}>{pm.label}</span>
                              </td>
                              <td>
                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs tabular-nums text-fg-secondary">
                                  <span className={`admin-dot ${st.dot}`} aria-hidden />
                                  {formatShortVersion(
                                    row.last_platform,
                                    row.last_app_version,
                                    row.last_web_version,
                                  )}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`admin-badge ${
                                    row.subscription_tier === "biohacker_pro" ? "is-pro" : "is-free"
                                  }`}
                                >
                                  {row.subscription_tier === "biohacker_pro" ? "Pro" : "Free"}
                                </span>
                              </td>
                              <td className="whitespace-nowrap text-xs text-fg-secondary">
                                {row.has_me_natal
                                  ? `Me${row.saved_people_count ? ` + ${row.saved_people_count}` : ""}`
                                  : "No chart"}
                              </td>
                              <td className="whitespace-nowrap tabular-nums text-xs text-fg-secondary">
                                {formatRelative(row.last_active_at)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between border-t border-border bg-elevated px-3 py-2 text-xs text-fg-secondary">
                  <span>
                    {peopleTotal === 0
                      ? "0 users"
                      : `${peopleOffset + 1}-${Math.min(peopleOffset + peopleLimit, peopleTotal)} of ${peopleTotal}`}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="min-h-9 rounded-lg border border-border bg-canvas px-3 disabled:opacity-40"
                      disabled={peopleOffset <= 0}
                      onClick={() => setPeopleOffset((o) => Math.max(0, o - peopleLimit))}
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      className="min-h-9 rounded-lg border border-border bg-canvas px-3 disabled:opacity-40"
                      disabled={peopleOffset + peopleLimit >= peopleTotal}
                      onClick={() => setPeopleOffset((o) => o + peopleLimit)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>

              <div className="admin-mobile-only space-y-2">
                {loadingPeople ? (
                  <p className="py-4 text-sm text-fg-muted">Loading...</p>
                ) : people.length === 0 ? (
                  <p className="py-4 text-sm text-fg-muted">No users match.</p>
                ) : (
                  people.map((row) => {
                    const pm = platformMeta(row.last_platform);
                    const st = versionStatusMeta(row.version_status);
                    return (
                      <button
                        key={`mob-${row.id}`}
                        type="button"
                        className="w-full space-y-2 rounded-2xl border border-border bg-elevated p-3 text-left"
                        onClick={() => setSelectedId(row.id)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <strong className="text-fg">
                              {row.display_name || row.username || "n/a"}
                            </strong>
                            {row.is_seed_or_dev ? (
                              <span className="admin-badge is-stone ml-1.5">Seed</span>
                            ) : null}
                            <p className="truncate text-xs text-fg-muted">{row.email}</p>
                          </div>
                          <span
                            className={`admin-badge ${
                              row.subscription_tier === "biohacker_pro" ? "is-pro" : "is-free"
                            }`}
                          >
                            {row.subscription_tier === "biohacker_pro" ? "Pro" : "Free"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-fg-secondary">
                          <span className={`admin-badge ${pm.cls}`}>{pm.label}</span>
                          <span className="admin-badge is-stone">
                            <span className={`admin-dot ${st.dot}`} aria-hidden />
                            {formatShortVersion(
                              row.last_platform,
                              row.last_app_version,
                              row.last_web_version,
                            )}
                          </span>
                          <span className="tabular-nums">
                            {formatRelative(row.last_active_at)}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="admin-inspector-col space-y-3">
              {selectedId != null ? (
                <button
                  type="button"
                  className="admin-mobile-only inline-flex min-h-10 items-center rounded-xl border border-border bg-elevated px-3 text-sm font-medium text-fg"
                  onClick={() => setSelectedId(null)}
                >
                  Back to People
                </button>
              ) : null}

              <aside className="admin-card admin-inspector-sticky">
                {!selectedId ? (
                  <p className="text-sm text-fg-muted">
                    Select a person to inspect client version, setup, and recent activity.
                  </p>
                ) : loadingDetail || !detail ? (
                  <p className="text-sm text-fg-muted">Loading...</p>
                ) : (
                  <div className="space-y-4 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="admin-section-title">
                            {detail.display_name || detail.username || detail.email}
                          </h3>
                          {detail.is_seed_or_dev ? (
                            <span className="admin-badge is-stone">Seed/dev</span>
                          ) : null}
                        </div>
                        <p className="break-all text-xs text-fg-muted">{detail.email}</p>
                        {detail.username ? (
                          <p className="text-xs text-fg-secondary">@{detail.username}</p>
                        ) : null}
                        <p className="mt-0.5 text-xs text-fg-muted">id {detail.id}</p>
                      </div>
                      <button
                        type="button"
                        className="admin-desktop-only min-h-9 rounded-lg border border-border px-2.5 text-xs text-fg-muted hover:text-fg"
                        onClick={() => setSelectedId(null)}
                      >
                        Close
                      </button>
                    </div>

                    <div className="border-t border-border pt-3">
                      <p className="admin-kicker">Client and version</p>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-border bg-elevated px-2.5 py-2">
                          <p className="text-xs text-fg-muted">Platform</p>
                          <p className="font-semibold text-fg">
                            {platformMeta(detail.last_platform).long}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-elevated px-2.5 py-2">
                          <p className="text-xs text-fg-muted">Status</p>
                          <p className="mt-0.5">
                            <span className={`admin-badge ${versionStatusMeta(detail.version_status).cls}`}>
                              {versionStatusMeta(detail.version_status).label}
                            </span>
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-elevated px-2.5 py-2">
                          <p className="text-xs text-fg-muted">Native version</p>
                          <p className="font-semibold tabular-nums text-fg">
                            {detail.last_app_version || "Unknown"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-elevated px-2.5 py-2">
                          <p className="text-xs text-fg-muted">UI build</p>
                          <p className="font-mono text-xs font-semibold text-fg">
                            {detail.last_web_version || "n/a"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-elevated px-2.5 py-2">
                          <p className="text-xs text-fg-muted">Locale / TZ</p>
                          <p className="truncate font-semibold text-fg">
                            {(detail.preferred_locale || "en").toUpperCase()} ·{" "}
                            {(detail.preferred_timezone || "Asia/Hong_Kong").split("/").pop()?.replace(/_/g, " ")}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-elevated px-2.5 py-2">
                          <p className="text-xs text-fg-muted">Last seen</p>
                          <p className="font-semibold tabular-nums text-fg">
                            {formatWhen(detail.last_seen_at || detail.last_login_at)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border pt-3" data-testid="people-plan-switch">
                      <p className="admin-kicker">Access</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-fg-secondary">
                          {t("admin.planCurrent", {
                            tier: personTier === "biohacker_pro" ? t("admin.planPro") : t("admin.planFree"),
                          })}
                        </p>
                        <div className="admin-segmented" role="group" aria-label={t("admin.planTitle")}>
                          {(
                            [
                              { id: "free" as const, label: t("admin.planFree") },
                              { id: "biohacker_pro" as const, label: t("admin.planPro") },
                            ]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={peoplePlanBusy}
                              aria-pressed={personTier === opt.id}
                              className="admin-seg-btn disabled:opacity-60"
                              onClick={() => void setPersonPlan(opt.id)}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {peoplePlanBusy ? (
                        <p className="mt-1.5 text-xs text-fg-muted" role="status">{t("admin.planSaving")}</p>
                      ) : null}
                      {peoplePlanFeedback && !peoplePlanBusy ? (
                        <p className="mt-1.5 text-xs font-medium text-growth" role="status">{peoplePlanFeedback}</p>
                      ) : null}
                      {peoplePlanError ? (
                        <p className="mt-1.5 text-xs text-danger" role="alert">{peoplePlanError}</p>
                      ) : null}
                    </div>

                    <div className="border-t border-border pt-3" data-testid="person-account-meta">
                      <p className="admin-kicker">Account and habits</p>
                      <ul className="mt-2 grid grid-cols-2 gap-1.5 text-xs text-fg-secondary">
                        <li data-testid="person-joined-date">Joined: {formatDay(detail.created_at)}</li>
                        <li data-testid="person-auth-provider">Auth: {detail.auth_provider || "n/a"}</li>
                        <li data-testid="person-seed-or-dev">Seed/dev: {detail.is_seed_or_dev ? "Yes" : "No"}</li>
                        <li>Logins: {detail.login_count}</li>
                        <li>Me natal: {detail.has_me_natal ? "Yes" : "No"}</li>
                        <li>People charts: {detail.people_count}</li>
                        <li>Partner tagged: {detail.partner_tagged ? "Yes" : "No"}</li>
                        <li data-testid="person-soul-link-status">
                          Soul link:{" "}
                          {detail.soul_invite_status === "active"
                            ? "Active"
                            : detail.soul_invite_status === "paused"
                              ? "Paused"
                              : "None"}
                        </li>
                        <li data-testid="person-linked-soul-count">
                          Linked Soul: {detail.linked_soul_count ?? 0}
                          {(detail.pending_soul_requests ?? 0) > 0
                            ? ` (${detail.pending_soul_requests} pending)`
                            : ""}
                        </li>
                        <li>Kit items: {detail.kit_items_active}</li>
                        <li className="col-span-2">
                          Moves done: {detail.move_completions}
                          {(detail.move_landed_count ?? 0) + (detail.move_missed_count ?? 0) > 0
                            ? ` (${detail.move_landed_count ?? 0} landed, ${detail.move_missed_count ?? 0} missed)`
                            : ""}
                        </li>
                      </ul>
                    </div>

                    <div className="border-t border-border pt-3">
                      <p className="admin-kicker mb-2">Tab views</p>
                      <div className="space-y-1.5">
                        {(() => {
                          const maxV = Math.max(
                            1,
                            ...PAGE_CARD_ORDER.map((p) => detail.page_views?.[p.key] ?? 0),
                          );
                          return PAGE_CARD_ORDER.map((p) => {
                            const val = detail.page_views?.[p.key] ?? 0;
                            return (
                              <div key={p.key}>
                                <div className="mb-0.5 flex justify-between text-xs">
                                  <span className="text-fg-secondary">{p.label}</span>
                                  <strong className="tabular-nums text-fg">{val}</strong>
                                </div>
                                <div className="admin-bar-track h-1.5">
                                  <div
                                    className="admin-bar-fill"
                                    style={{ width: `${Math.round((val / maxV) * 100)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    <div className="border-t border-border pt-3">
                      <p className="admin-kicker">Recent activity</p>
                      <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto">
                        {detail.recent_events.length === 0 ? (
                          <li className="text-xs text-fg-muted">No events yet.</li>
                        ) : (
                          detail.recent_events.map((ev) => {
                            const m = ev.metadata || {};
                            return (
                              <li key={ev.id} className="border-t border-border pt-2 first:border-0 first:pt-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="admin-badge is-sage">
                                    {EVENT_LABELS[ev.event_type] || ev.event_type}
                                  </span>
                                  <AdminClientBadge
                                    platform={typeof m.platform === "string" ? m.platform : null}
                                    appVersion={typeof m.app_version === "string" ? m.app_version : null}
                                    webVersion={typeof m.web_version === "string" ? m.web_version : null}
                                  />
                                  <span className="text-xs tabular-nums text-fg-muted">
                                    {formatWhen(ev.created_at)}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-fg-secondary">{notesFor(ev)}</p>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
