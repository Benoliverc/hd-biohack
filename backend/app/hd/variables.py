"""The three Variables that sit beside the already shipped Environment.

Digestion is the Color of the Design Sun.
Perspective is the Color of the Personality Nodes.
Motivation is the Color of the Personality Sun.

Left or right is the Tone of that same body: tones 1-3 left, 4-6 right.
Names stay the locked English words in every locale. Color and Tone come from
exact longitudes via longitude_to_color_tone, not from rounded gate copies.
A missing longitude omits only that variable. This module does not emit a
fifth Inner Vision or Cognition field, and it does not rename Environment.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Mapping

from .mandala import longitude_to_color_tone

_NAMES_PATH = Path(__file__).with_name("variable_names.json")
_NAMES: dict[str, list[str]] = json.loads(_NAMES_PATH.read_text(encoding="utf-8"))

DIGESTION_BY_COLOR: dict[int, str] = {i + 1: name for i, name in enumerate(_NAMES["digestion"])}
PERSPECTIVE_BY_COLOR: dict[int, str] = {i + 1: name for i, name in enumerate(_NAMES["perspective"])}
MOTIVATION_BY_COLOR: dict[int, str] = {i + 1: name for i, name in enumerate(_NAMES["motivation"])}

VARIABLE_FIELDS = ("digestion", "perspective", "motivation")


class PerspectiveNodeMismatch(ValueError):
    """Personality North and South Node disagree on Color/Tone."""


def _orientation(tone: int) -> str:
    return "left" if tone <= 3 else "right"


def _is_longitude(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _pack(field: str, names: Mapping[int, str], longitude: float) -> dict[str, Any]:
    color, tone = longitude_to_color_tone(longitude)
    return {
        field: names[color],
        f"{field}_color": color,
        f"{field}_tone": tone,
        f"{field}_orientation": _orientation(tone),
    }


_LEGACY_NODE_TOL_DEG = 2e-6


def _agreeing_node_color_tone(north: float, south: float) -> tuple[int, int]:
    nn = longitude_to_color_tone(north)
    sn = longitude_to_color_tone(south)
    if nn != sn:
        delta = abs(((south - north) % 360.0) - 180.0)
        if delta > _LEGACY_NODE_TOL_DEG:
            raise PerspectiveNodeMismatch(f"Personality nodes disagree: NN color/tone {nn} vs SN {sn}")
    return nn


def variables_from_longitudes(
    *,
    design_sun: Any = None,
    personality_sun: Any = None,
    personality_north: Any = None,
    personality_south: Any = None,
) -> dict[str, Any]:
    """Variable fields that can be derived. Missing longitudes are left out."""
    out: dict[str, Any] = {}
    if _is_longitude(design_sun):
        out.update(_pack("digestion", DIGESTION_BY_COLOR, float(design_sun)))
    if _is_longitude(personality_sun):
        out.update(_pack("motivation", MOTIVATION_BY_COLOR, float(personality_sun)))
    if _is_longitude(personality_north) and _is_longitude(personality_south):
        try:
            color, tone = _agreeing_node_color_tone(float(personality_north), float(personality_south))
        except PerspectiveNodeMismatch:
            return out
        out.update({
            "perspective": PERSPECTIVE_BY_COLOR[color],
            "perspective_color": color,
            "perspective_tone": tone,
            "perspective_orientation": _orientation(tone),
        })
    return out


def _planet_longitude(rows: Any, planet: str) -> float | None:
    if not isinstance(rows, list):
        return None
    for row in rows:
        if not isinstance(row, Mapping) or row.get("planet") != planet:
            continue
        lon = row.get("longitude")
        if lon is not None and _is_longitude(lon):
            return float(lon)
        return None
    return None


def variable_keys() -> tuple[str, ...]:
    keys: list[str] = []
    for field in VARIABLE_FIELDS:
        keys.extend((field, f"{field}_color", f"{field}_tone", f"{field}_orientation"))
    return tuple(keys)


VARIABLE_KEYS = variable_keys()


def variables_for_chart(chart: Mapping[str, Any] | None) -> dict[str, Any]:
    """Read-time derivation from stored longitudes. Omits a variable whose longitude is missing."""
    if not isinstance(chart, Mapping):
        return {}
    return variables_from_longitudes(
        design_sun=_planet_longitude(chart.get("design"), "Sun"),
        personality_sun=_planet_longitude(chart.get("personality"), "Sun"),
        personality_north=_planet_longitude(chart.get("personality"), "North_Node"),
        personality_south=_planet_longitude(chart.get("personality"), "South_Node"),
    )


def with_variables(chart: Any) -> Any:
    """Shallow copy enriched with Digestion, Perspective, and Motivation.

    Never mutates the stored JSON. A stale stored value never wins over the derived one.
    """
    if not isinstance(chart, Mapping):
        return chart
    out = {k: v for k, v in chart.items() if k not in VARIABLE_KEYS}
    out.update(variables_for_chart(chart))
    return out
