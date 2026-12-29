from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_ROOT.parent


def _default_env_file() -> str:
    for candidate in (REPO_ROOT / ".env", BACKEND_ROOT / ".env"):
        if candidate.is_file():
            return str(candidate)
    return str(REPO_ROOT / ".env")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_default_env_file(),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = ""
    # Absolute path for SQLite (Railway volume). Empty → backend/data/hd_biohack.db
    sqlite_path: str = ""
    supabase_url: str = ""
    supabase_anon_key: str = ""
    llm_provider: str = ""  # xai | openai | anthropic
    llm_api_key: str = ""
    nominatim_user_agent: str = "hd-biohack-v1/1.0 (local-dev; contact@example.com)"
    enforce_paywall: bool = False
    # Default OFF for public signup beta — set SEED_DEV_USERS=true only for local/demo.
    seed_dev_users: bool = False
    # When true, every signed-in user gets Pro entitlements without rewriting subscription_tier.
    # Default off: stored Free/Pro is the only access truth. Production Railway must set BETA_FULL_ACCESS=false.
    beta_full_access: bool = False
    # HMAC / opaque-session signing secret. Empty → ephemeral per-process secret (dev only).
    session_secret: str = ""
    # Resend transactional mail (password reset only). Missing key → generic success, no send.
    resend_api_key: str = ""
    resend_from_email: str = "Baseline <onboarding@resend.dev>"
    # Public FE origin for reset links (no trailing slash).
    frontend_base_url: str = "http://localhost:3000"
    # Session / reset token lifetimes
    session_ttl_hours: int = 720  # 30 days
    reset_token_ttl_minutes: int = 60
    # Comma-separated admin emails (case-insensitive). Prod: include benjaminlammens@gmail.com
    # Local seed Benjamin: benjamin@test.hd-biohack.local
    admin_emails: str = "benjaminlammens@gmail.com,benjamin@test.hd-biohack.local"
    # Optional explicit latest version overrides for Admin Platforms matrix (auto-detected if empty).
    latest_ios_version: str = ""
    latest_android_version: str = ""
    latest_web_version: str = ""
    cors_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000,https://localhost,capacitor://localhost",
        validation_alias=AliasChoices("CORS_ORIGINS", "ALLOWED_ORIGINS", "cors_origins"),
    )
    # ENV=production (also APP_ENV / ENVIRONMENT) marks a production process.
    app_env: str = Field(
        default="",
        validation_alias=AliasChoices("ENV", "APP_ENV", "ENVIRONMENT", "app_env"),
    )

    @property
    def is_production(self) -> bool:
        value = (self.app_env or "").strip().lower()
        if value in {"production", "prod"}:
            return True
        railway = (os.environ.get("RAILWAY_ENVIRONMENT") or "").strip().lower()
        return railway == "production"

    @property
    def use_postgres(self) -> bool:
        return bool(self.database_url and self.database_url.startswith("postgres"))

    @property
    def sqlalchemy_url(self) -> str:
        if self.use_postgres:
            url = self.database_url.strip()
            # Railway / Heroku style → SQLAlchemy + psycopg3
            if url.startswith("postgres://"):
                url = "postgresql+psycopg://" + url[len("postgres://") :]
            elif url.startswith("postgresql://") and "+psycopg" not in url.split("://", 1)[0]:
                url = "postgresql+psycopg://" + url[len("postgresql://") :]
            return url
        if self.sqlite_path:
            db_path = Path(self.sqlite_path)
        else:
            db_path = BACKEND_ROOT / "data" / "hd_biohack.db"
        db_path.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{db_path}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
