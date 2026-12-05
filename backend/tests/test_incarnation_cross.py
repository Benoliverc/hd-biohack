"""Incarnation Cross: profile angle plus the four Sun and Earth gates.

Invented charts cover Right Angle, Juxtaposition, and Left Angle. A real-date
sweep checks that calculated charts land in the 192-name table and stay stable.
"""
from __future__ import annotations

import copy
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.hd.chart import calculate_chart, present_chart
from app.hd.incarnation_cross import (
    CATALOG,
    INCARNATION_CROSS_KEY,
    LEFT_ANGLE_PROFILES,
    JUXTAPOSITION_PROFILES,
    RIGHT_ANGLE_PROFILES,
    angle_key_from_profile,
    incarnation_cross_for_chart,
    with_incarnation_cross,
)
from app.hd.mandala import MANDALA_GATE_ORDER

OPPOSITE = {
    gate: MANDALA_GATE_ORDER[(index + 32) % 64]
    for index, gate in enumerate(MANDALA_GATE_ORDER)
}


def _chart(profile: str, p_sun: int, p_earth: int, d_sun: int, d_earth: int, p_line: int = 1, d_line: int = 3):
    def row(planet: str, gate: int, line: int):
        return {"planet": planet, "gate": gate, "line": line}

    return {
        "profile": profile,
        "personality": [row("Sun", p_sun, p_line), row("Earth", p_earth, p_line)],
        "design": [row("Sun", d_sun, d_line), row("Earth", d_earth, d_line)],
    }


def test_catalog_has_every_cross_once():
    assert len(CATALOG) == 192
    angles = {key[0] for key in CATALOG}
    assert angles == {"right", "juxtaposition", "left"}
    suns = {key[1] for key in CATALOG}
    assert suns == set(range(1, 65))
    for angle in angles:
        assert sum(1 for key in CATALOG if key[0] == angle) == 64
    for key, row in CATALOG.items():
        angle, p_sun, p_earth, d_sun, d_earth = key
        assert OPPOSITE[p_sun] == p_earth
        assert OPPOSITE[d_sun] == d_earth
        assert row["key"] == f"{angle}:{p_sun}/{p_earth}|{d_sun}/{d_earth}"
        assert row["angle"] in {"Right Angle", "Juxtaposition", "Left Angle"}
        assert "Cross of " in row["name"]


@pytest.mark.parametrize(
    "profile, angle",
    [(profile, "right") for profile in sorted(RIGHT_ANGLE_PROFILES)]
    + [(profile, "juxtaposition") for profile in sorted(JUXTAPOSITION_PROFILES)]
    + [(profile, "left") for profile in sorted(LEFT_ANGLE_PROFILES)],
)
def test_every_profile_maps_to_one_angle(profile, angle):
    assert angle_key_from_profile(profile) == angle


def test_unknown_profile_has_no_angle():
    assert angle_key_from_profile("9/9") is None
    assert angle_key_from_profile(None) is None


def test_right_angle_juxtaposition_and_left_angle_invented_charts():
    right = incarnation_cross_for_chart(_chart("1/3", 1, 2, 7, 13, p_line=1, d_line=3))
    assert right["angle"] == "Right Angle"
    assert right["name"] == "Right Angle Cross of the Sphinx"
    assert right["shorthand"] == "1/2 | 7/13"
    assert right["personality_sun"] == {"gate": 1, "line": 1}
    assert right["design_earth"] == {"gate": 13, "line": 3}
    assert right["key"] == "right:1/2|7/13"

    fixed = incarnation_cross_for_chart(_chart("4/1", 1, 2, 4, 49, p_line=4, d_line=1))
    assert fixed["angle"] == "Juxtaposition"
    assert fixed["name"] == "Juxtaposition Cross of Self-Expression"
    assert fixed["shorthand"] == "1/2 | 4/49"

    left = incarnation_cross_for_chart(_chart("5/1", 12, 11, 25, 46, p_line=5, d_line=1))
    assert left["angle"] == "Left Angle"
    assert left["name"] == "Left Angle Cross of Education"
    assert left["shorthand"] == "12/11 | 25/46"
    assert left["key"] == "left:12/11|25/46"


def test_gates_that_do_not_match_the_angle_are_omitted():
    # Left Angle geometry with a Right Angle profile is not that cross.
    assert incarnation_cross_for_chart(_chart("1/3", 12, 11, 25, 46)) is None
    assert incarnation_cross_for_chart(_chart("4/1", 1, 2, 7, 13)) is None
    broken = _chart("5/1", 12, 11, 25, 46)
    broken["design"][1]["line"] = 0
    assert incarnation_cross_for_chart(broken) is None
    assert incarnation_cross_for_chart({"profile": "5/1"}) is None


def test_with_incarnation_cross_does_not_mutate_and_replaces_a_stale_name():
    raw = _chart("6/2", 13, 7, 43, 23, p_line=6, d_line=2)
    raw["incarnation_cross"] = {"name": "Not a cross"}
    before = copy.deepcopy(raw)
    out = with_incarnation_cross(raw)
    assert raw == before
    assert out["incarnation_cross"]["name"] == "Left Angle Cross of Masks"
    assert with_incarnation_cross(None) is None
    assert INCARNATION_CROSS_KEY not in with_incarnation_cross(_chart("1/3", 12, 11, 25, 46))


def test_calculate_chart_is_stable_and_read_time_matches():
    first = calculate_chart(1990, 5, 15, 12, 0, 0, lat=22.3193, lon=114.1694)
    second = calculate_chart(1990, 5, 15, 12, 0, 0, lat=22.3193, lon=114.1694)
    assert first["incarnation_cross"] == second["incarnation_cross"]
    assert first["incarnation_cross"]["angle"] == "Left Angle"
    stripped = {k: v for k, v in first.items() if k != "incarnation_cross"}
    assert present_chart(stripped)["incarnation_cross"] == first["incarnation_cross"]


def test_real_dates_cover_all_three_angles_and_miss_nothing():
    seen = set()
    day = date(1975, 1, 1)
    end = date(1982, 1, 1)
    while day < end:
        for hour in (8, 20):
            chart = calculate_chart(day.year, day.month, day.day, hour, 0, 0, lat=51.5, lon=-0.12)
            cross = chart["incarnation_cross"]
            seen.add(cross["angle"])
            assert (cross["key"], cross["name"]) == (
                CATALOG[(
                    angle_key_from_profile(chart["profile"]),
                    cross["personality_sun"]["gate"],
                    cross["personality_earth"]["gate"],
                    cross["design_sun"]["gate"],
                    cross["design_earth"]["gate"],
                )]["key"],
                CATALOG[(
                    angle_key_from_profile(chart["profile"]),
                    cross["personality_sun"]["gate"],
                    cross["personality_earth"]["gate"],
                    cross["design_sun"]["gate"],
                    cross["design_earth"]["gate"],
                )]["name"],
            )
        day += timedelta(days=11)
    assert seen == {"Right Angle", "Juxtaposition", "Left Angle"}
