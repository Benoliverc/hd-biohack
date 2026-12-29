"""Pytest configuration ensuring SQLite runs in an isolated temporary DB."""

from __future__ import annotations

import os
import shutil
import sys
import tempfile

_TEMP_DB_DIR: str | None = None

if not os.environ.get("DATABASE_URL"):
    _TEMP_DB_DIR = tempfile.mkdtemp(prefix="baseline_pytest_")
    os.environ["SQLITE_PATH"] = os.path.join(_TEMP_DB_DIR, "test.db")
    if "app.config" in sys.modules:
        sys.modules["app.config"].get_settings.cache_clear()


def pytest_sessionfinish(session, exitstatus):  # noqa: ARG001
    if _TEMP_DB_DIR and os.path.isdir(_TEMP_DB_DIR):
        shutil.rmtree(_TEMP_DB_DIR, ignore_errors=True)
