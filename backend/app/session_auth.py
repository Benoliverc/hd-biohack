"""Opaque bearer session tokens + password-reset tokens.

Chosen over httpOnly cookies because the Vercel FE and Railway API are
cross-origin: Absolute NEXT_PUBLIC_API_URL means credentialed cookies need
SameSite=None + exact CORS origin lists and break the same-origin Next rewrite
path. A signed opaque bearer in Authorization works for both modes; the API
stores only a SHA-256 hash so logout can revoke the row.
"""

from __future__ import annotations

import hashlib
import ipaddress
import os
import secrets
import threading
import time
from datetime import timedelta

from fastapi import BackgroundTasks, Depends, Header, HTTPException, Request
from sqlalchemy import or_, update
from sqlalchemy.orm import Session

from .config import get_settings
from .database import get_db
from .models import AuthSession, PasswordResetToken, User
from .time_utils import utcnow_naive

GENERIC_AUTH_ERROR = "Email or password didn't work. Try again."
GENERIC_RESET_OK = "If that email is on Baseline, we sent a reset link."

_PRUNE_INTERVAL_SEC = 3600.0
_prune_lock = threading.Lock()
_last_prune_mono = 0.0


def prune_expired_auth_rows(db: Session, *, force: bool = False) -> int:
    """Delete expired or long-revoked auth sessions and password-reset tokens."""
    global _last_prune_mono
    now_mono = time.monotonic()
    with _prune_lock:
        if not force and _last_prune_mono and (now_mono - _last_prune_mono) < _PRUNE_INTERVAL_SEC:
            return 0
        _last_prune_mono = now_mono
    now = utcnow_naive()
    sess_deleted = (
        db.query(AuthSession)
        .filter(
            or_(
                AuthSession.expires_at < now - timedelta(days=7),
                AuthSession.revoked_at < now - timedelta(days=30),
            )
        )
        .delete(synchronize_session=False)
    )
    tok_deleted = (
        db.query(PasswordResetToken)
        .filter(
            or_(
                PasswordResetToken.expires_at < now - timedelta(days=1),
                PasswordResetToken.used_at < now - timedelta(days=1),
            )
        )
        .delete(synchronize_session=False)
    )
    total = int(sess_deleted or 0) + int(tok_deleted or 0)
    if total:
        db.commit()
    return total


def _hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def create_session(db: Session, user: User, *, commit: bool = True) -> str:
    settings = get_settings()
    raw = secrets.token_urlsafe(32)
    row = AuthSession(
        user_id=user.id,
        token_hash=_hash_token(raw),
        expires_at=utcnow_naive() + timedelta(hours=settings.session_ttl_hours),
    )
    db.add(row)
    if commit:
        db.commit()
        try:
            prune_expired_auth_rows(db)
        except Exception:  # noqa: BLE001
            db.rollback()
    else:
        db.flush()
    return raw


def revoke_session(db: Session, raw_token: str | None) -> None:
    if not raw_token:
        return
    row = (
        db.query(AuthSession)
        .filter(AuthSession.token_hash == _hash_token(raw_token), AuthSession.revoked_at.is_(None))
        .first()
    )
    if row:
        row.revoked_at = utcnow_naive()
        db.commit()


def revoke_all_sessions_for_user(db: Session, user_id: int, *, commit: bool = True) -> None:
    now = utcnow_naive()
    rows = (
        db.query(AuthSession)
        .filter(AuthSession.user_id == user_id, AuthSession.revoked_at.is_(None))
        .all()
    )
    for row in rows:
        row.revoked_at = now
    if rows:
        if commit:
            db.commit()
        else:
            db.flush()


def resolve_session_user(db: Session, raw_token: str | None) -> User | None:
    if not raw_token:
        return None
    pair = (
        db.query(AuthSession, User)
        .join(User, User.id == AuthSession.user_id)
        .filter(
            AuthSession.token_hash == _hash_token(raw_token),
            AuthSession.revoked_at.is_(None),
        )
        .first()
    )
    if not pair:
        return None
    row, user = pair
    if row.expires_at < utcnow_naive():
        row.revoked_at = utcnow_naive()
        db.commit()
        return None
    return user


def bearer_from_header(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.strip().split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    return parts[1].strip() or None


def get_current_user(
    request: Request,
    background_tasks: BackgroundTasks,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    from .client_telemetry import extract_client_info, touch_user_client_bg

    token = bearer_from_header(authorization)
    user = resolve_session_user(db, token)
    if not user:
        raise HTTPException(401, "Not authenticated")
    info = extract_client_info(request)
    if info:
        background_tasks.add_task(touch_user_client_bg, user.id, info)
    return user


def get_optional_user(
    request: Request,
    background_tasks: BackgroundTasks,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User | None:
    from .client_telemetry import extract_client_info, touch_user_client_bg

    user = resolve_session_user(db, bearer_from_header(authorization))
    if user is not None:
        info = extract_client_info(request)
        if info:
            background_tasks.add_task(touch_user_client_bg, user.id, info)
    return user


def require_self(user: User, user_id: int) -> None:
    if user.id != user_id:
        raise HTTPException(403, "Forbidden")


def invalidate_password_reset_tokens_for_user(
    db: Session, user_id: int, *, commit: bool = True
) -> None:
    """Mark all unused password-reset tokens for a user as used."""
    now = utcnow_naive()
    db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user_id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    if commit:
        db.commit()
    else:
        db.flush()


def create_password_reset_token(db: Session, user: User) -> str:
    settings = get_settings()
    now = utcnow_naive()
    # Invalidate prior unused tokens for this user
    invalidate_password_reset_tokens_for_user(db, user.id, commit=False)
    raw = secrets.token_urlsafe(32)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=_hash_token(raw),
            expires_at=now + timedelta(minutes=settings.reset_token_ttl_minutes),
        )
    )
    db.commit()
    try:
        prune_expired_auth_rows(db)
    except Exception:  # noqa: BLE001
        db.rollback()
    return raw


def consume_password_reset_token(db: Session, raw: str, *, commit: bool = True) -> User | None:
    now = utcnow_naive()
    row = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == _hash_token(raw))
        .first()
    )
    if not row or row.used_at is not None or row.expires_at < now:
        return None
    result = db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.id == row.id,
            PasswordResetToken.used_at.is_(None),
            PasswordResetToken.expires_at >= now,
        )
        .values(used_at=now)
    )
    if (getattr(result, "rowcount", 0) or 0) != 1:
        db.rollback()
        return None
    if commit:
        db.commit()
    else:
        db.flush()
    return db.get(User, row.user_id)


# --- simple in-process rate limits (best-effort; not multi-worker durable) ---
_rate: dict[str, list[float]] = {}
_rate_protected: set[str] = set()
_rate_lock = threading.Lock()
_rate_last_prune = 0.0
_RATE_PRUNE_INTERVAL = 300.0
_RATE_MAX_KEYS = 4096


def _running_on_railway() -> bool:
    return bool(
        (os.environ.get("RAILWAY_ENVIRONMENT") or "").strip()
        or (os.environ.get("RAILWAY_PROJECT_ID") or "").strip()
    )


def _single_ip(value: str) -> str:
    token = (value or "").strip()
    if not token or "," in token:
        return ""
    try:
        ipaddress.ip_address(token)
    except ValueError:
        return ""
    return token


def _client_ip(request: Request | None) -> str:
    """Return a rate-limit key the caller cannot pick.

    X-Forwarded-For is ignored. The leftmost hop is client-controlled unless a
    proxy replaces the whole header, and Railway does not promise a fixed hop
    count. On Railway the public edge overwrites X-Real-IP with the connecting
    client, so that header is the per-user key. The socket peer is the Railway
    proxy, so using it would put every caller in one bucket. Off Railway, use
    the connection address.
    """
    if request is None:
        return ""
    if _running_on_railway():
        real_ip = _single_ip(request.headers.get("x-real-ip", ""))
        if real_ip:
            return real_ip
    return (request.client.host if request.client else "") or ""


_rate_windows: dict[str, float] = {}


def rate_limit(
    key: str,
    *,
    limit: int,
    window_sec: float,
    request: Request | None = None,
    protected: bool = False,
) -> None:
    global _rate_last_prune

    ip = _client_ip(request)
    bucket = f"{key}:{ip}"
    now = time.monotonic()
    with _rate_lock:
        if now - _rate_last_prune > _RATE_PRUNE_INTERVAL or len(_rate) > _RATE_MAX_KEYS:
            stale = [
                k
                for k, ts in _rate.items()
                if not ts or now - ts[-1] > max(3600.0, _rate_windows.get(k, 3600.0))
            ]
            for k in stale:
                _rate.pop(k, None)
                _rate_windows.pop(k, None)
                _rate_protected.discard(k)
            if len(_rate) > _RATE_MAX_KEYS:
                ordered = sorted(
                    (
                        item
                        for item in _rate.items()
                        if item[0] not in _rate_protected
                        and _rate_windows.get(item[0], 0.0) <= 3600.0
                    ),
                    key=lambda item: item[1][-1] if item[1] else 0.0,
                )
                if ordered:
                    drop_count = max(1, len(ordered) // 4)
                    for k, _ in ordered[:drop_count]:
                        _rate.pop(k, None)
                        _rate_windows.pop(k, None)
            _rate_last_prune = now
        hits = [t for t in _rate.get(bucket, []) if now - t < window_sec]
        if len(hits) >= limit:
            raise HTTPException(429, "Too many attempts. Try again later.")
        hits.append(now)
        _rate[bucket] = hits
        _rate_windows[bucket] = max(_rate_windows.get(bucket, 0.0), float(window_sec))
        if protected:
            _rate_protected.add(bucket)
