"""Digestion, Perspective, and Motivation from exact longitudes.

Environment names and the Obama Workshops check stay as they are. No fifth
Inner Vision or Cognition field.
"""
from __future__ import annotations

import copy
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.hd.chart import calculate_chart, present_chart
from app.hd.environment import ENVIRONMENT_BY_COLOR
from app.hd.mandala import COLOR_SPAN, TONE_SPAN, gate_line_start_longitude, longitude_to_color_tone
from app.hd.variables import (
    DIGESTION_BY_COLOR,
    MOTIVATION_BY_COLOR,
    PERSPECTIVE_BY_COLOR,
    VARIABLE_KEYS,
    variables_for_chart,
    variables_from_longitudes,
    with_variables,
)

LOCKED = {
    "digestion": ["Appetite", "Taste", "Thirst", "Touch", "Sound", "Light"],
    "perspective": ["Personal", "Possibility", "Power", "Wanting", "Probability", "Communion"],
    "motivation": ["Fear", "Hope", "Desire", "Need", "Guilt", "Innocence"],
}


def _lon(gate: int, line: int, color: int, tone: int) -> float:
    return gate_line_start_longitude(gate, line) + (color - 1) * COLOR_SPAN + (tone - 0.5) * TONE_SPAN


def test_locked_english_names_and_no_fifth_field():
    assert list(DIGESTION_BY_COLOR.values()) == LOCKED["digestion"]
    assert list(PERSPECTIVE_BY_COLOR.values()) == LOCKED["perspective"]
    assert list(MOTIVATION_BY_COLOR.values()) == LOCKED["motivation"]
    assert "Kitchens" not in DIGESTION_BY_COLOR.values()
    assert ENVIRONMENT_BY_COLOR[3] == "Workshops"
    assert "cognition" not in VARIABLE_KEYS
    assert "inner_vision" not in VARIABLE_KEYS
    assert len(VARIABLE_KEYS) == 12


@pytest.mark.parametrize("color", range(1, 7))
@pytest.mark.parametrize("tone", (1, 3, 4, 6))
def test_color_tone_combinations_including_left_and_right(color, tone):
    design_sun = _lon(41, 1, color, tone)
    personality_sun = _lon(12, 4, (color % 6) + 1, 7 - tone)
    north = _lon(59, 2, color, tone)
    fields = variables_from_longitudes(
        design_sun=design_sun,
        personality_sun=personality_sun,
        personality_north=north,
        personality_south=north + 180.0,
    )
    assert fields["digestion"] == DIGESTION_BY_COLOR[color]
    assert fields["digestion_color"] == color
    assert fields["digestion_tone"] == tone
    assert fields["digestion_orientation"] == ("left" if tone <= 3 else "right")
    motivation_color = (color % 6) + 1
    assert fields["motivation"] == MOTIVATION_BY_COLOR[motivation_color]
    assert fields["motivation_orientation"] == ("left" if (7 - tone) <= 3 else "right")
    assert fields["perspective"] == PERSPECTIVE_BY_COLOR[color]
    assert fields["perspective_orientation"] == fields["digestion_orientation"]
    assert longitude_to_color_tone(design_sun) == (color, tone)


def test_missing_longitude_omits_only_that_variable():
    north = _lon(10, 2, 2, 5)
    fields = variables_from_longitudes(
        design_sun=None,
        personality_sun=_lon(20, 3, 4, 2),
        personality_north=north,
        personality_south=north + 180.0,
    )
    assert "digestion" not in fields
    assert fields["motivation"] == "Need"
    assert fields["motivation_orientation"] == "left"
    assert fields["perspective"] == "Possibility"
    assert fields["perspective_orientation"] == "right"
    assert variables_from_longitudes() == {}


def test_personality_node_mismatch_omits_perspective_only():
    fields = variables_from_longitudes(
        design_sun=_lon(5, 1, 6, 1),
        personality_sun=_lon(8, 2, 1, 6),
        personality_north=10.0,
        personality_south=10.5,
    )
    assert fields["digestion"] == "Light"
    assert fields["motivation"] == "Fear"
    assert "perspective" not in fields


def test_environment_stays_workshops_and_new_variables_follow_exact_longitudes():
    chart = calculate_chart(1961, 8, 4, 19, 24, 0, lat=21.3069, lon=-157.8583)
    assert chart["environment"] == "Workshops"
    assert chart["environment_color"] == 3
    assert chart["environment_orientation"] == "left"
    design_sun = next(row for row in chart["design"] if row["planet"] == "Sun")["longitude"]
    personality_sun = next(row for row in chart["personality"] if row["planet"] == "Sun")["longitude"]
    north = next(row for row in chart["personality"] if row["planet"] == "North_Node")["longitude"]
    assert (chart["digestion_color"], chart["digestion_tone"]) == longitude_to_color_tone(design_sun)
    assert (chart["motivation_color"], chart["motivation_tone"]) == longitude_to_color_tone(personality_sun)
    assert (chart["perspective_color"], chart["perspective_tone"]) == longitude_to_color_tone(north)
    assert chart["digestion"] == DIGESTION_BY_COLOR[chart["digestion_color"]]
    assert chart["perspective"] == PERSPECTIVE_BY_COLOR[chart["perspective_color"]]
    assert chart["motivation"] == MOTIVATION_BY_COLOR[chart["motivation_color"]]
    assert "cognition" not in chart and "inner_vision" not in chart
    source = Path(__file__).resolve().parents[1].joinpath("app/hd/chart.py").read_text(encoding="utf-8")
    assert 'design_sun=design["Sun"].longitude' in source
    assert 'personality_sun=personality["Sun"].longitude' in source


def test_with_variables_read_time_matches_and_does_not_mutate():
    chart = calculate_chart(2001, 1, 1, 6, 30, 0, lat=51.5074, lon=-0.1278)
    legacy = {key: value for key, value in chart.items() if key not in VARIABLE_KEYS}
    before = copy.deepcopy(legacy)
    out = with_variables(legacy)
    assert legacy == before
    assert {key: out[key] for key in VARIABLE_KEYS} == {key: chart[key] for key in VARIABLE_KEYS}
    # A stale stored name never wins.
    assert with_variables(dict(legacy, digestion="Kitchens"))["digestion"] == chart["digestion"]
    no_sun = dict(legacy, design=[row for row in legacy["design"] if row["planet"] != "Sun"])
    assert "digestion" not in with_variables(no_sun)
    assert "motivation" in with_variables(no_sun)
    assert with_variables(None) is None
    presented = present_chart(legacy)
    assert presented["environment"] == chart["environment"]
    assert presented["digestion"] == chart["digestion"]
    assert presented["incarnation_cross"]["key"] == chart["incarnation_cross"]["key"]
