"""Regression guard: empty cupboard must stay 100% habit-first across all 5 HD Types."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.biohack.rules import build_protocol
from app.checkin import derive_today_indication


BANNED_TOKENS = (
    "(consider adding)",
    "b-complex",
    "vitamin d",
    "coq10",
    "l-theanine",
    "magnesium",
    "zinc",
    "omega-3",
)

TYPES = [
    {
        "type": "Generator",
        "strategy": "To Respond",
        "authority": "Sacral",
        "defined_centers": ["Sacral", "Root"],
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    },
    {
        "type": "Manifesting Generator",
        "strategy": "To Respond then inform",
        "authority": "Emotional",
        "defined_centers": ["Sacral", "Solar_Plexus", "Throat", "G"],
        "undefined_centers": ["Head", "Ajna", "Heart", "Root", "Spleen"],
    },
    {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "authority": "Splenic",
        "defined_centers": ["Spleen", "G", "Throat"],
        "undefined_centers": ["Head", "Ajna", "Heart", "Solar_Plexus", "Sacral", "Root"],
    },
    {
        "type": "Manifestor",
        "strategy": "To Inform",
        "authority": "Ego",
        "defined_centers": ["Heart", "Throat", "Root"],
        "undefined_centers": ["Head", "Ajna", "G", "Solar_Plexus", "Sacral", "Spleen"],
    },
    {
        "type": "Reflector",
        "strategy": "Wait a Lunar Cycle",
        "authority": "Lunar",
        "defined_centers": [],
        "undefined_centers": [
            "Head",
            "Ajna",
            "Throat",
            "G",
            "Heart",
            "Solar_Plexus",
            "Sacral",
            "Spleen",
            "Root",
        ],
    },
]

OVERLAYS = [
    {
        "newly_defined_centers": ["Head", "Ajna"],
        "bridged_channels": [{"gates": [4, 63], "name": "Logic", "centers": ["Head", "Ajna"]}],
    },
    {
        "newly_defined_centers": ["Spleen"],
        "bridged_channels": [{"gates": [28, 38], "name": "Struggle", "centers": ["Spleen", "Root"]}],
    },
    {
        "newly_defined_centers": ["Root"],
        "bridged_channels": [{"gates": [9, 52], "name": "Concentration", "centers": ["Sacral", "Root"]}],
    },
    {
        "newly_defined_centers": ["Solar_Plexus"],
        "bridged_channels": [{"gates": [30, 41], "name": "Recognition", "centers": ["Solar_Plexus", "Root"]}],
    },
    {
        "newly_defined_centers": ["Heart"],
        "bridged_channels": [{"gates": [21, 45], "name": "Money", "centers": ["Heart", "Throat"]}],
    },
    {
        "newly_defined_centers": [],
        "bridged_channels": [],
    },
]


def _assert_habit_only(proto: dict, label: str, *, expect_empty_kit: bool = True) -> None:
    for slot in ("morning", "midday", "evening"):
        lead = proto["daily_plan"][slot][0]
        assert lead.get("in_inventory") is False, f"{label} {slot} in_inventory: {lead}"
        item_lower = str(lead.get("item") or "").lower()
        for tok in BANNED_TOKENS:
            assert tok not in item_lower, f"{label} {slot} leaked supplement {tok!r}: {lead}"
    if expect_empty_kit:
        assert proto.get("kit_fact") is None, f"{label} expected null kit_fact"
        assert proto.get("kit_fact_cta"), f"{label} expected kit_fact_cta"
    else:
        assert proto.get("kit_fact") is not None, f"{label} expected kit_fact to stay owned"
    kit_items = " ".join(str(x.get("item") or "").lower() for x in proto["daily_plan"]["baseline_kit"])
    for default_word in ("daylight", "caffeine", "magnesium"):
        assert default_word in kit_items, f"{label} baseline_kit missing {default_word}"


def test_empty_cupboard_all_types_and_overlays():
    for natal_base in TYPES:
        natal = {**natal_base, "activated_gates": [48, 57], "hanging_gates": [], "channels": []}
        for idx, overlay in enumerate(OVERLAYS):
            ind = derive_today_indication(natal, {}, overlay)
            proto = build_protocol(natal, overlay, [], indication=ind, transit={})
            _assert_habit_only(proto, f"{natal['type']}/overlay-{idx}/empty")
    print("PASS: empty cupboard stays habit-first across all 5 Types and 6 overlays")


def test_all_owned_skipped_stays_habit_only():
    natal = {**TYPES[2], "activated_gates": [48, 57], "hanging_gates": [], "channels": []}
    overlay = OVERLAYS[0]
    ind = derive_today_indication(natal, {}, overlay)
    proto = build_protocol(
        natal,
        overlay,
        ["B-Complex", "Magnesium Glycinate"],
        indication=ind,
        transit={},
        skip_timed_lead_names={"b-complex", "magnesium glycinate"},
    )
    _assert_habit_only(proto, "Projector/all-skipped", expect_empty_kit=False)
    print("PASS: all owned items skipped stays habit-first")


if __name__ == "__main__":
    test_empty_cupboard_all_types_and_overlays()
    test_all_owned_skipped_stays_habit_only()
    print("ALL empty-cupboard tests passed")
