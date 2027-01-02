"""Unit tests for separating fast daily transit weather from slow seasonal transits."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.checkin.derive import derive_today_indication
from app.checkin.prescription import build_prescription
from app.hd.chart import overlay_transits


def _projector_natal(**kwargs):
    base = {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "defined_centers": ["Ajna"],
        "undefined_centers": [
            "Head", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root",
        ],
        "activated_gates": [10, 6, 28],
        "hanging_gates": [
            {"held": 10, "missing": 20, "channel": "Awakening"},
            {"held": 6, "missing": 59, "channel": "Intimacy"},
            {"held": 28, "missing": 38, "channel": "Struggle"},
        ],
        "channels": [],
    }
    base.update(kwargs)
    return base


def _transit_from_pairs(pairs: list[tuple[str, int, int]]) -> dict:
    activations = [
        {"planet": planet, "gate": gate, "line": line, "label": f"{gate}.{line}", "color": "transit"}
        for planet, gate, line in pairs
    ]
    sun = next((a for a in activations if a["planet"] == "Sun"), {"planet": "Sun", "gate": 1, "line": 1, "label": "1.1"})
    earth = next((a for a in activations if a["planet"] == "Earth"), {"planet": "Earth", "gate": 2, "line": 1, "label": "2.1"})
    return {
        "activations": activations,
        "activated_gates": sorted({a["gate"] for a in activations}),
        "sun_earth": {"sun": sun, "earth": earth},
    }


def _pace_by_gates(overlay: dict) -> dict[tuple[int, ...], str]:
    return {tuple(sorted(c["gates"])): c["pace"] for c in overlay["bridged_channels"]}


def test_overlay_tags_fast_vs_slow_bridges():
    natal = _projector_natal()
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Saturn", 20, 3),  # slow -> Awakening (10-20)
        ("Mars", 59, 2),    # fast -> Intimacy (6-59)
    ])
    overlay = overlay_transits(natal, transit)
    paces = _pace_by_gates(overlay)
    assert paces[(10, 20)] == "season"
    assert paces[(6, 59)] == "daily"
    assert "Sacral" in overlay["daily_newly_defined_centers"]
    assert "Throat" not in overlay["daily_newly_defined_centers"]
    assert "G" not in overlay["daily_newly_defined_centers"]
    assert "Throat" in overlay["newly_defined_centers"]


def test_slow_only_projector_is_low_and_generator_is_steady():
    natal = _projector_natal()
    # Slow Jupiter holds 59 (Sacral) and slow Saturn holds 20 (G-Throat).
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Jupiter", 59, 4),
        ("Saturn", 20, 2),
    ])
    overlay = overlay_transits(natal, transit)
    assert overlay["daily_newly_defined_centers"] == []
    assert all(c["pace"] == "season" for c in overlay["bridged_channels"])
    ind = derive_today_indication(natal, transit, overlay)
    assert ind["energy_level"] == 2
    assert ind["energy_label"] == "Low"
    assert ind["moment"] == "quiet_sky"
    assert any(d["key"] == "today.driver.seasonalBackdropOnly" for d in ind["driver_parts"])
    assert "borrowed" not in ind["main_action_why"].lower()
    proto = build_prescription(
        natal=natal,
        transit=transit,
        overlay=overlay,
        energy_level=ind["energy_level"],
        energy_label=ind["energy_label"],
        preferred_space=ind["preferred_space"],
        day_key="2027-01-02",
    )
    assert proto["moment"] == "quiet_sky"

    gen_natal = _projector_natal(
        type="Generator",
        strategy="To Respond",
        defined_centers=["Sacral", "Root"],
        undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    gen_ov = overlay_transits(gen_natal, transit)
    gen_ind = derive_today_indication(gen_natal, transit, gen_ov)
    assert gen_ind["energy_level"] == 3
    assert gen_ind["energy_label"] == "Steady"
    assert any(d["key"] == "today.driver.seasonalBackdropOnly" for d in gen_ind["driver_parts"])


def test_truly_empty_projector_stays_low():
    natal = _projector_natal()
    transit = _transit_from_pairs([("Sun", 1, 1), ("Earth", 2, 1)])
    overlay = overlay_transits(natal, transit)
    assert overlay["bridged_channels"] == []
    ind = derive_today_indication(natal, transit, overlay)
    assert ind["energy_level"] == 2
    assert ind["energy_label"] == "Low"


def test_slow_sacral_plus_fast_mars_sacral_is_charged():
    natal = _projector_natal()
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Saturn", 20, 2),
        ("Mars", 59, 1),
    ])
    overlay = overlay_transits(natal, transit)
    ind = derive_today_indication(natal, transit, overlay)
    assert ind["energy_level"] == 4
    assert ind["energy_label"] == "Charged"
    assert ind["moment"] == "borrowed_fuel"


def test_slow_sacral_plus_fast_moon_root_is_drained():
    natal = _projector_natal()
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Jupiter", 59, 4),  # slow Sacral must NOT mask fast Root pressure
        ("Moon", 38, 2),     # fast Root -> Struggle (28-38)
    ])
    overlay = overlay_transits(natal, transit)
    assert overlay["daily_newly_defined_centers"] == ["Root", "Spleen"]
    ind = derive_today_indication(natal, transit, overlay)
    assert ind["energy_level"] == 1
    assert ind["energy_label"] == "Drained"
    assert ind["moment"] == "recover"


def test_slow_and_fast_conjunction_stays_season():
    natal = _projector_natal()
    # Both Saturn (slow) and Mars (fast) sit on Gate 59; Saturn alone completes 6-59.
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Saturn", 59, 3),
        ("Mars", 59, 4),
    ])
    overlay = overlay_transits(natal, transit)
    paces = _pace_by_gates(overlay)
    assert paces[(6, 59)] == "season"
    assert overlay["daily_newly_defined_centers"] == []


def test_slow_and_fast_transit_transit_is_daily():
    natal = _projector_natal(activated_gates=[], hanging_gates=[])
    # Neither gate is natal: Pluto holds 57 (slow), Moon holds 34 (fast) -> Power (34-57).
    transit = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Pluto", 57, 2),
        ("Moon", 34, 5),
    ])
    overlay = overlay_transits(natal, transit)
    paces = _pace_by_gates(overlay)
    assert paces[(34, 57)] == "daily"
    assert "Sacral" in overlay["daily_newly_defined_centers"]


def test_retrograde_over_21d_demoted_to_season():
    from datetime import date
    from zoneinfo import ZoneInfo
    from app.hd.bridged_windows import annotate_bridged_channel_windows

    hk = ZoneInfo("Asia/Hong_Kong")
    # Defined Root + SP Projector with hanging Gate 37 (Community 37-40 -> Heart).
    natal = _projector_natal(
        defined_centers=["Root", "Solar_Plexus"],
        undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Spleen"],
        activated_gates=[19, 49, 37],
        channels=[{"gates": [19, 49], "name": "Synthesis", "centers": ["Root", "Solar_Plexus"]}],
        hanging_gates=[{"held": 37, "missing": 40, "channel": "Community"}],
    )
    today = date(2027, 1, 2)
    win_start = date(2026, 12, 13)
    win_end = date(2027, 2, 6)  # 56 days inclusive (>21d)

    def calc_transit(when):
        local = when.astimezone(hk)
        d = date(local.year, local.month, local.day)
        pairs = [("Sun", 1, 1), ("Earth", 2, 1)]
        if win_start <= d <= win_end:
            pairs.append(("Mars", 40, 2))
        return _transit_from_pairs(pairs)

    today_tr = _transit_from_pairs([("Sun", 1, 1), ("Earth", 2, 1), ("Mars", 40, 2)])
    overlay = overlay_transits(natal, today_tr)
    assert overlay["bridged_channels"][0]["pace"] == "daily"
    assert "Heart" in overlay["daily_newly_defined_centers"]

    annotate_bridged_channel_windows(
        natal,
        overlay,
        today,
        "Asia/Hong_Kong",
        calc_transit=calc_transit,
        calc_overlay=overlay_transits,
    )
    row = overlay["bridged_channels"][0]
    assert row["window_start"] == "2026-12-13"
    assert row["window_end"] == "2027-02-06"
    assert row["pace"] == "season"
    assert "Heart" not in overlay["daily_newly_defined_centers"]

    ind = derive_today_indication(natal, today_tr, overlay, day=today)
    assert ind["energy_level"] == 2
    assert ind["energy_label"] == "Low"
    assert ind["preferred_space"] == "alone"


def test_short_fast_window_21d_stays_daily():
    from datetime import date
    from zoneinfo import ZoneInfo
    from app.hd.bridged_windows import annotate_bridged_channel_windows

    hk = ZoneInfo("Asia/Hong_Kong")
    natal = _projector_natal(
        defined_centers=["Root", "Solar_Plexus"],
        undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Spleen"],
        activated_gates=[19, 49, 37],
        channels=[{"gates": [19, 49], "name": "Synthesis", "centers": ["Root", "Solar_Plexus"]}],
        hanging_gates=[{"held": 37, "missing": 40, "channel": "Community"}],
    )
    today = date(2027, 1, 2)
    win_start = date(2026, 12, 23)
    win_end = date(2027, 1, 12)  # exact 21 days inclusive (<=21d stays daily)

    def calc_transit(when):
        local = when.astimezone(hk)
        d = date(local.year, local.month, local.day)
        pairs = [("Sun", 1, 1), ("Earth", 2, 1)]
        if win_start <= d <= win_end:
            pairs.append(("Mars", 40, 2))
        return _transit_from_pairs(pairs)

    today_tr = _transit_from_pairs([("Sun", 1, 1), ("Earth", 2, 1), ("Mars", 40, 2)])
    overlay = overlay_transits(natal, today_tr)
    annotate_bridged_channel_windows(
        natal,
        overlay,
        today,
        "Asia/Hong_Kong",
        calc_transit=calc_transit,
        calc_overlay=overlay_transits,
    )
    row = overlay["bridged_channels"][0]
    assert row["pace"] == "daily"
    assert "Heart" in overlay["daily_newly_defined_centers"]


def test_tuned_hyper_sacral_heart_and_three_motors():
    # Defined Root + SP Projector: fast Sacral + Heart -> Hyper (5) + surplus
    natal = _projector_natal(
        defined_centers=["Root", "Solar_Plexus"],
        undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Sacral", "Spleen"],
        activated_gates=[19, 49, 6, 37],
        channels=[{"gates": [19, 49], "name": "Synthesis", "centers": ["Root", "Solar_Plexus"]}],
        hanging_gates=[
            {"held": 6, "missing": 59, "channel": "Intimacy"},
            {"held": 37, "missing": 40, "channel": "Community"},
        ],
    )
    tr_sh = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Moon", 59, 2),
        ("Mars", 40, 3),
    ])
    ov_sh = overlay_transits(natal, tr_sh)
    ind_sh = derive_today_indication(natal, tr_sh, ov_sh)
    assert ind_sh["energy_level"] == 5
    assert ind_sh["energy_label"] == "Hyper"
    assert ind_sh["moment"] == "surplus"
    assert any(d["key"] == "today.driver.tempSacralHeart" for d in ind_sh["driver_parts"])

    # Defined Root + SP + Sacral Generator: 3 fast motor bridges -> Hyper (5) + surplus
    gen = _projector_natal(
        type="Generator",
        strategy="To Respond",
        defined_centers=["Root", "Solar_Plexus", "Sacral"],
        undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Spleen"],
        activated_gates=[19, 49, 5, 15, 39, 55, 42, 53],
        channels=[
            {"gates": [19, 49], "name": "Synthesis", "centers": ["Root", "Solar_Plexus"]},
            {"gates": [5, 15], "name": "Rhythm", "centers": ["Sacral", "G"]},
        ],
        hanging_gates=[],
    )
    tr_3m = _transit_from_pairs([
        ("Sun", 1, 1),
        ("Earth", 2, 1),
        ("Moon", 30, 1),     # 30-41 (SP-Root) via fast+fast or natal+fast below
    ])
    # Use 3 explicit fast daily motor bridges on defined-Root chart via overlay fixture
    ov_3m = {
        "daily_newly_defined_centers": [],
        "newly_defined_centers": [],
        "bridged_channels": [
            {"gates": [3, 60], "name": "Mutation", "centers": ["Sacral", "Root"], "pace": "daily"},
            {"gates": [39, 55], "name": "Emoting", "centers": ["Root", "Solar_Plexus"], "pace": "daily"},
            {"gates": [42, 53], "name": "Maturation", "centers": ["Sacral", "Root"], "pace": "daily"},
        ],
    }
    ind_3m = derive_today_indication(gen, tr_3m, ov_3m)
    assert ind_3m["energy_level"] == 5
    assert ind_3m["energy_label"] == "Hyper"
    assert ind_3m["moment"] == "surplus"
    assert any(d["key"] == "today.driver.threeMotorBridges" for d in ind_3m["driver_parts"])


if __name__ == "__main__":
    test_overlay_tags_fast_vs_slow_bridges()
    test_slow_only_projector_is_low_and_generator_is_steady()
    test_truly_empty_projector_stays_low()
    test_slow_sacral_plus_fast_mars_sacral_is_charged()
    test_slow_sacral_plus_fast_moon_root_is_drained()
    test_slow_and_fast_conjunction_stays_season()
    test_slow_and_fast_transit_transit_is_daily()
    test_retrograde_over_21d_demoted_to_season()
    test_short_fast_window_21d_stays_daily()
    test_tuned_hyper_sacral_heart_and_three_motors()
    print("ALL today weather vs season backend tests passed")
