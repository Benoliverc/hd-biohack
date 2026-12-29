"""Deterministic experiment recall: spells, states, cooldowns, and exclusions."""

from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.routes import _account_today
from app.auth import hash_password
from app.checkin.novelty import novelty_today
from app.checkin.recall import (
    build_reflection_recall,
    group_spells,
    log_in_active_spell,
)
from app.database import SessionLocal, init_db
from app.main import app
from app.models import NatalChart, ProtocolCompletion, User

client = TestClient(app)

PASSWORD = "test123"
EMAIL = "recall-v1@test.hd-biohack.local"
USERNAME = "RecallV1"
TODAY = date(2026, 11, 27)


def _db() -> Session:
    return SessionLocal()


_AUTH_HEADERS: dict[str, str] | None = None


def _headers_for() -> dict[str, str]:
    global _AUTH_HEADERS
    if _AUTH_HEADERS is not None:
        return _AUTH_HEADERS
    r = client.post("/auth/login", json={"username": EMAIL, "password": PASSWORD})
    if r.status_code != 200:
        r = client.post("/auth/login", json={"username": USERNAME, "password": PASSWORD})
    assert r.status_code == 200, r.text
    _AUTH_HEADERS = {"Authorization": f"Bearer {r.json()['access_token']}"}
    return _AUTH_HEADERS


def _ensure_user() -> User:
    init_db()
    db = _db()
    try:
        user = db.query(User).filter(User.email == EMAIL).first()
        if not user:
            user = User(
                email=EMAIL,
                username=USERNAME,
                display_name="Recall V1",
                password_hash=hash_password(PASSWORD),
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
                "save": False,
            },
        )
        assert create.status_code == 200, create.text
        chart_json = create.json()["chart"]
        row = NatalChart(
            user_id=user_id,
            label="Me",
            slot_kind="self",
            role="self",
            birth_date="1991-08-22",
            birth_time="09:15:00",
            birth_city="Amsterdam",
            lat=52.3676,
            lon=4.9041,
            timezone="Europe/Amsterdam",
            chart_json=chart_json,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return int(row.id)
    finally:
        db.close()


def _clear(user_id: int, chart_id: int) -> None:
    db = _db()
    try:
        db.query(ProtocolCompletion).filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
        ).delete()
        db.commit()
    finally:
        db.close()


def _add_move(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    day: date,
    moment: str,
    reflection: str,
    note: str | None = None,
    centers: list[str] | None = None,
    sun_gate: int | None = None,
    empty_context: bool = False,
) -> ProtocolCompletion:
    ctx = None
    if not empty_context:
        ctx = {"moment": moment}
        if centers:
            ctx["newly_defined_centers"] = centers
        if sun_gate is not None:
            ctx["sun_gate"] = sun_gate
    row = ProtocolCompletion(
        user_id=user_id,
        chart_id=chart_id,
        day=day,
        item_id=f"today-move:{moment}",
        kind="move",
        label="Move",
        done=True,
        reflection=reflection,
        note=note,
        context_json=ctx,
    )
    db.add(row)
    db.flush()
    return row


def _recall(db: Session, user_id: int, chart_id: int, **kwargs):
    defaults = dict(
        today_day=TODAY,
        today_moment="borrowed_fuel",
        yesterday_moment="quiet_sky",
        today_centers=[],
        yesterday_centers=[],
        today_sun_gate=11,
        yesterday_sun_gate=10,
    )
    defaults.update(kwargs)
    return build_reflection_recall(
        db, user_id=user_id, chart_id=chart_id, **defaults
    )


def test_gap_tolerant_spell_grouping():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        monday = date(2026, 11, 23)
        wednesday = date(2026, 11, 25)
        a = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=monday,
            moment="borrowed_fuel",
            reflection="aligned",
        )
        b = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=wednesday,
            moment="borrowed_fuel",
            reflection="stretched",
        )
        db.commit()
        spells = group_spells([a, b])
        assert len(spells) == 1

        far = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=monday - timedelta(days=7),
            moment="borrowed_fuel",
            reflection="aligned",
        )
        db.commit()
        spells_far = group_spells([far, a, b])
        assert len(spells_far) == 2

        sun_a = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 11, 10),
            moment="quiet_sky",
            reflection="aligned",
            sun_gate=22,
        )
        sun_b = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 11, 15),
            moment="quiet_sky",
            reflection="aligned",
            sun_gate=22,
        )
        db.commit()
        assert len(group_spells([sun_a, sun_b])) == 1
    finally:
        db.close()


def test_plateau_silence_and_spell_drift():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=8),
            moment="quiet_sky",
            reflection="aligned",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=5),
            moment="borrowed_fuel",
            reflection="aligned",
        )
        db.commit()
        silent = _recall(
            db,
            user.id,
            chart_id,
            today_moment="borrowed_fuel",
            yesterday_moment="borrowed_fuel",
        )
        assert silent["state"] is None

        _clear(user.id, chart_id)
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=2),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=1),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        db.commit()
        drift = _recall(
            db,
            user.id,
            chart_id,
            today_moment="borrowed_fuel",
            yesterday_moment="borrowed_fuel",
        )
        assert drift["state"] == "spell_drift"
        assert drift["direction"] == "stretched"
    finally:
        db.close()


def test_all_pre_move_states_and_silent_defaults():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)

    # Silent: fewer than 2 prior reflections
    _clear(user.id, chart_id)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=5),
            moment="borrowed_fuel",
            reflection="aligned",
        )
        db.commit()
        silent = _recall(db, user.id, chart_id)
        assert silent["state"] is None
        assert silent["total_reflections"] == 1
    finally:
        db.close()

    # note_recall prefers stretched notes, including older empty context via item_id
    _clear(user.id, chart_id)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=12),
            moment="borrowed_fuel",
            reflection="aligned",
            note="felt easy",
        )
        stretched = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=9),
            moment="borrowed_fuel",
            reflection="stretched",
            note="paced too late",
            empty_context=True,
        )
        db.commit()
        note_state = _recall(db, user.id, chart_id)
        assert note_state["state"] == "note_recall"
        assert note_state["last_note"] == "paced too late"
        assert note_state["last_day"] == stretched.day.isoformat()
    finally:
        db.close()

    # contrast_friction
    _clear(user.id, chart_id)
    db = _db()
    try:
        for offset, moment, reflection in (
            (20, "borrowed_fuel", "stretched"),
            (18, "borrowed_fuel", "stretched"),
            (10, "borrowed_fuel", "stretched"),
            (21, "quiet_sky", "aligned"),
            (19, "quiet_sky", "aligned"),
            (16, "quiet_sky", "aligned"),
            (14, "quiet_sky", "aligned"),
            (12, "quiet_sky", "aligned"),
            (8, "quiet_sky", "aligned"),
        ):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=TODAY - timedelta(days=offset),
                moment=moment,
                reflection=reflection,
            )
        db.commit()
        friction = _recall(db, user.id, chart_id)
        assert friction["state"] == "contrast_friction"
        assert friction["match_moment"] == "borrowed_fuel"
    finally:
        db.close()

    # center_pattern stretched
    _clear(user.id, chart_id)
    db = _db()
    try:
        for offset, reflection, centers in (
            (20, "stretched", ["Root"]),
            (18, "stretched", ["Root"]),
            (10, "stretched", ["Root"]),
            (21, "aligned", []),
            (19, "aligned", []),
            (16, "aligned", []),
            (14, "aligned", []),
            (12, "aligned", []),
            (8, "aligned", []),
        ):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=TODAY - timedelta(days=offset),
                moment="quiet_sky",
                reflection=reflection,
                centers=centers,
            )
        db.commit()
        center = _recall(
            db,
            user.id,
            chart_id,
            today_moment="quiet_sky",
            yesterday_moment="quiet_sky",
            today_centers=["Root"],
            yesterday_centers=[],
        )
        assert center["state"] == "center_pattern"
        assert center["direction"] == "stretched"
        assert center["match_center"] == "Root"
    finally:
        db.close()

    # contrast_sweet_spot
    _clear(user.id, chart_id)
    db = _db()
    try:
        for offset, moment, reflection in (
            (20, "borrowed_fuel", "aligned"),
            (18, "borrowed_fuel", "aligned"),
            (10, "borrowed_fuel", "aligned"),
            (21, "quiet_sky", "stretched"),
            (19, "quiet_sky", "stretched"),
            (16, "quiet_sky", "aligned"),
            (14, "quiet_sky", "stretched"),
            (12, "quiet_sky", "aligned"),
            (8, "quiet_sky", "stretched"),
        ):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=TODAY - timedelta(days=offset),
                moment=moment,
                reflection=reflection,
            )
        db.commit()
        sweet = _recall(db, user.id, chart_id)
        assert sweet["state"] == "contrast_sweet_spot"
        assert sweet["direction"] == "aligned"
    finally:
        db.close()

    # early_echo retires at 20+ and otherwise returns the latest aged match
    _clear(user.id, chart_id)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=11),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=7),
            moment="quiet_sky",
            reflection="aligned",
        )
        latest = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=5),
            moment="borrowed_fuel",
            reflection="aligned",
        )
        db.commit()
        echo = _recall(db, user.id, chart_id)
        assert echo["state"] == "early_echo"
        assert echo["direction"] == "aligned"
        assert echo["last_day"] == latest.day.isoformat()
    finally:
        db.close()

    _clear(user.id, chart_id)
    db = _db()
    try:
        for i in range(20):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=TODAY - timedelta(days=5 + i),
                moment="quiet_sky" if i else "borrowed_fuel",
                reflection="aligned",
            )
        db.commit()
        retired = _recall(db, user.id, chart_id)
        assert retired["state"] is None
    finally:
        db.close()


def test_post_tap_flags_and_active_spell_exclusion():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        older = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=12),
            moment="borrowed_fuel",
            reflection="stretched",
            centers=["Root"],
        )
        recent = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=1),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        db.commit()
        flags = _recall(
            db,
            user.id,
            chart_id,
            today_centers=["Root"],
            yesterday_centers=[],
        )
        assert flags["flip_if_aligned"] is True
        assert flags["nudge_note_if_stretched"] is True
        assert log_in_active_spell(
            recent,
            today_day=TODAY,
            today_moment="borrowed_fuel",
            today_sun_gate=11,
        )
        assert not log_in_active_spell(
            older,
            today_day=TODAY,
            today_moment="borrowed_fuel",
            today_sun_gate=11,
        )
    finally:
        db.close()


def test_cooldown_stickiness_and_next_day():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=11),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=7),
            moment="quiet_sky",
            reflection="aligned",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY - timedelta(days=5),
            moment="borrowed_fuel",
            reflection="aligned",
        )
        db.commit()
        first = _recall(db, user.id, chart_id)
        second = _recall(db, user.id, chart_id)
        assert first["state"] == "early_echo"
        assert second["state"] == first["state"]
        assert second["last_day"] == first["last_day"]
        seeded = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user.id,
                ProtocolCompletion.chart_id == chart_id,
                ProtocolCompletion.kind == "recall",
                ProtocolCompletion.day == TODAY,
            )
            .all()
        )
        assert len(seeded) == 1
        assert seeded[0].item_id == "recall:moment:borrowed_fuel"
        assert seeded[0].done is False

        nxt = _recall(db, user.id, chart_id, today_day=TODAY + timedelta(days=1))
        assert nxt["state"] is None
    finally:
        db.close()


def test_recall_rows_excluded_from_counts_history_and_list():
    user = _ensure_user()
    chart_id = _ensure_chart(user.id)
    headers = _headers_for()
    _clear(user.id, chart_id)
    live_today = _account_today(user)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=live_today - timedelta(days=6),
            moment="quiet_sky",
            reflection="aligned",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=live_today - timedelta(days=4),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        db.add(
            ProtocolCompletion(
                user_id=user.id,
                chart_id=chart_id,
                day=live_today,
                item_id="recall:spell_drift",
                kind="recall",
                label="recall:spell_drift",
                done=False,
            )
        )
        db.commit()
        recall = build_reflection_recall(
            db,
            user_id=user.id,
            chart_id=chart_id,
            today_day=live_today,
            today_moment="quiet_sky",
            yesterday_moment="borrowed_fuel",
            today_centers=[],
            yesterday_centers=[],
            today_sun_gate=11,
            yesterday_sun_gate=10,
        )
        assert recall["total_reflections"] == 2
    finally:
        db.close()

    listed = client.get(
        f"/users/{user.id}/protocol-completions",
        params={"chart_id": chart_id},
        headers=headers,
    )
    assert listed.status_code == 200, listed.text
    items = listed.json()["items"]
    assert items
    assert all(row["kind"] != "recall" for row in items)
    assert all(not str(row["item_id"]).startswith("recall:") for row in items)
    assert any(row["item_id"].startswith("today-move:") for row in items)


def test_transits_today_refresh_is_sticky():
    user = _ensure_user()
    headers = _headers_for()
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    live_today = novelty_today(user.preferred_timezone)

    probe = client.get(
        "/transits/today",
        params={"natal_chart_id": chart_id, "user_id": user.id},
        headers=headers,
    )
    assert probe.status_code == 200, probe.text
    indication = probe.json()["indication"]
    today_moment = indication.get("moment") or "quiet_sky"
    recall = indication.get("reflection_recall") or {}
    assert recall.get("state") is None
    other_moment = "quiet_sky" if today_moment != "quiet_sky" else "surplus"

    db = _db()
    try:
        # Plateau can surface spell_drift; a transition can surface early_echo.
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=live_today - timedelta(days=2),
            moment=today_moment,
            reflection="stretched",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=live_today - timedelta(days=1),
            moment=today_moment,
            reflection="stretched",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=live_today - timedelta(days=5),
            moment=today_moment,
            reflection="aligned",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=live_today - timedelta(days=8),
            moment=other_moment,
            reflection="aligned",
        )
        db.commit()
    finally:
        db.close()

    first = client.get(
        "/transits/today",
        params={"natal_chart_id": chart_id, "user_id": user.id},
        headers=headers,
    )
    second = client.get(
        "/transits/today",
        params={"natal_chart_id": chart_id, "user_id": user.id},
        headers=headers,
    )
    assert first.status_code == 200, first.text
    assert second.status_code == 200, second.text
    a = first.json()["indication"]["reflection_recall"]
    b = second.json()["indication"]["reflection_recall"]
    assert a["state"] == b["state"]
    assert a["direction"] == b["direction"]
    assert a["last_day"] == b["last_day"]
    assert a["last_note"] == b["last_note"]
    assert a["state"] in {"spell_drift", "early_echo", "note_recall", None}
