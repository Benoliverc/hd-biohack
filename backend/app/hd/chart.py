"""Full Human Design chart + transit composite calculation."""
from __future__ import annotations

import copy
from datetime import datetime, timedelta, timezone
from functools import lru_cache
import threading
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from .channels import active_channels, defined_centers, hanging_gates
from .environment import environment_from_node_longitudes, with_environment
from .ephemeris import _SWE_LOCK, datetime_to_jd, find_design_jd, positions_at
from .incarnation_cross import incarnation_cross_for_chart, with_incarnation_cross
from .mandala import longitude_to_gate_line, opposite_gate
from .variables import variables_from_longitudes, with_variables
from .type_authority import (
    derive_authority,
    derive_definition,
    derive_profile,
    derive_strategy,
    derive_type,
)

_TF_INSTANCE = None
_TF_LOCK = threading.Lock()


def get_timezone_finder():
    """Shared lazy TimezoneFinder singleton (in_memory=True for thread safety)."""
    global _TF_INSTANCE
    if _TF_INSTANCE is None:
        with _TF_LOCK:
            if _TF_INSTANCE is None:
                from timezonefinder import TimezoneFinder

                _TF_INSTANCE = TimezoneFinder(in_memory=True)
    return _TF_INSTANCE


def resolve_timezone_at(lat: float, lon: float) -> str | None:
    """Thread-safe IANA timezone lookup with POSIX Etc/GMT longitude fallback for open water."""
    tf = get_timezone_finder()
    with _TF_LOCK:
        tz_name = tf.timezone_at(lat=lat, lng=lon)
    if tz_name:
        return tz_name
    if -90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0:
        offset = max(-12, min(12, int(round(lon / 15.0))))
        if offset == 0:
            return "UTC"
        # POSIX Etc/GMT sign is inverted relative to UTC east/west offsets.
        return f"Etc/GMT{-offset:+d}"
    return None


def is_ambiguous_local_time(
    year: int,
    month: int,
    day: int,
    hour: int,
    minute: int,
    second: int,
    tz_name: str,
) -> bool:
    """Return True when a local civil wall clock occurred twice (DST fall-back)."""
    tz = ZoneInfo(tz_name)
    dt0 = datetime(year, month, day, hour, minute, second, tzinfo=tz, fold=0).astimezone(timezone.utc)
    dt1 = datetime(year, month, day, hour, minute, second, tzinfo=tz, fold=1).astimezone(timezone.utc)
    return dt0 != dt1

PLANET_ORDER = [
    "Sun", "Earth", "Moon", "North_Node", "South_Node",
    "Mercury", "Venus", "Mars", "Jupiter", "Saturn",
    "Uranus", "Neptune", "Pluto",
]

FAST_TRANSIT_PLANETS: frozenset[str] = frozenset({
    "Sun", "Earth", "Moon", "Mercury", "Venus", "Mars",
})
SLOW_TRANSIT_PLANETS: frozenset[str] = frozenset({
    "Jupiter", "Saturn", "North_Node", "South_Node", "Uranus", "Neptune", "Pluto",
})


def daily_overlay_weather(
    overlay: dict[str, Any] | None,
) -> tuple[set[str], list[dict[str, Any]], bool]:
    """Return (daily_newly_defined_centers, daily_bridges, has_seasonal_bridges).

    Legacy synthetic overlays with neither ``daily_newly_defined_centers`` nor
    any ``pace`` tag on bridged rows fall back to all bridges/centers so unit
    tests without pace metadata keep their existing contract.
    """
    ov = overlay or {}
    all_bridges = [b for b in (ov.get("bridged_channels") or []) if isinstance(b, dict)]
    has_pace_meta = ("daily_newly_defined_centers" in ov) or any("pace" in b for b in all_bridges)
    if not has_pace_meta:
        newly = {str(c) for c in (ov.get("newly_defined_centers") or [])}
        return newly, all_bridges, False
    daily_bridges = [b for b in all_bridges if b.get("pace") != "season"]
    has_seasonal = any(b.get("pace") == "season" for b in all_bridges)
    if "daily_newly_defined_centers" in ov:
        daily_newly = {str(c) for c in (ov.get("daily_newly_defined_centers") or [])}
    elif daily_bridges:
        daily_newly = {str(c) for c in (ov.get("newly_defined_centers") or [])}
    else:
        daily_newly = set()
    return daily_newly, daily_bridges, has_seasonal


class NonExistentLocalTimeError(ValueError):
    """Raised when a local civil time never occurred because clocks jumped forward."""


def local_birth_to_utc(
    year: int, month: int, day: int,
    hour: int, minute: int, second: int,
    lat: float, lon: float,
) -> tuple[datetime, str]:
    """Convert local civil birth time at lat/lon to exact UTC using IANA TZDB.

    Ambiguous fall-back times (the repeated hour when clocks move back) use
    fold=0, the first occurrence of that wall clock, which is still on summer
    time. Example: Europe/Brussels 2023-10-29 02:30 maps to 00:30 UTC.

    Non-existent spring-forward times (the skipped hour when clocks jump
    ahead) are rejected with NonExistentLocalTimeError. Detection round-trips
    local.astimezone(timezone.utc).astimezone(tz) and compares the wall clock.
    Silently shifting the birth time would compute a different chart, so the
    caller should treat this as a validation error.
    """
    tz_name = resolve_timezone_at(lat, lon)
    if not tz_name:
        raise ValueError(f"Could not resolve timezone for ({lat}, {lon})")
    try:
        tz = ZoneInfo(tz_name)
        # fold=0 is the documented policy for ambiguous fall-back wall clocks.
        local = datetime(year, month, day, hour, minute, second, tzinfo=tz, fold=0)
        utc = local.astimezone(timezone.utc)
    except (ZoneInfoNotFoundError, OverflowError) as exc:
        raise ValueError("Invalid timezone or birth date.") from exc
    roundtrip = utc.astimezone(tz)
    wall = (year, month, day, hour, minute, second)
    got = (
        roundtrip.year, roundtrip.month, roundtrip.day,
        roundtrip.hour, roundtrip.minute, roundtrip.second,
    )
    if got != wall:
        raise NonExistentLocalTimeError(
            "Local birth time does not exist because clocks jumped forward "
            "for daylight saving time. Enter a time that occurred."
        )
    return utc, tz_name


def _activations(positions: dict, color: str) -> list[dict]:
    sun_gate, sun_line = longitude_to_gate_line(positions["Sun"].longitude)
    nn_gate, nn_line = longitude_to_gate_line(positions["North_Node"].longitude)
    rows = []
    for name in PLANET_ORDER:
        pos = positions[name]
        if name == "Earth":
            gate, line = opposite_gate(sun_gate), sun_line
        elif name == "South_Node":
            gate, line = opposite_gate(nn_gate), nn_line
        else:
            gate, line = longitude_to_gate_line(pos.longitude)
        rows.append({
            "planet": name,
            "longitude": float(pos.longitude),
            "gate": gate,
            "line": line,
            "label": f"{gate}.{line}",
            "color": color,
        })
    return rows


def calculate_chart(
    year: int, month: int, day: int,
    hour: int, minute: int, second: int = 0,
    lat: float = 0.0, lon: float = 0.0,
    birth_utc: datetime | None = None,
    timezone_name: str | None = None,
) -> dict[str, Any]:
    """Compute complete natal Human Design chart."""
    ambiguous_local = False
    if birth_utc is None:
        birth_utc, timezone_name = local_birth_to_utc(
            year, month, day, hour, minute, second, lat, lon
        )
        ambiguous_local = is_ambiguous_local_time(
            year, month, day, hour, minute, second, timezone_name
        )
    else:
        if birth_utc.tzinfo is None:
            birth_utc = birth_utc.replace(tzinfo=timezone.utc)
        else:
            birth_utc = birth_utc.astimezone(timezone.utc)

    pers_jd = datetime_to_jd(birth_utc)
    design_jd = find_design_jd(pers_jd, target_arc=88.0)

    personality = positions_at(pers_jd)
    design = positions_at(design_jd)

    pers_act = _activations(personality, "personality")
    des_act = _activations(design, "design")

    all_gates: set[int] = {a["gate"] for a in pers_act + des_act}
    channels = active_channels(all_gates)
    defined = defined_centers(channels)
    hd_type = derive_type(defined, channels)
    authority = derive_authority(defined, channels, hd_type)
    strategy = derive_strategy(hd_type)
    definition = derive_definition(defined, channels)

    sun_p = next(a for a in pers_act if a["planet"] == "Sun")
    sun_d = next(a for a in des_act if a["planet"] == "Sun")
    profile = derive_profile(sun_p["line"], sun_d["line"])
    # Environment = Color of the Design Nodes (NN, checked against SN). Exact longitudes, not
    # the rounded activation copies.
    environment = environment_from_node_longitudes(
        design["North_Node"].longitude, design["South_Node"].longitude
    )
    # Digestion, Perspective, and Motivation use the same exact longitudes as
    # Environment, not the rounded activation copies.
    variables = variables_from_longitudes(
        design_sun=design["Sun"].longitude,
        personality_sun=personality["Sun"].longitude,
        personality_north=personality["North_Node"].longitude,
        personality_south=personality["South_Node"].longitude,
    )
    cross = incarnation_cross_for_chart({
        "profile": profile,
        "personality": pers_act,
        "design": des_act,
    })

    # Design datetime for transparency
    design_dt = _jd_to_datetime(design_jd)

    return {
        "birth_utc": birth_utc.isoformat(),
        "design_utc": design_dt.isoformat(),
        "timezone": timezone_name,
        "ambiguous_local_time": ambiguous_local,
        "lat": lat,
        "lon": lon,
        "personality": pers_act,
        "design": des_act,
        "activated_gates": sorted(all_gates),
        "channels": channels,
        "defined_centers": sorted(defined),
        "undefined_centers": sorted(set(_all_centers()) - defined),
        "hanging_gates": hanging_gates(all_gates),
        "type": hd_type,
        "strategy": strategy,
        "authority": authority,
        "definition": definition,
        "profile": profile,
        **environment,
        **variables,
        **({} if cross is None else {"incarnation_cross": cross}),
        "sun_personality": sun_p["label"],
        "sun_design": sun_d["label"],
        "personality_jd": pers_jd,
        "design_jd": design_jd,
        "design_solar_arc_check": _arc_check(pers_jd, design_jd),
    }


def present_chart(chart: Any) -> Any:
    """Read-time Environment, Variables, and Incarnation Cross.

    Older saved rows gain the fields on read. Stored JSON is never mutated.
    """
    return with_incarnation_cross(with_variables(with_environment(chart)))


def _all_centers() -> set[str]:
    return {
        "Head", "Ajna", "Throat", "G", "Heart",
        "Solar_Plexus", "Sacral", "Spleen", "Root",
    }


def _jd_to_datetime(jd: float) -> datetime:
    year, month, day, hour = swe_revjul(jd)
    return datetime(year, month, day, tzinfo=timezone.utc) + timedelta(
        seconds=int(round(hour * 3600))
    )


def swe_revjul(jd: float) -> tuple[int, int, int, float]:
    import swisseph as swe
    with _SWE_LOCK:
        y, m, d, h = swe.revjul(jd, swe.GREG_CAL)
    return int(y), int(m), int(d), float(h)


def _arc_check(pers_jd: float, design_jd: float) -> float:
    from .ephemeris import sun_longitude
    arc = (sun_longitude(pers_jd) - sun_longitude(design_jd)) % 360.0
    return round(arc, 6)


@lru_cache(maxsize=4096)
def _calculate_transits_cached(utc_epoch_sec: int) -> dict[str, Any]:
    utc_dt = datetime.fromtimestamp(utc_epoch_sec, tz=timezone.utc)
    jd = datetime_to_jd(utc_dt)
    positions = positions_at(jd)
    activations = _activations(positions, "transit")
    gates = {a["gate"] for a in activations}
    return {
        "at_utc": utc_dt.isoformat(),
        "activations": activations,
        "activated_gates": sorted(gates),
        "channels": active_channels(gates),
        "sun_earth": {
            "sun": next(a for a in activations if a["planet"] == "Sun"),
            "earth": next(a for a in activations if a["planet"] == "Earth"),
        },
    }


def _calculate_transits_ro(when: datetime | None = None) -> dict[str, Any]:
    """Read-only cached transit dict without deepcopy (do not mutate caller result)."""
    when = when or datetime.now(timezone.utc)
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    utc = when.astimezone(timezone.utc)
    return _calculate_transits_cached(int(utc.timestamp()))


def calculate_transits(when: datetime | None = None) -> dict[str, Any]:
    """Current planetary positions mapped to gates/lines (cached by UTC second)."""
    return copy.deepcopy(_calculate_transits_ro(when))


def planet_display_name(name: str) -> str:
    """Planet label used by the planetary gates table, with official node names."""
    if name == "North_Node":
        return "North Node"
    if name == "South_Node":
        return "South Node"
    return name.replace("_", " ") if "_" in name else name


def _annotate_bridged_channel(
    channel: dict[str, Any],
    natal_gates: set[int],
    transit: dict[str, Any],
) -> dict[str, Any]:
    """Attach natal/sky ownership, kind, and sky planets to one bridged row."""
    gates = [int(g) for g in (channel.get("gates") or [])]
    xor = len(gates) >= 2 and (gates[0] in natal_gates) ^ (gates[1] in natal_gates)
    if xor:
        kind = "hanging"
        natal_end = [g for g in gates if g in natal_gates]
        transit_end = [g for g in gates if g not in natal_gates]
    else:
        kind = "transit_transit"
        natal_end = []
        transit_end = list(gates)

    transit_end_set = set(transit_end)
    by_planet: dict[str, dict[str, Any]] = {}
    extras: list[dict[str, Any]] = []
    for act in transit.get("activations") or []:
        if not isinstance(act, dict):
            continue
        raw_gate = act.get("gate")
        if raw_gate is None:
            continue
        try:
            gate = int(raw_gate)
        except (TypeError, ValueError):
            continue
        if gate not in transit_end_set:
            continue
        planet = str(act.get("planet") or "")
        row = {
            "name": planet_display_name(planet),
            "gate": gate,
            "line": int(act["line"]) if act.get("line") is not None else 0,
        }
        if planet in PLANET_ORDER:
            by_planet[planet] = row
        else:
            extras.append(row)

    transit_planets: list[dict[str, Any]] = []
    for name in PLANET_ORDER:
        if name in by_planet:
            transit_planets.append(by_planet[name])
    transit_planets.extend(extras)

    return {
        "gates": gates,
        "name": channel.get("name") or "",
        "centers": list(channel.get("centers") or []),
        "natal_gates": natal_end,
        "transit_gates": transit_end,
        "transit_planets": transit_planets,
        "kind": kind,
    }


def overlay_transits(natal: dict[str, Any], transit: dict[str, Any]) -> dict[str, Any]:
    """Composite: natal + current transits → bridged channels, newly defined centers."""
    natal_gates = set(natal["activated_gates"])
    transit_gates = set(transit["activated_gates"])
    composite_gates = natal_gates | transit_gates

    natal_channels = natal["channels"]
    natal_defined = set(natal["defined_centers"])
    composite_channels = active_channels(composite_gates)
    composite_defined = defined_centers(composite_channels)

    # Bridged: channels that become complete only with transit gates
    natal_keys = {frozenset(c["gates"]) for c in natal_channels}
    bridged = [
        c for c in composite_channels
        if frozenset(c["gates"]) not in natal_keys
        and (
            (c["gates"][0] in natal_gates and c["gates"][1] in transit_gates)
            or (c["gates"][1] in natal_gates and c["gates"][0] in transit_gates)
            or (c["gates"][0] in transit_gates and c["gates"][1] in transit_gates)
        )
    ]
    # Prefer hanging-gate bridges (personal conditioning)
    hanging = natal.get("hanging_gates", [])
    missing = {h["missing"] for h in hanging}
    personal_bridges = [
        c for c in bridged
        if c["gates"][0] in missing or c["gates"][1] in missing
        or (c["gates"][0] in natal_gates) ^ (c["gates"][1] in natal_gates)
    ]

    activations = transit.get("activations") or []
    slow_transit_gates = {
        int(a["gate"])
        for a in activations
        if isinstance(a, dict)
        and a.get("gate") is not None
        and str(a.get("planet") or "") not in FAST_TRANSIT_PLANETS
    }
    slow_channel_keys = {
        frozenset(c["gates"])
        for c in active_channels(natal_gates | slow_transit_gates)
    }

    if personal_bridges:
        has_daily_personal = any(
            frozenset(c["gates"]) not in slow_channel_keys for c in personal_bridges
        )
        if has_daily_personal:
            chosen = personal_bridges
        else:
            seen_keys = {frozenset(c["gates"]) for c in personal_bridges}
            daily_tt = [
                c
                for c in bridged
                if frozenset(c["gates"]) not in seen_keys
                and frozenset(c["gates"]) not in slow_channel_keys
            ]
            chosen = list(personal_bridges) + daily_tt
    else:
        chosen = bridged

    annotated = [_annotate_bridged_channel(c, natal_gates, transit) for c in chosen]
    for row in annotated:
        row["pace"] = (
            "season" if frozenset(row["gates"]) in slow_channel_keys else "daily"
        )

    daily_bridged = [r for r in annotated if r.get("pace") != "season"]
    daily_defined = defined_centers(list(natal_channels) + daily_bridged)
    daily_newly_defined = sorted(daily_defined - natal_defined)

    newly_defined = sorted(composite_defined - natal_defined)

    sun = transit["sun_earth"]["sun"]
    earth = transit["sun_earth"]["earth"]
    weekly_theme = {
        "sun_gate": sun["label"],
        "earth_gate": earth["label"],
        "summary": f"Sun in Gate {sun['gate']} Line {sun['line']} / Earth in Gate {earth['gate']} Line {earth['line']}",
    }

    return {
        "bridged_channels": annotated,
        "newly_defined_centers": newly_defined,
        "daily_newly_defined_centers": daily_newly_defined,
        "composite_defined_centers": sorted(composite_defined),
        "weekly_macro_theme": weekly_theme,
        "transit_gates": sorted(transit_gates),
    }
