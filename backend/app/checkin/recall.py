"""Deterministic Move reflection recall. No LLM calls.

Looks back over completed Move reflections, groups same-weather logs into
gap-tolerant spells, and picks at most one pre-Move insight. Shown insights
are remembered as kind=recall ProtocolCompletion rows so cooldowns stay
stable across refreshes.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..models import ProtocolCompletion

LOOKBACK_DAYS = 60
BASELINE_DAYS = 30
PATTERN_DAYS = 45
NOTE_MIN_AGE_DAYS = 4
SPELL_GAP_DAYS = 2
SPELL_SUN_GAP_DAYS = 6
SPELL_DRIFT_LOOKBACK_DAYS = 4
EARLY_ECHO_MIN_PRIOR = 3
EARLY_ECHO_MAX_PRIOR = 19
EARLY_ECHO_MAX_AGE_DAYS = 30

VALID_REFLECTIONS = frozenset({"aligned", "stretched"})
RECALL_KIND = "recall"
RECALL_ITEM_PREFIX = "recall:"

COOLDOWN_SPELL_DRIFT = 4
COOLDOWN_NOTE = 21
COOLDOWN_CONTRAST_FRICTION = 7
COOLDOWN_CENTER = 14
COOLDOWN_SWEET_SPOT = 10
COOLDOWN_EARLY_ECHO = 7


def _clean_moment(value: str | None) -> str | None:
    text = (value or "").strip()
    return text or None


def _clean_centers(values: list[str] | None) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for raw in values or []:
        name = str(raw or "").strip()
        if not name or name in seen:
            continue
        seen.add(name)
        out.append(name)
    return out


def row_moment(row: ProtocolCompletion) -> str | None:
    ctx = row.context_json if isinstance(row.context_json, dict) else None
    if ctx and isinstance(ctx.get("moment"), str) and ctx["moment"].strip():
        return ctx["moment"].strip()
    item_id = str(row.item_id or "")
    if item_id.startswith("today-move:"):
        part = item_id.split(":", 1)[1].strip()
        return part or None
    return None


def row_centers(row: ProtocolCompletion) -> list[str]:
    ctx = row.context_json if isinstance(row.context_json, dict) else None
    if not ctx:
        return []
    raw = ctx.get("newly_defined_centers")
    if not isinstance(raw, list):
        return []
    return [str(c).strip() for c in raw if isinstance(c, str) and c.strip()]


def row_sun_gate(row: ProtocolCompletion) -> int | None:
    ctx = row.context_json if isinstance(row.context_json, dict) else None
    if not ctx:
        return None
    gate = ctx.get("sun_gate")
    if isinstance(gate, int) and not isinstance(gate, bool) and 1 <= gate <= 64:
        return gate
    return None


def _same_sun_gate(a: int | None, b: int | None) -> bool:
    return a is not None and b is not None and a == b


def logs_share_spell(
    earlier: ProtocolCompletion,
    later: ProtocolCompletion,
) -> bool:
    """True when two chronological matching logs belong to the same spell."""
    gap = (later.day - earlier.day).days
    if gap <= SPELL_GAP_DAYS:
        return True
    return _same_sun_gate(row_sun_gate(earlier), row_sun_gate(later)) and gap <= SPELL_SUN_GAP_DAYS


def group_spells(rows: list[ProtocolCompletion]) -> list[list[ProtocolCompletion]]:
    """Group matching logs into spells. Input may be unsorted."""
    ordered = sorted(rows, key=lambda r: (r.day, r.id or 0))
    if not ordered:
        return []
    spells: list[list[ProtocolCompletion]] = [[ordered[0]]]
    for row in ordered[1:]:
        if logs_share_spell(spells[-1][-1], row):
            spells[-1].append(row)
        else:
            spells.append([row])
    return spells


def log_in_active_spell(
    row: ProtocolCompletion,
    *,
    today_day: date,
    today_moment: str | None,
    today_sun_gate: int | None,
) -> bool:
    """Prior log belongs to today's active moment spell."""
    if not today_moment or row_moment(row) != today_moment:
        return False
    gap = (today_day - row.day).days
    if gap <= SPELL_GAP_DAYS:
        return True
    return _same_sun_gate(row_sun_gate(row), today_sun_gate) and gap <= SPELL_SUN_GAP_DAYS


def _alignment_rate(rows: list[ProtocolCompletion]) -> float | None:
    if not rows:
        return None
    aligned = sum(1 for r in rows if r.reflection == "aligned")
    return aligned / len(rows)


def _stretched_share(rows: list[ProtocolCompletion]) -> float | None:
    if not rows:
        return None
    stretched = sum(1 for r in rows if r.reflection == "stretched")
    return stretched / len(rows)


def _pp_delta(left: float, right: float) -> float:
    return (left - right) * 100.0


def _empty_payload(total_reflections: int = 0) -> dict[str, Any]:
    return {
        "total_reflections": total_reflections,
        "state": None,
        "direction": None,
        "match_moment": None,
        "match_center": None,
        "last_day": None,
        "last_note": None,
        "flip_if_aligned": False,
        "nudge_note_if_stretched": False,
    }


def _query_move_reflections(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
    include_today: bool,
) -> list[ProtocolCompletion]:
    floor = today_day - timedelta(days=LOOKBACK_DAYS)
    q = db.query(ProtocolCompletion).filter(
        ProtocolCompletion.user_id == user_id,
        ProtocolCompletion.chart_id == chart_id,
        ProtocolCompletion.day >= floor,
        ProtocolCompletion.done.is_(True),
        ProtocolCompletion.reflection.in_(tuple(VALID_REFLECTIONS)),
        ProtocolCompletion.kind != RECALL_KIND,
        or_(
            ProtocolCompletion.item_id == "today-move",
            ProtocolCompletion.item_id.like("today-move:%"),
        ),
    )
    if include_today:
        q = q.filter(ProtocolCompletion.day <= today_day)
    else:
        q = q.filter(ProtocolCompletion.day < today_day)
    return q.order_by(ProtocolCompletion.day.desc(), ProtocolCompletion.id.desc()).all()


def _on_cooldown(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
    item_id: str,
    cooldown_days: int,
) -> bool:
    floor = today_day - timedelta(days=cooldown_days)
    row = (
        db.query(ProtocolCompletion.id)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
            ProtocolCompletion.kind == RECALL_KIND,
            ProtocolCompletion.item_id == item_id,
            ProtocolCompletion.day >= floor,
            ProtocolCompletion.day < today_day,
        )
        .first()
    )
    return row is not None


def _load_recent_recall_days(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
    max_cooldown_days: int = 21,
) -> dict[str, date]:
    """Load the latest recall day per item_id in one query (eliminates N+1 cooldown lookups)."""
    floor = today_day - timedelta(days=max_cooldown_days)
    rows = (
        db.query(ProtocolCompletion.item_id, ProtocolCompletion.day)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
            ProtocolCompletion.kind == RECALL_KIND,
            ProtocolCompletion.day >= floor,
            ProtocolCompletion.day < today_day,
        )
        .all()
    )
    latest: dict[str, date] = {}
    for item_id, row_day in rows:
        prev = latest.get(item_id)
        if prev is None or row_day > prev:
            latest[item_id] = row_day
    return latest


def _is_on_cooldown(
    latest_recall_days: dict[str, date],
    *,
    today_day: date,
    item_id: str,
    cooldown_days: int,
) -> bool:
    last = latest_recall_days.get(item_id)
    if last is None:
        return False
    return last >= today_day - timedelta(days=cooldown_days)


def _seed_recall_row(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
    item_id: str,
) -> bool:
    """Insert today's offered recall row. Never overwrite an existing recall row."""
    from sqlalchemy.exc import IntegrityError

    existing = (
        db.query(ProtocolCompletion.id)
        .filter(
            ProtocolCompletion.user_id == user_id,
            ProtocolCompletion.chart_id == chart_id,
            ProtocolCompletion.day == today_day,
            ProtocolCompletion.kind == RECALL_KIND,
        )
        .first()
    )
    if existing is not None:
        return False
    try:
        with db.begin_nested():
            db.add(
                ProtocolCompletion(
                    user_id=user_id,
                    chart_id=chart_id,
                    day=today_day,
                    item_id=item_id,
                    kind=RECALL_KIND,
                    label=item_id[:255],
                    done=False,
                    note=None,
                )
            )
            db.flush()
    except IntegrityError:
        return False
    return True


def _in_window(row: ProtocolCompletion, today_day: date, days: int) -> bool:
    return row.day >= today_day - timedelta(days=days) and row.day < today_day


def _post_tap_flags(
    prior_45: list[ProtocolCompletion],
    *,
    today_moment: str | None,
    today_centers: list[str],
    newly_lit_centers: list[str],
) -> tuple[bool, bool]:
    match_centers = set(newly_lit_centers)
    matched = [
        r
        for r in prior_45
        if (today_moment and row_moment(r) == today_moment)
        or (match_centers and match_centers.intersection(row_centers(r)))
    ]
    flip = len(matched) >= 2 and all(r.reflection == "stretched" for r in matched)

    nudge_centers = set(today_centers)
    nudge = any(
        r.reflection == "stretched"
        and (
            (today_moment and row_moment(r) == today_moment)
            or (nudge_centers and nudge_centers.intersection(row_centers(r)))
        )
        for r in prior_45
    )
    return flip, nudge


def build_reflection_recall(
    db: Session,
    *,
    user_id: int,
    chart_id: int,
    today_day: date,
    today_moment: str | None,
    yesterday_moment: str | None,
    today_centers: list[str] | None,
    yesterday_centers: list[str] | None,
    today_sun_gate: int | None,
    yesterday_sun_gate: int | None = None,
) -> dict[str, Any]:
    """Pick today's pre-Move recall state and post-tap flags."""
    today_moment = _clean_moment(today_moment)
    yesterday_moment = _clean_moment(yesterday_moment)
    today_centers = _clean_centers(today_centers)
    yesterday_centers = _clean_centers(yesterday_centers)
    newly_lit_centers = [c for c in today_centers if c not in set(yesterday_centers)]
    is_moment_transition = bool(today_moment and today_moment != yesterday_moment)

    all_including_today = _query_move_reflections(
        db,
        user_id=user_id,
        chart_id=chart_id,
        today_day=today_day,
        include_today=True,
    )
    prior_60 = [r for r in all_including_today if r.day < today_day]
    total_reflections = len(all_including_today)
    payload = _empty_payload(total_reflections)

    prior_45 = [r for r in prior_60 if _in_window(r, today_day, PATTERN_DAYS)]
    prior_30 = [r for r in prior_60 if _in_window(r, today_day, BASELINE_DAYS)]
    flip, nudge = _post_tap_flags(
        prior_45,
        today_moment=today_moment,
        today_centers=today_centers,
        newly_lit_centers=newly_lit_centers,
    )
    payload["flip_if_aligned"] = flip
    payload["nudge_note_if_stretched"] = nudge

    if len(prior_60) < 2:
        return payload

    active_ids = {
        r.id
        for r in prior_60
        if log_in_active_spell(
            r,
            today_day=today_day,
            today_moment=today_moment,
            today_sun_gate=today_sun_gate,
        )
    }
    historical_45 = [r for r in prior_45 if r.id not in active_ids]

    chosen: dict[str, Any] | None = None
    max_cd = max(
        COOLDOWN_SPELL_DRIFT,
        COOLDOWN_NOTE,
        COOLDOWN_CONTRAST_FRICTION,
        COOLDOWN_CENTER,
        COOLDOWN_SWEET_SPOT,
        COOLDOWN_EARLY_ECHO,
    )
    recent_recalls = _load_recent_recall_days(
        db,
        user_id=user_id,
        chart_id=chart_id,
        today_day=today_day,
        max_cooldown_days=max_cd,
    )

    # 1. spell_drift on a same-sky plateau
    if today_moment and today_moment == yesterday_moment:
        spell_key = f"{RECALL_ITEM_PREFIX}spell_drift"
        if not _is_on_cooldown(
            recent_recalls,
            today_day=today_day,
            item_id=spell_key,
            cooldown_days=COOLDOWN_SPELL_DRIFT,
        ):
            spell_logs = [
                r
                for r in prior_60
                if r.id in active_ids
                and r.day >= today_day - timedelta(days=SPELL_DRIFT_LOOKBACK_DAYS)
            ]
            spell_logs.sort(key=lambda r: (r.day, r.id or 0), reverse=True)
            last_two = spell_logs[:2]
            if len(last_two) == 2 and all(r.reflection == "stretched" for r in last_two):
                chosen = {
                    "state": "spell_drift",
                    "direction": "stretched",
                    "match_moment": today_moment,
                    "cooldown_key": spell_key,
                }

    # 2. Silent plateau
    if chosen is None and today_moment == yesterday_moment and not newly_lit_centers:
        return payload

    # 3. note_recall on a transition
    if chosen is None and (is_moment_transition or bool(newly_lit_centers)):
        note_floor = today_day - timedelta(days=LOOKBACK_DAYS)
        note_ceil = today_day - timedelta(days=NOTE_MIN_AGE_DAYS)
        lit = set(newly_lit_centers)
        candidates = []
        for row in prior_60:
            note = (row.note or "").strip()
            if not note:
                continue
            if row.day < note_floor or row.day > note_ceil:
                continue
            moment_hit = bool(today_moment and row_moment(row) == today_moment)
            center_hit = bool(lit.intersection(row_centers(row)))
            if not (moment_hit or center_hit):
                continue
            note_key = f"{RECALL_ITEM_PREFIX}note:{row.id}"
            if _is_on_cooldown(
                recent_recalls,
                today_day=today_day,
                item_id=note_key,
                cooldown_days=COOLDOWN_NOTE,
            ):
                continue
            candidates.append(row)
        candidates.sort(
            key=lambda r: (
                0 if r.reflection == "stretched" else 1,
                -r.day.toordinal(),
                -(r.id or 0),
            )
        )
        if candidates:
            pick = candidates[0]
            chosen = {
                "state": "note_recall",
                "direction": pick.reflection,
                "match_moment": today_moment if today_moment and row_moment(pick) == today_moment else None,
                "match_center": next((c for c in newly_lit_centers if c in row_centers(pick)), None),
                "last_day": pick.day.isoformat(),
                "last_note": (pick.note or "").strip() or None,
                "cooldown_key": f"{RECALL_ITEM_PREFIX}note:{pick.id}",
            }

    # 4. contrast_friction
    if chosen is None and is_moment_transition and today_moment:
        moment_key = f"{RECALL_ITEM_PREFIX}moment:{today_moment}"
        if not _is_on_cooldown(
            recent_recalls,
            today_day=today_day,
            item_id=moment_key,
            cooldown_days=COOLDOWN_CONTRAST_FRICTION,
        ):
            moment_logs = [r for r in historical_45 if row_moment(r) == today_moment]
            other_logs = [r for r in historical_45 if row_moment(r) != today_moment]
            spells = group_spells(moment_logs)
            moment_rate = _alignment_rate(moment_logs)
            other_rate = _alignment_rate(other_logs)
            stretched_share = _stretched_share(moment_logs)
            if (
                len(moment_logs) >= 3
                and len(spells) >= 2
                and len(other_logs) >= 6
                and moment_rate is not None
                and other_rate is not None
                and stretched_share is not None
                and _pp_delta(other_rate, moment_rate) >= 20
                and stretched_share >= 0.5
            ):
                chosen = {
                    "state": "contrast_friction",
                    "direction": "stretched",
                    "match_moment": today_moment,
                    "cooldown_key": moment_key,
                }

    # 5. center_pattern
    if chosen is None and newly_lit_centers:
        for center in newly_lit_centers:
            center_key = f"{RECALL_ITEM_PREFIX}center:{center}"
            if _is_on_cooldown(
                recent_recalls,
                today_day=today_day,
                item_id=center_key,
                cooldown_days=COOLDOWN_CENTER,
            ):
                continue
            center_logs = [r for r in historical_45 if center in row_centers(r)]
            without_logs = [r for r in historical_45 if center not in row_centers(r)]
            spells = group_spells(center_logs)
            center_rate = _alignment_rate(center_logs)
            baseline_rate = _alignment_rate(prior_30)
            if (
                len(center_logs) >= 3
                and len(spells) >= 2
                and len(without_logs) >= 6
                and center_rate is not None
                and baseline_rate is not None
                and abs(_pp_delta(center_rate, baseline_rate)) >= 20
            ):
                direction = "stretched" if center_rate < baseline_rate else "aligned"
                chosen = {
                    "state": "center_pattern",
                    "direction": direction,
                    "match_center": center,
                    "cooldown_key": center_key,
                }
                break

    # 6. contrast_sweet_spot
    if chosen is None and is_moment_transition and today_moment:
        moment_key = f"{RECALL_ITEM_PREFIX}moment:{today_moment}"
        if not _is_on_cooldown(
            recent_recalls,
            today_day=today_day,
            item_id=moment_key,
            cooldown_days=COOLDOWN_SWEET_SPOT,
        ):
            baseline_rate = _alignment_rate(prior_30)
            moment_logs = [r for r in historical_45 if row_moment(r) == today_moment]
            spells = group_spells(moment_logs)
            moment_rate = _alignment_rate(moment_logs)
            if (
                baseline_rate is not None
                and baseline_rate < 0.85
                and len(moment_logs) >= 3
                and len(spells) >= 2
                and moment_rate is not None
                and moment_rate >= 0.80
            ):
                chosen = {
                    "state": "contrast_sweet_spot",
                    "direction": "aligned",
                    "match_moment": today_moment,
                    "cooldown_key": moment_key,
                }

    # 7. early_echo
    if chosen is None and is_moment_transition and today_moment:
        if EARLY_ECHO_MIN_PRIOR <= len(prior_45) <= EARLY_ECHO_MAX_PRIOR:
            moment_key = f"{RECALL_ITEM_PREFIX}moment:{today_moment}"
            if not _is_on_cooldown(
                recent_recalls,
                today_day=today_day,
                item_id=moment_key,
                cooldown_days=COOLDOWN_EARLY_ECHO,
            ):
                echo_floor = today_day - timedelta(days=EARLY_ECHO_MAX_AGE_DAYS)
                echo_ceil = today_day - timedelta(days=NOTE_MIN_AGE_DAYS)
                matches = [
                    r
                    for r in historical_45
                    if row_moment(r) == today_moment
                    and echo_floor <= r.day <= echo_ceil
                ]
                matches.sort(key=lambda r: (r.day, r.id or 0), reverse=True)
                if matches:
                    pick = matches[0]
                    chosen = {
                        "state": "early_echo",
                        "direction": pick.reflection,
                        "match_moment": today_moment,
                        "last_day": pick.day.isoformat(),
                        "cooldown_key": moment_key,
                    }

    if chosen is None:
        return payload

    cooldown_key = str(chosen.pop("cooldown_key"))
    payload.update(chosen)
    seeded = _seed_recall_row(
        db,
        user_id=user_id,
        chart_id=chart_id,
        today_day=today_day,
        item_id=cooldown_key,
    )
    if seeded:
        db.commit()
    return payload
