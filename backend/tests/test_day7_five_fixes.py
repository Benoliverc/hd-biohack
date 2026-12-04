"""Day 7 five fixes: Move headline selection (no reprint, no cross-person rotation)."""
from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.checkin.prescription import MOMENT_MOVES, _cap_words, _norm_move_text, select_move_text

CONCRETE = ("Carve 20 minutes without chat.", "today.spaceMicro.alone")
GENERIC = [_cap_words(t) for t in MOMENT_MOVES[("Generator", "charged")]]
DAY = date(2026, 11, 25)


def _row(day: str, label: str, moment: str = "borrowed_fuel") -> dict:
    return {"item_id": f"today-move:{moment}", "done": False, "day": day, "label": label}


def _on(days_ago: int, label: str) -> dict:
    return _row((DAY - timedelta(days=days_ago)).isoformat(), label)


def _sel(**kwargs):
    base = dict(
        history=None,
        pro=True,
        day_key=DAY.isoformat(),
        chart_key="chart-1",
        hd_type="Generator",
        energy_level=4,
        moon_gate=12,
    )
    base.update(kwargs)
    return select_move_text("borrowed_fuel", **base)


def test_sky_changed_leads_with_concrete_action_instead_of_reprint():
    """Sky changed does not lead with the Space micro, and does not reprint yesterday."""
    history = [_on(1, GENERIC[2])]
    text, key = _sel(history=history, sky_changed=True, concrete=CONCRETE)
    assert text != CONCRETE[0]
    assert text != GENERIC[2]
    assert text in GENERIC
    assert key.startswith("today.move.Generator.charged.")


def test_no_other_accounts_recent_generic_line():
    # Every fresh line but one was served to someone else. Stay in this bucket.
    history = [_on(1, CONCRETE[0])]
    text, _ = _sel(history=history, avoid_texts=GENERIC[:13], sky_changed=True, concrete=CONCRETE)
    assert text == GENERIC[13]
    assert text != CONCRETE[0]


def test_pool_exhausted_never_reprints_yesterday():
    # Every bucket line was served inside 14 days. Least recent wins, not yesterday.
    history = [_on(14 - i, GENERIC[i]) for i in range(14)]
    text, _ = _sel(history=history, avoid_texts=GENERIC, sky_changed=True, concrete=CONCRETE)
    assert text != CONCRETE[0]
    assert text == GENERIC[0]
    assert text != GENERIC[13]


def test_same_day_reload_keeps_served_headline():
    history = [_row(DAY.isoformat(), GENERIC[3])]
    for others in ([], GENERIC):
        text, _ = _sel(history=history, avoid_texts=others, sky_changed=True, concrete=CONCRETE)
        assert text == GENERIC[3]


def test_unchanged_sky_picks_catalog_line_not_yesterdays_headline():
    """Unchanged sky picks an existing catalog line, never yesterday's served headline."""
    history = [_on(2, GENERIC[0]), _on(1, GENERIC[1])]
    text, key = _sel(history=history, sky_changed=False, concrete=CONCRETE)
    assert text in GENERIC
    assert text != GENERIC[1]
    assert text != CONCRETE[0]
    assert key.startswith("today.move.Generator.charged.")


def test_unchanged_sky_does_not_repeat_yesterdays_concrete_line():
    nature = ("Walk outdoors briefly before screens pile up.", "today.spaceMicro.nature")
    history = [_on(1, nature[0])]
    text, key = _sel(history=history, sky_changed=False, concrete=nature)
    assert text in GENERIC
    assert _norm_move_text(text) != _norm_move_text(nature[0])
    assert key.startswith("today.move.Generator.charged.")


def test_new_day_never_repeats_most_recent_served_headline():
    yesterday = GENERIC[2]
    history = [_on(1, yesterday)]
    for changed in (True, False):
        text, _ = _sel(history=history, sky_changed=changed, concrete=CONCRETE)
        assert _norm_move_text(text) != _norm_move_text(yesterday)
        assert text != CONCRETE[0]


def test_day10_nature_micro_was_yesterday_sky_changed_move_is_not_that_micro():
    """Nature Space micro was yesterday's label; the sky moved; Move is a catalog line."""
    nature = ("Walk outdoors briefly before screens pile up.", "today.spaceMicro.nature")
    quiet = [_cap_words(t) for t in MOMENT_MOVES[("Generator", "quiet")]]
    history = [_row("2026-11-27", nature[0], moment="quiet_sky")]
    text, key = select_move_text(
        "quiet_sky",
        history=history,
        pro=True,
        day_key="2026-11-28",
        chart_key="person-day10",
        hd_type="Generator",
        energy_level=2,
        moon_gate=4,
        sky_changed=True,
        concrete=nature,
    )
    assert _norm_move_text(text) != _norm_move_text(nature[0])
    assert text in quiet
    assert key.startswith("today.move.Generator.quiet.")


def test_same_day_reload_keeps_served_headline_when_sky_unchanged():
    history = [_row(DAY.isoformat(), GENERIC[1])]
    text, _ = _sel(history=history, sky_changed=False, concrete=CONCRETE)
    assert text == GENERIC[1]


def test_yesterday_match_uses_norm_move_text():
    raw = GENERIC[1].lower()
    history = [_on(1, raw)]
    for changed in (False, True):
        text, _ = _sel(history=history, sky_changed=changed, concrete=CONCRETE)
        assert _norm_move_text(text) != _norm_move_text(raw)


def test_two_people_may_share_their_accurate_concrete_action():
    """Two charts do not take the Space micro as the Move, even when it matches."""
    nature = ("Walk outdoors briefly before screens pile up.", "today.spaceMicro.nature")
    a, _ = _sel(chart_key="jules", history=[], sky_changed=True, concrete=nature)
    b, _ = _sel(
        chart_key="ren",
        history=[],
        avoid_texts=[a],
        avoid_today_texts=[a],
        sky_changed=True,
        concrete=nature,
    )
    assert a in GENERIC and b in GENERIC
    assert a != nature[0] and b != nature[0]


def test_all_lines_seen_by_others_takes_oldest_seen():
    nature = ("Walk outdoors briefly before screens pile up.", "today.spaceMicro.nature")
    history = [_on(1, nature[0])]
    text, _ = _sel(history=history, avoid_texts=[*GENERIC, nature[0]], sky_changed=True, concrete=nature)
    assert text in GENERIC
    assert text != nature[0]


def test_legacy_free_path_unchanged():
    text, key = select_move_text(
        "borrowed_fuel",
        history=None,
        pro=False,
        day_key="2026-11-25",
        hd_type="Generator",
        energy_level=4,
    )
    assert text == GENERIC[0] and key.endswith(".0")


def _rx(owned, pinned=None):
    from app.checkin.prescription import build_prescription

    natal = {"type": "Generator", "authority": "Sacral", "defined_centers": ["Sacral", "Root"]}
    return build_prescription(
        natal=natal, transit={}, overlay={"newly_defined_centers": ["Head"], "bridged_channels": []},
        energy_level=4, energy_label="Charged", preferred_space="alone", day_key="2026-11-25",
        owned_names=owned, biohacking_unlocked=True, user_key="alex",
        pinned_kit_item_ids=pinned,
    )


def test_ticked_kit_pick_stays_todays_pick_after_shelf_add():
    first = _rx(["Magnesium Glycinate", "Omega-3"])["kit_item"]
    assert first
    # Precondition: without the pin this add swaps the suggested pick (the Day 7 symptom).
    swapped = _rx(["Magnesium Glycinate", "Omega-3", "Vitamin D3", "Ashwagandha", "L-Theanine"])["kit_item"]
    assert swapped and swapped["item_id"] != first["item_id"]
    for extra in (["Vitamin D3"], ["Vitamin D3", "Ashwagandha", "L-Theanine"]):
        after = _rx(["Magnesium Glycinate", "Omega-3", *extra], pinned={first["item_id"]})["kit_item"]
        assert after and after["item_id"] == first["item_id"], (first, after)


def test_pinned_pick_released_when_removed_from_shelf():
    first = _rx(["Magnesium Glycinate", "Omega-3"])["kit_item"]
    remaining = [n for n in ["Magnesium Glycinate", "Omega-3"] if n.lower() not in first["name"].lower()]
    after = _rx(remaining, pinned={first["item_id"]})["kit_item"]
    assert after is None or after["item_id"] != first["item_id"]


def test_seven_day_window_skips_every_served_line_while_one_is_free():
    """A new novelty day does not reprint a Move served inside 14 days when a line is free."""
    served = [_on(13 - i, GENERIC[i]) for i in range(13)]
    nature = ("Walk outdoors briefly before screens pile up.", "today.spaceMicro.nature")
    for changed in (True, False):
        text, key = _sel(
            history=served,
            chart_key="person-window",
            sky_changed=changed,
            concrete=CONCRETE if not changed else nature,
        )
        assert text == GENERIC[13]
        assert text not in GENERIC[:13]
        assert text != nature[0]
        assert key.startswith("today.move.Generator.charged.")


def test_unchanged_sky_does_not_reprint_a_line_from_two_days_ago():
    history = [_on(2, GENERIC[0]), _on(1, GENERIC[1])]
    text, _ = _sel(history=history, chart_key="person-two-days", sky_changed=False, concrete=CONCRETE)
    assert text in GENERIC
    assert text not in (GENERIC[0], GENERIC[1])
    assert text != CONCRETE[0]


def test_sky_changed_concrete_in_the_window_does_not_lead():
    history = [_on(3, CONCRETE[0]), _on(1, GENERIC[1])]
    text, _ = _sel(history=history, chart_key="person-concrete-window", sky_changed=True, concrete=CONCRETE)
    assert text != CONCRETE[0]
    assert text != GENERIC[1]
    assert text in GENERIC


def test_exhausted_catalog_uses_least_recent_and_never_yesterday():
    history = [_on(14 - i, GENERIC[i]) for i in range(14)]
    for changed in (False, True):
        text, _ = _sel(
            history=history,
            chart_key="person-exhausted",
            sky_changed=changed,
            concrete=(GENERIC[13], "today.spaceMicro.nature"),
        )
        assert text == GENERIC[0]
        assert text != GENERIC[13]


def test_personal_window_wins_over_cross_account_avoid():
    # The only line other accounts have not seen is already in this person's window.
    history = [_on(3, GENERIC[13])]
    text, _ = _sel(
        history=history,
        chart_key="person-personal-wins",
        avoid_texts=GENERIC[:13],
        avoid_today_texts=GENERIC[:13],
        sky_changed=True,
        concrete=None,
    )
    assert text != GENERIC[13]
    assert text in GENERIC[:13]


def test_word_cap_holds_for_windowed_picks():
    from app.checkin.rules import MAIN_ACTION_MAX_WORDS, _word_count

    history = [_on(1, GENERIC[0])]
    text, _ = _sel(history=history, chart_key="person-cap", sky_changed=False)
    assert _word_count(text) <= MAIN_ACTION_MAX_WORDS


def test_concrete_action_leads_even_when_another_account_has_it_today():
    """The Space micro does not lead, even when another account has that same line today."""
    nature = ("Walk outdoors briefly before screens pile up.", "today.spaceMicro.nature")
    history = [_on(14 - i, GENERIC[i]) for i in range(14)]
    text, key = _sel(
        history=history,
        chart_key="ref",
        avoid_texts=[nature[0]],
        avoid_today_texts=[nature[0]],
        sky_changed=True,
        concrete=nature,
    )
    assert text == GENERIC[0]
    assert key.startswith("today.move.Generator.charged.")
    assert text != nature[0]
