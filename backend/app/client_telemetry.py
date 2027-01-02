"""Lightweight client platform and version telemetry helpers.

Kept free of top-level SQLAlchemy imports so pure helper logic can be tested
directly with stock Python.
"""

from __future__ import annotations

import logging
import re
import threading
import time
from datetime import datetime, timedelta
from typing import Any

from .time_utils import as_naive_utc, utcnow_naive

logger = logging.getLogger(__name__)

VALID_PLATFORMS = ("ios_app", "android_app", "web_mobile", "web_desktop")
PLATFORM_ORDER = ("ios_app", "android_app", "web_mobile", "web_desktop", "none")
PLATFORM_LABELS: dict[str, str] = {
    "ios_app": "iPhone app",
    "android_app": "Android app",
    "web_mobile": "Mobile Web",
    "web_desktop": "Desktop Web",
    "none": "Not seen",
}

LEGACY_APP_VERSION = "Legacy binary"
LEGACY_WEB_VERSION = "pre-telemetry"

_THROTTLE_SEC = 300.0
_CACHE_MAX_KEYS = 8192
_seen_lock = threading.Lock()
_seen_cache: dict[int, tuple[float, str, str, str]] = {}


def _clean_header_value(raw: str | None, max_len: int = 64) -> str:
    if not raw:
        return ""
    val = str(raw).strip()
    if len(val) > max_len:
        val = val[:max_len]
    return val


def extract_client_info(request: Any) -> dict[str, str]:
    """Extract normalized platform/version info from custom headers or Origin/UA fallback."""
    if request is None:
        return {}
    headers = getattr(request, "headers", None)
    if headers is None:
        return {}

    raw_platform = _clean_header_value(headers.get("x-client-platform"), 32).lower()
    raw_app_ver = _clean_header_value(headers.get("x-client-app-version"), 64)
    raw_web_ver = _clean_header_value(headers.get("x-client-web-version"), 64)

    if raw_platform in VALID_PLATFORMS:
        out: dict[str, str] = {
            "platform": raw_platform,
            "client_source": "header",
        }
        if raw_app_ver:
            if raw_platform in ("ios_app", "android_app"):
                if _is_valid_app_version(raw_app_ver):
                    out["app_version"] = raw_app_ver
            else:
                out["app_version"] = raw_app_ver
        elif raw_platform in ("web_mobile", "web_desktop"):
            out["app_version"] = "Browser"
        if raw_web_ver:
            out["web_version"] = raw_web_ver
        return out

    # Legacy fallback for pre-update Capacitor installs and browsers.
    origin = _clean_header_value(headers.get("origin"), 128).lower()
    ua = _clean_header_value(headers.get("user-agent"), 512)
    is_cap_origin = origin in (
        "capacitor://localhost",
        "https://localhost",
        "ionic://localhost",
    )
    is_ios_ua = any(tok in ua for tok in ("iPhone", "iPad", "iPod"))
    is_android_ua = "Android" in ua
    is_mobile_ua = is_ios_ua or is_android_ua or ("Mobile" in ua)

    if origin == "capacitor://localhost" or (is_cap_origin and is_ios_ua):
        return {
            "platform": "ios_app",
            "app_version": LEGACY_APP_VERSION,
            "web_version": LEGACY_WEB_VERSION,
            "client_source": "legacy_ua",
        }
    if is_cap_origin and is_android_ua:
        return {
            "platform": "android_app",
            "app_version": LEGACY_APP_VERSION,
            "web_version": LEGACY_WEB_VERSION,
            "client_source": "legacy_ua",
        }
    if is_mobile_ua:
        return {
            "platform": "web_mobile",
            "app_version": "Browser",
            "web_version": LEGACY_WEB_VERSION,
            "client_source": "legacy_ua",
        }
    ua_lower = ua.lower()
    if ua and not ua_lower.startswith(
        ("python-", "httpx", "curl", "testclient", "starlette")
    ):
        return {
            "platform": "web_desktop",
            "app_version": "Browser",
            "web_version": LEGACY_WEB_VERSION,
            "client_source": "legacy_ua",
        }
    return {}


def client_meta_fields(info: dict[str, str] | None) -> dict[str, str]:
    """Return subset safe for merging into UsageEvent.metadata_json."""
    if not info:
        return {}
    out: dict[str, str] = {}
    for key in ("platform", "app_version", "web_version"):
        val = info.get(key)
        if isinstance(val, str) and val.strip():
            out[key] = val.strip()
    return out


_APP_VERSION_RE = re.compile(r"^\d{1,2}\.\d{1,3}(?:\.\d{1,3})?(?:\s*\(\d{1,6}\))?$")
_MAX_APP_MAJOR = 50


def _is_valid_app_version(ver: str | None) -> bool:
    if not ver:
        return False
    s = str(ver).strip()
    if not _APP_VERSION_RE.match(s):
        return False
    nums = semver_tuple(s)
    return bool(nums) and nums[0] <= _MAX_APP_MAJOR


def semver_tuple(ver: str | None) -> tuple[int, ...]:
    """Parse numeric segments e.g. '1.3.2 (6)' -> (1, 3, 2, 6)."""
    if not ver:
        return ()
    nums = re.findall(r"\d+", str(ver))
    return tuple(int(n) for n in nums)


def _pick_platform_benchmark(users: list[Any], platform: str) -> str | None:
    counts: dict[str, int] = {}
    keys: dict[str, tuple[int, ...]] = {}
    for u in users:
        if getattr(u, "last_platform", None) != platform:
            continue
        cand = (getattr(u, "last_app_version", None) or "").strip()
        if not cand or cand == LEGACY_APP_VERSION or not _is_valid_app_version(cand):
            continue
        key = semver_tuple(cand)
        counts[cand] = counts.get(cand, 0) + 1
        keys[cand] = key
    if not keys:
        return None
    best_cand = max(keys, key=lambda c: keys[c])
    corroborated = [c for c, cnt in counts.items() if cnt >= 2]
    if corroborated:
        corr_best = max(corroborated, key=lambda c: keys[c])
        # Reject a lone outlier jumping to a strictly higher major version.
        if keys[best_cand][0] > keys[corr_best][0]:
            return corr_best
    return best_cand


def resolve_latest_benchmarks(
    users: list[Any],
    *,
    cfg_ios: str = "",
    cfg_android: str = "",
    cfg_web: str = "",
    live_web_build: str | None = None,
) -> dict[str, str | None]:
    """Resolve current iOS, Android, and Web benchmark versions."""
    ios_ver = (cfg_ios or "").strip() or None
    android_ver = (cfg_android or "").strip() or None
    web_ver = (cfg_web or "").strip() or None

    if not ios_ver:
        ios_ver = _pick_platform_benchmark(users, "ios_app")

    if not android_ver:
        android_ver = _pick_platform_benchmark(users, "android_app")

    if not web_ver:
        live = (live_web_build or "").strip()
        if live and live.lower() != "dev" and live != LEGACY_WEB_VERSION:
            web_ver = live
        else:
            latest_seen: datetime | None = None
            for u in users:
                cand = (getattr(u, "last_web_version", None) or "").strip()
                if not cand or cand.lower() == "dev" or cand == LEGACY_WEB_VERSION:
                    continue
                seen = getattr(u, "last_seen_at", None) or getattr(u, "last_login_at", None)
                if web_ver is None or (seen is not None and (latest_seen is None or seen > latest_seen)):
                    web_ver = cand
                    latest_seen = seen

    return {
        "latest_ios": ios_ver,
        "latest_android": android_ver,
        "latest_web": web_ver,
    }


def classify_version_status(
    *,
    platform: str | None,
    app_version: str | None,
    web_version: str | None,
    latest_ios: str | None,
    latest_android: str | None,
    latest_web: str | None,
) -> str:
    """Classify a user's client version as unknown, legacy, behind, or current."""
    if not platform:
        return "unknown"
    app_v = (app_version or "").strip()
    web_v = (web_version or "").strip()
    if web_v == LEGACY_WEB_VERSION or app_v == LEGACY_APP_VERSION:
        return "legacy"
    if platform == "ios_app":
        if latest_ios and app_v and semver_tuple(app_v) < semver_tuple(latest_ios):
            return "behind"
        if latest_web and web_v and web_v not in (latest_web, "dev"):
            return "behind"
        return "current"
    if platform == "android_app":
        if latest_android and app_v and semver_tuple(app_v) < semver_tuple(latest_android):
            return "behind"
        if latest_web and web_v and web_v not in (latest_web, "dev"):
            return "behind"
        return "current"
    if platform in ("web_mobile", "web_desktop"):
        if latest_web and web_v and web_v not in (latest_web, "dev"):
            return "behind"
        return "current"
    return "unknown"


def touch_user_client(
    db: Any,
    user: Any,
    info: dict[str, str] | None,
    *,
    force: bool = False,
) -> None:
    """Persist user's latest platform/version/last_seen_at with a 5-minute throttle."""
    if user is None or not info:
        return
    uid = getattr(user, "id", None)
    if uid is None:
        return
    platform = info.get("platform") or ""
    app_ver = info.get("app_version") or ""
    web_ver = info.get("web_version") or ""
    source = info.get("client_source") or "header"
    if not platform:
        return

    now_mono = time.monotonic()
    with _seen_lock:
        if len(_seen_cache) > _CACHE_MAX_KEYS:
            _seen_cache.clear()
        cached = _seen_cache.get(int(uid))
        if (
            not force
            and cached is not None
            and (now_mono - cached[0]) < _THROTTLE_SEC
            and cached[1] == platform
            and cached[2] == app_ver
            and cached[3] == web_ver
        ):
            return

    now_utc = utcnow_naive()
    cur_platform = getattr(user, "last_platform", None) or ""
    cur_web = getattr(user, "last_web_version", None) or ""
    cur_seen = getattr(user, "last_seen_at", None)

    preserve_header_web = (
        source != "header"
        and web_ver == LEGACY_WEB_VERSION
        and cur_platform == platform
        and cur_web
        and cur_web != LEGACY_WEB_VERSION
        and cur_seen is not None
        and (now_utc - as_naive_utc(cur_seen)) < timedelta(hours=24)
    )

    try:
        user.last_seen_at = now_utc
        user.last_platform = platform
        if app_ver and not preserve_header_web:
            user.last_app_version = app_ver
        elif app_ver and not getattr(user, "last_app_version", None):
            user.last_app_version = app_ver
        if web_ver and not preserve_header_web:
            user.last_web_version = web_ver
        db.commit()
        with _seen_lock:
            _seen_cache[int(uid)] = (
                now_mono,
                platform,
                getattr(user, "last_app_version", None) or app_ver,
                getattr(user, "last_web_version", None) or web_ver,
            )
    except Exception:  # noqa: BLE001
        logger.warning("Failed to update client telemetry for user_id=%s", uid, exc_info=True)
        try:
            db.rollback()
        except Exception:  # noqa: BLE001
            pass


def _is_throttled(user_id: int, info: dict[str, str], *, force: bool = False) -> bool:
    if force:
        return False
    platform = info.get("platform") or ""
    app_ver = info.get("app_version") or ""
    web_ver = info.get("web_version") or ""
    if not platform:
        return True
    now_mono = time.monotonic()
    with _seen_lock:
        cached = _seen_cache.get(int(user_id))
        return bool(
            cached is not None
            and (now_mono - cached[0]) < _THROTTLE_SEC
            and cached[1] == platform
            and cached[2] == app_ver
            and cached[3] == web_ver
        )


def touch_user_client_bg(
    user_id: int,
    info: dict[str, str] | None,
    *,
    force: bool = False,
) -> None:
    """Background-safe wrapper that opens a DB session only when throttle expires."""
    if not info or _is_throttled(user_id, info, force=force):
        return
    try:
        from .database import SessionLocal
        from .models import User

        db = SessionLocal()
        try:
            user = db.get(User, user_id)
            if user is not None:
                touch_user_client(db, user, info, force=force)
        finally:
            db.close()
    except Exception:  # noqa: BLE001
        logger.warning("Background client telemetry failed for user_id=%s", user_id, exc_info=True)
