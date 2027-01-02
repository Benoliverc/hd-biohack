import { getClientHeaders } from "./clientInfo";
import { clearProtocolStackCaches } from "./protocolStackCache";

// Relative proxy via Next.js rewrite → FastAPI on :8000 (browser never hits :8000)
// Mobile / Capacitor builds must set NEXT_PUBLIC_API_URL to an absolute HTTPS FastAPI origin.
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "/api/backend").replace(/\/+$/, "");

function authHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const token = localStorage.getItem("hd-biohack:session-token");
    if (token) return { Authorization: `Bearer ${token}` };
  } catch {
    /* ignore */
  }
  return {};
}

function readActiveCacheUserScope(): string {
  if (typeof window === "undefined") return "anon";
  try {
    return window.localStorage.getItem("hd-biohack:session-user-id") || "anon";
  } catch {
    return "anon";
  }
}


function isNetworkFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    err.name === "TypeError" ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("fetch failed")
  );
}

function localeHint(): "en" | "nl" | "es" {
  if (typeof window === "undefined") return "en";
  try {
    const saved = (window.localStorage.getItem("hd-biohack:preferred-locale") || "").trim().toLowerCase();
    const lang = (document.documentElement.lang || "").trim().toLowerCase();
    const active = saved || lang;
    if (active.startsWith("es")) return "es";
    if (active.startsWith("nl")) return "nl";
    return "en";
  } catch {
    return "en";
  }
}

function networkHint(): string {
  const loc = localeHint();
  if (loc === "es") {
    return "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  }
  return loc === "nl"
    ? "We konden de server niet bereiken. Controleer je verbinding en probeer het opnieuw."
    : "We could not reach the server. Check your connection and try again.";
}

function timeoutHint(): string {
  const loc = localeHint();
  if (loc === "es") {
    return "La solicitud tardó demasiado. Revisa tu conexión e inténtalo de nuevo.";
  }
  return loc === "nl"
    ? "De aanvraag duurde te lang. Controleer je verbinding en probeer het opnieuw."
    : "Request timed out. Check your connection and try again.";
}

/** HTTP failure from req(); status is preserved so callers can tell 401 from network blips. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError || (err instanceof Error && err.name === "ApiError" && typeof (err as ApiError).status === "number");
}

const DEFAULT_TIMEOUT_MS = 15_000;

function formatApiDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((item) =>
        item && typeof item === "object" && "msg" in item
          ? String((item as { msg?: unknown }).msg || "").trim()
          : String(item || "").trim()
      )
      .filter(Boolean);
    if (msgs.length) return msgs.join("; ");
  }
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

async function req<T>(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: callerSignal, ...restInit } = init || {};
  const controller = new AbortController();
  let timedOut = false;
  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener("abort", onCallerAbort, { once: true });
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...restInit,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...getClientHeaders(),
        ...authHeaders(),
        ...(restInit.headers || {}),
      },
      cache: "no-store",
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiError(timeoutHint(), 408);
    }
    if (isNetworkFailure(err)) throw new Error(networkHint());
    throw err instanceof Error ? err : new Error(String(err));
  } finally {
    if (timer) clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener("abort", onCallerAbort);
  }
  if (!res.ok) {
    const text = await res.text();
    let msg = text || res.statusText;
    try {
      const j = JSON.parse(text);
      if (j?.detail) msg = formatApiDetail(j.detail);
    } catch {
      /* keep raw */
    }
    throw new ApiError(msg, res.status);
  }
  return res.json();
}

/**
 * One in-memory /charts list per user. The store bind and the Today /
 * Protocols follow-up share this so the second call is not another
 * network round-trip. Mutations drop the entry before they resolve.
 */
const chartsCache = new Map<number, SavedChartRow[]>();
const chartsInflight = new Map<number, Promise<SavedChartRow[]>>();
const chartsEpoch = new Map<number, number>();
let chartsGeneration = 0;

/**
 * Lightweight in-memory TTL cache + in-flight request deduplication.
 * Mutations invalidate affected prefixes before returning so subsequent reads stay fresh.
 */
const apiCache = new Map<string, { value: unknown; expiresAt: number }>();
const apiInflight = new Map<string, Promise<unknown>>();
const apiPrefixEpoch = new Map<string, number>();
let apiCacheGeneration = 0;

function prefixEpochForKey(key: string): number {
  let max = 0;
  apiPrefixEpoch.forEach((epoch, prefix) => {
    if (key.startsWith(prefix) && epoch > max) max = epoch;
  });
  return max;
}

function cachedGet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = apiCache.get(key);
  if (hit && hit.expiresAt > now) {
    return Promise.resolve(hit.value as T);
  }
  const pending = apiInflight.get(key);
  if (pending) return pending as Promise<T>;
  const gen = apiCacheGeneration;
  const epoch = prefixEpochForKey(key);
  const request = loader()
    .then((value) => {
      if (gen === apiCacheGeneration && prefixEpochForKey(key) === epoch) {
        apiCache.set(key, { value, expiresAt: Date.now() + ttlMs });
      }
      return value;
    })
    .finally(() => {
      if (apiInflight.get(key) === request) apiInflight.delete(key);
    });
  apiInflight.set(key, request);
  return request;
}

export function invalidateCachePrefix(...prefixes: string[]) {
  if (prefixes.length === 0) return;
  for (const p of prefixes) {
    apiPrefixEpoch.set(p, (apiPrefixEpoch.get(p) ?? 0) + 1);
  }
  for (const key of Array.from(apiCache.keys())) {
    if (prefixes.some((p) => key.startsWith(p))) apiCache.delete(key);
  }
  for (const key of Array.from(apiInflight.keys())) {
    if (prefixes.some((p) => key.startsWith(p))) apiInflight.delete(key);
  }
}

export function clearAllApiCaches() {
  apiCacheGeneration += 1;
  apiCache.clear();
  apiInflight.clear();
  clearChartsCache();
}

export function invalidateDayRolloverCaches() {
  invalidateCachePrefix(
    "transitsToday:",
    "transitsUpcoming:",
    "protocol:",
    "completions:",
    "patterns:",
  );
}

export function clearChartsCache(userId?: number) {
  if (userId == null) {
    chartsGeneration += 1;
    chartsCache.clear();
    chartsInflight.clear();
    return;
  }
  chartsCache.delete(userId);
  chartsInflight.delete(userId);
  chartsEpoch.set(userId, (chartsEpoch.get(userId) ?? 0) + 1);
}

function loadCharts(userId: number): Promise<SavedChartRow[]> {
  const cached = chartsCache.get(userId);
  if (cached) return Promise.resolve(cached.slice());
  const pending = chartsInflight.get(userId);
  if (pending) return pending;
  const generation = chartsGeneration;
  const epoch = chartsEpoch.get(userId) ?? 0;
  const request = req<SavedChartRow[]>(`/charts/${userId}`)
    .then((rows) => {
      if (generation === chartsGeneration && (chartsEpoch.get(userId) ?? 0) === epoch) {
        chartsCache.set(userId, rows);
      }
      return rows.slice();
    })
    .finally(() => {
      if (chartsInflight.get(userId) === request) chartsInflight.delete(userId);
    });
  chartsInflight.set(userId, request);
  return request;
}

export type User = {
  id: number;
  email: string;
  username?: string | null;
  display_name: string;
  auth_provider: string;
  subscription_tier: "free" | "biohacker_pro" | string;
  stripe_customer_id: string | null;
  biohacking_enabled: boolean;
  preferred_timezone?: string | null;
  preferred_locale?: string | null;
  first_name?: string | null;
  is_admin?: boolean;
  /** Account created time as unambiguous UTC (Z or +00:00). Optional for older cached sessions. */
  created_at?: string | null;
  /** Effective Pro access from API. */
  biohacking_unlocked?: boolean;
};

export type AuthSession = {
  access_token: string;
  token_type: string;
  user: User;
};


export type MoveReflection = "aligned" | "stretched";

export type ProtocolCompletionRow = {
  chart_id: number;
  day: string;
  item_id: string;
  kind: string;
  label: string;
  done: boolean;
  note?: string | null;
  reflection?: MoveReflection | null;
  context_json?: Record<string, unknown> | null;
  updated_at?: string | null;
};

export type ExperimentPatternKind =
  | "moment_stretched"
  | "moment_aligned"
  | "center_stretched"
  | "center_aligned";

export type ExperimentPattern = {
  kind: ExperimentPatternKind;
  moment?: string | null;
  center?: string | null;
};

export type ExperimentPatternNote = {
  day: string;
  note: string;
  moment?: string | null;
  centers?: string[];
};

export type ExperimentPatterns = {
  as_of: string;
  patterns: ExperimentPattern[];
  notes: ExperimentPatternNote[];
};

export type GeoPlace = {
  display_name: string;
  lat: number;
  lon: number;
  cached: boolean;
  source?: string | null;
  timezone?: string | null;
};

export type SavedChartRow = {
  id: number;
  label?: string;
  slot_kind?: "self" | "friend" | string;
  /** People charts: person | partner. Me: self. */
  role?: "self" | "person" | "partner" | string;
  /** manual for owned NatalChart rows; linked for live SoulConnection rows. */
  source?: "manual" | "linked";
  connection_id?: number;
  birth_date?: string;
  birth_time?: string;
  /** True when the natal was saved with an unknown birth time (noon default). */
  time_unknown?: boolean;
  birth_city: string;
  lat?: number;
  lon?: number;
  timezone?: string | null;
  type: string;
  profile: string;
  authority?: string;
  strategy?: string;
  chart: Record<string, unknown>;
};


export type PreferredSpace = "people" | "alone" | "nature" | "focus" | "out";

export type DailySignalSource =
  | "moon_gate"
  | "moon_line"
  | "sun_line"
  | "sun_gate"
  | "hanging_pressure"
  | "conditioning"
  | "continuity";

export type CopyPart = {
  key: string;
  params?: Record<string, string | number>;
};

export type DailySignal = {
  key: string;
  headline: string;
  body: string;
  source: DailySignalSource;
  gate?: number | null;
  line?: number | null;
  planet?: string | null;
  continuity_day?: number | null;
  phase?: "on" | "clear" | null;
  cue_gate?: number | null;
  body_part?: CopyPart | null;
};

export type VsYesterdayDelta = {
  field:
    | "moon"
    | "sun"
    | "earth"
    | "hanging_pressure"
    | "bridge"
    | "newly_defined"
    | "energy"
    | "space";
  from: string;
  to: string;
};

export type TomorrowTeaseKind =
  | "moon_leaves"
  | "moon_holds"
  | "sun_theme_leaves"
  | "sun_theme_holds";

export type TomorrowTease = {
  kind: TomorrowTeaseKind;
  text: string;
  moon_gate_today?: number | null;
  moon_gate_tomorrow?: number | null;
  sun_gate_today?: number | null;
  sun_gate_tomorrow?: number | null;
};

export type SkyStory = {
  lines: string[];
  line_parts?: CopyPart[];
  tomorrow?: TomorrowTease | null;
  continuity_day?: number;
  bridge_day?: number;
};

export type UpcomingChangeKind =
  | "sun_theme_turns"
  | "bridge_on"
  | "bridge_clears"
  | "moon_leaves";

export type UpcomingBridge = {
  name?: string;
  gates?: number[];
};

export type UpcomingChange = {
  kind: UpcomingChangeKind;
  text?: string;
  sun_gate?: number | null;
  sun_line?: number | null;
  from_sun_gate?: number | null;
  from_sun_line?: number | null;
  moon_gate?: number | null;
  moon_line?: number | null;
  from_moon_gate?: number | null;
  from_moon_line?: number | null;
  channel?: string | null;
  gates?: number[];
};

export type UpcomingDay = {
  day: string;
  sun_gate?: number | null;
  sun_line?: number | null;
  moon_gate?: number | null;
  moon_line?: number | null;
  bridges?: UpcomingBridge[];
  changes?: UpcomingChange[];
};

export type UpcomingSkyPayload = {
  today: string;
  horizon_days?: number;
  days: UpcomingDay[];
};

export type BridgedChannelKind = "hanging" | "transit_transit";
export type BridgedChannelPace = "daily" | "season";

export type TransitPlanet = {
  name: string;
  gate: number;
  line: number;
};

export type BridgedChannel = {
  gates: number[];
  name: string;
  centers: string[];
  natal_gates?: number[];
  transit_gates?: number[];
  transit_planets?: TransitPlanet[];
  kind?: BridgedChannelKind;
  pace?: BridgedChannelPace;
  window_start?: string | null;
  window_end?: string | null;
};

export type TransitOverlay = {
  bridged_channels?: BridgedChannel[];
  newly_defined_centers?: string[];
  daily_newly_defined_centers?: string[];
  composite_defined_centers?: string[];
  weekly_macro_theme?: Record<string, unknown>;
  transit_gates?: number[];
  /** ISO calendar date of the account's 04:00 unified Baseline day bucket (Today). */
  novelty_day?: string;
};

export type TodayKitItem = {
  name: string;
  dose?: string;
  kit_supplement_id?: string;
  item_id: string;
  why?: string;
  when?: "morning" | "midday" | "evening" | null;
};

export type UsualWhenSlot = "morning" | "midday" | "evening";
export type UsualDayToken = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type UsualDelta = {
  kind: "ease" | "time_shift";
  name: string;
  text?: string;
  from_when?: UsualWhenSlot;
  to_when?: UsualWhenSlot;
};

export type InventoryItem = {
  id: number;
  name: string;
  notes: string;
  is_usual?: boolean;
  usual_when?: UsualWhenSlot | null;
  /** Null or empty means every day. */
  usual_days?: UsualDayToken[] | null;
};

export type TodayMomentNoun = "calm" | "focus" | "recovery";
export type TodayWhenSlot = "morning" | "midday" | "evening";

export type MoveReflectionRecallState =
  | "note_recall"
  | "spell_drift"
  | "contrast_friction"
  | "center_pattern"
  | "contrast_sweet_spot"
  | "early_echo";

export type MoveReflectionRecall = {
  total_reflections: number;
  state?: MoveReflectionRecallState | null;
  direction?: MoveReflection | null;
  match_moment?: string | null;
  match_center?: string | null;
  last_day?: string | null;
  last_note?: string | null;
  flip_if_aligned?: boolean;
  nudge_note_if_stretched?: boolean;
};

export type TodayIndicationPayload = {
  energy_level: number;
  energy_label: string;
  preferred_space: PreferredSpace;
  preferred_space_label: string;
  energy_space_slot?: "highlight" | "quiet";
  /** False only on the first derived day for this chart. Missing means later/quiet. */
  has_previous_indication?: boolean;
  main_action_text: string;
  main_action_why: string;
  main_action_micro: string;
  main_action_key?: string | null;
  main_action_params?: Record<string, string | number>;
  main_action_why_parts?: CopyPart[];
  main_action_micro_key?: string | null;
  drivers?: string[];
  driver_parts?: CopyPart[];
  has_natal: boolean;
  save_chart_cta: boolean;
  disclaimer: string;
  disclaimer_part?: CopyPart | null;
  daily_signal?: DailySignal | null;
  vs_yesterday?: VsYesterdayDelta[];
  conditioning_caption?: string;
  sky_story?: SkyStory | null;
  /** PR1 transit → moment → Move + kit */
  moment?: string | null;
  moment_noun?: TodayMomentNoun | null;
  when_slot?: TodayWhenSlot | null;
  move_item_id?: string | null;
  kit_placeholder?: boolean;
  kit_item?: TodayKitItem | null;
  /** Server-picked fact key (`today.fact.*` or `today.skyFact.*`). */
  hd_fact_key?: string | null;
  /** True when a usual list exists and no ad-hoc kit pick matched. */
  kit_usual_applies?: boolean;
  usual_delta?: UsualDelta | null;
  reflection_recall?: MoveReflectionRecall | null;
};

export type TransitResponse = {
  transit: Record<string, unknown>;
  overlay: TransitOverlay | null;
  indication: TodayIndicationPayload | null;
};


export type UsageEventType =
  | "login"
  | "signup"
  | "chart_generated"
  | "protocol_generated"
  | "page_view"
  | "literacy_event"
  | "soul_invite_created"
  | "soul_invite_previewed"
  | "soul_invite_accepted"
  | "soul_connection_approved";

export type PageVisitStat = {
  views: number;
  unique_users: number;
};

export type PageVisitsStats = {
  home: PageVisitStat;
  today: PageVisitStat;
  chart: PageVisitStat;
  protocols: PageVisitStat;
  soul: PageVisitStat;
};

export type UsageEvent = {
  id: number;
  user_id: number | null;
  email: string;
  display_name: string;
  username?: string | null;
  event_type: UsageEventType | string;
  created_at: string;
  metadata: Record<string, unknown>;
  is_seed_or_dev?: boolean;
};

export type UsageEventsPage = {
  total: number;
  items: UsageEvent[];
};

export type UsageStatsBucket = {
  logins: number;
  unique_users_logged_in: number;
  active_users?: number;
  charts_generated: number;
  protocols_generated: number;
  moves_completed?: number;
  page_visits?: PageVisitsStats;
};

export type UsageStatsDay = UsageStatsBucket & { day: string };
export type UsageStatsWeek = UsageStatsBucket & { week: string; week_start: string };
export type UsageStatsMonth = UsageStatsBucket & { month: string };

export type AdminNewUserBrief = {
  id: number;
  display_name: string;
  username?: string | null;
  email: string;
  created_at: string;
};

export type AdminSignupBannerItem = {
  user_id: number | null;
  display_name: string;
  email: string;
  created_at: string;
  source: string;
  platform?: string | null;
  app_version?: string | null;
  web_version?: string | null;
};

export type AdminFunnelStep = {
  key: string;
  label: string;
  count: number;
  dropoff: number | null;
  pct: number | null;
};

export type AdminFunnel = {
  period_days: number;
  steps: AdminFunnelStep[];
};

export type AdminOverviewHealth = {
  unique_logins_today: number;
  new_today: number;
  today_active_users: number;
  today_page_view_users: number;
  today_engagement_pct: number | null;
};

export type AdminLiteracyVariant = {
  opens: number;
  got_it: number;
  got_it_rate: number | null;
  jumps: number;
};

export type AdminLiteracyStats = {
  opens: number;
  got_it: number;
  jumps: number;
  got_it_rate: number | null;
  by_variant: Record<string, AdminLiteracyVariant>;
};

export type AdminFounderSignals = {
  outdated_builds: number;
  no_chart: number;
  quiet_over_7d: number;
};

export type AdminPlatformSplit = {
  key: string;
  label: string;
  count: number;
  pct: number;
  active_7d: number;
  behind_count: number;
};

export type AdminVersionRow = {
  platform: string;
  app_version: string | null;
  web_version: string | null;
  status: string;
  users: number;
  last_seen_at: string | null;
};

export type AdminBreakdownItem = {
  key: string;
  label: string;
  count: number;
  pct: number;
};

export type AdminPlatforms = {
  total_accounts: number;
  behind_total: number;
  not_seen_count: number;
  benchmarks: {
    web_build?: string | null;
    ios_version?: string | null;
    android_version?: string | null;
  };
  splits: AdminPlatformSplit[];
  versions: AdminVersionRow[];
  languages: AdminBreakdownItem[];
  auth_providers: AdminBreakdownItem[];
  timezones: AdminBreakdownItem[];
};

export type AdminMoveQuality = {
  completion_rate_pct: number | null;
  completed_users: number;
  repeat_movers: number;
  landed_count: number;
  missed_count: number;
  landed_pct: number | null;
  missed_pct: number | null;
};

export type AdminTabAdoption = {
  key: string;
  label: string;
  active_users: number;
  pct_of_active: number;
  avg_visits: number;
};

export type AdminHdTypeMix = {
  items: { name: string; count: number; pct: number }[];
  total_natal_charts: number;
  unknown_birth_time_count: number;
  unknown_birth_time_pct: number | null;
};

export type AdminFeatureAdoption = {
  activated_users: number;
  saved_people_pct: number | null;
  avg_saved_people: number;
  partner_tagged_pct: number | null;
  partner_tagged_count: number;
  active_kit_pct: number | null;
  avg_kit_items: number;
};

export type AdminMailHealth = {
  status: "ready" | "warning" | "unconfigured";
  configured: boolean;
  from_domain: string;
  frontend_base_url: string;
  warnings: string[];
  sent_7d: number;
  failed_7d: number;
  last_failure_at?: string | null;
  last_failure_status?: number | null;
  last_failure_reason?: string | null;
};

export type AdminClientErrorGroup = {
  route: string;
  message: string;
  source: string;
  platform: string;
  app_version?: string | null;
  count: number;
  last_seen_at?: string | null;
};

export type AdminClientErrorHealth = {
  total_7d: number;
  total_24h: number;
  by_platform: Record<string, number>;
  last_error_at?: string | null;
  top_errors: AdminClientErrorGroup[];
};

export type AdminOverviewPulse = {
  new_today_count: number;
  new_today: AdminNewUserBrief[];
  new_this_week: number;
  new_last_week: number;
  week_spark_delta: number;
  total_accounts: number;
  total_accounts_including_seed: number;
  signups_last_24h: AdminSignupBannerItem[];
  health?: AdminOverviewHealth;
  funnel_7?: AdminFunnel | null;
  funnel_30?: AdminFunnel | null;
  pro_count?: number;
  free_count?: number;
  dau_today?: number;
  wau?: number;
  stickiness_pct?: number | null;
  today_moves_done?: number;
  today_moves_landed_pct?: number | null;
  signals?: AdminFounderSignals;
  platform_mix?: AdminPlatformSplit[];
  mail_health?: AdminMailHealth | null;
  client_errors?: AdminClientErrorHealth | null;
};

export type AdminSoulLinkStats = {
  invites_created: number;
  previews_total: number;
  previews_guest: number;
  previews_signed_in: number;
  accepts: number;
  approvals: number;
  preview_to_accept_pct: number | null;
  active_invites: number;
  paused_invites: number;
  connected_pairs: number;
  pending_pairs: number;
  ignored_pairs: number;
  unique_sharers: number;
  unique_connected_users: number;
};

export type AdminInsights = {
  period_days: number;
  active_users: number;
  new_users: number;
  avg_logins_per_active: number;
  median_days_since_last_login: number | null;
  activation_pct: number | null;
  activation_count: number;
  today_engagement_pct: number | null;
  avg_page_visits_per_active: Record<string, number>;
  avg_charts_per_active: number;
  avg_protocols_per_active: number;
  return_d1_pct: number | null;
  return_d7_pct: number | null;
  literacy?: AdminLiteracyStats;
  dau_wau_stickiness_pct?: number | null;
  median_days_since_last_seen?: number | null;
  move_quality?: AdminMoveQuality;
  tab_adoption?: AdminTabAdoption[];
  hd_type_mix?: AdminHdTypeMix;
  feature_adoption?: AdminFeatureAdoption;
  soul_links?: AdminSoulLinkStats;
};

export type AdminUserListItem = {
  id: number;
  email: string;
  username?: string | null;
  display_name: string;
  first_name?: string | null;
  created_at: string | null;
  last_login_at: string | null;
  login_count: number;
  subscription_tier: string;
  biohacking_enabled: boolean;
  biohacking_unlocked: boolean;
  has_me_natal: boolean;
  saved_people_count?: number;
  last_active_at: string | null;
  last_platform?: string | null;
  last_app_version?: string | null;
  last_web_version?: string | null;
  last_seen_at?: string | null;
  version_status?: string;
  preferred_locale?: string | null;
  preferred_timezone?: string | null;
  is_seed_or_dev: boolean;
};

export type AdminUsersPage = {
  total: number;
  items: AdminUserListItem[];
};

export type AdminUserDetail = {
  id: number;
  email: string;
  username?: string | null;
  display_name: string;
  first_name?: string | null;
  created_at: string | null;
  auth_provider: string;
  subscription_tier: string;
  biohacking_enabled: boolean;
  biohacking_unlocked: boolean;
  login_count: number;
  first_login_at: string | null;
  last_login_at: string | null;
  days_since_last_login: number | null;
  has_me_natal: boolean;
  people_count: number;
  partner_tagged: boolean;
  soul_invite_status?: string | null;
  linked_soul_count?: number;
  pending_soul_requests?: number;
  charts_generated: number;
  protocols_generated: number;
  page_views: Record<string, number>;
  recent_events: UsageEvent[];
  kit_items_active: number;
  move_completions: number;
  move_landed_count?: number;
  move_missed_count?: number;
  last_platform?: string | null;
  last_app_version?: string | null;
  last_web_version?: string | null;
  last_seen_at?: string | null;
  version_status?: string;
  preferred_locale?: string | null;
  preferred_timezone?: string | null;
  is_seed_or_dev: boolean;
};


export type SoulContext = "work" | "life" | "play";

export type SoulSyncRequest = {
  user_id: number;
  self_chart_id: number;
  friend_chart_id: number;
  context?: SoulContext;
  /** Ignored by Aura Alchemy API (compat). */
  protocols?: string[];
};

export type SoulPerson = {
  id: number | null;
  label: string;
  type?: string | null;
  profile?: string | null;
  authority?: string | null;
  definition?: string | null;
  /** self for Me; person | partner for Person B. */
  role?: "self" | "person" | "partner" | string | null;
};

export type SoulPartnerNuance = {
  romantic_synergy: string;
  romantic_friction: string;
  gift_in_love?: string | null;
  tender_spot?: string | null;
  romantic_synergy_part?: CopyPart | null;
  romantic_friction_part?: CopyPart | null;
  gift_in_love_part?: CopyPart | null;
  tender_spot_part?: CopyPart | null;
};

export type SoulLoveGuidanceItem = {
  id: string;
  title: string;
  body: string;
  try: string;
  title_part?: CopyPart | null;
  body_part?: CopyPart | null;
  try_part?: CopyPart | null;
};

export type SoulLoveGuidanceSection = {
  title: string;
  body: string;
  try: string;
  /** Optional second beat for "How you talk" (how voices land). */
  voice?: string | null;
  title_part?: CopyPart | null;
  body_part?: CopyPart | null;
  try_part?: CopyPart | null;
  voice_part?: CopyPart | null;
};

export type SoulPartnerOverview = {
  hook: string;
  the_current: string;
  how_you_love: string;
  how_they_love: string;
  what_this_asks: string;
  tender_spots: string;
  try_this: string;
  hook_part?: CopyPart | null;
  the_current_part?: CopyPart | null;
  how_you_love_part?: CopyPart | null;
  how_they_love_part?: CopyPart | null;
  what_this_asks_part?: CopyPart | null;
  tender_spots_part?: CopyPart | null;
  try_this_part?: CopyPart | null;
  core_dynamic_part?: CopyPart | null;
  mutual_growth_part?: CopyPart | null;
  relationship_challenges_part?: CopyPart | null;
  /** Legacy aliases, same strings as the new chapter fields. */
  core_dynamic: string;
  mutual_growth: string;
  relationship_challenges: string;
  /** Partner Love dynamics, omitted / empty for non-partner. */
  harmonies?: SoulLoveGuidanceItem[];
  frictions?: SoulLoveGuidanceItem[];
  how_you_decide?: SoulLoveGuidanceSection | null;
  how_you_communicate?: SoulLoveGuidanceSection | null;
  when_you_clash?: SoulLoveGuidanceSection | null;
};

export type SoulDriver = {
  kind: string;
  pts: number;
  channel?: string;
  gates?: number[];
  gate?: number;
  center?: string;
  profiles?: Array<string | null>;
};

export type SoulSignature = {
  id: string;
  label: string;
  emoji?: string;
  subtext: string;
  tier?: string | null;
  tier_label?: string | null;
};

export type SoulBadge = {
  id: string;
  label: string;
  detail?: string;
  description?: string;
  label_part?: CopyPart | null;
  detail_part?: CopyPart | null;
  description_part?: CopyPart | null;
};

export type SoulSpectrum = {
  id: string;
  label: string;
  low_label: string;
  high_label: string;
  position: number;
  summary: string;
  drivers: SoulDriver[];
  label_part?: CopyPart | null;
  low_label_part?: CopyPart | null;
  high_label_part?: CopyPart | null;
  summary_part?: CopyPart | null;
};

export type SoulCardBlock = {
  headline: string;
  body: string;
  headline_part?: CopyPart | null;
  body_part?: CopyPart | null;
};

export type SoulCard = {
  id: string;
  title: string;
  body_blocks: SoulCardBlock[];
  empty_body?: string | null;
  title_part?: CopyPart | null;
  empty_body_part?: CopyPart | null;
  bridges?: Array<{
    gate: number;
    channel: string;
    held_by: string;
    missing_for: string;
    partner_nuance?: SoulPartnerNuance;
  }>;
  protocols?: Array<{ id: string; title: string; body: string }>;
};

export type SoulSyncResult = {
  self: SoulPerson;
  friend: SoulPerson;
  context: SoulContext | string;
  playbook: {
    id: string;
    label: string;
    card_order: string[];
    lede?: string;
    focus_hint?: string | null;
    label_part?: CopyPart | null;
    lede_part?: CopyPart | null;
    focus_hint_part?: CopyPart | null;
  };
  signature: SoulSignature;
  secondary_signature?: SoulSignature | null;
  badges: SoulBadge[];
  spectrums: SoulSpectrum[];
  cards: SoulCard[];
  channel_roles: Record<string, Array<Record<string, unknown>>>;
  split_bridges: Array<{
    gate: number;
    channel: string;
    held_by: string;
    missing_for: string;
    partner_nuance?: SoulPartnerNuance;
  }>;
  friend_split_bridges?: Array<{
    gate: number;
    channel: string;
    held_by: string;
    missing_for: string;
    partner_nuance?: SoulPartnerNuance;
  }>;
  /** Present only when Person B role is partner. */
  partner_overview?: SoulPartnerOverview | null;
  conditioning_strip: Array<{
    center: string;
    self: "defined" | "open" | string;
    friend: "defined" | "open" | string;
    direction: string;
    hint: string;
    hint_part?: CopyPart | null;
  }>;
  composite: {
    defined_count: number;
    open_count: number;
    definition: string;
    defined_centers: string[];
  };
  disclaimer: string;
  disclaimer_part?: CopyPart | null;
  /** Legacy Fit fields, if present, FE shows API-lag empty state. */
  natural_fit?: number;
};

export const api = {
  health: () => req<{ status: string }>("/health"),
  login: (username: string, password: string) =>
    req<AuthSession>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  register: (body: {
    email: string;
    password: string;
    first_name?: string;
    preferred_locale?: string;
  }) =>
    req<AuthSession>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () =>
    req<{ message: string }>("/auth/logout", { method: "POST" }).finally(() => {
      clearAllApiCaches();
    }),
  me: () => req<User>("/auth/me"),
  forgotPassword: (email: string) =>
    req<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    req<AuthSession>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  changePassword: (current_password: string, new_password: string) =>
    req<AuthSession>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ current_password, new_password }),
    }),
  deleteAccount: (current_password: string, confirmation_email: string) =>
    req<{ message: string }>("/auth/delete-account", {
      method: "POST",
      body: JSON.stringify({ current_password, confirmation_email }),
    }),
  users: () => req<User[]>("/users"),
  setTier: (id: number, tier: string, actorUserId: number) =>
    req<User>(
      `/users/${id}/tier?tier=${encodeURIComponent(tier)}&actor_user_id=${actorUserId}`,
      { method: "PATCH" }
    ),
  geocode: (q: string) =>
    req<GeoPlace>(`/geocode?q=${encodeURIComponent(q)}`),
  geocodeSuggest: (q: string) =>
    req<{ results: GeoPlace[] }>(`/geocode/suggest?q=${encodeURIComponent(q)}`),
  geocodeSeeds: () => req<GeoPlace[]>("/geocode/seeds"),
  calculateChart: (body: {
    birth_date: string;
    birth_time: string;
    birth_city: string;
    user_id?: number;
    save?: boolean;
    lat?: number | null;
    lon?: number | null;
    label?: string | null;
    slot_kind?: "self" | "friend";
    role?: "self" | "person" | "partner" | null;
    natal_chart_id?: number | null;
    time_unknown?: boolean;
  }) =>
    req<{ chart: Record<string, unknown>; natal_chart_id: number | null }>("/chart/calculate", {
      method: "POST",
      body: JSON.stringify(body),
    }).then((res) => {
      if (body.save) {
        clearChartsCache(body.user_id);
        clearProtocolStackCaches();
        invalidateCachePrefix(
          "charts:",
          "transitsToday:",
          "transitsUpcoming:",
          "soulSync:",
          "mindStyleCombined:",
          "completions:",
          "patterns:",
          "protocol:",
        );
      }
      return res;
    }),
  charts: (userId: number) => loadCharts(userId),
  renameChart: (chartId: number, label: string, role?: "person" | "partner") =>
    req<{ id: number; label: string; slot_kind: string; role?: string }>(`/charts/${chartId}`, {
      method: "PATCH",
      body: JSON.stringify(role ? { label, role } : { label }),
    }).then((res) => {
      clearChartsCache();
      clearProtocolStackCaches();
      invalidateCachePrefix(
        "charts:",
        "transitsToday:",
        "transitsUpcoming:",
        "soulSync:",
        "mindStyleCombined:",
        "completions:",
        "patterns:",
        "protocol:",
      );
      return res;
    }),
  deleteChart: (chartId: number, userId: number) =>
    req<{ ok: boolean; id: number }>(`/charts/${chartId}?user_id=${userId}`, {
      method: "DELETE",
    }).then((res) => {
      clearChartsCache(userId);
      clearProtocolStackCaches();
      invalidateCachePrefix(
        "charts:",
        "transitsToday:",
        "transitsUpcoming:",
        "soulSync:",
        "mindStyleCombined:",
        "completions:",
        "patterns:",
        "protocol:",
      );
      return res;
    }),
  transitsToday: (
    natalChartId?: number,
    opts?: { userId?: number; previewAsFree?: boolean; dayKey?: string }
  ) => {
    const q = new URLSearchParams();
    if (natalChartId) q.set("natal_chart_id", String(natalChartId));
    if (opts?.userId != null) q.set("user_id", String(opts.userId));
    if (opts?.previewAsFree) q.set("preview_as_free", "true");
    const qs = q.toString();
    const path = `/transits/today${qs ? `?${qs}` : ""}`;
    return cachedGet(`transitsToday:${opts?.dayKey ?? ""}:${qs}`, 120_000, () => req<TransitResponse>(path));
  },
  transitsUpcoming: (
    natalChartId?: number,
    opts?: { userId?: number; dayKey?: string }
  ) => {
    const q = new URLSearchParams();
    if (natalChartId) q.set("natal_chart_id", String(natalChartId));
    if (opts?.userId != null) q.set("user_id", String(opts.userId));
    const qs = q.toString();
    const path = `/transits/upcoming${qs ? `?${qs}` : ""}`;
    return cachedGet(`transitsUpcoming:${opts?.dayKey ?? ""}:${qs}`, 600_000, () => req<UpcomingSkyPayload>(path));
  },
  protocol: (
    userId: number,
    natalChartId?: number,
    opts?: { yesterdayLeadFingerprint?: string | null; force?: boolean; dayKey?: string }
  ) => {
    const key = `protocol:${opts?.dayKey ?? ""}:${userId}:${natalChartId ?? "self"}:${opts?.yesterdayLeadFingerprint ?? ""}`;
    if (opts?.force) {
      invalidateCachePrefix("protocol:");
    }
    return cachedGet(key, 120_000, () =>
      req<{
        entitlement: Record<string, unknown>;
        overlay: Record<string, unknown>;
        indication: TodayIndicationPayload | null;
        protocol: Record<string, unknown>;
      }>("/biohack/protocol", {
        method: "POST",
        body: JSON.stringify({
          user_id: userId,
          natal_chart_id: natalChartId ?? null,
          yesterday_lead_fingerprint: opts?.yesterdayLeadFingerprint ?? null,
        }),
      })
    );
  },
  inventory: (userId: number) =>
    cachedGet(`inventory:${userId}`, 120_000, () => req<InventoryItem[]>(`/inventory/${userId}`)),
  addInventory: (userId: number, name: string) =>
    req<{
      id: number;
      name: string;
      active: boolean;
      is_usual?: boolean;
      usual_when?: UsualWhenSlot | null;
      usual_days?: UsualDayToken[] | null;
      duplicate?: boolean;
    }>("/inventory", {
      method: "POST",
      body: JSON.stringify({ user_id: userId, name }),
    }).then((res) => {
      clearProtocolStackCaches();
      invalidateCachePrefix("inventory:", "transitsToday:", "protocol:");
      return res;
    }),
  patchInventory: (
    itemId: number,
    body: {
      is_usual?: boolean;
      usual_when?: UsualWhenSlot | "" | null;
      usual_days?: UsualDayToken[] | null;
    },
  ) =>
    req<InventoryItem>(`/inventory/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }).then((res) => {
      clearProtocolStackCaches();
      invalidateCachePrefix("inventory:", "transitsToday:", "protocol:");
      return res;
    }),
  removeInventory: (userId: number, itemId: number) =>
    req<{ ok: boolean; id: number }>(`/inventory/${itemId}?user_id=${userId}`, {
      method: "DELETE",
    }).then((res) => {
      clearProtocolStackCaches();
      invalidateCachePrefix("inventory:", "transitsToday:", "protocol:");
      return res;
    }),
  recordPageView: (path: string, userId?: number | null) => {
    const body: { path: string; user_id?: number } = { path };
    if (userId != null) body.user_id = userId;
    // Best-effort: ignore network/HTTP errors; 204 has no JSON body.
    return fetch(`${API_BASE}/usage/page-view`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getClientHeaders(), ...authHeaders() },
      body: JSON.stringify(body),
      cache: "no-store",
    }).then(
      () => undefined,
      () => undefined
    );
  },
  recordLiteracyEvent: (payload: {
    action: "open" | "got_it" | "jump";
    variant: "today" | "chart" | "soul" | "protocols";
    step_id?: string;
  }) => {
    return fetch(`${API_BASE}/usage/literacy`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getClientHeaders(), ...authHeaders() },
      body: JSON.stringify(payload),
      cache: "no-store",
    }).then(
      () => undefined,
      () => undefined
    );
  },
  adminUsageEvents: (
    actorUserId: number,
    opts?: { limit?: number; offset?: number; day?: string; event_type?: string }
  ) => {
    const q = new URLSearchParams({ actor_user_id: String(actorUserId) });
    if (opts?.limit != null) q.set("limit", String(opts.limit));
    if (opts?.offset != null) q.set("offset", String(opts.offset));
    if (opts?.day) q.set("day", opts.day);
    if (opts?.event_type) q.set("event_type", opts.event_type);
    return req<UsageEventsPage>(`/admin/usage/events?${q}`);
  },
  adminUsageStatsDaily: (actorUserId: number, from?: string, to?: string) => {
    const q = new URLSearchParams({ actor_user_id: String(actorUserId) });
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    return req<UsageStatsDay[]>(`/admin/usage/stats/daily?${q}`);
  },
  adminUsageStatsWeekly: (actorUserId: number, weeks = 12) =>
    req<UsageStatsWeek[]>(
      `/admin/usage/stats/weekly?actor_user_id=${actorUserId}&weeks=${weeks}`
    ),
  adminUsageStatsMonthly: (actorUserId: number, months = 12) =>
    req<UsageStatsMonth[]>(
      `/admin/usage/stats/monthly?actor_user_id=${actorUserId}&months=${months}`
    ),
  adminOverviewPulse: (actorUserId: number, liveWebBuild?: string) => {
    const q = new URLSearchParams({ actor_user_id: String(actorUserId) });
    if (liveWebBuild) q.set("live_web_build", liveWebBuild);
    return req<AdminOverviewPulse>(`/admin/overview/pulse?${q}`);
  },
  adminPlatforms: (actorUserId: number, liveWebBuild?: string) => {
    const q = new URLSearchParams({ actor_user_id: String(actorUserId) });
    if (liveWebBuild) q.set("live_web_build", liveWebBuild);
    return req<AdminPlatforms>(`/admin/platforms?${q}`);
  },
  adminInsights: (actorUserId: number, period: 7 | 30 | 90 = 30) =>
    req<AdminInsights>(
      `/admin/insights?actor_user_id=${actorUserId}&period=${period}`
    ),
  adminUsers: (
    actorUserId: number,
    opts?: {
      q?: string;
      limit?: number;
      offset?: number;
      sort?: string;
      include_seed?: boolean;
      platform?: string;
      segment?: string;
      live_web_build?: string;
    }
  ) => {
    const q = new URLSearchParams({ actor_user_id: String(actorUserId) });
    if (opts?.q) q.set("q", opts.q);
    if (opts?.limit != null) q.set("limit", String(opts.limit));
    if (opts?.offset != null) q.set("offset", String(opts.offset));
    if (opts?.sort) q.set("sort", opts.sort);
    if (opts?.include_seed != null) q.set("include_seed", opts.include_seed ? "true" : "false");
    if (opts?.platform && opts.platform !== "all") q.set("platform", opts.platform);
    if (opts?.segment && opts.segment !== "all") q.set("segment", opts.segment);
    if (opts?.live_web_build) q.set("live_web_build", opts.live_web_build);
    return req<AdminUsersPage>(`/admin/users?${q}`);
  },
  adminUserDetail: (actorUserId: number, userId: number, liveWebBuild?: string) => {
    const q = new URLSearchParams({ actor_user_id: String(actorUserId) });
    if (liveWebBuild) q.set("live_web_build", liveWebBuild);
    return req<AdminUserDetail>(`/admin/users/${userId}?${q}`);
  },
  soulSync: (body: SoulSyncRequest) => {
    const payload = {
      context: "life",
      protocols: [],
      ...body,
    };
    const key = `soulSync:${payload.user_id}:${payload.self_chart_id}:${payload.friend_chart_id}:${payload.context}`;
    return cachedGet(key, 300_000, () =>
      req<SoulSyncResult>("/soul/sync", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
  },
  getUser: (userId: number) => req<User>(`/users/${userId}`),
  patchUserSettings: (
    userId: number,
    body: {
      preferred_timezone?: string | null;
      preferred_locale?: string | null;
      first_name?: string | null;
    }
  ) =>
    req<User>(`/users/${userId}/settings`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }).then((res) => {
      invalidateDayRolloverCaches();
      clearProtocolStackCaches();
      invalidateCachePrefix("soulInvite:");
      return res;
    }),
  listProtocolCompletions: (
    userId: number,
    chartId: number,
    opts?: { day?: string; from?: string; to?: string }
  ) => {
    const q = new URLSearchParams({ chart_id: String(chartId) });
    if (opts?.day) q.set("day", opts.day);
    if (opts?.from) q.set("from", opts.from);
    if (opts?.to) q.set("to", opts.to);
    const qs = q.toString();
    return cachedGet(`completions:${userId}:${chartId}:${qs}`, 60_000, () =>
      req<{ items: ProtocolCompletionRow[] }>(
        `/users/${userId}/protocol-completions?${qs}`
      ),
    );
  },
  putProtocolCompletion: (
    userId: number,
    body: {
      chart_id: number;
      day: string;
      item_id: string;
      kind: "move" | "baseline" | "evening" | "kit" | "fact";
      label: string;
      done: boolean;
      note?: string | null;
      reflection?: MoveReflection | null;
      context_json?: Record<string, unknown> | null;
    }
  ) =>
    req<ProtocolCompletionRow>(`/users/${userId}/protocol-completions`, {
      method: "PUT",
      body: JSON.stringify(body),
    }).then((res) => {
      invalidateCachePrefix("completions:", "patterns:");
      return res;
    }),
  getExperimentPatterns: (userId: number, chartId: number) => {
    const q = new URLSearchParams({ chart_id: String(chartId) });
    return cachedGet(`patterns:${userId}:${chartId}`, 300_000, () =>
      req<ExperimentPatterns>(
        `/users/${userId}/experiment-patterns?${q}`
      ),
    );
  },
  getMindStyle: () => {
    const scope = readActiveCacheUserScope();
    return cachedGet(`mindStyle:${scope}`, 300_000, () => req<MindStyleState>("/mind-style"));
  },
  putMindStyle: (body: MindStyleSave) =>
    req<MindStyleState>("/mind-style", { method: "PUT", body: JSON.stringify(body) }).then((res) => {
      invalidateCachePrefix("mindStyle:", "mindStyleCombined:");
      return res;
    }),
  patchMindStyle: (status: "active" | "paused" | "hidden") =>
    req<MindStyleState>("/mind-style", { method: "PATCH", body: JSON.stringify({ status }) }).then((res) => {
      invalidateCachePrefix("mindStyle:", "mindStyleCombined:");
      return res;
    }),
  deleteMindStyle: () =>
    req<{ ok: boolean }>("/mind-style", { method: "DELETE" }).then((res) => {
      invalidateCachePrefix("mindStyle:", "mindStyleCombined:");
      return res;
    }),
  getMindStyleSpectrum: (locale: string) =>
    req<MindStyleSpectrum>(`/mind-style/spectrum?locale=${encodeURIComponent(locale)}`),
  getMindStyleCombinedView: (locale: string, chartId?: number | null) => {
    const q = new URLSearchParams({ locale });
    if (chartId != null) q.set("chart_id", String(chartId));
    const qs = q.toString();
    const scope = readActiveCacheUserScope();
    return cachedGet(`mindStyleCombined:${scope}:${qs}`, 300_000, () =>
      req<MindStyleCombinedView | null>(`/mind-style/combined-view?${qs}`),
    );
  },
  getSoulInvite: () => {
    const scope = readActiveCacheUserScope();
    return cachedGet(`soulInvite:${scope}`, 60_000, () =>
      req<SoulInviteState>("/soul/invite"),
    );
  },
  patchSoulInvite: (body: {
    status?: "active" | "paused";
    reset?: boolean;
    first_name?: string;
  }) =>
    req<SoulInviteState>("/soul/invite", {
      method: "PATCH",
      body: JSON.stringify(body),
    }).then((res) => {
      invalidateCachePrefix("soulInvite:");
      return res;
    }),
  getPublicSoulInvite: (code: string) =>
    req<SoulInvitePublic>(`/soul/invites/${encodeURIComponent(code.trim())}`),
  previewSoulInvite: (code: string, body: SoulInvitePreviewRequest) =>
    req<SoulInvitePreview>(`/soul/invites/${encodeURIComponent(code.trim())}/preview`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  acceptSoulInvite: (code: string) =>
    req<SoulInviteAcceptResult>(`/soul/invites/${encodeURIComponent(code.trim())}/accept`, {
      method: "POST",
    }).then((res) => {
      invalidateCachePrefix("soulConnections:");
      return res;
    }),
  getSoulConnections: async (): Promise<SoulConnectionsList> => {
    const scope = readActiveCacheUserScope();
    return cachedGet(`soulConnections:${scope}`, 30_000, async () => {
      const raw = await req<SoulConnectionsListRaw>("/soul/connections");
      return {
        connected: (raw.connected || []).map((row) => ({
          id: row.id,
          connection_id: row.connection_id,
          label: row.label,
          slot_kind: "friend",
          role: row.role === "partner" ? "partner" : "person",
          source: "linked",
          time_unknown: Boolean(row.time_unknown),
          birth_city: "",
          type: row.type || "",
          profile: row.profile || "",
          authority: row.authority || undefined,
          strategy: row.strategy || undefined,
          chart: row.chart || {},
        })),
        pending: raw.pending || [],
      };
    });
  },
  respondSoulConnection: (connectionId: number, action: "approve" | "ignore") =>
    req<SoulConnectionRespondResult>(`/soul/connections/${connectionId}/respond`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }).then((res) => {
      invalidateCachePrefix("soulConnections:");
      return res;
    }),
  setSoulConnectionRole: (connectionId: number, role: "person" | "partner") =>
    req<{ ok: boolean; connection_id: number; role: "person" | "partner" }>(
      `/soul/connections/${connectionId}/role`,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      },
    ).then((res) => {
      invalidateCachePrefix("soulConnections:", "soulSync:");
      return res;
    }),
  deleteSoulConnection: (connectionId: number) =>
    req<{ ok: boolean; connection_id: number }>(`/soul/connections/${connectionId}`, {
      method: "DELETE",
    }).then((res) => {
      invalidateCachePrefix("soulConnections:", "soulSync:");
      return res;
    }),
};

export type SoulInviteState = {
  code: string;
  status: "active" | "paused";
  display_name: string;
  has_first_name: boolean;
  self_chart_ready: boolean;
  type?: string | null;
  profile?: string | null;
};

export type SoulInvitePublic = {
  code: string;
  status: "active" | "paused";
  sender_name: string;
  sender_type?: string | null;
  sender_profile?: string | null;
  is_self: boolean;
  already_connected: boolean;
  existing_connection_id?: number | null;
  existing_virtual_chart_id?: number | null;
};

export type SoulInvitePreviewRequest = {
  use_my_chart?: boolean;
  birth_date?: string;
  birth_time?: string;
  birth_city?: string;
  lat?: number | null;
  lon?: number | null;
  time_unknown?: boolean;
  guest_name?: string;
};

export type SoulInvitePositiveHighlight = {
  kind: "spark" | "bedrock" | "center" | "signature";
  channel_id?: string | null;
  channel_name?: string | null;
  gates: number[];
  center?: string | null;
  title: string;
  body: string;
};

export type SoulInvitePreview = {
  code: string;
  sender: SoulPerson;
  guest: SoulPerson;
  signature: SoulSignature;
  spectrums: SoulSpectrum[];
  positive_highlight: SoulInvitePositiveHighlight;
  time_unknown: boolean;
  already_connected: boolean;
  existing_connection_id?: number | null;
  existing_virtual_chart_id?: number | null;
};

export type SoulInviteAcceptResult = {
  ok: boolean;
  connection_id: number;
  virtual_chart_id: number;
  status: "pending" | "accepted";
  already_connected: boolean;
  sender_name: string;
};

export type SoulPendingConnection = {
  connection_id: number;
  name: string;
  type?: string | null;
  profile?: string | null;
  created_at?: string | null;
};

type SoulLinkedPersonRaw = {
  id: number;
  connection_id: number;
  label: string;
  slot_kind: "friend";
  role: "person" | "partner";
  source: "linked";
  time_unknown?: boolean;
  type?: string | null;
  profile?: string | null;
  authority?: string | null;
  strategy?: string | null;
  chart?: Record<string, unknown>;
};

type SoulConnectionsListRaw = {
  connected: SoulLinkedPersonRaw[];
  pending: SoulPendingConnection[];
};

export type SoulConnectionsList = {
  connected: SavedChartRow[];
  pending: SoulPendingConnection[];
};

export type SoulConnectionRespondResult = {
  ok: boolean;
  connection_id: number;
  status: "accepted" | "ignored";
  virtual_chart_id?: number | null;
};

export type MindStyleState = {
  status: "off" | "active" | "paused" | "hidden" | string;
  letters?: string | null;
  axes?: { ei: string | null; sn: string | null; tf: string | null; jp: string | null };
  source?: string | null;
  spectrum?: { ei: number | null; sn: number | null; tf: number | null; jp: number | null };
  updated_at?: string | null;
};

export type MindStyleSave = {
  axes: { ei: string; sn: string; tf: string; jp: string };
  source: "self_entered" | "spectrum";
  spectrum?: { ei: number | null; sn: number | null; tf: number | null; jp: number | null };
};

export type MindStyleSpectrum = {
  locale: string;
  cards: Array<{
    axis: string;
    scenario: string;
    left: string;
    right: string;
    scale_labels: string[];
  }>;
};

export type MindStyleCombinedView = {
  locale: string;
  letters: string;
  source: string;
  heading: string;
  chart_brief: Array<{ label: string; value: string }>;
  chart_brief_label: string;
  mind_style_brief: string;
  mind_style_brief_label: string;
  portrait_label: string;
  portrait: string[];
  letters_label: string;
  letters_blocks: Array<{
    letter: string;
    name: string;
    chart_parts: string[];
    chart_line: string;
    text: string;
  }>;
  reinforce_label: string;
  reinforce: Array<{ id: string; lead: string; text: string }>;
  pull_label: string;
  pull_apart: Array<{ id: string; lead: string; text: string }>;
  preview_label: string;
  preview: string;
  note: string;
  letter_lines: Array<{ letter: string; text: string }>;
};

export { API_BASE };
