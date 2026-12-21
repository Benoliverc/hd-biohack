"""Fact-of-the-day selection. Lockstep with frontend/src/lib/hdFactOfTheDay.ts.

Deterministic. No LLM. A sky-literacy sentence is used only when that field
is actually true today. Logged-in selection is bank-first inside the seven
novelty-day window: an unused bank fact in monotonic novelty-day order wins
before a truthful sky key. Anonymous / no user_key ignores personal history
and still prefers a truthful sky sentence.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

# Same window as Move uniqueness (RECENT_MOVE_WINDOW_DAYS).
FACT_WINDOW_DAYS = 7

# Python date(1970, 1, 1).toordinal(). The frontend adds this to Unix day counts
# so both sides share one monotonic novelty-day index.
UNIX_EPOCH_ORDINAL = 719163

HD_FACT_KEYS: tuple[str, ...] = (
    "today.fact.0",
    "today.fact.1",
    "today.fact.2",
    "today.fact.3",
    "today.fact.4",
    "today.fact.5",
    "today.fact.6",
    "today.fact.7",
    "today.fact.8",
    "today.fact.9",
    "today.fact.10",
    "today.fact.11",
)

SKY_FACT_KEYS: dict[str, str] = {
    "moon": "today.skyFact.moon",
    "sun": "today.skyFact.sun",
    "hanging_pressure": "today.skyFact.hanging_pressure",
    "bridge": "today.skyFact.bridge",
    "newly_defined": "today.skyFact.newly_defined",
}

HD_FACTS_OF_THE_DAY: tuple[str, ...] = (
    "Your Type describes how your energy engages the world, not a personality quiz.",
    "Authority is how a decision lands for you. Strategy is how your Type meets the day.",
    "Defined centers are consistent in you; open centers take in others and amplify.",
    "A channel is two gates talking: a reliable theme when both ends are defined.",
    "Hanging gates wait for someone (or the sky) to complete the channel.",
    "The sky's transits temporarily light gates: today's weather on your chart.",
    "Generators wait for a sacral response; Manifestors inform before they initiate.",
    "Projectors wait for the invitation. Reflectors wait a lunar cycle on big decisions.",
    "Profile lines colour how your Type shows up: the costume, not the engine.",
    "Conditioning isn't failure; it's open centers sampling life until you choose.",
    "Not-self themes are pressure to act out of open centers: pause and check Authority.",
    "Aura is the field you walk in. Soul maps how two charts wire together.",
)

SKY_LITERACY_FACTS: dict[str, str] = {
    "moon": "The Moon changes gate every few days: today's lunar colour on your chart.",
    "sun": "The Sun holds one gate about six days: a weekly theme behind the Move.",
    "hanging_pressure": (
        "A hanging gate waits for the sky to bring the missing end: pressure is information, not a to-do."
    ),
    "bridge": (
        "A bridge is a temporary connection: for a while, the sky connects a gate you already have with the gate that completes it. It does not change your Type."
    ),
    "newly_defined": (
        "A newly defined center is temporary weather on an open center, not a change to Type."
    ),
}

VS_LITERACY_PRIORITY: tuple[str, ...] = (
    "moon",
    "sun",
    "hanging_pressure",
    "bridge",
    "newly_defined",
)

_PRIORITY = {field: i for i, field in enumerate(VS_LITERACY_PRIORITY)}
_BANK_BY_KEY = {key: HD_FACTS_OF_THE_DAY[i] for i, key in enumerate(HD_FACT_KEYS)}
_ALL_KEYS = set(HD_FACT_KEYS) | set(SKY_FACT_KEYS.values())
FACT_ITEM_PREFIX = "today-fact:"


def monotonic_novelty_index(day_key: str) -> int:
    """Days since 0001-01-01 (Python toordinal), matching the frontend picker."""
    ordinal = date.fromisoformat(day_key).toordinal()
    return ordinal


def bank_index_for_day(day_key: str) -> int:
    return monotonic_novelty_index(day_key) % len(HD_FACT_KEYS)


def fact_label_for_key(key: str) -> str:
    if key in _BANK_BY_KEY:
        return _BANK_BY_KEY[key]
    for field, fact_key in SKY_FACT_KEYS.items():
        if fact_key == key:
            return SKY_LITERACY_FACTS[field]
    return key


def _as_mapping(row: Any) -> dict[str, Any]:
    if isinstance(row, dict):
        return row
    return {
        "field": getattr(row, "field", ""),
        "from": getattr(row, "from_value", None) or getattr(row, "from", ""),
        "source": getattr(row, "source", ""),
        "key": getattr(row, "key", ""),
    }


def _is_real_sky_delta(row: Any) -> bool:
    data = _as_mapping(row)
    field = str(data.get("field") or "")
    # Continuity filler uses field "moon" with from "same conditioning" — not a Moon move.
    if field == "moon" and str(data.get("from") or "") == "same conditioning":
        return False
    return field in _PRIORITY


def truthful_sky_fields(
    vs_yesterday: list[Any] | None,
    daily_signal: Any | None,
) -> list[str]:
    """Sky-literacy fields that are actually true today, in VS_LITERACY_PRIORITY order."""
    found: list[str] = []
    for field in VS_LITERACY_PRIORITY:
        if any(
            _is_real_sky_delta(row) and str(_as_mapping(row).get("field") or "") == field
            for row in (vs_yesterday or [])
        ):
            found.append(field)

    signal = _as_mapping(daily_signal) if daily_signal else {}
    source = str(signal.get("source") or "")
    key = str(signal.get("key") or "")
    mapped: str | None = None
    if source in ("moon_gate", "moon_line"):
        mapped = "moon"
    elif source in ("sun_gate", "sun_line"):
        mapped = "sun"
    elif source == "hanging_pressure":
        mapped = "hanging_pressure"
    elif source == "conditioning":
        mapped = "newly_defined" if key.startswith("newly:") else "bridge"
    elif source == "continuity":
        mapped = "sun"
    if mapped and mapped not in found:
        found.append(mapped)
    found.sort(key=lambda field: _PRIORITY[field])
    return found


def _served_fact_state(
    history: list[dict[str, Any]] | None,
    day_key: str,
) -> tuple[str | None, dict[str, str]]:
    """(key already seeded today, key -> most recent earlier day inside the window)."""
    try:
        floor = (date.fromisoformat(day_key) - timedelta(days=FACT_WINDOW_DAYS)).isoformat()
    except ValueError:
        floor = ""
    today_key: str | None = None
    served: dict[str, str] = {}
    for row in history or []:
        item = str(row.get("item_id") or "")
        if not item.startswith(FACT_ITEM_PREFIX):
            continue
        key = item[len(FACT_ITEM_PREFIX) :]
        if key not in _ALL_KEYS:
            continue
        day = str(row.get("day") or "")
        if not day:
            continue
        if day == day_key:
            today_key = key
            continue
        if day > day_key or (floor and day < floor):
            continue
        if day > served.get(key, ""):
            served[key] = day
    return today_key, served


def _pack(key: str, *, sky_keyed: bool) -> dict[str, Any]:
    return {"key": key, "label": fact_label_for_key(key), "sky_keyed": sky_keyed}


def _first_unused_bank(served: dict[str, str], day_key: str) -> str | None:
    """Unused bank key, walking forward from this novelty day's monotonic index."""
    start = bank_index_for_day(day_key)
    for offset in range(len(HD_FACT_KEYS)):
        key = HD_FACT_KEYS[(start + offset) % len(HD_FACT_KEYS)]
        if key not in served:
            return key
    return None


def _first_unused_sky(served: dict[str, str], truthful: list[str]) -> str | None:
    """First truthful sky key not served in the window. Never invents a field."""
    for field in truthful:
        key = SKY_FACT_KEYS[field]
        if key not in served:
            return key
    return None


def select_hd_fact(
    *,
    day_key: str,
    vs_yesterday: list[Any] | None = None,
    daily_signal: Any | None = None,
    history: list[dict[str, Any]] | None = None,
    user_key: str | None = None,
) -> dict[str, Any]:
    """Pick today's fact key.

    Logged-in: keep today's seeded key. Otherwise walk unused bank facts in
    monotonic novelty-day order. A truthful sky-literacy key is used only when
    no unused bank key remains in the window. If every valid key was served,
    return the least-recent one. Never invent a sky claim.

    Anonymous / no user_key ignores personal history, prefers the first truthful
    sky-literacy key, then the monotonic bank fact, and may repeat that sky sentence.
    """
    personal = bool(user_key)
    today_key, served = _served_fact_state(history, day_key) if personal else (None, {})
    if personal and today_key:
        return _pack(today_key, sky_keyed=today_key in SKY_FACT_KEYS.values())

    truthful = truthful_sky_fields(vs_yesterday, daily_signal)
    if personal:
        key = _first_unused_bank(served, day_key) or _first_unused_sky(served, truthful)
    else:
        key = _first_unused_sky(served, truthful) or _first_unused_bank(served, day_key)
    if key:
        return _pack(key, sky_keyed=key in SKY_FACT_KEYS.values())

    valid = [SKY_FACT_KEYS[field] for field in truthful] + list(HD_FACT_KEYS)
    key = min(valid, key=lambda item: (served.get(item, ""), item))
    return _pack(key, sky_keyed=key in SKY_FACT_KEYS.values())
