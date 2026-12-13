"""Optional weekdays for Your usual.

Null or an empty list means every day, so older usual rows stay on the
most-days cadence. Tokens are mon through sun. The week starts Monday.
"""

from __future__ import annotations

from datetime import date

WEEKDAY_TOKENS: tuple[str, ...] = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
_TOKEN_SET = frozenset(WEEKDAY_TOKENS)

USUAL_DAYS_ERROR = "usual_days must be mon, tue, wed, thu, fri, sat, sun"
USUAL_DAYS_NOT_USUAL = "usual_days can only be set on a usual item"


class UsualDaysError(ValueError):
    pass


def normalize_usual_days(raw: object) -> list[str] | None:
    """Return None for every day, or a Monday-first unique token list.

    A list that names every weekday collapses to None. Unknown tokens raise.
    """
    if raw is None:
        return None
    if not isinstance(raw, (list, tuple)):
        raise UsualDaysError(USUAL_DAYS_ERROR)
    if len(raw) == 0:
        return None
    seen: set[str] = set()
    for item in raw:
        if not isinstance(item, str):
            raise UsualDaysError(USUAL_DAYS_ERROR)
        token = item.strip().lower()
        if token not in _TOKEN_SET:
            raise UsualDaysError(USUAL_DAYS_ERROR)
        seen.add(token)
    if len(seen) == len(WEEKDAY_TOKENS):
        return None
    return [token for token in WEEKDAY_TOKENS if token in seen]


def usual_days_out(raw: object) -> list[str] | None:
    """API shape. Corrupt stored values read as every day (null), not a 500."""
    try:
        return normalize_usual_days(raw)
    except UsualDaysError:
        return None


def counts_as_usual_on(is_usual: bool, usual_days: object, day: date) -> bool:
    """Whether a usual item counts as usual on this calendar day.

    `day` is already the account-timezone day the kit highlight is for.
    Null or empty usual_days means every day. A custom set counts only on
    those weekdays. Corrupt tokens do not count as usual.
    """
    if not is_usual:
        return False
    try:
        tokens = normalize_usual_days(usual_days)
    except UsualDaysError:
        return False
    if not tokens:
        return True
    return WEEKDAY_TOKENS[day.weekday()] in tokens


def timed_lead_excluded_names(rows, day: date) -> set[str]:
    """Lowercased shelf names that must not take today's timed leads.

    A shelf row with is_usual false is excluded. A usual item whose
    usual_days is a custom set that does not include `day`'s weekday is
    also excluded. `day` is the account-timezone novelty day, the same
    day usual_kit_facts uses. Null or empty usual_days means every day, so
    those usual names stay eligible. Corrupt tokens are not a custom set,
    so a usual item with corrupt tokens is not excluded. Exclusion only
    skips timed leads. The row stays on the shelf.
    """
    today = WEEKDAY_TOKENS[day.weekday()]
    excluded: set[str] = set()
    for row in rows:
        name = str(getattr(row, "name", "") or "").strip().lower()
        if not name:
            continue
        if not bool(getattr(row, "is_usual", False)):
            excluded.add(name)
            continue
        try:
            tokens = normalize_usual_days(getattr(row, "usual_days", None))
        except UsualDaysError:
            continue
        if not tokens or today in tokens:
            continue
        excluded.add(name)
    return excluded


def usual_kit_facts(rows, day: date) -> tuple[list[str], dict[str, str]]:
    """Usual names and dayparts that apply on `day`. Order follows `rows`."""
    names: list[str] = []
    when_by: dict[str, str] = {}
    for row in rows:
        if not counts_as_usual_on(
            bool(getattr(row, "is_usual", False)),
            getattr(row, "usual_days", None),
            day,
        ):
            continue
        name = str(getattr(row, "name", "") or "").strip()
        if not name:
            continue
        names.append(name)
        when = getattr(row, "usual_when", None)
        if when in ("morning", "midday", "evening"):
            when_by[name] = str(when)
    return names, when_by
