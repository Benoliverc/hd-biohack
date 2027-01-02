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


def test_slow_only_projector_is_steady_and_quiet_sky():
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
    assert ind["energy_level"] == 3
    assert ind["energy_label"] == "Steady"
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


if __name__ == "__main__":
    test_overlay_tags_fast_vs_slow_bridges()
    test_slow_only_projector_is_steady_and_quiet_sky()
    test_truly_empty_projector_stays_low()
    test_slow_sacral_plus_fast_mars_sacral_is_charged()
    test_slow_sacral_plus_fast_moon_root_is_drained()
    test_slow_and_fast_conjunction_stays_season()
    test_slow_and_fast_transit_transit_is_daily()
    print("ALL today weather vs season backend tests passed")
