from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer, model_validator

from .time_utils import format_utc_z

UtcDatetime = Annotated[
    datetime,
    PlainSerializer(format_utc_z, return_type=str, when_used="json"),
]


class BirthDataIn(BaseModel):
    birth_date: str = Field(..., description="YYYY-MM-DD")
    birth_time: str | None = Field(None, description="HH:MM or HH:MM:SS")
    birth_city: str = Field(..., min_length=1, max_length=255)
    user_id: int | None = None
    save: bool = False
    lat: float | None = None
    lon: float | None = None
    label: str | None = Field(None, description="Display name, e.g. Me or a friend")
    slot_kind: Literal["self", "friend"] = "self"
    role: Literal["self", "person", "partner"] | None = Field(
        None,
        description="Relationship label: self for Me; person|partner for people charts",
    )
    natal_chart_id: int | None = Field(
        None,
        description="When set with save=true, update this existing chart instead of inserting",
    )
    time_unknown: bool = Field(
        False,
        description="True when birth time is unknown; server stores and calculates 12:00:00 local noon",
    )


class ChartLabelPatch(BaseModel):
    label: str = Field(..., min_length=1, max_length=128)
    role: Literal["person", "partner"] | None = Field(
        None, description="People charts only: person | partner"
    )


class ChartResponse(BaseModel):
    chart: dict[str, Any]
    natal_chart_id: int | None = None


class CopyPart(BaseModel):
    """Structured i18n key plus parameters. English strings remain for back-compat."""

    key: str
    params: dict[str, Any] = Field(default_factory=dict)


class DailySignal(BaseModel):
    key: str
    headline: str
    body: str
    source: Literal[
        "moon_gate",
        "moon_line",
        "sun_line",
        "sun_gate",
        "hanging_pressure",
        "conditioning",
        "continuity",
    ]
    gate: int | None = None
    line: int | None = None
    planet: str | None = None
    continuity_day: int | None = None
    phase: Literal["on", "clear"] | None = None
    cue_gate: int | None = None
    body_part: CopyPart | None = None


class VsYesterdayDelta(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    field: Literal[
        "moon",
        "sun",
        "earth",
        "hanging_pressure",
        "bridge",
        "newly_defined",
        "energy",
        "space",
    ]
    from_value: str = Field(..., alias="from")
    to: str


class TomorrowTease(BaseModel):
    kind: Literal[
        "moon_leaves",
        "moon_holds",
        "sun_theme_leaves",
        "sun_theme_holds",
    ]
    text: str
    moon_gate_today: int | None = None
    moon_gate_tomorrow: int | None = None
    sun_gate_today: int | None = None
    sun_gate_tomorrow: int | None = None


class SkyStory(BaseModel):
    """Free serial weather chapter under Today's new signal (mechanics only)."""

    lines: list[str] = Field(default_factory=list)
    line_parts: list[CopyPart] = Field(default_factory=list)
    tomorrow: TomorrowTease | None = None
    continuity_day: int = 1
    bridge_day: int = 0



class TodayKitItem(BaseModel):
    name: str
    dose: str = ""
    kit_supplement_id: str = ""
    item_id: str = ""
    why: str = ""
    when: Literal["morning", "midday", "evening"] | None = None


class MoveReflectionRecall(BaseModel):
    """Deterministic experiment recall plus post-tap flags."""

    total_reflections: int = 0
    state: Literal[
        "note_recall",
        "spell_drift",
        "contrast_friction",
        "center_pattern",
        "contrast_sweet_spot",
        "early_echo",
    ] | None = None
    direction: Literal["aligned", "stretched"] | None = None
    match_moment: str | None = None
    match_center: str | None = None
    last_day: str | None = None
    last_note: str | None = None
    flip_if_aligned: bool = False
    nudge_note_if_stretched: bool = False


class TodayIndication(BaseModel):
    energy_level: int = Field(..., ge=1, le=5)
    energy_label: str
    preferred_space: Literal["people", "alone", "nature", "focus", "out"]
    preferred_space_label: str
    energy_space_slot: Literal["highlight", "quiet"] = "highlight"
    has_previous_indication: bool = True
    main_action_text: str
    main_action_why: str
    main_action_micro: str
    main_action_key: str | None = None
    main_action_params: dict[str, Any] = Field(default_factory=dict)
    main_action_why_parts: list[CopyPart] = Field(default_factory=list)
    main_action_micro_key: str | None = None
    drivers: list[str] = []
    driver_parts: list[CopyPart] = Field(default_factory=list)
    has_natal: bool = True
    save_chart_cta: bool = False
    disclaimer: str = ""
    daily_signal: DailySignal | None = None
    vs_yesterday: list[VsYesterdayDelta] = Field(default_factory=list)
    conditioning_caption: str = ""
    sky_story: SkyStory | None = None
    # PR1 transit→moment→Move + kit slot
    moment: str | None = None
    moment_noun: Literal["calm", "focus", "recovery"] | None = None
    when_slot: Literal["morning", "midday", "evening"] | None = None
    move_item_id: str | None = None
    kit_placeholder: bool = True
    kit_item: TodayKitItem | None = None
    # Fact key picked on the server (today.fact.* or today.skyFact.*). Anonymous
    # clients without this field fall back to the same deterministic picker.
    hd_fact_key: str | None = None
    kit_usual_applies: bool = False
    usual_delta: dict[str, Any] | None = None
    reflection_recall: MoveReflectionRecall | None = None


class TransitResponse(BaseModel):
    transit: dict[str, Any]
    overlay: dict[str, Any] | None = None
    indication: TodayIndication | None = None


class UpcomingBridge(BaseModel):
    name: str = ""
    gates: list[int] = Field(default_factory=list)


class UpcomingChange(BaseModel):
    kind: Literal["sun_theme_turns", "bridge_on", "bridge_clears", "moon_leaves"]
    text: str = ""
    sun_gate: int | None = None
    sun_line: int | None = None
    from_sun_gate: int | None = None
    from_sun_line: int | None = None
    moon_gate: int | None = None
    moon_line: int | None = None
    from_moon_gate: int | None = None
    from_moon_line: int | None = None
    channel: str | None = None
    gates: list[int] = Field(default_factory=list)


class UpcomingDay(BaseModel):
    """One novelty-bucket day in the upcoming horizon (structured, not prose-only)."""

    day: str
    sun_gate: int | None = None
    sun_line: int | None = None
    moon_gate: int | None = None
    moon_line: int | None = None
    bridges: list[UpcomingBridge] = Field(default_factory=list)
    changes: list[UpcomingChange] = Field(default_factory=list)


class UpcomingSkyResponse(BaseModel):
    """GET /transits/upcoming, next 7 novelty days after the /transits/today bucket."""

    today: str
    horizon_days: int = 7
    days: list[UpcomingDay] = Field(default_factory=list)


class UserCreate(BaseModel):
    email: str
    display_name: str = ""
    auth_provider: str = "dev"
    subscription_tier: Literal["free", "biohacker_pro"] = "free"
    biohacking_enabled: bool = False


class UserOut(BaseModel):
    id: int
    email: str
    username: str | None = None
    display_name: str
    auth_provider: str
    subscription_tier: str
    stripe_customer_id: str | None
    biohacking_enabled: bool
    preferred_timezone: str | None = None
    preferred_locale: str | None = None
    first_name: str | None = None
    is_admin: bool = False
    # Account created time (DB naive UTC). Shown as unambiguous UTC on the wire.
    created_at: UtcDatetime
    # Effective Pro access (includes BETA_FULL_ACCESS). FE must not invent this.
    biohacking_unlocked: bool = False
    beta_full_access: bool = False

    class Config:
        from_attributes = True

    @model_validator(mode="after")
    def _populate_entitlements(self) -> "UserOut":
        from .config import get_settings
        from .entitlements import user_has_biohacking

        self.biohacking_unlocked = bool(user_has_biohacking(self))
        self.beta_full_access = bool(get_settings().beta_full_access)
        return self


class UserSettingsPatch(BaseModel):
    preferred_timezone: str | None = Field(
        None,
        description="IANA timezone for Protocols day/week; null clears to Asia/Hong_Kong fallback",
        max_length=128,
    )
    preferred_locale: str | None = Field(
        None,
        description="UI locale BCP-47: en|nl|de|fr|es; null clears to en default",
        max_length=16,
    )
    first_name: str | None = Field(
        None,
        description="Optional first name for Home greeting; null/empty clears",
        max_length=64,
    )


class DailyIntentionIn(BaseModel):
    day: date = Field(..., description="YYYY-MM-DD in account timezone")
    text: str = Field("", max_length=200)


class DailyIntentionOut(BaseModel):
    day: date
    text: str

    class Config:
        from_attributes = True


class ProtocolCompletionIn(BaseModel):
    chart_id: int
    day: date
    item_id: str = Field(..., min_length=1, max_length=128)
    kind: Literal["move", "baseline", "evening", "kit", "fact"] = "move"
    label: str = Field("", max_length=255)
    done: bool = False
    note: str | None = Field(None, max_length=120)
    reflection: Literal["aligned", "stretched"] | None = None
    context_json: dict[str, Any] | None = None


class ProtocolCompletionOut(BaseModel):
    chart_id: int
    day: date
    item_id: str
    kind: str
    label: str
    done: bool
    note: str | None = None
    reflection: str | None = None
    context_json: dict[str, Any] | None = None
    updated_at: UtcDatetime | None = None

    class Config:
        from_attributes = True


class ProtocolCompletionsOut(BaseModel):
    items: list[ProtocolCompletionOut] = Field(default_factory=list)


class ExperimentPatternOut(BaseModel):
    kind: Literal[
        "moment_stretched",
        "moment_aligned",
        "center_stretched",
        "center_aligned",
    ]
    moment: str | None = None
    center: str | None = None


class ExperimentPatternNoteOut(BaseModel):
    day: str
    note: str
    moment: str | None = None
    centers: list[str] = Field(default_factory=list)


class ExperimentPatternsOut(BaseModel):
    as_of: str
    patterns: list[ExperimentPatternOut] = Field(default_factory=list)
    notes: list[ExperimentPatternNoteOut] = Field(default_factory=list)


class LoginIn(BaseModel):
    """`username` accepts email or username during the overlap period."""
    username: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class RegisterIn(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str | None = Field(default=None, max_length=64)
    preferred_locale: str | None = Field(default=None, max_length=16)


class AuthSessionOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ForgotPasswordIn(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)


class ResetPasswordIn(BaseModel):
    token: str = Field(..., min_length=8, max_length=256)
    password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordIn(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=1, max_length=128)


class DeleteAccountIn(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    confirmation_email: str = Field(..., min_length=1, max_length=255)


class MessageOut(BaseModel):
    message: str


class InventoryItemIn(BaseModel):
    user_id: int
    name: str = Field(..., min_length=1, max_length=255)
    notes: str = Field(default="", max_length=2000)
    active: bool = True
    is_usual: bool = False
    usual_when: str | None = Field(default=None, max_length=16)
    # mon..sun. Null or empty means every day. Ignored unless the item is usual.
    usual_days: list[str] | None = None


class InventoryItemPatch(BaseModel):
    """Self-only Shelf update for Your usual cadence. Omit a field to leave it."""

    is_usual: bool | None = None
    # morning | midday | evening; empty string or null clears. Omit to leave unchanged.
    usual_when: str | None = Field(default=None, max_length=16)
    # mon..sun. Null or empty means every day. Omit to leave unchanged.
    usual_days: list[str] | None = None


class ProtocolRequest(BaseModel):
    user_id: int
    natal_chart_id: int | None = None
    # FE-persisted post-rotation fingerprint from previous HKT day (anti-whiplash).
    yesterday_lead_fingerprint: str | None = Field(default=None, max_length=512)


class TelemetryIn(BaseModel):
    user_id: int
    day: date
    hrv_ms: float | None = None
    resting_hr: float | None = None
    sleep_score: float | None = None
    deep_sleep_mins: float | None = None
    steps: int | None = None
    active_calories: float | None = None
    source_device: str | None = Field(default=None, max_length=128)


class GeocodeOut(BaseModel):
    display_name: str
    lat: float
    lon: float
    cached: bool
    source: str | None = None
    timezone: str | None = None


class GeocodeSuggestOut(BaseModel):
    results: list[GeocodeOut]


class UsageEventOut(BaseModel):
    id: int
    user_id: int | None = None
    email: str
    display_name: str = ""
    username: str | None = None
    event_type: str
    created_at: UtcDatetime
    metadata: dict[str, Any] = Field(default_factory=dict)
    is_seed_or_dev: bool = False


class UsageEventsPage(BaseModel):
    total: int
    items: list[UsageEventOut]


class PageVisitStat(BaseModel):
    views: int = 0
    unique_users: int = 0


class PageVisitsStats(BaseModel):
    home: PageVisitStat = Field(default_factory=PageVisitStat)
    today: PageVisitStat = Field(default_factory=PageVisitStat)
    chart: PageVisitStat = Field(default_factory=PageVisitStat)
    protocols: PageVisitStat = Field(default_factory=PageVisitStat)
    soul: PageVisitStat = Field(default_factory=PageVisitStat)


class PageViewIn(BaseModel):
    path: str = Field(..., min_length=1, max_length=256)
    user_id: int | None = None


class LiteracyEventIn(BaseModel):
    action: str = Field(..., min_length=1, max_length=64)
    variant: str = Field(..., min_length=1, max_length=64)
    step_id: str | None = Field(default=None, max_length=128)


class UsageStatsDay(BaseModel):
    day: str
    logins: int
    unique_users_logged_in: int
    active_users: int = 0
    charts_generated: int
    protocols_generated: int
    moves_completed: int = 0
    page_visits: PageVisitsStats = Field(default_factory=PageVisitsStats)


class UsageStatsWeek(BaseModel):
    week: str
    week_start: str
    logins: int
    unique_users_logged_in: int
    active_users: int = 0
    charts_generated: int
    protocols_generated: int
    moves_completed: int = 0
    page_visits: PageVisitsStats = Field(default_factory=PageVisitsStats)


class UsageStatsMonth(BaseModel):
    month: str
    logins: int
    unique_users_logged_in: int
    active_users: int = 0
    charts_generated: int
    protocols_generated: int
    moves_completed: int = 0
    page_visits: PageVisitsStats = Field(default_factory=PageVisitsStats)


class SoulSyncIn(BaseModel):
    user_id: int
    self_chart_id: int
    friend_chart_id: int
    context: Literal["work", "life", "play"] = "life"
    # Ignored, Fit-era co-reg toggles removed; kept optional for one release.
    protocols: list[str] = Field(default_factory=list)


class SoulPersonOut(BaseModel):
    id: int | None = None
    label: str = ""
    type: str | None = None
    profile: str | None = None
    authority: str | None = None
    definition: str | None = None
    role: Literal["self", "person", "partner"] | None = None


class SoulSignatureOut(BaseModel):
    id: str
    label: str
    emoji: str = ""
    subtext: str = ""
    tier: str | None = None
    tier_label: str | None = None


class SoulBadgeOut(BaseModel):
    id: str
    label: str
    detail: str = ""
    description: str = ""
    label_part: CopyPart | None = None
    detail_part: CopyPart | None = None
    description_part: CopyPart | None = None


class SoulSpectrumOut(BaseModel):
    id: str
    label: str
    low_label: str
    high_label: str
    position: int
    summary: str = ""
    drivers: list[dict[str, Any]] = Field(default_factory=list)
    label_part: CopyPart | None = None
    low_label_part: CopyPart | None = None
    high_label_part: CopyPart | None = None
    summary_part: CopyPart | None = None


class SoulCardBlockOut(BaseModel):
    headline: str
    body: str
    headline_part: CopyPart | None = None
    body_part: CopyPart | None = None


class SoulCardOut(BaseModel):
    id: str
    title: str
    body_blocks: list[SoulCardBlockOut] = Field(default_factory=list)
    empty_body: str | None = None
    bridges: list[dict[str, Any]] | None = None
    protocols: list[dict[str, Any]] | None = None
    title_part: CopyPart | None = None
    empty_body_part: CopyPart | None = None


class SoulPlaybookOut(BaseModel):
    id: str
    label: str
    card_order: list[str] = Field(default_factory=list)
    lede: str = ""
    focus_hint: str | None = None
    label_part: CopyPart | None = None
    lede_part: CopyPart | None = None
    focus_hint_part: CopyPart | None = None


class SoulCompositeOut(BaseModel):
    defined_count: int
    open_count: int
    definition: str = ""
    defined_centers: list[str] = Field(default_factory=list)


class SoulPartnerNuanceOut(BaseModel):
    romantic_synergy: str
    romantic_friction: str
    gift_in_love: str | None = None
    tender_spot: str | None = None
    romantic_synergy_part: CopyPart | None = None
    romantic_friction_part: CopyPart | None = None
    gift_in_love_part: CopyPart | None = None
    tender_spot_part: CopyPart | None = None


class SoulLoveGuidanceItemOut(BaseModel):
    id: str
    title: str
    body: str
    try_: str = Field(alias="try")
    title_part: CopyPart | None = None
    body_part: CopyPart | None = None
    try_part: CopyPart | None = None

    model_config = ConfigDict(populate_by_name=True)


class SoulLoveGuidanceSectionOut(BaseModel):
    title: str
    body: str
    try_: str = Field(alias="try")
    voice: str | None = None
    title_part: CopyPart | None = None
    body_part: CopyPart | None = None
    try_part: CopyPart | None = None
    voice_part: CopyPart | None = None

    model_config = ConfigDict(populate_by_name=True)


class SoulPartnerOverviewOut(BaseModel):
    hook: str
    the_current: str
    how_you_love: str
    how_they_love: str
    what_this_asks: str
    tender_spots: str
    try_this: str
    # Legacy aliases (same strings as the_current / what_this_asks / tender_spots).
    core_dynamic: str
    mutual_growth: str
    relationship_challenges: str
    hook_part: CopyPart | None = None
    the_current_part: CopyPart | None = None
    how_you_love_part: CopyPart | None = None
    how_they_love_part: CopyPart | None = None
    what_this_asks_part: CopyPart | None = None
    tender_spots_part: CopyPart | None = None
    try_this_part: CopyPart | None = None
    core_dynamic_part: CopyPart | None = None
    mutual_growth_part: CopyPart | None = None
    relationship_challenges_part: CopyPart | None = None
    # Love dynamics (partner role), nested on the overview hero object.
    harmonies: list[SoulLoveGuidanceItemOut] = Field(default_factory=list)
    frictions: list[SoulLoveGuidanceItemOut] = Field(default_factory=list)
    how_you_decide: SoulLoveGuidanceSectionOut | None = None
    how_you_communicate: SoulLoveGuidanceSectionOut | None = None
    when_you_clash: SoulLoveGuidanceSectionOut | None = None


class SoulSyncOut(BaseModel):
    self: SoulPersonOut
    friend: SoulPersonOut
    context: str
    playbook: SoulPlaybookOut
    signature: SoulSignatureOut
    secondary_signature: SoulSignatureOut | None = None
    badges: list[SoulBadgeOut] = Field(default_factory=list)
    spectrums: list[SoulSpectrumOut] = Field(default_factory=list)
    cards: list[SoulCardOut] = Field(default_factory=list)
    channel_roles: dict[str, list[dict[str, Any]]] = Field(default_factory=dict)
    split_bridges: list[dict[str, Any]] = Field(default_factory=list)
    friend_split_bridges: list[dict[str, Any]] = Field(default_factory=list)
    conditioning_strip: list[dict[str, Any]] = Field(default_factory=list)
    composite: SoulCompositeOut
    disclaimer: str = ""
    disclaimer_part: CopyPart | None = None
    partner_overview: SoulPartnerOverviewOut | None = None


# --- Admin User Insights -------------------------------------------------------


class AdminNewUserBrief(BaseModel):
    id: int
    display_name: str = ""
    username: str | None = None
    email: str
    created_at: UtcDatetime


class AdminSignupBannerItem(BaseModel):
    user_id: int | None = None
    display_name: str = ""
    email: str = ""
    created_at: UtcDatetime
    source: str = "signup_event"
    platform: str | None = None
    app_version: str | None = None
    web_version: str | None = None


class AdminFunnelStepOut(BaseModel):
    key: str
    label: str
    count: int
    dropoff: int | None = None
    pct: float | None = None


class AdminFunnelOut(BaseModel):
    period_days: int
    steps: list[AdminFunnelStepOut] = Field(default_factory=list)


class AdminOverviewHealthOut(BaseModel):
    unique_logins_today: int = 0
    new_today: int = 0
    today_active_users: int = 0
    today_page_view_users: int = 0
    today_engagement_pct: float | None = None


class AdminLiteracyVariantOut(BaseModel):
    opens: int = 0
    got_it: int = 0
    got_it_rate: float | None = None
    jumps: int = 0


class AdminLiteracyStatsOut(BaseModel):
    opens: int = 0
    got_it: int = 0
    jumps: int = 0
    got_it_rate: float | None = None
    by_variant: dict[str, AdminLiteracyVariantOut] = Field(default_factory=dict)


class AdminFounderSignalsOut(BaseModel):
    outdated_builds: int = 0
    no_chart: int = 0
    quiet_over_7d: int = 0


class AdminPlatformSplitOut(BaseModel):
    key: str
    label: str
    count: int = 0
    pct: float = 0.0
    active_7d: int = 0
    behind_count: int = 0


class AdminVersionRowOut(BaseModel):
    platform: str
    app_version: str | None = None
    web_version: str | None = None
    status: str = "unknown"
    users: int = 0
    last_seen_at: UtcDatetime | None = None


class AdminBreakdownItemOut(BaseModel):
    key: str
    label: str
    count: int = 0
    pct: float = 0.0


class AdminPlatformsOut(BaseModel):
    total_accounts: int = 0
    behind_total: int = 0
    not_seen_count: int = 0
    benchmarks: dict[str, str | None] = Field(default_factory=dict)
    splits: list[AdminPlatformSplitOut] = Field(default_factory=list)
    versions: list[AdminVersionRowOut] = Field(default_factory=list)
    languages: list[AdminBreakdownItemOut] = Field(default_factory=list)
    auth_providers: list[AdminBreakdownItemOut] = Field(default_factory=list)
    timezones: list[AdminBreakdownItemOut] = Field(default_factory=list)


class AdminMoveQualityOut(BaseModel):
    completion_rate_pct: float | None = None
    completed_users: int = 0
    repeat_movers: int = 0
    landed_count: int = 0
    missed_count: int = 0
    landed_pct: float | None = None
    missed_pct: float | None = None


class AdminTabAdoptionOut(BaseModel):
    key: str
    label: str
    active_users: int = 0
    pct_of_active: float = 0.0
    avg_visits: float = 0.0


class AdminHdTypeItemOut(BaseModel):
    name: str
    count: int = 0
    pct: float = 0.0


class AdminHdTypeMixOut(BaseModel):
    items: list[AdminHdTypeItemOut] = Field(default_factory=list)
    total_natal_charts: int = 0
    unknown_birth_time_count: int = 0
    unknown_birth_time_pct: float | None = None


class AdminFeatureAdoptionOut(BaseModel):
    activated_users: int = 0
    saved_people_pct: float | None = None
    avg_saved_people: float = 0.0
    partner_tagged_pct: float | None = None
    partner_tagged_count: int = 0
    active_kit_pct: float | None = None
    avg_kit_items: float = 0.0


class AdminMailHealthOut(BaseModel):
    status: Literal["ready", "warning", "unconfigured"] = "unconfigured"
    configured: bool = False
    from_domain: str = ""
    frontend_base_url: str = ""
    warnings: list[str] = Field(default_factory=list)
    sent_7d: int = 0
    failed_7d: int = 0
    last_failure_at: UtcDatetime | None = None
    last_failure_status: int | None = None
    last_failure_reason: str | None = None


class UsageClientErrorIn(BaseModel):
    source: str = Field(default="window_error", max_length=32)
    message: str = Field(..., min_length=1, max_length=300)
    route: str | None = Field(default=None, max_length=200)
    digest: str | None = Field(default=None, max_length=64)


class AdminClientErrorGroupOut(BaseModel):
    route: str = "/"
    message: str
    source: str = "window_error"
    platform: str = "unknown"
    app_version: str | None = None
    count: int = 1
    last_seen_at: UtcDatetime | None = None


class AdminClientErrorHealthOut(BaseModel):
    total_7d: int = 0
    total_24h: int = 0
    by_platform: dict[str, int] = Field(default_factory=dict)
    last_error_at: UtcDatetime | None = None
    top_errors: list[AdminClientErrorGroupOut] = Field(default_factory=list)


class AdminOverviewPulseOut(BaseModel):
    new_today_count: int
    new_today: list[AdminNewUserBrief]
    new_this_week: int
    new_last_week: int
    week_spark_delta: int
    total_accounts: int
    total_accounts_including_seed: int
    signups_last_24h: list[AdminSignupBannerItem]
    health: AdminOverviewHealthOut = Field(default_factory=AdminOverviewHealthOut)
    funnel_7: AdminFunnelOut | None = None
    funnel_30: AdminFunnelOut | None = None
    pro_count: int = 0
    free_count: int = 0
    dau_today: int = 0
    wau: int = 0
    stickiness_pct: float | None = None
    today_moves_done: int = 0
    today_moves_landed_pct: float | None = None
    signals: AdminFounderSignalsOut = Field(default_factory=AdminFounderSignalsOut)
    platform_mix: list[AdminPlatformSplitOut] = Field(default_factory=list)
    mail_health: AdminMailHealthOut | None = None
    client_errors: AdminClientErrorHealthOut | None = None


class AdminSoulLinkStatsOut(BaseModel):
    invites_created: int = 0
    previews_total: int = 0
    previews_guest: int = 0
    previews_signed_in: int = 0
    accepts: int = 0
    approvals: int = 0
    preview_to_accept_pct: float | None = None
    active_invites: int = 0
    paused_invites: int = 0
    connected_pairs: int = 0
    pending_pairs: int = 0
    ignored_pairs: int = 0
    unique_sharers: int = 0
    unique_connected_users: int = 0


class AdminInsightsOut(BaseModel):
    period_days: int
    active_users: int
    new_users: int
    avg_logins_per_active: float
    median_days_since_last_login: float | None = None
    activation_pct: float | None = None
    activation_count: int = 0
    today_engagement_pct: float | None = None
    avg_page_visits_per_active: dict[str, float] = Field(default_factory=dict)
    avg_charts_per_active: float = 0.0
    avg_protocols_per_active: float = 0.0
    return_d1_pct: float | None = None
    return_d7_pct: float | None = None
    literacy: AdminLiteracyStatsOut = Field(default_factory=AdminLiteracyStatsOut)
    dau_wau_stickiness_pct: float | None = None
    median_days_since_last_seen: float | None = None
    move_quality: AdminMoveQualityOut = Field(default_factory=AdminMoveQualityOut)
    tab_adoption: list[AdminTabAdoptionOut] = Field(default_factory=list)
    hd_type_mix: AdminHdTypeMixOut = Field(default_factory=AdminHdTypeMixOut)
    feature_adoption: AdminFeatureAdoptionOut = Field(default_factory=AdminFeatureAdoptionOut)
    soul_links: AdminSoulLinkStatsOut = Field(default_factory=AdminSoulLinkStatsOut)


class AdminUserListItem(BaseModel):
    id: int
    email: str
    username: str | None = None
    display_name: str = ""
    first_name: str | None = None
    created_at: UtcDatetime | None = None
    last_login_at: UtcDatetime | None = None
    login_count: int = 0
    subscription_tier: str = "free"
    biohacking_enabled: bool = False
    biohacking_unlocked: bool = False
    beta_full_access: bool = False
    has_me_natal: bool = False
    saved_people_count: int = 0
    last_active_at: UtcDatetime | None = None
    last_platform: str | None = None
    last_app_version: str | None = None
    last_web_version: str | None = None
    last_seen_at: UtcDatetime | None = None
    version_status: str = "unknown"
    preferred_locale: str | None = None
    preferred_timezone: str | None = None
    is_seed_or_dev: bool = False


class AdminUsersPage(BaseModel):
    total: int
    items: list[AdminUserListItem]


class AdminUserDetailOut(BaseModel):
    id: int
    email: str
    username: str | None = None
    display_name: str = ""
    first_name: str | None = None
    created_at: UtcDatetime | None = None
    auth_provider: str = "password"
    subscription_tier: str = "free"
    biohacking_enabled: bool = False
    biohacking_unlocked: bool = False
    beta_full_access: bool = False
    login_count: int = 0
    first_login_at: UtcDatetime | None = None
    last_login_at: UtcDatetime | None = None
    days_since_last_login: float | None = None
    has_me_natal: bool = False
    people_count: int = 0
    partner_tagged: bool = False
    soul_invite_status: str | None = None
    linked_soul_count: int = 0
    pending_soul_requests: int = 0
    charts_generated: int = 0
    protocols_generated: int = 0
    page_views: dict[str, int] = Field(default_factory=dict)
    recent_events: list[UsageEventOut] = Field(default_factory=list)
    kit_items_active: int = 0
    move_completions: int = 0
    move_landed_count: int = 0
    move_missed_count: int = 0
    last_platform: str | None = None
    last_app_version: str | None = None
    last_web_version: str | None = None
    last_seen_at: UtcDatetime | None = None
    version_status: str = "unknown"
    preferred_locale: str | None = None
    preferred_timezone: str | None = None
    is_seed_or_dev: bool = False


class SavedChartOut(BaseModel):
    id: int
    label: str
    slot_kind: str = "self"
    role: str = "self"
    birth_date: str
    birth_time: str
    time_unknown: bool = False
    birth_city: str
    lat: float
    lon: float
    timezone: str | None = None
    type: str | None = None
    profile: str | None = None
    authority: str | None = None
    strategy: str | None = None
    chart: dict[str, Any]


class ChartRenameOut(BaseModel):
    id: int
    label: str
    slot_kind: str = "self"
    role: str = "self"


class ChartDeleteOut(BaseModel):
    ok: bool = True
    id: int


class InventoryItemOut(BaseModel):
    id: int
    name: str
    notes: str = ""
    is_usual: bool = False
    usual_when: str | None = None
    usual_days: list[str] | None = None


class InventoryCreateOut(BaseModel):
    id: int
    name: str
    active: bool = True
    is_usual: bool = False
    usual_when: str | None = None
    usual_days: list[str] | None = None
    duplicate: bool = False


class InventoryDeleteOut(BaseModel):
    ok: bool = True
    id: int


class ProtocolEntitlementOut(BaseModel):
    subscription_tier: str
    biohacking_enabled: bool
    biohacking_unlocked: bool


class ProtocolResponseOut(BaseModel):
    entitlement: ProtocolEntitlementOut
    overlay: dict[str, Any] | None = None
    indication: TodayIndication | None = None
    protocol: dict[str, Any]


class MindStyleAxesOut(BaseModel):
    ei: str | None = None
    sn: str | None = None
    tf: str | None = None
    jp: str | None = None


class MindStyleSpectrumOut(BaseModel):
    ei: int | None = None
    sn: int | None = None
    tf: int | None = None
    jp: int | None = None


class MindStyleStateOut(BaseModel):
    status: str
    letters: str | None = None
    axes: MindStyleAxesOut | None = None
    source: str | None = None
    spectrum: MindStyleSpectrumOut | None = None
    updated_at: str | None = None


class MindStyleDeleteOut(BaseModel):
    ok: bool = True


class SoulInviteOut(BaseModel):
    code: str
    status: Literal["active", "paused"] = "active"
    display_name: str
    has_first_name: bool = False
    self_chart_ready: bool = False
    type: str | None = None
    profile: str | None = None


class SoulInvitePatchIn(BaseModel):
    status: Literal["active", "paused"] | None = None
    reset: bool = False
    first_name: str | None = Field(None, max_length=64)


class SoulInvitePublicOut(BaseModel):
    code: str
    status: Literal["active", "paused"] = "active"
    sender_name: str
    sender_type: str | None = None
    sender_profile: str | None = None
    is_self: bool = False
    already_connected: bool = False
    existing_connection_id: int | None = None
    existing_virtual_chart_id: int | None = None


class SoulInvitePreviewIn(BaseModel):
    use_my_chart: bool = False
    birth_date: str | None = Field(None, max_length=32)
    birth_time: str | None = Field(None, max_length=32)
    birth_city: str | None = Field(None, max_length=255)
    lat: float | None = None
    lon: float | None = None
    time_unknown: bool = False
    guest_name: str | None = Field(None, max_length=64)


class SoulInvitePositiveHighlightOut(BaseModel):
    kind: Literal["spark", "bedrock", "center", "signature"]
    channel_id: str | None = None
    channel_name: str | None = None
    gates: list[int] = Field(default_factory=list)
    center: str | None = None
    title: str
    body: str


class SoulInvitePreviewOut(BaseModel):
    code: str
    sender: SoulPersonOut
    guest: SoulPersonOut
    signature: SoulSignatureOut
    spectrums: list[SoulSpectrumOut]
    positive_highlight: SoulInvitePositiveHighlightOut
    time_unknown: bool = False
    already_connected: bool = False
    existing_connection_id: int | None = None
    existing_virtual_chart_id: int | None = None


class SoulInviteAcceptOut(BaseModel):
    ok: bool = True
    connection_id: int
    virtual_chart_id: int
    status: Literal["pending", "accepted"]
    already_connected: bool = False
    sender_name: str


class SoulLinkedPersonOut(BaseModel):
    id: int
    connection_id: int
    label: str
    slot_kind: Literal["friend"] = "friend"
    role: Literal["person", "partner"] = "person"
    source: Literal["linked"] = "linked"
    birth_date: str | None = None
    birth_time: str | None = None
    time_unknown: bool = False
    birth_city: str | None = None
    lat: float | None = None
    lon: float | None = None
    timezone: str | None = None
    type: str | None = None
    profile: str | None = None
    authority: str | None = None
    strategy: str | None = None
    chart: dict[str, Any]


class SoulPendingConnectionOut(BaseModel):
    connection_id: int
    name: str
    type: str | None = None
    profile: str | None = None
    created_at: UtcDatetime | None = None


class SoulConnectionsListOut(BaseModel):
    connected: list[SoulLinkedPersonOut]
    pending: list[SoulPendingConnectionOut]


class SoulConnectionRespondIn(BaseModel):
    action: Literal["approve", "ignore"]


class SoulConnectionRespondOut(BaseModel):
    ok: bool = True
    connection_id: int
    status: Literal["accepted", "ignored"]
    virtual_chart_id: int | None = None


class SoulConnectionRolePatchIn(BaseModel):
    role: Literal["person", "partner"]


class SoulConnectionRolePatchOut(BaseModel):
    ok: bool = True
    connection_id: int
    role: Literal["person", "partner"]


class SoulConnectionDeleteOut(BaseModel):
    ok: bool = True
    connection_id: int

