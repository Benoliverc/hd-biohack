"""Incarnation Cross: profile angle plus the four Sun and Earth gates.

The name comes from a fixed table of the 192 crosses (64 Personality Sun gates,
each with a Right Angle, a Juxtaposition, and a Left Angle). No sky claim and
no runtime language model. Earth gates are the mandala opposites of the Suns.
A chart whose gates are not in the table omits the field.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Mapping

_CATALOG_PATH = Path(__file__).with_name("incarnation_cross_catalog.json")

RIGHT_ANGLE_PROFILES = frozenset({"1/3", "1/4", "2/4", "2/5", "3/5", "3/6", "4/6"})
JUXTAPOSITION_PROFILES = frozenset({"4/1"})
LEFT_ANGLE_PROFILES = frozenset({"5/1", "5/2", "6/2", "6/3"})

ANGLE_LABELS = {
    "right": "Right Angle",
    "juxtaposition": "Juxtaposition",
    "left": "Left Angle",
}

INCARNATION_CROSS_KEY = "incarnation_cross"


def _load_catalog() -> dict[tuple[str, int, int, int, int], dict[str, Any]]:
    rows = json.loads(_CATALOG_PATH.read_text(encoding="utf-8"))
    catalog: dict[tuple[str, int, int, int, int], dict[str, Any]] = {}
    for row in rows:
        key = (
            row["angle_key"],
            int(row["personality_sun"]),
            int(row["personality_earth"]),
            int(row["design_sun"]),
            int(row["design_earth"]),
        )
        catalog[key] = row
    return catalog


CATALOG = _load_catalog()


def angle_key_from_profile(profile: str | None) -> str | None:
    if profile in RIGHT_ANGLE_PROFILES:
        return "right"
    if profile in JUXTAPOSITION_PROFILES:
        return "juxtaposition"
    if profile in LEFT_ANGLE_PROFILES:
        return "left"
    return None


def _planet(rows: Any, planet: str) -> Mapping[str, Any] | None:
    if not isinstance(rows, list):
        return None
    for row in rows:
        if isinstance(row, Mapping) and row.get("planet") == planet:
            return row
    return None


def _gate_line(row: Mapping[str, Any] | None) -> tuple[int, int] | None:
    if row is None:
        return None
    gate = row.get("gate")
    line = row.get("line")
    if isinstance(gate, bool) or isinstance(line, bool):
        return None
    if not isinstance(gate, int) or not isinstance(line, int):
        return None
    if not 1 <= gate <= 64 or not 1 <= line <= 6:
        return None
    return gate, line


def incarnation_cross_for_chart(chart: Mapping[str, Any] | None) -> dict[str, Any] | None:
    """Structured cross, or None when profile or the four gates cannot name one."""
    if not isinstance(chart, Mapping):
        return None
    angle_key = angle_key_from_profile(chart.get("profile") if isinstance(chart.get("profile"), str) else None)
    if angle_key is None:
        return None
    personality = _planet(chart.get("personality"), "Sun"), _planet(chart.get("personality"), "Earth")
    design = _planet(chart.get("design"), "Sun"), _planet(chart.get("design"), "Earth")
    parsed = [_gate_line(row) for row in (*personality, *design)]
    if any(item is None for item in parsed):
        return None
    (p_sun, p_sun_line), (p_earth, p_earth_line), (d_sun, d_sun_line), (d_earth, d_earth_line) = parsed  # type: ignore[misc]
    row = CATALOG.get((angle_key, p_sun, p_earth, d_sun, d_earth))
    if row is None:
        return None
    return {
        "key": row["key"],
        "name": row["name"],
        "angle": row["angle"],
        "personality_sun": {"gate": p_sun, "line": p_sun_line},
        "personality_earth": {"gate": p_earth, "line": p_earth_line},
        "design_sun": {"gate": d_sun, "line": d_sun_line},
        "design_earth": {"gate": d_earth, "line": d_earth_line},
        "shorthand": f"{p_sun}/{p_earth} | {d_sun}/{d_earth}",
    }


def with_incarnation_cross(chart: Any) -> Any:
    """Shallow copy enriched with the cross. Omits the key when it cannot be named.

    Never mutates the stored JSON. A stale stored cross never wins over the derived one.
    """
    if not isinstance(chart, Mapping):
        return chart
    out = {k: v for k, v in chart.items() if k != INCARNATION_CROSS_KEY}
    cross = incarnation_cross_for_chart(chart)
    if cross:
        out[INCARNATION_CROSS_KEY] = cross
    return out
