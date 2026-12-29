"""Integrity checks for geocoding seed matching, coordinate parsing, and rate-limit reservation."""
from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.geocode import service as geo  # noqa: E402


def test_match_seed_rejects_fuzzy_substrings():
    for query in (
        "Buenos Aires, Argentina",
        "Argentina",
        "Paris, Texas",
        "London, Ontario",
        "East London, South Africa",
        "New Ulm, Minnesota",
        "York, UK",
    ):
        assert geo._match_seed(query) is None, f"{query!r} should not match a seed city"


def test_match_seed_accepts_exact_normalized_city():
    hit = geo._match_seed("Sydney, Australia")
    assert hit is not None
    assert hit[1]["display_name"] == "Sydney, Australia"
    assert hit[1]["lat"] < 0

    hit2 = geo._match_seed("sydney australia")
    assert hit2 is not None
    assert hit2[1]["display_name"] == "Sydney, Australia"


def test_parse_lat_lon_preserves_signs():
    south = geo._parse_lat_lon("-33.8688, 151.2093")
    north = geo._parse_lat_lon("33.8688, 151.2093")
    assert south is not None and north is not None
    assert south["lat"] == -33.8688
    assert north["lat"] == 33.8688
    assert south["display_name"] != north["display_name"]
    assert south["lat"] != north["lat"]


def test_nominatim_slot_reservation_never_sleeps_under_lock():
    geo._last_call = 0.0
    first = geo._reserve_nominatim_wait()
    second = geo._reserve_nominatim_wait()
    assert first == 0.0
    assert second is not None and 0.9 <= second <= 1.1
