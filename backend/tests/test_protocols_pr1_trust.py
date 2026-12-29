"""Protocols PR 1 trust fixes: Shelf re-add (A2) and weekday timed leads (A3).

Run: python -m pytest tests/test_protocols_pr1_trust.py
"""

from __future__ import annotations

import inspect
import sys
import uuid
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from app.api import routes as routes_mod
from app.biohack.rules import build_protocol
from app.biohack.usual_days import timed_lead_excluded_names, usual_kit_facts
from app.checkin import derive_today_indication
from app.database import init_db
from app.main import app


class _Row:
    def __init__(self, name, is_usual, usual_when, usual_days):
        self.name = name
        self.is_usual = is_usual
        self.usual_when = usual_when
        self.usual_days = usual_days


FRIDAY = date(2026, 12, 11)  # weekday() == 4, fri
MONDAY = date(2026, 12, 7)  # weekday() == 0, mon


def test_timed_lead_excluded_names_three_cases():
    assert FRIDAY.weekday() == 4
    assert MONDAY.weekday() == 0
    custom = _Row("Vitamin C", True, "morning", ["mon", "tue"])
    every = _Row("Vitamin C", True, "morning", None)
    every_blank = _Row("Vitamin C", True, "morning", [])
    not_usual = _Row("Vitamin C", False, None, ["mon", "tue"])
    not_usual_blank = _Row("Vitamin C", False, None, None)
    on_friday = _Row("Northglass tonic", True, "evening", ["fri"])

    # Off weekday: usual item with a custom set that excludes today.
    assert timed_lead_excluded_names([custom], FRIDAY) == {"vitamin c"}
    # On weekday: the same item may take a timed lead.
    assert timed_lead_excluded_names([custom], MONDAY) == set()
    # Every day (null or empty) is not skipped.
    assert timed_lead_excluded_names([every], FRIDAY) == set()
    assert timed_lead_excluded_names([every_blank], FRIDAY) == set()
    # Not usual is excluded, including when today is in a stored day list or days are unset.
    assert timed_lead_excluded_names([not_usual], FRIDAY) == {"vitamin c"}
    assert timed_lead_excluded_names([not_usual], MONDAY) == {"vitamin c"}
    assert timed_lead_excluded_names([not_usual_blank], FRIDAY) == {"vitamin c"}
    # A custom set that includes today is not skipped. Other names stay.
    assert timed_lead_excluded_names([custom, on_friday], FRIDAY) == {"vitamin c"}

    # Kit highlight rule is unchanged: off-weekday usual names are already
    # absent from usual_kit_facts, and on-weekday names stay.
    names_fri, _when_fri = usual_kit_facts([custom, every], FRIDAY)
    assert names_fri == ["Vitamin C"]
    assert names_fri.count("Vitamin C") == 1
    names_mon, _when_mon = usual_kit_facts([custom], MONDAY)
    assert names_mon == ["Vitamin C"]
    print("PASS: timed-lead exclusion skips not usual and off-weekday usual")


def _spleen_steady(day: str, energy: str = "Steady"):
    natal = {
        "type": "Manifesting Generator",
        "strategy": "To Respond",
        "authority": "Sacral",
        "defined_centers": ["Sacral", "Root", "Throat", "G"],
        "undefined_centers": ["Head", "Ajna", "Heart", "Solar_Plexus", "Spleen"],
        "activated_gates": [5, 14, 34, 20],
        "hanging_gates": [],
        "channels": [],
    }
    overlay = {
        "newly_defined_centers": ["Spleen"],
        "bridged_channels": [
            {"gates": [28, 38], "name": "Struggle", "centers": ["Spleen", "Root"]}
        ],
        "weekly_macro_theme": {
            "summary": "Sun in Gate 50 Line 4 / Earth in Gate 3 Line 4",
        },
    }
    indication = derive_today_indication(natal, {}, overlay)
    indication = dict(indication)
    indication["day"] = day
    indication["energy_label"] = energy
    indication["preferred_space"] = "focus"
    indication["preferred_space_label"] = "Focus corner"
    return natal, overlay, indication


def _lead_items(proto) -> dict[str, str]:
    return {
        slot: str(proto["daily_plan"][slot][0]["item"])
        for slot in ("morning", "midday", "evening")
    }


def test_off_weekday_usual_skips_timed_leads_on_day_and_every_day_do_not():
    natal, overlay, indication = _spleen_steady("2026-12-11")
    placed = build_protocol(
        natal,
        overlay,
        ["Vitamin C"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
    )
    placed_items = _lead_items(placed)
    assert any("vitamin c" in text.lower() for text in placed_items.values()), placed_items

    blocked = build_protocol(
        natal,
        overlay,
        ["Vitamin C"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
        skip_timed_lead_names={"vitamin c"},
    )
    blocked_items = _lead_items(blocked)
    assert all("vitamin c" not in text.lower() for text in blocked_items.values()), blocked_items
    # Fallback is the lead the slot would use without that owned item.
    without = build_protocol(
        natal,
        overlay,
        [],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
    )
    assert _lead_items(without) == blocked_items

    # On a day the weekday set includes, the name is not excluded, so the
    # placed lead stands. Every day stays eligible. Not usual is excluded.
    monday_names = timed_lead_excluded_names(
        [_Row("Vitamin C", True, "morning", ["mon", "tue"])],
        MONDAY,
    )
    on_day = build_protocol(
        natal,
        overlay,
        ["Vitamin C"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
        skip_timed_lead_names=monday_names,
    )
    assert _lead_items(on_day) == placed_items

    every_names = timed_lead_excluded_names(
        [_Row("Vitamin C", True, "morning", None)],
        FRIDAY,
    )
    every = build_protocol(
        natal,
        overlay,
        ["Vitamin C"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
        skip_timed_lead_names=every_names,
    )
    assert _lead_items(every) == placed_items

    not_usual_names = timed_lead_excluded_names(
        [_Row("Vitamin C", False, None, ["mon", "tue"])],
        FRIDAY,
    )
    ad_hoc = build_protocol(
        natal,
        overlay,
        ["Vitamin C"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
        skip_timed_lead_names=not_usual_names,
    )
    assert not_usual_names == {"vitamin c"}
    assert _lead_items(ad_hoc) == blocked_items
    assert all("vitamin c" not in text.lower() for text in _lead_items(ad_hoc).values())

    # Ownership for the kit fact stays. Skipping a timed lead does not drop it.
    assert placed.get("kit_fact") is not None
    assert blocked.get("kit_fact") is not None
    assert "vitamin c" in str(blocked["kit_fact"].get("supplement") or "").lower()
    print("PASS: off-weekday usual and not usual are skipped; on-day and every day stay")


def test_skipped_usual_does_not_leave_baseline_ownership():
    natal, overlay, indication = _spleen_steady("2026-12-11", energy="Hyper")
    proto = build_protocol(
        natal,
        overlay,
        ["Magnesium Glycinate"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
        skip_timed_lead_names={"magnesium glycinate"},
    )
    leads = _lead_items(proto)
    assert all("magnesium" not in text.lower() for text in leads.values()), leads
    baseline = proto["daily_plan"]["baseline_kit"]
    mag = next(row for row in baseline if "magnesium" in str(row.get("item") or "").lower())
    assert mag.get("in_inventory") is True
    owned = build_protocol(
        natal,
        overlay,
        ["Magnesium Glycinate"],
        indication=indication,
        transit={},
        yesterday_lead_fingerprint=None,
    )
    owned_leads = _lead_items(owned)
    assert any("magnesium" in text.lower() for text in owned_leads.values()), owned_leads
    print("PASS: skipped usual stays owned on the baseline kit")


def test_protocol_route_passes_per_day_timed_lead_exclusion():
    src = inspect.getsource(routes_mod.protocol)
    assert "timed_lead_excluded_names(inv_rows, day - timedelta(days=1))" in src
    assert "timed_lead_excluded_names(inv_rows, day)" in src
    assert src.count("skip_timed_lead_names=") == 2
    print("PASS: protocol route passes today's and yesterday's exclusion sets")


def test_reactivation_resets_usual_and_fresh_name_arrives_not_usual():
    init_db()
    suffix = uuid.uuid4().hex[:8]
    email = f"pr1-shelf-{suffix}@test.hd-biohack.local"
    fresh_name = f"Quillwort serum {suffix}"
    with TestClient(app) as c:
        registered = c.post(
            "/auth/register",
            json={"email": email, "password": "password1", "first_name": "Shelf"},
        )
        if registered.status_code != 200:
            logged = c.post("/auth/login", json={"username": email, "password": "password1"})
            assert logged.status_code == 200, logged.text
            token = logged.json()["access_token"]
            user_id = logged.json()["user"]["id"]
        else:
            token = registered.json()["access_token"]
            user_id = registered.json()["user"]["id"]
        headers = {"Authorization": f"Bearer {token}"}

        created = c.post(
            "/inventory",
            json={"user_id": user_id, "name": "Vitamin C", "notes": "kept note"},
            headers=headers,
        )
        assert created.status_code == 200, created.text
        first = created.json()
        assert first["is_usual"] is False
        assert first["usual_when"] is None
        assert first["usual_days"] is None
        item_id = first["id"]

        marked = c.patch(
            f"/inventory/{item_id}",
            json={"is_usual": True, "usual_when": "morning", "usual_days": ["mon", "tue"]},
            headers=headers,
        )
        assert marked.status_code == 200, marked.text
        assert marked.json()["is_usual"] is True
        assert marked.json()["usual_days"] == ["mon", "tue"]

        removed = c.delete(f"/inventory/{item_id}?user_id={user_id}", headers=headers)
        assert removed.status_code == 200, removed.text

        again = c.post(
            "/inventory",
            json={"user_id": user_id, "name": "Vitamin C"},
            headers=headers,
        )
        assert again.status_code == 200, again.text
        body = again.json()
        assert body["id"] == item_id
        assert body["duplicate"] is False
        assert body["is_usual"] is False
        assert body["usual_when"] is None
        assert body["usual_days"] is None

        listed = c.get(f"/inventory/{user_id}", headers=headers)
        assert listed.status_code == 200, listed.text
        row = next(item for item in listed.json() if item["id"] == item_id)
        assert row["name"] == "Vitamin C"
        # Re-add writes the posted notes. This request sends none, so notes clear.
        assert row["notes"] == ""
        assert row["is_usual"] is False
        assert row["usual_when"] is None
        assert row["usual_days"] is None

        fresh = c.post(
            "/inventory",
            json={"user_id": user_id, "name": fresh_name},
            headers=headers,
        )
        assert fresh.status_code == 200, fresh.text
        arrived = fresh.json()
        assert arrived["duplicate"] is False
        assert arrived["id"] != item_id
        assert arrived["is_usual"] is False
        assert arrived["usual_when"] is None
        assert arrived["usual_days"] is None
        listed = c.get(f"/inventory/{user_id}", headers=headers).json()
        fresh_row = next(item for item in listed if item["id"] == arrived["id"])
        assert fresh_row["is_usual"] is False
        assert fresh_row["usual_when"] is None
        assert fresh_row["usual_days"] is None
    print("PASS: re-add resets usual; a never-used name arrives not usual")
