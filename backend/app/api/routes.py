from __future__ import annotations

from datetime import date, datetime, timedelta
import logging
import re
import secrets
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import anyio
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Query, Request, Response
from sqlalchemy import and_, exists, func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, aliased

from ..biohack import build_protocol, maybe_synthesize
from ..biohack.usual_days import (
    USUAL_DAYS_NOT_USUAL,
    UsualDaysError,
    normalize_usual_days,
    timed_lead_excluded_names,
    usual_days_out,
    usual_kit_facts,
)
from ..checkin import derive_today_indication
from ..checkin.hd_fact import FACT_ITEM_PREFIX, fact_label_for_key
from ..checkin.novelty import (
    completion_counts_for_novelty,
    compute_upcoming_horizon,
    gate_line,
    hkt_bucket_instant,
    hkt_today,
)
from ..checkin.patterns import build_experiment_patterns
from ..checkin.recall import RECALL_KIND, build_reflection_recall
from ..checkin.prescription import RECENT_MOVE_WINDOW_DAYS
import copy
from ..database import _is_postgres, get_db
from ..time_utils import utcnow_naive
from ..geocode import geocode_city_async, list_seed_cities, suggest_cities_async
from ..hd.chart import (
    _calculate_transits_ro,
    calculate_chart,
    daily_overlay_weather,
    overlay_transits,
    present_chart,
)
from ..hd.bridged_windows import annotate_bridged_channel_windows
from ..hd.soul_sync import CONTEXT_IDS, compute_soul_sync
from ..models import (
    AuthSession,
    NatalChart,
    PasswordResetToken,
    ProtocolCompletion,
    SoulConnection,
    SoulInvite,
    SupplementInventory,
    UsageEvent,
    User,
    UserBiometricsDaily,
    UserDailyIntention,
    UserMindStyle,
    WeeklyProtocol,
)
from ..session_auth import (
    GENERIC_AUTH_ERROR,
    GENERIC_RESET_OK,
    create_password_reset_token,
    create_session,
    consume_password_reset_token,
    get_current_user,
    get_optional_user,
    invalidate_password_reset_tokens_for_user,
    rate_limit,
    require_self,
    revoke_all_sessions_for_user,
    revoke_session,
    bearer_from_header,
)
from ..mail import send_password_reset_email
from ..config import get_settings
from ..auth import hash_password, validate_new_password, verify_password, verify_password_constant_time

logger = logging.getLogger(__name__)
from ..client_telemetry import client_meta_fields, extract_client_info, touch_user_client
from ..usage import (
    backfill_usage_from_history,
    compute_admin_platforms,
    compute_insights,
    get_admin_user_detail,
    hkt_today_date,
    list_admin_users,
    list_usage_events,
    overview_new_user_pulse,
    record_client_error,
    record_literacy_event,
    record_page_view,
    record_usage_event,
    require_admin_user,
    stats_daily,
    stats_monthly,
    stats_weekly,
    touch_last_login,
)
from ..schemas import (
    BirthDataIn,
    ChartDeleteOut,
    ChartLabelPatch,
    ChartRenameOut,
    ChartResponse,
    DailyIntentionIn,
    DailyIntentionOut,
    GeocodeOut,
    GeocodeSuggestOut,
    InventoryCreateOut,
    InventoryDeleteOut,
    InventoryItemIn,
    InventoryItemOut,
    InventoryItemPatch,
    LoginIn,
    ExperimentPatternsOut,
    ProtocolCompletionIn,
    ProtocolCompletionOut,
    TodayIndication,
    ProtocolCompletionsOut,
    ProtocolRequest,
    ProtocolResponseOut,
    SavedChartOut,
    TelemetryIn,
    TransitResponse,
    UpcomingSkyResponse,
    PageViewIn,
    LiteracyEventIn,
    UsageClientErrorIn,
    UsageEventsPage,
    UsageStatsDay,
    UsageStatsMonth,
    UsageStatsWeek,
    AdminOverviewPulseOut,
    AdminInsightsOut,
    AdminPlatformsOut,
    AdminUsersPage,
    AdminUserDetailOut,
    SoulConnectionDeleteOut,
    SoulConnectionRespondIn,
    SoulConnectionRespondOut,
    SoulConnectionRolePatchIn,
    SoulConnectionRolePatchOut,
    SoulConnectionsListOut,
    SoulInviteAcceptOut,
    SoulInviteOut,
    SoulInvitePatchIn,
    SoulInvitePreviewIn,
    SoulInvitePreviewOut,
    SoulInvitePublicOut,
    SoulLinkedPersonOut,
    SoulPendingConnectionOut,
    SoulSyncIn,
    SoulSyncOut,
    UserCreate,
    UserOut,
    UserSettingsPatch,
    AuthSessionOut,
    RegisterIn,
    ForgotPasswordIn,
    ResetPasswordIn,
    ChangePasswordIn,
    DeleteAccountIn,
    MessageOut,
)

MAX_CHARTS_PER_USER = 10
MAX_INVENTORY_ITEMS_PER_USER = 100


def _user_has_biohacking(user: User) -> bool:
    from ..entitlements import user_has_biohacking

    return user_has_biohacking(user)


router = APIRouter()


# Documented default when time_unknown is true: local noon in the birth-city timezone.
UNKNOWN_BIRTH_TIME = "12:00:00"


def _resolved_birth_time(data: BirthDataIn) -> str:
    """Noon when time is unknown; omitted/blank time without the flag is a validation error."""
    if data.time_unknown:
        return UNKNOWN_BIRTH_TIME
    raw = (data.birth_time or "").strip()
    if not raw:
        raise HTTPException(status_code=422, detail="Enter a birth time.")
    return raw


def _memoized_sky_calcs(natal: dict | None):
    """Per-request memoized read-only transit/overlay callables shared across walks."""
    t_memo: dict[datetime, dict] = {}
    o_memo: dict[str, dict] = {}

    def calc_t(when: datetime) -> dict:
        cached = t_memo.get(when)
        if cached is not None:
            return cached
        res = _calculate_transits_ro(when)
        t_memo[when] = res
        return res

    def calc_o(n: dict, tr: dict) -> dict:
        key_dt = tr.get("at_utc")
        if n is natal and isinstance(key_dt, str):
            # Reuse overlay for the exact same natal dict and UTC instant within this request.
            cached = o_memo.get(key_dt)
            if cached is not None:
                return cached
            res = overlay_transits(n, tr)
            o_memo[key_dt] = res
            return res
        return overlay_transits(n, tr)

    return calc_t, calc_o


def _parse_birth(birth_date: str, birth_time: str) -> tuple[int, int, int, int, int, int]:
    try:
        y, m, d = (int(x) for x in birth_date.strip().split("-"))
        if not (1800 <= y <= 2100):
            raise ValueError("Birth year out of range")
        date(y, m, d)
        parts = birth_time.strip().split(":")
        if len(parts) not in (2, 3):
            raise ValueError("Birth time format invalid")
        hour = int(parts[0])
        minute = int(parts[1])
        second = int(parts[2]) if len(parts) == 3 else 0
        if not (0 <= hour <= 23 and 0 <= minute <= 59 and 0 <= second <= 59):
            raise ValueError("Birth time out of range")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Invalid birth date or time.") from exc
    return y, m, d, hour, minute, second


@router.get("/health")
def health():
    return {"status": "ok", "service": "baseline"}



@router.post("/auth/login", response_model=AuthSessionOut)
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    """Email or username + password → opaque bearer session."""
    rate_limit("login", limit=20, window_sec=300, request=request)
    ident = body.username.strip()
    if ident:
        rate_limit(f"login-acct:{ident.lower()}", limit=15, window_sec=300, request=request)
    user = None
    if "@" in ident:
        user = (
            db.query(User)
            .filter(func.lower(User.email) == ident.lower())
            .first()
        )
    if user is None:
        user = db.query(User).filter(User.username == ident).first()
    if user is None:
        user = (
            db.query(User)
            .filter(func.lower(User.username) == ident.lower())
            .first()
        )
    pw_ok = verify_password_constant_time(body.password, user.password_hash if user else None)
    if user is None or not pw_ok:
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    token = create_session(db, user)
    touch_last_login(db, user)
    db.commit()
    client_info = extract_client_info(request)
    touch_user_client(db, user, client_info, force=True)
    record_usage_event(user=user, event_type="login", metadata=client_meta_fields(client_info) or None)
    return AuthSessionOut(access_token=token, user=UserOut.model_validate(user))


_RESERVED_EMAIL_DOMAINS = frozenset({"localhost", "local", "invalid", "example", "test"})
_RESERVED_EMAIL_SUFFIXES = (".local", ".invalid", ".example", ".test")


_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


def _is_disallowed_email_domain(email: str) -> bool:
    if not _EMAIL_RE.match(email):
        return True
    domain = email.split("@", 1)[-1].strip().lower()
    if not domain or "." not in domain:
        return True
    if domain in _RESERVED_EMAIL_DOMAINS:
        return True
    return domain.endswith(_RESERVED_EMAIL_SUFFIXES)


@router.post("/auth/register", response_model=AuthSessionOut)
def register(body: RegisterIn, request: Request, db: Session = Depends(get_db)):
    """Create a password account. Stored tier is always free; caller cannot pick a tier."""
    rate_limit("register", limit=10, window_sec=600, request=request)
    email = body.email.strip().lower()
    if _is_disallowed_email_domain(email):
        raise HTTPException(400, "Enter a valid email address.")
    pw_err = validate_new_password(body.password)
    if pw_err:
        raise HTTPException(400, pw_err)
    first = (body.first_name or "").strip() or None
    if first and len(first) > 64:
        raise HTTPException(400, "first_name must be at most 64 characters")
    pref_locale = (
        _validate_preferred_locale(body.preferred_locale)
        if body.preferred_locale is not None
        else None
    )
    existing = db.query(User).filter(func.lower(User.email) == email).first()
    if existing:
        # Spend dummy bcrypt work so timing matches new-account creation.
        verify_password_constant_time(body.password, None)
        # Generic, do not reveal that the email exists
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    display = first or email.split("@")[0]
    user = User(
        email=email,
        display_name=display,
        first_name=first,
        preferred_locale=pref_locale,
        auth_provider="password",
        subscription_tier="free",
        biohacking_enabled=False,
        is_admin=False,
        password_hash=hash_password(body.password),
        username=None,
    )
    db.add(user)
    try:
        db.flush()
        token = create_session(db, user, commit=False)
        touch_last_login(db, user)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    db.refresh(user)
    client_info = extract_client_info(request)
    touch_user_client(db, user, client_info, force=True)
    meta = client_meta_fields(client_info) or None
    record_usage_event(user=user, event_type="signup", metadata=meta)
    record_usage_event(user=user, event_type="login", metadata=meta)
    return AuthSessionOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/logout", response_model=MessageOut)
def logout(
    request: Request,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    rate_limit("logout", limit=30, window_sec=60, request=request)
    revoke_session(db, bearer_from_header(authorization))
    return MessageOut(message="Signed out")


@router.get("/auth/me", response_model=UserOut)
def auth_me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.post("/auth/forgot-password", response_model=MessageOut)
def forgot_password(
    body: ForgotPasswordIn,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    rate_limit("forgot", limit=10, window_sec=600, request=request)
    email = body.email.strip().lower()
    if email:
        rate_limit(f"forgot-acct:{email}", limit=3, window_sec=3600, request=request)
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if user and user.password_hash:
        raw = create_password_reset_token(db, user)
        settings = get_settings()
        base = (settings.frontend_base_url or "").rstrip("/") or "http://localhost:3000"
        reset_url = f"{base}/reset-password?token={raw}"
        background_tasks.add_task(
            send_password_reset_email,
            to_email=user.email,
            reset_url=reset_url,
            locale=user.preferred_locale or "en",
        )
    return MessageOut(message=GENERIC_RESET_OK)


@router.post("/auth/reset-password", response_model=AuthSessionOut)
def reset_password(body: ResetPasswordIn, request: Request, db: Session = Depends(get_db)):
    """Consume one-time token, set password, start a signed session (go home)."""
    rate_limit("reset", limit=10, window_sec=600, request=request)
    pw_err = validate_new_password(body.password)
    if pw_err:
        raise HTTPException(400, pw_err)
    user = consume_password_reset_token(db, body.token.strip(), commit=False)
    if not user:
        raise HTTPException(400, "This reset link expired. Request a new one.")
    user.password_hash = hash_password(body.password)
    user.auth_provider = "password"
    invalidate_password_reset_tokens_for_user(db, user.id, commit=False)
    revoke_all_sessions_for_user(db, user.id, commit=False)
    token = create_session(db, user, commit=False)
    touch_last_login(db, user)
    db.commit()
    db.refresh(user)
    client_info = extract_client_info(request)
    touch_user_client(db, user, client_info, force=True)
    record_usage_event(user=user, event_type="login", metadata=client_meta_fields(client_info) or None)
    return AuthSessionOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/change-password", response_model=AuthSessionOut)
def change_password(
    body: ChangePasswordIn,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Change the current user's password, revoke every session, and issue a new one."""
    rate_limit("change-password", limit=10, window_sec=600, request=request)
    pw_err = validate_new_password(body.new_password)
    if pw_err:
        raise HTTPException(400, pw_err)
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    if verify_password(body.new_password, user.password_hash):
        raise HTTPException(400, "Choose a different password.")
    user.password_hash = hash_password(body.new_password)
    user.auth_provider = "password"
    invalidate_password_reset_tokens_for_user(db, user.id, commit=False)
    revoke_all_sessions_for_user(db, user.id, commit=False)
    token = create_session(db, user, commit=False)
    touch_last_login(db, user)
    db.commit()
    db.refresh(user)
    return AuthSessionOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/delete-account", response_model=MessageOut)
def delete_account(
    body: DeleteAccountIn,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Hard-delete the current user's account and every user-owned row."""
    rate_limit("delete-account", limit=5, window_sec=600, request=request)
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    confirmation = (body.confirmation_email or "").strip()
    if confirmation.lower() != (user.email or "").strip().lower():
        raise HTTPException(400, "Type your account email to confirm.")

    uid = user.id
    email = user.email
    db.query(ProtocolCompletion).filter(ProtocolCompletion.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(NatalChart).filter(NatalChart.user_id == uid).delete(synchronize_session=False)
    db.query(SupplementInventory).filter(SupplementInventory.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(WeeklyProtocol).filter(WeeklyProtocol.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(UserBiometricsDaily).filter(UserBiometricsDaily.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(UserDailyIntention).filter(UserDailyIntention.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(UserMindStyle).filter(UserMindStyle.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(AuthSession).filter(AuthSession.user_id == uid).delete(synchronize_session=False)
    db.query(PasswordResetToken).filter(PasswordResetToken.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(SoulInvite).filter(SoulInvite.user_id == uid).delete(
        synchronize_session=False
    )
    db.query(SoulConnection).filter(
        or_(
            SoulConnection.requester_user_id == uid,
            SoulConnection.recipient_user_id == uid,
        )
    ).delete(synchronize_session=False)
    db.query(UsageEvent).filter(
        (UsageEvent.user_id == uid) | (func.lower(UsageEvent.email) == email.lower())
    ).delete(synchronize_session=False)
    db.delete(user)
    db.commit()
    return MessageOut(message="Account deleted")


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Admin-only user list (was public, locked for signup beta)."""
    if not bool(getattr(user, "is_admin", False)):
        raise HTTPException(403, "Admin only")
    return db.query(User).order_by(User.id).all()


@router.post("/users", response_model=UserOut)
def create_user_legacy(_: UserCreate, db: Session = Depends(get_db)):
    """Locked, use POST /auth/register. Caller must not pick tier."""
    raise HTTPException(403, "Use POST /auth/register to create an account")


@router.patch("/users/{user_id}/tier", response_model=UserOut)
def set_tier(
    user_id: int,
    tier: str = Query(...),
    actor_user_id: int = Query(..., description="Acting admin user id"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Admin-only plan switch. Allowlisted admin may change any person's Free or Pro plan."""
    require_self(current, actor_user_id)
    require_admin_user(db, actor_user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if tier not in ("free", "biohacker_pro"):
        raise HTTPException(400, "tier must be free|biohacker_pro")
    user.subscription_tier = tier
    user.biohacking_enabled = tier == "biohacker_pro"
    db.commit()
    db.refresh(user)
    return user




SUPPORTED_LOCALES = frozenset({"en", "nl", "de", "fr", "es"})


def _validate_preferred_locale(locale: str | None) -> str | None:
    """Return normalised locale code, or None when cleared. Reject unknown codes."""
    if locale is None:
        return None
    cleaned = locale.strip().lower().replace("_", "-")
    if not cleaned:
        return None
    # Accept bare language tags only for v1 (en, nl, de, fr, es).
    primary = cleaned.split("-", 1)[0]
    if primary not in SUPPORTED_LOCALES:
        raise HTTPException(
            400,
            f"Invalid preferred_locale: {locale!r}. Allowed: {', '.join(sorted(SUPPORTED_LOCALES))}",
        )
    return primary


def _validate_iana_timezone(tz: str | None) -> str | None:
    """Return stripped IANA name, or None when cleared. Reject unknown zones."""
    if tz is None:
        return None
    cleaned = tz.strip()
    if not cleaned:
        return None
    try:
        ZoneInfo(cleaned)
    except ZoneInfoNotFoundError as e:
        raise HTTPException(400, f"Invalid IANA timezone: {cleaned}") from e
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"Invalid IANA timezone: {cleaned}") from e
    return cleaned



def _account_tz_name(user: User | None) -> str:
    """Preferred IANA timezone, falling back to Asia/Hong_Kong when null or invalid."""
    tz_name = (getattr(user, "preferred_timezone", None) or "").strip() or "Asia/Hong_Kong"
    try:
        ZoneInfo(tz_name)
        return tz_name
    except Exception:
        return "Asia/Hong_Kong"


def _account_today(user: User | None) -> date:
    """Unified Baseline day for Move, Protocols, and completions (flips at 04:00 in account TZ)."""
    return hkt_today(_account_tz_name(user))


def _move_selection_context(
    db: Session,
    *,
    user_id: int | None,
    natal_chart_id: int | None,
    completion_day: date,
    novelty_day: date,
    tz_name: str,
) -> tuple[list[dict], list[str], list[str]]:
    """This person's served Moves, facts, and kit, plus other accounts' recent Move labels.

    Personal rows are read on the unified 04:00 Baseline day so a midnight flip
    does not split content and checkmarks. Other accounts' labels cover the same recent
    window the reprint check uses, so a person is not handed a generic line
    someone else was served in the last few days. Ignored Moves stay in history
    for Pro down-ranking.
    """
    history: list[dict] = []
    avoid: list[str] = []
    avoid_today: list[str] = []
    if user_id is not None and natal_chart_id is not None:
        hist_from = novelty_day - timedelta(days=21)
        hist_rows = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user_id,
                ProtocolCompletion.chart_id == natal_chart_id,
                ProtocolCompletion.day >= hist_from,
                ProtocolCompletion.day <= novelty_day,
                or_(
                    ProtocolCompletion.item_id.like("today-move:%"),
                    ProtocolCompletion.item_id.like("today-fact:%"),
                    ProtocolCompletion.item_id.like("today-kit:%"),
                ),
            )
            .all()
        )
        history = [
            {
                "item_id": r.item_id,
                "done": bool(r.done),
                "day": r.day.isoformat(),
                "label": (r.label or "").strip(),
                "kind": r.kind,
            }
            for r in hist_rows
            if completion_counts_for_novelty(r.day, r.updated_at, novelty_day, tz_name)
        ]
    if user_id is not None:
        others = (
            db.query(
                ProtocolCompletion.day,
                ProtocolCompletion.label,
                ProtocolCompletion.updated_at,
            )
            .filter(
                ProtocolCompletion.day >= completion_day - timedelta(days=RECENT_MOVE_WINDOW_DAYS),
                ProtocolCompletion.day <= completion_day,
                ProtocolCompletion.kind == "move",
                ProtocolCompletion.user_id != user_id,
            )
            .order_by(ProtocolCompletion.day.desc(), ProtocolCompletion.id.desc())
            .limit(200)
            .all()
        )
        counted = [
            (r_day, r_label)
            for r_day, r_label, _r_updated in others
            if r_day is not None and r_day <= novelty_day
        ]
        avoid = [str(lbl or "").strip() for _d, lbl in counted if (lbl or "").strip()]
        avoid_today = [
            str(lbl or "").strip()
            for d, lbl in counted
            if d == novelty_day and (lbl or "").strip()
        ]
    return history, avoid, avoid_today


def _fact_progression_context(
    db: Session,
    *,
    user_id: int | None,
    natal_chart_id: int | None,
    novelty_day: date,
    tz_name: str,
) -> tuple[list[dict], int]:
    """All-time served Daily HD Note rows and login count for curriculum progression."""
    if user_id is None:
        return [], 0
    login_count = int(
        db.query(func.count(UsageEvent.id))
        .filter(UsageEvent.user_id == user_id, UsageEvent.event_type == "login")
        .scalar()
        or 0
    )
    if natal_chart_id is None:
        return [], login_count
    rows = (
        db.query(ProtocolCompletion)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == natal_chart_id,
            ProtocolCompletion.day <= novelty_day,
            ProtocolCompletion.item_id.like("today-fact:%"),
        )
        .order_by(ProtocolCompletion.day.desc(), ProtocolCompletion.id.desc())
        .limit(400)
        .all()
    )
    fact_history = [
        {
            "item_id": r.item_id,
            "done": bool(r.done),
            "day": r.day.isoformat(),
            "label": (r.label or "").strip(),
            "kind": r.kind,
        }
        for r in rows
        if completion_counts_for_novelty(r.day, r.updated_at, novelty_day, tz_name)
    ]
    return fact_history, login_count


def _done_kit_pick_ids(
    db: Session,
    *,
    user_id: int | None,
    natal_chart_id: int | None,
    novelty_day: date,
    tz_name: str,
) -> set[str]:
    """Kit item ids already served on this novelty day (ticked or offered).

    A ticked row still pins today. An offered row keeps the same-day reload.
    A row written before 04:00 belongs to the previous novelty day and is not a pin.
    """
    if user_id is None or natal_chart_id is None:
        return set()
    rows = (
        db.query(ProtocolCompletion)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == natal_chart_id,
            ProtocolCompletion.day == novelty_day,
            ProtocolCompletion.item_id.like("today-kit:%"),
        )
        .all()
    )
    return {
        str(r.item_id)
        for r in rows
        if completion_counts_for_novelty(r.day, r.updated_at, novelty_day, tz_name)
    }


def _avoid_supplement_ids(history: list[dict], novelty_day: date) -> set[str]:
    """Supplement ids served on the previous seven novelty days."""
    day_key = novelty_day.isoformat()
    floor = (novelty_day - timedelta(days=RECENT_MOVE_WINDOW_DAYS)).isoformat()
    out: set[str] = set()
    for row in history:
        item = str(row.get("item_id") or "")
        if not item.startswith("today-kit:"):
            continue
        day = str(row.get("day") or "")
        if not day or day >= day_key or day < floor:
            continue
        sid = item.split(":", 1)[1].strip()
        if sid:
            out.add(sid)
    return out


def _seed_offered_row(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    day: date,
    item_id: str,
    kind: str,
    label: str,
) -> bool:
    """Insert an offered row. Never overwrite an existing row, including done=True."""
    existing = (
        db.query(ProtocolCompletion)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
            ProtocolCompletion.day == day,
            ProtocolCompletion.item_id == item_id,
        )
        .first()
    )
    if existing is not None:
        return False
    try:
        with db.begin_nested():
            db.add(
                ProtocolCompletion(
                    user_id=user_id,
                    chart_id=chart_id,
                    day=day,
                    item_id=item_id,
                    kind=kind,
                    label=(label or item_id)[:255],
                    done=False,
                    note=None,
                )
            )
            db.flush()
    except IntegrityError:
        return False
    return True


def _validate_first_name(name: str | None) -> str | None:
    """Trim optional first name; empty clears to None. Max 64 (schema-enforced)."""
    if name is None:
        return None
    cleaned = name.strip()
    if not cleaned:
        return None
    if len(cleaned) > 64:
        raise HTTPException(400, "first_name must be at most 64 characters")
    return cleaned


@router.get("/users/{user_id}", response_model=UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    return user


@router.patch("/users/{user_id}/settings", response_model=UserOut)
def patch_user_settings(
    user_id: int,
    body: UserSettingsPatch,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if "preferred_timezone" in body.model_fields_set:
        user.preferred_timezone = _validate_iana_timezone(body.preferred_timezone)
    if "preferred_locale" in body.model_fields_set:
        user.preferred_locale = _validate_preferred_locale(body.preferred_locale)
    if "first_name" in body.model_fields_set:
        user.first_name = _validate_first_name(body.first_name)
    db.commit()
    db.refresh(user)
    return user


@router.get("/users/{user_id}/intention", response_model=DailyIntentionOut)
def get_daily_intention(
    user_id: int,
    day: date = Query(..., description="YYYY-MM-DD in account timezone"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    row = (
        db.query(UserDailyIntention)
        .filter(UserDailyIntention.user_id == user_id, UserDailyIntention.day == day)
        .first()
    )
    if not row:
        return DailyIntentionOut(day=day, text="")
    return row


@router.put("/users/{user_id}/intention", response_model=DailyIntentionOut)
def upsert_daily_intention(
    user_id: int,
    body: DailyIntentionIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("daily-intention", limit=60, window_sec=60, request=request)
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    text = (body.text or "").strip()[:200]
    row = (
        db.query(UserDailyIntention)
        .filter(UserDailyIntention.user_id == user_id, UserDailyIntention.day == body.day)
        .first()
    )
    if row:
        row.text = text
        row.updated_at = utcnow_naive()
    else:
        row = UserDailyIntention(user_id=user_id, day=body.day, text=text)
        db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        row = (
            db.query(UserDailyIntention)
            .filter(UserDailyIntention.user_id == user_id, UserDailyIntention.day == body.day)
            .first()
        )
        if not row:
            raise
        row.text = text
        row.updated_at = utcnow_naive()
        db.commit()
    db.refresh(row)
    return row


@router.get(
    "/users/{user_id}/protocol-completions", response_model=ProtocolCompletionsOut
)
def list_protocol_completions(
    user_id: int,
    request: Request,
    chart_id: int = Query(...),
    day_from: date | None = Query(None, alias="from"),
    day_to: date | None = Query(None, alias="to"),
    day: date | None = Query(None, description="Single day shorthand"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("protocol-completions", limit=120, window_sec=60, request=request)
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    chart = db.get(NatalChart, chart_id)
    if not chart or chart.user_id != user_id:
        raise HTTPException(404, "Chart not found")
    q = db.query(ProtocolCompletion).filter(
        ProtocolCompletion.user_id == user_id,
        ProtocolCompletion.chart_id == chart_id,
    )
    if day is not None:
        q = q.filter(ProtocolCompletion.day == day)
    else:
        if day_from is not None:
            q = q.filter(ProtocolCompletion.day >= day_from)
        if day_to is not None:
            q = q.filter(ProtocolCompletion.day <= day_to)
    rows = q.order_by(ProtocolCompletion.day, ProtocolCompletion.item_id).all()
    items = [
        ProtocolCompletionOut.model_validate(r)
        for r in rows
        if r.kind != RECALL_KIND and not str(r.item_id or "").startswith("recall:")
    ]
    return ProtocolCompletionsOut(items=items)


@router.get(
    "/users/{user_id}/experiment-patterns", response_model=ExperimentPatternsOut
)
def get_experiment_patterns(
    user_id: int,
    chart_id: int = Query(...),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    chart = db.get(NatalChart, chart_id)
    if not chart or chart.user_id != user_id:
        raise HTTPException(404, "Chart not found")
    today_day = _account_today(user)
    payload = build_experiment_patterns(
        db,
        user_id=user_id,
        chart_id=chart_id,
        today_day=today_day,
    )
    return payload


VALID_REFLECTIONS = frozenset({"aligned", "stretched"})


def _sanitize_completion_context(raw: dict | None) -> dict | None:
    """Keep only bounded transit/day context fields on ProtocolCompletion."""
    if not isinstance(raw, dict):
        return None
    out: dict = {}
    moment = raw.get("moment")
    if isinstance(moment, str) and moment.strip():
        out["moment"] = moment.strip()[:48]
    energy = raw.get("energy_level")
    if isinstance(energy, int) and not isinstance(energy, bool) and 1 <= energy <= 5:
        out["energy_level"] = energy
    space = raw.get("preferred_space")
    if isinstance(space, str) and space.strip():
        out["preferred_space"] = space.strip()[:32]
    centers = raw.get("newly_defined_centers")
    if isinstance(centers, list):
        clean_centers = [
            str(c).strip()[:32]
            for c in centers
            if isinstance(c, str) and c.strip()
        ][:9]
        if clean_centers:
            out["newly_defined_centers"] = clean_centers
    bridges = raw.get("bridged_channels")
    if isinstance(bridges, list):
        clean_bridges = [
            str(b).strip()[:24]
            for b in bridges
            if isinstance(b, str) and b.strip()
        ][:12]
        if clean_bridges:
            out["bridged_channels"] = clean_bridges
    for gate_key in ("sun_gate", "moon_gate"):
        g = raw.get(gate_key)
        if isinstance(g, int) and not isinstance(g, bool) and 1 <= g <= 64:
            out[gate_key] = g
    return out or None


@router.put(
    "/users/{user_id}/protocol-completions", response_model=ProtocolCompletionOut
)
def upsert_protocol_completion(
    user_id: int,
    body: ProtocolCompletionIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("protocol-completions", limit=120, window_sec=60, request=request)
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    chart = db.get(NatalChart, body.chart_id)
    if not chart or chart.user_id != user_id:
        raise HTTPException(404, "Chart not found")
    # ("move", "baseline", "evening", "kit") stay the practice kinds. fact is offered
    # history for the literacy aside, not a tappable checklist item.
    # recall is backend-seeded only and never accepted from this upsert.
    _completion_kinds = ("move", "baseline", "evening", "kit") + ("fact",)
    kind = body.kind if body.kind in _completion_kinds else "move"
    label = (body.label or "").strip()[:255] or body.item_id
    note = None
    if body.note is not None:
        trimmed = body.note.strip()[:120]
        note = trimmed or None
    reflection = (
        body.reflection
        if body.reflection in VALID_REFLECTIONS
        else None
    )
    context_json = _sanitize_completion_context(body.context_json)
    fields_set = body.model_fields_set
    row = (
        db.query(ProtocolCompletion)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == body.chart_id,
            ProtocolCompletion.day == body.day,
            ProtocolCompletion.item_id == body.item_id,
        )
        .first()
    )
    if row:
        row.kind = kind
        row.label = label
        row.done = bool(body.done)
        if not body.done:
            row.note = None
            row.reflection = None
        else:
            if "note" in fields_set:
                row.note = note
            if "reflection" in fields_set:
                row.reflection = reflection
        if "context_json" in fields_set and context_json is not None:
            row.context_json = context_json
        row.updated_at = utcnow_naive()
    else:
        row = ProtocolCompletion(
            user_id=user_id,
            chart_id=body.chart_id,
            day=body.day,
            item_id=body.item_id,
            kind=kind,
            label=label,
            done=bool(body.done),
            note=note if body.done else None,
            reflection=reflection if body.done else None,
            context_json=context_json,
        )
        db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        row = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user_id,
                ProtocolCompletion.chart_id == body.chart_id,
                ProtocolCompletion.day == body.day,
                ProtocolCompletion.item_id == body.item_id,
            )
            .first()
        )
        if not row:
            raise
        row.kind = kind
        row.label = label
        row.done = bool(body.done)
        if not body.done:
            row.note = None
            row.reflection = None
        else:
            if "note" in fields_set:
                row.note = note
            if "reflection" in fields_set:
                row.reflection = reflection
        if "context_json" in fields_set and context_json is not None:
            row.context_json = context_json
        row.updated_at = utcnow_naive()
        db.commit()
    db.refresh(row)
    return row


@router.get("/geocode", response_model=GeocodeOut)
async def geocode(
    request: Request,
    q: str = Query(..., min_length=1, max_length=120),
    db: Session = Depends(get_db),
):
    rate_limit("geocode", limit=30, window_sec=60, request=request)
    try:
        return await geocode_city_async(q, db)
    except ValueError as e:
        raise HTTPException(404, str(e)) from e


@router.get("/geocode/suggest", response_model=GeocodeSuggestOut)
async def geocode_suggest(
    request: Request,
    q: str = Query(..., min_length=1, max_length=120),
    db: Session = Depends(get_db),
):
    """Autocomplete birth cities (seed/cache first, Open-Meteo for free-text)."""
    rate_limit("geocode-suggest", limit=60, window_sec=60, request=request)
    return {"results": await suggest_cities_async(q, db)}


@router.get("/geocode/seeds", response_model=list[GeocodeOut])
def geocode_seeds():
    """Quick-pick seeded cities that never need live geocoding."""
    return list_seed_cities()


@router.post("/chart/calculate", response_model=ChartResponse)
async def calc_chart(
    body: BirthDataIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User | None = Depends(get_optional_user),
):
    # Generous for profile editing and switching, strict enough to stop abuse.
    rate_limit("chart-calculate", limit=60, window_sec=60, request=request)
    if body.lat is not None and body.lon is not None:
        if not (-90.0 <= body.lat <= 90.0 and -180.0 <= body.lon <= 180.0):
            raise HTTPException(422, "Coordinates out of range.")
        geo = {
            "display_name": body.birth_city,
            "lat": body.lat,
            "lon": body.lon,
            "cached": False,
        }
    else:
        rate_limit("chart-calculate-geocode", limit=15, window_sec=60, request=request)
        try:
            geo = await geocode_city_async(body.birth_city, db)
        except ValueError as e:
            raise HTTPException(400, str(e)) from e

    birth_time = _resolved_birth_time(body)
    time_unknown = bool(body.time_unknown)
    y, m, d, hour, minute, second = _parse_birth(body.birth_date, birth_time)
    canonical_birth_date = f"{y:04d}-{m:02d}-{d:02d}"
    canonical_birth_time = (
        f"{hour:02d}:{minute:02d}:{second:02d}"
        if len(birth_time.strip().split(":")) == 3
        else f"{hour:02d}:{minute:02d}"
    )
    canonical_birth_city = body.birth_city.strip()[:255]
    try:
        chart = await anyio.to_thread.run_sync(
            lambda: calculate_chart(
                y, m, d, hour, minute, second,
                lat=float(geo["lat"]), lon=float(geo["lon"]),  # type: ignore[arg-type]
            )
        )
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    except Exception as e:  # noqa: BLE001
        logger.exception("Chart calculation failed")
        raise HTTPException(500, "Chart calculation failed.") from e

    natal_id = None
    if body.save:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        # Ignore client-supplied user_id, act as the session user only.
        user = current
        owner_id = current.id
        label = (body.label or "").strip() or ("Me" if body.slot_kind == "self" else "Friend")
        slot_kind = body.slot_kind if body.slot_kind in ("self", "friend") else "self"

        row = None
        if body.natal_chart_id is not None:
            row = db.get(NatalChart, body.natal_chart_id)
            if not row or row.user_id != owner_id:
                raise HTTPException(404, "Chart not found")
            # Freeze role on update, FE must create a new row to change Me ↔ Friend.
            if slot_kind != (row.slot_kind or "self"):
                raise HTTPException(
                    400,
                    "Use update without changing role, or save as a new person.",
                )
            row.label = label[:128]
            # Relationship label: people may be person|partner; self stays self.
            if slot_kind == "friend":
                if not _user_has_biohacking(user) and (
                    canonical_birth_date != row.birth_date
                    or canonical_birth_time != row.birth_time
                    or canonical_birth_city != row.birth_city
                    or bool(time_unknown) != bool(row.time_unknown)
                ):
                    raise HTTPException(
                        403,
                        "Editing saved people's birth details requires Pro. Existing Soul readings stay unlocked.",
                    )
                role_in = (getattr(body, "role", None) or getattr(row, "role", None) or "person")
                row.role = role_in if role_in in ("person", "partner") else "person"
            else:
                row.role = "self"
            row.birth_date = canonical_birth_date
            row.birth_time = canonical_birth_time
            row.time_unknown = time_unknown
            row.birth_city = canonical_birth_city
            row.lat = float(str(geo["lat"]))
            row.lon = float(str(geo["lon"]))
            row.timezone = chart.get("timezone")
            row.chart_json = chart
            db.commit()
            db.refresh(row)
            natal_id = row.id
        else:
            if _is_postgres():
                db.query(User).filter(User.id == owner_id).with_for_update().first()
            # Free: create Me only (one self). Friend creates require Pro.
            if not _user_has_biohacking(user):
                if slot_kind == "friend":
                    raise HTTPException(
                        403,
                        "Saving people charts requires Pro. Free can save your Me chart only.",
                    )
                existing_self = (
                    db.query(NatalChart)
                    .filter(
                        NatalChart.user_id == owner_id,
                        NatalChart.slot_kind != "friend",
                    )
                    .count()
                )
                if existing_self >= 1:
                    raise HTTPException(
                        403,
                        "Free can keep one Me chart: update your existing chart instead of creating another.",
                    )
            count = _count_user_soul_slots(db, owner_id)
            if count >= MAX_CHARTS_PER_USER:
                raise HTTPException(
                    400,
                    f"Chart limit reached ({MAX_CHARTS_PER_USER}/user). "
                    "Delete or disconnect a person before adding another.",
                )
            if slot_kind == "friend":
                role_in = getattr(body, "role", None) or "person"
                chart_role = role_in if role_in in ("person", "partner") else "person"
            else:
                chart_role = "self"
            row = NatalChart(
                user_id=owner_id,
                label=label[:128],
                slot_kind=slot_kind,
                role=chart_role,
                birth_date=canonical_birth_date,
                birth_time=canonical_birth_time,
                time_unknown=time_unknown,
                birth_city=canonical_birth_city,
                lat=geo["lat"],
                lon=geo["lon"],
                timezone=chart.get("timezone"),
                chart_json=chart,
            )
            db.add(row)
            db.commit()
            db.refresh(row)
            natal_id = row.id

    if current is not None:
        record_usage_event(
            user=current,
            event_type="chart_generated",
            metadata={
                "natal_chart_id": natal_id,
                "saved": bool(body.save and natal_id),
                "slot_kind": body.slot_kind,
            },
        )
    return ChartResponse(chart=chart, natal_chart_id=natal_id)


@router.get("/charts/{user_id}", response_model=list[SavedChartOut])
def get_user_charts(
    user_id: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, user_id)
    rows = db.query(NatalChart).filter(NatalChart.user_id == user_id).order_by(NatalChart.id.desc()).all()
    return [
        {
            "id": r.id,
            "label": getattr(r, "label", None) or "Me",
            "slot_kind": getattr(r, "slot_kind", None) or "self",
            "role": (
                getattr(r, "role", None)
                or ("self" if (getattr(r, "slot_kind", None) or "self") != "friend" else "person")
            ),
            "birth_date": r.birth_date,
            "birth_time": r.birth_time,
            "time_unknown": bool(getattr(r, "time_unknown", False)),
            "birth_city": r.birth_city,
            "lat": r.lat,
            "lon": r.lon,
            "timezone": r.timezone or (r.chart_json or {}).get("timezone"),
            "type": (r.chart_json or {}).get("type"),
            "profile": (r.chart_json or {}).get("profile"),
            "authority": (r.chart_json or {}).get("authority"),
            "strategy": (r.chart_json or {}).get("strategy"),
            # Environment, Variables, and Incarnation Cross derived on read (no migration).
            "chart": present_chart(r.chart_json),
        }
        for r in rows
    ]


@router.patch("/charts/{chart_id}", response_model=ChartRenameOut)
def rename_chart(
    chart_id: int,
    body: ChartLabelPatch,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("chart-rename", limit=30, window_sec=60, request=request)
    row = db.get(NatalChart, chart_id)
    if not row or row.user_id != current.id:
        raise HTTPException(404, "Chart not found")
    label = body.label.strip()
    if not label:
        raise HTTPException(400, "Label is required")
    row.label = label[:128]
    if body.role is not None:
        if (row.slot_kind or "self") == "friend":
            if body.role not in ("person", "partner"):
                raise HTTPException(400, "People role must be person or partner")
            row.role = body.role
        elif body.role != "self":
            raise HTTPException(400, "Me charts keep role self")
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "label": row.label,
        "slot_kind": row.slot_kind or "self",
        "role": getattr(row, "role", None)
        or ("self" if (row.slot_kind or "self") != "friend" else "person"),
    }


@router.delete("/charts/{chart_id}", response_model=ChartDeleteOut)
def delete_chart(
    chart_id: int,
    request: Request,
    user_id: int = Query(..., description="Owner user id"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("chart-delete", limit=30, window_sec=60, request=request)
    require_self(current, user_id)
    row = db.get(NatalChart, chart_id)
    if not row or row.user_id != current.id:
        raise HTTPException(404, "Chart not found")
    # Cascade-delete child completion rows so Postgres FK constraints never 500
    db.query(ProtocolCompletion).filter(ProtocolCompletion.chart_id == chart_id).delete(
        synchronize_session=False
    )
    db.delete(row)
    db.commit()
    return {"ok": True, "id": chart_id}


@router.get("/transits/today", response_model=TransitResponse)
def transits_today(
    request: Request,
    natal_chart_id: int | None = None,
    user_id: int | None = Query(
        None,
        description="When set, join owned kit + Pro entitlement + I-did-it history into Today",
    ),
    preview_as_free: bool = Query(
        False,
        description="Client Preview-as-Free: force kit placeholder even for Pro accounts",
    ),
    db: Session = Depends(get_db),
    current: User | None = Depends(get_optional_user),
):
    rate_limit("transits-today", limit=120, window_sec=60, request=request)
    # Bucket ephemeris at 04:00 in the account timezone for novelty day D and D-1
    # so refreshes are stable within the day (Daily Novelty Contract).
    user = None
    if user_id is not None:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        require_self(current, user_id)
        user = current
    tz_name = _account_tz_name(user or current)
    day = hkt_today(tz_name)
    when_today = hkt_bucket_instant(day, tz_name)
    when_yest = hkt_bucket_instant(day - timedelta(days=1), tz_name)

    natal = None
    if natal_chart_id is not None:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        row = db.get(NatalChart, natal_chart_id)
        if not row or row.user_id != current.id:
            raise HTTPException(404, "Natal chart not found")
        natal = present_chart(row.chart_json)
    memo_t, memo_o = _memoized_sky_calcs(natal)
    transit = copy.deepcopy(memo_t(when_today))
    prev_transit = memo_t(when_yest)
    overlay = None
    prev_overlay = None
    if natal is not None:
        overlay = copy.deepcopy(memo_o(natal, transit))
        prev_overlay = copy.deepcopy(memo_o(natal, prev_transit))
        annotate_bridged_channel_windows(
            natal,
            overlay,
            day,
            tz_name,
            calc_transit=memo_t,
            calc_overlay=memo_o,
        )
        annotate_bridged_channel_windows(
            natal,
            prev_overlay,
            day - timedelta(days=1),
            tz_name,
            calc_transit=memo_t,
            calc_overlay=memo_o,
        )

    owned_names: list[str] = []
    inventory_notes: dict[str, str] = {}
    usual_names: list[str] = []
    usual_when_by_name: dict[str, str] = {}
    bio_unlocked = False
    history: list[dict] = []
    fact_history: list[dict] = []
    login_count = 0
    avoid_move_texts: list[str] = []
    avoid_move_texts_today: list[str] = []
    pinned_kit_item_ids: set[str] = set()
    avoid_supplement_ids: set[str] = set()
    # Move, Protocols, and completions all share the unified 04:00 Baseline day.
    completion_day = day
    if user is not None:
        bio_unlocked = _user_has_biohacking(user) and not preview_as_free
        inv_rows = (
            db.query(SupplementInventory)
            .filter(
                SupplementInventory.user_id == user_id,
                SupplementInventory.active.is_(True),
            )
            .all()
        )
        owned_names = [r.name for r in inv_rows]
        inventory_notes = {
            r.name: (r.notes or "") for r in inv_rows if (r.notes or "").strip()
        }
        # Weekday filter uses this account-timezone novelty day, the kit's today.
        usual_names, usual_when_by_name = usual_kit_facts(inv_rows, day)
        history, avoid_move_texts, avoid_move_texts_today = _move_selection_context(
            db,
            user_id=user_id,
            natal_chart_id=natal_chart_id,
            completion_day=completion_day,
            novelty_day=day,
            tz_name=tz_name,
        )
        fact_history, login_count = _fact_progression_context(
            db,
            user_id=user_id,
            natal_chart_id=natal_chart_id,
            novelty_day=day,
            tz_name=tz_name,
        )
        pinned_kit_item_ids = {
            str(h["item_id"])
            for h in history
            if h.get("day") == day.isoformat() and str(h.get("item_id") or "").startswith("today-kit:")
        }
        avoid_supplement_ids = _avoid_supplement_ids(history, day)

    prev_indication = None
    if natal is not None:
        prior_history = [
            h for h in history if h.get("day") and str(h.get("day")) < day.isoformat()
        ]
        # Chip baseline for vs_yesterday energy/space deltas (no novelty recurse)
        prev_indication = derive_today_indication(
            natal,
            prev_transit,
            prev_overlay,
            day=day - timedelta(days=1),
            tz_name=tz_name,
            chart_key=str(natal_chart_id) if natal_chart_id is not None else None,
            biohacking_unlocked=bio_unlocked,
            history=prior_history,
        )

    indication = derive_today_indication(
        natal,
        transit,
        overlay,
        prev_transit=prev_transit,
        prev_overlay=prev_overlay,
        prev_indication=prev_indication,
        day=day,
        tz_name=tz_name,
        calc_transit=memo_t,
        calc_overlay=memo_o if natal is not None else None,
        owned_names=owned_names,
        inventory_notes=inventory_notes,
        biohacking_unlocked=bio_unlocked,
        history=history,
        avoid_supplement_ids=avoid_supplement_ids,
        usual_names=usual_names if user is not None else None,
        usual_when_by_name=usual_when_by_name if user is not None else None,
        user_key=str(user_id) if user_id is not None else None,
        chart_key=str(natal_chart_id) if natal_chart_id is not None else None,
        avoid_move_texts=avoid_move_texts,
        avoid_move_texts_today=avoid_move_texts_today,
        pinned_kit_item_ids=pinned_kit_item_ids,
        fact_history=fact_history,
        login_count=login_count,
    )

    # Seed offered Move, fact, and kit on the unified 04:00 Baseline day (done=False).
    # Never overwrite an existing row.
    if user_id is not None and natal_chart_id is not None and isinstance(indication, dict):
        seeded = False
        if indication.get("move_item_id"):
            move_id = str(indication["move_item_id"])
            seeded = _seed_offered_row(
                db,
                user_id=user_id,
                chart_id=natal_chart_id,
                day=day,
                item_id=move_id,
                kind="move",
                label=str(indication.get("main_action_text") or move_id),
            ) or seeded
        fact_key = str(indication.get("hd_fact_key") or "").strip()
        if fact_key:
            seeded = _seed_offered_row(
                db,
                user_id=user_id,
                chart_id=natal_chart_id,
                day=day,
                item_id=f"{FACT_ITEM_PREFIX}{fact_key}",
                kind="fact",
                label=fact_label_for_key(fact_key),
            ) or seeded
        kit = indication.get("kit_item") if not indication.get("kit_placeholder") else None
        if isinstance(kit, dict):
            kit_id = str(kit.get("item_id") or "").strip()
            if not kit_id:
                token = str(kit.get("kit_supplement_id") or kit.get("name") or "").strip()
                kit_id = f"today-kit:{token}" if token else ""
            if kit_id:
                seeded = _seed_offered_row(
                    db,
                    user_id=user_id,
                    chart_id=natal_chart_id,
                    day=day,
                    item_id=kit_id,
                    kind="kit",
                    label=str(kit.get("name") or kit_id),
                ) or seeded
        if seeded:
            db.commit()
        today_sun_gate, _today_sun_line = gate_line(transit, "Sun")
        yesterday_sun_gate, _yest_sun_line = gate_line(prev_transit, "Sun")
        recall = build_reflection_recall(
            db,
            user_id=user_id,
            chart_id=natal_chart_id,
            today_day=day,
            today_moment=indication.get("moment"),
            yesterday_moment=(prev_indication or {}).get("moment"),
            today_centers=sorted(daily_overlay_weather(overlay)[0]),
            yesterday_centers=sorted(daily_overlay_weather(prev_overlay)[0]),
            today_sun_gate=today_sun_gate,
            yesterday_sun_gate=yesterday_sun_gate,
        )
        indication["reflection_recall"] = recall

    return TransitResponse(
        transit=transit,
        overlay=overlay,
        indication=TodayIndication.model_validate(indication) if indication is not None else None,
    )



@router.get("/transits/upcoming", response_model=UpcomingSkyResponse)
def transits_upcoming(
    request: Request,
    natal_chart_id: int | None = None,
    user_id: int | None = Query(
        None,
        description="Session user; used to confirm the account exists (same as /transits/today).",
    ),
    db: Session = Depends(get_db),
    current: User | None = Depends(get_optional_user),
):
    """Next 7 novelty days (tomorrow through day+7) at the same bucket as /transits/today."""
    rate_limit("transits-upcoming", limit=60, window_sec=60, request=request)
    user = None
    if user_id is not None:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        require_self(current, user_id)
        user = current
    tz_name = _account_tz_name(user or current)
    day = hkt_today(tz_name)
    natal = None
    if natal_chart_id is not None:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        row = db.get(NatalChart, natal_chart_id)
        if not row or row.user_id != current.id:
            raise HTTPException(404, "Natal chart not found")
        natal = present_chart(row.chart_json)

    memo_t, memo_o = _memoized_sky_calcs(natal)
    payload = compute_upcoming_horizon(
        natal=natal,
        day=day,
        calc_transit=memo_t,
        calc_overlay=memo_o if natal is not None else None,
        tz_name=tz_name,
    )
    return UpcomingSkyResponse(**payload)


def _parse_posted_usual_days(raw: object) -> list[str] | None:
    try:
        return normalize_usual_days(raw)
    except UsualDaysError as exc:
        raise HTTPException(400, str(exc)) from exc


def _inventory_cadence(item: SupplementInventory) -> dict:
    return {
        "is_usual": bool(getattr(item, "is_usual", False)),
        "usual_when": getattr(item, "usual_when", None),
        "usual_days": usual_days_out(getattr(item, "usual_days", None)),
    }


@router.post("/inventory", response_model=InventoryCreateOut)
def add_inventory(
    body: InventoryItemIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("inventory-add", limit=60, window_sec=60, request=request)
    if not _user_has_biohacking(current):
        raise HTTPException(403, "Protocols require Pro")
    # Ignore client-supplied user_id, act as the session user only.
    owner_id = current.id
    name = body.name.strip()
    if not name:
        raise HTTPException(400, "Name is required")
    parsed_days = _parse_posted_usual_days(body.usual_days)
    if parsed_days and not body.is_usual:
        raise HTTPException(400, USUAL_DAYS_NOT_USUAL)
    create_when = None
    if body.is_usual and body.usual_when:
        raw_when = str(body.usual_when).strip().lower()
        if raw_when in ("morning", "midday", "evening"):
            create_when = raw_when
        elif raw_when != "":
            raise HTTPException(400, "usual_when must be morning, midday, evening, or empty")

    if _is_postgres():
        db.query(User).filter(User.id == owner_id).with_for_update().first()

    # Case-insensitive dedupe among active items, return existing (no duplicate row).
    existing = (
        db.query(SupplementInventory)
        .filter(
            SupplementInventory.user_id == owner_id,
            func.lower(SupplementInventory.name) == name.lower(),
            SupplementInventory.active.is_(True),
        )
        .first()
    )
    if existing:
        return {
            "id": existing.id,
            "name": existing.name,
            "active": existing.active,
            **_inventory_cadence(existing),
            "duplicate": True,
        }

    active_count = (
        db.query(SupplementInventory)
        .filter(
            SupplementInventory.user_id == owner_id,
            SupplementInventory.active.is_(True),
        )
        .count()
    )
    if active_count >= MAX_INVENTORY_ITEMS_PER_USER:
        raise HTTPException(
            400,
            f"Shelf limit reached ({MAX_INVENTORY_ITEMS_PER_USER} items). "
            "Remove an item before adding another.",
        )

    # Re-activate a soft-deleted match instead of inserting another row.
    inactive = (
        db.query(SupplementInventory)
        .filter(
            SupplementInventory.user_id == owner_id,
            func.lower(SupplementInventory.name) == name.lower(),
            SupplementInventory.active.is_(False),
        )
        .first()
    )
    if inactive:
        inactive.active = True
        inactive.name = name
        inactive.is_usual = bool(body.is_usual)
        inactive.usual_when = create_when if body.is_usual else None
        inactive.usual_days = parsed_days if body.is_usual else None
        inactive.notes = body.notes or ""
        db.commit()
        db.refresh(inactive)
        return {
            "id": inactive.id,
            "name": inactive.name,
            "active": inactive.active,
            **_inventory_cadence(inactive),
            "duplicate": False,
        }

    item = SupplementInventory(
        user_id=owner_id,
        name=name,
        notes=body.notes,
        active=True,
        is_usual=bool(body.is_usual),
        usual_when=create_when if body.is_usual else None,
        usual_days=parsed_days if body.is_usual else None,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {
        "id": item.id,
        "name": item.name,
        "active": item.active,
        **_inventory_cadence(item),
        "duplicate": False,
    }


@router.delete("/inventory/{item_id}", response_model=InventoryDeleteOut)
def delete_inventory(
    item_id: int,
    request: Request,
    user_id: int = Query(..., description="Owner user id"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("inventory-delete", limit=30, window_sec=60, request=request)
    if not _user_has_biohacking(current):
        raise HTTPException(403, "Protocols require Pro")
    require_self(current, user_id)
    item = db.get(SupplementInventory, item_id)
    if not item or item.user_id != current.id:
        raise HTTPException(404, "Inventory item not found")
    item.active = False
    db.commit()
    return {"ok": True, "id": item_id}


@router.patch("/inventory/{item_id}", response_model=InventoryItemOut)
def patch_inventory(
    item_id: int,
    body: InventoryItemPatch,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Self-only update for Your usual cadence on a Shelf item."""
    rate_limit("inventory-patch", limit=30, window_sec=60, request=request)
    if not _user_has_biohacking(current):
        raise HTTPException(403, "Protocols require Pro")
    item = db.get(SupplementInventory, item_id)
    if not item or item.user_id != current.id or not item.active:
        raise HTTPException(404, "Inventory item not found")
    fields = body.model_fields_set
    parsed_days = None
    if "usual_days" in fields:
        parsed_days = _parse_posted_usual_days(body.usual_days)

    was_usual = bool(item.is_usual)
    will_usual = was_usual
    if "is_usual" in fields and body.is_usual is not None:
        will_usual = bool(body.is_usual)
    if "usual_when" in fields and body.usual_when is not None:
        raw_when = str(body.usual_when).strip().lower()
        if raw_when in ("morning", "midday", "evening"):
            will_usual = True
        elif raw_when != "":
            raise HTTPException(400, "usual_when must be morning, midday, evening, or empty")
    if "usual_days" in fields and parsed_days and not will_usual:
        raise HTTPException(400, USUAL_DAYS_NOT_USUAL)

    if "is_usual" in fields and body.is_usual is not None:
        item.is_usual = bool(body.is_usual)
        if not item.is_usual:
            item.usual_when = None
            item.usual_days = None
    if "usual_when" in fields:
        if body.usual_when is None:
            item.usual_when = None
        else:
            raw = str(body.usual_when).strip().lower()
            if raw == "":
                item.usual_when = None
            elif raw in ("morning", "midday", "evening"):
                item.usual_when = raw
                # Setting a daypart implies usual.
                item.is_usual = True
            else:
                raise HTTPException(400, "usual_when must be morning, midday, evening, or empty")
    # Bank when may pre-suggest a daypart only when newly marking usual without specifying usual_when.
    if item.is_usual and not item.usual_when and "usual_when" not in fields and not was_usual:
        from ..biohack.kit_variety import suggest_usual_when

        suggested = suggest_usual_when(item.name)
        if suggested:
            item.usual_when = suggested
    if "usual_days" in fields:
        item.usual_days = parsed_days if item.is_usual else None
    db.commit()
    db.refresh(item)
    return {
        "id": item.id,
        "name": item.name,
        "notes": item.notes,
        **_inventory_cadence(item),
    }


@router.get("/inventory/{user_id}", response_model=list[InventoryItemOut])
def list_inventory(
    user_id: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    if not _user_has_biohacking(current):
        raise HTTPException(403, "Protocols require Pro")
    require_self(current, user_id)
    rows = db.query(SupplementInventory).filter(
        SupplementInventory.user_id == user_id,
        SupplementInventory.active.is_(True),
    ).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "notes": r.notes,
            **_inventory_cadence(r),
        }
        for r in rows
    ]


@router.post("/biohack/protocol", response_model=ProtocolResponseOut)
def protocol(
    body: ProtocolRequest,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    rate_limit("biohack-protocol", limit=30, window_sec=60, request=request)
    if not _user_has_biohacking(current):
        raise HTTPException(403, "Protocols require Pro")
    # Ignore client-supplied user_id, act as the session user only.
    user = current
    owner_id = current.id

    q = db.query(NatalChart).filter(NatalChart.user_id == owner_id)
    if body.natal_chart_id is not None:
        q = q.filter(NatalChart.id == body.natal_chart_id)
    else:
        q = q.filter(NatalChart.slot_kind != "friend")
    natal_row = q.order_by(NatalChart.id.desc()).first()
    if not natal_row:
        raise HTTPException(404, "No natal chart for user: calculate & save one first")

    # Same 04:00 novelty buckets as /transits/today, in the account timezone
    tz_name = _account_tz_name(user)
    day = hkt_today(tz_name)
    when_today = hkt_bucket_instant(day, tz_name)
    when_yest = hkt_bucket_instant(day - timedelta(days=1), tz_name)
    natal = present_chart(natal_row.chart_json)
    memo_t, memo_o = _memoized_sky_calcs(natal)
    transit = memo_t(when_today)
    prev_transit = memo_t(when_yest)
    overlay = copy.deepcopy(memo_o(natal, transit))
    annotate_bridged_channel_windows(
        natal,
        overlay,
        day,
        tz_name,
        calc_transit=memo_t,
        calc_overlay=memo_o,
    )
    prev_overlay = copy.deepcopy(memo_o(natal, prev_transit))
    annotate_bridged_channel_windows(
        natal,
        prev_overlay,
        day - timedelta(days=1),
        tz_name,
        calc_transit=memo_t,
        calc_overlay=memo_o,
    )
    inv_rows = (
        db.query(SupplementInventory)
        .filter(
            SupplementInventory.user_id == owner_id,
            SupplementInventory.active.is_(True),
        )
        .all()
    )
    inv = [r.name for r in inv_rows]
    inv_notes = {
        r.name: (r.notes or "") for r in inv_rows if (r.notes or "").strip()
    }
    # Weekday filter uses this account-timezone novelty day, the kit's today.
    usual_names, usual_when_by_name = usual_kit_facts(inv_rows, day)
    bio_unlocked = _user_has_biohacking(user)
    completion_day = day
    history, avoid_move_texts, avoid_move_texts_today = _move_selection_context(
        db,
        user_id=owner_id,
        natal_chart_id=natal_row.id,
        completion_day=completion_day,
        novelty_day=day,
        tz_name=tz_name,
    )
    fact_history, login_count = _fact_progression_context(
        db,
        user_id=owner_id,
        natal_chart_id=natal_row.id,
        novelty_day=day,
        tz_name=tz_name,
    )
    pinned_kit_item_ids = {
        str(h["item_id"])
        for h in history
        if h.get("day") == day.isoformat() and str(h.get("item_id") or "").startswith("today-kit:")
    }
    avoid_supplement_ids = _avoid_supplement_ids(history, day)
    usual_names_yest, usual_when_yest = usual_kit_facts(inv_rows, day - timedelta(days=1))
    prev_indication = derive_today_indication(
        natal,
        prev_transit,
        prev_overlay,
        day=day - timedelta(days=1),
        tz_name=tz_name,
        owned_names=inv,
        inventory_notes=inv_notes,
        biohacking_unlocked=bio_unlocked,
        usual_names=usual_names_yest,
        usual_when_by_name=usual_when_yest,
        user_key=str(owner_id),
        chart_key=str(natal_row.id),
    )
    indication = derive_today_indication(
        natal,
        transit,
        overlay,
        prev_transit=prev_transit,
        prev_overlay=prev_overlay,
        prev_indication=prev_indication,
        day=day,
        tz_name=tz_name,
        calc_transit=memo_t,
        calc_overlay=memo_o,
        owned_names=inv,
        inventory_notes=inv_notes,
        biohacking_unlocked=bio_unlocked,
        history=history,
        avoid_supplement_ids=avoid_supplement_ids,
        usual_names=usual_names,
        usual_when_by_name=usual_when_by_name,
        user_key=str(owner_id),
        chart_key=str(natal_row.id),
        avoid_move_texts=avoid_move_texts,
        avoid_move_texts_today=avoid_move_texts_today,
        pinned_kit_item_ids=pinned_kit_item_ids,
        fact_history=fact_history,
        login_count=login_count,
    )
    # Prefer FE-persisted yesterday fingerprint; else recompute natural leads for D-1
    y_fp = (body.yesterday_lead_fingerprint or "").strip() or None
    if not y_fp:
        yest_proto = build_protocol(
            natal,
            prev_overlay,
            inv,
            indication=prev_indication,
            transit=prev_transit,
            yesterday_lead_fingerprint=None,
            tz_name=tz_name,
            skip_timed_lead_names=timed_lead_excluded_names(inv_rows, day - timedelta(days=1)),
            day_key=(day - timedelta(days=1)).isoformat(),
        )
        y_fp = yest_proto.get("lead_fingerprint") or yest_proto.get("natural_lead_fingerprint")
    proto = build_protocol(
        natal,
        overlay,
        inv,
        indication=indication,
        transit=transit,
        yesterday_lead_fingerprint=y_fp,
        tz_name=tz_name,
        skip_timed_lead_names=timed_lead_excluded_names(inv_rows, day),
        day_key=day.isoformat(),
    )
    # Snapshot ORM attributes and release the read session before external LLM HTTP (up to 15s).
    natal_chart_id_val = natal_row.id
    is_friend_chart = natal_row.slot_kind == "friend"
    user_email_val = user.email
    sub_tier_val = user.subscription_tier
    bio_enabled_val = user.biohacking_enabled
    week_start = completion_day
    bind = db.get_bind()
    db.close()

    proto = maybe_synthesize(proto, user_id=owner_id)

    # Upsert daily snapshot for self chart only (never overwrite Me with a friend chart).
    snap_id: int | None = None
    if not is_friend_chart:
        write_db = Session(bind=bind)
        try:
            snap = (
                write_db.query(WeeklyProtocol)
                .filter(WeeklyProtocol.user_id == owner_id, WeeklyProtocol.week_start == week_start)
                .order_by(WeeklyProtocol.id.desc())
                .first()
            )
            if snap is not None:
                snap.protocol_json = proto
                snap.created_at = utcnow_naive()
            else:
                snap = WeeklyProtocol(user_id=owner_id, week_start=week_start, protocol_json=proto)
                write_db.add(snap)
            try:
                write_db.commit()
            except IntegrityError:
                write_db.rollback()
                snap = (
                    write_db.query(WeeklyProtocol)
                    .filter(
                        WeeklyProtocol.user_id == owner_id,
                        WeeklyProtocol.week_start == week_start,
                    )
                    .order_by(WeeklyProtocol.id.desc())
                    .first()
                )
                if snap is None:
                    raise
                snap.protocol_json = proto
                snap.created_at = utcnow_naive()
                write_db.commit()
            write_db.refresh(snap)
            snap_id = snap.id
        finally:
            write_db.close()

    record_usage_event(
        user_id=owner_id,
        email=user_email_val,
        event_type="protocol_generated",
        metadata={
            "protocol_id": snap_id,
            "natal_chart_id": natal_chart_id_val,
        },
    )

    return {
        "entitlement": {
            "subscription_tier": sub_tier_val,
            "biohacking_enabled": bio_enabled_val,
            "biohacking_unlocked": bio_unlocked,
        },
        "overlay": overlay,
        "indication": indication,
        "protocol": proto,
    }





def _run_page_view_bg(
    *,
    path: str,
    user_id: int | None,
    client_info: dict[str, str] | None,
) -> None:
    try:
        record_page_view(
            path=path,
            user_id=user_id,
            client_info=client_info,
        )
    except Exception:  # noqa: BLE001
        logger.warning("Background page_view recording failed", exc_info=True)


def _run_literacy_event_bg(
    *,
    user_id: int,
    email: str,
    action: str,
    variant: str,
    step_id: str | None,
    client_info: dict[str, str] | None,
) -> None:
    from types import SimpleNamespace

    try:
        record_literacy_event(
            user=SimpleNamespace(id=user_id, email=email),  # type: ignore[arg-type]
            action=action,
            variant=variant,
            step_id=step_id,
            client_info=client_info,
        )
    except Exception:  # noqa: BLE001
        logger.warning("Background literacy_event recording failed", exc_info=True)


@router.post("/usage/page-view", status_code=204)
def usage_page_view(
    body: PageViewIn,
    request: Request,
    background_tasks: BackgroundTasks,
    current: User | None = Depends(get_optional_user),
):
    """Best-effort primary-nav page visit. Always 204; never fails the caller."""
    rate_limit("usage-page-view", limit=120, window_sec=60, request=request)
    try:
        background_tasks.add_task(
            _run_page_view_bg,
            path=body.path,
            user_id=current.id if current is not None else None,
            client_info=extract_client_info(request),
        )
    except Exception:  # noqa: BLE001
        logger.warning("Failed to enqueue page_view task", exc_info=True)
    return Response(status_code=204)


@router.post("/usage/literacy", status_code=204)
def usage_literacy(
    body: LiteracyEventIn,
    request: Request,
    background_tasks: BackgroundTasks,
    current: User | None = Depends(get_optional_user),
):
    """Authenticated best-effort How to read event. Always 204; never fails the caller."""
    rate_limit("usage-literacy", limit=120, window_sec=60, request=request)
    try:
        if current is None:
            return Response(status_code=204)
        background_tasks.add_task(
            _run_literacy_event_bg,
            user_id=current.id,
            email=current.email or "",
            action=body.action,
            variant=body.variant,
            step_id=body.step_id,
            client_info=extract_client_info(request),
        )
    except Exception:  # noqa: BLE001
        logger.warning("Failed to enqueue literacy_event task", exc_info=True)
    return Response(status_code=204)


def _run_client_error_bg(
    *,
    source: str,
    message: str,
    route: str | None,
    digest: str | None,
    client_info: dict[str, str],
) -> None:
    try:
        record_client_error(
            source=source,
            message=message,
            route=route,
            digest=digest,
            platform=client_info.get("platform"),
            app_version=client_info.get("app_version"),
            web_version=client_info.get("web_version"),
        )
    except Exception:  # noqa: BLE001
        logger.warning("Background client_error recording failed", exc_info=True)


@router.post("/usage/client-error", status_code=204)
def usage_client_error(
    body: UsageClientErrorIn,
    request: Request,
    background_tasks: BackgroundTasks,
):
    """Best-effort anonymous client error telemetry for /admin. Always 204."""
    rate_limit("usage-client-error", limit=30, window_sec=60, request=request)
    try:
        client_info = extract_client_info(request)
        background_tasks.add_task(
            _run_client_error_bg,
            source=body.source,
            message=body.message,
            route=body.route,
            digest=body.digest,
            client_info=client_info,
        )
    except Exception:  # noqa: BLE001
        logger.warning("Failed to enqueue client_error task", exc_info=True)
    return Response(status_code=204)


@router.get("/admin/usage/events", response_model=UsageEventsPage)
def admin_usage_events(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    day: str | None = Query(None, description="HKT calendar day YYYY-MM-DD"),
    event_type: str | None = Query(None, description="login|signup|chart_generated|protocol_generated|page_view|literacy_event"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    if day:
        try:
            date.fromisoformat(day)
        except ValueError as exc:
            raise HTTPException(400, "Invalid day format (expected YYYY-MM-DD)") from exc
    total, items = list_usage_events(
        db, limit=limit, offset=offset, day=day, event_type=event_type
    )
    return {"total": total, "items": items}


@router.get("/admin/usage/stats/daily", response_model=list[UsageStatsDay])
def admin_usage_stats_daily(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    from_day: str | None = Query(None, alias="from", description="YYYY-MM-DD HKT"),
    to_day: str | None = Query(None, alias="to", description="YYYY-MM-DD HKT"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    try:
        fd = date.fromisoformat(from_day) if from_day else None
        td = date.fromisoformat(to_day) if to_day else None
    except ValueError as exc:
        raise HTTPException(400, "Invalid date format (expected YYYY-MM-DD)") from exc
    end_d = td or hkt_today_date()
    start_d = fd or (end_d - timedelta(days=13))
    if fd and td and td < fd:
        raise HTTPException(400, "to_day must be on or after from_day")
    if abs((end_d - start_d).days) > 366:
        raise HTTPException(400, "Date range cannot exceed 366 days")
    return stats_daily(db, from_day=fd, to_day=td)


@router.get("/admin/usage/stats/weekly", response_model=list[UsageStatsWeek])
def admin_usage_stats_weekly(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    weeks: int = Query(12, ge=1, le=52),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    return stats_weekly(db, weeks=weeks)


@router.get("/admin/usage/stats/monthly", response_model=list[UsageStatsMonth])
def admin_usage_stats_monthly(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    months: int = Query(12, ge=1, le=36),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    return stats_monthly(db, months=months)


@router.post("/admin/usage/backfill")
def admin_usage_backfill(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Optional idempotent historical backfill from natal_charts / weekly_protocols."""
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    return backfill_usage_from_history(db)


@router.get("/admin/overview/pulse", response_model=AdminOverviewPulseOut)
def admin_overview_pulse(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    live_web_build: str | None = Query(None, description="Optional live frontend build SHA"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    return overview_new_user_pulse(db, live_web_build=live_web_build)


@router.get("/admin/platforms", response_model=AdminPlatformsOut)
def admin_platforms(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    live_web_build: str | None = Query(None, description="Optional live frontend build SHA"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    return compute_admin_platforms(db, live_web_build=live_web_build)


@router.get("/admin/insights", response_model=AdminInsightsOut)
def admin_insights(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    period: int = Query(30, description="7 | 30 | 90"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    if period not in (7, 30, 90):
        raise HTTPException(400, "period must be 7, 30, or 90")
    return compute_insights(db, period_days=period)


@router.get("/admin/users", response_model=AdminUsersPage)
def admin_users_list(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    q: str | None = Query(None, description="Search name/email/username"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    sort: str = Query("joined_desc", description="joined_desc | last_login_desc | last_active_desc | logins_desc"),
    include_seed: bool = Query(True, description="Include seed/dev (.local) accounts"),
    platform: str | None = Query(None, description="ios_app | android_app | web | web_mobile | web_desktop | none"),
    segment: str | None = Query(None, description="outdated | pro | no_chart | quiet"),
    live_web_build: str | None = Query(None, description="Optional live frontend build SHA"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    total, items = list_admin_users(
        db,
        q=q,
        limit=limit,
        offset=offset,
        sort=sort,
        include_seed=include_seed,
        platform=platform,
        segment=segment,
        live_web_build=live_web_build,
    )
    return {"total": total, "items": items}


@router.get("/admin/users/{user_id}", response_model=AdminUserDetailOut)
def admin_user_detail(
    user_id: int,
    actor_user_id: int = Query(..., description="Acting admin user id"),
    live_web_build: str | None = Query(None, description="Optional live frontend build SHA"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, actor_user_id)
    require_admin_user(db, current.id)
    detail = get_admin_user_detail(db, user_id, live_web_build=live_web_build)
    if not detail:
        raise HTTPException(404, "User not found")
    return detail

@router.post("/api/v2/telemetry/ingest")
@router.post("/v2/telemetry/ingest")
def telemetry_ingest(
    body: TelemetryIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """V2 stub: accept wearable daily metrics for future protocol merge."""
    rate_limit("telemetry-ingest", limit=60, window_sec=60, request=request)
    require_self(current, body.user_id)
    existing = (
        db.query(UserBiometricsDaily)
        .filter(UserBiometricsDaily.user_id == body.user_id, UserBiometricsDaily.day == body.day)
        .first()
    )
    if existing:
        for field in (
            "hrv_ms", "resting_hr", "sleep_score", "deep_sleep_mins",
            "steps", "active_calories", "source_device",
        ):
            val = getattr(body, field)
            if val is not None:
                setattr(existing, field, val)
        db.commit()
        row = existing
    else:
        row = UserBiometricsDaily(**body.model_dump())
        db.add(row)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            existing = (
                db.query(UserBiometricsDaily)
                .filter(UserBiometricsDaily.user_id == body.user_id, UserBiometricsDaily.day == body.day)
                .first()
            )
            if not existing:
                raise
            for field in (
                "hrv_ms", "resting_hr", "sleep_score", "deep_sleep_mins",
                "steps", "active_calories", "source_device",
            ):
                val = getattr(body, field)
                if val is not None:
                    setattr(existing, field, val)
            db.commit()
            row = existing
        else:
            db.refresh(row)
    return {"status": "accepted", "id": row.id, "note": "V2 stub, not yet merged into protocols"}

_RAW_BIRTH_KEYS = (
    "birth_utc",
    "design_utc",
    "birth_date",
    "birth_time",
    "birth_city",
    "lat",
    "lon",
    "timezone",
    "utc_datetime",
    "julian_day",
    "personality_jd",
    "design_jd",
    "ambiguous_local_time",
    "design_solar_arc_check",
)

_CENTER_DISPLAY_NAMES = {
    "Head": "Head",
    "Ajna": "Ajna",
    "Throat": "Throat",
    "G": "G / Identity",
    "Heart": "Ego / Heart",
    "Solar_Plexus": "Solar Plexus",
    "Sacral": "Sacral",
    "Spleen": "Spleen",
    "Root": "Root",
}


def _generate_soul_invite_code() -> str:
    return secrets.token_urlsafe(12)


def _safe_invite_display_name(user: User) -> str:
    first = (user.first_name or "").strip()
    if first:
        return first[:64]
    email_local = (user.email or "").split("@")[0].strip().lower()
    raw_display = (user.display_name or "").strip()
    if raw_display and "@" not in raw_display:
        token = raw_display.split()[0].strip()
        if token and token.lower() != email_local:
            return token[:64]
    return "Baseline member"


def _find_self_chart(db: Session, user_id: int) -> NatalChart | None:
    return (
        db.query(NatalChart)
        .filter(NatalChart.user_id == user_id, NatalChart.slot_kind != "friend")
        .order_by(NatalChart.id.desc())
        .first()
    )


def _find_connection_between(
    db: Session, user_a_id: int, user_b_id: int
) -> SoulConnection | None:
    return (
        db.query(SoulConnection)
        .filter(
            or_(
                (SoulConnection.requester_user_id == user_a_id)
                & (SoulConnection.recipient_user_id == user_b_id),
                (SoulConnection.requester_user_id == user_b_id)
                & (SoulConnection.recipient_user_id == user_a_id),
            )
        )
        .first()
    )


def _is_connection_visible_to(conn: SoulConnection, user_id: int) -> bool:
    return (
        conn.recipient_user_id == user_id and conn.status in ("pending", "accepted")
    ) or (conn.requester_user_id == user_id and conn.status == "accepted")


def _connection_role_for_user(conn: SoulConnection, user_id: int) -> str:
    raw = (
        conn.requester_role
        if conn.requester_user_id == user_id
        else conn.recipient_role
    )
    return raw if raw in ("person", "partner") else "person"


def _canonical_pair_key(user_a_id: int, user_b_id: int) -> str:
    low, high = (user_a_id, user_b_id) if user_a_id <= user_b_id else (user_b_id, user_a_id)
    return f"{low}:{high}"


def _count_visible_connections(db: Session, user_id: int) -> int:
    peer_chart = aliased(NatalChart)
    peer_has_self_chart = exists().where(
        and_(
            peer_chart.slot_kind != "friend",
            or_(
                and_(
                    SoulConnection.requester_user_id == user_id,
                    peer_chart.user_id == SoulConnection.recipient_user_id,
                ),
                and_(
                    SoulConnection.recipient_user_id == user_id,
                    peer_chart.user_id == SoulConnection.requester_user_id,
                ),
            ),
        )
    )
    return (
        db.query(SoulConnection)
        .filter(
            or_(
                (SoulConnection.recipient_user_id == user_id)
                & (SoulConnection.status.in_(("pending", "accepted"))),
                (SoulConnection.requester_user_id == user_id)
                & (SoulConnection.status == "accepted"),
            ),
            peer_has_self_chart,
        )
        .count()
    )


def _count_user_soul_people(db: Session, user_id: int) -> int:
    manual_friends = (
        db.query(NatalChart)
        .filter(NatalChart.user_id == user_id, NatalChart.slot_kind == "friend")
        .count()
    )
    return manual_friends + _count_visible_connections(db, user_id)


def _count_user_soul_slots(db: Session, user_id: int) -> int:
    natal_count = db.query(NatalChart).filter(NatalChart.user_id == user_id).count()
    return natal_count + _count_visible_connections(db, user_id)


def _sanitize_gate_only_rows(rows: object) -> list[dict]:
    if not isinstance(rows, list):
        return []
    seen: set[int] = set()
    out: list[dict] = []
    for item in rows:
        if not isinstance(item, dict):
            continue
        raw_gate = item.get("gate")
        if raw_gate is None or isinstance(raw_gate, bool):
            continue
        try:
            gate = int(raw_gate)
        except (TypeError, ValueError):
            continue
        if gate < 1 or gate > 64 or gate in seen:
            continue
        seen.add(gate)
        entry: dict = {"gate": gate}
        color = item.get("color")
        if color in ("personality", "design"):
            entry["color"] = color
        out.append(entry)
    out.sort(key=lambda r: int(r["gate"]))
    return out


def _redacted_chart_payload(chart_json: dict | None) -> dict:
    presented = present_chart(copy.deepcopy(chart_json or {}))
    for key in _RAW_BIRTH_KEYS:
        presented.pop(key, None)
    presented.pop("sun_personality", None)
    presented.pop("sun_design", None)
    presented.pop("incarnation_cross", None)
    presented.pop("variables", None)
    if "personality" in presented:
        presented["personality"] = _sanitize_gate_only_rows(presented.get("personality"))
    if "design" in presented:
        presented["design"] = _sanitize_gate_only_rows(presented.get("design"))
    return presented


def _get_or_create_soul_invite(db: Session, user: User) -> tuple[SoulInvite, bool]:
    existing = db.query(SoulInvite).filter(SoulInvite.user_id == user.id).first()
    if existing is not None:
        return existing, False
    for _ in range(5):
        invite = SoulInvite(
            user_id=user.id,
            code=_generate_soul_invite_code(),
            status="active",
        )
        db.add(invite)
        try:
            db.commit()
            db.refresh(invite)
            return invite, True
        except IntegrityError:
            db.rollback()
            again = db.query(SoulInvite).filter(SoulInvite.user_id == user.id).first()
            if again is not None:
                return again, False
    raise HTTPException(500, "Could not create Soul invite link.")


def _pick_positive_highlight(sync_result: dict) -> dict:
    roles = sync_result.get("channel_roles") or {}
    em = roles.get("electromagnetic") or []
    if em:
        ch = em[0]
        gates = [int(g) for g in (ch.get("gates") or [])]
        ch_id = "-".join(str(g) for g in sorted(gates)) if gates else None
        ch_name = str(ch.get("channel") or "Spark").strip()
        return {
            "kind": "spark",
            "channel_id": ch_id,
            "channel_name": ch_name,
            "gates": gates,
            "center": None,
            "title": f"Natural spark: {ch_name}",
            "body": "Each of you brings one half of this channel, so something fresh wakes up when you are together.",
        }
    comp = roles.get("companionship") or []
    if comp:
        ch = comp[0]
        gates = [int(g) for g in (ch.get("gates") or [])]
        ch_id = "-".join(str(g) for g in sorted(gates)) if gates else None
        ch_name = str(ch.get("channel") or "Bedrock").strip()
        return {
            "kind": "bedrock",
            "channel_id": ch_id,
            "channel_name": ch_name,
            "gates": gates,
            "center": None,
            "title": f"Shared ground: {ch_name}",
            "body": "You both carry this channel naturally, making this part of your connection feel familiar and steady.",
        }
    composite_defined = set((sync_result.get("composite") or {}).get("defined_centers") or [])
    for item in sync_result.get("conditioning_strip") or []:
        center = str(item.get("center") or "")
        if item.get("direction") == "both_open" and center in composite_defined:
            label = _CENTER_DISPLAY_NAMES.get(center, center.replace("_", " "))
            return {
                "kind": "center",
                "channel_id": None,
                "channel_name": None,
                "gates": [],
                "center": center,
                "title": f"{label} lights up together",
                "body": "Neither of you defines this center alone, yet together it switches on with clear focus.",
            }
    sig = sync_result.get("signature") or {}
    return {
        "kind": "signature",
        "channel_id": None,
        "channel_name": None,
        "gates": [],
        "center": None,
        "title": str(sig.get("label") or "Shared pattern"),
        "body": str(sig.get("subtext") or "Your two charts bring distinct rhythms that meet cleanly."),
    }


def _check_soul_add_allowed(db: Session, user: User) -> None:
    if not _user_has_biohacking(user) and _count_user_soul_people(db, user.id) >= 1:
        raise HTTPException(
            403,
            "Adding more Soul connections requires Pro. Existing connections stay unlocked.",
        )
    if _count_user_soul_slots(db, user.id) >= MAX_CHARTS_PER_USER:
        raise HTTPException(
            400,
            f"Chart limit reached ({MAX_CHARTS_PER_USER}/user). "
            "Delete or disconnect a person before adding another.",
        )


@router.get("/soul/invite", response_model=SoulInviteOut)
def get_my_soul_invite(
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Return or create the caller's reusable personal Soul invite link."""
    invite, created = _get_or_create_soul_invite(db, current)
    if created:
        record_usage_event(
            user=current,
            event_type="soul_invite_created",
            metadata={"invite_id": invite.id},
        )
    self_chart = _find_self_chart(db, current.id)
    chart_json = (self_chart.chart_json or {}) if self_chart else {}
    return SoulInviteOut(
        code=invite.code,
        status="paused" if invite.status == "paused" else "active",
        display_name=_safe_invite_display_name(current),
        has_first_name=bool((current.first_name or "").strip()),
        self_chart_ready=self_chart is not None,
        type=chart_json.get("type"),
        profile=chart_json.get("profile"),
    )


@router.patch("/soul/invite", response_model=SoulInviteOut)
def patch_my_soul_invite(
    body: SoulInvitePatchIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Pause/resume, rotate the invite code, or update inline first_name."""
    rate_limit("soul-invite-patch", limit=30, window_sec=60, request=request)
    invite, _ = _get_or_create_soul_invite(db, current)
    if body.status is not None:
        invite.status = body.status
    if body.first_name is not None:
        trimmed = body.first_name.strip()
        current.first_name = trimmed[:64] if trimmed else None
    if body.reset:
        rotated = False
        for _ in range(5):
            invite.code = _generate_soul_invite_code()
            try:
                db.commit()
                rotated = True
                break
            except IntegrityError:
                db.rollback()
        if not rotated:
            raise HTTPException(500, "Could not reset Soul invite link.")
        db.refresh(invite)
        db.refresh(current)
    else:
        db.commit()
        db.refresh(invite)
        db.refresh(current)

    self_chart = _find_self_chart(db, current.id)
    chart_json = (self_chart.chart_json or {}) if self_chart else {}
    return SoulInviteOut(
        code=invite.code,
        status="paused" if invite.status == "paused" else "active",
        display_name=_safe_invite_display_name(current),
        has_first_name=bool((current.first_name or "").strip()),
        self_chart_ready=self_chart is not None,
        type=chart_json.get("type"),
        profile=chart_json.get("profile"),
    )


@router.get("/soul/invites/{code}", response_model=SoulInvitePublicOut)
def get_public_soul_invite(
    code: str,
    request: Request,
    db: Session = Depends(get_db),
    current: User | None = Depends(get_optional_user),
):
    """Public invite lookup (zero birth details or email exposed)."""
    rate_limit("soul-invite-lookup", limit=30, window_sec=60, request=request)
    invite = db.query(SoulInvite).filter(SoulInvite.code == code.strip()).first()
    if invite is None:
        raise HTTPException(404, "Invite link not found")
    sender = db.get(User, invite.user_id)
    sender_chart = _find_self_chart(db, invite.user_id) if sender else None
    if sender is None or sender_chart is None:
        raise HTTPException(404, "Invite link not found")

    is_self = bool(current and current.id == sender.id)
    already_connected = False
    existing_conn_id: int | None = None
    existing_virtual_id: int | None = None
    if current and not is_self:
        conn = _find_connection_between(db, sender.id, current.id)
        if conn is not None and _is_connection_visible_to(conn, current.id):
            already_connected = True
            existing_conn_id = conn.id
            existing_virtual_id = -conn.id

    s_json = sender_chart.chart_json or {}
    return SoulInvitePublicOut(
        code=invite.code,
        status="paused" if invite.status == "paused" else "active",
        sender_name=_safe_invite_display_name(sender),
        sender_type=s_json.get("type"),
        sender_profile=s_json.get("profile"),
        is_self=is_self,
        already_connected=already_connected,
        existing_connection_id=existing_conn_id,
        existing_virtual_chart_id=existing_virtual_id,
    )


@router.post("/soul/invites/{code}/preview", response_model=SoulInvitePreviewOut)
async def preview_soul_invite(
    code: str,
    body: SoulInvitePreviewIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User | None = Depends(get_optional_user),
):
    """Compute a positive First Glimpse preview without exposing raw birth data."""
    rate_limit("soul-invite-preview", limit=10, window_sec=60, request=request)
    invite = db.query(SoulInvite).filter(SoulInvite.code == code.strip()).first()
    if invite is None:
        raise HTTPException(404, "Invite link not found")
    if invite.status == "paused":
        raise HTTPException(409, "This invite link is paused.")
    sender = db.get(User, invite.user_id)
    sender_chart_row = _find_self_chart(db, invite.user_id) if sender else None
    if sender is None or sender_chart_row is None:
        raise HTTPException(404, "Invite link not found")
    if current and current.id == sender.id:
        raise HTTPException(400, "This is your own Soul link.")

    already_connected = False
    existing_conn_id: int | None = None
    existing_virtual_id: int | None = None
    if current:
        existing_conn = _find_connection_between(db, sender.id, current.id)
        if existing_conn is not None and _is_connection_visible_to(existing_conn, current.id):
            already_connected = True
            existing_conn_id = existing_conn.id
            existing_virtual_id = -existing_conn.id

    time_unknown = False
    guest_label = (body.guest_name or "").strip()[:64] or "You"
    if body.use_my_chart:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        my_row = _find_self_chart(db, current.id)
        if my_row is None:
            raise HTTPException(400, "Save your Me chart first.")
        guest_chart = my_row.chart_json or {}
        time_unknown = bool(my_row.time_unknown)
        guest_label = _safe_invite_display_name(current)
    else:
        b_date = (body.birth_date or "").strip()
        b_city = (body.birth_city or "").strip()
        if not b_date:
            raise HTTPException(422, "Enter a birth date.")
        if not b_city and (body.lat is None or body.lon is None):
            raise HTTPException(422, "Enter a birth city.")
        time_unknown = bool(body.time_unknown)
        b_time = UNKNOWN_BIRTH_TIME if time_unknown else (body.birth_time or "").strip()
        if not b_time:
            raise HTTPException(422, "Enter a birth time.")
        if body.lat is not None and body.lon is not None:
            if not (-90.0 <= body.lat <= 90.0 and -180.0 <= body.lon <= 180.0):
                raise HTTPException(422, "Coordinates out of range.")
            lat_val = float(body.lat)
            lon_val = float(body.lon)
        else:
            try:
                geo = await geocode_city_async(b_city, db)
            except ValueError as exc:
                raise HTTPException(400, str(exc)) from exc
            lat_val = float(str(geo["lat"]))
            lon_val = float(str(geo["lon"]))
        y, m, d, hour, minute, second = _parse_birth(b_date, b_time)
        try:
            guest_chart = await anyio.to_thread.run_sync(
                lambda: calculate_chart(
                    y, m, d, hour, minute, second, lat=lat_val, lon=lon_val
                )
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except Exception as exc:  # noqa: BLE001
            logger.exception("Soul invite preview calculation failed")
            raise HTTPException(500, "Chart calculation failed.") from exc

    sender_chart = sender_chart_row.chart_json or {}
    sender_name = _safe_invite_display_name(sender)
    sync_result = compute_soul_sync(
        sender_chart,
        guest_chart,
        context="life",
        self_meta={
            "id": None,
            "label": sender_name,
            "type": sender_chart.get("type"),
            "profile": sender_chart.get("profile"),
            "authority": sender_chart.get("authority"),
            "role": "self",
        },
        friend_meta={
            "id": None,
            "label": guest_label,
            "type": guest_chart.get("type"),
            "profile": guest_chart.get("profile"),
            "authority": guest_chart.get("authority"),
            "role": "person",
        },
    )

    record_usage_event(
        user=current,
        event_type="soul_invite_previewed",
        metadata={
            "invite_id": invite.id,
            "authenticated": bool(current),
            "time_unknown": time_unknown,
        },
    )

    return {
        "code": invite.code,
        "sender": sync_result["self"],
        "guest": sync_result["friend"],
        "signature": sync_result["signature"],
        "spectrums": sync_result["spectrums"],
        "positive_highlight": _pick_positive_highlight(sync_result),
        "time_unknown": time_unknown,
        "already_connected": already_connected,
        "existing_connection_id": existing_conn_id,
        "existing_virtual_chart_id": existing_virtual_id,
    }


@router.post("/soul/invites/{code}/accept", response_model=SoulInviteAcceptOut)
def accept_soul_invite(
    code: str,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Connect caller's Me chart to the invite owner as a live SoulConnection."""
    rate_limit("soul-invite-accept", limit=20, window_sec=60, request=request)
    invite = db.query(SoulInvite).filter(SoulInvite.code == code.strip()).first()
    if invite is None:
        raise HTTPException(404, "Invite link not found")
    if invite.status == "paused":
        raise HTTPException(409, "This invite link is paused.")
    sender = db.get(User, invite.user_id)
    sender_chart = _find_self_chart(db, invite.user_id) if sender else None
    if sender is None or sender_chart is None:
        raise HTTPException(404, "Invite link not found")
    if current.id == sender.id:
        raise HTTPException(400, "This is your own Soul link.")
    if _find_self_chart(db, current.id) is None:
        raise HTTPException(400, "Save your Me chart before connecting.")

    if _is_postgres():
        db.query(User).filter(User.id.in_(sorted({sender.id, current.id}))).order_by(
            User.id
        ).with_for_update().all()

    sender_name = _safe_invite_display_name(sender)

    def _handle_existing(existing_row: SoulConnection) -> SoulInviteAcceptOut:
        if _is_connection_visible_to(existing_row, current.id):
            return SoulInviteAcceptOut(
                ok=True,
                connection_id=existing_row.id,
                virtual_chart_id=-existing_row.id,
                status="accepted" if existing_row.status == "accepted" else "pending",
                already_connected=True,
                sender_name=sender_name,
            )
        if existing_row.status == "ignored" and existing_row.recipient_user_id == current.id:
            raise HTTPException(403, "This connection request is not available.")
        _check_soul_add_allowed(db, current)
        if existing_row.requester_user_id == current.id:
            existing_row.status = "accepted"
            existing_row.accepted_at = utcnow_naive()
            db.commit()
            db.refresh(existing_row)
            record_usage_event(
                user=current,
                event_type="soul_connection_approved",
                metadata={"connection_id": existing_row.id, "via_invite": True},
            )
            return SoulInviteAcceptOut(
                ok=True,
                connection_id=existing_row.id,
                virtual_chart_id=-existing_row.id,
                status="accepted",
                already_connected=False,
                sender_name=sender_name,
            )
        raise HTTPException(403, "This connection request is not available.")

    existing = _find_connection_between(db, sender.id, current.id)
    if existing is not None:
        return _handle_existing(existing)

    _check_soul_add_allowed(db, current)
    conn = SoulConnection(
        requester_user_id=sender.id,
        recipient_user_id=current.id,
        pair_key=_canonical_pair_key(sender.id, current.id),
        status="pending",
        requester_role="person",
        recipient_role="person",
    )
    db.add(conn)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raced = _find_connection_between(db, sender.id, current.id)
        if raced is not None:
            return _handle_existing(raced)
        raise HTTPException(409, "Could not connect right now. Please retry.") from None
    db.refresh(conn)
    record_usage_event(
        user=current,
        event_type="soul_invite_accepted",
        metadata={"invite_id": invite.id, "connection_id": conn.id},
    )
    return SoulInviteAcceptOut(
        ok=True,
        connection_id=conn.id,
        virtual_chart_id=-conn.id,
        status="pending",
        already_connected=False,
        sender_name=sender_name,
    )


@router.get("/soul/connections", response_model=SoulConnectionsListOut)
def list_soul_connections(
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """List live connected people (negative virtual IDs, zero raw birth fields) and incoming pending requests."""
    rate_limit("soul-connections-list", limit=120, window_sec=60, request=request)
    rows = (
        db.query(SoulConnection)
        .filter(
            SoulConnection.status != "ignored",
            or_(
                and_(
                    SoulConnection.recipient_user_id == current.id,
                    SoulConnection.status.in_(("pending", "accepted")),
                ),
                and_(
                    SoulConnection.requester_user_id == current.id,
                    SoulConnection.status.in_(("pending", "accepted")),
                ),
            ),
        )
        .order_by(SoulConnection.id.desc())
        .all()
    )
    peer_ids = sorted(
        {
            conn.recipient_user_id
            if conn.requester_user_id == current.id
            else conn.requester_user_id
            for conn in rows
        }
    )
    users_by_id: dict[int, User] = {}
    self_charts_by_user: dict[int, NatalChart] = {}
    if peer_ids:
        for u in db.query(User).filter(User.id.in_(peer_ids)).all():
            users_by_id[u.id] = u
        chart_rows = (
            db.query(NatalChart)
            .filter(NatalChart.user_id.in_(peer_ids), NatalChart.slot_kind != "friend")
            .order_by(NatalChart.id.desc())
            .all()
        )
        for ch in chart_rows:
            if ch.user_id not in self_charts_by_user:
                self_charts_by_user[ch.user_id] = ch

    connected: list[SoulLinkedPersonOut] = []
    pending: list[SoulPendingConnectionOut] = []
    for conn in rows:
        other_id = (
            conn.recipient_user_id
            if conn.requester_user_id == current.id
            else conn.requester_user_id
        )
        other_user = users_by_id.get(other_id)
        other_chart_row = self_charts_by_user.get(other_id)
        if other_user is None or other_chart_row is None:
            continue
        other_name = _safe_invite_display_name(other_user)
        raw_chart = other_chart_row.chart_json or {}
        if _is_connection_visible_to(conn, current.id):
            role = _connection_role_for_user(conn, current.id)
            connected.append(
                SoulLinkedPersonOut(
                    id=-conn.id,
                    connection_id=conn.id,
                    label=other_name,
                    slot_kind="friend",
                    role="partner" if role == "partner" else "person",
                    source="linked",
                    birth_date=None,
                    birth_time=None,
                    time_unknown=bool(other_chart_row.time_unknown),
                    birth_city=None,
                    lat=None,
                    lon=None,
                    timezone=None,
                    type=raw_chart.get("type"),
                    profile=raw_chart.get("profile"),
                    authority=raw_chart.get("authority"),
                    strategy=raw_chart.get("strategy"),
                    chart=_redacted_chart_payload(raw_chart),
                )
            )
        elif (
            conn.requester_user_id == current.id
            and conn.status == "pending"
            and len(pending) < 50
        ):
            pending.append(
                SoulPendingConnectionOut(
                    connection_id=conn.id,
                    name=other_name,
                    type=raw_chart.get("type"),
                    profile=raw_chart.get("profile"),
                    created_at=conn.created_at,
                )
            )
    return SoulConnectionsListOut(connected=connected, pending=pending)


@router.post("/soul/connections/{connection_id}/respond", response_model=SoulConnectionRespondOut)
def respond_soul_connection(
    connection_id: int,
    body: SoulConnectionRespondIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Approve or ignore an incoming pending Soul connection request."""
    rate_limit("soul-connection-respond", limit=30, window_sec=60, request=request)
    conn = db.get(SoulConnection, connection_id)
    if (
        conn is None
        or conn.requester_user_id != current.id
        or conn.status != "pending"
    ):
        raise HTTPException(404, "Connection request not found")

    if body.action == "ignore":
        conn.status = "ignored"
        db.commit()
        return SoulConnectionRespondOut(
            ok=True,
            connection_id=conn.id,
            status="ignored",
            virtual_chart_id=None,
        )

    if _find_self_chart(db, current.id) is None:
        raise HTTPException(400, "Save your Me chart before connecting.")
    if _find_self_chart(db, conn.recipient_user_id) is None:
        raise HTTPException(404, "Connection request not found")

    if _is_postgres():
        db.query(User).filter(User.id == current.id).with_for_update().first()
    _check_soul_add_allowed(db, current)
    conn.status = "accepted"
    conn.accepted_at = utcnow_naive()
    db.commit()
    db.refresh(conn)
    record_usage_event(
        user=current,
        event_type="soul_connection_approved",
        metadata={"connection_id": conn.id},
    )
    return SoulConnectionRespondOut(
        ok=True,
        connection_id=conn.id,
        status="accepted",
        virtual_chart_id=-conn.id,
    )


@router.patch("/soul/connections/{connection_id}/role", response_model=SoulConnectionRolePatchOut)
def patch_soul_connection_role(
    connection_id: int,
    body: SoulConnectionRolePatchIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Update only the caller's independent role label (person | partner)."""
    rate_limit("soul-connection-role", limit=30, window_sec=60, request=request)
    conn = db.get(SoulConnection, connection_id)
    if conn is None or not _is_connection_visible_to(conn, current.id):
        raise HTTPException(404, "Connection not found")
    if conn.requester_user_id == current.id:
        conn.requester_role = body.role
    else:
        conn.recipient_role = body.role
    db.commit()
    return SoulConnectionRolePatchOut(
        ok=True,
        connection_id=conn.id,
        role=body.role,
    )


@router.delete("/soul/connections/{connection_id}", response_model=SoulConnectionDeleteOut)
def delete_soul_connection(
    connection_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Disconnect a live Soul connection cleanly from either side."""
    rate_limit("soul-connection-delete", limit=30, window_sec=60, request=request)
    conn = db.get(SoulConnection, connection_id)
    if conn is None or (
        conn.requester_user_id != current.id and conn.recipient_user_id != current.id
    ):
        raise HTTPException(404, "Connection not found")
    if conn.status == "ignored" and conn.recipient_user_id == current.id:
        raise HTTPException(404, "Connection not found")
    db.delete(conn)
    db.commit()
    return SoulConnectionDeleteOut(ok=True, connection_id=connection_id)


@router.post("/soul/sync", response_model=SoulSyncOut)
def soul_sync(
    body: SoulSyncIn,
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Aura Alchemy between the caller's Me chart and an owned person or live SoulConnection."""
    rate_limit("soul-sync", limit=60, window_sec=60, request=request)
    if body.self_chart_id == body.friend_chart_id:
        raise HTTPException(400, "Pick two different charts")
    if body.context not in CONTEXT_IDS:
        raise HTTPException(400, "Invalid context")

    # Ignore client-supplied user_id, act as the session user only.
    # Grandfathered policy (Decision #3): any already-owned friend chart or
    # active SoulConnection stays readable forever regardless of beta flag.
    owner_id = current.id

    self_row = db.get(NatalChart, body.self_chart_id)
    if not self_row or self_row.user_id != owner_id:
        raise HTTPException(404, "Chart not found")

    if body.friend_chart_id < 0:
        conn = db.get(SoulConnection, -body.friend_chart_id)
        if conn is None or not _is_connection_visible_to(conn, owner_id):
            raise HTTPException(404, "Chart not found")
        other_user_id = (
            conn.recipient_user_id
            if conn.requester_user_id == owner_id
            else conn.requester_user_id
        )
        other_user = db.get(User, other_user_id)
        other_chart_row = _find_self_chart(db, other_user_id) if other_user else None
        if other_user is None or other_chart_row is None:
            raise HTTPException(404, "Chart not found")
        chart_a = self_row.chart_json or {}
        chart_b = other_chart_row.chart_json or {}
        friend_meta = {
            "id": -conn.id,
            "label": _safe_invite_display_name(other_user),
            "type": chart_b.get("type"),
            "profile": chart_b.get("profile"),
            "authority": chart_b.get("authority"),
            "role": _connection_role_for_user(conn, owner_id),
        }
    else:
        friend_row = db.get(NatalChart, body.friend_chart_id)
        if not friend_row or friend_row.user_id != owner_id:
            raise HTTPException(404, "Chart not found")
        chart_a = self_row.chart_json or {}
        chart_b = friend_row.chart_json or {}
        friend_meta = {
            "id": friend_row.id,
            "label": getattr(friend_row, "label", None) or "Friend",
            "type": chart_b.get("type"),
            "profile": chart_b.get("profile"),
            "authority": chart_b.get("authority"),
            "role": (
                getattr(friend_row, "role", None)
                if getattr(friend_row, "role", None) in ("partner", "person")
                else "person"
            ),
        }

    # protocols ignored (Aura Alchemy dropped Fit-era co-reg toggles)
    result = compute_soul_sync(
        chart_a,
        chart_b,
        context=body.context,
        self_meta={
            "id": self_row.id,
            "label": getattr(self_row, "label", None) or "Me",
            "type": chart_a.get("type"),
            "profile": chart_a.get("profile"),
            "authority": chart_a.get("authority"),
            "role": getattr(self_row, "role", None) or "self",
        },
        friend_meta=friend_meta,
    )
    return result


