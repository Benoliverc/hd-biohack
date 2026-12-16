from __future__ import annotations

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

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
    hkt_bucket_instant,
    hkt_today,
)
from ..checkin.prescription import RECENT_MOVE_WINDOW_DAYS
from ..database import get_db
from ..geocode import geocode_city, suggest_cities, list_seed_cities
from ..hd.chart import calculate_chart, calculate_transits, overlay_transits, present_chart
from ..hd.bridged_windows import annotate_bridged_channel_windows
from ..hd.soul_sync import CONTEXT_IDS, compute_soul_sync
from ..models import (
    AuthSession,
    NatalChart,
    PasswordResetToken,
    ProtocolCompletion,
    SupplementInventory,
    UsageEvent,
    User,
    UserBiometricsDaily,
    UserDailyIntention,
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
    rate_limit,
    require_self,
    revoke_all_sessions_for_user,
    revoke_session,
    bearer_from_header,
)
from ..mail import send_password_reset_email
from ..config import get_settings
from ..auth import hash_password, verify_password
from ..usage import (
    backfill_usage_from_history,
    compute_insights,
    get_admin_user_detail,
    list_admin_users,
    list_usage_events,
    overview_new_user_pulse,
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
    ChartLabelPatch,
    ChartResponse,
    DailyIntentionIn,
    DailyIntentionOut,
    GeocodeOut,
    GeocodeSuggestOut,
    InventoryItemIn,
    InventoryItemPatch,
    LoginIn,
    ProtocolCompletionIn,
    ProtocolCompletionOut,
    ProtocolCompletionsOut,
    ProtocolRequest,
    TelemetryIn,
    TransitResponse,
    UpcomingSkyResponse,
    PageViewIn,
    LiteracyEventIn,
    UsageEventsPage,
    UsageStatsDay,
    UsageStatsMonth,
    UsageStatsWeek,
    AdminOverviewPulseOut,
    AdminInsightsOut,
    AdminUsersPage,
    AdminUserDetailOut,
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


def _parse_birth(birth_date: str, birth_time: str) -> tuple[int, int, int, int, int, int]:
    y, m, d = (int(x) for x in birth_date.split("-"))
    parts = birth_time.split(":")
    hour = int(parts[0])
    minute = int(parts[1]) if len(parts) > 1 else 0
    second = int(parts[2]) if len(parts) > 2 else 0
    return y, m, d, hour, minute, second


@router.get("/health")
def health():
    return {"status": "ok", "service": "baseline"}



@router.post("/auth/login", response_model=AuthSessionOut)
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    """Email or username + password → opaque bearer session."""
    rate_limit("login", limit=20, window_sec=300, request=request)
    ident = body.username.strip()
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
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    token = create_session(db, user)
    touch_last_login(db, user)
    db.commit()
    record_usage_event(user=user, event_type="login")
    return AuthSessionOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/register", response_model=AuthSessionOut)
def register(body: RegisterIn, request: Request, db: Session = Depends(get_db)):
    """Create a password account. Tier is always Pro; caller cannot pick a tier."""
    rate_limit("register", limit=10, window_sec=600, request=request)
    email = body.email.strip().lower()
    if "@" not in email or "." not in email.split("@", 1)[-1]:
        raise HTTPException(400, GENERIC_AUTH_ERROR)
    if len(body.password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters")
    existing = db.query(User).filter(func.lower(User.email) == email).first()
    if existing:
        # Generic — do not reveal that the email exists
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    first = (body.first_name or "").strip() or None
    if first and len(first) > 64:
        raise HTTPException(400, "first_name must be at most 64 characters")
    display = first or email.split("@")[0]
    user = User(
        email=email,
        display_name=display,
        first_name=first,
        auth_provider="password",
        subscription_tier="biohacker_pro",
        biohacking_enabled=True,
        password_hash=hash_password(body.password),
        username=None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_session(db, user)
    touch_last_login(db, user)
    db.commit()
    record_usage_event(user=user, event_type="signup")
    record_usage_event(user=user, event_type="login")
    return AuthSessionOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/logout", response_model=MessageOut)
def logout(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    revoke_session(db, bearer_from_header(authorization))
    return MessageOut(message="Signed out")


@router.get("/auth/me", response_model=UserOut)
def auth_me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.post("/auth/forgot-password", response_model=MessageOut)
def forgot_password(body: ForgotPasswordIn, request: Request, db: Session = Depends(get_db)):
    rate_limit("forgot", limit=10, window_sec=600, request=request)
    email = body.email.strip().lower()
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if user and user.password_hash:
        raw = create_password_reset_token(db, user)
        settings = get_settings()
        base = (settings.frontend_base_url or "").rstrip("/") or "http://localhost:3000"
        reset_url = f"{base}/reset-password?token={raw}"
        send_password_reset_email(to_email=user.email, reset_url=reset_url)
    return MessageOut(message=GENERIC_RESET_OK)


@router.post("/auth/reset-password", response_model=AuthSessionOut)
def reset_password(body: ResetPasswordIn, request: Request, db: Session = Depends(get_db)):
    """Consume one-time token, set password, start a signed session (go home)."""
    rate_limit("reset", limit=10, window_sec=600, request=request)
    if len(body.password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters")
    user = consume_password_reset_token(db, body.token.strip())
    if not user:
        raise HTTPException(400, "This reset link expired. Request a new one.")
    user.password_hash = hash_password(body.password)
    user.auth_provider = "password"
    db.commit()
    db.refresh(user)
    revoke_all_sessions_for_user(db, user.id)
    token = create_session(db, user)
    touch_last_login(db, user)
    db.commit()
    record_usage_event(user=user, event_type="login")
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
    if len(body.new_password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters")
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(401, GENERIC_AUTH_ERROR)
    if verify_password(body.new_password, user.password_hash):
        raise HTTPException(400, "Choose a different password.")
    user.password_hash = hash_password(body.new_password)
    user.auth_provider = "password"
    db.commit()
    db.refresh(user)
    revoke_all_sessions_for_user(db, user.id)
    token = create_session(db, user)
    touch_last_login(db, user)
    db.commit()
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
    db.query(AuthSession).filter(AuthSession.user_id == uid).delete(synchronize_session=False)
    db.query(PasswordResetToken).filter(PasswordResetToken.user_id == uid).delete(
        synchronize_session=False
    )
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
    """Admin-only user list (was public — locked for signup beta)."""
    from ..usage import is_admin_email

    if not is_admin_email(user.email):
        raise HTTPException(403, "Admin only")
    return db.query(User).order_by(User.id).all()


@router.post("/users", response_model=UserOut)
def create_user_legacy(_: UserCreate, db: Session = Depends(get_db)):
    """Locked — use POST /auth/register. Caller must not pick tier."""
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
    """Calendar day for Protocols / I-did-it completions — preferred TZ, else HKT (midnight, not 07:00)."""
    from datetime import datetime as _dt

    return _dt.now(ZoneInfo(_account_tz_name(user))).date()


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

    Personal rows are read on the 07:00 novelty day so a midnight calendar flip
    does not look like a new Today. Other accounts' labels cover the same recent
    window the reprint check uses, so a person is not handed a generic line
    someone else was served in the last few days. Ignored Moves stay in history
    for Pro down-ranking.
    """
    history: list[dict] = []
    avoid_move_texts: list[str] = []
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
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.day >= completion_day - timedelta(days=RECENT_MOVE_WINDOW_DAYS),
                ProtocolCompletion.day <= completion_day,
                ProtocolCompletion.item_id.like("today-move:%"),
                ProtocolCompletion.user_id != user_id,
            )
            .order_by(ProtocolCompletion.day, ProtocolCompletion.id)
            .all()
        )
        counted = [
            r
            for r in others
            if completion_counts_for_novelty(r.day, r.updated_at, novelty_day, tz_name)
        ]
        avoid = [str(r.label or "").strip() for r in counted if (r.label or "").strip()]
        avoid_today = [
            str(r.label or "").strip()
            for r in counted
            if r.day == novelty_day and (r.label or "").strip()
        ]
    return history, avoid, avoid_today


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
    A row written before 07:00 belongs to the previous novelty day and is not a pin.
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
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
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
        row.updated_at = datetime.utcnow()
    else:
        row = UserDailyIntention(user_id=user_id, day=body.day, text=text)
        db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get(
    "/users/{user_id}/protocol-completions", response_model=ProtocolCompletionsOut
)
def list_protocol_completions(
    user_id: int,
    chart_id: int = Query(...),
    day_from: date | None = Query(None, alias="from"),
    day_to: date | None = Query(None, alias="to"),
    day: date | None = Query(None, description="Single day shorthand"),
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
    return ProtocolCompletionsOut(items=rows)


REFLECTION_RECALL_WINDOW_DAYS = 90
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


def _row_moment(row: ProtocolCompletion) -> str | None:
    ctx = row.context_json if isinstance(row.context_json, dict) else None
    if ctx and isinstance(ctx.get("moment"), str) and ctx["moment"].strip():
        return ctx["moment"].strip()
    item_id = str(row.item_id or "")
    if item_id.startswith("today-move:"):
        part = item_id.split(":", 1)[1].strip()
        return part or None
    return None


def _row_newly_defined_centers(row: ProtocolCompletion) -> list[str]:
    ctx = row.context_json if isinstance(row.context_json, dict) else None
    if not ctx:
        return []
    raw = ctx.get("newly_defined_centers")
    if not isinstance(raw, list):
        return []
    return [str(c).strip() for c in raw if isinstance(c, str) and c.strip()]


def _build_reflection_recall(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
    moment: str | None,
    newly_defined_centers: list[str] | None,
) -> dict | None:
    """Summarize prior Move reflections matching today's moment or open center."""
    floor = today_day - timedelta(days=REFLECTION_RECALL_WINDOW_DAYS)
    rows = (
        db.query(ProtocolCompletion)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
            ProtocolCompletion.day >= floor,
            ProtocolCompletion.day <= today_day,
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.reflection.in_(tuple(VALID_REFLECTIONS)),
            or_(
                ProtocolCompletion.item_id == "today-move",
                ProtocolCompletion.item_id.like("today-move:%"),
            ),
        )
        .order_by(ProtocolCompletion.day.desc(), ProtocolCompletion.id.desc())
        .all()
    )
    if not rows:
        return None

    total_reflections = len(rows)
    prior_rows = [r for r in rows if r.day < today_day]
    matched: list[ProtocolCompletion] = []
    match_kind: str | None = None
    match_moment: str | None = None
    match_center: str | None = None

    clean_moment = (moment or "").strip() or None
    if clean_moment and prior_rows:
        by_moment = [r for r in prior_rows if _row_moment(r) == clean_moment]
        if by_moment:
            matched = by_moment
            match_kind = "moment"
            match_moment = clean_moment

    if not matched and newly_defined_centers and prior_rows:
        for center in newly_defined_centers:
            c_clean = str(center or "").strip()
            if not c_clean:
                continue
            by_center = [
                r for r in prior_rows if c_clean in _row_newly_defined_centers(r)
            ]
            if by_center:
                matched = by_center
                match_kind = "center"
                match_center = c_clean
                break

    if not matched:
        return {
            "total_reflections": total_reflections,
            "match_kind": None,
            "match_moment": None,
            "match_center": None,
            "last_day": None,
            "last_reflection": None,
            "last_note": None,
            "matched_total": 0,
            "matched_aligned": 0,
            "matched_stretched": 0,
        }

    latest = matched[0]
    aligned_count = sum(1 for r in matched if r.reflection == "aligned")
    stretched_count = sum(1 for r in matched if r.reflection == "stretched")
    return {
        "total_reflections": total_reflections,
        "match_kind": match_kind,
        "match_moment": match_moment,
        "match_center": match_center,
        "last_day": latest.day.isoformat(),
        "last_reflection": latest.reflection,
        "last_note": (latest.note or "").strip() or None,
        "matched_total": len(matched),
        "matched_aligned": aligned_count,
        "matched_stretched": stretched_count,
    }


@router.put(
    "/users/{user_id}/protocol-completions", response_model=ProtocolCompletionOut
)
def upsert_protocol_completion(
    user_id: int,
    body: ProtocolCompletionIn,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    require_self(current, user_id)
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    chart = db.get(NatalChart, body.chart_id)
    if not chart or chart.user_id != user_id:
        raise HTTPException(404, "Chart not found")
    # ("move", "baseline", "evening", "kit") stay the practice kinds. fact is offered
    # history for the literacy aside, not a tappable checklist item.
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
        row.note = note if body.done else None
        if not body.done:
            row.reflection = None
        elif "reflection" in fields_set:
            row.reflection = reflection
        if "context_json" in fields_set and context_json is not None:
            row.context_json = context_json
        row.updated_at = datetime.utcnow()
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
    db.commit()
    db.refresh(row)
    return row


@router.get("/geocode", response_model=GeocodeOut)
def geocode(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    try:
        return geocode_city(q, db)
    except ValueError as e:
        raise HTTPException(404, str(e)) from e


@router.get("/geocode/suggest", response_model=GeocodeSuggestOut)
def geocode_suggest(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Autocomplete birth cities (seed/cache first, Open-Meteo for free-text)."""
    return {"results": suggest_cities(q, db)}


@router.get("/geocode/seeds", response_model=list[GeocodeOut])
def geocode_seeds():
    """Quick-pick seeded cities that never need live geocoding."""
    return list_seed_cities()


@router.post("/chart/calculate", response_model=ChartResponse)
def calc_chart(
    body: BirthDataIn,
    db: Session = Depends(get_db),
    current: User | None = Depends(get_optional_user),
):
    if body.lat is not None and body.lon is not None:
        geo = {
            "display_name": body.birth_city,
            "lat": body.lat,
            "lon": body.lon,
            "cached": False,
        }
    else:
        try:
            geo = geocode_city(body.birth_city, db)
        except ValueError as e:
            raise HTTPException(400, str(e)) from e

    birth_time = _resolved_birth_time(body)
    time_unknown = bool(body.time_unknown)
    y, m, d, hour, minute, second = _parse_birth(body.birth_date, birth_time)
    try:
        chart = calculate_chart(
            y, m, d, hour, minute, second,
            lat=geo["lat"], lon=geo["lon"],
        )
    except Exception as e:  # noqa: BLE001
        raise HTTPException(500, f"Chart calculation failed: {e}") from e

    natal_id = None
    if body.save:
        if current is None:
            raise HTTPException(401, "Not authenticated")
        # Ignore client-supplied user_id — act as the session user only.
        user = current
        owner_id = current.id
        label = (body.label or "").strip() or ("Me" if body.slot_kind == "self" else "Friend")
        slot_kind = body.slot_kind if body.slot_kind in ("self", "friend") else "self"

        row = None
        if body.natal_chart_id is not None:
            row = db.get(NatalChart, body.natal_chart_id)
            if not row or row.user_id != owner_id:
                raise HTTPException(404, "Chart not found")
            # Freeze role on update — FE must create a new row to change Me ↔ Friend.
            if slot_kind != (row.slot_kind or "self"):
                raise HTTPException(
                    400,
                    "Use update without changing role, or save as a new person.",
                )
            row.label = label[:128]
            # Relationship label: people may be person|partner; self stays self.
            if slot_kind == "friend":
                role_in = (getattr(body, "role", None) or getattr(row, "role", None) or "person")
                row.role = role_in if role_in in ("person", "partner") else "person"
            else:
                row.role = "self"
            row.birth_date = body.birth_date
            row.birth_time = birth_time
            row.time_unknown = time_unknown
            row.birth_city = body.birth_city
            row.lat = geo["lat"]
            row.lon = geo["lon"]
            row.timezone = chart.get("timezone")
            row.chart_json = chart
            db.commit()
            db.refresh(row)
            natal_id = row.id
        else:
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
            count = db.query(NatalChart).filter(NatalChart.user_id == owner_id).count()
            if count >= MAX_CHARTS_PER_USER:
                raise HTTPException(
                    400,
                    f"Chart limit reached ({MAX_CHARTS_PER_USER}/user). "
                    "Delete a saved person before adding another.",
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
                birth_date=body.birth_date,
                birth_time=birth_time,
                time_unknown=time_unknown,
                birth_city=body.birth_city,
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


@router.get("/charts/{user_id}")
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


@router.patch("/charts/{chart_id}")
def rename_chart(chart_id: int, body: ChartLabelPatch, db: Session = Depends(get_db)):
    row = db.get(NatalChart, chart_id)
    if not row:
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
        "slot_kind": row.slot_kind,
        "role": getattr(row, "role", None)
        or ("self" if (row.slot_kind or "self") != "friend" else "person"),
    }


@router.delete("/charts/{chart_id}")
def delete_chart(
    chart_id: int,
    user_id: int = Query(..., description="Owner user id"),
    db: Session = Depends(get_db),
):
    row = db.get(NatalChart, chart_id)
    if not row or row.user_id != user_id:
        raise HTTPException(404, "Chart not found")
    db.delete(row)
    db.commit()
    return {"ok": True, "id": chart_id}


@router.get("/transits/today", response_model=TransitResponse)
def transits_today(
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
):
    # Bucket ephemeris at 07:00 in the account timezone for novelty day D and D-1
    # so refreshes are stable within the day (Daily Novelty Contract).
    user = None
    if user_id is not None:
        user = db.get(User, user_id)
        if not user:
            raise HTTPException(404, "User not found")
    tz_name = _account_tz_name(user)
    day = hkt_today(tz_name)
    when_today = hkt_bucket_instant(day, tz_name)
    when_yest = hkt_bucket_instant(day - timedelta(days=1), tz_name)

    transit = calculate_transits(when_today)
    prev_transit = calculate_transits(when_yest)
    overlay = None
    prev_overlay = None
    natal = None
    if natal_chart_id:
        row = db.get(NatalChart, natal_chart_id)
        if not row:
            raise HTTPException(404, "Natal chart not found")
        natal = row.chart_json
        overlay = overlay_transits(natal, transit)
        prev_overlay = overlay_transits(natal, prev_transit)
        annotate_bridged_channel_windows(
            natal,
            overlay,
            day,
            tz_name,
            calc_transit=calculate_transits,
            calc_overlay=overlay_transits,
        )

    owned_names: list[str] = []
    inventory_notes: dict[str, str] = {}
    usual_names: list[str] = []
    usual_when_by_name: dict[str, str] = {}
    bio_unlocked = False
    history: list[dict] = []
    avoid_move_texts: list[str] = []
    avoid_move_texts_today: list[str] = []
    pinned_kit_item_ids: set[str] = set()
    avoid_supplement_ids: set[str] = set()
    # User taps stay on the account-TZ calendar day (midnight). Offered uniqueness
    # rows use the 07:00 novelty `day` so Today does not flip at midnight.
    completion_day = day
    if user is not None:
        bio_unlocked = _user_has_biohacking(user) and not preview_as_free
        completion_day = _account_today(user)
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
        pinned_kit_item_ids = _done_kit_pick_ids(
            db,
            user_id=user_id,
            natal_chart_id=natal_chart_id,
            novelty_day=day,
            tz_name=tz_name,
        )
        avoid_supplement_ids = _avoid_supplement_ids(history, day)

    prev_indication = None
    if natal is not None:
        # Chip baseline for vs_yesterday energy/space deltas (no novelty recurse)
        prev_indication = derive_today_indication(
            natal,
            prev_transit,
            prev_overlay,
            day=day - timedelta(days=1),
            tz_name=tz_name,
            chart_key=str(natal_chart_id) if natal_chart_id is not None else None,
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
        calc_transit=calculate_transits,
        calc_overlay=overlay_transits if natal else None,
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
    )

    # Seed offered Move, fact, and kit on the novelty day (done=False). Never
    # overwrite an existing row. Show-up and Protocols I-did-it stay on the
    # midnight calendar; these rows are not tappable practice items except the Move.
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
        recall = _build_reflection_recall(
            db,
            user_id=user_id,
            chart_id=natal_chart_id,
            today_day=completion_day,
            moment=indication.get("moment"),
            newly_defined_centers=(overlay or {}).get("newly_defined_centers") or [],
        )
        if recall is not None:
            indication["reflection_recall"] = recall

    return TransitResponse(transit=transit, overlay=overlay, indication=indication)



@router.get("/transits/upcoming", response_model=UpcomingSkyResponse)
def transits_upcoming(
    natal_chart_id: int | None = None,
    user_id: int | None = Query(
        None,
        description="Session user; used to confirm the account exists (same as /transits/today).",
    ),
    db: Session = Depends(get_db),
):
    """Next 7 novelty days (tomorrow through day+7) at the same bucket as /transits/today."""
    # Same novelty day + bucket helper as GET /transits/today — not midnight completions,
    # and not a hardcoded timezone call of its own. Item 12 rebase follows automatically.
    day = hkt_today()
    natal = None
    if user_id is not None:
        user = db.get(User, user_id)
        if not user:
            raise HTTPException(404, "User not found")
    if natal_chart_id:
        row = db.get(NatalChart, natal_chart_id)
        if not row:
            raise HTTPException(404, "Natal chart not found")
        natal = row.chart_json

    payload = compute_upcoming_horizon(
        natal=natal,
        day=day,
        calc_transit=calculate_transits,
        calc_overlay=overlay_transits if natal else None,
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


@router.post("/inventory")
def add_inventory(
    body: InventoryItemIn,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    # Ignore client-supplied user_id — act as the session user only.
    user = current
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

    # Case-insensitive dedupe among active items — return existing (no duplicate row).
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
        # A re-add is a new Shelf row for cadence. Old Usual chips do not return.
        inactive.is_usual = False
        inactive.usual_when = None
        inactive.usual_days = None
        if body.notes:
            inactive.notes = body.notes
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
        active=body.active,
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


@router.delete("/inventory/{item_id}")
def delete_inventory(
    item_id: int,
    user_id: int = Query(..., description="Owner user id"),
    db: Session = Depends(get_db),
):
    item = db.get(SupplementInventory, item_id)
    if not item or item.user_id != user_id:
        raise HTTPException(404, "Inventory item not found")
    item.active = False
    db.commit()
    return {"ok": True, "id": item_id}


@router.patch("/inventory/{item_id}")
def patch_inventory(
    item_id: int,
    body: InventoryItemPatch,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Self-only update for Your usual cadence on a Shelf item."""
    item = db.get(SupplementInventory, item_id)
    if not item or item.user_id != current.id or not item.active:
        raise HTTPException(404, "Inventory item not found")
    fields = body.model_fields_set
    parsed_days = None
    if "usual_days" in fields:
        parsed_days = _parse_posted_usual_days(body.usual_days)

    will_usual = bool(item.is_usual)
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
    if "usual_when" in fields and body.usual_when is not None:
        raw = str(body.usual_when).strip().lower()
        if raw == "":
            item.usual_when = None
        elif raw in ("morning", "midday", "evening"):
            item.usual_when = raw
            # Setting a daypart implies usual.
            item.is_usual = True
        else:
            raise HTTPException(400, "usual_when must be morning, midday, evening, or empty")
    # Bank when may pre-suggest a daypart when marking usual without one.
    if item.is_usual and not item.usual_when:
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


@router.get("/inventory/{user_id}")
def list_inventory(
    user_id: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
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


@router.post("/biohack/protocol")
def protocol(
    body: ProtocolRequest,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    # Ignore client-supplied user_id — act as the session user only.
    user = current
    owner_id = current.id

    q = db.query(NatalChart).filter(NatalChart.user_id == owner_id)
    if body.natal_chart_id:
        q = q.filter(NatalChart.id == body.natal_chart_id)
    natal_row = q.order_by(NatalChart.id.desc()).first()
    if not natal_row:
        raise HTTPException(404, "No natal chart for user: calculate & save one first")

    # Same 07:00 novelty buckets as /transits/today, in the account timezone
    tz_name = _account_tz_name(user)
    day = hkt_today(tz_name)
    when_today = hkt_bucket_instant(day, tz_name)
    when_yest = hkt_bucket_instant(day - timedelta(days=1), tz_name)
    natal = natal_row.chart_json
    transit = calculate_transits(when_today)
    prev_transit = calculate_transits(when_yest)
    overlay = overlay_transits(natal, transit)
    prev_overlay = overlay_transits(natal, prev_transit)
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
    completion_day = _account_today(user)
    history, avoid_move_texts, avoid_move_texts_today = _move_selection_context(
        db,
        user_id=owner_id,
        natal_chart_id=natal_row.id,
        completion_day=completion_day,
        novelty_day=day,
        tz_name=tz_name,
    )
    pinned_kit_item_ids = _done_kit_pick_ids(
        db,
        user_id=owner_id,
        natal_chart_id=natal_row.id,
        novelty_day=day,
        tz_name=tz_name,
    )
    avoid_supplement_ids = _avoid_supplement_ids(history, day)
    prev_indication = derive_today_indication(
        natal,
        prev_transit,
        prev_overlay,
        day=day - timedelta(days=1),
        tz_name=tz_name,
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
        calc_transit=calculate_transits,
        calc_overlay=overlay_transits,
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
    )
    proto = maybe_synthesize(proto)

    # Persist weekly snapshot
    week_start = date.today()
    snap = WeeklyProtocol(user_id=owner_id, week_start=week_start, protocol_json=proto)
    db.add(snap)
    db.commit()
    db.refresh(snap)
    record_usage_event(
        user=user,
        event_type="protocol_generated",
        metadata={
            "protocol_id": snap.id,
            "natal_chart_id": natal_row.id,
        },
    )

    return {
        "entitlement": {
            "subscription_tier": user.subscription_tier,
            "biohacking_enabled": user.biohacking_enabled,
        },
        "overlay": overlay,
        "indication": indication,
        "protocol": proto,
    }





@router.post("/usage/page-view", status_code=204)
def usage_page_view(body: PageViewIn):
    """Best-effort primary-nav page visit. Always 204; never fails the caller."""
    try:
        record_page_view(path=body.path, user_id=body.user_id)
    except Exception:  # noqa: BLE001
        pass
    return Response(status_code=204)


@router.post("/usage/literacy", status_code=204)
def usage_literacy(
    body: LiteracyEventIn,
    current: User | None = Depends(get_optional_user),
):
    """Authenticated best-effort How to read event. Always 204; never fails the caller."""
    try:
        if current is None:
            return Response(status_code=204)
        record_literacy_event(
            user=current,
            action=body.action,
            variant=body.variant,
            step_id=body.step_id,
        )
    except Exception:  # noqa: BLE001
        pass
    return Response(status_code=204)


@router.get("/admin/usage/events", response_model=UsageEventsPage)
def admin_usage_events(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    day: str | None = Query(None, description="HKT calendar day YYYY-MM-DD"),
    event_type: str | None = Query(None, description="login|signup|chart_generated|protocol_generated|page_view|literacy_event"),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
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
):
    require_admin_user(db, actor_user_id)
    fd = date.fromisoformat(from_day) if from_day else None
    td = date.fromisoformat(to_day) if to_day else None
    return stats_daily(db, from_day=fd, to_day=td)


@router.get("/admin/usage/stats/weekly", response_model=list[UsageStatsWeek])
def admin_usage_stats_weekly(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    weeks: int = Query(12, ge=1, le=52),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
    return stats_weekly(db, weeks=weeks)


@router.get("/admin/usage/stats/monthly", response_model=list[UsageStatsMonth])
def admin_usage_stats_monthly(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    months: int = Query(12, ge=1, le=36),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
    return stats_monthly(db, months=months)


@router.post("/admin/usage/backfill")
def admin_usage_backfill(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    db: Session = Depends(get_db),
):
    """Optional idempotent historical backfill from natal_charts / weekly_protocols."""
    require_admin_user(db, actor_user_id)
    return backfill_usage_from_history(db)


@router.get("/admin/overview/pulse", response_model=AdminOverviewPulseOut)
def admin_overview_pulse(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
    return overview_new_user_pulse(db)


@router.get("/admin/insights", response_model=AdminInsightsOut)
def admin_insights(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    period: int = Query(30, description="7 | 30 | 90"),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
    if period not in (7, 30, 90):
        raise HTTPException(400, "period must be 7, 30, or 90")
    return compute_insights(db, period_days=period)


@router.get("/admin/users", response_model=AdminUsersPage)
def admin_users_list(
    actor_user_id: int = Query(..., description="Acting admin user id"),
    q: str | None = Query(None, description="Search name/email/username"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    sort: str = Query("joined_desc", description="joined_desc | last_login_desc"),
    include_seed: bool = Query(True, description="Include seed/dev (.local) accounts"),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
    total, items = list_admin_users(
        db, q=q, limit=limit, offset=offset, sort=sort, include_seed=include_seed
    )
    return {"total": total, "items": items}


@router.get("/admin/users/{user_id}", response_model=AdminUserDetailOut)
def admin_user_detail(
    user_id: int,
    actor_user_id: int = Query(..., description="Acting admin user id"),
    db: Session = Depends(get_db),
):
    require_admin_user(db, actor_user_id)
    detail = get_admin_user_detail(db, user_id)
    if not detail:
        raise HTTPException(404, "User not found")
    return detail

@router.post("/api/v2/telemetry/ingest")
@router.post("/v2/telemetry/ingest")
def telemetry_ingest(body: TelemetryIn, db: Session = Depends(get_db)):
    """V2 stub: accept wearable daily metrics for future protocol merge."""
    user = db.get(User, body.user_id)
    if not user:
        raise HTTPException(404, "User not found")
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
        db.commit()
        db.refresh(row)
    return {"status": "accepted", "id": row.id, "note": "V2 stub, not yet merged into protocols"}

@router.post("/soul/sync", response_model=SoulSyncOut)
def soul_sync(
    body: SoulSyncIn,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    """Aura Alchemy between two natal charts owned by the same user."""
    if body.self_chart_id == body.friend_chart_id:
        raise HTTPException(400, "Pick two different charts")
    if body.context not in CONTEXT_IDS:
        raise HTTPException(400, "Invalid context")

    # Ignore client-supplied user_id — act as the session user only.
    user = current
    owner_id = current.id
    # Soft Pro gate (same truth as Protocols FE): Free cannot run Soul sync.
    # Preview-as-Free is FE-only; DB-Pro accounts still pass here.
    if not _user_has_biohacking(user):
        raise HTTPException(403, "Soul sync requires Pro")

    self_row = db.get(NatalChart, body.self_chart_id)
    friend_row = db.get(NatalChart, body.friend_chart_id)
    if not self_row or not friend_row:
        raise HTTPException(404, "Chart not found")
    if self_row.user_id != owner_id or friend_row.user_id != owner_id:
        raise HTTPException(403, "Chart not owned by user")

    chart_a = self_row.chart_json or {}
    chart_b = friend_row.chart_json or {}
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
        friend_meta={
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
        },
    )
    return result

