"""Product usage events + admin allowlist helpers."""

from __future__ import annotations

import logging
import re
import threading
import time
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from typing import Any, Literal
from urllib.parse import urlsplit

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from .config import get_settings
from .database import SessionLocal
from .models import (
    NatalChart,
    ProtocolCompletion,
    SoulConnection,
    SoulInvite,
    SupplementInventory,
    UsageEvent,
    User,
    WeeklyProtocol,
)
from .time_utils import utcnow_naive

logger = logging.getLogger(__name__)

EventType = Literal[
    "login",
    "signup",
    "chart_generated",
    "protocol_generated",
    "page_view",
    "literacy_event",
    "password_reset_sent",
    "password_reset_failed",
    "client_error",
    "soul_invite_created",
    "soul_invite_previewed",
    "soul_invite_accepted",
    "soul_connection_approved",
]
EVENT_TYPES = (
    "login",
    "signup",
    "chart_generated",
    "protocol_generated",
    "page_view",
    "literacy_event",
    "password_reset_sent",
    "password_reset_failed",
    "client_error",
    "soul_invite_created",
    "soul_invite_previewed",
    "soul_invite_accepted",
    "soul_connection_approved",
)
CLIENT_ERROR_SOURCES = (
    "route_boundary",
    "global_boundary",
    "window_error",
    "unhandled_rejection",
)
ACTION_EVENT_TYPES = ("login", "signup", "chart_generated", "protocol_generated")
SOUL_LINK_EVENT_TYPES = (
    "soul_invite_created",
    "soul_invite_previewed",
    "soul_invite_accepted",
    "soul_connection_approved",
)
LITERACY_ACTIONS = ("open", "got_it", "jump")
LITERACY_VARIANTS = ("today", "chart", "soul", "protocols")
FUNNEL_STEP_LABELS = (
    ("signed_up", "Signed up"),
    ("me_natal", "Me natal"),
    ("today_view", "Today view"),
    ("move_done", "Move done"),
)

# Primary nav pages only (Header.tsx). Stats key → exact path.
PAGE_PATHS: dict[str, str] = {
    "home": "/",
    "protocols": "/biohack",
    "today": "/transits",
    "chart": "/profile",
    "soul": "/soul",
}
PATH_TO_PAGE: dict[str, str] = {v: k for k, v in PAGE_PATHS.items()}
PAGE_KEYS = tuple(PAGE_PATHS.keys())

# Best-effort in-process debounce for Strict Mode double-mount.
_PAGE_VIEW_DEBOUNCE_SEC = 2.0
_page_view_lock = threading.Lock()
_page_view_recent: dict[tuple[str, str], float] = {}


def admin_email_set() -> set[str]:
    raw = get_settings().admin_emails or ""
    return {e.strip().lower() for e in raw.split(",") if e.strip()}


def is_admin_email(email: str | None) -> bool:
    if not email:
        return False
    return email.strip().lower() in admin_email_set()


def require_admin_user(db: Session, actor_user_id: int) -> User:
    from fastapi import HTTPException

    user = db.get(User, actor_user_id)
    if not user or not bool(getattr(user, "is_admin", False)):
        raise HTTPException(status_code=403, detail="Admin only")
    return user


def normalize_page_path(raw: str | None) -> str:
    """Strip query/hash; collapse empty/trailing slash to /; keep known prefixes exact."""
    if raw is None:
        return "/"
    s = str(raw).strip()
    if not s:
        return "/"
    # Drop scheme/host if a full URL sneaks in; keep path only.
    try:
        parts = urlsplit(s if "://" in s else f"http://local{s if s.startswith('/') else '/' + s}")
        path = parts.path or "/"
    except Exception:  # noqa: BLE001
        path = s.split("?", 1)[0].split("#", 1)[0]
    if not path.startswith("/"):
        path = "/" + path
    if path != "/" and path.endswith("/"):
        path = path.rstrip("/") or "/"
    return path or "/"


def page_key_for_path(path: str) -> str | None:
    return PATH_TO_PAGE.get(normalize_page_path(path))


def _empty_page_visits() -> dict[str, dict[str, int]]:
    return {k: {"views": 0, "unique_users": 0} for k in PAGE_KEYS}


def record_usage_event(
    *,
    user: User | None = None,
    user_id: int | None = None,
    email: str | None = None,
    event_type: str,
    metadata: dict[str, Any] | None = None,
) -> None:
    """Best-effort append. Never raises to callers — primary request must stay 200."""
    if event_type not in EVENT_TYPES:
        logger.warning("unknown usage event_type=%s", event_type)
        return
    uid = user_id if user_id is not None else (user.id if user else None)
    snap_email = (email if email is not None else (user.email if user else "")) or ""
    # Anonymous allowed only for page_view, mail delivery, and sanitized client error telemetry.
    if uid is None and not snap_email and event_type not in (
        "page_view",
        "password_reset_sent",
        "password_reset_failed",
        "client_error",
        "soul_invite_previewed",
    ):
        return
    db = SessionLocal()
    try:
        db.add(
            UsageEvent(
                user_id=uid,
                email=snap_email[:255],
                event_type=event_type,
                created_at=utcnow_naive(),
                metadata_json=metadata or None,
            )
        )
        db.commit()
    except Exception:  # noqa: BLE001
        logger.exception("usage event write failed type=%s user_id=%s", event_type, uid)
        try:
            db.rollback()
        except Exception:  # noqa: BLE001
            pass
    finally:
        db.close()


def _page_view_debounced(uid: int | None, page: str) -> bool:
    """Return True if this write should be skipped (recent duplicate)."""
    key = (str(uid) if uid is not None else "anon", page)
    now = time.monotonic()
    with _page_view_lock:
        last = _page_view_recent.get(key)
        # Prune stale entries opportunistically
        stale = [k for k, t in _page_view_recent.items() if now - t > _PAGE_VIEW_DEBOUNCE_SEC * 5]
        for k in stale:
            _page_view_recent.pop(k, None)
        if last is not None and (now - last) < _PAGE_VIEW_DEBOUNCE_SEC:
            return True
        _page_view_recent[key] = now
        return False


def record_page_view(
    *,
    path: str,
    user_id: int | None = None,
    client_info: dict[str, str] | None = None,
) -> bool:
    """
    Best-effort page_view for a known primary-nav path.
    Returns True if a row was attempted/written, False if ignored (unknown path / debounce).
    Never raises.
    """
    from .client_telemetry import client_meta_fields, touch_user_client

    try:
        norm = normalize_page_path(path)
        page = page_key_for_path(norm)
        if page is None:
            return False
        if _page_view_debounced(user_id, page):
            return False
        snap_email = ""
        meta: dict[str, Any] = {"page": page, "path": PAGE_PATHS[page]}
        meta.update(client_meta_fields(client_info))
        db = SessionLocal()
        try:
            u = db.get(User, user_id) if user_id is not None else None
            if u and u.email:
                snap_email = u.email
            db.add(
                UsageEvent(
                    user_id=user_id,
                    email=snap_email[:255],
                    event_type="page_view",
                    created_at=utcnow_naive(),
                    metadata_json=meta,
                )
            )
            db.commit()
            if u is not None and client_info:
                touch_user_client(db, u, client_info)
        except Exception:  # noqa: BLE001
            logger.exception("page_view write failed path=%s user_id=%s", path, user_id)
            try:
                db.rollback()
            except Exception:  # noqa: BLE001
                pass
            return False
        finally:
            db.close()
        return True
    except Exception:  # noqa: BLE001
        logger.exception("record_page_view failed path=%s user_id=%s", path, user_id)
        return False


def _parse_day(s: str) -> date:
    y, m, d = (int(x) for x in s.split("-"))
    return date(y, m, d)


def _day_bounds(d: date) -> tuple[datetime, datetime]:
    start = datetime(d.year, d.month, d.day)
    end = start + timedelta(days=1)
    return start, end


def list_usage_events(
    db: Session,
    *,
    limit: int = 50,
    offset: int = 0,
    day: str | None = None,
    event_type: str | None = None,
) -> tuple[int, list[dict[str, Any]]]:
    q = db.query(UsageEvent)
    if event_type:
        if event_type == "soul_link":
            q = q.filter(UsageEvent.event_type.in_(SOUL_LINK_EVENT_TYPES))
        elif event_type not in EVENT_TYPES:
            return 0, []
        else:
            q = q.filter(UsageEvent.event_type == event_type)
    else:
        # Default logbook: action types only — do not flood with page_view.
        q = q.filter(UsageEvent.event_type.in_(ACTION_EVENT_TYPES))
    if day:
        d = _parse_day(day)
        start, end = hkt_day_bounds_utc(d)
        q = q.filter(UsageEvent.created_at >= start, UsageEvent.created_at < end)
    total = q.count()
    rows = (
        q.order_by(UsageEvent.created_at.desc(), UsageEvent.id.desc())
        .offset(max(0, offset))
        .limit(min(max(1, limit), 200))
        .all()
    )
    user_ids = {r.user_id for r in rows if r.user_id is not None}
    users = (
        {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()}
        if user_ids
        else {}
    )
    items: list[dict[str, Any]] = []
    for r in rows:
        u = users.get(r.user_id) if r.user_id is not None else None
        email = r.email or ((u.email if u else "") or "")
        items.append(
            {
                "id": r.id,
                "user_id": r.user_id,
                "email": r.email,
                "display_name": (u.display_name if u else "") or "",
                "username": (u.username if u else None),
                "event_type": r.event_type,
                "created_at": r.created_at,
                "metadata": r.metadata_json or {},
                "is_seed_or_dev": (
                    is_seed_or_dev_user(u) if u is not None else _is_seed_or_dev_email(email)
                ),
            }
        )
    return total, items


def _page_from_meta(meta: dict[str, Any] | None) -> str | None:
    if not meta:
        return None
    page = meta.get("page")
    if isinstance(page, str) and page in PAGE_PATHS:
        return page
    path = meta.get("path")
    if isinstance(path, str):
        return page_key_for_path(path)
    return None


def _aggregate_rows(
    rows: list[tuple[Any, ...]],
    *,
    seed_ids: set[int],
    extra_active_users: set[int] | None = None,
) -> dict[str, Any]:
    logins = 0
    login_users: set[int] = set()
    active_users_set: set[int] = {
        int(uid) for uid in (extra_active_users or ()) if uid not in seed_ids
    }
    charts = 0
    protocols = 0
    page_visits = _empty_page_visits()
    page_users: dict[str, set[int]] = {k: set() for k in PAGE_KEYS}
    for et, uid, meta in rows:
        if uid is not None and uid in seed_ids:
            continue
        if uid is not None:
            active_users_set.add(int(uid))
        if et == "login":
            logins += 1
            if uid is not None:
                login_users.add(int(uid))
        elif et == "chart_generated":
            charts += 1
        elif et == "protocol_generated":
            protocols += 1
        elif et == "page_view":
            page = _page_from_meta(meta if isinstance(meta, dict) else None)
            if page is None:
                continue
            page_visits[page]["views"] += 1
            if uid is not None:
                page_users[page].add(int(uid))
    for k in PAGE_KEYS:
        page_visits[k]["unique_users"] = len(page_users[k])
    return {
        "logins": logins,
        "unique_users_logged_in": len(login_users),
        "active_users": len(active_users_set),
        "charts_generated": charts,
        "protocols_generated": protocols,
        "page_visits": page_visits,
    }


def _aggregate_bucket(
    db: Session,
    start: datetime,
    end: datetime,
    *,
    seed_ids: set[int] | None = None,
) -> dict[str, Any]:
    if seed_ids is None:
        seed_ids = _seed_user_id_set(db)
    rows = (
        db.query(UsageEvent.event_type, UsageEvent.user_id, UsageEvent.metadata_json)
        .filter(UsageEvent.created_at >= start, UsageEvent.created_at < end)
        .all()
    )
    return _aggregate_rows(rows, seed_ids=seed_ids)


def _move_users_by_hkt_day(
    db: Session,
    start_d: date,
    end_d: date,
    *,
    seed_ids: set[int],
) -> dict[date, set[int]]:
    win_start, _ = hkt_day_bounds_utc(start_d)
    _, win_end = hkt_day_bounds_utc(end_d)
    rows = (
        db.query(
            ProtocolCompletion.day,
            ProtocolCompletion.updated_at,
            ProtocolCompletion.user_id,
        )
        .filter(
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.kind == "move",
            ProtocolCompletion.item_id.notlike("today-fact:%"),
            or_(
                and_(
                    ProtocolCompletion.updated_at >= win_start,
                    ProtocolCompletion.updated_at < win_end,
                ),
                and_(
                    ProtocolCompletion.updated_at.is_(None),
                    ProtocolCompletion.day >= start_d,
                    ProtocolCompletion.day <= end_d,
                ),
            ),
        )
        .all()
    )
    out: dict[date, set[int]] = {}
    for d, upd, uid in rows:
        if uid is None or uid in seed_ids:
            continue
        hkt_d = hkt_calendar_date(upd) if upd is not None else d
        if hkt_d is not None and start_d <= hkt_d <= end_d:
            out.setdefault(hkt_d, set()).add(int(uid))
    return out


def stats_daily(
    db: Session,
    *,
    from_day: date | None = None,
    to_day: date | None = None,
) -> list[dict[str, Any]]:
    today = hkt_today_date()
    end_d = to_day or today
    start_d = from_day or (end_d - timedelta(days=13))
    if start_d > end_d:
        start_d, end_d = end_d, start_d
    seed_ids = _seed_user_id_set(db)
    win_start, _ = hkt_day_bounds_utc(start_d)
    _, win_end = hkt_day_bounds_utc(end_d)
    all_rows = (
        db.query(
            UsageEvent.created_at,
            UsageEvent.event_type,
            UsageEvent.user_id,
            UsageEvent.metadata_json,
        )
        .filter(UsageEvent.created_at >= win_start, UsageEvent.created_at < win_end)
        .all()
    )
    buckets: dict[date, list[tuple[Any, ...]]] = {}
    for created_at, et, uid, meta in all_rows:
        if created_at is None:
            continue
        b_day = hkt_calendar_date(created_at)
        buckets.setdefault(b_day, []).append((et, uid, meta))
    move_users_by_day = _move_users_by_hkt_day(db, start_d, end_d, seed_ids=seed_ids)
    out: list[dict[str, Any]] = []
    d = start_d
    while d <= end_d:
        day_move_users = move_users_by_day.get(d, set())
        agg = _aggregate_rows(
            buckets.get(d, []),
            seed_ids=seed_ids,
            extra_active_users=day_move_users,
        )
        out.append({"day": d.isoformat(), "moves_completed": len(day_move_users), **agg})
        d += timedelta(days=1)
    return out


def stats_weekly(
    db: Session,
    *,
    weeks: int = 12,
) -> list[dict[str, Any]]:
    today = hkt_today_date()
    # Monday of the current Asia/Hong_Kong ISO calendar week.
    monday = hkt_week_monday(today)
    seed_ids = _seed_user_id_set(db)
    first_day = monday - timedelta(weeks=weeks - 1)
    last_day = monday + timedelta(days=6)
    first_start, _ = hkt_day_bounds_utc(first_day)
    last_end, _ = hkt_day_bounds_utc(monday + timedelta(days=7))
    all_rows = (
        db.query(
            UsageEvent.created_at,
            UsageEvent.event_type,
            UsageEvent.user_id,
            UsageEvent.metadata_json,
        )
        .filter(UsageEvent.created_at >= first_start, UsageEvent.created_at < last_end)
        .all()
    )
    buckets: dict[date, list[tuple[Any, ...]]] = {}
    for created_at, et, uid, meta in all_rows:
        if created_at is None:
            continue
        b_monday = hkt_week_monday(hkt_calendar_date(created_at))
        buckets.setdefault(b_monday, []).append((et, uid, meta))
    move_users_by_day = _move_users_by_hkt_day(db, first_day, last_day, seed_ids=seed_ids)
    out: list[dict[str, Any]] = []
    for i in range(weeks - 1, -1, -1):
        week_start = monday - timedelta(weeks=i)
        iso = week_start.isocalendar()
        key = f"{iso.year}-W{iso.week:02d}"
        week_move_count = 0
        week_move_users: set[int] = set()
        for offset in range(7):
            du = move_users_by_day.get(week_start + timedelta(days=offset), set())
            week_move_count += len(du)
            week_move_users.update(du)
        agg = _aggregate_rows(
            buckets.get(week_start, []),
            seed_ids=seed_ids,
            extra_active_users=week_move_users,
        )
        out.append(
            {
                "week": key,
                "week_start": week_start.isoformat(),
                "moves_completed": week_move_count,
                **agg,
            }
        )
    return out


def stats_monthly(
    db: Session,
    *,
    months: int = 12,
) -> list[dict[str, Any]]:
    today = hkt_today_date()
    # First day of current HKT calendar month, then walk back
    first = date(today.year, today.month, 1)
    months_list: list[date] = []
    cur = first
    for _ in range(months):
        months_list.append(cur)
        if cur.month == 1:
            cur = date(cur.year - 1, 12, 1)
        else:
            cur = date(cur.year, cur.month - 1, 1)
    months_list.reverse()
    seed_ids = _seed_user_id_set(db)
    move_by_month: dict[tuple[int, int], int] = {}
    move_users_by_month: dict[tuple[int, int], set[int]] = {}
    if months_list:
        m_last = months_list[-1]
        if m_last.month == 12:
            last_bound = date(m_last.year + 1, 1, 1) - timedelta(days=1)
        else:
            last_bound = date(m_last.year, m_last.month + 1, 1) - timedelta(days=1)
        move_users_by_day = _move_users_by_hkt_day(db, months_list[0], last_bound, seed_ids=seed_ids)
        for md, uids in move_users_by_day.items():
            mk = (md.year, md.month)
            move_by_month[mk] = move_by_month.get(mk, 0) + len(uids)
            move_users_by_month.setdefault(mk, set()).update(uids)
    rows_by_month: dict[tuple[int, int], list[tuple[Any, ...]]] = {}
    if months_list:
        m_first = months_list[0]
        m_last = months_list[-1]
        if m_last.month == 12:
            m_after_last = date(m_last.year + 1, 1, 1)
        else:
            m_after_last = date(m_last.year, m_last.month + 1, 1)
        range_start, _ = hkt_day_bounds_utc(m_first)
        range_end, _ = hkt_day_bounds_utc(m_after_last)
        all_rows = (
            db.query(
                UsageEvent.event_type,
                UsageEvent.user_id,
                UsageEvent.metadata_json,
                UsageEvent.created_at,
            )
            .filter(UsageEvent.created_at >= range_start, UsageEvent.created_at < range_end)
            .all()
        )
        for et, uid, meta, created_at in all_rows:
            if created_at is None:
                continue
            cd = hkt_calendar_date(created_at)
            rows_by_month.setdefault((cd.year, cd.month), []).append((et, uid, meta))
    out: list[dict[str, Any]] = []
    for m_start in months_list:
        key = f"{m_start.year:04d}-{m_start.month:02d}"
        mk = (m_start.year, m_start.month)
        agg = _aggregate_rows(
            rows_by_month.get(mk, []),
            seed_ids=seed_ids,
            extra_active_users=move_users_by_month.get(mk, set()),
        )
        out.append(
            {
                "month": key,
                "moves_completed": move_by_month.get(mk, 0),
                **agg,
            }
        )
    return out


def backfill_usage_from_history(db: Session) -> dict[str, int]:
    """Idempotent synthetic events from natal_charts / weekly_protocols."""
    added_charts = 0
    added_protocols = 0

    existing_chart_ids: set[int] = set()
    existing_protocol_ids: set[int] = set()
    for ev in db.query(UsageEvent).filter(
        UsageEvent.event_type.in_(("chart_generated", "protocol_generated"))
    ).all():
        meta = ev.metadata_json or {}
        if ev.event_type == "chart_generated" and meta.get("natal_chart_id") is not None:
            try:
                existing_chart_ids.add(int(meta["natal_chart_id"]))
            except (TypeError, ValueError):
                pass
        if ev.event_type == "protocol_generated" and meta.get("protocol_id") is not None:
            try:
                existing_protocol_ids.add(int(meta["protocol_id"]))
            except (TypeError, ValueError):
                pass

    users = {u.id: u for u in db.query(User).all()}

    for row in db.query(NatalChart).all():
        if row.id in existing_chart_ids:
            continue
        u = users.get(row.user_id)
        db.add(
            UsageEvent(
                user_id=row.user_id,
                email=(u.email if u else "")[:255],
                event_type="chart_generated",
                created_at=row.created_at or utcnow_naive(),
                metadata_json={
                    "natal_chart_id": row.id,
                    "saved": True,
                    "slot_kind": getattr(row, "slot_kind", None) or "self",
                    "backfill": True,
                },
            )
        )
        added_charts += 1

    for proto in db.query(WeeklyProtocol).all():
        if proto.id in existing_protocol_ids:
            continue
        u = users.get(proto.user_id)
        db.add(
            UsageEvent(
                user_id=proto.user_id,
                email=(u.email if u else "")[:255],
                event_type="protocol_generated",
                created_at=proto.created_at or utcnow_naive(),
                metadata_json={
                    "protocol_id": proto.id,
                    "natal_chart_id": None,
                    "backfill": True,
                },
            )
        )
        added_protocols += 1

    if added_charts or added_protocols:
        db.commit()
    return {"charts": added_charts, "protocols": added_protocols}


# --- Admin User Insights (Overview pulse / Insights / People) -----------------

HKT = ZoneInfo("Asia/Hong_Kong")


def _utcnow() -> datetime:
    return utcnow_naive()


def _as_naive_utc(dt: datetime) -> datetime:
    """Normalize aware/naive datetimes to naive UTC for comparisons with stored columns."""
    if dt.tzinfo is None:
        return dt
    return dt.astimezone(timezone.utc).replace(tzinfo=None)


def hkt_day_bounds_utc(d: date) -> tuple[datetime, datetime]:
    """UTC-naive [start, end) covering one Asia/Hong_Kong calendar day."""
    start_hkt = datetime(d.year, d.month, d.day, 0, 0, 0, tzinfo=HKT)
    end_hkt = start_hkt + timedelta(days=1)
    return _as_naive_utc(start_hkt), _as_naive_utc(end_hkt)


def hkt_today_date() -> date:
    return datetime.now(HKT).date()


def hkt_calendar_date(dt: datetime) -> date:
    """Asia/Hong_Kong calendar date of a stored naive-UTC or aware datetime."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(HKT).date()


def hkt_week_monday(d: date) -> date:
    """Monday of the HKT week containing `d` (Monday=0 … Sunday=6)."""
    return d - timedelta(days=d.weekday())


def hkt_period_bounds(period_days: int) -> tuple[datetime, datetime]:
    """UTC-naive [start, end) covering the last `period_days` HKT calendar days, including today."""
    today = hkt_today_date()
    start_day = today - timedelta(days=max(1, period_days) - 1)
    start, _ = hkt_day_bounds_utc(start_day)
    _, end = hkt_day_bounds_utc(today)
    return start, end


_DEV_SEED_EMAILS = frozenset({"dev.free@example.com", "dev.pro@example.com"})


def _is_seed_or_dev_email(email: str | None) -> bool:
    """Same heuristic as is_seed_or_dev_user, for emails without a User row."""
    value = (email or "").strip().lower()
    if value.endswith(".local"):
        return True
    if value.endswith("@test.hd-biohack.local"):
        return True
    if value in _DEV_SEED_EMAILS:
        return True
    return False


def is_seed_or_dev_user(user: User) -> bool:
    """Heuristic: local/test emails and auth_provider='dev' are seed/dev accounts."""
    if getattr(user, "auth_provider", None) == "dev":
        return True
    return _is_seed_or_dev_email(user.email)


def _seed_user_id_set(db: Session) -> set[int]:
    return {
        int(row[0])
        for row in db.query(User.id)
        .filter(
            or_(
                User.email.ilike("%.local"),
                User.email.in_(tuple(_DEV_SEED_EMAILS)),
                User.auth_provider == "dev",
            )
        )
        .all()
    }


def record_literacy_event(
    *,
    user: User,
    action: str,
    variant: str,
    step_id: str | None = None,
    client_info: dict[str, str] | None = None,
) -> None:
    """Best-effort How to read event. Never raises. Invalid metadata is skipped."""
    from .client_telemetry import client_meta_fields

    act = (action or "").strip()
    var = (variant or "").strip()
    if act not in LITERACY_ACTIONS or var not in LITERACY_VARIANTS:
        return
    metadata: dict[str, Any] = {"action": act, "variant": var}
    sid = (step_id or "").strip()
    if sid:
        metadata["step_id"] = sid
    metadata.update(client_meta_fields(client_info))
    record_usage_event(user=user, event_type="literacy_event", metadata=metadata)


def touch_last_login(db: Session, user: User, when: datetime | None = None) -> None:
    """Persist last_login_at on the request session (caller commits)."""
    user.last_login_at = when or _utcnow()


def _max_dt(*values: datetime | None) -> datetime | None:
    present = [v for v in values if v is not None]
    return max(present) if present else None


def _compute_platform_snapshot(
    db: Session,
    real_users: list[User],
    *,
    live_web_build: str | None = None,
) -> dict[str, Any]:
    """Compute benchmarks, platform splits, version matrix, and audience breakdowns."""
    from .client_telemetry import (
        PLATFORM_LABELS,
        PLATFORM_ORDER,
        classify_version_status,
        resolve_latest_benchmarks,
    )

    settings = get_settings()
    benchmarks = resolve_latest_benchmarks(
        real_users,
        cfg_ios=settings.latest_ios_version,
        cfg_android=settings.latest_android_version,
        cfg_web=settings.latest_web_version,
        live_web_build=live_web_build,
    )
    since_7d, _ = hkt_day_bounds_utc(hkt_today_date() - timedelta(days=6))
    real_ids = [u.id for u in real_users]
    max_event_by_user: dict[int, datetime] = {}
    if real_ids:
        from sqlalchemy import func as sqla_func

        for uid, dt in (
            db.query(UsageEvent.user_id, sqla_func.max(UsageEvent.created_at))
            .filter(UsageEvent.user_id.in_(real_ids))
            .group_by(UsageEvent.user_id)
            .all()
        ):
            if uid is not None and dt is not None:
                max_event_by_user[int(uid)] = dt
        for uid, dt in (
            db.query(ProtocolCompletion.user_id, sqla_func.max(ProtocolCompletion.updated_at))
            .filter(
                ProtocolCompletion.user_id.in_(real_ids),
                ProtocolCompletion.done.is_(True),
                ProtocolCompletion.kind == "move",
                ProtocolCompletion.item_id.notlike("today-fact:%"),
                ProtocolCompletion.updated_at.isnot(None),
            )
            .group_by(ProtocolCompletion.user_id)
            .all()
        ):
            if uid is not None and dt is not None:
                iuid = int(uid)
                prev = max_event_by_user.get(iuid)
                if prev is None or dt > prev:
                    max_event_by_user[iuid] = dt

    total_real = len(real_users)
    split_counts: dict[str, int] = {k: 0 for k in PLATFORM_ORDER}
    split_active_7d: dict[str, int] = {k: 0 for k in PLATFORM_ORDER}
    split_behind: dict[str, int] = {k: 0 for k in PLATFORM_ORDER}
    version_groups: dict[tuple[str, str, str], dict[str, Any]] = {}
    behind_total = 0
    not_seen_count = 0
    status_by_user: dict[int, str] = {}
    last_active_by_user: dict[int, datetime | None] = {}

    lang_counts: dict[str, int] = {}
    auth_counts: dict[str, int] = {}
    tz_counts: dict[str, int] = {}

    for u in real_users:
        plat_raw = (getattr(u, "last_platform", None) or "").strip()
        plat_key = plat_raw if plat_raw in ("ios_app", "android_app", "web_mobile", "web_desktop") else "none"
        app_v = (getattr(u, "last_app_version", None) or "").strip() or None
        web_v = (getattr(u, "last_web_version", None) or "").strip() or None
        seen_at = _max_dt(getattr(u, "last_seen_at", None), max_event_by_user.get(u.id), u.last_login_at)
        last_active_by_user[u.id] = seen_at

        st = classify_version_status(
            platform=None if plat_key == "none" else plat_key,
            app_version=app_v,
            web_version=web_v,
            latest_ios=benchmarks["latest_ios"],
            latest_android=benchmarks["latest_android"],
            latest_web=benchmarks["latest_web"],
        )
        status_by_user[u.id] = st
        split_counts[plat_key] += 1
        if plat_key == "none":
            not_seen_count += 1
        if seen_at is not None and seen_at >= since_7d:
            split_active_7d[plat_key] += 1
        if st in ("behind", "legacy"):
            split_behind[plat_key] += 1
            behind_total += 1
        if plat_key != "none":
            gkey = (plat_key, app_v or "", web_v or "")
            entry = version_groups.get(gkey)
            if entry is None:
                entry = {
                    "platform": plat_key,
                    "app_version": app_v,
                    "web_version": web_v,
                    "status": st,
                    "users": 0,
                    "last_seen_at": seen_at,
                }
                version_groups[gkey] = entry
            entry["users"] += 1
            if seen_at is not None and (entry["last_seen_at"] is None or seen_at > entry["last_seen_at"]):
                entry["last_seen_at"] = seen_at

        loc = (u.preferred_locale or "en").strip().lower()
        loc_key = (
            "nl"
            if loc.startswith("nl")
            else "es"
            if loc.startswith("es")
            else "en"
            if loc.startswith("en")
            else loc or "en"
        )
        lang_counts[loc_key] = lang_counts.get(loc_key, 0) + 1

        prov = (u.auth_provider or "password").strip().lower()
        prov_key = "google" if prov == "google" else "password" if prov in ("password", "email") else prov
        auth_counts[prov_key] = auth_counts.get(prov_key, 0) + 1

        tz = (u.preferred_timezone or "Asia/Hong_Kong").strip() or "Asia/Hong_Kong"
        tz_counts[tz] = tz_counts.get(tz, 0) + 1

    def _pct(count: int) -> float:
        return round(100.0 * count / total_real, 1) if total_real else 0.0

    splits = [
        {
            "key": k,
            "label": PLATFORM_LABELS[k],
            "count": split_counts[k],
            "pct": _pct(split_counts[k]),
            "active_7d": split_active_7d[k],
            "behind_count": split_behind[k],
        }
        for k in PLATFORM_ORDER
    ]

    plat_rank = {k: i for i, k in enumerate(PLATFORM_ORDER)}
    stat_rank = {"current": 0, "behind": 1, "legacy": 2, "unknown": 3}
    versions = sorted(
        version_groups.values(),
        key=lambda r: (plat_rank.get(r["platform"], 9), stat_rank.get(r["status"], 9), -r["users"]),
    )

    lang_labels = {"en": "English", "nl": "Nederlands", "es": "Español"}
    languages = [
        {"key": k, "label": lang_labels.get(k, k.upper()), "count": c, "pct": _pct(c)}
        for k, c in sorted(lang_counts.items(), key=lambda x: -x[1])
    ]
    auth_labels = {"google": "Google", "password": "Email / Password", "dev": "Dev"}
    auth_providers = [
        {"key": k, "label": auth_labels.get(k, k.title()), "count": c, "pct": _pct(c)}
        for k, c in sorted(auth_counts.items(), key=lambda x: -x[1])
    ]
    tz_sorted = sorted(tz_counts.items(), key=lambda x: -x[1])
    top_tz = tz_sorted[:5]
    other_tz = sum(c for _, c in tz_sorted[5:])
    timezones = [
        {"key": name, "label": name, "count": c, "pct": _pct(c)}
        for name, c in top_tz
    ]
    if other_tz > 0:
        timezones.append({"key": "other", "label": "Other", "count": other_tz, "pct": _pct(other_tz)})

    return {
        "total_accounts": total_real,
        "behind_total": behind_total,
        "not_seen_count": not_seen_count,
        "benchmarks": {
            "web_build": benchmarks["latest_web"],
            "ios_version": benchmarks["latest_ios"],
            "android_version": benchmarks["latest_android"],
        },
        "splits": splits,
        "versions": versions,
        "languages": languages,
        "auth_providers": auth_providers,
        "timezones": timezones,
        "_status_by_user": status_by_user,
        "_last_active_by_user": last_active_by_user,
    }


def compute_admin_platforms(
    db: Session,
    *,
    live_web_build: str | None = None,
) -> dict[str, Any]:
    """Admin Platforms tab payload: client split, version matrix, language, auth, timezones."""
    real_users = [u for u in db.query(User).all() if not is_seed_or_dev_user(u)]
    snap = _compute_platform_snapshot(db, real_users, live_web_build=live_web_build)
    snap.pop("_status_by_user", None)
    snap.pop("_last_active_by_user", None)
    return snap


def _compute_dau_wau(db: Session, real_users: list[User]) -> tuple[int, int, float | None]:
    today = hkt_today_date()
    start_today, end_today = hkt_day_bounds_utc(today)
    start_week, _ = hkt_day_bounds_utc(today - timedelta(days=6))
    real_ids = {u.id for u in real_users}

    dau_ids: set[int] = set()
    wau_ids: set[int] = set()
    for u in real_users:
        seen = _max_dt(getattr(u, "last_seen_at", None), u.last_login_at)
        if seen is not None:
            if start_today <= seen < end_today:
                dau_ids.add(u.id)
            if start_week <= seen < end_today:
                wau_ids.add(u.id)
    for uid, created in (
        db.query(UsageEvent.user_id, UsageEvent.created_at)
        .filter(
            UsageEvent.created_at >= start_week,
            UsageEvent.created_at < end_today,
            UsageEvent.user_id.isnot(None),
        )
        .all()
    ):
        if uid not in real_ids or created is None:
            continue
        wau_ids.add(int(uid))
        if created >= start_today:
            dau_ids.add(int(uid))
    week_start_d = today - timedelta(days=6)
    for uid, mday, upd in (
        db.query(
            ProtocolCompletion.user_id,
            ProtocolCompletion.day,
            ProtocolCompletion.updated_at,
        )
        .filter(
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.kind == "move",
            ProtocolCompletion.item_id.notlike("today-fact:%"),
            or_(
                and_(
                    ProtocolCompletion.updated_at >= start_week,
                    ProtocolCompletion.updated_at < end_today,
                ),
                and_(
                    ProtocolCompletion.updated_at.is_(None),
                    ProtocolCompletion.day >= week_start_d,
                    ProtocolCompletion.day <= today,
                ),
            ),
        )
        .all()
    ):
        if uid not in real_ids:
            continue
        iuid = int(uid)
        wau_ids.add(iuid)
        if upd is not None:
            if upd >= start_today:
                dau_ids.add(iuid)
        elif mday == today:
            dau_ids.add(iuid)
    dau = len(dau_ids)
    wau = len(wau_ids)
    stickiness = round(100.0 * dau / wau, 1) if wau else None
    return dau, wau, stickiness


def compute_mail_health(db: Session) -> dict[str, Any]:
    """Combine non-secret Resend config diagnostics with anonymous 7-day delivery events."""
    from .mail import mail_config_status

    cfg = mail_config_status()
    since_7d = _utcnow() - timedelta(days=7)
    rows = (
        db.query(UsageEvent)
        .filter(
            UsageEvent.event_type.in_(("password_reset_sent", "password_reset_failed")),
            UsageEvent.created_at >= since_7d,
        )
        .order_by(UsageEvent.created_at.desc(), UsageEvent.id.desc())
        .all()
    )
    sent_7d = 0
    failed_7d = 0
    last_failure_at: datetime | None = None
    last_failure_status: int | None = None
    last_failure_reason: str | None = None
    for row in rows:
        if row.event_type == "password_reset_sent":
            sent_7d += 1
        elif row.event_type == "password_reset_failed":
            failed_7d += 1
            if last_failure_at is None:
                last_failure_at = row.created_at
                meta = row.metadata_json if isinstance(row.metadata_json, dict) else {}
                raw_status = meta.get("status")
                if isinstance(raw_status, int):
                    last_failure_status = raw_status
                err_name = str(meta.get("error_name") or "").strip()
                err_msg = str(meta.get("error") or "").strip()
                if err_name and err_msg:
                    last_failure_reason = f"{err_name}: {err_msg}"[:180]
                elif err_msg or err_name:
                    last_failure_reason = (err_msg or err_name)[:180]
    return {
        **cfg,
        "sent_7d": sent_7d,
        "failed_7d": failed_7d,
        "last_failure_at": last_failure_at,
        "last_failure_status": last_failure_status,
        "last_failure_reason": last_failure_reason,
    }


_EMAIL_REDACT_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_BEARER_REDACT_RE = re.compile(r"(?i)bearer\s+[A-Za-z0-9._\-+/=]+")
_QUERY_URL_REDACT_RE = re.compile(r"(?i)(https?://[^\s?#]+)\?[^\s#]*")
_CLIENT_ERROR_DEBOUNCE_SEC = 60.0
_client_error_lock = threading.Lock()
_client_error_recent: dict[tuple[str, str, str], float] = {}


def sanitize_client_error_message(raw: str | None) -> str:
    """Redact emails, bearer tokens, and URL query strings; cap length at 160 chars."""
    text = str(raw or "")
    text = _EMAIL_REDACT_RE.sub("[redacted-email]", text)
    text = _BEARER_REDACT_RE.sub("Bearer [redacted]", text)
    text = _QUERY_URL_REDACT_RE.sub(r"\1", text)
    text = " ".join(text.split())
    return text[:160]


def sanitize_client_error_route(raw: str | None) -> str:
    """Keep pathname only (no origin, query, or fragment), capped at 80 chars."""
    value = str(raw or "").strip()
    if not value:
        return "/"
    try:
        path = urlsplit(value).path or "/"
    except Exception:  # noqa: BLE001
        path = value.split("?", 1)[0].split("#", 1)[0] or "/"
    if not path.startswith("/"):
        path = f"/{path}"
    return path[:80] or "/"


def _client_error_debounced(platform: str, route: str, message: str) -> bool:
    key = (platform, route, message[:60])
    now = time.monotonic()
    with _client_error_lock:
        last = _client_error_recent.get(key)
        if last is not None and now - last < _CLIENT_ERROR_DEBOUNCE_SEC:
            return True
        if len(_client_error_recent) > 256:
            stale = [
                k
                for k, t in _client_error_recent.items()
                if now - t > _CLIENT_ERROR_DEBOUNCE_SEC * 5
            ]
            for k in stale:
                _client_error_recent.pop(k, None)
            if len(_client_error_recent) >= 512:
                ordered = sorted(_client_error_recent.items(), key=lambda item: item[1])
                drop_count = max(1, len(ordered) // 4)
                for k, _ in ordered[:drop_count]:
                    _client_error_recent.pop(k, None)
        _client_error_recent[key] = now
    return False


def record_client_error(
    *,
    source: str,
    message: str,
    route: str | None = None,
    digest: str | None = None,
    platform: str | None = None,
    app_version: str | None = None,
    web_version: str | None = None,
) -> bool:
    """Persist an anonymous, sanitized client error event for /admin diagnostics."""
    clean_msg = sanitize_client_error_message(message)
    if not clean_msg:
        return False
    clean_route = sanitize_client_error_route(route)
    clean_source = source if source in CLIENT_ERROR_SOURCES else "window_error"
    clean_platform = str(platform or "unknown").strip()[:32] or "unknown"
    if _client_error_debounced(clean_platform, clean_route, clean_msg):
        return False

    meta: dict[str, Any] = {
        "source": clean_source,
        "route": clean_route,
        "message": clean_msg,
        "platform": clean_platform,
    }
    clean_digest = str(digest or "").strip()[:64]
    if clean_digest:
        meta["digest"] = clean_digest
    clean_app = str(app_version or "").strip()[:48]
    if clean_app:
        meta["app_version"] = clean_app
    clean_web = str(web_version or "").strip()[:48]
    if clean_web:
        meta["web_version"] = clean_web

    record_usage_event(
        user_id=None,
        email="",
        event_type="client_error",
        metadata=meta,
    )
    return True


def compute_client_error_health(db: Session) -> dict[str, Any]:
    """Summarize anonymous client_error telemetry over the past 7 days."""
    now = _utcnow()
    since_7d = now - timedelta(days=7)
    since_24h = now - timedelta(hours=24)
    rows = (
        db.query(UsageEvent)
        .filter(
            UsageEvent.event_type == "client_error",
            UsageEvent.created_at >= since_7d,
        )
        .order_by(UsageEvent.created_at.desc(), UsageEvent.id.desc())
        .limit(500)
        .all()
    )
    total_7d = len(rows)
    total_24h = 0
    by_platform: dict[str, int] = {}
    last_error_at: datetime | None = None
    grouped: dict[tuple[str, str, str], dict[str, Any]] = {}

    for row in rows:
        if last_error_at is None:
            last_error_at = row.created_at
        if row.created_at >= since_24h:
            total_24h += 1
        meta = row.metadata_json if isinstance(row.metadata_json, dict) else {}
        platform = str(meta.get("platform") or "unknown")[:32]
        route = sanitize_client_error_route(str(meta.get("route") or "/"))
        message = sanitize_client_error_message(str(meta.get("message") or "Unknown error"))
        source = str(meta.get("source") or "window_error")[:32]
        app_version = str(meta.get("app_version") or "").strip()[:48] or None
        by_platform[platform] = by_platform.get(platform, 0) + 1

        gkey = (route, message, platform)
        entry = grouped.get(gkey)
        if entry is None:
            grouped[gkey] = {
                "route": route,
                "message": message,
                "source": source,
                "platform": platform,
                "app_version": app_version,
                "count": 1,
                "last_seen_at": row.created_at,
            }
        else:
            entry["count"] += 1

    top_errors = sorted(
        grouped.values(),
        key=lambda e: (-int(e["count"]), -(e["last_seen_at"].timestamp() if e["last_seen_at"] else 0.0)),
    )[:5]

    return {
        "total_7d": total_7d,
        "total_24h": total_24h,
        "by_platform": by_platform,
        "last_error_at": last_error_at,
        "top_errors": top_errors,
    }


def overview_new_user_pulse(
    db: Session,
    *,
    live_web_build: str | None = None,
) -> dict[str, Any]:
    """Overview pulse: new today (HKT), week delta, DAU/WAU, signals, and platform mix."""
    today = hkt_today_date()
    start_today, end_today = hkt_day_bounds_utc(today)
    # This week = last 7 HKT days including today
    week_start_day = today - timedelta(days=6)
    start_week, _ = hkt_day_bounds_utc(week_start_day)
    prev_week_start_day = week_start_day - timedelta(days=7)
    start_prev, _ = hkt_day_bounds_utc(prev_week_start_day)
    end_prev = start_week

    users = db.query(User).all()
    real_users: list[User] = []
    new_today: list[dict[str, Any]] = []
    new_week = 0
    new_prev_week = 0
    pro_count = 0
    free_count = 0
    for u in users:
        created = u.created_at
        seed = is_seed_or_dev_user(u)
        if not seed:
            real_users.append(u)
            if u.subscription_tier == "biohacker_pro":
                pro_count += 1
            else:
                free_count += 1
        if seed or created is None:
            continue
        if start_today <= created < end_today:
            new_today.append(
                {
                    "id": u.id,
                    "display_name": u.display_name or "",
                    "username": u.username,
                    "email": u.email,
                    "created_at": created,
                }
            )
        if start_week <= created < end_today:
            new_week += 1
        if start_prev <= created < end_prev:
            new_prev_week += 1

    new_today.sort(key=lambda x: x["created_at"], reverse=True)

    # 24h signup banner from usage_events (best-effort) + created_at names
    since_24h = _utcnow() - timedelta(hours=24)
    signup_rows = (
        db.query(UsageEvent)
        .filter(UsageEvent.event_type == "signup", UsageEvent.created_at >= since_24h)
        .order_by(UsageEvent.created_at.desc())
        .limit(20)
        .all()
    )
    banner: list[dict[str, Any]] = []
    seen_ids: set[int] = set()
    user_map = {u.id: u for u in users}
    for r in signup_rows:
        signup_user = user_map.get(r.user_id) if r.user_id is not None else None
        if signup_user is not None and is_seed_or_dev_user(signup_user):
            continue
        if signup_user is None and _is_seed_or_dev_email(r.email):
            continue
        meta = r.metadata_json if isinstance(r.metadata_json, dict) else {}
        banner.append(
            {
                "user_id": r.user_id,
                "display_name": (signup_user.display_name if signup_user else "") or "",
                "email": r.email or (signup_user.email if signup_user else ""),
                "created_at": r.created_at,
                "source": "signup_event",
                "platform": meta.get("platform") or (getattr(signup_user, "last_platform", None) if signup_user else None),
                "app_version": meta.get("app_version") or (getattr(signup_user, "last_app_version", None) if signup_user else None),
                "web_version": meta.get("web_version") or (getattr(signup_user, "last_web_version", None) if signup_user else None),
            }
        )
        if r.user_id is not None:
            seen_ids.add(r.user_id)
    for u in real_users:
        if u.id in seen_ids or u.created_at is None:
            continue
        if u.created_at >= since_24h:
            banner.append(
                {
                    "user_id": u.id,
                    "display_name": u.display_name or "",
                    "email": u.email,
                    "created_at": u.created_at,
                    "source": "created_at",
                    "platform": getattr(u, "last_platform", None),
                    "app_version": getattr(u, "last_app_version", None),
                    "web_version": getattr(u, "last_web_version", None),
                }
            )
    banner.sort(key=lambda x: x["created_at"], reverse=True)

    snap = _compute_platform_snapshot(db, real_users, live_web_build=live_web_build)
    status_by_user = snap["_status_by_user"]
    last_active_by_user = snap["_last_active_by_user"]
    real_id_set = {u.id for u in real_users}

    me_natal_ids: set[int] = set()
    if real_id_set:
        for (uid,) in (
            db.query(NatalChart.user_id)
            .filter(NatalChart.user_id.in_(real_id_set), NatalChart.slot_kind != "friend")
            .distinct()
            .all()
        ):
            if uid is not None:
                me_natal_ids.add(int(uid))

    cutoff_7d = start_week
    outdated_builds = sum(1 for st in status_by_user.values() if st in ("behind", "legacy"))
    no_chart = sum(1 for u in real_users if u.id not in me_natal_ids)
    quiet_over_7d = sum(
        1
        for u in real_users
        if last_active_by_user.get(u.id) is not None and last_active_by_user[u.id] < cutoff_7d
    )

    dau_today, wau, stickiness_pct = _compute_dau_wau(db, real_users)
    today_move_rows = (
        db.query(ProtocolCompletion.user_id, ProtocolCompletion.reflection)
        .filter(
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.kind == "move",
            ProtocolCompletion.item_id.notlike("today-fact:%"),
            or_(
                and_(
                    ProtocolCompletion.updated_at >= start_today,
                    ProtocolCompletion.updated_at < end_today,
                ),
                and_(ProtocolCompletion.updated_at.is_(None), ProtocolCompletion.day == today),
            ),
        )
        .all()
    )
    today_move_users: set[int] = set()
    landed_today = 0
    reflected_today = 0
    for uid, refl in today_move_rows:
        if uid not in real_id_set:
            continue
        today_move_users.add(int(uid))
        if refl == "aligned":
            landed_today += 1
            reflected_today += 1
        elif refl == "stretched":
            reflected_today += 1
    today_moves_landed_pct = (
        round(100.0 * landed_today / reflected_today, 1) if reflected_today else None
    )

    spark_delta = new_week - new_prev_week
    health = compute_overview_health(db, new_today_count=len(new_today))
    return {
        "new_today_count": len(new_today),
        "new_today": new_today,
        "new_this_week": new_week,
        "new_last_week": new_prev_week,
        "week_spark_delta": spark_delta,
        "total_accounts": len(real_users),
        "total_accounts_including_seed": len(users),
        "signups_last_24h": banner[:10],
        "health": health,
        "funnel_7": compute_activation_funnel(db, period_days=7),
        "funnel_30": compute_activation_funnel(db, period_days=30),
        "pro_count": pro_count,
        "free_count": free_count,
        "dau_today": dau_today,
        "wau": wau,
        "stickiness_pct": stickiness_pct,
        "today_moves_done": len(today_move_users),
        "today_moves_landed_pct": today_moves_landed_pct,
        "signals": {
            "outdated_builds": outdated_builds,
            "no_chart": no_chart,
            "quiet_over_7d": quiet_over_7d,
        },
        "platform_mix": snap["splits"],
        "mail_health": compute_mail_health(db),
        "client_errors": compute_client_error_health(db),
    }


def _median(nums: list[float]) -> float | None:
    if not nums:
        return None
    s = sorted(nums)
    n = len(s)
    mid = n // 2
    if n % 2:
        return float(s[mid])
    return float((s[mid - 1] + s[mid]) / 2.0)


def _has_me_natal(db: Session, user_id: int) -> bool:
    row = (
        db.query(NatalChart.id)
        .filter(NatalChart.user_id == user_id, NatalChart.slot_kind != "friend")
        .first()
    )
    return row is not None


def _me_natal_within_days(db: Session, user: User, days: int = 7) -> bool:
    if user.created_at is None:
        return False
    deadline = user.created_at + timedelta(days=days)
    row = (
        db.query(NatalChart)
        .filter(
            NatalChart.user_id == user.id,
            NatalChart.slot_kind != "friend",
            NatalChart.created_at <= deadline,
        )
        .order_by(NatalChart.created_at.asc())
        .first()
    )
    return row is not None



def _empty_literacy_variant() -> dict[str, Any]:
    return {"opens": 0, "got_it": 0, "got_it_rate": None, "jumps": 0}


def compute_literacy_stats(
    db: Session,
    *,
    start: datetime,
    end: datetime,
    seed_ids: set[int] | None = None,
) -> dict[str, Any]:
    """How to read opens / Got it rate / per-page split. New events only; seed excluded."""
    if seed_ids is None:
        seed_ids = _seed_user_id_set(db)
    rows = (
        db.query(UsageEvent.user_id, UsageEvent.metadata_json)
        .filter(
            UsageEvent.event_type == "literacy_event",
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
        )
        .all()
    )
    by_variant = {k: _empty_literacy_variant() for k in LITERACY_VARIANTS}
    opens = 0
    got_it = 0
    jumps = 0
    for uid, meta in rows:
        if uid is not None and uid in seed_ids:
            continue
        payload = meta if isinstance(meta, dict) else {}
        action = payload.get("action")
        variant = payload.get("variant")
        if variant not in by_variant:
            continue
        bucket = by_variant[variant]
        if action == "open":
            opens += 1
            bucket["opens"] += 1
        elif action == "got_it":
            got_it += 1
            bucket["got_it"] += 1
        elif action == "jump":
            jumps += 1
            bucket["jumps"] += 1
    def _rate(got: int, opened: int) -> float | None:
        if not opened:
            return None
        return round(100.0 * got / opened, 1)

    for bucket in by_variant.values():
        bucket["got_it_rate"] = _rate(bucket["got_it"], bucket["opens"])
    return {
        "opens": opens,
        "got_it": got_it,
        "jumps": jumps,
        "got_it_rate": _rate(got_it, opens),
        "by_variant": by_variant,
    }


def compute_soul_link_stats(
    db: Session,
    *,
    start: datetime,
    end: datetime,
    seed_ids: set[int] | None = None,
) -> dict[str, Any]:
    """Soul invite link funnel in the HKT window plus live all-time totals, seed excluded."""
    if seed_ids is None:
        seed_ids = _seed_user_id_set(db)

    event_rows = (
        db.query(UsageEvent.event_type, UsageEvent.user_id, UsageEvent.metadata_json)
        .filter(
            UsageEvent.event_type.in_(SOUL_LINK_EVENT_TYPES),
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
        )
        .all()
    )
    invites_created = 0
    previews_total = 0
    previews_guest = 0
    previews_signed_in = 0
    accepts = 0
    approvals = 0

    for ev_type, uid, meta in event_rows:
        if uid is not None and uid in seed_ids:
            continue
        payload = meta if isinstance(meta, dict) else {}
        if ev_type == "soul_invite_created":
            invites_created += 1
        elif ev_type == "soul_invite_previewed":
            previews_total += 1
            if bool(payload.get("authenticated")):
                previews_signed_in += 1
            else:
                previews_guest += 1
        elif ev_type == "soul_invite_accepted":
            accepts += 1
        elif ev_type == "soul_connection_approved":
            approvals += 1

    preview_to_accept_pct = (
        round(100.0 * accepts / previews_total, 1) if previews_total else None
    )

    invite_rows = db.query(SoulInvite.user_id, SoulInvite.status).all()
    active_invites = 0
    paused_invites = 0
    sharers: set[int] = set()
    for uid, status in invite_rows:
        if uid is None or int(uid) in seed_ids:
            continue
        sharers.add(int(uid))
        if status == "paused":
            paused_invites += 1
        else:
            active_invites += 1

    conn_rows = db.query(
        SoulConnection.requester_user_id,
        SoulConnection.recipient_user_id,
        SoulConnection.status,
    ).all()
    connected_pairs = 0
    pending_pairs = 0
    ignored_pairs = 0
    connected_users: set[int] = set()
    for req_uid, rec_uid, status in conn_rows:
        if req_uid is None or rec_uid is None:
            continue
        req_i = int(req_uid)
        rec_i = int(rec_uid)
        if req_i in seed_ids or rec_i in seed_ids:
            continue
        if status == "accepted":
            connected_pairs += 1
            connected_users.add(req_i)
            connected_users.add(rec_i)
        elif status == "pending":
            pending_pairs += 1
            connected_users.add(rec_i)
        elif status == "ignored":
            ignored_pairs += 1

    return {
        "invites_created": invites_created,
        "previews_total": previews_total,
        "previews_guest": previews_guest,
        "previews_signed_in": previews_signed_in,
        "accepts": accepts,
        "approvals": approvals,
        "preview_to_accept_pct": preview_to_accept_pct,
        "active_invites": active_invites,
        "paused_invites": paused_invites,
        "connected_pairs": connected_pairs,
        "pending_pairs": pending_pairs,
        "ignored_pairs": ignored_pairs,
        "unique_sharers": len(sharers),
        "unique_connected_users": len(connected_users),
    }


def compute_activation_funnel(db: Session, *, period_days: int = 7) -> dict[str, Any]:
    """Signup → Me natal → Today view → Move done for an HKT signup cohort, seed excluded."""
    start, end = hkt_period_bounds(period_days)
    seed_ids = _seed_user_id_set(db)
    cohort = [
        u
        for u in db.query(User).filter(User.created_at >= start, User.created_at < end).all()
        if u.created_at is not None and u.id not in seed_ids
    ]
    signed_up_ids = [u.id for u in cohort]
    signed_up = len(signed_up_ids)

    me_ids: set[int] = set()
    if signed_up_ids:
        natal_rows = (
            db.query(NatalChart.user_id, NatalChart.created_at, NatalChart.slot_kind)
            .filter(
                NatalChart.user_id.in_(signed_up_ids),
                NatalChart.slot_kind != "friend",
            )
            .all()
        )
        created_by = {u.id: u.created_at for u in cohort}
        for uid, created, _slot in natal_rows:
            signup_at = created_by.get(uid)
            if signup_at is None:
                continue
            if created is None or created >= signup_at:
                me_ids.add(uid)

    today_ids: set[int] = set()
    if signed_up_ids:
        page_rows = (
            db.query(UsageEvent.user_id, UsageEvent.created_at, UsageEvent.metadata_json)
            .filter(
                UsageEvent.event_type == "page_view",
                UsageEvent.user_id.in_(signed_up_ids),
            )
            .all()
        )
        created_by = {u.id: u.created_at for u in cohort}
        for uid, created, meta in page_rows:
            if uid not in created_by:
                continue
            if created is not None and created < created_by[uid]:
                continue
            page = _page_from_meta(meta if isinstance(meta, dict) else None)
            if page == "today":
                today_ids.add(uid)

    move_ids: set[int] = set()
    if signed_up_ids:
        move_rows = (
            db.query(
                ProtocolCompletion.user_id,
                ProtocolCompletion.updated_at,
                ProtocolCompletion.day,
            )
            .filter(
                ProtocolCompletion.user_id.in_(signed_up_ids),
                ProtocolCompletion.kind == "move",
                ProtocolCompletion.done.is_(True),
                ProtocolCompletion.item_id.notlike("today-fact:%"),
            )
            .all()
        )
        created_by = {u.id: u.created_at for u in cohort}
        for uid, updated, day in move_rows:
            signup_at = created_by.get(uid)
            if signup_at is None:
                continue
            if updated is not None and updated >= signup_at:
                move_ids.add(uid)
                continue
            if day is not None and day >= hkt_calendar_date(signup_at):
                move_ids.add(uid)

    counts = {
        "signed_up": signed_up,
        "me_natal": len(me_ids),
        "today_view": len(today_ids),
        "move_done": len(move_ids),
    }
    steps: list[dict[str, Any]] = []
    prev = None
    for key, label in FUNNEL_STEP_LABELS:
        count = counts[key]
        dropoff = None if prev is None else max(0, prev - count)
        pct = round(100.0 * count / signed_up, 1) if signed_up else None
        steps.append(
            {
                "key": key,
                "label": label,
                "count": count,
                "dropoff": dropoff,
                "pct": pct,
            }
        )
        prev = count
    return {"period_days": period_days, "steps": steps}


def compute_overview_health(db: Session, *, new_today_count: int) -> dict[str, Any]:
    """Health strip: unique logins today, unified active users today, Today engagement."""
    today = hkt_today_date()
    start, end = hkt_day_bounds_utc(today)
    seed_ids = _seed_user_id_set(db)
    login_ids: set[int] = set()
    today_active_ids: set[int] = set()
    today_viewers: set[int] = set()
    for uid, et, meta in (
        db.query(UsageEvent.user_id, UsageEvent.event_type, UsageEvent.metadata_json)
        .filter(
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
            UsageEvent.user_id.isnot(None),
        )
        .all()
    ):
        if uid is None or uid in seed_ids:
            continue
        iuid = int(uid)
        today_active_ids.add(iuid)
        if et == "login":
            login_ids.add(iuid)
        elif et == "page_view" and _page_from_meta(meta if isinstance(meta, dict) else None) == "today":
            today_viewers.add(iuid)
    for u in db.query(User).all():
        if is_seed_or_dev_user(u):
            continue
        seen = _max_dt(getattr(u, "last_seen_at", None), u.last_login_at)
        if seen is not None and start <= seen < end:
            today_active_ids.add(u.id)
    for (uid,) in (
        db.query(ProtocolCompletion.user_id)
        .filter(
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.kind == "move",
            ProtocolCompletion.item_id.notlike("today-fact:%"),
            or_(
                and_(ProtocolCompletion.updated_at >= start, ProtocolCompletion.updated_at < end),
                and_(ProtocolCompletion.updated_at.is_(None), ProtocolCompletion.day == today),
            ),
        )
        .all()
    ):
        if uid is not None and uid not in seed_ids:
            today_active_ids.add(int(uid))
    active = len(today_active_ids)
    viewed = len(today_viewers & today_active_ids)
    engagement = round(100.0 * viewed / active, 1) if active else None
    return {
        "unique_logins_today": len(login_ids),
        "new_today": new_today_count,
        "today_active_users": active,
        "today_page_view_users": viewed,
        "today_engagement_pct": engagement,
    }


def compute_insights(db: Session, *, period_days: int = 30) -> dict[str, Any]:
    """Cohort averages for Insights tab. period_days in {7,30,90}."""
    from sqlalchemy import func as sqla_func

    if period_days not in (7, 30, 90):
        period_days = 30
    now = _utcnow()
    start, end = hkt_period_bounds(period_days)
    period_start_d = (start + timedelta(hours=8)).date()
    period_end_d = hkt_today_date()
    seed_ids = _seed_user_id_set(db)
    all_users = [u for u in db.query(User).all() if not is_seed_or_dev_user(u)]
    real_id_set = {u.id for u in all_users}

    # Unified active users in period: any UsageEvent, last_seen/last_login, or completed Move.
    login_by_user: dict[int, list[datetime]] = {}
    active_ids: set[int] = set()
    for uid, et, created in (
        db.query(UsageEvent.user_id, UsageEvent.event_type, UsageEvent.created_at)
        .filter(
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
            UsageEvent.user_id.isnot(None),
        )
        .all()
    ):
        if uid is None or uid in seed_ids:
            continue
        iuid = int(uid)
        active_ids.add(iuid)
        if et == "login":
            login_by_user.setdefault(iuid, []).append(created)
    for u in all_users:
        seen = _max_dt(getattr(u, "last_seen_at", None), u.last_login_at)
        if seen is not None and start <= seen < end:
            active_ids.add(u.id)
    move_rows = (
        db.query(
            ProtocolCompletion.user_id,
            ProtocolCompletion.day,
            ProtocolCompletion.updated_at,
            ProtocolCompletion.reflection,
        )
        .filter(
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.kind == "move",
            ProtocolCompletion.item_id.notlike("today-fact:%"),
            or_(
                and_(ProtocolCompletion.updated_at >= start, ProtocolCompletion.updated_at < end),
                and_(
                    ProtocolCompletion.updated_at.is_(None),
                    ProtocolCompletion.day >= period_start_d,
                    ProtocolCompletion.day <= period_end_d,
                ),
            ),
        )
        .all()
    )
    for uid, _mday, _upd, _refl in move_rows:
        if uid in real_id_set:
            active_ids.add(int(uid))
    active_users = len(active_ids)
    total_logins = sum(len(v) for v in login_by_user.values())
    avg_logins = (total_logins / active_users) if active_users else 0.0

    # New users by created_at
    new_users_list = [
        u
        for u in db.query(User).filter(User.created_at >= start, User.created_at < end).all()
        if not is_seed_or_dev_user(u)
    ]
    new_users = len(new_users_list)

    # Median days since last login (all accounts with a last_login_at or login event)
    days_since: list[float] = []
    missing_login_ids = [u.id for u in all_users if u.last_login_at is None]
    fallback_login_map: dict[int, datetime] = {}
    if missing_login_ids:
        for uid, max_dt in (
            db.query(UsageEvent.user_id, sqla_func.max(UsageEvent.created_at))
            .filter(
                UsageEvent.user_id.in_(missing_login_ids),
                UsageEvent.event_type == "login",
            )
            .group_by(UsageEvent.user_id)
            .all()
        ):
            if uid is not None and max_dt is not None:
                fallback_login_map[int(uid)] = max_dt
    for u in all_users:
        last = u.last_login_at if u.last_login_at is not None else fallback_login_map.get(u.id)
        if last is None:
            continue
        days_since.append(max(0.0, (now - last).total_seconds() / 86400.0))
    median_days = _median(days_since)

    # Activation %: new users who saved Me natal within 7 days
    new_user_ids = [u.id for u in new_users_list]
    first_me_natal: dict[int, datetime] = {}
    if new_user_ids:
        for uid, min_dt in (
            db.query(NatalChart.user_id, sqla_func.min(NatalChart.created_at))
            .filter(
                NatalChart.user_id.in_(new_user_ids),
                NatalChart.slot_kind != "friend",
            )
            .group_by(NatalChart.user_id)
            .all()
        ):
            if uid is not None and min_dt is not None:
                first_me_natal[int(uid)] = min_dt
    activated = 0
    for u in new_users_list:
        first_dt = first_me_natal.get(u.id)
        if u.created_at is not None and first_dt is not None and first_dt <= u.created_at + timedelta(days=7):
            activated += 1
    activation_pct = (100.0 * activated / new_users) if new_users else None

    # Page views in period for active users
    page_rows = (
        db.query(UsageEvent.user_id, UsageEvent.metadata_json)
        .filter(
            UsageEvent.event_type == "page_view",
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
            UsageEvent.user_id.isnot(None),
        )
        .all()
    )
    page_counts: dict[str, int] = {k: 0 for k in PAGE_KEYS}
    today_viewers: set[int] = set()
    for uid, meta in page_rows:
        if uid not in active_ids:
            continue
        page = _page_from_meta(meta if isinstance(meta, dict) else None)
        if page is None:
            continue
        page_counts[page] += 1
        if page == "today":
            today_viewers.add(uid)
    avg_page_visits = {
        k: (page_counts[k] / active_users) if active_users else 0.0 for k in PAGE_KEYS
    }
    today_engagement_pct = (
        (100.0 * len(today_viewers) / active_users) if active_users else None
    )

    # Charts & protocols among active
    chart_n = (
        db.query(UsageEvent)
        .filter(
            UsageEvent.event_type == "chart_generated",
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
            UsageEvent.user_id.in_(active_ids),
        )
        .count()
        if active_ids
        else 0
    )
    protocol_n = (
        db.query(UsageEvent)
        .filter(
            UsageEvent.event_type == "protocol_generated",
            UsageEvent.created_at >= start,
            UsageEvent.created_at < end,
            UsageEvent.user_id.in_(active_ids),
        )
        .count()
        if active_ids
        else 0
    )
    avg_charts = (chart_n / active_users) if active_users else 0.0
    avg_protocols = (protocol_n / active_users) if active_users else 0.0

    # Return D1 / D7 among mature new-user cohorts in period (any returning activity, HKT days)
    new_activity_days: dict[int, set[date]] = {}
    if new_user_ids:
        for uid, created_at in (
            db.query(UsageEvent.user_id, UsageEvent.created_at)
            .filter(
                UsageEvent.user_id.in_(new_user_ids),
                UsageEvent.event_type != "signup",
            )
            .all()
        ):
            if uid is not None and created_at is not None:
                new_activity_days.setdefault(int(uid), set()).add(hkt_calendar_date(created_at))
        for uid, upd in (
            db.query(ProtocolCompletion.user_id, ProtocolCompletion.updated_at)
            .filter(
                ProtocolCompletion.user_id.in_(new_user_ids),
                ProtocolCompletion.done.is_(True),
                ProtocolCompletion.updated_at.isnot(None),
            )
            .all()
        ):
            if uid is not None and upd is not None:
                new_activity_days.setdefault(int(uid), set()).add(hkt_calendar_date(upd))
    today_hkt = hkt_today_date()
    d1_eligible = 0
    d1_hit = 0
    d7_eligible = 0
    d7_hit = 0
    for u in new_users_list:
        if u.created_at is None:
            continue
        signup_day = hkt_calendar_date(u.created_at)
        act_days = set(new_activity_days.get(u.id, set()))
        last_seen = getattr(u, "last_seen_at", None)
        if last_seen is not None:
            act_days.add(hkt_calendar_date(last_seen))
        if u.last_login_at is not None:
            act_days.add(hkt_calendar_date(u.last_login_at))
        if signup_day <= today_hkt - timedelta(days=1):
            d1_eligible += 1
            if (signup_day + timedelta(days=1)) in act_days:
                d1_hit += 1
        if signup_day <= today_hkt - timedelta(days=7):
            d7_eligible += 1
            if (signup_day + timedelta(days=7)) in act_days:
                d7_hit += 1
    return_d1 = (100.0 * d1_hit / d1_eligible) if d1_eligible else None
    return_d7 = (100.0 * d7_hit / d7_eligible) if d7_eligible else None

    # DAU / WAU stickiness + median days since last seen
    _dau_today, _wau, stickiness_pct = _compute_dau_wau(db, all_users)
    days_since_seen: list[float] = []
    max_ev_map: dict[int, datetime] = {}
    if real_id_set:
        for uid, dt in (
            db.query(UsageEvent.user_id, sqla_func.max(UsageEvent.created_at))
            .filter(UsageEvent.user_id.in_(real_id_set))
            .group_by(UsageEvent.user_id)
            .all()
        ):
            if uid is not None and dt is not None:
                max_ev_map[int(uid)] = dt
    for u in all_users:
        seen = _max_dt(getattr(u, "last_seen_at", None), max_ev_map.get(u.id), u.last_login_at)
        if seen is not None:
            days_since_seen.append(max(0.0, (now - seen).total_seconds() / 86400.0))
    median_seen = _median(days_since_seen)

    # Daily Move & reflection quality over period (HKT day of updated_at, fallback stored day)
    move_days_by_user: dict[int, set[date]] = {}
    landed_count = 0
    missed_count = 0
    for uid, mday, upd, refl in move_rows:
        if uid not in real_id_set:
            continue
        hkt_day = hkt_calendar_date(upd) if upd is not None else mday
        if hkt_day is not None and period_start_d <= hkt_day <= period_end_d:
            move_days_by_user.setdefault(int(uid), set()).add(hkt_day)
        if refl == "aligned":
            landed_count += 1
        elif refl == "stretched":
            missed_count += 1
    completed_users = len(move_days_by_user)
    repeat_movers = sum(1 for days_set in move_days_by_user.values() if len(days_set) >= 3)
    completion_rate = round(100.0 * completed_users / active_users, 1) if active_users else None
    refl_total = landed_count + missed_count
    landed_pct = round(100.0 * landed_count / refl_total, 1) if refl_total else None
    missed_pct = round(100.0 * missed_count / refl_total, 1) if refl_total else None

    # Tab adoption & depth
    tab_users: dict[str, set[int]] = {k: set() for k in PAGE_KEYS}
    for uid, meta in page_rows:
        if uid not in active_ids:
            continue
        page = _page_from_meta(meta if isinstance(meta, dict) else None)
        if page is not None:
            tab_users[page].add(int(uid))
    tab_label_map = {
        "today": "Today",
        "protocols": "Protocols",
        "chart": "Chart",
        "soul": "Soul",
        "home": "Home",
    }
    tab_order = ("today", "protocols", "chart", "soul", "home")
    tab_adoption = [
        {
            "key": k,
            "label": tab_label_map[k],
            "active_users": len(tab_users[k]),
            "pct_of_active": round(100.0 * len(tab_users[k]) / active_users, 1) if active_users else 0.0,
            "avg_visits": round(avg_page_visits[k], 1),
        }
        for k in tab_order
    ]

    # Aggregate Human Design type mix & feature adoption (zero individual birth data exposed)
    all_charts = (
        db.query(
            NatalChart.user_id,
            NatalChart.slot_kind,
            NatalChart.role,
            NatalChart.time_unknown,
            NatalChart.chart_json,
            NatalChart.created_at,
        )
        .filter(NatalChart.user_id.in_(real_id_set))
        .all()
        if real_id_set
        else []
    )
    latest_me_by_user: dict[int, tuple[datetime | None, str | None]] = {}
    activated_ids: set[int] = set()
    saved_people_by_user: dict[int, int] = {}
    partner_users: set[int] = set()
    unknown_time_count = 0
    total_natal_charts = 0

    for uid, slot_kind, role, time_unknown, chart_json, created in all_charts:
        if uid is None:
            continue
        iuid = int(uid)
        total_natal_charts += 1
        if time_unknown:
            unknown_time_count += 1
        if (slot_kind or "self") == "friend":
            saved_people_by_user[iuid] = saved_people_by_user.get(iuid, 0) + 1
            if (role or "") == "partner":
                partner_users.add(iuid)
        else:
            activated_ids.add(iuid)
            hd_type = None
            if isinstance(chart_json, dict):
                raw_t = chart_json.get("type")
                if isinstance(raw_t, str) and raw_t.strip():
                    hd_type = raw_t.strip()
            prev_pair = latest_me_by_user.get(iuid)
            if prev_pair is None or (created is not None and (prev_pair[0] is None or created >= prev_pair[0])):
                latest_me_by_user[iuid] = (created, hd_type)

    canonical_types = (
        "Generator",
        "Manifesting Generator",
        "Projector",
        "Manifestor",
        "Reflector",
    )
    type_counts: dict[str, int] = {t: 0 for t in canonical_types}
    type_total = 0
    for _created, raw_t in latest_me_by_user.values():
        if not raw_t:
            continue
        norm = raw_t.strip()
        if norm in type_counts:
            type_counts[norm] += 1
            type_total += 1
        else:
            type_counts[norm] = type_counts.get(norm, 0) + 1
            type_total += 1
    hd_items = [
        {
            "name": name,
            "count": cnt,
            "pct": round(100.0 * cnt / type_total, 1) if type_total else 0.0,
        }
        for name, cnt in sorted(type_counts.items(), key=lambda x: -x[1])
        if cnt > 0 or name in canonical_types
    ]
    unknown_pct = (
        round(100.0 * unknown_time_count / total_natal_charts, 1)
        if total_natal_charts
        else None
    )

    activated_count = len(activated_ids)
    users_with_saved = sum(1 for uid in activated_ids if saved_people_by_user.get(uid, 0) > 0)
    total_saved = sum(saved_people_by_user.get(uid, 0) for uid in activated_ids)
    partner_count = sum(1 for uid in activated_ids if uid in partner_users)

    kit_by_user: dict[int, int] = {}
    if real_id_set:
        from sqlalchemy import func as sqla_func

        for uid, cnt in (
            db.query(SupplementInventory.user_id, sqla_func.count(SupplementInventory.id))
            .filter(
                SupplementInventory.user_id.in_(real_id_set),
                SupplementInventory.active.is_(True),
            )
            .group_by(SupplementInventory.user_id)
            .all()
        ):
            if uid is not None:
                kit_by_user[int(uid)] = int(cnt)
    if activated_count > 0:
        kit_denom = activated_count
        users_with_kit = sum(1 for uid in activated_ids if kit_by_user.get(uid, 0) > 0)
        total_kit = sum(kit_by_user.get(uid, 0) for uid in activated_ids)
    else:
        kit_denom = len(all_users)
        users_with_kit = sum(1 for _uid, cnt in kit_by_user.items() if cnt > 0)
        total_kit = sum(kit_by_user.values())

    return {
        "period_days": period_days,
        "active_users": active_users,
        "new_users": new_users,
        "avg_logins_per_active": round(avg_logins, 2),
        "median_days_since_last_login": (
            round(median_days, 1) if median_days is not None else None
        ),
        "activation_pct": round(activation_pct, 1) if activation_pct is not None else None,
        "activation_count": activated,
        "today_engagement_pct": (
            round(today_engagement_pct, 1) if today_engagement_pct is not None else None
        ),
        "avg_page_visits_per_active": {k: round(v, 2) for k, v in avg_page_visits.items()},
        "avg_charts_per_active": round(avg_charts, 2),
        "avg_protocols_per_active": round(avg_protocols, 2),
        "return_d1_pct": round(return_d1, 1) if return_d1 is not None else None,
        "return_d7_pct": round(return_d7, 1) if return_d7 is not None else None,
        "literacy": compute_literacy_stats(db, start=start, end=end, seed_ids=seed_ids),
        "soul_links": compute_soul_link_stats(db, start=start, end=end, seed_ids=seed_ids),
        "dau_wau_stickiness_pct": stickiness_pct,
        "median_days_since_last_seen": round(median_seen, 1) if median_seen is not None else None,
        "move_quality": {
            "completion_rate_pct": completion_rate,
            "completed_users": completed_users,
            "repeat_movers": repeat_movers,
            "landed_count": landed_count,
            "missed_count": missed_count,
            "landed_pct": landed_pct,
            "missed_pct": missed_pct,
        },
        "tab_adoption": tab_adoption,
        "hd_type_mix": {
            "items": hd_items,
            "total_natal_charts": total_natal_charts,
            "unknown_birth_time_count": unknown_time_count,
            "unknown_birth_time_pct": unknown_pct,
        },
        "feature_adoption": {
            "activated_users": activated_count,
            "saved_people_pct": round(100.0 * users_with_saved / activated_count, 1) if activated_count else None,
            "avg_saved_people": round(total_saved / activated_count, 1) if activated_count else 0.0,
            "partner_tagged_pct": round(100.0 * partner_count / activated_count, 1) if activated_count else None,
            "partner_tagged_count": partner_count,
            "active_kit_pct": round(100.0 * users_with_kit / kit_denom, 1) if kit_denom else None,
            "avg_kit_items": round(total_kit / users_with_kit, 1) if users_with_kit else 0.0,
        },
    }


def list_admin_users(
    db: Session,
    *,
    q: str | None = None,
    limit: int = 50,
    offset: int = 0,
    sort: str = "joined_desc",
    include_seed: bool = True,
    platform: str | None = None,
    segment: str | None = None,
    live_web_build: str | None = None,
) -> tuple[int, list[dict[str, Any]]]:
    """Searchable, filterable People list with client version status."""
    from .client_telemetry import classify_version_status, resolve_latest_benchmarks
    from .config import get_settings
    from .entitlements import user_has_biohacking
    from sqlalchemy import func as sqla_func, not_

    settings = get_settings()
    query = db.query(User)
    needle = (q or "").strip().lower()
    if needle:
        like = f"%{needle}%"
        query = query.filter(
            (User.email.ilike(like))
            | (User.username.ilike(like))
            | (User.display_name.ilike(like))
            | (User.first_name.ilike(like))
        )
    if not include_seed:
        query = query.filter(
            not_(
                or_(
                    User.email.ilike("%.local"),
                    User.email.in_(tuple(_DEV_SEED_EMAILS)),
                    User.auth_provider == "dev",
                )
            )
        )

    plat_filter = (platform or "").strip().lower()
    if plat_filter == "web":
        query = query.filter(User.last_platform.in_(("web_mobile", "web_desktop")))
    elif plat_filter == "none":
        query = query.filter(User.last_platform.is_(None))
    elif plat_filter in ("ios_app", "android_app", "web_mobile", "web_desktop"):
        query = query.filter(User.last_platform == plat_filter)

    rows = query.all()
    beta = bool(settings.beta_full_access)

    # Resolve benchmarks across real accounts so statuses match the Platforms matrix.
    real_all = [u for u in db.query(User).all() if not is_seed_or_dev_user(u)]
    benchmarks = resolve_latest_benchmarks(
        real_all,
        cfg_ios=settings.latest_ios_version,
        cfg_android=settings.latest_android_version,
        cfg_web=settings.latest_web_version,
        live_web_build=live_web_build,
    )

    user_ids = [u.id for u in rows]
    login_counts: dict[int, int] = {}
    last_actives: dict[int, datetime] = {}
    me_natal_ids: set[int] = set()
    saved_people_counts: dict[int, int] = {}
    if user_ids:
        for uid, cnt in (
            db.query(UsageEvent.user_id, sqla_func.count(UsageEvent.id))
            .filter(UsageEvent.user_id.in_(user_ids), UsageEvent.event_type == "login")
            .group_by(UsageEvent.user_id)
            .all()
        ):
            if uid is not None:
                login_counts[int(uid)] = int(cnt)
        for uid, max_dt in (
            db.query(UsageEvent.user_id, sqla_func.max(UsageEvent.created_at))
            .filter(UsageEvent.user_id.in_(user_ids))
            .group_by(UsageEvent.user_id)
            .all()
        ):
            if uid is not None and max_dt is not None:
                last_actives[int(uid)] = max_dt
        for uid, max_dt in (
            db.query(ProtocolCompletion.user_id, sqla_func.max(ProtocolCompletion.updated_at))
            .filter(
                ProtocolCompletion.user_id.in_(user_ids),
                ProtocolCompletion.done.is_(True),
                ProtocolCompletion.kind == "move",
                ProtocolCompletion.item_id.notlike("today-fact:%"),
                ProtocolCompletion.updated_at.isnot(None),
            )
            .group_by(ProtocolCompletion.user_id)
            .all()
        ):
            if uid is not None and max_dt is not None:
                iuid = int(uid)
                prev = last_actives.get(iuid)
                if prev is None or max_dt > prev:
                    last_actives[iuid] = max_dt
        for uid, slot_kind in (
            db.query(NatalChart.user_id, NatalChart.slot_kind)
            .filter(NatalChart.user_id.in_(user_ids))
            .all()
        ):
            if uid is None:
                continue
            iuid = int(uid)
            if (slot_kind or "self") == "friend":
                saved_people_counts[iuid] = saved_people_counts.get(iuid, 0) + 1
            else:
                me_natal_ids.add(iuid)

    cutoff_7d, _ = hkt_day_bounds_utc(hkt_today_date() - timedelta(days=6))
    seg_filter = (segment or "").strip().lower()
    items: list[dict[str, Any]] = []
    for u in rows:
        login_count = login_counts.get(u.id, 0)
        me_natal = u.id in me_natal_ids
        last_seen = getattr(u, "last_seen_at", None)
        last_active = _max_dt(last_seen, last_actives.get(u.id), u.last_login_at)
        plat = getattr(u, "last_platform", None)
        app_v = getattr(u, "last_app_version", None)
        web_v = getattr(u, "last_web_version", None)
        ver_status = classify_version_status(
            platform=plat,
            app_version=app_v,
            web_version=web_v,
            latest_ios=benchmarks["latest_ios"],
            latest_android=benchmarks["latest_android"],
            latest_web=benchmarks["latest_web"],
        )
        if seg_filter == "outdated" and ver_status not in ("behind", "legacy"):
            continue
        if seg_filter == "pro" and u.subscription_tier != "biohacker_pro":
            continue
        if seg_filter == "no_chart" and me_natal:
            continue
        if seg_filter == "quiet" and not (last_active is not None and last_active < cutoff_7d):
            continue
        items.append(
            {
                "id": u.id,
                "email": u.email,
                "username": u.username,
                "display_name": u.display_name or "",
                "first_name": u.first_name,
                "created_at": u.created_at,
                "last_login_at": u.last_login_at,
                "login_count": login_count,
                "subscription_tier": u.subscription_tier,
                "biohacking_enabled": bool(u.biohacking_enabled),
                "biohacking_unlocked": user_has_biohacking(u),
                "beta_full_access": beta,
                "has_me_natal": me_natal,
                "saved_people_count": saved_people_counts.get(u.id, 0),
                "last_active_at": last_active,
                "last_platform": plat,
                "last_app_version": app_v,
                "last_web_version": web_v,
                "last_seen_at": last_seen,
                "version_status": ver_status,
                "preferred_locale": u.preferred_locale,
                "preferred_timezone": u.preferred_timezone,
                "is_seed_or_dev": is_seed_or_dev_user(u),
            }
        )

    epoch = datetime(1970, 1, 1)
    if sort == "last_login_desc":
        items.sort(
            key=lambda r: (r["last_login_at"] is not None, r["last_login_at"] or epoch, r["id"]),
            reverse=True,
        )
    elif sort == "last_active_desc":
        items.sort(
            key=lambda r: (r["last_active_at"] is not None, r["last_active_at"] or epoch, r["id"]),
            reverse=True,
        )
    elif sort == "logins_desc":
        items.sort(
            key=lambda r: (r["login_count"], r["last_active_at"] or epoch, r["id"]),
            reverse=True,
        )
    else:
        items.sort(
            key=lambda r: (r["created_at"] or epoch, r["id"]),
            reverse=True,
        )

    total = len(items)
    lim = min(max(1, limit), 200)
    off = max(0, offset)
    return total, items[off : off + lim]


def get_admin_user_detail(
    db: Session,
    user_id: int,
    *,
    live_web_build: str | None = None,
) -> dict[str, Any] | None:
    """Per-user rollup: no passwords, tokens, birth data, or natal dumps."""
    from .client_telemetry import classify_version_status, resolve_latest_benchmarks
    from .config import get_settings
    from .entitlements import user_has_biohacking

    u = db.get(User, user_id)
    if not u:
        return None
    settings = get_settings()
    beta = bool(settings.beta_full_access)

    real_all = [row for row in db.query(User).all() if not is_seed_or_dev_user(row)]
    benchmarks = resolve_latest_benchmarks(
        real_all,
        cfg_ios=settings.latest_ios_version,
        cfg_android=settings.latest_android_version,
        cfg_web=settings.latest_web_version,
        live_web_build=live_web_build,
    )
    plat = getattr(u, "last_platform", None)
    app_v = getattr(u, "last_app_version", None)
    web_v = getattr(u, "last_web_version", None)
    ver_status = classify_version_status(
        platform=plat,
        app_version=app_v,
        web_version=web_v,
        latest_ios=benchmarks["latest_ios"],
        latest_android=benchmarks["latest_android"],
        latest_web=benchmarks["latest_web"],
    )

    login_times = [
        r[0]
        for r in db.query(UsageEvent.created_at)
        .filter(UsageEvent.user_id == u.id, UsageEvent.event_type == "login")
        .order_by(UsageEvent.created_at.asc())
        .all()
    ]
    first_login = login_times[0] if login_times else None
    last_login = u.last_login_at or (login_times[-1] if login_times else None)
    days_since = None
    if last_login is not None:
        days_since = max(0.0, (_utcnow() - last_login).total_seconds() / 86400.0)

    charts = (
        db.query(NatalChart)
        .filter(NatalChart.user_id == u.id)
        .all()
    )
    me_natal = any((c.slot_kind or "self") != "friend" for c in charts)
    people_count = sum(1 for c in charts if (c.slot_kind or "self") == "friend")
    partner_tagged = any((getattr(c, "role", None) or "") == "partner" for c in charts)

    soul_invite_row = (
        db.query(SoulInvite.status)
        .filter(SoulInvite.user_id == u.id)
        .first()
    )
    soul_invite_status = str(soul_invite_row[0]) if soul_invite_row else None
    user_conns = (
        db.query(SoulConnection.requester_user_id, SoulConnection.recipient_user_id, SoulConnection.status)
        .filter(
            or_(
                SoulConnection.requester_user_id == u.id,
                SoulConnection.recipient_user_id == u.id,
            )
        )
        .all()
    )
    linked_soul_count = sum(
        1
        for req_uid, rec_uid, status in user_conns
        if (rec_uid == u.id and status in ("pending", "accepted"))
        or (req_uid == u.id and status == "accepted")
    )
    pending_soul_requests = sum(
        1
        for req_uid, _rec_uid, status in user_conns
        if req_uid == u.id and status == "pending"
    )

    charts_gen = (
        db.query(UsageEvent)
        .filter(UsageEvent.user_id == u.id, UsageEvent.event_type == "chart_generated")
        .count()
    )
    protocols_gen = (
        db.query(UsageEvent)
        .filter(UsageEvent.user_id == u.id, UsageEvent.event_type == "protocol_generated")
        .count()
    )
    page_views: dict[str, int] = {k: 0 for k in PAGE_KEYS}
    for meta, in (
        db.query(UsageEvent.metadata_json)
        .filter(UsageEvent.user_id == u.id, UsageEvent.event_type == "page_view")
        .all()
    ):
        page = _page_from_meta(meta if isinstance(meta, dict) else None)
        if page:
            page_views[page] += 1

    recent_rows = (
        db.query(UsageEvent)
        .filter(UsageEvent.user_id == u.id)
        .order_by(UsageEvent.created_at.desc(), UsageEvent.id.desc())
        .limit(20)
        .all()
    )
    recent = [
        {
            "id": r.id,
            "user_id": r.user_id,
            "email": r.email,
            "display_name": u.display_name or "",
            "username": u.username,
            "event_type": r.event_type,
            "created_at": r.created_at,
            "metadata": r.metadata_json or {},
        }
        for r in recent_rows
    ]

    kit_count = (
        db.query(SupplementInventory)
        .filter(SupplementInventory.user_id == u.id, SupplementInventory.active.is_(True))
        .count()
    )
    move_rows = (
        db.query(ProtocolCompletion.reflection)
        .filter(
            ProtocolCompletion.user_id == u.id,
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.kind == "move",
            ProtocolCompletion.item_id.notlike("today-fact:%"),
        )
        .all()
    )
    move_completions = len(move_rows)
    move_landed_count = sum(1 for (refl,) in move_rows if refl == "aligned")
    move_missed_count = sum(1 for (refl,) in move_rows if refl == "stretched")

    return {
        "id": u.id,
        "email": u.email,
        "username": u.username,
        "display_name": u.display_name or "",
        "first_name": u.first_name,
        "created_at": u.created_at,
        "auth_provider": u.auth_provider,
        "subscription_tier": u.subscription_tier,
        "biohacking_enabled": bool(u.biohacking_enabled),
        "biohacking_unlocked": user_has_biohacking(u),
        "beta_full_access": beta,
        "login_count": len(login_times),
        "first_login_at": first_login,
        "last_login_at": last_login,
        "days_since_last_login": round(days_since, 1) if days_since is not None else None,
        "has_me_natal": me_natal,
        "people_count": people_count,
        "partner_tagged": partner_tagged,
        "soul_invite_status": soul_invite_status,
        "linked_soul_count": linked_soul_count,
        "pending_soul_requests": pending_soul_requests,
        "charts_generated": charts_gen,
        "protocols_generated": protocols_gen,
        "page_views": page_views,
        "recent_events": recent,
        "kit_items_active": kit_count,
        "move_completions": move_completions,
        "move_landed_count": move_landed_count,
        "move_missed_count": move_missed_count,
        "last_platform": plat,
        "last_app_version": app_v,
        "last_web_version": web_v,
        "last_seen_at": getattr(u, "last_seen_at", None),
        "version_status": ver_status,
        "preferred_locale": u.preferred_locale,
        "preferred_timezone": u.preferred_timezone,
        "is_seed_or_dev": is_seed_or_dev_user(u),
    }
