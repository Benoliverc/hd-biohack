"""Fact-of-the-day selection. Lockstep with frontend/src/lib/hdFactOfTheDay.ts.

Deterministic. No LLM. Progressive 3-stage curriculum (42 core notes + 5 live
sky-literacy notes = 47 total). Logged-in users stay on Stage 1 foundations
until they have logged in at least STAGE_1_MIN_LOGINS (10) times (or visited
on 10 distinct novelty days). Stage 2 and Stage 3 prioritize notes relevant to
the user's own natal chart, weaving truthful live sky-literacy notes into
Stage 3. Anonymous / no user_key ignores personal history and still prefers a
truthful sky sentence.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

# Same window as Move uniqueness (RECENT_MOVE_WINDOW_DAYS).
FACT_WINDOW_DAYS = 7

# Progressive curriculum thresholds (login events or distinct prior novelty days).
STAGE_1_MIN_LOGINS = 10
STAGE_2_MIN_LOGINS = 24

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
    "today.fact.12",
    "today.fact.13",
    "today.fact.14",
    "today.fact.15",
    "today.fact.16",
    "today.fact.17",
    "today.fact.18",
    "today.fact.19",
    "today.fact.20",
    "today.fact.21",
    "today.fact.22",
    "today.fact.23",
    "today.fact.24",
    "today.fact.25",
    "today.fact.26",
    "today.fact.27",
    "today.fact.28",
    "today.fact.29",
    "today.fact.30",
    "today.fact.31",
    "today.fact.32",
    "today.fact.33",
    "today.fact.34",
    "today.fact.35",
    "today.fact.36",
    "today.fact.37",
    "today.fact.38",
    "today.fact.39",
    "today.fact.40",
    "today.fact.41",
)

STAGE_1_FACT_KEYS: tuple[str, ...] = (
    "today.fact.0",
    "today.fact.1",
    "today.fact.2",
    "today.fact.12",
    "today.fact.10",
    "today.fact.6",
    "today.fact.7",
    "today.fact.13",
    "today.fact.8",
    "today.fact.5",
    "today.fact.14",
    "today.fact.3",
    "today.fact.15",
    "today.fact.11",
)

STAGE_2_FACT_KEYS: tuple[str, ...] = (
    "today.fact.16",
    "today.fact.17",
    "today.fact.18",
    "today.fact.19",
    "today.fact.20",
    "today.fact.21",
    "today.fact.4",
    "today.fact.9",
    "today.fact.22",
    "today.fact.23",
    "today.fact.24",
    "today.fact.25",
    "today.fact.26",
    "today.fact.27",
)

STAGE_3_FACT_KEYS: tuple[str, ...] = (
    "today.fact.28",
    "today.fact.29",
    "today.fact.30",
    "today.fact.31",
    "today.fact.32",
    "today.fact.33",
    "today.fact.34",
    "today.fact.35",
    "today.fact.36",
    "today.fact.37",
    "today.fact.38",
    "today.fact.39",
    "today.fact.40",
    "today.fact.41",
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
    "Your Signature is the quiet signal that you are moving in tune with your energy.",
    "Manifesting Generators move in bursts and skip steps once something lights them up.",
    "Black lines show traits you recognize consciously; red lines show instincts your body runs automatically.",
    "Human Design is not a belief system; test one small cue in real life and watch what happens.",
    "Emotional Authority brings clarity after the mood wave settles, not at the high or the low.",
    "Sacral Authority answers in the body with an instant pull or a flat no, before the mind argues.",
    "Splenic Authority speaks once, softly, in the moment; overthinking usually drowns it out.",
    "Non-motor Authorities rely on hearing yourself talk, sensing the room, or giving decisions real time.",
    "Single Definition wires all your defined centers into one circuit, so you process choices on your own.",
    "Split Definition means your energy runs in separate islands; certain people or transits bridge the gap.",
    "An open Solar Plexus feels everyone else's mood loudly; pausing lets you check if the emotion is yours.",
    "An open Heart has nothing to prove; over-promising is usually borrowed willpower talking.",
    "An open Root absorbs other people's rush; slow your exhale before treating someone else's deadline as yours.",
    "An open Head and Ajna take in everyone's questions; you do not have to solve thoughts that are not yours.",
    "Without a defined Sacral, energy comes in waves from others; step away before you hit empty.",
    "Sacral, Solar Plexus, Heart, and Root are the four motors; they fuel action, feeling, will, and momentum.",
    "The four arrows at the top of your chart show how your body digests, notices, and takes in the world.",
    "Your top-left arrow points to how you best take in food and information, from focused to relaxed.",
    "Your bottom-left arrow describes the physical setting where your nervous system settles most easily.",
    "The two right-side arrows show what naturally catches your eye and the clean fuel behind your voice.",
    "Your Incarnation Cross is formed by your four Sun and Earth gates: a recurring life theme, not a job title.",
    "Line 1 builds safety through deep study; Line 3 discovers what works by testing life firsthand.",
    "Line 2 needs uninterrupted solo space for its gift; Line 4 thrives through trusted people and warm ties.",
    "Line 5 draws practical expectations from strangers; Line 6 shifts from trial to perspective over time.",
    "Your mind is brilliant at spotting patterns for others, while your Authority handles your own decisions.",
    "When you hold one end of a channel and someone else holds the other, sparks fly and the pull feels instant.",
    "When two people share the same complete channel, you recognize each other's rhythm with less explaining.",
    "When one person holds a full channel and the other has one gate or none, naming the pace prevents quiet friction.",
    "The Throat turns energy into words and action; when it is open, waiting for the room makes your voice land harder.",
    "Unlearning borrowed habits happens gradually; one honest pause a day changes more than trying to do it all at once.",
)

SKY_LITERACY_FACTS: dict[str, str] = {
    "moon": "The Moon changes gate every few days: today's lunar colour on your chart.",
    "sun": "The Sun holds one gate about six days: a weekly theme behind the Move.",
    "hanging_pressure": (
        "A hanging gate waits for the sky to bring the missing end: pressure is information, not a to-do."
    ),
    "bridge": (
        "A bridge is temporary: for a while, the sky connects a gate you already have with the gate that completes it. It is not a Type change."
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

_ALL_CENTERS = frozenset(
    {
        "Head",
        "Ajna",
        "Throat",
        "G",
        "Heart",
        "Solar_Plexus",
        "Sacral",
        "Spleen",
        "Root",
    }
)
_MOTORS = frozenset({"Sacral", "Solar_Plexus", "Heart", "Root"})
_PRIORITY = {field: i for i, field in enumerate(VS_LITERACY_PRIORITY)}
_BANK_BY_KEY = {key: HD_FACTS_OF_THE_DAY[i] for i, key in enumerate(HD_FACT_KEYS)}
_ALL_KEYS = set(HD_FACT_KEYS) | set(SKY_FACT_KEYS.values())
_SKY_VALUES = set(SKY_FACT_KEYS.values())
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


def _served_fact_progress(
    history: list[dict[str, Any]] | None,
    day_key: str,
) -> tuple[str | None, dict[str, str], dict[str, str], int]:
    """Return (today_key, all_served, recent_served, prior_fact_days).

    all_served maps key -> most recent day strictly before day_key (all time in history).
    recent_served restricts all_served to the FACT_WINDOW_DAYS novelty window.
    prior_fact_days counts distinct prior novelty days where a fact was offered.
    """
    try:
        floor = (date.fromisoformat(day_key) - timedelta(days=FACT_WINDOW_DAYS)).isoformat()
    except ValueError:
        floor = ""
    today_key: str | None = None
    all_served: dict[str, str] = {}
    recent_served: dict[str, str] = {}
    prior_days: set[str] = set()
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
        if day > day_key:
            continue
        prior_days.add(day)
        if day > all_served.get(key, ""):
            all_served[key] = day
        if (not floor or day >= floor) and day > recent_served.get(key, ""):
            recent_served[key] = day
    return today_key, all_served, recent_served, len(prior_days)


def _center_set(raw: Any) -> set[str]:
    if not raw:
        return set()
    return {str(c) for c in raw}


def _profile_lines(natal: dict[str, Any]) -> set[str]:
    prof = str(natal.get("profile") or "")
    return {ch for ch in prof if ch in "123456"}


def _chart_relevance_score(key: str, natal: dict[str, Any] | None) -> int:
    """Rank Stage 2/3 curriculum notes higher when they match the user's natal chart."""
    if not natal:
        return 0
    authority = str(natal.get("authority") or "").strip().lower()
    definition = str(natal.get("definition") or "").strip().lower()
    defined = _center_set(natal.get("defined_centers"))
    raw_open = _center_set(natal.get("undefined_centers"))
    open_centers = raw_open if raw_open else (_ALL_CENTERS - defined if defined else set())
    lines = _profile_lines(natal)
    hanging = natal.get("hanging_gates")
    has_hanging = bool(hanging)
    has_vars = any(
        natal.get(field) for field in ("digestion", "environment", "perspective", "motivation")
    )
    has_cross = bool(natal.get("incarnation_cross"))

    if key == "today.fact.16":
        return 3 if "emotional" in authority else 0
    if key == "today.fact.17":
        return 3 if "sacral" in authority else 0
    if key == "today.fact.18":
        return 3 if "splenic" in authority or "spleen" in authority else 0
    if key == "today.fact.19":
        non_motor = ("ego", "heart", "self", "mental", "lunar", "outer", "none", "env")
        return 3 if any(tok in authority for tok in non_motor) else 0
    if key == "today.fact.20":
        return 3 if "single" in definition else 0
    if key == "today.fact.21":
        return 3 if "split" in definition else 0
    if key == "today.fact.4":
        return 2 if has_hanging else 0
    if key == "today.fact.9":
        return 2 if open_centers else 1
    if key == "today.fact.22":
        return 2 if "Solar_Plexus" in open_centers else 0
    if key == "today.fact.23":
        return 2 if "Heart" in open_centers else 0
    if key == "today.fact.24":
        return 2 if "Root" in open_centers else 0
    if key == "today.fact.25":
        return 2 if ("Head" in open_centers or "Ajna" in open_centers) else 0
    if key == "today.fact.26":
        return 2 if "Sacral" in open_centers else 0
    if key == "today.fact.27":
        return 2 if (defined & _MOTORS) else 0
    if key in ("today.fact.28", "today.fact.29", "today.fact.30", "today.fact.31"):
        return 2 if has_vars else 1
    if key == "today.fact.32":
        return 2 if has_cross else 1
    if key == "today.fact.33":
        return 2 if (lines & {"1", "3"}) else 0
    if key == "today.fact.34":
        return 2 if (lines & {"2", "4"}) else 0
    if key == "today.fact.35":
        return 2 if (lines & {"5", "6"}) else 0
    if key == "today.fact.40":
        return 2 if "Throat" in open_centers else 1
    if key in ("today.fact.36", "today.fact.37", "today.fact.38", "today.fact.39", "today.fact.41"):
        return 1
    return 0


def _ordered_stage(keys: tuple[str, ...], natal: dict[str, Any] | None) -> list[str]:
    indexed = list(enumerate(keys))
    indexed.sort(key=lambda pair: (-_chart_relevance_score(pair[1], natal), pair[0]))
    return [key for _idx, key in indexed]


def _first_unseen(keys: tuple[str, ...] | list[str], served: dict[str, str]) -> str | None:
    for key in keys:
        if key not in served:
            return key
    return None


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
    """First truthful sky key not served yet. Never invents a field."""
    for field in truthful:
        key = SKY_FACT_KEYS[field]
        if key not in served:
            return key
    return None


def _least_recent_key(
    candidates: list[str],
    all_served: dict[str, str],
    recent_served: dict[str, str],
) -> str:
    outside_window = [k for k in candidates if k not in recent_served]
    pool = outside_window if outside_window else candidates
    return min(pool, key=lambda item: (all_served.get(item, ""), item))


def select_hd_fact(
    *,
    day_key: str,
    vs_yesterday: list[Any] | None = None,
    daily_signal: Any | None = None,
    history: list[dict[str, Any]] | None = None,
    user_key: str | None = None,
    login_count: int | None = None,
    natal: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Pick today's Daily HD Note key.

    Logged-in users follow the 3-stage curriculum:
      - Stage 1 (Foundations, 14 notes): stays active while
        max(login_count, prior_fact_days) < STAGE_1_MIN_LOGINS (10).
      - Stage 2 (Reading Your Chart, 14 notes): active until engagement >= 24,
        ordered by relevance to the user's natal chart.
      - Stage 3 (Going Deeper, 14 notes): ordered by natal chart relevance,
        weaving truthful live sky-literacy notes in every 4th prior day once
        prior_fact_days >= 24. Once exhausted, wraps cleanly respecting the
        7-day no-repeat window.

    Anonymous / no user_key ignores personal history, prefers the first truthful
    sky-literacy key, then the monotonic bank fact, and may repeat that sky sentence.
    """
    personal = bool(user_key)
    if not personal:
        truthful = truthful_sky_fields(vs_yesterday, daily_signal)
        key = _first_unused_sky({}, truthful) or _first_unused_bank({}, day_key)
        assert key is not None
        return _pack(key, sky_keyed=key in _SKY_VALUES)

    today_key, all_served, recent_served, prior_fact_days = _served_fact_progress(history, day_key)
    if today_key:
        return _pack(today_key, sky_keyed=today_key in _SKY_VALUES)

    truthful = truthful_sky_fields(vs_yesterday, daily_signal)
    engagement = max(int(login_count or 0), prior_fact_days)

    if engagement < STAGE_1_MIN_LOGINS:
        stage1_pick = _first_unseen(STAGE_1_FACT_KEYS, all_served)
        if stage1_pick:
            return _pack(stage1_pick, sky_keyed=False)
        wrap_key = _least_recent_key(list(STAGE_1_FACT_KEYS), all_served, recent_served)
        return _pack(wrap_key, sky_keyed=False)

    stage2_order = _ordered_stage(STAGE_2_FACT_KEYS, natal)
    if engagement < STAGE_2_MIN_LOGINS:
        stage2_pick = _first_unseen(stage2_order, all_served)
        if stage2_pick:
            return _pack(stage2_pick, sky_keyed=False)

    stage3_order = _ordered_stage(STAGE_3_FACT_KEYS, natal)
    if prior_fact_days >= STAGE_2_MIN_LOGINS and prior_fact_days % 4 == 0:
        sky_weave = _first_unused_sky(all_served, truthful)
        if sky_weave:
            return _pack(sky_weave, sky_keyed=True)

    pick = (
        _first_unseen(stage3_order, all_served)
        or _first_unseen(stage2_order, all_served)
        or _first_unseen(STAGE_1_FACT_KEYS, all_served)
        or _first_unused_sky(all_served, truthful)
    )
    if pick:
        return _pack(pick, sky_keyed=pick in _SKY_VALUES)

    valid = [SKY_FACT_KEYS[field] for field in truthful] + list(HD_FACT_KEYS)
    wrap_key = _least_recent_key(valid, all_served, recent_served)
    return _pack(wrap_key, sky_keyed=wrap_key in _SKY_VALUES)
