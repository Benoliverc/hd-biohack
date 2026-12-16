"""Post-Move 1-tap reflection persistence, preservation, and Today recall."""

from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.routes import _build_reflection_recall, _sanitize_completion_context
from app.auth import hash_password
from app.database import SessionLocal, init_db
from app.main import app
from app.models import NatalChart, ProtocolCompletion, User

client = TestClient(app)


def _db() -> Session:
    return SessionLocal()


def _ensure_user() -> User:
    init_db()
    db = _db()
    try:
        user = (
            db.query(User)
            .filter(User.email == "move-reflection@test.hd-biohack.local")
            .first()
        )
        if not user:
            user = User(
                email="move-reflection@test.hd-biohack.local",
                username="MoveReflection",
                display_name="Move Reflection",
                password_hash=hash_password("test123"),
                auth_provider="password",
                subscription_tier="free",
                biohacking_enabled=False,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        uid = user.id
    finally:
        db.close()
    db2 = _db()
    try:
        u = db2.get(User, uid)
        db2.expunge(u)
        return u
    finally:
        db2.close()


def _ensure_chart(user_id: int) -> int:
    db = _db()
    try:
        row = (
            db.query(NatalChart)
            .filter(NatalChart.user_id == user_id, NatalChart.slot_kind == "self")
            .first()
        )
        if row:
            return row.id
        create = client.post(
            "/chart/calculate",
            json={
                "birth_date": "1991-08-22",
                "birth_time": "09:15:00",
                "birth_city": "Amsterdam",
                "lat": 52.3676,
                "lon": 4.9041,
                "user_id": user_id,
                "save": True,
                "label": "Me",
                "slot_kind": "self",
            },
        )
        assert create.status_code == 200, create.text
        return int(create.json()["natal_chart_id"])
    finally:
        db.close()


def _clear_completions(user_id: int, chart_id: int) -> None:
    db = _db()
    try:
        db.query(ProtocolCompletion).filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
        ).delete()
        db.commit()
    finally:
        db.close()


def test_reflection_and_context_persist_and_preserve():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    _clear_completions(user.id, chart_id)
    day = date(2026, 11, 10).isoformat()

    # 1. Tick + reflect + context snapshot
    res = client.put(
        f"/users/{user.id}/protocol-completions",
        json={
            "chart_id": chart_id,
            "day": day,
            "item_id": "today-move:emotional_wave",
            "kind": "move",
            "label": "Wait until you feel steadier.",
            "done": True,
            "reflection": "stretched",
            "context_json": {
                "moment": "emotional_wave",
                "energy_level": 4,
                "preferred_space": "alone",
                "newly_defined_centers": ["Solar Plexus"],
                "bridged_channels": ["39-55"],
                "sun_gate": 11,
                "moon_gate": 36,
            },
        },
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["reflection"] == "stretched"
    assert body["context_json"]["moment"] == "emotional_wave"
    assert body["context_json"]["newly_defined_centers"] == ["Solar Plexus"]

    # 2. Note-only update (reflection omitted) preserves existing reflection + context
    res2 = client.put(
        f"/users/{user.id}/protocol-completions",
        json={
            "chart_id": chart_id,
            "day": day,
            "item_id": "today-move:emotional_wave",
            "kind": "move",
            "label": "Wait until you feel steadier.",
            "done": True,
            "note": "heated morning call",
        },
    )
    assert res2.status_code == 200, res2.text
    body2 = res2.json()
    assert body2["note"] == "heated morning call"
    assert body2["reflection"] == "stretched"
    assert body2["context_json"]["sun_gate"] == 11

    # 3. Explicit reflection=None clears reflection while keeping note + context
    res3 = client.put(
        f"/users/{user.id}/protocol-completions",
        json={
            "chart_id": chart_id,
            "day": day,
            "item_id": "today-move:emotional_wave",
            "kind": "move",
            "label": "Wait until you feel steadier.",
            "done": True,
            "note": "heated morning call",
            "reflection": None,
        },
    )
    assert res3.status_code == 200, res3.text
    assert res3.json()["reflection"] is None
    assert res3.json()["note"] == "heated morning call"

    # 4. Unchecking clears note and reflection
    res4 = client.put(
        f"/users/{user.id}/protocol-completions",
        json={
            "chart_id": chart_id,
            "day": day,
            "item_id": "today-move:emotional_wave",
            "kind": "move",
            "label": "Wait until you feel steadier.",
            "done": True,
            "reflection": "aligned",
        },
    )
    assert res4.status_code == 200
    assert res4.json()["reflection"] == "aligned"

    res5 = client.put(
        f"/users/{user.id}/protocol-completions",
        json={
            "chart_id": chart_id,
            "day": day,
            "item_id": "today-move:emotional_wave",
            "kind": "move",
            "label": "Wait until you feel steadier.",
            "done": False,
        },
    )
    assert res5.status_code == 200
    assert res5.json()["reflection"] is None
    assert res5.json()["note"] is None


def test_reflection_recall_moment_and_center_fallback():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    _clear_completions(user.id, chart_id)
    today_day = date(2026, 11, 25)

    db = _db()
    try:
        # Three prior quiet_sky days + one borrowed_fuel day with open Root
        rows = [
            ProtocolCompletion(
                user_id=user.id,
                chart_id=chart_id,
                day=today_day - timedelta(days=10),
                item_id="today-move:quiet_sky",
                kind="move",
                label="Keep today simple.",
                done=True,
                reflection="aligned",
                context_json={"moment": "quiet_sky", "energy_level": 3},
            ),
            ProtocolCompletion(
                user_id=user.id,
                chart_id=chart_id,
                day=today_day - timedelta(days=6),
                item_id="today-move:quiet_sky",
                kind="move",
                label="Have a light day.",
                done=True,
                reflection="aligned",
                context_json={"moment": "quiet_sky", "energy_level": 3},
            ),
            ProtocolCompletion(
                user_id=user.id,
                chart_id=chart_id,
                day=today_day - timedelta(days=2),
                item_id="today-move:quiet_sky",
                kind="move",
                label="Do the one thing that matters.",
                done=True,
                reflection="stretched",
                note="packed afternoon",
                context_json={"moment": "quiet_sky", "energy_level": 3},
            ),
            ProtocolCompletion(
                user_id=user.id,
                chart_id=chart_id,
                day=today_day - timedelta(days=4),
                item_id="today-move:borrowed_fuel",
                kind="move",
                label="Use it once, then take a break.",
                done=True,
                reflection="stretched",
                note="rushed after lunch",
                context_json={
                    "moment": "borrowed_fuel",
                    "newly_defined_centers": ["Root"],
                },
            ),
            # Today's own reflection should count in total_reflections but not self-recall
            ProtocolCompletion(
                user_id=user.id,
                chart_id=chart_id,
                day=today_day,
                item_id="today-move:quiet_sky",
                kind="move",
                label="Today move.",
                done=True,
                reflection="aligned",
                context_json={"moment": "quiet_sky"},
            ),
        ]
        db.add_all(rows)
        db.commit()

        # Moment match: 3 prior quiet_sky rows (2 aligned, 1 stretched); latest is day-2
        recall_moment = _build_reflection_recall(
            db,
            user_id=user.id,
            chart_id=chart_id,
            today_day=today_day,
            moment="quiet_sky",
            newly_defined_centers=[],
        )
        assert recall_moment is not None
        assert recall_moment["total_reflections"] == 5
        assert recall_moment["match_kind"] == "moment"
        assert recall_moment["match_moment"] == "quiet_sky"
        assert recall_moment["last_day"] == (today_day - timedelta(days=2)).isoformat()
        assert recall_moment["last_reflection"] == "stretched"
        assert recall_moment["last_note"] == "packed afternoon"
        assert recall_moment["matched_total"] == 3
        assert recall_moment["matched_aligned"] == 2
        assert recall_moment["matched_stretched"] == 1

        # Open-center fallback when moment has no prior match
        recall_center = _build_reflection_recall(
            db,
            user_id=user.id,
            chart_id=chart_id,
            today_day=today_day,
            moment="surplus",
            newly_defined_centers=["Root"],
        )
        assert recall_center is not None
        assert recall_center["match_kind"] == "center"
        assert recall_center["match_center"] == "Root"
        assert recall_center["last_reflection"] == "stretched"
        assert recall_center["last_note"] == "rushed after lunch"
        assert recall_center["matched_total"] == 1
    finally:
        db.close()


def test_sanitize_completion_context_drops_invalid_values():
    sanitized = _sanitize_completion_context(
        {
            "moment": "emotional_wave",
            "energy_level": 99,  # out of range
            "preferred_space": "alone",
            "newly_defined_centers": ["Solar Plexus", "", 123],
            "sun_gate": 65,  # invalid gate
            "moon_gate": 36,
            "unexpected_key": "ignored",
        }
    )
    assert sanitized == {
        "moment": "emotional_wave",
        "preferred_space": "alone",
        "newly_defined_centers": ["Solar Plexus"],
        "moon_gate": 36,
    }
