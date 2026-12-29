"""Batch 2B regression tests: birth bounds, DST ambiguity, ocean TZ fallback, stride, upsert, pruning, UTC Z."""

from __future__ import annotations

import os
import sys
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("ENV", "test")
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

from app.api.mind_style import _row_out as mind_style_row_out
from app.checkin.novelty import hkt_bucket_instant, hkt_today
from app.database import SessionLocal, init_db
from app.hd.bridged_windows import annotate_bridged_channel_windows
from app.hd.chart import calculate_chart, resolve_timezone_at
from app.main import app
from app.models import AuthSession, PasswordResetToken, User, UserMindStyle, WeeklyProtocol
from app.schemas import UsageEventOut, UserOut
from app.session_auth import prune_expired_auth_rows
from app.time_utils import utcnow_naive


def _register_and_headers(client: TestClient, tag: str) -> tuple[dict, dict[str, str]]:
    email = f"b2b-{tag}-{uuid.uuid4().hex[:8]}@example.com"
    r = client.post("/auth/register", json={"email": email, "password": "password123", "first_name": "B2B"})
    assert r.status_code == 200, r.text
    body = r.json()
    return body["user"], {"Authorization": f"Bearer {body['access_token']}"}


def test_parse_birth_year_bounds_and_time_parts():
    with TestClient(app) as client:
        for bad_date, bad_time in (
            ("1799-05-01", "12:00"),
            ("2101-05-01", "12:00"),
            ("1990-05-01", "12:30:00:00"),
            ("1990-05-01", "12"),
        ):
            res = client.post(
                "/chart/calculate",
                json={
                    "birth_date": bad_date,
                    "birth_time": bad_time,
                    "birth_city": "London",
                    "lat": 51.5,
                    "lon": -0.12,
                },
            )
            assert res.status_code == 422, f"{bad_date} {bad_time} -> {res.status_code} {res.text}"


def test_ambiguous_local_time_and_ocean_tz_fallback():
    # Europe/Brussels DST fall-back repeated hour (2023-10-29 02:30).
    fall_back = calculate_chart(2023, 10, 29, 2, 30, 0, lat=50.85, lon=4.35)
    assert fall_back["ambiguous_local_time"] is True
    normal = calculate_chart(2023, 6, 15, 12, 0, 0, lat=50.85, lon=4.35)
    assert normal["ambiguous_local_time"] is False

    # Open Atlantic coordinates fall back to POSIX Etc/GMT sign-inverted zones.
    assert resolve_timezone_at(0.0, -30.0) == "Etc/GMT+2"
    assert resolve_timezone_at(0.0, 0.0) in ("UTC", "Etc/GMT")


def test_bridged_windows_catches_16_day_off_gap():
    base = date(2026, 5, 1)
    overlay = {"bridged_channels": [{"gates": [1, 8]}]}

    def fake_transit(when):
        return {"at_utc": when.isoformat()}

    def fake_overlay(_natal, transit):
        dt = datetime.fromisoformat(transit["at_utc"]).date()
        offset = (dt - base).days
        # ON on base..base+20, OFF on base+21..base+36 (16-day gap), ON again on base+37..base+60
        is_on = offset <= 20 or offset >= 37
        return {"bridged_channels": [{"gates": [1, 8]}] if is_on else []}

    out = annotate_bridged_channel_windows(
        {},
        overlay,
        base,
        "UTC",
        calc_transit=fake_transit,
        calc_overlay=fake_overlay,
        cap=60,
    )
    assert out["bridged_channels"][0]["window_end"] == (base + timedelta(days=20)).isoformat()


def test_protocol_upserts_single_weekly_protocol_per_day():
    init_db()
    with TestClient(app) as client:
        user, headers = _register_and_headers(client, "upsert")
        chart_res = client.post(
            "/chart/calculate",
            json={
                "birth_date": "1990-06-15",
                "birth_time": "10:00",
                "birth_city": "London",
                "lat": 51.5,
                "lon": -0.12,
                "save": True,
                "slot_kind": "self",
            },
            headers=headers,
        )
        assert chart_res.status_code == 200, chart_res.text
        chart_id = chart_res.json()["natal_chart_id"]

        r1 = client.post(
            "/biohack/protocol",
            json={"user_id": user["id"], "natal_chart_id": chart_id},
            headers=headers,
        )
        assert r1.status_code == 200, r1.text
        r2 = client.post(
            "/biohack/protocol",
            json={"user_id": user["id"], "natal_chart_id": chart_id},
            headers=headers,
        )
        assert r2.status_code == 200, r2.text

        db = SessionLocal()
        try:
            count = db.query(WeeklyProtocol).filter(WeeklyProtocol.user_id == user["id"]).count()
            assert count == 1
        finally:
            db.close()


def test_prune_expired_auth_rows_keeps_active_sessions():
    init_db()
    now = utcnow_naive()
    db = SessionLocal()
    try:
        user = User(
            email=f"b2b-prune-{uuid.uuid4().hex[:8]}@example.com",
            display_name="Prune",
            auth_provider="password",
        )
        db.add(user)
        db.flush()

        active_sess = AuthSession(
            user_id=user.id,
            token_hash=uuid.uuid4().hex + uuid.uuid4().hex,
            expires_at=now + timedelta(hours=24),
        )
        expired_sess = AuthSession(
            user_id=user.id,
            token_hash=uuid.uuid4().hex + uuid.uuid4().hex,
            expires_at=now - timedelta(days=10),
        )
        old_revoked_sess = AuthSession(
            user_id=user.id,
            token_hash=uuid.uuid4().hex + uuid.uuid4().hex,
            expires_at=now + timedelta(hours=24),
            revoked_at=now - timedelta(days=35),
        )
        active_tok = PasswordResetToken(
            user_id=user.id,
            token_hash=uuid.uuid4().hex + uuid.uuid4().hex,
            expires_at=now + timedelta(minutes=30),
        )
        expired_tok = PasswordResetToken(
            user_id=user.id,
            token_hash=uuid.uuid4().hex + uuid.uuid4().hex,
            expires_at=now - timedelta(days=3),
        )
        db.add_all([active_sess, expired_sess, old_revoked_sess, active_tok, expired_tok])
        db.commit()
        active_sess_id = active_sess.id
        expired_sess_id = expired_sess.id
        old_revoked_sess_id = old_revoked_sess.id
        active_tok_id = active_tok.id
        expired_tok_id = expired_tok.id

        deleted = prune_expired_auth_rows(db, force=True)
        assert deleted >= 3
        assert db.get(AuthSession, active_sess_id) is not None
        assert db.get(AuthSession, expired_sess_id) is None
        assert db.get(AuthSession, old_revoked_sess_id) is None
        assert db.get(PasswordResetToken, active_tok_id) is not None
        assert db.get(PasswordResetToken, expired_tok_id) is None
    finally:
        db.close()


def test_utc_z_serialization_across_schemas_and_mind_style():
    sample = datetime(2026, 12, 29, 10, 15, 30)
    u = UserOut(
        id=1,
        email="utc@example.com",
        display_name="UTC",
        auth_provider="password",
        subscription_tier="free",
        stripe_customer_id=None,
        biohacking_enabled=False,
        created_at=sample,
    )
    assert u.model_dump(mode="json")["created_at"] == "2026-12-29T10:15:30Z"

    ev = UsageEventOut(
        id=1,
        email="utc@example.com",
        event_type="login",
        created_at=sample,
    )
    assert ev.model_dump(mode="json")["created_at"] == "2026-12-29T10:15:30Z"

    ms = UserMindStyle(user_id=1, letters="ENFP", status="active", updated_at=sample)
    assert mind_style_row_out(ms)["updated_at"] == "2026-12-29T10:15:30Z"


def test_transits_today_honors_authenticated_preferred_timezone_without_user_id():
    init_db()
    with TestClient(app) as client:
        user, headers = _register_and_headers(client, "tz")
        r_set = client.patch(
            f"/users/{user['id']}/settings",
            json={"preferred_timezone": "Pacific/Honolulu"},
            headers=headers,
        )
        assert r_set.status_code == 200, r_set.text
        res = client.get("/transits/today", headers=headers)
        assert res.status_code == 200, res.text
        body = res.json()
        expected_instant = (
            hkt_bucket_instant(hkt_today("Pacific/Honolulu"), "Pacific/Honolulu")
            .astimezone(timezone.utc)
            .isoformat()
        )
        assert body["transit"]["at_utc"] == expected_instant
