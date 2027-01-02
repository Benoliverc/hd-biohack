"""Annotate today's bridged-channel rows with since/through novelty-bucket windows."""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any, Callable

BRIDGE_WINDOW_CAP = 900
DAILY_BRIDGE_MAX_DAYS = 21

CalcTransit = Callable[[Any], dict[str, Any]]
CalcOverlay = Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]]


def channel_gate_key(gates: Any) -> frozenset[int]:
    if not gates:
        return frozenset()
    out: list[int] = []
    for g in gates:
        try:
            out.append(int(g))
        except (TypeError, ValueError):
            continue
    return frozenset(out)


def overlay_channel_keys(overlay: dict[str, Any] | None) -> set[frozenset[int]]:
    keys: set[frozenset[int]] = set()
    for row in (overlay or {}).get("bridged_channels") or []:
        if not isinstance(row, dict):
            continue
        key = channel_gate_key(row.get("gates"))
        if key:
            keys.add(key)
    return keys


def annotate_bridged_channel_windows(
    natal: dict[str, Any],
    overlay: dict[str, Any],
    day: date,
    tz_name: str | None = None,
    *,
    calc_transit: CalcTransit | None = None,
    calc_overlay: CalcOverlay | None = None,
    cap: int = BRIDGE_WINDOW_CAP,
) -> dict[str, Any]:
    """Walk 04:00 account-TZ buckets backward and forward for each current bridge.

    ``window_start`` / ``window_end`` are ISO calendar dates in that timezone, or
    ``None`` when the walk hits ``cap`` without the channel disappearing.
    A retrograde dip that never actually clears at a 04:00 bucket stays one window.
    Mutates and returns ``overlay``. Also sets ``overlay["novelty_day"]``.
    """
    from ..checkin.novelty import hkt_bucket_instant
    from .chart import calculate_transits, overlay_transits

    calc_transit = calc_transit or calculate_transits
    calc_overlay = calc_overlay or overlay_transits
    try:
        cap_n = int(cap)
    except (TypeError, ValueError):
        cap_n = BRIDGE_WINDOW_CAP
    cap_n = max(cap_n, 0)

    overlay["novelty_day"] = day.isoformat()
    rows = overlay.get("bridged_channels") or []
    if not rows:
        return overlay

    row_keys = [channel_gate_key(r.get("gates") if isinstance(r, dict) else None) for r in rows]
    unique = {k for k in row_keys if k}
    if not unique:
        for row in rows:
            if isinstance(row, dict):
                row["window_start"] = None
                row["window_end"] = None
        return overlay

    present_cache: dict[date, set[frozenset[int]]] = {day: unique}

    def present_on(bucket_day: date) -> set[frozenset[int]]:
        cached = present_cache.get(bucket_day)
        if cached is not None:
            return cached
        transit = calc_transit(hkt_bucket_instant(bucket_day, tz_name))
        keys = overlay_channel_keys(calc_overlay(natal, transit))
        present_cache[bucket_day] = keys
        return keys

    starts: dict[frozenset[int], date | None] = {}
    ends: dict[frozenset[int], date | None] = {}

    def _find_boundary(key: frozenset[int], direction: int) -> date | None:
        """Find farthest contiguous offset in direction (-1 or +1) using coarse stepping + binary search."""
        if cap_n <= 0:
            return None

        # Coarse checkpoints to jump quickly over slow outer-planet windows while catching
        # short retrograde gaps via fine stepping inside the first 14 days.
        def is_on(offset: int) -> bool:
            return key in present_on(day + timedelta(days=direction * offset))

        step = 1
        last_on = 0
        # Fine check through DAILY_BRIDGE_MAX_DAYS + 1 (22 days) so short retrograde
        # or lunar OFF gaps cannot be jumped over to falsely demote daily bridges to season.
        fine_limit = min(cap_n, DAILY_BRIDGE_MAX_DAYS + 1)
        for off in range(1, fine_limit + 1):
            if is_on(off):
                last_on = off
            else:
                return day + timedelta(days=direction * last_on)
        if cap_n <= fine_limit:
            return None

        # Bounded 7-day stride beyond 22 days, then binary search the transition day.
        step = 7
        lo = fine_limit
        hi: int | None = None
        while lo < cap_n:
            probe = min(cap_n, lo + step)
            if is_on(probe):
                lo = probe
            else:
                hi = probe
                break
        if hi is None:
            return None
        while lo + 1 < hi:
            mid = (lo + hi) // 2
            if is_on(mid):
                lo = mid
            else:
                hi = mid
        return day + timedelta(days=direction * lo)

    for key in unique:
        starts[key] = _find_boundary(key, -1)
        ends[key] = _find_boundary(key, 1)

    for row, key in zip(rows, row_keys):
        if not isinstance(row, dict):
            continue
        start = starts.get(key)
        end = ends.get(key)
        row["window_start"] = start.isoformat() if start is not None else None
        row["window_end"] = end.isoformat() if end is not None else None
        if start is not None and end is not None:
            long_window = (end - start).days + 1 > DAILY_BRIDGE_MAX_DAYS
        elif cap_n >= DAILY_BRIDGE_MAX_DAYS:
            long_window = True
        else:
            long_window = False
        if long_window:
            row["pace"] = "season"

    if "daily_newly_defined_centers" in overlay:
        from .channels import defined_centers

        natal_channels = list(natal.get("channels") or [])
        natal_defined = {str(c) for c in (natal.get("defined_centers") or [])}
        daily_bridged = [r for r in rows if isinstance(r, dict) and r.get("pace") != "season"]
        daily_defined = defined_centers(natal_channels + daily_bridged)
        overlay["daily_newly_defined_centers"] = sorted(daily_defined - natal_defined)
    return overlay
