"""Geocoding: DB cache + seed cities + Nominatim + Open-Meteo fallback."""
from __future__ import annotations

import re

import anyio
from sqlalchemy import or_
import threading
import time
import unicodedata
from typing import Any

import httpx
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import get_settings
from ..hd.chart import resolve_timezone_at
from ..models import GeocodeCache

_last_call = 0.0
_rate_limit_lock = threading.Lock()


def _timezone_at(lat: float, lon: float) -> str | None:
    """IANA timezone for coords; None if unresolved."""
    try:
        return resolve_timezone_at(lat, lon)
    except Exception:  # noqa: BLE001
        return None

# Offline seed so V1 works even when Nominatim blocks datacenter IPs
SEED_CITIES: dict[str, dict[str, Any]] = {
    "montreal, canada": {
        "display_name": "Montreal, Quebec, Canada",
        "lat": 45.5017,
        "lon": -73.5673,
    },
    "montreal": {
        "display_name": "Montreal, Quebec, Canada",
        "lat": 45.5017,
        "lon": -73.5673,
    },
    "ulm, germany": {
        "display_name": "Ulm, Baden-Württemberg, Germany",
        "lat": 48.4011,
        "lon": 9.9876,
    },
    "ulm": {
        "display_name": "Ulm, Baden-Württemberg, Germany",
        "lat": 48.4011,
        "lon": 9.9876,
    },
    "hong kong": {
        "display_name": "Hong Kong",
        "lat": 22.3193,
        "lon": 114.1694,
    },
    "hong kong, china": {
        "display_name": "Hong Kong",
        "lat": 22.3193,
        "lon": 114.1694,
    },
    "hongkong": {
        "display_name": "Hong Kong",
        "lat": 22.3193,
        "lon": 114.1694,
    },
    "new york, usa": {
        "display_name": "New York, New York, United States",
        "lat": 40.7128,
        "lon": -74.0060,
    },
    "new york": {
        "display_name": "New York, New York, United States",
        "lat": 40.7128,
        "lon": -74.0060,
    },
    "london, uk": {
        "display_name": "London, England, United Kingdom",
        "lat": 51.5074,
        "lon": -0.1278,
    },
    "london": {
        "display_name": "London, England, United Kingdom",
        "lat": 51.5074,
        "lon": -0.1278,
    },
    "bangkok, thailand": {
        "display_name": "Bangkok, Thailand",
        "lat": 13.7563,
        "lon": 100.5018,
    },
    "bangkok": {
        "display_name": "Bangkok, Thailand",
        "lat": 13.7563,
        "lon": 100.5018,
    },
    "ghent, belgium": {
        "display_name": "Ghent, East Flanders, Belgium",
        "lat": 51.0543,
        "lon": 3.7174,
    },
    "ghent": {
        "display_name": "Ghent, East Flanders, Belgium",
        "lat": 51.0543,
        "lon": 3.7174,
    },
    "gent": {
        "display_name": "Ghent, East Flanders, Belgium",
        "lat": 51.0543,
        "lon": 3.7174,
    },
    "gent, belgium": {
        "display_name": "Ghent, East Flanders, Belgium",
        "lat": 51.0543,
        "lon": 3.7174,
    },
    "wetteren, belgium": {
        "display_name": "Wetteren, East Flanders, Belgium",
        "lat": 51.0053,
        "lon": 3.8835,
    },
    "wetteren": {
        "display_name": "Wetteren, East Flanders, Belgium",
        "lat": 51.0053,
        "lon": 3.8835,
    },
    "paris, france": {
        "display_name": "Paris, France",
        "lat": 48.8566,
        "lon": 2.3522,
    },
    "paris": {
        "display_name": "Paris, France",
        "lat": 48.8566,
        "lon": 2.3522,
    },
    "brussels, belgium": {
        "display_name": "Brussels, Belgium",
        "lat": 50.8503,
        "lon": 4.3517,
    },
    "brussels": {
        "display_name": "Brussels, Belgium",
        "lat": 50.8503,
        "lon": 4.3517,
    },
    "antwerp, belgium": {
        "display_name": "Antwerp, Belgium",
        "lat": 51.2194,
        "lon": 4.4025,
    },
    "antwerp": {
        "display_name": "Antwerp, Belgium",
        "lat": 51.2194,
        "lon": 4.4025,
    },
    "singapore": {
        "display_name": "Singapore",
        "lat": 1.3521,
        "lon": 103.8198,
    },
    "tokyo, japan": {
        "display_name": "Tokyo, Japan",
        "lat": 35.6762,
        "lon": 139.6503,
    },
    "tokyo": {
        "display_name": "Tokyo, Japan",
        "lat": 35.6762,
        "lon": 139.6503,
    },
    "sydney, australia": {
        "display_name": "Sydney, Australia",
        "lat": -33.8688,
        "lon": 151.2093,
    },
    "berlin, germany": {
        "display_name": "Berlin, Germany",
        "lat": 52.5200,
        "lon": 13.4050,
    },
    "berlin": {
        "display_name": "Berlin, Germany",
        "lat": 52.5200,
        "lon": 13.4050,
    },
    "amsterdam, netherlands": {
        "display_name": "Amsterdam, Netherlands",
        "lat": 52.3676,
        "lon": 4.9041,
    },
    "amsterdam": {
        "display_name": "Amsterdam, Netherlands",
        "lat": 52.3676,
        "lon": 4.9041,
    },
    "shanghai, china": {
        "display_name": "Shanghai, China",
        "lat": 31.2304,
        "lon": 121.4737,
    },
    "shanghai": {
        "display_name": "Shanghai, China",
        "lat": 31.2304,
        "lon": 121.4737,
    },
    "los angeles, usa": {
        "display_name": "Los Angeles, California, United States",
        "lat": 34.0522,
        "lon": -118.2437,
    },
    "los angeles": {
        "display_name": "Los Angeles, California, United States",
        "lat": 34.0522,
        "lon": -118.2437,
    },
}


def _normalize(text: str) -> str:
    """Lowercase, strip accents, collapse punctuation/whitespace."""
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.lower().strip()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


_NORMALIZED_SEED_CITIES: dict[str, dict[str, Any]] = {
    _normalize(k): v for k, v in SEED_CITIES.items()
}


def _reserve_nominatim_wait(max_wait: float = 1.5) -> float | None:
    """Reserve a Nominatim rate-limit slot without holding the lock across sleep.

    Returns seconds to wait (0.0 if ready now), or None if queue depth exceeds max_wait.
    """
    global _last_call
    now = time.monotonic()
    with _rate_limit_lock:
        wait = max(0.0, _last_call + 1.05 - now)
        if wait > max_wait:
            return None
        _last_call = now + wait
        return wait


def _rate_limit() -> bool:
    wait = _reserve_nominatim_wait()
    if wait is None:
        return False
    if wait > 0:
        time.sleep(wait)
    return True


def seed_geocode_cache(db: Session) -> None:
    for raw_key, data in SEED_CITIES.items():
        key = _normalize(raw_key)
        existing = db.query(GeocodeCache).filter(GeocodeCache.query_key == key).first()
        if existing:
            existing.display_name = data["display_name"]
            existing.lat = data["lat"]
            existing.lon = data["lon"]
            existing.raw = {"source": "seed"}
            continue
        try:
            with db.begin_nested():
                db.add(
                    GeocodeCache(
                        query_key=key,
                        display_name=data["display_name"],
                        lat=data["lat"],
                        lon=data["lon"],
                        raw={"source": "seed"},
                    )
                )
                db.flush()
        except IntegrityError:
            pass
    db.commit()


def cleanup_fuzzy_geocode_cache(db: Session) -> int:
    """One-time removal of polluted seed-fuzzy and unsigned manual-coords cache rows."""
    deleted = 0
    rows = db.query(GeocodeCache).all()
    for row in rows:
        raw = row.raw if isinstance(row.raw, dict) else {}
        if raw.get("source") in ("seed-fuzzy", "manual-coords"):
            db.delete(row)
            deleted += 1
    if deleted:
        db.commit()
    return deleted


def _cache_hit(db: Session, key: str) -> dict | None:
    cached = db.query(GeocodeCache).filter(GeocodeCache.query_key == key).first()
    if not cached:
        norm = _normalize(key)
        if norm != key:
            cached = db.query(GeocodeCache).filter(GeocodeCache.query_key == norm).first()
    if cached:
        raw = cached.raw if isinstance(cached.raw, dict) else {}
        if raw.get("source") in ("seed-fuzzy", "manual-coords"):
            return None
        return {
            "display_name": cached.display_name,
            "lat": cached.lat,
            "lon": cached.lon,
            "cached": True,
            "source": "cache",
            "timezone": _timezone_at(cached.lat, cached.lon),
        }
    return None


def _match_seed(query: str) -> tuple[str, dict[str, Any]] | None:
    """Exact normalized match against SEED_CITIES only (never substring/prefix guesses)."""
    key = _normalize(query)
    if key in _NORMALIZED_SEED_CITIES:
        return key, _NORMALIZED_SEED_CITIES[key]
    return None


def _store(db: Session, key: str, display: str, lat: float, lon: float, raw: dict) -> dict:
    key = (key or "")[:512]
    display = (display or "").strip()[:512]
    existing = db.query(GeocodeCache).filter(GeocodeCache.query_key == key).first()
    if existing:
        existing.display_name = display
        existing.lat = lat
        existing.lon = lon
        existing.raw = raw
        db.commit()
        return {
            "display_name": display,
            "lat": lat,
            "lon": lon,
            "cached": True,
            "source": raw.get("source", "cache"),
            "timezone": _timezone_at(lat, lon),
        }
    row = GeocodeCache(
        query_key=key,
        display_name=display,
        lat=lat,
        lon=lon,
        raw=raw,
    )
    cached = False
    try:
        db.add(row)
        db.commit()
    except IntegrityError:
        db.rollback()
        existing = db.query(GeocodeCache).filter(GeocodeCache.query_key == key).first()
        if existing:
            existing.display_name = display
            existing.lat = lat
            existing.lon = lon
            existing.raw = raw
            db.commit()
            cached = True
    return {
        "display_name": display,
        "lat": lat,
        "lon": lon,
        "cached": cached,
        "source": raw.get("source", "unknown"),
        "timezone": _timezone_at(lat, lon),
    }


def _extract_nominatim_hit(query: str, results: Any) -> dict | None:
    if not isinstance(results, list) or not results:
        return None
    hit = results[0]
    return {
        "display_name": hit.get("display_name") or query,
        "lat": float(hit["lat"]),
        "lon": float(hit["lon"]),
        "raw": {"source": "nominatim", "place_id": hit.get("place_id")},
    }


def _extract_open_meteo_hit(query: str, data: Any) -> dict | None:
    results = (data.get("results") or []) if isinstance(data, dict) else []
    if not results:
        return None
    hit = results[0]
    parts = [hit.get("name"), hit.get("admin1"), hit.get("country")]
    display = ", ".join(p for p in parts if p)
    return {
        "display_name": display or query,
        "lat": float(hit["latitude"]),
        "lon": float(hit["longitude"]),
        "raw": {
            "source": "open-meteo",
            "id": hit.get("id"),
            "timezone": hit.get("timezone"),
            "country_code": hit.get("country_code"),
        },
    }


def _extract_open_meteo_suggestions(data: Any) -> list[dict]:
    out: list[dict] = []
    for hit in (data.get("results") or []) if isinstance(data, dict) else []:
        parts = [hit.get("name"), hit.get("admin1"), hit.get("country")]
        display = ", ".join(p for p in parts if p)
        lat_v = float(hit["latitude"])
        lon_v = float(hit["longitude"])
        out.append(
            {
                "display_name": display,
                "lat": lat_v,
                "lon": lon_v,
                "cached": False,
                "source": "open-meteo",
                "timezone": hit.get("timezone") or _timezone_at(lat_v, lon_v),
            }
        )
    return out


def _geocode_nominatim(query: str) -> dict | None:
    settings = get_settings()
    if not _rate_limit():
        return None
    headers = {
        "User-Agent": settings.nominatim_user_agent,
        "Accept": "application/json",
    }
    params: dict[str, str | int] = {"q": query, "format": "json", "limit": 1}
    try:
        with httpx.Client(timeout=4.0) as client:
            r = client.get(
                "https://nominatim.openstreetmap.org/search",
                params=params,
                headers=headers,
            )
            if r.status_code in (403, 429):
                return None
            r.raise_for_status()
            return _extract_nominatim_hit(query, r.json())
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return None


async def _geocode_nominatim_async(query: str) -> dict | None:
    import asyncio

    settings = get_settings()
    wait = _reserve_nominatim_wait()
    if wait is None:
        return None
    if wait > 0:
        await asyncio.sleep(wait)
    headers = {
        "User-Agent": settings.nominatim_user_agent,
        "Accept": "application/json",
    }
    params: dict[str, str | int] = {"q": query, "format": "json", "limit": 1}
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            r = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params=params,
                headers=headers,
            )
            if r.status_code in (403, 429):
                return None
            r.raise_for_status()
            return _extract_nominatim_hit(query, r.json())
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return None


def _geocode_open_meteo(query: str) -> dict | None:
    """Free Open-Meteo geocoding — works from many cloud IPs where Nominatim 403s."""
    params: dict[str, str | int] = {"name": query, "count": 1, "language": "en", "format": "json"}
    try:
        with httpx.Client(timeout=4.0) as client:
            r = client.get("https://geocoding-api.open-meteo.com/v1/search", params=params)
            r.raise_for_status()
            return _extract_open_meteo_hit(query, r.json())
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return None


async def _geocode_open_meteo_async(query: str) -> dict | None:
    params: dict[str, str | int] = {"name": query, "count": 1, "language": "en", "format": "json"}
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            r = await client.get("https://geocoding-api.open-meteo.com/v1/search", params=params)
            r.raise_for_status()
            return _extract_open_meteo_hit(query, r.json())
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return None


def _suggest_open_meteo(query: str, limit: int = 6) -> list[dict]:
    params: dict[str, str | int] = {"name": query, "count": limit, "language": "en", "format": "json"}
    try:
        with httpx.Client(timeout=4.0) as client:
            r = client.get("https://geocoding-api.open-meteo.com/v1/search", params=params)
            r.raise_for_status()
            return _extract_open_meteo_suggestions(r.json())
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return []


async def _suggest_open_meteo_async(query: str, limit: int = 6) -> list[dict]:
    params: dict[str, str | int] = {"name": query, "count": limit, "language": "en", "format": "json"}
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            r = await client.get("https://geocoding-api.open-meteo.com/v1/search", params=params)
            r.raise_for_status()
            return _extract_open_meteo_suggestions(r.json())
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return []


def _local_suggest_matches(query: str, db: Session, limit: int = 8) -> tuple[list[dict], set[tuple[float, float]]]:
    key = _normalize(query)
    seen: set[tuple[float, float]] = set()
    results: list[dict] = []

    def add(item: dict) -> None:
        coord = (round(item["lat"], 4), round(item["lon"], 4))
        if coord in seen:
            return
        seen.add(coord)
        results.append(item)

    def seed_score(seed_key: str, display: str) -> int:
        nk = seed_key
        nd = _normalize(display)
        if nk == key or nd == key:
            return 100
        if nk.startswith(key) or nd.startswith(key):
            return 80
        if any(part.startswith(key) for part in nk.split()):
            return 70
        if any(part.startswith(key) for part in nd.split()):
            return 60
        if len(key) >= 3 and (key in nk or key in nd):
            return 40
        return 0

    scored: list[tuple[int, dict]] = []
    for seed_key, data in _NORMALIZED_SEED_CITIES.items():
        sc = seed_score(seed_key, data["display_name"])
        if sc:
            scored.append(
                (
                    sc,
                    {
                        "display_name": data["display_name"],
                        "lat": data["lat"],
                        "lon": data["lon"],
                        "cached": True,
                        "source": "seed",
                        "timezone": _timezone_at(data["lat"], data["lon"]),
                    },
                )
            )
    scored.sort(key=lambda x: (-x[0], x[1]["display_name"]))
    for _, item in scored:
        add(item)
        if len(results) >= limit:
            return results[:limit], seen

    pattern = f"%{key}%"
    rows = (
        db.query(GeocodeCache)
        .filter(
            or_(
                GeocodeCache.query_key.ilike(pattern),
                GeocodeCache.display_name.ilike(pattern),
            )
        )
        .limit(50)
        .all()
    )
    cache_hits: list[tuple[int, GeocodeCache]] = []
    for row in rows:
        raw = row.raw if isinstance(row.raw, dict) else {}
        if raw.get("source") in ("seed-fuzzy", "manual-coords"):
            continue
        qk = _normalize(row.query_key)
        dn = _normalize(row.display_name)
        score = 0
        if qk.startswith(key) or dn.startswith(key):
            score = 80
        elif any(tok.startswith(key) for tok in qk.split()):
            score = 70
        elif any(tok.startswith(key) for tok in dn.split()):
            score = 60
        elif len(key) >= 4 and (key in qk or key in dn):
            score = 30
        if score:
            cache_hits.append((score, row))
    cache_hits.sort(key=lambda x: -x[0])
    for _, row in cache_hits:
        add(
            {
                "display_name": row.display_name,
                "lat": row.lat,
                "lon": row.lon,
                "cached": True,
                "source": "cache",
                "timezone": _timezone_at(row.lat, row.lon),
            }
        )
        if len(results) >= limit:
            return results[:limit], seen
    return results, seen


def suggest_cities(query: str, db: Session, limit: int = 8) -> list[dict]:
    """Autocomplete: seed/cache first, then Open-Meteo for free-text."""
    q = query.strip()
    if len(q) < 1:
        return []
    results, seen = _local_suggest_matches(q, db, limit=limit)
    if len(results) >= limit:
        return results[:limit]
    if len(q) >= 2:
        for item in _suggest_open_meteo(q, limit=limit):
            coord = (round(item["lat"], 4), round(item["lon"], 4))
            if coord in seen:
                continue
            seen.add(coord)
            results.append(item)
            if len(results) >= limit:
                break
    return results[:limit]


async def suggest_cities_async(query: str, db: Session, limit: int = 8) -> list[dict]:
    """Async autocomplete: seed/cache first, then non-blocking Open-Meteo."""
    q = query.strip()
    if len(q) < 1:
        return []
    results, seen = await anyio.to_thread.run_sync(lambda: _local_suggest_matches(q, db, limit=limit))
    if len(results) >= limit:
        return results[:limit]
    if len(q) >= 2:
        for item in await _suggest_open_meteo_async(q, limit=limit):
            coord = (round(item["lat"], 4), round(item["lon"], 4))
            if coord in seen:
                continue
            seen.add(coord)
            results.append(item)
            if len(results) >= limit:
                break
    return results[:limit]


def _parse_lat_lon(query: str) -> dict | None:
    """Accept 'lat, lon' or 'lat lon' pasted coordinates."""
    m = re.match(
        r"^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$",
        query.strip(),
    )
    if not m:
        return None
    lat, lon = float(m.group(1)), float(m.group(2))
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    return {
        "display_name": f"{lat:.5f}, {lon:.5f}",
        "lat": lat,
        "lon": lon,
        "cached": False,
        "source": "manual-coords",
    }


def _seed_response(data: dict[str, Any]) -> dict:
    return {
        "display_name": data["display_name"],
        "lat": data["lat"],
        "lon": data["lon"],
        "cached": True,
        "source": "seed",
        "timezone": _timezone_at(data["lat"], data["lon"]),
    }


def geocode_city(query: str, db: Session) -> dict:
    key = _normalize(query)
    if not key:
        raise ValueError("City query is empty")

    coords = _parse_lat_lon(query)
    if coords:
        coords["timezone"] = _timezone_at(coords["lat"], coords["lon"])
        return coords

    matched = _match_seed(query)
    if matched:
        _, data = matched
        return _seed_response(data)

    hit = _cache_hit(db, key)
    if hit:
        return hit

    # Prefer Open-Meteo (works from cloud); Nominatim often 403s
    remote = _geocode_open_meteo(query) or _geocode_nominatim(query)
    if remote:
        return _store(
            db,
            key,
            remote["display_name"],
            remote["lat"],
            remote["lon"],
            remote["raw"],
        )

    raise ValueError(
        f"Could not geocode '{query}'. Pick a suggestion, use a known city "
        "(Hong Kong, Ghent, Wetteren, Montreal…), or pass lat/lon."
    )


async def geocode_city_async(query: str, db: Session) -> dict:
    key = _normalize(query)
    if not key:
        raise ValueError("City query is empty")

    coords = _parse_lat_lon(query)
    if coords:
        coords["timezone"] = await anyio.to_thread.run_sync(_timezone_at, coords["lat"], coords["lon"])
        return coords

    matched = _match_seed(query)
    if matched:
        _, data = matched
        return await anyio.to_thread.run_sync(_seed_response, data)

    hit = await anyio.to_thread.run_sync(_cache_hit, db, key)
    if hit:
        return hit

    remote = await _geocode_open_meteo_async(query) or await _geocode_nominatim_async(query)
    if remote:
        return await anyio.to_thread.run_sync(
            _store,
            db,
            key,
            remote["display_name"],
            remote["lat"],
            remote["lon"],
            remote["raw"],
        )

    raise ValueError(
        f"Could not geocode '{query}'. Pick a suggestion, use a known city "
        "(Hong Kong, Ghent, Wetteren, Montreal…), or pass lat/lon."
    )


def list_seed_cities() -> list[dict]:
    """Unique seed places for UI quick-picks."""
    seen: set[tuple[float, float]] = set()
    out: list[dict] = []
    for data in SEED_CITIES.values():
        coord = (round(data["lat"], 4), round(data["lon"], 4))
        if coord in seen:
            continue
        seen.add(coord)
        out.append(
            {
                "display_name": data["display_name"],
                "lat": data["lat"],
                "lon": data["lon"],
                "cached": True,
                "source": "seed",
                "timezone": _timezone_at(data["lat"], data["lon"]),
            }
        )
    out.sort(key=lambda x: x["display_name"])
    return out

