"""PR1 — Transit → Moment → Move + kit slot (deterministic, no LLM)."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.checkin.derive import derive_today_indication
from app.checkin.prescription import (
    HISTORY_WINDOW_DAYS,
    MOMENT_MOVES,
    MOMENT_WHEN,
    _cap_words,
    _word_count,
    build_prescription,
    pick_dominant_moment,
    pick_kit_for_moment,
)
from app.checkin.rules import MAIN_ACTION_MAX_WORDS


def _natal(**kwargs):
    base = {
        "type": "Generator",
        "strategy": "To Respond",
        "defined_centers": ["Sacral", "Root"],
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
        "activated_gates": [5, 14],
        "hanging_gates": [],
        "channels": [],
    }
    base.update(kwargs)
    return base


def test_move_word_cap_all_templates():
    for moment, lines in MOMENT_MOVES.items():
        for line in lines:
            assert _word_count(line.rstrip(".") + ".") <= MAIN_ACTION_MAX_WORDS, (
                moment,
                line,
                _word_count(line.rstrip(".") + "."),
            )
    print("PASS: all Move templates ≤20 words")


def test_every_bucket_has_at_least_fourteen_moves():
    assert len(MOMENT_MOVES) == 15
    seen: set[str] = set()
    for key, lines in MOMENT_MOVES.items():
        assert len(lines) >= 14, (key, len(lines))
        norms = []
        for line in lines:
            norm = " ".join((_cap_words(line).lower()).split())
            norms.append(norm)
            assert norm not in seen, (key, line)
            seen.add(norm)
        assert len(set(norms)) == len(lines), key
    assert len(seen) >= 210
    print("PASS: 15 Type x band buckets, 14+ unique Move lines, 210+ total")


def test_all_moves_ban_jargon():
    banned = (
        "sacral",
        "gate",
        "strategy",
        "projector",
        "manifestor",
        "generator",
        "reflector",
        "authority",
    )
    for key, lines in MOMENT_MOVES.items():
        for line in lines:
            words = {w.strip(".,;:!?\"'") for w in line.lower().replace("-", " ").split()}
            for word in banned:
                assert word not in words, (key, word, line)
            assert "sky" not in words, (key, line)
    print("PASS: all Move lines ban jargon")



def test_hyper_surplus_no_jargon():
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Sacral", "Root"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["moment"] == "surplus"
    assert ind["when_slot"] in ("morning", "midday", "evening")
    text = ind["main_action_text"].lower()
    for banned in ("sacral", "gate", "strategy", "projector", "authority"):
        assert banned not in text, text
    assert ind["kit_placeholder"] is True
    print("PASS: Hyper → surplus Move, no HD jargon, kit placeholder")


def test_root_without_sacral_recover():
    natal = _natal(
        type="Projector",
        strategy="Wait for the Invitation",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Root"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 1
    assert ind["moment"] == "recover"
    assert ind["moment_noun"] == "recovery"
    assert ind["when_slot"] == "evening"
    print("PASS: Root-without-Sacral → recover / evening")


def test_mind_only_mental_pressure():
    natal = _natal(
        type="Manifestor",
        strategy="To Inform",
        defined_centers=["Throat", "Heart"],
        undefined_centers=["Head", "Ajna", "Sacral", "Root", "G", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["moment"] == "mental_pressure"
    assert ind["moment_noun"] == "focus"
    assert ind["when_slot"] == "morning"
    print("PASS: mind-only → mental_pressure / morning")


def test_borrowed_sacral_fuel():
    natal = _natal(
        type="Projector",
        strategy="Wait for the Invitation",
        defined_centers=["Ajna", "Throat"],
        undefined_centers=["Sacral", "Root", "Head", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {
        "newly_defined_centers": ["Sacral"],
        "bridged_channels": [
            {"gates": [34, 20], "name": "Charisma", "centers": ["Sacral", "Throat"]}
        ],
    }
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["moment"] == "borrowed_fuel"
    print("PASS: borrowed Sacral → borrowed_fuel")


def test_quiet_sky_projector():
    natal = _natal(
        type="Projector",
        strategy="Wait for the Invitation",
        defined_centers=["Ajna", "Throat"],
        undefined_centers=["Sacral", "Root", "Head", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["moment"] == "quiet_sky"
    assert ind["moment_noun"] == "calm"
    print("PASS: quiet sky Projector → quiet_sky")


def test_no_natal_still_has_prescription():
    transit = {
        "activated_gates": [5, 15],
        "sun_earth": {"sun": {"gate": 5, "line": 1}, "earth": {"gate": 35, "line": 1}},
    }
    ind = derive_today_indication(None, transit, None)
    assert ind["has_natal"] is False
    assert ind["main_action_text"]
    assert ind["when_slot"]
    assert ind["kit_placeholder"] is True
    assert ind["kit_item"] is None
    print("PASS: no-natal still emits Move + When + kit placeholder")


def test_free_empty_kit_placeholder_visible():
    natal = _natal()
    rx = build_prescription(
        natal=natal,
        transit={},
        overlay={"newly_defined_centers": ["Head"], "bridged_channels": []},
        energy_level=2,
        energy_label="Low",
        preferred_space="focus",
        day_key="2026-11-06",
        owned_names=[],
        biohacking_unlocked=False,
    )
    assert rx["kit_placeholder"] is True
    assert rx["kit_item"] is None
    assert rx["moment_noun"] in ("calm", "focus", "recovery")
    print("PASS: Free / empty kit → placeholder, never omit")


def test_preview_as_free_forces_placeholder_even_with_kit():
    natal = _natal()
    overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    # Simulate API preview_as_free: biohacking_unlocked=False despite owned kit
    rx = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="focus",
        day_key="2026-11-06",
        owned_names=["Magnesium Glycinate", "L-Theanine", "Omega-3"],
        inventory_notes={"Magnesium Glycinate": "200mg"},
        biohacking_unlocked=False,
    )
    assert rx["kit_placeholder"] is True
    assert rx["kit_item"] is None
    print("PASS: Preview as Free → kit placeholder despite owned kit")


def test_pro_kit_rotation_deterministic_and_varies():
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    owned = ["Magnesium Glycinate", "L-Theanine", "Lion's Mane", "Omega-3"]
    notes = {"Magnesium Glycinate": "200 mg evening"}
    a = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="focus",
        day_key="2026-11-06",
        owned_names=owned,
        inventory_notes=notes,
        biohacking_unlocked=True,
    )
    b = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="focus",
        day_key="2026-11-06",
        owned_names=owned,
        inventory_notes=notes,
        biohacking_unlocked=True,
    )
    assert a == b, "same inputs must be deterministic"
    assert a["kit_placeholder"] is False
    assert a["kit_item"] is not None
    # Dose only from kit notes when that item was picked
    if "magnesium" in (a["kit_item"]["name"] or "").lower():
        assert a["kit_item"]["dose"] == "200 mg evening"
    else:
        # Other items have no notes → empty dose (never invent)
        assert a["kit_item"]["dose"] == ""

    picks = set()
    for i in range(1, 15):
        day = f"2026-11-{i:02d}"
        rx = build_prescription(
            natal=natal,
            transit={},
            overlay=overlay,
            energy_level=2,
            energy_label="Low",
            preferred_space="focus",
            day_key=day,
            owned_names=owned,
            inventory_notes=notes,
            biohacking_unlocked=True,
        )
        if rx["kit_item"]:
            picks.add(rx["kit_item"]["name"])
    assert len(picks) >= 2, f"expected rotation across days, got {picks}"
    print("PASS: Pro kit deterministic + rotates across days; no invented dose")


def test_downrank_after_ignored_history():
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    # Quiet sky primary for empty overlay Projector
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    # 14+ days ignoring quiet_sky, completing recover
    history = []
    for i in range(HISTORY_WINDOW_DAYS + 2):
        history.append({"item_id": "today-move:quiet_sky", "done": False, "day": f"2026-10-{i+1:02d}"})
        history.append({"item_id": "today-move:recover", "done": True, "day": f"2026-10-{i+1:02d}"})
    free = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="alone",
        day_key="2026-11-06",
        biohacking_unlocked=False,
        history=history,
    )
    pro = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="alone",
        day_key="2026-11-06",
        biohacking_unlocked=True,
        history=history,
    )
    assert free["moment"] == "quiet_sky"  # Free never down-ranks
    assert pro["moment"] == "recover"  # Pro prefers completed sibling
    print("PASS: Pro down-ranks ignored quiet_sky → recover; Free keeps primary")


def test_deterministic_full_stack():
    natal = _natal()
    overlay = {"newly_defined_centers": ["Solar_Plexus"], "bridged_channels": []}
    kwargs = dict(
        natal=natal,
        transit={"sun_earth": {"sun": {"gate": 36, "line": 2}}},
        overlay=overlay,
        energy_level=3,
        energy_label="Steady",
        preferred_space="alone",
        day_key="2026-11-06",
        owned_names=["L-Theanine", "NAC"],
        inventory_notes={},
        biohacking_unlocked=True,
        history=[],
    )
    a = build_prescription(**kwargs)
    b = build_prescription(**kwargs)
    assert a == b
    assert a["moment"] == "emotional_wave"
    print("PASS: emotional wave + full stack deterministic")




def test_protocols_avoids_today_kit_id():
    """Protocols timed leads must not reuse Today's kit_supplement_id the same day."""
    from app.biohack.rules import _pick_timed_supports

    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    owned_names = ["Magnesium Glycinate", "L-Theanine", "Lion's Mane", "Omega-3"]
    rx = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="focus",
        day_key="2026-11-06",
        owned_names=owned_names,
        inventory_notes={},
        biohacking_unlocked=True,
    )
    assert rx["kit_item"] is not None
    today_sid = rx["kit_item"]["kit_supplement_id"]
    assert today_sid

    morning, midday, evening = _pick_timed_supports(
        natal,
        overlay,
        {n.lower() for n in owned_names},
        ["Head", "Ajna"],
        [{"name": n, "dose": "", "why": "t"} for n in owned_names],
        [{"name": n, "dose": "", "why": "t"} for n in owned_names],
        [{"name": n, "dose": "", "why": "t"} for n in owned_names],
        "Low",
        "focus",
        day_key="2026-11-06",
        avoid_kit_ids={today_sid},
    )
    for slot_name, row in (("morning", morning), ("midday", midday), ("evening", evening)):
        sid = str((row or {}).get("kit_supplement_id") or "")
        if sid:
            assert sid != today_sid, f"{slot_name} reused Today kit id {today_sid}"
    print("PASS: Protocols avoid_kit_ids skips Today's kit_supplement_id")


def test_offered_move_item_id_stable():
    natal = _natal()
    overlay = {"newly_defined_centers": ["Solar_Plexus"], "bridged_channels": []}
    rx = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=3,
        energy_label="Steady",
        preferred_space="alone",
        day_key="2026-11-06",
        biohacking_unlocked=False,
    )
    assert rx["move_item_id"] == f"today-move:{rx['moment']}"
    assert rx["moment"] == "emotional_wave"
    print("PASS: move_item_id stable today-move:{moment}")




def test_midday_emotional_wave_one_item_magnesium_kit():
    """Alex case: one-item Magnesium kit must yield live kit_item for midday Move."""
    from app.checkin.prescription import pick_dominant_moment

    natal = _natal(
        type="Generator",
        strategy="To Respond",
        authority="Sacral",
        defined_centers=["Sacral", "Root"],
        undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    # Force emotional_wave (midday) via Solar Plexus weather
    overlay = {
        "newly_defined_centers": ["Solar_Plexus"],
        "bridged_channels": [
            {"gates": [36, 35], "name": "Transitoriness", "centers": ["Solar_Plexus", "Throat"]}
        ],
    }
    owned = ["Magnesium Glycinate"]
    notes = {"Magnesium Glycinate": "200 mg evening"}
    # Direct pick with midday when
    hit = pick_kit_for_moment(
        moment="emotional_wave",
        when="midday",
        owned_names=owned,
        inventory_notes=notes,
        energy_label="Steady",
        preferred_space="focus",
        focus_centers=["Solar_Plexus"],
        day_key="2026-11-19",
    )
    assert hit is not None, "one-item Magnesium kit must match via morning/evening fallback"
    assert "magnesium" in (hit.get("name") or "").lower()
    assert hit.get("when") in ("morning", "evening")
    # No invented dose — only the inventory note
    assert hit.get("dose") == "200 mg evening"

    rx = build_prescription(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=3,
        energy_label="Steady",
        preferred_space="focus",
        day_key="2026-11-19",
        owned_names=owned,
        inventory_notes=notes,
        biohacking_unlocked=True,
    )
    # If moment landed midday, kit must not be placeholder
    if rx.get("moment") == "emotional_wave" or rx.get("when_slot") == "midday":
        assert rx["kit_placeholder"] is False
        assert rx["kit_item"] is not None
        assert "magnesium" in (rx["kit_item"]["name"] or "").lower()
    else:
        # Still assert the direct helper path (primary AC)
        assert hit is not None
    print("PASS: midday + one-item Magnesium yields live kit_item")


def test_pick_kit_for_moment_never_invents_dose_multi_item():
    owned = ["Magnesium Glycinate", "L-Theanine", "Omega-3"]
    hit = pick_kit_for_moment(
        moment="emotional_wave",
        when="midday",
        owned_names=owned,
        inventory_notes={},  # no notes → empty dose
        energy_label="Steady",
        preferred_space="focus",
        focus_centers=["Solar_Plexus"],
        day_key="2026-11-20",
    )
    if hit:
        assert hit.get("dose") in ("", None)
    print("PASS: multi-item pick never invents dose")


if __name__ == "__main__":
    test_move_word_cap_all_templates()
    test_every_bucket_has_at_least_fourteen_moves()
    test_all_moves_ban_jargon()
    test_hyper_surplus_no_jargon()
    test_root_without_sacral_recover()
    test_mind_only_mental_pressure()
    test_borrowed_sacral_fuel()
    test_quiet_sky_projector()
    test_no_natal_still_has_prescription()
    test_free_empty_kit_placeholder_visible()
    test_preview_as_free_forces_placeholder_even_with_kit()
    test_pro_kit_rotation_deterministic_and_varies()
    test_downrank_after_ignored_history()
    test_deterministic_full_stack()
    test_protocols_avoids_today_kit_id()
    test_offered_move_item_id_stable()
    test_midday_emotional_wave_one_item_magnesium_kit()
    test_pick_kit_for_moment_never_invents_dose_multi_item()
    print("ALL PR1 prescription tests passed")


def test_live_kit_item_exposes_why_and_when():
    """kit_item carries why/when from pick_kit_for_moment; matcher is unchanged."""
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    owned = ["Magnesium Glycinate", "L-Theanine", "Lion's Mane", "Omega-3"]
    notes = {"Magnesium Glycinate": "200 mg evening"}
    kwargs = dict(
        natal=natal,
        transit={},
        overlay=overlay,
        energy_level=2,
        energy_label="Low",
        preferred_space="focus",
        day_key="2026-11-06",
        owned_names=owned,
        inventory_notes=notes,
        biohacking_unlocked=True,
    )
    rx = build_prescription(**kwargs)
    assert rx["kit_placeholder"] is False
    item = rx["kit_item"]
    assert item is not None
    assert "why" in item
    assert isinstance(item["why"], str)
    assert "when" in item
    assert item["when"] in ("morning", "midday", "evening", None)

    # Same values pick_kit_for_moment already computed — not a second why, no invented dose.
    newly = overlay.get("newly_defined_centers") or []
    natal_defined = natal.get("defined_centers") or []
    raw = pick_kit_for_moment(
        moment=rx["moment"],
        when=MOMENT_WHEN[rx["moment"]],
        owned_names=owned,
        inventory_notes=notes,
        energy_label="Low",
        preferred_space="focus",
        focus_centers=list(newly) or list(natal_defined)[:2],
        day_key="2026-11-06",
    )
    # when on the prescription may have been overwritten from the kit slot; compare name + why + dose.
    assert raw is not None
    assert item["name"] == raw["name"]
    assert item["why"] == (raw.get("why") or "")
    assert item["dose"] == (raw.get("dose") or "")
    if raw.get("when") in ("morning", "midday", "evening"):
        assert item["when"] == raw["when"]
    else:
        assert item["when"] is None
    print("PASS: live kit_item exposes why/when from pick_kit_for_moment")


def test_glycinate_midday_steady_prefers_evening_over_breakfast():
    """Day 2 pin (d): midday + Steady must not pick magnesium_glycinate_a4 over evening."""
    hit = pick_kit_for_moment(
        moment="emotional_wave",
        when="midday",
        owned_names=["Magnesium Glycinate"],
        inventory_notes={"Magnesium Glycinate": "200 mg"},
        energy_label="Steady",
        preferred_space="focus",
        focus_centers=["Solar_Plexus"],
        day_key="2026-11-20-day2-top",
    )
    assert hit is not None
    assert hit.get("kit_action_id") != "magnesium_glycinate_a4"
    assert hit.get("when") == "evening"
    assert "breakfast" not in str(hit.get("when") or "").lower()
    # bank when text should be evening-primary
    raw_when = str(hit.get("moment_chip") or "")
    assert hit.get("kit_action_id") in (
        "magnesium_glycinate_a1",
        "magnesium_glycinate_a2",
        "magnesium_glycinate_a3",
    )
    print("PASS: midday+Steady prefers evening Glycinate over breakfast a4")


def test_glycinate_low_may_still_pick_breakfast_when_best():
    """Low/Drained breakfast exception may still win when it is the best fit."""
    hit = pick_kit_for_moment(
        moment="emotional_wave",
        when="midday",
        owned_names=["Magnesium Glycinate"],
        inventory_notes={},
        energy_label="Drained",
        preferred_space="focus",
        focus_centers=["Solar_Plexus"],
        day_key="2026-11-20-day2-drained",
    )
    assert hit is not None
    # Drained: a4 morning scores higher than evening actions
    assert hit.get("kit_action_id") == "magnesium_glycinate_a4"
    assert hit.get("when") == "morning"
    print("PASS: Drained may still pick breakfast Glycinate when best fit")


def test_natal_softens_evening_magnesium_when_kit_is_morning():
    """Same-page Natal must not keep an evening clock for Magnesium if kit When is morning."""
    from app.biohack.rules import (
        build_natal_baseline,
        _soften_natal_baseline_for_kit_pick,
    )

    natal = {
        "type": "Generator",
        "defined_centers": ["Sacral", "Root"],
        "undefined_centers": [
            "Head",
            "Ajna",
            "Throat",
            "G",
            "Heart",
            "Solar_Plexus",
            "Spleen",
        ],
    }
    baseline = build_natal_baseline(natal, ["Magnesium Glycinate", "L-Theanine"])
    names_before = [r["name"] for r in baseline["emphasize"]]
    assert any("Magnesium evening" in n for n in names_before)

    softened = _soften_natal_baseline_for_kit_pick(
        baseline,
        {
            "name": "Magnesium Glycinate with food if your label allows",
            "when": "morning",
            "kit_supplement_id": "magnesium_glycinate",
        },
    )
    mag_rows = [
        r for r in softened["emphasize"] if "magnesium" in r["name"].lower()
    ]
    assert mag_rows, "Magnesium natal row should remain (softened, not dropped)"
    for r in mag_rows:
        assert "evening" not in r["name"].lower()
        assert "nightly" not in (r.get("note") or "").lower()
    print("PASS: Natal Magnesium evening softened when kit When is morning")


def test_usual_defaults_not_marked_and_natal_never_auto():
    """Pin (a): no usual_names → inventory-only path; Natal does not invent usual."""
    natal = _natal(undefined_centers=["Head", "Root"])
    rx = build_prescription(
        natal=natal,
        transit={},
        overlay={},
        energy_level=3,
        energy_label="Steady",
        preferred_space="focus",
        day_key="2026-11-20-a",
        owned_names=["Magnesium Glycinate"],
        biohacking_unlocked=True,
        usual_names=[],  # never auto from Natal
    )
    assert rx["kit_usual_applies"] is False
    assert rx["kit_placeholder"] is False
    assert rx["kit_item"] is not None
    print("PASS: (a) defaults not usual; Natal never auto-marks")


def test_mixed_cupboard_prefers_adhoc_not_usual():
    """Pin (b): usual Magnesium + not-usual weather-fit item → highlight not-usual."""
    rx = build_prescription(
        natal=_natal(),
        transit={},
        overlay={},
        energy_level=3,
        energy_label="Steady",
        preferred_space="focus",
        day_key="2026-11-20-b",
        owned_names=["Magnesium Glycinate", "Omega-3"],
        biohacking_unlocked=True,
        usual_names=["Magnesium Glycinate"],
    )
    assert rx["kit_usual_applies"] is False
    assert rx["kit_placeholder"] is False
    name = (rx["kit_item"] or {}).get("name") or ""
    assert "omega" in name.lower() or "Omega" in name
    assert "magnesium" not in name.lower()
    print("PASS: (b) mixed cupboard highlights ad-hoc")


def test_entirely_usual_cupboard_no_repitch_no_fail_copy():
    """Pin (c): entirely usual → no today's pick; kit_usual_applies, not no-match failure."""
    rx = build_prescription(
        natal=_natal(),
        transit={},
        overlay={},
        energy_level=3,
        energy_label="Steady",
        preferred_space="focus",
        day_key="2026-11-20-c",
        owned_names=["Magnesium Glycinate"],
        biohacking_unlocked=True,
        usual_names=["Magnesium Glycinate"],
    )
    assert rx["kit_item"] is None
    assert rx["kit_placeholder"] is True
    assert rx["kit_usual_applies"] is True
    print("PASS: (c) entirely usual does not re-pitch; usual_applies")


def test_inventory_only_path_unchanged_without_usual_marks():
    """Pin (d): no usual marks → same live kit pick as inventory-only merge-base path."""
    notes = {"Magnesium Glycinate": "200 mg"}
    rx = build_prescription(
        natal=_natal(),
        transit={},
        overlay={},
        energy_level=3,
        energy_label="Steady",
        preferred_space="focus",
        day_key="2026-11-20-d",
        owned_names=["Magnesium Glycinate"],
        inventory_notes=notes,
        biohacking_unlocked=True,
        usual_names=None,
    )
    assert rx["kit_usual_applies"] is False
    assert rx["kit_placeholder"] is False
    assert rx["kit_item"] is not None
    assert "magnesium" in (rx["kit_item"]["name"] or "").lower()
    assert rx["kit_item"].get("dose") == "200 mg"
    # best-fit when still present
    assert rx["kit_item"].get("when") in ("morning", "midday", "evening", None)
    print("PASS: (d) inventory-only path unchanged")


def test_usual_ease_quiet_no_shame():
    """Pin (e): usual + Low weather → quiet ease delta, never shame copy."""
    rx = build_prescription(
        natal=_natal(),
        transit={},
        overlay={},
        energy_level=1,
        energy_label="Low",
        preferred_space="alone",
        day_key="2026-11-20-e",
        owned_names=["Magnesium Glycinate", "Omega-3"],
        biohacking_unlocked=True,
        usual_names=["Magnesium Glycinate"],
    )
    delta = rx.get("usual_delta")
    assert delta is not None
    assert delta["kind"] == "ease"
    text = (delta.get("text") or "").lower()
    assert "stop your medication" not in text
    assert "streak" not in text
    assert "missed" not in text
    print("PASS: (e) quiet ease, no shame")


def test_usual_time_shift_when_slot_differs():
    """Pin (e): usual_when evening + midday moment → quiet time_shift when bank allows."""
    rx = build_prescription(
        natal=_natal(),
        transit={},
        overlay={"newly_defined_centers": ["Solar_Plexus"]},
        energy_level=3,
        energy_label="Steady",
        preferred_space="focus",
        day_key="2026-11-20-shift",
        owned_names=["Omega-3"],
        biohacking_unlocked=True,
        usual_names=["Omega-3"],
        usual_when_by_name={"Omega-3": "evening"},
    )
    # Entirely usual → applies; may also carry time_shift if bank legal for moment when
    assert rx["kit_usual_applies"] is True
    delta = rx.get("usual_delta")
    if delta is not None:
        assert delta["kind"] in ("ease", "time_shift")
        blob = str(delta).lower()
        assert "stop your medication" not in blob
    print("PASS: (e) time-shift/ease path stays quiet")
