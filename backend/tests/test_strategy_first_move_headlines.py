"""Panel regression: Strategy-first Move headlines across five Types and 14 days.

In-memory history and synthetic moon gates only. No database, no ephemeris,
no production or panel accounts.
"""
from __future__ import annotations

import re
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.checkin.prescription import (
    MOMENT_MOVES,
    MOVE_HEADLINE_WINDOW_DAYS,
    _cap_words,
    _norm_move_text,
    build_prescription,
)
from app.checkin.rules import MAIN_ACTION_MAX_WORDS, TYPE_SLUG, _word_count

TYPES = (
    "Generator",
    "Manifesting Generator",
    "Manifestor",
    "Projector",
    "Reflector",
)
BANDS = ("quiet", "steady", "charged")
EM_DASH = "\u2014"
EN_DASH = "\u2013"
BANNED = (
    "sacral",
    "strategy",
    "projector",
    "manifestor",
    "generator",
    "reflector",
    "authority",
    "gate",
    "sky",
)
SEEDS = {
    ("Manifestor", "charged"): (
        "Inform the key person first, then use today's extra fuel to push one clear thing across the line.",
        "Give a quick heads-up before you move. High energy lands cleaner when people aren't surprised.",
    ),
    ("Projector", "charged"): (
        "Wait for the clear invitation before spending today's extra fuel. Save your sharpest read for who asks.",
        "Hold your advice until you're invited in. Use the spare energy for one quiet task, then rest.",
    ),
    ("Reflector", "charged"): (
        "Sample today's extra buzz without locking anything in. Let a full lunar cycle hold the big calls.",
        "Notice the extra charge in the room without rushing a yes. Give major choices time to turn.",
    ),
}
ALLOWED_MG = {
    "Wait for a clear yes, tell the people it affects, then do one thing and stop.",
    "Put the extra energy into one clear yes, then tell the people it affects.",
}
SPACE_MICRO = "Carve 20 minutes without chat."
PERSONAS = (
    {"chart_key": "101", "hd_type": "Generator", "centers": ["Sacral", "Root"]},
    {"chart_key": "102", "hd_type": "Manifesting Generator", "centers": ["Sacral", "Throat"]},
    {"chart_key": "103", "hd_type": "Manifestor", "centers": ["Throat", "Heart"]},
    {"chart_key": "104", "hd_type": "Projector", "centers": ["Ajna", "Throat"]},
    {"chart_key": "105", "hd_type": "Reflector", "centers": []},
)


def _first_sentence(text: str) -> str:
    return re.split(r"(?<=[.!?])\s+", text.strip(), maxsplit=1)[0]


def _words(text: str) -> set[str]:
    return {w.strip(".,;:!?\"'") for w in text.lower().replace("-", " ").split() if w.strip(".,;:!?\"'")}


def _reflector_ok(text: str) -> bool:
    low = text.lower()
    cues = (
        "lunar cycle",
        "without locking",
        "don't lock",
        "do not lock",
        "without rushing a yes",
        "without rushing a decision",
        "give major choices time",
        "time to turn",
        "time to decide",
    )
    if any(cue in low for cue in cues) or re.search(r"\blunar\b", low):
        return True
    return "big decisions" in low and bool(
        re.search(r"\btime\b|\bwait\b|don't lock|do not lock", low)
    )


def _assert_served_cue(hd_type: str, text: str) -> None:
    first = _first_sentence(text)
    if hd_type == "Manifestor":
        assert not re.match(r"^(Don't|Do not|Never)\b", first), text
        assert re.search(r"\binform(?:s|ed|ing)?\b|\bheads-up\b|\btell(?:s|ing)?\b", first, re.I), text
    elif hd_type == "Projector":
        assert re.search(r"\binvitat|\binvited\b|\brecognition\b|\brecognized\b", first, re.I), text
    elif hd_type == "Reflector":
        assert _reflector_ok(text), text


def test_catalog_lint():
    assert MOVE_HEADLINE_WINDOW_DAYS == 14
    assert len(MOMENT_MOVES) == 15
    assert set(MOMENT_MOVES) == {(hd_type, band) for hd_type in TYPES for band in BANDS}
    seen: set[str] = set()
    for (hd_type, band), lines in MOMENT_MOVES.items():
        assert len(lines) >= 14, (hd_type, band, len(lines))
        bucket_norms = []
        for index, line in enumerate(lines):
            assert EM_DASH not in line and EN_DASH not in line, line
            assert _word_count(line if line.endswith(".") else line + ".") <= MAIN_ACTION_MAX_WORDS, line
            words = _words(line)
            for banned in BANNED:
                assert banned not in words, (banned, line)
            norm = _norm_move_text(line)
            assert norm not in seen, line
            seen.add(norm)
            bucket_norms.append(norm)
            if hd_type == "Generator":
                assert re.search(r"\byes\b", _first_sentence(line), re.I), line
            elif hd_type == "Manifesting Generator":
                assert re.search(r"\byes\b", _first_sentence(line), re.I), line
                low = line.lower()
                if line not in ALLOWED_MG:
                    pivot = re.search(r"\b(pivot|accelerat\w*|second start)\b", low)
                    tell = re.search(r"\b(tell\w*|inform\w*)\b", low)
                    assert pivot and tell and tell.start() < pivot.start(), line
            else:
                _assert_served_cue(hd_type, line)
        assert len(set(bucket_norms)) == len(lines)
    assert len(seen) >= 210
    for key, seeds in SEEDS.items():
        have = list(MOMENT_MOVES[key])
        for seed in seeds:
            assert seed in have, seed


def test_no_chart_keeps_first_line():
    rx = build_prescription(
        natal={"type": "Projector", "defined_centers": ["Ajna"]},
        transit={"activations": [{"planet": "Moon", "gate": 24, "line": 2}]},
        overlay={"newly_defined_centers": [], "bridged_channels": []},
        energy_level=1,
        energy_label="Drained",
        preferred_space="focus",
        day_key="2026-04-01",
        history=[],
        chart_key=None,
        sky_changed=True,
        concrete_action=(SPACE_MICRO, "today.spaceMicro.alone"),
    )
    assert rx["move_text"] == _cap_words(MOMENT_MOVES[("Projector", "quiet")][0])
    assert rx["move_key"] == "today.move.Projector.quiet.0"
    assert rx["move_text"] != SPACE_MICRO
    assert rx["move_item_id"].startswith("today-move:")


def test_five_personas_fourteen_days():
    start = date(2026, 4, 1)
    histories: dict[str, list[dict]] = {p["chart_key"]: [] for p in PERSONAS}
    served: dict[str, list[str]] = {p["chart_key"]: [] for p in PERSONAS}
    for offset in range(14):
        day = (start + timedelta(days=offset)).isoformat()
        day_norms: dict[str, str] = {}
        for persona in PERSONAS:
            moon = 1 + (offset * 5 + int(persona["chart_key"])) % 64
            rx = build_prescription(
                natal={
                    "type": persona["hd_type"],
                    "defined_centers": persona["centers"],
                    "strategy": "",
                    "authority": "",
                },
                transit={"activations": [{"planet": "Moon", "gate": moon, "line": 1}]},
                overlay={"newly_defined_centers": [], "bridged_channels": []},
                energy_level=4,
                energy_label="Charged",
                preferred_space="focus",
                day_key=day,
                history=list(histories[persona["chart_key"]]),
                biohacking_unlocked=True,
                chart_key=persona["chart_key"],
                user_key="not-the-salt",
                sky_changed=True,
                concrete_action=(SPACE_MICRO, "today.spaceMicro.alone"),
            )
            text = str(rx["move_text"])
            norm = _norm_move_text(text)
            assert text != SPACE_MICRO
            assert str(rx["move_item_id"]).startswith("today-move:")
            slug = TYPE_SLUG[persona["hd_type"]]
            assert str(rx["move_key"]).startswith(f"today.move.{slug}.charged.")
            assert norm not in served[persona["chart_key"]], (persona["hd_type"], day, text)
            bucket = {_norm_move_text(line) for line in MOMENT_MOVES[(persona["hd_type"], "charged")]}
            assert norm in bucket
            if persona["hd_type"] in ("Manifestor", "Projector", "Reflector"):
                _assert_served_cue(persona["hd_type"], text)
            served[persona["chart_key"]].append(norm)
            day_norms[persona["chart_key"]] = norm
            histories[persona["chart_key"]].append(
                {
                    "item_id": rx["move_item_id"],
                    "day": day,
                    "label": text,
                    "done": False,
                }
            )
        assert len(set(day_norms.values())) == 5, day
        if offset == 0:
            first = PERSONAS[0]
            again = build_prescription(
                natal={"type": first["hd_type"], "defined_centers": first["centers"]},
                transit={"activations": [{"planet": "Moon", "gate": 1 + int(first["chart_key"]) % 64, "line": 1}]},
                overlay={"newly_defined_centers": [], "bridged_channels": []},
                energy_level=4,
                energy_label="Charged",
                preferred_space="focus",
                day_key=day,
                history=list(histories[first["chart_key"]]),
                chart_key=first["chart_key"],
                sky_changed=False,
                concrete_action=(SPACE_MICRO, "today.spaceMicro.alone"),
            )
            assert _norm_move_text(str(again["move_text"])) == day_norms[first["chart_key"]]
    for persona in PERSONAS:
        assert len(served[persona["chart_key"]]) == 14
        assert len(set(served[persona["chart_key"]])) == 14
