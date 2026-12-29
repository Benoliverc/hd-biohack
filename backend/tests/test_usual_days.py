"""Weekday usual_days: migration, PATCH, every-day default, Today kit filter.

Run: python tests/test_usual_days.py
"""

from __future__ import annotations

import sqlite3
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker

from app.database import init_db
from app.main import app
from app.models import SupplementInventory


def test_migration_adds_usual_days_and_keeps_existing_columns():
    """Upgrade a pre-usual_days cupboard on a private SQLite file.

    Do not change process-wide SQLITE_PATH or ADMIN_EMAILS. Those leaks made
    later admin checks fail and hid the kept row on the suite database.
    """
    import app.database as database

    db_path = Path("/tmp/hd-biohack-test-usual-days-migration.db")
    db_path.unlink(missing_ok=True)
    conn = sqlite3.connect(db_path)
    conn.execute(
        """
        CREATE TABLE user_supplement_inventory (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name VARCHAR(255) NOT NULL,
            notes TEXT DEFAULT '',
            active BOOLEAN DEFAULT 1,
            is_usual BOOLEAN DEFAULT 0,
            usual_when VARCHAR(16)
        )
        """
    )
    conn.execute(
        "INSERT INTO user_supplement_inventory "
        "(user_id, name, notes, active, is_usual, usual_when) "
        "VALUES (1, 'Kept row', '', 1, 1, 'evening')"
    )
    conn.commit()
    conn.close()

    temp_engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TempSession = sessionmaker(
        bind=temp_engine, autoflush=False, autocommit=False, future=True
    )
    old_engine = database.engine
    try:
        database.engine = temp_engine
        database._ensure_inventory_usual_columns()
        cols = {
            c["name"] for c in inspect(temp_engine).get_columns("user_supplement_inventory")
        }
        assert "usual_days" in cols
        assert "is_usual" in cols
        assert "usual_when" in cols
        assert "name" in cols
        assert "notes" in cols
        assert "active" in cols
        db = TempSession()
        try:
            row = (
                db.query(SupplementInventory)
                .filter(SupplementInventory.name == "Kept row")
                .one()
            )
            assert row.is_usual is True
            assert row.usual_when == "evening"
            assert row.usual_days is None
        finally:
            db.close()
    finally:
        database.engine = old_engine
        temp_engine.dispose()
        db_path.unlink(missing_ok=True)
    print("PASS: migration adds usual_days and keeps the existing row")


def _register(c: TestClient) -> dict:
    res = c.post(
        "/auth/register",
        json={
            "email": "weekday-shelf@test.hd-biohack.local",
            "password": "password1",
            "first_name": "Weekday",
        },
    )
    assert res.status_code == 200, res.text
    body = res.json()
    return {"headers": {"Authorization": f"Bearer {body['access_token']}"}, "user": body["user"]}


def test_patch_usual_days_and_every_day_default():
    init_db()
    with TestClient(app) as c:
        session = _register(c)
        headers = session["headers"]
        user_id = session["user"]["id"]

        created = c.post(
            "/inventory",
            json={"user_id": user_id, "name": "Lumen braid"},
            headers=headers,
        )
        assert created.status_code == 200, created.text
        item = created.json()
        assert item["is_usual"] is False
        assert item["usual_days"] is None
        item_id = item["id"]

        rejected = c.post(
            "/inventory",
            json={"user_id": user_id, "name": "Paper mint", "usual_days": ["mon"]},
            headers=headers,
        )
        assert rejected.status_code == 400, rejected.text

        not_usual = c.patch(
            f"/inventory/{item_id}",
            json={"usual_days": ["tue", "thu"]},
            headers=headers,
        )
        assert not_usual.status_code == 400, not_usual.text
        listed = c.get(f"/inventory/{user_id}", headers=headers).json()
        row = next(r for r in listed if r["id"] == item_id)
        assert row["is_usual"] is False
        assert row["usual_days"] is None

        marked = c.patch(
            f"/inventory/{item_id}",
            json={
                "is_usual": True,
                "usual_when": "morning",
                "usual_days": ["Thu", "tue", "tue"],
            },
            headers=headers,
        )
        assert marked.status_code == 200, marked.text
        assert marked.json()["is_usual"] is True
        assert marked.json()["usual_when"] == "morning"
        assert marked.json()["usual_days"] == ["tue", "thu"]

        unknown = c.patch(
            f"/inventory/{item_id}",
            json={"usual_days": ["tue", "funday"]},
            headers=headers,
        )
        assert unknown.status_code == 400, unknown.text
        listed = c.get(f"/inventory/{user_id}", headers=headers).json()
        row = next(r for r in listed if r["id"] == item_id)
        assert row["usual_days"] == ["tue", "thu"]

        every = c.patch(
            f"/inventory/{item_id}",
            json={"usual_days": []},
            headers=headers,
        )
        assert every.status_code == 200, every.text
        assert every.json()["is_usual"] is True
        assert every.json()["usual_days"] is None

        cleared_null = c.patch(
            f"/inventory/{item_id}",
            json={"usual_days": ["wed"]},
            headers=headers,
        )
        assert cleared_null.status_code == 200
        assert cleared_null.json()["usual_days"] == ["wed"]
        back = c.patch(
            f"/inventory/{item_id}",
            json={"usual_days": None},
            headers=headers,
        )
        assert back.status_code == 200, back.text
        assert back.json()["usual_days"] is None

        full_week = c.patch(
            f"/inventory/{item_id}",
            json={"usual_days": ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]},
            headers=headers,
        )
        assert full_week.status_code == 200, full_week.text
        assert full_week.json()["usual_days"] is None

        no_time = c.post(
            "/inventory",
            json={"user_id": user_id, "name": "Northglass tonic", "is_usual": True, "usual_days": ["fri"]},
            headers=headers,
        )
        assert no_time.status_code == 200, no_time.text
        assert no_time.json()["is_usual"] is True
        assert no_time.json()["usual_when"] is None
        assert no_time.json()["usual_days"] == ["fri"]

        off = c.patch(
            f"/inventory/{item_id}",
            json={"is_usual": False},
            headers=headers,
        )
        assert off.status_code == 200, off.text
        assert off.json()["is_usual"] is False
        assert off.json()["usual_when"] is None
        assert off.json()["usual_days"] is None
    print("PASS: PATCH usual_days, every-day default, clear")


def test_today_kit_custom_days_count_only_on_those_weekdays():
    from app.biohack.usual_days import counts_as_usual_on, usual_kit_facts
    from app.checkin.prescription import build_prescription

    class Row:
        def __init__(self, name, is_usual, usual_when, usual_days):
            self.name = name
            self.is_usual = is_usual
            self.usual_when = usual_when
            self.usual_days = usual_days

    custom = Row("Lumen braid", True, "morning", ["tue", "thu"])
    every = Row("Northglass tonic", True, "evening", None)
    blank = Row("Quiet moss", True, None, [])
    tuesday = date(2026, 12, 1)
    wednesday = date(2026, 12, 2)
    assert tuesday.weekday() == 1
    assert wednesday.weekday() == 2

    assert counts_as_usual_on(True, ["tue", "thu"], tuesday) is True
    assert counts_as_usual_on(True, ["tue", "thu"], wednesday) is False
    assert counts_as_usual_on(True, None, wednesday) is True
    assert counts_as_usual_on(True, [], wednesday) is True
    assert counts_as_usual_on(False, ["wed"], wednesday) is False

    names_tue, when_tue = usual_kit_facts([custom, every, blank], tuesday)
    assert names_tue == ["Lumen braid", "Northglass tonic", "Quiet moss"]
    assert when_tue["Lumen braid"] == "morning"
    names_wed, when_wed = usual_kit_facts([custom, every, blank], wednesday)
    assert "Lumen braid" not in names_wed
    assert names_wed == ["Northglass tonic", "Quiet moss"]
    assert "Lumen braid" not in when_wed

    def kit(usual_names):
        return build_prescription(
            natal={"type": "Generator", "defined_centers": []},
            transit={},
            overlay={},
            energy_level=3,
            energy_label="Steady",
            preferred_space="focus",
            day_key="2026-12-02",
            owned_names=["Lumen braid"],
            biohacking_unlocked=True,
            usual_names=usual_names,
        )

    on_day = kit(["Lumen braid"])
    off_day = kit([])
    assert on_day["kit_usual_applies"] is True
    assert off_day["kit_usual_applies"] is False
    print("PASS: custom-day item is usual for the kit only on those days")


if __name__ == "__main__":
    test_migration_adds_usual_days_and_keeps_existing_columns()
    test_patch_usual_days_and_every_day_default()
    test_today_kit_custom_days_count_only_on_those_weekdays()
