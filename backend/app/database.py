from __future__ import annotations

from collections.abc import Generator
import logging

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    pass


def _make_engine():
    settings = get_settings()
    url = settings.sqlalchemy_url
    if url.startswith("sqlite"):
        eng = create_engine(
            url,
            connect_args={"check_same_thread": False, "timeout": 15.0},
            future=True,
        )

        @event.listens_for(eng, "connect")
        def _set_sqlite_pragmas(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA busy_timeout=15000")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.execute("PRAGMA synchronous=NORMAL")
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        return eng
    return create_engine(url, pool_pre_ping=True, future=True)


def _is_postgres() -> bool:
    return engine.dialect.name == "postgresql"


def _bool_false_default() -> str:
    return "FALSE" if _is_postgres() else "0"


def _datetime_type() -> str:
    return "TIMESTAMP" if _is_postgres() else "DATETIME"


engine = _make_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _safe_add_column(conn, sql: str) -> None:
    """Execute ALTER TABLE ADD COLUMN, tolerating concurrent duplicate-column races."""
    from sqlalchemy import text

    try:
        with conn.begin_nested():
            conn.execute(text(sql))
    except Exception as exc:  # noqa: BLE001
        msg = str(exc).lower()
        if "duplicate column" not in msg and "already exists" not in msg:
            raise


def _init_db_steps() -> None:
    from . import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _ensure_natal_chart_columns()
    _ensure_user_auth_columns()
    _ensure_user_settings_columns()
    _ensure_user_last_login_column()
    _ensure_user_client_telemetry_columns()
    _ensure_user_is_admin_column()
    _ensure_inventory_usual_columns()
    _ensure_protocol_completion_columns()
    _ensure_performance_indexes()
    _ensure_soul_connection_pair_key()
    _ensure_weekly_protocol_unique()
    backfill_users_is_admin()
    upgrade_existing_free_users_to_pro()


def init_db() -> None:
    """Initialize schema and one-time data migrations safely across concurrent workers."""
    import fcntl
    from pathlib import Path

    if _is_postgres():
        from sqlalchemy import text

        with engine.begin() as lock_conn:
            lock_conn.execute(text("SELECT pg_advisory_xact_lock(74820193)"))
            _init_db_steps()
        return

    db_file = engine.url.database
    if db_file and db_file != ":memory:":
        lock_path = Path(f"{db_file}.init.lock")
        lock_path.parent.mkdir(parents=True, exist_ok=True)
        with lock_path.open("a+") as fh:
            fcntl.flock(fh.fileno(), fcntl.LOCK_EX)
            try:
                _init_db_steps()
            finally:
                fcntl.flock(fh.fileno(), fcntl.LOCK_UN)
        return

    _init_db_steps()


def _ensure_natal_chart_columns() -> None:
    """SQLite-friendly ALTER for label/slot_kind/time_unknown when upgrading an existing DB."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "natal_charts" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("natal_charts")}
    with engine.begin() as conn:
        if "label" not in cols:
            _safe_add_column(conn, "ALTER TABLE natal_charts ADD COLUMN label VARCHAR(128) DEFAULT 'Me'")
        if "slot_kind" not in cols:
            _safe_add_column(conn, "ALTER TABLE natal_charts ADD COLUMN slot_kind VARCHAR(32) DEFAULT 'self'")
        if "role" not in cols:
            _safe_add_column(
                conn, "ALTER TABLE natal_charts ADD COLUMN role VARCHAR(32) DEFAULT 'person'"
            )
        if "time_unknown" not in cols:
            _safe_add_column(
                conn, f"ALTER TABLE natal_charts ADD COLUMN time_unknown BOOLEAN DEFAULT {_bool_false_default()}"
            )


def _ensure_user_auth_columns() -> None:
    """SQLite-friendly ALTER for username/password_hash when upgrading an existing DB."""
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("users")}
    with engine.begin() as conn:
        if "username" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN username VARCHAR(64)")
        if "password_hash" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)")
    # Unique index on username (nullable allowed; SQLite treats NULL as distinct)
    with engine.begin() as conn:
        try:
            with conn.begin_nested():
                conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username ON users (username)"))
        except Exception:  # noqa: BLE001
            logger.warning("Failed to ensure unique index ix_users_username", exc_info=True)


def _ensure_user_settings_columns() -> None:
    """SQLite-friendly ALTER for preferred_timezone / preferred_locale / first_name when upgrading an existing DB."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("users")}
    with engine.begin() as conn:
        if "preferred_timezone" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN preferred_timezone VARCHAR(128)")
        if "preferred_locale" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN preferred_locale VARCHAR(16)")
        if "first_name" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN first_name VARCHAR(64)")


def _ensure_user_last_login_column() -> None:
    """SQLite-friendly ALTER for users.last_login_at when upgrading an existing DB."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("users")}
    if "last_login_at" in cols:
        return
    with engine.begin() as conn:
        _safe_add_column(conn, f"ALTER TABLE users ADD COLUMN last_login_at {_datetime_type()}")


def _ensure_user_client_telemetry_columns() -> None:
    """SQLite/Postgres-friendly ALTER for client platform/version/last_seen columns on users."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("users")}
    with engine.begin() as conn:
        if "last_platform" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN last_platform VARCHAR(32)")
        if "last_app_version" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN last_app_version VARCHAR(64)")
        if "last_web_version" not in cols:
            _safe_add_column(conn, "ALTER TABLE users ADD COLUMN last_web_version VARCHAR(64)")
        if "last_seen_at" not in cols:
            _safe_add_column(conn, f"ALTER TABLE users ADD COLUMN last_seen_at {_datetime_type()}")


def _ensure_inventory_usual_columns() -> None:
    """SQLite/Postgres-friendly ALTER for is_usual / usual_when / usual_days on existing DBs."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "user_supplement_inventory" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("user_supplement_inventory")}
    with engine.begin() as conn:
        if "is_usual" not in cols:
            _safe_add_column(
                conn,
                "ALTER TABLE user_supplement_inventory "
                f"ADD COLUMN is_usual BOOLEAN DEFAULT {_bool_false_default()}",
            )
        if "usual_when" not in cols:
            _safe_add_column(
                conn,
                "ALTER TABLE user_supplement_inventory ADD COLUMN usual_when VARCHAR(16)",
            )
        if "usual_days" not in cols:
            _safe_add_column(
                conn,
                "ALTER TABLE user_supplement_inventory ADD COLUMN usual_days JSON",
            )


def _ensure_protocol_completion_columns() -> None:
    """SQLite/Postgres-friendly ALTER for reflection / context_json on existing DBs."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "protocol_completions" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("protocol_completions")}
    with engine.begin() as conn:
        if "reflection" not in cols:
            _safe_add_column(
                conn,
                "ALTER TABLE protocol_completions ADD COLUMN reflection VARCHAR(32)",
            )
        if "context_json" not in cols:
            _safe_add_column(
                conn,
                "ALTER TABLE protocol_completions ADD COLUMN context_json JSON",
            )


def _ensure_performance_indexes() -> None:
    """Create hot-path composite indexes idempotently on existing SQLite/Postgres DBs."""
    from sqlalchemy import text

    statements = (
        "CREATE INDEX IF NOT EXISTS ix_users_created_at ON users (created_at)",
        "CREATE INDEX IF NOT EXISTS ix_users_last_seen_at ON users (last_seen_at)",
        "CREATE INDEX IF NOT EXISTS ix_users_last_login_at ON users (last_login_at)",
        "CREATE INDEX IF NOT EXISTS ix_natal_charts_user_slot ON natal_charts (user_id, slot_kind)",
        "CREATE INDEX IF NOT EXISTS ix_inventory_user_active ON user_supplement_inventory (user_id, active)",
        "CREATE INDEX IF NOT EXISTS ix_weekly_protocols_user_week ON weekly_protocols (user_id, week_start)",
        "CREATE INDEX IF NOT EXISTS ix_protocol_completions_day_kind ON protocol_completions (day, kind)",
        "CREATE INDEX IF NOT EXISTS ix_protocol_completions_kind_day ON protocol_completions (kind, day)",
        "CREATE INDEX IF NOT EXISTS ix_usage_events_user_type_created ON usage_events (user_id, event_type, created_at)",
        "CREATE INDEX IF NOT EXISTS ix_password_reset_tokens_user_used ON password_reset_tokens (user_id, used_at)",
        "CREATE INDEX IF NOT EXISTS ix_protocol_completions_user_chart_kind_day ON protocol_completions (user_id, chart_id, kind, day)",
        "CREATE INDEX IF NOT EXISTS ix_auth_sessions_user_revoked ON auth_sessions (user_id, revoked_at)",
        "CREATE INDEX IF NOT EXISTS ix_soul_invites_code_status ON soul_invites (code, status)",
        "CREATE INDEX IF NOT EXISTS ix_soul_connections_requester_status ON soul_connections (requester_user_id, status)",
        "CREATE INDEX IF NOT EXISTS ix_soul_connections_recipient_status ON soul_connections (recipient_user_id, status)",
    )
    with engine.begin() as conn:
        for stmt in statements:
            try:
                with conn.begin_nested():
                    conn.execute(text(stmt))
            except Exception:  # noqa: BLE001
                logger.warning("Failed to ensure index: %s", stmt, exc_info=True)


FREE_USERS_TO_PRO_MIGRATION = "upgrade_existing_free_users_to_pro_20261119"


def upgrade_existing_free_users_to_pro() -> int:
    """One-time: existing free accounts become Pro so nobody loses access when the overlay is off.

    Already-Pro users are left alone. Idempotent: a later startup (or an admin
    switch back to Free) must not re-upgrade rows. Returns the number of rows
    upgraded on this run (0 if already applied).
    """
    from typing import cast

    from sqlalchemy import Table, inspect

    from .models import DataMigration, User

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return 0

    Base.metadata.create_all(bind=engine, tables=[cast(Table, DataMigration.__table__)])

    db = SessionLocal()
    try:
        if db.get(DataMigration, FREE_USERS_TO_PRO_MIGRATION) is not None:
            return 0
        upgraded = (
            db.query(User)
            .filter(User.subscription_tier == "free")
            .update(
                {"subscription_tier": "biohacker_pro", "biohacking_enabled": True},
                synchronize_session=False,
            )
        )
        db.add(DataMigration(name=FREE_USERS_TO_PRO_MIGRATION))
        try:
            db.commit()
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            if "integrity" in type(exc).__name__.lower() or "unique" in str(exc).lower():
                return 0
            raise
        return int(upgraded or 0)
    finally:
        db.close()


IS_ADMIN_BACKFILL_MIGRATION = "backfill_users_is_admin_20261229"


def _ensure_user_is_admin_column() -> None:
    """SQLite/Postgres-friendly ALTER for persisted users.is_admin on existing DBs."""
    from sqlalchemy import inspect

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("users")}
    if "is_admin" in cols:
        return
    with engine.begin() as conn:
        _safe_add_column(
            conn,
            f"ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT {_bool_false_default()}",
        )


def backfill_users_is_admin() -> int:
    """One-time backfill: grant persisted is_admin=True only to existing registered ADMIN_EMAILS rows."""
    from typing import cast

    from sqlalchemy import Table, func, inspect

    from .models import DataMigration, User
    from .usage import admin_email_set

    insp = inspect(engine)
    if "users" not in insp.get_table_names():
        return 0

    Base.metadata.create_all(bind=engine, tables=[cast(Table, DataMigration.__table__)])
    emails = sorted(admin_email_set())

    db = SessionLocal()
    try:
        if db.get(DataMigration, IS_ADMIN_BACKFILL_MIGRATION) is not None:
            return 0
        updated = 0
        if emails:
            updated = (
                db.query(User)
                .filter(func.lower(User.email).in_(emails))
                .update({"is_admin": True}, synchronize_session=False)
            )
        db.add(DataMigration(name=IS_ADMIN_BACKFILL_MIGRATION))
        try:
            db.commit()
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            if "integrity" in type(exc).__name__.lower() or "unique" in str(exc).lower():
                return 0
            raise
        return int(updated or 0)
    finally:
        db.close()


def _ensure_soul_connection_pair_key() -> None:
    """Add canonical unordered pair_key column, deduplicate opposing rows, and enforce uniqueness."""
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    if "soul_connections" not in insp.get_table_names():
        return
    cols = {c["name"] for c in insp.get_columns("soul_connections")}
    with engine.begin() as conn:
        if "pair_key" not in cols:
            _safe_add_column(conn, "ALTER TABLE soul_connections ADD COLUMN pair_key VARCHAR(64)")
        rows = conn.execute(
            text(
                "SELECT id, requester_user_id, recipient_user_id, status, pair_key "
                "FROM soul_connections"
            )
        ).fetchall()
        status_rank = {"accepted": 2, "pending": 1, "ignored": 0}
        grouped: dict[str, list] = {}
        for row in rows:
            req_id = int(row[1])
            rec_id = int(row[2])
            pk = f"{min(req_id, rec_id)}:{max(req_id, rec_id)}"
            grouped.setdefault(pk, []).append(row)
        for pk, group in grouped.items():
            group.sort(key=lambda r: (status_rank.get(str(r[3] or ""), -1), int(r[0])), reverse=True)
            winner = group[0]
            if winner[4] != pk:
                conn.execute(
                    text("UPDATE soul_connections SET pair_key = :pk WHERE id = :id"),
                    {"pk": pk, "id": int(winner[0])},
                )
            for loser in group[1:]:
                conn.execute(
                    text("DELETE FROM soul_connections WHERE id = :id"),
                    {"id": int(loser[0])},
                )
        conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_soul_connections_pair_key "
                "ON soul_connections (pair_key)"
            )
        )


def _ensure_weekly_protocol_unique() -> None:
    """Deduplicate WeeklyProtocol rows per (user_id, week_start) and enforce uniqueness."""
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    if "weekly_protocols" not in insp.get_table_names():
        return
    with engine.begin() as conn:
        rows = conn.execute(
            text("SELECT id, user_id, week_start FROM weekly_protocols")
        ).fetchall()
        grouped: dict[tuple[int, str], list[int]] = {}
        for row in rows:
            key = (int(row[1]), str(row[2]))
            grouped.setdefault(key, []).append(int(row[0]))
        for ids in grouped.values():
            if len(ids) <= 1:
                continue
            ids.sort(reverse=True)
            for dup_id in ids[1:]:
                conn.execute(
                    text("DELETE FROM weekly_protocols WHERE id = :id"),
                    {"id": dup_id},
                )
        conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_weekly_protocol_user_week "
                "ON weekly_protocols (user_id, week_start)"
            )
        )


