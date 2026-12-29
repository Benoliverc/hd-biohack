"""Shared UTC datetime helpers (replaces deprecated datetime.utcnow())."""

from __future__ import annotations

from datetime import datetime, timezone


def utcnow_naive() -> datetime:
    """Return current UTC time as a naive datetime matching existing DB columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def as_naive_utc(dt: datetime) -> datetime:
    """Normalize aware or naive datetimes to naive UTC for safe subtraction/comparison."""
    if dt.tzinfo is None:
        return dt
    return dt.astimezone(timezone.utc).replace(tzinfo=None)


def format_utc_z(value: datetime) -> str:
    """Format naive (assumed UTC) or aware datetime as ISO-8601 UTC with trailing 'Z'."""
    aware = value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)
    return aware.isoformat().replace("+00:00", "Z")
