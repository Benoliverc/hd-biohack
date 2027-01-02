from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base
from .time_utils import utcnow_naive


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    username: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    display_name: Mapped[str] = mapped_column(String(255), default="")
    first_name: Mapped[str | None] = mapped_column(String(64), nullable=True)
    auth_provider: Mapped[str] = mapped_column(String(64), default="dev")  # google | dev | password
    subscription_tier: Mapped[str] = mapped_column(String(32), default="free")  # free | biohacker_pro
    stripe_customer_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    biohacking_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    preferred_timezone: Mapped[str | None] = mapped_column(String(128), nullable=True)
    preferred_locale: Mapped[str | None] = mapped_column(String(16), nullable=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)
    last_platform: Mapped[str | None] = mapped_column(String(32), nullable=True)
    last_app_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    last_web_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, index=True)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    natal_charts: Mapped[list[NatalChart]] = relationship(back_populates="user")
    inventory: Mapped[list[SupplementInventory]] = relationship(back_populates="user")
    protocols: Mapped[list[WeeklyProtocol]] = relationship(back_populates="user")
    biometrics: Mapped[list[UserBiometricsDaily]] = relationship(back_populates="user")
    daily_intentions: Mapped[list["UserDailyIntention"]] = relationship(back_populates="user")
    protocol_completions: Mapped[list["ProtocolCompletion"]] = relationship(back_populates="user")
    mind_style: Mapped["UserMindStyle | None"] = relationship(back_populates="user", uselist=False)


class GeocodeCache(Base):
    __tablename__ = "geocode_cache"
    __table_args__ = (UniqueConstraint("query_key", name="uq_geocode_query"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    query_key: Mapped[str] = mapped_column(String(512), index=True)
    display_name: Mapped[str] = mapped_column(String(512))
    lat: Mapped[float] = mapped_column(Float)
    lon: Mapped[float] = mapped_column(Float)
    raw: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)


class NatalChart(Base):
    __tablename__ = "natal_charts"
    __table_args__ = (
        Index("ix_natal_charts_user_slot", "user_id", "slot_kind"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(128), default="Me")
    slot_kind: Mapped[str] = mapped_column(String(32), default="self")  # self | friend
    # Relationship label for people charts: person | partner. Self charts use "self".
    role: Mapped[str] = mapped_column(String(32), default="person")
    birth_date: Mapped[str] = mapped_column(String(32))
    birth_time: Mapped[str] = mapped_column(String(32))
    # True when the user chose "I don't know the time"; birth_time is then noon.
    # Nullable so existing databases can add the column without a rewrite.
    time_unknown: Mapped[bool | None] = mapped_column(Boolean, default=False, nullable=True)
    birth_city: Mapped[str] = mapped_column(String(255))
    lat: Mapped[float] = mapped_column(Float)
    lon: Mapped[float] = mapped_column(Float)
    timezone: Mapped[str | None] = mapped_column(String(128), nullable=True)
    chart_json: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, index=True)

    user: Mapped[User] = relationship(back_populates="natal_charts")


class SupplementInventory(Base):
    __tablename__ = "user_supplement_inventory"
    __table_args__ = (
        Index("ix_inventory_user_active", "user_id", "active"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(255))
    notes: Mapped[str] = mapped_column(Text, default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    # Your usual: personal cadence fact (most days). Never auto-filled from Natal.
    is_usual: Mapped[bool] = mapped_column(Boolean, default=False)
    # Optional daypart when they set one: morning | midday | evening.
    usual_when: Mapped[str | None] = mapped_column(String(16), nullable=True)
    # Optional weekdays for Your usual. Null or empty means every day.
    # Tokens: mon, tue, wed, thu, fri, sat, sun. The week starts Monday.
    usual_days: Mapped[list | None] = mapped_column(JSON, nullable=True)

    user: Mapped[User] = relationship(back_populates="inventory")


class WeeklyProtocol(Base):
    __tablename__ = "weekly_protocols"
    __table_args__ = (
        UniqueConstraint("user_id", "week_start", name="uq_weekly_protocol_user_week"),
        Index("ix_weekly_protocols_user_week", "user_id", "week_start"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    week_start: Mapped[date] = mapped_column(Date)
    protocol_json: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, index=True)

    user: Mapped[User] = relationship(back_populates="protocols")


class UserBiometricsDaily(Base):
    __tablename__ = "user_biometrics_daily"
    __table_args__ = (UniqueConstraint("user_id", "day", name="uq_user_day"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    day: Mapped[date] = mapped_column(Date)
    hrv_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    resting_hr: Mapped[float | None] = mapped_column(Float, nullable=True)
    sleep_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    deep_sleep_mins: Mapped[float | None] = mapped_column(Float, nullable=True)
    steps: Mapped[int | None] = mapped_column(Integer, nullable=True)
    active_calories: Mapped[float | None] = mapped_column(Float, nullable=True)
    source_device: Mapped[str | None] = mapped_column(String(128), nullable=True)

    user: Mapped[User] = relationship(back_populates="biometrics")


class UsageEvent(Base):
    """Append-only product usage log (login / chart / protocol)."""

    __tablename__ = "usage_events"
    __table_args__ = (
        Index("ix_usage_events_type_created", "event_type", "created_at"),
        Index("ix_usage_events_user_created", "user_id", "created_at"),
        Index("ix_usage_events_user_type_created", "user_id", "event_type", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    email: Mapped[str] = mapped_column(String(255), index=True, default="")
    event_type: Mapped[str] = mapped_column(String(32), index=True)  # login | chart_generated | protocol_generated
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, index=True)
    metadata_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)


class UserDailyIntention(Base):
    """Optional one-line daily intention (account calendar day)."""

    __tablename__ = "user_daily_intentions"
    __table_args__ = (UniqueConstraint("user_id", "day", name="uq_user_intention_day"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    day: Mapped[date] = mapped_column(Date)
    text: Mapped[str] = mapped_column(String(200), default="")
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, onupdate=utcnow_naive)

    user: Mapped[User] = relationship(back_populates="daily_intentions")


class ProtocolCompletion(Base):
    """Synced Protocols checklist completion + optional reflection note."""

    __tablename__ = "protocol_completions"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "chart_id", "day", "item_id", name="uq_protocol_completion_item"
        ),
        Index("ix_protocol_completions_user_chart_day", "user_id", "chart_id", "day"),
        Index("ix_protocol_completions_day_kind", "day", "kind"),
        Index("ix_protocol_completions_kind_day", "kind", "day"),
        Index("ix_protocol_completions_user_chart_kind_day", "user_id", "chart_id", "kind", "day"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    chart_id: Mapped[int] = mapped_column(ForeignKey("natal_charts.id", ondelete="CASCADE"), index=True)
    day: Mapped[date] = mapped_column(Date)
    item_id: Mapped[str] = mapped_column(String(128))
    kind: Mapped[str] = mapped_column(String(32), default="move")  # move | baseline | evening | kit | fact | recall
    label: Mapped[str] = mapped_column(String(255), default="")
    done: Mapped[bool] = mapped_column(Boolean, default=False)
    note: Mapped[str | None] = mapped_column(String(120), nullable=True)
    reflection: Mapped[str | None] = mapped_column(String(32), nullable=True)  # aligned | stretched
    context_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, onupdate=utcnow_naive)

    user: Mapped[User] = relationship(back_populates="protocol_completions")


class UserMindStyle(Base):
    """Account holder Mind style. Owned by the user, never by a chart."""

    __tablename__ = "user_mind_style"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    letters: Mapped[str | None] = mapped_column(String(4), nullable=True)
    axis_ei: Mapped[str | None] = mapped_column(String(1), nullable=True)
    axis_sn: Mapped[str | None] = mapped_column(String(1), nullable=True)
    axis_tf: Mapped[str | None] = mapped_column(String(1), nullable=True)
    axis_jp: Mapped[str | None] = mapped_column(String(1), nullable=True)
    source: Mapped[str] = mapped_column(String(16), default="self_entered")
    spectrum_ei: Mapped[int | None] = mapped_column(Integer, nullable=True)
    spectrum_sn: Mapped[int | None] = mapped_column(Integer, nullable=True)
    spectrum_tf: Mapped[int | None] = mapped_column(Integer, nullable=True)
    spectrum_jp: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="active")
    activated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    letters_changed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, onupdate=utcnow_naive)

    user: Mapped[User] = relationship(back_populates="mind_style")


class AuthSession(Base):
    """Opaque bearer session, raw token never stored; only sha256 hash."""

    __tablename__ = "auth_sessions"
    __table_args__ = (
        Index("ix_auth_sessions_user_revoked", "user_id", "revoked_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class PasswordResetToken(Base):
    """Single-use short-lived password reset token (hashed)."""

    __tablename__ = "password_reset_tokens"
    __table_args__ = (
        Index("ix_password_reset_tokens_user_used", "user_id", "used_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime, index=True)
    used_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)


class DataMigration(Base):
    """One-time data migration ledger so startup upgrades are idempotent."""

    __tablename__ = "data_migrations"

    name: Mapped[str] = mapped_column(String(128), primary_key=True)
    applied_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)


class SoulInvite(Base):
    """Reusable personal Soul invite link (one row per user, zero birth data)."""

    __tablename__ = "soul_invites"
    __table_args__ = (
        Index("ix_soul_invites_code_status", "code", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(16), default="active")  # active | paused
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive, onupdate=utcnow_naive)


class SoulConnection(Base):
    """Live cross-user Soul connection referencing derived Me charts only."""

    __tablename__ = "soul_connections"
    __table_args__ = (
        UniqueConstraint("requester_user_id", "recipient_user_id", name="uq_soul_connection_pair"),
        Index("ix_soul_connections_requester_status", "requester_user_id", "status"),
        Index("ix_soul_connections_recipient_status", "recipient_user_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    requester_user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    recipient_user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    pair_key: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(16), default="pending")  # pending | accepted | ignored
    requester_role: Mapped[str] = mapped_column(String(16), default="person")  # person | partner
    recipient_role: Mapped[str] = mapped_column(String(16), default="person")  # person | partner
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow_naive)
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

