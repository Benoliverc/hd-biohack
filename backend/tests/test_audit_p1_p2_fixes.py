"""Regression tests for Deep Test Audit P1 & P2 backend fixes."""

from __future__ import annotations

import sys
import uuid
from datetime import date, timedelta
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app.biohack.rules import build_protocol
from app.checkin.derive import derive_today_indication
from app.checkin.prescription import pick_dominant_moment
from app.client_telemetry import extract_client_info, resolve_latest_benchmarks
from app.config import get_settings
from app.database import SessionLocal
from app.hd.bridged_windows import annotate_bridged_channel_windows
from app.hd.chart import overlay_transits
from app.main import app
from app.models import SoulConnection, User
from app.session_auth import _RATE_MAX_KEYS, _rate, _rate_lock, _rate_protected, _rate_windows, rate_limit
from app.usage import list_admin_users

BIRTH_ALICE = {
    "birth_date": "1990-05-14",
    "birth_time": "09:30",
    "birth_city": "Amsterdam, Netherlands",
    "lat": 52.3676,
    "lon": 4.9041,
}
BIRTH_BOB = {
    "birth_date": "1988-11-22",
    "birth_time": "18:15",
    "birth_city": "Rotterdam, Netherlands",
    "lat": 51.9244,
    "lon": 4.4777,
}
BIRTH_CAROL = {
    "birth_date": "1994-03-08",
    "birth_time": "06:45",
    "birth_city": "Utrecht, Netherlands",
    "lat": 52.0907,
    "lon": 5.1214,
}


def _uniq(prefix: str) -> str:
    return f"{prefix}.{uuid.uuid4().hex[:10]}@example.com"


def _register(client: TestClient, prefix: str, password: str = "password123") -> tuple[dict[str, str], dict]:
    email = _uniq(prefix)
    r = client.post("/auth/register", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    body = r.json()
    return {"Authorization": f"Bearer {body['access_token']}"}, body["user"]


def _save_me(client: TestClient, headers: dict[str, str], birth: dict) -> int:
    r = client.post(
        "/chart/calculate",
        json={**birth, "save": True, "label": "Me", "slot_kind": "self", "role": "self"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    return int(r.json()["natal_chart_id"])


def _set_tier(user_id: int, pro: bool) -> None:
    db = SessionLocal()
    try:
        u = db.get(User, user_id)
        assert u is not None
        u.subscription_tier = "biohacker_pro" if pro else "free"
        u.biohacking_enabled = pro
        db.commit()
    finally:
        db.close()


def _collect_keys(obj: object) -> set[str]:
    found: set[str] = set()
    if isinstance(obj, dict):
        for k, v in obj.items():
            found.add(str(k))
            found |= _collect_keys(v)
    elif isinstance(obj, list):
        for item in obj:
            found |= _collect_keys(item)
    return found


def _transit_from_pairs(pairs: list[tuple[str, int, int]]) -> dict:
    activations = [
        {"planet": planet, "gate": gate, "line": line, "label": f"{gate}.{line}", "color": "transit"}
        for planet, gate, line in pairs
    ]
    sun = next((a for a in activations if a["planet"] == "Sun"), {"planet": "Sun", "gate": 1, "line": 1, "label": "1.1"})
    earth = next((a for a in activations if a["planet"] == "Earth"), {"planet": "Earth", "gate": 2, "line": 1, "label": "2.1"})
    return {
        "activations": activations,
        "activated_gates": sorted({a["gate"] for a in activations}),
        "sun_earth": {"sun": sun, "earth": earth},
    }


@pytest.fixture
def beta_off(monkeypatch):
    monkeypatch.setenv("BETA_FULL_ACCESS", "false")
    get_settings.cache_clear()
    yield
    monkeypatch.delenv("BETA_FULL_ACCESS", raising=False)
    get_settings.cache_clear()


def test_soul_redacted_chart_strips_longitudes_and_planet_positions(beta_off):
    with TestClient(app) as client:
        alice_h, _ = _register(client, "p1.redact.alice")
        bob_h, _ = _register(client, "p1.redact.bob")
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)

        code = client.get("/soul/invite", headers=alice_h).json()["code"]
        acc = client.post(f"/soul/invites/{code}/accept", headers=bob_h)
        assert acc.status_code == 200, acc.text

        conns = client.get("/soul/connections", headers=bob_h)
        assert conns.status_code == 200, conns.text
        chart = conns.json()["connected"][0]["chart"]
        keys = _collect_keys(chart)
        for forbidden in ("longitude", "planet", "line", "sun_personality", "sun_design"):
            assert forbidden not in keys, f"Leaked forbidden key {forbidden!r} in redacted chart"
        assert chart["personality"]
        assert all(set(row.keys()) <= {"gate", "color"} for row in chart["personality"])
        assert all(set(row.keys()) <= {"gate", "color"} for row in chart["design"])


def test_ignored_recipient_cannot_delete_to_bypass_block(beta_off):
    with TestClient(app) as client:
        alice_h, _ = _register(client, "p1.block.alice")
        bob_h, _ = _register(client, "p1.block.bob")
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)

        code = client.get("/soul/invite", headers=alice_h).json()["code"]
        acc = client.post(f"/soul/invites/{code}/accept", headers=bob_h)
        assert acc.status_code == 200
        conn_id = acc.json()["connection_id"]

        ign = client.post(
            f"/soul/connections/{conn_id}/respond",
            json={"action": "ignore"},
            headers=alice_h,
        )
        assert ign.status_code == 200

        # Ignored recipient must NOT be able to hard-delete the block row.
        del_resp = client.delete(f"/soul/connections/{conn_id}", headers=bob_h)
        assert del_resp.status_code == 404

        re_acc = client.post(f"/soul/invites/{code}/accept", headers=bob_h)
        assert re_acc.status_code == 403


def test_login_and_forgot_rate_limit_scoped_per_ip_and_llm_quota_protected():
    from app import session_auth

    with _rate_lock:
        _rate.clear()
        _rate_windows.clear()
        _rate_protected.clear()
        session_auth._rate_last_prune = 0.0
    try:
        req_a = SimpleNamespace(headers={}, client=SimpleNamespace(host="198.51.100.1"))
        req_b = SimpleNamespace(headers={}, client=SimpleNamespace(host="198.51.100.2"))
        # Exhaust login-acct from IP A only; IP B must remain unaffected.
        for _ in range(15):
            rate_limit("login-acct:victim@example.com", limit=15, window_sec=300, request=req_a)  # type: ignore[arg-type]
        with pytest.raises(Exception) as exc_info:
            rate_limit("login-acct:victim@example.com", limit=15, window_sec=300, request=req_a)  # type: ignore[arg-type]
        assert getattr(exc_info.value, "status_code", None) == 429
        # IP B still succeeds.
        rate_limit("login-acct:victim@example.com", limit=15, window_sec=300, request=req_b)  # type: ignore[arg-type]

        # Protected 24h LLM quota survives >_RATE_MAX_KEYS overflow eviction.
        rate_limit("llm-synth:777", limit=10, window_sec=86400, protected=True)
        for i in range(_RATE_MAX_KEYS + 50):
            rate_limit(f"flood:{i}", limit=5, window_sec=60)
        with _rate_lock:
            assert "llm-synth:777:" in _rate
            assert "llm-synth:777:" in _rate_protected
    finally:
        with _rate_lock:
            _rate.clear()
            _rate_windows.clear()
            _rate_protected.clear()


def test_soul_connection_canonical_pair_key_and_integrity_error_recovery(beta_off):
    with TestClient(app) as client:
        alice_h, alice = _register(client, "p1.pair.alice")
        bob_h, bob = _register(client, "p1.pair.bob")
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)

        code = client.get("/soul/invite", headers=alice_h).json()["code"]
        r1 = client.post(f"/soul/invites/{code}/accept", headers=bob_h)
        assert r1.status_code == 200
        # Duplicate accept is idempotent.
        r2 = client.post(f"/soul/invites/{code}/accept", headers=bob_h)
        assert r2.status_code == 200
        assert r2.json()["already_connected"] is True

        expected_pk = f"{min(alice['id'], bob['id'])}:{max(alice['id'], bob['id'])}"
        db = SessionLocal()
        try:
            row = db.get(SoulConnection, r1.json()["connection_id"])
            assert row is not None
            assert row.pair_key == expected_pk
            # DB unique index must block opposing duplicate row with same pair_key.
            dup = SoulConnection(
                requester_user_id=bob["id"],
                recipient_user_id=alice["id"],
                pair_key=expected_pk,
                status="pending",
            )
            db.add(dup)
            with pytest.raises(IntegrityError):
                db.commit()
            db.rollback()
        finally:
            db.close()


def test_ghost_soul_connection_does_not_burn_free_slot(beta_off):
    with TestClient(app) as client:
        alice_h, alice = _register(client, "p1.ghost.alice")
        bob_h, bob = _register(client, "p1.ghost.bob")
        carol_h, _ = _register(client, "p1.ghost.carol")
        alice_me = _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)
        _save_me(client, carol_h, BIRTH_CAROL)

        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        carol_code = client.get("/soul/invite", headers=carol_h).json()["code"]

        # Bob (Free) connects with Alice.
        r_alice = client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h)
        assert r_alice.status_code == 200

        # Alice deletes her Me chart -> ghost connection hidden from Bob's list.
        del_me = client.delete(f"/charts/{alice_me}", params={"user_id": alice["id"]}, headers=alice_h)
        assert del_me.status_code == 200
        assert client.get("/soul/connections", headers=bob_h).json()["connected"] == []

        # Bob must NOT be locked out of his 1 Free Soul slot by the ghost row.
        r_carol = client.post(f"/soul/invites/{carol_code}/accept", headers=bob_h)
        assert r_carol.status_code == 200, r_carol.text
        assert r_carol.json()["status"] == "pending"


def test_bridged_windows_does_not_jump_short_off_gap_past_day_14():
    hk = ZoneInfo("Asia/Hong_Kong")
    natal = {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "defined_centers": ["Root", "Solar_Plexus"],
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Spleen"],
        "activated_gates": [19, 49, 37],
        "channels": [{"gates": [19, 49], "name": "Synthesis", "centers": ["Root", "Solar_Plexus"]}],
        "hanging_gates": [{"held": 37, "missing": 40, "channel": "Community"}],
    }
    today = date(2027, 1, 2)
    off_start = today + timedelta(days=17)
    off_end = today + timedelta(days=23)  # 7-day OFF gap (was jumped by 12-day stride!)

    def calc_transit(when):
        local = when.astimezone(hk)
        d = date(local.year, local.month, local.day)
        pairs = [("Sun", 1, 1), ("Earth", 2, 1)]
        if d == today or (d > today and not (off_start <= d <= off_end)):
            pairs.append(("Mars", 40, 2))
        return _transit_from_pairs(pairs)

    today_tr = _transit_from_pairs([("Sun", 1, 1), ("Earth", 2, 1), ("Mars", 40, 2)])
    overlay = overlay_transits(natal, today_tr)
    annotate_bridged_channel_windows(
        natal, overlay, today, "Asia/Hong_Kong", calc_transit=calc_transit, calc_overlay=overlay_transits
    )
    row = overlay["bridged_channels"][0]
    assert row["window_end"] == (today + timedelta(days=16)).isoformat()
    assert row["pace"] == "daily"


def test_fast_transit_transit_not_dropped_by_slow_personal_bridge():
    natal = {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "defined_centers": ["Ajna"],
        "undefined_centers": ["Head", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root"],
        "activated_gates": [10],
        "hanging_gates": [{"held": 10, "missing": 20, "channel": "Awakening"}],
        "channels": [],
    }
    # Slow Saturn forms personal bridge 10-20 (season); fast Moon+Sun form transit-transit 34-57 (daily).
    transit = _transit_from_pairs([
        ("Sun", 57, 1),
        ("Earth", 51, 1),
        ("Moon", 34, 2),
        ("Saturn", 20, 3),
    ])
    overlay = overlay_transits(natal, transit)
    assert "Sacral" in overlay["daily_newly_defined_centers"]
    assert "Spleen" in overlay["daily_newly_defined_centers"]


def test_energy_and_moment_priority_aligned_for_two_motors_plus_root():
    # Projector with natal SP + 2 fast motor bridges (1 onto SP, 1 newly defining Root).
    natal = {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "defined_centers": ["Solar_Plexus"],
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Spleen", "Root"],
        "activated_gates": [37, 28],
        "channels": [],
        "hanging_gates": [
            {"held": 37, "missing": 40, "channel": "Community"},
            {"held": 28, "missing": 38, "channel": "Struggle"},
        ],
    }
    # Wait: make Heart already defined too so motor_new == {"Root"} (len 1), while motor_bridges == 2.
    natal["defined_centers"] = ["Solar_Plexus", "Heart"]
    natal["undefined_centers"] = ["Head", "Ajna", "Throat", "G", "Sacral", "Spleen", "Root"]
    natal["channels"] = []
    natal["activated_gates"] = [40, 28]
    natal["hanging_gates"] = [
        {"held": 40, "missing": 37, "channel": "Community"},  # Heart <-> SP (both natal)
        {"held": 28, "missing": 38, "channel": "Struggle"},   # Spleen <-> Root (Root newly defined)
    ]
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Moon", 37, 2),
        ("Mars", 38, 3),
    ])
    overlay = overlay_transits(natal, transit)
    ind = derive_today_indication(natal, transit, overlay)
    assert ind["energy_level"] == 4
    moment = pick_dominant_moment(
        hd_type="Projector",
        natal_defined=set(natal["defined_centers"]),
        newly=set(overlay["daily_newly_defined_centers"]),
        bridges=overlay["bridged_channels"],
        energy_level=ind["energy_level"],
    )
    assert moment == "borrowed_fuel"


def test_protocols_ignore_slow_seasonal_bridges_and_deterministic_order():
    natal = {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "defined_centers": ["Ajna"],
        "undefined_centers": ["Head", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root"],
        "activated_gates": [10],
        "hanging_gates": [{"held": 10, "missing": 20, "channel": "Awakening"}],
        "channels": [],
    }
    transit = _transit_from_pairs([("Sun", 1, 1), ("Earth", 2, 1), ("Saturn", 20, 3)])
    overlay = overlay_transits(natal, transit)
    proto = build_protocol(natal, overlay, [], day_key="2027-01-02")
    assert proto["daily_directive"] == "Steady day: follow Strategy and Authority."
    assert proto["weekly_plan"]["sky_note"] == "Steady sky: follow Strategy and Authority."


def test_list_admin_users_exclude_seed_filters_dev_accounts():
    db = SessionLocal()
    tag = uuid.uuid4().hex[:8]
    dev_user = User(
        email=f"dev.audit.{tag}@example.com",
        display_name="Dev Audit",
        auth_provider="dev",
        subscription_tier="free",
    )
    local_user = User(
        email=f"seed.audit.{tag}@test.hd-biohack.local",
        display_name="Local Seed",
        auth_provider="password",
        subscription_tier="free",
    )
    real_user = User(
        email=f"real.audit.{tag}@example.com",
        display_name="Real User",
        auth_provider="password",
        subscription_tier="free",
    )
    db.add_all([dev_user, local_user, real_user])
    db.commit()
    try:
        _, rows = list_admin_users(db, q=tag, include_seed=False)
        emails = {r["email"] for r in rows}
        assert real_user.email in emails
        assert dev_user.email not in emails
        assert local_user.email not in emails
    finally:
        db.delete(dev_user)
        db.delete(local_user)
        db.delete(real_user)
        db.commit()
        db.close()


def test_client_telemetry_rejects_poisoned_benchmark_version():
    fake_req = SimpleNamespace(
        headers={
            "x-client-platform": "ios_app",
            "x-client-app-version": "999.0.0",
        }
    )
    info = extract_client_info(fake_req)
    assert "app_version" not in info

    users = [
        SimpleNamespace(last_platform="ios_app", last_app_version="1.3.2 (6)", last_web_version=None),
        SimpleNamespace(last_platform="ios_app", last_app_version="1.3.2 (6)", last_web_version=None),
        SimpleNamespace(last_platform="ios_app", last_app_version="999.0.0", last_web_version=None),
        SimpleNamespace(last_platform="ios_app", last_app_version="4.0.0", last_web_version=None),
    ]
    benchmarks = resolve_latest_benchmarks(users)
    assert benchmarks["latest_ios"] == "1.3.2 (6)"


def test_free_user_cannot_overwrite_grandfathered_friend_birth_data(beta_off):
    with TestClient(app) as client:
        headers, user = _register(client, "p2.grandfathered")
        _set_tier(user["id"], pro=True)
        friend_resp = client.post(
            "/chart/calculate",
            json={**BIRTH_BOB, "save": True, "label": "Bob", "slot_kind": "friend", "role": "person"},
            headers=headers,
        )
        assert friend_resp.status_code == 200, friend_resp.text
        friend_id = int(friend_resp.json()["natal_chart_id"])

        _set_tier(user["id"], pro=False)
        overwrite = client.post(
            "/chart/calculate",
            json={
                **BIRTH_CAROL,
                "natal_chart_id": friend_id,
                "save": True,
                "label": "Carol",
                "slot_kind": "friend",
                "role": "person",
            },
            headers=headers,
        )
        assert overwrite.status_code == 403, overwrite.text
