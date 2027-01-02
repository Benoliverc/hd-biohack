"""Batch 2A security regression tests: password bounds, error sanitization, headers, CORS, rate limits."""

from __future__ import annotations

import os
import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("ENV", "test")
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

from app.api import routes as routes_mod
from app.auth import hash_password, validate_new_password, verify_password
from app.biohack import llm as llm_mod
from app.main import app, cors_allow_origins
from app.session_auth import _RATE_MAX_KEYS, _rate, _rate_lock, rate_limit


def test_validate_new_password_rules():
    assert validate_new_password("        ") is not None
    assert validate_new_password("short") is not None
    assert validate_new_password("a" * 73) is not None
    assert validate_new_password("é" * 37) is not None  # 74 UTF-8 bytes
    assert validate_new_password("a" * 72) is None
    assert validate_new_password("valid-pass-1") is None


def test_hash_and_verify_password_guard_72_bytes():
    long_pw = "é" * 40  # 80 UTF-8 bytes
    with pytest.raises(ValueError, match="72 bytes"):
        hash_password(long_pw)
    sample_hash = hash_password("valid-password")
    assert verify_password(long_pw, sample_hash) is False


def test_register_and_login_reject_whitespace_and_oversized_passwords():
    with TestClient(app) as client:
        r_ws = client.post(
            "/auth/register",
            json={"email": "ws-test@example.com", "password": "        "},
        )
        assert r_ws.status_code == 400
        assert "at least 8" in r_ws.json()["detail"]

        r_big = client.post(
            "/auth/register",
            json={"email": "big-test@example.com", "password": "a" * 73},
        )
        assert r_big.status_code == 400
        assert "72 bytes" in r_big.json()["detail"]

        r_login_big = client.post(
            "/auth/login",
            json={"username": "nobody@example.com", "password": "a" * 73},
        )
        assert r_login_big.status_code == 401


def test_register_rejects_multiline_and_malformed_emails():
    for bad in ("bad\nuser@example.com", "has space@example.com", "a@@example.com", "nope@domain"):
        assert routes_mod._is_disallowed_email_domain(bad) is True
    assert routes_mod._is_disallowed_email_domain("valid.user@example.com") is False


def test_security_headers_present_on_health():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.headers.get("x-content-type-options") == "nosniff"
        assert res.headers.get("x-frame-options") == "DENY"
        assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"


def test_cors_normalization_and_wildcard_rejection():
    origins = cors_allow_origins("https://hdbaseline.com/ , https://app.hdbaseline.com/", production=True)
    assert "https://hdbaseline.com" in origins
    assert "https://app.hdbaseline.com" in origins
    assert "https://hdbaseline.com/" not in origins

    with pytest.raises(RuntimeError, match="CORS_ORIGINS"):
        cors_allow_origins("https://*.hdbaseline.com", production=True)

    cors_mw = next((m for m in app.user_middleware if m.cls is CORSMiddleware), None)
    assert cors_mw is not None
    assert cors_mw.kwargs.get("allow_credentials") is False


def test_llm_maybe_synthesize_does_not_leak_exception_text():
    fake_settings = type(
        "FakeSettings",
        (),
        {"llm_api_key": "secret-key-should-not-leak", "llm_provider": "openai"},
    )()
    with (
        patch.object(llm_mod, "get_settings", return_value=fake_settings),
        patch.object(llm_mod, "_call_llm", side_effect=RuntimeError("Bearer secret-key-should-not-leak")),
    ):
        out = llm_mod.maybe_synthesize({"title": "test"})
    assert out.get("coaching_copy_error") == "synthesis_unavailable"
    assert "secret-key" not in str(out)


def test_rate_limit_evicts_oldest_instead_of_clearing_all():
    import time

    now = time.monotonic()
    with _rate_lock:
        _rate.clear()
        for i in range(_RATE_MAX_KEYS + 10):
            # Oldest entries are still inside 3600s so stale pruning leaves them.
            _rate[f"k:{i}"] = [now - 500 + (i * 0.01)]
        newest_key = f"k:{_RATE_MAX_KEYS + 9}"
    try:
        rate_limit("new-probe", limit=5, window_sec=60, request=None)
        with _rate_lock:
            assert newest_key in _rate
            assert "k:0" not in _rate
            assert len(_rate) < _RATE_MAX_KEYS
    finally:
        with _rate_lock:
            _rate.clear()


def test_rate_limit_preserves_24h_window_past_3600s():
    import time
    from app import session_auth

    now = time.monotonic()
    with _rate_lock:
        _rate.clear()
        session_auth._rate_windows.clear()
        _rate["llm-synth:99:"] = [now - 7200.0]
        session_auth._rate_windows["llm-synth:99:"] = 86400.0
        session_auth._rate_last_prune = now - 1000.0
    try:
        rate_limit("other-probe", limit=5, window_sec=60, request=None)
        with _rate_lock:
            assert "llm-synth:99:" in _rate
    finally:
        with _rate_lock:
            _rate.clear()
            session_auth._rate_windows.clear()
