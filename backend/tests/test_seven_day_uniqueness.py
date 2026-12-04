"""Seven novelty days: fact key, Pro kit, and the midnight–07:00 gap."""
from __future__ import annotations

import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.checkin.hd_fact import (
    FACT_WINDOW_DAYS,
    HD_FACT_KEYS,
    HD_FACTS_OF_THE_DAY,
    SKY_FACT_KEYS,
    SKY_LITERACY_FACTS,
    UNIX_EPOCH_ORDINAL,
    bank_index_for_day,
    select_hd_fact,
)
from app.checkin.novelty import completion_counts_for_novelty, novelty_today
from app.checkin.prescription import RECENT_MOVE_WINDOW_DAYS, _cap_words, build_prescription

REPO = Path(__file__).resolve().parents[2]
FACT_TS = REPO / "frontend" / "src" / "lib" / "hdFactOfTheDay.ts"


def _quoted(block: str) -> list[str]:
    return re.findall(r'"([^"]*)"', block)


def _const_block(name: str, opener: str, closer: str) -> str:
    src = FACT_TS.read_text(encoding="utf-8")
    body = src[src.index(f"export const {name}") :]
    open_at = body.index(opener, body.index("="))
    end = body.index(closer, open_at)
    return body[open_at : end + 1]


def test_catalogs_match_frontend():
    keys = _quoted(_const_block("HD_FACT_KEYS", "[", "]"))
    facts = _quoted(_const_block("HD_FACTS_OF_THE_DAY", "[", "]"))
    sky_keys = _quoted(_const_block("SKY_FACT_KEYS", "{", "}"))
    sky_facts = _quoted(_const_block("SKY_LITERACY_FACTS", "{", "}"))
    assert keys == list(HD_FACT_KEYS)
    assert facts == list(HD_FACTS_OF_THE_DAY)
    assert sky_keys == list(SKY_FACT_KEYS.values())
    assert sky_facts == list(SKY_LITERACY_FACTS.values())
    assert FACT_WINDOW_DAYS == 7
    assert RECENT_MOVE_WINDOW_DAYS == 7
    from app.checkin.prescription import MOVE_HEADLINE_WINDOW_DAYS

    assert MOVE_HEADLINE_WINDOW_DAYS == 14
    assert date(1970, 1, 1).toordinal() == UNIX_EPOCH_ORDINAL


def test_monotonic_bank_does_not_repeat_inside_twelve_days():
    start = date(2026, 11, 6)
    indexes = [bank_index_for_day((start + timedelta(days=i)).isoformat()) for i in range(12)]
    assert len(set(indexes)) == 12
    assert bank_index_for_day((start + timedelta(days=12)).isoformat()) == indexes[0]
    # Same ordinal the frontend builds from Unix days + 719163.
    unix_days = (start - date(1970, 1, 1)).days
    assert start.toordinal() == unix_days + UNIX_EPOCH_ORDINAL


def _fact_row(day: str, key: str) -> dict:
    return {"item_id": f"today-fact:{key}", "day": day, "done": False, "label": key, "kind": "fact"}


def test_truthful_unused_sky_key_wins():
    picked = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "moon", "from": "17.1", "to": "51.4"}],
        daily_signal={"source": "moon_gate", "key": "moon:51.4"},
        history=[],
        user_key="person",
    )
    assert picked["key"] == "today.skyFact.moon"
    assert picked["sky_keyed"] is True
    assert picked["label"] == SKY_LITERACY_FACTS["moon"]


def test_served_sky_key_is_skipped_for_the_next_truthful_field():
    picked = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[
            {"field": "moon", "from": "17.1", "to": "51.4"},
            {"field": "sun", "from": "50.4", "to": "50.5"},
        ],
        history=[_fact_row("2026-11-24", "today.skyFact.moon")],
        user_key="person",
    )
    assert picked["key"] == "today.skyFact.sun"
    assert picked["key"] != "today.skyFact.moon"


def test_served_sky_key_falls_through_to_an_unused_bank_fact():
    picked = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "moon", "from": "17.1", "to": "51.4"}],
        daily_signal={"source": "moon_gate", "key": "moon:51.4"},
        history=[_fact_row("2026-11-24", "today.skyFact.moon")],
        user_key="person",
    )
    assert picked["sky_keyed"] is False
    assert picked["key"] in HD_FACT_KEYS
    assert picked["key"] != "today.skyFact.moon"


def test_bank_does_not_repeat_inside_seven_novelty_days():
    seen: list[str] = []
    day = date(2026, 11, 6)
    for _ in range(7):
        history = []
        for offset, key in enumerate(seen, start=1):
            history.append(_fact_row((day - timedelta(days=offset)).isoformat(), key))
        picked = select_hd_fact(
            day_key=day.isoformat(),
            vs_yesterday=[],
            daily_signal=None,
            history=history,
            user_key="person",
        )
        assert picked["key"] not in seen
        assert picked["key"] in HD_FACT_KEYS
        seen.append(picked["key"])
        day += timedelta(days=1)
    assert len(set(seen)) == 7


def test_seeded_same_day_fact_is_stable():
    seeded = _fact_row("2026-11-25", "today.fact.4")
    first = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "moon", "from": "17.1", "to": "51.4"}],
        history=[seeded],
        user_key="person",
    )
    second = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "sun", "from": "1.1", "to": "2.2"}],
        history=[seeded, _fact_row("2026-11-24", "today.fact.4")],
        user_key="person",
    )
    assert first["key"] == second["key"] == "today.fact.4"


def test_anonymous_may_repeat_a_truthful_sky_fact():
    args = dict(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "moon", "from": "17.1", "to": "51.4"}],
        history=[_fact_row("2026-11-24", "today.skyFact.moon")],
        user_key=None,
    )
    assert select_hd_fact(**args)["key"] == "today.skyFact.moon"


def test_continuity_filler_is_not_a_moon_claim():
    picked = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "moon", "from": "same conditioning", "to": "Day 3 of Sun Gate 50"}],
        daily_signal={"source": "continuity", "key": "continuity:sun50"},
        history=[],
        user_key="person",
    )
    assert picked["key"] == "today.skyFact.sun"


def _rx(owned, *, day_key="2026-11-25", avoid=None, pinned=None, history=None, notes=None, pro=True):
    natal = {"type": "Generator", "authority": "Sacral", "defined_centers": ["Sacral", "Root"]}
    return build_prescription(
        natal=natal,
        transit={},
        overlay={"newly_defined_centers": ["Head"], "bridged_channels": []},
        energy_level=4,
        energy_label="Charged",
        preferred_space="alone",
        day_key=day_key,
        owned_names=owned,
        inventory_notes=notes,
        biohacking_unlocked=pro,
        history=history,
        avoid_supplement_ids=avoid,
        user_key="local-kit-person",
        pinned_kit_item_ids=pinned,
    )


def _legal_hits(names: list[str]) -> list[dict]:
    hits = []
    seen = set()
    for name in names:
        item = _rx([name])["kit_item"]
        if not item:
            continue
        token = item["kit_supplement_id"] or item["name"]
        if token in seen:
            continue
        seen.add(token)
        hits.append(item)
    return hits


SHELF = ["Magnesium Glycinate", "Omega-3", "Vitamin D3", "Ashwagandha", "L-Theanine"]


def test_pro_kit_excludes_ids_served_in_the_window_when_three_or_more_are_legal():
    legal = _legal_hits(SHELF)
    assert len(legal) >= 3, [item["name"] for item in legal]
    served = {legal[0]["kit_supplement_id"], legal[1]["kit_supplement_id"]}
    picked = _rx(SHELF, avoid=served)["kit_item"]
    assert picked
    assert picked["kit_supplement_id"] not in served
    assert picked["dose"] == ""


def test_small_pool_falls_back_to_least_recent_legal_item():
    legal = _legal_hits(SHELF)
    assert len(legal) >= 2
    pair = legal[:2]
    names = [item["name"] for item in pair]
    avoid = {item["kit_supplement_id"] for item in pair}
    history = [
        {"item_id": pair[0]["item_id"], "day": "2026-11-20", "label": pair[0]["name"], "kind": "kit"},
        {"item_id": pair[1]["item_id"], "day": "2026-11-24", "label": pair[1]["name"], "kind": "kit"},
    ]
    picked = _rx(names, avoid=avoid, history=history)["kit_item"]
    assert picked
    assert picked["item_id"] == pair[0]["item_id"]
    assert "Per label" not in (picked["dose"] or "")


def test_one_item_kit_may_repeat_and_does_not_invent_a_dose():
    legal = _legal_hits(SHELF)
    only = legal[0]
    notes = {only["name"]: "from the shelf note"}
    picked = _rx(
        [only["name"]],
        avoid={only["kit_supplement_id"]},
        history=[{"item_id": only["item_id"], "day": "2026-11-24", "label": only["name"], "kind": "kit"}],
        notes=notes,
    )["kit_item"]
    assert picked
    assert picked["item_id"] == only["item_id"]
    assert picked["dose"] == "from the shelf note"


def test_ticked_pin_wins_the_same_day_even_when_that_id_was_served():
    legal = _legal_hits(SHELF)
    assert len(legal) >= 2
    pinned = legal[0]
    avoid = {item["kit_supplement_id"] for item in legal}
    picked = _rx(SHELF, avoid=avoid, pinned={pinned["item_id"]})["kit_item"]
    assert picked
    assert picked["item_id"] == pinned["item_id"]


def test_free_placeholder_is_not_rotated():
    legal = _legal_hits(SHELF)
    rx = _rx(SHELF, avoid={legal[0]["kit_supplement_id"]}, pro=False)
    assert rx["kit_placeholder"] is True
    assert rx["kit_item"] is None


def test_midnight_gap_is_not_a_new_novelty_day(monkeypatch):
    import app.checkin.novelty as novelty

    def freeze(moment: datetime):
        class Frozen(datetime):
            @classmethod
            def now(cls, tz=None):
                if tz is None:
                    return moment.replace(tzinfo=None)
                return moment.astimezone(tz)

        monkeypatch.setattr(novelty, "datetime", Frozen)

    hk = __import__("zoneinfo").ZoneInfo("Asia/Hong_Kong")
    at_23 = datetime(2026, 11, 24, 23, 0, tzinfo=hk)
    at_0130 = datetime(2026, 11, 25, 1, 30, tzinfo=hk)
    at_0800 = datetime(2026, 11, 25, 8, 0, tzinfo=hk)
    freeze(at_23)
    assert novelty.novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-24"
    freeze(at_0130)
    assert novelty.novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-24"
    freeze(at_0800)
    assert novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-25"

    # A tap written at 01:30 and stamped on the new calendar date must not lock
    # the novelty day that begins at 07:00.
    gap_stamp = at_0130.astimezone(timezone.utc).replace(tzinfo=None)
    assert completion_counts_for_novelty(
        date(2026, 11, 25), gap_stamp, date(2026, 11, 25), "Asia/Hong_Kong"
    ) is False
    assert completion_counts_for_novelty(
        date(2026, 11, 24), gap_stamp, date(2026, 11, 24), "Asia/Hong_Kong"
    ) is True
    after_bucket = at_0800.astimezone(timezone.utc).replace(tzinfo=None)
    assert completion_counts_for_novelty(
        date(2026, 11, 25), after_bucket, date(2026, 11, 25), "Asia/Hong_Kong"
    ) is True

    # Same novelty day_key before and after midnight keeps Move, fact, and kit.
    from app.checkin.prescription import MOMENT_MOVES, select_move_text

    generic = [_cap_words(text) for text in MOMENT_MOVES[("Generator", "charged")]]
    served_move = {
        "item_id": "today-move:borrowed_fuel",
        "day": "2026-11-24",
        "label": generic[2],
        "done": False,
        "kind": "move",
    }
    served_fact = _fact_row("2026-11-24", "today.fact.2")
    legal = _legal_hits(SHELF)
    assert len(legal) >= 2
    served_kit = {
        "item_id": legal[0]["item_id"],
        "day": "2026-11-24",
        "label": legal[0]["name"],
        "kind": "kit",
        "done": False,
    }
    history = [served_move, served_fact, served_kit]
    day_key = "2026-11-24"

    def surfaces(key: str, rows: list[dict], pinned: set[str] | None):
        move, _ = select_move_text(
            "borrowed_fuel",
            history=rows,
            pro=True,
            day_key=key,
            chart_key="local-midnight",
            hd_type="Generator",
            energy_level=4,
            moon_gate=8,
            user_key="local-midnight",
            sky_changed=False,
        )
        fact = select_hd_fact(
            day_key=key,
            vs_yesterday=[{"field": "moon", "from": "17.1", "to": "51.4"}],
            history=rows,
            user_key="local-midnight",
        )
        kit = _rx(
            SHELF,
            day_key=key,
            history=rows,
            avoid={legal[0]["kit_supplement_id"]} if key != "2026-11-24" else None,
            pinned=pinned,
        )["kit_item"]
        return move, fact["key"], kit["item_id"] if kit else None

    evening_surfaces = surfaces(day_key, history, {legal[0]["item_id"]})
    # 01:30 still uses novelty day 2026-11-24. The calendar-dated gap row is not in history.
    gap_row = {
        "item_id": "today-move:borrowed_fuel",
        "day": "2026-11-25",
        "label": generic[0],
        "done": True,
        "kind": "move",
    }
    assert completion_counts_for_novelty(
        date.fromisoformat(gap_row["day"]), gap_stamp, date(2026, 11, 24), "Asia/Hong_Kong"
    ) is False
    after_midnight = surfaces(day_key, history, {legal[0]["item_id"]})
    assert after_midnight == evening_surfaces

    # Once the novelty day flips, the gap row still does not count, and the new
    # day does not keep yesterday's Move, fact, or kit.
    next_history = [row for row in history + [gap_row] if row["day"] < "2026-11-25"]
    nxt = surfaces("2026-11-25", next_history, None)
    assert nxt[0] != evening_surfaces[0]
    assert nxt[1] != evening_surfaces[1]
    assert nxt[2] != evening_surfaces[2]
    assert nxt[2] != legal[0]["item_id"]
