"""QA hardening: DST conversion, chart rate limit, and production CORS."""

from __future__ import annotations

import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

os.environ.setdefault("SEED_DEV_USERS", "false")
os.environ.setdefault("BETA_FULL_ACCESS", "true")
os.environ.setdefault("RESEND_API_KEY", "")

from fastapi.testclient import TestClient

from app.hd.chart import NonExistentLocalTimeError, calculate_chart, local_birth_to_utc
from app.hd.ephemeris import init_ephemeris
from app.main import app, cors_allow_origins
from app.session_auth import _rate

BACKEND_ROOT = Path(__file__).resolve().parents[1]
BRUSSELS = (50.8503, 4.3517)
MONTREAL = (45.5017, -73.5673)
SVALBARD = (78.2232, 15.6469)

BIRTH = {
    "birth_date": "1990-05-15",
    "birth_time": "14:30:00",
    "birth_city": "Hong Kong",
    "lat": 22.3193,
    "lon": 114.1694,
    "save": False,
}


def setup_module() -> None:
    init_ephemeris()


def test_dst_fallback_uses_fold_0():
    utc, tz_name = local_birth_to_utc(2023, 10, 29, 2, 30, 0, *BRUSSELS)
    assert tz_name == "Europe/Brussels"
    # fold=0 is the first 02:30, still on summer time (UTC+2).
    assert utc == datetime(2023, 10, 29, 0, 30, tzinfo=timezone.utc)


def test_dst_spring_forward_nonexistent_time_raises():
    try:
        local_birth_to_utc(2023, 3, 26, 2, 30, 0, *BRUSSELS)
    except NonExistentLocalTimeError as exc:
        assert "does not exist" in str(exc)
    else:
        raise AssertionError("expected NonExistentLocalTimeError for the skipped hour")


def test_dst_spring_forward_returns_422():
    _rate.clear()
    try:
        client = TestClient(app)
        response = client.post(
            "/chart/calculate",
            json={
                "birth_date": "2023-03-26",
                "birth_time": "02:30:00",
                "birth_city": "Brussels",
                "lat": BRUSSELS[0],
                "lon": BRUSSELS[1],
                "save": False,
            },
        )
        assert response.status_code == 422, response.text
        assert "does not exist" in response.json()["detail"]
    finally:
        _rate.clear()


def test_leap_day_feb_29():
    utc, tz_name = local_birth_to_utc(2024, 2, 29, 12, 0, 0, *BRUSSELS)
    assert tz_name == "Europe/Brussels"
    assert utc == datetime(2024, 2, 29, 11, 0, tzinfo=timezone.utc)
    chart = calculate_chart(2024, 2, 29, 12, 0, 0, lat=BRUSSELS[0], lon=BRUSSELS[1])
    assert chart["birth_utc"].startswith("2024-02-29T11:00:00")
    assert chart["timezone"] == "Europe/Brussels"


def test_pre_1970_birth_date():
    utc, tz_name = local_birth_to_utc(1948, 4, 9, 0, 5, 0, *MONTREAL)
    assert tz_name in {"America/Montreal", "America/Toronto"}
    assert utc == datetime(1948, 4, 9, 5, 5, tzinfo=timezone.utc)
    chart = calculate_chart(1948, 4, 9, 0, 5, 0, lat=MONTREAL[0], lon=MONTREAL[1])
    assert chart["birth_utc"].startswith("1948-04-09T05:05:00")


def test_polar_latitude():
    utc, tz_name = local_birth_to_utc(1990, 6, 15, 12, 0, 0, *SVALBARD)
    assert tz_name == "Arctic/Longyearbyen"
    assert utc == datetime(1990, 6, 15, 10, 0, tzinfo=timezone.utc)
    chart = calculate_chart(1990, 6, 15, 12, 0, 0, lat=SVALBARD[0], lon=SVALBARD[1])
    assert chart["timezone"] == "Arctic/Longyearbyen"
    assert chart["lat"] == SVALBARD[0]


def test_chart_calculate_rate_limit_returns_429(monkeypatch):
    _rate.clear()
    monkeypatch.setattr(
        "app.api.routes.calculate_chart",
        lambda *args, **kwargs: {"timezone": "Asia/Hong_Kong"},
    )
    try:
        client = TestClient(app)
        codes = [client.post("/chart/calculate", json=BIRTH).status_code for _ in range(61)]
        assert codes[:60] == [200] * 60
        assert codes[60] == 429
        assert client.post("/chart/calculate", json=BIRTH).json()["detail"]
    finally:
        _rate.clear()


def test_chart_calculate_rate_limit_ignores_rotated_x_forwarded_for(monkeypatch):
    _rate.clear()
    monkeypatch.setattr(
        "app.api.routes.calculate_chart",
        lambda *args, **kwargs: {"timezone": "Asia/Hong_Kong"},
    )
    try:
        client = TestClient(app)
        first = {"X-Forwarded-For": "203.0.113.10"}
        codes = [
            client.post("/chart/calculate", json=BIRTH, headers=first).status_code
            for _ in range(61)
        ]
        assert codes[:60] == [200] * 60
        assert codes[60] == 429
        rotated = client.post(
            "/chart/calculate",
            json=BIRTH,
            headers={"X-Forwarded-For": "203.0.113.99"},
        )
        assert rotated.status_code == 429, rotated.text
    finally:
        _rate.clear()


def test_chart_calculate_rate_limit_separate_connection_ips(monkeypatch):
    _rate.clear()
    monkeypatch.setattr(
        "app.api.routes.calculate_chart",
        lambda *args, **kwargs: {"timezone": "Asia/Hong_Kong"},
    )
    try:
        client_a = TestClient(app, client=("203.0.113.10", 50000))
        client_b = TestClient(app, client=("203.0.113.99", 50000))
        codes_a = [
            client_a.post("/chart/calculate", json=BIRTH).status_code for _ in range(61)
        ]
        assert codes_a[:60] == [200] * 60
        assert codes_a[60] == 429
        other = client_b.post("/chart/calculate", json=BIRTH)
        assert other.status_code == 200, other.text
    finally:
        _rate.clear()


def test_chart_calculate_rate_limit_railway_uses_x_real_ip(monkeypatch):
    _rate.clear()
    monkeypatch.setenv("RAILWAY_ENVIRONMENT", "production")
    monkeypatch.setattr(
        "app.api.routes.calculate_chart",
        lambda *args, **kwargs: {"timezone": "Asia/Hong_Kong"},
    )
    try:
        client = TestClient(app)
        first = {"X-Real-IP": "203.0.113.10", "X-Forwarded-For": "198.51.100.1"}
        codes = [
            client.post("/chart/calculate", json=BIRTH, headers=first).status_code
            for _ in range(61)
        ]
        assert codes[:60] == [200] * 60
        assert codes[60] == 429
        rotated_xff = client.post(
            "/chart/calculate",
            json=BIRTH,
            headers={"X-Real-IP": "203.0.113.10", "X-Forwarded-For": "203.0.113.99"},
        )
        assert rotated_xff.status_code == 429, rotated_xff.text
        other_client = client.post(
            "/chart/calculate",
            json=BIRTH,
            headers={"X-Real-IP": "203.0.113.99", "X-Forwarded-For": "198.51.100.1"},
        )
        assert other_client.status_code == 200, other_client.text
    finally:
        _rate.clear()


def test_cors_allow_origins_local_empty_falls_back():
    assert cors_allow_origins("", production=False) == ["*"]


def test_cors_allow_origins_production_empty_raises():
    try:
        cors_allow_origins("", production=True)
    except RuntimeError as exc:
        assert "CORS_ORIGINS" in str(exc)
    else:
        raise AssertionError("expected RuntimeError for empty production CORS_ORIGINS")


def test_cors_allow_origins_production_star_raises():
    try:
        cors_allow_origins("*", production=True)
    except RuntimeError as exc:
        assert "CORS_ORIGINS" in str(exc)
        assert "*" in str(exc)
    else:
        raise AssertionError("expected RuntimeError for production CORS_ORIGINS=*")


def _import_main(
    extra_env: dict[str, str], *, unset_cors: bool = False
) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env.pop("CORS_ORIGINS", None)
    env.pop("ALLOWED_ORIGINS", None)
    env.update(extra_env)
    if unset_cors:
        env.pop("CORS_ORIGINS", None)
        env.pop("ALLOWED_ORIGINS", None)
    env["PYTHONPATH"] = str(BACKEND_ROOT)
    return subprocess.run(
        [sys.executable, "-c", "from app.main import app; print('started')"],
        cwd=str(BACKEND_ROOT),
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


def test_production_startup_fails_when_cors_origins_empty():
    result = _import_main({"ENV": "production", "CORS_ORIGINS": ""})
    assert result.returncode != 0
    combined = f"{result.stdout}\n{result.stderr}"
    assert "CORS_ORIGINS" in combined


def test_production_startup_fails_when_cors_origins_unset():
    result = _import_main(
        {"ENV": "production", "RAILWAY_ENVIRONMENT": ""},
        unset_cors=True,
    )
    assert result.returncode != 0
    combined = f"{result.stdout}\n{result.stderr}"
    assert "CORS_ORIGINS" in combined


def test_production_startup_fails_when_cors_origins_star():
    result = _import_main({"ENV": "production", "CORS_ORIGINS": "*"})
    assert result.returncode != 0
    combined = f"{result.stdout}\n{result.stderr}"
    assert "CORS_ORIGINS" in combined


def test_local_startup_works_when_cors_origins_empty():
    result = _import_main({"ENV": "development", "CORS_ORIGINS": "", "RAILWAY_ENVIRONMENT": ""})
    assert result.returncode == 0, result.stderr
    assert "started" in result.stdout


def test_local_startup_works_when_cors_origins_unset():
    result = _import_main(
        {"ENV": "development", "RAILWAY_ENVIRONMENT": ""},
        unset_cors=True,
    )
    assert result.returncode == 0, result.stderr
    assert "started" in result.stdout
