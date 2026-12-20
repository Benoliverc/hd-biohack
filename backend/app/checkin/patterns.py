"""Deterministic Your patterns review. No LLM calls.

Reads completed Move reflections, groups same-sky logs into gap-tolerant
spells, and returns at most three plain pattern lines plus recent notes.
This module never writes, seeds, or commits rows.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..models import ProtocolCompletion
from .recall import (
    LOOKBACK_DAYS,
    RECALL_KIND,
    VALID_REFLECTIONS,
    group_spells,
    row_centers,
    row_moment,
)

KNOWN_MOMENTS = frozenset(
    {
        "quiet_sky",
        "emotional_wave",
        "borrowed_fuel",
        "mental_pressure",
        "surplus",
        "recover",
    }
)
FACT_KIND = "fact"
PATTERN_MIN_ROWS = 8
PATTERN_MIN_SPELLS = 4
CANDIDATE_MIN_ROWS = 3
CANDIDATE_MIN_SPELLS = 2
CANDIDATE_MIN_TONED = 2
OTHER_MIN_ROWS = 4
OTHER_MIN_TONED = 2
SHARE_FLOOR = 2.0 / 3.0
CONTRAST_FLOOR = 1.0 / 3.0
MAX_PATTERN_LINES = 3
MAX_NOTES = 3


def _item_id(row: ProtocolCompletion) -> str:
    return str(row.item_id or "")


def _query_eligible_rows(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
) -> list[ProtocolCompletion]:
    floor = today_day - timedelta(days=LOOKBACK_DAYS)
    rows = (
        db.query(ProtocolCompletion)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
            ProtocolCompletion.day >= floor,
            ProtocolCompletion.day <= today_day,
            ProtocolCompletion.done.is_(True),
            ProtocolCompletion.reflection.in_(tuple(VALID_REFLECTIONS)),
            ProtocolCompletion.kind != RECALL_KIND,
            ProtocolCompletion.kind != FACT_KIND,
            or_(
                ProtocolCompletion.item_id == "today-move",
                ProtocolCompletion.item_id.like("today-move:%"),
            ),
        )
        .order_by(ProtocolCompletion.day.asc(), ProtocolCompletion.id.asc())
        .all()
    )
    eligible: list[ProtocolCompletion] = []
    for row in rows:
        item_id = _item_id(row)
        if item_id.startswith("recall:") or item_id.startswith("fact:"):
            continue
        eligible.append(row)
    return eligible


def _spell_tone(spell: list[ProtocolCompletion]) -> str:
    aligned = sum(1 for row in spell if row.reflection == "aligned")
    stretched = sum(1 for row in spell if row.reflection == "stretched")
    if aligned > stretched:
        return "aligned"
    if stretched > aligned:
        return "stretched"
    return "mixed"


def _toned_spells(rows: list[ProtocolCompletion]) -> list[str]:
    tones: list[str] = []
    for spell in group_spells(rows):
        tone = _spell_tone(spell)
        if tone != "mixed":
            tones.append(tone)
    return tones


def _aligned_share(tones: list[str]) -> float | None:
    if not tones:
        return None
    aligned = sum(1 for tone in tones if tone == "aligned")
    return aligned / len(tones)


def _known_moment(row: ProtocolCompletion) -> str | None:
    moment = row_moment(row)
    if moment in KNOWN_MOMENTS:
        return moment
    return None


def _candidate_kind(aligned_share: float, other_share: float, *, prefix: str) -> str | None:
    if aligned_share >= SHARE_FLOOR and (aligned_share - other_share) >= CONTRAST_FLOOR:
        return f"{prefix}_aligned"
    stretched_share = 1.0 - aligned_share
    if stretched_share >= SHARE_FLOOR and (other_share - aligned_share) >= CONTRAST_FLOOR:
        return f"{prefix}_stretched"
    return None


def _moment_candidate(
    moment: str,
    eligible: list[ProtocolCompletion],
) -> dict[str, Any] | None:
    rows_m = [row for row in eligible if _known_moment(row) == moment]
    other_rows = [
        row
        for row in eligible
        if _known_moment(row) is not None and _known_moment(row) != moment
    ]
    spells_m = group_spells(rows_m)
    toned_m = _toned_spells(rows_m)
    toned_other = _toned_spells(other_rows)
    if (
        len(rows_m) < CANDIDATE_MIN_ROWS
        or len(spells_m) < CANDIDATE_MIN_SPELLS
        or len(toned_m) < CANDIDATE_MIN_TONED
        or len(other_rows) < OTHER_MIN_ROWS
        or len(toned_other) < OTHER_MIN_TONED
    ):
        return None
    aligned_m = _aligned_share(toned_m)
    aligned_other = _aligned_share(toned_other)
    if aligned_m is None or aligned_other is None:
        return None
    kind = _candidate_kind(aligned_m, aligned_other, prefix="moment")
    if kind is None:
        return None
    return {
        "kind": kind,
        "moment": moment,
        "center": None,
        "strength": abs(aligned_m - aligned_other),
        "toned": len(toned_m),
        "key": moment,
    }


def _center_candidate(
    center: str,
    eligible: list[ProtocolCompletion],
) -> dict[str, Any] | None:
    rows_c = [row for row in eligible if center in row_centers(row)]
    other_rows = [row for row in eligible if center not in row_centers(row)]
    spells_c = group_spells(rows_c)
    toned_c = _toned_spells(rows_c)
    toned_other = _toned_spells(other_rows)
    if (
        len(rows_c) < CANDIDATE_MIN_ROWS
        or len(spells_c) < CANDIDATE_MIN_SPELLS
        or len(toned_c) < CANDIDATE_MIN_TONED
        or len(other_rows) < OTHER_MIN_ROWS
        or len(toned_other) < OTHER_MIN_TONED
    ):
        return None
    aligned_c = _aligned_share(toned_c)
    aligned_other = _aligned_share(toned_other)
    if aligned_c is None or aligned_other is None:
        return None
    kind = _candidate_kind(aligned_c, aligned_other, prefix="center")
    if kind is None:
        return None
    return {
        "kind": kind,
        "moment": None,
        "center": center,
        "strength": abs(aligned_c - aligned_other),
        "toned": len(toned_c),
        "key": center,
    }


def _select_patterns(eligible: list[ProtocolCompletion]) -> list[dict[str, Any]]:
    if len(eligible) < PATTERN_MIN_ROWS:
        return []
    if len(group_spells(eligible)) < PATTERN_MIN_SPELLS:
        return []

    candidates: list[dict[str, Any]] = []
    moments = sorted({m for row in eligible if (m := _known_moment(row))})
    for moment in moments:
        candidate = _moment_candidate(moment, eligible)
        if candidate is not None:
            candidates.append(candidate)

    centers = sorted({center for row in eligible for center in row_centers(row)})
    for center in centers:
        candidate = _center_candidate(center, eligible)
        if candidate is not None:
            candidates.append(candidate)

    candidates.sort(key=lambda item: (-item["strength"], -item["toned"], item["key"]))
    selected: list[dict[str, Any]] = []
    seen_moments: set[str] = set()
    seen_centers: set[str] = set()
    for candidate in candidates:
        moment = candidate["moment"]
        center = candidate["center"]
        if moment and moment in seen_moments:
            continue
        if center and center in seen_centers:
            continue
        selected.append(
            {
                "kind": candidate["kind"],
                "moment": moment,
                "center": center,
            }
        )
        if moment:
            seen_moments.add(moment)
        if center:
            seen_centers.add(center)
        if len(selected) >= MAX_PATTERN_LINES:
            break
    return selected


def _note_has_sky(row: ProtocolCompletion) -> bool:
    return _known_moment(row) is not None or bool(row_centers(row))


def _select_notes(eligible: list[ProtocolCompletion]) -> list[dict[str, Any]]:
    noted = []
    for row in eligible:
        note = (row.note or "").strip()
        if not note or not _note_has_sky(row):
            continue
        noted.append(row)
    noted.sort(key=lambda row: (row.day, row.id or 0), reverse=True)
    notes: list[dict[str, Any]] = []
    for row in noted[:MAX_NOTES]:
        notes.append(
            {
                "day": row.day.isoformat(),
                "note": (row.note or "").strip(),
                "moment": _known_moment(row),
                "centers": row_centers(row),
            }
        )
    return notes


def build_experiment_patterns(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
) -> dict[str, Any]:
    """Return earned pattern lines and recent notes. Read-only."""
    eligible = _query_eligible_rows(
        db,
        user_id=user_id,
        chart_id=chart_id,
        today_day=today_day,
    )
    return {
        "as_of": today_day.isoformat(),
        "patterns": _select_patterns(eligible),
        "notes": _select_notes(eligible),
    }
