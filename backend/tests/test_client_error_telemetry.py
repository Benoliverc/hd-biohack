"""Tests for anonymous client error/crash telemetry and Admin overview aggregation."""

from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

os.environ["SEED_DEV_USERS"] = "false"
os.environ["BETA_FULL_ACCESS"] = "true"
os.environ["ADMIN_EMAILS"] = "admin@test.hd-biohack.local"
os.environ["SQLITE_PATH"] = str(Path("/tmp/hd-biohack-test-client-error-telemetry.db"))

Path(os.environ["SQLITE_PATH"]).unlink(missing_ok=True)

from app.config import get_settings

get_settings.cache_clear()

from fastapi.testclient import TestClient

from app.auth import hash_password
from app.database import SessionLocal, init_db
from app.main import app
from app.models import UsageEvent, User
from app.usage import (
    _client_error_lock,
    _client_error_recent,
    compute_client_error_health,
    sanitize_client_error_message,
    sanitize_client_error_route,
)


def _reset_debounce() -> None:
    with _client_error_lock:
        _client_error_recent.clear()


def _ensure_admin() -> User:
    init_db()
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == "admin@test.hd-biohack.local").first()
        if not user:
            user = User(
                email="admin@test.hd-biohack.local",
                username="AdminTelemetry",
                display_name="AdminTelemetry",
                password_hash=hash_password("adminpass123"),
                auth_provider="password",
                subscription_tier="biohacker_pro",
                biohacking_enabled=True,
                is_admin=True,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        admin_id = user.id
    finally:
        db.close()

    db2 = SessionLocal()
    try:
        admin = db2.get(User, admin_id)
        assert admin is not None
        db2.expunge(admin)
        return admin
    finally:
        db2.close()


def test_sanitizers_strip_pii_and_cap_length() -> None:
    raw = "Failed for user@example.com with Bearer abc.def.ghi at https://hdbaseline.com/transits?token=secret123   boom"
    cleaned = sanitize_client_error_message(raw)
    assert "user@example.com" not in cleaned
    assert "abc.def.ghi" not in cleaned
    assert "secret123" not in cleaned
    assert "[redacted-email]" in cleaned
    assert "Bearer [redacted]" in cleaned
    assert "https://hdbaseline.com/transits" in cleaned
    assert len(sanitize_client_error_message("x" * 400)) == 160

    assert sanitize_client_error_route("https://hdbaseline.com/soul?person=42#love") == "/soul"
    assert sanitize_client_error_route("profile?tab=channels") == "/profile"
    assert sanitize_client_error_route("") == "/"


def test_client_error_endpoint_records_anonymous_and_aggregates() -> None:
    init_db()
    _reset_debounce()
    admin = _ensure_admin()

    with TestClient(app) as client:
        login = client.post(
            "/auth/login",
            json={"username": "admin@test.hd-biohack.local", "password": "adminpass123"},
        )
        assert login.status_code == 200, login.text
        admin_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        r1 = client.post(
            "/usage/client-error",
            json={
                "source": "route_boundary",
                "message": "ChunkLoadError for alice@example.com",
                "route": "/transits?debug=1",
                "digest": "abc123",
            },
            headers={
                "X-Client-Platform": "android_app",
                "X-Client-App-Version": "1.1.0 (2)",
                "X-Client-Web-Version": "093a08e",
            },
        )
        assert r1.status_code == 204

        # Identical report within 60s should debounce cleanly.
        r2 = client.post(
            "/usage/client-error",
            json={
                "source": "route_boundary",
                "message": "ChunkLoadError for alice@example.com",
                "route": "/transits?debug=2",
            },
            headers={
                "X-Client-Platform": "android_app",
                "X-Client-App-Version": "1.1.0 (2)",
            },
        )
        assert r2.status_code == 204

        # Different platform should be tracked separately.
        r3 = client.post(
            "/usage/client-error",
            json={
                "source": "window_error",
                "message": "TypeError: cannot read property",
                "route": "/profile",
            },
            headers={"X-Client-Platform": "web_mobile"},
        )
        assert r3.status_code == 204

        db = SessionLocal()
        try:
            rows = (
                db.query(UsageEvent)
                .filter(UsageEvent.event_type == "client_error")
                .order_by(UsageEvent.id.asc())
                .all()
            )
            assert len(rows) == 2
            for row in rows:
                assert row.user_id is None
                assert row.email == ""
                meta = row.metadata_json or {}
                assert "alice@example.com" not in str(meta.get("message") or "")
            assert (rows[0].metadata_json or {}).get("platform") == "android_app"
            assert (rows[0].metadata_json or {}).get("app_version") == "1.1.0 (2)"
            assert (rows[0].metadata_json or {}).get("route") == "/transits"

            agg = compute_client_error_health(db)
            assert agg["total_7d"] == 2
            assert agg["total_24h"] == 2
            assert agg["by_platform"]["android_app"] == 1
            assert agg["by_platform"]["web_mobile"] == 1
            assert len(agg["top_errors"]) == 2
        finally:
            db.close()

        ov = client.get(
            f"/admin/usage/overview?actor_user_id={admin.id}",
            headers=admin_headers,
        )
        assert ov.status_code == 200, ov.text
        body = ov.json()
        assert body["client_errors"]["total_7d"] == 2
        assert body["client_errors"]["total_24h"] == 2
        assert body["client_errors"]["by_platform"]["android_app"] == 1
        assert len(body["client_errors"]["top_errors"]) == 2
