"""Deterministic Your patterns: spells, quiet gates, notes, and read-only GET."""

from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.routes import _account_today
from app.auth import hash_password
from app.checkin.patterns import build_experiment_patterns
from app.checkin.recall import group_spells
from app.database import SessionLocal, init_db
from app.main import app
from app.models import NatalChart, ProtocolCompletion, User

client = TestClient(app)

PASSWORD = "test123"
EMAIL = "patterns-v1@test.hd-biohack.local"
USERNAME = "PatternsV1"
OTHER_EMAIL = "patterns-v1-other@test.hd-biohack.local"
OTHER_USERNAME = "PatternsV1Other"
TODAY = date(2026, 12, 20)


def _db() -> Session:
    return SessionLocal()


_AUTH_HEADERS: dict[str, str] | None = None
_OTHER_HEADERS: dict[str, str] | None = None


def _login(email: str, username: str) -> dict[str, str]:
    r = client.post("/auth/login", json={"username": email, "password": PASSWORD})
    if r.status_code != 200:
        r = client.post("/auth/login", json={"username": username, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def _headers_for() -> dict[str, str]:
    global _AUTH_HEADERS
    if _AUTH_HEADERS is None:
        _AUTH_HEADERS = _login(EMAIL, USERNAME)
    return _AUTH_HEADERS


def _other_headers() -> dict[str, str]:
    global _OTHER_HEADERS
    if _OTHER_HEADERS is None:
        _OTHER_HEADERS = _login(OTHER_EMAIL, OTHER_USERNAME)
    return _OTHER_HEADERS


def _ensure_user(email: str, username: str, display_name: str) -> User:
    init_db()
    db = _db()
    try:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(
                email=email,
                username=username,
                display_name=display_name,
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


def _add_row(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    day: date,
    item_id: str,
    kind: str = "move",
    done: bool = True,
    reflection: str | None = "aligned",
    note: str | None = None,
    moment: str | None = None,
    centers: list[str] | None = None,
    sun_gate: int | None = None,
    empty_context: bool = False,
) -> ProtocolCompletion:
    ctx = None
    if not empty_context:
        ctx = {}
        if moment:
            ctx["moment"] = moment
        if centers:
            ctx["newly_defined_centers"] = centers
        if sun_gate is not None:
            ctx["sun_gate"] = sun_gate
        if not ctx:
            ctx = None
    row = ProtocolCompletion(
        user_id=user_id,
        chart_id=chart_id,
        day=day,
        item_id=item_id,
        kind=kind,
        label="Move",
        done=done,
        reflection=reflection,
        note=note,
        context_json=ctx,
    )
    db.add(row)
    db.flush()
    return row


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
    item_id: str | None = None,
) -> ProtocolCompletion:
    return _add_row(
        db,
        user_id=user_id,
        chart_id=chart_id,
        day=day,
        item_id=item_id or f"today-move:{moment}",
        moment=None if empty_context else moment,
        reflection=reflection,
        note=note,
        centers=centers,
        sun_gate=sun_gate,
        empty_context=empty_context,
    )


def _patterns(db: Session, user_id: int, chart_id: int, today_day: date = TODAY):
    return build_experiment_patterns(
        db, user_id=user_id, chart_id=chart_id, today_day=today_day
    )


def _isolated_days(count: int, start: date = date(2026, 10, 22)) -> list[date]:
    return [start + timedelta(days=5 * i) for i in range(count)]


def test_spell_awareness_five_day_run_is_one_spell():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        start = date(2026, 12, 1)
        rows = []
        for offset in range(5):
            rows.append(
                _add_move(
                    db,
                    user_id=user.id,
                    chart_id=chart_id,
                    day=start + timedelta(days=offset),
                    moment="borrowed_fuel",
                    reflection="stretched",
                )
            )
        for day in (date(2026, 11, 10), date(2026, 11, 16), date(2026, 11, 22)):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="quiet_sky",
                reflection="aligned",
            )
        db.commit()
        assert len(group_spells(rows)) == 1
        payload = _patterns(db, user.id, chart_id)
        assert payload["patterns"] == []
    finally:
        db.close()


def test_gap_tolerance_reuses_group_spells():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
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
            reflection="stretched",
        )
        b = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=wednesday,
            moment="borrowed_fuel",
            reflection="stretched",
        )
        far = _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=monday - timedelta(days=7),
            moment="borrowed_fuel",
            reflection="stretched",
        )
        db.commit()
        assert len(group_spells([a, b])) == 1
        assert len(group_spells([far, a, b])) == 2
    finally:
        db.close()


def test_quiet_gate_rows_and_spells():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        days = _isolated_days(7)
        for i, day in enumerate(days):
            moment = "borrowed_fuel" if i < 3 else "quiet_sky"
            reflection = "stretched" if i < 3 else "aligned"
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment=moment,
                reflection=reflection,
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        assert payload["patterns"] == []

        _clear(user.id, chart_id)
        start = date(2026, 12, 1)
        for offset in range(8):
            moment = "borrowed_fuel" if offset < 3 else "quiet_sky"
            reflection = "stretched" if offset < 3 else "aligned"
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=start + timedelta(days=offset),
                moment=moment,
                reflection=reflection,
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        eligible = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user.id,
                ProtocolCompletion.chart_id == chart_id,
            )
            .all()
        )
        assert len(eligible) >= 8
        assert len(group_spells(eligible)) < 4
        assert payload["patterns"] == []
    finally:
        db.close()


def _seed_moment_contrast(
    db: Session,
    user_id: int,
    chart_id: int,
    *,
    moment: str,
    moment_reflection: str,
    other_moment: str,
    other_reflection: str,
) -> None:
    days = _isolated_days(8)
    for day in days[:4]:
        _add_move(
            db,
            user_id=user_id,
            chart_id=chart_id,
            day=day,
            moment=moment,
            reflection=moment_reflection,
        )
    for day in days[4:]:
        _add_move(
            db,
            user_id=user_id,
            chart_id=chart_id,
            day=day,
            moment=other_moment,
            reflection=other_reflection,
        )


def test_moment_stretched_and_aligned_when_thresholds_met():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        _seed_moment_contrast(
            db,
            user.id,
            chart_id,
            moment="borrowed_fuel",
            moment_reflection="stretched",
            other_moment="quiet_sky",
            other_reflection="aligned",
        )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        kinds = {(row["kind"], row["moment"], row["center"]) for row in payload["patterns"]}
        assert ("moment_stretched", "borrowed_fuel", None) in kinds
        assert ("moment_aligned", "quiet_sky", None) in kinds
        for row in payload["patterns"]:
            assert "count" not in row
            assert "rate" not in row
            assert "spells" not in row
    finally:
        db.close()


def test_center_stretched_and_aligned_when_thresholds_met():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        days = _isolated_days(8)
        for day in days[:4]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="emotional_wave",
                reflection="stretched",
                centers=["Solar_Plexus"],
            )
        for day in days[4:]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="quiet_sky",
                reflection="aligned",
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        kinds = {(row["kind"], row["center"]) for row in payload["patterns"]}
        assert ("center_stretched", "Solar_Plexus") in kinds

        _clear(user.id, chart_id)
        for day in days[:4]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="quiet_sky",
                reflection="aligned",
                centers=["Root"],
            )
        for day in days[4:]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="borrowed_fuel",
                reflection="stretched",
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        kinds = {(row["kind"], row["center"]) for row in payload["patterns"]}
        assert ("center_aligned", "Root") in kinds
    finally:
        db.close()


def test_contrast_and_share_floors_block_weak_patterns():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    db = _db()
    try:
        _clear(user.id, chart_id)
        days = _isolated_days(8)
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[0],
            moment="borrowed_fuel",
            reflection="aligned",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[1],
            moment="borrowed_fuel",
            reflection="aligned",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[2],
            moment="borrowed_fuel",
            reflection="stretched",
        )
        for i, day in enumerate(days[3:]):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="quiet_sky",
                reflection="aligned" if i < 3 else "stretched",
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        assert all(row["moment"] != "borrowed_fuel" for row in payload["patterns"])

        _clear(user.id, chart_id)
        share_days = _isolated_days(8)
        for i, day in enumerate(share_days[:4]):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="borrowed_fuel",
                reflection="aligned" if i < 2 else "stretched",
            )
        for day in share_days[4:]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="quiet_sky",
                reflection="stretched",
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        assert all(row.get("moment") != "borrowed_fuel" for row in payload["patterns"])
    finally:
        db.close()


def test_max_three_stable_order_no_duplicate_keys():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        days = _isolated_days(12)
        specs = [
            ("borrowed_fuel", "stretched", None),
            ("borrowed_fuel", "stretched", None),
            ("borrowed_fuel", "stretched", None),
            ("quiet_sky", "aligned", None),
            ("quiet_sky", "aligned", None),
            ("quiet_sky", "aligned", None),
            ("emotional_wave", "stretched", ["Solar_Plexus"]),
            ("emotional_wave", "stretched", ["Solar_Plexus"]),
            ("emotional_wave", "stretched", ["Solar_Plexus"]),
            ("mental_pressure", "aligned", ["Root"]),
            ("mental_pressure", "aligned", ["Root"]),
            ("mental_pressure", "aligned", ["Root"]),
        ]
        for day, (moment, reflection, centers) in zip(days, specs):
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment=moment,
                reflection=reflection,
                centers=centers,
            )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        assert len(payload["patterns"]) == 3
        keys = [
            row["moment"] or row["center"]
            for row in payload["patterns"]
        ]
        assert len(keys) == len(set(keys))
        again = _patterns(db, user.id, chart_id)
        assert again["patterns"] == payload["patterns"]
        assert all(
            row["kind"]
            in {
                "moment_stretched",
                "moment_aligned",
                "center_stretched",
                "center_aligned",
            }
            for row in payload["patterns"]
        )
    finally:
        db.close()


def test_ignored_recall_fact_undone_and_unreflected_rows():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        days = _isolated_days(8)
        _seed_moment_contrast(
            db,
            user.id,
            chart_id,
            moment="borrowed_fuel",
            moment_reflection="stretched",
            other_moment="quiet_sky",
            other_reflection="aligned",
        )
        _add_row(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[0],
            item_id="recall:spell_drift",
            kind="recall",
            done=True,
            reflection="aligned",
            note="should ignore",
            moment="borrowed_fuel",
        )
        _add_row(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[1],
            item_id="today-fact:today.fact.0",
            kind="fact",
            done=True,
            reflection="stretched",
            note="fact note",
            moment="quiet_sky",
        )
        _add_row(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[2],
            item_id="today-move:surplus",
            kind="move",
            done=False,
            reflection="stretched",
            moment="surplus",
        )
        _add_row(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[3],
            item_id="today-move:recover",
            kind="move",
            done=True,
            reflection=None,
            moment="recover",
        )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        moments = {row["moment"] for row in payload["patterns"]}
        assert "surplus" not in moments
        assert "recover" not in moments
        assert all(note["note"] != "should ignore" for note in payload["notes"])
        assert all(note["note"] != "fact note" for note in payload["notes"])
    finally:
        db.close()


def test_legacy_rows_and_today_included():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        days = _isolated_days(7)
        for day in days[:3]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="borrowed_fuel",
                reflection="stretched",
                empty_context=True,
            )
        for day in days[3:6]:
            _add_move(
                db,
                user_id=user.id,
                chart_id=chart_id,
                day=day,
                moment="quiet_sky",
                reflection="aligned",
                empty_context=True,
            )
        _add_row(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=days[6],
            item_id="today-move",
            kind="move",
            done=True,
            reflection="aligned",
            empty_context=True,
        )
        db.commit()
        before_today = _patterns(db, user.id, chart_id)
        assert before_today["patterns"] == []

        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=TODAY,
            moment="quiet_sky",
            reflection="aligned",
            empty_context=True,
        )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        kinds = {(row["kind"], row["moment"]) for row in payload["patterns"]}
        assert ("moment_stretched", "borrowed_fuel") in kinds
    finally:
        db.close()


def test_notes_skip_empty_require_sky_newest_first_max_three():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    chart_id = _ensure_chart(user.id)
    _clear(user.id, chart_id)
    db = _db()
    try:
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 12, 10),
            moment="emotional_wave",
            reflection="aligned",
            note="  Walk before replying helped.  ",
            centers=["Solar_Plexus"],
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 12, 12),
            moment="quiet_sky",
            reflection="aligned",
            note="Keep the morning slow.",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 12, 14),
            moment="borrowed_fuel",
            reflection="stretched",
            note="Stopped after one pass.",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 12, 16),
            moment="mental_pressure",
            reflection="stretched",
            note="Wrote it down first.",
        )
        _add_move(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 12, 18),
            moment="surplus",
            reflection="aligned",
            note="   ",
        )
        _add_row(
            db,
            user_id=user.id,
            chart_id=chart_id,
            day=date(2026, 12, 19),
            item_id="today-move",
            reflection="aligned",
            note="No sky on this one.",
            empty_context=True,
        )
        db.commit()
        payload = _patterns(db, user.id, chart_id)
        assert payload["patterns"] == []
        assert [note["note"] for note in payload["notes"]] == [
            "Wrote it down first.",
            "Stopped after one pass.",
            "Keep the morning slow.",
        ]
        assert payload["notes"][0]["day"] == "2026-12-16"
        assert payload["notes"][0]["moment"] == "mental_pressure"
        assert all(note["note"] != "No sky on this one." for note in payload["notes"])
    finally:
        db.close()


def test_endpoint_read_only_auth_and_transits_unchanged():
    user = _ensure_user(EMAIL, USERNAME, "Patterns V1")
    other = _ensure_user(OTHER_EMAIL, OTHER_USERNAME, "Patterns Other")
    chart_id = _ensure_chart(user.id)
    other_chart = _ensure_chart(other.id)
    _clear(user.id, chart_id)
    headers = _headers_for()
    live_today = _account_today(user)

    db = _db()
    try:
        _seed_moment_contrast(
            db,
            user.id,
            chart_id,
            moment="borrowed_fuel",
            moment_reflection="stretched",
            other_moment="quiet_sky",
            other_reflection="aligned",
        )
        db.commit()
        before = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user.id,
                ProtocolCompletion.chart_id == chart_id,
            )
            .count()
        )
    finally:
        db.close()

    first_today = client.get(
        "/transits/today",
        params={"natal_chart_id": chart_id, "user_id": user.id},
        headers=headers,
    )
    assert first_today.status_code == 200, first_today.text
    recall_before = first_today.json()["indication"]["reflection_recall"]

    db = _db()
    try:
        before_get = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user.id,
                ProtocolCompletion.chart_id == chart_id,
            )
            .count()
        )
    finally:
        db.close()

    res = client.get(
        f"/users/{user.id}/experiment-patterns",
        params={"chart_id": chart_id},
        headers=headers,
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["as_of"] == live_today.isoformat()
    assert "patterns" in body and "notes" in body
    dumped = str(body)
    assert "total" not in dumped
    for row in body["patterns"]:
        assert set(row.keys()) <= {"kind", "moment", "center"}

    db = _db()
    try:
        after_get = (
            db.query(ProtocolCompletion)
            .filter(
                ProtocolCompletion.user_id == user.id,
                ProtocolCompletion.chart_id == chart_id,
            )
            .count()
        )
    finally:
        db.close()
    assert after_get == before_get
    assert before_get >= before

    second_today = client.get(
        "/transits/today",
        params={"natal_chart_id": chart_id, "user_id": user.id},
        headers=headers,
    )
    assert second_today.status_code == 200, second_today.text
    recall_after = second_today.json()["indication"]["reflection_recall"]
    assert recall_after == recall_before

    unauth = client.get(
        f"/users/{user.id}/experiment-patterns",
        params={"chart_id": chart_id},
    )
    assert unauth.status_code == 401

    forbidden = client.get(
        f"/users/{user.id}/experiment-patterns",
        params={"chart_id": chart_id},
        headers=_other_headers(),
    )
    assert forbidden.status_code == 403

    missing_chart = client.get(
        f"/users/{user.id}/experiment-patterns",
        params={"chart_id": 999999},
        headers=headers,
    )
    assert missing_chart.status_code == 404

    foreign_chart = client.get(
        f"/users/{user.id}/experiment-patterns",
        params={"chart_id": other_chart},
        headers=headers,
    )
    assert foreign_chart.status_code == 404

    empty = client.get(
        f"/users/{other.id}/experiment-patterns",
        params={"chart_id": other_chart},
        headers=_other_headers(),
    )
    assert empty.status_code == 200, empty.text
    assert empty.json()["patterns"] == []
    assert empty.json()["notes"] == []
