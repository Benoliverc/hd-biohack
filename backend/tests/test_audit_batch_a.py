"""Batch A backend & security regression tests."""

from __future__ import annotations

import copy
import os
import sys
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("ENV", "test")
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

from app.auth import hash_password, verify_password_constant_time
from app.biohack import llm as llm_mod
from app.checkin import hd_fact, prescription
from app.database import SessionLocal
from app.hd import partner_insights, partner_love_dynamics, partner_names
from app.main import app
from app.models import NatalChart, PasswordResetToken, User
from app.session_auth import _rate, _rate_lock, _single_ip, create_password_reset_token
from app.time_utils import utcnow_naive


def _clear_rate_limits() -> None:
    with _rate_lock:
        _rate.clear()


def _register_user(client: TestClient, email: str, password: str = "SafePass-123!") -> tuple[int, dict[str, str]]:
    res = client.post(
        "/auth/register",
        json={"email": email, "password": password, "first_name": "Test"},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    return int(body["user"]["id"]), {"Authorization": f"Bearer {body['access_token']}"}


def test_p0_1_shared_harmony_and_stamp_params_are_immutable():
    before = copy.deepcopy(partner_love_dynamics.SHARED_AUTHORITY_HARMONY)
    out_a = partner_love_dynamics._select_harmonies(
        defined_a=set(),
        defined_b=set(),
        auth_a="Emotional",
        auth_b="Emotional",
        channel_roles={},
    )
    assert out_a, "expected shared authority harmony"
    sanitized_a = partner_names.personalize_structure(
        out_a, type_a="Generator", type_b="Projector", name_b="Alice"
    )
    partner_insights._stamp_name_params(sanitized_a, "Alice", "Generator", "Projector")

    out_b = partner_love_dynamics._select_harmonies(
        defined_a=set(),
        defined_b=set(),
        auth_a="Emotional",
        auth_b="Emotional",
        channel_roles={},
    )
    sanitized_b = partner_names.personalize_structure(
        out_b, type_a="Generator", type_b="Manifestor", name_b="Bob"
    )
    partner_insights._stamp_name_params(sanitized_b, "Bob", "Generator", "Manifestor")

    assert partner_love_dynamics.SHARED_AUTHORITY_HARMONY == before
    assert "Alice" not in str(sanitized_b)
    assert "Bob" not in str(sanitized_a)


def test_p1_1_prescription_dose_matching_no_short_key_or_substring_leak():
    hit_mag = {
        "matched_as": "Magnesium Glycinate",
        "item": "Magnesium Glycinate",
        "when": "evening",
        "kit_supplement_id": "mag",
        "kit_action_id": "mag-evening",
        "moment_score": 5,
        "why": "rest",
    }
    with patch("app.biohack.kit_variety.pick_kit_lead", return_value=hit_mag):
        picked_short = prescription.pick_kit_for_moment(
            moment="recover",
            when="evening",
            owned_names=["Magnesium Glycinate"],
            inventory_notes={"C": "500mg", "D": "2000 IU"},
            energy_label="Low",
            preferred_space="rest",
            focus_centers=[],
            day_key="2026-12-31",
        )
        assert picked_short is not None
        assert picked_short["dose"] == ""

        picked_longest = prescription.pick_kit_for_moment(
            moment="recover",
            when="evening",
            owned_names=["Magnesium Glycinate"],
            inventory_notes={"Magnesium": "200mg", "Magnesium Glycinate": "400mg"},
            energy_label="Low",
            preferred_space="rest",
            focus_centers=[],
            day_key="2026-12-31",
        )
        assert picked_longest is not None
        assert picked_longest["dose"] == "400mg"


def test_p1_6_patch_inventory_clears_usual_when_on_bank_supplement():
    _clear_rate_limits()
    with TestClient(app) as client:
        user_id, headers = _register_user(client, "batcha-usual@example.org")
        db = SessionLocal()
        try:
            u = db.get(User, user_id)
            assert u is not None
            u.subscription_tier = "pro"
            u.biohacking_enabled = True
            db.commit()
        finally:
            db.close()

        created = client.post(
            "/inventory",
            json={"user_id": user_id, "name": "Magnesium"},
            headers=headers,
        )
        assert created.status_code == 200, created.text
        item_id = created.json()["id"]

        marked = client.patch(
            f"/inventory/{item_id}",
            json={"is_usual": True},
            headers=headers,
        )
        assert marked.status_code == 200, marked.text
        assert marked.json()["is_usual"] is True

        cleared_empty = client.patch(
            f"/inventory/{item_id}",
            json={"usual_when": ""},
            headers=headers,
        )
        assert cleared_empty.status_code == 200, cleared_empty.text
        assert cleared_empty.json()["is_usual"] is True
        assert cleared_empty.json()["usual_when"] is None

        re_set = client.patch(
            f"/inventory/{item_id}",
            json={"usual_when": "evening"},
            headers=headers,
        )
        assert re_set.status_code == 200, re_set.text
        assert re_set.json()["usual_when"] == "evening"

        cleared_null = client.patch(
            f"/inventory/{item_id}",
            json={"usual_when": None},
            headers=headers,
        )
        assert cleared_null.status_code == 200, cleared_null.text
        assert cleared_null.json()["usual_when"] is None


def test_p2_verify_password_constant_time_oversized():
    pw_hash = hash_password("valid-password-123")
    oversized = "x" * 100
    assert verify_password_constant_time(oversized, None) is False
    assert verify_password_constant_time(oversized, pw_hash) is False
    assert verify_password_constant_time("wrong-password", pw_hash) is False
    assert verify_password_constant_time("valid-password-123", pw_hash) is True


def test_p2_register_validates_locale_before_existing_check():
    _clear_rate_limits()
    with TestClient(app) as client:
        _register_user(client, "batcha-enum@example.org")
        res = client.post(
            "/auth/register",
            json={
                "email": "batcha-enum@example.org",
                "password": "AnotherSafePassword-123!",
                "preferred_locale": "zz-invalid",
            },
        )
        assert res.status_code == 400, res.text


def test_p2_change_password_invalidates_pending_reset_tokens():
    _clear_rate_limits()
    with TestClient(app) as client:
        user_id, headers = _register_user(client, "batcha-reset@example.org", "OldPass-12345!")
        db = SessionLocal()
        try:
            u = db.get(User, user_id)
            assert u is not None
            raw_token = create_password_reset_token(db, u)
            assert raw_token
        finally:
            db.close()

        changed = client.post(
            "/auth/change-password",
            json={"current_password": "OldPass-12345!", "new_password": "NewPass-54321!"},
            headers=headers,
        )
        assert changed.status_code == 200, changed.text

        db = SessionLocal()
        try:
            rows = (
                db.query(PasswordResetToken)
                .filter(PasswordResetToken.user_id == user_id)
                .all()
            )
            assert rows and all(r.used_at is not None for r in rows)
        finally:
            db.close()

        used = client.post(
            "/auth/reset-password",
            json={"token": raw_token, "password": "ThirdPass-99999!"},
        )
        assert used.status_code == 400


def test_p2_partner_names_handles_backslashes():
    text = "In a Generator with a Projector, the other Generator listens."
    out_diff = partner_names.personalize_type_prose(
        text, type_a="Generator", type_b="Projector", name_b=r"Alice\1"
    )
    assert r"Alice\1" in out_diff

    out_same = partner_names.personalize_type_prose(
        "The other Generator waits.",
        type_a="Generator",
        type_b="Generator",
        name_b=r"Bob\g<0>",
    )
    assert r"Bob\g<0>" in out_same


def test_p2_protocol_completion_partial_update_preserves_note():
    _clear_rate_limits()
    with TestClient(app) as client:
        user_id, headers = _register_user(client, "batcha-note@example.org")
        db = SessionLocal()
        try:
            chart = NatalChart(
                user_id=user_id,
                label="Me",
                slot_kind="self",
                role="self",
                birth_date="1990-01-01",
                birth_time="12:00",
                birth_city="Amsterdam",
                lat=52.3676,
                lon=4.9041,
                timezone="Europe/Amsterdam",
                chart_json={"type": "Generator"},
            )
            db.add(chart)
            db.commit()
            db.refresh(chart)
            chart_id = chart.id
        finally:
            db.close()

        day = date.today().isoformat()
        first = client.put(
            f"/users/{user_id}/protocol-completions",
            json={
                "chart_id": chart_id,
                "day": day,
                "item_id": "today-move:1",
                "kind": "move",
                "label": "Pause",
                "done": True,
                "note": "Felt clear",
            },
            headers=headers,
        )
        assert first.status_code == 200, first.text
        assert first.json()["note"] == "Felt clear"

        partial = client.put(
            f"/users/{user_id}/protocol-completions",
            json={
                "chart_id": chart_id,
                "day": day,
                "item_id": "today-move:1",
                "kind": "move",
                "label": "Pause",
                "done": True,
                "reflection": "aligned",
            },
            headers=headers,
        )
        assert partial.status_code == 200, partial.text
        assert partial.json()["note"] == "Felt clear"
        assert partial.json()["reflection"] == "aligned"

        undone = client.put(
            f"/users/{user_id}/protocol-completions",
            json={
                "chart_id": chart_id,
                "day": day,
                "item_id": "today-move:1",
                "kind": "move",
                "label": "Pause",
                "done": False,
            },
            headers=headers,
        )
        assert undone.status_code == 200, undone.text
        assert undone.json()["note"] is None
        assert undone.json()["reflection"] is None


def test_p2_admin_daily_stats_rejects_open_ended_and_reversed_ranges():
    _clear_rate_limits()
    with TestClient(app) as client:
        admin_id, headers = _register_user(client, "batcha-admin@example.org")
        db = SessionLocal()
        try:
            u = db.get(User, admin_id)
            assert u is not None
            u.is_admin = True
            u.last_login_at = utcnow_naive()
            db.commit()
        finally:
            db.close()

        open_ended = client.get(
            f"/admin/usage/stats/daily?actor_user_id={admin_id}&from_day=2020-01-01",
            headers=headers,
        )
        assert open_ended.status_code == 400, open_ended.text

        today = date.today()
        reversed_res = client.get(
            f"/admin/usage/stats/daily?actor_user_id={admin_id}&from_day={today.isoformat()}&to_day={(today - timedelta(days=5)).isoformat()}",
            headers=headers,
        )
        assert reversed_res.status_code == 400, reversed_res.text


def test_p2_hd_fact_excludes_ego_and_heart_from_non_motor():
    assert hd_fact._chart_relevance_score("today.fact.19", {"authority": "Ego Manifested"}) == 0
    assert hd_fact._chart_relevance_score("today.fact.19", {"authority": "Ego Projected"}) == 0
    assert hd_fact._chart_relevance_score("today.fact.19", {"authority": "Heart"}) == 0
    assert hd_fact._chart_relevance_score("today.fact.19", {"authority": "Self-Projected"}) == 3
    assert hd_fact._chart_relevance_score("today.fact.19", {"authority": "Lunar"}) == 3


def test_session_single_ip_validation():
    assert _single_ip("not-an-ip") == ""
    assert _single_ip("1.2.3.4, 5.6.7.8") == ""
    assert _single_ip("") == ""
    assert _single_ip("203.0.113.10") == "203.0.113.10"
    assert _single_ip("2001:db8::1") == "2001:db8::1"


def test_llm_strips_free_text_and_enforces_daily_quota():
    _clear_rate_limits()
    captured: list[dict] = []
    fake_settings = type(
        "FakeSettings",
        (),
        {"llm_api_key": "test-key", "llm_provider": "openai"},
    )()

    def _fake_call(_provider: str, _api_key: str, proto: dict) -> str:
        captured.append(proto)
        return "Short coaching copy."

    sample = {
        "title": "Plan",
        "notes": "private user note",
        "items": [{"name": "Magnesium", "dose": "400mg", "note": "before bed"}],
    }
    with (
        patch.object(llm_mod, "get_settings", return_value=fake_settings),
        patch.object(llm_mod, "_call_llm", side_effect=_fake_call),
    ):
        for _ in range(10):
            res = llm_mod.maybe_synthesize(sample, user_id=999001)
            assert res.get("coaching_copy") == "Short coaching copy."
        blocked = llm_mod.maybe_synthesize(sample, user_id=999001)
        assert blocked.get("coaching_copy_error") == "daily_quota_exceeded"

    assert len(captured) == 10
    assert "notes" not in captured[0]
    assert "dose" not in captured[0]["items"][0]
    assert "note" not in captured[0]["items"][0]
