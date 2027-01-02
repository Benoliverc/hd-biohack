"""HD-derived Today indication + Main action (no LLM / no Protocol / no self-ask)."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.checkin.derive import derive_today_indication
from app.checkin.rules import SPACE_MICRO, compute_main_action, sky_bullet_one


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


def test_ac2_sacral_bridge_charged_temporary_language():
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
    ind = derive_today_indication(natal, {"sun_earth": {"sun": {"gate": 1, "line": 1}}}, overlay)
    assert ind["energy_level"] in (4, 5)
    assert "Generator today" not in ind["main_action_why"].lower()
    assert "borrowed" in ind["main_action_why"].lower() or "temporary" in ind["main_action_why"].lower()
    assert ind["has_natal"] is True
    print("PASS AC2: Sacral bridge → Charged/Hyper + temporary language")


def test_ac3_root_without_sacral_drained():
    natal = _natal(
        type="Projector",
        strategy="Wait for the Invitation",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Root"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 1
    assert ind["energy_label"] == "Drained"
    from app.checkin.prescription import MOMENT_MOVES, _cap_words

    # No chart salt: first line of the Projector quiet pool, still Strategy-first.
    quiet_lines = {_cap_words(line) for line in MOMENT_MOVES[("Projector", "quiet")]}
    assert ind["main_action_key"].startswith("today.move.Projector.quiet.")
    assert ind["main_action_text"] in quiet_lines
    print("PASS AC3: Root newly, Sacral open Projector → Drained + recover moment")


def test_ac4_mind_only_low_focus():
    natal = _natal(
        type="Manifestor",
        strategy="To Inform",
        defined_centers=["Throat", "Heart"],
        undefined_centers=["Head", "Ajna", "Sacral", "Root", "G", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 2
    assert ind["preferred_space"] == "focus"
    print("PASS AC4: Head/Ajna only → Low + focus")


def test_ac5_reflector_space_out():
    natal = _natal(
        type="Reflector",
        strategy="Wait a Lunar Cycle",
        defined_centers=[],
        undefined_centers=[
            "Head", "Ajna", "Throat", "G", "Heart",
            "Solar_Plexus", "Sacral", "Spleen", "Root",
        ],
    )
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["preferred_space"] == "out"
    print("PASS AC5: quiet-sky Reflector fallback → out")


def test_ac6_hyper_anti_stim():
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {
        "newly_defined_centers": ["Sacral", "Root"],
        "bridged_channels": [],
    }
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 5
    blob = (ind["main_action_text"] + " " + ind["main_action_why"]).lower()
    assert "stimulant" in blob or "stacked" in blob or "overloading" in blob
    print("PASS AC6: Hyper move names extra stimulants")


def test_ac7_no_natal_safe():
    transit = {
        "activated_gates": [5, 15],  # Sacral–G channel possible
        "sun_earth": {"sun": {"gate": 5, "line": 1}, "earth": {"gate": 35, "line": 1}},
    }
    ind = derive_today_indication(None, transit, None)
    assert ind["energy_level"] in (3, 4)
    assert ind["has_natal"] is False
    assert ind["save_chart_cta"] is True
    assert "Generator today" not in ind["main_action_why"]
    print("PASS AC7: no natal → safe Steady/Charged + CTA")


def test_space_priority_g_nature():
    natal = _natal(
        type="Generator",
        defined_centers=["Sacral"],
        undefined_centers=["G", "Head", "Ajna", "Throat", "Heart", "Solar_Plexus", "Spleen", "Root"],
    )
    overlay = {"newly_defined_centers": ["G"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["preferred_space"] == "nature"
    print("PASS: G newly → nature")


def test_space_sp_borrowed_alone():
    natal = _natal(
        type="Generator",
        defined_centers=["Sacral"],
        undefined_centers=["Solar_Plexus", "G", "Head", "Ajna", "Throat", "Heart", "Spleen", "Root"],
    )
    overlay = {"newly_defined_centers": ["Solar_Plexus"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["preferred_space"] == "alone"
    # SP borrow alone (no root) → Charged via... wait SP alone isn't sacral/heart.
    # Energy: not Hyper, not Charged sacral/heart, not drained, not mind-only → Steady
    assert ind["energy_level"] == 3
    print("PASS: SP borrowed natal-open → alone")


def test_hyper_two_motors_with_root():
    natal = _natal(
        type="Generator",
        defined_centers=["Throat"],
        undefined_centers=["Sacral", "Root", "Heart", "Solar_Plexus", "Head", "Ajna", "G", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Heart", "Root"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 5
    print("PASS: |motor_new|>=2 with Root → Hyper")


def test_sp_root_hyper():
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Solar_Plexus", "Root", "Sacral", "Head", "Throat", "G", "Heart", "Spleen"],
    )
    overlay = {"newly_defined_centers": ["Solar_Plexus", "Root"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 5
    print("PASS: SP + Root borrowed → Hyper")


def test_projector_quiet_low_alone():
    natal = _natal(
        type="Projector",
        defined_centers=["Ajna", "Throat"],
        undefined_centers=["Sacral", "Root", "Head", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 2
    assert ind["preferred_space"] == "alone"
    print("PASS: Projector quiet → Low + alone")


def test_manifestor_alone():
    natal = _natal(
        type="Manifestor",
        defined_centers=["Throat", "Heart"],
        undefined_centers=["Sacral", "Root", "Head", "Ajna", "G", "Solar_Plexus", "Spleen"],
    )
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["preferred_space"] == "alone"
    print("PASS: Manifestor → alone")


def test_generator_default_focus():
    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 3
    assert ind["preferred_space"] == "focus"
    print("PASS: Generator quiet → Steady + focus")


def test_main_action_micro_separate():
    action = compute_main_action(
        5,
        "out",
        natal={"type": "Projector", "strategy": "Wait for the Invitation"},
    )
    text, why, micro = action.text, action.why, action.micro
    assert "stimulant" in text.lower() or "stimulant" in why.lower()
    assert " · " not in text or SPACE_MICRO["out"] not in text
    assert micro == SPACE_MICRO["out"]
    assert "errands" in micro.lower()
    print("PASS: main_action_micro on own field")



def test_why_does_not_restate_chips():
    action = compute_main_action(
        1,
        "alone",
        natal={"type": "Projector", "strategy": "Wait for the Invitation"},
    )
    _text, why, micro = action.text, action.why, action.micro
    low = why.lower()
    assert "energy is" not in low
    assert "drained" not in low
    assert "space:" not in low
    assert "alone" not in low
    assert micro == SPACE_MICRO["alone"]
    print("PASS: why does not restate Energy/Space chips")


def test_sky_bullet_helper():
    b = sky_bullet_one(
        {"sun_earth": {"sun": {"gate": 1, "line": 1}, "earth": {}}},
        None,
    )
    assert b and "Gate 1 · line 1" in b
    assert "1.1" not in b.replace("Gate 1 · line 1", "")
    print("PASS: sky_bullet_one")


def test_page_load_shape_has_main():
    natal = _natal()
    ind = derive_today_indication(natal, {"sun_earth": {"sun": {"gate": 12, "line": 3}}}, {"newly_defined_centers": [], "bridged_channels": []})
    for key in (
        "energy_level",
        "preferred_space",
        "main_action_text",
        "main_action_why",
        "main_action_micro",
        "disclaimer",
    ):
        assert key in ind and ind[key] not in (None, "")
    print("PASS AC1 shape: Energy+Space+Main present without taps")




def _transit(*, sun_g, sun_l, moon_g, moon_l, gates=None, earth_g=1, earth_l=1):
    sun = {"planet": "Sun", "gate": sun_g, "line": sun_l, "label": f"{sun_g}.{sun_l}"}
    moon = {"planet": "Moon", "gate": moon_g, "line": moon_l, "label": f"{moon_g}.{moon_l}"}
    earth = {"planet": "Earth", "gate": earth_g, "line": earth_l, "label": f"{earth_g}.{earth_l}"}
    acts = [sun, earth, moon]
    activated = gates if gates is not None else [sun_g, moon_g, 1]
    return {
        "activations": acts,
        "activated_gates": activated,
        "sun_earth": {"sun": sun, "earth": earth},
    }


def test_daily_signal_moon_gate_waterfall():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal

    natal = _natal(hanging_gates=[{"held": 10, "missing": 20, "channel": "Awakening"}])
    today = _transit(sun_g=50, sun_l=4, moon_g=51, moon_l=4)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    sig = compute_daily_signal(
        natal=natal,
        transit=today,
        overlay={"bridged_channels": [], "newly_defined_centers": []},
        prev_transit=yest,
        prev_overlay={"bridged_channels": [], "newly_defined_centers": []},
        day=date(2026, 10, 24),
    )
    assert sig["source"] == "moon_gate"
    assert sig["key"] == "moon:51.4"
    assert "51" in sig["headline"]
    print("PASS: moon_gate waterfall")


def test_daily_signal_moon_line_then_sun_line():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal

    natal = _natal()
    today = _transit(sun_g=50, sun_l=5, moon_g=17, moon_l=2)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    sig = compute_daily_signal(
        natal=natal,
        transit=today,
        overlay={"bridged_channels": [], "newly_defined_centers": []},
        prev_transit=yest,
        prev_overlay={"bridged_channels": [], "newly_defined_centers": []},
        day=date(2026, 10, 24),
    )
    assert sig["source"] == "moon_line"
    assert sig["key"] == "moon:17.2"

    today2 = _transit(sun_g=50, sun_l=5, moon_g=17, moon_l=1)
    yest2 = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    sig2 = compute_daily_signal(
        natal=natal,
        transit=today2,
        overlay={"bridged_channels": [], "newly_defined_centers": []},
        prev_transit=yest2,
        prev_overlay={"bridged_channels": [], "newly_defined_centers": []},
        day=date(2026, 10, 24),
    )
    assert sig2["source"] == "sun_line"
    assert sig2["key"] == "sun:50.5"
    print("PASS: moon_line / sun_line waterfall")


def test_daily_signal_continuity_key_includes_day_index():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal

    natal = _natal()
    snap = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    sig_a = compute_daily_signal(
        natal=natal,
        transit=snap,
        overlay=overlay,
        prev_transit=snap,
        prev_overlay=overlay,
        day=date(2026, 10, 24),
    )
    sig_b = compute_daily_signal(
        natal=natal,
        transit=snap,
        overlay=overlay,
        prev_transit=snap,
        prev_overlay=overlay,
        day=date(2026, 10, 25),
    )
    assert sig_a["source"] == "continuity"
    assert sig_b["source"] == "continuity"
    assert sig_a["key"] != sig_b["key"]
    assert "day" in sig_a["key"] and "day" in sig_b["key"]
    print("PASS: continuity keys differ by day index")


def test_derive_attaches_novelty_fields():
    from datetime import date

    natal = _natal()
    today = _transit(sun_g=50, sun_l=5, moon_g=51, moon_l=4)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(
        natal,
        today,
        overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        day=date(2026, 10, 24),
    )
    assert ind["daily_signal"]["key"]
    assert ind["daily_signal"]["source"] in {
        "moon_gate",
        "moon_line",
        "sun_line",
        "sun_gate",
        "hanging_pressure",
        "conditioning",
        "continuity",
    }
    assert isinstance(ind["vs_yesterday"], list)
    assert ind["conditioning_caption"]
    print("PASS: derive attaches daily_signal / vs_yesterday / caption")


def test_main_action_sky_on_hyper_and_charged():
    natal = {"type": "Manifesting Generator", "strategy": "To Respond"}
    transit = _transit(sun_g=12, sun_l=3, moon_g=44, moon_l=2)
    for level in (1, 2, 4, 5):
        action = compute_main_action(
            level,
            "focus",
            natal=natal,
            transit=transit,
            overlay={"newly_defined_centers": [], "bridged_channels": []},
        )
        text, why, _micro = action.text, action.why, action.micro
        # Sky / gate mechanics live in Why — Main stays plain ≤20 words.
        why_l = why.lower()
        assert "sun 12.3" in why_l or "moon 44.2" in why_l, (level, why)
        assert "notice" in why_l
        assert "sun 12.3" not in text.lower()
        assert "moon 44.2" not in text.lower()
        assert "gate" not in text.lower()
        assert "sacral" not in text.lower()
        assert len(text.split()) <= 20, (level, text, len(text.split()))
    print("PASS: sky clause in Why; Main plain ≤20 words")


def test_main_action_plain_english_max_words():
    from app.checkin.rules import MAIN_ACTION_MAX_WORDS

    natal = {"type": "Generator", "strategy": "To Respond"}
    transit = _transit(sun_g=1, sun_l=1, moon_g=2, moon_l=2)
    for level in (1, 2, 3, 4, 5):
        action = compute_main_action(
            level,
            "alone",
            natal=natal,
            transit=transit,
            overlay={"newly_defined_centers": ["Sacral"], "bridged_channels": []},
        )
        text, why, _micro = action.text, action.why, action.micro
        words = len(text.replace("—", " ").split())
        assert words <= MAIN_ACTION_MAX_WORDS, (level, words, text)
        # Mechanics stay out of the doable sentence
        low = text.lower()
        assert "strategy:" not in low
        assert "sacral" not in low
        assert "gate" not in low
        assert why.strip()
    print("PASS: Main action ≤20 words plain English across bands")


def test_consecutive_hkt_days_different_daily_signal_keys():
    """Empiric: 14 consecutive HKT 04:00 buckets → distinct daily_signal.key."""
    from datetime import date, timedelta
    from app.hd.chart import calculate_transits, overlay_transits
    from app.checkin.novelty import hkt_bucket_instant

    natal = _natal(
        type="Manifesting Generator",
        strategy="To Respond",
        defined_centers=["Sacral", "Root", "Throat"],
        undefined_centers=["Head", "Ajna", "G", "Heart", "Solar_Plexus", "Spleen"],
        activated_gates=[5, 14, 34, 20],
        hanging_gates=[
            {"held": 34, "missing": 10, "channel": "Exploration"},
            {"held": 20, "missing": 57, "channel": "The Brain Wave"},
        ],
        channels=[{"gates": [5, 15], "name": "Rhythm", "centers": ["Sacral", "G"]}],
    )

    start = date(2026, 10, 1)
    keys = []
    energies = []
    for i in range(14):
        day = start + timedelta(days=i)
        prev = start + timedelta(days=i - 1) if i > 0 else start - timedelta(days=1)
        t = calculate_transits(hkt_bucket_instant(day))
        pt = calculate_transits(hkt_bucket_instant(prev))
        o = overlay_transits(natal, t)
        po = overlay_transits(natal, pt)
        ind = derive_today_indication(
            natal,
            t,
            o,
            prev_transit=pt,
            prev_overlay=po,
            day=day,
            calc_transit=calculate_transits,
            calc_overlay=overlay_transits,
        )
        keys.append(ind["daily_signal"]["key"])
        energies.append(ind["energy_level"])

    for i in range(1, len(keys)):
        assert keys[i] != keys[i - 1], (i, keys[i - 1], keys[i])
    print(f"PASS: 14/14 consecutive HKT days distinct keys; energies={energies}")



def test_sky_story_chapter_and_tomorrow_tease():
    """Sky Story: chapter lines under signal inputs; tomorrow never a Move."""
    from datetime import date
    from app.checkin.novelty import compute_sky_story

    natal = _natal()
    today = _transit(sun_g=50, sun_l=5, moon_g=51, moon_l=4)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    overlay = {"bridged_channels": [], "newly_defined_centers": []}

    story = compute_sky_story(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        day=date(2026, 10, 24),
        daily_signal={"key": "moon:51.4", "headline": "Moon into Gate 51", "body": "x", "source": "moon_gate"},
    )
    assert 2 <= len(story["lines"]) <= 4
    assert any("Moon" in ln for ln in story["lines"])
    assert story["tomorrow"]["text"].startswith("Tomorrow:")
    # Never invent a lifestyle Move in the tease
    low = story["tomorrow"]["text"].lower()
    assert "move" not in low
    assert "walk" not in low
    assert "breathe" not in low
    assert story["tomorrow"]["kind"] in {
        "moon_leaves",
        "moon_holds",
        "sun_theme_leaves",
        "sun_theme_holds",
    }
    print("PASS: sky_story chapter + tomorrow tease")


def test_sky_story_first_day_fallback():
    from datetime import date
    from app.checkin.novelty import compute_sky_story

    natal = _natal()
    today = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    story = compute_sky_story(
        natal=natal,
        transit=today,
        overlay={"bridged_channels": [], "newly_defined_centers": []},
        prev_transit=None,
        prev_overlay=None,
        day=date(2026, 10, 24),
    )
    assert any("Day 1" in ln for ln in story["lines"])
    assert 2 <= len(story["lines"]) <= 4
    print("PASS: sky_story first-day fallback")


def test_sky_story_bridge_day_count_with_walker():
    from datetime import date
    from app.checkin.novelty import compute_sky_story

    natal = _natal()
    bridge = {
        "bridged_channels": [
            {"gates": [10, 20], "name": "Awakening", "centers": ["G", "Throat"]}
        ],
        "newly_defined_centers": [],
    }
    snap = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)

    def calc_transit(when):
        # Same sun/moon; overlay fixed via calc_overlay
        return snap

    def calc_overlay(_n, _t):
        return bridge

    day = date(2026, 10, 24)
    story = compute_sky_story(
        natal=natal,
        transit=snap,
        overlay=bridge,
        prev_transit=snap,
        prev_overlay=bridge,
        day=day,
        calc_transit=calc_transit,
        calc_overlay=calc_overlay,
    )
    assert story["bridge_day"] >= 1
    assert any("bridge" in ln.lower() for ln in story["lines"])
    # tomorrow tease with walker present
    assert story["tomorrow"]["moon_gate_today"] == 17
    print("PASS: sky_story bridge continuity")


def test_derive_attaches_sky_story():
    from datetime import date

    natal = _natal()
    today = _transit(sun_g=50, sun_l=5, moon_g=51, moon_l=4)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(
        natal,
        today,
        overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        day=date(2026, 10, 24),
    )
    assert ind["sky_story"]["lines"]
    assert ind["sky_story"]["tomorrow"]["text"].startswith("Tomorrow:")
    assert "move" not in ind["sky_story"]["tomorrow"]["text"].lower()
    print("PASS: derive attaches sky_story")


def test_tomorrow_tease_moon_leaves_vs_holds():
    from datetime import date
    from app.checkin.novelty import compute_tomorrow_tease

    day = date(2026, 10, 24)
    today = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)

    def leaves(when):
        d = when.date() if hasattr(when, "date") else day
        if d == day + __import__("datetime").timedelta(days=1):
            return _transit(sun_g=50, sun_l=4, moon_g=51, moon_l=1)
        return today

    tease = compute_tomorrow_tease(day=day, transit=today, calc_transit=leaves)
    assert tease["kind"] == "moon_leaves"
    assert tease["text"] == "Tomorrow: Moon leaves this gate"
    assert tease["moon_gate_today"] == 17
    assert tease["moon_gate_tomorrow"] == 51

    def holds(when):
        return today

    tease2 = compute_tomorrow_tease(day=day, transit=today, calc_transit=holds)
    assert tease2["kind"] == "moon_holds"
    assert "Moon holds" in tease2["text"]
    print("PASS: tomorrow tease moon leaves/holds")



def test_charged_shortcut_gone_gen_mg_natal_sacral_bridge():
    overlay = {
        "newly_defined_centers": [],
        "bridged_channels": [
            {"gates": [34, 20], "name": "Charisma", "centers": ["Sacral", "Throat"]}
        ],
    }
    for hd_type in ("Generator", "Manifesting Generator"):
        natal = _natal(
            type=hd_type,
            defined_centers=["Sacral", "Root"],
            undefined_centers=["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
        )
        ind = derive_today_indication(natal, {}, overlay)
        assert ind["energy_level"] != 4, (hd_type, ind["energy_level"], ind["drivers"])
        assert ind["energy_label"] != "Charged"
        assert ind["energy_level"] == 3
        assert "personal bridge into defined Sacral" not in " ".join(ind.get("drivers", []))
    print("PASS: Gen/MG natal Sacral + one personal Sacral bridge is not Charged")


def test_nature_shortcut_gone_open_g_in_bridge_centers_only():
    natal = _natal(
        type="Generator",
        defined_centers=["Sacral"],
        undefined_centers=["G", "Head", "Ajna", "Throat", "Heart", "Solar_Plexus", "Spleen", "Root"],
    )
    overlay = {
        "newly_defined_centers": [],
        "bridged_channels": [
            {"gates": [1, 7], "name": "the Direction of the Self", "centers": ["G"]}
        ],
    }
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["preferred_space"] != "nature"
    print("PASS: natal-open G in bridge_centers only is not Nature")


def test_reflector_g_newly_nature():
    natal = _natal(
        type="Reflector",
        strategy="Wait a Lunar Cycle",
        defined_centers=[],
        undefined_centers=[
            "Head", "Ajna", "Throat", "G", "Heart",
            "Solar_Plexus", "Sacral", "Spleen", "Root",
        ],
    )
    overlay = {"newly_defined_centers": ["G"], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["preferred_space"] == "nature"
    print("PASS: Reflector + G newly defined → nature, not out")


def test_energy_space_slot_no_prev_indication_highlight():
    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["energy_level"] == 3
    assert ind["preferred_space"] == "focus"
    assert ind["energy_space_slot"] == "highlight"
    print("PASS: no prev_indication → energy_space_slot highlight")


def test_energy_space_slot_energy_or_space_changed_highlight():
    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    energy_changed = derive_today_indication(
        natal,
        {},
        overlay,
        prev_indication={"energy_level": 4, "preferred_space": "focus"},
    )
    assert energy_changed["energy_level"] == 3
    assert energy_changed["preferred_space"] == "focus"
    assert energy_changed["energy_space_slot"] == "highlight"

    space_changed = derive_today_indication(
        natal,
        {},
        overlay,
        prev_indication={"energy_level": 3, "preferred_space": "nature"},
    )
    assert space_changed["energy_level"] == 3
    assert space_changed["preferred_space"] == "focus"
    assert space_changed["energy_space_slot"] == "highlight"
    print("PASS: energy or space changed → energy_space_slot highlight")


def test_energy_space_slot_spike_same_as_yesterday_highlight():
    low_natal = _natal(
        type="Manifestor",
        strategy="To Inform",
        defined_centers=["Throat", "Heart"],
        undefined_centers=["Head", "Ajna", "Sacral", "Root", "G", "Solar_Plexus", "Spleen"],
    )
    low_overlay = {"newly_defined_centers": ["Head", "Ajna"], "bridged_channels": []}
    low = derive_today_indication(
        low_natal,
        {},
        low_overlay,
        prev_indication={"energy_level": 2, "preferred_space": "focus"},
    )
    assert low["energy_level"] == 2
    assert low["preferred_space"] == "focus"
    assert low["energy_space_slot"] == "highlight"

    drained_natal = _natal(
        type="Projector",
        strategy="Wait for the Invitation",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    drained_overlay = {"newly_defined_centers": ["Root"], "bridged_channels": []}
    drained = derive_today_indication(
        drained_natal,
        {},
        drained_overlay,
        prev_indication={"energy_level": 1, "preferred_space": "nature"},
    )
    assert drained["energy_level"] == 1
    assert drained["preferred_space"] == "nature"
    assert drained["energy_space_slot"] == "highlight"

    hyper_natal = _natal(
        type="Projector",
        defined_centers=["Ajna"],
        undefined_centers=["Sacral", "Root", "Head", "Throat", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    hyper_overlay = {"newly_defined_centers": ["Sacral", "Root"], "bridged_channels": []}
    hyper = derive_today_indication(
        hyper_natal,
        {},
        hyper_overlay,
        prev_indication={"energy_level": 5, "preferred_space": "out"},
    )
    assert hyper["energy_level"] == 5
    assert hyper["preferred_space"] == "out"
    assert hyper["energy_space_slot"] == "highlight"
    print("PASS: energy 1/2/5 same as yesterday → energy_space_slot highlight")


def test_energy_space_slot_steady_or_charged_unchanged_quiet():
    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    steady = derive_today_indication(
        natal,
        {},
        overlay,
        prev_indication={"energy_level": 3, "preferred_space": "focus"},
    )
    assert steady["energy_level"] == 3
    assert steady["preferred_space"] == "focus"
    assert steady["energy_space_slot"] == "quiet"

    charged_natal = _natal(
        type="Projector",
        strategy="Wait for the Invitation",
        defined_centers=["Ajna", "Throat"],
        undefined_centers=["Sacral", "Root", "Head", "G", "Heart", "Solar_Plexus", "Spleen"],
    )
    charged_overlay = {
        "newly_defined_centers": ["Sacral"],
        "bridged_channels": [
            {"gates": [34, 20], "name": "Charisma", "centers": ["Sacral", "Throat"]}
        ],
    }
    charged = derive_today_indication(
        charged_natal,
        {},
        charged_overlay,
        prev_indication={"energy_level": 4, "preferred_space": "out"},
    )
    assert charged["energy_level"] == 4
    assert charged["preferred_space"] == "out"
    assert charged["energy_space_slot"] == "quiet"
    print("PASS: energy 3 or 4 and space unchanged → energy_space_slot quiet")


def test_energy_space_slot_not_inferred_from_vs_yesterday():
    from datetime import date

    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    today = _transit(sun_g=50, sun_l=5, moon_g=51, moon_l=4)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    ind = derive_today_indication(
        natal,
        today,
        overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        prev_indication={"energy_level": 3, "preferred_space": "focus"},
        day=date(2026, 10, 24),
    )
    assert ind["energy_level"] == 3
    assert ind["preferred_space"] == "focus"
    assert ind["energy_space_slot"] == "quiet"
    assert isinstance(ind["vs_yesterday"], list)
    assert ind["vs_yesterday"], "vs_yesterday should still report sky deltas when energy/space are unchanged"
    print("PASS: energy_space_slot is not inferred from vs_yesterday pills")


def test_has_previous_indication_false_without_prev():
    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(natal, {}, overlay)
    assert ind["has_previous_indication"] is False
    print("PASS: no prev_indication → has_previous_indication false")


def test_has_previous_indication_true_with_prev():
    natal = _natal()
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    ind = derive_today_indication(
        natal,
        {},
        overlay,
        prev_indication={"energy_level": 3, "preferred_space": "focus"},
    )
    assert ind["has_previous_indication"] is True
    print("PASS: prev_indication present → has_previous_indication true")



def test_gate_cue_library_complete():
    from app.checkin.novelty import GATE_CUE, _cue_for_gate

    assert set(GATE_CUE) == set(range(1, 65))
    for gate, cue in GATE_CUE.items():
        words = [w for w in cue.replace("—", " ").replace("-", " ").split() if w]
        assert 8 <= len(words) <= 19, (gate, len(words), cue)
        assert "Gate of" not in cue
        assert cue == _cue_for_gate(gate, "Moon")
        assert "colour the day without forcing it" not in _cue_for_gate(gate, "Moon")
    fallback = _cue_for_gate(None, "Moon")
    assert "Moon" in fallback
    print("PASS: GATE_CUE 1-64 preferred over center fallback")


def test_daily_signal_additive_fields_moon_gate():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal, GATE_CUE

    natal = _natal()
    today = _transit(sun_g=50, sun_l=4, moon_g=12, moon_l=3)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    sig = compute_daily_signal(
        natal=natal,
        transit=today,
        overlay={"bridged_channels": [], "newly_defined_centers": []},
        prev_transit=yest,
        prev_overlay={"bridged_channels": [], "newly_defined_centers": []},
        day=date(2026, 10, 24),
    )
    assert sig["source"] == "moon_gate"
    assert sig["gate"] == 12
    assert sig["line"] == 3
    assert sig["planet"] == "Moon"
    assert sig["cue_gate"] == 12
    assert sig["phase"] is None
    assert sig["continuity_day"] is None
    assert sig["body"] == GATE_CUE[12]
    assert sig["body_part"]["key"] == "today.gateCue.12"
    print("PASS: moon_gate additive DailySignal fields")


def test_daily_signal_hanging_phase_on_and_clear():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal

    natal = _natal(hanging_gates=[{"held": 10, "missing": 20, "channel": "Awakening"}])
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    today_on = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1, gates=[50, 17, 20])
    yest_off = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1, gates=[50, 17, 1])
    on = compute_daily_signal(
        natal=natal,
        transit=today_on,
        overlay=overlay,
        prev_transit=yest_off,
        prev_overlay=overlay,
        day=date(2026, 10, 24),
    )
    assert on["source"] == "hanging_pressure"
    assert on["phase"] == "on"
    assert on["gate"] == 20
    assert on["cue_gate"] == 20
    assert on["key"].startswith("hanging:")

    today_clear = yest_off
    yest_on = today_on
    clear = compute_daily_signal(
        natal=natal,
        transit=today_clear,
        overlay=overlay,
        prev_transit=yest_on,
        prev_overlay=overlay,
        day=date(2026, 10, 25),
    )
    assert clear["source"] == "hanging_pressure"
    assert clear["phase"] == "clear"
    assert clear["key"] == "hanging:clear"
    print("PASS: hanging_pressure phase on/clear")


def test_daily_signal_conditioning_phase():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal

    natal = _natal()
    snap = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    empty = {"bridged_channels": [], "newly_defined_centers": []}
    newly = {"bridged_channels": [], "newly_defined_centers": ["Sacral"]}
    on = compute_daily_signal(
        natal=natal,
        transit=snap,
        overlay=newly,
        prev_transit=snap,
        prev_overlay=empty,
        day=date(2026, 10, 24),
    )
    assert on["source"] == "conditioning"
    assert on["phase"] == "on"
    clear = compute_daily_signal(
        natal=natal,
        transit=snap,
        overlay=empty,
        prev_transit=snap,
        prev_overlay=newly,
        day=date(2026, 10, 25),
    )
    assert clear["source"] == "conditioning"
    assert clear["phase"] == "clear"
    print("PASS: conditioning phase on/clear")


def test_daily_signal_continuity_day_on_signal():
    from datetime import date
    from app.checkin.novelty import compute_daily_signal

    natal = _natal()
    snap = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    sig = compute_daily_signal(
        natal=natal,
        transit=snap,
        overlay=overlay,
        prev_transit=snap,
        prev_overlay=overlay,
        day=date(2026, 10, 24),
    )
    assert sig["source"] == "continuity"
    assert sig["continuity_day"] == date(2026, 10, 24).toordinal()
    assert sig["planet"] in ("Sun", "Moon")
    assert sig["cue_gate"] in (50, 17)
    print("PASS: continuity_day lives on DailySignal")


def test_first_filled_not_inferred_from_ephemeris():
    """Yesterday's sky can exist on a first filled day; has_previous_indication stays false."""
    from datetime import date

    natal = _natal()
    today = _transit(sun_g=50, sun_l=4, moon_g=12, moon_l=3)
    yest = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    ind = derive_today_indication(
        natal,
        today,
        overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        prev_indication=None,
        day=date(2026, 10, 24),
    )
    assert ind["has_previous_indication"] is False
    assert ind["daily_signal"]["source"] == "moon_gate"
    assert ind["sky_story"]["lines"]
    print("PASS: first-filled is not inferred from yesterday's ephemeris")




def test_emotional_mg_why_this_no_sacral_yes():
    """Maya case: MG + Emotional Why this must not say Sacral yes."""
    natal = _natal(
        type="Manifesting Generator",
        strategy="To Respond then inform",
        authority="Emotional (Solar Plexus)",
        defined_centers=["Sacral", "Solar_Plexus", "Throat", "G"],
        undefined_centers=["Head", "Ajna", "Heart", "Root", "Spleen"],
    )
    # Recover (1) and surplus/hyper (4/5) emit battery + recover/surplus Why lines.
    for energy in (1, 4, 5):
        action = compute_main_action(energy, "focus", natal=natal)
        assert "Sacral yes" not in action.why, (energy, action.why)
        keys = [p.get("key") for p in action.why_parts]
        params = [p.get("params") or {} for p in action.why_parts]
        battery_keys = [pr.get("battery_key") for pr in params if pr.get("battery_key")]
        assert any(
            (k or "").endswith(".emotional") for k in keys
        ) or any(
            (bk or "").endswith(".emotional") for bk in battery_keys
        ), (energy, keys, battery_keys)
        assert "feelings" in action.why.lower() or "clear after" in action.why.lower(), action.why
    # Sacral MG may still say Sacral yes
    sacral = _natal(
        type="Manifesting Generator",
        strategy="To Respond then inform",
        authority="Sacral",
        defined_centers=["Sacral", "Throat", "G"],
        undefined_centers=["Head", "Ajna", "Heart", "Root", "Solar_Plexus", "Spleen"],
    )
    action_s = compute_main_action(1, "focus", natal=sacral)
    assert "Sacral yes" in action_s.why
    print("PASS: Emotional MG Why this has no Sacral yes")


def test_emotional_mg_why_grammar_and_single_period():
    """Maya Why this: 'a clear yes…', never 'a yes clear', no double period before Notice."""
    natal = _natal(
        type="Manifesting Generator",
        strategy="To Respond then inform",
        authority="Emotional (Solar Plexus)",
        defined_centers=["Sacral", "Solar_Plexus", "Throat", "G"],
        undefined_centers=["Head", "Ajna", "Heart", "Root", "Spleen"],
    )
    for energy in (1, 4, 5):
        action = compute_main_action(energy, "focus", natal=natal)
        assert "a yes clear" not in action.why, action.why
        assert "a clear yes after the feelings have moved" in action.why, action.why
        assert ".." not in action.why, action.why
    print("PASS: Emotional MG Why this grammar and single periods")


def test_missing_authority_keeps_type_only_why():
    natal = _natal(type="Manifesting Generator", strategy="To Respond then inform")
    # no authority key
    natal.pop("authority", None)
    action = compute_main_action(1, "focus", natal=natal)
    keys = [p.get("key") for p in action.why_parts]
    assert not any(k and k.endswith(".emotional") for k in keys if k)
    assert not any(k and k.endswith(".otherAuth") for k in keys if k)
    print("PASS: missing authority keeps type-only Why keys")


def test_type_fallback_move_headlines():
    """Type-based / sky-cue / hyper Move English matches the locked fallbacks."""
    from app.checkin.rules import (
        GENERIC_RECOVER,
        GENERIC_STEADY,
        GENERIC_SURPLUS,
        HYPER_TEXT,
        TYPE_RECOVER_TEXT,
        TYPE_STEADY_TEXT,
        TYPE_SURPLUS_TEXT,
    )

    locked = {
        "today.move.recover.Generator": "Rest first. Only say yes to what you really want to do.",
        "today.move.recover.ManifestingGenerator": "Slow down. Do one clear yes at a time, then pause.",
        "today.move.recover.Manifestor": "Protect quiet time. Tell only the people who need to know, then rest.",
        "today.move.recover.Projector": "Rest and wait. Don't chase work, and don't offer advice unless someone asks.",
        "today.move.recover.Reflector": "Change rooms before you try to get a lot done today.",
        "today.move.recover.generic": "Go easy today. Fewer inputs, a slower pace, and real rest.",
        "today.move.steady.Generator": "Answer what actually shows up: one clear focus, then stop.",
        "today.move.steady.ManifestingGenerator": "Wait for a clear yes, tell the people it affects, then do one thing and stop.",
        "today.move.steady.Manifestor": "Tell the people it will affect, then start one clear thing.",
        "today.move.steady.Projector": "Wait until someone truly invites you in before you lean in.",
        "today.move.steady.Reflector": "Spend time in a place that feels right. Don't lock big decisions today.",
        "today.move.steady.generic": "Keep the day simple: one clear focus, then stop.",
        "today.move.steady.skyCue": "Follow today's one cue. Give it one clear focus, then stop.",
        "today.move.surplus.Generator": "Use the extra energy on one clear yes, not a longer list.",
        "today.move.surplus.ManifestingGenerator": "Put the extra energy into one clear yes, then tell the people it affects.",
        "today.move.surplus.Manifestor": "Use the extra energy to start one thing you've already mentioned, then leave margin.",
        "today.move.surplus.Projector": "Help only where you've been asked. Don't take on more just because you have energy.",
        "today.move.surplus.Reflector": "Use a high-energy day to be in the right place: don't rush a big decision.",
        "today.move.surplus.generic": "Use the extra energy on one deliberate thing, then rest.",
        "today.move.hyper": "Skip the extra coffee or stimulants. Put that energy into one deliberate thing.",
    }
    tables = {
        "recover": TYPE_RECOVER_TEXT,
        "steady": TYPE_STEADY_TEXT,
        "surplus": TYPE_SURPLUS_TEXT,
    }
    generics = {
        "recover": GENERIC_RECOVER,
        "steady": GENERIC_STEADY,
        "surplus": GENERIC_SURPLUS,
    }
    for key, text in locked.items():
        parts = key.split(".")
        if parts[2] == "hyper":
            assert HYPER_TEXT == text
            continue
        if parts[3] == "generic":
            assert generics[parts[2]] == text
            continue
        if parts[3] == "skyCue":
            continue
        slug = {
            "ManifestingGenerator": "Manifesting Generator",
        }.get(parts[3], parts[3])
        assert tables[parts[2]][slug] == text, key

    natal = {"type": "Generator", "strategy": "To Respond"}
    recover = compute_main_action(1, "focus", natal=natal)
    assert recover.text == locked["today.move.recover.Generator"]
    assert recover.action_key == "today.move.recover.Generator"
    steady = compute_main_action(3, "focus", natal=natal)
    assert steady.text == locked["today.move.steady.Generator"]
    assert steady.action_key == "today.move.steady.Generator"
    sky = compute_main_action(
        3,
        "focus",
        natal=natal,
        transit=_transit(sun_g=12, sun_l=3, moon_g=44, moon_l=2),
        overlay={"newly_defined_centers": [], "bridged_channels": []},
    )
    assert sky.text == locked["today.move.steady.Generator"]
    assert sky.action_key == "today.move.steady.Generator"
    assert "Follow today's one cue" not in sky.text
    surplus = compute_main_action(4, "focus", natal=natal)
    assert surplus.text == locked["today.move.surplus.Generator"]
    hyper = compute_main_action(5, "focus", natal=natal)
    assert hyper.text == locked["today.move.hyper"]
    assert hyper.action_key == "today.move.hyper"
    generic = compute_main_action(1, "focus", natal={"type": "", "strategy": ""})
    assert generic.text == locked["today.move.recover.generic"]
    print("PASS: type-based / skyCue / hyper Move headlines")


def test_steady_sky_cue_fronts_stored_strategy():
    """Steady with a Sun theme keeps the type Steady line and names Strategy in Why."""
    from app.checkin.rules import TYPE_SLUG, TYPE_STEADY_TEXT

    notice = "Notice Sun 26.5 / Moon 41.2: colour the day without forcing it."
    transit = _transit(sun_g=26, sun_l=5, moon_g=41, moon_l=2)
    overlay = {"newly_defined_centers": [], "bridged_channels": []}
    stored = {
        "To Respond (then inform)": "Manifesting Generator",
        "Wait for the Invitation": "Projector",
        "To Inform": "Manifestor",
    }

    for strategy, hd_type in stored.items():
        natal = {"type": hd_type, "strategy": strategy}
        action = compute_main_action(3, "focus", natal=natal, transit=transit, overlay=overlay)
        keys = [part.get("key") for part in action.why_parts]
        assert keys[0] == "today.why.runTypeStrategy"
        assert action.why_parts[0].get("params", {}).get("strategy") == strategy
        assert action.why_parts[0].get("params", {}).get("type") == hd_type
        assert "today.why.followSkyCue" not in keys
        assert "today.why.strategy" not in keys
        assert "Follow today's sky cue as your OS guide." not in action.why
        assert action.why == (
            f"Run your {hd_type} operating system. Strategy: {strategy}. {notice}"
        )
        assert action.text == TYPE_STEADY_TEXT[hd_type]
        assert action.action_key == f"today.move.steady.{TYPE_SLUG[hd_type]}"
        assert "Follow today's one cue" not in action.text

    maya = {"type": "Manifesting Generator", "strategy": "To Respond (then inform)"}
    empty = compute_main_action(
        3,
        "focus",
        natal={"type": "Manifesting Generator", "strategy": ""},
        transit=transit,
        overlay=overlay,
    )
    assert empty.why_parts[0].get("key") == "today.why.simpleNoNatal"
    assert empty.why.startswith("Keep the day simple, no natal overlay yet.")
    assert "today.why.followSkyCue" not in [part.get("key") for part in empty.why_parts]
    assert "today.why.strategy" not in [part.get("key") for part in empty.why_parts]
    assert empty.why == f"Keep the day simple, no natal overlay yet. {notice}"
    assert empty.text == TYPE_STEADY_TEXT["Manifesting Generator"]
    assert empty.action_key == "today.move.steady.ManifestingGenerator"
    assert "Follow today's one cue" not in empty.text

    cached = compute_main_action(
        3,
        "focus",
        natal=maya,
        transit=transit,
        overlay=overlay,
        cached_top_action="Finish the old protocol focus today",
    )
    assert cached.action_key == "today.move.steady.ManifestingGenerator"
    assert cached.text == TYPE_STEADY_TEXT["Manifesting Generator"]
    assert "today.why.cachedFocus" not in [part.get("key") for part in cached.why_parts]

    unknown = compute_main_action(3, "focus", natal=None, transit=transit, overlay=overlay)
    assert unknown.action_key == "today.move.steady.generic"
    assert unknown.text == "Keep the day simple: one clear focus, then stop."
    assert unknown.why_parts[0].get("key") == "today.why.simpleNoNatal"
    assert "today.why.followSkyCue" not in [part.get("key") for part in unknown.why_parts]
    assert "Follow today's one cue" not in unknown.text

    unknown_cached = compute_main_action(
        3,
        "focus",
        natal={"type": "", "strategy": ""},
        transit=transit,
        overlay=overlay,
        cached_top_action="Finish the old protocol focus today",
    )
    assert unknown_cached.action_key == "today.move.steady.generic"
    assert unknown_cached.text == "Keep the day simple: one clear focus, then stop."
    assert unknown_cached.why_parts[0].get("key") == "today.why.simpleNoNatal"
    assert "today.why.cachedFocus" not in [part.get("key") for part in unknown_cached.why_parts]
    assert "today.move.steady.cached" != unknown_cached.action_key
    assert "Finish the old protocol focus today" not in unknown_cached.text
    assert "Follow today's one cue" not in unknown_cached.text

    surplus = compute_main_action(4, "focus", natal=maya, transit=transit, overlay=overlay)
    assert surplus.why_parts[-1].get("key") == "today.why.strategy"
    assert surplus.why_parts[-1].get("params", {}).get("strategy") == "To Respond (then inform)"
    assert surplus.why.endswith("Strategy: To Respond (then inform).")
    assert not surplus.why.startswith("Strategy:")
    assert surplus.why_parts[0].get("key") != "today.why.strategy"
    assert "Follow today's sky cue as your OS guide." not in surplus.why
    assert surplus.text == "Put the extra energy into one clear yes, then tell the people it affects."
    assert surplus.action_key == "today.move.surplus.ManifestingGenerator"

    hyper = compute_main_action(5, "focus", natal=maya, transit=transit, overlay=overlay)
    assert hyper.why_parts[-1].get("key") == "today.why.strategy"
    assert hyper.why_parts[-1].get("params", {}).get("strategy") == "To Respond (then inform)"
    assert hyper.why.endswith("Strategy: To Respond (then inform).")
    assert not hyper.why.startswith("Strategy:")
    assert hyper.why_parts[0].get("key") != "today.why.strategy"
    assert "Follow today's sky cue as your OS guide." not in hyper.why
    assert hyper.text == "Skip the extra coffee or stimulants. Put that energy into one deliberate thing."
    assert hyper.action_key == "today.move.hyper"
    print("PASS: Steady type line holds with a Sun theme; empty Strategy uses the simple Why; surplus and hyper append")


def test_bridge_why_adds_authority_sentence():
    """A Why that names a bridge adds the Authority sentence. A Sun theme does not."""
    bridge = {
        "newly_defined_centers": [],
        "bridged_channels": [{"name": "Awakening", "gates": [10, 20]}],
    }
    natal = {"type": "Projector", "strategy": "Wait for the Invitation"}
    action = compute_main_action(3, "focus", natal=natal, transit={}, overlay=bridge)
    keys = [part.get("key") for part in action.why_parts]
    assert "today.why.bridgeActive" in keys
    assert keys.index("today.why.decideWithAuthority") == keys.index("today.why.bridgeActive") + 1
    assert "Then decide with your Authority." in action.why
    assert action.action_key == "today.move.steady.Projector"

    sun = compute_main_action(
        3,
        "focus",
        natal=natal,
        transit=_transit(sun_g=26, sun_l=5, moon_g=41, moon_l=2),
        overlay=bridge,
    )
    sun_keys = [part.get("key") for part in sun.why_parts]
    assert "today.why.decideWithAuthority" not in sun_keys
    assert "today.why.bridgeActive" not in sun_keys
    assert sun.action_key == "today.move.steady.Projector"
    print("PASS: bridge Why adds Authority; Sun theme does not")


def test_line_only_sun_does_not_emit_sun_turned_and_earth_pill():
    """A Sun/Earth line change is not a gate turn, and Earth still gets a pill."""
    from datetime import date
    from app.checkin.novelty import compute_sky_story, compute_vs_yesterday

    natal = _natal()
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    today = _transit(sun_g=9, sun_l=3, moon_g=4, moon_l=3, earth_g=16, earth_l=3)
    yest = _transit(sun_g=9, sun_l=2, moon_g=4, moon_l=3, earth_g=16, earth_l=2)
    story = compute_sky_story(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        day=date(2026, 11, 30),
    )
    keys = [part["key"] for part in story["line_parts"]]
    assert "today.skyStory.sunTurned" not in keys
    sun_line = next(part for part in story["line_parts"] if part["key"] == "today.skyStory.sunNewLine")
    assert sun_line["params"]["gate"] == 9
    assert sun_line["params"]["line"] == 3
    spoken = next(line for line in story["lines"] if line.startswith("Sun still Gate"))
    assert "turned" not in spoken.lower()
    assert "Gate 9" in spoken and "line 3" in spoken

    vs = compute_vs_yesterday(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
    )
    assert {"field": "sun", "from": "9.2", "to": "9.3"} in vs
    assert {"field": "earth", "from": "16.2", "to": "16.3"} in vs
    assert all(row["field"] != "moon" for row in vs)
    print("PASS: line-only Sun/Earth change omits sunTurned and lists Earth")


def test_sun_gate_change_still_emits_sun_turned():
    from datetime import date
    from app.checkin.novelty import compute_sky_story, compute_vs_yesterday

    natal = _natal()
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    today = _transit(sun_g=10, sun_l=1, moon_g=4, moon_l=3, earth_g=15, earth_l=1)
    yest = _transit(sun_g=9, sun_l=3, moon_g=4, moon_l=3, earth_g=16, earth_l=3)
    story = compute_sky_story(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        day=date(2026, 11, 30),
    )
    keys = [part["key"] for part in story["line_parts"]]
    assert "today.skyStory.sunTurned" in keys
    assert "today.skyStory.sunNewLine" not in keys
    turned = next(part for part in story["line_parts"] if part["key"] == "today.skyStory.sunTurned")
    assert turned["params"]["gate"] == 10

    vs = compute_vs_yesterday(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
    )
    assert {"field": "sun", "from": "9.3", "to": "10.1"} in vs
    assert {"field": "earth", "from": "16.3", "to": "15.1"} in vs
    print("PASS: real Sun gate change still emits sunTurned")


def test_earth_pill_omitted_when_earth_unchanged():
    from app.checkin.novelty import compute_vs_yesterday

    natal = _natal()
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    today = _transit(sun_g=9, sun_l=3, moon_g=4, moon_l=3, earth_g=16, earth_l=3)
    yest = _transit(sun_g=9, sun_l=3, moon_g=31, moon_l=6, earth_g=16, earth_l=3)
    vs = compute_vs_yesterday(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
    )
    assert {"field": "moon", "from": "31.6", "to": "4.3"} in vs
    assert all(row["field"] not in {"earth", "sun"} for row in vs)
    print("PASS: unchanged Earth is omitted from vs-yesterday")


def test_earth_only_change_is_a_pill_without_sun_turned():
    from datetime import date
    from app.checkin.novelty import compute_sky_story, compute_vs_yesterday

    natal = _natal()
    overlay = {"bridged_channels": [], "newly_defined_centers": []}
    today = _transit(sun_g=9, sun_l=3, moon_g=4, moon_l=3, earth_g=15, earth_l=1)
    yest = _transit(sun_g=9, sun_l=3, moon_g=4, moon_l=3, earth_g=16, earth_l=3)
    story = compute_sky_story(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
        day=date(2026, 11, 30),
    )
    keys = [part["key"] for part in story["line_parts"]]
    assert "today.skyStory.sunTurned" not in keys
    assert "today.skyStory.sunNewLine" not in keys
    vs = compute_vs_yesterday(
        natal=natal,
        transit=today,
        overlay=overlay,
        prev_transit=yest,
        prev_overlay=overlay,
    )
    assert {"field": "earth", "from": "16.3", "to": "15.1"} in vs
    assert all(row["field"] != "sun" for row in vs)
    print("PASS: Earth-only change is a pill and not a Sun gate turn")


def test_earth_pill_reads_sun_earth_without_activation():
    from app.checkin.novelty import compute_vs_yesterday

    natal = _natal()
    overlay = {"bridged_channels": [], "newly_defined_centers": []}

    def bare(sun_g, sun_l, earth_g, earth_l, moon_g, moon_l):
        sun = {"planet": "Sun", "gate": sun_g, "line": sun_l}
        moon = {"planet": "Moon", "gate": moon_g, "line": moon_l}
        return {
            "activations": [sun, moon],
            "activated_gates": [sun_g, moon_g],
            "sun_earth": {"sun": sun, "earth": {"gate": earth_g, "line": earth_l}},
        }

    vs = compute_vs_yesterday(
        natal=natal,
        transit=bare(9, 3, 16, 3, 4, 3),
        overlay=overlay,
        prev_transit=bare(9, 3, 16, 2, 4, 3),
        prev_overlay=overlay,
    )
    assert {"field": "earth", "from": "16.2", "to": "16.3"} in vs
    assert all(row["field"] not in {"sun", "moon"} for row in vs)
    print("PASS: Earth pill reads transit.sun_earth.earth")


def test_sky_story_multi_bridge_clear_not_flipped_on():
    from datetime import date
    from app.checkin.novelty import compute_sky_story

    natal = _natal()
    snap = _transit(sun_g=50, sun_l=4, moon_g=17, moon_l=1)
    yest_overlay = {
        "bridged_channels": [
            {"gates": [10, 20], "name": "Awakening", "centers": ["G", "Throat"]},
            {"gates": [1, 8], "name": "Inspiration", "centers": ["G", "Throat"]},
        ],
        "newly_defined_centers": [],
    }
    today_overlay = {
        "bridged_channels": [
            {"gates": [10, 20], "name": "Awakening", "centers": ["G", "Throat"]},
        ],
        "newly_defined_centers": [],
    }
    story = compute_sky_story(
        natal=natal,
        transit=snap,
        overlay=today_overlay,
        prev_transit=snap,
        prev_overlay=yest_overlay,
        day=date(2026, 10, 24),
    )
    assert all("flipped on" not in ln.lower() for ln in story["lines"])
    assert any("bridge" in ln.lower() for ln in story["lines"])
    print("PASS: multi-bridge clear does not claim bridge flipped on")


if __name__ == "__main__":
    test_ac2_sacral_bridge_charged_temporary_language()
    test_ac3_root_without_sacral_drained()
    test_ac4_mind_only_low_focus()
    test_ac5_reflector_space_out()
    test_ac6_hyper_anti_stim()
    test_ac7_no_natal_safe()
    test_space_priority_g_nature()
    test_space_sp_borrowed_alone()
    test_hyper_two_motors_with_root()
    test_sp_root_hyper()
    test_projector_quiet_low_alone()
    test_manifestor_alone()
    test_generator_default_focus()
    test_main_action_micro_separate()
    test_why_does_not_restate_chips()
    test_sky_bullet_helper()
    test_page_load_shape_has_main()
    test_daily_signal_moon_gate_waterfall()
    test_daily_signal_moon_line_then_sun_line()
    test_daily_signal_continuity_key_includes_day_index()
    test_derive_attaches_novelty_fields()
    test_main_action_sky_on_hyper_and_charged()
    test_consecutive_hkt_days_different_daily_signal_keys()
    test_sky_story_chapter_and_tomorrow_tease()
    test_sky_story_first_day_fallback()
    test_sky_story_bridge_day_count_with_walker()
    test_derive_attaches_sky_story()
    test_tomorrow_tease_moon_leaves_vs_holds()
    test_charged_shortcut_gone_gen_mg_natal_sacral_bridge()
    test_nature_shortcut_gone_open_g_in_bridge_centers_only()
    test_reflector_g_newly_nature()
    test_energy_space_slot_no_prev_indication_highlight()
    test_energy_space_slot_energy_or_space_changed_highlight()
    test_energy_space_slot_spike_same_as_yesterday_highlight()
    test_energy_space_slot_steady_or_charged_unchanged_quiet()
    test_energy_space_slot_not_inferred_from_vs_yesterday()
    test_has_previous_indication_false_without_prev()
    test_has_previous_indication_true_with_prev()
    test_gate_cue_library_complete()
    test_daily_signal_additive_fields_moon_gate()
    test_daily_signal_hanging_phase_on_and_clear()
    test_daily_signal_conditioning_phase()
    test_daily_signal_continuity_day_on_signal()
    test_first_filled_not_inferred_from_ephemeris()
    test_emotional_mg_why_this_no_sacral_yes()
    test_emotional_mg_why_grammar_and_single_period()
    test_missing_authority_keeps_type_only_why()
    test_type_fallback_move_headlines()
    test_steady_sky_cue_fronts_stored_strategy()
    test_bridge_why_adds_authority_sentence()
    test_line_only_sun_does_not_emit_sun_turned_and_earth_pill()
    test_sun_gate_change_still_emits_sun_turned()
    test_earth_pill_omitted_when_earth_unchanged()
    test_earth_only_change_is_a_pill_without_sun_turned()
    test_earth_pill_reads_sun_earth_without_activation()
    test_sky_story_multi_bridge_clear_not_flipped_on()
    print("ALL indication unit tests passed")
