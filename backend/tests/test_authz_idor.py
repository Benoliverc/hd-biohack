"""Authorization, IDOR, admin persistence, Pro gating, and atomic auth mutation tests."""
from __future__ import annotations

import os
import sys
from pathlib import Path
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("SEED_DEV_USERS", "false")
os.environ.setdefault("BETA_FULL_ACCESS", "false")

from fastapi.testclient import TestClient  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.database import SessionLocal, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402
from app.session_auth import create_password_reset_token  # noqa: E402

BIRTH = {
    "birth_date": "1990-05-15",
    "birth_time": "14:30",
    "birth_city": "Montreal, Canada",
    "lat": 45.5017,
    "lon": -73.5673,
}


def _register(client: TestClient, email: str, password: str = "secret-pass-1") -> tuple[dict, dict]:
    r = client.post(
        "/auth/register",
        json={"email": email, "password": password, "first_name": "Test"},
    )
    if r.status_code == 401:
        r = client.post("/auth/login", json={"username": email, "password": password})
    assert r.status_code == 200, r.text
    body = r.json()
    return {"Authorization": f"Bearer {body['access_token']}"}, body["user"]


def test_reserved_email_domains_rejected_and_signup_not_admin():
    init_db()
    with TestClient(app) as client:
        for bad in (
            "admin@test.hd-biohack.local",
            "spoof@example.invalid",
            "spoof@foo.example",
            "spoof@domain.test",
            "spoof@localhost",
        ):
            r = client.post(
                "/auth/register",
                json={"email": bad, "password": "password123", "first_name": "Spoof"},
            )
            assert r.status_code == 400, f"{bad} should be rejected, got {r.status_code}: {r.text}"

        # Even if an email appears in ADMIN_EMAILS later, register always sets is_admin=False.
        email = "future-allowlisted@example.com"
        prev = os.environ.get("ADMIN_EMAILS")
        os.environ["ADMIN_EMAILS"] = email
        get_settings.cache_clear()
        try:
            headers, user = _register(client, email)
            assert user["is_admin"] is False
            r = client.get("/users", headers=headers)
            assert r.status_code == 403, r.text
            r2 = client.get(f"/admin/usage/events?actor_user_id={user['id']}", headers=headers)
            assert r2.status_code == 403, r2.text
        finally:
            if prev is None:
                os.environ.pop("ADMIN_EMAILS", None)
            else:
                os.environ["ADMIN_EMAILS"] = prev
            get_settings.cache_clear()


def test_transits_and_soul_idor_protection():
    init_db()
    with TestClient(app) as client:
        headers_a, _user_a = _register(client, "idor-a@example.com")
        headers_b, _user_b = _register(client, "idor-b@example.com")

        c1 = client.post(
            "/chart/calculate",
            json={**BIRTH, "save": True, "label": "A Me", "slot_kind": "self"},
            headers=headers_a,
        )
        assert c1.status_code == 200, c1.text
        chart_a_id = c1.json()["natal_chart_id"]

        # Unauthenticated requests with natal_chart_id must return 401.
        assert client.get(f"/transits/today?natal_chart_id={chart_a_id}").status_code == 401
        assert client.get(f"/transits/upcoming?natal_chart_id={chart_a_id}").status_code == 401

        # Foreign user gets uniform 404 (matches nonexistent ID).
        assert client.get(f"/transits/today?natal_chart_id={chart_a_id}", headers=headers_b).status_code == 404
        assert client.get("/transits/today?natal_chart_id=99999999", headers=headers_b).status_code == 404
        assert client.get(f"/transits/upcoming?natal_chart_id={chart_a_id}", headers=headers_b).status_code == 404
        assert client.get("/transits/upcoming?natal_chart_id=99999999", headers=headers_b).status_code == 404

        c2 = client.post(
            "/chart/calculate",
            json={**BIRTH, "birth_date": "1992-07-07", "save": True, "label": "B Me", "slot_kind": "self"},
            headers=headers_b,
        )
        assert c2.status_code == 200, c2.text
        chart_b_id = c2.json()["natal_chart_id"]

        soul_foreign = client.post(
            "/soul/sync",
            json={
                "user_id": _user_b["id"],
                "self_chart_id": chart_b_id,
                "friend_chart_id": chart_a_id,
                "context": "life",
            },
            headers=headers_b,
        )
        assert soul_foreign.status_code == 404, soul_foreign.text


def test_pro_only_inventory_and_protocol_gate():
    prev_beta = os.environ.get("BETA_FULL_ACCESS")
    os.environ["BETA_FULL_ACCESS"] = "false"
    get_settings.cache_clear()
    init_db()
    try:
        with TestClient(app) as client:
            headers_free, free_user = _register(client, "free-gate@example.com")
            db = SessionLocal()
            try:
                row = db.get(User, free_user["id"])
                assert row is not None
                row.subscription_tier = "free"
                row.biohacking_enabled = False
                db.commit()
            finally:
                db.close()

            assert client.get(f"/inventory/{free_user['id']}", headers=headers_free).status_code == 403
            assert (
                client.post(
                    "/inventory",
                    json={"user_id": free_user["id"], "name": "Magnesium"},
                    headers=headers_free,
                ).status_code
                == 403
            )
            assert (
                client.patch("/inventory/1", json={"is_usual": True}, headers=headers_free).status_code
                == 403
            )
            assert (
                client.delete(
                    f"/inventory/1?user_id={free_user['id']}", headers=headers_free
                ).status_code
                == 403
            )
            assert (
                client.post(
                    "/biohack/protocol",
                    json={"user_id": free_user["id"]},
                    headers=headers_free,
                ).status_code
                == 403
            )
    finally:
        if prev_beta is None:
            os.environ.pop("BETA_FULL_ACCESS", None)
        else:
            os.environ["BETA_FULL_ACCESS"] = prev_beta
        get_settings.cache_clear()


def test_reset_password_atomic_rollback_preserves_token():
    init_db()
    with TestClient(app) as client:
        _headers, user = _register(client, "atomic-reset@example.com")
        db = SessionLocal()
        try:
            u = db.get(User, user["id"])
            assert u is not None
            raw_token = create_password_reset_token(db, u)
        finally:
            db.close()

        # Simulate failure inside create_session after token flush: token must stay unused.
        with patch("app.api.routes.create_session", side_effect=RuntimeError("boom")):
            try:
                client.post(
                    "/auth/reset-password",
                    json={"token": raw_token, "password": "new-password-123"},
                )
            except RuntimeError:
                pass

        # Retrying with the same token should still succeed because the failed call rolled back.
        ok = client.post(
            "/auth/reset-password",
            json={"token": raw_token, "password": "new-password-123"},
        )
        assert ok.status_code == 200, ok.text
        assert ok.json()["user"]["id"] == user["id"]
