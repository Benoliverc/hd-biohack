from __future__ import annotations

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from .api.mind_style import router as mind_style_router
from .api.routes import router
from .config import get_settings
from .database import SessionLocal, init_db
from .hd.ephemeris import init_ephemeris
from .geocode.service import seed_geocode_cache
from .auth import ensure_dev_users, seed_password_users
from .usage import backfill_usage_from_history

logger = logging.getLogger(__name__)


def seed_dev_users() -> None:
    """Ensure Dev Free / Dev Pro exist (no wipe)."""
    db = SessionLocal()
    try:
        ensure_dev_users(db)
    finally:
        db.close()


def seed_test_password_users() -> None:
    """Upsert the 10 username/password test accounts."""
    db = SessionLocal()
    try:
        seed_password_users(db)
    finally:
        db.close()



def cleanup_probe_user() -> None:
    """Delete ONLY the auth-audit probe user (id 18 / exact email) if present."""
    from sqlalchemy import text as sql_text
    from .database import SessionLocal
    from .models import User

    db = SessionLocal()
    try:
        target_email = "probe-should-not-create@example.invalid"
        row = db.query(User).filter(User.email == target_email).first()
        if row is None:
            # Also match exact id 18 only when email matches the probe (belt-and-suspenders)
            return
        uid = row.id
        # Cascade-clean lightweight child rows we own; avoid broad deletes
        for table in (
            "password_reset_tokens",
            "auth_sessions",
            "usage_events",
            "protocol_completions",
            "user_daily_intentions",
            "user_biometrics_daily",
            "user_supplement_inventory",
            "weekly_protocols",
            "natal_charts",
            "user_mind_style",
        ):
            try:
                with db.begin_nested():
                    db.execute(sql_text(f"DELETE FROM {table} WHERE user_id = :uid"), {"uid": uid})
            except Exception:
                logger.warning("Probe cleanup failed for table %s", table, exc_info=True)
        db.delete(row)
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    if settings.is_production and settings.seed_dev_users:
        raise RuntimeError("SEED_DEV_USERS must not be enabled in production.")
    if settings.is_production:
        from .mail import mail_config_status

        mail_status = mail_config_status()
        for warning in mail_status["warnings"]:
            logger.warning("Production mail config warning: %s", warning)
        ua_lower = (settings.nominatim_user_agent or "").lower()
        if "example.com" in ua_lower or "local-dev" in ua_lower:
            logger.warning(
                "Production config warning: NOMINATIM_USER_AGENT still uses placeholder value."
            )
    init_ephemeris()
    init_db()
    cleanup_probe_user()
    if settings.seed_dev_users:
        seed_dev_users()
        seed_test_password_users()
    db = SessionLocal()
    try:
        try:
            from .session_auth import prune_expired_auth_rows

            prune_expired_auth_rows(db, force=True)
        except Exception:
            logger.warning("Startup auth row pruning failed", exc_info=True)
            try:
                db.rollback()
            except Exception:
                pass
        seed_geocode_cache(db)
        try:
            from .geocode.service import cleanup_fuzzy_geocode_cache
            from .models import DataMigration

            FUZZY_GEO_MIGRATION = "cleanup_seed_fuzzy_geocode_20261229"
            if db.get(DataMigration, FUZZY_GEO_MIGRATION) is None:
                cleanup_fuzzy_geocode_cache(db)
                db.add(DataMigration(name=FUZZY_GEO_MIGRATION))
                db.commit()
        except IntegrityError:
            db.rollback()
            logger.info("Startup fuzzy geocode cleanup migration already recorded by another worker")
        except Exception:
            logger.warning("Startup fuzzy geocode cleanup migration failed", exc_info=True)
            try:
                db.rollback()
            except Exception:
                pass
        try:
            from .models import DataMigration

            BACKFILL_MIGRATION = "backfill_usage_from_history_v1"
            if db.get(DataMigration, BACKFILL_MIGRATION) is None:
                backfill_usage_from_history(db)
                db.add(DataMigration(name=BACKFILL_MIGRATION))
                db.commit()
        except IntegrityError:
            db.rollback()
            logger.info("Startup usage backfill migration already recorded by another worker")
        except Exception:
            logger.warning("Startup usage backfill migration failed", exc_info=True)
            try:
                db.rollback()
            except Exception:
                pass
    finally:
        db.close()
    yield


settings = get_settings()
app = FastAPI(
    title="Baseline API",
    version="1.0.0",
    description="Baseline: Human Design chart, transit overlay, and protocol engine (V1)",
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
    openapi_url=None if settings.is_production else "/openapi.json",
    lifespan=lifespan,
)


@app.exception_handler(Exception)
async def _unhandled_exception_handler(request: Request, _exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


_NO_STORE_PREFIXES = (
    "/auth/",
    "/users/",
    "/charts/",
    "/admin/",
    "/inventory",
    "/mind-style",
    "/soul/",
    "/biohack/",
    "/transits/",
    "/v2/telemetry",
    "/api/v2/telemetry",
)


@app.middleware("http")
async def _security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if any(request.url.path.startswith(prefix) for prefix in _NO_STORE_PREFIXES):
        response.headers.setdefault("Cache-Control", "no-store")
    if settings.is_production:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


CAPACITOR_CORS_ORIGINS = (
    "https://localhost",
    "capacitor://localhost",
)


def cors_allow_origins(cors_origins: str, *, production: bool) -> list[str]:
    """Resolve CORS allow_origins.

    Local development may omit CORS_ORIGINS and keep the localhost default, or
    fall back to ["*"] when the value is empty.
    Production (ENV=production) must set an explicit origin list and must not
    include '*'.
    """
    origins = [o.strip().rstrip("/") for o in cors_origins.split(",") if o.strip().rstrip("/")]
    if production and any("*" in o for o in origins):
        raise RuntimeError(
            "CORS_ORIGINS must not include '*' in production."
        )
    if origins and "*" not in origins:
        for origin in CAPACITOR_CORS_ORIGINS:
            if origin not in origins:
                origins.append(origin)
    if origins:
        return origins
    if production:
        raise RuntimeError(
            "CORS_ORIGINS must be set in production. Refusing to fall back to '*'."
        )
    return ["*"]


if settings.is_production and "cors_origins" not in settings.model_fields_set:
    raise RuntimeError(
        "CORS_ORIGINS must be set in production. Refusing to fall back to '*'."
    )
origins = cors_allow_origins(settings.cors_origins, production=settings.is_production)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-Client-Platform",
        "X-Client-App-Version",
        "X-Client-Web-Version",
    ],
)

app.include_router(router)
app.include_router(mind_style_router)


@app.get("/")
def root():
    if settings.is_production:
        return {"name": "hd-biohack", "version": "1.0.0"}
    return {
        "name": "hd-biohack",
        "version": "1.0.0",
        "docs": "/docs",
        "db": "postgres" if settings.use_postgres else "sqlite",
    }
