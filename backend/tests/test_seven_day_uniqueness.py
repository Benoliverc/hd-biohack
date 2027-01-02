"""Seven novelty days: fact key, Pro kit, and the midnight–04:00 gap."""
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
    STAGE_1_FACT_KEYS,
    STAGE_1_MIN_LOGINS,
    STAGE_2_FACT_KEYS,
    STAGE_2_MIN_LOGINS,
    STAGE_3_FACT_KEYS,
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
    s1 = _quoted(_const_block("STAGE_1_FACT_KEYS", "[", "]"))
    s2 = _quoted(_const_block("STAGE_2_FACT_KEYS", "[", "]"))
    s3 = _quoted(_const_block("STAGE_3_FACT_KEYS", "[", "]"))
    sky_keys = _quoted(_const_block("SKY_FACT_KEYS", "{", "}"))
    sky_facts = _quoted(_const_block("SKY_LITERACY_FACTS", "{", "}"))
    assert len(HD_FACT_KEYS) == 42
    assert keys == list(HD_FACT_KEYS)
    assert facts == list(HD_FACTS_OF_THE_DAY)
    assert s1 == list(STAGE_1_FACT_KEYS)
    assert s2 == list(STAGE_2_FACT_KEYS)
    assert s3 == list(STAGE_3_FACT_KEYS)
    assert len(set(s1 + s2 + s3)) == 42
    assert set(s1 + s2 + s3) == set(HD_FACT_KEYS)
    assert STAGE_1_MIN_LOGINS == 10
    assert STAGE_2_MIN_LOGINS == 24
    assert sky_keys == list(SKY_FACT_KEYS.values())
    assert sky_facts == list(SKY_LITERACY_FACTS.values())
    assert FACT_WINDOW_DAYS == 7
    assert RECENT_MOVE_WINDOW_DAYS == 7
    from app.checkin.prescription import MOVE_HEADLINE_WINDOW_DAYS

    assert MOVE_HEADLINE_WINDOW_DAYS == 14
    assert date(1970, 1, 1).toordinal() == UNIX_EPOCH_ORDINAL


def test_monotonic_bank_does_not_repeat_inside_forty_two_days():
    start = date(2026, 11, 6)
    indexes = [bank_index_for_day((start + timedelta(days=i)).isoformat()) for i in range(42)]
    assert len(set(indexes)) == 42
    assert bank_index_for_day((start + timedelta(days=42)).isoformat()) == indexes[0]
    # Same ordinal the frontend builds from Unix days + 719163.
    unix_days = (start - date(1970, 1, 1)).days
    assert start.toordinal() == unix_days + UNIX_EPOCH_ORDINAL


def _fact_row(day: str, key: str) -> dict:
    return {"item_id": f"today-fact:{key}", "day": day, "done": False, "label": key, "kind": "fact"}


def _history_serving_every_bank_key(day_key: str) -> list[dict]:
    """Every bank key dated inside the seven-day window, several per day."""
    day = date.fromisoformat(day_key)
    window = [
        (day - timedelta(days=offset)).isoformat()
        for offset in range(1, FACT_WINDOW_DAYS + 1)
    ]
    return [_fact_row(window[index % len(window)], key) for index, key in enumerate(HD_FACT_KEYS)]


_MOON_DELTA = [{"field": "moon", "from": "17.1", "to": "51.4"}]
_MOON_SIGNAL = {"source": "moon_gate", "key": "moon:51.4"}


def test_empty_history_prefers_stage_1_foundation_over_a_truthful_sky_key():
    day_key = "2026-11-25"
    picked = select_hd_fact(
        day_key=day_key,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=[],
        user_key="person",
        login_count=1,
    )
    assert picked["key"] == STAGE_1_FACT_KEYS[0]
    assert picked["sky_keyed"] is False
    assert picked["key"] != "today.skyFact.moon"
    assert picked["label"] == HD_FACTS_OF_THE_DAY[HD_FACT_KEYS.index(STAGE_1_FACT_KEYS[0])]


def test_unused_stage_1_fact_wins_before_the_next_truthful_sky_field():
    day_key = "2026-11-25"
    picked = select_hd_fact(
        day_key=day_key,
        vs_yesterday=[
            {"field": "moon", "from": "17.1", "to": "51.4"},
            {"field": "sun", "from": "50.4", "to": "50.5"},
        ],
        history=[_fact_row("2026-11-24", "today.skyFact.moon")],
        user_key="person",
        login_count=2,
    )
    assert picked["key"] == STAGE_1_FACT_KEYS[0]
    assert picked["sky_keyed"] is False
    assert picked["key"] not in ("today.skyFact.moon", "today.skyFact.sun")


def test_served_sky_key_falls_through_to_an_unused_stage_1_fact():
    day_key = "2026-11-25"
    picked = select_hd_fact(
        day_key=day_key,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=[_fact_row("2026-11-24", "today.skyFact.moon")],
        user_key="person",
        login_count=1,
    )
    assert picked["sky_keyed"] is False
    assert picked["key"] == STAGE_1_FACT_KEYS[0]
    assert picked["key"] != "today.skyFact.moon"


def test_truthful_sky_key_is_used_only_when_the_bank_is_used_up():
    day_key = "2026-11-25"
    history = _history_serving_every_bank_key(day_key)
    picked = select_hd_fact(
        day_key=day_key,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=history,
        user_key="person",
        login_count=50,
    )
    assert picked["key"] == "today.skyFact.moon"
    assert picked["sky_keyed"] is True
    assert picked["label"] == SKY_LITERACY_FACTS["moon"]

    history.append(_fact_row("2026-11-24", "today.skyFact.moon"))
    nxt = select_hd_fact(
        day_key=day_key,
        vs_yesterday=[
            {"field": "moon", "from": "17.1", "to": "51.4"},
            {"field": "sun", "from": "50.4", "to": "50.5"},
        ],
        history=history,
        user_key="person",
        login_count=50,
    )
    assert nxt["key"] == "today.skyFact.sun"
    assert nxt["sky_keyed"] is True


def test_energy_delta_does_not_invent_a_sky_fact():
    picked = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "energy", "from": "3", "to": "4"}],
        history=[],
        user_key="person",
    )
    assert picked["sky_keyed"] is False
    assert picked["key"] in HD_FACT_KEYS
    anon = select_hd_fact(
        day_key="2026-11-25",
        vs_yesterday=[{"field": "energy", "from": "3", "to": "4"}],
        user_key=None,
    )
    assert anon["sky_keyed"] is False
    assert anon["key"] in HD_FACT_KEYS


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
    day_key = "2026-11-25"
    filler = [{"field": "moon", "from": "same conditioning", "to": "Day 3 of Sun Gate 50"}]
    signal = {"source": "continuity", "key": "continuity:sun50"}
    # Empty history stays on Stage 1 foundations, so the filler does not become a Moon sentence.
    picked = select_hd_fact(
        day_key=day_key,
        vs_yesterday=filler,
        daily_signal=signal,
        history=[],
        user_key="person",
        login_count=1,
    )
    assert picked["key"] == STAGE_1_FACT_KEYS[0]
    assert picked["key"] != "today.skyFact.moon"
    assert picked["sky_keyed"] is False
    # Once the bank has no unused key, continuity maps to the Sun sentence, not the Moon.
    exhausted = select_hd_fact(
        day_key=day_key,
        vs_yesterday=filler,
        daily_signal=signal,
        history=_history_serving_every_bank_key(day_key),
        user_key="person",
        login_count=50,
    )
    assert exhausted["key"] == "today.skyFact.sun"
    assert exhausted["key"] != "today.skyFact.moon"


def test_invented_account_fact_key_differs_across_novelty_days(monkeypatch):
    """Invented account only. Time-injected novelty days, no saved health data."""
    import app.checkin.novelty as novelty

    user_key = "invented-fact-daily-uniqueness"
    hk = __import__("zoneinfo").ZoneInfo("Asia/Hong_Kong")

    def freeze(moment: datetime):
        class Frozen(datetime):
            @classmethod
            def now(cls, tz=None):
                if tz is None:
                    return moment.replace(tzinfo=None)
                return moment.astimezone(tz)

        monkeypatch.setattr(novelty, "datetime", Frozen)

    freeze(datetime(2026, 12, 5, 12, 0, tzinfo=hk))
    day1 = novelty.novelty_today("Asia/Hong_Kong").isoformat()
    first = select_hd_fact(
        day_key=day1,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=[],
        user_key=user_key,
        login_count=1,
    )
    assert first["sky_keyed"] is False
    assert first["key"] == STAGE_1_FACT_KEYS[0]

    freeze(datetime(2026, 12, 6, 12, 0, tzinfo=hk))
    day2 = novelty.novelty_today("Asia/Hong_Kong").isoformat()
    assert day2 != day1
    # Yesterday's seeded row is in history: day 2 advances to the next Stage 1 foundation.
    second = select_hd_fact(
        day_key=day2,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=[_fact_row(day1, first["key"])],
        user_key=user_key,
        login_count=2,
    )
    assert second["key"] == STAGE_1_FACT_KEYS[1]
    assert second["key"] != first["key"]
    assert second["sky_keyed"] is False
    reload = select_hd_fact(
        day_key=day1,
        vs_yesterday=[{"field": "sun", "from": "1.1", "to": "2.2"}],
        history=[_fact_row(day1, first["key"])],
        user_key=user_key,
        login_count=2,
    )
    assert reload["key"] == first["key"]

    anon = select_hd_fact(
        day_key=day1,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=[_fact_row(day1, first["key"])],
        user_key=None,
    )
    assert anon["key"] == "today.skyFact.moon"
    assert anon["sky_keyed"] is True


def test_stage_1_stays_locked_until_10_logins_or_10_prior_days():
    start = date(2026, 11, 1)
    # Only 9 logins and 9 prior distinct days -> still locked in Stage 1.
    hist_9 = [
        _fact_row((start + timedelta(days=i)).isoformat(), STAGE_1_FACT_KEYS[i])
        for i in range(9)
    ]
    day10 = (start + timedelta(days=9)).isoformat()
    still_s1 = select_hd_fact(
        day_key=day10,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=hist_9,
        user_key="learner",
        login_count=9,
    )
    assert still_s1["key"] == STAGE_1_FACT_KEYS[9]
    assert still_s1["key"] in STAGE_1_FACT_KEYS

    # Even with all 14 Stage 1 keys served, login_count=9 and 9 prior days stays in Stage 1.
    hist_all_s1_in_9 = [
        _fact_row((start + timedelta(days=i % 9)).isoformat(), key)
        for i, key in enumerate(STAGE_1_FACT_KEYS)
    ]
    wrap_s1 = select_hd_fact(
        day_key=day10,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=hist_all_s1_in_9,
        user_key="learner",
        login_count=9,
    )
    assert wrap_s1["key"] in STAGE_1_FACT_KEYS

    # Once login_count >= 10, Stage 2 unlocks immediately.
    unlock_by_login = select_hd_fact(
        day_key=day10,
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=hist_9,
        user_key="learner",
        login_count=10,
    )
    assert unlock_by_login["key"] in STAGE_2_FACT_KEYS

    # Once prior_fact_days >= 10 (even if login_count is None/0), Stage 2 unlocks.
    hist_10 = hist_9 + [_fact_row(day10, STAGE_1_FACT_KEYS[9])]
    unlock_by_days = select_hd_fact(
        day_key=(start + timedelta(days=10)).isoformat(),
        vs_yesterday=_MOON_DELTA,
        daily_signal=_MOON_SIGNAL,
        history=hist_10,
        user_key="learner",
        login_count=0,
    )
    assert unlock_by_days["key"] in STAGE_2_FACT_KEYS


def test_stage_2_and_3_order_by_natal_chart_relevance():
    day_key = "2026-12-01"
    emo_split = {
        "type": "Manifesting Generator",
        "authority": "Emotional",
        "definition": "Split Definition",
        "profile": "6/2",
        "defined_centers": ["Sacral", "Solar_Plexus", "Root"],
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Spleen"],
        "hanging_gates": [1, 2],
        "digestion": "Hot",
    }
    sacral_single = {
        "type": "Generator",
        "authority": "Sacral",
        "definition": "Single Definition",
        "profile": "1/3",
        "defined_centers": ["Sacral", "Root"],
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
        "hanging_gates": [],
    }
    p_emo = select_hd_fact(day_key=day_key, history=[], user_key="u1", login_count=10, natal=emo_split)
    p_sac = select_hd_fact(day_key=day_key, history=[], user_key="u2", login_count=10, natal=sacral_single)
    assert p_emo["key"] == "today.fact.16"
    assert p_sac["key"] == "today.fact.17"

    s3_emo = select_hd_fact(day_key=day_key, history=[], user_key="u1", login_count=24, natal=emo_split)
    assert s3_emo["key"] == "today.fact.28"


def test_curriculum_42_days_zero_repeats_sky_weave_and_wrap():
    start = date(2026, 11, 1)
    history: list[dict] = []
    seen_core: list[str] = []
    sky_hits: list[str] = []
    for i in range(47):
        day = (start + timedelta(days=i)).isoformat()
        picked = select_hd_fact(
            day_key=day,
            vs_yesterday=[
                {"field": "moon", "from": "17.1", "to": "51.4"},
                {"field": "sun", "from": "50.4", "to": "50.5"},
                {"field": "hanging_pressure", "from": "0", "to": "1"},
                {"field": "bridge", "from": "0", "to": "1"},
                {"field": "newly_defined", "from": "0", "to": "1"},
            ],
            history=history,
            user_key="full-run",
            login_count=i + 1,
        )
        if picked["sky_keyed"]:
            assert picked["key"] not in sky_hits
            sky_hits.append(picked["key"])
        else:
            assert picked["key"] not in seen_core
            seen_core.append(picked["key"])
        history.append(_fact_row(day, picked["key"]))
    assert len(set(seen_core)) == 42
    assert set(seen_core) == set(HD_FACT_KEYS)
    assert len(set(sky_hits)) == 5

    # Day 48 wraps cleanly without repeating anything from the last 7 days.
    day48 = (start + timedelta(days=47)).isoformat()
    recent_7 = {r["item_id"].split(":", 1)[1] for r in history[-7:]}
    wrapped = select_hd_fact(
        day_key=day48,
        vs_yesterday=_MOON_DELTA,
        history=history,
        user_key="full-run",
        login_count=48,
    )
    assert wrapped["key"] not in recent_7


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
    at_0430 = datetime(2026, 11, 25, 4, 30, tzinfo=hk)
    at_0800 = datetime(2026, 11, 25, 8, 0, tzinfo=hk)
    freeze(at_23)
    assert novelty.novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-24"
    freeze(at_0130)
    assert novelty.novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-24"
    freeze(at_0430)
    assert novelty.novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-25"
    freeze(at_0800)
    assert novelty_today("Asia/Hong_Kong").isoformat() == "2026-11-25"

    # A tap written at 01:30 and stamped on the new calendar date must not lock
    # the novelty day that begins at 04:00.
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


def test_select_moment_ignores_today_row():
    from app.checkin.prescription import _history_rates, select_moment_with_history

    # 13 prior rows of borrowed_fuel (done=False) must NOT flip on Day 14 even after
    # today's offered or ticked row is persisted.
    prior_days = [(date(2026, 11, 25) - timedelta(days=i)).isoformat() for i in range(1, 14)]
    history = [
        {"item_id": "today-move:borrowed_fuel", "day": d, "done": False, "kind": "move"}
        for d in prior_days
    ]
    today_seeded = {
        "item_id": "today-move:borrowed_fuel",
        "day": "2026-11-25",
        "done": False,
        "kind": "move",
    }
    rates = _history_rates(history + [today_seeded], day_key="2026-11-25")
    assert rates["borrowed_fuel"] == (0, 13)
    picked_before = select_moment_with_history(
        "borrowed_fuel", history=history, pro=True, day_key="2026-11-25"
    )
    picked_after = select_moment_with_history(
        "borrowed_fuel", history=history + [today_seeded], pro=True, day_key="2026-11-25"
    )
    assert picked_before == "borrowed_fuel"
    assert picked_after == "borrowed_fuel"

    # Older than HISTORY_WINDOW_DAYS (14d) rows are excluded from _history_rates.
    stale_row = {
        "item_id": "today-move:borrowed_fuel",
        "day": (date(2026, 11, 25) - timedelta(days=20)).isoformat(),
        "done": True,
        "kind": "move",
    }
    assert _history_rates(history + [stale_row], day_key="2026-11-25")["borrowed_fuel"] == (0, 13)


def test_completion_counts_keeps_eastern_travel_row():
    from zoneinfo import ZoneInfo

    hk = ZoneInfo("Asia/Hong_Kong")
    # Served at 09:00 HKT on 2026-11-25 (= 01:00 UTC), which is 20:00 Nov 24 in NY
    # (before NY midnight on Nov 25). Westward travel to NY must keep this row.
    hk_morning_utc = datetime(2026, 11, 25, 9, 0, tzinfo=hk).astimezone(timezone.utc).replace(tzinfo=None)
    assert completion_counts_for_novelty(
        date(2026, 11, 25), hk_morning_utc, date(2026, 11, 25), "America/New_York"
    ) is True
    # Local 01:30 gap in NY on 2026-11-25 (= 06:30 UTC) is still rejected.
    ny = ZoneInfo("America/New_York")
    ny_gap_utc = datetime(2026, 11, 25, 1, 30, tzinfo=ny).astimezone(timezone.utc).replace(tzinfo=None)
    assert completion_counts_for_novelty(
        date(2026, 11, 25), ny_gap_utc, date(2026, 11, 25), "America/New_York"
    ) is False
